// Rumah desa yang bisa runtuh. Muka rumah di z = 0 menghadap +z, alas y = 0, lebar 5, dalam 4.4, dinding 2.5, bubungan 4.25 (membujur sumbu z).
// Tiap papan, panel genteng, jendela, dan lis adalah keping sendiri dengan jalurnya sendiri. gambarRumah(draw, mesh, at, r, t): r 0 utuh, .3 daun pintu
// terlempar, .5 dinding di sekitar pintu jebol, .6-.72 muka rumah rebah ke depan (lubang pintunya melewati T-Rex), .75-1 atap dan dinding samping ambruk.
// Bentuk baku keping: tipis di z, panjang di y, sisi luar +z. Rebah = rx +-90 derajat, jadi semua keping mendarat rata di tanah.
import { asapPadat } from './dapur_kit.js';
import { crown } from './plants_kit.js';
import { C, METAL, STONE_M, W, disc, mul, rnd, strut } from './parts.js';

export const RUMAH = { w: 5, d: 4.4, h: 2.5, puncak: 4.25, pw: 1.0, ph: 2.02 };
const { w: RW, d: RD, h: RH, puncak: RP, pw: PW, ph: PH } = RUMAH, S = Math.atan2(RP - RH, RW / 2), H90 = Math.PI / 2;
const CAT = [0.66, 0.50, 0.24], DALAM = [0.34, 0.20, 0.10], LIS = [0.74, 0.70, 0.60], GENTENG = [0.44, 0.115, 0.065], TOSKA = [0.05, 0.27, 0.28], KUSEN = [0.70, 0.66, 0.56];
export const WARNA = { CAT, DALAM, LIS, TOSKA, KUSEN };
export const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sm = (v, a = 0, b = 1) => { const u = cl((v - a) / (b - a)); return u * u * (3 - 2 * u); }, lp = (a, b, u) => a + (b - a) * u;
const JENDELA = [[-1.62, 1.38, 0.92, 1.0], [1.62, 1.38, 0.92, 1.0]], LOTENG = [0, 3.12, 0.62, 0.62];

