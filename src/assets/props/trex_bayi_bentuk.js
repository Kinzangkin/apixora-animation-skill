// Shapes of the T-Rex hatchling: a dark smooth skin with thousands of short down tufts on top. trex_bayi_kit.js poses them.
// Every limb runs along +z from its joint: +y = back, -y = belly. Metres. bulu() is the tool to reuse: down on any kulit() surface.
import { mix, mul, rnd } from './parts.js';
import { noise } from './laut_kit.js';
import { clamp, kulit, sm, tabel } from './gorgara_bentuk.js';

const PI = Math.PI;
export const PASIR = [0.66, 0.42, 0.19], KARAT = [0.44, 0.165, 0.055], UMBER = [0.095, 0.042, 0.024], KRIM = [0.78, 0.62, 0.40], KULIT = [0.40, 0.19, 0.09], MERAH = [0.72, 0.17, 0.20], MULUT = [0.36, 0.055, 0.065], GIGI = [0.80, 0.77, 0.66], CAKAR = [0.07, 0.05, 0.04];
const SISIK = [0.62, 0, 0, 'polos'], BULU = [0.95, 0, 0, 'polos'], BASAH = [0.25, 0, 0, 'polos'];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); }, sub = (a, b) => a.map((v, i) => v - b[i]), add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k);
const belakang = (a) => (1 - Math.cos(a)) / 2, pow = (v, e) => Math.sign(v) * Math.abs(v) ** e;

const RAPAT = 1.2, HALUS = 0.60; // density and fineness of the down
/** Down colour. back 0 (belly) .. 1 (spine), s = distance along the animal in metres: stripes follow it. */
export function warna(p, back, s, seed = 0) {
  const n = noise(p[0] * 14 + 5, p[1] * 14 + seed, p[2] * 14 + 3), w = s + 0.012 * Math.sin(p[0] * 60 + seed) + (n - 0.5) * 0.018, g = 0.5 + 0.5 * Math.cos((w / 0.062) * PI * 2);
  let c = mix(KRIM, PASIR, sm(0.16, 0.42, back + (n - 0.5) * 0.12)); c = mix(c, KARAT, sm(0.50, 0.88, back + (n - 0.5) * 0.22) * 0.85);
  return mix(c, UMBER, sm(0.52, 0.80, g) * sm(0.46, 0.70, back + (n - 0.5) * 0.10) * 0.92);
}
/**
 * Down on a surface. f(a, z) -> [x, y, z]; col(p, back, z) -> colour; opsi: z0 z1 (range), n (tufts), len, wid, lift 0 flat .. 1 upright, keep(p, back, z) -> 0..1 length factor, flow = direction the down lies in.
 */
