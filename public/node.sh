#!/bin/bash
# Zorvix Panel — Remote VPS Node Installer & Auto-Connect Agent
# Installs Docker, Node.js 20, PM2, and the zorvix-node daemon,
# then connects automatically to your Zorvix Panel so the node turns ONLINE.

set -euo pipefail

PANEL_URL=""
NODE_ID=""
NODE_TOKEN=""
PORT=6768
CF_TOKEN=""

while [[ "$#" -gt 0 ]]; do
  case "$1" in
    --panel) PANEL_URL="$2"; shift ;;
    --id) NODE_ID="$2"; shift ;;
    --token) NODE_TOKEN="$2"; shift ;;
    -p|--port) PORT="$2"; shift ;;
    -c|--cf-token) CF_TOKEN="$2"; shift ;;
    *) echo "[!] Unknown option: $1"; exit 1 ;;
  esac
  shift
done

echo "============================================"
echo "     Zorvix Panel — Node Setup (v1)         "
echo "============================================"

if [ "$EUID" -ne 0 ]; then
  echo "[!] Please run this installer as root (use sudo)."
  exit 1
fi

if [ -z "$PANEL_URL" ] || [ -z "$NODE_ID" ] || [ -z "$NODE_TOKEN" ]; then
  echo "[!] Missing required connection flags."
  echo "Usage:"
  echo "  curl -fsSL \"<PANEL_URL>/node.sh\" | sudo bash -s -- \\"
  echo "    --panel \"<PANEL_URL>\" --id \"<NODE_ID>\" --token \"<NODE_TOKEN>\" [--port 6768]"
  exit 1
fi

# Strip trailing slash from PANEL_URL
PANEL_URL="${PANEL_URL%/}"

echo "[+] Panel URL : $PANEL_URL"
echo "[+] Node ID   : $NODE_ID"
echo "[+] Node Port : $PORT"

# Install curl & ca-certificates if missing
if command -v apt-get &> /dev/null; then
  apt-get update -qq
  apt-get install -y -qq curl ca-certificates >/dev/null
fi

# Install Docker if missing
if ! command -v docker &> /dev/null; then
  echo "[+] Installing Docker..."
  curl -fsSL https://get.docker.com | sh
  systemctl enable docker >/dev/null 2>&1 || true
  systemctl start docker >/dev/null 2>&1 || true
else
  echo "[+] Docker is already installed."
fi

# Install Node.js 20 LTS if missing or too old
NODE_MAJOR=0
if command -v node &> /dev/null; then
  NODE_MAJOR=$(node -v | sed 's/v//' | cut -d. -f1)
fi
if [ "$NODE_MAJOR" -lt 18 ]; then
  echo "[+] Installing Node.js 20 LTS..."
  curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
  apt-get install -y nodejs
else
  echo "[+] Node.js $(node -v) is already installed."
fi

# Install PM2 if missing
if ! command -v pm2 &> /dev/null; then
  echo "[+] Installing PM2..."
  npm install -g pm2 >/dev/null
else
  echo "[+] PM2 is already installed."
fi

# Create Zorvix Node directory
INSTALL_DIR="/opt/zorvix-node"
mkdir -p "$INSTALL_DIR"
cd "$INSTALL_DIR"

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

// Bearer token guard for Docker daemon proxy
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

echo "[+] Installing agent dependencies..."
npm install --production --no-audit --no-fund

cat << ENVEOF > .env
PANEL_URL=$PANEL_URL
NODE_ID=$NODE_ID
NODE_TOKEN=$NODE_TOKEN
PORT=$PORT
ENVEOF
chmod 600 .env

echo "[+] Starting zorvix-node service with PM2..."
pm2 stop zorvix-node 2>/dev/null || true
pm2 delete zorvix-node 2>/dev/null || true
pm2 start agent.js --name zorvix-node
pm2 save
pm2 startup systemd -u root --hp /root >/dev/null 2>&1 || true

# Optional Cloudflare Tunnel
if [ -n "$CF_TOKEN" ]; then
  echo "[+] Installing cloudflared..."
  if ! command -v cloudflared &> /dev/null; then
    curl -fsSL --output cloudflared.deb https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64.deb
    dpkg -i cloudflared.deb
    rm -f cloudflared.deb
  fi
  cloudflared service install "$CF_TOKEN" || true
fi

# Give agent 2 seconds to register with the panel
sleep 2

echo "============================================"
echo "   Zorvix Node Connected & Running!         "
echo "============================================"
echo "  Node ID   : $NODE_ID"
echo "  Panel     : $PANEL_URL"
echo "  Port      : $PORT"
echo "  Status    : pm2 status zorvix-node"
echo "  Logs      : pm2 logs zorvix-node"
echo "============================================"
echo "Refresh your Zorvix Panel Nodes page — it should now show ONLINE."
