#!/usr/bin/env python3
"""
English recording without an SRT: find every word offline by forced alignment with the approved text.
  python3 scripts/align_en.py projects/<slug> [teks.txt]      needs: pip install pocketsphinx
Reads narasi.mp3 + ELEVENLABS_EN.txt (tone tags are ignored), writes subtitle.srt. Then: python3 scripts/srt_to_timings.py projects/<slug>
"""
import re, subprocess, sys
from pathlib import Path
from pocketsphinx import Decoder

proj = Path(sys.argv[1]); text = Path(sys.argv[2]) if len(sys.argv) > 2 else proj / "ELEVENLABS_EN.txt"
EXTRA = {"trex": "T IY R EH K S", "sixtysix": "S IH K S T IY S IH K S", "chernobyl": "CH ER N OW B AH L", "autopilot": "AO T OW P AY L AH T", "komodo": "K AH M OW D OW", "gorgara": "G AO R G AA R AH", "godzilla": "G AA D Z IH L AH", "dishcloth": "D IH SH K L AO TH", "squints": "S K W IH N T S"}
show = re.sub(r"\[[^\]]*\]", " ", text.read_text(encoding="utf-8")).split()
say = [re.sub(r"[^a-z']", "", w.lower().replace("’", "'")) for w in show]
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(proj / "narasi.mp3"), "-ac", "1", "-ar", "16000", "-f", "s16le", "-"], capture_output=True, check=True).stdout
d = Decoder(samprate=16000, loglevel="FATAL", beam=1e-80, wbeam=1e-60, pbeam=1e-80)
for w, p in EXTRA.items():
    if d.lookup_word(w) is None: d.add_word(w, p, True)
missing = sorted({w for w in say if d.lookup_word(w) is None})
if missing: sys.exit(f"Tambahkan pengucapan ke EXTRA: {missing}")
d.set_align_text(" ".join(say)); d.start_utt(); d.process_raw(raw, full_utt=True); d.end_utt()
seg = [(re.sub(r"\(\d+\)$", "", s.word), s.start_frame / 100, (s.end_frame + 1) / 100) for s in d.seg() if not re.match(r"[<\[(]", s.word)]
if [s[0] for s in seg] != say: sys.exit(f"Teks dan rekaman tidak cocok: {len(seg)} dari {len(say)} kata")
stamp = lambda t: f"{int(t) // 3600:02}:{int(t) // 60 % 60:02}:{int(t) % 60:02},{int(round(t % 1 * 1000)) % 1000:03}"
out = [f"{i + 1}\n{stamp(a)} --> {stamp(b)}\n{w}\n" for i, (w, (_, a, b)) in enumerate(zip(show, seg))]  # one word per cue = exact word times
(proj / "subtitle.srt").write_text("\n".join(out), encoding="utf-8")
cues, cur = [], []  # phrases for the platforms' own subtitle upload
for w, (_, a, b) in zip(show, seg):
    cur.append((w, a, b))
    if re.search(r"[.,!?…]$", w) or len(cur) >= 7: cues.append(cur); cur = []
if cur: cues.append(cur)
(proj / "subtitle_upload.srt").write_text("\n".join(f"{i + 1}\n{stamp(c[0][1])} --> {stamp(c[-1][2])}\n{' '.join(w[0] for w in c)}\n" for i, c in enumerate(cues)), encoding="utf-8")
print(f"{len(seg)} kata, sampai {seg[-1][2]:.1f} dtk")
print(" ".join(f"{w}@{a:.2f}" for w, (_, a, _b) in zip(show, seg)))
