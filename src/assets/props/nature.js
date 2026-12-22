import { C, W, STONE_M, mul, mix, rnd, strut } from './parts.js';

/** Clump of leafy blobs, darker underneath and lighter on top. */
function foliage(b, cx, cy, cz, r, col, n = 9, seed = 1, flat = 0.82) {
  b.addSphere(cx, cy, cz, r * 0.8, r * 0.7 * flat, r * 0.8, mul(col, 0.62), W, 14, 10);
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + seed, v = -0.45 + (i / (n - 1)) * 1.35, rr = Math.sqrt(Math.max(0, 1 - v * v * 0.8)) * r * 0.62, k = r * (0.40 + rnd(i, seed) * 0.2);
    b.addSphere(cx + Math.cos(a) * rr, cy + v * r * 0.72 * flat, cz + Math.sin(a) * rr, k, k * 0.86, k, mul(col, 0.72 + (v + 0.45) * 0.42 + rnd(i, seed + 2) * 0.12), W, 12, 8);
  }
}

export function pohon(b, { style = 'bulat', h = 3.2, leaf = null, trunk = C.wood, seed = 1 } = {}) {
  if (style === 'pinus') {
    b.addLathe(0, 0, [[0.2, 0, mul(trunk, 0.5)], [0.12, 0.25, trunk], [0.09, h * 0.4, trunk]], 12, W);
    const c = leaf || [0.06, 0.22, 0.12];
    for (let i = 0; i < 5; i++) { const y = h * (0.16 + i * 0.155), r = h * (0.30 - i * 0.049), n = 11; for (let k = 0; k < n; k++) { const a0 = ((k - 0.5) / n) * 6.2832 + i, a1 = ((k + 0.5) / n) * 6.2832 + i, am = (a0 + a1) / 2, tip = [Math.cos(am) * r * 1.12, y - 0.1 - rnd(k, i) * 0.06, Math.sin(am) * r * 1.12], L = [Math.cos(a0) * r * 0.86, y + 0.06, Math.sin(a0) * r * 0.86], R = [Math.cos(a1) * r * 0.86, y + 0.06, Math.sin(a1) * r * 0.86], T = [0, y + h * 0.29, 0], v = 0.85 + rnd(k, i + 4) * 0.35, lo = mul(c, 0.7 * v), hi = mul(c, 1.35 * v); b.addTri(L, tip, T, [lo, lo, hi], W, [0, y, 0]); b.addTri(tip, R, T, [lo, lo, hi], W, [0, y, 0]); b.addTri(L, tip, [0, y + 0.05, 0], mul(c, 0.35), W, [0, y + 1, 0]); b.addTri(tip, R, [0, y + 0.05, 0], mul(c, 0.35), W, [0, y + 1, 0]); } }
    return;
  }
  if (style === 'kelapa') {
    const P = []; for (let i = 0; i <= 9; i++) { const u = i / 9; P.push([u * u * 0.7, u * h, 0]); }
    for (let i = 0; i < 9; i++) { strut(b, P[i], P[i + 1], 0.13 - i * 0.007, mul(C.woodLight, 0.7 + (i % 2) * 0.2), W, 10); b.addSphere(...P[i], 0.145 - i * 0.007, 0.05, 0.145 - i * 0.007, mul(C.wood, 1.1), W, 10, 6); }
    const c = leaf || [0.16, 0.40, 0.10], top = P[9];
    for (let k = 0; k < 9; k++) b.at(top, { ry: k * 0.698 + rnd(k) * 0.3 }, () => { // drooping fronds: folded strip with leaflets
      const L = h * 0.44, pt = (u) => [u * L, Math.sin(u * 2.3) * 0.38 - u * u * 0.75 * (0.8 + rnd(k, 2) * 0.5), 0];
      for (let j = 0; j < 9; j++) { const p = pt(j / 9), q = pt((j + 1) / 9), wd = 0.42 * Math.sin(Math.PI * Math.min(1, (j + 1.2) / 10)) + 0.05, cc = mul(c, 0.75 + rnd(j, k) * 0.5); for (const s of [-1, 1]) b.addTri(p, q, [q[0] + 0.10, q[1] - wd * 0.55, s * wd], [cc, cc, mul(cc, 1.3)], W, [p[0], p[1] - 3, 0]); }
    });
    for (let i = 0; i < 4; i++) b.addSphere(top[0] + Math.cos(i * 1.6) * 0.17, top[1] - 0.14, Math.sin(i * 1.6) * 0.17, 0.12, 0.13, 0.12, i % 2 ? [0.26, 0.15, 0.07] : [0.28, 0.36, 0.08], [0.6, 0, 0], 10, 8);
    return;
  }
  const c = leaf || (style === 'sakura' ? [0.78, 0.34, 0.46] : [0.15, 0.40, 0.11]), th = h * 0.5;
  b.addLathe(0, 0, [[0.30, 0, mul(trunk, 0.5)], [0.17, 0.2, trunk], [0.13, th * 0.7, trunk], [0.15, th, trunk]], 14, W);
  for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.5 + seed; strut(b, [0, th * (0.72 + i * 0.05), 0], [Math.cos(a) * h * 0.19, th + h * 0.14, Math.sin(a) * h * 0.19], 0.055, trunk, W, 8); b.addSphere(Math.cos(a) * 0.2, 0.04, Math.sin(a) * 0.2, 0.17, 0.08, 0.1, mul(trunk, 0.7), W, 8, 5); }
  if (style === 'sakura') { for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.5 + seed; foliage(b, Math.cos(a) * h * 0.21, h * (0.64 + (i % 2) * 0.07), Math.sin(a) * h * 0.21, h * 0.185, c, 7, i + seed, 0.75); } foliage(b, 0, h * 0.82, 0, h * 0.2, mul(c, 1.05), 8, seed + 5); } else { foliage(b, 0, h * 0.70, 0, h * 0.29, c, 13, seed); foliage(b, h * 0.17, h * 0.60, h * 0.08, h * 0.17, c, 6, seed + 3); foliage(b, -h * 0.18, h * 0.63, 0.02, h * 0.16, c, 6, seed + 7); }
}

