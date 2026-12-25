// Kota Malam T-Rex: jalan raya lebar 16 m (x -8..8) di antara gedung 25-60 m, aspal basah, skala asli. T-Rex 12 m, ayam 0,42 m.
// Jalan raya sejajar z (z 36 .. -62), perempatan di z -23..-9. T-Rex biasanya di z -8..0 menghadap +z, tank datang dari +z.
// Titik temu (hidung di bawah sayap, donat di mulut, ekor kena tiang/tank, moncong kena heli) selalu dihitung dari titikTrex/titikAyam, tidak pernah ditulis tangan.
import { mat4 } from '../../engine/math.js';
import { C, METAL, rnd } from '../props/parts.js';
import { bus, lampuLalin, menara, mobil, reklame } from '../props/kota_kit.js';
import { JARAK_TREX, POSE_TREX, TREX_MESHES, drawTrex, jalurTrex, titikTrex } from '../props/trex_kit.js';
import { AYAM_MESHES, POSE_AYAM, drawAyam, titikAyam } from '../props/ayam_kit.js';
import { NEON, balokJalan, donatRaksasa, genangan, halte, hidran, kerikil, kerucut, kilau, kiosDonat, lampuKota, papanLebar, papanNeon } from '../props/kotatrex_jalan.js';
import { MILITER_MESHES, arah, bidik, drawHeli, drawTank } from '../props/kotatrex_kit.js';
import { SHOTS } from './kota_trex_shots.js';

const Y = 0.06, TAU = Math.PI * 2, HANGAT = [1.0, 0.74, 0.40];
const num = (v, d) => (typeof v === 'number' ? v : d), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, k) => a + (b - a) * k, fr = (v) => v - Math.floor(v);
const seg = (a, b, u) => clamp((u - a) / (b - a)), halus = (a, b, u) => { const x = seg(a, b, u); return x * x * (3 - 2 * x); };
const at = (x, y, z, o = {}) => { const m = mat4.trs(x, y, z, o.ry || 0, 1, 1, 1); return rotasi(m, o); };
function rotasi(m, { rx = 0, rz = 0, s = 1 }) { const S = Array.isArray(s) ? s : [s, s, s], a = Math.cos(rx), b = Math.sin(rx), c = Math.cos(rz), d = Math.sin(rz); return mat4.multiply(m, new Float32Array([c * S[0], d * a * S[0], d * b * S[0], 0, -d * S[1], c * a * S[1], c * b * S[1], 0, 0, -b * S[2], a * S[2], 0, 0, 0, 0, 1])); }

