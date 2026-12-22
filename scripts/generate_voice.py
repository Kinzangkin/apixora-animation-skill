#!/usr/bin/env python3
"""
Generate Voice Actor Audio + Exact Word Timestamps from a project's storyboard.json.
Uses Microsoft Edge Neural TTS (edge-tts, 100% free, natural Indonesian & English voices).

Usage:
  python3 scripts/generate_voice.py projects/demo-city
"""

import asyncio
import json
import os
import subprocess
import sys
from pathlib import Path

import edge_tts
import edge_tts.communicate as _edge

# edge-tts only trusts certifi; also honour the machine's own CA file (company or cloud proxies). Verification stays on.
if os.environ.get("SSL_CERT_FILE") and hasattr(_edge, "SSL_CTX"):
    _edge.SSL_CTX.load_verify_locations(os.environ["SSL_CERT_FILE"])


def get_audio_duration(path: Path) -> float:
    res = subprocess.run(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(path),
        ],
        capture_output=True,
        text=True,
        check=True,
    )
    return float(res.stdout.strip())


async def synth_scene(text: str, voice: str, rate: str, pitch: str, out_mp3: Path):
    communicate = edge_tts.Communicate(text=text, voice=voice, rate=rate, pitch=pitch)
    word_events = []
    with open(out_mp3, "wb") as f:
        async for chunk in communicate.stream():
            if chunk["type"] == "audio":
                f.write(chunk["data"])
            elif chunk["type"] == "WordBoundary":
                start_s = chunk["offset"] / 10_000_000.0
                dur_s = chunk["duration"] / 10_000_000.0
                word_events.append(
                    {
                        "word": chunk["text"],
                        "start": round(start_s, 3),
                        "end": round(start_s + dur_s, 3),
                    }
                )
    return word_events


async def main():
    if len(sys.argv) < 2:
        print("Usage: python3 scripts/generate_voice.py <project_dir>")
        sys.exit(1)

    project_dir = Path(sys.argv[1]).resolve()
    sb_path = project_dir / "storyboard.json"
    if not sb_path.exists():
        print(f"Error: {sb_path} not found")
        sys.exit(1)

    storyboard = json.loads(sb_path.read_text(encoding="utf-8"))
    out_dir = project_dir / "output"
    parts_dir = out_dir / "voice_parts"
    parts_dir.mkdir(parents=True, exist_ok=True)

    default_voice = storyboard.get("voice", "id-ID-ArdiNeural")
    default_rate = storyboard.get("voiceRate", "+5%")
    default_pitch = storyboard.get("voicePitch", "+0Hz")
    scene_gap = float(storyboard.get("sceneGapSec", 0.25))

    scenes_timing = []
    all_words = []
    concat_entries = []
    cursor = 0.0

    # Create a tiny silence mp3 for natural pauses between scenes
    silence_mp3 = parts_dir / "silence.mp3"
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-f",
            "lavfi",
            "-i",
            "anullsrc=r=24000:cl=mono",
            "-t",
            str(scene_gap),
            "-q:a",
            "4",
            str(silence_mp3),
        ],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
        check=True,
    )

    for idx, scene in enumerate(storyboard.get("scenes", [])):
        text = scene.get("text", "").strip()
        voice = scene.get("voice", default_voice)
        rate = scene.get("voiceRate", default_rate)
        pitch = scene.get("voicePitch", default_pitch)
        part_mp3 = parts_dir / f"scene_{idx:02d}.mp3"

        if text:
            for attempt in range(4):  # the free service sometimes drops a connection: wait and try again
                try:
                    words = await synth_scene(text, voice, rate, pitch, part_mp3)
                    break
                except Exception as e:
                    if attempt == 3:
                        raise
                    print(f"  retry {attempt + 1}: {type(e).__name__}")
                    await asyncio.sleep(3 * (attempt + 1))
            dur = get_audio_duration(part_mp3)
            # Fallback word timing estimation if WordBoundary events are absent
            if not words:
                tokens = text.split()
                step = dur / max(1, len(tokens))
                words = [
                    {
                        "word": tok,
                        "start": round(i * step, 3),
                        "end": round((i + 1) * step, 3),
                    }
                    for i, tok in enumerate(tokens)
                ]
        else:
            dur = float(scene.get("duration", 2.0))
            words = []
            subprocess.run(
                [
                    "ffmpeg",
                    "-y",
                    "-f",
                    "lavfi",
                    "-i",
                    "anullsrc=r=24000:cl=mono",
                    "-t",
                    str(dur),
                    "-q:a",
                    "4",
                    str(part_mp3),
                ],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                check=True,
            )

        scene_start = cursor
        scene_end = cursor + dur + scene_gap
        for w in words:
            all_words.append(
                {
                    "word": w["word"],
                    "start": round(scene_start + w["start"], 3),
                    "end": round(scene_start + w["end"], 3),
                    "sceneIndex": idx,
                }
            )

        scenes_timing.append(
            {
                "index": idx,
                "start": round(scene_start, 3),
                "end": round(scene_end, 3),
                "duration": round(scene_end - scene_start, 3),
                "voice": voice,
            }
        )

        concat_entries.append(f"file '{part_mp3}'")
        concat_entries.append(f"file '{silence_mp3}'")
        cursor = scene_end

    concat_txt = parts_dir / "concat.txt"
    concat_txt.write_text("\n".join(concat_entries) + "\n", encoding="utf-8")

    final_voice = out_dir / "voice.mp3"
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-f",
            "concat",
            "-safe",
            "0",
            "-i",
            str(concat_txt),
            "-c:a",
            "libmp3lame",
            "-q:a",
            "2",
            str(final_voice),
        ],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
        check=True,
    )

    timings_data = {
        "totalDuration": round(cursor, 3),
        "scenes": scenes_timing,
        "words": all_words,
    }
    timings_path = out_dir / "timings.json"
    timings_path.write_text(json.dumps(timings_data, indent=2, ensure_ascii=False), encoding="utf-8")

    print(f"[Voice] Generated {final_voice} ({timings_data['totalDuration']}s, {len(all_words)} words)")


if __name__ == "__main__":
    asyncio.run(main())
