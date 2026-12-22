#!/usr/bin/env python3
"""
One continuous automatic narration for the SRT track: narasi.txt -> narasi.mp3 + subtitle.srt with real word times.
Paragraphs are spoken in one breath, so it sounds far less chopped than one clip per scene.

  python3 scripts/narrate.py projects/<slug> [--voice id-ID-ArdiNeural] [--rate +0%] [--gap 0.55]
Then: python3 scripts/srt_to_timings.py projects/<slug>
"""
import argparse, asyncio, hashlib, json, os, re, subprocess, tempfile
from pathlib import Path
import edge_tts
import numpy as np
from scipy.io import wavfile
import edge_tts.communicate as _edge

if os.environ.get("SSL_CERT_FILE") and hasattr(_edge, "SSL_CTX"):
    _edge.SSL_CTX.load_verify_locations(os.environ["SSL_CERT_FILE"])

ap = argparse.ArgumentParser()
ap.add_argument("project"); ap.add_argument("--voice", default="id-ID-ArdiNeural"); ap.add_argument("--rate", default="+0%")
ap.add_argument("--pitch", default="+0Hz"); ap.add_argument("--gap", type=float, default=0.35, help="extra silence between paragraphs")
ap.add_argument("--max-pause", type=float, default=0.42, help="longer silences between sentences are shortened to this")
a = ap.parse_args()
proj = Path(a.project).resolve()
paras = [p.strip() for p in re.split(r"\n\s*\n", (proj / "narasi.txt").read_text(encoding="utf-8")) if p.strip()]
parts = proj / "output" / "narasi_parts"; parts.mkdir(parents=True, exist_ok=True)
slots = asyncio.Semaphore(3)
sh = lambda *c: subprocess.run(c, check=True, capture_output=True, text=True).stdout
key = lambda w: re.sub(r"[\W_]", "", w).lower()


async def speak(text, tries=6):
    """Finished paragraphs are kept, so a retry or a small text change only records what is new."""
    f = parts / (hashlib.sha1(f"{a.voice}{a.rate}{a.pitch}{text}".encode()).hexdigest()[:16] + ".mp3"); j = f.with_suffix(".json")
    if j.exists(): return f, json.loads(j.read_text())
    for n in range(tries):
        try:
            async with slots: ev = await asyncio.wait_for(speak_once(text, f), 25)
            j.write_text(json.dumps(ev)); return f, ev
        except Exception as e:  # the free service drops a connection now and then
            print(f"  suara gagal ({type(e).__name__}), coba lagi", flush=True)
            if n == tries - 1: raise
            await asyncio.sleep(2 + n)


async def speak_once(text, out):
    ev = []
    with open(out, "wb") as f:
        async for c in edge_tts.Communicate(text, a.voice, rate=a.rate, pitch=a.pitch, boundary="WordBoundary").stream():
            if c["type"] == "audio": f.write(c["data"])
            elif c["type"] == "WordBoundary": ev.append((c["text"], c["offset"] / 1e7, (c["offset"] + c["duration"]) / 1e7))
    return ev


def align(text, ev):
    """Give every written token (with its punctuation) the time of the spoken word(s) it contains."""
    out, i = [], 0
    for tok in text.split():
        want, got, first = key(tok), "", i
        while i < len(ev) and len(got) < len(want): got += key(ev[i][0]); i += 1
        if want and got != want: raise SystemExit(f'Kata "{tok}" tidak cocok dengan suara ("{got}"). Tulis angka dan singkatan dengan huruf.')
        if want: out.append([tok, ev[first][1], ev[i - 1][2]])
    return out


def stamp(t): ms = round(t * 1000); return f"{ms // 3600000:02}:{ms // 60000 % 60:02}:{ms // 1000 % 60:02},{ms % 1000:03}"


async def main():
    words, cursor = [], 0.0
    clips = await asyncio.gather(*(speak(p) for p in paras))
    with tempfile.TemporaryDirectory() as td:
        wavs = []
        for n, p in enumerate(paras):
            (mp3, ev), wav = clips[n], f"{td}/{n}.wav"
            ev = align(p, ev)
            end = ev[-1][2] + (0.25 if n < len(paras) - 1 else 0.6)
            sh("ffmpeg", "-y", "-i", str(mp3), "-af", f"apad=pad_dur={a.gap + 2},atrim=0:{end + a.gap}", "-ar", "44100", "-ac", "1", wav)
            sr, x = wavfile.read(wav); keep, last, shift, marks = [], 0, 0.0, []
            for i, (w, s0, e0) in enumerate(ev):
                extra = s0 - ev[i - 1][2] - a.max_pause if i else 0
                if extra > 0.02:  # cut the middle of the silence, never a word
                    mid = ev[i - 1][2] + a.max_pause * 0.6; keep.append(x[last:int(mid * sr)]); last = int((mid + extra) * sr); shift += extra
                marks.append([w, s0 - shift + cursor, e0 - shift + cursor])
            x = np.concatenate(keep + [x[last:]]); wavfile.write(wav, sr, x); words += marks; cursor += len(x) / sr
            wavs.append(wav)
        lst = Path(td) / "l.txt"; lst.write_text("".join(f"file '{w}'\n" for w in wavs))
        sh("ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(lst), "-b:a", "160k", str(proj / "narasi.mp3"))
    cues, cur = [], []
    for w in words:
        cur.append(w)
        if re.search(r"[.,!?:…]$", w[0]) or len(cur) >= 5: cues.append(cur); cur = []
    if cur: cues.append(cur)
    (proj / "subtitle.srt").write_text("\n".join(f"{i + 1}\n{stamp(c[0][1])} --> {stamp(c[-1][2])}\n{' '.join(w[0] for w in c)}\n" for i, c in enumerate(cues)), encoding="utf-8")
    print(f"narasi.mp3 + subtitle.srt: {cursor:.1f} dtk, {len(words)} kata, {len(cues)} baris")

asyncio.run(main())
