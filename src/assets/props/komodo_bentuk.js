// Shapes of the real Komodo dragon, adult (kd_) and hatchling (kb_). Metres for a 3 m adult; every limb runs along +z from its joint, +y = back.
// komodo_kit.js poses them.
import { mix, mul, rnd } from './parts.js';
import { noise } from './laut_kit.js';
import { BENTUK, clamp, kulit, sm, tabel } from './gorgara_bentuk.js';

const PI = Math.PI, SISIK = [0.80, 0, 0, 'sisik'], MULUT = [0.50, 0.13, 0.13], GUSI = [0.62, 0.24, 0.21], CAKAR = [0.055, 0.048, 0.042], GADING = [0.80, 0.74, 0.60], BESI = [0.86, 0.30, 0.035], LIDAH = [0.86, 0.60, 0.30];
const pangkal = (u) => (1 - Math.cos(PI * u)) / 2, belakang = (a) => (1 - Math.cos(a)) / 2, pow = (v, e) => Math.sign(v) * Math.abs(v) ** e;

/** Skin colours. back 0 belly .. 1 spine, along = metres along the body (bands of the hatchling). */
export const WARNA_DEWASA = [0.200, 0.158, 0.112];
function dewasa(p, back, s = 0) {
  const n = noise(p[0] * 7 + 3, p[1] * 7 + s, p[2] * 6), f = noise(p[0] * 62, p[1] * 62, p[2] * 62 + s), g = noise(p[0] * 24 + 9, p[1] * 24, p[2] * 24);
  let c = mix([0.40, 0.31, 0.20], WARNA_DEWASA, sm(0.12, 0.45, back + (n - 0.5) * 0.2)); c = mix(c, [0.36, 0.245, 0.125], sm(0.55, 0.78, n) * 0.7); c = mix(c, [0.085, 0.075, 0.066], sm(0.62, 0.40, g) * sm(0.55, 0.95, back) * 0.6);
  return mul(c, 0.62 + f * 0.72);
}
function bayi(p, back, s = 0) {
  const f = noise(p[0] * 60, p[1] * 60, p[2] * 60 + s), z = p[2] + s, pita = Math.sin(z * 44 + noise(p[0] * 14, p[1] * 14, z * 9) * 3.2), bintik = noise(p[0] * 30 + 5, p[1] * 30, z * 30);
  let c = mix([0.82, 0.70, 0.30], [0.105, 0.125, 0.052], sm(0.16, 0.42, back)); c = mix(c, mix([0.80, 0.62, 0.075], [0.90, 0.33, 0.045], sm(0.35, 0.75, noise(z * 4 + 2, 3, 1))), Math.max(sm(0.35, 0.85, pita), sm(0.62, 0.74, bintik)) * sm(0.12, 0.3, back));
  return mul(c, 0.74 + f * 0.5);
}
const CORAK = { kd: dewasa, kb: bayi };

function ruas(b, warna, L, r0, r1, { segs = 22, rings = 14, bulge = 0, pipih = 1, lipat = 0, s = 0, terang = 0 } = {}) { // capsule: neighbours share a joint ball
  kulit(b, segs, rings, (a, u) => {
    const z = -r0 + pangkal(u) * (L + r0 + r1), q = clamp(z / L); let r = r0 + (r1 - r0) * q + bulge * Math.sin(PI * q);
    if (z < 0) r *= Math.sqrt(Math.max(0, 1 - (z / r0) ** 2)); else if (z > L) r *= Math.sqrt(Math.max(0, 1 - ((z - L) / r1) ** 2));
    const back = belakang(a); if (lipat) r *= 1 + lipat * Math.sin(z * 58 + Math.sin(a * 2) * 1.4) * (1 - back * 0.65);
    const p = [Math.sin(a) * r * pipih, -Math.cos(a) * r, z]; return { p, col: warna(p, back * (1 - terang) + terang * 0.6, s) };
  }, SISIK);
}

// ---- torso: z -0.62 .. 0.60, broad flat back, hanging belly ----
const LB = [[-0.62, 0], [-0.55, 0.095], [-0.40, 0.150], [-0.12, 0.195], [0.14, 0.200], [0.36, 0.170], [0.52, 0.130], [0.60, 0]];
const AT = [[-0.62, 0], [-0.55, 0.085], [-0.40, 0.125], [-0.12, 0.140], [0.14, 0.145], [0.36, 0.142], [0.52, 0.115], [0.60, 0]];
const BW = [[-0.62, 0], [-0.55, 0.085], [-0.40, 0.125], [-0.12, 0.185], [0.14, 0.180], [0.36, 0.150], [0.52, 0.115], [0.60, 0]];
const badan = (warna) => (b) => kulit(b, 48, 60, (a, u) => {
  const z = -0.62 + 1.22 * pangkal(u), c = -Math.cos(a), back = belakang(a), sisi = Math.exp(-(((back - 0.42) / 0.20) ** 2)), k = 1 + 0.022 * sisi * Math.sin(z * 46 + Math.sin(a * 3) * 1.8);
  const p = [pow(Math.sin(a), 0.9) * tabel(LB, z) * k, c * tabel(c > 0 ? AT : BW, z) * k, z]; return { p, col: warna(p, back) };
}, SISIK);
const perut = (warna) => (b) => kulit(b, 40, 34, (a, u) => { const q = PI * u, p = [Math.sin(a) * Math.sin(q) ** 0.9 * 0.20, -Math.cos(a) * Math.sin(q) ** 0.9 * 0.165, -Math.cos(q) * 0.46]; return { p, col: warna(p, belakang(a)) }; }, SISIK);

