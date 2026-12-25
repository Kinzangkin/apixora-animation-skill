#!/usr/bin/env python3
"""
Monster voices, synthesised from nothing (no samples, so no copyright): python3 scripts/make_roar.py [out_dir] [name ...]
Each voice = vocal folds that crack and growl (pulses + chaos) -> a moving throat (formants) -> distortion -> a huge space.
Change a recipe in VOICES, run again. Keep energy above 200 Hz: phones cannot play the deep part.
"""
import subprocess, sys
from pathlib import Path
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, fftconvolve, istft, sosfilt, stft

SR = 44100


def curve(pts, n):  # [(time 0..1, value), ...] -> smooth line
    x = np.linspace(0, 1, n); t, v = zip(*pts); y = np.interp(x, t, v); k = max(3, n // 60)
    return np.convolve(np.pad(y, k, "edge"), np.hanning(2 * k + 1) / np.hanning(2 * k + 1).sum(), "same")[k:-k]


def slow(rng, n, hz):  # smooth random wobble, about -1..1
    m = max(4, int(n / SR * hz) + 3); return np.interp(np.linspace(0, m - 1, n), np.arange(m), rng.normal(0, 0.5, m))


def folds(rng, f, rough, sub):  # pulse train with jitter; sub = strength of the period-doubled growl
    n = len(f); f = f * (1 + rough * 0.10 * slow(rng, n, 38) + rough * 0.05 * slow(rng, n, 130)); ph = np.cumsum(f) / SR
    pulse = lambda p, k: np.exp(-k * (p % 1)) - (1 - np.exp(-k)) / k
    return pulse(ph, 7) * (1 + sub * 0.8 * np.sign(np.sin(np.pi * ph))) + sub * 0.7 * pulse(ph / 2, 5) + sub * 0.4 * pulse(ph / 3 + 0.2, 4)


def throat(x, formants):  # formants: [(freq curve pts, width Hz, gain)]
    f, t, Z = stft(x, SR, nperseg=2048, noverlap=1536); H = np.full(Z.shape, 0.035)
    for pts, w, g in formants: c = curve(pts, len(t)); H += g / (1 + ((f[:, None] - c[None]) / w) ** 2)
    y = istft(Z * H, SR, nperseg=2048, noverlap=1536)[1]; return np.pad(y, (0, max(0, len(x) - len(y))))[: len(x)]


def band(x, lo, hi): return sosfilt(butter(2, [lo, hi], "band", fs=SR, output="sos"), x)
def unit(x): return x / (np.abs(x).max() + 1e-9)


def space(rng, x, sec, wet, dark=2600):  # open-air slap from far buildings, then a long dark tail
    n = int(sec * SR); ir = rng.normal(0, 1, n) * np.exp(-6.5 * np.arange(n) / n); ir = sosfilt(butter(1, dark, fs=SR, output="sos"), ir); ir[: int(0.02 * SR)] = 0
    for d, g in ((0.11, 9), (0.23, 6), (0.41, 4)): ir[int(d * SR)] += g
    y = np.pad(x, (0, n)); r = np.resize(np.append(fftconvolve(x, ir), 0), len(y)); return unit(y) + wet * unit(r)


def roar(seed, dur, pitch, amp, formants, rough=0.6, sub=0.6, breath=0.25, drive=4, layers=((1, 1),), extra=None, tail=2.2, wet=0.35, gate=None, body=0.0):
    rng = np.random.default_rng(seed); n = int(dur * SR); f = curve(pitch, n); y = np.zeros(n)
    for ratio, g in layers: y += g * unit(folds(rng, f * ratio, rough, sub))
    env = curve(amp, n); air = band(rng.normal(0, 1, n), 250, 7000) * (0.6 + 0.4 * unit(np.abs(y)))
    y = throat(unit(y) + breath * unit(air) * 2, formants); y = unit(y) * env * (1 + 0.22 * rough * slow(rng, n, 24))
    if gate:  # throat flutter: [(time, Hz), ...], depth. 25-70 Hz beating is what makes a growl feel dangerous
        ph = np.cumsum(curve(gate[0], n) * (1 + 0.25 * slow(rng, n, 9))) / SR; y *= 1 - gate[1] * (0.5 + 0.5 * np.cos(2 * np.pi * ph)) ** 0.7
    y = np.tanh(drive * y) / np.tanh(drive); y = unit(y) * np.clip(env * 1.4, 0, 1)
    if body:  # chest: the same folds, undistorted by the throat, 55-320 Hz with a little drive so small speakers still hint at it
        c = sum(g * unit(folds(np.random.default_rng(seed + 50), f * r, rough * 0.5, sub)) for r, g in ((1, 1), (2, 0.6), (0.5, 0.5))); c = np.tanh(2.2 * unit(band(c, 55, 320))) * env
        if gate: c *= 1 - gate[1] * 0.6 * (0.5 + 0.5 * np.cos(2 * np.pi * ph))
        y = sosfilt(butter(1, 1900, fs=SR, output="sos"), y) + body * unit(c)
    if extra is not None: y = y + extra(rng, n, env, f)
    fade = int(0.02 * SR); y[:fade] *= np.linspace(0, 1, fade); y[-fade:] *= np.linspace(1, 0, fade)
    return space(rng, y, tail, wet)


def scream(level, a, b, c):  # torn metal on top: detuned, frequency-modulated partials
    def go(rng, n, env, f):
        p = curve([(0, a), (0.35, b), (1, c)], n) * (1 + 0.03 * slow(rng, n, 30)); ph = 2 * np.pi * np.cumsum(p) / SR
        return level * env * unit(sum(np.sin(ph * r + 2.2 * np.sin(ph * r * 0.503)) / (i + 1) for i, r in enumerate((1, 1.52, 2.13, 2.97))))
    return go


def charge(rng, n, env, f):  # reactor winding up under the voice, crackling
    p = curve([(0, 90), (0.5, 420), (0.62, 1500), (1, 260)], n); ph = 2 * np.pi * np.cumsum(p) / SR; hum = np.sin(ph) + 0.6 * np.sign(np.sin(ph * 0.5)) + 0.4 * np.sin(ph * 3.01)
    snap = band((rng.random(n) > 0.9991) * rng.normal(0, 1, n), 900, 9000)
    return 0.30 * unit(hum) * curve([(0, 0.1), (0.5, 0.8), (0.65, 1), (1, 0)], n) + 0.5 * unit(snap) * env


def beast(level=0.3, a=520, b=980, c=300, inhale=0.0, snap=0.0):  # torn scream + wet breath in before the blast + jaws slamming shut
    def go(rng, n, env, f):
        t = np.arange(n) / SR; loud = np.clip((env - 0.5) * 2, 0, 1); out = scream(level, a, b, c)(rng, n, loud, f) + 0.30 * loud * unit(band(rng.normal(0, 1, n), 1200, 5200) * (0.4 + np.abs(slow(rng, n, 55))))
        if inhale: d = np.clip(t / inhale, 0, 1); out += 0.30 * np.where(t < inhale, d ** 1.6 * (1 - d) ** 0.25, 0) * unit(band(rng.normal(0, 1, n), 350, 2400)) * (1 + 0.5 * slow(rng, n, 30))
        if snap: u = t - (t[-1] - 0.16); k = np.where(u > 0, np.exp(-u * 55), 0); out += snap * k * (unit(band(rng.normal(0, 1, n), 300, 4200)) + np.sin(2 * np.pi * 95 * u))
        return out
    return go


VOICES = {
    "1_titan": dict(seed=1, dur=3.6, pitch=[(0, 62), (0.12, 96), (0.4, 88), (0.8, 58), (1, 40)], amp=[(0, 0), (0.05, 0.8), (0.2, 1), (0.65, 0.8), (1, 0)], rough=0.8, sub=0.8, breath=0.3, drive=5,
        layers=((1, 1), (1.51, 0.45), (0.5, 0.6)), formants=[([(0, 260), (0.2, 620), (0.7, 480), (1, 240)], 130, 1), ([(0, 800), (0.2, 1350), (1, 750)], 210, 0.7), ([(0, 2300), (1, 2000)], 420, 0.35)]),
    "2_naga_purba": dict(seed=2, dur=3.4, pitch=[(0, 120), (0.15, 300), (0.35, 250), (0.7, 150), (1, 70)], amp=[(0, 0), (0.04, 1), (0.5, 0.9), (0.8, 0.55), (1, 0)], rough=0.7, sub=0.55, breath=0.3, drive=5,
        layers=((1, 1), (0.5, 0.8), (0.252, 0.6)), extra=scream(0.32, 640, 1250, 380), formants=[([(0, 420), (0.2, 900), (1, 380)], 170, 1), ([(0, 1300), (0.2, 2100), (1, 1100)], 260, 0.9), ([(0, 3300), (1, 2800)], 500, 0.5)]),
    "3_paus_raksasa": dict(seed=3, dur=4.6, pitch=[(0, 95), (0.25, 165), (0.45, 240), (0.6, 205), (0.8, 120), (1, 82)], amp=[(0, 0), (0.18, 0.7), (0.45, 1), (0.75, 0.7), (1, 0)], rough=0.28, sub=0.35, breath=0.12, drive=2.4,
        layers=((1, 1), (1.503, 0.35), (0.5, 0.5)), formants=[([(0, 300), (0.45, 720), (1, 300)], 110, 1), ([(0, 900), (0.45, 1500), (1, 850)], 170, 0.6), ([(0, 2500), (1, 2300)], 400, 0.2)], tail=3.6, wet=0.6),
    "4_buaya_purba": dict(seed=4, dur=3.4, pitch=[(0, 34), (0.25, 48), (0.5, 44), (1, 26)], amp=[(0, 0), (0.1, 0.7), (0.3, 1), (0.7, 0.8), (1, 0)], rough=0.9, sub=0.3, breath=0.65, drive=6,
        layers=((1, 1), (2.02, 0.5)), formants=[([(0, 330), (0.3, 560), (1, 300)], 120, 1), ([(0, 1050), (0.3, 1500), (1, 950)], 240, 0.8), ([(0, 4200), (1, 3600)], 1300, 0.35)], wet=0.28),
    "5_reaktor": dict(seed=5, dur=4.0, pitch=[(0, 55), (0.45, 90), (0.58, 190), (0.75, 150), (1, 60)], amp=[(0, 0), (0.15, 0.45), (0.5, 0.65), (0.58, 1), (0.8, 0.9), (1, 0)], rough=0.75, sub=0.7, breath=0.35, drive=6,
        layers=((1, 1), (1.498, 0.5), (0.5, 0.6)), extra=charge, formants=[([(0, 260), (0.6, 780), (1, 320)], 140, 1), ([(0, 850), (0.6, 1800), (1, 900)], 240, 0.85), ([(0, 2600), (1, 2600)], 480, 0.4)]),
    "6_jinak": dict(seed=6, dur=2.6, pitch=[(0, 105), (0.2, 150), (0.4, 120), (0.65, 215), (0.85, 260), (1, 190)], amp=[(0, 0), (0.12, 0.8), (0.42, 0.45), (0.7, 0.9), (1, 0)], rough=0.3, sub=0.45, breath=0.12, drive=1.8,
        layers=((1, 1), (0.5, 0.45)), formants=[([(0, 300), (0.7, 680), (1, 420)], 120, 1), ([(0, 900), (0.7, 1500), (1, 1000)], 180, 0.5), ([(0, 2500), (1, 2500)], 400, 0.15)], tail=1.2, wet=0.18),
    # --- T-Rex: lower, rougher and meaner than Gorgara
    "trex_1_algojo": dict(seed=11, dur=4.9, pitch=[(0, 30), (0.27, 36), (0.33, 78), (0.45, 92), (0.75, 60), (1, 28)], amp=[(0, 0), (0.05, 0.28), (0.27, 0.36), (0.325, 1), (0.7, 0.92), (0.88, 0.4), (1, 0)], rough=0.62, sub=1.0, breath=0.18, drive=3.4, body=0.5, gate=([(0, 17), (0.3, 24), (0.4, 46), (0.8, 38), (1, 14)], 0.6),
        layers=((1, 1), (1.47, 0.6), (0.5, 0.8), (2.93, 0.3)), extra=beast(0.30, 430, 900, 260), formants=[([(0, 240), (0.3, 300), (0.4, 640), (0.8, 480), (1, 220)], 150, 1), ([(0, 700), (0.4, 1250), (1, 650)], 230, 0.9), ([(0, 2400), (0.4, 2900), (1, 2100)], 600, 0.45)], tail=3.2, wet=0.42),
    "trex_2_neraka": dict(seed=12, dur=4.6, pitch=[(0, 40), (0.12, 58), (0.5, 50), (1, 22)], amp=[(0, 0), (0.05, 0.85), (0.2, 1), (0.7, 0.9), (1, 0)], rough=0.68, sub=1.2, breath=0.22, drive=4.6, body=0.5, gate=([(0, 30), (0.3, 34), (0.7, 26), (1, 11)], 0.72),
        layers=((1, 1), (1.06, 0.8), (0.5, 0.9), (2.51, 0.35)), extra=beast(0.16, 300, 520, 170), formants=[([(0, 230), (0.2, 430), (0.7, 370), (1, 200)], 120, 1), ([(0, 650), (0.2, 980), (1, 560)], 190, 1), ([(0, 2000), (1, 1700)], 500, 0.4)], tail=3.8, wet=0.5),
    "trex_3_jerit_maut": dict(seed=13, dur=4.2, pitch=[(0, 70), (0.12, 185), (0.4, 230), (0.7, 120), (1, 34)], amp=[(0, 0), (0.05, 1), (0.55, 1), (0.8, 0.6), (1, 0)], rough=0.68, sub=0.9, breath=0.18, drive=3.8, body=0.5, gate=([(0, 60), (0.4, 72), (0.8, 40), (1, 18)], 0.5),
        layers=((1, 0.8), (0.5, 0.9), (0.253, 1.0), (1.93, 0.4)), extra=beast(0.42, 700, 1650, 340), formants=[([(0, 380), (0.2, 820), (0.6, 700), (1, 280)], 190, 1), ([(0, 1200), (0.25, 1900), (1, 900)], 300, 1), ([(0, 3000), (1, 2600)], 700, 0.7)], tail=3.0, wet=0.4),
    "trex_4_mengintai": dict(seed=14, dur=5.2, pitch=[(0, 24), (0.4, 31), (0.7, 37), (1, 20)], amp=[(0, 0), (0.17, 0.05), (0.24, 0.7), (0.5, 0.85), (0.75, 1), (0.92, 0.5), (1, 0.05)], rough=0.56, sub=1.0, breath=0.36, drive=2.1, body=0.5, gate=([(0, 11), (0.5, 15), (0.8, 21), (1, 9)], 0.85),
        layers=((1, 1), (1.98, 0.6), (0.5, 0.5)), extra=beast(0.0, inhale=0.85, snap=0.9), formants=[([(0, 260), (0.6, 420), (1, 240)], 130, 1), ([(0, 760), (0.6, 1050), (1, 700)], 210, 0.9), ([(0, 2600), (1, 2300)], 800, 0.4)], tail=2.0, wet=0.25),
    "trex_5_raja_murka": dict(seed=15, dur=6.0, pitch=[(0, 60), (0.06, 95), (0.24, 60), (0.33, 34), (0.40, 88), (0.5, 128), (0.75, 82), (1, 24)], amp=[(0, 0), (0.03, 0.95), (0.2, 0.75), (0.32, 0.22), (0.39, 1), (0.72, 1), (0.88, 0.4), (1, 0)], rough=0.68, sub=1.0, breath=0.20, drive=4.2, body=0.5, gate=([(0, 44), (0.3, 18), (0.42, 52), (0.75, 40), (1, 12)], 0.6),
        layers=((1, 1), (1.49, 0.6), (0.5, 0.9), (0.251, 0.5)), extra=beast(0.42, 480, 1250, 240, snap=0.5), formants=[([(0, 300), (0.08, 640), (0.32, 280), (0.45, 740), (1, 220)], 160, 1), ([(0, 900), (0.45, 1500), (1, 640)], 250, 0.95), ([(0, 2500), (0.45, 3000), (1, 2100)], 620, 0.55)], tail=3.8, wet=0.46),
    # Neraka crossed with a lion: the mouth opens slowly (aa-OOH-uh), pitch arcs up then falls, short grunts close it
    "trex_2a_neraka_singa": dict(seed=21, dur=5.2, pitch=[(0, 46), (0.12, 62), (0.32, 88), (0.5, 84), (0.8, 56), (1, 34)], amp=[(0, 0), (0.08, 0.45), (0.26, 1), (0.6, 0.95), (0.85, 0.5), (1, 0)], rough=0.50, sub=0.95, breath=0.14, drive=4.2, body=0.7, gate=([(0, 20), (0.35, 31), (0.7, 27), (1, 13)], 0.48),
        layers=((1, 1), (1.03, 0.6), (0.5, 0.8), (2, 0.35)), extra=beast(0.05, 260, 420, 160), formants=[([(0, 220), (0.3, 520), (0.55, 460), (1, 210)], 110, 1), ([(0, 600), (0.3, 980), (1, 560)], 170, 0.75), ([(0, 2000), (1, 1700)], 450, 0.2)], tail=3.6, wet=0.45),
    "trex_2b_neraka_singa_dengus": dict(seed=22, dur=7.4, pitch=[(0, 44), (0.10, 62), (0.22, 90), (0.36, 82), (0.52, 48), (0.60, 62), (0.66, 44), (0.73, 58), (0.79, 42), (0.86, 52), (1, 32)],
        amp=[(0, 0), (0.05, 0.4), (0.17, 1), (0.40, 0.95), (0.52, 0.12), (0.58, 0.95), (0.655, 0.06), (0.71, 0.8), (0.785, 0.05), (0.84, 0.6), (0.93, 0.08), (1, 0)], rough=0.50, sub=0.95, breath=0.18, drive=4.2, body=0.7, gate=([(0, 20), (0.25, 31), (0.5, 24), (1, 17)], 0.48),
        layers=((1, 1), (1.03, 0.6), (0.5, 0.8), (2, 0.35)), extra=beast(0.05, 260, 420, 160), formants=[([(0, 220), (0.2, 530), (0.36, 460), (0.52, 250), (0.59, 430), (0.66, 250), (0.72, 400), (0.79, 240), (0.85, 360), (1, 210)], 110, 1), ([(0, 600), (0.2, 990), (1, 600)], 170, 0.75), ([(0, 2000), (1, 1700)], 450, 0.2)], tail=3.2, wet=0.42),
    "trex_2c_neraka_paling_bass": dict(seed=23, dur=6.0, pitch=[(0, 34), (0.15, 48), (0.38, 66), (0.6, 60), (0.85, 40), (1, 25)], amp=[(0, 0), (0.10, 0.5), (0.30, 1), (0.68, 0.95), (0.88, 0.5), (1, 0)], rough=0.55, sub=1.0, breath=0.12, drive=4.6, body=1.05, gate=([(0, 16), (0.4, 25), (0.75, 21), (1, 10)], 0.52),
        layers=((1, 1), (1.04, 0.7), (0.5, 0.7), (2, 0.5)), extra=beast(0.04, 220, 360, 140), formants=[([(0, 200), (0.35, 430), (0.6, 380), (1, 190)], 100, 1), ([(0, 540), (0.35, 820), (1, 500)], 150, 0.65), ([(0, 1800), (1, 1500)], 400, 0.15)], tail=4.2, wet=0.5),
}

def voice(name):  # clean mono at SR, for make_soundtrack.py
    y = sosfilt(butter(2, 45, "high", fs=SR, output="sos"), roar(**VOICES[name])); return y / (np.sqrt((y[: 3 * SR] ** 2).mean()) * 5 + 1e-9)


if __name__ == "__main__":
    out = Path(sys.argv[1] if len(sys.argv) > 1 else "projects/membuat-godzilla/output/auman"); out.mkdir(parents=True, exist_ok=True)
    for name in sys.argv[2:] or VOICES:
        y = sosfilt(butter(2, 32, "high", fs=SR, output="sos"), roar(**VOICES[name])); wav = out / f"{name}.wav"
        wavfile.write(wav, SR, (unit(y) * 0.92 * 32767).astype(np.int16))
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(wav), "-af", ("" if VOICES[name].get("body") else "bass=g=5:f=110,") + "loudnorm=I=-15:TP=-1.5:LRA=11", "-ar", "44100", "-b:a", "192k", str(out / f"{name}.mp3")], check=True); print(out / f"{name}.mp3")
