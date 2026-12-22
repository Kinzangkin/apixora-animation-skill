#!/usr/bin/env python3
"""
One continuous automatic narration for the SRT track: narasi.txt -> narasi.mp3 + subtitle.srt with real word times.
Without marks, paragraphs are spoken in one breath. For a performance instead of a reading, direct every sentence:
  [berat] Hari pertama. (0.4) [bisik] Langit penuh bintang.      [mood] before a phrase, (seconds) of silence after it
Moods: biasa, berat, pelan, bisik, tegang, cepat, tanya, cerah, kaget. New take, same words: scripts/retime.py moves every scene and sound.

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
slots = asyncio.Semaphore(1)  # one at a time: parallel requests make the free service stall
sh = lambda *c: subprocess.run(c, check=True, capture_output=True, text=True).stdout
key = lambda w: re.sub(r"[\W_]", "", w).lower()


# rate %, pitch Hz, volume dB relative to --rate / --pitch
MOODS = {"biasa": (0, 0, 0), "berat": (-15, -13, 1.5), "pelan": (-13, -4, -1), "bisik": (-10, -9, -4.5), "tegang": (9, 5, 1), "cepat": (13, 3, 0), "tanya": (-3, 13, 0.5), "cerah": (4, 15, 0.5), "kaget": (10, 22, 2.5)}
num = lambda v: float(re.sub(r"[^-+.\d]", "", v))


def takes(p):
    """'[mood] text (pause)' ... -> [(mood, text, pause)]"""
    out = []
    for mood, text, pause in re.findall(r"\[(\w+)\]\s*([^\[(]+?)\s*(?:\(([\d.]+)\))?\s*(?=\[|$)", p):
        if mood not in MOODS: raise SystemExit(f"Mood [{mood}] tidak ada. Pilihan: {', '.join(MOODS)}")
        out.append((mood, text, float(pause) if pause else 0.28 if re.search(r"[.!?…]$", text) else 0.10))
    return out


async def speak(text, tries=12, mood="biasa"):
    """Finished paragraphs are kept, so a retry or a small text change only records what is new."""
    f = parts / (hashlib.sha1(f"{a.voice}{a.rate}{a.pitch}{'' if mood == 'biasa' else mood + str(MOODS[mood][:2])}{text}".encode()).hexdigest()[:16] + ".mp3"); j = f.with_suffix(".json")
    if j.exists(): return f, json.loads(j.read_text())
    for n in range(tries):
        try:
            async with slots: ev = await asyncio.wait_for(speak_once(text, f, mood), 6)
            j.write_text(json.dumps(ev)); return f, ev
        except Exception as e:  # the free service drops a connection now and then
            print(f"  suara gagal ({type(e).__name__}), coba lagi", flush=True)
            if n == tries - 1: raise
            await asyncio.sleep(min(4, 0.5 + n))


async def speak_once(text, out, mood):
    r, p, _ = MOODS[mood]
    ev = []
    with open(out, "wb") as f:
        async for c in edge_tts.Communicate(text, a.voice, rate=f"{num(a.rate) + r:+.0f}%", pitch=f"{num(a.pitch) + p:+.0f}Hz", boundary="WordBoundary").stream():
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


def write(words, total):
    cues, cur = [], []
    for w in words:
        cur.append(w)
        if re.search(r"[.,!?:…]$", w[0]) or len(cur) >= 5: cues.append(cur); cur = []
    if cur: cues.append(cur)
    (proj / "subtitle.srt").write_text("\n".join(f"{i + 1}\n{stamp(c[0][1])} --> {stamp(c[-1][2])}\n{' '.join(w[0] for w in c)}\n" for i, c in enumerate(cues)), encoding="utf-8")
    print(f"narasi.mp3 + subtitle.srt: {total:.1f} dtk, {len(words)} kata, {len(cues)} baris")


# how much wider the melody of a phrase becomes (1 = as recorded): this is what makes a flat voice sound involved
MELODY = {"biasa": 1.35, "berat": 1.3, "pelan": 1.35, "bisik": 1.2, "tegang": 1.5, "cepat": 1.45, "tanya": 1.5, "cerah": 1.5, "kaget": 1.6}


def livelier(x, sr, k):
    """Stretch the pitch curve around its own middle; length and timbre stay the same. Needs: pip install pyworld"""
    try: import pyworld as pw
    except ImportError: print("  pyworld belum terpasang: intonasi tidak diperlebar"); return x
    y = x.astype(np.float64); f, t = pw.harvest(y, sr, f0_floor=60, f0_ceil=320); v = f > 0
    if v.sum() < 8: return x
    mid = np.median(np.log(f[v])); g = f.copy(); d = np.log(f[v]) - mid
    g[v] = np.exp(mid + 0.42 * np.tanh(d * k / 0.42))  # soft limit, about 7 semitones
    return pw.synthesize(g, pw.cheaptrick(y, f, t, sr), pw.d4c(y, f, t, sr), sr)[: len(x)].astype(np.float32)


async def perform(plan):
    clips = await asyncio.gather(*(speak(t, mood=m) for m, t, _ in plan))
    sr, words, out, n = 44100, [], [], 0
    with tempfile.TemporaryDirectory() as td:
        for (mood, text, pause), (mp3, ev) in zip(plan, clips):
            wav = f"{td}/x.wav"; sh("ffmpeg", "-y", "-i", str(mp3), "-ar", str(sr), "-ac", "1", wav)
            x = wavfile.read(wav)[1].astype(np.float32) / 32768; marks = align(text, ev); x = livelier(x, sr, MELODY[mood])
            i0, i1 = max(0, int((marks[0][1] - 0.05) * sr)), min(len(x), int((marks[-1][2] + 0.10) * sr)); y = x[i0:i1].copy()
            voiced = np.abs(y) > 0.02; y *= 0.085 / max(1e-4, np.sqrt(np.mean(y[voiced] ** 2)) if voiced.any() else 1) * 10 ** (MOODS[mood][2] / 20)
            f = int(0.03 * sr); y[:f] *= np.linspace(0, 1, f); y[-f:] *= np.linspace(1, 0, f)
            words += [[w, s - i0 / sr + n / sr, e - i0 / sr + n / sr] for w, s, e in marks]
            gap = np.zeros(int(pause * sr), np.float32); out += [y, gap]; n += len(y) + len(gap)
        full = f"{td}/full.wav"; wavfile.write(full, sr, np.concatenate(out + [np.zeros(int(0.5 * sr), np.float32)]))
        # close, warm narrator sound: low body, a little air, gentle levelling, a hint of room
        sh("ffmpeg", "-y", "-i", full, "-af", "highpass=f=65,equalizer=f=150:t=q:w=0.9:g=3,equalizer=f=380:t=q:w=1.2:g=-2,equalizer=f=4200:t=q:w=1:g=2,acompressor=threshold=-14dB:ratio=1.8:attack=12:release=160,aecho=0.9:0.5:23|41:0.07|0.045,volume=12dB,alimiter=limit=0.89:level=0", "-b:a", "160k", str(proj / "narasi.mp3"))
    write(words, n / sr + 0.5)


async def main():
    if any(takes(p) for p in paras): return await perform([t for p in paras for t in takes(p)])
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
    write(words, cursor)

asyncio.run(main())
