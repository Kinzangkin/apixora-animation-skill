import { C, W, STONE_M, mul, mix, rnd, strut } from './parts.js';
import { farTree } from './trees.js';

export function batu(b, { r = 0.5, col = C.stone, seed = 1, moss = false } = {}) {
  b.addRock(0, r * 0.42, 0, r, r * 0.72, r * 0.85, col, seed, 14, 9); b.addRock(r * 0.95, r * 0.2, r * 0.25, r * 0.42, r * 0.34, r * 0.4, mul(col, 0.9), seed + 3, 10, 7); b.addRock(-r * 0.85, r * 0.13, r * 0.42, r * 0.28, r * 0.22, r * 0.26, mul(col, 1.1), seed + 6, 9, 6);
  if (moss) for (let i = 0; i < 6; i++) b.addSphere(Math.cos(i * 2.4) * r * 0.4, r * 1.02 - i * 0.012, Math.sin(i * 2.4) * r * 0.36, r * 0.24, r * 0.09, r * 0.22, mul([0.14, 0.32, 0.08], 0.8 + rnd(i) * 0.4), W, 9, 5);
}

/** Soft terraced hill for the background. */
export function bukit(b, { r = 5, h = 2.2, d = 0.6, col = [0.17, 0.36, 0.12], top = null, trees = 0, seed = 1 } = {}) {
  const N = 40, M = 12, hi = top || mul(col, 1.35), bump = (a) => 1 + 0.10 * Math.sin(a * 3 + seed) + 0.06 * Math.sin(a * 5 + seed * 2);
  const pt = (i, j) => { const a = (i / N) * Math.PI * 2, u = j / M, k = bump(a); return [Math.cos(a) * r * u * k, h * (Math.cos(u * Math.PI) * 0.5 + 0.5) * (0.94 + 0.06 * Math.sin(a * 4 + u * 5)), Math.sin(a) * r * d * u * k]; };
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const p = [pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1)], c = (q) => mix(mul(col, 0.7), hi, Math.min(1, q[1] / h)); if (j) b.addTri(p[0], p[1], p[2], [c(p[0]), c(p[1]), c(p[2])], W, [0, -r * 2, 0]); b.addTri(p[0], p[2], p[3], [c(p[0]), c(p[2]), c(p[3])], W, [0, -r * 2, 0]); }
  for (let i = 0; i < trees; i++) { const a = rnd(i, seed) * Math.PI, u = 0.15 + rnd(i, seed + 1) * 0.6, y = h * (Math.cos(u * Math.PI) * 0.5 + 0.5); farTree(b, [Math.cos(a) * r * u, y + 0.24, Math.sin(a) * r * d * u], 0.32 + rnd(i, 7) * 0.16, mul(col, 0.95), i); }
}

export function jamurRaksasa(b, { h = 2.2, r = 1.1, cap = [0.62, 0.08, 0.10], spot = C.white, gill = [1.0, 0.62, 0.34], glow = 0.35 } = {}) {
  const st = C.cream;
  b.addLathe(0, 0, [[0.36, 0, mul(st, 0.45)], [0.30, 0.14, mul(st, 0.8)], [0.19, h * 0.42, st], [0.20, h * 0.62, st], [0.38, h * 0.62, st], [0.40, h * 0.58, mul(st, 1.15)], [0.36, h * 0.66, st], [0.24, h * 0.72, mul(st, 0.8)]], 24, W);
  const y = h * 0.74, p = [[0.2, y + 0.06, mul(gill, 0.6)], [r * 0.9, y - 0.02, gill]].map((q) => [...q, [0.6, 0, glow]]); p.push([r * 0.99, y + 0.02, mul(cap, 0.7)]);
  for (let i = 0; i <= 9; i++) { const a = (i / 9) * Math.PI / 2; p.push([Math.cos(a) * r, y + 0.08 + Math.sin(a) * h * 0.34, mul(cap, 0.8 + i * 0.05)]); }
  b.addLathe(0, 0, p, 40, [0.4, 0, 0]);
  for (let i = 0; i < 20; i++) b.at([0, y + 0.02, 0], { ry: i * 0.314 }, () => b.addBox(r * 0.55, 0, 0, r * 0.66, 0.05, 0.015, mul(gill, 0.6), [0.6, 0, glow]));
  for (let i = 0; i < 14; i++) { const a = i * 2.4, e = 0.22 + ((i * 0.37) % 1) * 1.1, k = 0.08 + rnd(i) * 0.08; b.at([Math.cos(e) * Math.cos(a) * r, y + 0.08 + Math.sin(e) * h * 0.34, Math.cos(e) * Math.sin(a) * r], { ry: Math.PI / 2 - a, rx: -e }, () => b.addSphere(0, 0, 0, k, k, 0.075, spot, W, 12, 8)); }
  for (const [x, z, k] of [[0.5, 0.35, 0.28], [-0.46, 0.42, 0.2]]) { b.addCylinder(x, k * 0.6, z, k * 0.2, k * 1.2, 'y', st, W, 10); b.addLathe(x, z, [[k * 0.2, k * 1.1, gill], [k * 0.7, k * 1.1, cap], [k * 0.55, k * 1.45, cap], [0, k * 1.65, mul(cap, 1.15)]], 16, [0.4, 0, 0]); }
}

export function kristal(b, { h = 1.6, col = [0.24, 0.62, 0.90], glow = 0.55, n = 7, seed = 1 } = {}) {
  b.addRock(0, 0.08, 0, 0.62, 0.24, 0.5, C.stone, seed, 12, 7);
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + seed, k = i ? 0.35 + rnd(i, seed) * 0.4 : 1, lean = i ? 0.28 + rnd(i, 2) * 0.35 : 0.06, H = h * k, r = 0.19 * Math.sqrt(k);
    b.at([i ? Math.cos(a) * 0.3 : 0, 0.08, i ? Math.sin(a) * 0.24 : 0], { ry: -a + Math.PI / 2, rx: lean }, () => { const p = (j, y, q) => [Math.cos(j * 1.0472) * q, y, Math.sin(j * 1.0472) * q]; for (let j = 0; j < 6; j++) { const t = 0.75 + rnd(j, i) * 0.5, lo = mul(col, 0.35 * t), mi = mul(col, 0.8 * t), A = p(j, 0, r * 0.75), B = p(j + 1, 0, r * 0.75), D = p(j, H * 0.76, r), E = p(j + 1, H * 0.76, r), m = [0.1, 0.2, glow]; b.addTri(A, B, E, [lo, lo, mi], m, [0, H / 2, 0]); b.addTri(A, E, D, [lo, mi, mi], m, [0, H / 2, 0]); b.addTri(D, E, [0, H, 0], [mi, mi, mul(col, 1.25)], m, [0, H / 2, 0]); } });
  }
}
