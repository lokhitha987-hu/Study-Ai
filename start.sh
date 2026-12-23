#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "=== Study AI — Starting ==="

if [ ! -d "$ROOT_DIR/backend/.venv" ]; then
  echo "Creating Python virtual environment..."
  python3 -m venv "$ROOT_DIR/backend/.venv"
  "$ROOT_DIR/backend/.venv/bin/pip" install -r "$ROOT_DIR/backend/requirements.txt"
fi

if [ ! -d "$ROOT_DIR/frontend/dist" ]; then
  echo "Building React frontend..."
  npm --prefix "$ROOT_DIR/frontend" install
  npm --prefix "$ROOT_DIR/frontend" run build
fi

cd "$ROOT_DIR/backend"
exec "$ROOT_DIR/backend/.venv/bin/python3" app.py
