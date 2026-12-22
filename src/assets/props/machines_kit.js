// Shared building kit for the construction machines (machines_dig.js, machines_truck.js, machines_crane.js).
// A machine = parts (one mesh each) + susun(pose) that says where every part goes. Moving draw and static prop both read that ONE list.
import { mat4 } from '../../engine/math.js';
import { xform } from './life.js';
import { mul, rnd } from './parts.js';

export const KUNING = [0.72, 0.42, 0.05], BAJA = [0.30, 0.33, 0.36], GELAP = [0.055, 0.06, 0.068], KARET = [0.032, 0.032, 0.036], KROM = [0.68, 0.71, 0.75], LUMPUR = [0.15, 0.098, 0.06];
export const CAT = [0.38, 0.08, 0], BESI = [0.5, 0.45, 0], KROM_M = [0.16, 0.85, 0], KARET_M = [0.88, 0, 0], KACA = [0.075, 0.11, 0.14], KACA_M = [0.1, 0.35, 0], TANAH_M = [0.95, 0, 0, 'tanah'];
export const PUTIH = [0.95, 0.88, 0.70], ORANYE = [0.9, 0.36, 0.05], MERAH = [0.45, 0.03, 0.02];
export const lerp = (a, b, t) => a + (b - a) * t, jepit = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

// ---------- assembling ----------
/** chain = [[pos, { rx, ry, rz, s }], ...] from the machine's base outward. */
export const matriks = (base, chain) => chain.reduce((m, [p, o]) => mat4.multiply(m, xform(p, o || {})), base);
export const titik = (m, [x, y, z] = [0, 0, 0]) => [0, 1, 2].map((k) => m[k] * x + m[4 + k] * y + m[8 + k] * z + m[12 + k]);
const tanam = (b, chain, fn, i = 0) => (i === chain.length ? fn() : b.at(chain[i][0], chain[i][1] || {}, () => tanam(b, chain, fn, i + 1)));

/** parts = { mesh_name: (b, options) => ... }, susun(pose) = [[mesh_name, chain, drawOptions?], ...]. Entries with drawOptions.glow are skipped in the static prop. */
export function mesin(parts, susun, diam, hasil = () => undefined) {
  return {
    /** Static prop builder for props/index.js: the same parts, baked in a good pose. */
    prop: (b, o = {}) => { for (const [n, chain, d] of susun(diam)) if (!d?.glow) tanam(b, chain, () => parts[n](b, o)); },
    meshes: Object.fromEntries(Object.entries(parts).map(([n, fn]) => [n, (b) => fn(b, {})])),
    draw(d, mesh, base, pose = {}) {
      for (const [n, chain, o] of susun(pose)) d(mesh[n], matriks(base, chain), o);
      return hasil(base, pose);
    },
    susun,
  };
}

