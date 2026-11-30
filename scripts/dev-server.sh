#!/usr/bin/env bash
set -euo pipefail

# Quick dev server restart helper
# Usage: ./scripts/dev-server.sh

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "${SCRIPT_DIR}/.."

docker compose up --build -d

echo "🌱 SproutShield dev servers running:"
echo "   Web: http://localhost:3000"
echo "   API: http://localhost:8000/docs"
