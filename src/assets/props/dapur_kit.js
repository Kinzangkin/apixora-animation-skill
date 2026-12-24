// Isi rumah yang baru ditinggalkan: dapur Indonesia, pintu depan, rumah kampung (utuh dan hangus), lidah api, asap padat.
import { C, METAL, PAINT, STONE_M, W, disc, mix, mul, rnd, strut } from './parts.js';
import { noise } from './laut_kit.js';

const CAT = [0.45, 0, 0], KACA = [0.12, 0.2, 0], PLESTER = [0.85, 0, 0, 'plester'], KAIN = [0.95, 0, 0], KERAMIK = [0.28, 0, 0];
const BAJA = [0.40, 0.42, 0.45], TERAKOTA = [0.46, 0.17, 0.09], HANGUS = [0.035, 0.030, 0.030];

/** Lidah api melengkung setinggi 1. Gambar dengan glow. */
export const lidah = (seed, dasar, ujung) => (b) => {
  const n = 9, pts = [], R = [], K = [];
  for (let i = 0; i <= n; i++) { const u = i / n; pts.push([Math.sin(u * 4 + seed) * 0.09 * u, u, Math.cos(u * 3.4 + seed * 2) * 0.05 * u]); R.push(0.004 + 0.19 * Math.sin(Math.PI * Math.min(1, u * 0.86 + 0.14)) ** 0.8 * (1 - u * 0.55) * (1 - u ** 5)); K.push(mix(dasar, ujung, u)); }
  b.addTube(pts, R, K, [1, 0, 1], 12);
};
/** Kepulan asap, jari-jari 1: gulungan bulat besar dan kecil bertumpuk, pinggir lembut, sedikit menyala sendiri supaya tidak terbaca sebagai batu. */
export const asapPadat = (seed, col = [0.085, 0.072, 0.075]) => (b) => {
  const T = Array.from({ length: 58 }, (_, i) => { const y = 1 - (2 * (i + 0.5)) / 58, q = Math.sqrt(1 - y * y), a = i * 2.39996 + rnd(i, seed) * 1.4; return [Math.cos(a) * q, y, Math.sin(a) * q, 0.20 + rnd(i, seed + 3) ** 2 * 0.36]; });
  b.addGlobe(0, 0, 0, 0.80, (la, lo, d) => { let h = 0; for (const [x, y, z, r] of T) { const k = Math.acos(Math.max(-1, Math.min(1, d[0] * x + d[1] * y + d[2] * z))) / r; if (k < 1) h += ((1 - k * k) ** 2) * r * 0.34; } return { h: Math.min(0.30, h), col: mul(col, 0.80 + Math.min(0.3, h) * 1.3 + d[1] * 0.14) }; }, 64, 38, [1, 0, 0.12]);
};

