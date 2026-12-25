// Shapes of the hen. ayam_kit.js poses them. Every part is built round its own joint; units are metres (hen 0.42 tall).
// Reusable: lembar() = any open smooth sheet with correct normals, bulu() = one curved feather, buluBaris() = feathers laid like roof tiles on any surface.
import { mix, mul, rnd } from './parts.js';
import { kulit, sm, tabel, clamp } from './gorgara_bentuk.js';

const PI = Math.PI, TAU = PI * 2;
export const KRIM = [0.80, 0.66, 0.45], PUTIH = [0.84, 0.76, 0.62], KARAT = [0.44, 0.145, 0.045], TUA = [0.17, 0.052, 0.022], EMAS = [0.74, 0.43, 0.15];
export const MERAH = [0.70, 0.030, 0.026], ORANYE = [0.84, 0.36, 0.045], KAKI = [0.76, 0.36, 0.075], KELOPAK = [0.66, 0.36, 0.20];
const B = [0.82, 0, 0], DAGING = [0.42, 0, 0], TANDUK = [0.34, 0, 0], TERAWANG = [0.82, 0, 0.09]; // light shines through the wing a little, so its underside never goes grey
const sub = (a, b) => a.map((v, i) => v - b[i]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };

/** Open smooth sheet, nu x nv cells. f(u, v) -> { p, col, mat? }. Lit side = dv x du. Sides stay crisp because sheets never share corners. */
export function lembar(b, nu, nv, f, mat = B) {
  const S = nu + 2, R = nv + 2;
  b.addGlobe(0, 0, 0, 1, (la, lo, d) => {
    const i = Math.round(((lo + 180) / 360) * S), j = Math.round(((90 - la) / 180) * R);
    if (i < 1 || i > nu + 1 || j < 1 || j > nv + 1) return null;
    const o = f((i - 1) / nu, (j - 1) / nv); d[0] = o.p[0]; d[1] = o.p[1]; d[2] = o.p[2];
    return { col: o.col, mat: o.mat };
  }, S, R, mat);
}
const LIDAH = [[0, 0.34], [0.25, 0.78], [0.55, 1], [0.8, 0.97], [1, 0.62]], RUNCING = [[0, 0.5], [0.3, 1], [0.6, 0.78], [0.85, 0.36], [1, 0.04]];
/** One feather from p along dir, lit side `up`. cols = [root, middle, rim]. curl lifts (+) or tucks (-) the tip. */
export function bulu(b, p, dir, up, len, wid, cols, { curl = 0, cup = 0.22, runcing = false, nu = 4, nv = 5, shaft = 0.12, mat = B } = {}) {
  const Z = unit(dir), X = unit(cross(up, Z)), Y = cross(Z, X), T = runcing ? RUNCING : LIDAH;
  lembar(b, nu, nv, (u, v) => {
    const s = u * 2 - 1, w = tabel(T, v) * wid * 0.5, x = s * w, y = -cup * wid * s * s * (0.4 + 0.6 * v) + curl * len * v * v, z = len * (v - (runcing ? 0.08 : 0.30) * s * s * v * v);
    let c = mix(cols[0], cols[1], sm(0.05, 0.6, v)); c = mix(c, cols[2], Math.max(sm(0.70, 1, v), v > 0.3 ? sm(0.7, 1, Math.abs(s)) * 0.8 : 0));
    if (Math.abs(s) < 0.2) c = mul(c, 1 + shaft);
    return { p: [0, 1, 2].map((k) => p[k] + X[k] * x + Y[k] * y + Z[k] * z), col: c };
  }, mat);
}
/** Feathers in staggered rows on f(a, w) -> point. a = angle round, w = the way they point. kind(p, a, w, k) -> { len, wid, cols, lift, fall } or null. */
export function buluBaris(b, f, rows, kind) {
  rows.forEach(([w, n], r) => { for (let i = 0; i < n; i++) {
    const k = r * 97 + i, a = ((i + (r % 2) * 0.5 + (rnd(k) - 0.5) * 0.25) / n) * TAU - PI, p = f(a, w), e = 1e-3;
    const da = sub(f(a + e, w), f(a - e, w)), dw = sub(f(a, w + e), f(a, w - e)), N = unit(cross(dw, da)), o = kind(p, a, w, k); if (!o) continue;
    const q = unit(dw).map((v, j) => v + (j === 1 ? -(o.fall || 0) : 0)), d = q[0] * N[0] + q[1] * N[1] + q[2] * N[2], D = unit(q.map((v, j) => v - N[j] * d));
    bulu(b, p.map((v, j) => v - N[j] * 0.002), D.map((v, j) => v + N[j] * (o.lift ?? 0.16)), N, o.len * (0.9 + rnd(k, 3) * 0.2), o.wid, o.cols.map((c) => mul(c, 0.88 + rnd(k, 5) * 0.24)), o);
  } });
}

