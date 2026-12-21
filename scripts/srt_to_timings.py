#!/usr/bin/env python3
"""
Convert an existing .srt subtitle file + external narration audio (.mp3/.wav)
into output/timings.json and output/voice.mp3 for exact millisecond-synced rendering.

Usage:
  python3 scripts/srt_to_timings.py projects/penjaga-lampu-terakhir
"""

import json
import re
import shutil
import subprocess
import sys
from pathlib import Path


TIME_RE = re.compile(r"(\d+):(\d+):(\d+),(\d+)\s*-->\s*(\d+):(\d+):(\d+),(\d+)")


def to_seconds(h, m, s, ms) -> float:
    return int(h) * 3600 + int(m) * 60 + int(s) + int(ms) / 1000.0


def parse_srt(path: Path):
    text = path.read_text(encoding="utf-8-sig")
    blocks = re.split(r"\r?\n\r?\n+", text.strip())
    cues = []
    for block in blocks:
        lines = [ln.strip() for ln in block.splitlines() if ln.strip()]
        if len(lines) < 2:
            continue
        match = None
        text_start_idx = 0
        for idx, ln in enumerate(lines):
            m = TIME_RE.search(ln)
            if m:
                match = m
                text_start_idx = idx + 1
                break
        if not match:
            continue
        start = to_seconds(*match.groups()[:4])
        end = to_seconds(*match.groups()[4:])
        caption = " ".join(lines[text_start_idx:]).strip()
        if caption:
            cues.append({"start": round(start, 3), "end": round(end, 3), "text": caption})
    return cues


def cues_to_words(cues):
    words = []
    for cue_idx, cue in enumerate(cues):
        tokens = cue["text"].split()
        if not tokens:
            continue
        dur = max(0.05, cue["end"] - cue["start"])
        weights = [max(1, len(re.sub(r"[^\w]", "", tok))) for tok in tokens]
        total_w = sum(weights)
        cursor = cue["start"]
        for tok, w in zip(tokens, weights):
            w_dur = dur * (w / total_w)
            words.append(
                {
                    "word": tok,
                    "start": round(cursor, 3),
                    "end": round(cursor + w_dur, 3),
                    "cueIndex": cue_idx,
                }
            )
            cursor += w_dur
    return words


def probe_duration(audio_path: Path) -> float:
    res = subprocess.run(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(audio_path),
        ],
        capture_output=True,
        text=True,
        check=True,
    )
    return float(res.stdout.strip())


def main():
    if len(sys.argv) < 2:
        print("Usage: python3 scripts/srt_to_timings.py <project_dir>")
        sys.exit(1)

    repo_root = Path(__file__).resolve().parent.parent
    project_dir = Path(sys.argv[1]).resolve()
    sb_path = project_dir / "storyboard.json"
    if not sb_path.exists():
        print(f"Error: {sb_path} not found")
        sys.exit(1)

    sb = json.loads(sb_path.read_text(encoding="utf-8"))
    out_dir = project_dir / "output"
    out_dir.mkdir(parents=True, exist_ok=True)

    srt_rel = sb.get("srtFile", "subtitle.srt")
    srt_path = (project_dir / srt_rel) if (project_dir / srt_rel).exists() else (repo_root / srt_rel)
    if not srt_path.exists():
        print(f"Error: SRT file not found at {srt_path}")
        sys.exit(1)

    audio_rel = sb.get("audioFile")
    audio_src = None
    if audio_rel:
        cand1 = project_dir / audio_rel
        cand2 = repo_root / audio_rel
        audio_src = cand1 if cand1.exists() else (cand2 if cand2.exists() else None)

    cues = parse_srt(srt_path)
    words = cues_to_words(cues)

    total_duration = cues[-1]["end"] + 1.0 if cues else 10.0
    if audio_src and audio_src.exists():
        out_voice = out_dir / "voice.mp3"
        shutil.copy2(audio_src, out_voice)
        try:
            audio_dur = probe_duration(out_voice)
            total_duration = max(total_duration, audio_dur)
        except Exception:
            pass

    # Build scene timings from storyboard explicit start/end timestamps
    scenes_timing = []
    for idx, sc in enumerate(sb.get("scenes", [])):
        s_start = float(sc.get("start", 0.0))
        if "end" in sc:
            s_end = float(sc["end"])
        elif idx + 1 < len(sb["scenes"]) and "start" in sb["scenes"][idx + 1]:
            s_end = float(sb["scenes"][idx + 1]["start"])
        else:
            s_end = total_duration
        scenes_timing.append(
            {
                "index": idx,
                "id": sc.get("id", f"scene_{idx}"),
                "start": round(s_start, 3),
                "end": round(s_end, 3),
                "duration": round(max(0.1, s_end - s_start), 3),
            }
        )

    timings_data = {
        "source": "srt",
        "totalDuration": round(total_duration, 3),
        "scenes": scenes_timing,
        "cues": cues,
        "words": words,
    }
    timings_path = out_dir / "timings.json"
    timings_path.write_text(json.dumps(timings_data, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"[SRT-Sync] Generated {timings_path} ({timings_data['totalDuration']}s, {len(cues)} cues, {len(words)} words)")


if __name__ == "__main__":
    main()
