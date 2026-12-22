#!/usr/bin/env python3
"""
New recording without an SRT, same script: find every word by matching it with the previous narration (whose word times are known).
  python3 scripts/align.py projects/<slug> rekaman.mp3      needs: pip install librosa
Reads output/timings.json + narasi.mp3 (old), writes narasi.mp3 + subtitle.srt (new) and keeps output/timings_lama.json for retime.py.
"""
import json, re, shutil, sys
from pathlib import Path
import librosa, numpy as np

proj, rec = Path(sys.argv[1]), sys.argv[2]
old = json.loads((proj / "output/timings.json").read_text()); W = old["words"]; SR, HOP = 16000, 160


def feat(f):
    y, _ = librosa.load(f, sr=SR, mono=True); y = y / (np.abs(y).max() + 1e-9)
    m = librosa.feature.mfcc(y=librosa.effects.preemphasis(y), sr=SR, n_mfcc=20, n_fft=512, hop_length=HOP, n_mels=40)[1:]
    db = librosa.power_to_db(librosa.feature.rms(y=y, frame_length=512, hop_length=HOP)[0] ** 2, ref=np.max); n = min(m.shape[1], len(db)); m, db = m[:, :n], db[:n]
    v = db > -36; z = (m - m[:, v].mean(1, keepdims=True)) / (m[:, v].std(1, keepdims=True) + 1e-6)
    return z, v, n * HOP / SR


def speech(v):  # drop silence so different pauses do not disturb the match; keep the original frame numbers
    k = np.convolve(v, np.ones(9), "same") > 0; return np.flatnonzero(k)


(A, va, _), (B, vb, dur) = feat(str(proj / "narasi.mp3")), feat(rec)
ia, ib = speech(va), speech(vb); X = lambda M, i: np.vstack([M[:, i], librosa.feature.delta(M)[:, i] * 1.5])
_, path = librosa.sequence.dtw(X(A, ia), X(B, ib), metric="cosine", step_sizes_sigma=np.array([[1, 1], [1, 2], [2, 1]]), weights_mul=np.array([1.0, 1.4, 1.4]), global_constraints=True, band_rad=0.12)
path = path[::-1]; to = lambda t: float(np.interp(t * SR / HOP, ia[path[:, 0]], ib[path[:, 1]]) * HOP / SR)
# speech blocks of the new recording: sentence starts snap to the beginning of a block
q = vb.astype(int); edge = np.flatnonzero(np.diff(np.r_[0, q, 0])); on, off = edge[::2] * HOP / SR, edge[1::2] * HOP / SR
blocks = []
for s, e in zip(on, off):
    if blocks and s - blocks[-1][1] < 0.16: blocks[-1][1] = e
    elif e - s > 0.04: blocks.append([s, e])
new, moved = [], []
for i, w in enumerate(W):
    s, e = to(w["start"]), to(w["end"])
    if i == 0 or w["start"] - W[i - 1]["end"] > 0.15:
        b = min(blocks, key=lambda b: abs(b[0] - s)); moved.append((round(b[0] - s, 2), w["word"], round(s, 1)))
        if abs(b[0] - s) < 0.45: s = b[0]
    new.append([w["word"], s, max(e, s + 0.05)])
for i in range(len(new) - 1): new[i][2] = min(new[i][2], new[i + 1][1])
print("geseran awal frasa terbesar:", sorted(moved, key=lambda x: -abs(x[0]))[:8])
stamp = lambda t: f"{int(t) // 3600:02}:{int(t) // 60 % 60:02}:{int(t) % 60:02},{int(round(t % 1 * 1000)) % 1000:03}"
cues, cur = [], []
for w in new:
    cur.append(w)
    if re.search(r"[.,!?:…]$", w[0]) or len(cur) >= 5: cues.append(cur); cur = []
if cur: cues.append(cur)
shutil.copy(proj / "output/timings.json", proj / "output/timings_lama.json"); shutil.copy(rec, proj / "narasi.mp3")
(proj / "subtitle.srt").write_text("\n".join(f"{i + 1}\n{stamp(c[0][1])} --> {stamp(c[-1][2])}\n{' '.join(w[0] for w in c)}\n" for i, c in enumerate(cues)), encoding="utf-8")
print(f"{dur:.1f} dtk, {len(new)} kata, blok suara {len(blocks)}")
