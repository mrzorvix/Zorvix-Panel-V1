#!/bin/bash
# Zorvix Panel v1 — Interactive Installer (Ubuntu VPS & GitHub Codespaces)
# Works cleanly with: bash install.sh  OR  curl -fsSL <url> -o /tmp/install.sh && sudo bash /tmp/install.sh

set -euo pipefail

APP_DIR="/opt/zorvix-panel"
REPO_URL="${ZORVIX_REPO_URL:-https://github.com/mrzorvixofficial-bit/Zorvix-Panel-V1.git}"
IS_CODESPACE="false"
if [ -n "${CODESPACE_NAME:-}" ] || [ "${CODESPACES:-}" = "true" ]; then
  IS_CODESPACE="true"
fi

# Detect real controlling terminal safely (permission checks alone return true on ENXIO)
TTY_DEV=""
if ( : <> /dev/tty ) 2>/dev/null; then
  TTY_DEV="/dev/tty"
fi

is_interactive() {
  [ -n "$TTY_DEV" ] || [ -t 0 ]
}

prompt_print() {
  if [ -n "$TTY_DEV" ]; then
    printf "%s" "$1" > "$TTY_DEV"
  else
    printf "%s" "$1" >&2
  fi
}

# Readable pacing between installation steps (set FAST_INSTALL=1 to skip pauses)
pace() {
  if [ "${FAST_INSTALL:-0}" != "1" ]; then
    sleep "${1:-0.7}"
  fi
}

step() {
  echo "[+] $1"
  pace "${2:-0.6}"
}

ask() {
  local prompt="$1"
  local default="${2:-}"
  local var=""

  if ! is_interactive; then
    printf "%s" "$default"
    return 0
  fi

  if [ -n "$default" ]; then
    prompt_print "${prompt} [${default}]: "
  else
    prompt_print "${prompt}: "
  fi

  if [ -n "$TTY_DEV" ]; then
    IFS= read -r var < "$TTY_DEV" || exit 1
  else
    IFS= read -r var || exit 1
  fi

  if [ -z "$var" ] && [ -n "$default" ]; then
    printf "%s" "$default"
  else
    printf "%s" "$var"
  fi
}

ask_secret() {
  local prompt="$1"
  local var=""

  if ! is_interactive; then
    printf "%s" ""
    return 0
  fi

  prompt_print "${prompt}: "
  if [ -n "$TTY_DEV" ]; then
    IFS= read -r -s var < "$TTY_DEV" || var=""
    printf "\n" > "$TTY_DEV"
  else
    IFS= read -r -s var || var=""
    printf "\n" >&2
  fi
  printf "%s" "$var"
}

clean_domain() {
  local d="$1"
  d="$(echo "$d" | tr '[:upper:]' '[:lower:]' | sed -E 's#^https?://##; s#/.*$##; s#^[[:space:]]+##; s#[[:space:]]+$##')"
  echo "$d"
}

echo ""
echo "============================================"
echo "     Zorvix Panel v1 — Installer            "
echo "============================================"
echo ""

if [ "$EUID" -ne 0 ] && [ "$IS_CODESPACE" != "true" ]; then
  echo "[!] Please run this installer as root (use sudo)."
  echo "    Example: sudo bash install.sh"
  exit 1
fi

AUTO_YES="${AUTO_YES:-false}"
for arg in "$@"; do
  case "$arg" in
    -y|--yes) AUTO_YES="true" ;;
  esac
done

# Step 1: Confirm install
if [ "$AUTO_YES" != "true" ] && is_interactive; then
  CONFIRM="$(ask "Wanna install panel? (yes/no)" "yes")"
  case "$(echo "$CONFIRM" | tr '[:upper:]' '[:lower:]')" in
    y|yes) ;;
    *)
      echo ""
      echo "[!] Installation cancelled."
      exit 0
      ;;
  esac
  echo ""
fi

