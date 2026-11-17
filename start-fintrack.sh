#!/bin/bash
APP_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$APP_DIR/server" || exit 1

# Hanya nyalakan server kalau belum jalan
if ! curl -s http://127.0.0.1:3000/api/health > /dev/null; then
  nohup npm start > /tmp/fintrack.log 2>&1 &
  for i in $(seq 1 20); do
    sleep 0.5
    curl -s http://127.0.0.1:3000/api/health > /dev/null && break
  done
fi

"$APP_DIR/backup-fintrack.sh" > /dev/null 2>&1
xdg-open http://localhost:3000