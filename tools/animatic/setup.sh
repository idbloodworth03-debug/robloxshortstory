#!/usr/bin/env bash
# One-time setup for the animatic builder: a local Python venv with Kokoro TTS (Apache-2.0 weights),
# plus the model files from the kokoro-onnx GitHub release. Everything lands in tools/animatic/ (gitignored).
set -euo pipefail
cd "$(dirname "$0")"
python3 -m venv .venv
.venv/bin/pip install -q kokoro-onnx soundfile pillow numpy sherpa-onnx
mkdir -p models
for f in kokoro-v1.0.int8.onnx voices-v1.0.bin; do
  [ -s "models/$f" ] || curl -sSL -o "models/$f" "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/$f"
done
# offline speech recognition for align_words.py (sherpa-onnx zipformer, Apache-2.0), int8 weights only
if [ ! -s models/asr-zipformer-en/encoder-epoch-99-avg-1.int8.onnx ]; then
  tmp=$(mktemp -d)
  curl -sSL -o "$tmp/z.tar.bz2" "https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-zipformer-en-2023-06-26.tar.bz2"
  tar xjf "$tmp/z.tar.bz2" -C "$tmp"
  mkdir -p models/asr-zipformer-en
  cp "$tmp"/sherpa-onnx-zipformer-en-2023-06-26/{encoder,decoder,joiner}-epoch-99-avg-1.int8.onnx "$tmp"/sherpa-onnx-zipformer-en-2023-06-26/tokens.txt models/asr-zipformer-en/
  rm -rf "$tmp"
fi
echo "ready: tools/animatic/.venv/bin/python tools/animatic/make_animatic.py series/dont-open-the-door/ep01"