// --- letak benda -------------------------------------------------------------------------------------------------------------
const GEDUNG = [ // x, z, skala, opsi menara (muka ke jalan raya)
  [-18, -2, 1.75, { w: 7.92, d: 6.71, h: 17.5, floor: 1.5, style: 'pita', col: [0.52, 0.34, 0.26], lit: 0.5, seed: 3, toko: [0.62, 0.13, 0.10], mahkota: 'tangki' }],
  [18, -2, 1.75, { w: 7.92, d: 6.71, h: 21.5, floor: 1.5, style: 'beton', col: [0.44, 0.46, 0.54], lit: 0.5, seed: 9, toko: [0.08, 0.32, 0.44] }],
  [-18, 12.4, 1.75, { w: 7.92, d: 6.71, h: 25.5, floor: 1.5, style: 'kaca', glass: [0.06, 0.16, 0.30], lit: 0.45, seed: 14, toko: [0.50, 0.30, 0.06], step: [0.7, 0.74] }],
  [18, 12.4, 1.75, { w: 7.92, d: 6.71, h: 16.1, floor: 1.5, style: 'beton', col: [0.56, 0.44, 0.34], lit: 0.52, seed: 21, toko: [0.16, 0.42, 0.24], mahkota: 'tangki' }],
  [-18, 27, 1.75, { w: 8.06, d: 6.71, h: 18.8, floor: 1.5, style: 'beton', col: [0.40, 0.44, 0.52], lit: 0.48, seed: 27, toko: [0.62, 0.13, 0.10] }],
  [18, 27, 1.75, { w: 8.06, d: 6.71, h: 28.2, floor: 1.5, style: 'kaca', glass: [0.07, 0.18, 0.26], lit: 0.45, seed: 33, toko: [0.30, 0.14, 0.44], mahkota: 'garis' }],
  [-18, 42, 1.75, { w: 8.23, d: 6.86, h: 31.5, floor: 2.1, style: 'kaca', lit: 0.4, seed: 90 }], [18, 42, 1.75, { w: 8.23, d: 6.86, h: 20.6, floor: 2.1, style: 'pita', col: [0.42, 0.40, 0.50], lit: 0.45, seed: 95 }],
  [-18, -30.2, 1.75, { w: 7.92, d: 6.71, h: 29.5, floor: 1.5, style: 'kaca', glass: [0.06, 0.16, 0.30], lit: 0.45, seed: 38, toko: [0.08, 0.32, 0.44], mahkota: 'garis' }],
  [18, -30.2, 1.75, { w: 7.92, d: 6.71, h: 18.8, floor: 1.5, style: 'pita', col: [0.54, 0.46, 0.36], lit: 0.5, seed: 44, toko: [0.62, 0.13, 0.10], mahkota: 'tangki' }],
  [-18, -44.6, 1.75, { w: 7.92, d: 6.71, h: 21.5, floor: 2.1, style: 'beton', col: [0.46, 0.34, 0.32], lit: 0.45, seed: 51 }],
  [18, -44.6, 1.75, { w: 7.92, d: 6.71, h: 32.2, floor: 2.1, style: 'kaca', glass: [0.08, 0.18, 0.26], lit: 0.42, seed: 57, step: [0.65, 0.72] }],
  [-19, -60, 1.75, { w: 8.91, d: 7.43, h: 34.2, floor: 2.1, style: 'beton', col: [0.40, 0.44, 0.52], lit: 0.4, seed: 62 }], [19, -60, 1.75, { w: 8.91, d: 7.43, h: 26.7, floor: 2.1, style: 'pita', col: [0.44, 0.42, 0.46], lit: 0.4, seed: 68 }],
];
const PAPAN = [ // kata, warna, x, y, z, tinggi huruf (papan tegak di atas trotoar)
  ['ZUMBO', 'pink', -10.1, 11.2, 3.4, 1.15], ['MEKO', 'biru', 10.1, 10.4, -7.4, 1.25], ['TIRAMA', 'kuning', -10.1, 13.0, -25.2, 1.2], ['LUPA', 'hijau', 10.1, 12.0, -35.6, 1.4],
  ['BINTORO', 'merah', 10.1, 12.6, 7.2, 1.0], ['NOVA', 'ungu', -10.1, 11.0, 17.6, 1.25], ['PUTI', 'biru', -10.2, 12.0, -38.4, 1.5], ['KARUDO', 'pink', 10.1, 12.6, 21.5, 1.1],
];
const LEBAR = [['MIMPI', 'pink', 11.55, 8.4, -29, 1.5, -1], ['OBAT', 'hijau', -11.55, 8.2, -31, 1.4, 1], ['ROTI', 'kuning', 11.55, 8.2, 1.2, 1.35, -1], ['TIDUR', 'biru', -11.55, 8.2, -3.8, 1.4, 1], ['NONTON', 'merah', -11.55, 8.4, 11.5, 1.3, 1], ['PIKNIK', 'hijau', 11.55, 8.2, 13, 1.2, -1]];
const TIANG = [[-8.8, 13, 0], [8.8, 9, 1], [8.8, 2.4, 1], [-8.8, 1.2, 0], [-8.8, -25, 0], [8.8, -25, 1], [-8.8, -37, 0], [8.8, -39, 1], [8.8, 21, 1], [-8.8, 25, 0]];
const MOBIL = [ // x, z, ry, guling (rz), mesh
  [-6.9, -1.0, 1.6, 0, 'merah'], [-6.9, 5.4, -1.5, 0, 'putih'], [1.9, -27.6, 1.2, 0, 'taksi'], [-6.8, 10.6, -1.62, 0, 'hijau'], [-5.6, -15.5, 0.6, Math.PI, 'biru'], [6.5, -14.2, 2.0, 0, 'putih'], [6.6, -20.5, 0.9, 0, 'taksi'],
  [-4.4, -26.5, -1.2, 0, 'merah'], [5.4, -28.5, 1.9, Math.PI, 'hijau'], [1.6, -33, -1.4, 0, 'putih'], [-6.7, -33.5, -1.6, 0, 'biru'], [6.8, -37, 1.5, 0, 'merah'], [-6.9, 19.5, -1.55, 0, 'biru'], [6.9, 16, 1.6, 0, 'putih'], [6.8, 28, 1.6, 0, 'merah'], [-6.8, 30, -1.6, 0, 'taksi'],
];
const TIANG_EKOR = [8.75, -4.0]; // berdiri di ujung ayunan ekor pada pose TIDUR (lihat kota_trex_shots.js)
const DONAT = [-10.1, 4.98, -7.0]; // tengah donat raksasa di atas kios
const TANK_LETAK = [[-4.7, 0], [0.1, 1.6], [4.7, 0.3], [-4.6, 9], [4.6, 9.4]], HELI_LETAK = [[-4.6, 9.4, 4.6], [5.2, 11.4, 0.5], [0.8, 14.2, -9.5]];
const KILAU = [ // sumber cahaya yang dipantulkan aspal basah: x, y, z, lebar, tinggi, warna, kuat
  ...PAPAN.map(([k, w, x, y, z, h]) => [x, y, z, h * 1.6, k.length * h * 1.3, w, 0.75]), ...LEBAR.map(([k, w, x, y, z, h]) => [x * 0.96, y, z, h * 2.6, h * 1.6, w, 0.6]),
  ...TIANG.map(([x, z]) => [x * 0.80, 6.9, z, 1.1, 1.6, 'kuning', 0.85]), [DONAT[0] + 0.6, DONAT[1], DONAT[2], 2.6, 3, 'pink', 0.6], [DONAT[0] + 0.6, 2.5, DONAT[2], 3, 2.4, 'kuning', 0.6],
];
const POSE = Object.keys(POSE_TREX).filter((k) => k !== 'remaja'), POSE_A = Object.keys(POSE_AYAM), besar = (s) => s[0].toUpperCase() + s.slice(1);
const ambil = (p, awal, daftar) => { const o = {}; for (const n of daftar) { const v = p[awal + besar(n)]; if (typeof v === 'number') o[n] = v; } return o; };