export function bulu(b, f, col, { z0, z1, n, len = 0.030, wid = 0.013, lift = 0.5, keep = () => 1, flow = [0, -0.15, -1], seed = 1 }) {
  const e = 0.004, rMax = Math.max(...Array.from({ length: 24 }, (_, i) => Math.hypot(...f(PI / 2, z0 + ((z1 - z0) * (i + 0.5)) / 24).slice(0, 2))));
  n = Math.round(n * RAPAT); wid *= HALUS;
  for (let i = 0, k = 0; i < n && k < n * 6; k++) {
    const z = z0 + (z1 - z0) * rnd(k, seed), a = ((k * 2.39996 + rnd(k, seed + 1) * 0.6) % (PI * 2)) - PI, q = f(PI / 2, z); if (Math.hypot(q[0], q[1]) < rMax * rnd(k, seed + 2) * 0.96) continue;
    i++;
    const p = f(a, z), back = belakang(a), K = keep(p, back, z); if (K < 0.05) continue;
    let N = unit(cross(sub(f(a + 0.02, z), f(a - 0.02, z)), sub(f(a, Math.min(z1, z + e)), f(a, Math.max(z0, z - e))))); if (N[0] * Math.sin(a) - N[1] * Math.cos(a) < -0.2) N = N.map((v) => -v);
    const j = [rnd(k, seed + 3) - 0.5, rnd(k, seed + 4) - 0.5, rnd(k, seed + 5) - 0.5], fl = add(flow, j, 1.1), t = unit(add(fl, N, -(fl[0] * N[0] + fl[1] * N[1] + fl[2] * N[2]))), L = len * K * (0.7 + rnd(k, seed + 6) * 0.65), up = lift * (0.75 + rnd(k, seed + 7) * 0.5);
    const d = unit(add(t.map((v) => v * (1 - up * 0.55)), N, up)), s = unit(cross(d, N)), w = wid * (0.7 + rnd(k, seed + 8) * 0.6) * Math.min(1, 0.5 + K / 2), o = add(p, N, -0.004), m = add(o, d, L * 0.5), tip = add(add(o, d, L), t, L * 0.22), nn = unit(add(N, d, 0.25));
    const c = mul(col(p, back, z), 0.90 + rnd(k, seed + 9) * 0.24), r = mul(c, 0.80);
    b.addQuad(add(o, s, -w * 0.7), add(o, s, w * 0.7), add(m, s, w), add(m, s, -w), nn, r, BULU);
    b.addQuad(add(m, s, -w), add(m, s, w), add(tip, s, w * 0.12), add(tip, s, -w * 0.12), nn, c, BULU);
  }
}
/** Skin under the down: same surface, darker. */
const dasar = (b, f, col, z0, z1, segs, rings, mat = BULU, gelap = 0.62) => kulit(b, segs, rings, (a, u) => { const z = z0 + (z1 - z0) * (1 - Math.cos(PI * u)) / 2, p = f(a, z); return { p, col: mul(col(p, belakang(a), z), gelap) }; }, mat);
/** Tapered capsule as a surface function. */
const kapsul = (L, r0, r1, bulge = 0) => (a, z) => { const q = clamp(z / L); let r = r0 + (r1 - r0) * q + bulge * Math.sin(PI * q); if (z < 0) r *= Math.sqrt(Math.max(0, 1 - (z / r0) ** 2)); else if (z > L) r *= Math.sqrt(Math.max(0, 1 - ((z - L) / r1) ** 2)); return [Math.sin(a) * r, -Math.cos(a) * r, z]; };
function ruasBulu(b, L, r0, r1, { n, col, bulge = 0, segs = 16, rings = 10, ...o }) { const f = kapsul(L, r0, r1, bulge); dasar(b, f, col, -r0, L + r1, segs, rings); bulu(b, f, col, { z0: -r0 * 0.8, z1: L + r1 * 0.8, n, ...o }); }
const kerucut = (b, p, q, r, col, mat = [0.3, 0, 0, 'polos'], segs = 7) => b.addTube([p, p.map((v, i) => v + (q[i] - v) * 0.55), q], [r, r * 0.72, r * 0.08], [mul(col, 0.8), col, col], mat, segs);

// ---- torso: hips at the origin, chest towards +z ----
const BL = [[-0.135, 0], [-0.11, 0.058], [-0.03, 0.108], [0.05, 0.116], [0.13, 0.092], [0.18, 0.062], [0.205, 0]], BA = [[-0.135, 0], [-0.11, 0.05], [-0.03, 0.082], [0.06, 0.088], [0.14, 0.078], [0.18, 0.056], [0.205, 0]], BB = [[-0.135, 0], [-0.11, 0.055], [-0.03, 0.112], [0.05, 0.122], [0.13, 0.088], [0.18, 0.055], [0.205, 0]];
const badan = (a, z) => { const c = -Math.cos(a); return [Math.sin(a) * tabel(BL, z), c * tabel(c > 0 ? BA : BB, z), z]; };
const cBadan = (p, back, z) => warna(p, back, z);

