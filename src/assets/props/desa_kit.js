// Village pond kit: pond with bank, lotus, icicles, taro leaf with dew, songbird, campfire. Used by worlds/desa_tropis.js; import from any world.
import { C, STONE_M, W, mul, mix, rnd } from './parts.js';

const TAU = Math.PI * 2;
export const wobble = (a) => 1 + 0.045 * Math.sin(a * 3 + 0.6) + 0.03 * Math.sin(a * 5 + 2);

/** Flat ground with an oval hole, and the sloping bank down to the water. o = { x, z, rx, rz } of the pond. */
export function groundWithPond(b, o, { grass, mud, y = 0.06, depth = 0.34, far = 46, segs = 96 }) {
  const p = (i, k, yy) => { const a = (i / segs) * TAU, w = wobble(a) * k; return [o.x + Math.cos(a) * o.rx * w, yy, o.z + Math.sin(a) * o.rz * w]; };
  const q = (i) => { const a = (i / segs) * TAU; return [o.x + Math.cos(a) * far, y, o.z - 4 + Math.sin(a) * far]; };
  for (let i = 0; i < segs; i++) {
    const a = ((i + 0.5) / segs) * TAU, n = [-Math.cos(a) * 0.62, 0.78, -Math.sin(a) * 0.62], t = 0.85 + rnd(i, 4) * 0.3;
    const mid = (k, j) => { const e = p(j, 1, y), f = q(j); return e.map((v, m) => v + (f[m] - v) * k); }; // rings keep the triangles short, so light and fog stay smooth
    [0, 0.05, 0.15, 0.4, 1].forEach((k, j, all) => { if (j) b.addQuad(mid(all[j - 1], i), mid(all[j - 1], i + 1), mid(k, i + 1), mid(k, i), [0, 1, 0], grass, [0.96, 0, 0, 'rumput']); });
    b.addQuad(p(i, 1, y), p(i + 1, 1, y), p(i + 1, 0.965, y - 0.09), p(i, 0.965, y - 0.09), n, mul(mix(grass, mud, 0.6), t), [0.95, 0, 0, 'tanah']);
    b.addQuad(p(i, 0.965, y - 0.09), p(i + 1, 0.965, y - 0.09), p(i + 1, 0.86, y - depth), p(i, 0.86, y - depth), n, mul(mud, t * 0.8), [0.85, 0, 0, 'tanah']);
  }
  for (let i = 0; i < 40; i++) { const e = p(i * 2.4 + rnd(i, 2), 0.985 + rnd(i, 3) * 0.05, y), s = 0.07 + rnd(i, 5) * 0.13; b.addRock(e[0], y - 0.03, e[2], s * 1.3, s * 0.8, s, mul(C.stone, 0.8 + rnd(i, 6) * 0.6), i + 2, 9, 6); }
}

/** Water surface. The engine animates it, and turns it to ice with sceneProps.snow. */
export function pondWater(b, o, y, col = [0.05, 0.17, 0.19]) {
  const N = 64, at = (i) => { const a = (i / N) * TAU, w = wobble(a) * 0.985; return [o.x + Math.cos(a) * o.rx * w, y, o.z + Math.sin(a) * o.rz * w]; };
  for (let i = 0; i < N; i++) b.addTri([o.x, y, o.z], at(i + 1), at(i), col, [0.05, 0.6, 0], [o.x, y - 5, o.z]);
}