step "Initializing Zorvix Panel v1 installer..." 0.8
if [ "$IS_CODESPACE" = "true" ]; then
  step "Detected GitHub Codespaces environment." 0.6
else
  step "Checking Ubuntu environment and permissions..." 0.6
fi
echo ""

# Step 2: Admin Account Details (one-by-one in console)
ADMIN_EMAIL="${ZORVIX_OWNER_EMAIL:-}"
ADMIN_USER="${ZORVIX_OWNER_USER:-}"
ADMIN_PASS="${ZORVIX_OWNER_PASS:-}"
PANEL_PORT="${PANEL_PORT:-}"
PANEL_DOMAIN="${PANEL_DOMAIN:-}"

if [ -z "$ADMIN_EMAIL" ]; then
  if ! is_interactive; then
    echo "[!] No interactive terminal detected. Set ZORVIX_OWNER_EMAIL, ZORVIX_OWNER_USER, ZORVIX_OWNER_PASS."
    echo "    Or download and run directly: curl -fsSL https://raw.githubusercontent.com/mrzorvixofficial-bit/Zorvix-Panel-V1/main/install.sh -o /tmp/install.sh && bash /tmp/install.sh"
    exit 1
  fi
  while true; do
    ADMIN_EMAIL="$(ask "admin email")"
    if [ -z "$ADMIN_EMAIL" ] && ! is_interactive; then
      echo "[!] Input closed before email was entered."
      exit 1
    fi
    if [[ "$ADMIN_EMAIL" =~ ^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$ ]]; then
      break
    fi
    echo "[!] Enter a valid email address."
  done
fi

if [ -z "$ADMIN_USER" ]; then
  while true; do
    ADMIN_USER="$(ask "admin username")"
    if [ -z "$ADMIN_USER" ] && ! is_interactive; then
      echo "[!] Input closed before username was entered."
      exit 1
    fi
    if [ "${#ADMIN_USER}" -ge 3 ]; then
      break
    fi
    echo "[!] Username must be at least 3 characters."
  done
fi

if [ -z "$ADMIN_PASS" ]; then
  while true; do
    ADMIN_PASS="$(ask_secret "admin pass")"
    if [ "${#ADMIN_PASS}" -lt 8 ]; then
      echo "[!] Password must be at least 8 characters."
      continue
    fi
    ADMIN_PASS_CONFIRM="$(ask_secret "confirm admin pass")"
    if [ "$ADMIN_PASS" != "$ADMIN_PASS_CONFIRM" ]; then
      echo "[!] Passwords do not match. Try again."
      continue
    fi
    break
  done
fi

echo ""
step "Admin credentials recorded." 0.7
step "Configuring panel port and domain..." 0.6
echo ""

# Step 3: Panel Port (default 6767)
if [ -z "$PANEL_PORT" ]; then
  if is_interactive; then
    while true; do
      PANEL_PORT="$(ask "port" "6767")"
      if [[ "$PANEL_PORT" =~ ^[0-9]+$ ]] && [ "$PANEL_PORT" -ge 1 ] && [ "$PANEL_PORT" -le 65535 ]; then
        break
      fi
      echo "[!] Enter a valid port number (1-65535)."
    done
  else
    PANEL_PORT="6767"
  fi
fi

# Step 4: Optional Domain
if [ -z "${PANEL_DOMAIN}" ]; then
  if [ "$AUTO_YES" != "true" ] && is_interactive; then
    RAW_DOMAIN="$(ask "domain (eg panel.zorvix.com / for local host leave blank and enter)")"
    PANEL_DOMAIN="$(clean_domain "$RAW_DOMAIN")"
  fi
else
  PANEL_DOMAIN="$(clean_domain "$PANEL_DOMAIN")"
fi

