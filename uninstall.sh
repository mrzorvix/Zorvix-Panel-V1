#!/bin/bash
# Zorvix Panel v1 — Uninstaller

set -euo pipefail

echo "============================================"
echo "     Zorvix Panel v1 — Uninstaller          "
echo "============================================"

if [ "$EUID" -ne 0 ]; then
  echo "[!] Please run as root (use sudo)."
  exit 1
fi

if command -v pm2 &> /dev/null; then
  echo "[+] Stopping and removing PM2 services..."
  pm2 stop zorvix-panel zorvix-dev zorvix-node 2>/dev/null || true
  pm2 delete zorvix-panel zorvix-dev zorvix-node 2>/dev/null || true
  pm2 save 2>/dev/null || true
fi

if command -v docker &> /dev/null; then
  echo "[+] Stopping Zorvix containers (if any)..."
  CONTAINERS=$(docker ps -aq --filter "name=zorvix-" 2>/dev/null || true)
  if [ -n "$CONTAINERS" ]; then
    docker rm -f $CONTAINERS 2>/dev/null || true
  fi
fi

for DIR in "/opt/zorvix-panel" "/opt/zorvix-node"; do
  if [ -d "$DIR" ]; then
    echo "[+] Removing $DIR..."
    rm -rf "$DIR"
  fi
done

echo "============================================"
echo "   Zorvix Panel removed successfully.       "
echo "============================================"