/** Round lotus pad with a notch and raised rim, floating at y = 0. */
export function lotusPad(b, r = 0.3, seed = 1) {
  const n = 22, g = [0.11 + rnd(seed) * 0.05, 0.34 + rnd(seed, 2) * 0.09, 0.11], cut = 0.32, turn = rnd(seed, 3) * TAU;
  const p = (i, k, y) => { const a = turn + cut / 2 + (i / n) * (TAU - cut); return [Math.cos(a) * r * k, y + (k === 1 ? 0.004 * Math.sin(i * 2) : 0), Math.sin(a) * r * k]; };
  for (let i = 0; i < n; i++) {
    const t = i % 3 ? 1 : 1.22; // veins
    b.addTri([0, 0.012, 0], p(i, 0.6, 0.016), p(i + 1, 0.6, 0.016), [mul(g, 1.45), mul(g, t), mul(g, t)], [0.45, 0, 0], [0, -2, 0]);
    b.addQuad(p(i, 0.6, 0.016), p(i + 1, 0.6, 0.016), p(i + 1, 1, 0.022), p(i, 1, 0.022), [0, 1, 0], mul(g, t * 0.92), [0.45, 0, 0]);
    b.addQuad(p(i, 1, 0.022), p(i + 1, 1, 0.022), p(i + 1, 1.03, 0.04), p(i, 1.03, 0.04), [0, 1, 0], [0.30, 0.34, 0.12], [0.5, 0, 0]);
  }
}

/** Open lotus flower: three rings of petals around a yellow heart. */
export function lotusFlower(b, r = 0.17, col = [0.78, 0.30, 0.46]) {
  [[9, 0.25, 1, 0.75], [8, 0.65, 0.9, 1], [6, 1.3, 0.72, 1.15]].forEach(([n, up, k, tone], q) => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU + q * 0.4; b.addLeaf([Math.cos(a) * r * 0.12, 0.05, Math.sin(a) * r * 0.12], [Math.cos(a), up, Math.sin(a)], r * k, r * 0.52, mul(col, tone), { fold: 0.7, droop: -0.35, base: 1.25, flex: 0.004, phase: i }); } });
  b.addLathe(0, 0, [[0.02, 0.05, [0.5, 0.42, 0.08]], [r * 0.2, 0.09, [0.70, 0.52, 0.10]], [r * 0.18, 0.11, [0.76, 0.60, 0.14]], [0, 0.112, [0.5, 0.45, 0.1]]], 12);
}

/** Row of icicles hanging from y = 0 along x. Scale y from 0 to 1 to grow them. */
export function icicles(b, length = 4, seed = 1) {
  const n = Math.round(length * 9);
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1) - 0.5) * length + (rnd(i, seed) - 0.5) * 0.07, L = 0.08 + rnd(i, seed + 1) ** 2.2 * 0.52, r = 0.014 + L * 0.05, c = [0.58, 0.74, 0.86];
    b.addLathe(x, (rnd(i, seed + 2) - 0.5) * 0.03, [[0, -L, c], [r * 0.32, -L * 0.72, mul(c, 1.05)], [r * 0.5, -L * 0.62, c], [r * 0.66, -L * 0.34, mul(c, 0.94)], [r * 1.2, 0, [0.74, 0.80, 0.85]]], 9, [0.1, 0.1, 0.1]);
  }
  for (let i = 0; i < n / 2; i++) b.addRock(((i + 0.5) / (n / 2) - 0.5) * length, 0.015, 0, 0.17, 0.045, 0.07, [0.80, 0.83, 0.85], seed + i, 8, 5);
}