// --- letak dan pose hewan ----------------------------------------------------------------------------------------------------
export function ayamDi(p, t) {
  const pose = ambil(p, 'ayam', POSE_A), s = num(p.ayamSkala, 1), ry = num(p.ayamHadap, Math.PI), di = num(p.ayamDi, 0); let c = [num(p.ayamX, 0.6), Y + num(p.ayamPijak, 0), num(p.ayamZ, 4)];
  if (di === 1) { const T = trexDi({ ...p, ayamDi: 0, geser: 0 }, t); c = titikTrex(T.base, T.pose, t, 'hidung'); c[1] += num(p.ayamNaik, 0.60); c[2] -= Math.cos(T.ry) * num(p.ayamMundur, 0.42); c[0] -= Math.sin(T.ry) * num(p.ayamMundur, 0.42); }
  if (di === 2) { const [x, z] = tankLetak(1, p); c = [x, Y + 2.50, z + 0.25]; } // di atas menara tank tengah
  return { base: at(c[0], c[1], c[2], { ry, s }), pose, c, ry, s };
}
export function trexDi(p, t) {
  const pose = ambil(p, 'trex', POSE), s = num(p.trexSkala, 1), g = p.gigit, kb = num(p.kibas, 0), tp = p.tampar; let x = num(p.trexX, 0), z = num(p.trexZ, -6), ry = num(p.trexHadap, 0);
  const pakai = (J) => { x = J.x; z = J.z; ry = J.ry; Object.assign(pose, J.pose); };
  if (p.jalan !== undefined) { const a = [x, z, ry], b = [num(p.keX, x), num(p.keZ, z), num(p.keHadap, ry)]; pakai(jalurTrex((k) => a.map((v, i) => v + (b[i] - v) * k), num(p.jalan, 0), langkahJalur(p), s)); }
  if (kb > 0) { const h0 = ry, x0 = x, z0 = z; pakai(jalurTrex((k) => [x0, z0, h0 + 0.40 * halus(0, 0.34, k) - 1.55 * halus(0.30, 1, k)], seg(0, 0.94, kb), 1.25, s, false)); } // berputar dengan melangkah, ekor menyusul
  if (kb > 0) pose.tunduk ??= -0.75 * halus(0, 0.25, kb) * (1 - halus(0.7, 1, kb)); // kepala naik, ekor turun setinggi menara tank
  if (typeof tp === 'number') { pose.toleh ??= 0.75 * halus(0, 0.22, tp) - 1.35 * halus(0.24, 0.46, tp) + 0.6 * halus(0.65, 1, tp); pose.tunduk ??= -0.35 * halus(0, 0.25, tp) * (1 - halus(0.7, 1, tp)); pose.marah ??= 0.4; }
  if (typeof g === 'number') { // kepala maju ke donat, mengatup, lalu mengangkat setengahnya
    pose.mulut ??= halus(0.05, 0.30, g) * (1 - 0.80 * halus(0.40, 0.47, g)); pose.tunduk ??= -0.12 * halus(0.52, 0.72, g); pose.marah ??= 0.35 * (1 - halus(0.5, 0.7, g)); pose.kunyah ??= halus(0.53, 0.60, g);
    const b0 = at(0, Y, 0, { ry, s }), m = titikTrex(b0, { ...pose, tunduk: 0, mulut: 0.4, kunyah: 0 }, t, 'mulut'), d = [Math.sin(ry), Math.cos(ry)], x0 = DONAT[0] + 0.55 - m[0], z0 = DONAT[2] - m[2], maju = g < 0.5, J = 2.6, M = 1.5, h0 = ry;
    pakai(maju ? jalurTrex((k) => [x0 - d[0] * J * (1 - k), z0 - d[1] * J * (1 - k), h0], 0.18 + 0.82 * seg(0, 0.44, g), 0.62, s) : jalurTrex((k) => [x0 - d[0] * M * k, z0 - d[1] * M * k, h0], seg(0.52, 1, g), 0.5, s));
  }
  if (num(p.geser, 0) > 0) { const masuk = num(p.masuk, 0); const A = ayamDi({ ...p, ayamDi: 0 }, t), q = titikAyam(A.base, A.pose, t, 'bawahSayap'), h = titikTrex(at(x, Y, z, { ry, s }), pose, t, 'hidung'), k = clamp(p.geser), gx = (q[0] - h[0] + Math.sin(ry) * masuk) * k, gz = (q[2] - h[2] + Math.cos(ry) * masuk) * k; x += gx; z += gz; pose.geserKaki = [-(Math.cos(ry) * gx - Math.sin(ry) * gz) / s, -(Math.sin(ry) * gx + Math.cos(ry) * gz) / s]; } // kaki tetap menapak dan mendorong
  return { base: at(x, Y, z, { ry, s }), pose, x, z, ry, s };
}
function tankLetak(i, p) { return [i === 1 && p.tankSela ? 0.1 : TANK_LETAK[i][0], num(p.tankZ, 10) + (i === 1 && p.tankSela ? 11 : TANK_LETAK[i][1]) + 26 * (1 - halus(0, 1, num(p.tank, 0)))]; }
/** Hentakan 0..1: naik, jatuh, memantul kecil. Mengembalikan tinggi 0..1. */
const pantul = (u) => (u <= 0 || u >= 1 ? 0 : u < 0.55 ? 4 * (u / 0.55) * (1 - u / 0.55) : u < 0.85 ? 0.28 * 4 * ((u - 0.55) / 0.3) * (1 - (u - 0.55) / 0.3) : 0);
/** Langkah T-Rex membuat mobil melompat: tapak mendarat di langkah n + 0,2 dan n + 0,7. */
const langkahJalur = (p) => num(p.jalanN, Math.max(0.5, Math.hypot(num(p.keX, num(p.trexX, 0)) - num(p.trexX, 0), num(p.keZ, num(p.trexZ, -6)) - num(p.trexZ, -6)) / JARAK_TREX, Math.abs(num(p.keHadap, num(p.trexHadap, 0)) - num(p.trexHadap, 0)) / 1.3));
const tapak = (p) => { const l = p.jalan !== undefined ? Math.max(0, -0.2 + (langkahJalur(p) + 0.9) * num(p.jalan, 0)) : num(p.trexLangkah, 0); return l ? pantul(fr(l * 2 - 0.4) / 0.8) * 0.34 : 0; };