/** Papan dengan ujung patah bergerigi: dua keping yang bertemu berbagi gerigi yang sama, jadi sambungannya tak terlihat sebelum patah. */
const papan = (w, y0, y1, col, sA, sB) => (b) => {
  const n = 3, m = (y0 + y1) / 2, gigi = (s, i) => (s ? (rnd(i, s) - 0.5) * 0.26 : 0);
  for (let i = 0; i < n; i++) {
    const a = y0 + gigi(sA, i) - m, c = y1 + gigi(sB, i) - m, x0 = -w / 2 + (i * w) / n, x1 = x0 + w / n, z = 0.03;
    b.addQuad([x0, a, z], [x1, a, z], [x1, c, z], [x0, c, z], [0, 0, 1], col, W); b.addQuad([x1, a, -z], [x0, a, -z], [x0, c, -z], [x1, c, -z], [0, 0, -1], DALAM, W);
    b.addQuad([x0, c, z], [x1, c, z], [x1, c, -z], [x0, c, -z], [0, 1, 0], mul(DALAM, 1.7), W); b.addQuad([x0, a, -z], [x1, a, -z], [x1, a, z], [x0, a, z], [0, -1, 0], mul(DALAM, 1.7), W);
    b.addQuad([x1, a, z], [x1, a, -z], [x1, c, -z], [x1, c, z], [1, 0, 0], mul(col, 0.8), W); b.addQuad([x0, a, -z], [x0, a, z], [x0, c, z], [x0, c, -z], [-1, 0, 0], mul(col, 0.8), W);
  }
  b.addBevelBox(w / 2 - 0.012, 0, 0.034, 0.035, y1 - y0 - 0.1, 0.022, mul(col, 1.1), W, 0.006);
};
const genteng = (w, h, seed) => (b) => {
  b.addBox(0, 0, -0.03, w - 0.01, h, 0.05, DALAM, W); const nx = Math.round(w / 0.24), ny = Math.round(h / 0.27);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = -w / 2 + (i + 0.5) * w / nx, y = -h / 2 + (j + 0.5) * h / ny; b.at([x, y, 0.035], { rx: 0.09, rz: (rnd(i, j + seed) - 0.5) * 0.03 }, () => b.addBevelBox(0, -0.01, 0, w / nx - 0.012, h / ny + 0.05, 0.045, mul(GENTENG, 0.78 + rnd(i * 7 + j, seed) * 0.55), [0.75, 0, 0], 0.016)); }
};
export function daunPintu(b, w = PW - 0.06, h = PH - 0.04) { // alas y 0, tengah x 0, muka +z
  b.addBevelBox(0, h / 2, 0, w, h, 0.055, TOSKA, W, 0.012);
  for (const f of [-1, 1]) for (const s of [-1, 1]) for (const [y, q] of [[0.42, 0.56], [1.06, 0.52]]) { b.addBevelBox(s * w * 0.235, y, f * 0.03, w * 0.36, q, 0.025, mul(TOSKA, 1.45), W, 0.02); b.addBevelBox(s * w * 0.235, y, f * 0.043, w * 0.25, q - 0.12, 0.02, mul(TOSKA, 1.05), W, 0.012); }
  for (const f of [-1, 1]) { disc(b, 0, 1.60, f > 0 ? 0.028 : -0.05, 0.19, KUSEN, W, 26); disc(b, 0, 1.60, f > 0 ? 0.034 : -0.055, 0.145, [0.52, 0.72, 0.80], [0.15, 0.2, 0.25], 26); b.addBox(0, 1.6, f * 0.057, 0.02, 0.29, 0.01, KUSEN, W); b.addBox(0, 1.6, f * 0.057, 0.29, 0.02, 0.01, KUSEN, W); b.addSphere(w * 0.4, 0.98, f * 0.075, 0.036, 0.036, 0.036, [0.62, 0.44, 0.14], METAL, 14, 10); }
  for (const y of [0.25, 1.0, 1.75]) b.addCylinder(-w / 2, y, 0.02, 0.018, 0.14, 'y', [0.5, 0.36, 0.12], METAL, 10);
}
/** Kusen: bagian atas berbentuk U terbalik; `kaki` = panjang tiang sampai ujung patah. y 0 = palang atas. Dipakai sebagai kalung. */
export const kusenAtas = (kaki) => (b) => {
  b.addBevelBox(0, 0.05, 0, PW + 0.34, 0.15, 0.17, KUSEN, W, 0.02); b.addBevelBox(0, 0.145, 0.01, PW + 0.46, 0.05, 0.24, mul(KUSEN, 1.08), W, 0.014);
  for (const s of [-1, 1]) { const x = s * (PW / 2 + 0.065); b.addBevelBox(x, -kaki / 2, 0, 0.13, kaki, 0.15, KUSEN, W, 0.016); for (let i = 0; i < 4; i++) { const q = 0.06 + rnd(i, s + 5) * 0.16; b.addTri([x - 0.06 + i * 0.03, -kaki, 0.06], [x - 0.03 + i * 0.03, -kaki, 0.06], [x - 0.045 + i * 0.03, -kaki - q, 0.02], mul(DALAM, 1.9), W, [x, -kaki, -1]); b.addTri([x - 0.06 + i * 0.03, -kaki, -0.06], [x - 0.03 + i * 0.03, -kaki, -0.06], [x - 0.045 + i * 0.03, -kaki - q, -0.02], mul(DALAM, 1.9), W, [x, -kaki, 1]); } }
  b.addBevelBox(0.36, 0.0, 0.095, 0.16, 0.10, 0.02, [0.10, 0.10, 0.12], METAL, 0.01); // papan nomor rumah
};
const KAKI = 1.02;
const jendela = (w, h, luwes) => (b) => {
  b.addBox(0, 0, 0.02, w, h, 0.012, [0.95, 0.66, 0.34], [0.2, 0, 0.35]); for (const s of [-1, 1]) { b.addBevelBox(s * (w / 2 + 0.03), 0, 0.04, 0.09, h + 0.15, 0.1, LIS, W, 0.015); b.addBevelBox(0, s * (h / 2 + 0.03), 0.04, w + 0.15, 0.09, 0.1, LIS, W, 0.015); }
  b.addBox(0, 0, 0.035, 0.035, h, 0.03, LIS, W); b.addBox(0, h * 0.1, 0.035, w, 0.035, 0.03, LIS, W);
  if (!luwes) return; b.addBevelBox(0, -h / 2 - 0.14, 0.14, w + 0.1, 0.17, 0.2, mul(TOSKA, 1.2), W, 0.02);
  for (let i = 0; i < 7; i++) crown(b, { center: [-w * 0.45 + i * w * 0.15, -h / 2 + 0.02, 0.15], r: [0.10, 0.10, 0.09], n: 16, len: 0.09, wid: 0.05, col: i % 2 ? [0.72, 0.13, 0.16] : C.leaf, flex: 0.006, seed: i + 1 });
};
const daunJendela = (h) => (b) => { b.addBevelBox(0, 0, 0.05, 0.27, h, 0.04, TOSKA, W, 0.012); for (let i = 0; i < 8; i++) b.addBevelBox(0, -h / 2 + (i + 0.5) * h / 8, 0.075, 0.20, h / 8 - 0.03, 0.02, mul(TOSKA, 1.4), W, 0.006); };
const lisplang = (L) => (b) => { b.addBevelBox(0, 0, 0, 0.24, L, 0.06, LIS, W, 0.015); b.addBevelBox(0.09, 0, 0.03, 0.05, L, 0.05, mul(LIS, 0.85), W, 0.01); };

