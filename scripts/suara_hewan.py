#!/usr/bin/env python3
"""Real animal recordings (src/assets/suara, sources in SUMBER.md) turned into sfx for make_soundtrack.py.
Slowing a recording down makes the animal bigger. Listen to every sfx:  python3 scripts/suara_hewan.py out.mp3 [name ...]"""
import subprocess, sys
from functools import lru_cache
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfiltfilt

SR = 44100
DIR = Path(__file__).resolve().parent.parent / "src/assets/suara"
filt = lambda x, f, kind: sosfiltfilt(butter(2, f, kind, fs=SR, output="sos"), x)


@lru_cache(None)
def rekam(nama):
    p = subprocess.run(["ffmpeg", "-v", "error", "-i", str(DIR / f"{nama}.ogg"), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True)
    return np.frombuffer(p.stdout, "<f4").astype(float)


def main(nama, laju=1.0, lo=30):
    """Play a recording at another speed: 0.5 = twice as long and an octave lower."""
    x = rekam(nama); y = np.interp(np.arange(0, len(x) - 1, laju), np.arange(len(x)), filt(x, min(SR * 0.45, SR * 0.45 / max(laju, 1)), "low"))
    return filt(y, lo, "high")


def lapis(bagian, dorong=1.6, ekor=0.35):
    """Stack (start, samples, loudness), then saturate so the layers glue into one throat."""
    n = max(int(a * SR) + len(x) for a, x, _ in bagian); y = np.zeros(n)
    for a, x, v in bagian: i = int(a * SR); y[i:i + len(x)] += x * v
    y /= np.abs(y).max(); y = np.tanh(dorong * y) / np.tanh(dorong); k = int(ekor * SR); y[-k:] *= np.linspace(1, 0, k) ** 1.5
    return y


def potong(x, a, b, tepi=0.15):
    y = x[int(a * SR):int(b * SR)].copy(); k = int(tepi * SR); y[:k] *= np.linspace(0, 1, k); y[-k:] *= np.linspace(1, 0, k)
    return y


R = {
    # T-Rex: a lion for the attack, the same lion an octave lower for size, a grizzly for the gravel underneath
    "auman_trex": lambda: lapis([(0, main("singa_1", 0.60), 1.0), (0.02, filt(main("singa_1", 0.32), 420, "low")[: int(3.6 * SR)], 0.75), (0.15, potong(main("grizzly_geram_2", 0.55), 0.6, 4.0), 0.6)], 2.0, 0.9),
    "auman_trex_singa": lambda: lapis([(0, main("singa_1", 0.72), 1.0), (0.02, filt(main("singa_1", 0.40), 420, "low")[: int(3.0 * SR)], 0.5)], 1.5, 0.7),
    "auman_trex_seram": lambda: lapis([(0, main("singa_1", 0.48), 1.0), (0.5, main("singa_2", 0.56), 0.7), (0, filt(main("singa_1", 0.26), 380, "low")[: int(4.6 * SR)], 0.9), (0.1, potong(main("grizzly_geram_2", 0.42), 0.5, 4.8), 0.8)], 2.8, 1.2),
    "geram_trex": lambda: lapis([(0, filt(potong(main("grizzly_geram_1", 0.72), 1.2, 5.0, 0.4), 160, "high"), 1.0), (0, potong(filt(main("grizzly_geram_1", 0.45), 300, "low"), 1.9, 5.7, 0.4), 0.3)], 2.2, 0.8),
    "hela": lambda: lapis([(0, main("singa_dengus", 0.62), 1.0)], 1.3, 0.8),
    # baby T-Rex: chicks while tiny, a young-sounding lion once it grows
    "ciap": lambda: main("anak_ayam_1", 0.86, 300),
    "ciap2": lambda: main("anak_ayam_2", 0.80, 300),
    "bayi_raung": lambda: lapis([(0, main("singa_2", 1.45, 120), 1.0)], 1.3, 0.25),
    "huek": lambda: lapis([(0, main("babi_dengus", 0.85), 1.0)], 1.8, 0.2),
    "kunyah_bayi": lambda: lapis([(0, main("grizzly_kunyah_1", 1.15), 1.0), (0.24, main("grizzly_kunyah_3", 1.1), 0.8)], 5, 0.1),
    "kunyah_besar": lambda: lapis([(0, main("grizzly_kunyah_2", 0.8), 1.0), (0.3, main("grizzly_kunyah_1", 0.7), 0.8)], 5, 0.15),
    "petok": lambda: main("ayam_petok_1"),
    "petok2": lambda: main("ayam_petok_2"),
    "petok_marah": lambda: main("ayam_marah"),
    "petok_ribut": lambda: main("ayam_ribut_1"),
}
#: loudness (RMS of the loud half) each sound is brought to, before the storyboard's own volume
KERAS = {"auman_trex": 0.34, "auman_trex_singa": 0.34, "auman_trex_seram": 0.34, "geram_trex": 0.24, "hela": 0.12, "bayi_raung": 0.22, "huek": 0.2, "ciap": 0.13, "ciap2": 0.13, "petok_marah": 0.24, "petok_ribut": 0.18}


@lru_cache(None)
def suara(nama):
    x = R[nama](); e = np.sqrt(np.convolve(x * x, np.ones(2205) / 2205, "same")); x = x * KERAS.get(nama, 0.18) / np.sqrt((e[e >= np.median(e)] ** 2).mean())
    return np.where(np.abs(x) > 0.8, np.sign(x) * (0.8 + 0.2 * np.tanh((np.abs(x) - 0.8) / 0.2)), x)


if __name__ == "__main__":
    y = np.concatenate([np.concatenate([suara(k), np.zeros(int(0.9 * SR))]) for k in (sys.argv[2:] or R)])
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-b:a", "192k", sys.argv[1]], input=(y * 0.9).astype("<f4").tobytes(), check=True)