// ---- head: jaw joint near the origin, snout +z, 3 units long (scaled by KP) ----
export const KP = 0.150, RAHANG = [0, 0.02, 0.15], MATA = [[0.60, 0.60, 0.98], [0.80, 0.16, 0.56]];
const HL = [[-0.80, 0], [-0.5, 0.66], [0.0, 0.93], [0.6, 0.93], [1.2, 0.76], [1.9, 0.63], [2.5, 0.52], [2.85, 0.33], [3.02, 0]];
const HA = [[-0.80, 0], [-0.5, 0.60], [0.0, 0.80], [0.7, 0.84], [1.15, 0.72], [1.7, 0.56], [2.4, 0.50], [2.82, 0.32], [3.02, 0]];
const bibir = (z) => -0.10 + 0.13 * sm(1.3, 0.35, z) + 0.05 * sm(1.7, 2.8, z);
const HB = (z) => (z < 0.35 ? 0.58 * sm(-0.80, -0.3, z) * (1 - sm(-0.05, 0.35, z)) : 0);
/** Curved flat blade, root at the origin, points to -y and back; the cutting edge and the tip carry iron (orange). */
export function gigi(b, L, { segs = 14, rings = 16 } = {}) {
  kulit(b, segs, rings, (a, u) => {
    const v = u, tajam = -Math.cos(a), r = L * 0.26 * (1 - v ** 1.5) * sm(-0.02, 0.10, v + 0.01), gerigi = tajam < -0.55 ? 1 + 0.05 * Math.sin(v * 95) : 1;
    const p = [Math.sin(a) * r * 0.42, -v * L, tajam * r * gerigi - v * v * L * 0.42], besi = Math.max(sm(0.50, 0.85, Math.abs(tajam)) * sm(0.15, 0.35, v), sm(0.50, 0.68, v));
    return { p, col: mix(mul(GADING, 0.72 + 0.28 * sm(0, 0.4, v)), BESI, besi) };
  }, [0.22, 0, 0, 'polos']);
}
/** Skin given in head units but built in metres, so its scales match the body. */
const kulitKecil = (b, m, n, f, mat) => kulit(b, m, n, (a, u) => { const o = f(a, u); return { ...o, p: o.p.map((v) => v * KP) }; }, mat);
const kecil = (b, fn) => b.at([0, 0, 0], { s: KP }, fn);
const kepala = (warna, n = 9, G = 0.33) => (b) => {
  kulitKecil(b, 50, 48, (a, u) => {
    const z = -0.80 + 3.82 * pangkal(u), w = tabel(HL, z), h = tabel(HA, z), s = pow(Math.sin(a), 0.80), c = -Math.cos(a), back = belakang(a), lip = bibir(z) * sm(3.02, 2.8, z), dalam = z > 0.3 && c < -0.10;
    const y = c > 0 ? lip + pow(c, 0.80) * (h - lip) : lip + c * HB(z), alis = 0.09 * Math.exp(-(((z - 0.95) / 0.42) ** 2) - (((back - 0.80) / 0.10) ** 2)); // bony ridge above the eye
    const p = [s * w * (dalam ? 0.90 : 1), y + alis, z];
    if (dalam) return { p, col: mix(GUSI, MULUT, sm(0.1, 0.7, -c)), mat: [0.7, 0, 0, 'polos'] };
    const k = warna(p.map((v) => v * KP), 0.34 + 0.66 * sm(0.42, 0.9, back) - (z < 0.3 && c < 0 ? 0.32 * -c : 0), 1.7); return { p, col: mul(k, z > 0.3 && c < 0.10 ? 0.62 : 1) };
  }, SISIK);
  kecil(b, () => { b.addSphere(0, -0.02, 0.42, 0.60, 0.34, 0.42, [0.20, 0.035, 0.035], [0.6, 0, 0, 'polos'], 20, 12); for (const s of [-1, 1]) {
    b.addSphere(s * 0.27, 0.27, 2.70, 0.075, 0.065, 0.10, [0.012, 0.010, 0.010], [0.5, 0, 0], 12, 8);
    b.addSphere(s * 0.905, 0.22, 0.12, 0.05, 0.15, 0.10, [0.03, 0.022, 0.018], [0.7, 0, 0], 12, 8); // ear hole
    for (let i = 0; i < n; i++) { const z = 0.95 + (i / (n - 1)) * 1.72; b.at([s * tabel(HL, z) * 0.80, bibir(z) + 0.05, z], { ry: s * 0.12 }, () => gigi(b, G * (0.82 + 0.3 * rnd(i, 3)) * (1 - 0.3 * (i / n)))); }
  } });
};
const rahang = (warna, n = 8, G = 0.27) => (b) => {
  kulitKecil(b, 40, 32, (a, u) => {
    const z = -0.30 + 3.10 * pangkal(u), Z = z + RAHANG[2], c = -Math.cos(a), s = pow(Math.sin(a), 0.8), w = tabel(HL, Math.max(0.05, Z)) * 0.95 * sm(-0.32, 0.12, z) * Math.sqrt(sm(2.80, 2.35, z)), top = bibir(Z) - 0.02 - RAHANG[1], cekung = c > 0.25 ? 0.16 * sm(0.25, 0.6, c) * sm(0.3, 0.8, z) * sm(2.7, 2.2, z) : 0;
    const p = [s * w, c > 0 ? top + c * 0.03 - cekung : top + c * (0.50 - 0.22 * sm(0.4, 2.5, z)) * sm(-0.32, 0.1, z) * Math.sqrt(sm(2.80, 2.2, z)), z];
    if (c > 0.12) return { p, col: mix(mul(GUSI, 0.8), MULUT, sm(0.35, 0.8, c)), mat: [0.6, 0, 0, 'polos'] };
    return { p, col: mul(warna(p.map((v) => v * KP), 0.42 * sm(-0.8, -0.05, c), 2.9), c > -0.10 ? 0.62 : 1) };
  }, SISIK);
  kecil(b, () => { for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const z = 0.85 + (i / (n - 1)) * 1.55; b.at([s * tabel(HL, z + RAHANG[2]) * 0.74, bibir(z) - RAHANG[1] - 0.06, z], { rz: PI, ry: PI }, () => gigi(b, G * (0.8 + 0.3 * rnd(i, 8)), { segs: 10, rings: 12 })); } });
};