// ---------- shapes ----------
const area2 = (p) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0);
function telinga(p) { // ear clipping; p counter-clockwise
  const id = p.map((_, i) => i), out = [], cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  let guard = p.length * p.length;
  while (id.length > 3 && guard-- > 0) for (let i = 0; i < id.length; i++) {
    const [ia, ib, ic] = [id[(i + id.length - 1) % id.length], id[i], id[(i + 1) % id.length]], [a, b, c] = [p[ia], p[ib], p[ic]];
    if (cr(a, b, c) <= 1e-12) { if (Math.abs(cr(a, b, c)) <= 1e-12) { id.splice(i, 1); break; } continue; }
    if (id.some((k) => k !== ia && k !== ib && k !== ic && cr(a, b, p[k]) >= 0 && cr(b, c, p[k]) >= 0 && cr(c, a, p[k]) >= 0)) continue;
    out.push([ia, ib, ic]); id.splice(i, 1); break;
  }
  if (id.length === 3) out.push(id);
  return out;
}
/** Plate or block with any side profile: pts = [[x, y], ...] in the XY plane, thickness w around z. Edges are chamfered by bv. */
export function prisma(b, raw, z, w, col, mat = CAT, bv = 0.012) {
  const pts = raw.filter((p, i) => { const q = raw[(i + 1) % raw.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-5; });
  const p = area2(pts) < 0 ? [...pts].reverse() : pts, n = p.length, h = w / 2; bv = Math.min(bv, h * 0.8);
  const en = p.map((a, i) => { const c = p[(i + 1) % n], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; return [(c[1] - a[1]) / l, -(c[0] - a[0]) / l]; });
  const q = p.map((a, i) => { const e = en[(i + n - 1) % n], f = en[i], k = bv / Math.max(0.35, 1 + e[0] * f[0] + e[1] * f[1]); return [a[0] - (e[0] + f[0]) * k, a[1] - (e[1] + f[1]) * k]; });
  const tri = telinga(q), light = col.map((v) => Math.min(1, v * 1.14)), S = Math.SQRT1_2;
  for (const s of [-1, 1]) for (const t of tri) { const v = t.map((i) => [q[i][0], q[i][1], z + s * h]); b.addTri(...v, col, mat, [v[0][0], v[0][1], z - s]); }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, N = en[i];
    b.addQuad([...p[i], z - h + bv], [...p[j], z - h + bv], [...p[j], z + h - bv], [...p[i], z + h - bv], [N[0], N[1], 0], col, mat);
    if (bv > 0) for (const s of [-1, 1]) b.addQuad([...p[i], z + s * (h - bv)], [...p[j], z + s * (h - bv)], [...q[j], z + s * h], [...q[i], z + s * h], [N[0] * S, N[1] * S, s * S], light, mat);
  }
}
/** Same, but the outline is seen from above ([x, z]) and it stands from y0 to y1. */
export const lempeng = (b, pts, y0, y1, col, mat, bv) => b.at([0, (y0 + y1) / 2, 0], { rx: -Math.PI / 2 }, () => prisma(b, pts.map(([x, z]) => [x, -z]), 0, y1 - y0, col, mat, bv));
/** Outline of a bent strip: open line pts, moved d to its left on the other side. */
export function pita(pts, d) {
  const n = pts.length, off = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], c = pts[Math.min(n - 1, i + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; return [p[0] - ((c[1] - a[1]) / l) * d, p[1] + ((c[0] - a[0]) / l) * d]; });
  return [...pts, ...off.reverse()];
}
export const busur = (cx, cy, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n); return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
/** Lathe around the z axis; profile [[radius, z, col?, mat?], ...]. s = -1 mirrors it. */
export const putar = (b, x, y, z, prof, col, mat = BESI, segs = 24, s = 1) => b.at([x, y, z], { rx: (s * Math.PI) / 2 }, () => b.addLathe(0, 0, prof.map(([r, t, c, m]) => [r, t, c || col, m || mat]), segs, mat));
/** Closed drum or pin along z, centred, with a chamfer. */
export const pin = (b, x, y, z, r, len, col = BAJA, mat = BESI, segs = 14) => { const h = len / 2, c = Math.min(r * 0.25, 0.015); putar(b, x, y, z, [[0, -h], [r - c, -h], [r, -h + c], [r, h - c], [r - c, h], [0, h]], col, mat, segs); };
export const silX = (b, x, y, z, r, len, col = BAJA, mat = BESI, segs = 14) => b.at([x, y, z], { ry: Math.PI / 2 }, () => pin(b, 0, 0, 0, r, len, col, mat, segs));
/** Bolt head on a face that looks along +z (use hadap for other sides). */
export const baut = (b, x, y, z, r = 0.014, col = BAJA) => b.addCylinder(x, y, z, r, 0.022, 'z', col, BESI, 6);
export const hadap = (b, pos, side, fn) => b.at(pos, { ry: { 'z+': 0, 'z-': Math.PI, 'x+': Math.PI / 2, 'x-': -Math.PI / 2 }[side] }, fn);
/** Hose or pipe through a few points, rounded. */
export function selang(b, pts, r = 0.018, col = KARET, mat = [0.55, 0.1, 0], segs = 7, sub = 4) {
  const P = (i) => pts[jepit(i, 0, pts.length - 1)], out = [];
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < sub; k++) { const t = k / sub, [a, c, d, e] = [P(i - 1), P(i), P(i + 1), P(i + 2)]; out.push([0, 1, 2].map((j) => 0.5 * (2 * c[j] + (d[j] - a[j]) * t + (2 * a[j] - 5 * c[j] + 4 * d[j] - e[j]) * t * t + (3 * c[j] - a[j] - 3 * d[j] + e[j]) * t ** 3))); }
  out.push(pts[pts.length - 1]);
  b.addTube(out, r, col, mat, segs);
}
export const rel = (b, pts, r = 0.017, col = GELAP) => b.addTube(pts, r, col, [0.4, 0.3, 0], 7);

