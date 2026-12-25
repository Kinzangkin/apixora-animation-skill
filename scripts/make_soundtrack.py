#!/usr/bin/env python3
"""
Mix narration + original synthesized music + ambience + sound effects into output/voice.mp3.
Everything is generated from code (no samples), so there is nothing to license.
Driven by "sound" in storyboard.json:
  "music":    [[start, mood, level], ...]   moods: sepi, waktu, badai, hening, harapan, puncak, penutup,
                                          ceria, futuristik (synth), misteri, aksi (drums)
  "ambience": {"ocean"|"wind"|"rain"|"birds"|"crickets"|"city"|"hum"|"mesin"|"gemuruh"|"bor"|"air"|"angkasa": [[t, level], ...]}
  "sfx":      [[t, name, gain?], ...]       match, ignite, step, laugh, thunder, glass, lampoff, sparkle, swarm, boom,
                                          whoosh, beep, pop, chime, gali (bucket in soil), tuang (wet concrete), dentang (steel hit),
                                          pintu (blast door shuts), sirene, klakson, putar (hand wheel), las (sparks),
                                          semburan (water jet), uap (steam), beku (frost), macet (drill jams), gempa, sonar, retak, plung
Usage: python3 scripts/make_soundtrack.py projects/<slug>
"""
import hashlib, json, shutil, subprocess, sys
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

SR = 44100
rng = np.random.default_rng(7)
root = Path(__file__).resolve().parent.parent
proj = Path(sys.argv[1] if len(sys.argv) > 1 else "projects/penjaga-lampu-terakhir").resolve()
sb = json.loads((proj / "storyboard.json").read_text("utf-8"))
snd = sb.get("sound")
if not snd:
    print("[Sound] no \"sound\" in storyboard, narration left as is"); sys.exit(0)
if sb.get("audioFile"):
    src = next(p for p in (proj / sb["audioFile"], root / sb["audioFile"]) if p.exists())
else:  # TTS narration: a fresh voice.mp3 becomes the clean source; our own earlier mix never does (no music on top of music)
    src, cur = proj / "output" / "voice_raw.mp3", proj / "output" / "voice.mp3"
    mark = proj / "output" / "voice_mix.md5"
    if not (src.exists() and mark.exists() and mark.read_text() == hashlib.md5(cur.read_bytes()).hexdigest()):
        shutil.copy2(cur, src)
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(src), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
voice = np.frombuffer(raw, "f4").astype("f8")
END = max(max(s.get("end", 0) for s in sb["scenes"]), len(voice) / SR)  # run right after the voice step
N = int(END * SR) + SR // 10
voice = np.pad(voice, (0, max(0, N - len(voice))))[:N]
tt = np.arange(N) / SR

filt = lambda x, f, kind, o=2: sosfilt(butter(o, f, kind, fs=SR, output="sos"), x)
curve = lambda pts: np.interp(tt, [p[0] for p in pts], [p[1] for p in pts])
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
dry, wet = np.zeros((N, 2)), np.zeros((N, 2))

def put(buf, t, x, gain=1.0, pan=0.0):
    i = int(t * SR)
    if i >= N or i < 0: return
    x = x[: N - i] * gain
    buf[i:i + len(x), 0] += x * np.cos((pan + 1) * np.pi / 4)
    buf[i:i + len(x), 1] += x * np.sin((pan + 1) * np.pi / 4)

def piano(m, vel=0.6, dur=3.5):
    """Soft felt piano: inharmonic partials, each with its own decay, plus a muffled hammer."""
    t = np.arange(int(dur * SR)) / SR; f = hz(m); y = np.zeros_like(t)
    for k in range(1, 9):
        fk = f * k * np.sqrt(1 + 0.0004 * k * k)
        if fk > 9000: break
        y += np.sin(2 * np.pi * fk * t + k) * np.exp(-t * (0.9 + 0.55 * k) * (f / 262) ** 0.45) / k ** (2.3 - vel * 0.8)
    y *= 1 - np.exp(-t * 260)
    h = filt(rng.standard_normal(2200), 900, "low") * np.exp(-np.arange(2200) / 380) * 0.10
    y[:2200] += h
    return y * vel * np.minimum(1, (dur - t) * 6)

def pad(notes, dur, bright=900, att=1.6):
    t = np.arange(int((dur + 1.8) * SR)) / SR; out = np.zeros((len(t), 2))
    for m in notes:
        for d, ch in ((-0.06, 0), (0.05, 1), (0.0, 0), (0.02, 1)):
            f = hz(m + d); vib = 0.0025 * np.sin(2 * np.pi * 4.6 * t + m)
            ph = 2 * np.pi * f * (t + vib / 6)
            out[:, ch] += sum(np.sin(ph * k) / k ** 1.25 for k in range(1, 7))
    env = np.minimum(1, t / att) * np.clip((dur + 1.8 - t) / 1.8, 0, 1)
    return np.stack([filt(out[:, c], bright, "low") for c in (0, 1)], 1) * env[:, None] / (len(notes) * 3)