// ---- head: jaw joint at the origin, snout +z, tip at z = 0.215 ----
export const UJUNG = [0, 0.022, 0.215];
const KL = [[-0.115, 0], [-0.09, 0.064], [-0.03, 0.106], [0.03, 0.108], [0.08, 0.084], [0.125, 0.070], [0.175, 0.064], [0.203, 0.044], [0.215, 0]], KA = [[-0.115, 0], [-0.09, 0.055], [-0.03, 0.104], [0.025, 0.104], [0.07, 0.074], [0.11, 0.052], [0.165, 0.046], [0.200, 0.030], [0.215, 0]];
const tengah = (z) => 0.022 - 0.0 * z, bibir = (z) => -0.022 + 0.016 * (1 - sm(0.02, 0.10, z)) - 0.007 * Math.sin(clamp((z - 0.05) / 0.15) * PI); // overbite curve of a T-Rex, corner turned up
function kepalaF(a, z) {
  const w = tabel(KL, z), c = -Math.cos(a), ujung = sm(0.215, 0.190, z), moncong = sm(0.01, 0.06, z), s = pow(Math.sin(a), 1 - 0.28 * moncong), y0 = tengah(z);
  const bawah = (y0 - bibir(z)) * ujung * moncong + (1 - moncong) * 0.078 * sm(-0.115, -0.05, z);
  return [s * w, c > 0 ? y0 + pow(c, 1 - 0.25 * moncong) * tabel(KA, z) : y0 - pow(-c, 1 - 0.45 * moncong) * bawah, z];
}
export const MATA = { p: [0.074, 0.062, 0.058], d: [0.80, 0.10, 0.62], r: 0.046 };
const jarakMata = (p) => Math.hypot(Math.abs(p[0]) - 0.088, p[1] - 0.064, p[2] - 0.070);
const cKepala = (p, back, z) => {
  const t = noise(p[0] * 90, p[1] * 90, p[2] * 90), k = sm(0.052, 0.105, z);
  let c = warna(p, back * 0.86 + 0.10, z * 0.9 + 0.012, 2); if (p[1] < 0.02 && z < 0.09) c = mix(c, KRIM, 0.65 * sm(0.02, -0.03, p[1]));
  const kulitnya = mul(mix(mix(KULIT, PASIR, sm(0.03, -0.012, p[1]) * 0.75), UMBER, sm(0.045, 0.066, p[1] - (z - 0.1) * 0.0) * 0.30), 0.82 + 0.40 * t);
  return mix(c, kulitnya, k);
};
function kepala(b) {
  kulit(b, 40, 40, (a, u) => { const z = -0.115 + 0.33 * (1 - Math.cos(PI * u)) / 2, p = kepalaF(a, z), c = -Math.cos(a), dalam = z > 0.035 && z < 0.186 && c < -0.80;
    return { p, col: dalam ? mix(MULUT, MERAH, 0.35) : mul(cKepala(p, belakang(a), z), z < 0.075 ? 0.70 : 1), mat: dalam ? BASAH : z > 0.09 ? SISIK : BULU }; });
  const keep = (p, back, z) => sm(0.105, 0.045, z) * sm(0.036, 0.054, jarakMata(p)) * (z > 0.035 && back < 0.35 ? 0 : 1) * (1 + 0.9 * sm(0.92, 1, back) * sm(0.05, 0.0, z));
  bulu(b, kepalaF, cKepala, { z0: -0.110, z1: 0.10, n: 1500, len: 0.026, wid: 0.0095, lift: 0.42, keep, seed: 11 });
  // a small cowlick on the crown
  for (let i = 0; i < 16; i++) { const x = (rnd(i, 1) - 0.5) * 0.030, z = 0.012 - rnd(i, 2) * 0.062, L = 0.034 + rnd(i, 3) * 0.026, p = [x, 0.118 - z * z * 2, z], q = [x * 1.6 + (rnd(i, 4) - 0.5) * 0.03, p[1] + L, z - L * (0.25 + rnd(i, 5) * 0.6)]; b.addTube([p, [(p[0] + q[0]) / 2, p[1] + L * 0.6, (p[2] + q[2]) / 2 + 0.006], q], [0.0050, 0.0040, 0.0006], [UMBER, mix(UMBER, KARAT, rnd(i, 6)), KARAT], BULU, 5); }
  for (const s of [-1, 1]) {
    b.addSphere(s * 0.026, 0.055, 0.196, 0.0105, 0.0085, 0.010, mul(KULIT, 1.1), SISIK, 12, 8); b.addSphere(s * 0.0285, 0.0565, 0.2035, 0.0052, 0.0042, 0.0045, [0.02, 0.01, 0.01], [0.5, 0, 0], 10, 6);
    for (let i = 0; i < 7; i++) { const z = 0.080 + i * 0.0165, w = tabel(KL, z) * 0.93, l = 0.0085 + (i % 2) * 0.0025 + (i === 4 ? 0.0045 : 0); kerucut(b, [s * w, bibir(z) + 0.004, z], [s * w * 0.97, bibir(z) - l, z - 0.002], 0.0046, GIGI); }
    kerucut(b, [s * 0.020, bibir(0.2) + 0.006, 0.201], [s * 0.019, bibir(0.2) - 0.006, 0.201], 0.0048, GIGI);
    for (let i = 0; i < 9; i++) { const z = 0.095 + rnd(i, s + 20) * 0.085, y = 0.030 + rnd(i, s + 21) * 0.030, x = tabel(KL, z) * 0.93; b.addSphere(s * x, y, z, 0.0045, 0.006, 0.0065, mix(KULIT, UMBER, 0.2 + rnd(i, 22) * 0.4), SISIK, 8, 6); }
  }
}
/** Lower jaw, drawn with RAHANG (in head space) at its origin. */
export const RAHANG = [0, -0.012, 0.010];
function rahang(b) {
  kulit(b, 32, 26, (a, u) => { const z = -0.018 + 0.207 * (1 - Math.cos(PI * u)) / 2, Z = z + RAHANG[2], c = -Math.cos(a), e = Math.sqrt(sm(0.190, 0.160, z)) * sm(-0.019, 0.012, z), w = tabel(KL, Math.max(0.02, Z)) * 0.90 * e, y = bibir(Z) - RAHANG[1] - 0.004;
    const p = [pow(Math.sin(a), 0.75) * w, c > 0 ? y - 0.010 * sm(0.3, 0.8, c) * sm(0.02, 0.05, z) : y + pow(c, 0.8) * 0.036 * (1 - 0.35 * sm(0.05, 0.18, z)) * e, z];
    return c > 0.15 ? { p, col: mix(MULUT, MERAH, sm(0.3, 0.8, c) * 0.7), mat: BASAH } : { p, col: mul(mix(PASIR, KULIT, sm(-0.55, -0.05, c) * 0.55 + 0.1), 0.85 + 0.3 * noise(p[0] * 90, p[1] * 90, p[2] * 90)), mat: SISIK }; });
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const z = 0.082 + i * 0.021, w = tabel(KL, z + RAHANG[2]) * 0.80, y = bibir(z + RAHANG[2]) - RAHANG[1] - 0.006; kerucut(b, [s * w, y, z], [s * w * 0.98, y + 0.011, z], 0.0042, GIGI, undefined, 6); }
}
/** Eye ball, radius 1, looking +z: very big pupil, amber rim, wet highlights. */
function bola(b) {
  b.addSphere(0, 0, 0, 1, 1, 1, [0.80, 0.76, 0.66], [0.10, 0, 0.08, 'polos'], 26, 18);
  const lensa = (k, a, n, col, mat) => b.at([0, 0, 0], { rx: PI / 2 }, () => b.addLathe(0, 0, Array.from({ length: n + 1 }, (_, i) => { const r = a * (1 - i / n); return [Math.sin(r) * k, Math.cos(r) * k, col(r)]; }), 40, mat));
  lensa(1.006, 1.13, 4, () => [0.06, 0.028, 0.012], [0.10, 0, 0, 'polos']);
  lensa(1.014, 1.05, 14, (r) => mix([0.95, 0.52, 0.08], [0.46, 0.15, 0.02], sm(0.70, 1.04, r)), [0.10, 0, 0.12, 'polos']);
  lensa(1.024, 0.74, 6, () => [0.010, 0.008, 0.010], [0.08, 0, 0, 'polos']);
}
/** Highlights stay put while the eye rolls. */
const kilau = (b) => { b.addSphere(-0.26, 0.42, 0.90, 0.21, 0.21, 0.13, [1, 1, 1], [0.1, 0, 1.0], 14, 9); b.addSphere(0.30, -0.26, 0.96, 0.095, 0.095, 0.07, [1, 1, 1], [0.1, 0, 0.7], 10, 6); };
const kelopak = (dir) => (b) => b.addGlobe(0, 0, 0, 1.10, (la, lo, d) => (la * dir < -3 ? null : { h: la * dir < 5 ? 0.04 : 0, col: mul(la * dir < 5 ? UMBER : dir > 0 ? mix(KARAT, UMBER, 0.25) : mix(PASIR, KARAT, 0.4), 0.85 + 0.35 * noise(d[0] * 5, d[1] * 5, d[2] * 5)) }), 26, 14, SISIK);

