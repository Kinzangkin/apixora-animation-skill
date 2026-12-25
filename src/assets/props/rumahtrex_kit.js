// Isi rumah T-Rex: ruang dapur + ruang tamu, kulkas yang bisa dikosongkan, kandang yang meledak, timbangan, papan tinggi badan, balon pikiran, pekarangan.
import { kompor, panci, rakBumbu, jendelaDapur, keset, tirai } from './dapur_kit.js';
import { crown } from './plants_kit.js';
import { C, METAL, PAINT, W, disc, mul, rnd, strut } from './parts.js';
import { cl, debu, lp, sm, WARNA, RUMAH } from './rumahtrex_runtuh.js';

const F = 0.06, PL = [0.9, 0, 0, 'plester'], KAIN = [0.95, 0, 0], KERAMIK = [0.25, 0, 0], KREM = [0.72, 0.58, 0.36], HIJAU = [0.30, 0.44, 0.34], KAYU = [0.40, 0.23, 0.11], CAT2 = [0.4, 0, 0];
export const ZB = -2.6, PINTU_X = 2.2, KULKAS = [-0.95, F, ZB + 0.42], TINGGI = 2.95;

/** Ruang x -4.4..4.4, dinding belakang z -2.6 dengan lubang pintu depan di x 2.2. Kiri dapur, kanan ruang tamu. */
export function ruangan(b) {
  const [X0, X1] = [-4.4, 4.4], q = (x0, x1, y0, y1, c = KREM) => b.addBox((x0 + x1) / 2, F + (y0 + y1) / 2, ZB - 0.09, x1 - x0, y1 - y0, 0.18, c, PL), L = PINTU_X - RUMAH.pw / 2, R = PINTU_X + RUMAH.pw / 2;
  b.addBox(0, F - 0.53, 1.38, 8.8, 1, 8.1, [0.2, 0.12, 0.07]);
  for (let i = 0; i < 44; i++) for (let j = 0; j < 6; j++) b.addBevelBox(X0 + (i + 0.5) * 0.2, F - 0.02, ZB + 0.8 + (j - 1) * 1.6 + (i % 3) * 0.5 + 0.3, 0.194, 0.04, 1.594, mul([0.40, 0.22, 0.105], 0.78 + rnd(i * 9 + j) * 0.42), [0.45, 0, 0, 'auto'], 0.006);
  // dinding: jendela dapur di x -2.75, pintu di 2.2
  q(X0, -3.35, 0, TINGGI); q(-3.35, -2.15, 0, 1.22); q(-3.35, -2.15, 2.28, TINGGI); q(-2.15, L, 0, TINGGI); q(L, R, RUMAH.ph, TINGGI); q(R, X1, 0, TINGGI);
  b.at([-2.75, F + 1.75, ZB], {}, () => jendelaDapur(b, 1.2, 1.06, { glow: 0.62 }));
  const panel = (x0, x1) => { const n = Math.round((x1 - x0) / 0.16); for (let i = 0; i < n; i++) b.addBevelBox(x0 + (i + 0.5) * (x1 - x0) / n, F + 0.52, ZB + 0.012, (x1 - x0) / n - 0.008, 0.98, 0.03, mul(HIJAU, 0.92 + rnd(i, 4) * 0.16), W, 0.006); b.addBevelBox((x0 + x1) / 2, F + 1.03, ZB + 0.03, x1 - x0, 0.06, 0.08, [0.70, 0.64, 0.50], W, 0.012); b.addBevelBox((x0 + x1) / 2, F + 0.07, ZB + 0.025, x1 - x0, 0.14, 0.05, [0.70, 0.64, 0.50], W, 0.012); };
  panel(-0.5, L - 0.16); panel(R + 0.16, X1); b.addBevelBox(0, F + TINGGI - 0.06, ZB + 0.03, 8.8, 0.12, 0.08, [0.70, 0.64, 0.50], W, 0.015);
  // dapur: lemari bawah, meja, kompor, ubin, rak
  const T = F + 0.92, a = -4.35, c = -1.45; b.addBevelBox((a + c) / 2, T - 0.03, ZB + 0.33, c - a, 0.06, 0.70, [0.30, 0.17, 0.085], [0.4, 0, 0, 'auto'], 0.015); b.addBox((a + c) / 2, F + 0.45, ZB + 0.30, c - a - 0.04, 0.84, 0.56, mul(WARNA.TOSKA, 0.8)); b.addBox((a + c) / 2, F + 0.05, ZB + 0.32, c - a - 0.04, 0.1, 0.56, [0.05, 0.04, 0.04]);
  for (let i = 0; i < 6; i++) { const x = a + (i + 0.5) * (c - a) / 6; b.addBevelBox(x, F + 0.40, ZB + 0.60, 0.45, 0.56, 0.035, mul(WARNA.TOSKA, 1.6), W, 0.012); b.addBevelBox(x, F + 0.40, ZB + 0.618, 0.31, 0.42, 0.02, mul(WARNA.TOSKA, 2.1), W, 0.018); b.addBevelBox(x, F + 0.79, ZB + 0.60, 0.45, 0.17, 0.035, mul(WARNA.TOSKA, 1.6), W, 0.012); b.addSphere(x, F + 0.79, ZB + 0.635, 0.02, 0.02, 0.02, [0.62, 0.44, 0.15], METAL, 10, 7); b.addSphere(x + (i % 2 ? -0.17 : 0.17), F + 0.62, ZB + 0.635, 0.018, 0.018, 0.018, [0.62, 0.44, 0.15], METAL, 10, 7); }
  for (let i = 0; i < 18; i++) for (let j = 0; j < 2; j++) b.addBevelBox(a + 0.08 + i * 0.162, T + 0.085 + j * 0.162, ZB + 0.01, 0.154, 0.154, 0.02, (i + j) % 2 ? [0.72, 0.70, 0.62] : [0.55, 0.20, 0.10], KERAMIK, 0.006);
  b.at([-1.86, T, ZB + 0.34], {}, () => kompor(b)); b.at([-1.70, T + 0.20, ZB + 0.33], {}, () => panci(b, [0.62, 0.12, 0.07]));
  b.addBevelBox(-2.75, T + 0.004, ZB + 0.34, 0.62, 0.02, 0.46, C.steel, METAL, 0.01); b.addBox(-2.75, T + 0.016, ZB + 0.35, 0.5, 0.004, 0.34, [0.10, 0.11, 0.12], METAL); b.addTube([[-2.75, T, ZB + 0.09], [-2.75, T + 0.26, ZB + 0.09], [-2.75, T + 0.31, ZB + 0.17], [-2.75, T + 0.25, ZB + 0.25]], 0.015, C.steel, METAL, 10);
  b.at([-1.85, F + 1.88, ZB], {}, () => rakBumbu(b, 0.7));
  // ruang tamu: lukisan ayam, karpet, kursi berlengan, lampu
  lukisan(b, 3.42, F + 1.75); b.at([PINTU_X, F, ZB + 0.55], {}, () => keset(b));
  for (const [r, col] of [[1.35, [0.46, 0.10, 0.07]], [1.2, [0.70, 0.56, 0.34]], [1.08, [0.46, 0.10, 0.07]], [0.7, [0.70, 0.56, 0.34]], [0.62, [0.09, 0.24, 0.28]]]) b.at([0.55, F + 0.002 + (1.4 - r) * 0.004, 0.1], { s: [1, 1, 0.72] }, () => b.addLathe(0, 0, [[r, 0, col], [r - 0.01, 0.016, col], [0, 0.016, col]], 48, KAIN));
  b.at([3.55, F, -1.45], { ry: -0.6 }, () => kursiEmpuk(b)); b.at([3.95, F, -2.2], {}, () => { b.addLathe(0, 0, [[0.17, 0, C.iron], [0.16, 0.03, C.iron], [0.02, 0.05, C.iron], [0.016, 1.5, [0.5, 0.36, 0.12]], [0, 1.5, C.iron]], 24, METAL); b.addLathe(0, 0, [[0.27, 1.38, [0.95, 0.72, 0.42]], [0.15, 1.78, [0.95, 0.76, 0.5]], [0, 1.78, [0.6, 0.5, 0.3]]], 28, [0.9, 0, 0.45]); });
}
/** Lukisan keluarga: potret ayam. */
function lukisan(b, x, y) { b.at([x, y, ZB + 0.02], { rz: -0.03 }, () => { b.addBevelBox(0, 0, 0, 0.62, 0.74, 0.05, [0.46, 0.30, 0.10], W, 0.02); b.addBox(0, 0, 0.027, 0.50, 0.62, 0.004, [0.20, 0.36, 0.40]); const w = [0.74, 0.70, 0.62]; b.addSphere(0, -0.17, 0.03, 0.17, 0.14, 0.006, w, CAT2, 22, 12); b.addSphere(0.05, 0.02, 0.032, 0.075, 0.13, 0.006, w, CAT2, 20, 12); for (let i = 0; i < 3; i++) b.addSphere(0.0 + i * 0.045, 0.16 - Math.abs(i - 1) * 0.02, 0.033, 0.03, 0.045, 0.005, [0.62, 0.05, 0.04], CAT2, 12, 8); b.addTri([0.11, 0.06, 0.04], [0.11, 0.0, 0.04], [0.19, 0.025, 0.04], [0.80, 0.42, 0.05], CAT2, [0, 0, -1]); b.addSphere(0.07, 0.06, 0.04, 0.013, 0.016, 0.004, [0.02, 0.02, 0.02], CAT2, 10, 7); }); }
function kursiEmpuk(b) { const k = [0.62, 0.30, 0.07]; b.addBevelBox(0, 0.26, 0, 0.82, 0.26, 0.74, mul(k, 0.8), KAIN, 0.06); b.addBevelBox(0, 0.44, 0.05, 0.58, 0.16, 0.62, mul(k, 1.12), KAIN, 0.06); b.at([0, 0.72, -0.31], { rx: -0.16 }, () => { b.addBevelBox(0, 0, 0, 0.78, 0.78, 0.18, k, KAIN, 0.07); for (const x of [-0.2, 0, 0.2]) for (const y of [0, 0.18]) b.addSphere(x, y, 0.09, 0.02, 0.02, 0.012, mul(k, 0.5), KAIN, 10, 6); }); for (const s of [-1, 1]) { b.addBevelBox(s * 0.38, 0.46, 0.02, 0.17, 0.42, 0.74, k, KAIN, 0.07); for (const z of [-0.28, 0.3]) b.addLathe(s * 0.32, z, [[0.022, 0, C.wood], [0.035, 0.14, C.wood]], 12, W); } }
export function ruangTutup(b) { for (const s of [-1, 1]) b.addBox(s * 4.5, F + TINGGI / 2, 1.4, 0.2, TINGGI, 8, mul(KREM, 0.94), PL); b.addBox(0, F + TINGGI + 0.05, 1.4, 9.2, 0.1, 8, [0.62, 0.56, 0.44], W); for (let i = 0; i < 6; i++) b.addBevelBox(0, F + TINGGI - 0.06, ZB + 0.7 + i * 1.2, 8.8, 0.13, 0.13, KAYU, W, 0.02); b.addBevelBox(-3.42, F + 1.8, ZB + 0.06, 0.02, 0.02, 0.02, KAYU); }

