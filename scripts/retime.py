#!/usr/bin/env python3
"""
New narration, same script: move every scene, pose, dialogue span and sound to the moment its word is spoken now.
  cp projects/<slug>/output/timings.json lama.json      (before replacing narasi.mp3 + subtitle.srt)
  python3 scripts/srt_to_timings.py projects/<slug>     (new voice)
  python3 scripts/retime.py projects/<slug> lama.json
"""
import difflib, json, re, subprocess, sys
from pathlib import Path
import numpy as np

proj, old = Path(sys.argv[1]), json.loads(Path(sys.argv[2]).read_text())
new, f = json.loads((proj / "output/timings.json").read_text()), proj / "storyboard.json"
sb = json.loads(f.read_text()); key = lambda w: re.sub(r"[\W_]", "", w["word"]).lower()
A, B = old["words"], new["words"]; X, Y = [0.0], [0.0]
for m in difflib.SequenceMatcher(None, [key(w) for w in A], [key(w) for w in B], autojunk=False).get_matching_blocks():
    for k in range(m.size):
        for e in ("start", "end"):
            x, y = A[m.a + k][e], B[m.b + k][e]
            if x > X[-1] + 1e-3 and y >= Y[-1]: X.append(x); Y.append(y)
if len(X) < len(A): sys.exit("Naskah lama dan baru terlalu berbeda; susun ulang waktunya dengan cues.")
X.append(max(old["totalDuration"], X[-1] + .01)); Y.append(max(new["totalDuration"], Y[-1]))
at = lambda t: round(float(np.interp(t, X, Y)), 2)
acting = lambda a: "; ".join(k if k.startswith("+") else f"{at(float(k.split()[0]))} {' '.join(k.split()[1:])}" for k in (p.strip() for p in a.split(";")) if k) if isinstance(a, str) else a
for s in sb["scenes"]:
    for k in ("start", "end"):
        if k in s: s[k] = at(s[k])
    for who in [s, *s.get("extras", [])]:
        if "acting" in who: who["acting"] = acting(who["acting"])
    if "strikeBeats" in s: s["strikeBeats"] = [at(t) for t in s["strikeBeats"]]
sb["scenes"][-1]["end"] = round(new["totalDuration"], 2)
if "dialogue" in sb: sb["dialogue"] = [[at(d[0]), at(d[1]), *d[2:]] for d in sb["dialogue"]]
snd = sb.get("sound", {})
for part in [snd.get("music", []), snd.get("sfx", []), *snd.get("ambience", {}).values()]:
    for e in part: e[0] = at(e[0])
f.write_text(json.dumps(sb, indent=1, ensure_ascii=False)); subprocess.run([sys.executable, str(Path(__file__).with_name("srt_to_timings.py")), str(proj)], check=True)