// ---------- details ----------
/** Louvres on a face looking along +z. */
export function kisi(b, x, y, z, w, h, n, col = GELAP) {
  b.addBox(x, y, z + 0.004, w, h, 0.008, [0.012, 0.013, 0.015], [0.9, 0, 0]);
  for (let i = 0; i < n; i++) b.at([x, y - h / 2 + ((i + 0.5) / n) * h, z + 0.016], { rx: 0.6 }, () => b.addBox(0, 0, 0, w * 0.97, (h / n) * 0.72, 0.008, col, [0.45, 0.2, 0]));
  for (const s of [-1, 1]) { b.addBevelBox(x + s * (w / 2 + 0.012), y, z + 0.012, 0.024, h + 0.048, 0.03, mul(col, 1.5), CAT, 0.006); b.addBevelBox(x, y + s * (h / 2 + 0.012), z + 0.012, w, 0.024, 0.03, mul(col, 1.5), CAT, 0.006); }
}
/** Lamp looking along +z. */
export function lampu(b, x, y, z, r, col = PUTIH, glow = 1.1) {
  putar(b, x, y, z, [[0, -r * 0.9], [r * 0.8, -r * 0.8], [r * 1.18, 0], [r * 1.18, r * 0.25], [r, r * 0.25]], GELAP, CAT, 14);
  putar(b, x, y, z, [[r, r * 0.16], [r * 0.6, r * 0.3], [0, r * 0.36]], col, [0.2, 0, glow], 14);
}
/** Dried mud on a face looking along +z: a flat, ragged splash that runs down a little, with loose specks. Darker in the middle. */
export function noda(b, x, y, z, r, seed = 1, col = LUMPUR) {
  const n = 14, fan = (cx, cy, q, sd, m) => {
    const P = (i) => { const a = (i / m) * Math.PI * 2, k = q * (0.72 + 0.16 * Math.sin(a * 2 + sd * 2.1) + 0.12 * Math.sin(a * 3 + sd) + 0.16 * (rnd(i % m, sd) - 0.5)); return [cx + Math.cos(a) * k * 1.5, cy + Math.sin(a) * k * (Math.sin(a) < 0 ? 1.0 : 0.6), z]; };
    const c = mul(col, 0.95 + 0.35 * rnd(sd, 5)); for (let i = 0; i < m; i++) b.addTri([cx, cy, z + 0.002], P(i + 1), P(i), [mul(c, 0.85), c, c], TANAH_M, [cx, cy, z - 1]);
  };
  fan(x, y, r, seed, n);
  for (let i = 0; i < 3; i++) { const a = rnd(i, seed + 6) * 6.283; fan(x + Math.cos(a) * r * (1.5 + rnd(i, seed)), y + Math.sin(a) * r * 1.1, r * (0.1 + 0.14 * rnd(i, seed + 2)), seed + i * 7, 6); }
}
/** Clod of earth, lying on y. */
export const gumpal = (b, x, y, z, r, seed = 1, col = LUMPUR) => b.addRock(x, y + r * 0.25, z, r * 1.25, r * 0.6, r, mul(col, 1.25), seed, 7, 4);
/** Diagonal warning stripes on a face looking along +z. */
export function belang(b, x, y, z, w, h, n, c1 = KUNING, c2 = GELAP) {
  b.addBox(x, y, z, w, h, 0.012, c1, CAT);
  const d = w / n, X = (v) => jepit(v, x - w / 2, x + w / 2);
  for (let i = 0; i < n; i++) { const a = x - w / 2 + i * d; b.addQuad([X(a), y - h / 2, z + 0.008], [X(a + d * 0.5), y - h / 2, z + 0.008], [X(a + d), y + h / 2, z + 0.008], [X(a + d * 0.5), y + h / 2, z + 0.008], [0, 0, 1], c2, CAT); }
}
/** Irregular heap of loose earth: base lx x lz on y = 0, peak about h, plus clods. No two sides alike. */
export function gundukan(b, lx, lz, h, seed = 1, col = [0.21, 0.12, 0.065], nx = 16, nz = 12) {
  const S = (u, v) => { // smooth hill: two peaks, soft waves
    const e = Math.max(0, 1 - Math.abs(u) ** 2.4) * Math.max(0, 1 - Math.abs(v) ** 2.6), p = 1 - 0.55 * Math.hypot(u - 0.18, v + 0.1, 0.12), q = 0.72 - 0.75 * Math.hypot(u + 0.5, v - 0.25, 0.1), m = 0.5 * (p + q + Math.hypot(p - q, 0.12));
    return h * e ** 0.6 * (Math.max(m, 0.25) + 0.05 * Math.sin(u * 9 + seed) * Math.sin(v * 7 + seed * 2) + 0.045 * Math.sin(u * 13 + v * 10 + seed));
  };
  const H = (i, j) => { const y = S((i / nx) * 2 - 1, (j / nz) * 2 - 1); return y + 0.1 * Math.min(h, y * 1.5) * (rnd(i, j + seed) - 0.5); };
  const P = (i, j) => [(i / nx - 0.5) * lx + (rnd(i, j * 3 + seed) - 0.5) * lx * 0.012, H(i, j), (j / nz - 0.5) * lz + (rnd(j, i * 5 + seed) - 0.5) * lz * 0.02];
  // the light follows the hill, with only a little of each crumb's own tilt: loose earth, not cut stone
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const u = ((i + 0.5) / nx) * 2 - 1, v = ((j + 0.5) / nz) * 2 - 1, d = 0.06, g = [-(S(u + d, v) - S(u - d, v)) / (d * lx), 1, -(S(u, v + d) - S(u, v - d)) / (d * lz)], k = rnd(i * 31 + j, seed), l = [g[0] + (k - 0.5) * 0.35, 1, g[2] + (rnd(j * 17 + i, seed) - 0.5) * 0.35], L = Math.hypot(...l);
    b.addQuad(P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), l.map((n) => n / L), mul(col, 0.62 + 0.4 * jepit(S(u, v) / h) + 0.28 * k), TANAH_M);
  }
  for (let k = 0; k < 14; k++) { const i = 1 + Math.floor(rnd(k, seed + 7) * (nx - 1)), j = 1 + Math.floor(rnd(k, seed + 8) * (nz - 1)), p = P(i, j), r = Math.min(lx, lz) * (0.018 + 0.04 * rnd(k, seed + 9) ** 2); b.at([p[0], p[1] - r * 0.1, p[2]], { ry: k * 1.7, rz: rnd(k, 3) - 0.5 }, () => b.addRock(0, 0, 0, r * (1.1 + rnd(k, 5) * 0.7), r * 0.7, r, mul(col, 1.0 + 0.5 * rnd(k, seed)), seed + k, 7, 4)); }
}

