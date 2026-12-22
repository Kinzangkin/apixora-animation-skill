#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

echo "=== Apixora Animation Studio Setup ==="

# 1. System tools: ffmpeg (audio/video) and jq (scripts/build_short.sh)
missing=()
for tool in ffmpeg jq; do command -v "$tool" >/dev/null 2>&1 || missing+=("$tool"); done
if [ "${#missing[@]}" -gt 0 ]; then
  echo "[1/3] Installing ${missing[*]}..."
  if command -v apt-get >/dev/null 2>&1; then
    SUDO=""; [ "$(id -u)" -eq 0 ] || SUDO="sudo"
    $SUDO apt-get update -qq && $SUDO apt-get install -y -qq "${missing[@]}"
  else
    echo "Please install manually: ${missing[*]} (e.g. brew install ${missing[*]})."
  fi
else
  echo "[1/3] ffmpeg and jq already installed."
fi

# 2. Python: edge-tts (free neural voices), numpy + scipy (soundtrack)
echo "[2/3] Installing edge-tts..."
pip3 install --quiet --upgrade edge-tts numpy scipy pyworld librosa

# 3. Node dependencies + a browser for rendering. A system Chrome/Chromium is just as good as Playwright's own.
echo "[3/3] Installing Node dependencies & Chromium..."
npm install --silent
find_browser() {
  local f
  for f in "${CHROMIUM_PATH:-}" "$(node -e "import('playwright').then((p) => console.log(p.chromium.executablePath()))" 2>/dev/null || true)" \
    /usr/bin/google-chrome /usr/bin/chromium /usr/bin/chromium-browser /opt/pw-browsers/chromium "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"; do
    if [ -n "$f" ] && [ -f "$f" ]; then echo "$f"; return 0; fi
  done
  return 1
}
if ! browser="$(find_browser)"; then
  npx playwright install chromium || true
  if ! browser="$(find_browser)"; then
    echo "ERROR: no Chromium found and the download failed. Install Chrome/Chromium, or set CHROMIUM_PATH=/path/to/chrome, then run setup.sh again." >&2
    exit 1
  fi
fi
echo "Browser: ${browser}"

echo "=== Setup complete! Try: npm run -s validate -- projects/demo-city ==="
