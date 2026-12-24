// Kota Raya: jalan utama kota besar Indonesia, trotoar tempat tokoh berdiri di kiri, jalan empat lajur ke arah monumen berlidah api emas.
// Siang, tanpa matahari (dark), beku (snow), dan ditinggalkan manusia (liar 0..2, padam, tabrak) memakai set yang sama. Trotoar kiri x -4.2..1.1, jalan 1.1..8.7, trotoar kanan 8.7..11.4.
import { HEWAN } from '../props/hewan_kit.js';
import { akar, asap, daunKering, gulma, jendelaPecah, juntai, kapPenyok, lumut, rambat, retakan, retakJalur, selimut, serpihan } from '../props/liar_kit.js';
import { semak } from '../props/plants.js';
import { bus, gundukan, lampuLalin, lidahApi, menara, mobil, monumen, reklame, SALJU, tongApi } from '../props/kota_kit.js';

const ASPAL = [0.075, 0.078, 0.088], UBIN = [0.34, 0.32, 0.30], CAT = [0.66, 0.66, 0.62], KUNING = [0.70, 0.45, 0.06], WARM = [1.0, 0.72, 0.38], API = [1.0, 0.42, 0.10];
const Y = 0.11, JALAN = 0.045, CX = 4.9;
const LAMPU = [[0.62, 0.2], [0.62, -7.5], [0.62, -15], [0.62, -22.5], [9.2, -3.6], [9.2, -11], [9.2, -18.5]];
const LAJUR = [[2.05, -1, 3.1], [3.95, -1, 4.2], [5.85, 1, 4.0], [7.75, 1, 3.0]]; // x, arah z, kecepatan
const PARKIR = [[2.0, -1.6, 1.52, 0, 'a'], [7.7, -5.6, -1.62, 0, 'b'], [2.15, -8.2, 1.62, 0, 'c'], [5.6, -11.5, 0.95, 0, 'd'], [7.6, 1.9, -1.5, 0, 'e'], [3.4, -17, 1.9, 0, 'b']];
const TONG = [-0.75, 2.0];
const MULUT = [[-1.62, 1.42, 2.3], [0.1, 1.42, 2.3], [-0.75, 1.1, 1.75]];
const KAWANAN = {
  1: [['rusa', 2.7, -3.4, -0.7, 'jalan', { jenis: 'jantan', toleh: 0.3 }], ['rusa', 4.6, -5.4, -1.0, 'jalan', { jenis: 'betina', mula: 0.4 }], ['rusa', 4.9, -3.4, -1.15, 'jalan', { jenis: 'anak', mula: 0.7 }], ['rusa', 3.6, -8.5, 0.4, 'makan', { jenis: 'betina', mula: 0.2 }]],
  2: [['anjing', 4.7, -4.6, -1.5, 'lari', { jenis: 'cokelat' }], ['anjing', 5.8, -5.8, -1.6, 'lari', { jenis: 'hitam', mula: 0.35 }], ['anjing', 3.7, -6.6, -1.45, 'lari', { jenis: 'cokelat', mula: 0.6, s: 0.88 }], ['anjing', 5.0, -8.0, -1.55, 'lari', { jenis: 'hitam', mula: 0.8, s: 1.08 }]],
  3: [['serigala', 4.3, -3.6, -1.35, 'jalan', { tunduk: 0.35 }], ['serigala', 5.6, -4.8, -1.65, 'jalan', { mula: 0.4, toleh: 0.4 }], ['serigala', 3.6, -7.2, -1.2, 'jalan', { mula: 0.7, tunduk: 0.2 }]],
};
const fr = (v) => v - Math.floor(v), rn = (i) => fr(Math.sin(i * 91.7) * 4375.5);
const sala = (p) => p.emissiveScale ?? 1;
// menara: kiri dan kanan jalan, tinggi berselang supaya garis langitnya bergerigi. Tiap menara satu mesh, supaya bisa padam dan kusam sendiri-sendiri.
const MENARA = [
  [-7.0, -2.0, { w: 5, d: 5.6, h: 13, style: 'pita', col: [0.62, 0.56, 0.47], lit: 0.5, seed: 3, toko: [0.62, 0.13, 0.07], mahkota: 'tangki' }],
  [-7.3, -8.8, { w: 5.4, d: 6, h: 22, style: 'kaca', glass: [0.05, 0.17, 0.27], lit: 0.42, seed: 8, toko: [0.06, 0.28, 0.42], step: [0.72, 0.74] }],
  [-7.2, -15.8, { w: 5.4, d: 5.6, h: 16, style: 'beton', col: [0.50, 0.30, 0.22], lit: 0.45, seed: 14, toko: [0.60, 0.36, 0.06], mahkota: 'tangki' }],
  [-7.0, -23.2, { w: 5.6, d: 6.4, h: 27, style: 'kaca', glass: [0.08, 0.20, 0.20], trim: [0.42, 0.40, 0.34], lit: 0.4, seed: 21, mahkota: 'garis' }],
  [-7.4, -31, { w: 6, d: 6, h: 19, style: 'beton', col: [0.52, 0.53, 0.56], lit: 0.4, seed: 27 }],
  [14.4, -1.4, { w: 5, d: 6, h: 17, style: 'kaca', glass: [0.05, 0.13, 0.25], lit: 0.42, seed: 33, toko: [0.10, 0.34, 0.20], mahkota: 'garis' }],
  [14.4, -8.6, { w: 5.2, d: 6, h: 12, style: 'beton', col: [0.66, 0.60, 0.50], lit: 0.5, seed: 38, toko: [0.62, 0.13, 0.07], mahkota: 'tangki' }],
  [14.6, -16, { w: 5.4, d: 6, h: 25, style: 'kaca', glass: [0.05, 0.17, 0.27], trim: [0.24, 0.27, 0.32], lit: 0.4, seed: 44, step: [0.6, 0.76] }],
  [14.2, -24, { w: 5.6, d: 6.6, h: 18, style: 'pita', col: [0.42, 0.46, 0.52], lit: 0.45, seed: 51 }],
  [14.6, -32, { w: 6, d: 6, h: 23, style: 'kaca', glass: [0.07, 0.15, 0.24], lit: 0.4, seed: 57 }],
  ...[[-15.5, -30, 24, 61], [-14.5, -14, 30, 66], [22, -26, 31, 71], [-3.5, -43, 15, 76], [13.6, -44, 17, 81]].map(([x, z, h, s]) => [x, z, { w: 6, d: 5, h, style: s % 2 ? 'beton' : 'kaca', col: [0.42, 0.44, 0.50], lit: 0.36, seed: s, floor: 1.7, mahkota: s % 3 ? 'antena' : 'garis' }]),
];