/** Kompor gas dua tungku, muka +z, alas di y 0. w 0.74. */
export function kompor(b) {
  b.addBevelBox(0, 0.075, 0, 0.76, 0.11, 0.42, BAJA, METAL, 0.02); b.addBevelBox(0, 0.137, -0.01, 0.72, 0.02, 0.38, [0.05, 0.05, 0.055], [0.15, 0.1, 0], 0.008);
  for (const x of [-0.3, 0.3]) for (const z of [-0.15, 0.15]) b.addCylinder(x, 0.01, z, 0.025, 0.03, 'y', C.rubber, CAT, 10);
  for (const s of [-1, 1]) {
    b.at([s * 0.18, 0.147, -0.01], {}, () => {
      b.addLathe(0, 0, [[0.12, 0, C.steel], [0.125, 0.008, C.steel], [0.075, 0.010, C.iron], [0.055, 0.03, [0.42, 0.30, 0.10]], [0.042, 0.036, C.iron], [0, 0.038, C.iron]], 28, METAL);
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.78, x = Math.cos(a), z = Math.sin(a); b.addTube([[x * 0.14, 0, z * 0.14], [x * 0.135, 0.055, z * 0.135], [x * 0.055, 0.058, z * 0.055]], 0.008, C.iron, METAL, 7); }
    });
    b.at([s * 0.2, 0.075, 0.212], { rx: Math.PI / 2 }, () => b.addLathe(0, 0, [[0.036, 0, C.iron], [0.034, 0.02, C.iron], [0.022, 0.04, C.iron], [0, 0.041, C.iron]], 20, CAT));
    b.addBox(s * 0.2, 0.082, 0.256, 0.006, 0.034, 0.004, [0.8, 0.2, 0.1], CAT);
  }
}
/** Wajan bertelinga dua dengan minyak dan telur dadar. Alas y 0. */
export function wajan(b) {
  b.addLathe(0, 0, [[0.05, 0, C.iron], [0.13, 0.03, C.iron], [0.20, 0.09, [0.09, 0.09, 0.10]], [0.215, 0.105, BAJA], [0.20, 0.103, BAJA], [0.165, 0.066, [0.05, 0.05, 0.055]]], 36, METAL);
  disc(b, 0, 0, 0, 0.001, C.iron, METAL, 4);
  b.addLathe(0, 0, [[0.168, 0.066, [0.36, 0.20, 0.04]], [0, 0.067, [0.40, 0.23, 0.05]]], 32, [0.1, 0, 0]);
  b.addLathe(0.01, 0, [[0.125, 0.066, [0.72, 0.45, 0.10]], [0.115, 0.08, [0.76, 0.52, 0.14]], [0.06, 0.084, [0.74, 0.48, 0.10]], [0, 0.083, [0.70, 0.42, 0.08]]], 22, [0.6, 0, 0]);
  for (let i = 0; i < 9; i++) b.addBevelBox(Math.cos(i * 2.4) * 0.03 * Math.sqrt(i) + 0.01, 0.086, Math.sin(i * 2.4) * 0.03 * Math.sqrt(i), 0.022, 0.006, 0.012, i % 3 ? [0.10, 0.36, 0.08] : [0.6, 0.06, 0.03], CAT, 0.003);
  for (const s of [-1, 1]) b.addTube([[s * 0.20, 0.10, -0.05], [s * 0.255, 0.125, -0.035], [s * 0.255, 0.125, 0.035], [s * 0.20, 0.10, 0.05]], 0.009, C.iron, METAL, 8);
  b.addTube([[0.06, 0.085, 0.03], [0.17, 0.13, 0.10], [0.36, 0.23, 0.22]], [0.008, 0.008, 0.011], [C.steel, C.steel, C.wood], METAL, 8); b.at([0.06, 0.086, 0.03], { ry: -0.6, rx: 0.1 }, () => b.addBevelBox(0, 0, 0, 0.09, 0.006, 0.08, C.steel, METAL, 0.002));
}
/** Panci enamel bertutup, tutupnya miring. */
export function panci(b, col = [0.10, 0.30, 0.42]) {
  b.addLathe(0, 0, [[0, 0, C.iron], [0.13, 0, C.iron], [0.145, 0.02, col], [0.15, 0.17, col], [0.16, 0.18, C.white], [0.145, 0.185, C.white], [0.14, 0.13, mul(col, 0.4)], [0, 0.13, [0.46, 0.30, 0.12]]], 34, PAINT);
  b.at([0.015, 0.195, 0], { rz: 0.10 }, () => { b.addLathe(0, 0, [[0.158, 0, C.white], [0.15, 0.014, col], [0.09, 0.034, col], [0.02, 0.042, col], [0.012, 0.055, C.iron], [0.028, 0.07, C.iron], [0, 0.08, C.iron]], 32, PAINT); });
  for (const s of [-1, 1]) b.addTube([[s * 0.148, 0.12, -0.04], [s * 0.195, 0.125, -0.03], [s * 0.195, 0.125, 0.03], [s * 0.148, 0.12, 0.04]], 0.008, C.iron, METAL, 7);
}
/** Tabung gas melon 3 kg dengan regulator dan selang. */
export function tabungGas(b) {
  const h = [0.16, 0.44, 0.12];
  b.addLathe(0, 0, [[0.10, 0, mul(h, 0.6)], [0.10, 0.03, h], [0.09, 0.04, h], [0.14, 0.08, h], [0.155, 0.15, h], [0.155, 0.17, mul(h, 0.7)], [0.155, 0.20, h], [0.13, 0.28, h], [0.05, 0.32, h], [0.03, 0.33, C.steel], [0.03, 0.37, [0.5, 0.38, 0.12]], [0, 0.38, C.iron]], 30, PAINT);
  for (let i = 0; i < 3; i++) { const a = i * 2.09 + 0.5; strut(b, [Math.cos(a) * 0.09, 0.29, Math.sin(a) * 0.09], [Math.cos(a) * 0.10, 0.40, Math.sin(a) * 0.10], 0.010, h, PAINT); }
  b.addLathe(0, 0, [[0.108, 0.39, h], [0.116, 0.40, h], [0.108, 0.415, h], [0.098, 0.40, h], [0.108, 0.39, h]], 28, PAINT); b.addBevelBox(0.03, 0.375, 0.02, 0.08, 0.05, 0.05, [0.1, 0.1, 0.11], CAT, 0.012);
}
export function kulkas(b, col = [0.42, 0.58, 0.60]) {
  b.addBevelBox(0, 0.80, 0, 0.66, 1.56, 0.6, col, [0.3, 0.1, 0], 0.04);
  for (const [y, h] of [[0.56, 1.0], [1.33, 0.48]]) b.addBevelBox(0, y, 0.32, 0.65, h, 0.06, mul(col, 1.12), [0.25, 0.1, 0], 0.03);
  for (const [y, h] of [[0.86, 0.26], [1.22, 0.16]]) b.addTube([[-0.27, y - h / 2, 0.35], [-0.27, y - h / 2, 0.39], [-0.27, y + h / 2, 0.39], [-0.27, y + h / 2, 0.35]], 0.012, C.steel, METAL, 8);
  for (const [x, y, c] of [[0.05, 1.42, [0.7, 0.12, 0.08]], [0.17, 1.36, [0.75, 0.5, 0.06]], [-0.04, 1.30, [0.08, 0.4, 0.2]]]) disc(b, x, y, 0.35, 0.025, c, CAT, 14);
  b.at([0.12, 0.80, 0.352], { rz: -0.06 }, () => { b.addBox(0, 0, 0, 0.18, 0.23, 0.004, [0.76, 0.74, 0.68], CAT); b.addTri([-0.06, -0.06, 0.003], [0.06, -0.06, 0.003], [0, 0.03, 0.003], [0.12, 0.4, 0.2], CAT, [0, 0, -1]); disc(b, 0.04, 0.06, 0.002, 0.02, [0.8, 0.45, 0.06], CAT, 12); });
  b.addBevelBox(-0.12, 1.68, 0, 0.26, 0.20, 0.3, C.woodLight, W, 0.02); // kotak di atas kulkas
  b.addLathe(0.17, 0, [[0.10, 1.58, [0.6, 0.12, 0.08]], [0.105, 1.80, [0.6, 0.12, 0.08]], [0.11, 1.81, C.white], [0.09, 1.86, C.white], [0, 1.87, C.white]], 22, PAINT);
}
/** Penanak nasi. */
export function penanak(b) {
  b.addLathe(0, 0, [[0.13, 0, C.iron], [0.155, 0.02, C.white], [0.165, 0.10, C.white], [0.165, 0.105, [0.6, 0.16, 0.14]], [0.163, 0.13, [0.6, 0.16, 0.14]], [0.16, 0.19, C.white], [0.13, 0.25, C.white], [0.03, 0.27, C.steel], [0, 0.272, C.iron]], 34, PAINT);
  b.addBevelBox(0, 0.07, 0.165, 0.08, 0.09, 0.02, [0.10, 0.10, 0.12], CAT, 0.01); b.addSphere(0, 0.09, 0.178, 0.008, 0.008, 0.005, [1, 0.45, 0.1], [0.3, 0, 1.6], 8, 6);
  b.addTube([[-0.14, 0.2, 0], [-0.13, 0.3, 0.02], [0.13, 0.3, 0.02], [0.14, 0.2, 0]], 0.010, C.iron, CAT, 8);
}
/** Kaleng kerupuk bermuka kaca. */
export function kalengKerupuk(b, col = [0.62, 0.14, 0.08]) {
  b.addBevelBox(0, 0.19, 0, 0.3, 0.36, 0.28, col, PAINT, 0.015); b.addBox(0, 0.20, 0.139, 0.22, 0.25, 0.006, [0.20, 0.15, 0.08], KACA);
  for (let i = 0; i < 16; i++) b.at([-0.08 + (i % 4) * 0.053, 0.10 + Math.floor(i / 4) * 0.053, 0.145], { rz: rnd(i) * 3, rx: 0.3 - rnd(i, 2) * 0.6 }, () => b.addLathe(0, 0, [[0.03, -0.004, [0.72, 0.60, 0.36]], [0.034, 0.004, [0.78, 0.66, 0.42]], [0, 0.008, [0.76, 0.64, 0.4]]], 9, CAT));
  b.addLathe(0, 0, [[0.10, 0.37, BAJA], [0.105, 0.40, BAJA], [0.02, 0.415, BAJA], [0.02, 0.44, C.iron], [0, 0.445, C.iron]], 24, METAL);
}
/** Rak bumbu dua tingkat pada dinding, menghadap +z. */
export function rakBumbu(b, w = 0.95) {
  for (const y of [0, 0.32]) { b.addBevelBox(0, y, 0.09, w, 0.028, 0.18, C.woodLight, W, 0.008); for (const s of [-1, 1]) strut(b, [s * w * 0.4, y - 0.10, 0.01], [s * w * 0.4, y - 0.012, 0.15], 0.009, C.iron); strut(b, [-w / 2, y + 0.06, 0.17], [w / 2, y + 0.06, 0.17], 0.006, C.iron); }
  const isi = [[0.55, 0.10, 0.04], [0.62, 0.42, 0.06], [0.16, 0.30, 0.08], [0.30, 0.15, 0.06], [0.70, 0.64, 0.52], [0.10, 0.06, 0.04]];
  for (let i = 0; i < 14; i++) { const k = i % 7, y = (i > 6 ? 0.32 : 0) + 0.014, h = 0.11 + rnd(i, 3) * 0.06, r = 0.042 + rnd(i, 5) * 0.012, c = isi[(i * 5) % 6], tall = rnd(i, 7) > 0.74;
    b.addLathe(-w / 2 + 0.09 + k * (w - 0.18) / 6, 0.09, tall ? [[r * 0.8, y, c], [r * 0.8, y + h, c], [0.014, y + h + 0.05, c], [0.014, y + h + 0.09, c], [0.02, y + h + 0.095, C.iron], [0, y + h + 0.12, C.iron]] : [[r, y, c], [r, y + h * 0.7, c], [r, y + h * 0.71, [0.55, 0.62, 0.62]], [r * 0.94, y + h, [0.55, 0.62, 0.62]], [r * 1.05, y + h + 0.002, i % 2 ? C.wood : [0.6, 0.12, 0.08]], [r * 1.05, y + h + 0.03, i % 2 ? C.wood : [0.6, 0.12, 0.08]], [0, y + h + 0.032, C.wood]], 18, KACA); }
}
/** Kursi kayu bersandaran jari-jari, duduk menghadap +z. */
export function kursi(b, col = [0.34, 0.19, 0.09]) {
  b.addBevelBox(0, 0.46, 0, 0.44, 0.045, 0.42, col, W, 0.016);
  for (const s of [-1, 1]) { strut(b, [s * 0.17, 0.45, 0.16], [s * 0.20, 0, 0.19], 0.021, mul(col, 0.9), W); b.addTube([[s * 0.20, 0, -0.21], [s * 0.18, 0.46, -0.18], [s * 0.19, 0.98, -0.27]], [0.021, 0.024, 0.018], mul(col, 0.9), W, 9); strut(b, [s * 0.187, 0.2, 0.17], [s * 0.19, 0.2, -0.2], 0.012, mul(col, 0.8), W); }
  for (let i = 0; i < 5; i++) strut(b, [-0.13 + i * 0.065, 0.48, -0.185], [-0.13 + i * 0.065, 0.90, -0.255], 0.010, col, W);
  b.addBevelBox(0, 0.92, -0.262, 0.42, 0.10, 0.03, mul(col, 1.15), W, 0.014);
}
/** Meja makan, piring nasi, gelas teh, sendok. Permukaan meja di y 0.76. */
export function mejaMakanRumah(b) {
  const w = 1.25, d = 0.78, k = [0.36, 0.20, 0.095];
  for (let i = 0; i < 5; i++) b.addBevelBox(0, 0.735, -d / 2 + (i + 0.5) * d / 5, w, 0.045, d / 5 - 0.004, mul(k, 0.88 + rnd(i, 4) * 0.28), W, 0.01);
  b.addBevelBox(0, 0.67, d / 2 - 0.07, w - 0.18, 0.09, 0.03, mul(k, 0.75), W, 0.01); for (const s of [-1, 1]) b.addBevelBox(s * (w / 2 - 0.08), 0.67, 0, 0.03, 0.09, d - 0.16, mul(k, 0.75), W, 0.01);
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.addLathe(x * (w / 2 - 0.08), z * (d / 2 - 0.08), [[0.022, 0, k], [0.028, 0.1, k], [0.034, 0.55, k], [0.045, 0.58, k], [0.045, 0.71, k]], 14, W);
}
export function piringNasi(b) {
  b.addLathe(0, 0, [[0.07, 0, C.white], [0.075, 0.01, C.white], [0.13, 0.026, C.white], [0.133, 0.030, [0.08, 0.26, 0.5]], [0.126, 0.031, [0.08, 0.26, 0.5]], [0.08, 0.017, C.white], [0, 0.016, C.white]], 40, KERAMIK);
  b.addGlobe(-0.02, 0.018, -0.01, 0.062, (la, lo, d) => ({ h: 0.12 * noise(d[0] * 14, d[1] * 14, d[2] * 14) - (d[1] < 0 ? 0.6 : 0.22), col: mul([0.82, 0.80, 0.74], 0.86 + 0.2 * noise(d[0] * 30, d[1] * 30, d[2] * 30)) }), 30, 18, [0.8, 0, 0]);
  for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.045 + rnd(i) * 0.03; b.at([-0.02 + Math.cos(a) * r, 0.027 + rnd(i, 2) * 0.01, -0.01 + Math.sin(a) * r], { ry: a * 3 }, () => b.addSphere(0, 0, 0, 0.007, 0.003, 0.003, [0.83, 0.81, 0.75], CAT, 6, 4)); }
  b.addGlobe(0.07, 0.03, 0.03, 0.036, (la, lo, d) => ({ h: 0.4 * noise(d[0] * 5, d[1] * 5, d[2] * 5) - (Math.abs(d[1]) > 0.5 ? 0.45 : 0), col: [0.42, 0.18, 0.05] }), 20, 12, [0.5, 0, 0]);
  for (let i = 0; i < 7; i++) b.addLeaf([0.02 + rnd(i) * 0.05, 0.028, 0.06 + rnd(i, 1) * 0.02], [Math.cos(i), 0.4, Math.sin(i)], 0.05, 0.022, [0.09, 0.34, 0.07], { flex: 0, phase: i });
  b.at([0.10, 0.035, -0.06], { ry: 0.7, rz: 0.16 }, () => { b.addSphere(-0.07, 0, 0, 0.026, 0.006, 0.018, C.steel, METAL, 12, 8); strut(b, [-0.05, 0, 0], [0.09, 0.006, 0], 0.004, C.steel); });
}
export function gelasTeh(b, teh = [0.42, 0.15, 0.03]) {
  b.addLathe(0, 0, [[0.028, 0, [0.6, 0.68, 0.7]], [0.031, 0.012, teh], [0.037, 0.085, mul(teh, 1.5)], [0.0372, 0.086, [0.62, 0.70, 0.72]], [0.040, 0.125, [0.68, 0.76, 0.78]], [0.037, 0.125, [0.68, 0.76, 0.78]], [0.034, 0.088, [0.5, 0.56, 0.58]], [0, 0.087, mul(teh, 1.2)]], 26, [0.06, 0.1, 0]);
  b.addBox(-0.014, 0.065, 0.034, 0.005, 0.07, 0.004, [0.84, 0.84, 0.84], [0.1, 0, 0.1]);
}
/** Ponsel rebah, layar ke atas. Layar menyala dibuat terpisah di `layarPonsel`. */
export function ponsel(b) { b.addBevelBox(0, 0.006, 0, 0.082, 0.012, 0.168, [0.05, 0.055, 0.07], [0.25, 0.3, 0], 0.005); b.addBox(0, 0.0124, 0, 0.074, 0.001, 0.158, [0.012, 0.013, 0.018], [0.08, 0.2, 0]); b.addBevelBox(0.0425, 0.007, -0.03, 0.003, 0.004, 0.024, C.steel, METAL, 0.001); }
export function layarPonsel(b) {
  const L = [1, 0, 0.55], q = (x, z, r, col, e = 0.55, y = 0.0142) => b.addLathe(x, z, [[r, y - 0.0006, col], [r, y, col], [0, y, col]], 26, [1, 0, e]);
  for (let i = 0; i < 8; i++) b.addBox(0, 0.0135, -0.0691 + i * 0.01975, 0.074, 0.0008, 0.01985, mix([0.04, 0.15, 0.36], [0.09, 0.03, 0.20], i / 7), L);
  q(0, -0.030, 0.021, [0.75, 0.42, 0.22]); q(0, -0.030, 0.018, [0.80, 0.58, 0.26], 0.55, 0.0145);
  for (const s of [-1, 1]) q(s * 0.0052, -0.0345, 0.0062, [0.75, 0.05, 0.05], 0.6, 0.0149); b.addTri([-0.0108, 0.0150, -0.0318], [0.0108, 0.0150, -0.0318], [0, 0.0150, -0.0185], [0.75, 0.05, 0.05], [1, 0, 0.6], [0, -1, 0]); // foto kontak: hati
  b.addBox(0, 0.0142, 0.003, 0.036, 0.0006, 0.004, [0.85, 0.88, 0.95], L); b.addBox(0, 0.0142, 0.011, 0.022, 0.0006, 0.0025, [0.45, 0.52, 0.7], L);
}
/** Tombol panggilan bundar dengan gagang telepon. */
export const tombol = (col, rz) => (b) => { b.addLathe(0, 0, [[0.0115, 0, col], [0.0115, 0.001, col], [0, 0.001, col]], 26, [1, 0, 0.75]); b.at([0, 0.0016, 0], { ry: rz }, () => { b.addTube([[-0.0055, 0, 0.002], [-0.003, 0, -0.0015], [0.003, 0, -0.0015], [0.0055, 0, 0.002]], [0.0023, 0.0012, 0.0012, 0.0023], [0.9, 0.9, 0.9], [1, 0, 0.7], 7); }); };
/** Gelombang dering: cincin tipis pipih radius 1. */
export const cincin = (col) => (b) => b.addLathe(0, 0, [[0.93, 0, mul(col, 0.15)], [0.98, 0.002, col], [1, 0, mul(col, 0.4)]], 48, [1, 0, 1]);

