#!/usr/bin/env bash
# One-time setup for the animatic builder: a local Python venv with Kokoro TTS (Apache-2.0 weights),
# plus the model files from the kokoro-onnx GitHub release. Everything lands in tools/animatic/ (gitignored).
set -euo pipefail
cd "$(dirname "$0")"
python3 -m venv .venv
.venv/bin/pip install -q kokoro-onnx soundfile pillow numpy
mkdir -p models
for f in kokoro-v1.0.int8.onnx voices-v1.0.bin; do
  [ -s "models/$f" ] || curl -sSL -o "models/$f" "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/$f"
done
echo "ready: tools/animatic/.venv/bin/python tools/animatic/make_animatic.py series/dont-open-the-door/ep01"