// --- kota yang ditinggalkan: letak semua tanaman dihitung sekali, lalu digambar ulang dari beberapa mesh kecil -------------------
const clamp = (v) => Math.min(1, Math.max(0, v)), halus = (v) => { const x = clamp(v); return x * x * (3 - 2 * x); };
const RUSA = [[3.3, 6.5], [-7, 3.2]]; // x dan z yang selalu kosong untuk hewan
const kosong = (x, z) => x > RUSA[0][0] && x < RUSA[0][1] && z > RUSA[1][0] && z < RUSA[1][1];
const RETAKAN = Array.from({ length: 20 }, (_, i) => ({ x: [2.2, 5.0, 7.5, 3.6, 6.4][i % 5] + (rn(i + 60) - 0.5) * 0.8, z: 5.4 - i * 1.55, ry: rn(i + 61) * 6.28, s: 0.85 + rn(i + 62) * 0.5, v: i % 3, t0: rn(i + 63) * 0.3 }));
const GULMA = [];
RETAKAN.forEach((r, q) => retakJalur(r.v + 1).forEach((l, i) => l.forEach(([a, c], k) => { // rumput tumbuh tepat di garis retakan
  if (rn(q * 31 + i * 7 + k) > (r.z < -8 ? 0.16 : 0.34)) return;
  const co = Math.cos(r.ry), si = Math.sin(r.ry), n = GULMA.length;
  GULMA.push({ x: r.x + (a * co + c * si) * r.s, z: r.z + (-a * si + c * co) * r.s, y: JALAN, s: 0.45 + rn(n + 300) * 0.6, v: n % 11 === 5 ? 4 : n % 7 === 3 ? 5 : n % 4, ry: n * 2.4, t0: 0.22 + r.t0 + rn(n + 301) * 0.4 });
})));
for (let i = 0; i < 64; i++) { // sela ubin trotoar dan kaki batu tepi
  const kerb = i % 2, x = kerb ? (i % 4 === 1 ? 1.24 : 8.56) : i % 4 ? -3.4 + rn(i + 80) * 4 : 9.0 + rn(i + 81) * 2;
  GULMA.push({ x, z: 5.5 - i * 0.44, y: kerb ? JALAN : Y, s: 0.5 + rn(i + 82) * 0.6, v: i % 9 === 4 ? 5 : i % 4, ry: i * 1.7, t0: 0.15 + rn(i + 83) * 0.6 });
}
for (let i = 0; i < 230; i++) { // dua puluh tahun: padang rumput di atas jalan
  const x = 1.3 + rn(i + 90) * 7.2, z = 6 - 30 * rn(i + 91) ** 1.35, buka = kosong(x, z);
  GULMA.push({ x, z, y: JALAN, s: (buka ? 0.55 : 0.95) + rn(i + 92) * (buka ? 0.3 : 0.9), v: i % 13 === 5 ? 4 : i % 17 === 3 ? 5 : i % 4, ry: i * 2.1, t0: 1.05 + rn(i + 93) * 0.6 });
}
const LUMUTAN = Array.from({ length: 46 }, (_, i) => ({ x: i % 4 === 3 ? (i % 8 === 3 ? -3 + rn(i + 110) * 3.6 : 9.6 + rn(i + 111)) : 1.5 + rn(i + 112) * 6.8, z: 5.5 - i * 0.62, s: 0.8 + rn(i + 113) * 1.1, ry: i * 2.4, v: i % 2, t0: (i % 5 ? 0.95 : 0.45) + rn(i + 114) * 0.55 }));
const KERING = Array.from({ length: 34 }, (_, i) => ({ x: i % 3 ? [1.5, 8.2][i % 2] + (rn(i + 120) - 0.5) * 0.9 : -3 + rn(i + 121) * 11, z: 5 - i * 0.7, s: 0.6 + rn(i + 122) * 0.8, ry: i * 2.4, v: i % 2, t0: rn(i + 123) * 0.6 }));
const SEMAK = [[1.7, 3.2, 0.8], [8.3, 3.6, 0.9], [1.6, -4.2, 0.9], [8.4, -3.0, 1.1], [1.9, -5.8, 0.8], [3.0, -9.6, 1.0], [6.9, -8.2, 1.0], [8.3, -9.6, 1.3], [1.6, -11.6, 1.2], [4.6, -13.6, 1.1], [7.5, -14.6, 1.3], [2.4, -14.8, 1.2], [5.4, -18.5, 1.4], [-3.6, -3.4, 1.1], [-3.7, -8.4, 1.2], [-3.4, -14.6, 1.2], [11, -4.4, 1.2], [11, -12.4, 1.2]];
const POHON = [[2.6, -6.9, 0.62], [7.2, -11.2, 0.85], [4.0, -16.0, 0.95], [6.6, -20.5, 1.1], [7.9, 0.0, 0.50], [2.5, -21.5, 1.2]];
// Tanaman rambat: tiap kolom punya tinggi akhir dan kecepatan sendiri, jadi tepi atasnya tidak pernah rata.
const RAMBAT = [], LUBANG = [], JUNTAI = [], AKAR = [];
MENARA.slice(0, 10).forEach(([x, z, o], m) => {
  const kiri = x < 0, top = o.step ? 2.5 + (o.h - 2.5) * o.step[0] : o.h, pita = o.style === 'pita', luar = pita ? 0.30 : 0.10, jauh = z < -12 ? 1 : 0;
  for (const muka of [0, 1]) { // 0 = menghadap jalan, 1 = menghadap kamera
    const L = muka ? o.w : o.d, n = Math.round(L / 1.75), ry = muka ? 0 : kiri ? Math.PI / 2 : -Math.PI / 2;
    const titik = (u, y, keluar) => (muka ? [x + u, Y + y, z + o.d / 2 + keluar] : [x + (kiri ? 1 : -1) * (o.w / 2 + keluar), Y + y, z - (kiri ? 1 : -1) * u]);
    for (let c = 0; c < n; c++) {
      const id = m * 40 + muka * 20 + c, u = ((c + 0.5) / n - 0.5) * L * 0.92, tinggi = Math.min(top + 0.4, top * (0.58 + rn(id + 200) * 0.65));
      for (let k = 0; k * 2.8 < tinggi; k++) RAMBAT.push({ p: titik(u + (rn(id + k * 3) - 0.5) * 0.5, k * 2.8, luar + rn(id + k) * 0.05), ry, k, tinggi, t0: 1 + rn(id + 210) * 0.10, laju: 0.90 - rn(id + 211) * 0.15, s: 0.95 + rn(id + k * 5 + 212) * 0.25, v: jauh ? 2 + (id + k) % 2 : (id + k) % 2 });
      if (rn(id + 220) > 0.35) AKAR.push({ p: titik(u, 0, 0.12), ry, v: id % 2, s: 0.8 + rn(id + 221) * 0.6, t0: 1.15 + rn(id + 222) * 0.3 });
    }
    const lantai = o.floor || 1.25, fh = (top - 2.8) / Math.round((top - 2.8) / lantai), cols = Math.max(2, Math.round(L / (pita ? 1.7 : o.style === 'kaca' ? 0.95 : 1.15))), cw = L / cols, tj = o.style === 'kaca' ? 1.11 : pita ? 0.65 : 0.73;
    for (let f = 0; f * fh + 2.8 < top - 0.5; f++) for (let c = 0; c < cols; c++) {
      const id = m * 900 + muka * 450 + f * 17 + c; if (rn(id + 230) > 0.34) continue;
      LUBANG.push({ p: titik(-L / 2 + (c + 0.5) * cw, 2.8 + f * fh + (o.style === 'kaca' ? 0.10 : pita ? 0.42 : 0.34) + tj / 2, -0.10), ry, v: id % 3, s: [(cw - (o.style === 'beton' ? 0.34 : 0.10)) / 0.80, tj / 0.76, 1], t0: 0.45 + rn(id + 231) * 1.2 });
    }
    if (pita) for (let f = 0; f * fh + 2.8 < top - 1; f++) if (f % 2 === o.seed % 2) for (let c = 0; c < 4; c++) { const id = m * 90 + f * 5 + c; JUNTAI.push({ p: titik((c / 3 - 0.5) * L * 0.8, 2.8 + f * fh + 0.5, 0.50), ry, v: id % 2, s: 1.1 + rn(id + 240) * 1.1, t0: 1.25 + rn(id + 241) * 0.45 }); }
  }
});
for (const [x, z] of LAMPU) JUNTAI.push({ p: [x + (x > 5 ? -0.4 : 0.4), 4.75, z], ry: 0, v: 0, s: 1.1, t0: 1.3 }, { p: [x, 3.0, z + 0.05], ry: 1, v: 1, s: 1.3, t0: 1.2 });
JUNTAI.push(...[[-3.9, 4.55, 0.92], [-3.1, 4.55, 1.35], [9.6, 6.45, -10.35], [10.6, 6.45, -10.6], [11.6, 6.45, -10.9], [-2.4, 6.1, -13.4], [-0.9, 6.1, -13.8]].map((p, i) => ({ p: [p[0], p[1], p[2] + 0.12], ry: 0.2, v: i % 2, s: 1.3, t0: 1.2 + rn(i + 250) * 0.4 })));
// Urutan padam: dari kejauhan mendekat, jadi gelapnya terasa datang.
const PADAM = MENARA.map(([, z], i) => clamp((z + 46) / 46) * 0.72 + rn(i + 260) * 0.12);
const lampuPadam = (z) => clamp((z + 46) / 46) * 0.80;