/** Tirai lipit menggantung dari y 0, lebar w, tinggi h. api = tepi hangus sobek. */
export const tirai = (w, h, col, hangus = false, seed = 1) => (b) => {
  const nx = 20, ny = 10, P = [];
  for (let i = 0; i <= nx; i++) { P.push([]); const u = i / nx, len = hangus ? h * (0.38 + 0.5 * noise(u * 7 + seed, 3, seed)) : h; for (let j = 0; j <= ny; j++) { const v = j / ny; P[i].push([(u - 0.5) * w * (1 - 0.10 * Math.sin(v * 3)), -v * len, Math.sin(u * 34 + seed) * 0.028 * (0.6 + v * 0.6)]); } }
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const v = (j + 0.5) / ny, f = 0.78 + 0.22 * Math.cos((i + 0.5) / nx * 34 + seed); let c = mul(col, f); if (!hangus && (j === 8)) c = mul([0.74, 0.70, 0.58], f); if (hangus) c = mix(c, HANGUS, Math.min(1, v * 1.7 + rnd(i + j * 9, seed) * 0.2));
    b.addTri(P[i][j], P[i][j + 1], P[i + 1][j + 1], c, KAIN, [0, -h / 2, -9]); b.addTri(P[i][j], P[i + 1][j + 1], P[i + 1][j], c, KAIN, [0, -h / 2, -9]);
  }
};
/** Jendela berteralis, kaca terang di luar dinding belakang. (0,0) = tengah, dinding di z 0. */
export function jendelaDapur(b, w, h, { luar = [0.62, 0.80, 0.90], glow = 0.9, frame = [0.74, 0.72, 0.66] } = {}) {
  luar = mul(luar, 0.3); glow = Math.min(2.4, glow * 3); // warna dasar gelap: jendela ikut padam bila emissiveScale turun
  b.addBox(0, 0, -0.10, w, h, 0.02, luar, [1, 0, glow]);
  for (let i = 0; i < 5; i++) { const s = 0.16 + rnd(i, 3) * 0.12; b.addSphere(-w / 2 + (i + 0.4) * w / 5, -h / 2 + s * 0.5, -0.088, s, s * 0.9, 0.004, mul([0.05, 0.13, 0.045], 0.8 + rnd(i) * 0.5), [1, 0, glow * 0.7], 14, 8); }
  for (const s of [-1, 1]) { b.addBevelBox(s * (w / 2 + 0.03), 0, -0.02, 0.08, h + 0.14, 0.18, frame, CAT, 0.014); b.addBevelBox(0, s * (h / 2 + 0.03), -0.02, w + 0.14, 0.08, 0.18, frame, CAT, 0.014); }
  b.addBevelBox(0, 0, -0.03, 0.045, h, 0.05, frame, CAT, 0.01); b.addBevelBox(0, h * 0.18, -0.03, w, 0.04, 0.05, frame, CAT, 0.01); b.addBevelBox(0, -h / 2 - 0.09, 0.05, w + 0.26, 0.05, 0.2, mul(frame, 1.05), CAT, 0.014);
  for (let i = 1; i < 6; i++) strut(b, [-w / 2 + (i * w) / 6, -h / 2, -0.055], [-w / 2 + (i * w) / 6, h / 2, -0.055], 0.006, C.iron);
}
/** Daun pintu depan kayu berpanel, dari dalam. Alas y 0, w x h, permukaan muka di z 0.05. */
export function pintuDepan(b, w = 0.96, h = 2.08) {
  const k = [0.30, 0.135, 0.06];
  for (const s of [-1, 1]) { b.addBevelBox(s * (w / 2 + 0.07), h / 2 + 0.26, 0, 0.14, h + 0.66, 0.2, mul(k, 0.72), W, 0.02); b.addBevelBox(s * (w / 2 + 0.07), 0.1, 0.02, 0.17, 0.2, 0.22, mul(k, 0.6), W, 0.02); }
  for (const y of [h + 0.05, h + 0.56]) b.addBevelBox(0, y, 0, w + 0.28, 0.1, 0.2, mul(k, 0.72), W, 0.02);
  b.addBox(0, h + 0.30, -0.05, w, 0.42, 0.02, [0.29, 0.24, 0.16], [1, 0, 2.3]); // kaca angin di atas pintu
  for (let i = 1; i < 7; i++) { const x = -w / 2 + (i * w) / 7; b.at([x, h + 0.30, 0], { rz: i % 2 ? 0.45 : -0.45 }, () => b.addBevelBox(0, 0, 0, 0.022, 0.5, 0.05, k, W, 0.006)); }
  b.addBevelBox(0, h / 2, -0.01, w - 0.01, h - 0.01, 0.06, mul(k, 0.8), W, 0.008);
  for (const s of [-1, 1]) b.addBevelBox(s * (w / 2 - 0.07), h / 2, 0.03, 0.13, h - 0.02, 0.05, k, W, 0.012); b.addBevelBox(0, h / 2, 0.03, 0.11, h - 0.04, 0.05, k, W, 0.012);
  for (const y of [0.11, 0.86, 1.42, h - 0.08]) b.addBevelBox(0, y, 0.029, w - 0.16, y < 0.2 ? 0.2 : 0.13, 0.05, mul(k, 0.96), W, 0.012);
  for (const s of [-1, 1]) for (const [y, q] of [[0.50, 0.50], [1.14, 0.36], [1.74, 0.42]]) b.addBevelBox(s * 0.205, y, 0.028, 0.19, q, 0.035, mul(k, 1.12), W, 0.03);
  for (const y of [0.28, 1.04, 1.84]) b.addCylinder(-w / 2 + 0.005, y, 0.05, 0.014, 0.12, 'y', [0.5, 0.36, 0.12], METAL, 10);
  const kn = [0.62, 0.44, 0.15], X = w / 2 - 0.075; b.addBevelBox(X, 1.0, 0.058, 0.055, 0.24, 0.012, kn, METAL, 0.005); b.addTube([[X, 1.03, 0.06], [X, 1.03, 0.105], [X - 0.02, 1.03, 0.112], [X - 0.13, 1.025, 0.108]], [0.013, 0.012, 0.012, 0.009], kn, METAL, 10);
  b.addCylinder(X, 0.94, 0.068, 0.010, 0.03, 'z', C.iron, METAL, 10); b.addTube([[X, 0.94, 0.08], [X, 0.94, 0.11]], 0.005, C.steel, METAL, 6); b.at([X, 0.94, 0.112], {}, () => b.addSphere(0, 0, 0, 0.004, 0.016, 0.014, C.steel, METAL, 10, 8)); b.addTube([[X, 0.925, 0.112], [X + 0.008, 0.88, 0.112]], 0.003, C.steel, METAL, 5); b.addSphere(X + 0.01, 0.86, 0.112, 0.016, 0.022, 0.008, [0.65, 0.12, 0.08], CAT, 10, 8);
  b.addBevelBox(X - 0.02, 1.27, 0.062, 0.10, 0.025, 0.02, kn, METAL, 0.005); disc(b, 0, 1.60, 0.055, 0.014, kn, METAL, 14);
  for (let i = 0; i < 9; i++) strut(b, [0.02 + rnd(i) * 0.34 - 0.2, 0.30 + rnd(i, 2) * 0.34, 0.056], [0.03 + rnd(i) * 0.34 - 0.2, 0.18 + rnd(i, 2) * 0.32, 0.057], 0.0025, [0.52, 0.32, 0.18], W, 4); // bekas cakaran
}
export function keset(b, w = 0.86, d = 0.5) {
  b.addBevelBox(0, 0.012, 0, w, 0.022, d, [0.24, 0.14, 0.07], KAIN, 0.008); for (let i = 0; i < 9; i++) b.addBevelBox(0, 0.026, -d / 2 + 0.05 + i * (d - 0.1) / 8, w - 0.10, 0.008, 0.030, i % 4 === 1 ? [0.50, 0.12, 0.07] : [0.40, 0.26, 0.13], KAIN, 0.003);
  for (let i = 0; i < 26; i++) for (const s of [-1, 1]) strut(b, [s * w / 2, 0.012, -d / 2 + (i + 0.5) * d / 26], [s * (w / 2 + 0.035 + rnd(i) * 0.012), 0.005, -d / 2 + (i + 0.5 + rnd(i, 2) * 0.6) * d / 26], 0.004, [0.42, 0.28, 0.14], KAIN, 4);
}
/** Satu sepatu kets, ujung ke +z, panjang 0.27. */
export function sepatu(b, col = [0.65, 0.12, 0.08], s = 1) {
  b.at([0, 0, 0], { s }, () => {
    b.addBevelBox(0, 0.016, 0, 0.094, 0.030, 0.27, C.white, CAT, 0.013);
    b.addGlobe(0, 0.03, 0.055, 0.05, (la, lo, d) => ({ h: d[1] < 0 ? -0.35 : (d[2] > 0 ? d[2] * 0.7 : 0.1), col: d[2] > 0.72 ? C.white : col }), 22, 14, KAIN);
    b.addTube([[0, 0.062, -0.085], [0, 0.074, -0.03], [0, 0.066, 0.03]], [0.046, 0.043, 0.038], col, KAIN, 12); b.at([0, 0.094, -0.066], { rx: -0.12 }, () => b.addLathe(0, 0, [[0.045, -0.03, col], [0.041, 0.012, mul(col, 1.15)], [0.035, 0.012, mul(col, 0.5)], [0.033, -0.01, [0.03, 0.03, 0.03]], [0, -0.01, [0.03, 0.03, 0.03]]], 18, KAIN));
    for (let i = 0; i < 4; i++) strut(b, [-0.026, 0.104 - i * 0.006, -0.018 + i * 0.022], [0.026, 0.106 - i * 0.006, -0.010 + i * 0.022], 0.0045, C.white, KAIN, 5);
  });
}
export function sandal(b, col = [0.08, 0.28, 0.5]) { b.addSphere(0, 0.010, 0.04, 0.05, 0.012, 0.085, mul(col, 0.7), CAT, 18, 8); b.addSphere(0, 0.010, -0.06, 0.04, 0.012, 0.065, mul(col, 0.7), CAT, 18, 8); for (const s of [-1, 1]) b.addTube([[0, 0.015, 0.075], [s * 0.022, 0.05, 0.04], [s * 0.042, 0.015, -0.02]], 0.007, col, CAT, 7); }
export function mangkukAnjing(b, col = [0.62, 0.11, 0.07]) {
  b.addLathe(0, 0, [[0.145, 0, C.rubber], [0.148, 0.010, col], [0.118, 0.070, col], [0.110, 0.078, BAJA], [0.102, 0.074, BAJA], [0.088, 0.028, mul(BAJA, 0.8)], [0, 0.024, mul(BAJA, 0.9)]], 38, [0.3, 0.3, 0]);
  b.at([0, 0.040, 0.137], { rx: -0.46 }, () => { b.addSphere(0, -0.006, 0, 0.013, 0.010, 0.004, C.white, CAT, 12, 6); for (let i = 0; i < 4; i++) b.addSphere(-0.017 + i * 0.0113, 0.006 + (i % 3 ? 0.006 : 0), 0, 0.0045, 0.0055, 0.003, C.white, CAT, 8, 5); });
  for (let i = 0; i < 5; i++) b.addSphere(Math.cos(i * 2.2) * 0.05 * rnd(i), 0.029, Math.sin(i * 2.2) * 0.06 * rnd(i, 2), 0.006, 0.004, 0.006, [0.30, 0.15, 0.06], CAT, 7, 5);
}
/** Tali tuntun dan payung di gantungan dinding. */
export function gantungan(b) {
  b.addBevelBox(0, 0, 0.02, 0.62, 0.09, 0.03, C.wood, W, 0.01); for (const x of [-0.22, 0, 0.22]) b.addTube([[x, 0, 0.03], [x, -0.03, 0.075], [x, 0.01, 0.10]], 0.008, [0.5, 0.36, 0.12], METAL, 7);
  const m = [0.60, 0.10, 0.07]; b.addTube([[-0.22, 0, 0.085], [-0.27, -0.25, 0.06], [-0.23, -0.52, 0.055], [-0.17, -0.27, 0.06], [-0.215, 0.0, 0.085]], 0.009, m, KAIN, 7); b.at([-0.23, -0.60, 0.055], { rx: Math.PI / 2 }, () => b.addLathe(0, 0, [[0.072, -0.012, m], [0.078, 0, m], [0.072, 0.012, m], [0.066, 0, m], [0.072, -0.012, m]], 26, KAIN)); b.addSphere(-0.23, -0.685, 0.055, 0.014, 0.018, 0.005, [0.6, 0.44, 0.15], METAL, 10, 7);
  b.addTube([[0.22, 0.02, 0.085], [0.25, -0.02, 0.08], [0.22, -0.12, 0.07], [0.22, -0.2, 0.07]], 0.010, C.wood, W, 8); b.addLathe(0.22, 0.07, [[0.006, -0.72, C.steel], [0.018, -0.62, [0.07, 0.18, 0.36]], [0.040, -0.28, [0.07, 0.18, 0.36]], [0.022, -0.18, [0.07, 0.18, 0.36]], [0, -0.17, C.iron]], 9, KAIN);
}
/** Pot tanaman layu. */
export function tanamanLayu(b) {
  b.addLathe(0, 0, [[0.11, 0, mul(TERAKOTA, 0.8)], [0.15, 0.24, TERAKOTA], [0.17, 0.25, TERAKOTA], [0.17, 0.30, TERAKOTA], [0.145, 0.30, TERAKOTA], [0.14, 0.27, C.soil], [0, 0.275, C.soil]], 28, [0.9, 0, 0]);
  for (let i = 0; i < 11; i++) { const a = i * 2.4, r = 0.18 + rnd(i) * 0.16, h = 0.62 + rnd(i, 2) * 0.35, x = Math.cos(a), z = Math.sin(a), k = mix([0.30, 0.20, 0.07], [0.26, 0.30, 0.09], rnd(i, 4)); b.addRibbon([[x * 0.03, 0.27, z * 0.03], [x * r * 0.4, h * 0.86, z * r * 0.4], [x * r * 0.9, h * 0.9, z * r * 0.9], [x * r * 1.3, h * 0.58, z * r * 1.3], [x * r * 1.36, h * 0.36, z * r * 1.36]], [0.02, 0.045, 0.075, 0.06, 0.008], k, { fold: 0.3, flex: 0.004, phase: i }); }
  for (let i = 0; i < 5; i++) b.addLeaf([-0.3 + rnd(i) * 0.6, 0.008, 0.12 + rnd(i, 1) * 0.22], [Math.cos(i * 2), 0.05, Math.sin(i * 2)], 0.13, 0.045, [0.34, 0.20, 0.07], { flex: 0 });
}