// ---------- hydraulics ----------
/** Barrel (origin = fixed pin, runs to +x) and chrome rod (origin = other pin, runs to +x back into the barrel). */
export function tabung(b, len, r, col = KUNING, pinW = 0.12) {
  pin(b, 0, 0, 0, r * 1.15, pinW * 0.8, GELAP); pin(b, 0, 0, 0, r * 0.5, pinW * 1.35, KROM, KROM_M, 10);
  b.at([0, 0, 0], { rz: -Math.PI / 2 }, () => b.addLathe(0, 0, [[0, r * 0.7, GELAP], [r * 0.92, r * 0.7, GELAP], [r * 0.92, r * 1.3, col], [r, r * 1.5, col], [r, len - r * 1.5, col], [r * 1.2, len - r * 1.5, GELAP], [r * 1.2, len - r * 0.2, GELAP], [r * 0.75, len, GELAP], [0, len, GELAP]], 16, CAT));
  for (const x of [r * 2.2, len - r * 2]) b.addBevelBox(x, r * 1.1, 0, r * 0.9, r * 0.5, r * 0.8, GELAP, BESI, 0.006);
  b.addTube([[r * 2.2, r * 1.4, 0], [len * 0.4, r * 1.55, 0], [len - r * 2, r * 1.4, 0]], r * 0.2, BAJA, BESI, 6);
}
export function batang(b, len, r, pinW = 0.12) {
  pin(b, 0, 0, 0, r * 1.75, pinW * 0.8, GELAP); pin(b, 0, 0, 0, r * 0.8, pinW * 1.35, KROM, KROM_M, 10);
  b.at([0, 0, 0], { rz: -Math.PI / 2 }, () => b.addLathe(0, 0, [[r * 1.3, r * 1.2, GELAP, BESI], [r * 1.3, r * 2.4, GELAP, BESI], [r, r * 2.4, KROM], [r, len, KROM]], 14, KROM_M));
}
/** Two chain ends for a cylinder between pins A and B ([x, y] in the plane of `chain`). Real length never leaves [barrel, barrel + rod]. */
export const silinder = (chain, tab, bat, A, B, z = 0) => { const a = Math.atan2(B[1] - A[1], B[0] - A[0]); return [[tab, [...chain, [[...A, z], { rz: a }]]], [bat, [...chain, [[...B, z], { rz: a + Math.PI }]]]]; };

// ---------- wheels ----------
/** Truck wheel around the z axis, outer face to +z (s = 1) or -z. polos = inner twin without rim details. */
export function roda(b, z, { r = 0.48, w = 0.3, s = 1, polos = false, velg = [0.55, 0.56, 0.58], seed = 1 } = {}) {
  const h = w / 2, K = KARET, D = mul(KARET, 1.7);
  putar(b, 0, 0, z, [[r * 0.6, -h, K], [r * 0.88, -h, D], [r * 0.9, -h + 0.012, K], [r * 0.965, -h + 0.045, K], [r * 0.965, h - 0.045, K], [r * 0.9, h - 0.012, D], [r * 0.88, h, K], [r * 0.72, h + 0.006, D], [r * 0.7, h + 0.004, K], [r * 0.6, h, K],
    ...(polos ? [[0, h, GELAP]] : [[r * 0.6, h - 0.005, velg, CAT], [r * 0.55, h, velg, CAT], [r * 0.52, h - 0.09, mul(velg, 0.55), CAT], [r * 0.34, h - 0.11, velg, CAT], [r * 0.27, h - 0.04, velg, CAT], [r * 0.18, h - 0.035, GELAP, CAT], [r * 0.17, h + 0.03, GELAP, CAT], [r * 0.1, h + 0.045, GELAP, CAT], [0, h + 0.045]])], K, KARET_M, 28, s);
  const n = 20;
  for (let i = 0; i < n; i++) for (const k of [-1, 1]) { const a = ((i + (k > 0 ? 0.5 : 0)) / n) * Math.PI * 2; b.at([Math.cos(a) * r * 0.972, Math.sin(a) * r * 0.972, z + k * w * 0.25], { rz: a, rx: 0 }, () => b.addBox(0, 0, 0, r * 0.07, r * 0.2, w * 0.47, mul(rnd(i, seed + k) > 0.72 ? LUMPUR : K, 1.15), KARET_M)); }
  if (polos) return;
  const F = (fn) => b.at([0, 0, z], { ry: s > 0 ? 0 : Math.PI }, fn);
  F(() => { for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, c = Math.cos(a), d = Math.sin(a); baut(b, c * r * 0.225, d * r * 0.225, h - 0.028, 0.016, KROM); b.addCylinder(Math.cos(a + 0.39) * r * 0.43, Math.sin(a + 0.39) * r * 0.43, h - 0.1, r * 0.055, 0.012, 'z', [0.012, 0.012, 0.014], KARET_M, 9); } });
}