// Mobil tanpa sopir: benturan pertama di tabrak = 0.42, benturan kedua dari belakang di 0.62. Nilai tabrak 0..1 kira-kira 4 detik.
const T1 = 0.42, T2 = 0.62;
function tabrakan(u) {
  const a = clamp((u - T1) / 0.20), e = 1 - (1 - a) ** 3, c = clamp((u - T2) / 0.18), f = 1 - (1 - c) ** 3, bump = (v) => (v > 0 && v < 1 ? Math.sin(v * Math.PI) * (1 - v) : 0), m = (p, q, k) => p + (q - p) * k, i = Math.min(1, u / T1), j = Math.min(1, u / T2);
  return [
    { m: 'a', x: m(3.95, 4.25, i * i) - 0.30 * e, z: m(13, 0.65, i) + 0.55 * e, ry: Math.PI / 2 - 0.08 * i * i + 0.48 * e, rz: -0.20 * bump(a), y: 0.10 * bump(a), rusak: a > 0 },
    { m: 'c', x: m(5.85, 4.95, i * i) + 0.55 * e - 0.25 * f, z: m(-27, -2.75, i) - 0.7 * e + 0.55 * f, ry: -Math.PI / 2 - 0.10 * i * i + 0.42 * e + 0.12 * f, rz: -0.18 * bump(a) + 0.10 * bump(c), y: 0.08 * bump(a) + 0.05 * bump(c), rusak: a > 0 },
    { m: 'b', x: m(5.85, 5.75, j), z: m(-45, -6.75, j) - 0.35 * f, ry: -Math.PI / 2 - 0.30 * f, rz: -0.12 * bump(c), y: 0.05 * bump(c), rusak: c > 0 },
  ];
}

