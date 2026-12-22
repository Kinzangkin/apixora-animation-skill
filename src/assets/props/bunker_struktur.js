// Structure of the bunker: concrete wall, reinforcement, ladder, surface vent, caged lamp.
import { METAL, mul, mix, rnd, strut } from './parts.js';
import { STEEL, KUNING, KARAT, GELAP, ORANYE, BETON, CAT, BAJA, KARET, BETON_M, pelat, muka, baut, jarak, noda, lecet, lengkung } from './bunker_kit.js';

/** Thick cast wall. Both long faces show the formwork panels; the ends are flat, so walls of the same height tile side by side along x. */
export function dindingBeton(b, { w = 4, h = 2.8, d = 0.6, col = BETON, seed = 1, detail = 1 } = {}) {
  const NX = Math.max(1, Math.round(w)), NY = Math.max(1, Math.round(h / 1.4)), pw = w / NX, ph = h / NY, G = 0.008, DEEP = 0.014;
  const wave = (x, y) => Math.sin(x * 1.7 + seed * 2.1 + y * 0.6) * 0.5 + Math.sin(x * 4.3 - y * 3.1 + seed) * 0.3 + Math.sin(y * 7.7 + x * 2.3 + seed * 5) * 0.2;
  b.addBox(0, h / 2, 0, w, h, d - 2 * DEEP, mul(col, 0.5), BETON_M); b.addBox(0, h - 0.004, 0, w, 0.01, d - 2 * DEEP - 0.01, mul(col, 0.95), BETON_M);
  for (const face of [0, 1]) b.at([0, 0, 0], { ry: face * Math.PI }, () => {
    const z = d / 2, nx = Math.max(4, Math.round((face ? 5 : 8) * detail)), ny = Math.max(5, Math.round((face ? 7 : 11) * detail));
    for (let a = 0; a < NX; a++) for (let c = 0; c < NY; c++) {
      const id = a * 7 + c * 3 + face * 50, tone = 0.92 + rnd(id, seed) * 0.16, x0 = -w / 2 + a * pw + G, y0 = c * ph + (c ? G : 0), W1 = pw - 2 * G, H1 = ph - (c ? 2 : 1) * G;
      const K = (x, y) => { const foot = Math.max(0, 1 - y / 0.55) ** 1.6, line = c === 0 && y > ph - 0.12 ? 0.94 : 1, t = tone * line * (1 + wave(x, y) * 0.055) * (1 - foot * 0.42); return [col[0] * t, col[1] * t * (1 - foot * 0.02), col[2] * t * (1 - foot * 0.1)]; };
      const N = [];
      for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { // the edges of a panel are never perfectly flat
        const e = i === 0 || i === nx || j === 0 || j === ny, x = x0 + (W1 * i) / nx, y = y0 + (H1 * j) / ny;
        N.push({ p: [x, y, z - (e ? rnd(id * 31 + i, j + seed) * 0.0035 : 0)], k: K(x, y) });
      }
      const at = (i, j) => N[j * (nx + 1) + i], o = [x0 + W1 / 2, y0 + H1 / 2, -20];
      const quad = (A, B, C, D, out = o) => { b.addTri(A.p, B.p, C.p, [A.k, B.k, C.k], BETON_M, out); b.addTri(A.p, C.p, D.p, [A.k, C.k, D.k], BETON_M, out); };
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const hole = (i === 1 || i === nx - 2) && (j === 1 || j === ny - 2) && !(nx < 5 && i === nx - 2 && i === 1), A = at(i, j), B = at(i + 1, j), C = at(i + 1, j + 1), D = at(i, j + 1);
        if (!hole) { quad(A, B, C, D); continue; }
        const cx = (A.p[0] + B.p[0]) / 2, cy = (A.p[1] + D.p[1]) / 2, hw = (B.p[0] - A.p[0]) / 2, hh = (D.p[1] - A.p[1]) / 2, r = 0.021, S = detail < 0.6 ? 7 : 12, k = K(cx, cy);
        const ring = (t) => { const u = Math.cos((t / S) * Math.PI * 2 + Math.PI / 4), v = Math.sin((t / S) * Math.PI * 2 + Math.PI / 4), m = Math.max(Math.abs(u), Math.abs(v)); return [{ p: [cx + u * r, cy + v * r, z], k: mul(k, 0.82) }, { p: [cx + (u / m) * hw, cy + (v / m) * hh, z], k }]; };
        for (let t = 0; t < S; t++) { const [p, q] = ring(t), [s, u] = ring(t + 1); quad(p, q, u, s); }
        muka(b, cx, cy, z, () => b.addLathe(0, 0, [[r, 0, mul(k, 0.55)], [r * 0.72, -0.03, mul(k, 0.35)], [r * 0.4, -0.031, mul(k, 0.2)], [0, -0.036, mul(k, 0.2)]], S, BETON_M));
        const q = rnd(id + i * 3 + j, seed + 4); // rust or lime runs out of some holes
        if (q > 0.45) { const lime = q > 0.82, l = Math.min(cy - y0 - 0.05, 0.22 + q * 0.5); if (l > 0.06) noda(b, cx, cy - r, z + 0.0012, 0.06 + q * 0.03, l, lime ? mul(col, 1.5) : mix(KARAT, col, 0.25), K(cx, cy - l * 0.45), { mat: BETON_M, seed: id + i, k: 0.5 }); }
      }
      // sides of the panel down to the bottom of the seam
      const rim = []; for (let i = 0; i < nx; i++) rim.push([at(i, 0), at(i + 1, 0), 0, -1]); for (let j = 0; j < ny; j++) rim.push([at(nx, j), at(nx, j + 1), 1, 0]); for (let i = nx; i > 0; i--) rim.push([at(i, ny), at(i - 1, ny), 0, 1]); for (let j = ny; j > 0; j--) rim.push([at(0, j), at(0, j - 1), -1, 0]);
      const low = (A, ux, uy) => ({ p: [A.p[0] + ux * G, Math.min(h, A.p[1] + uy * (c || uy > 0 ? G : 0)), z - DEEP - 0.001], k: mul(A.k, 0.42) });
      for (const [A, B, ux, uy] of rim) quad(A, B, low(B, ux, uy), low(A, ux, uy), [A.p[0] - ux, A.p[1] - uy, z - 1]);
    }
    // broken arrises along the top, the foot and a few seams: rough, lighter aggregate with a dark rim
    for (let i = 0; i < (face ? 6 : 15); i++) {
      const u = rnd(i, seed + 20 + face), v = rnd(i, seed + 21), r = 0.014 + rnd(i, seed + 22) ** 2 * 0.034, seam = -w / 2 + pw * (1 + Math.floor(u * (NX - 1))), kind = i % 3;
      const x = kind === 2 && NX > 1 ? seam + (rnd(i, 3) - 0.5) * 0.03 : -w / 2 + 0.1 + u * (w - 0.2), y = kind === 2 ? 0.2 + v * (h - 0.4) : kind ? 0.012 + r * 0.5 : h - r * 0.55;
      lecet(b, x, y, z + 0.0008, r, i + seed * 17, mul(col, kind === 1 ? 0.5 : 0.68), mul(col, 0.8), [0.95, 0, 0, 'batu'], [0.001, h - 0.001]);
    }
    // water stains from the top edge
    for (let i = 0; i < w * 1.6; i++) { const x = -w / 2 + 0.15 + rnd(i, seed + 9 + face) * (w - 0.3), l = 0.35 + rnd(i, seed + 8) * 0.7; if (Math.abs(((x + w / 2) / pw) % 1 - 0.5) < 0.4) noda(b, x, h - 0.03, z + 0.001, 0.1 + rnd(i, seed + 7) * 0.12, Math.min(l, ph - 0.1), mul(col, 0.45), mul(col, 0.98), { mat: BETON_M, seed: i + seed, k: 0.45 }); }
  });
}