// ---- limbs ----
export const PAHA = 0.125, BETIS = 0.112, EKOR_N = 6, EKOR_L = 0.078, LEHER_N = 3, LEHER_L = 0.055;
export const ekorR = (i) => 0.072 * (1 - i / (EKOR_N + 0.9)) ** 0.95 + 0.006, leherR = (i) => 0.070 + 0.003 * i;
const scal = (p) => mul(KULIT, 0.75 + 0.5 * noise(p[0] * 80, p[1] * 80, p[2] * 80));
/** Foot: ankle at the origin, sole at y = -0.07. Far too big for him. */
function kaki(b) {
  const jari = (o, ry, L, r) => b.at(o, { ry }, () => { kulit(b, 14, 14, (a, u) => { const z = -r + (L + 2 * r) * (1 - Math.cos(PI * u)) / 2, q = clamp(z / L), k = (z < 0 ? Math.sqrt(Math.max(0, 1 - (z / r) ** 2)) : z > L ? Math.sqrt(Math.max(0, 1 - ((z - L) / r) ** 2)) : 1) * (1 + 0.13 * Math.cos(q * PI * 4)), c = -Math.cos(a), p = [Math.sin(a) * r * k, c * r * (c < 0 ? 0.72 : 1) * k, z]; return { p, col: mul(c < -0.4 ? mix(KULIT, PASIR, 0.5) : scal([p[0] + o[0], p[1], p[2]]), 0.88 + 0.16 * Math.cos(q * PI * 4)), mat: SISIK }; }); kerucut(b, [0, -0.001, L + r * 0.55], [0, -r * 0.55, L + r * 0.55 + 0.026], r * 0.52, CAKAR); });
  b.addTube([[0, 0.004, 0], [0, -0.022, 0.014], [0, -0.046, 0.036]], [0.031, 0.030, 0.034], [scal([0, 0, 0]), KULIT, KULIT], SISIK, 14);
  b.addSphere(0, -0.047, 0.038, 0.040, 0.0225, 0.038, KULIT, SISIK, 16, 10);
  for (const [x, ry, L] of [[-0.024, -0.46, 0.062], [0, 0, 0.082], [0.024, 0.46, 0.062]]) jari([x, -0.054, 0.045], ry, L, 0.0215);
  jari([0, -0.045, 0.012], PI, 0.018, 0.012);
  bulu(b, kapsul(0.03, 0.033, 0.030), (p, k) => mix(PASIR, KARAT, 0.5 * k), { z0: -0.02, z1: 0.03, n: 90, len: 0.022, wid: 0.009, lift: 0.4, flow: [0, -1, 0.3], seed: 41 });
}
/** Stubby arm with two fingers: shoulder at the origin, hand along +z, bending down. */
function lengan(b) {
  const siku = [0.010, -0.034, 0.020], tangan = [0.004, -0.040, 0.062];
  b.addTube([[0, 0.004, -0.012], [0.006, -0.018, 0.006], siku, [0.008, -0.040, 0.040], tangan], [0.024, 0.023, 0.019, 0.016, 0.0145], [KARAT, PASIR, PASIR, KULIT, KULIT], SISIK, 12);
  b.addSphere(...tangan, 0.0155, 0.0135, 0.0155, KULIT, SISIK, 12, 8);
  for (const s of [-1, 1]) { const u = [tangan[0] + s * 0.0125, -0.050, 0.086]; b.addTube([[tangan[0] + s * 0.006, -0.040, 0.066], [u[0], -0.041, 0.077], u], [0.0088, 0.0078, 0.0062], KULIT, SISIK, 8); kerucut(b, u, [u[0] + s * 0.002, -0.066, 0.091], 0.0058, CAKAR); }
  bulu(b, (a, z) => { const p = kapsul(0.034, 0.023, 0.019)(a, z); return [p[0] + 0.006, p[1] - 0.008 - z * 0.75, p[2]]; }, (p, k) => mix(PASIR, KARAT, sm(0.3, 0.9, k)), { z0: -0.018, z1: 0.040, n: 110, len: 0.019, wid: 0.008, lift: 0.4, flow: [0, -0.6, 0.6], seed: 51 });
}

