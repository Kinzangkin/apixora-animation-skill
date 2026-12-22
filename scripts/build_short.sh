#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="${1:-projects/demo-city}"
shift || true # the rest (e.g. --format 16:9) goes to the renderer
echo "=== Building Short Video: ${PROJECT_DIR} ==="

if jq -e '.srtFile != null' "${PROJECT_DIR}/storyboard.json" >/dev/null 2>&1; then
  echo "[Mode] External Audio + SRT-Sync detected"
  python3 scripts/srt_to_timings.py "${PROJECT_DIR}"
else
  echo "[Mode] Auto Voice Actor TTS (edge-tts)"
  python3 scripts/generate_voice.py "${PROJECT_DIR}"
fi

# Music, ambience and sound effects (skipped when the storyboard has no "sound")
python3 scripts/make_soundtrack.py "${PROJECT_DIR}"

node scripts/render_video.mjs "${PROJECT_DIR}" "$@"
echo "=== Finished! Output in ${PROJECT_DIR}/output/ ==="
