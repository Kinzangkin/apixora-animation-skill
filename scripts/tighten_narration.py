#!/usr/bin/env python3
"""
Tighten an external narration (e.g. ElevenLabs) and auto-sync it to a storyboard (1 paragraph = 1 scene).

1. Detects pauses (RMS), picks the N-1 scene-boundary pauses with dynamic programming
   (pause length + closeness to the position expected from paragraph length).
2. Rebuilds the audio with shorter pauses: scene boundary -> --scene-gap, inside a scene -> --inner-gap
   (short crossfades, no clicks), then optional gentle speed-up (--tempo, ffmpeg atempo).
3. Writes output/narasi.mp3 + output/timings.json with scene spans and per-word timestamps
   (words are spread over voiced time only, so captions never sit in silence).

Usage:
  python3 scripts/tighten_narration.py projects/padi-subur path/to/narration.mp3 [--scene-gap 0.45] [--inner-gap 0.22] [--tempo 1.05]
"""

import argparse
import json
import math
import re
import subprocess
from pathlib import Path

import numpy as np

SR = 44100
HOP = 0.02


def decode(path):
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
        capture_output=True, check=True,
    ).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


def find_gaps(x, min_len=0.16):
    hop = int(SR * HOP)
    n = len(x) // hop
    rms = np.sqrt(np.mean(x[: n * hop].reshape(n, hop) ** 2, axis=1) + 1e-12)
    floor, loud = np.percentile(rms, 10), np.percentile(rms, 90)
    thr = floor + (loud - floor) * 0.08
    silent = rms < thr
    first = int(np.argmax(~silent))
    last = n - 1 - int(np.argmax(~silent[::-1]))
    gaps, i = [], first
    while i <= last:
        if silent[i]:
            j = i
            while j <= last and silent[j]:
                j += 1
            if (j - i) * HOP >= min_len:
                gaps.append({"s": i * HOP, "e": j * HOP, "len": (j - i) * HOP, "mid": (i + j) / 2 * HOP})
            i = j
        else:
            i += 1
    return gaps, first * HOP, (last + 1) * HOP


def choose_boundaries(gaps, s_start, s_end, texts):
    """DP over (scene, ending pause): rewards long pauses at cuts AND a consistent speaking rate per scene."""
    N, K, G = len(texts), len(texts) - 1, len(gaps)
    if G < K:
        raise SystemExit(f"Only {G} pauses found for {K} scene boundaries")
    chars = [len(re.sub(r"[^\w]", "", t)) + 3 * len(re.findall(r"[.,?!:…]|\.\.\.", t)) for t in texts]
    # voiced time between pause j-1 end and pause j start; prefix sums over segments
    seg = [gaps[0]["s"] - s_start] + [gaps[j]["s"] - gaps[j - 1]["e"] for j in range(1, G)] + [s_end - gaps[-1]["e"]]
    pre = [0.0]
    for v in seg:
        pre.append(pre[-1] + v)
    rate = pre[-1] / sum(chars)  # seconds of voice per char

    def voiced(i, j):  # scene spans segments i..j (segment idx), i.e. after pause i-1 until pause j
        return pre[j + 1] - pre[i]

    def pause_bonus(j):
        return 1.6 * math.log(gaps[j]["len"] / 0.16 + 1)

    def rate_cost(k, i, j):
        return 7.0 * math.log(max(0.05, voiced(i, j)) / (rate * chars[k])) ** 2

    NEG = -1e18
    # dp[k][j]: scene k ends at pause j (k < K); last scene ends at s_end (segment G)
    dp = [[NEG] * G for _ in range(K)]
    bt = [[-1] * G for _ in range(K)]
    for j in range(G):
        dp[0][j] = pause_bonus(j) - rate_cost(0, 0, j)
    for k in range(1, K):
        for j in range(k, G):
            best, bi = NEG, -1
            for i in range(k - 1, j):
                if dp[k - 1][i] <= NEG / 2:
                    continue
                v = dp[k - 1][i] - rate_cost(k, i + 1, j)
                if v > best:
                    best, bi = v, i
            if bi >= 0:
                dp[k][j] = best + pause_bonus(j)
                bt[k][j] = bi
    j = max(range(G), key=lambda q: dp[K - 1][q] - rate_cost(K, q + 1, G) if dp[K - 1][q] > NEG / 2 else NEG)
    chosen = []
    for k in range(K - 1, -1, -1):
        chosen.insert(0, j)
        j = bt[k][j]
    return chosen


def tokenize(text):
    return [t for t in text.replace("...", "…").split() if t]


