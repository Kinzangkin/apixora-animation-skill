// Kota Rimba: kota raya ratusan tahun setelah manusia lenyap. Jalan raya jadi sungai, menara tinggal kerangka berhutan, jembatan baja berkarat, monumen patah.
// Sungai mengalir di tengah (x -3.8..1 di depan, melebar ke belakang). Tepi kanan depan datar untuk hewan: x 1.7..3.4, z 0..4, y 0.06.
import { DAUN, LUMUT, SISA, hampar, jembatanSetengah, patung, pilar, puing, rangka, sulur, sungai, tirai } from '../props/rimba_kit.js';
import { monumen } from '../props/kota_kit.js';
import { sheet } from '../props/bumi_kit.js';
import { noise } from '../props/laut_kit.js';
import { crown } from '../props/plants_kit.js';
import { HEWAN } from '../props/hewan_kit.js';
import { mix, mul, rnd } from '../props/parts.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, fr = (v) => v - Math.floor(v);
const Y = 0.06, AIR = -0.34, WARM = [1.0, 0.62, 0.26], DEBU = [0.50, 0.46, 0.38], PUTIH = [0.75, 0.86, 0.88];
// sungai: garis tengah dan setengah lebar menurut z
const tengah = (z) => -1.45 + 1.7 * sm(2, -14, z) + 0.5 * Math.sin(z * 0.23), lebar = (z) => 2.1 + 0.9 * sm(2, -12, z);
const DATAR = (x, z) => sm(1.1, 1.8, x) * sm(6.2, 5.2, z) * sm(-2.2, -1.0, z);
function tanah(x, z) {
  const q = Math.abs(x - tengah(z)) - lebar(z) + (noise(x * 0.8, z * 0.8) - 0.5) * 0.5, bank = sm(-0.35, 0.55, q);
  const bukit = (noise(x * 0.35 + 4, z * 0.35) - 0.4) * 0.55 * sm(0.4, 3, q) + sm(7, 20, Math.abs(x)) * 1.2;
  return Y - 0.95 * (1 - bank) + bukit * (1 - DATAR(x, z));
}
// jembatan: dua setengah rangka dengan poros di pilar
const JB = { z: -8.6, y: 3.5, x: 5.1, L: 4.95 }, KENA = Math.asin((JB.y - AIR) / JB.L);
/** runtuh: 0-.15 melengkung, kiri menghantam air di .50, kanan di .60, pangkal kiri lepas dari pilar di .78 */
function runtuhPose(k) {
  const jatuh = (a, hit) => { const u = clamp((k - a) / (hit - a)); return u ** 2.2; }, lentur = 0.035 * sm(0, 0.12, k), pantul = (hit) => k > hit ? 0.05 * Math.sin((k - hit) * 34) * Math.exp(-(k - hit) * 16) : 0;
  const kiri = -(lentur + (KENA - lentur) * jatuh(0.14, 0.5)) + pantul(0.5), kanan = lentur + (KENA - lentur) * jatuh(0.22, 0.6) - pantul(0.6), lepas = clamp((k - 0.62) / 0.16) ** 2;
  return { kiri: kiri * (1 - lepas * 0.72), kanan, turun: lepas * (JB.y - AIR - 0.42), geser: lepas * 0.9 };
}
// menara tumbang: poros di kaki kanan, rebah ke arah sungai (+x); badan menghantam tanah di tumbang = .62
const TB = { x: -6.0, z: -15.5, w: 4.6, d: 4.6, h: 15 }, ROBOH = 0.62;
const tumbangSudut = (k) => { const a = 0.03 * sm(0, 0.15, k), u = clamp((k - 0.12) / (ROBOH - 0.12)); return a + (1.50 - a) * u ** 2.4 - (k > ROBOH ? 0.03 * Math.abs(Math.sin((k - ROBOH) * 26)) * Math.exp(-(k - ROBOH) * 16) : 0); };
// menara berjendela
const MJ = { x: 5.9, z: -13.8, w: 5, d: 5, h: 13.5, floor: 1.6, ry: -0.16 }, KOL = 1, LT = 5;
const jx = -MJ.w / 2 + (KOL + 0.5) * (MJ.w / 3), jendela = [MJ.x + jx * Math.cos(MJ.ry) + (MJ.d / 2) * Math.sin(MJ.ry), Y + LT * MJ.floor + 0.88, MJ.z - jx * Math.sin(MJ.ry) + (MJ.d / 2) * Math.cos(MJ.ry)];