export default {
  id: 'kota_trex',
  title: 'Kota Malam T-Rex',
  desc: 'jalan raya kota malam skala asli untuk T-Rex 12 m: aspal basah berkilau, papan neon, donat raksasa, tank dan helikopter kartun, ayam ibu di tengah jalan, bisa fajar',
  groundY: Y,
  safeZone: { xMin: -7.4, xMax: 7.4, zMin: -10, zMax: 26 },
  sceneProps: ['trexAda', 'trexX', 'trexZ', 'trexHadap', 'trexSkala', 'jalan', 'jalanN', 'keX', 'keZ', 'keHadap', ...POSE.map((n) => `trex${besar(n)}`), 'ayamAda', 'ayamX', 'ayamZ', 'ayamHadap', 'ayamSkala', 'ayamPijak', 'balokHadap', 'ayamDi', 'ayamNaik', 'ayamMundur', ...POSE_A.map((n) => `ayam${besar(n)}`),
    'gigit', 'tank', 'tankZ', 'tankSela', 'tembak', 'kibas', 'heli', 'tampar', 'hentak', 'geser', 'masuk', 'tiang', 'fajar', 'konfeti', 'kedip', 'liur', 'helm', 'sorot', 'sorotAyam'],
  getLamps(t, p) {
    const out = [], K = num(p.sorot, 1), kd = kedip(t, 0, p);
    if (num(p.sorotAyam, 0) > 0) { const A = ayamDi(p, t), a = A.ry; out.push([A.c[0] + Math.sin(a) * 1.0 + 0.35, A.c[1] + 0.75, A.c[2] + Math.cos(a) * 1.0, 0.5 * p.sorotAyam]); }
    if (num(p.trexAda, 1) > 0.5) { const T = trexDi(p, t), k = titikTrex(T.base, T.pose, t, 'kepala'), f = [Math.sin(T.ry), Math.cos(T.ry)]; out.push([k[0] + f[0] * 3.4 + f[1] * 2.6, k[1] + 1.6, k[2] + f[1] * 3.4 - f[0] * 2.6, 13 * K], [T.x + f[1] * 4.5, 5.5, T.z - f[0] * 4.5, 10 * K]); }
    for (const [x, z] of [[-6.4, 1.2], [6.4, 9], [6.4, -3.5]]) out.push([x, 6.2, z, 16 * kd]);
    return out;
  },

  build(b, place) {
    GEDUNG.forEach(([x, z, s, o]) => b.at([x, 0.2, z], { ry: x < 0 ? Math.PI / 2 : -Math.PI / 2, s }, () => menara(b, o)));
    for (const [x, z, o] of [[-46, -16, { w: 8, d: 5, h: 17, style: 'pita', col: [0.44, 0.42, 0.50], lit: 0.45, seed: 71 }], [46, -16, { w: 8, d: 5, h: 20, style: 'beton', col: [0.44, 0.40, 0.44], lit: 0.45, seed: 77 }]]) b.at([x, 0.2, z], { ry: x < 0 ? Math.PI / 2 : -Math.PI / 2, s: 2.2 }, () => menara(b, o));
    for (const [x, z, h, sd] of [[-33, -31, 18, 81], [33, -31, 22, 84], [-33, -1, 21, 87], [33, -1, 15, 88]]) b.at([x, 0.2, z], { ry: z < -16 ? 0 : Math.PI, s: 2.4 }, () => menara(b, { w: 5.4, d: 5, h, style: sd % 2 ? 'beton' : 'kaca', col: [0.42, 0.42, 0.50], lit: 0.4, seed: sd }));
    // aspal, trotoar, batu tepi
    const A = [0.050, 0.056, 0.074], AM = [0.44, 0.10, 0, 'aspal'], U = [0.22, 0.22, 0.25], UM = [0.8, 0, 0, 'beton'];
    b.addBox(0, Y - 0.5, -12, 17.2, 1, 130, A, AM); for (const s of [-1, 1]) b.addBox(s * 34.3, Y - 0.5, -16, 51.4, 1, 13.4, A, AM);
    for (const s of [-1, 1]) for (const [z0, z1] of [[-9.2, 53], [-76, -22.8]]) {
      const L = z1 - z0, m = (z0 + z1) / 2; b.addBox(s * 32.4, 0.2 - 0.5, m, 47.8, 1, L, U, UM); b.addBevelBox(s * 8.42, 0.13, m, 0.30, 0.17, L, [0.52, 0.51, 0.50], UM, 0.04);
      const e = z0 > -30 ? z0 : z1; b.addBevelBox(s * 32.4, 0.13, e, 47.8, 0.17, 0.30, [0.52, 0.51, 0.50], UM, 0.04);
      for (let z = Math.max(z0, -45) + 1; z < Math.min(z1, 34); z += 2) for (let i = 0; i < 2; i++) b.addBevelBox(s * (9.55 + i * 1.72), 0.2, z, 1.68, 0.05, 1.95, U.map((v) => v * (0.88 + rnd(i * 9 + z * 3 + s) * 0.26)), UM, 0.015);
    }
    const CAT = [0.62, 0.64, 0.66], KN = [0.72, 0.48, 0.08], M = [0.5, 0, 0.03], my = Y + 0.003;
    for (const x of [-0.16, 0.16]) for (const [a, c] of [[-6, 34], [-60, -26]]) b.addBox(x, my, (a + c) / 2, 0.12, 0.01, c - a, KN, M);
    for (const x of [-4, 4]) for (let z = 33; z > -58; z -= 4) if (z > -5 || z < -28) b.addBox(x, my, z, 0.14, 0.01, 2.0, CAT, M);
    for (const z of [-7.2, -24.8]) for (let i = 0; i < 13; i++) b.addBox(-7.2 + i * 1.2, my, z, 0.62, 0.01, 2.6, CAT, M);
    for (const [x, z] of [[2.2, 1.5], [-2.4, 9], [2.6, -18], [-3.0, -31]]) { b.addCylinder(x, my, z, 0.42, 0.014, 'y', [0.06, 0.065, 0.075], [0.4, 0.5, 0], 26); b.addLathe(x, z, [[0.42, my, C.steel], [0.46, my + 0.012, C.steel], [0.50, my, C.steel]], 26, METAL); }
    for (const [x, z, s, k] of [[-5.4, 0.4, 1.2, 1], [3.0, 5.4, 1.5, 2], [-3.4, -4, 1.7, 3], [2.4, -9.5, 1.9, 4], [-1.2, -13.5, 2.2, 5], [4.2, -17.5, 1.6, 6], [5.4, 13.5, 1.5, 7], [-4.6, 15, 1.6, 8], [0.4, -28, 2.4, 9], [-3, -36, 2.6, 10]]) b.at([x, Y + 0.006, z], { ry: k, s }, () => genangan(b, k));
    // papan neon, reklame, perabot jalan
    for (const [k, w, x, y, z, h] of PAPAN) b.at([x, y, z], { ry: x < 0 ? 0 : Math.PI }, () => papanNeon(b, k, NEON[w], h));
    for (const [k, w, x, y, z, h, s] of LEBAR) b.at([x, y, z], { ry: s * Math.PI / 2 }, () => papanLebar(b, k, NEON[w], h));
    b.at([10.6, 0.2, -26.4], { ry: -0.35, s: 1.5 }, () => reklame(b, { gambar: 0, y: 5.0, w: 3.6, h: 2.3 })); b.at([-10.6, 0.2, 21.5], { ry: 2.8, s: 1.4 }, () => reklame(b, { gambar: 2, y: 5.0, w: 3.6, h: 2.2 }));
    b.at([8.9, 0.2, -22.4], { ry: Math.PI, s: 1.35 }, () => lampuLalin(b)); b.at([-8.9, 0.2, -9.9], { s: 1.35 }, () => lampuLalin(b));
    b.at([DONAT[0], 0.2, DONAT[2] - 0.1], { ry: Math.PI / 2, s: 0.96 }, () => kiosDonat(b));
    b.at([10.4, 0.2, 5.6], { ry: -Math.PI / 2 }, () => halte(b)); b.at([-10.4, 0.2, 8.4], { ry: Math.PI / 2 }, () => halte(b));
    for (const [x, z] of [[-8.95, 6.8], [8.95, 0.2], [-8.95, -28], [8.95, -31]]) b.at([x, 0.2, z], {}, () => hidran(b));
    for (const [x, z] of [[-10.6, 4.6], [10.7, -1.6], [10.8, 10.8], [-10.7, 14.8], [-10.8, -34], [10.8, -34], [10.7, 19]]) place(b, 'pohon', [x, 0.2, z], { style: 'rimbun', s: 1.7, seed: Math.round(Math.abs(z)) + 3, detail: 0.35 });
    for (const [x, z] of [[-7.4, 2.6], [-6.2, 14.6], [6.2, 12.2], [7.6, -8.2]]) b.at([x, Y, z], { ry: x }, () => kerucut(b));
  },

  meshes: {
    ...TREX_MESHES, ...AYAM_MESHES, ...MILITER_MESHES,
    merah: (b) => mobil(b, { col: [0.55, 0.06, 0.04] }), putih: (b) => mobil(b, { col: [0.66, 0.68, 0.70], type: 'mpv' }), taksi: (b) => mobil(b, { col: [0.72, 0.46, 0.05], type: 'taksi' }), hijau: (b) => mobil(b, { col: [0.06, 0.32, 0.26], type: 'mpv' }), biru: (b) => mobil(b, { col: [0.05, 0.26, 0.58] }),
    balok: balokJalan, bus: (b) => bus(b, { col: [0.62, 0.20, 0.08] }), tiang: (b) => lampuKota(b), donatKiri: (b) => donatRaksasa(b, -1), donatKanan: (b) => donatRaksasa(b, 1), batu0: (b) => kerikil(b, 3), batu1: (b) => kerikil(b, 8),
    liur: (b) => b.addLathe(0, 0, [[0.030, -1, [0.42, 0.66, 0.80]], [0.012, -0.6, [0.42, 0.66, 0.80]], [0.022, 0, [0.42, 0.66, 0.80]]], 10, [0.1, 0.2, 0.06]), tetes: (b) => b.addLathe(0, 0, [[0, -0.10, [0.42, 0.66, 0.80]], [0.05, -0.08, [0.42, 0.66, 0.80]], [0.068, -0.03, [0.42, 0.66, 0.80]], [0.045, 0.05, [0.42, 0.66, 0.80]], [0.025, 0.14, [0.42, 0.66, 0.80]]], 14, [0.1, 0.2, 0.06]),
    ...Object.fromEntries(Object.entries(NEON).map(([k, c]) => [`kilau_${k}`, (b) => kilau(b, c)])),
    kertas: (b) => b.addBox(0, 0, 0, 0.13, 0.008, 0.08, [1, 1, 1], [0.6, 0, 0.12]),
  },

  animate({ draw, mesh, life, t, p, shadow }) {
    const d = { draw, mesh, life, shadow }, ada = num(p.trexAda, 1) > 0.5, T = trexDi(p, t), nyala = 1 - 0.8 * num(p.fajar, 0), cam = p.camPos || [0, 2, 20];
    if (ada) { drawTrex(d, T.base, T.pose, t); liur(d, T, t, num(p.liur, 0)); }
    if (num(p.ayamAda, 0) > 0.5) { const A = ayamDi(p, t); drawAyam(d, A.base, A.pose, t); const h = num(p.ayamPijak, 0); if (h > 0 && !num(p.ayamDi, 0)) draw(mesh.balok, at(A.c[0], Y, A.c[2], { ry: num(p.balokHadap, 0.4), s: [1, h / 0.62, 1] })); }

    // --- mobil: melompat di tiap tapak dan saat T-Rex duduk
    const hp = pantul(num(p.hentak, 0)), tk = tapak(p);
    [...MOBIL, [-5.0, -40, -1.5, 0, 'bus'], [-6.4, 24.6, -1.57, 0, 'bus']].forEach(([x, z, ry, guling, m], i) => {
      const jauh = Math.hypot(x - T.x, z - T.z), k = ada ? (hp * 1.0 + tk) * clamp(1.35 - jauh / 24) * (0.75 + rnd(i) * 0.5) : 0, atap = m === 'putih' || m === 'hijau' ? 1.57 : 1.36, bs = m === 'bus' ? 1.25 : 1.12;
      if (i === 5 && num(p.kibas, 0) > 0) return;
      draw(mesh[m], at(x, Y + k + (guling ? atap * bs : 0), z, { ry, rz: guling + k * 0.22 * (rnd(i, 2) - 0.5), rx: k * 0.40 * (rnd(i, 3) - 0.5), s: bs }));
    });

    // --- lampu jalan; `tiang` merobohkan satu, tepat di ujung ekor
    TIANG.forEach(([x, z, kanan], i) => { const v = kedip(t, i, p) * nyala; draw(mesh.tiang, at(x, 0.2, z, { ry: kanan ? Math.PI : 0 })); life.halo(draw, x + (kanan ? -1.95 : 1.95), 6.86, z, 0.55, 0.42 * v, HANGAT); });
    tiangRoboh(d, p, t, nyala);

    // --- donat raksasa
    const g = num(p.gigit, 0), [dx, dy, dz] = DONAT, lepas = g > 0.47, arahDonat = Math.PI / 2;
    draw(mesh.donatKiri, at(dx, dy + 0.0, dz, { ry: arahDonat, rx: lepas ? 0.35 * Math.sin(Math.min(1, (g - 0.47) * 5) * 9) * Math.exp(-(g - 0.47) * 7) : 0 }));
    if (!lepas) draw(mesh.donatKanan, at(dx, dy, dz, { ry: arahDonat })); else if (ada) { const m = titikTrex(T.base, T.pose, t, 'mulut'), h = seg(0.58, 0.94, g) * 5, gigitan = (Math.floor(h) + halus(0.5, 1, fr(h))) / 5, sisa = 0.94 * (1 - gigitan); if (sisa > 0.05) draw(mesh.donatKanan, at(m[0], m[1], m[2], { ry: T.ry - 1.2, rz: -0.5 + 0.1 * Math.sin(t * 13), s: sisa })); // habis lima kunyahan
      if (g > 0.58) for (let i = 0; i < 16; i++) { const u = fr(t * 1.3 + rnd(i)), a = rnd(i, 1) * TAU; draw(mesh.kertas, at(m[0] + Math.cos(a) * 0.9 * u, m[1] - 0.2 + 0.9 * u - 5 * u * u, m[2] + Math.sin(a) * 0.9 * u, { rx: u * 9 + i, ry: i, s: 1.1 * (1 - seg(0.94, 1, g)) + 0.001 }), { tint: [1, 0.72, 0.45, 0.95] }); } }
    if (g > 0.44 && g < 0.95) for (let i = 0; i < 22; i++) { const u = (g - 0.44) / 0.51, a = rnd(i) * TAU, v = 1 + rnd(i, 2) * 2.6; draw(mesh.kertas, at(dx + Math.cos(a) * v * u + 0.4, Math.max(0.25, dy + (1.5 + rnd(i, 3) * 2) * u * 2 - 9.5 * u * u), dz + Math.sin(a) * v * u, { rx: u * 9 + i, ry: i, s: 1.6 }), { tint: [...Object.values(NEON)[i % 6], 0.9] }); }

    militer(d, p, t, T); heli(d, p, t, T);

    // --- hentakan: cincin debu dan batu kecil
    const h = num(p.hentak, 0);
    if (h > 0 && h < 1) for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU + rnd(i) * 0.2, e = 1 - (1 - h) ** 2.4, R = 1.8 + e * (5.5 + rnd(i, 1) * 2.4), r = (0.5 + e * 1.3) * (0.7 + rnd(i, 2) * 0.6), q = [T.x + Math.cos(a) * R, T.z - 0.6 + Math.sin(a) * R]; life.halo(draw, q[0], Y + r * 0.42, q[1], r, 0.34 * (1 - h) * Math.min(1, h * 10), [0.62, 0.58, 0.55]); if (i % 3 === 0) { const y = 2.6 * h * (1 + rnd(i, 4)) - 6.5 * h * h; if (y > 0) draw(mesh[`batu${i % 2}`], at(q[0], Y + y, q[1], { rx: h * 9 + i, ry: i, s: 0.12 + rnd(i, 5) * 0.2 })); } }

    // --- helm dilempar, konfeti
    const hl = num(p.helm, 0); if (hl > 0 && hl < 1) for (let i = 0; i < 11; i++) { const u = seg(rnd(i, 1) * 0.25, 0.75 + rnd(i, 1) * 0.25, hl), x = -5 + i + (rnd(i) - 0.5) * 1.4, y = 1.9 + (5.2 + rnd(i, 2) * 2.5) * 4 * u * (1 - u) * 0.8; if (u > 0 && u < 1) draw(mesh.kt_helm, at(x + (u - 0.5) * (rnd(i, 4) - 0.5) * 2, y, num(p.tankZ, 10) - 2.6 + rnd(i, 3) * 3, { rx: u * 11 + i, rz: u * 7, s: 1.35 })); }
    const kf = num(p.konfeti, 0); if (kf > 0) for (let i = 0; i < Math.round(170 * kf); i++) { const L = 13, y = L - fr(rnd(i, 1) + t * (0.10 + rnd(i, 4) * 0.07)) * L; draw(mesh.kertas, at(-7 + rnd(i) * 14 + Math.sin(t * 1.5 + i) * 0.4, y, -7 + rnd(i, 2) * 22, { rx: t * (2 + rnd(i, 6) * 3) + i, ry: i, rz: Math.sin(t * 2 + i), s: 1 }), { tint: [...Object.values(NEON)[i % 7], 0.95] }); }
    if (shadow) return;

    // --- aspal basah: titik pantul dihitung dari letak kamera, jadi kilaunya bergeser seperti pantulan sungguhan
    for (const [i, [x, y, z, w, tg, warna, k]] of KILAU.entries()) {
      const u = (cam[1] - Y) / (cam[1] + y - 2 * Y), px = lerp(cam[0], x, u), pz = lerp(cam[2], z, u), D = Math.hypot(px - cam[0], pz - cam[2]), nv = (cam[1] - Y) / Math.hypot(D, cam[1] - Y); if (D < 2.6 || D > 48 || Math.abs(px) > 8.3) continue;
      const pj = Math.min(D * 0.62, (tg * 0.9 + 1.6) * D / (y + 1) + 1.0), lb = Math.max(0.10, w * u * 0.55 + 0.08); life && draw(mesh[`kilau_${warna}`], at(px, Y + 0.018 + i * 0.0006, pz, { ry: Math.atan2(px - cam[0], pz - cam[2]), s: [lb, 1, pj] }), { glow: Math.min(900, ((1 - halus(0.28, 0.6, nv)) * k * nyala * 0.62 * (i > 13 && i < 24 ? kedip(t, i - 14, p) : 1)) / Math.max(0.02, nv) ** 2.2) });
    }
    if (num(p.fajar, 0) > 0) { const f = p.fajar; for (const [z, a] of [[-60, 1]]) { life.halo(draw, 0, 5 + 6 * f, z, 13, 0.5 * f * a, [1, 0.62, 0.34]); life.halo(draw, 0, 5 + 6 * f, z + 1, 4.2, 1.5 * f * a, [1, 0.82, 0.55]); } }
    for (let i = 0; i < 6; i++) { const [x, z] = [[7.9, -9.4], [-7.9, -22.4], [2.6, -18], [-3, -31], [7.9, -9.4], [2.6, -18]][i], u = fr(t * 0.22 + i * 0.37); life.halo(draw, x + Math.sin(t + i) * 0.2 * u, 0.2 + u * 2.4, z, 0.25 + u * 0.75, 0.13 * Math.sin(Math.PI * u) * nyala, [0.72, 0.78, 0.92]); }
  },

  lighting: {
    kx_malam: { base: 'neon_night', sunDir: [0.55, 0.80, 0.62], sunColor: [0.52, 0.68, 1.10], skyColor: [0.22, 0.30, 0.56], groundColor: [0.13, 0.12, 0.21], fogColor: [0.06, 0.09, 0.22], fogDensity: 0.013, skyTop: [0.010, 0.020, 0.085], skyHorizon: [0.10, 0.13, 0.32], moonDisc: [0.70, 0.86, 1], sunGlow: [0.05, 0.08, 0.15], sunScreen: [0.70, 0.86], lampColor: [1.0, 0.76, 0.46], lampGlow: 1.6, exposure: 1.08, emissive: 1, stars: 1, charBoost: 0.62, charRim: 0.7, luma: [22, 150] },
    kx_lawan: { base: 'neon_night', sunDir: [0.12, 0.52, -0.80], sunColor: [1.05, 1.3, 1.9], skyColor: [0.19, 0.25, 0.46], groundColor: [0.13, 0.12, 0.21], fogColor: [0.07, 0.10, 0.24], fogDensity: 0.014, skyTop: [0.010, 0.020, 0.085], skyHorizon: [0.11, 0.15, 0.34], moonDisc: [0.5, 0.88, 1.3], sunGlow: [0.07, 0.10, 0.18], sunScreen: [0.5, 0.88], lampColor: [1.0, 0.76, 0.46], lampGlow: 1.6, exposure: 1.1, emissive: 1, stars: 1, charBoost: 0.58, charRim: 0.9, luma: [18, 150] },
    kx_bayangan: { base: 'neon_night', sunDir: [0.12, 0.52, -0.80], sunColor: [1.9, 2.3, 3.3], skyColor: [0.15, 0.20, 0.38], groundColor: [0.13, 0.12, 0.21], fogColor: [0.07, 0.10, 0.24], fogDensity: 0.014, skyTop: [0.010, 0.020, 0.085], skyHorizon: [0.11, 0.15, 0.34], moonDisc: [0.5, 0.88, 1.3], sunGlow: [0.07, 0.10, 0.18], sunScreen: [0.5, 0.88], lampColor: [1.0, 0.76, 0.46], lampGlow: 1.6, exposure: 1.1, emissive: 1, stars: 1, charBoost: 0.58, charRim: 0.9, luma: [18, 150] },
    kx_mulut_terang: { base: 'neon_night', sunDir: [0.45, 0.55, 0.90], sunColor: [0.52, 0.66, 1.0], skyColor: [0.34, 0.36, 0.56], groundColor: [0.42, 0.32, 0.30], fogColor: [0.06, 0.09, 0.22], fogDensity: 0.012, skyTop: [0.010, 0.020, 0.085], skyHorizon: [0.10, 0.13, 0.32], sunGlow: [0.05, 0.08, 0.15], sunScreen: [0.7, 0.86], lampColor: [1.0, 0.76, 0.46], lampGlow: 1.8, exposure: 1.12, emissive: 1, stars: 1, charBoost: 0.62, luma: [18, 150] },
    kx_fajar: { base: 'golden_hour', sunDir: [-0.42, 0.50, 0.66], sunColor: [1.55, 1.02, 0.66], skyColor: [0.46, 0.46, 0.74], groundColor: [0.26, 0.20, 0.28], fogColor: [0.92, 0.58, 0.46], fogDensity: 0.011, skyTop: [0.20, 0.30, 0.62], skyHorizon: [1.0, 0.60, 0.40], sunScreen: [0.5, 0.6], lampColor: [1.0, 0.78, 0.50], lampGlow: 0.7, exposure: 1.02, emissive: 0.7, stars: 0, luma: [45, 205] },
  },

  shots: SHOTS,
};

