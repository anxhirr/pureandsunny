#!/usr/bin/env bash
# Pulls the latest code, builds, migrates and restarts. Run on the server as the
# pureandsunny user from /var/www/pureandsunny:   ./deploy/deploy.sh
set -euo pipefail
cd "$(dirname "$0")/.."
set -a; source /etc/pureandsunny.env; set +a

echo "→ git pull"
git pull --ff-only

echo "→ bun install"
bun install --frozen-lockfile

echo "→ build"
bun run build

echo "→ migrate"
bun scripts/migrate.ts

echo "→ restart"
sudo /usr/bin/systemctl restart pureandsunny
sleep 2
if curl -fsS -o /dev/null "http://127.0.0.1:${PORT:-3000}/api/site"; then
  echo "✓ Live"
else
  echo "✗ Health check failed — journalctl -u pureandsunny -n 50" >&2
  exit 1
fi