// ---------- truck cab ----------
/** Cab-over truck cab. Origin = rear bottom centre, runs to +x (length L), arch = [x, y, r] of the front wheel in cab coordinates. */
export function kabin(b, { L = 1.3, w = 1.95, belt = 0.92, top = 1.62, arch, col = KUNING, trim = GELAP, seed = 1 }) {
  const z1 = w / 2, [ax, ay, ar] = arch, a0 = Math.asin(jepit((0 - ay) / ar, -1, 1));
  // lower body with a real wheel arch, dark sill, door cut lines
  prisma(b, [[0, 0], ...busur(ax, ay, ar, Math.PI - a0, a0, 14), [L, 0], [L, belt - 0.05], [L - 0.04, belt], [0, belt]], 0, w, col, CAT, 0.03);
  for (const s of [-1, 1]) prisma(b, pita(busur(ax, ay, ar + 0.005, Math.PI - a0, a0, 14), -0.05), s * (z1 + 0.01), 0.09, GELAP, KARET_M, 0.01);
  // glass core, then pillars and roof around it: the windows sit IN the body
  const sx = L - 0.05, tx = L - 0.24;
  prisma(b, [[0.04, belt - 0.02], [sx - 0.02, belt - 0.02], [tx - 0.02, top], [0.04, top]], 0, w - 0.09, KACA, KACA_M, 0.02);
  for (const s of [-1, 1]) {
    const Z = s * (z1 - 0.03);
    prisma(b, [[0, belt], [0.34, belt], [0.3, top], [0, top]], Z, 0.06, col, CAT);
    prisma(b, [[sx - 0.1, belt], [sx, belt], [tx, top], [tx - 0.09, top]], Z, 0.06, col, CAT);
    prisma(b, [[0.3, belt - 0.01], [sx, belt - 0.01], [sx - 0.01, belt + 0.035], [0.3, belt + 0.035]], Z, 0.075, GELAP, CAT, 0.008);
    hadap(b, [0, 0, s * z1], s > 0 ? 'z+' : 'z-', () => {
      const X = (x) => x * s, line = (x0, y0, x1, y1) => b.addBox(X((x0 + x1) / 2), (y0 + y1) / 2, 0.001, Math.abs(x1 - x0) + 0.012, Math.abs(y1 - y0) + 0.012, 0.006, mul(col, 0.22), CAT);
      line(0.3, 0.45, 0.3, belt); line(L - 0.12, Math.max(0.42, ay + ar), L - 0.12, belt); // door gaps
      b.addBevelBox(X(0.44), belt - 0.14, 0.018, 0.17, 0.04, 0.035, GELAP, CAT, 0.01); // handle
      b.addBox(X(L * 0.55), belt - 0.27, 0.004, L * 0.56, 0.055, 0.008, trim, CAT); // stripe
      for (let i = 0; i < 2; i++) b.at([X(0.62 + i * 0.16), belt + (top - belt) * 0.5, -0.037], { rz: s * -0.5 }, () => b.addBox(0, 0, 0, i ? 0.03 : 0.07, (top - belt) * 0.8, 0.006, [0.3, 0.4, 0.46], [0.2, 0.2, 0])); // reflections
      for (const y of [-0.05, 0.13]) b.addBevelBox(X(L - 0.15), y, 0.02, 0.24, 0.045, 0.1, BAJA, BESI, 0.01); // steps
      rel(b, [[X(0.23), belt + 0.02, 0.0], [X(0.23), belt + 0.04, 0.06], [X(0.23), top - 0.12, 0.06], [X(0.23), top - 0.1, 0.0]], 0.013, KROM);
      noda(b, X(0.2), 0.47, 0.006, 0.09, seed + s); noda(b, X(L - 0.17), 0.3, 0.006, 0.1, seed + 5 + s);
    });
    // mirror on a bow
    rel(b, [[sx - 0.12, top - 0.08, s * (z1 - 0.02)], [sx + 0.05, top - 0.1, s * (z1 + 0.1)], [sx + 0.06, belt + 0.2, s * (z1 + 0.1)], [sx - 0.04, belt + 0.12, s * (z1 - 0.02)]], 0.013);
    b.addBevelBox(sx + 0.07, (belt + top) / 2 + 0.05, s * (z1 + 0.1), 0.05, 0.3, 0.14, GELAP, CAT, 0.015); b.addBox(sx + 0.043, (belt + top) / 2 + 0.05, s * (z1 + 0.1), 0.004, 0.25, 0.11, [0.5, 0.56, 0.6], KROM_M);
  }
  // roof with visor, beacon, air horns
  prisma(b, [[-0.02, top], [tx + 0.03, top], [tx + 0.17, top - 0.05], [tx + 0.19, top - 0.02], [tx + 0.02, top + 0.09], [0.08, top + 0.11], [-0.02, top + 0.06]], 0, w + 0.02, col, CAT, 0.025);
  b.addLathe(0.42, 0, [[0.09, top + 0.09, GELAP, CAT], [0.09, top + 0.125, GELAP, CAT], [0.062, top + 0.125, ORANYE], [0.056, top + 0.21, ORANYE], [0.03, top + 0.235, ORANYE], [0, top + 0.24, ORANYE]], 16, [0.25, 0, 0.7]);
  for (const s of [-1, 1]) silX(b, 0.62, top + 0.13, s * 0.45, 0.022, 0.32, KROM, KROM_M, 10);
  // front: windscreen reflections, wipers, grille, bumper, lights
  const lean = Math.atan2(sx - tx, top - belt), ym = (belt + top) / 2;
  hadap(b, [L, 0, 0], 'x+', () => {
    b.at([0, ym, -(sx - tx) / 2 - 0.05], { rx: -lean }, () => {
      for (let i = 0; i < 2; i++) b.at([-0.42 + i * 0.2, 0, 0.015], { rz: -0.45 }, () => b.addBox(0, 0, 0, i ? 0.04 : 0.1, 0.56, 0.005, [0.3, 0.4, 0.46], [0.2, 0.2, 0]));
      b.addBox(0, 0, 0.012, 0.03, top - belt, 0.02, GELAP, CAT);
      for (const s of [-0.2, 0.45]) b.at([s, -0.26, 0.03], { rz: 1.0 }, () => { b.addBox(0.16, 0, 0, 0.34, 0.014, 0.014, GELAP, CAT); b.addBox(0.24, 0.02, -0.006, 0.3, 0.012, 0.016, KARET, KARET_M); });
    });
    kisi(b, 0, belt - 0.34, 0, w * 0.52, 0.3, 6);
    b.addBevelBox(0, belt - 0.115, 0.012, w * 0.6, 0.07, 0.03, trim, CAT, 0.01);
    b.addBevelBox(0, 0.1, 0.05, w + 0.06, 0.24, 0.16, GELAP, CAT, 0.035); belang(b, 0, 0.1, 0.133, w * 0.5, 0.1, 9);
    for (const s of [-1, 1]) {
      b.addBevelBox(s * w * 0.38, belt - 0.4, 0.015, 0.34, 0.24, 0.05, GELAP, CAT, 0.015);
      lampu(b, s * w * 0.35, belt - 0.4, 0.04, 0.075); lampu(b, s * w * 0.44, belt - 0.4, 0.04, 0.04, ORANYE, 0.6); lampu(b, s * w * 0.38, 0.1, 0.13, 0.04, PUTIH, 0.5);
      b.addBevelBox(s * 0.55, -0.01, 0.12, 0.05, 0.05, 0.06, MERAH, CAT, 0.01);
    }
    b.addBevelBox(0, 0.23, 0.045, 0.42, 0.1, 0.02, [0.02, 0.02, 0.022], CAT, 0.006); for (let i = 0; i < 6; i++) b.addBox(-0.15 + i * 0.06, 0.23, 0.058, 0.03, 0.05, 0.006, [0.6, 0.6, 0.58], CAT);
    noda(b, w * 0.28, 0.32, 0.008, 0.1, seed + 11); noda(b, -w * 0.36, 0.33, 0.01, 0.08, seed + 12);
  });
  // back wall ribs
  prisma(b, [[-0.01, belt - 0.02], [0.05, belt - 0.02], [0.05, top], [-0.01, top]], 0, w - 0.08, col, CAT, 0.01);
  hadap(b, [-0.012, (belt + top) / 2 + 0.02, 0], 'x-', () => { b.addBevelBox(0, 0, 0, w * 0.56, (top - belt) * 0.66, 0.04, GELAP, CAT, 0.015); b.addBox(0, 0, 0.018, w * 0.5, (top - belt) * 0.54, 0.008, KACA, KACA_M); });
  hadap(b, [0, 0, 0], 'x-', () => { for (let i = -2; i <= 2; i++) b.addBevelBox(i * w * 0.18, belt * 0.55, 0.01, 0.05, belt * 0.8, 0.03, mul(col, 0.85), CAT, 0.01); });
}