def synth(m, vel=0.6, dur=1.6):
    """Warm electronic pluck: detuned saws whose brightness closes after the attack."""
    t = np.arange(int(dur * SR)) / SR; f = hz(m); y = np.zeros_like(t)
    for d in (-0.07, 0.07):
        for k in range(1, 13):
            fk = f * 2 ** (d / 12) * k
            if fk > 9000: break
            y += np.sin(2 * np.pi * fk * t) / k * np.exp(-t * (1.6 + 0.9 * k))
    return y * vel * 0.6 * (1 - np.exp(-t * 400)) * np.minimum(1, (dur - t) * 6)

def drum(kind):
    t = np.arange(int(0.4 * SR)) / SR
    if kind == "kick": return np.sin(2 * np.pi * np.cumsum(110 * np.exp(-t * 28) + 46) / SR) * np.exp(-t * 9)
    return filt(rng.standard_normal(len(t)), [1500, 8000], "band") * np.exp(-t * 26) * 0.4

# ---------------- music ----------------
AM, F, C, G, DM, EM = [45, 57, 60, 64], [41, 57, 60, 65], [48, 55, 60, 64], [43, 55, 59, 62], [38, 57, 62, 65], [40, 55, 59, 64]
CMAJ9 = [48, 55, 62, 64]
MOODS = {
    "sepi":    dict(prog=[AM, F, C, EM], bar=4.0, arp=[0, 2, 1, 3], gap=1.0, pad=0.25, vel=0.42, oct=12, bright=700),
    "waktu":   dict(prog=[F, G, AM, C], bar=2.45, arp=[0, 1, 2, 3, 2, 1], gap=0.408, pad=0.35, vel=0.40, oct=12, bright=900),
    "badai":   dict(prog=[AM, DM, AM, DM], bar=3.4, arp=[], gap=0, pad=0.8, vel=0, oct=-12, bright=480),
    "hening":  dict(prog=[AM, DM, F, EM], bar=4.6, arp=[0, 3], gap=2.3, pad=0.12, vel=0.30, oct=12, bright=500),
    "harapan": dict(prog=[F, C, DM, AM, F, G], bar=3.0, arp=[1, 2, 3, 2], gap=0.75, pad=0.45, vel=0.36, oct=24, bright=1000),
    "puncak":  dict(prog=[C, G, AM, F, C, G, F], bar=3.05, arp=[0, 1, 2, 3, 2, 1, 2, 3], gap=0.381, pad=1.0, vel=0.52, oct=12, bright=1900),
    "penutup": dict(prog=[F, C, G, AM, F, CMAJ9], bar=2.8, arp=[0, 2, 1, 3], gap=0.7, pad=0.55, vel=0.42, oct=12, bright=1100),
    "ceria":   dict(prog=[C, F, C, G], bar=2.0, arp=[0, 2, 1, 3, 2, 3, 1, 2], gap=0.25, pad=0.25, vel=0.46, oct=24, bright=1500, beat=[(0, "snap"), (1.0, "snap")], drum=0.18),
    "futuristik": dict(prog=[AM, F, C, G], bar=2.4, arp=[0, 1, 2, 3, 1, 2, 3, 2], gap=0.3, pad=0.6, vel=0.44, oct=12, bright=1600, voice="synth", beat=[(0, "kick"), (1.2, "kick")], drum=0.35),
    "misteri": dict(prog=[AM, [44, 56, 59, 64], DM, EM], bar=4.4, arp=[3, 1], gap=2.2, pad=0.7, vel=0.30, oct=12, bright=420),
    "aksi":    dict(prog=[AM, AM, F, G], bar=1.8, arp=[0, 0, 2, 0, 1, 0, 3, 1], gap=0.225, pad=0.6, vel=0.44, oct=0, bright=1100, voice="synth", beat=[(0, "kick"), (0.45, "snap"), (0.9, "kick"), (1.125, "kick"), (1.35, "snap")], drum=0.6),
}
music = np.zeros((N, 2)); sections = snd.get("music", [])
for n, (t0, mood, lvl) in enumerate(sections):
    t1 = sections[n + 1][0] if n + 1 < len(sections) else END - 1.5
    m = MOODS[mood]; t = t0; bar = 0; note = synth if m.get("voice") == "synth" else piano
    while t < t1 - 0.3:
        ch = m["prog"][bar % len(m["prog"])]; d = min(m["bar"], t1 - t); last = n == len(sections) - 1 and t + m["bar"] >= t1 - 0.3
        if last: ch = CMAJ9
        p = pad([ch[0]] + [x + (12 if mood == "puncak" else 0) for x in ch[1:]] + ([ch[1] + 24] if mood == "puncak" else []), d, m["bright"], att=0.5 if mood == "puncak" else 1.3)
        i = int(t * SR); p = p[: N - i]; music[i:i + len(p)] += p * m["pad"] * lvl * 0.55
        if m["vel"]:
            put(music, t, note(ch[0], m["vel"] * 0.9, 4.5), lvl * 0.55, -0.15)
            for k in range(int(d / m["gap"] + 1e-6)):
                hum = rng.normal(0, 0.012) # human timing
                put(music, max(0, t + k * m["gap"] + hum), note(ch[m["arp"][k % len(m["arp"])]] + m["oct"], m["vel"] * rng.uniform(0.8, 1.05), 3.2), lvl * 0.42, 0.25 * np.sin(k * 1.7))
        for bt, kind in m.get("beat", []):
            if t + bt < t1: put(music, t + bt, drum(kind), m["drum"] * lvl)
        if mood == "badai": put(music, t, np.sin(2 * np.pi * 41 * np.arange(int(2 * SR)) / SR) * np.exp(-np.arange(int(2 * SR)) / SR * 2.2), 0.5 * lvl)
        t += m["bar"]; bar += 1

