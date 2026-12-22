// Benda khusus dunia bor_lubang: tenda kendali, meja monitor, menara katrol, papan panah, cacing, fosil.
// Semua dimodel di titik nol menghadap +z. Dipakai lewat BOR.<nama>(b, opsi) di dalam b.at(...).
import { C, METAL, PAINT, disc, mul, rnd, strut, torus } from './parts.js';

const FLAT = [0.8, 0, 0], CLOTH = [0.92, 0, 0, 'plester'], WOOD = [0.7, 0, 0, 'kayu'], STEEL_M = [0.4, 0.45, 0, 'logam'];
const ORANGE = [0.72, 0.24, 0.05], CREAM = [0.70, 0.62, 0.46], TEAL = [0.05, 0.36, 0.36], PINK = [0.74, 0.32, 0.27];
const G = (k) => [0.4, 0, k];

/** Tenda lapangan bergaris: 4 tiang, atap kain melengkung, renda, tali pasak, lampu gantung. */
export function tenda(b, { w = 3.4, d = 2.2, h = 2.25 } = {}) {
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    const px = x * w / 2, pz = z * d / 2;
    b.addTube([[px, 0, pz], [px, h * 0.5, pz], [px, h, pz]], 0.032, [0.44, 0.46, 0.48], STEEL_M, 10);
    b.addBevelBox(px, 0.02, pz, 0.18, 0.04, 0.18, C.iron, METAL, 0.01);
    b.addCylinder(px, h * 0.55, pz, 0.042, 0.07, 'y', ORANGE, PAINT, 12);
    strut(b, [px, h - 0.05, pz], [px + x * 0.55, 0.02, pz + z * 0.35], 0.006, [0.62, 0.56, 0.42], FLAT, 5); b.addCylinder(px + x * 0.55, 0.05, pz + z * 0.35, 0.018, 0.14, 'y', C.iron, METAL, 8);
  }
  const n = 14, m = 8, top = (u, v) => { const x = (u - 0.5) * (w + 0.3), z = (v - 0.5) * (d + 0.3), r = Math.max(Math.abs(u - 0.5), Math.abs(v - 0.5)) * 2; return [x, h + 0.72 * (1 - r) ** 1.25 - 0.05 * Math.sin(Math.PI * r) , z]; };
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const a = top(i / n, j / m), c = top((i + 1) / n, j / m), e = top((i + 1) / n, (j + 1) / m), f = top(i / n, (j + 1) / m), col = mul(i % 2 ? CREAM : ORANGE, 0.92 + rnd(i, j) * 0.14);
    b.addTri(a, c, e, col, CLOTH, [0, -20, 0]); b.addTri(a, e, f, col, CLOTH, [0, -20, 0]);
  }
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) { // renda depan dan belakang, ujungnya lancip
    const x0 = (i / n - 0.5) * (w + 0.3), x1 = ((i + 1) / n - 0.5) * (w + 0.3), z = s * (d + 0.3) / 2, col = i % 2 ? CREAM : ORANGE;
    b.addQuad([x0, h - 0.16, z], [x1, h - 0.16, z], [x1, h, z], [x0, h, z], [0, 0, s], col, CLOTH); b.addTri([x0, h - 0.16, z], [x1, h - 0.16, z], [(x0 + x1) / 2, h - 0.27, z], col, CLOTH, [0, h, -s * 9]);
  }
  b.addSphere(0, h + 0.75, 0, 0.05, 0.05, 0.05, C.iron, METAL, 12, 8);
  strut(b, [0, h + 0.55, 0.2], [0, h - 0.16, 0.2], 0.008, C.iron, METAL, 6);
  b.addLathe(0, 0.2, [[0.15, h - 0.28, TEAL], [0.05, h - 0.17, TEAL], [0, h - 0.15, TEAL]], 20, PAINT); b.addSphere(0, h - 0.27, 0.2, 0.05, 0.05, 0.05, [1, 0.76, 0.42], [0.3, 0, 2], 12, 8);
}