/** Isi kulkas: [x, y, z, pembuat]. Satu per satu hilang ketika `kosong` naik. */
const botol = (col, tutup, h = 0.24) => (b) => b.addLathe(0, 0, [[0.038, 0, col], [0.042, h * 0.6, col], [0.018, h * 0.82, col], [0.018, h * 0.94, tutup], [0, h, tutup]], 18, [0.2, 0.05, 0]);
const ISI = [
  [-0.24, 0.13, 0.02, (b) => { for (let i = 0; i < 9; i++) b.at([0, 0.13, 0], { ry: i * 0.698 }, () => b.addSphere(0, 0, 0.02, 0.028, 0.13, 0.115, i % 2 ? [0.06, 0.22, 0.05] : [0.20, 0.42, 0.09], [0.35, 0, 0], 12, 12)); }],
  [0.16, 0.13, 0.05, (b) => { b.addBevelBox(0, 0.012, 0, 0.36, 0.02, 0.24, C.white, KERAMIK, 0.008); b.at([-0.02, 0.10, 0], { rz: H }, () => b.addLathe(0, 0, [[0, -0.15, [0.52, 0.17, 0.09]], [0.075, -0.11, [0.52, 0.17, 0.09]], [0.10, 0, [0.58, 0.20, 0.10]], [0.07, 0.10, [0.62, 0.30, 0.17]], [0.03, 0.13, [0.75, 0.7, 0.6]], [0.026, 0.19, [0.78, 0.73, 0.62]], [0, 0.20, [0.78, 0.73, 0.62]]], 24, [0.35, 0, 0])); }],
  [-0.26, 0.66, 0.02, (b) => { b.addBevelBox(0, 0.11, 0, 0.11, 0.22, 0.11, C.white, CAT2, 0.008); b.addBox(0, 0.10, 0.056, 0.112, 0.09, 0.002, [0.08, 0.26, 0.55], CAT2); b.at([0, 0.235, 0], { rx: 0 }, () => b.addBevelBox(0, 0, 0, 0.112, 0.045, 0.02, C.white, CAT2, 0.006)); }],
  [-0.10, 0.66, 0.0, (b) => { b.addTri([-0.02, 0, 0.12], [0.16, 0, -0.05], [-0.10, 0, -0.10], [0.8, 0.55, 0.1], CAT2, [0, 1, 0]); for (const [y] of [[0.10]]) { b.addTri([-0.02, y, 0.12], [0.16, y, -0.05], [-0.10, y, -0.10], [0.82, 0.55, 0.10], CAT2, [0, -1, 0]); b.addQuad([-0.02, 0, 0.12], [0.16, 0, -0.05], [0.16, y, -0.05], [-0.02, y, 0.12], [0.69, 0, 0.73], [0.82, 0.58, 0.14], CAT2); b.addQuad([-0.10, 0, -0.10], [-0.02, 0, 0.12], [-0.02, y, 0.12], [-0.10, y, -0.10], [-0.94, 0, 0.34], [0.78, 0.5, 0.1], CAT2); } }],
  [0.20, 0.66, 0.02, (b) => { b.addLathe(0, 0, [[0.14, 0, C.white], [0.15, 0.012, C.white], [0.115, 0.014, C.white], [0.115, 0.10, [0.70, 0.34, 0.36]], [0.10, 0.125, [0.78, 0.66, 0.6]], [0, 0.13, [0.78, 0.66, 0.6]]], 32, CAT2); for (let i = 0; i < 6; i++) b.addSphere(Math.cos(i * 1.047) * 0.075, 0.14, Math.sin(i * 1.047) * 0.075, 0.018, 0.02, 0.018, [0.62, 0.03, 0.04], [0.25, 0, 0], 10, 8); }],
  [-0.27, 1.04, 0.0, botol([0.62, 0.05, 0.03], C.white)], [-0.16, 1.04, 0.05, botol([0.75, 0.48, 0.05], [0.5, 0.05, 0.03], 0.21)],
  [0.0, 1.04, 0.0, (b) => { for (let i = 0; i < 6; i++) b.addTube([[-0.03 + i * 0.022, 0.03, 0.08], [-0.02 + i * 0.022, 0.05 + (i % 2) * 0.03, 0], [-0.03 + i * 0.022, 0.03, -0.08]], 0.024, [0.55, 0.15, 0.09], [0.35, 0, 0], 10); }],
  [0.17, 1.04, 0.02, (b) => b.addLathe(0, 0, [[0.055, 0, [0.42, 0.08, 0.16]], [0.06, 0.09, [0.42, 0.08, 0.16]], [0.05, 0.11, [0.42, 0.08, 0.16]], [0.056, 0.112, [0.75, 0.7, 0.55]], [0.056, 0.14, [0.75, 0.7, 0.55]], [0, 0.142, [0.75, 0.7, 0.55]]], 22, [0.18, 0, 0])],
  [0.29, 1.04, 0.02, (b) => { for (let i = 0; i < 2; i++) b.addLathe(0, -0.04 + i * 0.09, [[0.03, 0, C.steel], [0.034, 0.01, i ? [0.6, 0.05, 0.04] : [0.05, 0.3, 0.5]], [0.034, 0.11, i ? [0.6, 0.05, 0.04] : [0.05, 0.3, 0.5]], [0.028, 0.122, C.steel], [0, 0.12, C.steel]], 18, [0.25, 0.4, 0]); }],
  [0.22, 0.42, 0.02, (b) => crown(b, { center: [0, 0.07, 0], r: [0.11, 0.09, 0.11], n: 60, len: 0.12, wid: 0.09, col: [0.26, 0.50, 0.12], flex: 0, seed: 4 })],
];
const H = Math.PI / 2, KW = 0.92, KD = 0.70, KH = 1.98;
const badanKulkas = (b) => { // rongga terbuka: y 0.10..1.44, beku di atasnya
  const m = [0.62, 0.72, 0.70], d = [0.72, 0.76, 0.78], P = [0.28, 0.08, 0];
  for (const s of [-1, 1]) { b.addBevelBox(s * (KW / 2 - 0.035), KH / 2, 0, 0.07, KH, KD, m, P, 0.025); b.addBox(s * (KW / 2 - 0.073), 0.78, 0, 0.006, 1.32, KD - 0.06, d, KERAMIK); }
  b.addBevelBox(0, KH / 2, -KD / 2 + 0.03, KW - 0.02, KH - 0.02, 0.05, m, P, 0.015); b.addBox(0, 0.78, -KD / 2 + 0.06, KW - 0.14, 1.32, 0.01, d, [0.4, 0, 0.10]); b.addBevelBox(0, 0.06, 0, KW, 0.12, KD, m, P, 0.02); b.addBevelBox(0, 1.49, 0, KW - 0.04, 0.10, KD - 0.02, m, P, 0.015); b.addBevelBox(0, KH - 0.03, 0, KW, 0.06, KD, m, P, 0.025);
  b.addBevelBox(0, 1.735, KD / 2 + 0.03, KW - 0.01, 0.45, 0.06, mul(m, 1.1), P, 0.028); b.addTube([[-0.36, 1.60, KD / 2 + 0.06], [-0.36, 1.60, KD / 2 + 0.11], [-0.36, 1.84, KD / 2 + 0.11], [-0.36, 1.84, KD / 2 + 0.06]], 0.014, C.steel, METAL, 9);
  for (const [x, y, c] of [[0.05, 1.80, [0.7, 0.12, 0.08]], [0.22, 1.72, [0.75, 0.5, 0.06]], [0.30, 1.86, [0.08, 0.4, 0.2]]]) disc(b, x, y, KD / 2 + 0.06, 0.03, c, CAT2, 16);
  b.addBevelBox(-0.05, KH + 0.11, 0, 0.36, 0.22, 0.34, C.woodLight, W, 0.02); b.addLathe(0.28, 0, [[0.10, KH, [0.6, 0.12, 0.08]], [0.11, KH + 0.24, [0.6, 0.12, 0.08]], [0.115, KH + 0.25, C.white], [0, KH + 0.31, C.white]], 24, PAINT);
};
const pintuKulkas = (b) => { // engsel kiri di x 0, daun ke +x
  const m = mul([0.62, 0.72, 0.70], 1.1), w = KW - 0.01; b.addBevelBox(w / 2, 0.78, 0.03, w, 1.36, 0.06, m, [0.28, 0.08, 0], 0.028); b.addBox(w / 2, 0.78, -0.004, w - 0.1, 1.24, 0.012, [0.74, 0.77, 0.78], KERAMIK); b.addTube([[w - 0.08, 0.92, 0.06], [w - 0.08, 0.92, 0.11], [w - 0.08, 1.34, 0.11], [w - 0.08, 1.34, 0.06]], 0.014, C.steel, METAL, 9);
  b.at([w * 0.5, 1.04, 0.063], { rz: 0.07 }, () => { b.addBox(0, 0, 0, 0.26, 0.32, 0.004, [0.78, 0.75, 0.66], CAT2); b.addSphere(-0.02, -0.03, 0.002, 0.07, 0.055, 0.003, [0.30, 0.42, 0.12], CAT2, 18, 10); b.addSphere(0.05, 0.05, 0.002, 0.045, 0.035, 0.003, [0.30, 0.42, 0.12], CAT2, 16, 10); for (const s of [-1, 1]) b.addBox(-0.02 + s * 0.03, -0.10, 0.003, 0.014, 0.05, 0.002, [0.30, 0.42, 0.12], CAT2); b.addSphere(0.06, 0.06, 0.006, 0.007, 0.008, 0.002, [0.02, 0.02, 0.02], CAT2, 8, 6); disc(b, 0, 0.14, 0, 0.022, [0.7, 0.1, 0.06], CAT2, 14); });
  for (const y of [0.24, 0.60, 0.96]) { b.addBevelBox(w / 2, y, -0.06, w - 0.14, 0.018, 0.10, [0.66, 0.74, 0.78], KERAMIK, 0.005); b.addBevelBox(w / 2, y + 0.05, -0.108, w - 0.14, 0.07, 0.01, [0.60, 0.72, 0.80], [0.1, 0.1, 0], 0.003); }
};
const rak = (b) => { b.addBevelBox(0, 0, 0, KW - 0.15, 0.016, KD - 0.12, [0.62, 0.74, 0.80], [0.12, 0.1, 0], 0.005); b.addBevelBox(0, 0, KD / 2 - 0.06, KW - 0.15, 0.03, 0.02, C.steel, METAL, 0.006); };
/** Sampah di lantai: tulang (mesh ay_tulang), kardus, bungkus, kaleng penyok, piring pecah. */
const bungkus = (col) => (b) => { b.addRock(0, 0.035, 0, 0.10, 0.045, 0.08, col, 3, 12, 8); b.addBox(0.09, 0.02, 0.05, 0.09, 0.006, 0.07, mul(col, 1.3), CAT2); };
const kardus = (b) => { for (const [x, z, w, d] of [[0, 0.09, 0.26, 0.01], [0, -0.09, 0.26, 0.01], [0.13, 0, 0.01, 0.18], [-0.13, 0, 0.01, 0.18]]) b.addBox(x, 0.09, z, w, 0.18, d, [0.50, 0.33, 0.17], CAT2); b.addBox(0, 0.006, 0, 0.26, 0.01, 0.18, [0.40, 0.26, 0.13], CAT2); b.at([0, 0.18, 0.09], { rx: 0.7 }, () => b.addBox(0, 0, 0.05, 0.25, 0.008, 0.1, [0.55, 0.37, 0.2], CAT2)); };
const TABUR = [['ay_tulang', 0.55, -1.15, 0.6], ['rtBungkus1', -1.75, -1.0, 1], ['rtKardus', 0.55, -0.55, 2, H], ['ay_tulang', -1.45, -0.55, 2.2], ['rtBotol', -0.1, -0.45, 1.1, H], ['rtBungkus2', -0.25, -0.05, 2.7], ['ay_tulang', 0.2, 0.05, 0.2], ['rtKardus', -1.95, -0.45, 0.5], ['ay_tulang', -0.95, 0.15, 1.3], ['rtBungkus1', 0.95, -0.15, 0.4], ['rtBotol', -1.65, 0.1, 2.6, H], ['ay_tulang', -1.25, 0.42, 2.9], ['rtBungkus2', 0.45, 0.45, 1.7]];