# ---------------- ambience ----------------
def noise(): return np.stack([rng.standard_normal(N), rng.standard_normal(N)], 1)
amb = np.zeros((N, 2))
A = snd.get("ambience", {})
if "ocean" in A:
    w = noise(); swell = 0.45 + 0.35 * np.sin(2 * np.pi * tt / 6.3) + 0.2 * np.sin(2 * np.pi * tt / 9.7 + 1)
    for c in (0, 1): amb[:, c] += (filt(w[:, c], [90, 620], "band") * 0.16 + filt(w[:, c], [1200, 5200], "band") * 0.035 * swell) * swell * curve(A["ocean"])
if "wind" in A:
    w = noise(); g = 0.55 + 0.3 * np.sin(2 * np.pi * tt / 3.7) + 0.15 * np.sin(2 * np.pi * tt / 1.3)
    for c in (0, 1): amb[:, c] += (filt(w[:, c], [160, 480], "band") * 0.22 + filt(w[:, c], [620, 900], "band", 3) * 0.16 * g) * g * curve(A["wind"])
if "rain" in A:
    w = noise()
    for c in (0, 1): amb[:, c] += filt(w[:, c], [2200, 9500], "band") * 0.055 * curve(A["rain"])
def chirps(level, count, f0, f1, dur, trill, vol):  # random calls spread over the video and the stereo field
    out = np.zeros((N, 2)); lv = curve(level)
    for _ in range(max(1, int(END * count))):
        at, f, pan, t = rng.uniform(0, max(0.1, END - 1)), rng.uniform(f0, f1), rng.uniform(-0.9, 0.9), np.arange(int(dur * SR)) / SR
        for k in range(rng.integers(2, 6)):
            put(out, at + k * dur * 1.5, np.sin(2 * np.pi * f * t + 6 * np.sin(2 * np.pi * trill * t)) * np.sin(np.pi * t / dur) ** 2, vol * rng.uniform(0.4, 1) * lv[min(N - 1, int(at * SR))], pan)
    return out
if "birds" in A:
    amb += chirps(A["birds"], 1.1, 2300, 4600, 0.11, 17, 0.055)
if "crickets" in A:
    w = 0.5 + 0.5 * np.sin(2 * np.pi * 31 * tt)
    for c, (f, r, h) in enumerate([(4300, 1.9, 0), (4650, 2.3, 1)]): amb[:, c] += np.sin(2 * np.pi * f * tt) * w * np.clip(np.sin(2 * np.pi * r * tt + h) * 3, 0, 1) * 0.022 * curve(A["crickets"])
if "city" in A:
    w = noise(); g = 0.7 + 0.3 * np.sin(2 * np.pi * tt / 7.1)
    for c in (0, 1): amb[:, c] += (filt(w[:, c], [60, 320], "band") * 0.20 * g + filt(w[:, c], [500, 1600], "band") * 0.030) * curve(A["city"])
if "hum" in A:
    for c in (0, 1): amb[:, c] += sum(np.sin(2 * np.pi * f * tt + c) * a for f, a in [(98, 0.030), (147.3 + c * 0.4, 0.016), (294.6, 0.007)]) * (0.8 + 0.2 * np.sin(2 * np.pi * tt / 5)) * curve(A["hum"])

if "mesin" in A:  # diesel machines working nearby: firing pulses, body rattle, slow revs
    w = noise(); rev_ = 27 * (1 + 0.16 * np.sin(2 * np.pi * tt / 4.3) + 0.07 * np.sin(2 * np.pi * tt / 1.7)); ph = 2 * np.pi * np.cumsum(rev_) / SR
    body = np.tanh(2.2 * (np.sin(ph) + 0.6 * np.sin(2 * ph + 0.4) + 0.35 * np.sin(3 * ph + 1.1))); knock = np.clip(np.sin(ph * 2), 0, 1) ** 6
    for c in (0, 1): amb[:, c] += filt(body * 0.075 + filt(w[:, c], [300, 1500], "band") * knock * 0.13 + filt(w[:, c], [60, 260], "band") * 0.05, 1800, "low") * curve(A["mesin"])
if "gemuruh" in A:  # deep rumble felt through concrete
    w = noise(); g = 0.7 + 0.3 * np.sin(2 * np.pi * tt / 2.9)
    for c in (0, 1): amb[:, c] += (filt(w[:, c], [28, 110], "band") * 0.42 * g + np.sin(2 * np.pi * 43 * tt + c) * 0.03) * curve(A["gemuruh"])

