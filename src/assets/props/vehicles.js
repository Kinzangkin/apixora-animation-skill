import { C, W, METAL, PAINT, mul, mix, rnd, strut, torus, disc } from './parts.js';

/** Vertical tyre rolling along x, hub facing +-z. */
function wheel(b, x, z, r, w, rim, lugs = 0) {
  b.at([x, r, z], { rx: Math.PI / 2 }, () => b.addLathe(0, 0, [[r * 0.55, -w / 2, C.rubber], [r * 0.92, -w / 2, C.rubber], [r, -w * 0.32, mul(C.rubber, 1.5)], [r, w * 0.32, mul(C.rubber, 1.5)], [r * 0.92, w / 2, C.rubber], [r * 0.55, w / 2, C.rubber]], 28, W));
  for (const s of [-1, 1]) b.at([x, r, z], { rx: (s * Math.PI) / 2 }, () => b.addLathe(0, 0, [[r * 0.58, w * 0.42, mul(rim, 0.6)], [r * 0.5, w * 0.36, rim], [r * 0.2, w * 0.32, rim], [r * 0.16, w * 0.5, rim], [0, w * 0.52, mul(rim, 1.2)]], 22, PAINT));
  for (let i = 0; i < lugs; i++) b.at([x, r, z], { rz: (i / lugs) * Math.PI * 2 }, () => { for (const s of [-1, 1]) b.at([0, r * 1.0, (s * w) / 4], { ry: s * 0.5 }, () => b.addBevelBox(0, 0, 0, r * 0.11, r * 0.09, w * 0.5, C.rubber, W, 0.01)); });
}

/** Faces +x. */
export function traktor(b, { col = [0.62, 0.10, 0.05], rim = [0.74, 0.52, 0.10], trim = null } = {}) {
  for (const s of [-1, 1]) { wheel(b, -0.55, s * 0.58, 0.56, 0.3, rim, 18); wheel(b, 0.85, s * 0.48, 0.32, 0.2, rim, 14); b.at([-0.55, 0.56, s * 0.56], {}, () => { for (let i = 0; i < 7; i++) { const a = 0.15 + (i / 6) * 2.3; b.at([Math.cos(a) * 0.66, Math.sin(a) * 0.66, 0], { rz: a - Math.PI / 2 }, () => b.addBevelBox(0, 0, 0, 0.29, 0.05, 0.38, col, PAINT, 0.015)); } }); }
  b.addBevelBox(0.15, 0.55, 0, 1.6, 0.28, 0.42, C.iron, METAL, 0.04); b.addBevelBox(0.6, 0.86, 0, 0.98, 0.46, 0.5, col, PAINT, 0.09); b.addBevelBox(0.6, 1.10, 0, 0.9, 0.05, 0.3, mul(col, 1.15), PAINT, 0.02);
  b.addBevelBox(1.09, 0.84, 0, 0.04, 0.34, 0.36, C.iron, METAL, 0.01); for (let i = 0; i < 5; i++) b.addBox(1.115, 0.72 + i * 0.06, 0, 0.015, 0.02, 0.32, C.steel, METAL);
  for (const s of [-1, 1]) { b.addSphere(1.1, 0.95, s * 0.19, 0.05, 0.07, 0.07, trim || [1, 0.88, 0.6], [0.1, 0, 1.5], 10, 7); for (let i = 0; i < 4; i++) b.addBox(0.4 + i * 0.12, 0.86, s * 0.252, 0.06, 0.2, 0.01, C.iron, METAL); if (trim) b.addBox(0.6, 1.02, s * 0.253, 0.9, 0.025, 0.01, trim, [0.2, 0, 1.3]); }
  b.addCylinder(0.82, 1.36, 0.15, 0.03, 0.52, 'y', C.iron, METAL, 10); b.addCylinder(0.82, 1.5, 0.15, 0.045, 0.2, 'y', C.steel, METAL, 10);
  b.addBevelBox(-0.45, 0.95, 0, 0.42, 0.1, 0.44, C.iron, W, 0.03); b.at([-0.68, 1.16, 0], { rz: 0.15 }, () => b.addBevelBox(0, 0, 0, 0.09, 0.4, 0.44, C.iron, W, 0.03));
  strut(b, [0.1, 1.0, 0], [-0.1, 1.24, 0], 0.02, C.steel); b.at([-0.1, 1.25, 0], { rz: 0.7 }, () => b.addLathe(0, 0, [[0.14, -0.015, C.iron], [0.165, 0, C.iron], [0.14, 0.015, C.iron], [0.13, 0, C.iron]], 20, W));
  for (const x of [-0.78, 0.1]) for (const s of [-1, 1]) strut(b, [x, 0.85, s * 0.34], [x, 1.98, s * 0.34], 0.025, C.iron); b.addBevelBox(-0.34, 2.02, 0, 1.15, 0.07, 0.88, col, PAINT, 0.03);
}