export function gambarKulkas({ draw, mesh, at, life, t, shadow }, kosong, buka) {
  const [X, Y, Z] = KULKAS, A = (x, y, z, o) => at(X + x, Y + y, Z + z, o); draw(mesh.rtKulkas, A(0, 0, 0));
  draw(mesh.rtRak, A(0, 1.02, 0.01)); const j = sm(kosong, 0.52, 0.66); draw(mesh.rtRak, A(lp(0, 0.74, j), lp(0.64, 0.42, j), lp(0.01, 0.55, j), { rz: j * 1.25, ry: j * 0.25 }));
  draw(mesh.rtPintuKulkas, A(-KW / 2, 0, KD / 2, { ry: -buka * 1.95 }));
  const n = ISI.length; ISI.forEach(([x, y, z], i) => { const s = 1 - sm(kosong * n * 1.08, i, i + 0.7); if (s > 0.02 && buka > 0.01) draw(mesh[`rtIsi${i}`], A(x, y, z, { s })); });
  if (buka > 0.02 && !shadow) life.halo(draw, X, Y + 0.9, Z + 0.28, 0.75, 0.13 * buka, [0.8, 0.9, 1.0]);
  TABUR.forEach(([m, x, z, ry, rz = 0], i) => { const u = cl((kosong * TABUR.length * 1.05 - i) / 1.0); if (u > 0) { const [a, c] = [X + 0.1, Z + 0.6], k = u * u; draw(mesh[m], at(lp(a, x, u), F + 0.012 + (rz ? 0.04 : 0) + Math.sin(Math.PI * u) * 0.5 + 0.5 * (1 - u) * (1 - k), lp(c, z, u), { ry: ry + (1 - u) * 5, rx: rz })); } });
}