// ---- feet: ankle at the origin, sole at y = -0.045 ----
const kaki = (warna) => (b) => {
  b.at([0, -0.012, 0.025], { s: [1.1, 0.62, 1.15] }, () => ruas(b, warna, 0.05, 0.056, 0.050, { segs: 16, rings: 10, terang: 0.7 }));
  for (let i = -2; i <= 2; i++) b.at([i * 0.022, -0.024, 0.075], { ry: i * 0.30 }, () => { const l = 0.070 - Math.abs(i) * 0.010; ruas(b, warna, l, 0.019, 0.014, { segs: 9, rings: 7, terang: 0.7 }); b.addTube([[0, 0.004, l], [0, 0.012, l + 0.030], [0, -0.004, l + 0.056], [0, -0.018, l + 0.068]], [0.012, 0.010, 0.006, 0.001], CAKAR, [0.3, 0, 0, 'polos'], 7); });
};
export const KD = { EKOR: 13, ekorL: 0.140, ekorR: (i) => 0.122 * (1 - i / 13.4) ** 0.95 + 0.007, LEHER: 3, leherL: 0.115, leherR: (i) => 0.132 - i * 0.006, PAHA: 0.27, BETIS: 0.25 };
const bagian = (k) => { const w = CORAK[k], N = (x) => `${k}_${x}`; return {
  [N('badan')]: badan(w), [N('perut')]: perut(w),
  [N('kepala')]: kepala(w), [N('rahang')]: rahang(w),
  [N('paha')]: (b) => ruas(b, w, KD.PAHA, 0.098, 0.066, { bulge: 0.012, terang: 0.6 }), [N('betis')]: (b) => ruas(b, w, KD.BETIS, 0.064, 0.042, { bulge: 0.010, terang: 0.6, s: 0.4 }), [N('kaki')]: kaki(w),
  ...Object.fromEntries(Array.from({ length: KD.LEHER }, (_, i) => [N(`leher${i}`), (b) => ruas(b, w, KD.leherL, KD.leherR(i), KD.leherR(i + 1), { segs: 34, rings: 18, lipat: 0.035, s: 0.6 + i * KD.leherL })])),
  ...Object.fromEntries(Array.from({ length: KD.EKOR }, (_, i) => [N(`ekor${i}`), (b) => ruas(b, w, KD.ekorL, KD.ekorR(i), KD.ekorR(i + 1), { segs: 22 - i, rings: 11, pipih: 0.78, s: -0.6 - i * KD.ekorL })])),
}; };
export const BENTUK_KOMODO2 = {
  ...bagian('kd'), ...bagian('kb'),
  k_mata: BENTUK.gg_mata, k_kelopakA: BENTUK.gg_kelopakA, k_kelopakB: BENTUK.gg_kelopakB,
  k_lidah: (b) => { b.addTube([[0, 0, 0], [0, 0.004, 0.10], [0, 0, 0.20], [0, -0.004, 0.27]], [0.013, 0.012, 0.010, 0.008], LIDAH, [0.3, 0, 0, 'polos'], 8); for (const s of [-1, 1]) b.addTube([[0, -0.004, 0.265], [s * 0.016, -0.002, 0.31], [s * 0.040, 0.008, 0.37]], [0.007, 0.005, 0.001], mul(LIDAH, 0.8), [0.3, 0, 0, 'polos'], 7); },
};