/** Faces +x, hovers: bottom of the glow pods is at y = 0.25. */
export function mobilTerbang(b, { col = [0.10, 0.42, 0.50], roof = C.white, trim = C.cyan } = {}) {
  const L = 2.5, N = 26, M = 24, sec = (i) => { const u = i / N, e = Math.sin(Math.PI * Math.min(1, Math.max(0, u * 0.96 + 0.02))) ** 0.42; return { x: -L / 2 + u * L, w: 0.60 * e, h: 0.27 * e }; };
  const pt = (i, j) => { const s = sec(i), a = (j / M) * Math.PI * 2, c = Math.cos(a), q = Math.sin(a), pw = (v) => Math.sign(v) * Math.abs(v) ** 0.65; return [s.x, 0.62 + pw(q) * s.h, pw(c) * s.w]; };
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const p = [pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1)], y = (p[0][1] + p[2][1]) / 2, c = y < 0.5 ? C.iron : y < 0.55 ? roof : col, o = [(p[0][0] + p[1][0]) * 0.42, 0.62, 0]; b.addTri(p[0], p[1], p[2], c, [0.16, 0.45, 0], o); b.addTri(p[0], p[2], p[3], c, [0.16, 0.45, 0], o); }
  b.addSphere(-0.1, 0.84, 0, 0.78, 0.40, 0.47, [0.05, 0.10, 0.16], [0.05, 0.7, 0], 26, 14); b.addSphere(-0.18, 1.02, 0, 0.52, 0.25, 0.38, roof, PAINT, 24, 10); b.addBevelBox(-0.18, 1.02, 0, 0.05, 0.36, 0.84, roof, PAINT, 0.02);
  for (const s of [-1, 1]) { for (const x of [-0.75, 0.75]) { b.addLathe(x, s * 0.5, [[0.2, 0.25, trim, [0.2, 0, 1.6]], [0.25, 0.27, C.steel], [0.29, 0.36, C.steel], [0.24, 0.46, C.iron], [0.1, 0.47, C.iron]], 22, METAL); b.addLathe(x, s * 0.5, [[0, 0.262, trim], [0.2, 0.25, trim]], 22, [0.2, 0, 1.6]); } b.addSphere(1.12, 0.68, s * 0.3, 0.09, 0.055, 0.13, [1, 0.94, 0.78], [0.1, 0, 1.7], 12, 8); b.addBevelBox(-1.17, 0.7, s * 0.28, 0.06, 0.06, 0.28, [1, 0.12, 0.1], [0.1, 0, 1.6], 0.015); b.addBox(0, 0.575, s * 0.605, 1.5, 0.025, 0.012, trim, [0.2, 0, 1.4]); b.at([-1.05, 0.98, s * 0.34], { rz: -0.25 }, () => b.addBevelBox(0, 0, 0, 0.34, 0.24, 0.035, col, PAINT, 0.015)); }
  b.addBevelBox(-1.12, 1.1, 0, 0.26, 0.04, 0.8, roof, PAINT, 0.015);
}

/** Handcart, handles toward -x. load: 'jerami' | 'buah' | 'none'. */
export function gerobak(b, { col = C.woodLight, load = 'jerami', rim = C.wood } = {}) {
  for (let i = 0; i < 6; i++) b.addBevelBox(0, 0.62, -0.36 + i * 0.145, 1.5, 0.05, 0.135, mul(col, 0.8 + rnd(i) * 0.35), W, 0.012);
  for (const s of [-1, 1]) { for (let i = 0; i < 2; i++) b.addBevelBox(0, 0.74 + i * 0.16, s * 0.42, 1.5, 0.14, 0.04, mul(col, 0.85 + rnd(i, s + 2) * 0.3), W, 0.012); for (const x of [-0.7, 0, 0.7]) b.addBevelBox(x, 0.8, s * 0.455, 0.07, 0.42, 0.05, C.wood, W, 0.012); strut(b, [-0.6, 0.58, s * 0.34], [-1.55, 0.82, s * 0.3], 0.032, C.wood, W); b.at([-0.55, 0.3, s * 0.3], {}, () => b.addBevelBox(0, 0, 0, 0.07, 0.6, 0.07, C.wood, W, 0.015)); }
  b.addBevelBox(0.75, 0.8, 0, 0.04, 0.32, 0.84, col, W, 0.012); strut(b, [0.2, 0.42, -0.62], [0.2, 0.42, 0.62], 0.035, C.iron);
  for (const s of [-1, 1]) { const z = s * 0.56; torus(b, 0.2, 0.42, z - 0.03, 0.39, 0.045, rim, W, 30); torus(b, 0.2, 0.42, z + 0.03, 0.39, 0.035, mul(rim, 0.6), W, 30); for (let i = 0; i < 8; i++) { const a = i * 0.7854; strut(b, [0.2, 0.42, z], [0.2 + Math.cos(a) * 0.37, 0.42 + Math.sin(a) * 0.37, z], 0.02, col, W, 6); } b.addSphere(0.2, 0.42, z, 0.075, 0.075, 0.085, rim, W, 12, 8); }
  if (load === 'jerami') { for (const [x, y, z, r] of [[-0.3, 0.85, 0, 0.1], [0.35, 0.85, 0, -0.08], [0.02, 1.2, 0, 0.2]]) b.at([x, y, z], { ry: r }, () => { b.addBevelBox(0, 0, 0, 0.62, 0.36, 0.6, [0.62, 0.45, 0.15], W, 0.06); for (const k of [-0.16, 0.16]) b.addBox(k, 0, 0, 0.025, 0.37, 0.61, [0.4, 0.2, 0.08], W); for (let i = 0; i < 26; i++) { const p = [(rnd(i, 1) - 0.5) * 0.58, (rnd(i, 2) - 0.5) * 0.34, 0.3], a = rnd(i, 3) * 3; b.addTri([p[0] - 0.012, p[1], p[2]], [p[0] + 0.012, p[1], p[2]], [p[0] + Math.cos(a) * 0.09, p[1] + Math.sin(a) * 0.06, p[2] + 0.05], [0.72, 0.56, 0.22], W, [0, 0, 0]); } }); }
  if (load === 'buah') for (let i = 0; i < 34; i++) { const a = i * 2.4, d = Math.sqrt(i / 34); b.addSphere(Math.cos(a) * d * 0.62, 0.78 + (1 - d) * 0.32, Math.sin(a) * d * 0.33, 0.1, 0.095, 0.1, mul([[0.66, 0.09, 0.05], [0.78, 0.38, 0.05], [0.25, 0.46, 0.08]][i % 3], 0.85 + rnd(i) * 0.3), [0.35, 0, 0], 10, 7); }
}

