#!/usr/bin/env python3
"""
Procedural Cinematic SFX & Ambience Mixer (Zero External Sound Packs Required!)
Synthesizes ocean surf, storm rain/wind, thunderclaps, flint strikes, and magical firefly chimes,
then mixes them smoothly under the project's voice.mp3 using FFmpeg.

Usage:
  python3 scripts/generate_sfx_mix.py projects/penjaga-lampu-terakhir
"""

import json
import math
import random
import struct
import subprocess
import sys
import wave
from pathlib import Path


SAMPLE_RATE = 24000


def write_wav(path: Path, samples):
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        packed = bytearray()
        for s in samples:
            v = max(-1.0, min(1.0, s))
            packed.extend(struct.pack("<h", int(v * 32767)))
        wf.writeframes(bytes(packed))


def synth_ambience(duration: float, scenes: list):
    total = int(duration * SAMPLE_RATE)
    buf = [0.0] * total
    rng = random.Random(42)

    # Low-pass filtered pink-ish noise state for ocean surf & rain
    lp_ocean = 0.0
    lp_rain = 0.0
    lp_thunder = 0.0

    # Pre-schedule thunderclaps & flint strikes from scene beats
    thunder_times = [38.5, 42.1, 45.7, 49.3]
    strike_times = [48.15, 49.35, 50.35, 50.85, 51.35, 51.85]
    chime_notes = [523.25, 659.25, 783.99, 1046.5, 1318.5]  # C5, E5, G5, C6, E6

    for i in range(total):
        t = i / SAMPLE_RATE
        white = rng.uniform(-1.0, 1.0)

        # Gentle ocean surf swell (always subtly present on coast)
        lp_ocean = lp_ocean * 0.985 + white * 0.015
        wave_env = 0.35 + 0.65 * (0.5 + 0.5 * math.sin(t * 0.72))
        sample = lp_ocean * 0.22 * wave_env

        # Storm rain & wind (37.5s - 64.5s)
        if 37.2 <= t <= 65.0:
            rain_env = min(1.0, (t - 37.2) / 1.5) * min(1.0, (65.0 - t) / 2.5)
            lp_rain = lp_rain * 0.72 + white * 0.28
            sample += lp_rain * 0.14 * rain_env

        # Thunder rumbles
        for tt in thunder_times:
            dt = t - tt
            if 0.0 <= dt < 2.6:
                lp_thunder = lp_thunder * 0.992 + white * 0.008
                env = math.exp(-dt * 1.4) * (1.0 - math.exp(-dt * 30.0))
                sample += lp_thunder * 1.35 * env

        # Flint/match strike crisp clicks
        for st in strike_times:
            dt = t - st
            if 0.0 <= dt < 0.09:
                env = math.exp(-dt * 42.0)
                sample += white * 0.22 * env

        # Magical warm firefly chimes & pad (66.5s - 118.5s)
        if 66.5 <= t <= 118.5:
            pad_env = min(1.0, (t - 66.5) / 4.0) * min(1.0, (118.5 - t) / 3.0)
            pad = (
                math.sin(2 * math.pi * 261.63 * t) * 0.025
                + math.sin(2 * math.pi * 329.63 * t) * 0.020
                + math.sin(2 * math.pi * 392.00 * t) * 0.018
            )
            sample += pad * pad_env
            # Sparkling bell chimes on firefly arrival
            if 73.5 <= t <= 92.0:
                beat = (t - 73.5) * 2.2
                frac = beat - int(beat)
                note = chime_notes[int(beat) % len(chime_notes)]
                sample += math.sin(2 * math.pi * note * t) * math.exp(-frac * 7.5) * 0.045

        buf[i] = sample
    return buf


def main():
    if len(sys.argv) < 2:
        print("Usage: python3 scripts/generate_sfx_mix.py <project_dir>")
        sys.exit(1)

    project_dir = Path(sys.argv[1]).resolve()
    out_dir = project_dir / "output"
    timings_path = out_dir / "timings.json"
    voice_path = out_dir / "voice.mp3"
    if not timings_path.exists():
        print("Run generate_voice.py or srt_to_timings.py first.")
        sys.exit(1)

    timings = json.loads(timings_path.read_text(encoding="utf-8"))
    duration = float(timings.get("totalDuration", 30.0))
    sfx_wav = out_dir / "sfx_bed.wav"
    samples = synth_ambience(duration, timings.get("scenes", []))
    write_wav(sfx_wav, samples)

    if voice_path.exists():
        mixed_mp3 = out_dir / "voice_mixed.mp3"
        subprocess.run(
            [
                "ffmpeg", "-y",
                "-i", str(voice_path),
                "-i", str(sfx_wav),
                "-filter_complex", "[0:a]volume=1.0[v];[1:a]volume=0.55[s];[v][s]amix=inputs=2:duration=first:dropout_transition=2[out]",
                "-map", "[out]",
                "-c:a", "libmp3lame", "-q:a", "2",
                str(mixed_mp3),
            ],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            check=True,
        )
        print(f"[SFX] Mixed narration + procedural SFX -> {mixed_mp3}")
    else:
        print(f"[SFX] Generated procedural SFX bed -> {sfx_wav}")


if __name__ == "__main__":
    main()