// pohon: [x, z, skala, putar, jenis]
const POHON = [
  [-6.6, -1.6, 1.5, 0.3, 0], [-5.4, -6.0, 1.25, 1.9, 1], [-7.8, -9.6, 1.7, 2.7, 0], [4.9, -2.9, 1.25, 1.1, 1], [7.4, -5.6, 1.6, 4.0, 0], [8.2, -10.2, 1.5, 0.6, 1], [-4.9, -11.4, 1.1, 3.3, 1], [4.4, -11.0, 0.95, 5.0, 1],
  [-9.5, -17, 2.0, 1.4, 0], [9.8, -17, 2.1, 2.2, 0], [-4.6, -20, 1.5, 0.2, 1], [4.6, -20.5, 1.5, 3.8, 0], [-6.4, -26, 1.9, 5.2, 0], [6.6, -26, 1.9, 2.9, 1], [-11, -30, 2.4, 0.9, 1], [11.5, -31, 2.4, 4.4, 0], [-4.8, -33, 1.8, 2.0, 1], [5.0, -34, 1.8, 0.1, 0],
];
// pohon yang tumbuh di atap dan lantai menara: [x, y, z, skala, putar, jenis]
const ATAP = [[-8.4, 9.6, -4.4, 0.75, 1, 0], [9.2, 6.4, -5.6, 0.7, 2, 0], [6.9, 11.2, -13.4, 0.8, 3, 0], [-7.0, 18.0, -23.6, 1.1, 4, 0], [8.8, 12.8, -23.4, 1.1, 5, 0], [-9.4, 13.0, -22.6, 0.9, 1.7, 0], [6.0, 8.0, -22.4, 0.9, 0.4, 0]];
const cam = (from, to, lookFrom, lookTo, lensMm, o = {}) => ({ from, to, lookFrom, lookTo, lensMm, aperture: 0, ...o });
const T = (b, x, z, ry, rz, o) => b.at([x, Y - 0.1, z], { ry, rz }, () => rangka(b, o));

/** Satu bingkai jendela yang masih utuh, tepat di petak kosong menara. */
function bingkai(b) {
  const y = LT * MJ.floor, w = MJ.w / 3, z = MJ.d / 2, K = [0.95, 0, 0, 'beton'], KY = [0.9, 0, 0, 'kayu'], kc = [0.20, 0.12, 0.07];
  b.addBevelBox(jx, y + 0.33, z, w - 0.24, 0.46, 0.14, [0.36, 0.36, 0.32], K, 0.02);
  b.addBox(jx, y + 0.98, z - 0.14, w - 0.3, 0.92, 0.03, [0.05, 0.06, 0.07], [0.15, 0.2, 0]);
  for (const [dx, sx, sy, dy] of [[-0.66, 0.08, 0.96, 0], [0.66, 0.08, 0.96, 0], [0, 0.05, 0.92, 0], [0, 1.36, 0.08, 0.46], [0, 1.44, 0.09, -0.46], [0, 1.3, 0.045, 0.1]]) b.addBevelBox(jx + dx, y + 1.0 + dy, z + 0.02, sx, sy, 0.12, kc, KY, 0.012);
  b.at([jx, y - 0.9, z + 0.05], {}, () => tirai(b, 1.7, 1.3, { seed: 6, n: 45, size: 0.26, turun: true }));
  for (const s of [-1, 1]) sulur(b, [jx + s * 0.78, y + 1.5, z], 1.7, { seed: s + 4, size: 0.2, sway: 0.05 });
}
function monumenPatah(b) {
  const M = mix([0.52, 0.51, 0.47], LUMUT, 0.25), K = [0.95, 0, 0, 'beton'], sq = (r, y, c) => [r * Math.SQRT2, y, c];
  for (let i = 0; i < 3; i++) b.addBevelBox(0, 0.2 + i * 0.35, 0, 9 - i * 1.4, 0.35, 9 - i * 1.4, mul(M, 0.7), K, 0.05);
  b.at([0, 1.2, 0], { ry: Math.PI / 4 }, () => { b.addLathe(0, 0, [sq(1, 0, M), sq(1.15, 1, M), sq(1.9, 1.8, M), sq(2.75, 2.3, M), sq(2.75, 2.75, M), sq(2.55, 2.45, M), sq(0.85, 2.45, mul(M, 0.6))], 4, K); b.addLathe(0, 0, [sq(0.86, 2.4, M), sq(0.62, 5.2, M), sq(0.44, 9.5, M), sq(0.39, 11.6, M), sq(0.12, 12.6, mul(M, 0.8)), sq(0, 12.7, M)], 4, K); });
  hampar(b, 5, 5, { seed: 3, n: 60, size: 0.7 });
  for (let i = 0; i < 10; i++) sulur(b, [(i - 4.5) * 0.6, 4.0, 2.7], 1.5 + rnd(i, 3) * 2, { seed: i, size: 0.55 });
  b.at([0, 3.6, 0.75], {}, () => tirai(b, 1.3, 7, { seed: 4, n: 130, size: 0.5 }));
}