const lubang = (x, w) => [...JENDELA, LOTENG, [0, PH / 2, PW + 0.04, PH]].filter(([cx, , lw]) => Math.abs(x - cx) < (lw + w * 0.6) / 2);
/** Tempat T-Rex dan jalan keluar ayam: puing didorong ke pinggir. */
const geser = (x, z, r = 0.85) => (z < 2.3 && Math.abs(x) < r ? (x < 0 ? -1 : 1) * (r + Math.abs(x) * 0.35) : x);

function susun() {
  const P = [], M = {}; let id = 0;
  const tambah = (fn, o) => { const m = `rr${id++}`; M[m] = fn; P.push({ m, i: id, rot: [0, 0, 0], ...o }); };
  // muka rumah: papan tegak, dipotong jendela dan pintu
  const n = 23, w = RW / n;
  for (let i = 0; i < n; i++) {
    const x = -RW / 2 + (i + 0.5) * w, top = RP - Math.abs(x) * Math.tan(S) - 0.02, H = lubang(x, w).map(([, cy, , lh]) => [cy - lh / 2, cy + lh / 2]).sort((a, b) => a[0] - b[0]);
    let y = 0, r = []; for (const [a, c] of H) { if (a - y > 0.05) r.push([y, a]); y = c; } r.push([y, top]);
    for (const [a, c] of r) { const k = Math.max(1, Math.round((c - a) / 1.0)), cut = [a]; for (let j = 1; j < k; j++) cut.push(a + ((c - a) * (j + (rnd(i, j) - 0.5) * 0.35)) / k); cut.push(c);
      for (let j = 0; j < k; j++) { const y0 = cut[j], y1 = cut[j + 1], my = (y0 + y1) / 2, sd = (q) => i * 7 + q * 3 + Math.round(a * 10) + 1, jauh = Math.hypot(Math.max(0, Math.abs(x) - PW / 2), Math.max(0, my - PH) * 0.42);
        tambah(papan(w, y0, y1, mul(CAT, 0.90 + rnd(i, 5) * 0.2), j ? sd(j) : 0, j < k - 1 ? sd(j + 1) : 0), { jenis: jauh < 0.52 || (Math.abs(x) < 0.75 && my > PH) ? 'jebol' : 'muka', p: [x, my, 0], jauh }); } }
  }
  for (const [x, y, lw, lh] of JENDELA) { tambah(jendela(lw, lh, true), { jenis: 'muka', p: [x, y, 0.03] }); for (const s of [-1, 1]) tambah(daunJendela(lh + 0.06), { jenis: 'muka', p: [x + s * (lw / 2 + 0.21), y, 0.02] }); }
  tambah(jendela(LOTENG[2], LOTENG[3], false), { jenis: 'jebol', p: [0, LOTENG[1], 0.03], jauh: 0.5 });
  for (const s of [-1, 1]) tambah((b) => b.addBevelBox(0, 0, 0, 0.17, RH, 0.17, LIS, W, 0.02), { jenis: 'muka', p: [s * (RW / 2 + 0.02), RH / 2, 0.02] });
  tambah((b) => { b.addBevelBox(0, 0, 0, 1.7, 0.07, 0.62, mul(TOSKA, 1.1), W, 0.02); for (const s of [-1, 1]) strut(b, [s * 0.72, -0.02, 0.22], [s * 0.72, -0.38, -0.27], 0.03, LIS, W); b.addTube([[0, -0.04, 0.05], [0, -0.13, 0.05]], 0.012, C.iron, METAL, 6); b.addSphere(0, -0.18, 0.05, 0.065, 0.075, 0.065, [1, 0.75, 0.4], [0.3, 0, 0.6], 14, 10); }, { jenis: 'jebol', p: [0, PH + 0.42, 0.33], jauh: 0.1, datar: true }); // tudung pintu
  // dinding samping dan belakang: tiang papan lebar, bagian bawah menjadi tunggul
  for (const s of [-1, 1]) for (let i = 0; i < 11; i++) { const lw = RD / 11, z = -(i + 0.5) * lw, c = 0.35 + rnd(i, s + 3) * 0.7, k = mul(CAT, 0.82 + rnd(i, s + 7) * 0.2); tambah(papan(lw, 0, c, k, 0, i + 40), { jenis: 'tunggul', p: [s * RW / 2, c / 2, z], rot: [0, s * H90, 0] }); tambah(papan(lw, c, RH, k, i + 40, 0), { jenis: 'samping', p: [s * RW / 2, (c + RH) / 2, z], rot: [0, s * H90, 0], sisi: s }); }
  for (let i = 0; i < 12; i++) { const lw = RW / 12, x = -RW / 2 + (i + 0.5) * lw, c = 0.4 + rnd(i, 9) * 0.8, top = RP - Math.abs(x) * Math.tan(S) + 0.03, k = mul(CAT, 0.8 + rnd(i, 8) * 0.2); tambah(papan(lw, 0, c, k, 0, i + 70), { jenis: 'tunggul', p: [x, c / 2, -RD], rot: [0, Math.PI, 0] }); tambah(papan(lw, c, top, k, i + 70, 0), { jenis: 'belakang', p: [x, (c + top) / 2, -RD], rot: [0, Math.PI, 0] }); }
  // atap: 2 lereng x 2 baris x 4 lajur, lisplang, bubungan
  const L = Math.hypot(RW / 2, RP - RH) + 0.42, PZ = RD + 0.8;
  for (const s of [-1, 1]) for (let j = 0; j < 2; j++) for (let k = 0; k < 4; k++) { const u = (j + 0.5) * L / 2, x = s * u * Math.cos(S), y = RP + 0.08 - u * Math.sin(S); tambah(genteng(PZ / 4, L / 2, j * 4 + k + s), { jenis: 'atap', p: [x, y, 0.4 - (k + 0.5) * PZ / 4], rot: [-(H90 - S), s * H90, 0], sisi: s, baris: j, lajur: k }); }
  for (const s of [-1, 1]) tambah(lisplang(L), { jenis: 'muka', p: [s * L / 2 * Math.cos(S), RP + 0.02 - L / 2 * Math.sin(S), 0.40], rot: [0, 0, s * (H90 - S)] });
  for (let k = 0; k < 4; k++) tambah((b) => { for (let i = 0; i < 4; i++) b.at([0, -PZ / 8 + (i + 0.5) * PZ / 16, 0], {}, () => b.addSphere(0, 0, 0, 0.14, PZ / 26, 0.10, mul(GENTENG, 0.8 + rnd(i, k) * 0.4), [0.75, 0, 0], 14, 8)); }, { jenis: 'atap', p: [0, RP + 0.13, 0.4 - (k + 0.5) * PZ / 4], rot: [-H90, 0, 0], sisi: k % 2 ? 1 : -1, baris: 0, lajur: k, nok: true });
  return [P, M];
}
const [KEPING, KEPING_MESH] = susun();

