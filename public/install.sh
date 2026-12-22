#!/bin/bash
# Zorvix Panel v1 — 1-Click Ubuntu Installer (Ubuntu 20.04 / 22.04 / 24.04)
# Prompts once for Admin Email, Username, Password, and Panel Port.
# The ONLY account granted Owner/Admin access is created here during install.

set -euo pipefail

APP_DIR="/opt/zorvix-panel"
REPO_URL="${ZORVIX_REPO_URL:-https://github.com/mrzorvixofficial-bit/Zorvix-Panel-V1.git}"

echo "============================================"
echo "     Zorvix Panel v1 — Ubuntu Installer     "
echo "============================================"

if [ "$EUID" -ne 0 ]; then
  echo "[!] Please run as root (use sudo)."
  exit 1
fi

# Helper for prompting from /dev/tty when piped through curl | bash
ask() {
  local prompt="$1"
  local default="${2:-}"
  local var=""
  if [ -n "$default" ]; then
    read -r -p "$prompt [$default]: " var < /dev/tty
    echo "${var:-$default}"
  else
    read -r -p "$prompt: " var < /dev/tty
    echo "$var"
  fi
}

ask_secret() {
  local prompt="$1"
  local var=""
  read -r -s -p "$prompt: " var < /dev/tty
  echo "" >&2
  echo "$var"
}

# Collect Panel Port & Admin Account (supports env vars for non-interactive mode)
PANEL_PORT="${PANEL_PORT:-}"
ADMIN_EMAIL="${ZORVIX_OWNER_EMAIL:-}"
ADMIN_USER="${ZORVIX_OWNER_USER:-}"
ADMIN_PASS="${ZORVIX_OWNER_PASS:-}"

if [ -z "$PANEL_PORT" ]; then
  if [ -t 0 ] || [ -e /dev/tty ]; then
    PANEL_PORT="$(ask "Panel Port" "6767")"
  else
    PANEL_PORT="6767"
  fi
fi

if [ -z "$ADMIN_EMAIL" ]; then
  while true; do
    ADMIN_EMAIL="$(ask "Admin Email")"
    if [[ "$ADMIN_EMAIL" =~ ^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$ ]]; then
      break
    fi
    echo "[!] Enter a valid email address."
  done
fi

if [ -z "$ADMIN_USER" ]; then
  while true; do
    ADMIN_USER="$(ask "Admin Username (min 3 chars)")"
    if [ "${#ADMIN_USER}" -ge 3 ]; then
      break
    fi
    echo "[!] Username must be at least 3 characters."
  done
fi

if [ -z "$ADMIN_PASS" ]; then
  while true; do
    ADMIN_PASS="$(ask_secret "Admin Password (min 8 chars)")"
    if [ "${#ADMIN_PASS}" -lt 8 ]; then
      echo "[!] Password must be at least 8 characters."
      continue
    fi
    ADMIN_PASS_CONFIRM="$(ask_secret "Confirm Admin Password")"
    if [ "$ADMIN_PASS" != "$ADMIN_PASS_CONFIRM" ]; then
      echo "[!] Passwords do not match. Try again."
      continue
    fi
    break
  done
fi

echo ""
echo "[+] Installing system packages..."
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -y -qq curl git ca-certificates gnupg openssl build-essential >/dev/null

# Install Docker if missing
if ! command -v docker &> /dev/null; then
  echo "[+] Installing Docker..."
  curl -fsSL https://get.docker.com | sh
  systemctl enable docker >/dev/null 2>&1 || true
  systemctl start docker >/dev/null 2>&1 || true
else
  echo "[+] Docker already installed."
fi

# Install Node.js 22 LTS if missing or older than 20
NODE_MAJOR=0
if command -v node &> /dev/null; then
  NODE_MAJOR=$(node -v | sed 's/v//' | cut -d. -f1)
fi
if [ "$NODE_MAJOR" -lt 20 ]; then
  echo "[+] Installing Node.js 22 LTS..."
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y -qq nodejs >/dev/null
else
  echo "[+] Node.js $(node -v) already installed."
fi

# Install PM2 if missing
if ! command -v pm2 &> /dev/null; then
  echo "[+] Installing PM2..."
  npm install -g pm2 >/dev/null
else
  echo "[+] PM2 already installed."
fi

# Use current directory if package.json exists here, otherwise clone into /opt/zorvix-panel
if [ -f "./package.json" ] && grep -q '"server.ts"' "./package.json" 2>/dev/null || [ -f "./server.ts" ]; then
  APP_DIR="$(pwd)"
  echo "[+] Using existing Zorvix Panel source at $APP_DIR"
else
  if [ -d "$APP_DIR/.git" ]; then
    echo "[+] Updating existing installation in $APP_DIR..."
    cd "$APP_DIR"
    git fetch --all -q
    git reset --hard origin/main -q || true
  else
    echo "[+] Cloning Zorvix Panel into $APP_DIR..."
    rm -rf "$APP_DIR"
    git clone --depth 1 "$REPO_URL" "$APP_DIR"
    cd "$APP_DIR"
  fi
fi

cd "$APP_DIR"

# Generate JWT secret if not already present in existing .env
JWT_SECRET=""
if [ -f ".env" ]; then
  JWT_SECRET=$(grep '^JWT_SECRET=' .env | cut -d= -f2- || true)
fi
if [ -z "$JWT_SECRET" ]; then
  JWT_SECRET="$(openssl rand -hex 32)"
fi

echo "[+] Writing .env configuration..."
cat << ENVEOF > .env
PORT=$PANEL_PORT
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
[ -f .data/settings.json ] || echo '{"panelName":"Zorvix Panel","theme":"purple","defaultRuntime":"docker"}' > .data/settings.json

echo "[+] Installing dependencies..."
npm install --no-audit --no-fund

echo "[+] Creating admin/owner account..."
ZORVIX_OWNER_EMAIL="$ADMIN_EMAIL" \
ZORVIX_OWNER_USER="$ADMIN_USER" \
ZORVIX_OWNER_PASS="$ADMIN_PASS" \
npx tsx scripts/createuser.ts

echo "[+] Building Zorvix Panel..."
npm run build

# Open firewall port if ufw is active
if command -v ufw &> /dev/null && ufw status | grep -q "Status: active"; then
  ufw allow "${PANEL_PORT}/tcp" >/dev/null 2>&1 || true
fi

echo "[+] Starting Zorvix Panel with PM2..."
pm2 stop zorvix-panel 2>/dev/null || true
pm2 delete zorvix-panel 2>/dev/null || true
pm2 start "npx tsx server.ts" --name zorvix-panel --cwd "$APP_DIR"
pm2 save
pm2 startup systemd -u root --hp /root >/dev/null 2>&1 || true

PUBLIC_IP="$(curl -fsSL https://api.ipify.org 2>/dev/null || hostname -I | awk '{print $1}')"

echo ""
echo "============================================"
echo "     Zorvix Panel v1 Installed!             "
echo "============================================"
echo "  Panel URL   : http://${PUBLIC_IP}:${PANEL_PORT}"
echo "  Admin Email : ${ADMIN_EMAIL}"
echo "  Admin User  : ${ADMIN_USER}"
echo "  Runtime     : Docker"
echo "  Status      : pm2 status zorvix-panel"
echo "  Logs        : pm2 logs zorvix-panel"
echo "--------------------------------------------"
echo "  Next Step:"
echo "  Sign in -> open 'Nodes' -> create a node"
echo "  for each Ubuntu VPS and run its 1-click"
echo "  connect command on that VPS."
echo "============================================"