/** Wooden boat along x, waterline about y = 0.2. sail = colour or null. */
export function perahu(b, { col = [0.10, 0.28, 0.40], stripe = C.white, sail = null, L = 2.8 } = {}) {
  const N = 20, M = 7, pt = (i, j, k = 1) => { const u = i / N, e = Math.max(0.03, Math.sin(Math.PI * (0.04 + u * 0.92)) ** 0.7), v = j / M, y0 = 0.1 * (2 * u - 1) ** 2, top = 0.55 + 0.26 * (2 * u - 1) ** 4; return [-L / 2 + u * L + (v - 0.5) * 0.24 * (2 * u - 1), y0 + (top - y0) * v, 0.52 * e * Math.sin(Math.min(1, v * 1.12 + 0.12) * Math.PI * 0.5) * k]; };
  for (const s of [-1, 1]) for (const inn of [0, 1]) for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const f = (a, c) => { const p = pt(a, c, inn ? 0.88 : 1); return [p[0], p[1] + (inn ? 0.02 : 0), p[2] * s]; }, p = [f(i, j), f(i + 1, j), f(i + 1, j + 1), f(i, j + 1)], c = inn ? mul(C.woodLight, 0.55 + rnd(j, 3) * 0.3) : j === M - 1 ? stripe : mul(col, 0.8 + (j % 2) * 0.25), o = inn ? [p[0][0], 0.3, s * 5] : [p[0][0] * 0.8, 0.5, 0]; b.addTri(p[0], p[1], p[2], c, [0.5, 0, 0], o); b.addTri(p[0], p[2], p[3], c, [0.5, 0, 0], o); }
  for (const s of [-1, 1]) for (let i = 0; i < N; i++) { const p = pt(i, M), q = pt(i + 1, M); strut(b, [p[0], p[1], p[2] * s], [q[0], q[1], q[2] * s], 0.032, C.wood, W, 7); }
  b.addBox(0, 0.13, 0, L * 0.72, 0.03, 0.55, mul(C.wood, 0.8), W); for (const x of [-0.65, 0.5]) b.addBevelBox(x, 0.44, 0, 0.24, 0.05, 0.86, C.woodLight, W, 0.012);
  if (sail) { b.addLathe(0.1, 0, [[0.045, 0.1, C.wood], [0.03, 2.7, C.wood]], 10, W); const S = 8, q = (u, v) => [0.06 - v * (1 - u) * 1.15, 0.75 + u * 1.8, Math.sin(v * Math.PI) * 0.22 * (1 - u)]; for (let i = 0; i < S; i++) for (let j = 0; j < 5; j++) { const p = [q(i / S, j / 5), q(i / S, (j + 1) / 5), q((i + 1) / S, (j + 1) / 5), q((i + 1) / S, j / 5)], c = i % 3 === 1 ? stripe : sail; b.addTri(p[0], p[1], p[2], c, W, [0, 1.5, -5]); b.addTri(p[0], p[2], p[3], c, W, [0, 1.5, -5]); } strut(b, [0.1, 0.72, 0], [-1.15, 0.72, 0], 0.025, C.wood, W); }
  else { strut(b, [-0.3, 0.62, 0.3], [0.75, 0.25, 0.95], 0.022, C.woodLight, W); b.at([0.86, 0.21, 1.0], { ry: -0.55 }, () => b.addBevelBox(0, 0, 0, 0.42, 0.03, 0.14, C.woodLight, W, 0.01)); }
}
