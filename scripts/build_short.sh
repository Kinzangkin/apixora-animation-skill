#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="${1:-projects/demo-city}"
echo "=== Building Short Video: ${PROJECT_DIR} ==="
python3 scripts/generate_voice.py "${PROJECT_DIR}"
node scripts/render_video.mjs "${PROJECT_DIR}"
echo "=== Finished! Output in ${PROJECT_DIR}/output/ ==="