/** Bar from p to q, never perfectly straight. rib = distance between the raised ribs on its front (+z) side, 0 = none (far layer). */
function batang(b, p, q, r, seed, rib, col) {
  const d = q.map((v, i) => v - p[i]), L = Math.hypot(...d), n = Math.max(3, Math.ceil(L / 0.32)), up = Math.abs(d[1]) > Math.abs(d[0]), t = 0.8 + rnd(seed, 1) * 0.45, amp = 0.002 + rnd(seed, 2) * 0.004;
  const P = (f) => { const e = amp * Math.min(1, f * 6), c = Math.cos(f * 4 + seed * 2) * e; return [p[0] + d[0] * f + (up ? c : 0), p[1] + d[1] * f + (up ? 0 : c), p[2] + d[2] * f + Math.sin(f * 5 + seed) * e * 0.5]; };
  const K = (f) => mul(mix(col, STEEL, (0.5 + 0.5 * Math.sin(f * 9 + seed * 3)) * 0.4), t), F = Array.from({ length: n + 1 }, (_, i) => i / n);
  b.addTube(F.map(P), r, F.map((f) => mul(K(f), rib ? 0.72 : 0.85)), REBAR, rib ? 6 : 4);
  for (let i = 1, m = rib ? Math.floor(L / rib) : 0; i < m; i++) { // slanted rib across the visible side
    const f = i / m, c = P(f), k = mul(K(f), 0.98), z = c[2] + r * 0.62, e = r * 0.98, sl = 0.0045, hw = 0.0032, A = (s, o) => (up ? [c[0] + s * e, c[1] + s * sl + o, z] : [c[0] + s * sl + o, c[1] + s * e, z]), M = (o) => (up ? [c[0], c[1] + o, c[2] + r * 1.22] : [c[0] + o, c[1], c[2] + r * 1.22]);
    b.addQuad(A(-1, -hw), A(-1, hw), M(hw), M(-hw), up ? [-0.6, 0.3, 0.742] : [0.3, -0.6, 0.742], k, REBAR); b.addQuad(M(-hw), M(hw), A(1, hw), A(1, -hw), up ? [0.6, 0.3, 0.742] : [0.3, 0.6, 0.742], k, REBAR);
  }
}
const REBAR = [0.6, 0.4, 0];
/** Two layers of ribbed bars tied with wire. Standing in the xy plane; lay it flat with b.at(pos, { rx: -Math.PI / 2 }, ...). */
export function besiBeton(b, { w = 4, h = 2.6, d = 0.4, gap = 0.2, col = [0.23, 0.115, 0.065], seed = 1, detail = 1 } = {}) {
  const r = 0.0115, nx = Math.max(2, Math.round(w / gap)), ny = Math.max(2, Math.round((h - 0.2) / gap)), wire = [0.05, 0.045, 0.045];
  const X = Array.from({ length: nx }, (_, i) => -w / 2 + ((i + 0.5) * w) / nx + (rnd(i, seed) - 0.5) * 0.022), Y = Array.from({ length: ny }, (_, i) => 0.1 + ((i + 0.3) * (h - 0.2)) / ny + (rnd(i, seed + 3) - 0.5) * 0.022);
  for (const s of [1, -1]) {
    const z = s * (d / 2 - 0.03), rib = s > 0 && detail > 0.6 ? 0.046 / Math.min(1, detail) : 0;
    X.forEach((x, i) => batang(b, [x, 0, z - s * r], [x + (rnd(i, seed + 5) - 0.5) * 0.03, h - rnd(i, seed + s + 6) * 0.11, z - s * r], r, i + seed * 13 + s, rib, col));
    Y.forEach((y, i) => batang(b, [-w / 2 + rnd(i, seed + 1) * 0.012, y, z + s * r], [w / 2 - rnd(i, seed + 2) * 0.012, y + (rnd(i, seed + 6) - 0.5) * 0.02, z + s * r], r, i + 40 + seed * 7 + s, rib, col));
    if (detail > 0.6) X.forEach((x, i) => Y.forEach((y, j) => { // wire ties: every second crossing in front, every sixth behind
      if (s > 0 ? (i + j) % 2 : (i * 2 + j) % 6) return;
      const k = (i + j) % 4 < 2 ? 1 : -1, e = 0.021, zf = z + s * (2 * r + 0.003); b.addTube([[x - e, y - e * k, z - s * r], [x - e * 0.6, y - e * 0.6 * k, zf], [x + e * 0.6, y + e * 0.6 * k, zf], [x + e, y + e * k, z - s * r]], 0.0028, wire, METAL, 3);
      if (s > 0) b.addTube([[x, y, zf], [x + 0.008 * k, y + 0.012, zf + 0.018], [x + (rnd(i, j) - 0.5) * 0.04, y - 0.01 + rnd(j, i) * 0.03, zf + 0.034]], 0.0032, wire, METAL, 3);
    }));
  }
  // links that hold the layers apart, and small concrete spacers
  for (let i = 1; i < nx; i += 4) for (let j = 1; j < ny; j += 3) { const x = X[i] + 0.014, y = Y[j] + 0.012, z = d / 2 - 0.02; b.addTube([[x, y - 0.05, z - 0.03], [x, y - 0.03, z + 0.006], [x, y, z + 0.008], [x, y + 0.006, z - 0.03], [x, y + 0.006, -z + 0.03], [x, y, -z - 0.008], [x, y - 0.03, -z - 0.006], [x, y - 0.05, -z + 0.03]], 0.006, mul(col, 0.9), [0.62, 0.4, 0], 5); }
  for (let i = 2; i < nx; i += 5) for (let j = 2; j < ny; j += 4) b.at([X[i] + 0.05, Y[j], d / 2 - 0.012], { rz: rnd(i, j) * 0.5 }, () => b.addBevelBox(0, 0, 0, 0.055, 0.05, 0.05, mul(BETON, 0.9), BETON_M, 0.01));
}