if [ -n "$PANEL_DOMAIN" ]; then
  if ! [[ "$PANEL_DOMAIN" =~ ^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$ ]]; then
    echo "[!] Domain '$PANEL_DOMAIN' looks invalid — continuing with port ${PANEL_PORT} only."
    PANEL_DOMAIN=""
  fi
fi

echo ""
echo "--------------------------------------------"
echo "  Admin Email : $ADMIN_EMAIL"
echo "  Admin User  : $ADMIN_USER"
echo "  Panel Port  : $PANEL_PORT"
if [ -n "$PANEL_DOMAIN" ]; then
  echo "  Domain      : $PANEL_DOMAIN"
else
  echo "  Domain      : localhost / VPS IP"
fi
echo "--------------------------------------------"
echo ""
pace 0.8

# Step 5: System packages
if command -v apt-get &> /dev/null && [ "$EUID" -eq 0 ]; then
  step "Installing system packages..." 0.7
  export DEBIAN_FRONTEND=noninteractive
  apt-get update -qq || true
  apt-get install -y -qq curl git ca-certificates gnupg openssl build-essential >/dev/null || true
fi

# Step 6: Docker (skip hard failure in Codespaces)
if ! command -v docker &> /dev/null; then
  if [ "$IS_CODESPACE" = "true" ]; then
    echo "[!] Docker not found in Codespaces — skipping Docker engine install."
  else
    step "Installing Docker engine..." 0.7
    curl -fsSL https://get.docker.com | sh || echo "[!] Docker install warning — check manually if needed."
    if command -v systemctl &> /dev/null; then
      systemctl enable docker >/dev/null 2>&1 || true
      systemctl start docker >/dev/null 2>&1 || true
    fi
  fi
else
  step "Docker already installed ($(docker --version | cut -d',' -f1))." 0.5
fi

# Step 7: Node.js 22 LTS
NODE_MAJOR=0
if command -v node &> /dev/null; then
  NODE_MAJOR=$(node -v | sed 's/v//' | cut -d. -f1)
fi
if [ "$NODE_MAJOR" -lt 20 ]; then
  step "Installing Node.js 22 LTS..." 0.7
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y -qq nodejs >/dev/null
else
  step "Node.js $(node -v) already installed." 0.5
fi

# Step 8: PM2
if ! command -v pm2 &> /dev/null; then
  step "Installing PM2 process manager..." 0.7
  npm install -g pm2 >/dev/null
else
  step "PM2 already installed." 0.5
fi

# Step 9: Clone / Use current repo
if [ -f "./package.json" ] && [ -f "./server.ts" ]; then
  APP_DIR="$(pwd)"
  step "Using Zorvix Panel source at $APP_DIR" 0.6
else
  if [ -d "$APP_DIR/.git" ]; then
    step "Updating existing Zorvix Panel in $APP_DIR..." 0.7
    cd "$APP_DIR"
    git fetch --all -q
    git reset --hard origin/main -q || true
  else
    step "Cloning Zorvix Panel v1 from GitHub..." 0.7
    rm -rf "$APP_DIR"
    git clone --depth 1 "$REPO_URL" "$APP_DIR"
    cd "$APP_DIR"
  fi
fi

cd "$APP_DIR"

# Step 10: Public IP / Codespaces URL & .env
PUBLIC_IP="$(curl -fsSL --max-time 4 https://api.ipify.org 2>/dev/null || hostname -I 2>/dev/null | awk '{print $1}' || echo "127.0.0.1")"
CODESPACE_URL=""
if [ "$IS_CODESPACE" = "true" ] && [ -n "${CODESPACE_NAME:-}" ]; then
  CODESPACE_URL="https://${CODESPACE_NAME}-${PANEL_PORT}.${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:-app.github.dev}"
fi

if [ -n "$PANEL_DOMAIN" ]; then
  APP_URL="http://${PANEL_DOMAIN}"
elif [ -n "$CODESPACE_URL" ]; then
  APP_URL="$CODESPACE_URL"
else
  APP_URL="http://${PUBLIC_IP}:${PANEL_PORT}"
