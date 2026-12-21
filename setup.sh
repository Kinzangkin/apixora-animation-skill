#!/usr/bin/env bash
set -euo pipefail

echo "=== Apixora Animation Studio Setup ==="

# 1. Check / install ffmpeg if missing (Ubuntu/Debian)
if ! command -v ffmpeg >/dev/null 2>&1; then
  echo "[1/3] Installing ffmpeg..."
  if command -v apt-get >/dev/null 2>&1; then
    sudo apt-get update -qq && sudo apt-get install -y -qq ffmpeg
  else
    echo "Please install ffmpeg manually (e.g. brew install ffmpeg)."
  fi
else
  echo "[1/3] ffmpeg already installed."
fi

# 2. Install Python TTS (edge-tts — free neural voices for Indonesian/English)
echo "[2/3] Installing edge-tts..."
pip3 install --quiet --upgrade edge-tts numpy scipy

# 3. Install Node dependencies & Playwright Chromium
echo "[3/3] Installing Node dependencies & Chromium..."
npm install --silent
npx playwright install chromium

echo "=== Setup complete! Run: ./scripts/build_short.sh projects/demo-city ==="