/** Papan tinggi badan dan timbangan pasar berjarum. */
function papanTinggi(b) {
  b.addBevelBox(0, 1.36, 0, 0.44, 2.6, 0.04, [0.72, 0.62, 0.40], W, 0.015); b.addBevelBox(0, 0.03, -0.03, 0.6, 0.06, 0.26, KAYU, W, 0.015); for (const s of [-1, 1]) strut(b, [s * 0.16, 0.04, -0.14], [s * 0.16, 0.7, -0.03], 0.018, KAYU, W); for (let i = 0; i <= 24; i++) { const y = 0.12 + i * 0.1, m = i % 5 === 0; b.addBox(-0.21 + (m ? 0.10 : 0.05), y, 0.023, m ? 0.20 : 0.10, m ? 0.016 : 0.009, 0.004, [0.30, 0.08, 0.05], CAT2); }
  b.addBox(-0.21, 1.36, 0.023, 0.012, 2.5, 0.004, [0.30, 0.08, 0.05], CAT2);
  b.at([0.10, 2.50, 0.022], {}, () => { b.addSphere(0, 0, 0, 0.055, 0.045, 0.004, [0.30, 0.46, 0.12], CAT2, 16, 10); b.addSphere(0.05, 0.05, 0, 0.05, 0.032, 0.004, [0.30, 0.46, 0.12], CAT2, 16, 10); b.addSphere(-0.07, 0.01, 0, 0.05, 0.014, 0.004, [0.30, 0.46, 0.12], CAT2, 14, 8); });
}
function timbangan(b) { // alas 0..0.14, tiang di kanan belakang, muka jarum di y 1.72
  b.addBevelBox(0, 0.05, 0, 1.25, 0.08, 1.05, [0.10, 0.11, 0.13], PAINT, 0.02); b.addBevelBox(0, 0.12, 0, 1.17, 0.05, 0.97, C.steel, METAL, 0.015); for (let i = 0; i < 9; i++) b.addBevelBox(0, 0.147, -0.40 + i * 0.1, 1.05, 0.006, 0.05, [0.13, 0.13, 0.14], [0.8, 0, 0], 0.002);
  b.addTube([[0.72, 0.05, -0.42], [0.72, 1.45, -0.42]], 0.035, [0.62, 0.10, 0.06], PAINT, 14); b.addBevelBox(0.66, 0.05, -0.42, 0.24, 0.07, 0.16, [0.10, 0.11, 0.13], PAINT, 0.02);
  b.at([0.72, 1.72, -0.40], { rx: H }, () => b.addLathe(0, 0, [[0.31, -0.10, [0.62, 0.10, 0.06]], [0.33, -0.06, [0.62, 0.10, 0.06]], [0.33, 0.05, [0.62, 0.10, 0.06]], [0.29, 0.07, [0.62, 0.10, 0.06]], [0.285, 0.05, [0.78, 0.76, 0.70]], [0, 0.05, [0.78, 0.76, 0.70]]], 48, PAINT));
  for (let i = 0; i <= 20; i++) { const a = 2.3 - i * 0.23, c = i > 14 ? [0.7, 0.05, 0.03] : [0.05, 0.05, 0.06]; b.at([0.72 - Math.sin(a) * 0.235, 1.72 + Math.cos(a) * 0.235, -0.345], { rz: a }, () => b.addBox(0, 0, 0, i % 5 ? 0.008 : 0.016, i % 5 ? 0.03 : 0.055, 0.004, c, CAT2)); }
}
const jarum = (b) => { b.addTri([-0.016, -0.05, 0], [0.016, -0.05, 0], [0, 0.21, 0], [0.70, 0.03, 0.02], CAT2, [0, 0, -1]); b.at([0, 0, 0], { rx: H }, () => b.addLathe(0, 0, [[0.026, 0, C.iron], [0.02, 0.014, C.iron], [0, 0.016, C.iron]], 16, METAL)); };
export function gambarTimbang({ draw, mesh, at, t }, k, [x, z], tinggi) {
  draw(mesh.rtPapanTinggi, at(x, F, z - 0.60)); draw(mesh.rtTimbangan, at(x, F, z)); const g = Math.sin(t * 9) * 0.04 * (k > 0 && k < 1 ? 1 : 0.25); draw(mesh.rtJarum, at(x + 0.72, F + 1.72, z - 0.335, { rz: 2.3 - (0.08 + 0.92 * k) * 4.6 + g }));
  for (let i = 0; i < 9; i++) { const y = 0.55 + i * 0.19; if (y < tinggi - 0.02) draw(mesh.rtTanda, at(x + 0.08, F + y, z - 0.575, { rz: (rnd(i) - 0.5) * 0.10, s: [0.85 + rnd(i, 2) * 0.4, 1, 1] })); }
  draw(mesh.rtPenunjuk, at(x + 0.28, F + Math.min(2.6, tinggi), z - 0.56));
}

