// Street pieces for the T-Rex night city, true scale (1 unit = 1 metre): neon signs, street lamp, signage pole, doughnut stand, kerb furniture, wet-road decals.
import { C, METAL, PAINT, disc, mul, rnd, strut } from './parts.js';

const BETON = [0.9, 0, 0, 'beton'], KARET = [0.9, 0, 0];
export const NEON = { pink: [1.0, 0.16, 0.50], biru: [0.14, 0.72, 1.0], hijau: [0.24, 1.0, 0.46], kuning: [1.0, 0.66, 0.16], merah: [1.0, 0.14, 0.08], ungu: [0.62, 0.30, 1.0], putih: [1.0, 0.92, 0.80] };

// Stroke letters on a 1 x 1.5 grid
const S = {
  A: [[[0, 0], [0, 1], [0.5, 1.5], [1, 1], [1, 0]], [[0, 0.65], [1, 0.65]]], B: [[[0, 0], [0, 1.5], [0.7, 1.5], [0.95, 1.15], [0.7, 0.8], [0, 0.8]], [[0.7, 0.8], [1, 0.4], [0.75, 0], [0, 0]]],
  D: [[[0, 0], [0, 1.5], [0.6, 1.5], [1, 1.05], [1, 0.45], [0.6, 0], [0, 0]]], E: [[[1, 0], [0, 0], [0, 1.5], [1, 1.5]], [[0, 0.78], [0.8, 0.78]]],
  I: [[[0.5, 0], [0.5, 1.5]]], K: [[[0, 0], [0, 1.5]], [[1, 1.5], [0, 0.65], [1, 0]]], L: [[[0, 1.5], [0, 0], [0.95, 0]]], M: [[[0, 0], [0, 1.5], [0.5, 0.75], [1, 1.5], [1, 0]]],
  N: [[[0, 0], [0, 1.5], [1, 0], [1, 1.5]]], O: [[[0.3, 0], [0, 0.4], [0, 1.1], [0.3, 1.5], [0.7, 1.5], [1, 1.1], [1, 0.4], [0.7, 0], [0.3, 0]]], P: [[[0, 0], [0, 1.5], [0.7, 1.5], [1, 1.15], [0.7, 0.75], [0, 0.75]]],
  R: [[[0, 0], [0, 1.5], [0.7, 1.5], [1, 1.15], [0.7, 0.8], [0, 0.8]], [[0.5, 0.8], [1, 0]]], T: [[[0, 1.5], [1, 1.5]], [[0.5, 1.5], [0.5, 0]]], U: [[[0, 1.5], [0, 0.4], [0.3, 0], [0.7, 0], [1, 0.4], [1, 1.5]]],
  V: [[[0, 1.5], [0.5, 0], [1, 1.5]]], Z: [[[0, 1.5], [1, 1.5], [0, 0], [1, 0]]],
};
/** Neon word in the plane facing +z, centred on the origin. tegak = letters stacked downwards. h = letter height. */
export function neonKata(b, kata, col, h = 1, tegak = false) {
  const k = h / 1.5, w = k, n = kata.length, step = tegak ? h * 1.28 : w * 1.42;
  [...kata].forEach((c, i) => {
    const ox = tegak ? -w / 2 : (i - (n - 1) / 2) * step - w / 2, oy = tegak ? ((n - 1) / 2 - i) * step - h / 2 : -h / 2;
    for (const g of S[c] || []) b.addTube(g.map(([x, y]) => [ox + x * k, oy + y * k, 0]), h * 0.055, col, [0.2, 0, 1.55], 6);
  });
}
/** Vertical blade sign that sticks out over the pavement; readable from both directions of the avenue. Bracket side = -x. */
export function papanNeon(b, kata, col, h = 1.1) {
  const H = kata.length * h * 1.28 + h * 0.7, W = h * 1.35;
  b.addBevelBox(0, 0, 0, W, H, 0.34, [0.035, 0.04, 0.06], PAINT, 0.08);
  for (const s of [-1, 1]) {
    b.at([0, 0, s * 0.22], { ry: s > 0 ? 0 : Math.PI }, () => neonKata(b, kata, col, h, true));
    const x = W / 2 - 0.10, y = H / 2 - 0.10; b.addTube([[-x, -y, s * 0.2], [x, -y, s * 0.2], [x, y, s * 0.2], [-x, y, s * 0.2], [-x, -y, s * 0.2]], 0.035, mul(col, 0.9), [0.2, 0, 1.1], 6);
  }
  for (const y of [-H * 0.36, H * 0.36]) strut(b, [-W / 2 - 1.1, y, 0], [-W / 2, y, 0], 0.07, C.iron);
}
/** Wide sign on a wall or roof frame facing +z. */
export function papanLebar(b, kata, col, h = 1.4) {
  const W = kata.length * h * 0.95 + h * 0.6;
  b.addBevelBox(0, 0, -0.16, W, h * 1.7, 0.2, [0.035, 0.04, 0.06], PAINT, 0.06); neonKata(b, kata, col, h);
  for (const y of [-h * 0.72, h * 0.72]) b.addBox(0, y, 0, W * 0.92, 0.07, 0.07, mul(col, 0.85), [0.2, 0, 1.0]);
}