if "bor" in A:  # small electric drill grinding through soil
    w = noise(); f = 118 * (1 + 0.05 * np.sin(2 * np.pi * tt * 0.7) + 0.02 * np.sin(2 * np.pi * tt * 5.1)); ph = 2 * np.pi * np.cumsum(f) / SR
    for c in (0, 1): amb[:, c] += (filt(np.tanh(1.5 * (np.sin(ph) + 0.5 * np.sin(2.01 * ph) + 0.3 * np.sin(4.03 * ph))), 1500, "low") * 0.035 + filt(w[:, c], [350, 1700], "band") * (0.6 + 0.4 * np.sin(2 * np.pi * 14 * tt)) * 0.055) * curve(A["bor"])
if "air" in A:  # water filling a hole
    w = noise(); g = 0.8 + 0.2 * np.sin(2 * np.pi * tt * 1.3)
    for c in (0, 1): amb[:, c] += (filt(w[:, c], [220, 1400], "band") * 0.10 * g + filt(w[:, c], [2500, 7000], "band") * 0.025) * curve(A["air"])
if "angkasa" in A:  # wide, slow planet drone
    for c in (0, 1): amb[:, c] += sum(np.sin(2 * np.pi * f * tt + c * 0.9 + 1.5 * np.sin(2 * np.pi * tt * r)) * a for f, a, r in [(55, 0.05, 0.05), (82.4, 0.03, 0.07), (164.8, 0.014, 0.11), (246.9, 0.008, 0.13)]) * curve(A["angkasa"])