function kedip(t, i, p) { const k = num(p.kedip, 0); return k <= 0 ? 1 : 1 - k * (Math.sin(t * 37 + i * 5.1) * Math.sin(t * 13.7 + i * 2.3) > 0.05 ? 0.9 : 0.1); }

/** Lendir dari mulut terbuka: tiga utas yang memanjang lalu menetes. */
function liur({ draw, mesh }, T, t, k) {
  if (k <= 0) return; const f = [Math.cos(T.ry), -Math.sin(T.ry)], m = titikTrex(T.base, T.pose, t, 'mulut');
  for (let i = 0; i < 4; i++) { const u = fr(t * 0.35 + i * 0.29), L = k * (0.35 + 1.1 * u * u), o = (i - 1.5) * 0.24; const q = [m[0] + f[0] * o, m[1] - 0.12, m[2] + f[1] * o]; draw(mesh.liur, at(...q, { s: [1, L, 1] })); draw(mesh.tetes, at(q[0], q[1] - L, q[2], { s: 0.7 + 0.5 * u })); }
}

/** Tiang yang dirobohkan ekor: berdiri tepat di titik terjauh ayunan ekor pada pose rebah. */
function tiangRoboh({ draw, mesh, life }, p, t, nyala) {
  const k = num(p.tiang, 0);
  const x = TIANG_EKOR[0], z = TIANG_EKOR[1], u = k <= 0 ? 0 : k < 0.75 ? (k / 0.75) ** 2.2 : 1 - 0.05 * Math.sin(((k - 0.75) / 0.25) * Math.PI) * (1 - k); // jatuh dipercepat, memantul sedikit
  const v = nyala * (k > 0.72 ? (Math.sin(t * 41) > 0.3 ? 0.5 : 0) * (1 - k) * 4 : 1), a = 1.50 * u, M = at(x, 0.2, z, { ry: Math.PI + 0.42 * u, rx: a }), L = mat4.multiply(M, at(1.95, 6.85, 0)); draw(mesh.tiang, M); life.halo(draw, L[12], L[13], L[14], 0.55, 0.42 * v, HANGAT);
}