export const BENTUK_BAYI = {
  tb_badan: (b) => { dasar(b, badan, cBadan, -0.135, 0.205, 32, 28); bulu(b, badan, cBadan, { z0: -0.13, z1: 0.20, n: 1900, len: 0.034, wid: 0.0125, lift: 0.46, seed: 3 }); },
  tb_kepala: kepala, tb_rahang: rahang, tb_mata: bola, tb_kilau: kilau, tb_kelopakA: kelopak(1), tb_kelopakB: kelopak(-1),
  tb_alis: (b) => ruasBulu(b, 0.042, 0.0085, 0.0065, { n: 46, col: () => mix(UMBER, KARAT, 0.25), segs: 10, rings: 8, len: 0.011, wid: 0.006, lift: 0.25, flow: [0, 0.3, -1], seed: 61 }),
  tb_paha: (b) => ruasBulu(b, PAHA, 0.070, 0.040, { n: 620, bulge: 0.004, segs: 20, rings: 14, col: (p, k, z) => warna([p[0], p[1], p[2] + 3], 0.30 + 0.55 * clamp(0.5 + p[0] * 0 + (k - 0.5) * 0.9), z * 0.9), len: 0.030, wid: 0.012, lift: 0.45, flow: [0, -0.1, 1], seed: 71 }),
  tb_betis: (b) => ruasBulu(b, BETIS, 0.041, 0.027, { n: 260, segs: 14, rings: 10, col: (p, k) => mix(PASIR, KARAT, 0.25 + 0.4 * k), len: 0.024, wid: 0.0105, lift: 0.42, flow: [0, 0, 1], seed: 81 }),
  tb_kaki: kaki, tb_lengan: lengan,
  ...Object.fromEntries(Array.from({ length: LEHER_N }, (_, i) => [`tb_leher${i}`, (b) => ruasBulu(b, LEHER_L, leherR(i), leherR(i + 1), { n: 330, segs: 22, rings: 12, col: (p, k, z) => warna(p, k, 0.21 + i * LEHER_L + z), len: 0.031, wid: 0.0118, lift: 0.46, seed: 91 + i * 10 })])),
  ...Object.fromEntries(Array.from({ length: EKOR_N }, (_, i) => [`tb_ekor${i}`, (b) => ruasBulu(b, EKOR_L, ekorR(i), ekorR(i + 1), { n: 330 - i * 44, segs: 18 - i, rings: 10, col: (p, k, z) => warna(p, 0.12 + 0.88 * k, -0.135 - i * EKOR_L - z), len: 0.031 - i * 0.001, wid: 0.0115 - i * 0.0007, lift: 0.40, flow: [0, 0, 1], seed: 131 + i * 10 })])),
  tb_lidah: (b) => kulit(b, 16, 20, (a, u) => { const z = 0.075 * u, w = 0.026 * Math.sqrt(sm(0.0, 0.10, u) * sm(1.0, 0.80, u)), c = -Math.cos(a), p = [Math.sin(a) * w, c * 0.0075 * (w / 0.026) - (c > 0 ? 0.003 * Math.exp(-((Math.sin(a) / 0.25) ** 2)) : 0) - 0.045 * sm(0.45, 1, u) ** 1.6, z]; return { p, col: mul(MERAH, 0.9 + 0.25 * c), mat: BASAH }; }),
  tb_jagung: (b) => { b.at([0, 0, 0], {}, () => kulit(b, 10, 8, (a, u) => { const z = 0.018 * (u - 0.5), w = 0.0085 * Math.sqrt(Math.max(0, 1 - ((u - 0.5) * 2) ** 2)) * (0.75 + 0.5 * u); return { p: [Math.sin(a) * w, -Math.cos(a) * w * 0.7, z], col: mix([0.80, 0.66, 0.36], [0.85, 0.48, 0.04], sm(0.15, 0.4, u)), mat: [0.35, 0, 0, 'polos'] }; })); },
};