/** Ladder frame with cross members, axles and springs, tanks, exhaust and rear lights. x0 = rear end, x1 = front end. */
export function sasis(b, { x0, x1, y = 0.72, axles, r = 0.48, seed = 1, tank = 0, knalpot = null, sepatbor = [], col = GELAP }) {
  for (const s of [-1, 1]) { b.addBevelBox((x0 + x1) / 2, y, s * 0.36, x1 - x0, 0.18, 0.07, col, CAT, 0.012); for (let x = x0 + 0.2; x < x1 - 0.1; x += 0.3) hadap(b, [x, y, s * 0.396], s > 0 ? 'z+' : 'z-', () => baut(b, 0, 0.04 * (Math.round(x * 10) % 2 ? 1 : -1), 0, 0.013)); }
  for (let x = x0 + 0.05; x < x1; x += 0.62) b.addBevelBox(x, y, 0, 0.09, 0.12, 0.66, mul(col, 0.9), CAT, 0.012);
  for (const x of axles) {
    pin(b, x, r, 0, 0.065, 1.55, col); b.addSphere(x, r, 0, 0.18, 0.17, 0.16, mul(col, 1.3), CAT, 14, 9); // axle and differential
    for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) b.addTube([[x - 0.42 + i * 0.06, y - 0.08 - i * 0.022, s * 0.47], [x, r + 0.1 - i * 0.024, s * 0.47], [x + 0.42 - i * 0.06, y - 0.08 - i * 0.022, s * 0.47]], 0.016, mul(BAJA, 0.6), BESI, 6); }
  }
  silX(b, (axles[0] + axles[axles.length - 1]) / 2, r + 0.06, 0, 0.045, Math.abs(axles[0] - axles[axles.length - 1]), BAJA);
  for (const [x, rr] of sepatbor) for (const s of [-1, 1]) { prisma(b, pita(busur(x, r, rr, Math.PI * 0.92, Math.PI * 0.08, 14), 0.02), s * 0.75, 0.58, GELAP, KARET_M, 0.006); }
  for (const s of [-1, 1]) { // rear: mud flaps, lights, tow bar
    b.addBevelBox(x0 + 0.04, r - 0.05, s * 0.74, 0.02, 0.5, 0.52, KARET, KARET_M, 0.006); b.addBevelBox(x0 + 0.045, y - 0.05, s * 0.72, 0.03, 0.1, 0.5, col, CAT, 0.008);
    hadap(b, [x0, y, s * 0.74], 'x-', () => { b.addBevelBox(0, 0, 0.01, 0.4, 0.12, 0.05, GELAP, CAT, 0.012); lampu(b, -0.12, 0, 0.03, 0.04, MERAH, 0.7); lampu(b, 0, 0, 0.03, 0.04, ORANYE, 0.4); lampu(b, 0.12, 0, 0.03, 0.04, PUTIH, 0.25); });
    hadap(b, [x0 + 0.025, r - 0.12, s * 0.74], 'x-', () => noda(b, 0.04, 0, 0.006, 0.13, seed + s));
  }
  if (tank !== null) { // fuel tank with straps and cap on +z, battery box and air bottles on -z
    b.at([tank, y - 0.12, 0.7], {}, () => { silX(b, 0, 0, 0, 0.21, 0.72, [0.5, 0.52, 0.55], [0.3, 0.6, 0], 22); for (const x of [-0.22, 0.22]) { silX(b, x, 0, 0, 0.218, 0.045, GELAP, CAT, 22); b.addBevelBox(x, 0.14, -0.2, 0.05, 0.1, 0.3, GELAP, CAT, 0.01); } b.addCylinder(0.05, 0.215, 0.03, 0.045, 0.05, 'y', GELAP, BESI, 12); });
    b.addBevelBox(tank + 0.18, y - 0.13, -0.68, 0.38, 0.34, 0.42, GELAP, CAT, 0.02); hadap(b, [tank + 0.18, y - 0.13, -0.892], 'z-', () => { kisi(b, 0, 0, 0, 0.28, 0.2, 4); });
    for (const k of [0, 1]) silX(b, tank - 0.24, y - 0.03 - k * 0.2, -0.68, 0.085, 0.4, mul(BAJA, 0.8), CAT, 14);
  }
  if (knalpot) { const [x, z, h] = knalpot; b.addLathe(x, z, [[0.05, y - 0.1, BAJA], [0.05, y + 0.2, BAJA], [0.09, y + 0.24, GELAP], [0.09, h - 0.35, GELAP], [0.045, h - 0.3, KROM, KROM_M], [0.045, h - 0.05, KROM, KROM_M]], 16, BESI); rel(b, [[x, h - 0.08, z], [x - 0.02, h, z], [x - 0.12, h + 0.06, z]], 0.043, KROM); for (let i = 0; i < 6; i++) b.addBox(x, y + 0.4 + i * 0.12, z + Math.sign(z) * 0.092, 0.1, 0.03, 0.01, [0.01, 0.01, 0.012], KARET_M); }
}
/** Both wheels of one axle, centre at the origin. Spin with rz = -roll. */
export const gandar = (b, { r = 0.48, w = 0.28, z = 0.86, ganda = false, velg, seed = 1 } = {}) => { for (const s of [-1, 1]) { roda(b, s * z, { r, w, s, velg, seed: seed + s }); if (ganda) roda(b, s * (z - w - 0.03), { r, w: w * 0.95, s, polos: true, seed: seed + 9 + s }); } };