/** Satu monitor berlayar hidup. isi: 'gempa' (garis getar), 'bumi' (lapisan bumi), 'bor' (kedalaman). */
export function monitor(b, isi, w = 0.62) {
  const h = w * 0.62, y = 0.20 + h / 2, z = 0.036;
  b.addBevelBox(0, 0.012, 0, 0.26, 0.024, 0.18, C.iron, PAINT, 0.008); b.addBevelBox(0, 0.13, -0.03, 0.05, 0.24, 0.03, C.iron, PAINT, 0.008);
  b.addBevelBox(0, y, 0, w + 0.05, h + 0.05, 0.05, [0.05, 0.055, 0.065], PAINT, 0.014); b.addBox(0, y, 0.027, w, h, 0.004, [0.015, 0.06, 0.08], G(0.55));
  for (let i = 1; i < 5; i++) b.addBox(0, y - h / 2 + (i / 5) * h, 0.030, w * 0.94, 0.003, 0.002, [0.04, 0.22, 0.26], G(0.7));
  if (isi === 'gempa') for (const [k, c] of [[0.24, [0.2, 0.9, 0.8]], [-0.2, [1, 0.55, 0.16]]]) { const p = []; for (let i = 0; i <= 44; i++) { const u = i / 44, e = Math.exp(-(((u - 0.55) / 0.16) ** 2)); p.push([(u - 0.5) * w * 0.92, y + k * h + Math.sin(i * 1.9) * h * 0.21 * e + (rnd(i, 3) - 0.5) * 0.012, z]); } b.addTube(p, 0.0045, c, G(1.3), 5); }
  if (isi === 'bumi') { [[0.42, [0.30, 0.14, 0.07]], [0.385, [0.70, 0.22, 0.05]], [0.24, [0.95, 0.52, 0.10]], [0.11, [1, 0.86, 0.5]]].forEach(([r, c], i) => b.addCylinder(-w * 0.14, y, 0.032 + i * 0.002, r * h, 0.003, 'z', c, G(0.8), 32)); for (let i = 0; i < 5; i++) b.addBox(w * 0.32, y + h * (0.32 - i * 0.15), z, w * (0.12 + rnd(i, 4) * 0.12), 0.014, 0.002, [0.2, 0.75, 0.75], G(0.9)); }
  if (isi === 'bor') { b.addBox(-w * 0.28, y, z, 0.05, h * 0.84, 0.002, [0.16, 0.10, 0.06], G(0.8)); b.addBox(-w * 0.28, y + h * 0.30, z + 0.002, 0.026, h * 0.24, 0.002, [1, 0.68, 0.14], G(1.4)); b.addTri([-w * 0.28 - 0.028, y + h * 0.18, z + 0.003], [-w * 0.28 + 0.028, y + h * 0.18, z + 0.003], [-w * 0.28, y + h * 0.06, z + 0.003], [1, 0.68, 0.14], G(1.4), [0, y, -9]); for (let i = 0; i < 7; i++) b.addBox(w * (-0.08 + i * 0.075), y - h * 0.38 + h * 0.35 * rnd(i, 7), z, 0.026, h * 0.7 * rnd(i, 7) + 0.02, 0.002, i === 6 ? [1, 0.2, 0.1] : [0.15, 0.7, 0.7], G(1)); }
  b.addSphere(w / 2 - 0.02, y - h / 2 - 0.008, 0.03, 0.006, 0.006, 0.004, [0.2, 1, 0.4], G(2), 6, 4);
}

/** Meja kendali: papan kayu di kaki besi, tiga monitor, papan tombol, gelas, radio, gulungan peta, kabel. */
export function meja(b) {
  for (let i = 0; i < 4; i++) b.addBevelBox(0, 0.78, -0.27 + i * 0.18, 2.3, 0.05, 0.172, mul([0.34, 0.20, 0.10], 0.85 + rnd(i, 2) * 0.3), WOOD, 0.01);
  for (const x of [-1, 1]) { for (const s of [-1, 1]) strut(b, [x * 0.95 - s * 0.03, 0.76, s * 0.24], [x * 0.95 + s * 0.02, 0, -s * 0.30], 0.02, C.iron, METAL, 8); strut(b, [x * 0.95, 0.40, -0.05], [x * 0.95, 0.40, 0.05], 0.03, ORANGE, PAINT, 8); }
  strut(b, [-0.95, 0.40, 0], [0.95, 0.40, 0], 0.014, C.iron, METAL, 8);
  b.at([-0.74, 0.805, -0.10], { ry: 0.28 }, () => monitor(b, 'gempa', 0.66)); b.at([0.02, 0.805, -0.16], {}, () => monitor(b, 'bumi', 0.72)); b.at([0.78, 0.805, -0.10], { ry: -0.28 }, () => monitor(b, 'bor', 0.62));
  b.addBevelBox(0.0, 0.815, 0.20, 0.52, 0.022, 0.17, [0.09, 0.10, 0.12], PAINT, 0.006); for (let i = 0; i < 36; i++) b.addBox(-0.22 + (i % 12) * 0.04, 0.829, 0.145 + Math.floor(i / 12) * 0.05, 0.03, 0.008, 0.038, mul([0.42, 0.44, 0.46], 0.8 + rnd(i, 1) * 0.3), FLAT);
  b.addLathe(0.46, 0.20, [[0.036, 0.805, CREAM], [0.044, 0.815, CREAM], [0.046, 0.90, CREAM], [0.038, 0.90, [0.12, 0.05, 0.02]], [0, 0.895, [0.12, 0.05, 0.02]]], 20, [0.3, 0, 0]); torus(b, 0.51, 0.855, 0.20, 0.026, 0.007, CREAM, [0.3, 0, 0], 14);
  b.addBevelBox(-0.98, 0.92, 0.18, 0.17, 0.23, 0.08, TEAL, PAINT, 0.015); strut(b, [-1.04, 1.03, 0.18], [-1.09, 1.42, 0.16], 0.005, C.steel, METAL, 6); for (let i = 0; i < 4; i++) b.addBox(-0.98, 0.95 + i * 0.018, 0.222, 0.11, 0.007, 0.004, C.iron, FLAT); b.addSphere(-0.93, 0.85, 0.222, 0.014, 0.014, 0.01, ORANGE, PAINT, 10, 6);
  b.at([0.86, 0.84, 0.18], { ry: 1.2 }, () => { b.addCylinder(0, 0, 0, 0.032, 0.42, 'z', [0.66, 0.62, 0.50], CLOTH, 14); b.addCylinder(0, 0, 0, 0.035, 0.03, 'z', ORANGE, PAINT, 14); });
  b.addTube([[0.3, 0.80, -0.32], [0.42, 0.45, -0.36], [0.8, 0.06, -0.38], [1.5, 0.03, -0.2], [1.95, 0.03, 0.25]], 0.014, [0.04, 0.04, 0.045], FLAT, 7);
}

