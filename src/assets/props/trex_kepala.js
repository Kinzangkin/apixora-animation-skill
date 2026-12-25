// Head of the T-Rex: skull, jaw, teeth, eyes, lids, brows, cheeks, tongue. Jaw joint near the origin, snout +z, +y up. Poses: trex_kit.js.
import { mix, mul } from './parts.js';
import { noise } from './laut_kit.js';
import { clamp, kulit, sm, tabel } from './gorgara_bentuk.js';
import { GADING, KARAT, KULIT, LUKA, PI, PUCAT, UMBER, batang, cap, kulitTrex, pow } from './trex_bentuk.js';

const MULUT = [0.36, 0.050, 0.052], GUSI = [0.52, 0.13, 0.12], GELAP = [0.045, 0.010, 0.012], BASAH = [0.42, 0, 0, 'polos'];
const LB = [[-0.6, 0.62], [-0.1, 0.80], [0.35, 0.83], [0.75, 0.66], [1.15, 0.49], [1.6, 0.43], [1.95, 0.42], [2.3, 0.34]]; // half width
const TA = [[-0.6, 0.66], [-0.1, 0.84], [0.35, 0.88], [0.80, 0.80], [1.15, 0.66], [1.6, 0.62], [1.95, 0.57], [2.3, 0.46]]; // top
const DEPAN = 2.27, MULAI = -0.62, PUSAT = 0.02; // tip of the snout: (0, PUSAT, DEPAN)
export const HIDUNG = [0, PUSAT, DEPAN + 0.005], RAHANG = [0, -0.10, 0.02], MATA = [0.50, 0.49, 0.78], ARAH_MATA = [0.56, 0.05, 0.83];
const tutup = (z) => cap(z, MULAI, DEPAN, 0.5, 0.42);
/** Mouth line: the upper lip bulges down in the middle and rises at the corner. */
const bibir = (z) => 0.02 - 0.085 * Math.exp(-(((z - 1.05) / 0.42) ** 2)) + 0.05 * Math.exp(-(((z - 1.70) / 0.2) ** 2)) - 0.02 * sm(1.9, 2.2, z) + 0.05 * sm(0.55, 0.15, z);
const g2 = (x, m, s) => Math.exp(-(((x - m) / s) ** 2));
const goresan = (y, z, G) => G.reduce((m, [y0, z0, y1, z1, w]) => { const dy = y1 - y0, dz = z1 - z0, t = clamp(((y - y0) * dy + (z - z0) * dz) / (dy * dy + dz * dz)); return Math.max(m, sm(w, w * 0.35, Math.hypot(y - y0 - dy * t, z - z0 - dz * t))); }, 0);
const LUKA_KIRI = [[0.66, 1.42, 0.10, 1.12, 0.050], [0.60, 1.60, 0.14, 1.33, 0.042], [0.30, 0.32, 0.02, 0.62, 0.05]], LUKA_KANAN = [[0.52, 1.88, 0.16, 1.62, 0.045], [0.74, 0.58, 0.18, 0.44, 0.045]];