/** Tumpukan puing kecil; lubang di tengah untuk T-Rex. */
function puing(b) {
  for (let i = 0; i < 210; i++) {
    const a = rnd(i) * 6.283, q = Math.sqrt(rnd(i, 1)); let x = Math.cos(a) * q * 3.0, z = -1.7 + Math.sin(a) * q * 3.2; x = geser(x, z, 0.95);
    const tinggi = 1.0 * Math.max(0, 1 - ((Math.abs(x) - 1.75) / 1.5) ** 2) * Math.max(0, 1 - ((z + 1.8) / 3.0) ** 2), y = 0.03 + tinggi * rnd(i, 2), j = i % 5;
    b.at([x, y, z], { ry: rnd(i, 3) * 6.28, rx: (rnd(i, 4) - 0.5) * 0.9, rz: (rnd(i, 5) - 0.5) * 0.9 }, () => {
      if (j < 3) b.addBevelBox(0, 0, 0, 0.35 + rnd(i, 6) * 0.75, 0.035, 0.07 + rnd(i, 7) * 0.09, j ? mul(DALAM, 1 + rnd(i, 8)) : mul(CAT, 0.8 + rnd(i, 8) * 0.3), W, 0.006);
      else if (j === 3) b.addBevelBox(0, 0, 0, 0.23, 0.045, 0.3, mul(GENTENG, 0.8 + rnd(i, 8) * 0.5), [0.75, 0, 0], 0.014); else b.addRock(0, 0, 0, 0.09 + rnd(i, 6) * 0.1, 0.07, 0.09 + rnd(i, 7) * 0.08, [0.56, 0.52, 0.45], i, 8, 6);
    });
  }
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) b.addSphere(s * (1.55 + rnd(i, s + 2) * 0.8), 0.02, -0.4 - i * 0.55, 0.75, 0.48 + rnd(i, s) * 0.32, 0.6, [0.42, 0.35, 0.26], [0.95, 0, 0, 'tanah'], 16, 8);
}
function dalam(b) { // isi rumah: lantai, sofa, lampu, lukisan; cerobong tetap tegak
  for (let i = 0; i < 20; i++) b.addBevelBox(-RW / 2 + (i + 0.5) * RW / 20, 0.012, -RD / 2, RW / 20 - 0.008, 0.03, RD, mul(C.woodLight, 0.7 + rnd(i) * 0.35), W, 0.005);
  b.addBevelBox(0, -0.06, -RD / 2, RW + 0.24, 0.14, RD + 0.24, [0.42, 0.40, 0.38], STONE_M, 0.03);
  for (let i = 0; i < 14; i++) for (let j = 0; j < 24; j++) { const y = 0.11 + j * 0.225, l = y < 1.6 ? 0.98 : 0.66; if (i > 6) continue; b.addBevelBox(1.45 - l / 2 + ((i + 0.5 + (j % 2) * 0.5) % 7) * l / 7, y, -RD - 0.45, l / 7 + 0.02, 0.2, y < 1.6 ? 0.8 : 0.6, mul([0.36, 0.16, 0.10], 0.7 + rnd(i, j) * 0.6), STONE_M, 0.018); }
  b.addBevelBox(1.45, 5.52, -RD - 0.45, 0.86, 0.13, 0.78, [0.42, 0.40, 0.38], STONE_M, 0.03); b.addLathe(1.45, -RD - 0.45, [[0.16, 5.55, GENTENG], [0.14, 5.9, GENTENG], [0.18, 5.95, GENTENG], [0.13, 5.95, C.iron]], 20, [0.8, 0, 0]);
}
export const RUNTUH_MESHES = { ...KEPING_MESH, rrDalam: dalam, rrPuing: puing, rrPintu: (b) => daunPintu(b), rrKusen: kusenAtas(KAKI), rrKaki: (b) => b.addBevelBox(0, 0, 0, 0.13, PH - KAKI, 0.15, KUSEN, W, 0.016),
  rrDebu1: asapPadat(1, [0.66, 0.57, 0.44]), rrDebu2: asapPadat(5, [0.56, 0.48, 0.37]) };