// ---- body: origin = its middle, chest +z ----
export const DADA = 0.126, BURIT = -0.138;
const L = [[BURIT, 0], [-0.125, 0.036], [-0.08, 0.074], [-0.01, 0.099], [0.05, 0.097], [0.092, 0.070], [0.115, 0.036], [DADA, 0]];
const A = [[BURIT, 0], [-0.125, 0.030], [-0.08, 0.052], [-0.01, 0.070], [0.05, 0.078], [0.092, 0.064], [0.115, 0.034], [DADA, 0]];
const D = [[BURIT, 0], [-0.125, 0.030], [-0.08, 0.066], [-0.01, 0.091], [0.05, 0.092], [0.092, 0.069], [0.115, 0.036], [DADA, 0]];
const poros = (z) => 0.040 * sm(-0.02, -0.135, z) + 0.012 * sm(0.03, 0.12, z);
export const PERUT = -0.094; // lowest feathers of the belly
export const badan = (a, z, k = 1) => { const c = -Math.cos(a); return [Math.sin(a) * tabel(L, z) * k, poros(z) + c * tabel(c > 0 ? A : D, z) * k, z]; };
const warna = (p, a) => { const back = (1 - Math.cos(a)) / 2, k = sm(0.42, 0.72, back + (rnd(p[0] * 91, p[2] * 57) - 0.5) * 0.16 - sm(0.02, 0.12, p[2]) * 0.14); return k; };
function tubuh(b) {
  kulit(b, 30, 22, (a, u) => { const z = BURIT + (DADA - BURIT) * (1 - Math.cos(PI * u)) / 2, p = badan(a, z, 0.97); return { p, col: mul(mix(KRIM, KARAT, warna(p, a)), 0.80) }; }, B);
  const rows = []; for (let i = 0; i < 16; i++) { const z = -0.120 + (i / 15) * 0.238; rows.push([-z, Math.max(9, Math.round(tabel(L, z) * 290))]); }
  buluBaris(b, (a, w) => badan(a, -w), rows, (p, a) => {
    const k = warna(p, a), dada = sm(0.03, 0.10, p[2]) * (1 - k);
    const c = mix(mix(KRIM, PUTIH, dada * 0.6), KARAT, k);
    return { len: 0.046 - 0.010 * dada, wid: 0.031 - 0.003 * dada, lift: 0.075, fall: 0.9 * sm(-0.03, 0.09, p[2]) * (1 - k), curl: 0.0, cup: 0.16, nv: 4, cols: [mul(c, 0.66), c, mix(k > 0.5 ? EMAS : mix(KRIM, EMAS, 0.55), k > 0.5 ? KRIM : KARAT, k > 0.5 ? 0.25 : 0.10)] };
  });
  // fluffy bloomers under the tail
  for (let i = 0; i < 26; i++) { const a = (rnd(i, 1) - 0.5) * 2.2, z = -0.055 - rnd(i, 2) * 0.062, p = badan(a, z); bulu(b, p, [Math.sin(a) * 0.5, -0.9, -0.55], [Math.sin(a), -0.35, -0.8], 0.036, 0.024, [mul(KRIM, 0.7), PUTIH, PUTIH], { nu: 2, nv: 3 }); }
}
/** Brooding skirt: hangs below the belly and drapes over whatever she sits on. */
function rok(b) {
  for (const [n, r, y, d, len, s] of [[26, 0.080, -0.058, -2.1, 0.112, 0], [25, 0.090, -0.036, -1.9, 0.102, 0.5], [24, 0.0935, 0.004, -1.75, 0.088, 0]]) for (let i = 0; i < n; i++) {
    const a = ((i + s) / n) * TAU, k = i + n * 40, x = Math.sin(a), z = Math.cos(a), back = sm(0.2, -0.9, z) * 0.45;
    const c = mix(mix(KRIM, PUTIH, rnd(k, 2) * 0.7), EMAS, back);
    bulu(b, [x * r, y, z * r * 1.18], [x, d * (0.92 + rnd(k) * 0.16), z], [x, 0.9, z], len * (0.9 + rnd(k, 4) * 0.22), 0.046, [mul(c, 0.55), c, mix(c, EMAS, 0.35)], { curl: -0.04 });
  }
}