/** Vertical wall ladder; wall behind it (-z). cage = safety hoops. */
export function tanggaBesi(b, { h = 3, col = KUNING, cage = false } = {}) {
  const X = 0.235, z = 0.045, top = h - 0.02, bar = mul(col, 0.95);
  for (const s of [-1, 1]) {
    b.addTube([[s * X, 0.03, z], [s * X, 0.5, z], [s * X, top - 0.14, z], ...lengkung([s * X, top - 0.1, z - 0.1], 0.1, [0, 0, 1], [0, 1, 0], 0.15, Math.PI / 2, 5), [s * X, top, -0.1]], 0.022, bar, CAT, 10);
    b.addBevelBox(s * X, 0.012, z, 0.12, 0.024, 0.11, mul(STEEL, 0.8), BAJA, 0.006); b.at([s * X * 1.0, 0.024, z], { rx: -Math.PI / 2 }, () => { for (const k of [-1, 1]) baut(b, k * 0.043, 0, 0, 0.011); });
    b.at([s * X, top, -0.115], {}, () => { pelat(b, [-0.045, -0.045, 0.045, 0.045], -0.01, 0.006, mul(STEEL, 0.9), { r: 0.012, n: 2, bv: 0.003, mat: BAJA }); for (const k of [-1, 1]) baut(b, k * 0.03, 0.03 * k, 0.006, 0.008); });
    for (const y of jarak(0.42, h - 0.6, 1.05)) { b.addBevelBox(s * X, y, z / 2 - 0.06, 0.018, 0.055, z + 0.13, mul(col, 0.7), CAT, 0.004); pelat(b, [s * X - 0.05, y - 0.06, s * X + 0.05, y + 0.06], -0.125, -0.113, mul(STEEL, 0.9), { r: 0.01, n: 2, bv: 0.003, mat: BAJA }); for (const k of [-1, 1]) baut(b, s * X + k * 0.03, y + k * 0.038, -0.113, 0.009); }
  }
  for (const [i, y] of jarak(0.28, h - 0.24, 0.29).entries()) { // ribbed rungs, worn bright in the middle where shoes step
    const n = 22, P = [], R = [], K = []; for (let k = 0; k <= n; k++) { const f = k / n - 0.5, worn = Math.max(0, 1 - Math.abs(f + (rnd(i, 2) - 0.5) * 0.2) * 3.2); P.push([f * 2 * X, y, z]); R.push(k % 2 ? 0.0165 : 0.0145); K.push(mul(mix(bar, mul(STEEL, 1.4), worn * 0.85), k % 2 ? 1.1 : 0.72)); }
    b.addTube(P, R, K, CAT, 8); for (const s of [-1, 1]) b.at([s * (X - 0.026), y, z], { ry: Math.PI / 2 }, () => b.addCylinder(0, 0, 0, 0.022, 0.012, 'z', mul(bar, 0.75), CAT, 10));
  }
  if (cage) { const R = 0.35, y0 = 2.1; const A = (a) => [Math.cos(a) * R, 0, z + 0.02 + Math.sin(a) * R * 1.75];
    for (const y of jarak(Math.min(y0, h - 0.5), h - 0.1, 0.55)) b.addTube([[-X, y, z], ...Array.from({ length: 15 }, (_, i) => { const p = A(Math.PI - (i / 14) * Math.PI); return [p[0], y, p[2]]; }), [X, y, z]], 0.014, bar, CAT, 7);
    for (let i = 1; i < 6; i++) { const p = A((i / 6) * Math.PI); strut(b, [p[0], Math.min(y0, h - 0.5) - 0.06, p[2]], [p[0], h - 0.04, p[2]], 0.012, mul(bar, 0.85), CAT, 7); } }
}