function kepala(b) {
  kulit(b, 74, 66, (a, u) => {
    const z = MULAI + (DEPAN - MULAI) * (0.45 * (1 - Math.cos(PI * u)) / 2 + 0.55 * u), e = tutup(z), c = -Math.cos(a), sn = Math.sin(a), lip = bibir(z), dalam = z > 0.30 && c < -0.16;
    const w = tabel(LB, z) * e, atas = tabel(TA, z), turun = z < 0.4 ? 0.46 * sm(0.40, 0.05, z) : 0; // behind the mouth the skull reaches down to the joint
    let x = pow(sn, 0.72) * w, y = c > 0 ? lip + pow(c, 0.80) * (atas - lip) : lip + c * turun + (dalam ? 0.12 * sm(-0.3, -0.9, c) * sm(0.3, 0.7, z) : 0);
    y = PUSAT + (y - PUSAT) * (c > 0 ? e : cap(z, MULAI, DEPAN, 0.5, 0.10));
    if (c > 0 && z > 1.9) y = Math.max(y, lip + (PUSAT - lip) * sm(DEPAN - 0.10, DEPAN, z));
    x *= 1 - 0.30 * sm(0.12, 0.62, y) * sm(0.95, 1.5, z); // the snout is narrow on top
    const A = Math.abs(x);
    if (dalam) return { p: [x * 0.90, y, z], col: mix(mix(GUSI, MULUT, sm(-0.2, -0.6, c)), GELAP, sm(1.3, 0.35, z)), mat: BASAH };
    // brow shelf, eye socket, hollow in front of the eye, nose bumps, cheek bone, jaw muscle, nostril rim
    const k = c > 0 ? 1 : 0, alis = k * g2(A, 0.50, 0.17) * g2(z, 0.74, 0.30) * sm(0.55, 0.75, y), soket = g2(z, 0.82, 0.17) * g2(y, 0.48, 0.16) * sm(0.3, 0.45, A), cekung = g2(z, 1.26, 0.17) * g2(y, 0.34, 0.15) * sm(0.2, 0.36, A), pipi = g2(z, 0.36, 0.26) * g2(y, 0.10, 0.13) * sm(0.35, 0.6, A), otot = g2(z, -0.02, 0.24) * g2(y, 0.30, 0.26);
    const hidung = k * g2(A, 0, 0.17) * sm(1.0, 1.25, z) * sm(2.2, 1.9, z) * (0.5 + 0.5 * Math.sin(z * 17)), lubang = g2(z, 2.02, 0.12) * g2(y, 0.45, 0.10) * sm(0.10, 0.22, A), bibirTebal = g2(y, lip + 0.05, 0.05) * sm(0.35, 0.6, z);
    x += Math.sign(x) * (0.07 * alis - 0.10 * soket - 0.075 * cekung + 0.09 * pipi + 0.05 * otot + 0.045 * lubang + 0.045 * bibirTebal); y += 0.125 * alis + 0.085 * hidung + 0.05 * lubang;
    const s = kulitTrex([x, y, z], 0.44 + 0.56 * sm(0.05, 0.75, y), z + 3.6, { besar: 0.21, k: 1.5, loreng: 0.9 }), kasar = 1 + s.h * 1.7, dep = goresan(y, z, x > 0 ? LUKA_KIRI : LUKA_KANAN) * (A > 0.12 ? 1 : 0);
    let col = mix(s.col, mul(UMBER, 0.35), clamp(soket * 0.9 + cekung * 0.35)); col = mix(col, mul(KARAT, 0.9), hidung * 0.5); col = mix(col, mul(PUCAT, 0.62), bibirTebal * 0.55 * (0.6 + 0.4 * Math.sin(z * 40))); col = mix(col, LUKA, dep * 0.85);
    return { p: [x * kasar - Math.sign(x) * dep * 0.018, PUSAT + (y - PUSAT) * kasar, z], col };
  }, KULIT);
  for (const s of [-1, 1]) {
    b.at([s * 0.272, 0.385, 2.095], { ry: s * 0.85, rz: s * 0.5 }, () => b.addSphere(0, 0, -0.012, 0.075, 0.040, 0.030, [0.010, 0.006, 0.006], [1, 0, 0, 'polos'], 16, 10)); // nostril
    for (const [y, z, r] of [[0.83, 0.36, 0.10], [0.81, 0.13, 0.085], [0.74, -0.09, 0.075]]) { const x = 0.48 - 0.1 * (0.36 - z); b.addSphere(s * x, y - 0.03, z, r, r * 0.95, r * 1.2, mul(UMBER, 0.9), KULIT, 12, 8); } // knobs behind the brow and on the nose
  }
  gigiAtas(b);
}
const gigi = (b, [x, y, z], l, r, d, s, col = GADING) => b.addTube([[x, y - d * 0.05, z], [x + s * 0.012, y + d * l * 0.45, z + 0.012], [x + s * 0.004, y + d * l * 0.8, z - l * 0.06], [x - s * 0.012, y + d * l, z - l * 0.20]], [r, r * 0.86, r * 0.50, r * 0.06], [mul(col, 0.62), col, mul(col, 1.12), mul(col, 1.15)], [0.24, 0, 0, 'polos'], 9);
const samping = (z) => tabel(LB, z) * tutup(z);
const PANJANG = [0.10, 0.16, 0.24, 0.18, 0.28, 0.22, 0.15, 0.20, 0.13];
function gigiAtas(b) {
  for (const s of [-1, 1]) {
    PANJANG.forEach((l, i) => { const z = 0.52 + i * 0.172 + (i % 2) * 0.012; if (s > 0 && i === 5) l *= 0.45; gigi(b, [s * (samping(z) * 0.945), bibir(z) + 0.005, z], l * 1.05, 0.034 + l * 0.115, -1, s, mul(GADING, 0.88 + 0.2 * Math.abs(Math.sin(i * 5 + s)))); });
    for (const [x, z, l] of [[0.075, 2.185, 0.15], [0.205, 2.125, 0.17]]) gigi(b, [s * x, bibir(2.1) + 0.02, z], l, 0.045, -1, s);
  }
}