/** Tank: datang (tank), menembak (tembak), dan satu disentil ekor (kibas). Pelurunya memantul atau jadi kepulan. */
function militer({ draw, mesh, life }, p, t, T) {
  const datang = num(p.tank, 0); if (datang <= 0) return; const tb = num(p.tembak, 0), kb = num(p.kibas, 0), jalan = datang < 1 ? Math.sin(t * 23) * 0.012 : 0, hp = pantul(num(p.hentak, 0)) * 0.7 + tapak(p) * 0.6;
  TANK_LETAK.forEach((_, i) => {
    let [x, z] = tankLetak(i, p), y = Y + jalan * (i % 2 ? 1 : -1) + hp * (0.7 + rnd(i, 7) * 0.5) * clamp(1.4 - Math.hypot(x - T.x, z - T.z) / 24), o = { ry: Math.PI }, mati = false;
    if (i === 0 && kb > 0) { // titik kena ekor dihitung dari pose pada kibas 0.46
      const P2 = { ...p, kibas: 0.46 }, K = trexDi(P2, t), e = titikTrex(K.base, K.pose, t, 'ekor'), u = seg(0.46, 0.95, kb), j = 1 - (1 - u) ** 1.6; mati = kb > 0.46;
      x = Math.max(-5.8, e[0] - 1.7 - j * 6.5); z = e[2] + 0.4 + j * 2.2; y = Y + 4 * 2.6 * u * (1 - u); o = { ry: Math.PI + 0.2 + j * 1.2, rz: j * TAU }; // ekor menyapu ke -x: berguling sekali di udara, mendarat tegak
      if (u > 0 && u < 0.3) life.halo(draw, e[0], e[1], e[2], 0.7 + u * 3, 1.1 * (1 - u / 0.3), NEON.putih);
    }
    const base = at(x, y, z, o), sasar = titikTrex(T.base, T.pose, t, 'perut').map((v, q) => v + [(i - 1) * 0.55, (i % 2) * 1.1, 0][q]), bd = mati ? { putar: Math.sin(kb * 30) * 0.5, naik: 0 } : bidik([x, y, z], Math.PI, sasar);
    let mundur = 0; const tembakan = [];
    for (let j = 0; j < 3; j++) { const s = 0.03 + j * 0.31 + i * 0.058, u = (tb - s) / 0.30; if (tb > 0 && i < 3 && u > 0 && u < 1) { tembakan.push([u, j]); mundur = Math.max(mundur, 1 - seg(0, 0.35, u)); } }
    const uj = drawTank({ draw, mesh }, base, { ...bd, mundur }); if (!mati && num(p.camPos?.[2], 0) < z - 2) for (const s of [-1, 1]) life.halo(draw, x - s * 1.24, y + 1.42, z - 3.0, 0.42, 0.45, [1, 0.9, 0.7]);
    for (const [u, j] of tembakan) {
      if (u < 0.22) { const k = 1 - u / 0.22; life.halo(draw, ...uj, 0.6 + 1.5 * (1 - k), 2.2 * k, [1, 0.72, 0.30]); life.halo(draw, ...uj, 0.5, 2.5 * k, [1, 1, 0.9]); draw(mesh.kt_awan, at(uj[0], uj[1] + u, uj[2], { ry: i + j, s: 0.3 + 2.2 * u * k })); }
      const v = seg(0.02, 0.30, u), w = seg(0.30, 1, u), kn = uj.map((a, q) => lerp(a, sasar[q] + [0, 0, T.s * 0.9][q], v)); // peluru
      if (w <= 0) draw(mesh.kt_peluru, arahZ(uj, sasar, kn));
      else { const sisi = rnd(i, j + 3) > 0.5 ? 1 : -1; if ((i + j) % 2 === 0) draw(mesh.kt_peluru, at(kn[0] + sisi * 5.5 * w, kn[1] + 4.6 * w - 8.5 * w * w, kn[2] + 3.6 * w, { rx: w * 26, ry: w * 9 })); if (w < 0.55) { const q = w / 0.55, r = 0.62 * Math.sin(Math.PI * Math.min(1, 0.18 + q * 0.82)); draw(mesh.kt_awan, at(kn[0], kn[1] + q * 0.5, kn[2], { ry: i * 2 + j, s: r })); if (q < 0.3) life.halo(draw, ...kn, 0.8, 0.8 * (1 - q / 0.3), [1, 0.8, 0.45]); } }
    }
  });
}
/** Matriks peluru di titik k, moncongnya (+z) searah a -> c. */
function arahZ(a, c, k) { const d = c.map((v, i) => v - a[i]); return at(k[0], k[1], k[2], { ry: Math.atan2(d[0], d[2]), rx: -Math.atan2(d[1], Math.hypot(d[0], d[2])) }); }

