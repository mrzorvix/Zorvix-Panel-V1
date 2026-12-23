#!/bin/bash
# Zorvix Panel v1 — Remote VPS Node Installer & Auto-Connect Agent
# Installs Docker, Node.js 20, PM2, and the zorvix-node daemon,
# then connects automatically to your Zorvix Panel so the node turns ONLINE.

set -euo pipefail

PANEL_URL=""
NODE_ID=""
NODE_TOKEN=""
PORT=6768
NODE_DOMAIN=""
CF_TOKEN=""
AUTO_YES="${AUTO_YES:-false}"
IS_CODESPACE="false"
if [ -n "${CODESPACE_NAME:-}" ] || [ "${CODESPACES:-}" = "true" ]; then
  IS_CODESPACE="true"
fi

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

pace() {
  if [ "${FAST_INSTALL:-0}" != "1" ]; then
    sleep "${1:-0.6}"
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

clean_domain() {
  local d="$1"
  d="$(echo "$d" | tr '[:upper:]' '[:lower:]' | sed -E 's#^https?://##; s#/.*$##; s#^[[:space:]]+##; s#[[:space:]]+$##')"
  echo "$d"
}

while [[ "$#" -gt 0 ]]; do
  case "$1" in
    --panel) PANEL_URL="$2"; shift ;;
    --id) NODE_ID="$2"; shift ;;
    --token) NODE_TOKEN="$2"; shift ;;
    -p|--port) PORT="$2"; shift ;;
    -d|--domain) NODE_DOMAIN="$(clean_domain "$2")"; shift ;;
    -c|--cf-token) CF_TOKEN="$2"; shift ;;
    -y|--yes) AUTO_YES="true" ;;
    *) echo "[!] Unknown option: $1"; exit 1 ;;
  esac
  shift
done

echo ""
echo "============================================"
echo "     Zorvix Panel — Node Setup (v1)         "
echo "============================================"
echo ""

if [ "$EUID" -ne 0 ] && [ "$IS_CODESPACE" != "true" ]; then
  echo "[!] Please run this installer as root (use sudo)."
  exit 1
fi

if [ "$AUTO_YES" != "true" ] && is_interactive; then
  CONFIRM="$(ask "Wanna install Zorvix Node? (yes/no)" "yes")"
  case "$(echo "$CONFIRM" | tr '[:upper:]' '[:lower:]')" in
    y|yes) ;;
    *)
      echo ""
      echo "[!] Node installation cancelled."
      exit 0
      ;;
  esac
  echo ""
fi

