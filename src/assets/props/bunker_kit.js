// Parts shared by the bunker props: rounded steel plates, bolts, hazard stripes, stains, stencil text.
import { METAL, mul, mix, rnd, disc } from './parts.js';

export const STEEL = [0.17, 0.185, 0.20], TEAL = [0.12, 0.24, 0.24], KUNING = [0.72, 0.42, 0.05], BETON = [0.42, 0.42, 0.41], ORANYE = [1.0, 0.62, 0.22], KARAT = [0.20, 0.085, 0.035], GELAP = [0.03, 0.032, 0.036];
export const CAT = [0.42, 0.22, 0, 'plester'], BAJA = [0.34, 0.65, 0, 'plester'], KROM = [0.16, 0.9, 0], KARET = [0.85, 0, 0], BETON_M = [0.92, 0, 0, 'beton'];
const TAU = Math.PI * 2;

/** Rounded rectangle as points [x, y, nx, ny], anticlockwise. Outlines with the same n can be joined with loft(). */
export function outline(x0, y0, x1, y1, r = 0, n = 5) {
  const out = [], c = [[x1 - r, y1 - r], [x0 + r, y1 - r], [x0 + r, y0 + r], [x1 - r, y0 + r]];
  c.forEach(([cx, cy], q) => { for (let i = 0; i <= n; i++) { const a = (q + i / n) * Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a); out.push([cx + ca * r, cy + sa * r, ca, sa]); } });
  return out;
}
/** Surface between outline A at depth zA and outline B at zB. side: 1 = faces away from the middle, -1 = toward it; dz = +-1 for flat rings. */
export function loft(b, A, zA, B, zB, side, dz, col, mat = CAT) {
  for (let i = 0; i < A.length; i++) {
    const j = (i + 1) % A.length, p = [A[i][0], A[i][1], zA], q = [A[j][0], A[j][1], zA], r = [B[j][0], B[j][1], zB], s = [B[i][0], B[i][1], zB];
    const u = r.map((v, k) => v - p[k]), w = s.map((v, k) => v - q[k]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n);
    if (l < 1e-8) continue;
    const f = Math.sign(n[0] * (A[i][2] + A[j][2]) * side + n[1] * (A[i][3] + A[j][3]) * side + n[2] * dz * 2) || 1;
    b.addQuad(p, q, r, s, n.map((v) => (v * f) / l), col, mat);
  }
}
/** Flat cap over a convex outline. */
export function cap(b, A, z, dz, col, mat = CAT) {
  const N = A.length;
  for (let i = 0; i < N / 2 - 1; i++) b.addQuad([A[i][0], A[i][1], z], [A[i + 1][0], A[i + 1][1], z], [A[N - 2 - i][0], A[N - 2 - i][1], z], [A[N - 1 - i][0], A[N - 1 - i][1], z], [0, 0, dz], col, mat);
}
/** Solid plate with rounded corners and a bevel on the front edge, z0 (back) to z1 (front). */
export function pelat(b, [x0, y0, x1, y1], z0, z1, col, { r = 0.05, n = 5, bv = 0.01, mat = CAT, edge = col, edgeMat = mat, back = true } = {}) {
  const O = outline(x0, y0, x1, y1, r, n), I = outline(x0 + bv, y0 + bv, x1 - bv, y1 - bv, Math.max(0, r - bv), n);
  loft(b, O, z0, O, z1 - bv, 1, 0, edge, edgeMat); loft(b, O, z1 - bv, I, z1, 1, 1, mul(col, 1.25), mat); cap(b, I, z1, 1, col, mat);
  if (back) cap(b, O, z0, -1, mul(col, 0.8), mat);
}
/** Raised flat ring (frame, gasket) between two rounded rectangles. */
export function bingkai(b, a, i, z0, z1, col, { r = 0.05, ri = r, n = 5, mat = CAT, bv = 0.006 } = {}) {
  const O = outline(...a, r, n), I = outline(...i, ri, n), O1 = outline(a[0] + bv, a[1] + bv, a[2] - bv, a[3] - bv, Math.max(0, r - bv), n), I1 = outline(i[0] - bv, i[1] - bv, i[2] + bv, i[3] + bv, ri + bv, n);
  loft(b, O, z0, O, z1 - bv, 1, 0, col, mat); loft(b, O, z1 - bv, O1, z1, 1, 1, mul(col, 1.25), mat); loft(b, O1, z1, I1, z1, 0, 1, col, mat); loft(b, I1, z1, I, z1 - bv, -1, 1, mul(col, 1.25), mat); loft(b, I, z1 - bv, I, z0, -1, 0, mul(col, 0.8), mat);
}

