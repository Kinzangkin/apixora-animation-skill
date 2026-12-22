// Pose-to-pose acting. A performance is a list of keys: { t, pose, dur?, ...overrides } (t = absolute seconds).
// Every channel moves with a spring (tiny anticipation, overshoot, settle), and channels are staggered:
// eyes lead, then the head, then the body, hands arrive last. That stagger is what makes a drawing look alive.

const LAG = { look: -0.06, lookY: -0.06, eye: -0.04, brow: -0.03, tilt: 0.05, headX: 0.05, headY: 0.05, lh: 0.10, rh: 0.10, match: 0.12 };
const SOFT = new Set(['eye', 'joy', 'tear', 'match', 'cane', 'walk', 'mouth', 'lb', 'rb', 'lantern']); // no overshoot

export function spring(x) {
  if (x <= 0) return 0;
  const s = 1 - Math.exp(-6 * x) * (Math.cos(7 * x) + (6 / 7) * Math.sin(7 * x));
  return x < 0.24 ? s - 0.045 * Math.sin((x / 0.24) * Math.PI) : s;
}
const smooth = (x) => { const c = Math.max(0, Math.min(1, x)); return c * c * (3 - 2 * c); };
const lerp = (a, b, k) => (Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * k) : a + (b - a) * k);

export function poseAt(POSES, keys, sec) {
  const full = (k) => {
    if (!POSES[k.pose]) throw new Error(`Unknown pose "${k.pose}". Available: ${Object.keys(POSES).join(', ')}`);
    const { t, pose, dur, ...over } = k;
    return { ...POSES.base, ...POSES[pose], ...over };
  };
  let i = 0;
  while (i + 1 < keys.length && keys[i + 1].t <= sec + 0.08) i++;
  const cur = full(keys[i]);
  if (i === 0) return cur;
  const prev = full(keys[i - 1]), dur = keys[i].dur ?? 0.55, out = {};
  for (const ch of Object.keys(cur)) {
    if (typeof cur[ch] === 'string' || typeof cur[ch] === 'boolean') { out[ch] = cur[ch]; continue; }
    const x = (sec - keys[i].t - (LAG[ch] ?? 0)) / dur;
    out[ch] = lerp(prev[ch], cur[ch], SOFT.has(ch) ? smooth(x) : spring(x));
  }
  return out;
}