/** Air vent above the ground: concrete foot, flanged pipe, goose neck toward +x, mesh in the mouth. */
export function pipaUdara(b, { h = 2.6, r = 0.14, col = [0.20, 0.27, 0.22] } = {}) {
  const x = -0.2, B = 0.215, yc = h - B - r - 0.02, lo = mul(col, 0.65), a1 = 0.16 * Math.PI;
  b.addLathe(x + 0.12, 0, [[0.4, 0, mul(BETON, 0.5)], [0.385, 0.09, mul(BETON, 0.85)], [0.36, 0.115, BETON], [0, 0.118, BETON]], 28, BETON_M);
  const flange = (y, k = 1) => { b.addLathe(x, 0, [[r, y - 0.035, lo], [r * 1.55, y - 0.032, lo], [r * 1.6, y - 0.024, mul(col, 1.2)], [r * 1.6, y - 0.004, mul(col, 0.8)], [r * 1.5, y - 0.002, GELAP], [r * 1.5, y + 0.002, GELAP], [r * 1.6, y + 0.004, col], [r * 1.6, y + 0.024, mul(col, 1.2)], [r * 1.55, y + 0.032, col], [r * 1.04, y + 0.034, lo]], 28, CAT); for (let i = 0; i < 8 * k; i++) { const a = (i / 8) * Math.PI * 2 + 0.2; for (const s of [-1, 1]) b.at([x + Math.cos(a) * r * 1.33, y + s * 0.03, Math.sin(a) * r * 1.33], { rx: -s * Math.PI / 2 }, () => baut(b, 0, 0, 0, 0.012)); } };
  // pipe with a dirty foot, seams and a weathered top
  b.addLathe(x, 0, [[r * 1.25, 0.11, lo], [r * 1.05, 0.15, lo], [r, 0.16, mix(col, KARAT, 0.5)], [r, 0.2, mix(col, KARAT, 0.38)], [r, 0.25, mix(col, KARAT, 0.27)], [r, 0.31, mix(col, KARAT, 0.17)], [r, 0.38, mix(col, KARAT, 0.08)], [r, 0.9, col], [r, 1.3, mul(col, 1.05)], [r, yc, col]], 26, CAT);
  flange(0.62); flange(yc - 0.12);
  const arc = lengkung([x + B, yc, 0], B, [1, 0, 0], [0, 1, 0], Math.PI, a1, 12); b.addTube(arc, r, arc.map((_, i) => mul(col, 1 + (i % 2) * 0.05)), CAT, 26);
  const ringAt = (a, f) => { const p = lengkung([x + B, yc, 0], B, [1, 0, 0], [0, 1, 0], a, a, 1)[0]; b.at(p, { rz: a - Math.PI }, f); };
  for (const f of [0.995, 0.8, 0.6, 0.4]) ringAt(Math.PI * f, () => b.addLathe(0, 0, [[r, -0.012, lo], [r * 1.05, 0, mul(col, 1.15)], [r, 0.012, lo]], 26, CAT)); // welded bend segments
  ringAt(a1, () => { b.addLathe(0, 0, [[r, -0.05, lo], [r * 1.18, -0.04, mul(col, 1.2)], [r * 1.22, 0.05, col], [r * 1.12, 0.056, mul(STEEL, 1.3)], [r * 1.06, 0.05, GELAP], [r * 0.98, -0.01, GELAP], [0, -0.012, [0.012, 0.012, 0.014]]], 28, CAT); const R = r * 1.08; for (let i = -5; i <= 5; i++) { const q = (i / 6) * R, l = Math.sqrt(R * R - q * q); strut(b, [q, 0.034, -l], [q, 0.034, l], 0.0035, mul(STEEL, 1.6), METAL, 5); strut(b, [-l, 0.04, q], [l, 0.04, q], 0.0035, mul(STEEL, 1.6), METAL, 5); } for (let i = 0; i < 6; i++) { const a = i * 1.047; b.addSphere(Math.cos(a) * r * 1.16, 0.056, Math.sin(a) * r * 1.16, 0.01, 0.007, 0.01, STEEL, METAL, 7, 4); } });
  // damper lever, name plate, support bracket
  b.at([x, 1.18, 0], {}, () => { b.addCylinder(0, 0, r + 0.02, 0.035, 0.05, 'z', STEEL, METAL, 14); b.at([0, 0, r + 0.05], { rz: -0.7 }, () => { b.addBevelBox(0, 0.08, 0, 0.022, 0.2, 0.012, STEEL, BAJA, 0.004); b.addSphere(0, 0.19, 0.004, 0.022, 0.022, 0.022, KUNING, CAT, 12, 8); }); });
  b.at([x, 0.92, 0], {}, () => { pelat(b, [-0.055, -0.035, 0.055, 0.035], r - 0.012, r + 0.006, KUNING, { r: 0.008, n: 2, bv: 0.003 }); for (const [y, l] of [[0.015, 0.07], [0, 0.08], [-0.015, 0.05]]) b.addBox(-0.04 + l / 2, y, r + 0.0068, l, 0.006, 0.001, GELAP, KARET); });
  for (const a of [0.6, 2.7, 4.5]) { const c = Math.cos(a), s = Math.sin(a); strut(b, [x + c * r * 0.95, 0.42, s * r * 0.95], [x + c * r * 1.75, 0.12, s * r * 1.75], 0.012, lo, CAT, 7); }
}