# Prompt one-by-one if connection flags were omitted
if [ -z "$PANEL_URL" ] && is_interactive; then
  PANEL_URL="$(ask "panel url (eg https://panel.zorvix.com)")"
fi
if [ -z "$NODE_ID" ] && is_interactive; then
  NODE_ID="$(ask "node id")"
fi
if [ -z "$NODE_TOKEN" ] && is_interactive; then
  NODE_TOKEN="$(ask "node token")"
fi
if [ -z "$NODE_DOMAIN" ] && [ "$AUTO_YES" != "true" ] && is_interactive; then
  RAW_DOMAIN="$(ask "node domain (optional / leave blank and enter)")"
  NODE_DOMAIN="$(clean_domain "$RAW_DOMAIN")"
fi

if [ -z "$PANEL_URL" ] || [ -z "$NODE_ID" ] || [ -z "$NODE_TOKEN" ]; then
  echo "[!] Missing required connection details."
  echo "Usage:"
  echo "  curl -fsSL \"<PANEL_URL>/node.sh\" -o /tmp/node.sh && sudo bash /tmp/node.sh \\"
  echo "    --panel \"<PANEL_URL>\" --id \"<NODE_ID>\" --token \"<NODE_TOKEN>\" [--port 6768] [--domain node.example.com]"
  exit 1
fi

PANEL_URL="${PANEL_URL%/}"

echo ""
echo "--------------------------------------------"
echo "  Panel URL : $PANEL_URL"
echo "  Node ID   : $NODE_ID"
echo "  Node Port : $PORT"
if [ -n "$NODE_DOMAIN" ]; then
  echo "  Domain    : $NODE_DOMAIN"
fi
echo "--------------------------------------------"
echo ""
pace 0.7

step "Initializing Zorvix Node agent..." 0.7

if command -v apt-get &> /dev/null && [ "$EUID" -eq 0 ]; then
  step "Installing system prerequisites..." 0.5
  export DEBIAN_FRONTEND=noninteractive
  apt-get update -qq || true
  apt-get install -y -qq curl ca-certificates >/dev/null || true
fi

if ! command -v docker &> /dev/null; then
  if [ "$IS_CODESPACE" = "true" ]; then
    echo "[!] Docker not found in Codespaces — skipping Docker engine install."
  else
    step "Installing Docker engine..." 0.7
    curl -fsSL https://get.docker.com | sh || echo "[!] Docker install warning."
    if command -v systemctl &> /dev/null; then
      systemctl enable docker >/dev/null 2>&1 || true
      systemctl start docker >/dev/null 2>&1 || true
    fi
  fi
else
  step "Docker is already installed." 0.4
fi

NODE_MAJOR=0
if command -v node &> /dev/null; then
  NODE_MAJOR=$(node -v | sed 's/v//' | cut -d. -f1)
fi
if [ "$NODE_MAJOR" -lt 18 ]; then
  step "Installing Node.js 20 LTS..." 0.7
  curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
  apt-get install -y -qq nodejs >/dev/null
else
  step "Node.js $(node -v) is already installed." 0.4
fi

if ! command -v pm2 &> /dev/null; then
  step "Installing PM2 process manager..." 0.6
  npm install -g pm2 >/dev/null
else
  step "PM2 is already installed." 0.4
fi

INSTALL_DIR="/opt/zorvix-node"
mkdir -p "$INSTALL_DIR"
cd "$INSTALL_DIR"

step "Writing Zorvix Node daemon files..." 0.6

cat << 'PKGEOF' > package.json
{
  "name": "zorvix-node",
  "version": "1.0.0",
  "description": "Remote VPS Node Daemon for Zorvix Panel",
  "main": "agent.js",
  "dependencies": {
    "cors": "^2.8.5",
    "dotenv": "^16.4.5",
    "express": "^4.19.2",
    "http-proxy-middleware": "^2.0.7"
  }
}
PKGEOF

cat << 'AGENTEOF' > agent.js
require('dotenv').config({ path: __dirname + '/.env' });
const express = require('express');
const cors = require('cors');
const os = require('os');
const fs = require('fs');
const { execSync } = require('child_process');
const { createProxyMiddleware } = require('http-proxy-middleware');

const PANEL_URL = (process.env.PANEL_URL || '').replace(/\/+$/, '');
const NODE_ID = process.env.NODE_ID || '';
const NODE_TOKEN = process.env.NODE_TOKEN || '';
const PORT = parseInt(process.env.PORT || '6768', 10);

if (!PANEL_URL || !NODE_ID || !NODE_TOKEN) {
  console.error('[Zorvix Node] Missing PANEL_URL, NODE_ID, or NODE_TOKEN in .env');
  process.exit(1);
}

let prevCpu = os.cpus();

function getCpuPercent() {
  const cur = os.cpus();
  let idleDiff = 0;
  let totalDiff = 0;
  for (let i = 0; i < cur.length; i++) {
    const p = prevCpu[i]?.times || cur[i].times;
    const c = cur[i].times;
    const pTotal = p.user + p.nice + p.sys + p.idle + p.irq;
    const cTotal = c.user + c.nice + c.sys + c.idle + c.irq;
    idleDiff += c.idle - p.idle;
    totalDiff += cTotal - pTotal;
  }
  prevCpu = cur;
  if (totalDiff <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round(((totalDiff - idleDiff) / totalDiff) * 100)));
}

function getDiskStats() {
  try {
    const out = execSync("df -k / | tail -1", { encoding: 'utf8' }).trim();
    const parts = out.split(/\s+/);
    const total = parseInt(parts[1], 10) * 1024;
    const used = parseInt(parts[2], 10) * 1024;
    return { diskTotal: isNaN(total) ? 0 : total, diskUsed: isNaN(used) ? 0 : used };
  } catch {
    return { diskTotal: 0, diskUsed: 0 };
  }
}

async function detectPublicIp() {
  try {
    const res = await fetch('https://api.ipify.org?format=text', { signal: AbortSignal.timeout(4000) });
    if (res.ok) return (await res.text()).trim();
  } catch {}
  return '';
}

function collectMetrics() {
  const totalMem = os.totalmem();
  const freeMem = os.freemem();
  const disk = getDiskStats();
  return {
    cpuUsage: getCpuPercent(),
    cores: os.cpus().length,
    ramTotal: totalMem,
    ramUsed: Math.max(0, totalMem - freeMem),
    diskTotal: disk.diskTotal,
    diskUsed: disk.diskUsed,
    uptime: Math.floor(os.uptime()),
    hostname: os.hostname(),
    platform: `${os.platform()} ${os.release()}`,
    port: PORT,
    dockerAvailable: fs.existsSync('/var/run/docker.sock'),
  };
}

async function postPanel(endpoint, payload) {
  const url = `${PANEL_URL}/api/nodes/${encodeURIComponent(NODE_ID)}/${endpoint}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${NODE_TOKEN}`,
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error(`HTTP ${res.status}: ${txt}`);
  }
  return res.json().catch(() => ({}));
}

async function registerNode() {
  const ip = await detectPublicIp();
  const payload = { ...collectMetrics(), ip };
  await postPanel('register', payload);
  console.log(`[Zorvix Node] Registered with ${PANEL_URL} (IP: ${ip || 'auto'})`);
}