/** Runs fn with local +y pointing toward +z: lathes on a wall. */
export const muka = (b, x, y, z, fn, turn = 0) => b.at([x, y, z], { rx: Math.PI / 2 }, () => (turn ? b.at([0, 0, 0], { ry: turn }, fn) : fn()));
/** Same toward +x (dir 1) or -x (dir -1). */
export const samping = (b, x, y, z, dir, fn) => b.at([x, y, z], { rz: -dir * Math.PI / 2 }, fn);
/** Hexagon bolt with washer, facing +z. */
export function baut(b, x, y, z, r = 0.018, col = STEEL) {
  const t = rnd(Math.round(x * 97 + y * 31), 7), c = mul(col, 0.8 + t * 0.5);
  muka(b, x, y, z, () => { b.addLathe(0, 0, [[r * 1.55, -0.002, mul(c, 0.6)], [r * 1.5, r * 0.28, mul(c, 0.85)], [r * 0.9, r * 0.29, c]], 10, METAL); b.addLathe(0, 0, [[r, r * 0.25, c], [r * 0.98, r * 0.9, mul(c, 1.2)], [0, r, c]], 6, METAL); }, t * 2 + 0.1);
}
/** Round rivet head, facing +z. */
export const keling = (b, x, y, z, r = 0.014, col = STEEL, mat = CAT) => muka(b, x, y, z, () => b.addLathe(0, 0, [[r, -0.002, mul(col, 0.75)], [r * 0.78, r * 0.5, mul(col, 1.15)], [0, r * 0.68, col]], 8, mat));
/** Evenly spaced positions between a and b, about `step` apart. */
export const jarak = (a, z, step) => { const n = Math.max(1, Math.round((z - a) / step)); return Array.from({ length: n + 1 }, (_, i) => a + ((z - a) * i) / n); };

/** Yellow and black warning stripes on a flat rectangle facing +z, with slightly uneven, worn paint. */
export function belang(b, x0, y0, x1, y1, z, { s = 0.07, col = KUNING, dark = GELAP, seed = 1, mat = [0.55, 0.1, 0, 'plester'] } = {}) {
  b.addQuad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [0, 0, 1], dark, mat);
  const tall = y1 - y0 > x1 - x0, L = tall ? y1 - y0 : x1 - x0, H = tall ? x1 - x0 : y1 - y0;
  for (let k = -Math.ceil(H / s / 2) - 1; k * 2 * s < L; k++) {
    let P = [[k * 2 * s, 0], [k * 2 * s + s, 0], [k * 2 * s + s + H, H], [k * 2 * s + H, H]];
    for (const [lim, sign] of [[0, 1], [L, -1]]) P = P.flatMap((p, i) => { const q = P[(i + 1) % P.length], a = (p[0] - lim) * sign, c = (q[0] - lim) * sign, X = [p[0] + ((q[0] - p[0]) * a) / (a - c), p[1] + ((q[1] - p[1]) * a) / (a - c)]; return a >= 0 ? (c >= 0 ? [p] : [p, X]) : c >= 0 ? [X] : []; });
    const c = mul(col, 0.72 + rnd(k + 9, seed) * 0.4), V = P.map(([u, v]) => (tall ? [x0 + v, y0 + u, z + 0.0012] : [x0 + u, y0 + v, z + 0.0012]));
    for (let i = 1; i < V.length - 1; i++) b.addTri(V[0], V[i], V[i + 1], c, mat, [V[0][0], V[0][1], z - 1]);
  }
}
/** Soft vertical stain running down from (x, y) on a wall facing +z; fades into `base` on every side. */
export function noda(b, x, y, z, w, l, dark, base, { mat = CAT, seed = 1, k = 0.75 } = {}) {
  const N = 4, f = [0.25, 1, 0.62, 0.3, 0], P = (i, j) => [x + (j - 1) * w * (0.35 + 0.65 * Math.sin(((i + 0.8) / (N + 1.2)) * Math.PI)) * 0.5 + (rnd(i, seed) - 0.5) * w * 0.35, y - (l * i) / N, z], K = (i, j) => (j === 1 ? mix(base, dark, f[i] * k) : base);
  for (let i = 0; i < N; i++) for (let j = 0; j < 2; j++) { const a = P(i, j), c = P(i, j + 1), d = P(i + 1, j + 1), e = P(i + 1, j), o = [x, y, z - 5]; b.addTri(a, c, d, [K(i, j), K(i, j + 1), K(i + 1, j + 1)], mat, o); b.addTri(a, d, e, [K(i, j), K(i + 1, j + 1), K(i + 1, j)], mat, o); }
}
/** Irregular chip in the paint, facing +z: bare metal with a dark rim. */
export function lecet(b, x, y, z, r, seed = 1, col = [0.20, 0.21, 0.22], rim = [0.07, 0.10, 0.10], mat = null, [low, high] = [-1e9, 1e9]) {
  for (const [s, dz, c, m] of [[1.35, 0, rim, mat || CAT], [1, 0.0008, col, mat || BAJA]]) for (let i = 0; i < 7; i++) {
    const p = (k) => { const q = 0.45 + rnd(k % 7, seed) * 0.8, a = ((k % 7) / 7) * TAU; return [x + Math.cos(a) * r * q * s, Math.min(high, Math.max(low, y + Math.sin(a) * r * q * s * 0.75)), z + dz]; };
    b.addTri([x, y, z + dz], p(i), p(i + 1), c, m, [x, y, z - 5]);
  }
}