/** Awan debu: k 0..1 = umur ledakan (0 baru, 1 habis). */
export function debu(draw, mesh, at, [x, y, z], k, { n = 12, luas = 1.5, r = 0.5, naik = 0.6, seed = 0 } = {}, t = 0) {
  if (k <= 0 || k >= 1) return; const buka = 1 - (1 - k) ** 2.4;
  for (let i = 0; i < n; i++) { const a = i * 2.4 + rnd(i, seed) * 1.2, q = (0.35 + rnd(i, seed + 1) * 0.75) * luas * buka, s = r * (0.55 + rnd(i, seed + 2) * 0.8) * Math.sin(Math.PI * Math.min(1, 0.12 + k * 0.88)) ** 0.7; if (s > 0.02) draw(mesh[i % 2 ? 'rrDebu1' : 'rrDebu2'], at(x + Math.cos(a) * q, y + s * 0.5 + naik * buka * rnd(i, seed + 3), z + Math.sin(a) * q * 0.75, { ry: i + t * 0.25, rx: i, s })); }
}

/** kalung: matriks kusen di leher (null = masih terpasang di dinding). */
export function gambarRumah({ draw, mesh, at, t, shadow }, r, { kalung = null, F = 0.06 } = {}) {
  draw(mesh.rrDalam, at(0, F, 0));
  const getar = (r > 0.02 && r < 0.75 ? 1 : 0) * 0.006 * (r < 0.2 ? 1 : 1.7), rebah = cl((r - 0.60) / 0.12) ** 2.2, pantul = r > 0.72 ? Math.abs(Math.sin((r - 0.72) * 60)) * Math.exp(-(r - 0.72) * 45) * 0.10 : 0, luruh = sm(r, 0.72, 0.84);
  for (const k of KEPING) {
    const { p: [x, y, z], rot: [rx, ry, rz], i, jenis } = k, a = (q) => rnd(i, q) - 0.5, g = Math.sin(t * 47 + i * 2.1) * getar; let P = [x + g * 0.5, y, z + g], R = [rx, ry, rz];
    if (jenis === 'jebol' || jenis === 'muka') { const d = Math.exp(-((x / 0.95) ** 2 + ((y - 1.6) / 1.2) ** 2)), t1 = sm(r, 0.28, 0.5); P[2] += 0.30 * t1 * d; R[0] += a(3) * 0.35 * t1 * d; R[2] += a(4) * 0.22 * t1 * d; }
    if (jenis === 'jebol') {
      const u = cl((r - 0.44 - k.jauh * 0.09 - rnd(i, 1) * 0.03) / (0.15 + rnd(i, 2) * 0.05)); if (u > 0) { const sisi = x === 0 ? (i % 2 ? 1 : -1) : Math.sign(x), ez = k.datar ? 1.7 : 1.4 + rnd(i, 5) * 2.2, ex = k.datar ? -2.35 : geser(x + sisi * (0.5 + rnd(i, 6) * 1.1), ez, 0.95), ey = 0.05 + rnd(i, 7) * 0.09; P = [lp(P[0], ex, u), lp(P[1], ey, u * u) + Math.sin(Math.PI * u) * (0.35 + rnd(i, 8) * 0.5), lp(P[2], ez, u)]; R = [lp(R[0], (k.datar ? Math.PI : H90) * (i % 3 ? 1 : -1) + (i % 4 === 0 ? 6.283 : 0), u), lp(R[1], a(9) * 2.6, u), R[2] * (1 - u)]; }
    } else if (jenis === 'muka' && r > 0.6) { // seluruh muka rebah pada engsel di tanah, lalu berserakan
      const th = rebah * H90 - pantul * 0.6, c = Math.cos(th), s = Math.sin(th), zz = P[2]; P = [P[0] + a(1) * 0.55 * luruh, y * c - zz * s + 0.05 * rebah + pantul * y * 0.25 + rnd(i, 2) * 0.10 * luruh, y * s + zz * c + a(3) * 0.4 * luruh]; P[0] = lp(P[0], geser(P[0], P[2] < 2.2 ? P[2] : 9, 0.95), luruh); R = [R[0] + th + a(5) * 0.10 * luruh, R[1] + a(4) * 0.8 * luruh * (rz ? 0.2 : 1), R[2]];
      if (rz) { R = [H90 * rebah, 0, rz]; }
    } else if (jenis === 'samping') {
      const u = cl((r - 0.77 - rnd(i, 1) * 0.07) / 0.13) ** 1.7; if (u > 0) { const th = u * H90 * (i % 4 ? 1 : -1), s = Math.sin(th) * k.sisi; P = [x + s * y * 0.9 + a(2) * 0.3 * u, lp(y, 0.06 + rnd(i, 3) * 0.16, 1 - Math.cos(th)), z + a(4) * 0.7 * u]; if (i % 4 === 0) P[0] = k.sisi * Math.max(1.25, Math.abs(P[0])); R = [th + a(5) * 0.2 * u, ry + a(6) * 1.0 * u, a(7) * 0.2 * u]; }
    } else if (jenis === 'belakang') {
      const u = cl((r - 0.78 - rnd(i, 1) * 0.06) / 0.13) ** 1.8, th = u * H90; if (u > 0) { P = [x + a(2) * 0.6 * u, lp(y, 0.08 + rnd(i, 3) * 0.1, 1 - Math.cos(th)), z - Math.sin(th) * y * 0.9]; R = [th, ry + a(4) * 0.8 * u, 0]; }
    } else if (jenis === 'tunggul') { const u = sm(r, 0.74, 0.9); R = [rx + a(2) * 0.5 * u, ry, rz + a(3) * 0.24 * u]; }
    else if (jenis === 'atap') { // depan melorot dulu, lalu panel lepas satu per satu
      const sag = sm(r, 0.68, 0.79), u0 = cl((r - 0.765 - k.lajur * 0.022 - rnd(i, 1) * 0.03) / 0.145), u = u0 ** 1.7, dep = Math.max(0, 1 - k.lajur / 3); P[1] -= sag * (0.20 + 0.62 * dep); P[2] += sag * 0.18 * dep; R[0] += sag * a(2) * 0.22; R[2] += sag * a(3) * 0.2;
      if (u > 0) { const ax = k.nok ? 1.0 + rnd(i, 4) * 1.4 : (k.baris ? 2.35 : 1.42) + a(4) * 0.4, ex = k.sisi * ax, ey = k.nok ? 0.95 : (k.baris ? 0.42 : 0.95) + rnd(i, 5) * 0.14, ez = lp(z, -1.5, 0.12) + a(6) * 0.5; P = [lp(P[0], ex, u0), lp(P[1], ey, u), lp(P[2], ez, u0)]; R = [lp(R[0], -H90 + (k.nok ? 0 : 0.18 + rnd(i, 7) * 0.40), u), lp(R[1], ry + a(8) * 0.9, u0), lp(R[2], a(9) * 0.5, u0)]; }
    }
    draw(mesh[k.m], at(P[0], F + P[1], P[2], { rx: R[0], ry: R[1], rz: R[2] }));
  }
  // daun pintu: berguncang, terlempar berputar ke arah kamera, meluncur di rumput
  const u = cl((r - 0.17) / 0.17), g = r > 0.01 && u === 0 ? Math.sin(t * 38) * 0.02 : 0, th = -(H90 + Math.PI * 2) * u, hy = PH / 2, cy = u ? lp(hy, 0.05, u * u) + Math.sin(Math.PI * u) * 1.1 : hy;
  const ez = lp(0.02, 3.4, u), ex = lp(0, 1.55, u), yaw = -0.7 * u; draw(mesh.rrPintu, at(ex - Math.sin(th) * hy * Math.sin(yaw) , F + cy - Math.cos(th) * hy, ez - Math.sin(th) * hy * Math.cos(yaw) + g, { rx: th, ry: yaw }));
  draw(mesh.rrKusen, kalung || at(0, F + PH, 0.03)); const j = cl((r - 0.42) / 0.13);
  for (const s of [-1, 1]) draw(mesh.rrKaki, at(s * (PW / 2 + 0.065 + j * 0.9), F + lp((PH - KAKI) / 2, 0.07, j * j) + Math.sin(Math.PI * j) * 0.4, 0.03 + j * (1.2 + s * 0.4), { rx: j * H90, ry: s * j * 0.9 }));
  if (r > 0.76) { const q = sm(r, 0.78, 0.96); draw(mesh.rrPuing, at(0, F - 0.02 - 0.5 * (1 - q), 0, { s: [0.85 + 0.15 * q, 0.3 + 0.7 * q, 1] })); }
  if (shadow) return;
  debu(draw, mesh, at, [0, F + 0.5, 0.3], (r - 0.18) / 0.22, { n: 9, luas: 1.0, r: 0.30 }, t); debu(draw, mesh, at, [0, F + 1.2, 0.3], (r - 0.45) / 0.22, { n: 14, luas: 1.6, r: 0.42, seed: 3 }, t);
  debu(draw, mesh, at, [0, F, 2.4], (r - 0.71) / 0.22, { n: 22, luas: 3.2, r: 0.55, seed: 6 }, t); debu(draw, mesh, at, [0, F + 0.2, -1.6], (r - 0.79) / 0.20, { n: 34, luas: 3.8, r: 1.0, naik: 2.0, seed: 9 }, t);
}
