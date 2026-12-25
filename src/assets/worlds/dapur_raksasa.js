// Dapur Raksasa: dapur_rumah yang sama, dilihat oleh tokoh setinggi semut (5 mm). Empat tempat lewat `zona`:
// 0 lantai (kaki meja menjulang, sandal menghantam), 1 atas meja (nasi, tetes air, kain lap), 2 celah dinding (gula, ratusan semut), 3 kolong lemari (laba-laba).
// Tokoh berdiri di z 2.6. Ruangan jauh = mesh dapur_rumah dibesarkan K kali; hanya benda dekat yang dimodel ulang.
import dapur from './dapur_rumah.js';
import { SEMUT, LABA, LANGKAH_SEMUT, batang } from '../props/serangga_kit.js';
import { alasTetes, butirNasi, dindingCelah, gumpal, gumpalDebu, gundukGula, kainLap, koin, korek, kristal, nodaBasah, remah, sandalJepit, tetes, tinggiKain } from '../props/raksasa_kit.js';
import { asapPadat } from '../props/dapur_kit.js';
import { noise } from '../props/laut_kit.js';
import { C, METAL, mix, mul, rnd } from '../props/parts.js';

const K = 140, G = 0.056, TAU = Math.PI * 2, fr = (v) => v - Math.floor(v), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), halus = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const LANTAI = [0.30, 0.0673, 2.01], MEJA = [-0.02, 0.8175, 1.135]; // titik di dapur_rumah (meter) yang menjadi origin zona 0 dan 1
/** Tinggi permukaan meja di atas lantai, dalam satuan dunia ini. Tokoh jatuh sejauh ini di zona 0. */
export const TINGGI_MEJA = (MEJA[1] - LANTAI[1]) * K;
const H = [0, G, 2.6]; // tempat tokoh
const TETES = [1.75, 2.35, 1.25], KAIN = [12.6, 0.6]; // tetes air [x, z, radius]; pusat kain lap [x, z]
const CELAH = [1.6, -8.6], GULA = [-2.5, -1.6];
const cam = (from, to, lookFrom, lookTo, lensMm, o = {}) => ({ from, to, lookFrom, lookTo, lensMm, ...o });
const besar = (o) => [[-o[0] * K, G - o[1] * K, -o[2] * K], { s: K }];