const GLYPH = { // rectangles on a 3 x 5 grid, with the gaps of a paint stencil
  0: [[0, 0.7, 0.8, 4.3], [2.2, 0.7, 3, 4.3], [0.5, 0, 2.5, 0.7], [0.5, 4.3, 2.5, 5]], 1: [[1.1, 0, 1.9, 5], [0.4, 3.7, 0.95, 4.4]], 2: [[0, 4.3, 2.4, 5], [2.2, 2.6, 3, 4.6], [0, 2.1, 3, 2.75], [0, 0.4, 0.8, 1.95], [0.4, 0, 3, 0.7]],
  3: [[0, 4.3, 2.4, 5], [2.2, 2.9, 3, 4.6], [0.8, 2.15, 2.6, 2.8], [2.2, 0.4, 3, 2.0], [0, 0, 2.4, 0.7]], B: [[0, 0, 0.8, 5], [1, 4.3, 2.6, 5], [2.2, 2.9, 3, 4.5], [1, 2.15, 2.5, 2.8], [2.2, 0.5, 3, 2.05], [1, 0, 2.6, 0.7]], '-': [[0.5, 2.1, 2.5, 2.8]],
};
/** Stencil text (B, 0-3 and '-') facing +z, h = letter height, x = left edge. */
export function sablon(b, text, x, y, z, h, col, mat = CAT) {
  [...text].forEach((g, k) => (GLYPH[g] || []).forEach(([x0, y0, x1, y1], i) => { const u = h / 5, X = x + k * u * 4, c = mul(col, 0.8 + rnd(i, k) * 0.3); b.addQuad([X + x0 * u, y + y0 * u, z], [X + x1 * u, y + y0 * u, z], [X + x1 * u, y + y1 * u, z], [X + x0 * u, y + y1 * u, z], [0, 0, 1], c, mat); }));
}
/** Hand wheel facing +z, centre at the origin; spin it about z. */
export function roda(b, R, { rim = 0.022, spokes = 5, col = KUNING, hub = STEEL, back = 0.1, dish = 0.03 } = {}) {
  const N = 40, P = Array.from({ length: N + 1 }, (_, i) => [Math.cos((i / N) * TAU) * R, Math.sin((i / N) * TAU) * R, dish]);
  b.addTube(P, P.map((_, i) => rim * (i % 4 < 2 ? 1.06 : 0.97)), col, CAT, 10);
  for (let k = 0; k < spokes; k++) { const a = (k / spokes) * TAU + 0.3, c = Math.cos(a), s = Math.sin(a), q = (f, z) => [c * R * f, s * R * f, z]; b.addTube([q(0.1, 0), q(0.35, 0.004), q(0.75, dish * 0.75), q(0.99, dish)], [rim * 1.05, rim * 0.85, rim * 0.62, rim * 0.72], col, CAT, 8); }
  muka(b, 0, 0, 0, () => { b.addLathe(0, 0, [[R * 0.13, -back, mul(hub, 0.6)], [R * 0.13, -0.035, hub], [R * 0.24, -0.03, col, CAT], [R * 0.24, 0.018, mul(col, 1.2), CAT], [R * 0.2, 0.026, mul(col, 0.8), CAT], [R * 0.12, 0.028, hub]], 20, METAL); b.addLathe(0, 0, [[R * 0.11, 0.02, hub], [R * 0.105, 0.052, mul(hub, 1.3)], [0, 0.056, hub]], 6, METAL); });
}
/** Straight pipe along points with flanges is common: smooth steel tube. */
export const pipa = (b, pts, r, col = STEEL, mat = [0.38, 0.5, 0, 'plester'], segs = 12) => b.addTube(pts, r, col, mat, segs);
/** Arc of a pipe bend between two directions, as points: centre c, radius R, from angle a0 to a1 in the plane of axes u, v. */
export const lengkung = (c, R, u, v, a0, a1, n = 8) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return c.map((q, k) => q + R * (Math.cos(a) * u[k] + Math.sin(a) * v[k])); });