// ---- lower jaw, drawn with the joint RAHANG at the origin ----
const DALAM = [[0, 0.42], [0.5, 0.44], [1.0, 0.31], [1.5, 0.235], [2.0, 0.17]]; // depth under the lip
const UJ = 2.14, tutupR = (z) => cap(z, -0.30, UJ, 0.3, 0.34);
function rahang(b) {
  kulit(b, 46, 40, (a, u) => {
    const z = -0.30 + (UJ + 0.30) * (0.4 * (1 - Math.cos(PI * u)) / 2 + 0.6 * u), Z = z + RAHANG[2], e = tutupR(z), c = -Math.cos(a), sn = Math.sin(a), top = bibir(Z) - 0.005 - RAHANG[1], w = tabel(LB, Math.max(0, Z)) * 0.87 * e, d = tabel(DALAM, z);
    let x = pow(sn, 0.72) * w, y = c > 0.1 ? top + 0.02 + 0.045 * sm(1.75, 2.0, z) - 0.13 * sm(0.3, 0.75, c) * sm(0.2, 0.6, z) : top + pow(c - 0.1, 0.85) * d; y = top + (y - top) * e;
    if (c > 0.16) return { p: [x, y, z], col: mix(mix(GUSI, MULUT, sm(0.2, 0.6, c)), GELAP, sm(1.0, 0.2, z)), mat: BASAH };
    const otot = g2(z, 0.12, 0.30) * g2(c, -0.35, 0.4), dagu = g2(z, 1.92, 0.16) * sm(-0.5, -0.9, c);
    x *= 1 + 0.10 * otot; y -= 0.035 * dagu;
    const s = kulitTrex([x, y + 5, z], 0.46 * sm(-0.80, -0.1, c), z + 3.6, { besar: 0.21, k: 1.5, loreng: 0.6 }), lp = goresan(y, z, [[0.0, 0.95, -0.16, 1.18, 0.045]]) * (x < 0 ? 1 : 0);
    return { p: [x * (1 + s.h * 1.6), y, z], col: mix(c > -0.12 ? mix(s.col, mul(PUCAT, 0.5), 0.4) : s.col, LUKA, lp * 0.8) };
  }, KULIT);
  for (const s of [-1, 1]) {
    [0.10, 0.17, 0.14, 0.21, 0.16, 0.20, 0.13, 0.17].forEach((l, i) => { const Z = 0.62 + i * 0.176; gigi(b, [s * samping(Z) * 0.765, bibir(Z) - RAHANG[1] - 0.05, Z - RAHANG[2]], l * 1.05, 0.032 + l * 0.12, 1, s, mul(GADING, 0.86 + 0.2 * Math.abs(Math.cos(i * 3 + s)))); });
    gigi(b, [s * 0.09, bibir(2.0) - RAHANG[1] - 0.04, 2.05], 0.13, 0.040, 1, s);
  }
}
/** Lowest line of the jaw, in jaw space: rests the chin on the ground. */
export const ALAS_RAHANG = Array.from({ length: 15 }, (_, i) => { const z = -0.2 + i * 0.165, e = tutupR(z), top = bibir(z + RAHANG[2]) - 0.025 - RAHANG[1], d = tabel(DALAM, z); return [0, top - d * 1.09 * e - 0.03 * g2(z, 1.92, 0.16), z]; });
export const DAGU = ALAS_RAHANG[12];

/** Fold of skin in the corner of the mouth: several of these fan out when the jaw opens. */
const lipat = (s) => (b) => kulit(b, 18, 14, (a0, u) => {
  const a = a0 * s; // mirrored without turning the skin inside out
  const q = PI * u, R = 0.46 - 0.40 * Math.cos(q), f = Math.sin(q) * 0.165, y = -Math.cos(a) * f * (0.45 + R * 0.85), x = tabel(LB, R) * 0.885 + Math.sin(a) * 0.045 * Math.sin(q) - 0.08 * sm(0.45, 0.86, R);
  const luar = Math.sin(a) > 0 ? 1 : 0, n = noise(R * 9, y * 9 + 5, 2); return { p: [s * x, y, R], col: mul(luar ? mix([0.075, 0.038, 0.027], [0.20, 0.045, 0.04], sm(0.55, 0.85, R) * 0.7) : mix(MULUT, GELAP, 0.4), 0.8 + n * 0.4) };
}, [0.42, 0, 0, 'polos']);

