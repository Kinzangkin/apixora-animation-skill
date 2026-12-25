// Dapur Rumah: rumah yang ditinggalkan tiba-tiba. Tiga ruang lewat `zona`: 0 dapur (kompor, telepon, api ke tirai),
// 1 ruang depan (pintu tertutup, mangkuk anjing; tempat anjing duduk = ANJING), 2 gang perumahan malam, api merambat rumah ke rumah.
import { HEWAN } from '../props/hewan_kit.js';
import { asapPadat, cincin, gantungan, gelasTeh, jendelaDapur, kalengKerupuk, keset, kompor, kulkas, kursi, layarPonsel, lidah, mangkukAnjing, mejaMakanRumah, panci, penanak, pintuDepan, piringNasi, ponsel, rakBumbu, rumahKampung, sandal, sepatu, tabungGas, tanamanLayu, tiangListrik, tirai, TITIK_API, tombol, wajan } from '../props/dapur_kit.js';
import { C, METAL, W, disc, mul, rnd, strut } from '../props/parts.js';

const F = 0.06, Z = -2.4, ZP = -2.6, MEJA = 0.92; // lantai, dinding dapur, dinding pintu, tinggi meja dapur
const KREM = [0.66, 0.55, 0.36], TOSKA = [0.20, 0.42, 0.40], UBIN = [0.70, 0.70, 0.66], API = [1.0, 0.42, 0.10], SIANG = [1.0, 0.86, 0.60], SORE = [1.0, 0.42, 0.16];
const KOMPOR = [-0.62, F + MEJA, Z + 0.32], WAJAN = [-0.44, F + MEJA + 0.205, Z + 0.31], JENDELA = [0.45, 1.78], HP = [-0.12, F + 0.7575, 0.93];
/** Tempat anjing duduk di zona 1; menghadap -z (ke pintu). */
export const ANJING = [-0.05, F, -1.15];
const RUMAH = [[-2.6, 0.2], [-2.6, -5.4], [-2.6, -11]], RY = Math.PI / 2;
const fr = (v) => v - Math.floor(v), clamp = (v) => Math.max(0, Math.min(1, v));
const cam = (from, to, lookFrom, lookTo, lensMm, o = {}) => ({ from, to, lookFrom, lookTo, lensMm, ...o });
const kedip = (t, i = 0) => 1 + 0.13 * Math.sin(t * 13 + i) * Math.sin(t * 5.3 + i * 2) + 0.07 * Math.sin(t * 23 + i * 5);
/** Besar api tiap rumah (0..1) dari `rambat`: rumah kedua menyala setelah rumah pertama besar. */
const bakar = (r) => [clamp(r / 0.4), clamp((r - 0.32) / 0.4), clamp((r - 0.62) / 0.38)];
const diRumah = (i, [x, y, z]) => { const [cx, cz] = RUMAH[i], c = Math.cos(RY), s = Math.sin(RY); return [cx + x * c + z * s, y, cz - x * s + z * c]; };

function ruang(b, { w, z, wall, bawah, tinggi = 3.0, lantai, lis }) {
  b.addBox(0, F - 0.5, z + 5, w, 1, 11, [0.3, 0.28, 0.25], [0.8, 0, 0]);
  const n = Math.round(w / 0.4); for (let i = 0; i < n; i++) for (let j = 0; j < 20; j++) b.addBevelBox(-w / 2 + (i + 0.5) * w / n, F - 0.008, z + (j + 0.5) * 0.4, w / n - 0.008, 0.03, 0.392, mul(lantai[(i + j) % 2], 0.92 + rnd(i * 31 + j) * 0.14), [0.3, 0, 0], 0.004);
  if (bawah) b.addBevelBox(0, F + 0.06, z + 0.02, w, 0.12, 0.05, lis, W, 0.01);
}
/** Dinding belakang dengan satu lubang [x, y, w, h]. */
function dinding(b, w, z, col, tinggi, [x, y, lw, lh]) {
  const P = [0.9, 0, 0, 'plester'], L = x - lw / 2, R = x + lw / 2, B = y - lh / 2, T = y + lh / 2, q = (x0, x1, y0, y1) => { if (x1 - x0 > 0.01 && y1 - y0 > 0.01) b.addBox((x0 + x1) / 2, (y0 + y1) / 2, z - 0.1, x1 - x0, y1 - y0, 0.2, col, P); };
  q(-w / 2, L, 0, tinggi); q(R, w / 2, 0, tinggi); q(L, R, 0, B); q(L, R, T, tinggi);
}