/** Menara katrol tiga kaki di atas lubang: rangka kuning, silangan, roda katrol, lampu peringatan. */
export function katrol(b, { r = 1.45, h = 4.1 } = {}) {
  const Y = [0.70, 0.40, 0.05], top = [0, h, -0.45], feet = [[-r, 0, 0.12 - 0.5], [r, 0, 0.12 - 0.5], [0, 0, -2.2]], at = (f, k) => f.map((v, i) => v + (top[i] - v) * k);
  for (const f of feet) { strut(b, f, top, 0.052, Y, PAINT, 10); b.addBevelBox(f[0], 0.03, f[2], 0.34, 0.06, 0.34, [0.40, 0.40, 0.39], [0.9, 0, 0, 'beton'], 0.02); for (const k of [0.30, 0.62]) { const p = at(f, k); b.addSphere(...p, 0.075, 0.075, 0.075, mul(Y, 0.6), PAINT, 12, 8); } }
  for (const k of [0.62, 0.30]) { strut(b, at(feet[0], k), at(feet[2], k), 0.026, mul(Y, 0.8), PAINT, 8); strut(b, at(feet[1], k), at(feet[2], k), 0.026, mul(Y, 0.8), PAINT, 8); } strut(b, at(feet[0], 0.62), at(feet[1], 0.62), 0.030, mul(Y, 0.9), PAINT, 8);
  b.addBevelBox(0, h, -0.45, 0.46, 0.16, 0.26, C.iron, METAL, 0.03);
  torus(b, 0, h - 0.30, -0.45, 0.17, 0.035, [0.62, 0.20, 0.05], PAINT, 26); b.addCylinder(0, h - 0.30, -0.45, 0.05, 0.12, 'z', C.steel, METAL, 14); for (let i = 0; i < 5; i++) { const a = i * 1.2566; strut(b, [0, h - 0.30, -0.45], [Math.cos(a) * 0.16, h - 0.30 + Math.sin(a) * 0.16, -0.45], 0.012, C.steel, METAL, 6); }
  b.addCylinder(0, h + 0.13, -0.45, 0.06, 0.10, 'y', C.iron, METAL, 14); b.addSphere(0, h + 0.22, -0.45, 0.065, 0.085, 0.065, [1, 0.30, 0.10], [0.3, 0, 1.7], 14, 10);
}

/** Papan penunjuk bergambar: panah ke bawah menuju bola bumi. Tanpa tulisan. */
export function papanPanah(b) {
  b.addTube([[0, 0, 0], [0.01, 0.8, 0], [0, 1.65, 0]], 0.045, [0.26, 0.15, 0.08], undefined, 9);
  for (let i = 0; i < 4; i++) b.addBevelBox(0.0, 1.62 - i * 0.215, 0.05, 0.78 - (i % 2) * 0.03, 0.205, 0.045, mul([0.42, 0.27, 0.14], 0.85 + rnd(i, 5) * 0.3), WOOD, 0.012);
  const z = 0.078, c = [0.74, 0.70, 0.58]; b.addBox(-0.18, 1.42, z, 0.09, 0.32, 0.006, c, FLAT); b.addTri([-0.31, 1.27, z], [-0.05, 1.27, z], [-0.18, 1.08, z], c, FLAT, [0, 1, -9]);
  disc(b, 0.17, 1.28, z - 0.012, 0.17, [0.10, 0.36, 0.52], FLAT, 28); for (const [x, y, r] of [[0.12, 1.34, 0.065], [0.22, 1.23, 0.055], [0.10, 1.22, 0.035]]) disc(b, x, y, z - 0.004, r, [0.24, 0.42, 0.14], FLAT, 12); disc(b, 0.17, 1.28, z - 0.001, 0.045, [1, 0.6, 0.15], [0.5, 0, 0.7], 18);
  for (const x of [-0.33, 0.33]) for (let i = 0; i < 4; i++) b.addSphere(x, 1.62 - i * 0.215, 0.075, 0.012, 0.012, 0.008, C.iron, METAL, 8, 5);
}

