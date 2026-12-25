// Shapes of the T-Rex: skin, torso, tail, neck, legs, arms, feathers. Built along +z from the joint, +y = back side. Head: trex_kepala.js, poses: trex_kit.js.
import { mix, mul, rnd } from './parts.js';
import { noise } from './laut_kit.js';
import { clamp, kulit, sm, tabel } from './gorgara_bentuk.js';

export const UMBER = [0.105, 0.058, 0.034], KARAT = [0.300, 0.088, 0.026], PUCAT = [0.50, 0.385, 0.255], GADING = [0.70, 0.60, 0.42], CAKAR = [0.055, 0.042, 0.036], LUKA = [0.58, 0.30, 0.22];
export const KULIT = [0.97, 0, 0, 'batu'], PI = Math.PI, pow = (v, e) => Math.sign(v) * Math.abs(v) ** e;
const fr = (x) => x - Math.floor(x), h3 = (x, y, z) => fr(Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453);
/** Scale pattern: 0 in the groove between two scales .. 1 on top of one, plus a random number per scale. */
export function sel(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); let a = 9, b = 9, id = 0;
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) {
    const u = X + i, v = Y + j, w = Z + k, n = h3(u, v, w), d = Math.hypot(u + 0.15 + 0.7 * n - x, v + 0.15 + 0.7 * h3(v, w, u) - y, w + 0.15 + 0.7 * h3(w, u, v) - z);
    if (d < a) { b = a; a = d; id = n; } else if (d < b) b = d;
  }
  return [sm(0, 0.42, b - a), id];
}
/** Hide at p. back: 0 belly .. 1 spine. s = metres along the animal (stripes continue over joints). Returns { col, h } with h = bump in metres. */
export function kulitTrex(p, back, s, { k = 1, loreng = 1, besar = 0.27 } = {}) {
  const [x, y] = p, n = noise(x * 1.3 * k + 9, y * 1.3 * k, s * 1.3 * k), f = noise(x * 5 * k, y * 5 * k + 3, s * 5 * k), [c1, id] = sel(x / besar + 40, y / besar + 40, s / besar + 40);
  const st = Math.sin(s * 5.6 + (back - 0.7) * 3.2 + (n - 0.5) * 4.5) + (f - 0.5) * 0.5, pita = loreng * sm(0.34, 0.72, st) * sm(0.36, 0.60, back + (f - 0.5) * 0.10);
  let c = mix(UMBER, mul(UMBER, 0.55), sm(0.72, 1, back)); c = mix(c, KARAT, pita * 0.92);
  c = mix(mix(PUCAT, [0.235, 0.140, 0.080], sm(0.06, 0.30, back + (n - 0.5) * 0.08)), c, sm(0.25, 0.42, back + (n - 0.5) * 0.08));
  return { col: mul(c, (0.52 + 0.56 * c1) * (0.86 + 0.30 * id) * (0.88 + f * 0.24)), h: (c1 - 0.6) * 0.115 * besar };
}
const belakang = (a) => (1 - Math.cos(a)) / 2, pangkal = (u) => (1 - Math.cos(PI * u)) / 2;
export const cap = (z, z0, z1, r0, r1) => Math.sqrt(clamp(1 - Math.max(0, (z0 + r0 - z) / r0) ** 2)) * Math.sqrt(clamp(1 - Math.max(0, (z - z1 + r1) / r1) ** 2));

/** Limb or chain link from 0 to L with ball ends. rad(q, a) = radius at 0..1 along it. */
export function batang(b, L, rad, { segs = 24, rings = 16, flat = 1, lebar = 1, s0 = 0, back = (a) => belakang(a), opt = {}, warna = null, mat = KULIT } = {}) {
  const r0 = rad(0, PI / 2), r1 = rad(1, PI / 2);
  kulit(b, segs, rings, (a, u) => {
    const z = -r0 + pangkal(u) * (L + r0 + r1), q = clamp(z / L); let r = rad(q, a);
    if (z < 0) r *= Math.sqrt(Math.max(0, 1 - (z / r0) ** 2)); else if (z > L) r *= Math.sqrt(Math.max(0, 1 - ((z - L) / r1) ** 2));
    const p = [Math.sin(a) * r * lebar, -Math.cos(a) * r * flat, z], w = warna ? warna(p, back(a, q), q) : kulitTrex(p, back(a, q), z + s0, opt), g = 1 + (w.h || 0) / Math.max(0.12, r);
    return { p: [p[0] * g, p[1] * g, z], col: w.col };
  }, mat);
}