/** Kandang kawat, panjang sumbu x. k 0 tegak, 0..0.5 menggembung, >0.5 meledak: jeruji melengkung ke luar seperti kelopak. */
export const KANDANG = { L: 2.5, W: 1.25, H: 1.42 }; const { L: KL, W: KLW, H: KHH } = KANDANG, TK = 20, BAJA = [0.36, 0.40, 0.46];
const batang = (L, A, r) => (b) => b.addTube(Array.from({ length: 9 }, (_, i) => [0, (i / 8) * L, A * Math.sin(Math.PI * i / 8)]), r, BAJA, [0.3, 0.65, 0], 7);
export function gambarKandang({ draw, mesh, at, t, shadow }, k, X, Z) {
  const A = (x, y, z, o) => at(X + x, F + y, Z + z, o), g = cl(k / 0.5), pecah = cl((k - 0.5) / 0.5), denyut = g * (0.88 + 0.12 * Math.sin(t * 11)) * (g < 1 ? 1 : 1), lv = Math.round(denyut * TK), am = (lv / TK) * 0.40, get = g > 0.2 && !pecah ? Math.sin(t * 43) * 0.006 * g : 0;
  draw(mesh.rtAlas, A(0, 0, 0)); const u = 1 - (1 - cl(pecah * 1.6)) ** 2;
  const sisi = (n, lebar, dz, ry, id) => { for (let i = 0; i <= n; i++) { const q = i / n, prof = 4 * q * (1 - q), lx = (q - 0.5) * lebar, c = Math.cos(ry), s = Math.sin(ry), nyala = Math.round(lv * prof), j = id * 20 + i, wx = lx * c + dz * s, wz = -lx * s + dz * c;
    if (!pecah) draw(mesh[`rtJeruji${nyala}`], A(wx, 0.06, wz + get, { ry }));
    else if (rnd(j) < 0.66 || !prof) { const buka = u * (0.55 + rnd(j, 1) * 0.75) * (prof ? 1 : 0.7); draw(mesh[u > 0.35 ? (rnd(j, 2) > 0.5 ? 'rtLengkung1' : 'rtLengkung2') : `rtJeruji${nyala}`], A(wx, 0.06, wz, { ry: ry + (rnd(j, 3) - 0.5) * 0.9 * u, rx: buka, rz: (rnd(j, 4) - 0.5) * 0.5 * u })); }
    else { const v = cl(pecah * 1.35), far = 0.7 + rnd(j, 5) * 1.5, nx = s, nz = c; draw(mesh[rnd(j, 6) > 0.4 ? 'rtLengkung2' : 'rtJeruji0'], A(wx + nx * far * v + (rnd(j, 7) - 0.5) * v, lp(0.06, 0.03, v) + Math.sin(Math.PI * v) * (0.8 + rnd(j, 8)), wz + nz * far * v, { ry: ry + (rnd(j, 9) - 0.5) * 4 * v, rx: v * (H + 6.283 * (j % 2)) })); } }
    for (const [y, m] of [[0.5, 0], [0.98, 1]]) { const a = Math.round(lv * Math.sin(Math.PI * y / KHH)); if (!pecah) draw(mesh[`rtPalang${id < 2 ? 'P' : 'L'}${a}`], A(dz * Math.sin(ry) - (-lebar / 2) * Math.cos(ry) * -1, 0.06 + y, dz * Math.cos(ry) + (lebar / 2) * Math.sin(ry), { ry })); else { const v = cl(pecah * 1.3), d = 1.0 + m * 0.6; draw(mesh[`rtPalang${id < 2 ? 'P' : 'L'}${m ? 12 : 5}`], A((dz * Math.sin(ry)) * (1 + v * d) - lebar / 2 * Math.cos(ry), lp(0.06 + y, 0.03, v * v) + Math.sin(Math.PI * v) * 0.6, dz * Math.cos(ry) * (1 + v * d * 1.4) + (lebar / 2) * Math.sin(ry), { ry: ry + (rnd(id, m) - 0.5) * 1.2 * v, rx: v * 6.283 })); } } };
  sisi(13, KL, KLW / 2, 0, 0); sisi(13, KL, KLW / 2, Math.PI, 1); sisi(7, KLW, KL / 2, H, 2); sisi(7, KLW, KL / 2, -H, 3);
  const v = cl(pecah * 1.15), naik = pecah ? 0 : g * 0.10; draw(mesh.rtAtapKandang, A(lp(0, -0.2, v), pecah ? lp(KHH + 0.06, 0.55, v * v) + Math.sin(Math.PI * v) * 1.0 : KHH + 0.06 + naik + get, lp(0, -1.45, v), { rx: v * (-H * 0.82 - 6.283), rz: pecah ? 0.12 * v : Math.sin(t * 8) * 0.03 * g }));
  if (pecah && !shadow) debu(draw, mesh, at, [X, F + 0.3, Z], pecah * 0.95, { n: 14, luas: 1.5, r: 0.26, naik: 0.7, seed: 5 }, t);
}
const atapKandang = (b) => { for (let i = 0; i <= 13; i++) b.addTube([[(i / 13 - 0.5) * KL, 0, -KLW / 2], [(i / 13 - 0.5) * KL, 0, KLW / 2]], 0.011, BAJA, [0.3, 0.65, 0], 7); for (let i = 0; i <= 4; i++) b.addTube([[-KL / 2, 0, (i / 4 - 0.5) * KLW], [KL / 2, 0, (i / 4 - 0.5) * KLW]], i % 4 ? 0.011 : 0.02, BAJA, [0.3, 0.65, 0], 8); for (const s of [-1, 1]) b.addTube([[s * KL / 2, 0, -KLW / 2], [s * KL / 2, 0, KLW / 2]], 0.02, BAJA, [0.3, 0.65, 0], 8); b.addTube([[-0.16, 0.01, 0], [-0.13, 0.10, 0], [0.13, 0.10, 0], [0.16, 0.01, 0]], 0.018, [0.12, 0.12, 0.13], PAINT, 9); };
const alasKandang = (b) => { b.addBevelBox(0, 0.03, 0, KL + 0.08, 0.05, KLW + 0.08, [0.10, 0.16, 0.24], PAINT, 0.02); b.addBevelBox(0, 0.06, 0, KL - 0.12, 0.03, KLW - 0.12, [0.52, 0.14, 0.10], KAIN, 0.012); for (let i = 0; i < 12; i++) b.addBox(-KL / 2 + 0.2 + i * 0.19, 0.0765, 0, 0.05, 0.002, KLW - 0.16, [0.70, 0.56, 0.36], KAIN); };