// ---- neck: one hackle ring, +z points down to the body ----
function kalung(b) {
  kulit(b, 14, 8, (a, u) => { const w = (1 - Math.cos(PI * u)) / 2, r = 0.0325 * Math.sin(PI * Math.min(1, u)) ** 0.5; return { p: [Math.sin(a) * r, -Math.cos(a) * r, -0.030 + 0.066 * w], col: mul(mix(KRIM, EMAS, 0.35), 0.86) }; }, B);
  for (const [n, r, z, len, s] of [[17, 0.030, -0.004, 0.056, 0], [17, 0.032, -0.014, 0.050, 0.5]]) for (let i = 0; i < n; i++) {
    const a = ((i + s) / n) * TAU, x = Math.sin(a), y = Math.cos(a), k = i + s * 71, c = mix(PUTIH, KRIM, rnd(k, 8));
    bulu(b, [x * r, y * r, z], [x * 0.34, y * 0.34, 1], [x, y, 0], len * (0.88 + rnd(k) * 0.24), 0.0195, [mul(mix(KRIM, EMAS, 0.6), 0.74), c, mix(c, EMAS, 0.55)], { runcing: true, nu: 2, nv: 5, curl: -0.04, shaft: -0.22 });
  }
}

// ---- head: origin = middle of the skull, beak +z ----
export const MATA = [0.0262, 0.0065, 0.0225], RMATA = 0.0168;
const TK = [[-0.042, 0], [-0.034, 0.024], [-0.012, 0.039], [0.010, 0.0385], [0.028, 0.029], [0.040, 0.014], [0.044, 0]];
function kepala(b) {
  const f = (a, z, k = 1) => { const r = tabel(TK, z) * k, c = -Math.cos(a); return [Math.sin(a) * r * 0.94, c * r * (c > 0 ? 1.05 : 0.95), z]; };
  kulit(b, 30, 20, (a, u) => { const z = -0.042 + 0.086 * (1 - Math.cos(PI * u)) / 2, p = f(a, z); return { p, col: mix(PUTIH, KRIM, 0.35 + 0.4 * sm(0.03, -0.03, z)) }; }, B);
  buluBaris(b, (a, w) => f(a, -w), [[0.030, 9], [0.020, 14], [0.008, 17], [-0.004, 18], [-0.016, 16], [-0.026, 12]], (p, a) => (Math.abs(Math.abs(a) - 1.75) < 0.62 && p[2] > 0.001 ? null : { len: 0.021, wid: 0.0145, lift: 0.20, fall: 0.2, nu: 2, nv: 4, cols: [mul(KRIM, 0.75), mix(PUTIH, KRIM, 0.3), mix(KRIM, EMAS, 0.25)] }));
  // cheek patch: small warm ear feathers behind the eye
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) bulu(b, [s * 0.034, 0.010 - i * 0.0065, 0.002 - Math.abs(i - 2) * 0.001], [s * 0.25, -0.35 - i * 0.12, -1], [s, 0, 0.1], 0.022, 0.011, [KARAT, EMAS, KRIM], { nu: 2, nv: 4 });
}
const PB = [[0, 0.0165], [0.35, 0.0140], [0.7, 0.0085], [0.92, 0.0036], [1, 0]];
const paruhAtas = (b) => { kulit(b, 18, 16, (a, u) => { const w = u < 0.06 ? 0 : (u - 0.06) / 0.94, r = u === 0 ? 0 : tabel(PB, w), c = -Math.cos(a), z = 0.028 + 0.046 * w; return { p: [Math.sin(a) * r * 0.86, c * r * (c > 0 ? 0.95 : 0.16) - 0.0035 - 0.0115 * w * w, z], col: mix(mul(ORANYE, 1.0 + 0.1 * c), [0.80, 0.52, 0.17], sm(0.6, 1, w) * 0.6) }; }, TANDUK); for (const s of [-1, 1]) b.addSphere(s * 0.0062, 0.0030, 0.0440, 0.0011, 0.0011, 0.0022, mul(ORANYE, 0.25), TANDUK, 8, 6); };
const paruhBawah = (b) => { kulit(b, 16, 12, (a, u) => { const w = u < 0.08 ? 0 : (u - 0.08) / 0.92, r = u === 0 ? 0 : tabel(PB, w) * 0.86, c = -Math.cos(a); return { p: [Math.sin(a) * r * 0.86, c * r * (c > 0 ? 0.10 : 0.62), 0.036 * w - 0.0004], col: c > 0.25 && w < 0.85 ? [0.30, 0.030, 0.026] : mul(ORANYE, 0.86) }; }, TANDUK); b.addSphere(0, 0.0014, 0.011, 0.0036, 0.0016, 0.010, [0.62, 0.13, 0.12], DAGING, 12, 8); };
function jengger(b) { // comb: one fleshy blade with five rounded points
  const P = [[-0.030, 0.012, 0.0075], [-0.017, 0.020, 0.0078], [-0.002, 0.0245, 0.0078], [0.013, 0.0195, 0.0072], [0.0255, 0.0115, 0.0060]];
  kulit(b, 14, 64, (a, u) => {
    const z = -0.040 + 0.074 * (1 - Math.cos(PI * u)) / 2, tepi = Math.sqrt(Math.max(0, Math.sin(PI * u)));
    let h = 0.007; for (const [pz, ph, pw] of P) h = Math.max(h, 0.007 + ph * Math.max(0, 1 - Math.abs((z - pz) / pw) ** 2.2) ** 0.62);
    const c = -Math.cos(a), y = c > 0 ? c ** 0.8 * h * tepi : c * 0.014 * tepi, t = (0.0058 - 0.0024 * clamp(y / 0.025)) * tepi;
    return { p: [Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.75 * t + y * 0.10 * Math.sin(z * 90), y, z - 0.18 * Math.max(0, y)], col: mul(MERAH, 0.72 + 0.5 * clamp(y / 0.026)) };
  }, DAGING);
}
const pial = (b) => kulit(b, 14, 14, (a, u) => { const w = (1 - Math.cos(PI * u)) / 2, r = 0.0088 * Math.sin(PI * w ** 1.5) ** 0.7; return { p: [Math.sin(a) * r * 0.46, -0.031 * w - 0.0004, -Math.cos(a) * r], col: mul(MERAH, 0.72 + 0.42 * w) }; }, DAGING);
const bola = (b) => { // eyeball, looks along +z; rings follow the iris so its edge is sharp
  b.at([0, 0, 0], { rx: PI / 2 }, () => b.addGlobe(0, 0, 0, RMATA, (la) => { const g = 90 - la; return { col: g < 33 ? [0.012, 0.010, 0.010] : g < 50 ? [0.82, 0.36, 0.035] : g < 58 ? [0.40, 0.13, 0.015] : [0.80, 0.76, 0.68], mat: [g < 58 ? 0.12 : 0.22, 0, 0] }; }, 28, 26));
  b.addSphere(0.0050, 0.0074, 0.01435, 0.0031, 0.0033, 0.0014, [1, 1, 1], [0.2, 0, 1.3], 10, 8); b.addSphere(-0.0046, -0.0052, 0.0152, 0.0013, 0.0013, 0.0008, [1, 1, 1], [0.2, 0, 0.8], 8, 6);
};
const kelopak = (b) => b.at([0, 0, 0], { rx: PI / 2 }, () => { // half shell round the eye, its middle along +z
  const P = []; for (let i = 0; i <= 11; i++) { const g = (i / 11) * PI / 2, r = RMATA * 1.10; P.push([Math.cos(g) * r, Math.sin(g) * r, i < 2 ? mul(KELOPAK, 0.80) : KELOPAK]); }
  b.addLathe(0, 0, [[RMATA * 1.0, -0.0006, mul(KELOPAK, 0.6)], [RMATA * 1.10, 0, KELOPAK]], 28, DAGING); b.addLathe(0, 0, P, 28, [0.7, 0, 0]); });
