#!/bin/bash
APP_DIR="$(cd "$(dirname "$0")" && pwd)"
DB="$APP_DIR/server/prisma/dev.db"
DEST="${FINTRACK_BACKUP_DIR:-$HOME/FinTrack-Backup}"

mkdir -p "$DEST"
STAMP="$(date +%Y-%m-%d_%H%M%S)"

if command -v sqlite3 > /dev/null; then
  sqlite3 "$DB" ".backup '$DEST/dev_$STAMP.db'"
else
  cp "$DB" "$DEST/dev_$STAMP.db"
fi

# Simpan 30 backup terakhir saja
ls -1t "$DEST"/dev_*.db | tail -n +31 | xargs -r rm --

echo "Backup tersimpan: $DEST/dev_$STAMP.db"