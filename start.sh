#!/bin/sh
set -eu
cd "$(dirname "$0")"
export HOST="${HOST:-127.0.0.1}" PORT="${PORT:-8764}" DB_PATH="${DB_PATH:-./data/culture.db}" DEMO_FALLBACK="${DEMO_FALLBACK:-1}"
BUN="${BUN_BIN:-$HOME/.local/opt/hackathon-tools/bin/bun}"
if [ ! -x "$BUN" ]; then BUN=bun; fi
exec "$BUN" backend/server.ts
