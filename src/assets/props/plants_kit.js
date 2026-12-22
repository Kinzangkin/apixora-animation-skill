// Building blocks for believable plants. Low-level shapes live in the mesh builder: b.addTube, b.addLeaf, b.addRibbon (src/engine/math.js).
import { mul, rnd } from './parts.js';

/** Slightly different colour per leaf mass: some warmer, some cooler. */
export const vary = (c, i, seed = 1, k = 0.16) => { const w = (rnd(i, seed + 9) - 0.5) * k * 2, l = 1 + (rnd(i, seed + 8) - 0.5) * k; return [Math.min(1, c[0] * (l + w * 1.4)), Math.min(1, c[1] * l), Math.min(1, c[2] * (l - w))]; };

/** Even directions over a sphere. */
export const dirAt = (i, n) => { const y = 1 - (2 * (i + 0.5)) / n, q = Math.sqrt(1 - y * y), a = i * 2.39996; return [Math.cos(a) * q, y, Math.sin(a) * q]; };

/**
 * A branch that bends toward the light and splits. Returns the ends: [{ p, dir, r }] to hang crowns, blossoms or fruit on.
 * levels = how often it splits, split = children per split.
 */
export function grow(b, { from, dir, len, r, col, levels = 1, split = 2, seed = 1, bend = 0.25, spread = 0.75, segs = 7 }) {
  const l = Math.hypot(...dir), d = dir.map((v) => v / l), n = 4, pts = [from], R = [r];
  let q = d;
  for (let i = 1; i <= n; i++) {
    q = [q[0] + (rnd(i, seed) - 0.5) * bend, q[1] + bend * 0.22, q[2] + (rnd(i, seed + 1) - 0.5) * bend];
    const k = Math.hypot(...q); q = q.map((v) => v / k);
    pts.push(pts[i - 1].map((v, j) => v + (q[j] * len) / n)); R.push(r * (1 - (i / n) * 0.42));
  }
  b.addTube(pts, R, col, undefined, segs);
  const end = { p: pts[n], dir: q, r: R[n] };
  if (levels <= 1) return [end];
  const out = [];
  for (let i = 0; i < split; i++) {
    const a = (i / split) * Math.PI * 2 + rnd(i, seed + 4) * 1.5 + seed, s = [Math.cos(a) * spread, 0.15, Math.sin(a) * spread];
    out.push(...grow(b, { from: end.p, dir: q.map((v, j) => v + s[j]), len: len * 0.68, r: end.r * 0.85, col, levels: levels - 1, split, seed: seed * 3 + i * 17 + 1, bend, spread, segs: Math.max(5, segs - 1) }));
  }
  return out;
}

/** Roots that run from the trunk into the ground. */
export function roots(b, { n = 5, r = 0.4, thick = 0.08, col, seed = 1 }) {
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + rnd(i, seed) * 0.7, k = 0.8 + rnd(i, seed + 2) * 0.5, x = Math.cos(a), z = Math.sin(a); b.addTube([[x * r * 0.25, r * 0.55, z * r * 0.25], [x * r * 0.6 * k, r * 0.16, z * r * 0.6 * k], [x * r * 1.25 * k, -0.02, z * r * 1.25 * k]], [thick * 1.1, thick * 0.9, thick * 0.35], col, undefined, 7); }
}

/**
 * A mass of leaves around center, laid like roof tiles so it reads as one dense crown. r = [x, y, z] half sizes, n = number of leaves,
 * whole = centre of the entire tree crown (keeps the light coherent), hang = 0 leaves stand out, 1 leaves hang down.
 * A soft dark core hides the gaps, so no thousands of leaves are needed.
 */
export function crown(b, { center, r, n = 200, len = 0.16, wid = 0.08, col, whole = null, core = 0.74, coreTone = 0.26, hang = 0.55, base = 0.62, flex = 0.035, seed = 1, detail = 1 }) {
  const mid = whole || center, count = Math.max(14, Math.round(n * detail)), big = 1 / Math.sqrt(Math.max(0.2, detail)); // fewer leaves = larger leaves
  const lit = [0, 1, 2].map((j) => center[j] * 0.6 + mid[j] * 0.4);
  if (core) b.addLeafCore(center, r.map((v) => v * core), mul(col, coreTone), { center: lit, seed });
  for (let i = 0; i < count; i++) {
    const d = dirAt(i, count), k = 0.76 + rnd(i, seed) * 0.30, p = [0, 1, 2].map((j) => center[j] + d[j] * r[j] * k);
    const a = rnd(i, seed + 1) * 6.28, t = [Math.cos(a), (rnd(i, seed + 2) - 0.5) * 0.8, Math.sin(a)], along = t[0] * d[0] + t[1] * d[1] + t[2] * d[2];
    const dir = [0, 1, 2].map((j) => (t[j] - along * d[j]) * 0.8 + d[j] * (0.55 + rnd(i, seed + 3) * 0.5) - (j === 1 ? hang * (0.6 + rnd(i, seed + 7) * 0.6) : 0));
    const light = 0.70 + (d[1] * 0.5 + 0.5) * 0.42 + (k - 0.8) * 0.8 + (rnd(i, seed + 4) - 0.5) * 0.22, q = 0.75 + rnd(i, seed + 5) * 0.55;
    b.addLeaf(p, dir, len * q * big, wid * q * big, mul(vary(col, i, seed, 0.1), light), { center: lit, up: d, droop: 0.12, base, flex, phase: rnd(i, seed + 6) * 6.28 });
  }
}