/** Soft cushion: rounded plate whose edges bulge like cloth. Lies on the ground plane: x0..x1 along x, z0..z1 along z, from y up to y + h. */
export function empuk(b, [x0, z0, x1, z1], y, h, col, { r = 0.06, puff = 0.5, n = 5, steps = 6, mat = [0.95, 0, 0, 'plester'] } = {}) {
  const e = h * puff, ring = (i) => { const a = (i / steps) * Math.PI, k = (1 - Math.sin(a)) * e; return [outline(x0 + k, -z1 + k, x1 - k, -z0 - k, Math.max(0.004, r - k * 0.6), n), h * (0.5 - 0.5 * Math.cos(a))]; };
  b.at([0, y, 0], { rx: -Math.PI / 2 }, () => { for (let i = 0; i < steps; i++) { const [A, za] = ring(i), [B, zb] = ring(i + 1); loft(b, A, za, B, zb, 1, i < steps / 2 ? -0.3 : 0.3, mul(col, 0.62 + 0.4 * ((i + 1) / steps)), mat); } cap(b, ring(steps)[0], h, 1, col, mat); });
}
/** Round dial with ticks and needle, facing +z. v = 0..1. */
export function jarum(b, x, y, z, r, v = 0.4, { rim = STEEL, face = [0.62, 0.60, 0.52], glow = 0 } = {}) {
  muka(b, x, y, z, () => b.addLathe(0, 0, [[r * 1.15, -0.002, mul(rim, 0.7)], [r * 1.15, r * 0.35, mul(rim, 1.4)], [r, r * 0.42, rim], [r * 0.97, r * 0.2, face, [0.4, 0, 0.12 * glow]], [0, r * 0.201, face, [0.4, 0, 0.12 * glow]]], 20, METAL));
  const f = z + r * 0.23, tick = (t, a, c, wd, o = 0) => { const q = (1.25 - t * 1.5) * Math.PI, cx = Math.cos(q), sx = Math.sin(q), P = (d, s) => [x + cx * r * d - sx * s, y + sx * r * d + cx * s, f + o]; b.addQuad(P(a, -wd), P(c, -wd * 0.6), P(c, wd * 0.6), P(a, wd), [0, 0, 1], o ? [0.62, 0.20, 0.03] : GELAP, KARET); };
  for (let i = 0; i <= 8; i++) tick(i / 8, i % 4 ? 0.74 : 0.62, 0.88, r * 0.035); tick(v, -0.2, 0.78, r * 0.055, 0.0012); disc(b, x, y, f, r * 0.11, GELAP, METAL, 10);
}
/** Small round lamp or button facing +z. */
export const kancing = (b, x, y, z, r, col, glow = 0, rim = STEEL) => muka(b, x, y, z, () => b.addLathe(0, 0, [[r * 1.4, -0.001, rim], [r * 1.35, r * 0.35, mul(rim, 1.5)], [r, r * 0.36, col, [0.3, 0, glow]], [r * 0.85, r * 0.9, col, [0.3, 0, glow]], [0, r * 1.05, col, [0.3, 0, glow]]], 12, METAL));
/** Lathe along x: profile = [[radius, x, colour, mat?], ...]. */
export const bubut = (b, x, y, z, profile, segs = 24, mat = CAT) => b.at([x, y, z], { rz: -Math.PI / 2 }, () => b.addLathe(0, 0, profile, segs, mat));
/** Lathe along z (toward the viewer). */
export const bubutZ = (b, x, y, z, profile, segs = 24, mat = CAT) => muka(b, x, y, z, () => b.addLathe(0, 0, profile, segs, mat));
/** Pipe flange with bolts at p; axis 'x' | 'y' | 'z'. */
export function flensa(b, p, axis, r, col = STEEL, n = 6) {
  b.at(p, axis === 'x' ? { rz: -Math.PI / 2 } : axis === 'z' ? { rx: Math.PI / 2 } : {}, () => { b.addLathe(0, 0, [[r, -0.018, mul(col, 0.6)], [r * 1.5, -0.016, mul(col, 0.8)], [r * 1.5, -0.002, GELAP], [r * 1.5, 0.002, col], [r * 1.5, 0.016, mul(col, 1.3)], [r, 0.018, col]], 20, CAT); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; b.addCylinder(Math.cos(a) * r * 1.26, 0, Math.sin(a) * r * 1.26, r * 0.1, 0.05, 'y', mul(STEEL, 1.4), METAL, 6); } });
}