def word_weight(w):
    k = max(2, len(re.sub(r"[^\w]", "", w))) + 2
    return k


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("project")
    ap.add_argument("audio")
    ap.add_argument("--scene-gap", type=float, default=0.45)
    ap.add_argument("--inner-gap", type=float, default=0.22)
    ap.add_argument("--tempo", type=float, default=1.0)
    ap.add_argument("--lead", type=float, default=0.35, help="silence before first word")
    ap.add_argument("--tail", type=float, default=1.6, help="silence after last word")
    a = ap.parse_args()

    proj = Path(a.project)
    sb = json.loads((proj / "storyboard.json").read_text(encoding="utf-8"))
    texts = [s["text"] for s in sb["scenes"]]
    x = decode(a.audio)
    gaps, s_start, s_end = find_gaps(x)
    chosen = set(choose_boundaries(gaps, s_start, s_end, texts))

    # Rebuild audio: keep speech, replace each pause with a shorter one
    keep = 0.06  # keep a little natural tail/onset around every pause
    fade = int(SR * 0.012)
    pieces, cursor, out_t = [], s_start, a.lead
    segs = []  # (orig_start, orig_end, new_start) for voiced segments
    pieces.append(np.zeros(int(SR * a.lead), dtype=np.float32))
    boundary_new_times = []
    for gi, g in enumerate(gaps + [{"s": s_end, "e": s_end, "len": 0}]):
        seg_s, seg_e = cursor, g["s"] + keep if g["len"] else s_end
        chunk = x[int(seg_s * SR): int(seg_e * SR)].copy()
        if len(chunk) > 2 * fade:
            chunk[:fade] *= np.linspace(0, 1, fade)
            chunk[-fade:] *= np.linspace(1, 0, fade)
        segs.append((seg_s, seg_e, out_t))
        pieces.append(chunk)
        out_t += len(chunk) / SR
        if not g["len"]:
            break
        is_boundary = gi in chosen
        target = a.scene_gap if is_boundary else min(a.inner_gap, max(0.0, g["len"] - 2 * keep))
        if is_boundary:
            boundary_new_times.append((out_t, out_t + target))
        pieces.append(np.zeros(int(SR * target), dtype=np.float32))
        out_t += target
        cursor = g["e"] - keep
    pieces.append(np.zeros(int(SR * a.tail), dtype=np.float32))
    y = np.concatenate(pieces)

    out_dir = proj / "output"
    out_dir.mkdir(parents=True, exist_ok=True)
    tmp_wav = out_dir / "_tight.wav"
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", str(tmp_wav)],
        input=y.astype(np.float32).tobytes(), check=True,
    )
    final_mp3 = out_dir / "narasi.mp3"
    af = f"atempo={a.tempo},loudnorm=I=-16:TP=-1.5:LRA=11" if a.tempo != 1.0 else "loudnorm=I=-16:TP=-1.5:LRA=11"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(tmp_wav), "-af", af, "-ar", "44100", "-b:a", "160k", str(final_mp3)], check=True)
    tmp_wav.unlink()
    total = len(y) / SR / a.tempo

    # Scene spans in new timeline
    k = 1.0 / a.tempo
    speech_spans = []
    starts = [a.lead] + [e for (_, e) in boundary_new_times]
    ends = [s for (s, _) in boundary_new_times] + [len(y) / SR - a.tail]
    voiced = [(ns, ns + (oe - os)) for (os, oe, ns) in segs]
    spans = []
    for i, text in enumerate(texts):
        s0, s1 = starts[i], ends[i]
        # voiced intervals inside this scene
        iv = [(max(s0, v0), min(s1, v1)) for v0, v1 in voiced if v1 > s0 and v0 < s1]
        vt = sum(b - a_ for a_, b in iv) or (s1 - s0)
        toks = tokenize(text)
        # Phrase-level alignment: if the scene has as many voiced chunks as punctuation phrases,
        # map phrase i -> chunk i (exact), else spread over all voiced time.
        phrases, cur = [], []
        for t_ in toks:
            cur.append(t_)
            if re.search(r"[.,?!:…]$", t_):
                phrases.append(cur); cur = []
        if cur:
            phrases.append(cur)
        groups = list(zip(phrases, iv)) if len(phrases) == len(iv) else [(toks, None)]
        words = []
        for ph, ivx in groups:
            sub = [ivx] if ivx else iv
            vt = sum(b - a_ for a_, b in sub) or (s1 - s0)
            ws = [word_weight(t_) for t_ in ph]
            tw = sum(ws)
            acc = 0.0

            def at(v, sub=sub):  # voiced-time -> timeline
                rem = v
                for a_, b in sub:
                    if rem <= b - a_:
                        return a_ + rem
                    rem -= b - a_
                return sub[-1][1] if sub else s1

            for t_, w_ in zip(ph, ws):
                st = at(vt * acc / tw)
                acc += w_
                en = at(vt * acc / tw)
                words.append({"word": t_.replace("…", "..."), "start": round(st * k, 3), "end": round((st + (en - st) * 0.92) * k, 3)})
        spans.append({"speechStart": round(s0 * k, 3), "speechEnd": round(s1 * k, 3), "words": words})
    for i, sp in enumerate(spans):
        sp["start"] = 0.0 if i == 0 else spans[i - 1]["end"]
        sp["end"] = round(total, 3) if i == len(spans) - 1 else round((ends[i] + a.scene_gap * 0.7) * k, 3)

    timings = {"total": round(total, 3), "source": Path(a.audio).name, "spans": spans}
    (out_dir / "timings.json").write_text(json.dumps(timings, indent=1, ensure_ascii=False), encoding="utf-8")
    orig = len(x) / SR
    print(f"[Tighten] {orig:.1f}s -> {total:.1f}s ({len(gaps)} pauses, {len(chosen)} scene cuts) -> {final_mp3}")
    for i, sp in enumerate(spans):
        print(f"  {i+1:2d} {sp['start']:6.2f}-{sp['end']:6.2f}  {texts[i][:50]}")


if __name__ == "__main__":
    main()