/** Lantai ubin di sekitar tokoh: satu petak besar, nat berpasir, debu dan goresan. */
function ubin(b, nada = [0.60, 0.50, 0.38], n = 2, gelap = mul(nada, 0.62)) {
  // same grid and colours as the big kitchen floor: tiles of 0.4 m x K, one joint just behind the hero
  const S = 56; for (let i = -n; i < n; i++) for (let j = -n - 1; j < n - 1; j++) { const g = (i + j) & 1; b.addBevelBox((i + 0.5) * S + 14, G - 0.6, (j + 0.5) * S - 1.4, S - 1.0, 1.2, S - 1.0, mul(g ? nada : gelap, 0.96 + rnd(i * 9 + j) * 0.08), [0.34, 0.02, 0, 'plester'], 0.28); }
  b.addBox(0, G - 0.75, -S * 1.0, S * n * 2 + 20, 1, S * n * 2 + 20, [0.13, 0.11, 0.09], [1, 0, 0, 'tanah']);
  for (let i = 0; i < 170; i++) { const nat = i % 3 === 0, s = 0.03 + rnd(i, 3) ** 4 * 0.16, x = nat ? (rnd(i) - 0.5) * 46 : (rnd(i) - 0.5) * 26, z = nat ? -1.4 + (rnd(i, 2) - 0.5) * 0.7 : 7 - rnd(i, 2) * 26; b.addRock(x, nat ? G - 0.12 : G + s * 0.3, z, s, s * 0.7, s * 0.85, mix([0.22, 0.18, 0.14], [0.52, 0.42, 0.28], rnd(i, 4)), i, 7, 5); }
}
/** Papan meja kayu di sekitar tokoh, tepi depan membulat di z = tepi. */
const TEPI = 4.1;
function papan(b) {
  const L = 150, W1 = 15.5, k = [0.40, 0.225, 0.105];
  for (let i = 0; i < 5; i++) {
    const z = TEPI - (i + 0.5) * W1, c = mul(k, 0.90 + rnd(i, 4) * 0.25); b.addBevelBox(0, G - 3, z, L, 6, W1 - 0.35, c, [0.50, 0, 0, 'kayu'], 0.55);
    for (let j = 0; j < (i < 2 ? 34 : 14); j++) { const x = (rnd(j, i) - 0.5) * 60, l = 4 + rnd(j, i + 5) * 14, zz = z + (rnd(j, i + 9) - 0.5) * (W1 - 2.4), w = 0.018 + rnd(j, i + 3) * 0.045; b.addTube([[x - l / 2, G - w * 0.45, zz], [x, G - w * 0.35, zz + (rnd(j, 7) - 0.5) * 0.4], [x + l / 2, G - w * 0.6, zz + (rnd(j, 8) - 0.5) * 0.3]], [0.004, w, 0.004], mul(c, 0.42), [0.95, 0, 0, 'polos'], 5); } // open pores in the grain
  }
  b.addBox(0, G - 3.4, TEPI - W1 * 2.5, L, 5, W1 * 5 - 1, [0.06, 0.035, 0.018]);
}
/** Kolong lemari: lantai berdebu, langit-langit papan, dinding belakang, dua kaki lemari. */
function kolong(b) {
  ubin(b, [0.30, 0.25, 0.20], 2);
  for (let i = 0; i < 9; i++) b.addBevelBox(-36 + i * 9, 15.2, -14, 8.8, 1.4, 44, mul([0.15, 0.09, 0.05], 0.8 + rnd(i) * 0.4), [0.95, 0, 0, 'kayu'], 0.15);
  b.addBevelBox(0, 13.2, 7.2, 84, 5.2, 1.6, [0.15, 0.30, 0.28], [0.7, 0, 0, 'kayu'], 0.3); b.addBox(0, 8, -35, 90, 18, 1, [0.17, 0.14, 0.10], [0.95, 0, 0, 'plester']);
  for (const x of [-42.5, -14, 14.5, 43]) b.addBevelBox(x, 45.6, 7.2, 28.2, 60, 1.7, [0.20, 0.38, 0.35], [0.6, 0, 0, 'kayu'], 0.5); // cabinet doors, seen from outside
  for (const [x, z] of [[-11.5, 4.5], [13, 4.5], [-12, -27], [12, -27]]) b.addLathe(x, z, [[1.5, G, [0.10, 0.06, 0.03]], [1.9, 3, [0.16, 0.09, 0.05]], [2.6, 10, [0.18, 0.10, 0.055]], [3.0, 15, [0.18, 0.10, 0.055]]], 26, [0.85, 0, 0, 'kayu']);
  b.at([-4.6, G, -3.2], { ry: 0.5 }, () => gumpalDebu(b, 1.5, 3, 130)); b.at([5.0, G, -7], {}, () => gumpalDebu(b, 2.3, 8, 150)); b.at([-6.5, G, -13], {}, () => gumpalDebu(b, 2.8, 5, 120)); b.at([2.9, G, 1.2], {}, () => gumpalDebu(b, 0.55, 12, 60));
  b.at([-7.2, G + 0.1, -6.8], { ry: 0.4, rz: 0.0, rx: 1.12, s: 8 }, () => koin(b)); b.at([7.5, G, -4], { ry: 1.2, s: 15 }, () => korek(b)); b.at([-3.9, G, 1.7], {}, () => remah(4, 0.35)(b));
  // cobwebs in the corners
  const J = [0.42, 0.42, 0.45]; for (const [cx, s] of [[-13.5, 1], [13, -1]]) { const R = [], n = 7; for (let i = 0; i < n; i++) { const a = -0.05 - (i / (n - 1)) * 1.45; R.push([Math.cos(a) * s, Math.sin(a)]); b.addTube([[cx, 14.4, -9], [cx + R[i][0] * 10, 14.4 + R[i][1] * 10, -9 + i * 0.35]], 0.022, J, [0.6, 0, 0.05, 'polos'], 4); } for (let r = 1.6; r < 9.6; r += 1.15) for (let i = 0; i < n - 1; i++) { const p = R[i], q = R[i + 1]; b.addTube([[cx + p[0] * r, 14.4 + p[1] * r, -9 + i * 0.035 * r], [cx + ((p[0] + q[0]) / 2) * r * 0.93, 14.4 + ((p[1] + q[1]) / 2) * r * 0.93, -9 + (i + 0.5) * 0.035 * r], [cx + q[0] * r, 14.4 + q[1] * r, -9 + (i + 1) * 0.035 * r]], 0.014, J, [0.6, 0, 0.05, 'polos'], 4); } }
}
/** Muka lemari di lantai terbuka (sceneProp `lemari`): lis bawah, kaki dan celah gelapnya sama dengan `kolong`, dilihat dari luar. */
const ZLEMARI = -23.5;
function mukaLemari(b) {
  const T = [0.15, 0.30, 0.28], K = [0.7, 0, 0, 'kayu'], z = ZLEMARI, hitam = [0.95, 0, 0, 'polos'];
  b.addBevelBox(0, 13.2, z, 110, 5.2, 1.6, T, K, 0.3);
  for (let i = -2; i < 2; i++) { const x = (i + 0.5) * 27 + 6; b.addBevelBox(x, 66, z - 0.6, 26.4, 100, 1.6, mul(T, 1.12), K, 0.4); for (const [dx, dy, w, h] of [[-11.2, 0, 3.2, 98], [11.2, 0, 3.2, 98], [0, -47.2, 20, 4], [0, 47.2, 20, 4]]) b.addBevelBox(x + dx, 66 + dy, z + 0.4, w, h, 1.2, mul(T, 1.3), K, 0.3); }
  for (const x of [-11.5, 13]) b.addLathe(x, z - 2.7, [[1.5, G, [0.10, 0.06, 0.03]], [1.9, 3, [0.16, 0.09, 0.05]], [2.6, 10, [0.18, 0.10, 0.055]], [3.0, 15, [0.18, 0.10, 0.055]]], 26, [0.85, 0, 0, 'kayu']);
  // the dark under it: floor falls off to black in strips, black box behind
  for (let i = 0; i < 9; i++) b.addBox(0, G - 0.04 + i * 0.003, z + 0.9 - i * 1.3, 110, 0.1, 1.3, mul([0.30, 0.25, 0.20], 0.62 * 0.62 ** i), hitam);
  b.addBox(0, G - 0.02, z - 26, 110, 0.1, 30, [0.004, 0.004, 0.006], hitam); b.addBox(0, 20, z - 38, 110, 44, 1, [0.002, 0.002, 0.003], hitam); b.addBox(0, 66, z - 2.4, 110, 102, 1, mul(T, 0.25), hitam);
  b.at([5.4, G, z - 1.6], {}, () => gumpalDebu(b, 1.9, 8, 130)); b.at([-6.6, G, z - 0.6], {}, () => gumpalDebu(b, 1.4, 3, 110));
}
/** Dapur terang di luar kolong, dilihat dari dalam gelap (sceneProp `luar`, kamera menghadap +z). */
function luarTerang(b) {
  const E = (e) => [0.95, 0, e, 'polos'], lantai = [0.62, 0.52, 0.40], bata = [0.56, 0.32, 0.23]; // brick tile first, then cream: same order as outside `mukaLemari`
  for (let i = 0; i < 10; i++) b.addBox(0, G - 0.045 + i * 0.002, 1.6 + i * 0.7, 90, 0.1, 0.7, mix([0.30, 0.25, 0.20], bata, i / 9), E(0.02 + 0.70 * (i / 9) ** 2)); // daylight spilling in
  b.addBox(0, G - 0.02, 19.6, 160, 0.1, 22, bata, E(0.72)); b.addBox(0, G - 0.02, 49.6, 160, 0.1, 38, lantai, E(0.75)); b.addBox(0, G + 0.035, 30.6, 160, 0.02, 0.8, mul(bata, 0.5), E(0.5));
  b.addBox(0, 40, 69, 200, 90, 1, [0.70, 0.58, 0.39], E(0.75)); for (let i = -4; i < 5; i++) b.addBox(i * 13, 9, 67, 12, 17, 1, [0.34, 0.50, 0.42], E(0.75));
  b.addBox(-2, 34, 68, 26, 20, 1, [0.80, 0.86, 0.80], E(1.1)); for (const [x, y, l, h] of [[-2, 34, 0.9, 20], [-2, 34, 26, 0.9], [-2, 23.6, 28, 1.4], [-2, 44.4, 28, 1.4], [-15, 34, 1.4, 21], [11, 34, 1.4, 21]]) b.addBox(x, y, 67.2, l, h, 0.6, [0.60, 0.50, 0.36], E(0.7)); // window
  for (const x of [-17, 19]) b.addBox(x, 20, 46, 3.2, 40, 3.2, [0.42, 0.24, 0.11], E(0.3)); // table legs
}
/** Jalur semut i saat mengepung: dari celah ke tempatnya di lingkaran sekitar tokoh. */
function jalurKepung(i, n) {
  const ring = i < 13 ? 0 : i < 34 ? 1 : i < 66 ? 2 : 3, mulai = [0, 13, 34, 66][ring], isi = [13, 21, 32, Math.max(1, n - 66)][ring], a = ((i - mulai + 0.5 * (ring % 2) + 0.3 * rnd(i, 4)) / isi) * TAU + 0.4, r = [2.75, 4.5, 6.5, 8.9][ring] + rnd(i, 5) * 0.7;
  const T = [H[0] + Math.sin(a) * r, H[2] + Math.cos(a) * r * 0.92], S = [CELAH[0] + (rnd(i, 6) - 0.5) * 2.4, CELAH[1] - 1.5 - rnd(i, 7) * 2], sisi = T[0] >= 0 ? 1 : -1, luar = T[1] > H[2] - 1.5 ? 1 : 0, M = [H[0] + sisi * (r + 1.0) * (0.55 + 0.45 * luar), H[2] - 3.4 + luar * 1.6];
  return (u) => { const v = 1 - u, q = (k) => v * v * S[k] + 2 * v * u * (M[k] * (luar ? 1.45 : 1) - (luar ? 0.45 * T[k] * (k ? 0 : 1) : 0)) + u * u * T[k]; return [q(0), q(1)]; };
}
const N_SEMUT = 110, JALUR = Array.from({ length: N_SEMUT }, (_, i) => { const f = jalurKepung(i, N_SEMUT); let L = 0, p = f(0); const T = [0]; for (let k = 1; k <= 24; k++) { const q = f(k / 24); L += Math.hypot(q[0] - p[0], q[1] - p[1]); T.push(L); p = q; } return { f, T, L }; });
/** Barisan dari celah ke gula: titik di jarak d. */
const BARIS = (() => { const P = []; for (let k = 0; k <= 40; k++) { const u = k / 40; P.push([CELAH[0] + (GULA[0] + 1.6 - CELAH[0]) * halus(0, 1, u) + Math.sin(u * 7) * 0.5, CELAH[1] - 2 + (GULA[1] - CELAH[1] + 1.6) * u]); } const T = [0]; for (let k = 1; k <= 40; k++) T.push(T[k - 1] + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1])); const L = T[40]; return { L, di(d) { let k = 1; while (k < 40 && T[k] < d) k++; const q = clamp((d - T[k - 1]) / (T[k] - T[k - 1])); return [P[k - 1][0] + (P[k][0] - P[k - 1][0]) * q, P[k - 1][1] + (P[k][1] - P[k - 1][1]) * q, Math.atan2(-(P[k][1] - P[k - 1][1]), P[k][0] - P[k - 1][0])]; } }; })();