/** Rumah kampung beratap genteng, teras bertiang, muka +z. hangus = dinding gosong dan atap tinggal kaso. */
export function rumahKampung(b, { w = 4.2, d = 3.6, h = 2.6, wall = [0.62, 0.56, 0.40], pintu = [0.10, 0.28, 0.26], hangus = false, nyala = 0.0, seed = 1 } = {}) {
  const f = d / 2, k = hangus ? 0.30 : 1, tembok = hangus ? mix(wall, HANGUS, 0.72) : wall, kayu = hangus ? HANGUS : [0.70, 0.68, 0.60], kaca = hangus ? [1.0, 0.36, 0.06] : nyala ? [1, 0.68, 0.32] : [0.05, 0.08, 0.13], G = hangus ? 1.5 : nyala || 0.02;
  b.addBevelBox(0, 0.10, 0.5, w + 0.3, 0.22, d + 1.3, mul(C.stone, hangus ? 0.5 : 0.9), STONE_M, 0.03);
  b.addBevelBox(0, h / 2 + 0.2, 0, w, h, d, tembok, PLESTER, 0.03); b.addBevelBox(0, 0.42, 0, w + 0.05, 0.42, d + 0.05, mul(tembok, 0.55), [0.9, 0, 0, 'bata'], 0.02);
  for (const s of [-1, 1]) { b.addTri([s * w / 2, h + 0.18, -f], [s * w / 2, h + 0.18, f], [s * w / 2, h + 1.42, 0], mul(tembok, 0.92), PLESTER, [0, h, 0]); }
  // jendela dan pintu: kusen, kaca, sekat, ambang
  const jendela = (x, z, ry, W2 = 0.95) => b.at([x, 1.45, z], { ry }, () => { b.addBevelBox(0, 0, 0.02, W2 + 0.16, 1.16, 0.12, kayu, W, 0.02); b.addBox(0, 0, 0.085, W2, 1.0, 0.01, kaca, [0.2, 0, G]); for (const q of [-1, 0, 1]) b.addBox(q * W2 / 3.0, 0, 0.10, 0.04, 1.0, 0.03, kayu, W); b.addBox(0, 0.22, 0.10, W2, 0.04, 0.03, kayu, W); b.addBevelBox(0, -0.63, 0.09, W2 + 0.26, 0.08, 0.22, mul(kayu, 0.85), W, 0.02);
    if (hangus) for (let i = 0; i < 6; i++) b.addTri([-W2 / 2 + i * W2 / 6, 0.56, 0.082], [-W2 / 2 + (i + 1.3) * W2 / 6, 0.56, 0.082], [-W2 / 2 + (i + 0.6) * W2 / 6, 0.8 + rnd(i, seed) * 0.35, 0.03], HANGUS, [1, 0, 0], [0, 0, -9]); });
  jendela(w * 0.24, f, 0); jendela(-w / 2, 0.1, -Math.PI / 2, 0.8); jendela(w / 2, 0.1, Math.PI / 2, 0.8);
  b.addBevelBox(-w * 0.22, 1.24, f + 0.03, 1.02, 2.12, 0.12, kayu, W, 0.02); b.addBevelBox(-w * 0.22, 1.20, f + 0.08, 0.84, 1.98, 0.05, hangus ? HANGUS : pintu, W, 0.012); for (const y of [0.72, 1.6]) for (const s of [-1, 1]) b.addBevelBox(-w * 0.22 + s * 0.2, y, f + 0.108, 0.28, 0.66, 0.02, hangus ? mul(HANGUS, 1.6) : mul(pintu, 1.3), W, 0.012); b.addSphere(-w * 0.22 + 0.34, 1.16, f + 0.13, 0.03, 0.03, 0.03, [0.6, 0.42, 0.15], METAL, 8, 6);
  // teras: tiang, balok, atap miring
  for (const x of [-w / 2 + 0.16, 0, w / 2 - 0.16]) { b.addBevelBox(x, 0.36, f + 0.98, 0.26, 0.4, 0.26, mul(tembok, 0.6), STONE_M, 0.03); b.addBevelBox(x, 1.3, f + 0.98, 0.13, 1.8, 0.13, mul(kayu, 0.95), W, 0.02); }
  b.addBevelBox(0, 2.22, f + 0.98, w + 0.1, 0.13, 0.13, kayu, W, 0.02);
  const tile = (c, i, j) => mul(c, 0.76 + rnd(i * 7 + j, seed) * 0.42);
  const genteng = (y0, z0, y1, z1, rows, bolong) => { const n = Math.round((w + 0.7) / 0.27), a = Math.atan2(y1 - y0, z0 - z1), L = Math.hypot(y1 - y0, z0 - z1) / rows; for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) { if (bolong && noise(i * 0.42 + seed, r * 0.5, seed) > 0.40) continue; const u = (r + 0.5) / rows; b.at([-(w + 0.7) / 2 + (i + 0.5) * 0.27, y0 + (y1 - y0) * u + 0.05, z0 + (z1 - z0) * u], { rx: a - 0.05 * Math.sign(z0 - z1) }, () => b.addBevelBox(0, 0, 0, 0.255, 0.05, L * 1.12, tile(hangus ? mix(TERAKOTA, HANGUS, 0.75) : TERAKOTA, i, r), [0.9, 0, 0], 0.02)); } };
  const RY = h + 1.5, EY = h + 0.02, E = f + 0.38;
  const miring = (sg) => { const n = Math.round((w + 0.7) / 0.27), rows = 7, a = Math.atan2(RY - EY, E), L = Math.hypot(RY - EY, E) / rows; for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) { if (hangus && noise(i * 0.42 + seed, r * 0.5, sg + seed) > 0.42) continue; const u = (r + 0.5) / rows; b.at([-(w + 0.7) / 2 + (i + 0.5) * 0.27, EY + (RY - EY) * u + 0.04, sg * E * (1 - u)], { rx: sg * a }, () => b.addBevelBox(0, 0, 0, 0.255, 0.05, L * 1.14, tile(hangus ? mix(TERAKOTA, HANGUS, 0.75) : TERAKOTA, i, r + 9), [0.9, 0, 0], 0.02)); } };
  miring(1); miring(-1); genteng(2.26, f + 1.32, h + 0.12, f + 0.02, 4, hangus);
  for (let i = 0; i <= 8; i++) { const x = -w / 2 - 0.28 + i * (w + 0.56) / 8; for (const s of [-1, 1]) strut(b, [x, EY - 0.05, s * E], [x, RY - 0.05, 0], 0.035, hangus ? HANGUS : C.wood, W, 5); }
  if (!hangus) for (let i = 0; i < 14; i++) b.at([-(w + 0.7) / 2 + (i + 0.5) * (w + 0.7) / 14, RY + 0.04, 0], {}, () => b.addSphere(0, 0, 0, 0.21, 0.09, 0.13, tile(TERAKOTA, i, 40), [0.9, 0, 0], 10, 6));
  else b.addBevelBox(0, RY - 0.02, 0, w + 0.6, 0.1, 0.1, HANGUS, W, 0.02);
  for (const s of [-1, 1]) b.addBevelBox(0, EY - 0.05, s * (E + 0.03), w + 0.74, 0.13, 0.04, hangus ? HANGUS : mul(kayu, 0.8), W, 0.01);
}
/** Titik api di rumahKampung: [x, y, z, ukuran, mulai menyala 0..1]. */
export const TITIK_API = [[1.0, 1.7, 1.95, 0.9, 0], [1.0, 2.3, 2.1, 1.0, 0.12], [2.2, 1.7, 0.1, 0.9, 0.18], [0.9, 3.3, 1.0, 1.5, 0.25], [1.7, 3.5, 0.3, 1.7, 0.35], [0.0, 3.8, 0.4, 1.9, 0.45], [-0.9, 3.7, 0.3, 1.8, 0.55], [-0.9, 2.0, 2.0, 1.1, 0.6], [-1.8, 3.4, 0.6, 1.6, 0.7], [0.4, 3.2, -1.0, 1.6, 0.6], [-1.3, 2.7, 1.9, 1.0, 0.75], [1.7, 2.9, 1.9, 1.0, 0.65]];
export function tiangListrik(b, h = 6) {
  b.addLathe(0, 0, [[0.16, 0, C.stone], [0.12, 0.3, C.stone], [0.08, h, mul(C.stone, 1.2)], [0, h + 0.02, C.stone]], 14, [0.9, 0, 0, 'beton']);
  for (const y of [h - 0.35, h - 0.9]) { b.addBevelBox(0, y, 0, 1.3, 0.09, 0.09, C.wood, W, 0.015); for (const x of [-0.55, -0.2, 0.2, 0.55]) b.addLathe(x, 0, [[0.03, y + 0.04, C.iron], [0.05, y + 0.08, C.white], [0.03, y + 0.12, C.white], [0.045, y + 0.16, C.white], [0, y + 0.19, C.white]], 10, KERAMIK); }
}