/** Double-headed street lamp, 7 m, pivot at the foot (falls by rotating around z). Arms along x. */
export function lampuKota(b, ganda = false) {
  const D = [0.10, 0.12, 0.15], K = [0.4, 0.5, 0];
  b.addLathe(0, 0, [[0.30, 0, C.stone], [0.30, 0.22, C.stone], [0.17, 0.30, D], [0.15, 1.1, D], [0.10, 1.2, D], [0.075, 6.6, D], [0, 6.7, D]], 16, K);
  for (const s of ganda ? [-1, 1] : [1]) {
    b.addTube([[0, 6.1, 0], [s * 0.35, 6.75, 0], [s * 1.0, 7.0, 0], [s * 1.7, 7.0, 0]], 0.055, D, K, 8);
    b.addBevelBox(s * 1.95, 6.98, 0, 0.95, 0.14, 0.34, D, K, 0.05); b.addBox(s * 1.98, 6.90, 0, 0.8, 0.03, 0.26, [1, 0.80, 0.48], [0.2, 0, 2.2]);
  }
  b.addBevelBox(0.0, 3.3, 0.1, 0.06, 1.1, 0.02, D, K, 0.01); b.addBevelBox(0.36, 3.35, 0.0, 0.6, 1.0, 0.03, [0.12, 0.30, 0.42], PAINT, 0.01);
}