/** Balon pikiran: alas gelembung menuju kepala, awan, isi steik digambar dunia. */
const balon = (b) => { const w = [0.86, 0.87, 0.88], m = [1, 0, 0.30]; for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283; b.addSphere(Math.cos(a) * 0.36, Math.sin(a) * 0.23, 0, 0.17 + rnd(i) * 0.04, 0.16 + rnd(i, 2) * 0.03, 0.05, w, m, 22, 14); } b.addSphere(0, 0, 0, 0.42, 0.30, 0.055, w, m, 28, 16); };
const bola = (b) => b.addSphere(0, 0, 0, 1, 1, 0.6, [0.86, 0.87, 0.88], [1, 0, 0.30], 20, 14);
const piring = (r) => (b) => b.addLathe(0, 0, [[r * 0.6, 0, C.white], [r * 0.62, 0.012, C.white], [r, 0.035, C.white], [r * 0.985, 0.042, [0.10, 0.30, 0.50]], [r * 0.9, 0.034, C.white], [r * 0.62, 0.016, C.white], [0, 0.015, C.white]], 44, KERAMIK);

/** Pekarangan: lumbung, pagar, jerami, palungan. */
export function jerami(b, seed = 1) { const k = [0.62, 0.44, 0.15]; b.addBevelBox(0, 0.24, 0, 0.95, 0.46, 0.5, mul(k, 0.75), [0.95, 0, 0], 0.05); for (const x of [-0.25, 0.25]) for (const [y, z, sy, sz] of [[0.475, 0, 0.012, 0.51], [0.24, 0.255, 0.47, 0.012]]) b.addBox(x, y, z, 0.02, sy, sz, [0.45, 0.10, 0.06], KAIN); for (let i = 0; i < 230; i++) { const f = i % 3, x = (rnd(i, seed) - 0.5) * 0.92, u = rnd(i, seed + 1) - 0.5, p = f === 0 ? [x, 0.475, u * 0.46] : f === 1 ? [x, 0.24 + u * 0.42, 0.252] : [(i % 2 ? 0.478 : -0.478), 0.24 + u * 0.42, (rnd(i, seed) - 0.5) * 0.46], a = (rnd(i, seed + 2) - 0.5) * 1.1, l = 0.05 + rnd(i, 3) * 0.09, d = f === 0 ? [Math.cos(a) * l, 0.02, Math.sin(a) * l] : f === 1 ? [Math.cos(a) * l, Math.sin(a) * l, 0.02] : [i % 2 ? 0.02 : -0.02, Math.sin(a) * l, Math.cos(a) * l]; b.addTube([p.map((v, j) => v - d[j]), p.map((v, j) => v + d[j])], 0.006, mul(k, 0.75 + rnd(i, seed + 4) * 0.7), [0.9, 0, 0], 4); } }
export function jeramiTabur(b, x, z, r, n, seed = 1) { for (let i = 0; i < n; i++) { const a = rnd(i, seed) * 6.283, q = Math.sqrt(rnd(i, seed + 1)) * r, l = 0.06 + rnd(i, seed + 2) * 0.12, d = rnd(i, seed + 3) * 6.283, y = F + 0.006 + rnd(i, seed + 5) * 0.03 * (1 - q / r), X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q * 0.75; b.addTube([[X - Math.cos(d) * l, y, Z - Math.sin(d) * l], [X, y + 0.012, Z], [X + Math.cos(d) * l, y + 0.004, Z + Math.sin(d) * l]], 0.006, mul([0.66, 0.47, 0.17], 0.7 + rnd(i, seed + 4) * 0.6), [0.9, 0, 0], 4); } }