// ---- eye: looks along +z, radius 1; the front is nearly flat so the pupil can change from slit to round ----
const cakram = (b, P, col, mat, n = 26) => b.at([0, 0, 0], { rx: PI / 2 }, () => b.addLathe(0, 0, P.map(([r, z], i) => [r, z, typeof col === 'function' ? col(r, i) : col]), n, mat));
const bola = (b) => {
  b.addSphere(0, 0, -0.16, 0.97, 0.97, 0.80, [0.80, 0.70, 0.52], [0.10, 0, 0.10, 'polos'], 18, 10);
  cakram(b, Array.from({ length: 7 }, (_, i) => { const q = 1.45 - (i / 6) * 0.58; return [Math.sin(q), Math.cos(q)]; }), (r) => mix([0.86, 0.78, 0.62], [0.52, 0.20, 0.12], sm(0.80, 1, r) * 0.6), [0.10, 0, 0.12, 'polos']);
  cakram(b, [[0.79, 0.640], [0.77, 0.672], [0.72, 0.690]], [0.06, 0.022, 0.012], [0.10, 0, 0, 'polos']);
  cakram(b, Array.from({ length: 7 }, (_, i) => { const r = 0.72 * (1 - i / 6); return [r, 0.690 + 0.07 * (1 - (r / 0.72) ** 2)]; }), (r) => mix([1.0, 0.60, 0.07], [0.62, 0.17, 0.02], sm(0.32, 0.70, r)), [0.12, 0, 0.16, 'polos']);
};
const pupil = (b) => cakram(b, [[0.44, 0.756], [0.425, 0.766], [0, 0.768]], [0.010, 0.008, 0.010], [0.9, 0, 0, 'polos'], 36);
const kilau = (b) => { b.addSphere(-0.22, 0.27, 0.775, 0.14, 0.14, 0.03, [1, 1, 1], [0.1, 0, 0.9], 18, 8); b.addSphere(0.22, -0.22, 0.775, 0.06, 0.06, 0.03, [1, 1, 1], [0.1, 0, 0.6], 10, 6); };
const kelopak = (dir) => (b) => b.addGlobe(0, 0, 0, 1.07, (la, lo, d) => { const v = la * dir; if (v < -4) return null; const tepi = sm(12, 3, v), k = kulitTrex([d[0] * 0.5 + 3, d[1] * 0.5, d[2] * 0.5], 0.52, 8, { besar: 0.13, loreng: 0 }); return { h: 0.05 * tepi + 0.03 * Math.sin(v * 0.35) * sm(70, 20, v), col: mix(mix(k.col, PUCAT, dir > 0 ? 0.16 : 0.30), [0.012, 0.006, 0.005], tepi * 0.95) }; }, 22, 24, [0.97, 0, 0, 'polos']);
/** Brow: a heavy horn-like ridge along +z (front end = near the nose). */
const alis = (b) => batang(b, 0.52, (q) => 0.130 + 0.045 * Math.sin(PI * clamp(q * 1.1)) - 0.05 * q, { segs: 16, rings: 14, lebar: 1.05, flat: 0.92, opt: { besar: 0.15, loreng: 0 }, back: () => 0.72, s0: 6 });
const lidah = (ujung) => (b) => b.at([0, 0, 0], { s: [1, 0.40, 1] }, () => batang(b, 0.30, (q, a) => (ujung ? 0.20 - 0.075 * q : 0.20) * (1 - 0.30 * sm(0.75, 1, (1 - Math.cos(a)) / 2)), { segs: 20, rings: 12, mat: [0.20, 0, 0, 'polos'], warna: (p, k) => ({ col: mul(mix([0.50, 0.11, 0.13], [0.72, 0.22, 0.24], sm(0.3, 0.9, k)), 0.85 + 0.3 * noise(p[0] * 22, p[2] * 22, 4)) }) }));

export const KEPALA = {
  tx_kepala: kepala, tx_rahang: rahang, tx_pipiL: lipat(1), tx_pipiR: lipat(-1), tx_mata: bola, tx_pupil: pupil, tx_kilau: kilau, tx_kelopakA: kelopak(1), tx_kelopakB: kelopak(-1), tx_alis: alis, tx_lidah: lidah(false), tx_lidahUjung: lidah(true),
  tx_liur: (b) => b.addTube([[0, 0, 0], [0, 0, 0.12], [0, 0, 0.5], [0, 0, 0.88], [0, 0, 1]], [1, 0.55, 0.32, 0.55, 1], [0.78, 0.80, 0.76], [0.06, 0, 0.10, 'polos'], 7),
  tx_tetes: (b) => b.addSphere(0, 0, 0, 1, 1.5, 1, [0.78, 0.80, 0.76], [0.06, 0, 0.12, 'polos'], 12, 9),
};
/** Where strings of saliva hang: [point on the skull, point on the jaw]. */
export const LIUR = [[[0.36, -0.12, 1.42], [0.31, 0.20, 1.40]], [[-0.38, -0.20, 1.10], [-0.36, 0.14, 1.02]], [[-0.20, -0.08, 2.10], [-0.10, 0.18, 2.03]], [[0.40, -0.16, 0.98], [0.40, 0.12, 0.84]]];