function alis(b) { for (let i = 0; i < 6; i++) { const x = (i / 5 - 0.5) * 2; bulu(b, [x * 0.0125 - 0.004, 0.0012 - x * x * 0.002, 0.0125 - x * x * 0.004], [0.75 + x * 0.25, 0.42, -0.25], [0, 0.6, 0.8], 0.0170, 0.0072, [mul(KARAT, 0.8), KARAT, EMAS], { nu: 2, nv: 4, curl: 0.12 }); } }

// ---- wing: +z shoulder to wrist, +y outside, +x trailing edge ----
export const SAYAP = 0.118;
function bantal(b) {
  const T = [[0, 0.018], [0.02, 0.037], [0.055, 0.045], [0.09, 0.037], [0.112, 0.020], [SAYAP + 0.006, 0]];
  const f = (a, z, k = 1) => { const r = tabel(T, z) * k * (z < 0 ? Math.sqrt(Math.max(0, 1 - (z / 0.02) ** 2)) : 1), c = -Math.cos(a); return [Math.sin(a) * r + 0.004, c * (c > 0 ? 0.021 : 0.007) * (r / 0.045) - r * r * 1.2, z]; };
  kulit(b, 22, 16, (a, u) => { const z = -0.02 + (SAYAP + 0.026) * (1 - Math.cos(PI * u)) / 2, p = f(a, z, 0.95), k = -Math.cos(a) > 0 ? 0 : 0.8; return { p, col: mul(mix(mix(KARAT, EMAS, 0.45), KRIM, k), 0.95) }; }, B);
  for (let r = 0; r < 8; r++) { const z = -0.008 + r * 0.0155, n = r < 1 || r > 6 ? 5 : 7; for (let i = 0; i < n; i++) {
    const q = (i + (r % 2) * 0.5 + 0.25) / n, a = PI - 1.35 + q * 2.7, p = f(-a, z), k = r * 31 + i, x = Math.sin(-a);
    const c = mix(mix(KARAT, EMAS, 0.18 * rnd(k)), TUA, r > 5 ? 0.35 : 0), rim = r > 4 ? PUTIH : mix(EMAS, KRIM, 0.5);
    bulu(b, p, [x * 0.35, 0.10, 1], [x * 0.7, 1, -0.1], 0.036 + r * 0.0015, 0.0205, [mul(c, 0.5), c, rim].map((v) => mul(v, 0.86 + rnd(k, 2) * 0.28)), { curl: -0.05 });
  } }
  for (let r = 0; r < 5; r++) for (let i = 0; i < 6; i++) { const q = (i + (r % 2) * 0.5) / 5.5, a = -1.2 + q * 2.4, z = 0.004 + r * 0.021, k = r * 13 + i + 400, p = f(a, z); bulu(b, p, [Math.sin(a) * 0.3, -0.08, 1], [0, -1, 0], 0.040, 0.023, [mul(KRIM, 0.6), KRIM, PUTIH].map((v) => mul(v, 0.9 + rnd(k) * 0.2)), { nu: 2, nv: 4, mat: TERAWANG }); } // downy lining
}
const garis = (len, wid, c, tip) => (b) => { // long quill feather with a pale tip and a solid shaft
  const f = (u, v) => { const s = u * 2 - 1, w = tabel([[0, 0.25], [0.2, 0.72], [0.6, 1], [0.86, 0.92], [0.96, 0.60], [1, 0.12]], v) * wid * 0.5, x = s * w * (s > 0 ? 1.12 : 0.88), bar = sm(0.72, 0.80, v) * (1 - sm(0.86, 0.90, v)); let q = mix(mul(c, 0.7), c, v); q = mix(q, tip, sm(0.88, 0.95, v)); q = mix(q, TUA, bar * 0.75); if (Math.abs(s) > 0.9) q = mix(q, EMAS, 0.35 * sm(0.2, 0.5, v)); return { p: [x, -0.20 * wid * s * s - 0.07 * len * v * v, len * v - 0.16 * wid * s * s * v], col: q }; };
  lembar(b, 4, 11, f); lembar(b, 4, 8, (u, v) => { const o = f(1 - u, v); o.p[1] -= 0.0006; o.col = mix(o.col, KRIM, 0.72); return o; }, TERAWANG); // the underside needs its own normals
  b.addTube([[0, 0.0002, -0.006], [0, 0.0010 - 0.018 * len, len * 0.5], [0, 0.0004 - 0.057 * len, len * 0.9]], [0.0016, 0.0011, 0.0003], KRIM, [0.5, 0, 0], 5);
};