/** Open operator cab (excavator, crane): frame, seat, levers, console. Origin = rear bottom centre, runs to +x. Real openings: you can look inside. */
export function kabinOperator(b, { L = 0.86, w = 0.64, h = 1.2, col = KUNING, trim = GELAP, seed = 1 }) {
  const z1 = w / 2, P = 0.05, fx = L, tx = L - 0.17, belt = 0.42;
  prisma(b, [[0, 0], [fx - 0.06, 0], [fx, 0.06], [fx, 0.09], [0, 0.09]], 0, w, trim, CAT, 0.012); // floor
  for (const s of [-1, 1]) {
    const Z = s * (z1 - P / 2);
    prisma(b, [[0, 0.08], [0.075, 0.08], [0.075, h], [0, h]], Z, P, col, CAT);
    prisma(b, [[fx - 0.06, 0.08], [fx, 0.08], [fx, belt], [tx, h], [tx - 0.055, h], [fx - 0.06, belt]], Z, P, col, CAT);
    prisma(b, [[0.4, 0.08], [0.45, 0.08], [0.45, h], [0.4, h]], Z, P * 0.8, col, CAT, 0.008); // door post
    prisma(b, [[0.06, 0.08], [fx - 0.05, 0.08], [fx - 0.05, 0.2], [0.46, 0.2], [0.4, belt], [0.06, belt]], Z, P * 0.7, col, CAT, 0.008);
    prisma(b, [[0.06, h - 0.07], [tx, h - 0.07], [tx, h], [0.06, h]], Z, P, col, CAT, 0.008);
    hadap(b, [0, 0, s * z1], s > 0 ? 'z+' : 'z-', () => { b.addBevelBox(s * 0.36, belt - 0.02, 0.012, 0.09, 0.035, 0.03, GELAP, CAT, 0.008); rel(b, [[s * 0.5, 0.3, -0.01], [s * 0.5, 0.32, 0.045], [s * 0.5, 0.78, 0.045], [s * 0.5, 0.8, -0.01]], 0.012);
      for (const [x, ww, hh] of (s > 0 ? [[0.23, 0.04, 0.42], [0.285, 0.014, 0.4], [0.62, 0.014, 0.44]] : [[0.62, 0.03, 0.46]])) b.at([s * x, 0.76, -0.022], { rz: s * -0.42 }, () => b.addBox(0, 0, 0, ww, hh, 0.004, [0.42, 0.52, 0.58], [0.15, 0.1, 0])); // glass seen as streaks of sky
      noda(b, s * 0.25, 0.15, 0.004, 0.07, seed + s); });
  }
  prisma(b, [[0, 0.08], [0.05, 0.08], [0.05, 0.62], [0, 0.62]], 0, w - 0.06, col, CAT); // back wall below its window
  prisma(b, [[-0.03, h - 0.02], [tx + 0.08, h - 0.03], [tx + 0.1, h], [tx, h + 0.06], [0.06, h + 0.075], [-0.03, h + 0.04]], 0, w + 0.05, col, CAT, 0.02); // roof
  b.addBevelBox(0.32, h + 0.08, 0, 0.34, 0.03, 0.38, trim, CAT, 0.01);
  hadap(b, [fx, 0, 0], 'x+', () => { b.addBox(0, 0.13, -0.02, w - 0.08, 0.08, 0.03, col, CAT); b.addBox(0, belt, -0.02, w - 0.06, 0.03, 0.04, GELAP, CAT); for (const x of [-0.13, -0.07]) b.at([x, 0.72, -0.075], { rx: -0.215, rz: -0.4 }, () => b.addBox(0, 0, 0, x < -0.1 ? 0.05 : 0.018, 0.42, 0.004, [0.42, 0.52, 0.58], [0.15, 0.1, 0])); b.at([0.02, 0.5, 0.0], { rz: 0.9 }, () => b.addBox(0.16, 0, 0, 0.32, 0.012, 0.012, GELAP, CAT)); });
  // inside: seat on a pedestal, headrest, armrests with joysticks, pedals and travel levers, monitor
  const J = [0.09, 0.10, 0.12], JM = [0.9, 0, 0];
  b.addBevelBox(0.3, 0.17, 0, 0.26, 0.16, 0.26, GELAP, CAT, 0.02); b.addBevelBox(0.32, 0.3, 0, 0.34, 0.1, 0.34, J, JM, 0.03);
  b.at([0.15, 0.32, 0], { rz: 0.14 }, () => { b.addBevelBox(0, 0.22, 0, 0.1, 0.42, 0.32, J, JM, 0.035); b.addBevelBox(0.02, 0.24, 0, 0.09, 0.26, 0.14, ORANYE.map((v) => v * 0.45), JM, 0.02); b.addBevelBox(0, 0.52, 0, 0.08, 0.14, 0.2, J, JM, 0.03); });
  for (const s of [-1, 1]) { b.addBevelBox(0.36, 0.42, s * 0.215, 0.32, 0.06, 0.075, GELAP, CAT, 0.015); rel(b, [[0.48, 0.44, s * 0.215], [0.5, 0.53, s * 0.21]], 0.012); b.addBevelBox(0.503, 0.56, s * 0.21, 0.04, 0.08, 0.04, KARET, KARET_M, 0.012); rel(b, [[0.68, 0.08, s * 0.06], [0.66, 0.36, s * 0.06], [0.62, 0.4, s * 0.06]], 0.011, BAJA); b.addBevelBox(0.72, 0.105, s * 0.08, 0.13, 0.02, 0.07, KARET, KARET_M, 0.005); }
  rel(b, [[0.74, 0.08, -0.2], [0.73, 0.5, -0.2]], 0.014); b.at([0.72, 0.58, -0.19], { ry: 0.5 }, () => { b.addBevelBox(0, 0, 0, 0.04, 0.15, 0.2, GELAP, CAT, 0.01); b.addBox(-0.022, 0, 0, 0.004, 0.11, 0.16, [0.2, 0.5, 0.45], [0.3, 0, 0.6]); });
  for (const s of [-1, 1]) hadap(b, [tx + 0.09, h + 0.035, s * w * 0.32], 'x+', () => lampu(b, 0, 0, 0.02, 0.042));
}
/** Faint additive glass sheen for the open cab (moving version only). */
export function kacaOperator(b, { L = 0.86, w = 0.64, h = 1.2 } = {}) {
  const c = [0.55, 0.75, 0.9], G = [1, 0, 1], z = w / 2 - 0.02;
  for (const s of [-1, 1]) b.addQuad([0.05, 0.3, s * z], [L - 0.05, 0.3, s * z], [L - 0.2, h - 0.05, s * z], [0.05, h - 0.05, s * z], [0, 0, s], c, G);
  b.addQuad([L - 0.02, 0.42, -z], [L - 0.02, 0.42, z], [L - 0.18, h - 0.05, z], [L - 0.18, h - 0.05, -z], [0.98, 0.199, 0], c, G);
}
