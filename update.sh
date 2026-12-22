#!/bin/bash
# Zorvix Panel v1 — Updater

set -euo pipefail

APP_DIR="$(pwd)"
if [ ! -f "$APP_DIR/package.json" ] && [ -d "/opt/zorvix-panel" ]; then
  APP_DIR="/opt/zorvix-panel"
fi

echo "============================================"
echo "     Zorvix Panel v1 — Updating...          "
echo "============================================"

cd "$APP_DIR"

if [ -d ".git" ]; then
  echo "[+] Pulling latest changes from Git..."
  git fetch --all -q
  git pull --ff-only || git reset --hard origin/main
else
  echo "[!] Not a git repository, skipping git pull."
fi

echo "[+] Installing dependencies..."
npm install --no-audit --no-fund

echo "[+] Building Zorvix Panel..."
npm run build

if command -v pm2 &> /dev/null; then
  echo "[+] Restarting Zorvix Panel via PM2..."
  pm2 restart zorvix-panel 2>/dev/null || pm2 start "npx tsx server.ts" --name zorvix-panel --cwd "$APP_DIR"
  pm2 save
fi

echo "============================================"
echo "   Zorvix Panel updated successfully!       "
echo "============================================"
