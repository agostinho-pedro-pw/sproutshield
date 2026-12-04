#!/usr/bin/env bash
# Download Lighthouse Keeper model files.
# The model is Apache 2.0: https://huggingface.co/Prosperitytech/lighthouse-keeper
set -euo pipefail

REPO="Prosperitytech/lighthouse-keeper"
REPO_ROOT="$(cd "$(dirname "$0")/.." && pwd)"

# Default destinations.
ANDROID_ASSETS_DIR="$REPO_ROOT/apps/child-android/app/src/main/assets"
WINDOWS_MODELS_DIR="$REPO_ROOT/keeper"

# Allow user to override the output directory.
OUTPUT_DIR="${1:-}"

if [[ -n "$OUTPUT_DIR" ]]; then
    DESTS=("$OUTPUT_DIR")
else
    DESTS=("$ANDROID_ASSETS_DIR" "$WINDOWS_MODELS_DIR")
fi

mkdir -p "${DESTS[@]}"

echo "Downloading Lighthouse Keeper into ${DESTS[*]}..."

for DEST in "${DESTS[@]}"; do
    curl -fL "https://huggingface.co/$REPO/resolve/main/keeper.onnx" -o "$DEST/keeper.onnx"
    curl -fL "https://huggingface.co/$REPO/resolve/main/keeper.spm" -o "$DEST/keeper.spm"
    cat > "$DEST/keeper.json" <<'JSON'
{
  "name": "lighthouse-keeper",
  "version": "0.3",
  "minRisk": 0.8
}
JSON
done

# Also download the secondary toxicity model (MiniLMv2-toxic-jigsaw-onnx, Apache 2.0, ~21.8 MB)
# into all target destinations (Windows and Android) so both apps use the same ensemble.
TOXIC_REPO="minuva/MiniLMv2-toxic-jigsaw-onnx"
echo "Downloading MiniLMv2-toxic-jigsaw-onnx into ${DESTS[*]}..."
for DEST in "${DESTS[@]}"; do
    curl -fL "https://huggingface.co/$TOXIC_REPO/resolve/main/model_optimized_quantized.onnx" -o "$DEST/toxic.onnx"
    curl -fL "https://huggingface.co/$TOXIC_REPO/resolve/main/vocab.txt" -o "$DEST/toxic-vocab.txt"
done

echo "Done. Files:"
for DEST in "${DESTS[@]}"; do
    ls -lh "$DEST"/keeper.* "$DEST"/toxic* 2>/dev/null || true
done
