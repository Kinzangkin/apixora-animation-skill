#!/usr/bin/env node
// Compact narration timing for writing a storyboard. Read THIS instead of output/timings.json (10x shorter).
// Usage: npm run -s cues -- projects/<slug>
import { loadProject } from './lib.mjs';
const { timings } = loadProject(process.argv[2]);
if (!timings) { console.error('No timings yet: run srt_to_timings.py or generate_voice.py first'); process.exit(1); }
const f = (n) => Number(n.toFixed(1));
const lines = [];
let cur = [];
for (const w of timings.words) {
  cur.push(w);
  if (/[.!?]["”']?$/.test(w.word)) { lines.push(cur); cur = []; }
}
if (cur.length) lines.push(cur);
for (const l of lines) console.log(`${f(l[0].start)}-${f(l.at(-1).end)} ${l.map((w, i) => (i && i % 3 === 0 ? `(${f(w.start)})` : '') + w.word).join(' ')}`);
console.log(`total ${f(timings.totalDuration)}`);