export default {
  id: 'dapur_raksasa',
  title: 'Dapur Raksasa',
  desc: 'dapur dilihat oleh tokoh sekecil semut, lewat `zona`: 0 lantai dengan meja setinggi gedung (sandal raksasa menghantam, laba-laba), 1 atas meja (butir nasi, tetes air yang menangkap, kain lap), 2 celah dinding (gula dan ratusan semut), 3 kolong lemari gelap (laba-laba bermata menyala)',
  groundY: 0.06,
  freeHeight: true,
  far: 1100,
  safeZone: { xMin: -60, xMax: 60, zMin: -160, zMax: 12 },
  lamps: [],
  sceneProps: ['zona', 'panasX', 'panasY', 'jejak', 'sandalZ', 'nasi', 'air', 'airY', 'serap', 'baris', 'kepung', 'belah', 'laba', 'labaZ', 'labaJalan', 'airX', 'kering', 'lompat', 'siaga', 'kilau', 'panas', 'airPutar', 'dilantai', 'lesat', 'bayang', 'kepul', 'sandal', 'hantam', 'getar', 'debu', 'lemari', 'luar', 'labaKe'],
  getLamps(t, p) {
    const z = Math.round(p.zona ?? 0);
    if (z === 3) return [[0, 5.5, 5.8, 2.2], [-6, 4, 3, 2.0], [0.5, 2.6, (p.labaZ ?? -6) + 3.4, 1.7 * (p.kilau ?? 0)], [6, 5, 2, 1.5]];
    if (z === 2) return [[-2, 4.5, 5, 1.2]];
    return [[2.5, 4, 5.5, 0.5]];
  },
  build() {},

  meshes: {
    kamar: dapur.meshes.z0, tutup: dapur.meshes.tutup0,
    ...SEMUT.meshes, ...LABA.meshes,
    lantai: (b) => { ubin(b, [0.62, 0.52, 0.40], 1, [0.42, 0.20, 0.13]); b.at([-3.4, G, 0.9], { ry: 0.6 }, () => remah(2, 0.55)(b)); b.at([3.3, G, -1.8], { ry: 1.6 }, () => remah(7, 0.85)(b)); b.at([-5.8, G, -5.5], {}, () => gumpalDebu(b, 1.6, 4, 110)); b.at([-7, G, -15], { ry: 0.5 }, () => butirNasi(5, false)(b)); },
    lantaiJauh: (b) => { b.at([8.6, G, -9], { ry: 2 }, () => remah(9, 1.6)(b)); b.at([-1.2, G, -9], { ry: 0.35, s: 15 }, () => korek(b)); }, // lies where the sandal lands when `lemari` is on
    lemari: mukaLemari, luar: luarTerang,
    meja: (b) => { papan(b); for (const [x, z, ry, s] of [[-5.2, -3.2, 0.5, 2], [-7.4, 0.4, 2.2, 3], [-3.6, -8.5, 1.2, 4], [3.4, -7.4, 2.7, 5], [-9.5, -6, 0.1, 6], [0.4, -12.5, 0.4, 7]]) b.at([x, G + 0.40, z], { ry }, () => butirNasi(s)(b)); for (const [x, z, s, r] of [[-2.6, 1.0, 3, 0.18], [-4.4, 2.4, 5, 0.26], [4.0, -2.8, 6, 0.34], [2.5, 3.5, 8, 0.12]]) b.at([x, G, z], {}, () => remah(s, r)(b)); },
    tumpahan: (b) => { for (const [x, z, ry, s] of [[-5.4, -3.6, 0.5, 2], [-7.4, 0.4, 2.2, 3], [3.6, -5.4, 2.7, 5], [-2.4, -6.5, 0.1, 6]]) b.at([x, G + 0.40, z], { ry }, () => butirNasi(s)(b)); },
    nasi: butirNasi(1),
    // `jejak`: stray sugar on the floor beside the cloth, leading left to the heap at the wall
    jejak: (b) => { for (let i = 0; i < 26; i++) kristal(b, 4.6 - i * 0.42 + rnd(i, 5) * 0.3, G + 0.08, 0.2 + (rnd(i, 6) - 0.5) * 2.2, 0.11 + rnd(i, 7) * 0.12, i + 700); },
    kain: (b) => kainLap(b), ...Object.fromEntries(Array.from({ length: 10 }, (_, i) => [`noda${i}`, nodaBasah(-3.6, 1.6, 0.5 + i * 0.19)])), // damp patch in ten sizes: each follows the weave
    tetes, alasTetes, gumpal1: gumpal(1), gumpal2: gumpal(7),
    // tetes kecil di sekitar tetes utama
    percik: (b) => { for (const [x, z, r] of [[3.6, 1.0, 0.42], [3.3, 3.2, 0.2], [0.7, 0.7, 0.26], [4.4, 2.5, 0.16], [2.6, -0.4, 0.34]]) b.at([x, G, z], { s: r }, () => tetes(b)); },
    celah: (b) => { ubin(b, [0.52, 0.42, 0.30]); b.at([CELAH[0], G - 0.06, CELAH[1]], {}, () => dindingCelah(b)); b.at([GULA[0], G, GULA[1]], {}, () => gundukGula(b)); for (let i = 0; i < 60; i++) kristal(b, -1 + (rnd(i) - 0.5) * 9, Math.abs(1.9 - rnd(i, 2) * 6) < 0.6 ? G - 0.22 : G + 0.08, 0.5 - rnd(i, 2) * 6, 0.12 + rnd(i, 3) * 0.13, i + 400); b.at([4.6, G, -4.8], {}, () => gumpalDebu(b, 0.9, 6, 90)); },
    kolong,
    sandal: (b) => b.at([0, 0, 0], { s: 34 }, () => sandalJepit(b)),
    kepul1: asapPadat(2, [0.60, 0.51, 0.39]), kepul2: asapPadat(9, [0.54, 0.45, 0.34]),
    cincin: (b) => b.addLathe(0, 0, [[0.80, 0, [0, 0, 0]], [0.95, 0.05, [0.5, 0.42, 0.3]], [1.04, 0, [0, 0, 0]]], 48, [1, 0, 0.8]),
    // bekas dan cincin kayu di kaki meja kanan depan: patokan kecepatan saat tokoh jatuh melewatinya
    guratKaki: (b) => { for (let i = 0; i < 62; i++) { const y = 3 + i * 1.62 + rnd(i) * 0.9, r = y < 14 ? 3.08 + y * 0.06 : y < 77 ? 3.78 + y * 0.0127 : y < 81.2 ? 4.76 + (y - 77) * 0.367 : 6.3, cincin = i % 5 === 0, l = cincin ? 1.7 : 0.10 + rnd(i, 3) * 0.30, w = cincin ? 0.075 : 0.022 + rnd(i, 4) * 0.045, a0 = cincin ? -l : -0.9 + rnd(i, 2) * 1.8 - l, P = []; for (let k = 0; k <= 10; k++) { const q = a0 + (k / 10) * 2 * l; P.push([43.4 + Math.sin(q) * (r - w * 0.4), y, -132.7 + Math.cos(q) * (r - w * 0.4)]); } b.addTube(P, w, mul([0.36, 0.20, 0.095], cincin ? 0.62 : 0.5), [0.9, 0, 0, 'polos'], 6); } },
    garis: (b) => b.addTube([[0, -1, 0], [0, 0, 0], [0, 1, 0]], [0.002, 1, 0.002], [0.9, 0.95, 1], [1, 0, 0.8, 'polos'], 5),
    // bayangan sentuh: warna ubin yang menggelap ke tengah
    ...Object.fromEntries([1, 2, 3, 4].map((k) => [`bayang${k}`, (b) => b.addLathe(0, 0, Array.from({ length: 25 }, (_, i) => { const u = 1 - i / 24, g = 1 - 0.19 * k * (1 - u * u) ** 2; return [u, 0.0001 * i, mul([0.62, 0.52, 0.40], g)]; }), 40, [0.34, 0.02, 0, 'plester'])])),
    kepulHalus: asapPadat(5, [0.50, 0.43, 0.33]),
    remahKecil: remah(3, 0.12), berkas: (b) => b.addLightCone(46, 1.5, 9, [1.0, 0.82, 0.55], 0.30),
  },

  animate({ draw, mesh, life, t, p, at, shadow }) {
    const z = Math.round(p.zona ?? 0), ht = clamp(p.hantam ?? 0), g = Math.max(p.getar ?? 0, ht > 0 ? (1 - ht) ** 1.5 : 0), gy = g * Math.abs(Math.sin(t * 41)) * 0.06, debu = p.debu ?? 0.5, taruh = (m, o) => { const [q, s] = besar(o); draw(m, at(q[0], q[1] + gy, q[2], s)); };
    if (z < 2) { const o = z && !p.dilantai ? MEJA : LANTAI; if (!shadow) { taruh(mesh.kamar, o); taruh(mesh.tutup, o); } }

    /** Laba-laba di (x, z), menghadap kamera (+z). lompat 0..1 = busur ke arah tokoh. */
    const laba = (x0, z0, z1) => {
      if ((p.laba ?? 0) < 0.01) return; const u = clamp(p.lompat ?? 0), hantam = z === 0 && (p.sandal ?? 0) >= 0.98, Z = hantam ? -6.9 : z0 + (z1 - z0) * u, y = G + Math.sin(Math.PI * u) * 2.6;
      LABA.draw(draw, mesh, at, [x0, u > 0 && !hantam ? y : G, Z], -Math.PI / 2 + 0.10 * Math.sin(t * 0.7), { aksi: hantam ? 'gepeng' : u > 0.02 && u < 0.98 ? 'lompat' : (p.siaga ?? 0) < 0.05 && p.labaJalan ? 'jalan' : 'diam', t, jarak: Z, siaga: p.siaga ?? 0, kilau: (p.kilau ?? 0) * (0.86 + 0.14 * Math.sin(t * 3)), rz: u > 0 && u < 1 && !hantam ? 0.35 * Math.cos(Math.PI * u) : 0, s: 1.15 });
    };

    /** Heat leaving his body; `panasX`/`panasY` = where he stands, away from the usual spot. */
    const panas = () => { const ps = p.panas ?? 0; if (ps > 0.01) { life.halo(draw, (H[0] + (p.panasX ?? 0)), 1.0 + (p.panasY ?? 0), H[2] - 0.3, 1.5, 0.40 * ps, [1, 0.40, 0.10]); for (let i = 0; i < 16; i++) { const u = fr(t * 0.5 + rnd(i)); life.halo(draw, (H[0] + (p.panasX ?? 0)) + (rnd(i, 2) - 0.5) * 1.1 + Math.sin(t * 2 + i) * 0.12, 0.7 + (p.panasY ?? 0) + u * 2.2, H[2] - 0.2, 0.16 + u * 0.14, 0.45 * ps * Math.sin(Math.PI * u), [1, 0.45, 0.14]); } } };

    // fall and landing of the hero at H: `lesat` = speed streaks + marks on the table leg, `bayang` 0..1 = contact shadow, `kepul` 0..1 = dust puff
    const jatuhan = () => {
      const ls = p.lesat ?? 0, by = p.bayang ?? 0, kp = p.kepul ?? 0;
      if (ls > 0.01) {
        draw(mesh.guratKaki, at(0, 0, 0));
        if (!shadow && p.camPos) for (let i = 0; i < 34; i++) { const [cx, cy, cz] = p.camPos, a = rnd(i, 21) * TAU, r = 3.2 + rnd(i, 22) * 6, S = 44, y = cy + ((((rnd(i, 23) * S - cy) % S) + S) % S) - S / 2, w = 0.012 + rnd(i, 24) * 0.016; draw(mesh.garis, at(cx + Math.cos(a) * r, y, cz - 8 + Math.sin(a) * r * 0.8, { s: [w, 2.2 * ls, w] }), { glow: 0.55 * ls }); }
      }
      if (by > 0.02 && !shadow) draw(mesh[`bayang${Math.max(1, Math.min(4, Math.ceil(by * 4)))}`], at(H[0], G + 0.006, H[2] + 0.02, { s: [0.45 + 0.35 * by, 1, 0.26 + 0.16 * by] }));
      if (kp > 0.01 && kp < 0.99 && !shadow) {
        const naik = Math.sin(Math.PI * Math.min(1, 0.12 + kp * 0.9)), sebar = 1 - (1 - kp) ** 2.4;
        for (let i = 0; i < 22; i++) { const a = (i / 22) * TAU + rnd(i, 31) * 0.3, r = 0.40 + sebar * (0.35 + rnd(i, 32) * 0.65), q = (0.05 + rnd(i, 33) * 0.075) * naik; if (q > 0.01) draw(mesh.kepulHalus, at(H[0] + Math.cos(a) * r, G + q * 0.5 + sebar * rnd(i, 34) * 0.22, H[2] + 0.05 + Math.sin(a) * r * 0.55, { ry: i * 2.1, s: [q * 1.5, q * 0.8, q * 1.1] })); if (i % 2) life.halo(draw, H[0] + Math.cos(a) * r * 0.92, G + 0.10 + sebar * 0.12, H[2] - 0.45 - rnd(i, 39) * 0.3, 0.18 + sebar * 0.24, 0.12 * naik, [0.95, 0.84, 0.66]); }
        for (let i = 0; i < 9; i++) { const a = rnd(i, 35) * TAU, r = 0.4 + kp * (0.8 + rnd(i, 36)), y = 4 * kp * (1 - kp) * (0.35 + rnd(i, 37) * 0.6); draw(mesh.remahKecil, at(H[0] + Math.cos(a) * r, G + 0.03 + y, H[2] + Math.sin(a) * r * 0.6, { rx: kp * 9 + i, s: 0.12 + rnd(i, 38) * 0.18 })); }
      }
    };
    if (z === 0) {
      draw(mesh.lantai, at(0, gy, 0)); const lm = (p.lemari ?? 0) > 0.5; draw(lm ? mesh.lemari : mesh.lantaiJauh, at(0, gy, 0));
      const s = p.sandal ?? 0; laba(0.3, p.labaZ ?? -6, p.labaZ !== undefined ? p.labaZ + 2 : -4);
      if (s > 0.005) { // toe comes down first; sole is 34 long, toe toward the camera at z -6.5
        const v = s >= 1 ? 1 : s * s, y = G + (1 - v) * 62 + 0.5 + 0.05 * (s >= 0.98 ? 1 : 0); draw(mesh.sandal, lm ? at(6.4, y, -14.6, { ry: Math.PI, rz: (1 - v) * 0.5, rx: (1 - v) * 0.5 }) : at(0.4, y, p.sandalZ ?? -23.5, { ry: -Math.PI / 2, rz: (1 - v) * 0.8 })); // `lemari`: slapped down along the cabinet's mouth, toe to the left
        if (s >= 0.98 && ht > 0 && ht < 0.98 && !shadow) { const w = 1 - ht; // dust ring blows out as `hantam` runs 0..1
          for (let i = 0; i < 54; i++) { const a = (i / 54) * TAU, naik = Math.sin(Math.PI * clamp(0.10 + ht * 0.95)), r = 7.2 + ht ** 0.5 * (3 + rnd(i) * 5), q = (0.7 + rnd(i, 2) * 0.9) * naik * (1 - 0.35 * Math.max(0, Math.cos(a))); if (q > 0.03) draw(mesh[i % 2 ? 'kepul1' : 'kepul2'], at(0.4 + Math.sin(a) * r * 1.25, G + q * 0.25 + ht * rnd(i, 4) * 0.9, -13 + Math.cos(a) * r, { ry: i * 2.1, s: [q * 1.5, q * (0.7 + rnd(i, 6) * 0.5), q * 1.2] })); } draw(mesh.cincin, at(0.4, G + 0.05, -10, { s: [8 + (1 - w) * 14, 3, 6 + (1 - w) * 11] }), { glow: 0.6 * w }); }
      }
      jatuhan();
      panas();
      if (g > 0.01) for (let i = 0; i < 40; i++) { const u = fr(t * 1.9 + rnd(i)); draw(mesh.remahKecil, at((rnd(i, 2) - 0.5) * 11, G + Math.sin(Math.PI * u) * (0.5 + rnd(i, 3) * 1.6) * g, (lm ? Math.min(4, (p.camPos?.[2] ?? 12) - 8) : 4) - rnd(i, 4) * 9, { rx: u * 6 + i, s: 0.5 + rnd(i, 5) })); }
      life.motes(draw, t, { count: Math.round(30 + 60 * debu), area: [-9, 9, 0.3, 11, -20, 5], size: 0.020, color: [1, 0.88, 0.64] });
    }

    if (z === 1) {
      draw(p.dilantai ? mesh.lantai : mesh.meja, at(0, 0, 0)); if (p.dilantai) { draw(mesh.tumpahan, at(0, 0, 0)); jatuhan(); } // `dilantai`: rice, water and cloth lie on the floor instead of the table
      // rice: nasi 0 = lying beside the hero, 1 = held overhead
      const n = clamp(p.nasi ?? 0), e = n * n * (3 - 2 * n), naik = halus(0, 0.6, n), nx = -1.75 * (1 - halus(0.5, 1, n)), goyang = Math.sin(t * 9) * 0.02 * e; draw(mesh.nasi, at(H[0] + nx, G + 0.40 + naik * 1.50 + Math.sin(Math.PI * halus(0.3, 1, n)) * 0.18, H[2] + 0.12 * (1 - e) - 0.02, { ry: 0.35 * (1 - e), rz: goyang + Math.sin(Math.PI * n) * 0.35 }));
      panas(); if ((p.jejak ?? 0) > 0.5) draw(mesh.jejak, at(0, 0, 0));
      draw(mesh.kain, at(KAIN[0], G, KAIN[1])); const sr = clamp(p.serap ?? 0); if (sr > 0.02) draw(mesh[`noda${Math.min(9, Math.floor(sr * 10))}`], at(KAIN[0] - 3.6, G + 0.004, KAIN[1] + 1.6));
      // water: air 0 = drop at rest .. 0.35 on the hand .. 0.7 on the face .. 1 whole upper body
      const a = clamp(p.air ?? 0), [tx, tz, tr] = TETES, w = Math.sin(t * 3.1) * 0.012 + Math.sin(t * 5.3) * 0.006 + a * 0.02 * Math.sin(t * 9), sisa = 1 - 0.55 * halus(0.35, 1, a), R = tr * Math.cbrt(sisa), tertarik = halus(0.02, 0.35, a) * (1 - halus(0.75, 1, a));
      if (!p.kering) {
        if (!shadow) draw(mesh.alasTetes, at(tx, G, tz, { s: [R * 0.72, 1, R * 0.72] }));
        draw(mesh.tetes, at(tx - 0.15 * tertarik, G, tz, { rz: 0.10 * tertarik, s: [R * (1 + w + 0.10 * tertarik), R * (1 - w - 0.05 * tertarik), R * (1 + w)] }), { kaca: 1 });
        draw(mesh.percik, at(0, 0, 0), { kaca: 1 });
      }
      if (a > 0.02) {
        // `airX`/`airY`: follows the hero when they move
        const ox = H[0] + (p.airX ?? 0), oy = p.airY ?? 0, oz = H[2] + 0.16, ap = p.airPutar ?? 0, B = (x0, y0, r, i, k = 1, sy = 1) => { if (r * k < 0.02) return; const x = x0 * Math.cos(ap) - (y0 - 0.8) * Math.sin(ap), y = 0.8 + x0 * Math.sin(ap) + (y0 - 0.8) * Math.cos(ap); const q = 1 + 0.05 * Math.sin(t * 6 + i * 2.1), r1 = r * k; draw(mesh[i % 2 ? 'gumpal1' : 'gumpal2'], at(ox + x + 0.012 * Math.sin(t * 7 + i), oy + y + 0.012 * Math.cos(t * 5 + i), oz, { ry: i + t * 0.25, rz: Math.sin(t * 1.4 + i) * 0.3, s: [r1 * q, (r1 * sy) / q, r1 * 0.62] }), { kaca: 1 }); };
        const tangan = halus(0.03, 0.30, a), lengan = halus(0.25, 0.55, a), muka = halus(0.50, 0.80, a), badan = halus(0.75, 1, a);
        B(0.43, 0.95, 0.24, 1, tangan); B(0.62, 0.86, 0.20, 2, tangan * (1 - muka)); B(0.32, 1.08, 0.27, 3, lengan); B(0.18, 1.18, 0.25, 4, lengan); B(-0.30, 0.98, 0.25, 5, lengan * muka);
        B(0, 1.36, 0.43, 6, muka, 0.94); B(0, 0.98, 0.42, 7, badan, 0.85);
        if (tangan > 0.1 && muka < 0.9 && !p.kering) for (let i = 0; i < 4; i++) { const u = (i + 0.5) / 4; B(0.6 + (tx - 0.75 - 0.6) * u, 0.84 - 0.10 * Math.sin(Math.PI * u), 0.15, 10 + i, tangan * (1 - muka)); }
        for (let i = 0; i < 7; i++) { const u = fr(t * 0.5 + rnd(i, 8)); if (muka > 0.5) B((rnd(i) - 0.5) * 0.35, 1.18 + u * 0.42, 0.030 + rnd(i, 3) * 0.025, 20 + i, Math.sin(Math.PI * u)); }
      }
      life.motes(draw, t, { count: Math.round(24 + 60 * debu), area: [-8, 9, 0.4, 10, -16, 5], size: 0.020, color: [1, 0.90, 0.68] });
    }

    if (z === 2) {
      draw(mesh.celah, at(0, 0, 0));
      const kp = p.kepung ?? 0, bs = p.baris ?? 0, laju = 1.5, taruhSemut = (x, zz, ry, jarak, i, s = 1) => { const dekat = p.camPos ? Math.hypot(p.camPos[0] - x, p.camPos[2] - zz) < 5.5 : false; SEMUT.draw(draw, mesh, at(x, G - 0.004, zz, { ry, s: s * (0.86 + rnd(i, 11) * 0.24) }), { jarak, dekat, fase: rnd(i, 12) }); };
      if (bs > 0.01) { const jeda = 2.1, n = Math.floor((BARIS.L * bs) / jeda); for (let i = 0; i <= n; i++) { const d = fr((i * jeda + t * laju) / BARIS.L) * BARIS.L; if (d > BARIS.L * bs + 0.01) continue; const [x, zz, ry] = BARIS.di(d); taruhSemut(x + (i % 2 ? 0.25 : -0.25), zz, ry, t * laju, i); } }
      if (kp > 0.001) JALUR.forEach(({ f, T, L }, i) => {
        const mulai = (i / N_SEMUT) * 0.55 + rnd(i, 9) * 0.05, u0 = clamp((kp - mulai) / 0.40); if (u0 <= 0) return; const d = L * (1 - (1 - u0) ** 1.35); let k = 1; while (k < 24 && T[k] < d) k++; const u = (k - 1 + clamp((d - T[k - 1]) / (T[k] - T[k - 1] || 1))) / 24, [x, zz] = f(u), [x2, z2] = f(Math.min(1, u + 0.02)), tiba = halus(0.86, 1, u0), jalan = Math.atan2(-(z2 - zz), x2 - x + 1e-6), hadap = Math.atan2(-(H[2] - zz), H[0] - x); let beda = hadap - jalan; beda = Math.atan2(Math.sin(beda), Math.cos(beda));
        const maju = tiba * 0.16 * Math.max(0, Math.sin(t * 2.2 + i * 1.9)); 
          // `belah` 0..1: ants give way along his run from (-0.6, 2.6) to (4.4, 3.9), the path of the "breaks through" scene
          const bl = p.belah ?? 0; let gx = 0, gz = 0; if (bl > 0) { const ax = 0.968, az = 0.252, rx = x + 0.6, rz = zz - 2.6, sj = rx * ax + rz * az, e = rz * ax - rx * az, k = halus(-2.6, -0.4, bl * 5.17 - sj + 0.6) * halus(-1.5, 0, sj), dorong = Math.max(0, 1.7 - Math.abs(e)) * k * (e < 0 ? -1 : 1); gx = -az * dorong; gz = ax * dorong; }
          taruhSemut(x + gx + Math.cos(hadap) * maju, zz + gz - Math.sin(hadap) * maju, u0 >= 1 ? hadap + Math.sin(t * 1.7 + i) * 0.10 : jalan + beda * tiba, (d + tiba * Math.sin(t * 2.2 + i) * 0.16) / 1.0, i, 1);
      });
      life.motes(draw, t, { count: Math.round(20 + 50 * debu), area: [-7, 7, 0.4, 9, -8, 5], size: 0.018, color: [1, 0.90, 0.68] });
    }

    if (z === 3) {
      draw(mesh.kolong, at(0, 0, 0)); if (p.luar) draw(mesh.luar, at(0, 0, 0)); laba(0.35, p.labaZ ?? -6, p.labaKe ?? 0.2);
      const kl = p.kilau ?? 0; if (kl > 0.01 && (p.laba ?? 0) > 0 && !((p.lompat ?? 0) > 0.01)) life.halo(draw, 0.35, 1.45, (p.labaZ ?? -6) + 1.6, 1.5, 0.05 * kl, [1, 0.10, 0.03]);
      draw(mesh.berkas, at(-7, 9.6, 8.6, { ry: Math.PI / 2 - 0.35, rz: -0.22 }), { glow: 0.35 });
      life.motes(draw, t * 0.6, { count: Math.round(40 + 90 * debu), area: [-7, 7, 0.3, 9, -10, 5], size: 0.014, color: [0.85, 0.80, 0.66] });
    }
  },
  crowd: [],

  lighting: {
    dk_siang: { base: 'vibrant_day', sunDir: [0.42, 0.72, 0.60], sunColor: [0.84, 0.72, 0.54], skyColor: [0.46, 0.50, 0.58], groundColor: [0.34, 0.26, 0.19], fogColor: [0.62, 0.55, 0.43], fogDensity: 0.0011, lampGlow: 0.8, lampColor: [1.0, 0.80, 0.55], emissive: 1, luma: [60, 200] },
    dk_dingin: { base: 'dk_siang', sunDir: [-0.35, 0.62, 0.55], sunColor: [0.24, 0.28, 0.38], skyColor: [0.30, 0.40, 0.60], groundColor: [0.14, 0.16, 0.24], fogColor: [0.16, 0.22, 0.34], fogDensity: 0.0016, emissive: 0.45, lampGlow: 0.35, lampColor: [0.6, 0.75, 1.0], charBoost: 0.35, luma: [25, 150] },
    dk_kolong: { base: 'room_dark', stars: 0, moonDisc: [0, 0, 0], sunDir: [-0.25, 0.32, 0.92], sunColor: [0.15, 0.14, 0.13], skyColor: [0.13, 0.15, 0.21], groundColor: [0.09, 0.08, 0.08], fogColor: [0.010, 0.011, 0.018], fogDensity: 0.040, skyTop: [0.01, 0.01, 0.02], skyHorizon: [0.02, 0.02, 0.03], lampGlow: 1.5, lampColor: [1.0, 0.78, 0.52], emissive: 1, exposure: 1.1, charBoost: 0.45, charRim: 0.6, luma: [10, 120] },
  },

  shots: {
    dk_menjulang: { desc: 'jauh rendah; tokoh kecil di lantai, meja dan kursi menjulang seperti gedung', heroPosition: [-0.5, G, 2.6], characterProps: { facing: 'back' }, mood: 'look_up', sceneProps: { zona: 0 }, camera: cam([0.5, 0.55, 6.6], [0.3, 0.75, 7.6], [-0.1, 4.2, -6], [-0.2, 6.4, -6], 19) },
    dk_lantai_ms: { desc: 'sedang; tokoh kaget di atas ubin raksasa, remah roti sebesar kepalanya', heroPosition: [-0.3, G, 2.6], mood: 'surprised', sceneProps: { zona: 0 }, camera: cam([0.2, 1.0, 6.9], [0.1, 1.05, 6.3], [-0.15, 1.35, 2], [-0.15, 1.35, 2], 34) },
    dk_seberang: { desc: 'jauh; tokoh berjalan menyeberangi lantai dapur yang terasa satu kilometer', heroPosition: { from: [-2.0, G, 1.4], to: [1.0, G, 1.4], ease: 'linear' }, characterProps: { facing: 'side' }, mood: 'walk', sceneProps: { zona: 0 }, camera: cam([-0.4, 2.3, 9.6], [0.4, 2.7, 9.6], [-0.3, 3.0, -4], [0.2, 3.2, -4], 24) },
    dk_panjat: { desc: 'jauh, mendongak; tokoh memanjat kaki meja sebesar menara', heroPosition: { from: [43, 40, -127.4], to: [43, 45, -127.4], ease: 'linear' }, characterProps: { facing: 'back' }, mood: 'panjat', sceneProps: { zona: 0 }, camera: cam([45.4, 38.6, -119.5], [45.2, 41.6, -119.5], [42.9, 43.2, -127.6], [42.9, 47.0, -127.6], 36) },
    dk_panjat_atas: { desc: 'dari atas; tokoh memanjat kaki meja, lantai jauh di bawah', heroPosition: { from: [43, 78, -125.8], to: [43, 80.4, -125.8], ease: 'linear' }, characterProps: { facing: 'back' }, mood: 'panjat', sceneProps: { zona: 0 }, camera: cam([46.5, 83.6, -119.6], [46.2, 86.4, -119.6], [43.2, 78.2, -126], [43.2, 80.8, -126], 34) },
    dk_meja_wide: { desc: 'jauh; di atas meja: gelas dan piring setinggi menara di belakang tokoh', heroPosition: [-0.5, G, 2.6], mood: 'wonder', sceneProps: { zona: 1, kering: 1 }, camera: cam([0.6, 1.6, 9.2], [0.3, 2.0, 8.2], [0.2, 3.0, -6], [0.1, 3.2, -6], 24) },
    dk_terpeleset: { desc: 'sedang; tokoh kehilangan keseimbangan di tepi meja lalu terjun ke arah kamera', heroPosition: { from: [0, G, 3.95], to: [0.1, -3.6, 6.6], start: 0.5, end: 1, ease: 'in' }, mood: 'terpeleset', characterProps: { putar: { from: 0, to: -1.5, start: 0.45, end: 1 } }, sceneProps: { zona: 1, kering: 1 }, camera: cam([1.8, 1.7, 11.6], [1.5, 1.0, 11.6], [0.1, 0.5, 3], [0.1, -1.2, 3], 34) },
    dk_jatuh: { desc: 'sedang; tokoh jatuh berputar dari tepi meja, dapur melesat ke atas', heroPosition: { from: [-6, 88, -106], to: [-6, 16, -106], ease: 'in' }, mood: 'jatuh', characterProps: { putar: { from: 0.4, to: 5.6 } }, sceneProps: { zona: 0 }, camera: cam([0.3, 3.4, 5.4], [-0.3, 3.0, 5.4], [0, 0.75, 0], [0, 0.85, 0], 30, { follow: true }) },
    dk_mendarat: { desc: 'sedang rendah; tokoh mendarat ringan di lantai, memantul, lalu bangkit', heroPosition: { from: [0, 9, 2.6], to: [0, G, 2.6], start: 0, end: 0.22, ease: 'in' }, characterProps: { putar: { from: 1.5, to: 0, start: 0.42, end: 0.58 } }, mood: 'terkapar', acting: '+0 terkapar; +1.7 surprised .3; +2.6 happy .4', sceneProps: { zona: 0 }, camera: cam([0.4, 0.8, 7.2], [0.2, 0.95, 6.4], [0, 1.1, 2], [0, 1.15, 2], 32) },
    dk_nasi: { desc: 'sedang; tokoh mengangkat sebutir nasi yang hampir sebesar tubuhnya', heroPosition: [0, G, 2.6], mood: 'work', acting: '+0 work; +0.7 angkat_berat .5', sceneProps: { zona: 1, kering: 1, nasi: { from: 0, to: 1, start: 0.22, end: 0.5 } }, camera: cam([-0.3, 0.95, 7.4], [0.1, 1.05, 6.9], [-0.15, 1.45, 2], [0, 1.45, 2], 34) },
    dk_tetes: { desc: 'sedang; tokoh kehausan mendekati tetes air setinggi badannya', heroPosition: { from: [-1.3, G, 2.6], to: [-0.1, G, 2.6], start: 0, end: 0.6, ease: 'linear' }, characterProps: { facing: 'side' }, mood: 'walk', sceneProps: { zona: 1, nasi: 0 }, camera: cam([0.7, 1.2, 8.0], [0.8, 1.2, 7.4], [0.6, 1.25, 2], [0.75, 1.2, 2], 34) },
    dk_terjebak: { desc: 'sedang; air merambat dari tangan ke lengan lalu menutup wajah tokoh', heroPosition: [0, G, 2.6], mood: 'surprised', acting: '+0 point_side; +1.0 surprised .3; +2.4 sesak .5', sceneProps: { zona: 1, nasi: 0, air: { from: 0, to: 0.86, start: 0.05, end: 0.85 } }, camera: cam([0.5, 1.2, 7.0], [0.2, 1.25, 6.1], [0.45, 1.25, 2.4], [0.1, 1.3, 2.4], 36) },
    dk_terjebak_cu: { desc: 'dekat; wajah tokoh terbungkus air, tak bisa bernapas', heroPosition: [0, G, 2.6], mood: 'sesak', sceneProps: { zona: 1, nasi: 0, air: 1 }, camera: cam([0.25, 1.32, 5.5], [0.1, 1.32, 5.0], [0, 1.28, 2.6], [0, 1.28, 2.6], 52) },
    dk_kain: { desc: 'sedang; tokoh rebah di kain lap, kain menyerap air dari tubuhnya', heroPosition: [9.0, 0.85, 2.3], mood: 'terkapar', characterProps: { putar: 1.45 }, sceneProps: { zona: 1, nasi: 0, serap: { from: 0, to: 1, start: 0.1, end: 0.8 } }, camera: cam([8.7, 3.9, 8.0], [8.9, 3.6, 7.4], [9.1, 1.1, 1.8], [9.1, 1.1, 1.8], 34) },
    dk_gigil: { desc: 'sedang; tokoh menggigil dalam cahaya biru dingin, dapur jauh dan gelap', lighting: 'dk_dingin', heroPosition: [-0.2, G, 2.6], mood: 'menggigil', sceneProps: { zona: 0 }, camera: cam([0.2, 1.1, 7.0], [0.0, 1.15, 6.0], [-0.1, 1.35, 2], [-0.15, 1.25, 2], 36) },
    dk_gula: { desc: 'jauh; tokoh menemukan gundukan gula, celah gelap di dinding di belakangnya', heroPosition: [0.9, G, 2.6], characterProps: { facing: 'back' }, mood: 'wonder', sceneProps: { zona: 2 }, camera: cam([1.2, 1.9, 8.6], [0.6, 1.9, 7.8], [-0.6, 1.8, -3], [-0.6, 1.7, -3], 28) },
    dk_semut_keluar: { desc: 'sedang; semut-semut berbaris keluar dari celah dinding menuju gula', showCharacter: false, sceneProps: { zona: 2, baris: { from: 0.45, to: 1 } }, camera: cam([3.4, 1.9, 2.8], [2.6, 1.7, 1.9], [0.7, 1.3, -6], [0.3, 1.1, -5], 28) },
    dk_kepung: { desc: 'jauh tinggi; ratusan semut mengepung tokoh dari segala arah', heroPosition: H, mood: 'scared', sceneProps: { zona: 2, kepung: { from: 0.1, to: 1, start: 0, end: 0.85 } }, camera: cam([0.8, 5.6, 12.6], [0.3, 7.2, 12.2], [0.1, 0.9, 0.6], [0, 0.7, 1.2], 28) },
    dk_kepung_cu: { desc: 'sedang rendah; tokoh ketakutan, semut-semut mendekat di sekelilingnya', heroPosition: H, mood: 'scared', sceneProps: { zona: 2, kepung: 1 }, camera: cam([-1.5, 1.35, 7.0], [-1.2, 1.4, 6.5], [0.1, 1.2, 2], [0.1, 1.2, 2], 34) },
    dk_kolong: { desc: 'jauh; tokoh berlari masuk ke kolong lemari yang gelap dan berdebu', lighting: 'dk_kolong', heroPosition: [-0.3, G, 2.6], characterProps: { facing: 'back' }, mood: 'look_away', sceneProps: { zona: 3 }, camera: cam([0.6, 1.5, 8.6], [0.4, 1.6, 7.6], [0, 2.6, -6], [0, 2.6, -6], 24) },
    dk_mata: { desc: 'sedang; tokoh lega menghadap kamera, delapan mata menyala dalam gelap di belakangnya', lighting: 'dk_kolong', heroPosition: [-0.75, G, 2.6], mood: 'happy', sceneProps: { zona: 3, laba: 1, labaZ: { from: -7.5, to: -4.2 }, labaJalan: 1, kilau: { from: 0, to: 1, start: 0.3, end: 0.5 } }, camera: cam([0.1, 1.35, 7.0], [0.15, 1.4, 6.4], [-0.15, 1.45, 0], [-0.1, 1.5, 0], 34) },
    dk_laba_cu: { desc: 'dekat; wajah laba-laba berbulu, mata menyala, kaki depan terangkat', showCharacter: false, lighting: 'dk_kolong', sceneProps: { zona: 3, laba: 1, labaZ: -3, siaga: { from: 0, to: 1, start: 0.2, end: 0.7 }, kilau: 0.8 }, camera: cam([-0.5, 1.2, 3.8], [0.0, 1.25, 3.2], [0.35, 1.45, -2], [0.35, 1.55, -2], 32) },
    dk_lompat: { desc: 'sedang; laba-laba melompat ke arah tokoh', lighting: 'dk_kolong', heroPosition: [-0.7, G, 3.0], mood: 'scared', sceneProps: { zona: 3, laba: 1, labaZ: -6, kilau: 1, siaga: { from: 1, to: 0, start: 0.3, end: 0.4 }, lompat: { from: 0, to: 0.8, start: 0.35, end: 1, ease: 'in' } }, camera: cam([0.4, 0.9, 7.4], [0.3, 0.8, 7.2], [0, 1.8, 0], [0, 2.0, 0], 28) },
    dk_kabur: { desc: 'dari dalam kolong menghadap keluar; tokoh lari ke lantai dapur yang terang, laba-laba mendarat dan mengejar', lighting: 'dk_kolong', heroPosition: { from: [-2.4, G, 3.6], to: [-3.6, G, 11.5], ease: 'linear' }, characterProps: { facing: 'back' }, mood: 'run', sceneProps: { zona: 3, luar: 1, laba: 1, labaZ: -5, labaKe: { from: 0.2, to: 5.5, start: 0.35, end: 1, ease: 'in' }, labaJalan: 1, lompat: { from: 0.72, to: 1, start: 0, end: 0.35, ease: 'linear' } }, camera: cam([-1.6, 2.2, -6.6], [-1.7, 2.1, -4.6], [-1.5, 3.4, 8], [-1.6, 3.2, 8], 24) },
    dk_keluar: { desc: 'jauh rendah; tokoh lari keluar dari celah gelap di bawah lemari ke lantai terang, laba-laba mengejar', heroPosition: { from: [-0.2, G, -20], to: [-1.3, G, -4], ease: 'linear' }, characterProps: { facing: 'front' }, mood: 'run', sceneProps: { zona: 0, lemari: 1, laba: 1, labaJalan: 1, labaZ: { from: -31, to: -12, ease: 'linear' }, kilau: 0.6 }, camera: cam([1.2, 1.5, -10], [0.6, 1.3, 1.6], [-0.2, 3.4, -24], [-0.3, 2.6, -14], 28) },
    dk_sandal: { desc: 'jauh; sandal raksasa jatuh dari langit dan menghantam laba-laba, debu beterbangan', heroPosition: [-1.1, G, 3.2], mood: 'surprised', characterProps: { facing: 'back' }, sceneProps: { zona: 0, laba: 1, labaZ: -10, siaga: { from: 1, to: 0, start: 0.2, end: 0.35 }, sandal: { from: 0, to: 1, start: 0.12, end: 0.35, ease: 'linear' }, hantam: { from: 0, to: 1, start: 0.35, end: 1, ease: 'linear' } }, camera: cam([0.9, 2.2, 11.5], [0.8, 2.5, 11.0], [0.1, 3.0, -6], [0.1, 2.6, -6], 26) },
    dk_ibu: { desc: 'jauh; ibu setinggi gunung berdiri di dapur, sandal di tangan, tokoh melambai kecil di lantai', heroPosition: [-0.7, G, 2.6], characterProps: { facing: 'back' }, mood: 'cheer', extras: [{ character: 'ibu_rumah', position: [22, -100], mood: 'look_down', props: { skala: 130 } }], sceneProps: { zona: 0 }, camera: cam([0.5, 0.5, 7.4], [0.4, 0.55, 7.2], [1.3, 8.6, -6], [1.4, 9.2, -6], 16) },
    dk_ibu_incar: { desc: 'sedang dari bawah; ibu membungkuk, menyipitkan mata, sandal terangkat', showCharacter: false, extras: [{ character: 'ibu_rumah', position: [0, -100], mood: 'incar', props: { skala: 130 } }], sceneProps: { zona: 0 }, camera: cam([4, 96, 60], [6, 118, 20], [9, 168, -100], [10, 172, -100], 34) },
    dk_melambai: { desc: 'sedang; tokoh melambai dan berteriak ke atas sekuat tenaga', heroPosition: [-0.1, G, 2.6], mood: 'cheer', sceneProps: { zona: 0 }, camera: cam([0.3, 2.2, 6.6], [0.2, 2.5, 6.2], [-0.05, 1.3, 2.4], [-0.05, 1.3, 2.4], 34) },
  },
};
