#!/usr/bin/env bash
# Download Lighthouse Keeper model files into the Android app assets.
# The model is Apache 2.0: https://huggingface.co/Prosperitytech/lighthouse-keeper
set -euo pipefail

REPO="Prosperitytech/lighthouse-keeper"
ASSETS_DIR="$(cd "$(dirname "$0")/.." && pwd)/apps/child-android/app/src/main/assets"
mkdir -p "$ASSETS_DIR"

echo "Downloading Lighthouse Keeper into $ASSETS_DIR..."

# Use curl with -L to follow redirects and -f to fail on HTTP errors.
curl -fL "https://huggingface.co/$REPO/resolve/main/keeper.onnx" -o "$ASSETS_DIR/keeper.onnx"
curl -fL "https://huggingface.co/$REPO/resolve/main/keeper.spm" -o "$ASSETS_DIR/keeper.spm"

# Write a small metadata file matching what the Android loader expects.
cat > "$ASSETS_DIR/keeper.json" <<'JSON'
{
  "name": "lighthouse-keeper",
  "version": "0.3",
  "minRisk": 0.8
}
JSON

echo "Done. Files:"
ls -lh "$ASSETS_DIR"/keeper.*