/** Ruas cacing (jari-jari 1) dan kepalanya: mata besar, senyum, pipi merona, topi bor kecil. */
export const cacing = {
  ruas: (b) => { b.addSphere(0, 0, 0, 1, 1, 1, PINK, [0.42, 0, 0.05], 18, 12); },
  ikat: (b) => { b.addSphere(0, 0, 0, 1.12, 1.12, 1.12, mul(PINK, 1.18), [0.42, 0, 0.08], 18, 12); },
  kepala: (b) => {
    b.addSphere(0, 0, 0, 1.18, 1.15, 1.12, mul(PINK, 1.1), [0.40, 0, 0.06], 26, 18);
    for (const s of [-1, 1]) { b.addSphere(s * 0.44, 0.26, 0.90, 0.34, 0.40, 0.24, [0.82, 0.82, 0.80], [0.2, 0, 0.12], 18, 12); b.addSphere(s * 0.40 + 0.06, 0.24, 1.08, 0.20, 0.25, 0.12, [0.03, 0.02, 0.03], [0.1, 0, 0], 16, 10); b.addSphere(s * 0.40 + 0.13, 0.34, 1.18, 0.07, 0.07, 0.04, [0.85, 0.85, 0.85], [0.2, 0, 0.9], 8, 6); b.addSphere(s * 0.82, -0.16, 0.76, 0.17, 0.10, 0.10, [0.85, 0.20, 0.18], [0.7, 0, 0.1], 12, 8); }
    const m = []; for (let i = 0; i <= 10; i++) { const a = Math.PI * (1.15 + 0.7 * i / 10); m.push([Math.cos(a) * 0.38, -0.12 + Math.sin(a) * 0.30, 1.10 - Math.abs(i - 5) * 0.012]); } b.addTube(m, 0.045, [0.20, 0.03, 0.04], FLAT, 6);
    b.addLathe(0, -0.1, [[1.02, 0.62, [0.72, 0.66, 0.50]], [1.05, 0.70, [0.72, 0.66, 0.50]], [0.80, 0.74, ORANGE], [0.74, 1.05, ORANGE], [0.45, 1.36, ORANGE], [0, 1.45, ORANGE]], 26, PAINT); b.addSphere(0, 1.02, 0.66, 0.20, 0.20, 0.12, [1, 0.86, 0.5], [0.3, 0, 1.4], 14, 10);
  },
};

/** Fosil: keong berulir, tulang ikan purba. */
export function fosil(b, jenis = 'keong') {
  const c = [0.46, 0.40, 0.30], M = [0.85, 0, 0, 'batu'];
  if (jenis === 'keong') { const p = []; for (let i = 0; i <= 52; i++) { const a = i * 0.36, r = 0.02 + i * 0.0068; p.push([Math.cos(a) * r, Math.sin(a) * r, 0.02]); } b.addTube(p, p.map((_, i) => 0.010 + i * 0.00105), p.map((_, i) => mul(c, i % 3 ? 1 : 0.72)), M, 8); return; }
  const sp = []; for (let i = 0; i <= 12; i++) sp.push([-0.5 + i * 0.083, Math.sin(i * 0.4) * 0.04, 0.02]); b.addTube(sp, 0.018, c, M, 7);
  for (let i = 1; i < 11; i++) for (const s of [-1, 1]) { const L = 0.21 * Math.sin((i / 12) * Math.PI) ** 0.7, [x, y] = sp[i]; b.addTube([[x, y, 0.02], [x + 0.05, y + s * L * 0.6, 0.03], [x + 0.12, y + s * L, 0.015]], [0.011, 0.009, 0.004], c, M, 5); }
  b.addSphere(-0.60, -0.01, 0.0, 0.14, 0.11, 0.05, c, M, 14, 10); b.addSphere(-0.63, 0.02, 0.045, 0.028, 0.028, 0.015, mul(c, 0.25), FLAT, 10, 6); for (const s of [-1, 1]) b.addTri([0.48, 0, 0.02], [0.68, s * 0.17, 0.02], [0.60, 0, 0.02], c, M, [0, 0, -9]);
}