export default {
  id: 'dapur_rumah',
  title: 'Dapur Rumah',
  desc: 'rumah yang ditinggalkan tiba-tiba lewat `zona`: 0 dapur Indonesia (kompor menyala, nasi di meja, telepon berdering, api menjalar ke tirai), 1 ruang depan (pintu tertutup, keset, mangkuk anjing kosong), 2 gang perumahan malam dengan api merambat dari rumah ke rumah',
  groundY: F,
  safeZone: { xMin: -1.6, xMax: 1.6, zMin: -1.4, zMax: 3 },
  lamps: [[0, 2.5, 0.4, 1.4]],
  sceneProps: ['zona', 'kompor', 'api', 'telepon', 'rambat', 'debu', 'waktu', 'anjing', 'tunduk'],
  getLamps(t, p) {
    const z = Math.round(p.zona ?? 0);
    if (z === 1) { const k = 1 - (p.waktu ?? 0); return [[-0.1, 2.3, -1.9, 0.10 + 0.75 * k], [1.0, 1.7, -1.8, 0.10 + 0.85 * k], [0, 2.2, 1.4, 0.06 + 0.22 * k]]; }
    if (z === 2) { const q = bakar(p.rambat ?? 0.5); return [...RUMAH.map(([x, zz], i) => [x + 3.1, 3.4, zz, 7.5 * q[i] * kedip(t, i * 3)]), [3.6, 4.4, 4.2, 0.5]]; }
    const a = p.api ?? 0;
    return [[0.4, 2.2, -1.1, 1.0], [-0.44 + a * 0.5, 1.55, -1.7, 0.25 * (p.kompor ?? 1) + 3.6 * a * kedip(t)], [0.3, 2.2, 1.6, 0.7], [HP[0], 1.1, HP[2] + 0.1, 0.35 * (p.telepon ?? 0)]];
  },
  build(b) { b.addBox(0, -30, 0, 0.1, 0.1, 0.1, C.stone); },

  meshes: {
    ...HEWAN.anjing.meshes,
    z0(b, place) {
      const w = 4.0;
      ruang(b, { w, z: Z, lantai: [[0.62, 0.52, 0.40], [0.42, 0.20, 0.13]] });
      dinding(b, w, Z, KREM, 3.0, [JENDELA[0], JENDELA[1], 0.92, 0.95]);
      b.at([JENDELA[0], JENDELA[1], Z], {}, () => jendelaDapur(b, 0.92, 0.95));
      // keramik dinding di atas meja, sebagian bermotif
      for (let i = 0; i < 20; i++) for (let j = 0; j < 3; j++) { const x = -1.9 + i * 0.2, y = F + MEJA + 0.10 + j * 0.2; if (x > 1.1) continue; if (y > 1.24 && Math.abs(x - JENDELA[0]) < 0.62) continue; const m = (i * 3 + j * 5) % 7 === 0; b.addBevelBox(x, y, Z + 0.008, 0.19, 0.19, 0.02, m ? TOSKA : mul(UBIN, 0.93 + rnd(i * 5 + j) * 0.1), [0.2, 0, 0], 0.006); if (m) b.at([x, y, Z + 0.019], { rz: Math.PI / 4 }, () => b.addBox(0, 0, 0, 0.08, 0.08, 0.002, UBIN, [0.2, 0, 0])); }
      // lemari bawah dan meja dapur
      const X0 = -1.98, X1 = 1.12, L = X1 - X0, M = (X0 + X1) / 2;
      b.addBevelBox(M, F + MEJA - 0.03, Z + 0.32, L + 0.04, 0.06, 0.66, [0.20, 0.20, 0.21], [0.2, 0, 0], 0.015); b.addBox(M, F + 0.05, Z + 0.28, L, 0.1, 0.48, [0.08, 0.07, 0.07]);
      const pintu = [-1.72, -1.2, 0.34, 0.86]; b.addBox(-1.46, F + 0.48, Z + 0.30, 1.04, 0.78, 0.56, mul(TOSKA, 0.55), W); b.addBox(0.6, F + 0.48, Z + 0.30, 1.04, 0.78, 0.56, mul(TOSKA, 0.55), W);
      for (const x of pintu) { b.addBevelBox(x, F + 0.47, Z + 0.59, 0.49, 0.74, 0.035, TOSKA, W, 0.012); b.addBevelBox(x, F + 0.47, Z + 0.608, 0.34, 0.58, 0.02, mul(TOSKA, 1.25), W, 0.02); b.addSphere(x + (x < -1.5 || (x > 0 && x < 0.6) ? 0.19 : -0.19), F + 0.68, Z + 0.63, 0.018, 0.018, 0.018, [0.6, 0.44, 0.16], METAL, 10, 7); }
      b.addBox(-0.43, F + 0.48, Z + 0.06, 1.04, 0.78, 0.04, mul(TOSKA, 0.35), W); b.addBevelBox(-0.43, F + 0.09, Z + 0.3, 1.04, 0.03, 0.5, mul(TOSKA, 0.6), W);
      b.at([-0.70, F + 0.105, Z + 0.36], {}, () => tabungGas(b)); b.addTube([[-0.64, F + 0.48, Z + 0.38], [-0.46, F + 0.42, Z + 0.42], [-0.40, F + 0.70, Z + 0.2], [-0.5, F + 0.9, Z + 0.08]], 0.013, [0.6, 0.24, 0.05], [0.6, 0, 0], 8);
      b.at([-0.2, F + 0.105, Z + 0.36], {}, () => b.addLathe(0, 0, [[0.14, 0, [0.1, 0.25, 0.5]], [0.17, 0.32, [0.1, 0.25, 0.5]], [0.18, 0.33, [0.1, 0.25, 0.5]], [0.15, 0.31, [0.05, 0.1, 0.2]], [0, 0.28, [0.6, 0.58, 0.5]]], 24, [0.4, 0, 0]));
      b.at(KOMPOR, {}, () => kompor(b)); b.at(WAJAN, { ry: 0.3 }, () => wajan(b)); b.at([-0.80, WAJAN[1], WAJAN[2]], { ry: 0.2, s: 0.92 }, () => panci(b));
      b.at([-1.30, F + MEJA, Z + 0.28], { ry: 0.15 }, () => penanak(b)); b.at([-1.72, F + MEJA, Z + 0.26], { ry: 0.2 }, () => kalengKerupuk(b));
      // bak cuci, keran, rak piring
      b.addBevelBox(0.55, F + MEJA + 0.004, Z + 0.34, 0.56, 0.02, 0.44, C.steel, METAL, 0.01); b.addBox(0.55, F + MEJA + 0.016, Z + 0.35, 0.46, 0.004, 0.34, [0.10, 0.11, 0.12], METAL); b.addTube([[0.55, F + MEJA, Z + 0.10], [0.55, F + MEJA + 0.26, Z + 0.10], [0.55, F + MEJA + 0.31, Z + 0.18], [0.55, F + MEJA + 0.25, Z + 0.26]], 0.015, C.steel, METAL, 10); b.addSphere(0.61, F + MEJA + 0.07, Z + 0.1, 0.035, 0.012, 0.014, C.steel, METAL, 10, 6);
      for (let i = 0; i < 4; i++) b.at([0.90 + i * 0.05, F + MEJA + 0.11, Z + 0.3], { rz: Math.PI / 2 - 0.15 }, () => b.addLathe(0, 0, [[0.05, 0, C.white], [0.105, 0.016, C.white], [0.10, 0.018, [0.1, 0.3, 0.5]], [0, 0.006, C.white]], 26, [0.25, 0, 0]));
      b.at([-1.22, 1.72, Z], {}, () => rakBumbu(b, 1.0));
      // peralatan gantung di atas kompor
      strut(b, [-0.62, 1.94, Z + 0.05], [-0.18, 1.94, Z + 0.05], 0.008, C.iron); for (const [x, k] of [[-0.55, 0], [-0.42, 1], [-0.28, 2]]) { b.addTube([[x, 1.95, Z + 0.06], [x, 1.70, Z + 0.06]], 0.007, k === 1 ? C.wood : C.steel, k === 1 ? W : METAL, 7); if (k === 0) b.addSphere(x, 1.66, Z + 0.07, 0.045, 0.045, 0.02, C.steel, METAL, 14, 9); else b.addBevelBox(x, 1.655, Z + 0.06, 0.06, 0.10, 0.01, k === 1 ? C.wood : C.steel, k === 1 ? W : METAL, 0.004); }
      b.at([1.55, F, Z + 0.42], { ry: -0.06 }, () => kulkas(b));
      // jam dinding
      b.at([-0.42, 2.42, Z + 0.01], {}, () => { disc(b, 0, 0, 0, 0.17, [0.55, 0.12, 0.08], [0.4, 0, 0], 32); disc(b, 0, 0, 0.012, 0.145, C.white, [0.4, 0, 0], 32); for (let i = 0; i < 12; i++) b.at([Math.sin(i * 0.5236) * 0.12, Math.cos(i * 0.5236) * 0.12, 0.035], { rz: -i * 0.5236 }, () => b.addBox(0, 0, 0, 0.007, i % 3 ? 0.014 : 0.026, 0.002, C.iron)); b.at([0, 0, 0.037], { rz: 0.9 }, () => b.addBox(0, 0.035, 0, 0.012, 0.07, 0.003, C.iron)); b.at([0, 0, 0.039], { rz: -0.4 }, () => b.addBox(0, 0.05, 0, 0.008, 0.10, 0.003, C.iron)); });
      strut(b, [JENDELA[0] - 0.68, JENDELA[1] + 0.62, Z + 0.10], [JENDELA[0] + 0.68, JENDELA[1] + 0.62, Z + 0.10], 0.014, C.wood, W);
      // meja makan
      b.at([0.05, F, 0.78], { ry: 0.05 }, () => mejaMakanRumah(b)); const T = F + 0.7575;
      b.at([0.24, T, 0.74], { ry: 0.4 }, () => piringNasi(b)); b.at([0.46, T, 0.64], {}, () => gelasTeh(b)); b.at([-0.36, T, 0.64], { ry: 2.4 }, () => piringNasi(b)); b.at([-0.14, T, 0.55], {}, () => gelasTeh(b));
      b.at([0.05, T, 0.52], { s: 0.7 }, () => panci(b, [0.55, 0.33, 0.06]));
      b.at([0.86, F, 1.28], { ry: -2.1 }, () => kursi(b)); b.at([-0.94, F, 0.36], { ry: 1.25 }, () => kursi(b)); b.at([-0.55, F + 0.23, -0.62], { ry: 0.5, rx: -Math.PI / 2 }, () => b.at([0, 0, 0], {}, () => kursi(b)));
    },
    // Dinding samping dan langit-langit: tidak ikut bayangan, supaya cahaya tetap masuk
    tutup0(b) {
      for (const s of [-1, 1]) b.addBox(s * 2.1, 1.5, Z + 4, 0.2, 3, 8, mul(KREM, 0.94), [0.9, 0, 0, 'plester']); b.addBox(0, 3.05, Z + 4, 4.4, 0.1, 8, [0.62, 0.60, 0.54], [0.9, 0, 0]);
      for (let i = 0; i < 6; i++) b.addBevelBox(0, 2.98, Z + 0.3 + i * 0.9, 4, 0.05, 0.05, C.woodLight, W, 0.01);
      b.addTube([[0.1, 3, -0.4], [0.1, 2.62, -0.4]], 0.008, C.iron, [0.6, 0, 0], 6); b.addLathe(0.1, -0.4, [[0.20, 2.46, [0.62, 0.5, 0.2]], [0.19, 2.48, TOSKA], [0.06, 2.60, TOSKA], [0, 2.63, C.iron]], 28, [0.35, 0.1, 0]); b.addSphere(0.1, 2.48, -0.4, 0.05, 0.06, 0.05, [1, 0.8, 0.5], [0.3, 0, 1.2], 14, 10);
    },
    z1(b) {
      const w = 3.6, H = [0, 1.42, 1.24, 2.72];
      ruang(b, { w, z: ZP, bawah: true, lis: [0.26, 0.13, 0.065], lantai: [[0.50, 0.47, 0.40], [0.44, 0.41, 0.35]] });
      const X = 1.18; // jendela di kanan pintu
      dinding(b, 1.44, ZP, KREM, 3.1, [0, 1.42 - 0.0, 1.0, 2.84]); b.addBox(-1.26, 1.55, ZP - 0.1, 1.08, 3.1, 0.2, KREM, [0.9, 0, 0, 'plester']);
      b.at([0, 0, 0], {}, () => { const P = [0.9, 0, 0, 'plester']; b.addBox(0.77, 1.55, ZP - 0.1, 0.1, 3.1, 0.2, KREM, P); b.addBox(1.70, 1.55, ZP - 0.1, 0.24, 3.1, 0.2, KREM, P); b.addBox(X + 0.02, 0.5, ZP - 0.1, 0.8, 1.0, 0.2, KREM, P); b.addBox(X + 0.02, 2.75, ZP - 0.1, 0.8, 0.7, 0.2, KREM, P); });
      b.at([X + 0.02, 1.7, ZP], {}, () => jendelaDapur(b, 0.72, 1.3, { luar: [0.95, 0.74, 0.44], glow: 0.75, frame: [0.26, 0.13, 0.065] }));
      b.at([0, F, ZP + 0.02], {}, () => pintuDepan(b));
      b.at([0, F, ZP + 0.52], { ry: 0.03 }, () => keset(b)); b.at([-0.74, F, -1.62], { ry: 0.25 }, () => mangkukAnjing(b));
      b.at([-1.16, 1.72, ZP], {}, () => gantungan(b));
      // rak sepatu di bawah jendela
      const S = 1.24; for (const y of [0.14, 0.42]) b.addBevelBox(S, F + y, ZP + 0.22, 0.86, 0.03, 0.34, C.woodLight, W, 0.008); for (const s of [-1, 1]) b.addBevelBox(S + s * 0.43, F + 0.24, ZP + 0.22, 0.03, 0.48, 0.34, C.wood, W, 0.008);
      const K = [[0.62, 0.12, 0.08], [0.08, 0.22, 0.42], [0.66, 0.46, 0.08], [0.10, 0.10, 0.11]]; for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { b.at([S - 0.28 + i * 0.27 + s * 0.052, F + 0.155, ZP + 0.22], { ry: s * 0.06 }, () => sepatu(b, K[i], 0.9)); if (i < 2) b.at([S - 0.24 + i * 0.32 + s * 0.052, F + 0.435, ZP + 0.22], { ry: s * 0.05 }, () => sepatu(b, K[(i + 3) % 4], i ? 0.72 : 1)); }
      for (const [x, z, r] of [[0.58, -1.92, 0.4], [0.70, -1.86, -0.3]]) b.at([x, F, z], { ry: r + Math.PI }, () => sandal(b));
      b.at([-1.32, F, -1.95], {}, () => tanamanLayu(b));
      // lukisan sawah
      b.at([-1.2, 2.28, ZP + 0.02], { rz: 0.02 }, () => { b.addBevelBox(0, 0, 0, 0.62, 0.44, 0.04, C.wood, W, 0.015); b.addBox(0, 0, 0.022, 0.52, 0.34, 0.004, [0.72, 0.55, 0.32]); b.addTri([-0.24, -0.03, 0.026], [0.04, -0.03, 0.026], [-0.10, 0.11, 0.026], [0.13, 0.28, 0.36], [0.8, 0, 0], [0, 0, -1]); b.addTri([-0.06, -0.03, 0.027], [0.25, -0.03, 0.027], [0.11, 0.07, 0.027], [0.18, 0.36, 0.38], [0.8, 0, 0], [0, 0, -1]); for (let i = 0; i < 4; i++) b.addBox(0, -0.05 - i * 0.032, 0.027, 0.52, 0.03, 0.002, [0.18 + i * 0.03, 0.36 + i * 0.04, 0.12]); });
    },
    tutup1(b) { for (const s of [-1, 1]) b.addBox(s * 1.9, 1.55, ZP + 4, 0.2, 3.1, 8, mul(KREM, 0.94), [0.9, 0, 0, 'plester']); b.addBox(0, 3.15, ZP + 4, 4, 0.1, 8, [0.58, 0.55, 0.48], [0.9, 0, 0]); },
    z2(b, place) {
      b.addBox(0, F - 0.56, -20, 90, 1, 80, [0.11, 0.17, 0.07], [0.95, 0, 0, 'rumput']);
      b.addBox(3.4, F - 0.5, -20, 3.4, 1, 80, [0.10, 0.10, 0.11], [0.9, 0, 0, 'aspal']); for (const x of [1.62, 5.18]) for (let z = 10; z > -40; z -= 1.2) b.addBevelBox(x, F + 0.02, z, 0.18, 0.16, 1.16, mul(C.stone, 0.85 + rnd(z) * 0.4), [0.9, 0, 0, 'beton'], 0.025);
      const pagar = (x, z, L) => { for (let i = 0; i <= L / 0.24; i++) b.addBevelBox(x, F + 0.42, z - i * 0.24, 0.035, 0.78 + (i % 2) * 0.08, 0.09, [0.55, 0.52, 0.44], W, 0.012); for (const y of [0.25, 0.65]) b.addBevelBox(x, F + y, z - L / 2, 0.03, 0.06, L, [0.42, 0.40, 0.34], W, 0.01); };
      for (const z of [2.4, -3.2, -8.8]) { pagar(1.3, z, 1.5); pagar(1.3, z - 2.9, 1.5); }
      // seberang gang: rumah gelap tanpa penghuni
      const WARNA = [[0.36, 0.50, 0.52], [0.60, 0.44, 0.34], [0.48, 0.54, 0.36]];
      [[8.6, -1.5], [8.6, -7.4], [8.6, -13.4]].forEach(([x, z], i) => b.at([x, F, z], { ry: -RY }, () => rumahKampung(b, { wall: WARNA[i], seed: 11 + i })));
      [[-2.6, -16.8], [8.6, -19.4], [3.6, -27]].forEach(([x, z], i) => b.at([x, F, z], { ry: i === 2 ? 0 : i ? -RY : RY }, () => rumahKampung(b, { wall: WARNA[(i + 1) % 3], seed: 21 + i })));
      for (const [x, z, st, s] of [[0.2, 5.4, 'pisang', 0.7], [0.6, -2.6, 'mangga', 0.7], [6.1, -4.6, 'mangga', 1.1], [0.8, -14, 'mangga', 0.9], [6.2, -10.5, 'pisang', 1], [-6.6, -8, 'kelapa', 1.5], [-6.4, -2, 'mangga', 1.4], [11, -11, 'kelapa', 1.5]]) place(b, 'pohon', [x, z], { style: st, s, seed: Math.round(Math.abs(z)) + 3, detail: 0.5 });
      const P = [2.4, -7, -16.5]; for (const z of P) b.at([5.5, F, z], {}, () => tiangListrik(b)); for (let i = 0; i < 2; i++) for (const x of [-0.55, 0.55]) b.addTube([0, 0.25, 0.5, 0.75, 1].map((u) => [5.5 + x, F + 5.82 - 0.5 * Math.sin(u * Math.PI), P[i] + (P[i + 1] - P[i]) * u]), 0.014, C.iron, [0.6, 0, 0], 5);
      place(b, 'semak', [0.9, -4.4], { s: 0.8 });
    },
    rumah0: (b) => rumahKampung(b, { wall: [0.62, 0.54, 0.36], nyala: 0.5, seed: 2 }), rumah1: (b) => rumahKampung(b, { wall: [0.34, 0.52, 0.46], pintu: [0.40, 0.16, 0.08], seed: 5 }), rumah2: (b) => rumahKampung(b, { wall: [0.62, 0.40, 0.32], seed: 8 }),
    gosong0: (b) => rumahKampung(b, { wall: [0.62, 0.54, 0.36], hangus: true, seed: 2 }), gosong1: (b) => rumahKampung(b, { wall: [0.34, 0.52, 0.46], hangus: true, seed: 5 }), gosong2: (b) => rumahKampung(b, { wall: [0.62, 0.40, 0.32], hangus: true, seed: 8 }),
    tiraiKiri: tirai(0.36, 1.18, [0.62, 0.20, 0.12], false, 1), tiraiKanan: tirai(0.36, 1.18, [0.62, 0.20, 0.12], false, 4), hangusKiri: tirai(0.36, 1.18, [0.62, 0.20, 0.12], true, 1), hangusKanan: tirai(0.36, 1.18, [0.62, 0.20, 0.12], true, 4),
    biru: (b) => b.addLathe(0, 0, [[0.008, 0, [0.10, 0.35, 1.0]], [0.012, 0.018, [0.08, 0.26, 1.0]], [0.007, 0.040, [0.25, 0.25, 0.9]], [0, 0.058, [0.5, 0.25, 0.5]]], 8, [1, 0, 1]),
    api1: lidah(1, [1, 0.30, 0.05], [0.7, 0.05, 0.01]), api2: lidah(3, [1, 0.42, 0.08], [0.9, 0.10, 0.02]), api3: lidah(5, [1, 0.66, 0.22], [1, 0.28, 0.05]),
    asap1: asapPadat(1), asap2: asapPadat(5, [0.15, 0.12, 0.12]),
    bara: (b) => b.addSphere(0, 0, 0, 1, 1, 1, [1, 0.5, 0.12], [0.3, 0, 3.2], 6, 4),
    ponsel, layar: layarPonsel, tolak: tombol([0.85, 0.06, 0.05], Math.PI), terima: tombol([0.05, 0.62, 0.16], 0), ring: cincin([0.35, 0.75, 1.0]),
    sinar: (b) => b.addLightCone(3.2, 0.42, 0.95, SIANG, 0.30), sinarSore: (b) => b.addLightCone(3.2, 0.40, 0.8, SORE, 0.34),
    bercak: (b) => { for (const s of [-1, 1]) for (const q of [-1, 1]) b.addBox(s * 0.17, 0, q * 0.24, 0.30, 0.002, 0.44, [1, 0.80, 0.50], [1, 0, 1]); },
  },

  animate({ draw, mesh, life, t, p, at, shadow }) {
    const z = Math.round(p.zona ?? 0), debu = p.debu ?? 0;
    /** Kobaran: s = tinggi meter. Lidah luar merah, inti kuning. */
    const kobar = (x, y, zz, s, i, k = 1) => {
      for (let j = 0; j < 4; j++) { const f = 0.72 + 0.28 * Math.sin(t * (7 + j * 1.9) + i * 2.3 + j * 4) * Math.sin(t * 4.3 + j + i), h = s * (j === 3 ? 0.62 : 1 - j * 0.16) * f, o = j === 3 ? 0 : (j - 1) * 0.26 * s; draw(mesh[j === 3 ? 'api3' : j % 2 ? 'api2' : 'api1'], at(x + o, y - 0.05 * s, zz + (rnd(i, j) - 0.5) * 0.2 * s, { ry: i * 1.7 + j * 2 + t * 0.7, rz: Math.sin(t * 5 + i + j * 2) * 0.14 - o * 0.15 / s, s: [s * 0.72, h, s * 0.72] }), { glow: (j === 3 ? 0.75 : 0.6) * k }); }
      life.halo(draw, x, y + s * 0.35, zz, s * 0.75, 0.16 * k * kedip(t, i), API);
    };
    const bara = (x, y, zz, n, luas, naik, k, s0 = 0.011) => { for (let i = 0; i < n; i++) { const u = fr(t * (0.22 + rnd(i) * 0.2) + rnd(i, 4)); draw(mesh.bara, at(x + (rnd(i, 7) - 0.5) * luas + Math.sin(t * 2 + i * 2.1) * 0.25 * u, y + u * naik, zz + (rnd(i, 3) - 0.5) * luas, { s: s0 * (1 - u) * k + 0.0005 })); } };

    if (z === 0) {
      const api = clamp(p.api ?? 0), nyala = p.kompor ?? 1, tel = p.telepon ?? 0, tiraiApi = clamp((api - 0.25) / 0.4), habis = api > 0.72;
      draw(mesh.z0, at(0, 0, 0)); if (!shadow) draw(mesh.tutup0, at(0, 0, 0));
      for (const [s, a, c] of [[-1, 'tiraiKiri', 'hangusKiri'], [1, 'tiraiKanan', 'hangusKanan']]) { const h = s < 0 ? habis : api > 0.9; draw(mesh[h ? c : a], at(JENDELA[0] + s * 0.46, JENDELA[1] + 0.61, Z + 0.12, { rz: Math.sin(t * 0.9 + s) * 0.012 * (1 + api * 3) })); }
      if (nyala > 0.02) for (const X of [WAJAN[0], -0.80]) { for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; draw(mesh.biru, at(X + Math.cos(a) * 0.066, WAJAN[1] - 0.034, WAJAN[2] + Math.sin(a) * 0.066, { rz: -Math.cos(a) * 0.7, rx: Math.sin(a) * 0.7, s: [1.3, (0.9 + 0.18 * Math.sin(t * 17 + i * 2.3)) * nyala, 1.3] }), { glow: 1.1 }); } life.halo(draw, X, WAJAN[1] - 0.02, WAJAN[2] + 0.06, 0.13, 0.30 * nyala, [0.15, 0.35, 1.0]); }
      if (nyala > 0.02 && api < 0.3) for (const [X, k] of [[WAJAN[0], 1], [-0.76, 0.8]]) for (let i = 0; i < 11; i++) { const u = fr(t * 0.26 + i / 11), r = 0.03 + u * 0.12; life.halo(draw, X + Math.sin(t * 1.1 + i * 2 + u * 4) * 0.06 * u, WAJAN[1] + 0.12 + u * 0.75, WAJAN[2] + 0.02, r, 0.13 * k * nyala * Math.sin(Math.PI * u), [0.8, 0.82, 0.84]); }
      // api: wajan, lalu tirai, lalu rak dan langit-langit
      if (api > 0.01) {
        const a0 = clamp(api / 0.25); for (let i = 0; i < 3; i++) kobar(WAJAN[0] + (i - 1) * 0.10, WAJAN[1] + 0.08, WAJAN[2], (0.30 + 0.5 * api) * a0 * (i === 1 ? 1.25 : 0.8), i);
        if (tiraiApi > 0.02) for (let i = 0; i < 7; i++) { const s = i < 4 ? -1 : 1, q = i < 4 ? i / 3 : (i - 4) / 2, k = clamp(tiraiApi * 2.2 - q * 0.7 - (s > 0 ? 0.9 : 0)); if (k > 0.03) kobar(JENDELA[0] + s * (0.42 + rnd(i) * 0.10), 1.35 + q * 0.85, Z + 0.2, 0.62 * k, i + 5); }
        const atas = clamp((api - 0.65) / 0.35); if (atas > 0.02) for (let i = 0; i < 6; i++) kobar(-1.6 + i * 0.52, (i < 2 ? 1.85 : 2.3), Z + 0.25, 0.62 * atas * (0.7 + rnd(i) * 0.5), i + 14);
        bara(0, 1.4, Z + 0.4, Math.round(30 * api), 1.4, 1.5, 1);
        for (let i = 0; i < 26; i++) { const u = fr(t * 0.10 + i / 26), r = (0.13 + u * 0.36) * clamp(api * 1.6 - 0.2); if (r > 0.02) draw(mesh[i % 2 ? 'asap1' : 'asap2'], at(-0.35 + Math.sin(i * 2.1) * 1.3 * u + 0.4 * u, 2.62 + 0.24 * Math.min(1, u * 2), Z + 0.35 + u * 1.5, { ry: i + t * 0.2, s: [r * 1.3, r * 0.55 * Math.min(1, u * 6), r] })); }
      } else { draw(mesh.sinar, at(JENDELA[0], JENDELA[1] + 0.1, Z + 0.05, { ry: -Math.PI / 2 + 0.12, rz: -0.52 }), { glow: 0.55 }); draw(mesh.bercak, at(0.25, F + 0.012, -0.95, { ry: 0.1 }), { glow: 0.22 }); }
      // telepon
      const denyut = fr(t / 2.1) < 0.58 ? 1 : 0, g = tel * denyut, hx = HP[0] + Math.sin(t * 95) * 0.0022 * g, ry = 0.22 + Math.sin(t * 71) * 0.022 * g; draw(mesh.ponsel, at(hx, HP[1], HP[2], { ry }));
      if (tel > 0.02) {
        draw(mesh.layar, at(hx, HP[1], HP[2], { ry })); const c = Math.cos(ry), s = Math.sin(ry);
        for (const [k, m] of [[-1, 'tolak'], [1, 'terima']]) { const dx = k * 0.021, dz = 0.052, q = 1 + (k > 0 ? 0.14 * Math.sin(t * 9) * denyut : 0); draw(mesh[m], at(hx + dx * c + dz * s, HP[1] + 0.0145, HP[2] - dx * s + dz * c, { ry, s: [q, 1, q] })); }
        for (let i = 0; i < 3; i++) { const u = fr(t * 0.9 + i / 3), r = 0.10 + u * 0.24; if (g) draw(mesh.ring, at(HP[0], HP[1] + 0.004, HP[2], { s: [r, 1, r] }), { glow: 0.75 * tel * (1 - u) ** 1.5 }); }
        life.halo(draw, HP[0], HP[1] + 0.03, HP[2], 0.15, 0.10 * tel, [0.3, 0.6, 1]);
      }
      life.motes(draw, t, { count: Math.round(8 + 30 * debu), area: [-0.6, 1.2, 0.5, 2.2, -2, 0.6], size: 0.006, color: SIANG });
    }

    if (z === 1) {
      const w = clamp(p.waktu ?? 0), terang = (1 - w) ** 1.2;
      draw(mesh.z1, at(0, 0, 0)); if (!shadow) draw(mesh.tutup1, at(0, 0, 0));
      const sinar = (m, x, y, k, s) => { if (k > 0.01) draw(mesh[m], at(x, y, ZP + 0.1, { ry: -Math.PI / 2 - 0.10, rz: -0.55, s }), { glow: k }); };
      sinar('sinarSore', 1.2, 1.75, 0.65 * terang + 0.05, 1); sinar('sinarSore', 0, 2.4, 0.42 * terang + 0.03, [1, 0.5, 1]);
      if (terang > 0.01) { draw(mesh.bercak, at(1.02, F + 0.012, -0.9, { ry: -0.12, s: [0.9, 1, 1.1] }), { glow: 0.42 * terang }); draw(mesh.bercak, at(-0.12, F + 0.012, -0.15, { ry: -0.08, s: [1.1, 1, 0.45] }), { glow: 0.3 * terang }); }
      if (p.anjing ?? 1) HEWAN.anjing.draw(draw, mesh, at(...ANJING, { ry: Math.PI / 2 }), { aksi: 'duduk', t, tunduk: p.tunduk ?? 0.1, sedih: 1, ekor: 0.15 * (1 - w) });
      life.motes(draw, t * 0.5, { count: Math.round(10 + 60 * debu), area: [-1.4, 1.5, 0.2, 2.5, -2.4, -1.3], size: 0.0045, color: [1, 0.72, 0.42] });
    }

    if (z === 2) {
      const q = bakar(p.rambat ?? 0.5);
      draw(mesh.z2, at(0, 0, 0));
      RUMAH.forEach(([x, zz], i) => {
        const k = q[i]; draw(mesh[`${k > 0.55 ? 'gosong' : 'rumah'}${i}`], at(x, F, zz, { ry: RY })); if (k < 0.01) return;
        TITIK_API.forEach(([lx, ly, lz, s, mulai], j) => { const e = clamp((k - mulai) / 0.3); if (e > 0.03) { const [X, Y, ZZ] = diRumah(i, [lx, ly, lz]); kobar(X, Y, ZZ, s * 1.25 * e, i * 20 + j); } });
        life.halo(draw, x + 0.5, 4.0, zz, 3.4, 0.10 * k * kedip(t, i), API);
        for (let j = 0; j < 34; j++) { const u = fr(t * 0.09 + j / 34 + i * 0.37), r = (0.42 + u * 1.35) * Math.min(1, u * 5) * clamp(k * 1.5 - 0.25); if (r > 0.03) draw(mesh[j % 2 ? 'asap1' : 'asap2'], at(x - 0.6 + u * u * 2.4 + Math.sin(j * 2.3) * 0.7, 4.9 + u * 7.5, zz - 0.6 - u * 1.5 + Math.cos(j * 1.9) * 0.6, { ry: j + t * 0.15, s: [r, r * 0.85, r] })); }
        bara(x + 0.8, 3.4, zz, Math.round(36 * k), 3.6, 4.6, 1, 0.030);
        if (i < 2 && q[i] > 0.7) for (let j = 0; j < 16; j++) { const u = fr(t * 0.32 + rnd(j, i)); draw(mesh.bara, at(x + 1 + rnd(j, 8) * 1.6, 4.2 + Math.sin(u * Math.PI) * 1.1, zz - 1.5 - u * 4.6, { s: 0.028 * (1 - u * 0.5) })); } // bara terbang ke rumah berikutnya
      });
    }
  },
  crowd: [],

  lighting: {
    dr_siang: { base: 'vibrant_day', sunDir: [0.30, 0.62, 0.72], sunColor: [0.80, 0.68, 0.50], skyColor: [0.46, 0.47, 0.50], groundColor: [0.32, 0.24, 0.19], fogDensity: 0, lampGlow: 0.8, lampColor: [1.0, 0.78, 0.48], emissive: 1, luma: [60, 200] },
    dr_dapur_api: { base: 'dr_siang', sunColor: [0.10, 0.08, 0.10], skyColor: [0.15, 0.13, 0.20], groundColor: [0.14, 0.08, 0.07], emissive: 0.30, lampGlow: 1.0, lampColor: [1.0, 0.46, 0.14], luma: [25, 170] },
    dr_sore: { base: 'golden_hour', sunDir: [-0.35, 0.55, 0.75], sunColor: [0.26, 0.19, 0.17], skyColor: [0.25, 0.27, 0.42], groundColor: [0.18, 0.13, 0.14], fogDensity: 0, lampGlow: 1.0, lampColor: [1.0, 0.58, 0.28], emissive: 0.7, exposure: 1.0, luma: [22, 160] },
    dr_malam_api: { base: 'neon_night', sunDir: [0.5, 0.75, 0.4], sunColor: [0.16, 0.21, 0.42], skyColor: [0.10, 0.14, 0.32], fogColor: [0.10, 0.07, 0.13], fogDensity: 0.010, skyTop: [0.012, 0.02, 0.08], skyHorizon: [0.22, 0.09, 0.10], sunGlow: [0.1, 0.1, 0.2], lampGlow: 1.25, lampColor: [1.0, 0.45, 0.14], emissive: 1, luma: [10, 135] },
  },

  shots: {
    dr_menyusut: { desc: 'sedang ke rendah; tokoh di dapur menyusut dari ukuran manusia sampai sekecil semut', heroPosition: [-0.15, F, 2.0], mood: 'surprised', characterProps: { skala: { from: 1, to: 0.03, start: 0.3, end: 0.62 } }, sceneProps: { zona: 0, kompor: 0 }, camera: cam([0.15, 1.45, 6.2], [-0.10, 0.24, 3.05], [-0.1, 1.2, 1.5], [-0.13, 0.16, 2.0], 32) },
    dr_dapur_wide: { desc: 'jauh; dapur yang baru saja ditinggalkan: kompor menyala, nasi di meja, kursi terdorong', showCharacter: false, sceneProps: { zona: 0, kompor: 1 }, camera: cam([0.45, 1.85, 3.9], [0.15, 1.72, 3.2], [-0.02, 1.12, -1], [-0.08, 1.16, -1], 29) },
    dr_kompor: { desc: 'dekat; api biru kompor di bawah wajan dan panci yang beruap', showCharacter: false, sceneProps: { zona: 0, kompor: 1 }, camera: cam([-0.25, 1.62, -0.55], [-0.45, 1.52, -0.75], [-0.60, 1.22, -2.1], [-0.60, 1.22, -2.1], 40) },
    dr_telepon: { desc: 'dekat; telepon berdering di meja makan, tak ada yang mengangkat', showCharacter: false, sceneProps: { zona: 0, kompor: 1, telepon: 1 }, camera: cam([0.0, 1.38, 1.46], [-0.06, 1.24, 1.32], [-0.03, 0.80, 0.84], [-0.08, 0.80, 0.90], 44) },
    dr_api: { desc: 'sedang; api dari wajan menjalar ke tirai lalu ke langit-langit dapur', showCharacter: false, lighting: 'dr_dapur_api', sceneProps: { zona: 0, kompor: 1, api: { from: 0.12, to: 1 } }, camera: cam([0.25, 1.7, 1.5], [0.15, 1.65, 2.5], [-0.05, 1.62, -2.2], [-0.05, 1.68, -2.2], 30) },
    dr_rumah_api: { desc: 'jauh; api merambat dari rumah ke rumah di gang tanpa seorang pun', showCharacter: false, lighting: 'dr_malam_api', sceneProps: { zona: 2, rambat: { from: 0.2, to: 1 } }, camera: cam([4.9, 4.2, 9.6], [5.0, 5.4, 8.6], [-0.8, 3.0, -4.6], [-0.9, 3.2, -5.2], 26) },
    dr_rumah_api_dekat: { desc: 'sedang; satu rumah dilalap api, bara terbang ke rumah sebelah', showCharacter: false, lighting: 'dr_malam_api', sceneProps: { zona: 2, rambat: { from: 0.34, to: 0.62 } }, camera: cam([4.6, 1.5, 5.2], [4.3, 1.7, 4.4], [-1.2, 2.5, -0.8], [-1.2, 2.6, -1.2], 28) },
    dr_pintu: { desc: 'sedang; rendah dari belakang tempat anjing menunggu, menghadap pintu depan yang tertutup', showCharacter: false, lighting: 'dr_sore', sceneProps: { zona: 1, debu: 0.6 }, camera: cam([0.45, 0.95, 2.5], [0.30, 0.92, 1.9], [0.02, 1.08, -2], [0.02, 1.08, -2], 30) },
    dr_pintu_waktu: { desc: 'sedang; ruang depan yang sama, cahaya sore habis sampai gelap, pintu tetap tertutup', showCharacter: false, lighting: 'dr_sore', sceneProps: { zona: 1, debu: 1, waktu: { from: 0, to: 1, start: 0.1, end: 0.9 }, emissiveScale: { from: 1, to: 0.06, start: 0.1, end: 0.9 }, lightScale: { from: 1, to: 0.45, start: 0.1, end: 0.9 } }, camera: cam([0.42, 1.05, 2.3], [0.34, 1.02, 2.0], [0.02, 1.08, -2], [0.02, 1.08, -2], 30) },
    dr_pintu_cu: { desc: 'dekat; gagang pintu yang tak pernah berputar, bekas cakaran di bawahnya', showCharacter: false, lighting: 'dr_sore', sceneProps: { zona: 1, debu: 1, waktu: { from: 0, to: 0.7 } }, camera: cam([0.05, 1.12, -0.75], [0.08, 1.10, -0.95], [0.16, 0.98, -2.5], [0.18, 0.98, -2.5], 36) },
    dr_mangkuk: { desc: 'dekat; mangkuk anjing kosong di samping keset, pintu di belakangnya', showCharacter: false, lighting: 'dr_sore', sceneProps: { zona: 1, debu: 1 }, camera: cam([-0.95, 0.62, -0.45], [-0.88, 0.55, -0.62], [-0.58, 0.20, -1.9], [-0.58, 0.20, -1.9], 34) },
    dr_anjing_cu: { desc: 'dekat; dari samping, anjing duduk menatap pintu lalu pelan menunduk', showCharacter: false, lighting: 'dr_sore', sceneProps: { zona: 1, debu: 0.6, tunduk: { from: 0, to: 0.8, start: 0.45, end: 0.85 } }, camera: cam([-1.45, 0.72, -0.35], [-1.30, 0.66, -0.5], [0.05, 0.46, -1.45], [0.05, 0.42, -1.45], 34) },
  },
};