export function semak(b, { r = 0.5, leaf = C.leaf, bloom = null, seed = 1 } = {}) {
  b.addSphere(0, 0.02, 0, r * 1.25, 0.03, r * 0.95, mul(leaf, 0.3), W, 14, 5);
  foliage(b, 0, r * 0.52, 0, r * 0.85, leaf, 9, seed); foliage(b, r * 0.62, r * 0.36, 0.06, r * 0.55, mul(leaf, 1.1), 6, seed + 2); foliage(b, -r * 0.62, r * 0.38, 0, r * 0.58, mul(leaf, 0.92), 6, seed + 4);
  if (bloom) for (let i = 0; i < 16; i++) { const a = rnd(i, seed) * Math.PI, u = 0.3 + rnd(i, seed + 1) * 0.6; b.addSphere(Math.cos(a) * r * 1.02 * Math.cos(u * 0.9), r * 0.3 + Math.sin(u * 1.4) * r * 0.75, Math.sin(a) * r * 0.62 + 0.22 * r, 0.05, 0.05, 0.05, mul(bloom, 0.85 + rnd(i, 3) * 0.3), W, 7, 5); }
}

export function batu(b, { r = 0.5, col = C.stone, seed = 1, moss = false } = {}) {
  b.addRock(0, r * 0.42, 0, r, r * 0.72, r * 0.85, col, seed, 14, 9); b.addRock(r * 0.95, r * 0.2, r * 0.25, r * 0.42, r * 0.34, r * 0.4, mul(col, 0.9), seed + 3, 10, 7); b.addRock(-r * 0.85, r * 0.13, r * 0.42, r * 0.28, r * 0.22, r * 0.26, mul(col, 1.1), seed + 6, 9, 6);
  if (moss) for (let i = 0; i < 6; i++) b.addSphere(Math.cos(i * 2.4) * r * 0.4, r * 1.02 - i * 0.012, Math.sin(i * 2.4) * r * 0.36, r * 0.24, r * 0.09, r * 0.22, mul([0.14, 0.32, 0.08], 0.8 + rnd(i) * 0.4), W, 9, 5);
}

