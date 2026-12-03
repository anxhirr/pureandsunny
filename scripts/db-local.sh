#!/usr/bin/env bash
# Local dev Postgres (project-local cluster on port 5433, no password, trust auth).
set -euo pipefail
export LC_ALL=en_US.UTF-8 LANG=en_US.UTF-8
PGBIN="${PGBIN:-/opt/homebrew/opt/postgresql@17/bin}"
DIR="$(cd "$(dirname "$0")/.." && pwd)/.data/pg"
PORT="${PGPORT:-5433}"
if [ ! -d "$DIR" ]; then
  mkdir -p "$DIR"
  "$PGBIN/initdb" -D "$DIR" -U postgres --auth=trust -E UTF8 --locale=C >/dev/null
fi
if ! "$PGBIN/pg_ctl" -D "$DIR" status >/dev/null 2>&1; then
  "$PGBIN/pg_ctl" -D "$DIR" -o "-p $PORT -k /tmp" -l "$DIR/../pg.log" start >/dev/null
fi
"$PGBIN/psql" -h localhost -p "$PORT" -U postgres -tc "select 1 from pg_database where datname='pureandsunny'" | grep -q 1 \
  || "$PGBIN/createdb" -h localhost -p "$PORT" -U postgres pureandsunny
"$PGBIN/psql" -h localhost -p "$PORT" -U postgres -tc "select 1 from pg_database where datname='pureandsunny_test'" | grep -q 1 \
  || "$PGBIN/createdb" -h localhost -p "$PORT" -U postgres pureandsunny_test
echo "Postgres ready: postgres://postgres@localhost:$PORT/pureandsunny"