export default {
  id: 'kota_raya',
  title: 'Kota Raya',
  desc: 'jalan utama kota besar: menara kaca, reklame, mobil dan bus, monumen berlidah api emas; bisa siang, gelap berlampu, mati listrik, dan beku',
  groundY: Y,
  safeZone: { xMin: -3, xMax: 0.7, zMin: 1.2, zMax: 4.6 },
  lamps: [[1.3, 4.6, 0.2, 2.2], [1.3, 4.6, -7.5, 2.2], [8.5, 4.6, -3.6, 2.2], [-3.4, 1.7, -0.6, 1.4]],
  getLamps(t, p) {
    const k = sala(p) * (1 - clamp((p.liar ?? 0) * 3)), n = (z) => 1 - halus(((p.padam ?? 0) - lampuPadam(z)) / 0.05), out = [[1.3, 4.6, 0.2, 2.2 * k * n(0.2)], [1.3, 4.6, -7.5, 2.2 * k * n(-7.5)], [8.5, 4.6, -3.6, 2.2 * k * n(-3.6)], [-3.4, 1.7, -0.6, 1.4 * k * n(-0.6)]];
    if (p.api) { const f = p.api * (1 + 0.14 * Math.sin(t * 13) * Math.sin(t * 5.3) + 0.08 * Math.sin(t * 23)); out[3] = [TONG[0] + Math.sin(t * 9) * 0.03, 1.3, TONG[1] + 0.1, 0.95 * f]; }
    if (p.hp) out[3] = [-0.3, 1.18, 3.5, 1.5 * p.hp];
    return out;
  },
  sceneProps: ['lalu', 'api', 'napas', 'saljuTurun', 'tumpukan', 'hp', 'liar', 'tabrak', 'padam', 'hewan', 'maju'],

  build(b, place) {
    const at = (id, x, z, o = {}) => place(b, id, [x, Y, z], o);
    b.at([CX, JALAN, -41], { s: 1.12 }, () => monumen(b));

    // jalur hijau dan perabot jalan
    for (const [x, z, s] of [[-0.05, -3.8, 1.15], [0.0, -11.2, 1.3], [0, -18.6, 1.25], [10.2, -7.4, 1.25], [10.2, -14.8, 1.2], [10.3, 0.6, 1.1], [10.2, -22, 1.3], [0, -26, 1.3]]) {
      b.at([x, Y, z], {}, () => { b.addBevelBox(0, 0.06, 0, 1.3, 0.16, 1.3, [0.42, 0.41, 0.40], [0.9, 0, 0, 'beton'], 0.03); b.addBox(0, 0.13, 0, 1.06, 0.04, 1.06, [0.10, 0.065, 0.04], [0.95, 0, 0, 'tanah']); });
      at('pohon', x, z, { style: 'rimbun', s, seed: Math.round(Math.abs(z)) + 2 }); at('rumput', x + 0.3, z + 0.3, { s: 0.7 });
    }
    LAMPU.forEach(([x, z]) => at('lampu_jalan', x, z, { style: 'modern', h: 4.6, ry: x > 5 ? Math.PI : 0, col: [0.20, 0.23, 0.27], light: WARM }));
    b.at([0.72, Y, -2.3], {}, () => lampuLalin(b)); b.at([9.1, Y, -6.5], { ry: Math.PI }, () => lampuLalin(b));
    b.at([-3.5, Y, 1.0], { ry: 0.5 }, () => reklame(b, { gambar: 1, y: 3.6, w: 2.6, h: 1.8 })); b.at([10.6, Y, -10.6], { ry: -0.35 }, () => reklame(b, { gambar: 0, y: 5.2, w: 4, h: 2.4 })); b.at([-1.4, Y, -13.6], { ry: 0.3 }, () => reklame(b, { gambar: 2, y: 5.0, w: 3.6, h: 2.2 }));
    at('bangku', -2.7, -0.2, { ry: 0.12 }); at('bangku', -2.6, -5.6, { ry: 0.1 });
    for (const z of [-1.0, -5.8]) at('semak', -1.4, z, { s: 0.8 });
    for (const [x, z] of [[0.75, 3.2], [0.75, 1.9], [0.75, 4.5]]) b.at([x, Y, z], {}, () => b.addLathe(0, 0, [[0.1, 0, [0.12, 0.13, 0.15]], [0.08, 0.06, [0.12, 0.13, 0.15]], [0.075, 0.5, [0.7, 0.45, 0.06]], [0.075, 0.6, [0.12, 0.13, 0.15]], [0.09, 0.68, [0.12, 0.13, 0.15]], [0, 0.74, [0.12, 0.13, 0.15]]], 16, [0.4, 0.4, 0]));
  },

  meshes: {
    ...Object.fromEntries(MENARA.map(([x, z, o], i) => [`menara${i}`, (b) => b.at([x, Y, z], {}, () => menara(b, o))])),
    jalan(b) {
      // jalan, trotoar, batu tepi
      b.addBox(CX, JALAN - 0.5, -15, 7.6, 1, 72, ASPAL, [0.92, 0, 0, 'aspal']);
      for (const [x, w] of [[-10.45, 23.1], [18.7, 20]]) b.addBox(x, Y - 0.5, -15, w, 1, 72, [0.25, 0.24, 0.235], [0.9, 0, 0, 'beton']);
      for (let z = 8; z > -30; z -= 0.8) for (let i = 0; i < 6; i++) { if (z < -14 && i % 2) continue; const w = z < -14 ? 1.72 : 0.86; b.addBevelBox(-3.8 + i * 0.86 + (z < -14 ? 0.43 : 0), Y - 0.03, z, w - 0.03, 0.08, 0.77, i === 4 ? KUNING.map((v) => v * 0.8) : UBIN.map((v) => v * (0.86 + rn(i * 7 + z * 3) * 0.28)), [0.85, 0, 0, 'beton'], 0.012); }
      for (const x of [1.08, 8.72]) for (let z = 8; z > -44; z -= 1.2) b.addBevelBox(x, Y - 0.02, z, 0.2, 0.18, 1.18, Math.round(z / 1.2) % 2 ? [0.62, 0.62, 0.6] : [0.09, 0.09, 0.1], [0.8, 0, 0, 'beton'], 0.025);
      // marka: garis putus, dua garis tengah, zebra, garis henti
      const M = [0.8, 0, 0];
      for (const x of [3.0, 6.8]) for (let z = 9; z > -44; z -= 2.6) if (Math.abs(z + 4.4) > 2.2) b.addBox(x, JALAN + 0.004, z, 0.12, 0.012, 1.3, CAT, M);
      for (const x of [CX - 0.1, CX + 0.1]) { b.addBox(x, JALAN + 0.004, 3.9, 0.08, 0.012, 13, CAT, M); b.addBox(x, JALAN + 0.004, -25.4, 0.08, 0.012, 38, CAT, M); }
      for (let i = 0; i < 9; i++) b.addBox(1.65 + i * 0.81, JALAN + 0.004, -4.4, 0.44, 0.012, 2.5, CAT, M);
      b.addBox(3.0, JALAN + 0.004, -2.6, 3.5, 0.012, 0.24, CAT, M); b.addBox(6.8, JALAN + 0.004, -6.2, 3.5, 0.012, 0.24, CAT, M);
      for (const [x, z] of [[3.6, 1.2], [6.2, -9]]) b.addCylinder(x, JALAN, z, 0.34, 0.02, 'y', [0.05, 0.05, 0.055], [0.5, 0.5, 0], 24);
    },
    a: (b) => mobil(b, { col: [0.50, 0.05, 0.035] }), b: (b) => mobil(b, { col: [0.68, 0.69, 0.70], type: 'mpv' }), c: (b) => mobil(b, { col: [0.04, 0.24, 0.55], type: 'taksi' }), d: (b) => mobil(b, { col: [0.62, 0.36, 0.04] }), e: (b) => mobil(b, { col: [0.05, 0.27, 0.22], type: 'mpv' }),
    bus: (b) => bus(b, {}), tong: (b) => tongApi(b), api1: (b) => lidahApi(b, [1, 0.30, 0.05]), api2: (b) => lidahApi(b, [1, 0.62, 0.16]),
    salju: (b) => gundukan(b, 1), salju2: (b) => gundukan(b, 4, 0.2),
    ...Object.fromEntries([0, 1, 2].flatMap((v) => [[`retak${v}`, (b) => retakan(b, v + 1)], [`pecah${v}`, (b) => jendelaPecah(b, v + 1)]])),
    ...Object.fromEntries([0, 1, 2, 3, 4, 5].map((v) => [`gulma${v}`, (b) => gulma(b, { seed: v + 1, mekar: v > 3, h: 0.30 + (v % 3) * 0.07, detail: v > 3 ? 0.5 : 0.65 })])),
    ...Object.fromEntries([0, 1].flatMap((v) => [[`lumut${v}`, (b) => lumut(b, v + 1)], [`kering${v}`, (b) => daunKering(b, v + 1)], [`selimut${v}`, (b) => selimut(b, v + 1)], [`juntai${v}`, (b) => juntai(b, v + 1)], [`akar${v}`, (b) => akar(b, v + 1)], [`semak${v}`, (b) => semak(b, { r: 0.5, leaf: v ? [0.17, 0.36, 0.08] : [0.10, 0.30, 0.09], seed: v + 3, detail: 0.6 })], [`muda${v}`, (b, place) => place(b, 'pohon', [0, 0, 0], { style: 'rimbun', seed: v + 31, detail: 0.6 })]])),
    rambat0: (b) => rambat(b, { n: 640, seed: 1 }), rambat1: (b) => rambat(b, { n: 640, seed: 5 }), rambat2: (b) => rambat(b, { n: 210, len: 0.40, seed: 2 }), rambat3: (b) => rambat(b, { n: 210, len: 0.40, seed: 7 }),
    kapa: (b) => kapPenyok(b, [0.50, 0.05, 0.035]), kapb: (b) => kapPenyok(b, [0.68, 0.69, 0.70]), kapc: (b) => kapPenyok(b, [0.04, 0.24, 0.55]),
    pecahan0: (b) => serpihan(b, 0), pecahan1: (b) => serpihan(b, 1), pecahan2: (b) => serpihan(b, 2), pecahan3: (b) => serpihan(b, 1, [0.04, 0.24, 0.55]),
    ...HEWAN.rusa.meshes, ...HEWAN.anjing.meshes, ...HEWAN.serigala.meshes,
    asap0: (b) => asap(b, 1), asap1: (b) => asap(b, 4),
    selip: (b) => b.addBox(0, 0, 0.5, 0.17, 0.008, 1, [0.022, 0.022, 0.024], [0.9, 0, 0]),
    bara: (b) => b.addSphere(0, 0, 0, 1, 1, 1, [1, 0.5, 0.12], [0.3, 0, 3.2], 6, 4),
  },

  animate({ draw, mesh, life, t, p, at, shadow }) {
    const liar = p.liar ?? 0, l1 = clamp(liar), l2 = clamp(liar - 1), padam = p.padam ?? 0, nabrak = p.tabrak ?? 0;
    // Debu dan lumut melapisi jalan dan fasad pelan-pelan; saat padam, tiap menara gelap pada gilirannya.
    draw(mesh.jalan, at(0, 0, 0), liar ? { tint: [0.17 - 0.03 * l2, 0.17 + 0.04 * l2, 0.13 - 0.05 * l2, 0.30 * l1 + 0.34 * l2] } : {});
    MENARA.forEach((_, i) => { const mati = halus((padam - PADAM[i]) / 0.04); draw(mesh[`menara${i}`], at(0, 0, 0), mati > 0 ? { tint: [0.012, 0.016, 0.03, 0.93 * mati] } : liar ? { tint: [0.20, 0.23, 0.17, 0.22 * l1 + 0.26 * l2] } : {}); });
    const gelap = p.dark ?? 0, nyala = sala(p) * (p.lampGlowScale ?? 1), jalanan = p.lalu ?? 0.7, tump = p.tumpukan ?? 0;
    // lalu lintas: tiap lajur satu kecepatan, jadi tidak pernah saling menabrak
    if (jalanan > 0.02) LAJUR.forEach(([x, arah, v], l) => {
      if (nabrak && l < 3) return; // lajur kosong untuk tabrakan
      const n = Math.max(1, Math.round(4 * jalanan)), L = 60;
      for (let i = 0; i < n; i++) {
        const z = 14 - fr(((i + rn(l * 5 + i) * 0.35) / n) + 0.13 * l - (arah * v * t) / L) * L, isBus = l === 0 && i === 1 && n > 2, m = isBus ? mesh.bus : mesh['abcde'[(l * 2 + i * 3) % 5]];
        draw(m, at(x, JALAN, z, { ry: arah < 0 ? Math.PI / 2 : -Math.PI / 2, s: isBus ? 0.88 : 1 }));
        if (gelap > 0.05) for (const s of [-1, 1]) {
          const F = isBus ? 3.1 : 1.86;
          life.halo(draw, x + s * 0.52, JALAN + 0.62, z + arah * F, 0.42, 0.75 * gelap, [1, 0.92, 0.75]);
          life.halo(draw, x + s * 0.52, JALAN + 0.74, z - arah * F, 0.26, 0.6 * gelap, [1, 0.08, 0.04]);
        }
      }
    });
    else if (!nabrak) PARKIR.forEach(([x, z, ry, , m], i) => {
      const o = { ry }, mpv = m === 'b' || m === 'e', c = Math.cos(ry), s = Math.sin(ry), pos = (dx, y, dz) => [x + dx * c + dz * s, JALAN + y, z - dx * s + dz * c];
      draw(mesh[m], at(x, JALAN - 0.07 * l2, z, o), liar ? { tint: [0.24 - 0.08 * l2, 0.22 + 0.01 * l2, 0.17 - 0.08 * l2, 0.36 * l1 + 0.30 * l2] } : {});
      if (l2 > 0.05) { // lumut dan daun menutup atap, kap, dan kaki mobil
        const k = halus((l2 - 0.10 - rn(i + 5) * 0.2) / 0.55), cap = (dx, y, dz, sx, sy, sz, v) => k > 0.01 && draw(mesh[`selimut${v}`], at(...pos(dx, y - 0.07, dz), { ry, s: [sx * (0.4 + 0.6 * k), sy * k, sz * (0.4 + 0.6 * k)] }));
        if (mpv) cap(-0.62, 1.55, 0, 2.3, 1.1, 1.36, 0); else cap(-0.35, 1.34, 0, 1.45, 1.1, 1.3, 0);
        cap(1.34, 0.80, 0, 1.15, 1.0, 1.55, 1); if (!mpv) cap(-1.55, 0.90, 0, 0.8, 0.9, 1.45, 1);
        for (const q of [-1, 1]) for (const e of [-1.1, 0.2, 1.3]) { const g = k * (0.8 + rn(i * 7 + e * 3 + q) * 0.6); if (g > 0.01) draw(mesh[`gulma${Math.floor(rn(i + e * 5 + q) * 4)}`], at(...pos(e, 0.07, q * 0.98), { ry: e * 3 + q, s: g * 1.35 })); }
      }
      if (tump > 0.02) {
        const k = tump * (0.85 + rn(i) * 0.3), cap = (dx, y, dz, sx, sy, sz, g = mesh.salju) => draw(g, at(...pos(dx, y, dz), { ry, s: [sx, sy * k + 0.001, sz] }));
        if (mpv) cap(-0.62, 1.56, 0, 2.2, 0.30, 1.22); else cap(-0.35, 1.33, 0, 1.36, 0.30, 1.2);
        cap(1.36, 0.76, 0, 1.0, 0.26, 1.42); if (!mpv) cap(-1.56, 0.88, 0, 0.62, 0.22, 1.36);
        for (const q of [-1, 1]) cap(0, -0.02, q * 0.92, 4.3, 0.42, 0.9, mesh.salju2);
        cap(2.0, -0.02, 0, 1.0, 0.40, 2.0, mesh.salju2); cap(-2.0, -0.02, 0, 0.9, 0.36, 1.9, mesh.salju2);
      }
    });
    // salju menumpuk di tepi jalan, di bangku, dan di kaki tembok
    if (tump > 0.02) {
      for (let i = 0; i < 16; i++) { const z = 7 - i * 3.0, h = 0.34 + rn(i) * 0.34; if (Math.abs(z + 4.4) < 1.9) continue; draw(i % 2 ? mesh.salju : mesh.salju2, at(1.25 + rn(i + 9) * 0.2, JALAN, z, { s: [1.3 + rn(i + 3) * 0.6, h * tump, 3.9] })); draw(i % 2 ? mesh.salju2 : mesh.salju, at(8.6, JALAN, z - 0.7, { s: [1.5, h * 1.1 * tump, 3.9] })); }
      for (let i = 0; i < 6; i++) draw(mesh.salju2, at(-4.05, Y, -1 - i * 5, { s: [1.5, (0.5 + rn(i + 20) * 0.3) * tump, 4.6] }));
      draw(mesh.salju, at(-2.7, Y + 0.44, -0.2, { ry: 0.12, s: [1.45, 0.2 * tump, 0.5] }));
    }
    for (const [x, z] of LAMPU) life.halo(draw, x + (x > 5 ? -0.7 : 0.7), 4.78, z, 0.62, 0.5 * nyala * gelap * (1 - halus((padam - lampuPadam(z)) / 0.05)), WARM);
    life.halo(draw, CX, 21, -41, 3.0, 0.4 * nyala * gelap * (1 - halus(padam * 12)), [1, 0.62, 0.2]);

    if (p.api) {
      const [x, z] = TONG, k = p.api;
      draw(mesh.tong, at(x, Y, z));
      for (let i = 0; i < 7; i++) { const a = i * 2.4, r = i ? 0.10 : 0, fl = 0.75 + 0.25 * Math.sin(t * (9 + i * 1.7) + i * 2) * Math.sin(t * 5.1 + i), s = (i ? 0.36 : 0.62) * k * fl; draw(i % 2 ? mesh.api1 : mesh.api2, at(x + Math.cos(a) * r, Y + 0.76, z + Math.sin(a) * r, { rz: Math.sin(t * 6 + i * 1.3) * 0.16, s: [0.8 * k, s * 1.15, 0.8 * k] }), { glow: 0.55 }); }
      life.halo(draw, x, Y + 1.0, z, 0.62, 0.32 * k * (0.9 + 0.1 * Math.sin(t * 11)), API);
      for (let i = 0; i < 16; i++) { const u = fr(t * (0.35 + rn(i) * 0.3) + rn(i + 40)), s = 0.011 * (1 - u) * k + 0.001; draw(mesh.bara, at(x + Math.sin(t * 2 + i * 2.1) * 0.2 * u + (rn(i + 7) - 0.5) * 0.3, Y + 1.0 + u * 1.7, z + (rn(i + 3) - 0.5) * 0.3, { s })); }
    }
    if (p.napas) MULUT.forEach(([x, y, z], i) => { const u = fr(t * 0.33 + i * 0.37); if (u < 0.6) life.halo(draw, x + u * 0.3, y + u * 0.24, z + 0.12 + u * 0.15, 0.05 + u * 0.24, 0.30 * p.napas * Math.sin((u / 0.6) * Math.PI), [0.62, 0.72, 0.86]); });
    if (p.saljuTurun) { life.snow(draw, t, { count: Math.round(170 * p.saljuTurun), area: [-4, 5, 0, 6.5, -6, 5.5] }); life.snow(draw, t + 40, { count: Math.round(90 * p.saljuTurun), area: [0, 10, 0, 8, -12, 9], speed: 0.8 }); }
    if (nabrak) {
      const mobilnya = tabrakan(nabrak), dt = (nabrak - T1) * 4;
      mobilnya.forEach(({ m, x, y, z, ry, rz, rusak }) => {
        const o = { ry, rz, s: rusak ? [0.94, 1, 1] : 1 };
        draw(mesh[m], at(x, JALAN + y, z, o)); if (rusak) draw(mesh[`kap${m}`], at(x, JALAN + y, z, o));
      });
      const rem = clamp((nabrak - T1 + 0.10) / 0.10), jejak = 3.4 * rem; // bekas ban hanya karena roda terkunci oleh benturan
      if (rem > 0.02) for (const q of [-0.62, 0.62]) draw(mesh.selip, at(4.22 + q, JALAN + 0.008, 1.8 + 3.4 - jejak, { s: [1, 1, jejak] }));
      const pecah = (t0, n, [cx, cy, cz], geser) => { const d = (nabrak - t0) * 4; if (d <= 0) return; for (let i = 0; i < n; i++) {
        const q = i + geser, a = rn(q) * 6.283, v = 1.0 + rn(q + 11) * 3.4, up = 1.6 + rn(q + 12) * 3.2, jatuh = (up + Math.sqrt(up * up + 19.6 * (cy - JALAN))) / 9.8, w = Math.min(d, jatuh), luncur = Math.min(Math.max(0, d - jatuh), 0.35) * 0.35, r = v * (w + luncur), diam = d > jatuh;
        draw(mesh[`pecahan${i % 4}`], at(cx + Math.cos(a) * r, diam ? JALAN + 0.02 : cy + up * w - 4.9 * w * w, cz + Math.sin(a) * r, { rx: diam ? 0 : w * (7 + rn(q) * 9), rz: diam ? 0 : w * 8, ry: q * 2, s: i % 4 === 2 ? 0.07 + rn(q + 13) * 0.10 : 0.05 + rn(q + 13) * 0.09 }));
      } };
      pecah(T1, 64, [4.6, 0.75, -1.0], 500); pecah(T2, 34, [5.6, 0.75, -5.0], 700);
      if (dt > 0) {
        for (let i = 0; i < 18; i++) { const u = dt * (1.5 + rn(i + 600)), a = rn(i + 601) * 6.283; if (u < 1) draw(mesh.bara, at(4.6 + Math.cos(a) * u * 1.5, 0.7 + u * 1.1 - u * u * 1.2, -1 + Math.sin(a) * u * 1.5, { s: 0.022 * (1 - u) })); }
        life.halo(draw, 4.6, 0.8, -1, 0.9, 0.9 * Math.max(0, 1 - dt * 5), [1, 0.75, 0.4]);
        const kap = ({ x, z, ry }) => [x + Math.cos(ry) * 1.3, JALAN + 1.0, z - Math.sin(ry) * 1.3];
[[mobilnya[0], 0, 0.75], [mobilnya[1], 5, 1]].forEach(([mob, sel, besar]) => { // gumpalan asap mengepul dari kap yang penyok
          const [x, y, z] = kap(mob);
          for (let i = 0; i < 12; i++) { const umur = dt * 0.62 - i * 0.085; if (umur <= 0) continue; const u = fr(umur), k = Math.sin(Math.PI * Math.min(1, u * 0.96 + 0.04)) ** 0.7 * (0.20 + u * 0.42) * besar; draw(mesh[`asap${(i + sel) % 2}`], at(x + Math.sin(i * 2.4 + sel) * 0.24 * (0.4 + u) + u * u * 0.8, y + u * 2.5, z + Math.cos(i * 2.4 + sel) * 0.2, { ry: i + u * 1.5, s: k })); }
        });
      }
    }
    if (liar > 0.01) {
      const tumbuh = (t0, lama = 0.35) => halus((liar - t0) / lama), tegak = (d, nama, y, s, k, ek = {}) => k > 0.01 && draw(mesh[nama], at(d.x, y, d.z, { ry: d.ry, s: s * k, ...ek }));
      RETAKAN.forEach((r) => { const k = tumbuh(r.t0, 0.45); tegak(r, `retak${r.v}`, JALAN, r.s, k, { s: [r.s * k, k, r.s * k] }); });
      LUMUTAN.forEach((r) => { const k = tumbuh(r.t0, 0.5), y = r.x > 1.1 && r.x < 8.7 ? JALAN : Y + 0.01; tegak(r, `lumut${r.v}`, y, r.s, k, { s: [r.s * k, k, r.s * k] }); });
      KERING.forEach((r) => tegak(r, `kering${r.v}`, r.x > 1.1 && r.x < 8.7 ? JALAN : Y + 0.01, r.s, tumbuh(r.t0) * (1 - 0.6 * l2)));
      GULMA.forEach((r) => { const k = tumbuh(r.t0, 0.4), lebat = 1 + l2 * (kosong(r.x, r.z) ? 0 : 0.5); if (!shadow || r.z > -9) tegak(r, `gulma${r.v}`, r.y, r.s * lebat, k); });
      if (l2 > 0) {
        SEMAK.forEach(([x, z, s], i) => tegak({ x, z, ry: i * 2.1 }, `semak${i % 2}`, x > 1.1 && x < 8.7 ? JALAN : Y, s, tumbuh(1.05 + rn(i + 270) * 0.3, 0.6)));
        POHON.forEach(([x, z, s], i) => { const k = tumbuh(1.12 + rn(i + 271) * 0.2, 0.68); tegak({ x, z, ry: i * 1.9 }, `muda${i % 2}`, JALAN, s, k, { s: [s * k ** 1.3, s * k, s * k ** 1.3] }); });
        AKAR.forEach((r) => { const k = tumbuh(r.t0, 0.5); if (k > 0.01) draw(mesh[`akar${r.v}`], at(...r.p, { ry: r.ry, s: r.s * k })); });
        RAMBAT.forEach((r) => { const naik = halus((liar - r.t0) / r.laju) * (r.tinggi + 0.3), g = clamp((naik - r.k * 2.8) / 2.8); if (g > 0.02 && (!shadow || r.v < 2)) draw(mesh[`rambat${r.v}`], at(...r.p, { ry: r.ry, s: [r.s * (0.35 + 0.65 * halus(g * 1.4)), g * 1.06, 0.5 + 0.5 * g] })); });
        JUNTAI.forEach((r) => { const k = tumbuh(r.t0, 0.4); if (k > 0.01 && !shadow) draw(mesh[`juntai${r.v}`], at(...r.p, { ry: r.ry, s: [r.s, r.s * k, r.s] })); });
      }
      if (!shadow) LUBANG.forEach((r) => { if (liar > r.t0) draw(mesh[`pecah${r.v}`], at(...r.p, { ry: r.ry, s: r.s })); });
    }
    // kawanan: hewan 1 rusa, 2 anjing berburu, 3 serigala. maju = meter yang sudah ditempuh, jadi kaki menapak di kecepatan berapa pun
    KAWANAN[p.hewan]?.forEach(([jenis, x, z, ry, aksi, o]) => {
      const H = HEWAN[jenis], m = aksi === 'jalan' || aksi === 'lari' ? (p.maju ?? 0) : 0, s = o.s ?? 1;
      H.draw(draw, mesh, at(x + Math.cos(ry) * m, JALAN, z - Math.sin(ry) * m, { ry, s }), { aksi, t, laju: H.langkah(aksi), jarak: m / s, ...o });
    });
    if (gelap < 0.5 && !(p.snow > 0.3)) { life.birds(draw, t, { count: 5, y: 12, z: -20 }); life.clouds(draw, t, { count: 5, y: 26, z: -44, size: 2.2, spread: 60 }); }
  },

  crowd: [
    { character: 'ibu_hijab', x: -2.6, z: -2.4, speed: 0.55, range: [-3.6, -0.9], turn: true },
    { character: 'bapak_peci', x: -1.4, z: -6.6, speed: -0.5, range: [-3.6, -0.6], turn: true },
    { character: 'petani_muda', x: 10.0, z: -2.0, pose: 'idle', facing: 'side' },
    { character: 'bocah_sekolah', x: -2.0, z: -9.6, speed: 0.7, pose: 'walk_happy', range: [-3.4, -0.6], turn: true },
  ],

  lighting: {
    kr_siang: { base: 'vibrant_day', lampColor: [1.0, 0.66, 0.34], sunDir: [0.42, 0.80, 0.52], emissive: 0.10, fogColor: [0.66, 0.80, 0.92], fogDensity: 0.009, skyTop: [0.08, 0.34, 0.80], skyHorizon: [0.62, 0.82, 0.95], sunScreen: [0.72, 0.9], luma: [60, 205] },
    kr_pagi: { base: 'golden_hour', sunDir: [-0.30, 0.40, 0.62], sunColor: [1.75, 1.05, 0.55], emissive: 0.25, fogColor: [0.92, 0.62, 0.46], fogDensity: 0.012, skyTop: [0.16, 0.32, 0.64], skyHorizon: [1.0, 0.62, 0.36], sunScreen: [0.5, 0.46], sunDisc: [0.5, 0.46, 1], stars: 0, lampGlow: 0.3, luma: [45, 205] },
    kr_liar: { base: 'kr_siang', sunColor: [1.35, 1.22, 0.92], emissive: 0, fogColor: [0.70, 0.80, 0.70], fogDensity: 0.011, skyTop: [0.24, 0.46, 0.60], skyHorizon: [0.80, 0.88, 0.78], lampGlow: 0, luma: [50, 200] },
    kr_hp_malam: { base: 'kr_siang', lampColor: [0.45, 0.72, 1.0], luma: [6, 150] },
  },

  shots: {
    kr_wide: { desc: 'jauh; jalan raya siang hari, lalu lintas ramai menuju monumen', showCharacter: false, sceneProps: { lalu: 1 }, camera: { from: [4.4, 3.4, 11.5], to: [4.6, 2.9, 8.5], lookFrom: [4.9, 5.6, -20], lookTo: [4.9, 5.4, -20], lensMm: 28 } },
    kr_gelap_wide: { desc: 'jauh; siang tanpa matahari: langit hitam, jendela dan lampu kota menyala, mobil lewat', showCharacter: false, sceneProps: { dark: 1, lalu: 1 }, camera: { from: [5.2, 2.0, 9.5], to: [4.8, 3.4, 8.0], lookFrom: [4.9, 5.0, -20], lookTo: [4.9, 7.2, -20], lensMm: 27 } },
    kr_jendela: { desc: 'jauh; mendongak ke jendela menara dan langit penuh bintang', showCharacter: false, sceneProps: { dark: 1, crowd: false }, camera: { from: [5.6, 1.6, -7.4], to: [5.2, 1.8, -8.2], lookFrom: [-1.2, 11, -20], lookTo: [-0.2, 15, -20], lensMm: 28 } },
    kr_orang: { desc: 'sedang; tiga warga di trotoar menatap langit yang gelap', character: 'hero_streetwear', heroPosition: [-0.85, Y, 2.9], mood: 'look_up', sceneProps: { dark: 1, lalu: 0.7, crowd: false }, extras: [{ character: 'ibu_hijab', position: [-1.75, 2.3], mood: 'wonder' }, { character: 'bapak_peci', position: [0.05, 2.3], mood: 'look_up' }], camera: { from: [-0.6, 1.25, 8.4], to: [-0.6, 1.2, 7.6], lookFrom: [-0.5, 1.75, 1], lookTo: [-0.5, 1.95, 1], lensMm: 36 } },
    kr_hp: { desc: 'dekat; wajah diterangi layar ponsel di jalan yang gelap', character: 'hero_streetwear', heroPosition: [-0.4, Y, 2.9], mood: 'hold_item', characterProps: { held: 'phone', lookY: 0.9 }, lighting: 'kr_hp_malam', sceneProps: { dark: 1, hp: 1, crowd: false, lalu: 0.7 }, camera: { from: [-0.1, 1.35, 6.0], to: [-0.2, 1.38, 5.6], lookFrom: [-0.4, 1.28, 2.9], lookTo: [-0.4, 1.3, 2.9], lensMm: 60 } },
    kr_sepi: { desc: 'jauh; jalan raya kosong tertutup salju, mobil terkubur, maju pelan', showCharacter: false, sceneProps: { dark: 1, snow: 1, tumpukan: 1, lalu: 0, saljuTurun: 0.8, crowd: false }, camera: { from: [4.7, 1.7, 8.5], to: [4.8, 1.8, 5.2], lookFrom: [4.8, 3.6, -20], lookTo: [4.8, 4.2, -20], lensMm: 28 } },
    kr_mobil: { desc: 'dekat; mobil merah terkubur salju di tepi jalan', showCharacter: false, sceneProps: { dark: 1, snow: 1, tumpukan: 1, lalu: 0, saljuTurun: 0.7, crowd: false }, camera: { from: [5.3, 1.9, 2.9], to: [4.7, 1.6, 2.2], lookFrom: [2.1, 0.75, -1.6], lookTo: [2.1, 0.8, -1.6], lensMm: 38 } },
    kr_api_wide: { desc: 'sedang; warga berebut hangat mengelilingi tong api di kota yang beku', character: 'hero_streetwear', heroPosition: [-1.62, Y, 2.25], mood: 'hold_item', characterProps: { look: 0.7 }, sceneProps: { dark: 1, snow: 1, tumpukan: 1, lalu: 0, api: 1, napas: 1, saljuTurun: 0.6, crowd: false, emissiveScale: 0.25, lampGlowScale: 1 }, extras: [{ character: 'ibu_hijab', position: [0.12, 2.25], mood: 'hold_item', props: { look: -0.7, held: 'none' } }, { character: 'bapak_peci', position: [-1.1, 1.3], mood: 'shy' }, { character: 'bocah_sekolah', position: [-0.35, 1.3], mood: 'sad' }], camera: { from: [-0.5, 1.7, 8.2], to: [-0.6, 1.5, 7.2], lookFrom: [-0.75, 1.35, 1.8], lookTo: [-0.75, 1.25, 1.8], lensMm: 38 } },
    kr_api_cu: { desc: 'dekat; wajah anak diterangi api, tangan mendekat ke tong', character: 'bocah_sekolah', heroPosition: [-0.1, Y, 1.95], mood: 'hold_item', characterProps: { look: -0.7 }, sceneProps: { dark: 1, snow: 1, tumpukan: 1, lalu: 0, api: 1, napas: 0, saljuTurun: 0.5, crowd: false, emissiveScale: 0.25 }, camera: { from: [-0.45, 1.25, 5.2], to: [-0.42, 1.2, 4.7], lookFrom: [-0.36, 1.05, 1.95], lookTo: [-0.36, 1.03, 1.95], lensMm: 55, fitFace: false } },
    kr_padam: { desc: 'jauh; listrik kota padam, tinggal bintang', showCharacter: false, sceneProps: { dark: 1, snow: 0.35, lalu: 0, crowd: false, emissiveScale: { from: 1, to: 0, start: 0.45, end: 0.55 }, lampGlowScale: { from: 1, to: 0.05, start: 0.45, end: 0.55 } }, camera: { from: [4.2, 6.5, 11], to: [4.4, 6.2, 10], lookFrom: [4.8, 7.5, -20], lookTo: [4.8, 8.5, -20], lensMm: 27 } },
    kr_beku_jauh: { desc: 'jauh; dari ketinggian, seluruh kota dan monumen membeku', showCharacter: false, sceneProps: { dark: 1, snow: 1, tumpukan: 1, lalu: 0, crowd: false, emissiveScale: 0.12, lampGlowScale: 0.25, saljuTurun: 0.6 }, camera: { from: [4.4, 11.5, 9], to: [4.8, 14.5, 6], lookFrom: [4.9, 7.5, -30], lookTo: [4.9, 8, -30], lensMm: 28 } },
    kr_pagi: { desc: 'jauh; matahari kembali menyala di atas kota yang masih beku', showCharacter: false, lighting: 'kr_pagi', sceneProps: { dark: { from: 1, to: 0, start: 0.15, end: 0.7 }, snow: 1, tumpukan: 1, lalu: 0, crowd: false, emissiveScale: 0.2 }, camera: { from: [4.6, 2.6, 9], to: [4.8, 3.6, 7.5], lookFrom: [4.9, 5.5, -20], lookTo: [4.9, 6.2, -20], lensMm: 28 } },
    kr_lenyap: { desc: 'jauh; jalan ramai mobil tanpa sopir, trotoar kosong tanpa satu orang pun', showCharacter: false, sceneProps: { lalu: 1, crowd: false }, camera: { from: [-1.6, 1.7, 8.6], to: [-1.0, 1.6, 6.4], lookFrom: [2.2, 2.6, -14], lookTo: [2.6, 2.4, -14], lensMm: 27 } },
    kr_tabrak: { desc: 'sedang; mobil tanpa sopir bertabrakan (benturan di 42% dan 62% adegan), asap dan serpihan', showCharacter: false, sceneProps: { tabrak: { from: 0.02, to: 1, start: 0, end: 1, ease: 'linear' }, lalu: 0, crowd: false }, camera: { from: [8.4, 3.0, 5.6], to: [8.0, 2.6, 4.8], lookFrom: [4.0, 1.4, -1.2], lookTo: [3.8, 1.35, -1.2], lensMm: 25 } },
    kr_kota_padam: { desc: 'jauh; malam: gedung padam satu per satu dari kejauhan, lalu tinggal bintang', showCharacter: false, sceneProps: { dark: 1, lalu: 0, crowd: false, padam: { from: 0, to: 1, start: 0.05, end: 0.68, ease: 'linear' }, emissiveScale: { from: 1, to: 0, start: 0.60, end: 0.68 }, lampGlowScale: { from: 1, to: 0.1, start: 0.6, end: 0.68 } }, camera: { from: [4.4, 6.0, 11], to: [4.7, 6.6, 9.5], lookFrom: [4.9, 7.6, -20], lookTo: [4.9, 13.5, -20], lensMm: 26 } },
    kr_rumput: { desc: 'dekat; aspal retak, rumput dan bunga liar menembus ke atas', showCharacter: false, lighting: 'kr_liar', sceneProps: { liar: { from: 0.12, to: 1, start: 0, end: 0.9 }, lalu: 0, crowd: false, emissiveScale: 0 }, camera: { from: [4.6, 1.05, 6.4], to: [4.7, 0.80, 5.9], lookFrom: [4.9, 0.20, 2.6], lookTo: [4.9, 0.30, 2.0], lensMm: 34 } },
    kr_setahun: { desc: 'jauh; setahun kemudian: jalan retak berumput, tengah jalan kosong untuk hewan', showCharacter: false, lighting: 'kr_liar', sceneProps: { liar: 1, lalu: 0, crowd: false, emissiveScale: 0 }, camera: { from: [4.4, 1.9, 8.2], to: [4.7, 1.7, 6.8], lookFrom: [4.9, 3.0, -20], lookTo: [4.9, 3.1, -20], lensMm: 30 } },
    kr_rambat: { desc: 'jauh; mendongak ke fasad gedung, tanaman rambat memanjat dan menelannya', showCharacter: false, lighting: 'kr_liar', sceneProps: { liar: { from: 1, to: 2, start: 0, end: 0.92 }, lalu: 0, crowd: false, emissiveScale: 0 }, camera: { from: [0.5, 1.7, -15.6], to: [0.2, 2.0, -15.7], lookFrom: [-4.6, 6.4, -16.0], lookTo: [-4.6, 8.0, -16.1], lensMm: 22 } },
    kr_duapuluh: { desc: 'jauh; dua puluh tahun kemudian: gedung terbungkus daun, jalan menjadi padang rumput dan pohon muda', showCharacter: false, lighting: 'kr_liar', sceneProps: { liar: 2, lalu: 0, crowd: false, emissiveScale: 0 }, camera: { from: [4.5, 3.6, 9.6], to: [4.7, 2.7, 7.6], lookFrom: [4.9, 5.4, -20], lookTo: [4.9, 5.0, -20], lensMm: 28 } },
    kr_rusa: { desc: 'sedang; rusa dan anaknya berjalan di jalan raya yang berumput (maju = meter; 1,1 m per detik adegan)', showCharacter: false, lighting: 'kr_liar', sceneProps: { liar: 1, hewan: 1, maju: { from: 0, to: 4.4, start: 0, end: 1, ease: 'linear' }, lalu: 0, crowd: false, emissiveScale: 0 }, camera: { from: [4.6, 1.5, 5.6], to: [4.8, 1.35, 5.0], lookFrom: [4.9, 1.5, -6], lookTo: [4.9, 1.45, -6], lensMm: 36 } },
    kr_anjing: { desc: 'sedang; kawanan anjing berlari berburu di jalan kosong (maju 4,2 m per detik adegan)', showCharacter: false, lighting: 'kr_liar', sceneProps: { liar: 0.45, hewan: 2, maju: { from: 0, to: 12, start: 0, end: 1, ease: 'linear' }, lalu: 0, crowd: false, emissiveScale: 0 }, camera: { from: [4.9, 0.85, 7.6], to: [5.0, 0.8, 7.0], lookFrom: [4.7, 1.3, -8], lookTo: [4.7, 1.2, -8], lensMm: 38 } },
    kr_serigala: { desc: 'sedang; serigala berjalan di kota yang sudah ditelan hutan (maju 1,2 m per detik adegan)', showCharacter: false, lighting: 'kr_liar', sceneProps: { liar: 2, hewan: 3, maju: { from: 0, to: 4.8, start: 0, end: 1, ease: 'linear' }, lalu: 0, crowd: false, emissiveScale: 0 }, camera: { from: [4.7, 2.5, 5.4], to: [4.8, 2.3, 4.9], lookFrom: [4.8, 1.0, -6], lookTo: [4.8, 0.95, -6], lensMm: 36 } },
  },
};