/** Helikopter: datang (heli), menyorot kepala, dan satu terpukul moncong lalu berputar seperti gasing (tampar). */
function heli(d, p, t, T) {
  const k = num(p.heli, 0); if (k <= 0) return; const e = 1 - (1 - k) ** 2.2, tp = num(p.tampar, 0), { draw, mesh } = d;
  HELI_LETAK.forEach(([hx, hy, hz], i) => {
    let c = [T.x * 0.5 + hx + Math.sin(t * 0.9 + i * 2) * 0.35 + (1 - e) * (i - 1) * 4, hy + Math.sin(t * 1.4 + i) * 0.3 + (1 - e) * 9, T.z + 6 + hz + (1 - e) * 30]; const K0 = titikTrex(T.base, T.pose, t, 'kepala');
    let ry = Math.atan2(K0[0] - c[0], K0[2] - c[2]), rz = Math.sin(t * 1.1 + i) * 0.07, rx = 0.10 + (1 - e) * 0.25, laju = 1;
    if (i === 0 && p.tampar !== undefined) { // letak heli = ujung moncong pada saat kena, jadi pasti bersentuhan
      const H = trexDi({ ...p, tampar: 0.36 }, t), h = titikTrex(H.base, H.pose, t, 'hidung'), u = seg(0.36, 1, tp), j = 1 - (1 - u) ** 1.7, s = -1; c = [h[0] + s * (2.0 + 3.4 * j), h[1] - 0.9 + 4.2 * j - 0.8 * u * u + Math.sin(t * 1.4) * 0.05, h[2] + 0.1 + 1.6 * j];
      ry = 1.45 + j * TAU * 3.2; rz = u > 0 ? Math.sin(j * 16) * 0.55 * (1 - 0.5 * u) : 0; rx = 0; if (u > 0 && u < 0.22) d.life.halo(draw, h[0] + s * 0.4, h[1], h[2], 0.6 + u * 4, 1.1 * (1 - u / 0.22), NEON.putih);
      if (u > 0.08) for (let q = 0; q < 5; q++) { const a = t * 7 + q * 1.257; draw(mesh.kertas, at(c[0] + Math.cos(a) * 1.9, c[1] + 3.5, c[2] + Math.sin(a) * 1.9, { ry: a, rx: 1.2, s: 3 }), { tint: [...NEON.kuning, 1] }); } // bintang pusing
    }
    const base = at(c[0], c[1], c[2], { ry, rx, rz }); drawHeli(d, base, t, laju);
    const L = mat4.multiply(base, at(0, -0.3, 1.4)), a = [L[12], L[13], L[14]], sasar = titikTrex(T.base, T.pose, t, ['kepala', 'punggung', 'kepala'][i]); if (!d.shadow) { d.life.halo(draw, ...a, 0.5, 1.4 * e, [0.85, 0.93, 1]); if (!(i === 0 && tp > 0.36)) draw(mesh.kh_sorot, arah(a, sasar.map((v, q) => v + (v - a[q]) * 0.12)), { glow: 1.15 * e }); }
  });
}
