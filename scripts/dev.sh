#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

bash "${ROOT_DIR}/scripts/download-models.sh"

cleanup() {
  if [ -n "${AI_PID:-}" ]; then
    kill "${AI_PID}" 2>/dev/null || true
  fi
}
trap cleanup EXIT INT TERM

echo "Starting Rust face-service on http://127.0.0.1:8001 ..."
(cd "${ROOT_DIR}/face-service" && cargo run --release) &
AI_PID=$!

echo "Starting Next.js web app on http://localhost:3000 ..."
pnpm --dir "${ROOT_DIR}/web" dev