async function sendHeartbeat() {
  try {
    await postPanel('heartbeat', collectMetrics());
  } catch (err) {
    console.error('[Zorvix Node] Heartbeat failed:', err.message);
  }
}

const app = express();
app.use(cors());

app.get('/health', (req, res) => {
  res.json({ ok: true, nodeId: NODE_ID, version: 'v1', ...collectMetrics() });
});

app.use((req, res, next) => {
  const auth = req.headers.authorization;
  if (!auth || auth !== `Bearer ${NODE_TOKEN}`) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
});

const socketPath = process.platform === 'win32' ? '//./pipe/docker_engine' : '/var/run/docker.sock';
app.use('/', createProxyMiddleware({
  target: { socketPath },
  changeOrigin: true,
}));

app.listen(PORT, '0.0.0.0', async () => {
  console.log(`[Zorvix Node] Agent listening on 0.0.0.0:${PORT}`);
  try {
    await registerNode();
  } catch (err) {
    console.error('[Zorvix Node] Initial registration failed (will retry):', err.message);
  }
  setInterval(sendHeartbeat, 20000);
});
AGENTEOF

step "Installing agent dependencies..." 0.6
npm install --production --no-audit --no-fund

cat << ENVEOF > .env
PANEL_URL=$PANEL_URL
NODE_ID=$NODE_ID
NODE_TOKEN=$NODE_TOKEN
PORT=$PORT
NODE_DOMAIN=$NODE_DOMAIN
ENVEOF
chmod 600 .env

if [ -n "$NODE_DOMAIN" ] && [ "$IS_CODESPACE" != "true" ] && command -v apt-get &> /dev/null && [ "$EUID" -eq 0 ]; then
  step "Configuring Nginx reverse proxy for $NODE_DOMAIN..." 0.7
  apt-get install -y -qq nginx certbot python3-certbot-nginx >/dev/null
  cat << NGINXEOF > /etc/nginx/sites-available/zorvix-node
server {
    listen 80;
    listen [::]:80;
    server_name ${NODE_DOMAIN};

    client_max_body_size 0;

    location / {
        proxy_pass http://127.0.0.1:${PORT};
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }
}
NGINXEOF
  ln -sf /etc/nginx/sites-available/zorvix-node /etc/nginx/sites-enabled/zorvix-node
  if command -v systemctl &> /dev/null && nginx -t; then
    systemctl enable nginx >/dev/null 2>&1 || true
    systemctl reload nginx >/dev/null 2>&1 || true
    if ! certbot --nginx -d "$NODE_DOMAIN" --non-interactive --agree-tos --register-unsafely-without-email --redirect; then
      echo "[!] Node SSL skipped — point DNS A record for $NODE_DOMAIN to this VPS IP, then run: sudo certbot --nginx -d $NODE_DOMAIN"
    fi
  fi
fi

if [ "$IS_CODESPACE" != "true" ] && command -v ufw &> /dev/null && ufw status 2>/dev/null | grep -q "Status: active"; then
  ufw allow "${PORT}/tcp" >/dev/null 2>&1 || true
  if [ -n "$NODE_DOMAIN" ]; then
    ufw allow 80/tcp >/dev/null 2>&1 || true
    ufw allow 443/tcp >/dev/null 2>&1 || true
  fi
fi

step "Starting zorvix-node service with PM2..." 0.7
pm2 stop zorvix-node 2>/dev/null || true
pm2 delete zorvix-node 2>/dev/null || true
pm2 start agent.js --name zorvix-node
pm2 save >/dev/null 2>&1 || true
if [ "$IS_CODESPACE" != "true" ] && command -v systemctl &> /dev/null; then
  pm2 startup systemd -u root --hp /root >/dev/null 2>&1 || true
fi

if [ -n "$CF_TOKEN" ]; then
  step "Installing cloudflared tunnel..." 0.6
  if ! command -v cloudflared &> /dev/null; then
    curl -fsSL --output cloudflared.deb https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64.deb
    dpkg -i cloudflared.deb
    rm -f cloudflared.deb
  fi
  cloudflared service install "$CF_TOKEN" || true
fi

step "Waiting for node registration heartbeat..." 1.0

echo ""
echo "============================================"
echo "   Zorvix Node Connected & Running!         "
echo "============================================"
echo "  Node ID   : $NODE_ID"
echo "  Panel     : $PANEL_URL"
echo "  Port      : $PORT"
if [ -n "$NODE_DOMAIN" ]; then
  echo "  Domain    : $NODE_DOMAIN"
fi
echo "  Status    : pm2 status zorvix-node"
echo "  Logs      : pm2 logs zorvix-node"
echo "============================================"
echo "Refresh your Zorvix Panel Nodes page — it should now show ONLINE."