const blade = (b, x, z, h, lean, a, col) => { const dx = Math.cos(a) * 0.028, dz = Math.sin(a) * 0.028, tip = [x + lean * Math.sin(a), h, z + lean * Math.cos(a)]; b.addTri([x - dx, 0, z - dz], [x + dx, 0, z + dz], tip, [mul(col, 0.45), mul(col, 0.45), mul(col, 1.35)], W, [x, 0, z - 1]); };
export function rumput(b, { n = 34, r = 0.42, h = 0.32, col = [0.20, 0.44, 0.10], seed = 1 } = {}) {
  for (let i = 0; i < n; i++) { const a = i * 2.4 + seed, d = Math.sqrt(i / n) * r; blade(b, Math.cos(a) * d, Math.sin(a) * d, h * (0.55 + rnd(i, seed) * 0.65) * (1 - (d / r) * 0.3), (rnd(i, seed + 1) - 0.4) * 0.24, rnd(i, seed + 2) * 1.4 - 0.7, mul(col, 0.8 + rnd(i, 5) * 0.45)); }
}

export function bunga(b, { n = 7, r = 0.42, h = 0.42, petal = [0.80, 0.24, 0.32], petal2 = [0.82, 0.62, 0.14], seed = 1 } = {}) {
  rumput(b, { n: 22, r: r * 1.05, h: h * 0.7, seed });
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + seed, d = Math.sqrt((i + 0.4) / n) * r, x = Math.cos(a) * d, z = Math.sin(a) * d, y = h * (0.75 + rnd(i, seed) * 0.5), c = i % 3 === 1 ? petal2 : petal;
    b.addCylinder(x, y / 2, z, 0.010, y, 'y', [0.12, 0.32, 0.08], W, 5);
    b.at([x, y, z], { rx: 0.75, ry: (rnd(i, 4) - 0.5) * 1.2 }, () => { for (let k = 0; k < 6; k++) { const q = k * 1.0472; b.addSphere(Math.cos(q) * 0.062, 0, Math.sin(q) * 0.062, 0.044, 0.016, 0.044, mul(c, 0.88 + (k % 2) * 0.14), W, 7, 5); } b.addSphere(0, 0.015, 0, 0.035, 0.026, 0.035, c === petal2 ? [0.4, 0.16, 0.04] : [0.82, 0.55, 0.10], W, 7, 5); });
  }
}