export const RT_MESHES = {
  rtKulkas: badanKulkas, rtPintuKulkas: pintuKulkas, rtRak: rak, ...Object.fromEntries(ISI.map((a, i) => [`rtIsi${i}`, a[3]])),
  rtBungkus1: bungkus([0.55, 0.08, 0.06]), rtBungkus2: bungkus([0.62, 0.62, 0.60]), rtKardus: kardus, rtBotol: (b) => b.at([0, 0, 0], {}, () => botol([0.62, 0.05, 0.03], C.white)(b)),
  rtPapanTinggi: papanTinggi, rtTimbangan: timbangan, rtJarum: jarum, rtTanda: (b) => b.addBox(0, 0, 0, 0.20, 0.014, 0.004, [0.05, 0.18, 0.42], CAT2), rtPenunjuk: (b) => { b.addTri([-0.13, 0, 0], [0.02, -0.06, 0], [0.02, 0.06, 0], [0.75, 0.06, 0.03], CAT2, [0, 0, -1]); b.addBevelBox(0.05, 0, 0, 0.07, 0.12, 0.012, [0.75, 0.06, 0.03], CAT2, 0.004); },
  rtAlas: alasKandang, rtAtapKandang: atapKandang, ...Object.fromEntries(Array.from({ length: TK + 1 }, (_, i) => [`rtJeruji${i}`, batang(KHH, i / TK * 0.40, 0.011)])),
  ...Object.fromEntries(Array.from({ length: TK + 1 }, (_, i) => [[`rtPalangP${i}`, palang(KL, i / TK * 0.40)], [`rtPalangL${i}`, palang(KLW, i / TK * 0.40)]]).flat()),
  rtLengkung1: (b) => b.addTube(Array.from({ length: 10 }, (_, i) => { const u = i / 9; return [0.05 * Math.sin(u * 4), KHH * (u - 0.22 * u * u), 0.55 * u ** 2]; }), 0.012, BAJA, [0.3, 0.65, 0], 7), rtLengkung2: (b) => b.addTube(Array.from({ length: 12 }, (_, i) => { const u = i / 11; return [0.10 * Math.sin(u * 5), KHH * 0.8 * Math.sin(u * 1.9), 0.22 * u + 0.30 * u ** 3]; }), 0.012, BAJA, [0.3, 0.65, 0], 7),
  rtBalon: balon, rtBola: bola, rtPiring: piring(0.27), rtTalenan: piring(0.40), rtBangku: (b) => { b.addLathe(0, 0, [[0.19, 0.60, KAYU], [0.20, 0.62, mul(KAYU, 1.3)], [0.19, 0.65, mul(KAYU, 1.3)], [0, 0.65, mul(KAYU, 1.3)]], 28, W); for (let i = 0; i < 4; i++) { const a = i * H + 0.785; strut(b, [Math.cos(a) * 0.13, 0.61, Math.sin(a) * 0.13], [Math.cos(a) * 0.20, 0, Math.sin(a) * 0.20], 0.018, KAYU, W); strut(b, [Math.cos(a) * 0.17, 0.25, Math.sin(a) * 0.17], [Math.cos(a + H) * 0.17, 0.25, Math.sin(a + H) * 0.17], 0.011, KAYU, W); } },
  rtRetak: (b) => { const j = (x, y, a, L, s) => { let p = [x, y, 0], P = [p]; for (let i = 0; i < 7; i++) { const q = a + (rnd(i, s) - 0.5) * 1.3; p = [p[0] + Math.cos(q) * L / 7, p[1] + Math.sin(q) * L / 7, 0]; P.push(p); if (i === 3) b.addTube([p, [p[0] + Math.cos(q + 0.9) * L * 0.2, p[1] + Math.sin(q + 0.9) * L * 0.2, 0]], [0.008, 0.001], [0.06, 0.04, 0.03], [1, 0, 0], 5); } b.addTube(P, P.map((_, i) => 0.016 * (1 - i / 8)), [0.06, 0.04, 0.03], [1, 0, 0], 5); }; j(-0.6, 1.95, 2.3, 1.0, 1); j(0.6, 1.95, 0.8, 1.0, 2); j(-0.62, 1.2, 3.0, 0.9, 3); j(0.62, 1.2, 0.1, 0.9, 4); j(0, 2.15, 1.5, 0.7, 5); j(-0.62, 0.5, 3.5, 0.7, 6); j(0.62, 0.6, -0.4, 0.7, 7); },
  rtTiraiKiri: tirai(0.40, 1.25, [0.62, 0.14, 0.09], false, 1), rtTiraiKanan: tirai(0.40, 1.25, [0.62, 0.14, 0.09], false, 4),
};
function palang(L, A) { return (b) => b.addTube(Array.from({ length: 11 }, (_, i) => [(i / 10) * L, 0, A * Math.sin(Math.PI * i / 10)]), 0.014, BAJA, [0.3, 0.65, 0], 7); }
