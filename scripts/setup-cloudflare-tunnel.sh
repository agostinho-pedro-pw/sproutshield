#!/usr/bin/env bash
set -euo pipefail

# SproutShield Cloudflare Tunnel setup helper
# Run this on the machine that hosts SproutShield.
# Prerequisites:
#   - A domain added to a free Cloudflare account
#   - Docker Compose running SproutShield locally on ports 8000 and 3000
#   - cloudflared installed (this script will attempt to install it on Ubuntu/Debian)

DOMAIN=""
TUNNEL_NAME="sproutshield"
API_SUBDOMAIN="api"
APP_SUBDOMAIN="app"

print_usage() {
  cat <<EOF
Usage: $0 --domain yourdomain.com [--name sproutshield] [--api api] [--app app]

Options:
  --domain    Your Cloudflare-managed domain (required)
  --name      Tunnel name (default: sproutshield)
  --api       API subdomain (default: api)
  --app       Dashboard subdomain (default: app)
  --help      Show this help
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --domain) DOMAIN="$2"; shift 2 ;;
    --name) TUNNEL_NAME="$2"; shift 2 ;;
    --api) API_SUBDOMAIN="$2"; shift 2 ;;
    --app) APP_SUBDOMAIN="$2"; shift 2 ;;
    --help) print_usage; exit 0 ;;
    *) echo "Unknown option: $1"; print_usage; exit 1 ;;
  esac
done

if [[ -z "$DOMAIN" ]]; then
  echo "ERROR: --domain is required."
  print_usage
  exit 1
fi

if ! command -v cloudflared &>/dev/null; then
  echo "cloudflared not found. Attempting to install on Ubuntu/Debian..."
  if command -v apt-get &>/dev/null; then
    sudo mkdir -p --mode=0755 /usr/share/keyrings
    curl -fsSL https://pkg.cloudflare.com/cloudflare-main.gpg | sudo tee /usr/share/keyrings/cloudflare-main.gpg >/dev/null
    echo "deb [signed-by=/usr/share/keyrings/cloudflare-main.gpg] https://pkg.cloudflare.com/cloudflared jammy main" | sudo tee /etc/apt/sources.list.d/cloudflared.list
    sudo apt-get update
    sudo apt-get install -y cloudflared
  else
    echo "ERROR: Please install cloudflared manually from https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/"
    exit 1
  fi
fi

echo "Logging in to Cloudflare (opens browser)..."
cloudflared tunnel login

echo "Creating tunnel: $TUNNEL_NAME"
cloudflared tunnel create "$TUNNEL_NAME" || true

TUNNEL_ID=$(cloudflared tunnel list --output=json | python3 -c "import sys, json; data=json.load(sys.stdin); print(next((t['id'] for t in data if t['name']=='$TUNNEL_NAME'), ''))")
if [[ -z "$TUNNEL_ID" ]]; then
  echo "ERROR: Could not determine tunnel ID. Check 'cloudflared tunnel list'."
  exit 1
fi

echo "Tunnel ID: $TUNNEL_ID"

HOME_DIR="$HOME"
CREDS_FILE="$HOME_DIR/.cloudflared/$TUNNEL_ID.json"
CONFIG_FILE="$HOME_DIR/.cloudflared/$TUNNEL_NAME.yml"

API_HOST="$API_SUBDOMAIN.$DOMAIN"
APP_HOST="$APP_SUBDOMAIN.$DOMAIN"

cat > "$CONFIG_FILE" <<EOF
tunnel: $TUNNEL_ID
credentials-file: $CREDS_FILE

ingress:
  - hostname: $API_HOST
    service: http://localhost:8000
  - hostname: $APP_HOST
    service: http://localhost:3000
  - service: http_status:404
EOF

echo "Config written to: $CONFIG_FILE"

echo "Creating DNS routes..."
cloudflared tunnel route dns "$TUNNEL_NAME" "$API_HOST" || true
cloudflared tunnel route dns "$TUNNEL_NAME" "$APP_HOST" || true

echo "Installing systemd service..."
if command -v systemctl &>/dev/null; then
  sudo cloudflared service install || true
  sudo systemctl edit --full --force cloudflared <<EOF2
[Unit]
Description=cloudflared
After=network-online.target
Wants=network-online.target

[Service]
TimeoutStartSec=5
StartLimitInterval=86400
StartLimitBurst=10
ExecStart=/usr/bin/cloudflared tunnel --config $CONFIG_FILE run $TUNNEL_ID
Restart=always
RestartSec=15

[Install]
WantedBy=multi-user.target
EOF2
  sudo systemctl daemon-reload
  sudo systemctl enable --now cloudflared
else
  echo "systemd not found. Start the tunnel manually with:"
  echo "  cloudflared tunnel --config $CONFIG_FILE run $TUNNEL_ID"
fi

cat <<EOF

============================================
Cloudflare Tunnel setup complete!
============================================

API backend:    https://$API_HOST
Web dashboard:  https://$APP_HOST

Add these to your docker-compose.override.yml:

services:
  server:
    environment:
      - PUBLIC_API_URL=https://$API_HOST
      - CORS_ORIGINS=["https://$APP_HOST"]
  web:
    environment:
      - NEXT_PUBLIC_API_URL=https://$API_HOST

Then restart SproutShield:
  docker compose down && docker compose up -d

IMPORTANT: back up $CREDS_FILE
============================================
EOF