export function petakTanaman(b, { w = 3, d = 2.2, rows = 4, crop = 'padi', col = null, soil = C.soil, edge = C.woodLight } = {}) {
  b.addBox(0, 0.03, 0, w, 0.06, d, mul(soil, 0.7), W);
  if (edge) { for (const s of [-1, 1]) { b.addBevelBox(0, 0.08, s * d / 2, w + 0.16, 0.18, 0.09, edge, W, 0.02); b.addBevelBox(s * w / 2, 0.08, 0, 0.09, 0.18, d, mul(edge, 0.9), W, 0.02); } }
  const G = col || { padi: [0.34, 0.50, 0.09], sayur: [0.24, 0.52, 0.14], jagung: [0.17, 0.40, 0.09], wortel: [0.20, 0.46, 0.10] }[crop] || [0.22, 0.48, 0.12];
  for (let r = 0; r < rows; r++) {
    const z = -d / 2 + ((r + 0.5) * d) / rows; b.addSphere(0, 0.05, z, w / 2 - 0.08, 0.10, (d / rows) * 0.36, soil, W, 14, 6);
    const n = Math.round(w / (crop === 'padi' ? 0.17 : 0.34));
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + 0.18 + (i * (w - 0.36)) / (n - 1), k = rnd(i, r), c = mul(G, 0.78 + k * 0.45);
      if (crop === 'padi') { for (let j = 0; j < 8; j++) b.at([x, 0.1, z], {}, () => blade(b, (rnd(j, i) - 0.5) * 0.13, (rnd(j, i + 3) - 0.5) * 0.15, 0.38 + k * 0.16 + rnd(j, r) * 0.08, (rnd(j, i + r) - 0.5) * 0.3, rnd(j, 8) * 1.2 - 0.6, c)); if (i % 2) b.addSphere(x + 0.05, 0.5 + k * 0.1, z + 0.03, 0.022, 0.06, 0.022, [0.70, 0.52, 0.12], W, 6, 5); }
      else if (crop === 'jagung') { b.addCylinder(x, 0.6, z, 0.026, 1.15, 'y', mul(c, 0.9), W, 7); for (let j = 0; j < 6; j++) b.at([x, 0.3 + j * 0.14, z], { ry: j * 2.4 + i }, () => { b.addTri([0, 0, -0.035], [0, 0, 0.035], [0.24, 0.13, 0], c, W, [0, -2, 0]); b.addTri([0.24, 0.13, -0.03], [0.24, 0.13, 0.03], [0.42, -0.02, 0], mul(c, 1.2), W, [0, -2, 0]); b.addTri([0, 0, 0.035], [0.24, 0.13, 0.03], [0.24, 0.13, -0.03], c, W, [0, -2, 0]); }); b.addSphere(x + 0.05, 0.68, z + 0.05, 0.045, 0.12, 0.045, [0.78, 0.55, 0.08], W, 8, 7); b.addSphere(x, 1.22, z, 0.03, 0.1, 0.03, [0.6, 0.45, 0.16], W, 6, 5); }
      else { for (let j = 0; j < 6; j++) b.at([x, 0.13, z], { ry: j * 1.05 + i, rz: 0.7 }, () => b.addSphere(0.1, 0, 0, 0.11, 0.025, 0.065, mul(c, 0.8 + (j % 2) * 0.3), W, 6, 4)); b.addSphere(x, 0.2, z, 0.075, 0.075, 0.075, mul(c, 1.35), W, 7, 5); if (crop === 'wortel') b.addSphere(x, 0.12, z + 0.02, 0.05, 0.07, 0.05, [0.80, 0.26, 0.04], W, 8, 6); }
    }
  }
}

/** Soft terraced hill for the background. */
export function bukit(b, { r = 5, h = 2.2, d = 0.6, col = [0.17, 0.36, 0.12], top = null, trees = 0, seed = 1 } = {}) {
  const N = 40, M = 12, hi = top || mul(col, 1.35), bump = (a) => 1 + 0.10 * Math.sin(a * 3 + seed) + 0.06 * Math.sin(a * 5 + seed * 2);
  const pt = (i, j) => { const a = (i / N) * Math.PI * 2, u = j / M, k = bump(a); return [Math.cos(a) * r * u * k, h * (Math.cos(u * Math.PI) * 0.5 + 0.5) * (0.94 + 0.06 * Math.sin(a * 4 + u * 5)), Math.sin(a) * r * d * u * k]; };
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const p = [pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1)], c = (q) => mix(mul(col, 0.7), hi, Math.min(1, q[1] / h)); if (j) b.addTri(p[0], p[1], p[2], [c(p[0]), c(p[1]), c(p[2])], W, [0, -r * 2, 0]); b.addTri(p[0], p[2], p[3], [c(p[0]), c(p[2]), c(p[3])], W, [0, -r * 2, 0]); }
  for (let i = 0; i < trees; i++) { const a = rnd(i, seed) * Math.PI, u = 0.15 + rnd(i, seed + 1) * 0.6, y = h * (Math.cos(u * Math.PI) * 0.5 + 0.5); foliage(b, Math.cos(a) * r * u, y + 0.24, Math.sin(a) * r * d * u, 0.32 + rnd(i, 7) * 0.16, mul(col, 0.8), 5, i); }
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