export default {
  id: 'kota_rimba',
  title: 'Kota Rimba',
  desc: 'kota yang sama ratusan tahun tanpa manusia: sungai di bekas jalan raya, kerangka menara berhutan, jembatan baja berkarat yang bisa runtuh, menara yang bisa tumbang, patung berlumut, botol plastik dan kaca; tanpa tokoh',
  groundY: Y,
  safeZone: { xMin: 1.7, xMax: 3.4, zMin: 0, zMax: 4 },
  lamps: [[jendela[0], jendela[1], jendela[2] + 0.7, 0]],
  getLamps: (t, p) => [[jendela[0], jendela[1] - 0.1, jendela[2] + 0.75, 1.5 * (p.jendela ?? 0)]],
  sceneProps: ['runtuh', 'tumbang', 'jendela', 'kabut', 'rusa'],

  build(b, place) {
    // tanah berumput dengan alur sungai; pecahan aspal bermarka masih tersisa di tepi
    sheet(b, 150, 210, (u, v) => { const a = u * 2 - 1, x = Math.sign(a) * (Math.abs(a) * 9 + Math.abs(a) ** 4 * 27), z = 12 - v * 26 - v ** 3 * 44; return [x, tanah(x, z), z]; }, (u, v) => {
      const a = u * 2 - 1, x = Math.sign(a) * (Math.abs(a) * 9 + Math.abs(a) ** 4 * 27), z = 12 - v * 26 - v ** 3 * 44, y = tanah(x, z), n = noise(x * 1.1, z * 1.1, 3);
      return y < -0.10 ? mix([0.10, 0.075, 0.045], [0.17, 0.13, 0.08], n) : mix([0.17, 0.12, 0.065], mix([0.09, 0.22, 0.045], [0.20, 0.34, 0.08], n), sm(-0.12, 0.03, y));
    }, [0.95, 0, 0, 'rumput'], [0, -99, 0]);
    for (const [x, z, s, ry, m] of [[1.75, 5.0, 1.0, 0.3, 1], [3.9, 0.4, 1.1, -0.5, 1], [1.95, -2.4, 1.15, 0.2, 0], [-4.6, 2.2, 1.2, 0.5, 1], [3.5, -5.4, 1.3, 0.8, 0]]) b.at([x, tanah(x, z) + 0.03, z], { ry, rz: 0.07, rx: -0.05, s }, () => { b.addBevelBox(0, 0, 0, 1.3, 0.13, 0.95, [0.085, 0.088, 0.095], [0.95, 0, 0, 'aspal'], 0.03); if (m) b.addBox(0.05, 0.069, 0, 0.95, 0.008, 0.13, [0.52, 0.52, 0.46], [0.9, 0, 0]); hampar(b, 1.5, 1.1, { seed: x * 9, n: 14, size: 0.2 }); });

    // kerangka menara
    T(b, -8.2, -5.0, 0.12, 0.03, { w: 5, d: 5.4, h: 12.8, seed: 3, col: [0.46, 0.41, 0.34], puncak: 3 });
    T(b, 9.0, -6.2, -0.1, -0.02, { w: 4.6, d: 5, h: 9.6, seed: 9, col: [0.44, 0.27, 0.20], puncak: 3 });
    b.at([MJ.x, Y, MJ.z], { ry: MJ.ry }, () => { rangka(b, { w: MJ.w, d: MJ.d, h: MJ.h, floor: MJ.floor, seed: 22, col: [0.42, 0.42, 0.40], puncak: 2, utuh: 0.6, kosong: [KOL, LT] }); bingkai(b); });
    T(b, -7.6, -24.5, 0.1, 0.05, { w: 5.4, d: 5, h: 23, seed: 31, col: [0.34, 0.40, 0.40], puncak: 4, detail: 0.7 });
    T(b, 8.2, -24, -0.1, -0.075, { w: 5, d: 5, h: 19, seed: 37, col: [0.42, 0.38, 0.32], puncak: 5, detail: 0.7 });
    T(b, -12.5, -36, 0, 0.02, { w: 6, d: 5, h: 29, floor: 2.1, seed: 41, col: [0.38, 0.40, 0.42], puncak: 4, detail: 0.5 });
    T(b, 13, -37, 0, 0.04, { w: 6, d: 5, h: 25, floor: 2.1, seed: 47, col: [0.38, 0.38, 0.40], puncak: 5, detail: 0.5 });
    for (const [x, z, r, s] of [[-4.5, -3.4, 1.0, 1], [5.6, 0.2, 0.9, 2], [6.8, -9.2, 1.3, 4], [-6.6, -12.4, 1.5, 5], [3.9, -15.8, 1.2, 7]]) b.at([x, tanah(x, z), z], {}, () => puing(b, { r, seed: s }));
    // monumen kota: masih dikenali, apinya hilang, badannya terlilit
    b.at([0.3, -0.5, -42], { rz: -0.05, s: 1.12 }, () => { monumenPatah(b); });
    // pilar jembatan
    for (const s of [-1, 1]) b.at([s * (JB.x + 0.55), -0.4, JB.z], {}, () => pilar(b, { h: JB.y + 0.32, seed: s + 3 }));
    // patung di tepi kiri
    b.at([-4.35, tanah(-4.35, 0.2) - 0.04, 0.2], { ry: 0.5, rz: 0.04 }, () => patung(b));
    // rumput, semak, bunga; bidang hewan dibiarkan pendek
    const R = [];
    for (let i = 0; i < 210; i++) { const z = 7.5 - rnd(i, 1) ** 1.4 * 24, s = i % 2 ? 1 : -1, x = tengah(z) + s * (lebar(z) + 0.45 + rnd(i, 2) ** 1.6 * 5.5); if (x > 1.1 && x < 3.3 && z > 5.4) continue; if (DATAR(x, z) < 0.3 || rnd(i, 5) < 0.10) R.push([x, z, i]); }
    for (const [x, z, i] of R) place(b, 'rumput', [x, tanah(x, z) - 0.02, z], { s: (0.9 + rnd(i, 3) * 1.1) * (DATAR(x, z) > 0.3 ? 0.55 : 1), seed: i % 9, ry: i, detail: z < -4 ? 0.35 : 0.6 });
    for (const [x, z, s] of [[-3.95, -5.6, 1.1], [4.3, -1.3, 1.1], [3.4, -7.0, 1.2], [-5.6, 1.6, 1.2], [5.2, 2.2, 1.2], [-4.4, -8.6, 1.3], [4.0, -9.8, 1.0], [-3.6, -14, 1.5], [4.2, -17.6, 1.6]]) place(b, 'semak', [x, tanah(x, z), z], { s, seed: Math.abs(Math.round(x * 7)), detail: 0.6 });
    for (const [x, z, c] of [[3.75, 3.4, [0.78, 0.60, 0.12]], [4.0, -3.6, [0.72, 0.30, 0.42]], [-4.9, -1.4, [0.72, 0.70, 0.62]]]) place(b, 'bunga', [x, tanah(x, z), z], { s: 0.9, petal: c, seed: 3 });
    // sampah abadi: tepi kanan depan, dekat air
    const S = (id, x, z, o = {}) => b.at([x, tanah(x, z) + (o.dy || 0), z], o, () => SISA[id](b, o.col));
    S('botolPlastik', 1.62, 6.9, { rz: 1.46, ry: 0.5, dy: 0.10 }); S('botolKaca', 1.98, 6.55, { rz: -0.16, ry: 0.2, dy: -0.05 }); S('kantong', 2.42, 6.75, { ry: 0.3 }); S('gelas', 1.72, 6.35, { rz: 0.22 }); S('toples', 2.3, 6.3, { rz: -0.1, dy: -0.03 }); S('botolKaca', 2.2, 7.15, { rz: 1.5, ry: -0.6, dy: 0.08, col: [0.17, 0.075, 0.02] }); S('botolPlastik', 2.72, 6.35, { rz: 0.12, col: [0.20, 0.45, 0.24] }); S('ban', 2.85, 5.75, { rz: 0.25, rx: 0.15, dy: -0.03 });
    b.at([2.2, tanah(2.2, 6.7), 6.7], {}, () => hampar(b, 1.9, 1.3, { seed: 5, n: 60, size: 0.12, col: LUMUT }));
    // bukit berhutan paling jauh menutup ujung sungai
    for (let i = 0; i < 26; i++) { const x = (i - 12.5) * 2.5 + (rnd(i, 1) - 0.5), z = -52 - rnd(i, 2) * 6, r = 2.4 + rnd(i, 3) * 1.8; crown(b, { center: [x, 1.6 + rnd(i, 4) * 1.4, z], r: [r, r * 0.9, r], n: 70, len: 0.8, wid: 0.5, col: mul(DAUN, 0.8 + rnd(i, 5) * 0.4), hang: 0.3, seed: i }); }
  },

  meshes: {
    ...HEWAN.rusa.meshes,
    air: sungai(6, 14, -62, 15),
    pohon0: (b, place) => place(b, 'pohon', [0, 0, 0], { style: 'rimbun', seed: 4, h: 3.6, detail: 0.5, leaf: [0.13, 0.36, 0.08] }),
    pohon1: (b, place) => place(b, 'pohon', [0, 0, 0], { style: 'beringin', seed: 7, h: 3.8, detail: 0.5 }),
    jbKiri: (b) => jembatanSetengah(b, { L: JB.L, seed: 2 }),
    jbKanan: (b) => jembatanSetengah(b, { L: JB.L, seed: 6 }),
    roboh: (b) => b.at([-TB.w / 2, 0, 0], {}, () => rangka(b, { w: TB.w, d: TB.d, h: TB.h, seed: 53, col: [0.44, 0.42, 0.38], puncak: 3, detail: 0.8, rambat: 0.28 })),
    kepul: (b) => b.addGlobe(0, 0, 0, 1, (la, lo, d) => { const n = noise(d[0] * 2.4 + 5, d[1] * 2.4, d[2] * 2.4); return { h: (n - 0.4) * 0.6, col: mul([0.40, 0.33, 0.24], 0.8 + n * 0.5) }; }, 32, 18, [1, 0, 0.10]),
    kepingan: (b) => { b.addBevelBox(0, 0, 0, 1, 0.45, 0.8, [0.34, 0.32, 0.29], [0.95, 0, 0, 'beton'], 0.06); },
    tetes: (b) => b.addSphere(0, 0, 0, 1, 1, 1, PUTIH, [0.1, 0.1, 0.12], 8, 6),
    nyala: (b) => { for (const s of [-1, 1]) for (const [y, h] of [[-0.18, 0.5], [0.3, 0.32]]) b.addBox(s * 0.33, y, 0, 0.6, h, 0.02, mul([1.0, 0.60, 0.22], 0.95 + y * 0.3), [0.4, 0, 1.5]); b.addBox(-0.44, 0, 0.012, 0.3, 0.84, 0.01, [0.62, 0.26, 0.09], [0.8, 0, 0.75]); b.addBevelBox(0.38, -0.33, 0.03, 0.16, 0.14, 0.03, [0.09, 0.04, 0.02], [0.9, 0, 0], 0.02); for (const [dx, l] of [[-0.05, 0.16], [0, 0.22], [0.06, 0.15]]) b.addLeaf([0.38 + dx * 0.4, -0.27, 0.04], [dx * 6, 1, 0.1], l, 0.07, [0.05, 0.13, 0.03], { flex: 0.005 }); },
  },

  animate({ draw, mesh, life, t, p, at }) {
    draw(mesh.air, at(0, AIR, fr(t * 0.085) * 6));
    POHON.forEach(([x, z, s, ry, m]) => draw(m ? mesh.pohon1 : mesh.pohon0, at(x, tanah(x, z) - 0.05, z, { ry, s })));

    for (const [x, y, z, s, ry] of ATAP) draw(mesh.pohon0, at(x, y, z, { ry, s }));

    // jembatan
    const k = clamp(p.runtuh ?? 0), J = runtuhPose(k);
    draw(mesh.jbKiri, at(-JB.x + J.geser, JB.y - J.turun, JB.z, { rz: J.kiri }));
    draw(mesh.jbKanan, at(JB.x, JB.y, JB.z, { ry: Math.PI, rz: -J.kanan }));
    const cebur = (x, z, u, kuat, s) => { // u 0..1 setelah benturan: mahkota air, lalu kabut air
      if (u <= 0 || u >= 0.99) return;
      for (let i = 0; i < 34; i++) { const a = rnd(i, s) * 6.283, v = (0.6 + rnd(i, s + 1)) * kuat, w = u * 1.5, y = AIR + v * 3.6 * w - 4.4 * w * w * kuat, r = (0.05 + rnd(i, s + 2) * 0.07) * kuat * (1 - u * 0.5); if (y > AIR) draw(mesh.tetes, at(x + Math.cos(a) * v * w * 1.1, y, z + Math.sin(a) * v * w * 1.1, { s: [r, r * 1.7, r] })); }
      for (let i = 0; i < 7; i++) life.halo(draw, x + (i - 3) * 0.42 * (0.6 + u), AIR + 0.3 + u * 1.3 * kuat * rnd(i, s + 6), z + 0.3, (0.4 + u * 0.9) * kuat, 0.32 * (1 - u) * Math.min(1, u * 9), PUTIH);
    };
    const debu = (x, y, z, u, r, n, s, kd = 0.30) => { if (u <= 0 || u >= 0.99) return; for (let i = 0; i < n; i++) { const a = rnd(i, s) * 6.283, q = (0.25 + rnd(i, s + 1) * 0.9) * r * (1 - (1 - u) ** 2.4); life.halo(draw, x + Math.cos(a) * q, y + rnd(i, s + 2) * r * 0.75 * u ** 0.6, z + Math.sin(a) * q * 0.6, r * (0.16 + u * 0.34) * (0.7 + rnd(i, s + 3) * 0.6), kd * (1 - u) ** 1.3 * Math.min(1, u * 14), DEBU); if (kd > 0.48 && i % 2) { const g = r * (0.16 + u * 0.32) * (0.7 + rnd(i, s + 4) * 0.6) * Math.min(1, u * 12) * Math.min(1, (1 - u) * 2.2); draw(mesh.kepul, at(x + Math.cos(a) * q, Math.max(0.1, y + rnd(i, s + 2) * r * 0.6 * u ** 0.6), z + Math.sin(a) * q * 0.6, { ry: i, rz: u + i, s: [g * 1.2, g, g] })); } } };
    if (k > 0) {
      const c = Math.cos(KENA) * JB.L;
      cebur(-JB.x + c, JB.z, (k - 0.5) / 0.34, 1.25, 1); cebur(JB.x - c, JB.z, (k - 0.6) / 0.32, 1.25, 7); cebur(-JB.x + 1.2, JB.z, (k - 0.78) / 0.2, 0.9, 13);
      debu(0, JB.y, JB.z + 0.4, (k - 0.13) / 0.4, 1.2, 12, 3, 0.45); for (const s of [-1, 1]) debu(s * JB.x, JB.y - 0.2, JB.z + 1.2, (k - 0.2) / 0.45, 1.1, 9, 5 + s, 0.45);
      for (let i = 0; i < 12; i++) { const u = (k - 0.14 - rnd(i, 2) * 0.16) * 3.2, y = JB.y - u * u * 7; if (u > 0 && y > AIR - 0.2) draw(mesh.kepingan, at((rnd(i, 3) - 0.5) * 3, y, JB.z + (rnd(i, 4) - 0.5) * 2, { rz: u * 5 + i, rx: u * 3, s: 0.10 + rnd(i, 5) * 0.16 })); }
    }

    // menara tumbang
    const m = clamp(p.tumbang ?? 0), sudut = tumbangSudut(m), kaki = [TB.x + TB.w / 2, tanah(TB.x, TB.z) - 0.12, TB.z];
    draw(mesh.roboh, at(...kaki, { rz: -sudut }));
    if (m > 0) {
      debu(kaki[0] - 1, 0.3, TB.z + 2.6, (m - 0.12) / 0.5, 2.6, 18, 21, 0.5);
      const u = (m - ROBOH) / 0.37;
      for (let i = 0; i < 6; i++) debu(kaki[0] + 1.5 + i * 2.2, 0.4, TB.z + 2.6, u - i * 0.006, 3.2, 12, 30 + i, 0.62);
      cebur(0.4, TB.z + 2.6, (m - ROBOH) / 0.24, 2.0, 41); cebur(2.4, TB.z + 2.6, (m - ROBOH) / 0.22, 1.5, 47);
      for (let i = 0; i < 22; i++) { const h0 = 4 + rnd(i, 61) * 9, a0 = 0.3 + rnd(i, 62) * 0.5, s0 = sudut; if (s0 < a0) continue; const w = (m - 0.30 - rnd(i, 63) * 0.12) * 5, x = kaki[0] + Math.sin(a0) * h0 + w * 1.2, y = Math.max(0.1, Math.cos(a0) * h0 - w * w * 5); draw(mesh.kepingan, at(x, y, TB.z + 2.4 + (rnd(i, 64) - 0.3) * 2.2, { rz: y > 0.11 ? w * 4 + i : i, rx: i, s: 0.2 + rnd(i, 65) * 0.4 })); }
    }

    if (p.rusa) for (const [x, z, ry, aksi, o] of [[2.5, 2.6, 2.5, 'makan', { jenis: 'jantan' }], [2.9, 0.6, 2.9, 'diam', { jenis: 'betina', toleh: 0.5 }], [2.2, 0.9, 2.2, 'makan', { jenis: 'anak', mula: 0.5 }]]) HEWAN.rusa.draw(draw, mesh, at(x, tanah(x, z), z, { ry }), { aksi, t, ...o });

    // jendela penutup
    const j = p.jendela ?? 0;
    if (j > 0.01) { draw(mesh.nyala, at(jendela[0], jendela[1] + 0.12, jendela[2] - 0.13 * Math.cos(MJ.ry), { ry: MJ.ry }), { glow: j }); life.halo(draw, jendela[0], jendela[1] + 0.1, jendela[2] + 0.2, 1.15, 0.28 * j, WARM); life.halo(draw, jendela[0], jendela[1] + 0.1, jendela[2] + 0.3, 2.3, 0.10 * j, WARM); }

    // kabut melayang rendah di atas sungai dan di antara menara
    const kb = p.kabut ?? 0.25;
    if (kb > 0.02) for (let i = 0; i < 16; i++) { const z = -5 - i * 2.4, x = (fr(rnd(i, 81) + t * 0.006 * (1 + rnd(i, 82))) - 0.5) * 17, r = 1.5 + rnd(i, 83) * 1.6; life.halo(draw, x, 0.4 + rnd(i, 84) * 1.4, z, r, 0.13 * kb, [0.62, 0.72, 0.72]); }
    if (p.jendela === undefined && !(p.dark > 0.5)) { life.birds(draw, t, { count: 7, y: 9.5, z: -17, size: 1.5 }); life.birds(draw, t + 11, { count: 5, y: 15, z: -26, size: 1.6 }); }
    if (p.jendela === undefined) life.clouds(draw, t, { count: 4, y: 27, z: -52, size: 2.0, spread: 60 });
    life.motes(draw, t, { count: 22, area: [-4, 4, 0.4, 4.5, -9, -1.5], size: 0.016 });
  },

  crowd: [],

  lighting: {
    ri_siang: { base: 'vibrant_day', sunDir: [0.46, 0.74, 0.52], sunColor: [1.70, 1.50, 1.16], skyColor: [0.34, 0.60, 0.78], groundColor: [0.20, 0.26, 0.18], fogColor: [0.62, 0.78, 0.80], fogDensity: 0.013, skyTop: [0.05, 0.31, 0.76], skyHorizon: [0.62, 0.84, 0.90], sunScreen: [0.78, 0.90], emissive: 0.4, lampColor: WARM, exposure: 0.96, luma: [55, 205] },
    ri_malam: { base: 'village_night', lampColor: WARM, sunDir: [-0.45, 0.62, 0.55], sunColor: [0.20, 0.27, 0.46], skyColor: [0.08, 0.13, 0.26], groundColor: [0.03, 0.04, 0.05], fogColor: [0.05, 0.08, 0.16], fogDensity: 0.016, skyTop: [0.008, 0.018, 0.07], skyHorizon: [0.12, 0.12, 0.23], sunScreen: [0.24, 0.86], moonDisc: [0.24, 0.86, 1], exposure: 1.1, luma: [8, 110] },
    ri_senja: { base: 'golden_hour', sunDir: [-0.52, 0.34, 0.50], sunColor: [1.5, 0.72, 0.34], skyColor: [0.26, 0.28, 0.46], groundColor: [0.12, 0.10, 0.12], fogColor: [0.72, 0.40, 0.30], fogDensity: 0.016, skyTop: [0.08, 0.13, 0.36], skyHorizon: [0.98, 0.46, 0.22], sunDisc: [0.42, 0.60, 1], sunScreen: [0.42, 0.60], sunGlow: [0.7, 0.36, 0.14], stars: 0.15, lampColor: WARM, exposure: 0.88, luma: [30, 170] },
  },

  shots: {
    ri_wide: { desc: 'jauh; kota yang sudah menjadi hutan: sungai di bekas jalan raya, kerangka menara, jembatan berkarat; rusa merumput di tepi kanan', showCharacter: false, sceneProps: { rusa: 1 }, camera: cam([0.9, 3.0, 12.5], [0.7, 2.5, 10.4], [0.35, 4.6, -12], [0.35, 4.4, -12], 28) },
    ri_jembatan: { desc: 'jauh; jembatan baja berkarat patah di tengah dan jatuh ke sungai (hantam air di runtuh .50 dan .60)', showCharacter: false, sceneProps: { runtuh: { from: 0, to: 1, start: 0.18, end: 0.85, ease: 'linear' } }, camera: cam([-0.8, 1.7, 4.6], [-0.5, 1.6, 3.6], [0.2, 3.1, -8.6], [0.1, 2.5, -8.6], 28) },
    ri_menara: { desc: 'jauh; satu kerangka menara rebah melintang di atas sungai, debu mengepul (hantam tanah di tumbang .62)', showCharacter: false, sceneProps: { runtuh: 1, tumbang: { from: 0, to: 1, start: 0.12, end: 0.9, ease: 'linear' } }, camera: cam([0.9, 2.6, 5.6], [0.7, 2.4, 4.8], [-0.6, 6.4, -15], [0.0, 4.6, -15], 24) },
    ri_bersih: { desc: 'jauh; dari atas kanopi: langit bersih, burung, puncak menara dan monumen patah', showCharacter: false, sceneProps: { runtuh: 1, kabut: 0.5 }, camera: cam([0.4, 9.0, 5.5], [0.4, 12.5, 2.0], [0.3, 6.8, -24], [0.3, 8.8, -24], 26) },
    ri_patung: { desc: 'dekat; patung perunggu berlumut dan hijau di tepi sungai', showCharacter: false, camera: cam([-2.55, 2.0, 5.2], [-2.85, 2.35, 4.3], [-4.3, 2.35, 0.2], [-4.3, 2.75, 0.2], 40, { aperture: 0.15 }) },
    ri_plastik: { desc: 'dekat; botol plastik, botol kaca, dan kantong yang tak pernah hancur di tepi sungai', showCharacter: false, camera: cam([2.0, 1.25, 9.6], [2.15, 0.85, 9.0], [2.15, 0.22, 6.4], [2.2, 0.28, 6.4], 52, { aperture: 0.2 }) },
    ri_senja_wide: { desc: 'jauh; senja di kota rimba, jembatan dan menara sudah runtuh', showCharacter: false, lighting: 'ri_senja', sceneProps: { runtuh: 1, tumbang: 1, kabut: 0.6 }, camera: cam([0.7, 2.4, 10.8], [0.9, 3.2, 8.8], [0.6, 5.0, -12], [0.8, 5.6, -12], 28) },
    ri_jendela: { desc: 'penutup; kota rimba gelap, satu jendela tiba-tiba menyala, kamera maju pelan', showCharacter: false, lighting: 'ri_malam', sceneProps: { runtuh: 1, tumbang: 1, kabut: 0.4, jendela: { from: 0, to: 1, start: 0.30, end: 0.34 } }, camera: cam([1.4, 4.0, 7.0], [2.4, 5.8, 0.6], [3.0, 6.6, -13], [4.4, 8.2, -13], 30) },
  },
};
