#!/usr/bin/env python3
"""
Mix narration + original synthesized music + ambience + sound effects into output/voice.mp3.
Everything is generated from code (no samples), so there is nothing to license.
Driven by "sound" in storyboard.json:
  "music":    [[start, mood, level], ...]   moods: sepi, waktu, badai, hening, harapan, puncak, penutup
  "ambience": {"ocean"|"wind"|"rain": [[t, level], ...]}
  "sfx":      [[t, name, gain?], ...]       match, ignite, step, laugh, thunder, glass, lampoff, sparkle, swarm, boom
Usage: python3 scripts/make_soundtrack.py projects/<slug>
"""
import json, shutil, subprocess, sys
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
else:  # TTS narration: generate_voice.py just wrote a clean voice.mp3, keep it as the source
    src = proj / "output" / "voice_raw.mp3"
    shutil.copy2(proj / "output" / "voice.mp3", src)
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
}
music = np.zeros((N, 2)); sections = snd.get("music", [])
for n, (t0, mood, lvl) in enumerate(sections):
    t1 = sections[n + 1][0] if n + 1 < len(sections) else END - 1.5
    m = MOODS[mood]; t = t0; bar = 0
    while t < t1 - 0.3:
        ch = m["prog"][bar % len(m["prog"])]; d = min(m["bar"], t1 - t); last = n == len(sections) - 1 and t + m["bar"] >= t1 - 0.3
        if last: ch = CMAJ9
        p = pad([ch[0]] + [x + (12 if mood == "puncak" else 0) for x in ch[1:]] + ([ch[1] + 24] if mood == "puncak" else []), d, m["bright"], att=0.5 if mood == "puncak" else 1.3)
        i = int(t * SR); p = p[: N - i]; music[i:i + len(p)] += p * m["pad"] * lvl * 0.55
        if m["vel"]:
            put(music, t, piano(ch[0], m["vel"] * 0.9, 4.5), lvl * 0.55, -0.15)
            for k in range(int(d / m["gap"] + 1e-6)):
                hum = rng.normal(0, 0.012) # human timing
                put(music, max(0, t + k * m["gap"] + hum), piano(ch[m["arp"][k % len(m["arp"])]] + m["oct"], m["vel"] * rng.uniform(0.8, 1.05), 3.2), lvl * 0.42, 0.25 * np.sin(k * 1.7))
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

# ---------------- effects ----------------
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
    if name == "laugh":  # stylised chuckles: short pitched breaths through vowel formants
        out = []
        for who, (f0, off, pan) in enumerate([(135, 0, -0.4), (245, 0.35, 0.05), (110, 0.7, 0.45)]):
            for i in range(6):
                d = 0.13; t = T(d); f = f0 * (1.18 - 0.05 * i); s = sum(np.sin(2 * np.pi * f * k * t) / k for k in range(1, 18)) + n_(d) * 0.4
                out.append((off + i * 0.19, (filt(s, [600, 1000], "band") + 0.5 * filt(s, [1050, 1500], "band")) * np.sin(np.pi * t / d) ** 1.2 * 0.17 * (1 - i * 0.1), pan))
        return out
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

env = np.sqrt(np.convolve(voice ** 2, np.ones(4410) / 4410, "same")); env = env / (np.percentile(env, 95) + 1e-9)
duck = np.clip(env, 0, 1); k = int(0.35 * SR); duck = np.convolve(duck, np.hanning(k) / np.hanning(k).sum(), "same")
rms = lambda x: np.sqrt((x ** 2).mean()) + 1e-9
v = voice / (rms(voice[np.abs(voice) > 0.01])) * 0.13
vs = np.stack([v, v], 1); vs = vs + rev(vs) * 0.05
music *= 0.075 / rms(music)
mix = vs + music * (1 - 0.55 * duck)[:, None] + amb * 0.8 * (1 - 0.35 * duck)[:, None] + fxm * (1 - 0.25 * duck)[:, None]
fade = np.clip((END - tt) / 1.6, 0, 1); mix *= fade[:, None]
mix = np.tanh(mix * 1.5) / 1.5

out = proj / "output" / "voice.mp3"; out.parent.mkdir(exist_ok=True)
subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-af", "loudnorm=I=-14:TP=-1.5:LRA=9", "-ar", "48000", "-b:a", "192k", str(out)], input=mix.astype("f4").tobytes(), check=True)
tm = proj / "output" / "timings.json"
if tm.exists():
    d = json.loads(tm.read_text("utf-8")); d["totalDuration"] = round(END, 3); tm.write_text(json.dumps(d, indent=2, ensure_ascii=False), "utf-8")
sp = duck > 0.4
print(f"[Sound] {out} {END:.1f}s | voice over music while speaking: {20*np.log10(rms(vs[sp])/rms((music*(1-0.55*duck)[:,None])[sp])):.1f} dB, over ambience+fx: {20*np.log10(rms(vs[sp])/rms((amb*.8+fxm)[sp])):.1f} dB")