# ---------------- effects ----------------
import make_roar
def T(d): return np.arange(int(d * SR)) / SR
def n_(d): return rng.standard_normal(int(d * SR))
def fx(name):
    if name == "match": t = T(0.7); return [(0, filt(n_(0.7), [1800, 9000], "band") * (np.exp(-t * 22) * 0.5 + np.exp(-((t - 0.10) / 0.09) ** 2) * 0.35 + np.exp(-t * 5) * 0.05), 0.2)]
    if name == "ignite": t = T(1.8); return [(0, filt(n_(1.8), [120, 900], "band") * np.exp(-((t - 0.25) / 0.22) ** 2) * 0.9, 0.2)] + [(0.15, piano(x, 0.45, 3), 0.1) for x in (72, 76, 79)]
    if name == "step": t = T(0.25); return [(0, filt(n_(0.25), 420, "low") * np.exp(-t * 38) * 0.9 + filt(n_(0.25), [900, 2600], "band") * np.exp(-t * 60) * 0.12, 0)]
    if name == "thunder":
        t = T(4.5); r = filt(filt(n_(4.5), 150, "low"), 30, "high") * (np.exp(-t * 0.9)) * (0.7 + 0.5 * np.sin(t * 9) * np.sin(t * 5.3)); k = filt(n_(4.5), [300, 3000], "band") * np.exp(-t * 16) * 0.35
        return [(0, r * 2.6 + k, -0.3)]
    if name == "glass":
        out = [(0, filt(n_(0.5), [2500, 12000], "band") * np.exp(-T(0.5) * 14) * 0.7, 0)]
        for i in range(26):
            d = rng.uniform(0.15, 0.5); t = T(d); f = rng.uniform(2300, 8200)
            out.append((rng.exponential(0.22), (np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 1.53 * t)) * np.exp(-t * rng.uniform(14, 30)) * 0.10, rng.uniform(-0.8, 0.8)))
        return out
    if name == "lampoff": t = T(1.4); f = 220 * np.exp(-t * 1.6) + 40; return [(0, np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2.4) * 0.5 + filt(n_(1.4), 500, "low") * np.exp(-t * 5) * 0.4, 0)]
    if name == "sparkle": return [(i * 0.085, piano(x, 0.33, 2.2) * 0.5 + np.sin(2 * np.pi * hz(x + 12) * T(2.2)) * np.exp(-T(2.2) * 4) * 0.05, 0.3 - i * 0.15) for i, x in enumerate(rng.permutation([84, 88, 91, 95])[:3])]
    if name == "swarm": return [(rng.uniform(0, 2.2), np.sin(2 * np.pi * hz(rng.choice([84, 86, 88, 91, 93, 96])) * T(0.9)) * np.exp(-T(0.9) * 6) * 0.045, rng.uniform(-0.9, 0.9)) for _ in range(34)]
    if name == "boom": t = T(3.0); return [(0, np.sin(2 * np.pi * np.cumsum(70 * np.exp(-t * 3) + 38) / SR) * np.exp(-t * 1.7) * 0.9, 0), (0, filt(n_(3.0), [400, 5000], "band") * np.exp(-t * 2.4) * 0.16, 0)]
    if name == "whoosh": t = T(0.8); e = np.sin(np.pi * t / 0.8) ** 2; x = n_(0.8); return [(0, (filt(x, [250, 900], "band") * (1 - t / 0.8) + filt(x, [900, 4500], "band") * t / 0.8) * e * 0.9, 0)]
    if name == "beep": t = T(0.09); return [(i * 0.13, np.sin(2 * np.pi * f * t) * np.sin(np.pi * t / 0.09) ** 0.5 * 0.22, 0.1) for i, f in enumerate((1320, 1760))]
    if name == "pop": t = T(0.12); return [(0, np.sin(2 * np.pi * np.cumsum(420 + 900 * t / 0.12) / SR) * np.exp(-t * 32) * 0.6, 0)]
    if name == "chime": return [(i * 0.16, np.sin(2 * np.pi * hz(m) * T(2.4)) * np.exp(-T(2.4) * 2.2) * 0.16 + np.sin(2 * np.pi * hz(m) * 2.76 * T(2.4)) * np.exp(-T(2.4) * 6) * 0.05, 0.2 * i - 0.2) for i, m in enumerate((79, 84, 88))]
    if name == "laugh":  # stylised chuckles: short pitched breaths through vowel formants
        out = []
        for who, (f0, off, pan) in enumerate([(135, 0, -0.4), (245, 0.35, 0.05), (110, 0.7, 0.45)]):
            for i in range(6):
                d = 0.13; t = T(d); f = f0 * (1.18 - 0.05 * i); s = sum(np.sin(2 * np.pi * f * k * t) / k for k in range(1, 18)) + n_(d) * 0.4
                out.append((off + i * 0.19, (filt(s, [600, 1000], "band") + 0.5 * filt(s, [1050, 1500], "band")) * np.sin(np.pi * t / d) ** 1.2 * 0.17 * (1 - i * 0.1), pan))
        return out
    metal = lambda fs, d, k, v: sum(np.sin(2 * np.pi * f * T(d) + i) * np.exp(-T(d) * k * (1 + i * 0.55)) for i, f in enumerate(fs)) * v
    if name == "gali": t = T(1.1); g = np.exp(-((t - 0.4) / 0.28) ** 2) * (0.6 + 0.4 * filt(np.abs(n_(1.1)), 30, "low") / 0.8); return [(0, filt(n_(1.1), [180, 1500], "band") * g * 0.9 + filt(n_(1.1), [2200, 6000], "band") * g * 0.12, 0.15), (0.02, metal((310, 842, 1390), 0.4, 13, 0.07), 0.15)]
    if name == "tuang":
        d = 3.2; t = T(d); e = np.clip(t / 0.4, 0, 1) * np.clip((d - t) / 0.7, 0, 1); out = [(0, filt(n_(d), [160, 1100], "band") * e * (0.55 + 0.25 * np.sin(2 * np.pi * 5.3 * t) * np.sin(2 * np.pi * 1.9 * t)) * 0.7, 0)]
        for _ in range(34): q = T(0.12); f = rng.uniform(140, 420); out.append((rng.uniform(0.2, d - 0.6), np.sin(2 * np.pi * np.cumsum(f * (1 + q * 5)) / SR) * np.exp(-q * 34) * 0.2, rng.uniform(-0.4, 0.4)))
        return out
    if name == "dentang": return [(0, metal((214, 538, 921, 1477, 2260), 1.9, 3.0, 0.17), 0.1), (0, filt(n_(0.12), [900, 6000], "band") * np.exp(-T(0.12) * 60) * 0.5, 0.1)]
    if name == "pintu": t = T(2.6); return [(0, filt(n_(0.9), [90, 380], "band") * np.sin(np.pi * T(0.9) / 0.9) * 0.45, -0.1), (0.85, np.sin(2 * np.pi * np.cumsum(62 * np.exp(-t * 2) + 36) / SR) * np.exp(-t * 2.3) * 1.0 + filt(n_(2.6), [120, 900], "band") * np.exp(-t * 11) * 0.8, 0), (0.85, metal((93, 171, 288, 441, 707), 2.8, 1.7, 0.15), 0), (1.45, metal((640, 1312, 2105), 0.35, 16, 0.12), 0.2), (1.62, metal((610, 1250, 2010), 0.35, 16, 0.12), 0.2)]
    if name == "sirene": d = 4.4; t = T(d); f = 330 + 190 * np.sin(np.pi * np.clip(t / d, 0, 1)) ** 0.8; ph = 2 * np.pi * np.cumsum(f) / SR; return [(0, filt(np.tanh(1.6 * (np.sin(ph) + 0.4 * np.sin(2 * ph))), [260, 1700], "band") * np.sin(np.pi * t / d) ** 0.7 * 0.22, -0.35)]
    if name == "klakson": t = T(0.42); e = np.clip(t / 0.02, 0, 1) * np.clip((0.42 - t) / 0.05, 0, 1); return [(k, filt(np.tanh(2 * (np.sin(2 * np.pi * 311 * t) + np.sin(2 * np.pi * 392 * t))), 2200, "low") * e * 0.16, -0.3) for k in (0, 0.55)]
    if name == "putar": return [(i * 0.13, metal((420 + i * 14, 1180, 1960), 0.16, 30, 0.10), 0.1) for i in range(9)] + [(0, filt(n_(1.25), [700, 1900], "band") * np.sin(np.pi * T(1.25) / 1.25) * 0.07, 0.1)]
    if name == "las": t = T(1.3); return [(0, filt(n_(1.3), [1800, 9000], "band") * (rng.random(len(t)) > 0.25) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 50 * t))) * np.sin(np.pi * t / 1.3) ** 0.4 * 0.16, 0.25)]
    if name == "semburan": t = T(2.2); return [(0, filt(n_(2.2), [500, 7000], "band") * np.clip(t / 0.04, 0, 1) * np.exp(-t * 1.5) * 0.7 + filt(n_(2.2), [90, 400], "band") * np.exp(-t * 2.5) * 0.7, 0.1)]
    if name == "uap": t = T(1.6); return [(0, filt(n_(1.6), [2600, 9500], "band") * np.clip(t / 0.08, 0, 1) * np.exp(-t * 2.4) * 0.36, 0.1)]
    if name == "beku": return [(0, filt(n_(1.8), [3000, 10000], "band") * np.sin(np.pi * T(1.8) / 1.8) ** 2 * 0.12, 0)] + [(i * 0.09 + rng.uniform(0, 0.05), np.sin(2 * np.pi * rng.uniform(2400, 5200) * T(0.5)) * np.exp(-T(0.5) * 12) * 0.07, rng.uniform(-0.6, 0.6)) for i in range(14)]
    if name == "macet":
        t = T(1.5); f = 128 * np.clip(1 - t / 1.25, 0.12, 1); ph = 2 * np.pi * np.cumsum(f) / SR
        return [(0, filt(np.tanh(2.4 * np.sin(ph) + np.sin(2 * ph)), 1300, "low") * np.clip((1.5 - t) / 0.35, 0, 1) * 0.32 + filt(n_(1.5), [700, 2600], "band") * (np.sin(ph) > 0.4) * np.clip((1.3 - t), 0, 1) * 0.3, 0), (1.3, metal((180, 402, 760), 0.8, 7, 0.16), 0)]
    if name == "gempa": t = T(5.0); e = np.clip(t / 1.0, 0, 1) * np.clip((5 - t) / 2.2, 0, 1); return [(0, filt(n_(5.0), [24, 95], "band") * e * (0.7 + 0.3 * np.sin(2 * np.pi * 6.3 * t)) * 1.8, 0)] + [(rng.uniform(0.6, 3.8), filt(n_(0.18), [500, 2600], "band") * np.exp(-T(0.18) * 30) * 0.35, rng.uniform(-0.7, 0.7)) for _ in range(16)]
    if name == "sonar": t = T(3.0); return [(0, np.sin(2 * np.pi * 523 * t + 1.2 * np.sin(2 * np.pi * 3 * t) * np.exp(-t * 2)) * np.exp(-t * 1.7) * np.clip(t / 0.02, 0, 1) * 0.24, 0), (0.42, np.sin(2 * np.pi * 523 * t) * np.exp(-t * 2.2) * 0.09, 0.5), (0.84, np.sin(2 * np.pi * 523 * t) * np.exp(-t * 2.4) * 0.05, -0.5)]
    if name == "retak": return [(rng.uniform(0, 0.55), filt(n_(0.09), [400, 4200], "band") * np.exp(-T(0.09) * 55) * rng.uniform(0.3, 0.9), rng.uniform(-0.4, 0.4)) for _ in range(15)]
    if name == "plung": t = T(0.5); return [(0, np.sin(2 * np.pi * np.cumsum(180 + 620 * (t / 0.5) ** 2) / SR) * np.exp(-t * 9) * 0.5 + filt(n_(0.5), [600, 3500], "band") * np.exp(-t * 14) * 0.35, 0)]
    # monsters: voices from scripts/make_roar.py (change them there)
    roar_ = lambda k, v: [(0, make_roar.voice(k) * v, 0)]
    if name == "auman": return roar_("1_titan", 0.75)
    if name == "auman_marah": return roar_("2_naga_purba", 0.7)
    if name == "auman_laut": return roar_("3_paus_raksasa", 0.8)
    if name == "auman_lapar": return roar_("4_buaya_purba", 0.7)
    if name == "auman_laser": return roar_("5_reaktor", 0.75)
    if name == "auman_jinak": return roar_("6_jinak", 0.7)
    if name == "laser":  # beam: hard attack, buzzing core, sizzling air
        d = 2.6; t = T(d); e = np.clip(t / 0.015, 0, 1) * np.clip((d - t) / 0.5, 0, 1); f = 190 + 900 * np.exp(-t * 14) + 9 * np.sin(2 * np.pi * 7 * t); ph = 2 * np.pi * np.cumsum(f) / SR
        return [(0, (np.tanh(3 * (np.sin(ph) + np.sin(ph * 1.503) + 0.6 * np.sin(ph * 4.02))) * 0.26 + filt(n_(d), [1500, 8000], "band") * 0.22 * (0.7 + 0.3 * np.sin(2 * np.pi * 31 * t))) * e, 0)]
    if name == "jantung": t = T(0.5); beat = np.sin(2 * np.pi * np.cumsum(58 + 90 * np.exp(-t * 26)) / SR) * np.exp(-t * 11) + filt(n_(0.5), [160, 500], "band") * np.exp(-t * 34) * 0.5; return [(0, beat, 0), (0.2, beat * 0.7, 0)]
    if name == "langkah_raksasa": t = T(1.3); return [(0, np.sin(2 * np.pi * np.cumsum(82 * np.exp(-t * 7) + 34) / SR) * np.exp(-t * 4.5) * 0.9 + filt(n_(1.3), [110, 700], "band") * np.exp(-t * 13) * 0.7, 0)]
    if name == "kunyah": return [(i * 0.2 + rng.uniform(0, 0.03), filt(n_(0.16), [350, 3200], "band") * np.exp(-T(0.16) * 30) * 0.8 + metal((190 + i * 31, 610), 0.16, 26, 0.12), 0.1) for i in range(4)]
    if name == "cebur": t = T(1.7); return [(0, filt(n_(1.7), [250, 5200], "band") * np.clip(t / 0.06, 0, 1) * np.exp(-t * 3) * 0.65 + filt(n_(1.7), [60, 260], "band") * np.exp(-t * 5) * 0.8, 0)]
    if name == "slurp": t = T(0.6); f = 260 + 900 * (t / 0.6) ** 1.6; return [(0, filt(n_(0.6) * (0.55 + 0.45 * np.sin(2 * np.pi * 27 * t)), [500, 3600], "band") * np.sin(np.pi * t / 0.6) * 0.5 + np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / 0.6) * 0.16, 0)]
    if name == "auman_trex": return roar_("trex_2_neraka", 0.8)
    if name == "geram_trex": return roar_("trex_4_mengintai", 0.6)
    # small animals: a buzzy glottis through a beak-sized throat. notes = (start, seconds, [pitch start, peak, end], loudness)
    def beak(notes, lo, hi, breath=0.12):
        out = []
        for a, d, (p0, p1, p2), v in notes:
            t = T(d); u = t / d; f = np.where(u < 0.3, p0 + (p1 - p0) * u / 0.3, p1 + (p2 - p1) * (u - 0.3) / 0.7) * (1 + 0.012 * np.sin(2 * np.pi * 31 * t)); ph = np.cumsum(f) / SR
            x = sum(np.sin(2 * np.pi * ph * k) / k ** 0.7 for k in range(1, 12)) * 0.3 + n_(d) * breath
            out.append((a, filt(np.tanh(1.8 * x), [lo, hi], "band") * np.clip(u / 0.06, 0, 1) * np.clip((1 - u) / 0.35, 0, 1) * v, 0.05))
        return out
    if name == "petok": return beak([(0, 0.13, (430, 520, 360), 0.8)], 600, 3800)
    if name == "petok_marah": return beak([(0, 0.10, (400, 470, 380), 0.55), (0.17, 0.10, (410, 490, 380), 0.6), (0.34, 0.10, (420, 500, 390), 0.65), (0.52, 0.55, (520, 940, 560), 1.0)], 600, 4600, 0.2)
    if name == "petok_ribut": return beak([(i * 0.19 + rng.uniform(0, 0.04), 0.11, (420, 480 + 70 * (i % 3), 380), 0.6) for i in range(7)], 600, 4000)
    if name == "ciap": return beak([(0, 0.16, (900, 1500, 1050), 0.5), (0.24, 0.20, (850, 1650, 980), 0.55)], 700, 6000, 0.08)
    if name == "bayi_raung": return beak([(0, 0.62, (380, 720, 300), 0.8)], 350, 4200, 0.45)
    if name == "huek": return beak([(0, 0.30, (330, 300, 210), 0.7), (0.34, 0.18, (260, 380, 240), 0.5)], 300, 2600, 0.6)
    if name == "listrik": d = 1.6; t = T(d); return [(0, filt(np.sign(np.sin(2 * np.pi * 100 * t)) * (0.35 + np.abs(n_(d)) * (rng.random(len(t)) > 0.6)), [700, 8000], "band") * (np.sin(2 * np.pi * 6.5 * t + np.sin(17 * t)) > -0.2) * np.clip(t / 0.02, 0, 1) * np.clip((d - t) / 0.4, 0, 1) * 0.4, 0.1)]
    if name == "tank": t = T(1.8); return [(0, filt(n_(1.8), [90, 1400], "band") * np.exp(-t * 9) * 1.5 + np.sin(2 * np.pi * np.cumsum(95 * np.exp(-t * 6) + 38) / SR) * np.exp(-t * 4) * 0.9, -0.2)]
    if name == "heli": d = 4.0; t = T(d); w = np.exp(-((t * 11.5) % 1) * 6); return [(0, (filt(n_(d), [70, 700], "band") * w * 1.3 + filt(n_(d), [900, 3000], "band") * w * 0.2) * np.sin(np.pi * t / d) ** 0.6 * 0.8, 0.3)]
    if name == "hela": t = T(1.1); return [(0, filt(n_(1.1), [500, 2600], "band") * np.sin(np.pi * np.clip(t / 1.1, 0, 1)) ** 1.5 * np.exp(-t * 1.2) * 0.5, 0)]
    if name == "kayu": return [(rng.exponential(0.16), filt(n_(0.22), [180, 2600], "band") * np.exp(-T(0.22) * rng.uniform(18, 40)) * rng.uniform(0.5, 1.1) + metal((rng.uniform(170, 420), rng.uniform(500, 900)), 0.22, 26, 0.12), rng.uniform(-0.6, 0.6)) for _ in range(20)]
    raise SystemExit(f"Unknown sfx: {name}")
