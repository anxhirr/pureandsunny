#!/usr/bin/env bash
# Daily database dump + uploads snapshot, kept for 14 days.
# Installed as a systemd timer (pureandsunny-backup.timer); runs as pureandsunny.
set -euo pipefail
set -a; source /etc/pureandsunny.env; set +a
DEST=/var/backups/pureandsunny
STAMP=$(date +%F_%H%M)
mkdir -p "$DEST/db" "$DEST/uploads"

pg_dump --format=custom --no-owner "$DATABASE_URL" > "$DEST/db/pureandsunny_$STAMP.dump"
# Uploads are content-addressed and never change, so a mirror is enough.
rsync -a "$UPLOADS_DIR/" "$DEST/uploads/"

find "$DEST/db" -name '*.dump' -mtime +14 -delete
echo "Backup ok: $DEST/db/pureandsunny_$STAMP.dump"