// ---- torso: hip joints at the origin, chest towards +z ----
const ATAS = [[-1.5, 0.62], [-0.8, 0.80], [0, 0.98], [0.7, 0.96], [1.4, 1.02], [2.0, 1.00], [2.75, 0.92]];
const BAWAH = [[-1.5, 0.50], [-0.8, 0.66], [0, 0.90], [0.7, 1.12], [1.4, 1.24], [2.0, 1.12], [2.75, 0.94]];
const LEBAR = [[-1.5, 0.50], [-0.8, 0.68], [0, 0.88], [0.8, 1.06], [1.5, 1.12], [2.1, 1.00], [2.75, 0.86]];
const Z0 = -1.45, Z1 = 2.72, tutup = (z) => cap(z, Z0, Z1, 0.55, 1.10);
/** Underside and rump of the torso, for resting it on the ground without sinking. */
export const ALAS_BADAN = Array.from({ length: 22 }, (_, i) => { const z = Z0 + 0.02 + (i / 21) * (Z1 - Z0 - 0.04); return [0, -tabel(BAWAH, z) * tutup(z) * 0.985, z]; }).concat(Array.from({ length: 6 }, (_, i) => [0, 0.1 * i, Z0 + 0.04 * i]));
function badan(b) {
  kulit(b, 66, 66, (a, u) => {
    const z = Z0 + (Z1 - Z0) * (0.35 * pangkal(u) + 0.65 * u), e = tutup(z), c = -Math.cos(a), sn = Math.sin(a), back = belakang(a);
    const dada = 0.07 * Math.exp(-(((Math.abs(sn) - 0.62) / 0.22) ** 2)) * (c < 0 ? 1 : 0) * sm(1.0, 1.6, z) * sm(2.6, 2.0, z), iga = 0.016 * Math.sin(z * 11 + c * 2) * sm(0.45, 0.8, Math.abs(sn)) * sm(0.2, 0.6, z) * sm(2.1, 1.6, z), bahu = 0.10 * Math.exp(-(((z - 1.75) / 0.42) ** 2) - (((c - 0.05) / 0.45) ** 2));
    const pg = 0.09 * sm(0.93, 1, back); // spine ridge
    let p = [pow(sn, 0.92) * tabel(LEBAR, z) * e * (1 + iga + bahu + dada), c * (c > 0 ? tabel(ATAS, z) + pg : tabel(BAWAH, z) * (1 + dada)) * e, z];
    const w = kulitTrex(p, back, z, { besar: 0.36 }), g = 1 + w.h; p = [p[0] * g, p[1] * g, z];
    const lip = back < 0.16 ? 1 - 0.30 * sm(0.75, 1, Math.abs(fr(z * 2.6) - 0.5) * 2) * sm(0.17, 0.10, back) : 1; // belly plates
    let col = mul(w.col, lip);
    for (const [y0, z0, y1, z1] of [[0.55, 0.35, 0.02, 0.95], [0.62, 0.62, 0.12, 1.20], [0.60, 0.92, 0.26, 1.38]]) if (sn > 0) { const dy = y1 - y0, dz = z1 - z0, t = clamp(((p[1] - y0) * dy + (z - z0) * dz) / (dy * dy + dz * dz)), d = Math.hypot(p[1] - y0 - dy * t, z - z0 - dz * t); col = mix(col, LUKA, sm(0.065, 0.025, d) * 0.85); } // old claw marks on its left flank
    return { p, col };
  }, KULIT);
  for (let i = 0; i < 9; i++) { const z = -1.05 + i * 0.40; sirip(b, [0, (tabel(ATAS, z) + 0.06) * tutup(z), z], 0.17 + 0.05 * Math.sin(i * 2.1)); }
}
/** Small dorsal knob, leaning backwards. */
function sirip(b, [x, y, z], s) { b.addTube([[x, y - 0.06, z + s * 0.62], [x, y + s * 0.10, z + s * 0.25], [x, y + s * 0.34, z - s * 0.25], [x, y + s * 0.50, z - s * 0.80]], [s * 0.44, s * 0.40, s * 0.24, s * 0.02], [mul(UMBER, 0.6), mul(UMBER, 0.7), mul(UMBER, 0.9), KARAT], [0.75, 0, 0, 'polos'], 8); }