for ev in snd.get("sfx", []):
    for dt, x, pan in fx(ev[1]):
        g = ev[2] if len(ev) > 2 else 1.0
        put(dry, ev[0] + dt, x, g * 0.55, pan); put(wet, ev[0] + dt, x, g * 0.40, pan)

# ---------------- space + mix ----------------
irn = int(2.6 * SR); it = np.arange(irn) / SR
ir = np.stack([filt(rng.standard_normal(irn), [180, 5200], "band") * np.exp(-it * 2.6) for _ in (0, 1)], 1); ir /= np.sqrt((ir ** 2).sum(0))
rev = lambda x: np.stack([fftconvolve(x[:, c], ir[:, c])[:N] for c in (0, 1)], 1)
music = music * 0.75 + rev(music) * 0.38
fxm = dry + rev(wet) * 0.55

env = np.sqrt(np.maximum(0, fftconvolve(voice ** 2, np.ones(4410) / 4410, "same"))); env = env / (np.percentile(env, 95) + 1e-9)
duck = np.clip(env, 0, 1); k = int(0.35 * SR); duck = np.clip(fftconvolve(duck, np.hanning(k) / np.hanning(k).sum(), "same"), 0, 1)
rms = lambda x: np.sqrt((x ** 2).mean()) + 1e-9
v = voice / (rms(voice[np.abs(voice) > 0.01])) * 0.13
vs = np.stack([v, v], 1); vs = vs + rev(vs) * 0.05
music *= 0.075 / rms(music)
# Levelling: no mood, ambience or effect may jump out. Everything above the ceiling is pulled down hard; the ceiling is lower while someone speaks.
def heard(x, sec=0.12):  # short-term level as the ear hears it (deep rumble counts less)
    y = np.stack([filt(x[:, c], 160, "high") for c in (0, 1)], 1) + x * 0.3; k = np.ones(int(sec * SR)); return np.sqrt(np.maximum(0, fftconvolve((y ** 2).mean(1), k / len(k), "same"))) + 1e-9