/** Caged bulkhead lamp. Back plate at z = -0.11, light toward +z. */
export function lampuBunker(b, { col = STEEL, glow = 1 } = {}) {
  const y = 0.15, warm = mix(ORANYE, [1, 0.9, 0.7], 0.35), wire = mul(col, 1.5);
  pelat(b, [-0.215, 0.025, 0.215, 0.275], -0.11, -0.065, col, { r: 0.12, n: 7, bv: 0.012 }); pelat(b, [-0.185, 0.05, 0.185, 0.25], -0.066, -0.035, mul(col, 1.2), { r: 0.098, n: 7, bv: 0.01 }); pelat(b, [-0.168, 0.066, 0.168, 0.234], -0.036, -0.029, GELAP, { r: 0.083, n: 7, bv: 0.003, mat: KARET });
  // frosted glass body, brighter in the middle where the bulb is
  const P = [], R = [], K = []; for (let i = 0; i <= 12; i++) { const f = (i / 12) * 2 - 1; P.push([f * 0.15, y, -0.03]); R.push(0.062 * Math.sqrt(Math.max(0.01, 1 - Math.abs(f) ** 3.2))); K.push(mix(warm, ORANYE, Math.abs(f) * 0.8)); }
  b.at([0, 0, -0.03], { s: [1, 1, 1.35] }, () => b.addTube(P.map((p) => [p[0], p[1], 0.012]), R, K, [0.25, 0, 1.7 * glow], 18));
  // cage: hoops over the glass, two long bars, clips
  for (const x of [-0.105, -0.035, 0.035, 0.105]) b.addTube(lengkung([x, y, -0.04], 0.092, [0, 1, 0], [0, 0, 1], 0, Math.PI, 12).map((p) => [p[0], y + (p[1] - y) * 0.94, p[2] + (p[2] + 0.04) * 0.42]), 0.0052, wire, BAJA, 7);
  for (const s of [-1, 0, 1]) { const a = s * 0.62, yy = y + Math.sin(a) * 0.087, z = -0.04 + Math.cos(a) * 0.131; b.addTube([[-0.176, yy, -0.034], [-0.17, yy, z * 0.55], [-0.135, yy, z], [0, yy, z + 0.002], [0.135, yy, z], [0.17, yy, z * 0.55], [0.176, yy, -0.034]], 0.0052, wire, BAJA, 7); }
  for (const [x, s] of [[-0.196, 1], [0.196, -1]]) for (const k of [-1, 1]) baut(b, x, y + k * 0.03 * s, -0.065, 0.0085);
  // cable gland and conduit stub on the right
  b.at([0.215, y, -0.085], { rz: -Math.PI / 2 }, () => { b.addLathe(0, 0, [[0.017, -0.01, col], [0.017, 0.012, mul(col, 1.3)], [0.011, 0.014, col], [0.011, 0.034, mul(STEEL, 1.3)]], 6, METAL); });
}