// ---- proportions shared with the rig ----
export const PAHA = 1.62, BETIS = 1.72, TELAPAK = 1.18, EKOR_N = 13, EKOR_L = 0.51, LEHER_N = 6, LEHER_L = 0.24, LENGAN = 0.44, HASTA = 0.40, SOL = 0.17;
export const ekorR = (i) => 0.70 * (1 - i / (EKOR_N + 0.5)) ** 1.08 + 0.035, leherR = (i) => 1.03 - 0.058 * i - 0.05 * Math.sin((i / LEHER_N) * PI);
const PAHA_R = [[0, 0.76], [0.25, 0.88], [0.55, 0.76], [0.85, 0.50], [1, 0.43]], BETIS_R = [[0, 0.41], [0.22, 0.49], [0.5, 0.39], [0.8, 0.255], [1, 0.225]];

function telapak(b) { // ball of the foot at the origin, sole at y = -SOL
  const jari = (p, back) => { const w = kulitTrex(p, 0.36 + 0.3 * back, p[2] + 20, { loreng: 0, besar: 0.13 }), g = Math.abs(fr(p[2] * 6.5) - 0.5) * 2; return { col: mul(w.col, back > 0.45 ? 1 - 0.35 * sm(0.72, 1, g) : 0.8), h: w.h - (back > 0.5 ? 0.012 * sm(0.75, 1, g) : 0) }; };
  b.at([0, -0.01, -0.06], { s: [1.5, 0.78, 1.3] }, () => batang(b, 0.12, () => 0.205, { segs: 20, rings: 12, warna: jari }));
  for (const [x, ry, l] of [[-0.20, -0.50, 0.56], [0, 0, 0.78], [0.20, 0.50, 0.56]]) b.at([x, -0.02, 0.05], { ry }, () => {
    batang(b, l, (q) => 0.150 - 0.022 * q + 0.018 * Math.cos(q * PI * 4), { segs: 12, rings: 13, warna: jari });
    b.addTube([[0, 0.03, l + 0.04], [0, 0.055, l + 0.18], [0, -0.01, l + 0.32], [0, -0.135, l + 0.42]], [0.095, 0.088, 0.058, 0.010], [CAKAR, CAKAR, mul(CAKAR, 1.8), GADING], [0.28, 0, 0, 'polos'], 9);
  });
  b.at([0.17, 0.08, -0.20], { ry: 2.4 }, () => b.addTube([[0, 0, 0], [0, 0, 0.16], [0, -0.05, 0.28], [0, -0.14, 0.36]], [0.07, 0.065, 0.045, 0.008], [UMBER, CAKAR, CAKAR, GADING], [0.4, 0, 0, 'polos'], 7));
}
function tangan(b) { // two fingers, that is all it has
  const w = (p, k) => kulitTrex(p, 0.3 + 0.5 * k, p[2] + 30, { loreng: 0, besar: 0.09 });
  batang(b, 0.10, () => 0.088, { segs: 12, rings: 8, warna: w });
  for (const s of [-1, 1]) b.at([s * 0.045, 0, 0.10], { ry: s * 0.30 }, () => { batang(b, 0.15, () => 0.050, { segs: 9, rings: 8, warna: w }); b.addTube([[0, 0.01, 0.15], [0, 0.015, 0.23], [0, -0.03, 0.31], [0, -0.10, 0.345]], [0.040, 0.036, 0.022, 0.004], [CAKAR, CAKAR, CAKAR, GADING], [0.28, 0, 0, 'polos'], 7); });
}
/** One tuft of thin feathers standing on a surface at the origin, leaning back (-z). */
function bulu(b, n, seed) {
  for (let i = 0; i < n; i++) {
    const r = (k) => rnd(i + seed * 13, k), x = (i / (n - 1) - 0.5) * 0.30, l = 0.30 + r(1) * 0.16 - Math.abs(x) * 0.5, y = -Math.abs(x) * 0.35, a = 0.55 + r(2) * 0.45, sx = x * 1.1 + (r(3) - 0.5) * 0.08, d = (u) => [x + sx * u * l * 1.6, y - 0.05 + Math.sin(a) * l * u - 0.10 * u * u * l, (r(4) - 0.5) * 0.2 - Math.cos(a) * l * u - 0.12 * u * u];
    b.addTube([d(0), d(0.35), d(0.7), d(1)], [0.020, 0.034, 0.026, 0.003], [mul(UMBER, 0.7), KARAT, mix(KARAT, [0.78, 0.52, 0.24], 0.6), [0.80, 0.60, 0.34]], [0.8, 0, 0, 'polos'], 5);
  }
}