def level(x, speaking, quiet, sec=0.12):
    top = quiet + (speaking - quiet) * duck; g = np.minimum(1, (top / heard(x, sec))) ** 0.88
    k = np.hanning(int(0.08 * SR)); return x * np.minimum(1, fftconvolve(g, k / k.sum(), "same"))[:, None]
bed, back = music * (1 - 0.55 * duck)[:, None], amb * 0.8 * (1 - 0.35 * duck)[:, None] + fxm * (1 - 0.25 * duck)[:, None]
RAW = (bed, back)
if snd.get("rata", True): bed, back = level(bed, 0.026, 0.050, 0.6), level(back, 0.026, 0.060)
if "--cek" in sys.argv:
    H = [20 * np.log10(heard(x, 0.3) / 0.13) for x in (RAW[0], bed, RAW[1], back)]; L = lambda i, a: H[i][int(a * SR):int((a + 1) * SR)].max()
    print("detik: musik sebelum>sesudah | efek sebelum>sesudah (dB dibanding narator)")
    for a in range(0, int(END) - 1): print(f"{a:4d}: {L(0, a):6.1f} >{L(1, a):6.1f} | {L(2, a):6.1f} >{L(3, a):6.1f}")
mix = vs + bed + back
fade = np.clip((END - tt) / 1.6, 0, 1); mix *= fade[:, None]
mix = np.tanh(mix * 1.5) / 1.5

out = proj / "output" / "voice.mp3"; out.parent.mkdir(exist_ok=True)
subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-af", "loudnorm=I=-14:TP=-1.5:LRA=9", "-ar", "48000", "-b:a", "192k", str(out)], input=mix.astype("f4").tobytes(), check=True)
tm = proj / "output" / "timings.json"
if tm.exists():
    d = json.loads(tm.read_text("utf-8")); d["totalDuration"] = round(END, 3); tm.write_text(json.dumps(d, indent=2, ensure_ascii=False), "utf-8")
sp = duck > 0.4
(out.parent / "voice_mix.md5").write_text(hashlib.md5(out.read_bytes()).hexdigest())
print(f"[Sound] {out} {END:.1f}s | voice over music while speaking: {20*np.log10(rms(vs[sp])/rms(bed[sp])):.1f} dB, over ambience+fx: {20*np.log10(rms(vs[sp])/rms(back[sp])):.1f} dB")