/** Two halves of a giant doughnut (radius 1.5) standing in the x-y plane. sisi -1 = left half, 1 = right half. The cut is a scalloped bite. */
export function donatRaksasa(b, sisi) {
  const R = 1.02, r = 0.50, A = 26, B = 18, kue = [0.62, 0.34, 0.12], gula = [0.92, 0.24, 0.44], T = [0.4, 0, 0];
  const P = (i, j) => { const u0 = i / A, cut = 0.10 * Math.abs(Math.sin((j / B) * Math.PI * 5)), u = u0 * (Math.PI - cut * 2) + cut, a = -Math.PI / 2 + sisi * u, q = (j / B) * Math.PI * 2, d = R + r * Math.cos(q); return [Math.cos(a) * d, Math.sin(a) * d, Math.sin(q) * r]; };
  const N = (i, j) => { const u = (i / A) * Math.PI, a = -Math.PI / 2 + sisi * u, q = (j / B) * Math.PI * 2; return [Math.cos(a) * Math.cos(q), Math.sin(a) * Math.cos(q), Math.sin(q)]; };
  for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) {
    const q = (j + 0.5) / B, top = q > 0.0 && q < 0.5, lum = 0.055 * Math.sin(i * 1.1), sugar = q > 0.06 + lum && q < 0.44 + lum;
    b.addQuad(P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), N(i + 0.5, j + 0.5), sugar ? gula : mul(kue, top ? 1.05 : 0.8), sugar ? [0.22, 0.05, 0.16] : T);
    if (sugar && q > 0.12 && q < 0.38 && rnd(i, j + sisi) > 0.62) { const p = P(i + 0.5, j + 0.5), n = N(i + 0.5, j + 0.5); b.at(p.map((v, k) => v + n[k] * 0.025), { rz: rnd(i, j) * 3 }, () => b.addBevelBox(0, 0, 0, 0.16, 0.05, 0.05, [[1, 0.9, 0.3], [0.3, 0.8, 1], [1, 1, 1], [0.4, 1, 0.5]][(i + j) % 4], [0.4, 0, 0.35], 0.015)); }
  }
  for (const e of [0, A]) { const a = -Math.PI / 2 + sisi * (e / A) * Math.PI, c = [Math.cos(a) * R, Math.sin(a) * R, 0]; for (let j = 0; j < B; j++) b.addTri(P(e, j), P(e, j + 1), c, [0.95, 0.72, 0.36], [0.9, 0, 0.08], [c[0] + sisi * 0.4, c[1], 0]); } // crumb
}
/** Small street kiosk under the doughnut: 3.0 wide, roof at 3.2, sign DONATO. */
export function kiosDonat(b) {
  const cat = [0.80, 0.42, 0.46], krem = [0.82, 0.72, 0.56];
  b.addBevelBox(0, 0.10, 0, 3.6, 0.2, 2.9, C.stone, BETON, 0.05); b.addBevelBox(0, 0.75, 0, 3.2, 1.1, 2.5, cat, PAINT, 0.08);
  for (const x of [-1.5, 1.5]) for (const z of [-1.15, 1.15]) b.addBevelBox(x, 1.7, z, 0.16, 3.0, 0.16, krem, PAINT, 0.03);
  b.addBox(0, 2.0, -1.0, 3.0, 1.5, 0.1, [1, 0.74, 0.42], [0.4, 0, 0.5]); b.addBox(0, 2.86, 0, 2.9, 0.05, 2.2, [1, 0.8, 0.5], [0.3, 0, 0.9]);
  b.addBevelBox(0, 1.36, 0.1, 3.5, 0.12, 2.9, krem, PAINT, 0.04); b.addBevelBox(0, 3.05, 0, 3.6, 0.32, 2.9, cat, PAINT, 0.06);
  for (const s of [0, 1, 2, 3]) b.at([0, 0, 0], { ry: s * Math.PI / 2 }, () => { const L = s % 2 ? 2.9 : 3.6, D = s % 2 ? 1.8 : 1.45; for (let i = 0; i < 8; i++) b.at([(i - 3.5) * L / 8, 2.80, D + 0.28], { rx: 0.5 }, () => b.addBox(0, 0, 0, L / 8, 0.04, 0.75, i % 2 ? [0.85, 0.80, 0.74] : cat, [0.8, 0, 0])); });
  for (let i = 0; i < 5; i++) b.at([-1.2 + i * 0.6, 1.52, 1.0], { rx: 1.2 }, () => b.addLathe(0, 0, [[0.06, -0.05, krem], [0.19, -0.05, [0.6, 0.33, 0.12]], [0.21, 0.02, NEON.pink], [0.13, 0.08, NEON.pink], [0.06, 0.03, NEON.pink]], 16, [0.4, 0, 0.1]));
  b.at([0, 3.06, 1.5], {}, () => neonKata(b, 'DONATO', NEON.kuning, 0.30));
  b.addBevelBox(0, 3.30, 0, 0.9, 0.24, 0.5, C.iron, METAL, 0.04);
}