export const BENTUK = {
  tx_badan: badan, tx_telapak: telapak, tx_tangan: tangan, tx_bulu0: (b) => bulu(b, 7, 1), tx_bulu1: (b) => bulu(b, 7, 2),
  tx_paha: (b) => batang(b, PAHA, (q, a) => tabel(PAHA_R, q) * (1 + 0.05 * Math.sin(q * 7 + Math.cos(a) * 2)), { segs: 32, rings: 26, lebar: 0.86, flat: 1.16, s0: 0.4, back: (a, q) => 0.72 + 0.14 * Math.cos(a * 2) - 0.16 * q, opt: { besar: 0.25 } }),
  tx_betis: (b) => batang(b, BETIS, (q, a) => tabel(BETIS_R, q) * (1 + 0.30 * Math.max(0, Math.cos(a)) * Math.sin(PI * clamp(q * 1.5))), { segs: 28, rings: 26, lebar: 0.86, s0: 2.2, back: (a, q) => 0.64 - 0.14 * q - 0.10 * Math.cos(a), opt: { besar: 0.20 } }),
  tx_tulangkaki: (b) => batang(b, TELAPAK, (q) => 0.215 - 0.045 * Math.sin(PI * q) + 0.0 * q, { segs: 18, rings: 14, s0: 4, back: (a) => 0.52 - 0.14 * Math.cos(a), opt: { besar: 0.15, loreng: 0.6 } }),
  tx_lengan: (b) => batang(b, LENGAN, (q) => 0.175 - 0.06 * q, { segs: 16, rings: 14, s0: 1.5, opt: { besar: 0.12, loreng: 0 }, back: (a) => 0.40 + 0.35 * belakang(a) }),
  tx_hasta: (b) => batang(b, HASTA, (q) => 0.115 - 0.03 * q, { segs: 14, rings: 12, s0: 1.9, opt: { besar: 0.10, loreng: 0 }, back: (a) => 0.38 + 0.35 * belakang(a) }),
  ...Object.fromEntries(Array.from({ length: LEHER_N }, (_, i) => [`tx_leher${i}`, (b) => batang(b, LEHER_L, (q, a) => (leherR(i) + (leherR(i + 1) - leherR(i)) * q) * (1 + 0.05 * sm(0.93, 1, belakang(a))), { segs: 34, rings: 13, lebar: 0.90, s0: 2.2 + i * LEHER_L, opt: { besar: 0.30 } })])),
  ...Object.fromEntries(Array.from({ length: EKOR_N }, (_, i) => [`tx_ekor${i}`, (b) => { batang(b, EKOR_L, (q, a) => (ekorR(i) + (ekorR(i + 1) - ekorR(i)) * q) * (1 + 0.07 * sm(0.93, 1, belakang(a))), { segs: Math.max(10, 26 - i * 2), rings: Math.max(7, 14 - i), lebar: 0.92, s0: 40.7 + i * EKOR_L, opt: { besar: Math.max(0.13, 0.27 - i * 0.012) } }); if (i < 9) for (const z of [0.25]) sirip(b, [0, ekorR(i + z / EKOR_L) * 1.05, z], 0.24 - i * 0.015); }])),
};