// ---- One large taro leaf, seen from very close. Its middle is at the origin, tip toward +z and a little down. ----
export const leafPoint = (u, v0, L = 1) => { // u -1..1 across, v 0..1 from stem notch to tip
  const v = v0 + (1 - v0) * 0.17 * Math.max(0, 1 - Math.abs(u) * 1.7) ** 1.3, w = (v < 0.3 ? 0.34 + 0.16 * Math.sin((v / 0.3) * 1.57) : 0.5 * Math.cos(((v - 0.3) / 0.7) * 1.57) ** 0.85) * L;
  const x = u * w, z = (v - 0.45) * L * 1.2;
  return [x, 0.16 * L * Math.abs(u) * (1 - v * 0.5) - 0.24 * L * v * v + 0.012 * Math.sin(v * 38 + Math.abs(u) * 9) * Math.abs(u) + 0.03, z];
};
export function taroLeaf(b, L = 1, col = [0.10, 0.36, 0.13]) {
  const NU = 84, NV = 80;
  const tone = (u, v) => { const rib = Math.abs(u) < 0.035 ? 1 : 0, s = (v * 8 + Math.abs(u) * 2.3) % 1, side = Math.max(0, 1 - Math.abs(s - 0.5) * 16) * (1 - Math.abs(u) * 0.5), k = Math.max(rib, side * 0.8), e = Math.abs(u) > 0.96 ? 0.55 : 1; return mix(mul(col, (0.86 + 0.2 * Math.sin(s * Math.PI)) * e), [0.42, 0.58, 0.26], k); };
  for (let i = 0; i < NU; i++) { // narrow lengthwise strips: ribbon normals are smooth, single triangles would show as facets under frost
    const [u0, u1] = [(i / NU) * 2 - 1, ((i + 1) / NU) * 2 - 1], u = (u0 + u1) / 2, a = leafPoint(u0, 0.4, L), c = leafPoint(u1, 0.4, L), P = [], K = [], R = [];
    for (let j = 0; j <= NV; j++) { const v = j / NV, l = leafPoint(u0, v, L), r = leafPoint(u1, v, L); P.push(leafPoint(u, v, L)); K.push(tone(u, v)); R.push(Math.hypot(r[0] - l[0], r[1] - l[1]) * 1.12 + 0.0005); }
    b.addRibbon(P, R, K, { side: [c[0] - a[0], c[1] - a[1], 0], flex: 0, rough: 0.4 });
  }
  const s = leafPoint(0, 0.2, L); b.addTube([[s[0], s[1] - 0.01, s[2]], [0, -0.25, -0.42 * L], [0, -0.75, -0.40 * L]], [0.016, 0.022, 0.03], [0.24, 0.32, 0.14], [0.6, 0, 0, 'polos'], 8);
}
/** Places of the drops on the leaf: [x, y, z, radius]. */
export const DROPS = [];
for (let i = 0; DROPS.length < 26 && i < 300; i++) { const u = (rnd(i, 1) - 0.5) * 1.5, v = 0.14 + rnd(i, 2) * 0.74, r = DROPS.length < 5 ? 0.030 + rnd(i, 3) * 0.010 : 0.009 + rnd(i, 3) * 0.013, p = leafPoint(u, v); if (DROPS.every((d) => Math.hypot(d[0] - p[0], d[2] - p[2]) > (d[3] + r) * 1.9)) DROPS.push([p[0], p[1] + r * 0.5, p[2], r]); }
/** Needle-shaped frost crystal star, radius 1. */
export function frostStar(b, seed = 1) {
  const c = [0.76, 0.86, 0.95];
  for (let i = 0; i < 13; i++) { const a = rnd(i, seed) * TAU, y = rnd(i, seed + 1) * 1.1 - 0.05, L = 0.65 + rnd(i, seed + 2) * 0.6, l = Math.hypot(1, y), d = [Math.cos(a) / l, y / l, Math.sin(a) / l]; b.addTube([[0, 0, 0], d.map((v) => v * L * 0.6), d.map((v) => v * L)], [0.10, 0.07, 0.004], c, [0.15, 0, 0.12, 'polos'], 5); }
}