fi

JWT_SECRET=""
if [ -f ".env" ]; then
  JWT_SECRET=$(grep '^JWT_SECRET=' .env | cut -d= -f2- || true)
fi
if [ -z "$JWT_SECRET" ]; then
  JWT_SECRET="$(openssl rand -hex 32 2>/dev/null || node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")"
fi

step "Writing .env configuration..." 0.7
cat << ENVEOF > .env
PORT=$PANEL_PORT
PANEL_DOMAIN=$PANEL_DOMAIN
APP_URL=$APP_URL
NODE_ENV=production
FORCE_MAIN_PANEL=true
DEFAULT_RUNTIME=docker
JWT_SECRET=$JWT_SECRET
ZORVIX_OWNER_EMAIL=$ADMIN_EMAIL
ZORVIX_OWNER_USER=$ADMIN_USER
ZORVIX_OWNER_PASS=$ADMIN_PASS
ENVEOF
chmod 600 .env

# Ensure data directories exist
mkdir -p .data/servers .data/temp backups
[ -f .data/users.json ] || echo "[]" > .data/users.json
[ -f .data/servers.json ] || echo "[]" > .data/servers.json
[ -f .data/nodes.json ] || echo "[]" > .data/nodes.json
[ -f .data/settings.json ] || echo '{"panelName":"Zorvix Panel","theme":"purple","customAccentColor":"","defaultRuntime":"docker"}' > .data/settings.json

# Step 11: Dependencies
step "Installing panel dependencies..." 0.7
npm install --no-audit --no-fund

# Step 12: Create Owner/Admin Account
step "Creating admin/owner account..." 0.7
ZORVIX_OWNER_EMAIL="$ADMIN_EMAIL" \
ZORVIX_OWNER_USER="$ADMIN_USER" \
ZORVIX_OWNER_PASS="$ADMIN_PASS" \
npx tsx scripts/createuser.ts

# Step 13: Build
step "Building Zorvix Panel frontend & server..." 0.7
npm run build

# Step 14: Nginx + SSL (real Ubuntu VPS with domain only)
SSL_ENABLED="false"
if [ -n "$PANEL_DOMAIN" ] && [ "$IS_CODESPACE" != "true" ] && [ "$EUID" -eq 0 ]; then
  step "Installing Nginx reverse proxy for $PANEL_DOMAIN..." 0.7
  apt-get install -y -qq nginx certbot python3-certbot-nginx >/dev/null

  cat << NGINXEOF > /etc/nginx/sites-available/zorvix-panel
server {
    listen 80;
    listen [::]:80;
    server_name ${PANEL_DOMAIN};

    client_max_body_size 0;

    location / {
        proxy_pass http://127.0.0.1:${PANEL_PORT};
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_read_timeout 86400;
        proxy_send_timeout 86400;
    }
}
NGINXEOF

  ln -sf /etc/nginx/sites-available/zorvix-panel /etc/nginx/sites-enabled/zorvix-panel
  [ -L /etc/nginx/sites-enabled/default ] && rm -f /etc/nginx/sites-enabled/default

  if command -v systemctl &> /dev/null && nginx -t; then
    systemctl enable nginx >/dev/null 2>&1 || true
    systemctl reload nginx >/dev/null 2>&1 || true
    step "Requesting free SSL certificate (Let's Encrypt)..." 0.7
    if certbot --nginx -d "$PANEL_DOMAIN" --non-interactive --agree-tos -m "$ADMIN_EMAIL" --redirect; then
      SSL_ENABLED="true"
      APP_URL="https://${PANEL_DOMAIN}"
      sed -i "s|^APP_URL=.*|APP_URL=${APP_URL}|" .env
      step "SSL certificate enabled for $PANEL_DOMAIN." 0.6
    else
      echo "[!] SSL skipped — point DNS A record for $PANEL_DOMAIN -> $PUBLIC_IP"
      echo "[!] Then run: sudo certbot --nginx -d $PANEL_DOMAIN"
    fi
  fi