// ---- legs ----
export const PAHA = 0.066, TULANG = 0.092;
function paha(b) { // drumstick along +z
  const f = (a, z, k = 1) => { const r = tabel([[-0.03, 0], [-0.022, 0.026], [0.008, 0.041], [0.035, 0.030], [0.060, 0.0145], [PAHA + 0.004, 0]], z) * k; return [Math.sin(a) * r * 0.86, -Math.cos(a) * r, z]; };
  kulit(b, 18, 14, (a, u) => ({ p: f(a, -0.03 + 0.10 * (1 - Math.cos(PI * u)) / 2, 0.95), col: mul(KRIM, 0.7) }), B);
  buluBaris(b, (a, w) => f(a, w), [[-0.012, 11], [0.004, 13], [0.018, 12], [0.031, 10], [0.043, 9]], () => ({ len: 0.031, wid: 0.021, lift: 0.14, nu: 2, nv: 4, cols: [mul(KRIM, 0.6), KRIM, mix(PUTIH, EMAS, 0.2)] }));
}
function betis(b) { // scaly shank along +z, front of the leg = +y
  kulit(b, 14, 44, (a, u) => { const w = (1 - Math.cos(PI * u)) / 2, z = -0.009 + (TULANG + 0.017) * w, r0 = 0.0088 - 0.0022 * Math.sin(PI * clamp(z / TULANG)), t = Math.sqrt(Math.max(0, Math.sin(PI * u))) ** 0.6, g = ((z / 0.0082) % 1 + 1) % 1, dep = -Math.cos(a) > 0.1 ? 1 : 0.25, r = r0 * t * (1 + 0.13 * dep * (g - 0.35)); return { p: [Math.sin(a) * r * 0.88, -Math.cos(a) * r, z], col: mul(KAKI, 0.62 + 0.55 * g * dep + (dep < 1 ? 0.2 : 0)) }; }, [0.5, 0, 0]);
}
function cakar(b) { // foot: joint at the origin, 0.012 above the ground, toes +z
  const jari = (ang, len, r) => { const x = Math.sin(ang), z = Math.cos(ang), n = 10, P = [], R = [], K = []; for (let i = 0; i <= n; i++) { const w = i / n, lif = w < 0.12 ? 0.003 * (1 - w / 0.12) : 0; P.push([x * len * w, -0.0125 + r * (1 - w * 0.35) + lif + 0.0028 * Math.sin(PI * w), z * len * w]); R.push(r * (1 - w * 0.35) * (1 + (i % 2 ? 0.14 : -0.05))); K.push(mul(KAKI, i % 2 ? 1.08 : 0.72)); } b.addTube(P, R, K, [0.5, 0, 0], 9);
    const e = P[n]; b.addSphere(...e, r * 0.72, r * 0.68, r * 0.72, KAKI, [0.5, 0, 0], 9, 7); b.addTube([e, [e[0] + x * 0.007, e[1] + 0.0012, e[2] + z * 0.007], [e[0] + x * 0.0135, -0.0112, e[2] + z * 0.0135]], [r * 0.58, r * 0.42, 0.0004], [[0.30, 0.20, 0.11], [0.22, 0.14, 0.08], [0.10, 0.06, 0.035]], [0.3, 0, 0], 7); };
  b.addSphere(0, -0.001, 0, 0.0088, 0.0092, 0.0092, KAKI, [0.5, 0, 0], 14, 10);
  jari(0, 0.048, 0.0056); jari(0.62, 0.041, 0.0051); jari(-0.62, 0.041, 0.0051); jari(PI, 0.022, 0.0045);
}

export const BENTUK_AYAM = {
  ay_badan: tubuh, ay_rok: rok, ay_kalung: kalung, ay_kepala: kepala, ay_paruhAtas: paruhAtas, ay_paruhBawah: paruhBawah, ay_jengger: jengger, ay_pial: pial, ay_bola: bola, ay_kelopak: kelopak, ay_alis: alis,
  ay_sayap: bantal, ay_buluSayap: garis(0.112, 0.030, KARAT, PUTIH), ay_buluEkor: garis(0.150, 0.038, mix(TUA, KARAT, 0.45), KRIM), ay_buluTutup: garis(0.090, 0.034, KARAT, EMAS), ay_paha: paha, ay_betis: betis, ay_cakar: cakar,
};