/** Flat soft patch of light on the road, radius 1. Drawn with `glow`; strength must be divided by the viewing angle (see world). */
export function kilau(b, col) {
  const n = 28, ring = [[0, 1], [0.22, 0.72], [0.45, 0.36], [0.7, 0.12], [1, 0]];
  for (let k = 0; k < ring.length - 1; k++) for (let i = 0; i < n; i++) {
    const P = (j, [r]) => [Math.cos((j / n) * 6.28319) * r, 0, Math.sin((j / n) * 6.28319) * r], a = mul(col, ring[k][1]), c = mul(col, ring[k + 1][1]), M = [1, 0, 1], F = [0, -1, 0];
    b.addTri(P(i, ring[k]), P(i, ring[k + 1]), P(i + 1, ring[k + 1]), [a, c, c], M, F); if (k) b.addTri(P(i, ring[k]), P(i + 1, ring[k + 1]), P(i + 1, ring[k]), [a, c, a], M, F);
  }
}
/** Irregular puddle that mirrors the sky. */
export function genangan(b, seed) {
  const n = 40, R = (i) => 1 + 0.22 * Math.sin((i / n) * 12.566 + seed) + 0.14 * Math.sin((i / n) * 31.416 + seed * 2.3), P = (i) => [Math.cos((i / n) * 6.28319) * R(i % n), 0, Math.sin((i / n) * 6.28319) * R(i % n) * 0.62];
  for (let i = 0; i < n; i++) b.addTri([0, 0, 0], P(i), P(i + 1), [0.05, 0.075, 0.12], [0.06, 0.6, 0], [0, -1, 0]);
}
/** Police barrier, hydrant, cone: kerb clutter. */
export function hidran(b) { const R = [0.62, 0.06, 0.04]; b.addLathe(0, 0, [[0.22, 0, R], [0.22, 0.07, R], [0.14, 0.09, R], [0.14, 0.62, R], [0.18, 0.64, R], [0.17, 0.72, R], [0.08, 0.86, R], [0, 0.90, R]], 18, PAINT); for (const s of [-1, 1]) b.addCylinder(s * 0.15, 0.48, 0, 0.07, 0.12, 'x', mul(R, 0.8), PAINT, 12); }
export function kerucut(b) { b.addBevelBox(0, 0.03, 0, 0.42, 0.06, 0.42, [0.04, 0.04, 0.05], KARET, 0.02); b.addLathe(0, 0, [[0.17, 0.06, [0.95, 0.28, 0.04]], [0.12, 0.28, [0.9, 0.9, 0.86]], [0.085, 0.45, [0.95, 0.28, 0.04]], [0.03, 0.72, [0.95, 0.28, 0.04]], [0, 0.73, [0.95, 0.28, 0.04]]], 16, [0.6, 0, 0.05]); }
export function halte(b) {
  for (const x of [-1.9, 1.9]) b.addBevelBox(x, 1.25, -0.6, 0.1, 2.5, 0.1, C.iron, METAL, 0.02);
  b.addBevelBox(0, 2.55, 0, 4.4, 0.12, 1.7, C.iron, METAL, 0.04); b.addBox(0, 2.47, 0, 3.9, 0.03, 1.2, [0.8, 0.92, 1], [0.3, 0, 1.0]); b.addBox(0, 1.45, -0.62, 3.6, 1.6, 0.03, [0.10, 0.22, 0.30], [0.1, 0.4, 0]);
  b.addBevelBox(0.3, 0.48, -0.3, 2.6, 0.09, 0.5, [0.35, 0.20, 0.10], [0.8, 0, 0, 'kayu'], 0.03); for (const x of [-0.7, 1.3]) b.addBevelBox(x, 0.24, -0.3, 0.08, 0.46, 0.4, C.iron, METAL, 0.02);
  b.addBevelBox(-1.75, 1.35, 0.35, 0.16, 1.9, 1.1, C.iron, METAL, 0.04); for (const s of [-1, 1]) { b.addBox(-1.75 + s * 0.09, 1.35, 0.35, 0.02, 1.7, 0.94, NEON.ungu, [0.3, 0, 0.55]); }
}
/** Round moonlit cloud of rubble dust pieces for the feet. */
export function kerikil(b, seed) { b.addRock(0, 0.35, 0, 0.6, 0.45, 0.5, [0.22, 0.23, 0.26], seed, 12, 8); }
export { disc };
/** Broken chunk of striped road divider, 0.62 high (as tall as the snout, so her wing can cover it): the hen's podium. Long side = z, narrow side = x (the T-Rex comes from +x). */
export function balokJalan(b) {
  const P = [0.27, 0.27, 0.28], M = [0.85, 0, 0, 'beton'];
  b.addBevelBox(-0.09, 0.09, 0, 0.44, 0.18, 0.70, P, M, 0.03); b.addBevelBox(-0.08, 0.38, 0, 0.28, 0.48, 0.60, P, M, 0.035);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.addBox(-0.08 + s * 0.141, 0.39, -0.2 + i * 0.2, 0.004, 0.38, 0.10, [0.62, 0.36, 0.03], [0.6, 0, 0.02]);
  for (const s of [-1, 1]) b.addRock(-0.08, 0.24, s * 0.31, 0.15, 0.26, 0.11, [0.24, 0.24, 0.25], 4 + s, 14, 9);
  for (let i = 0; i < 7; i++) b.addRock(-0.1 - rnd(i) * 0.35, 0.03, (rnd(i, 1) - 0.5) * 1.1, 0.05 + rnd(i, 2) * 0.05, 0.045, 0.05, [0.24, 0.24, 0.25], i, 9, 6);
}