/** Small songbird, faces +x, feet at y = 0. Beak and wings are separate so it can sing. */
export function songbird(b, back = [0.16, 0.11, 0.06], chest = [0.72, 0.50, 0.12]) {
  b.at([0, 0.105, 0], { rz: -0.95 }, () => b.addLathe(0, 0, [[0, -0.10, back], [0.030, -0.085, mul(back, 1.2)], [0.052, -0.04, mul(back, 1.25)], [0.060, 0.0, mul(back, 1.3)], [0.052, 0.045, mul(back, 1.2)], [0.036, 0.075, back], [0, 0.10, back]], 18, [0.85, 0, 0]));
  b.at([0.012, 0.094, 0], { rz: -0.8 }, () => b.addLathe(0, 0, [[0, -0.075, chest], [0.036, -0.055, chest], [0.054, 0, chest], [0.044, 0.05, mul(chest, 1.1)], [0, 0.078, chest]], 18, [0.85, 0, 0]));
  b.addSphere(0.078, 0.172, 0, 0.040, 0.038, 0.037, back, [0.8, 0, 0], 16, 12); b.addSphere(0.088, 0.160, 0, 0.032, 0.026, 0.034, mul(chest, 1.1), [0.8, 0, 0], 14, 10);
  for (const s of [-1, 1]) { b.addSphere(0.100, 0.180, s * 0.027, 0.009, 0.009, 0.007, [0.01, 0.01, 0.012], [0.08, 0, 0], 10, 8); b.addSphere(0.104, 0.183, s * 0.032, 0.0028, 0.0028, 0.002, [0.8, 0.8, 0.8], [0.2, 0, 0.8], 6, 5);
    for (let i = 0; i < 6; i++) b.addLeaf([0.035 - i * 0.006, 0.125 - i * 0.004, s * (0.050 - i * 0.002)], [-1, -0.42 - i * 0.05, -s * 0.12], 0.115 + i * 0.006, 0.034, mul(back, 0.8 + (i % 2) * 0.5), { flex: 0, up: [0, 0.3, s], base: 0.8 });
    for (const x of [0, 0.022]) b.addTube([[x, 0.05, s * 0.018], [x + 0.006, 0.02, s * 0.02], [x, 0, s * 0.02]], 0.0035, [0.32, 0.17, 0.08], [0.7, 0, 0, 'polos'], 5); }
  for (let i = -2; i <= 2; i++) b.addLeaf([-0.055, 0.062, i * 0.007], [-1, -0.42, i * 0.10], 0.13, 0.024, mul(back, 0.75 + Math.abs(i) * 0.15), { flex: 0, droop: 0.02, base: 0.9 });
}
export const beakHalf = (b, s) => b.addTri([0, 0, -0.011], [0, 0, 0.011], [0.036, -0.004 * s, 0], [0.45, 0.22, 0.05], [0.4, 0, 0], [0, -s, 0]) ?? b.addTri([0, 0.010 * s, 0], [0, 0, 0.011], [0.036, -0.004 * s, 0], [0.55, 0.28, 0.06], [0.4, 0, 0], [0, 0, -1]);

/** Stone ring, crossed logs and embers. Flames are drawn by fireAt(). */
export function campfire(b) {
  for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU; b.addRock(Math.cos(a) * 0.44, 0.05, Math.sin(a) * 0.44, 0.12 + rnd(i) * 0.04, 0.09, 0.10, mul(C.stone, 0.7 + rnd(i, 2) * 0.5), i + 1, 9, 6); }
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.3, c = Math.cos(a), s = Math.sin(a); b.addTube([[c * 0.36, 0.05, s * 0.36], [c * 0.18, 0.17, s * 0.18], [-c * 0.05, 0.34, -s * 0.05]], [0.05, 0.046, 0.036], [[0.20, 0.11, 0.05], [0.10, 0.05, 0.03], [0.02, 0.015, 0.012]], undefined, 9); }
  for (let i = 0; i < 26; i++) { const a = rnd(i, 7) * TAU, r = rnd(i, 8) * 0.27; b.addRock(Math.cos(a) * r, 0.045, Math.sin(a) * r, 0.04, 0.025, 0.035, i % 3 ? [0.05, 0.04, 0.04] : [0.4, 0.1, 0.02], i, 6, 4); b.addSphere(Math.cos(a) * r, 0.05, Math.sin(a) * r, 0.018, 0.012, 0.018, [1, 0.24, 0.04], [0.5, 0, 1.4], 6, 5); }
}
/** One flame tongue, 1 m tall, additive. */
export const flame = (b, col) => b.addLathe(0, 0, [[0.05, 0, col], [0.20, 0.10, col], [0.24, 0.24, col], [0.19, 0.44, col], [0.11, 0.68, col], [0.04, 0.88, col], [0, 1, col]], 20, [1, 0, 1]);