elif [ -n "$PANEL_DOMAIN" ] && [ "$IS_CODESPACE" = "true" ]; then
  echo "[!] Running in GitHub Codespaces — skipping Nginx/SSL (use the forwarded URL below)."
fi

# Step 15: Firewall (real VPS only)
if [ "$IS_CODESPACE" != "true" ] && command -v ufw &> /dev/null && ufw status 2>/dev/null | grep -q "Status: active"; then
  step "Allowing required ports through UFW firewall..." 0.5
  ufw allow "${PANEL_PORT}/tcp" >/dev/null 2>&1 || true
  if [ -n "$PANEL_DOMAIN" ]; then
    ufw allow 80/tcp >/dev/null 2>&1 || true
    ufw allow 443/tcp >/dev/null 2>&1 || true
  fi
fi

# Step 16: Start Panel on configured PORT
step "Starting Zorvix Panel on port ${PANEL_PORT} with PM2..." 0.7
pm2 stop zorvix-panel 2>/dev/null || true
pm2 delete zorvix-panel 2>/dev/null || true
if [ -f "$APP_DIR/dist/server.cjs" ]; then
  PORT="$PANEL_PORT" NODE_ENV=production pm2 start "$APP_DIR/dist/server.cjs" --name zorvix-panel --cwd "$APP_DIR"
else
  PORT="$PANEL_PORT" NODE_ENV=production pm2 start "npx tsx server.ts" --name zorvix-panel --cwd "$APP_DIR"
fi
pm2 save >/dev/null 2>&1 || true
if [ "$IS_CODESPACE" != "true" ] && command -v systemctl &> /dev/null; then
  pm2 startup systemd -u root --hp /root >/dev/null 2>&1 || true
fi

# Auto-forward port in GitHub Codespaces if gh CLI is present
if [ "$IS_CODESPACE" = "true" ] && command -v gh &> /dev/null && [ -n "${CODESPACE_NAME:-}" ]; then
  gh codespace ports visibility "${PANEL_PORT}:public" -c "$CODESPACE_NAME" >/dev/null 2>&1 || true
fi

pace 0.8
echo ""
echo "============================================"
echo "     Zorvix Panel v1 Installed!             "
echo "============================================"
if [ "$IS_CODESPACE" = "true" ] && [ -n "$CODESPACE_URL" ]; then
  echo "  Codespace URL : ${CODESPACE_URL}"
  echo "  Local URL     : http://localhost:${PANEL_PORT}"
  echo "  Tip           : Open 'Ports' tab -> forward port ${PANEL_PORT}"
elif [ -n "$PANEL_DOMAIN" ]; then
  if [ "$SSL_ENABLED" = "true" ]; then
    echo "  Panel URL     : https://${PANEL_DOMAIN}"
  else
    echo "  Panel URL     : http://${PANEL_DOMAIN}"
  fi
  echo "  Direct URL    : http://${PUBLIC_IP}:${PANEL_PORT}"
  echo "  DNS A Record  : ${PANEL_DOMAIN} -> ${PUBLIC_IP}"
else
  echo "  Panel URL     : http://${PUBLIC_IP}:${PANEL_PORT}"
fi
echo "  Panel Port    : ${PANEL_PORT}"
echo "  Admin Email   : ${ADMIN_EMAIL}"
echo "  Admin User    : ${ADMIN_USER}"
echo "  Runtime       : Docker"
echo "  Status        : pm2 status zorvix-panel"
echo "  Logs          : pm2 logs zorvix-panel"
echo "--------------------------------------------"
echo "  Next Step:"
echo "  Sign in -> open 'Nodes' -> create a node"
echo "  for each Ubuntu VPS and run its 1-click"
echo "  connect command on that VPS."
echo "============================================"
