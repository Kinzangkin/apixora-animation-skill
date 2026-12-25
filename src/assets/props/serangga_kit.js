// Serangga berukuran sama dengan tokoh: semut (langkah sudah dipanggang per bingkai) dan laba-laba lompat berbulu.
// Keduanya menghadap +x dan berdiri di y 0. Semut sekitar 1.9 m, laba-laba sekitar 3.4 m tanpa kaki (tokoh = 5 mm).
import { cermin, halus, jumbai, kulit } from './hewan_rangka.js';
import { noise } from './laut_kit.js';
import { mix, mul, rnd } from './parts.js';

const TAU = Math.PI * 2, fr = (v) => v - Math.floor(v), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const LICIN = [0.24, 0.05, 0, 'polos'], TUA = [0.075, 0.020, 0.010], MERAH = [0.27, 0.075, 0.022];

/** Langkah satu siklus semut dalam meter: majukan sejauh ini per 1 fase supaya kaki tidak meluncur. */
export const LANGKAH_SEMUT = 0.86;
export const BINGKAI = 8;
// [hip x, y, z] and resting foot [x, z] of the three legs on one side; group = tripod
const KAKI = [[0.20, 0.50, 0.10, 0.72, 0.52, 0], [0.04, 0.50, 0.12, 0.08, 0.78, 1], [-0.12, 0.50, 0.10, -0.66, 0.66, 0]];

/** Semut utuh pada fase langkah 0..1. detail 1 = dekat kamera, 0.5 = kawanan. */
export function semut(b, { fase = 0, detail = 1, col = MERAH } = {}) {
  const n = (v) => Math.max(8, Math.round(v * detail)), tua = mix(col, TUA, 0.7), S = Math.max(5, Math.round(8 * detail));
  // abdomen: overlapping shiny plates with pale seams
  b.at([-0.62, 0.52, 0], { rz: -0.22, s: [0.43, 0.30, 0.31] }, () => b.addGlobe(0, 0, 0, 1, (la, lo, d) => { const u = fr((d[0] + 1) * 2.6), seam = u < 0.12 ? 1 : 0; return { h: -0.05 * seam + 0.03 * u - 0.10 * halus(0.5, 1, -d[0]), col: seam ? [0.34, 0.17, 0.06] : mix(tua, [0.02, 0.008, 0.006], halus(0.2, -0.8, d[0]) * 0.6) }; }, n(36), n(26), LICIN));
  for (const [x, y, r] of [[-0.25, 0.50, 0.075], [-0.17, 0.485, 0.055]]) b.addSphere(x, y, 0, r * 0.8, r * 1.25, r, col, LICIN, n(12), n(8));
  // thorax
  kulit(b, { c: [0.03, 0.53, 0], S: [0.24, 0.14, 0.13], k: 0.06, segs: n(28), rings: n(18), mat: LICIN, col: (x, y) => mix(tua, col, halus(0.44, 0.62, y)), otot: [[-0.12, 0.50, 0, 0.075, 0.0, 0.54, 0, 0.09], [0.06, 0.57, 0, 0.105, 0.17, 0.57, 0, 0.08], [0.17, 0.56, 0, 0.07, 0.25, 0.58, 0, 0.05]] });
  // head: heart shaped, with eyes, jaws and elbowed feelers
  kulit(b, { c: [0.44, 0.60, 0], S: [0.20, 0.17, 0.20], k: 0.07, segs: n(32), rings: n(22), mat: LICIN, col: (x, y) => mix(col, tua, halus(0.50, 0.64, x) * 0.7), otot: cermin([0.36, 0.64, 0.07, 0.125, 0.55, 0.55, 0.035, 0.085]) });
  for (const s of [-1, 1]) {
    b.at([0.47, 0.665, s * 0.165], { ry: -s * 0.3 }, () => b.addSphere(0, 0, 0, 0.048, 0.055, 0.028, [0.012, 0.010, 0.014], [0.08, 0.1, 0], n(12), n(8)));
    b.addSphere(0.49, 0.695, s * 0.187, 0.012, 0.012, 0.008, [0.85, 0.85, 0.85], [0.3, 0, 0.5], 6, 4);
    const buka = 0.02 * Math.sin(fase * TAU); b.addTube([[0.58, 0.52, s * 0.075], [0.69, 0.485, s * (0.115 + buka)], [0.765, 0.47, s * (0.055 + buka)], [0.775, 0.47, s * 0.012]], [0.034, 0.030, 0.018, 0.004], [col, tua, TUA, TUA], LICIN, S);
    const g = 0.05 * Math.sin(fase * TAU + s); b.addTube([[0.57, 0.65, s * 0.06], [0.66, 0.84 + g, s * 0.21], [0.70, 0.86 + g, s * 0.225]], [0.018, 0.015, 0.018], col, LICIN, S); b.addTube([[0.70, 0.86 + g, s * 0.225], [0.86, 0.80 + g, s * 0.25], [1.02, 0.66 + g * 2, s * 0.24]], [0.013, 0.017, 0.022], tua, LICIN, S);
    KAKI.forEach(([hx, hy, hz, fx, fz, grup]) => {
      const u = fr(fase + (grup + (s > 0 ? 1 : 0)) * 0.5), L = LANGKAH_SEMUT * 0.5, tapak = u < 0.5, q = tapak ? u * 2 : (u - 0.5) * 2, e = q * q * (3 - 2 * q);
      const x = fx + (tapak ? L / 2 - L * q : -L / 2 + L * e), y = tapak ? 0 : Math.sin(Math.PI * q) * 0.13, k = [(hx + x) / 2 + (fx - hx) * 0.12, 0.78 + y * 0.6, s * (hz + (fz - hz) * 0.55)], a = [x - (fx - hx) * 0.10, y + 0.12, s * (fz * 0.95)];
      b.addSphere(hx, hy - 0.04, s * hz, 0.05, 0.06, 0.05, tua, LICIN, S, 6);
      b.addTube([[hx, hy - 0.04, s * hz], [(hx + k[0]) / 2, (hy + k[1]) / 2 + 0.04, s * (hz + Math.abs(k[2])) / 2], k], [0.026, 0.040, 0.022], [tua, col, col], LICIN, S);
      b.addTube([k, a], [0.022, 0.016], [col, tua], LICIN, S); b.addTube([a, [x, y + 0.02, s * fz], [x + (fx > 0 ? 0.09 : -0.07), y + 0.008, s * (fz + 0.05)]], [0.015, 0.010, 0.005], tua, LICIN, 5);
    });
  }
  if (detail > 0.8) for (let i = 0; i < 34; i++) { const a = rnd(i) * TAU, r = Math.sqrt(rnd(i, 2)), x = -0.62 + Math.cos(a) * r * 0.36, z = Math.sin(a) * r * 0.26, y = 0.53 + 0.29 * Math.sqrt(Math.max(0, 1 - r * r)) + (x + 0.62) * -0.2; b.addTube([[x, y, z], [x - 0.05, y + 0.055, z]], [0.004, 0.001], [0.5, 0.28, 0.12], LICIN, 4); }
}
/** Semua bingkai langkah: meshes `semut0..7` (dekat) dan `semutJ0..7` (kawanan, ringan). */
export const SEMUT = {
  meshes: Object.fromEntries(Array.from({ length: BINGKAI }, (_, i) => i).flatMap((i) => [[`semut${i}`, (b) => semut(b, { fase: i / BINGKAI })], [`semutJ${i}`, (b) => semut(b, { fase: i / BINGKAI, detail: 0.42, col: mul(MERAH, 0.9) })]])),
  /** jarak = meter yang sudah ditempuh. */
  draw(draw, mesh, model, { jarak = 0, dekat = true, fase = 0 } = {}) { draw(mesh[`semut${dekat ? '' : 'J'}${Math.floor(fr(jarak / LANGKAH_SEMUT + fase) * BINGKAI) % BINGKAI}`], model); },
};

// ---------------------------------------------------------------------------------------------- laba-laba
const BULU = [0.115, 0.080, 0.062], KRIM = [0.50, 0.38, 0.25], HITAM = [0.020, 0.016, 0.018], WOL = [0.88, 0, 0, 'polos'], OPAL = [0.05, 0.25, 0];
const relief = (x, y, z) => 0.022 * (noise(x * 13, y * 13, z * 13) - 0.4) + 0.012 * (noise(x * 31, y * 31, z * 31) - 0.5);
// eyes: [x, y, z, radius]; two huge front eyes, as jumping spiders have
export const MATA_LABA = [[1.30, 1.06, 0.25, 0.215], [1.20, 1.12, 0.60, 0.125], [0.92, 1.40, 0.60, 0.070], [0.55, 1.45, 0.58, 0.105]].flatMap(([x, y, z, r]) => [[x, y, z, r], [x, y, -z, r]]);
const PINGGUL = [[0.78, 0.62, 0.52], [0.45, 0.58, 0.62], [0.12, 0.58, 0.60], [-0.18, 0.62, 0.50]], TAPAK = [[2.35, 1.35], [1.25, 2.15], [-0.45, 2.20], [-1.75, 1.60]];

export const LABA = {
  meshes: {
    labaBadan(b) {
      kulit(b, { c: [0.42, 1.0, 0], S: [0.98, 0.58, 0.78], k: 0.28, segs: 84, rings: 54, mat: WOL, relief, otot: [...cermin([1.02, 1.02, 0.36, 0.36, 0.1, 1.05, 0.34, 0.42]), [0.6, 0.9, 0, 0.52, -0.2, 0.92, 0, 0.42]],
        col: (x, y, z) => { const dahi = halus(0.70, 1.02, x) * halus(1.24, 1.34, y), pipi = halus(0.5, 0.75, Math.abs(z)) * halus(1.0, 0.75, y); return mul(mix(mix(BULU, KRIM, Math.max(dahi * 0.55, pipi * 0.8)), [0.32, 0.10, 0.03], halus(0.13, 0.03, Math.abs(z)) * halus(0.8, 0.2, x) * halus(1.2, 1.4, y)), 0.72 + 0.5 * noise(x * 17, y * 17, z * 17)); } });
      for (const s of [-1, 1]) { // jaws with fangs
        kulit(b, { c: [1.26, 0.60, s * 0.20], S: [0.22, 0.34, 0.20], k: 0.08, segs: 26, rings: 22, mat: [0.3, 0.2, 0, 'polos'], col: (x, y) => mix([0.03, 0.10, 0.09], [0.06, 0.26, 0.20], halus(0.4, 0.85, y)), otot: [[1.20, 0.78, s * 0.20, 0.18, 1.32, 0.42, s * 0.19, 0.135]] });
        b.addTube([[1.36, 0.36, s * 0.20], [1.42, 0.22, s * 0.15], [1.36, 0.10, s * 0.08]], [0.055, 0.040, 0.004], HITAM, [0.12, 0.2, 0], 10);
        const P = [[1.02, 0.60, s * 0.52], [1.42, 0.74, s * 0.66], [1.62, 0.44, s * 0.56], [1.66, 0.24, s * 0.46]]; b.addTube(P, [0.10, 0.10, 0.085, 0.07], [BULU, BULU, KRIM, KRIM], WOL, 12); for (let i = 0; i < 34; i++) { const u = 1 + rnd(i, 4) * 2, k = Math.min(2, Math.floor(u)), f = u - k, p = P[k].map((v, j) => v + (P[k + 1][j] - v) * f), a = rnd(i) * TAU; jumbai(b, p, [Math.cos(a) * 0.12, -0.09, Math.sin(a) * 0.12], 0.012, KRIM, [0.7, 0.6, 0.45]); }
      }
      for (let i = 0; i < 190; i++) { const a = rnd(i) * TAU, q = rnd(i, 1), y = 1.22 + q * 0.22, r = 0.62 * Math.sqrt(1 - q * 0.6), x = 0.42 + Math.cos(a) * r * 1.25, z = Math.sin(a) * r * 1.02; if (x > 0.98 && Math.abs(z) < 0.5 && y < 1.3) continue; jumbai(b, [x, y - 0.03, z], [Math.cos(a) * 0.10 - 0.05, 0.13, Math.sin(a) * 0.10], 0.011, BULU, x > 0.9 ? [0.62, 0.42, 0.24] : [0.26, 0.19, 0.14]); }
      for (let i = 0; i < 26; i++) { const z = (i / 25 - 0.5) * 1.1; jumbai(b, [1.18 - z * z * 0.35, 1.32, z], [0.12, 0.13 + rnd(i) * 0.05, z * 0.08], 0.013, [0.42, 0.16, 0.05], [0.66, 0.36, 0.14]); } // brow
      for (const [x, y, z, r] of MATA_LABA) b.addSphere(x - 0.03, y, z, r * 1.12, r * 1.16, r * 1.16, [0.05, 0.035, 0.03], WOL, 18, 12);
    },
    // hinge at the waist, origin = joint
    labaPerut(b) {
      kulit(b, { c: [-0.85, 0.18, 0], S: [1.0, 0.72, 0.76], k: 0.3, segs: 72, rings: 50, mat: WOL, relief, otot: [[-0.25, 0.05, 0, 0.34, -0.85, 0.20, 0, 0.72], [-0.85, 0.20, 0, 0.72, -1.45, 0.14, 0, 0.36]],
        col: (x, y, z) => { const u = -x, a = Math.abs(z), chev = Math.abs(fr((u + a * 0.7) * 2.3) - 0.5) < 0.17 && a < 0.40 && y > 0.45, sisi = halus(0.52, 0.66, a) * halus(0.1, 0.4, y); return mul(chev ? KRIM : mix(BULU, KRIM, sisi * 0.6), 0.70 + 0.55 * noise(x * 15, y * 15, z * 15)); } });
      for (let i = 0; i < 260; i++) { const a = rnd(i, 6) * TAU, q = rnd(i, 7), c = Math.sqrt(1 - q * q); const d = [Math.cos(a) * c, q, Math.sin(a) * c], p = [-0.85 + d[0] * 0.86, 0.18 + d[1] * 0.69, d[2] * 0.70]; jumbai(b, p, [d[0] * 0.10 - 0.12, d[1] * 0.12 + 0.02, d[2] * 0.12], 0.010, BULU, i % 4 ? [0.28, 0.20, 0.15] : [0.62, 0.50, 0.36]); }
      for (const s of [-1, 1]) b.addTube([[-1.72, 0.10, s * 0.09], [-1.90, 0.06, s * 0.12]], [0.07, 0.02], HITAM, WOL, 8);
    },
    labaMata(b) { MATA_LABA.forEach(([x, y, z, r], i) => { b.addSphere(x, y, z, r, r, r, [0.010, 0.012, 0.016], OPAL, 28, 20); const s = Math.sign(z), k = i < 4; b.addSphere(x + r * 0.80, y + r * 0.42, z - s * r * 0.10 + r * 0.18, r * 0.20, r * 0.20, r * 0.20, [0.85, 0.9, 0.95], [0.2, 0, 0.9], 10, 8); if (k) b.addSphere(x + r * 0.82, y - r * 0.36, z - r * 0.26, r * 0.10, r * 0.10, r * 0.10, [0.6, 0.7, 0.8], [0.2, 0, 0.5], 8, 6); }); },
    /** Pantulan mata dalam gelap (gambar dengan glow). */
    labaKilau(b) { for (const [x, y, z, r] of MATA_LABA) { b.addSphere(x + r * 0.35, y, z, r * 0.86, r * 0.86, r * 0.86, [0.95, 0.10, 0.03], [1, 0, 1], 18, 12); b.addSphere(x + r * 0.70, y, z, r * 0.42, r * 0.42, r * 0.42, [1, 0.62, 0.20], [1, 0, 1], 14, 10); } },
    // unit leg pieces along +y, radius 1 at the thick end; ringed and hairy
    labaPaha: ruas(1.0, 0.86, 1), labaBetis: ruas(0.92, 0.62, 2), labaTapak: ruas(0.66, 0.30, 3),
  },
  /**
   * aksi 'diam' | 'jalan' | 'lompat' (u = 0..1 udara) | 'gepeng'; jarak = meter berjalan; siaga 0..1 = kaki depan terangkat; kilau 0..1 = mata menyala.
   */
  draw(draw, mesh, at, [X, Y, Z], ry, { aksi = 'diam', t = 0, jarak = 0, siaga = 0, kilau = 0, s = 1, rz = 0 } = {}) {
    const gepeng = aksi === 'gepeng', lompat = aksi === 'lompat', napas = gepeng ? 0 : Math.sin(t * 2.2) * 0.02, c = Math.cos(ry), q = Math.sin(ry), cr = Math.cos(rz), sr = Math.sin(rz), tinggi = gepeng ? -0.42 : -0.06 * siaga + napas;
    const W = ([x, y, z]) => { const x1 = x * cr - y * sr, y1 = x * sr + y * cr; return [X + (x1 * c + z * q) * s, Y + y1 * s, Z + (-x1 * q + z * c) * s]; };
    const S = gepeng ? [s * 1.12, s * 0.34, s * 1.18] : s, B = at(...W([0, tinggi + (gepeng ? 0.42 : 0), 0]), { ry, rz, s: S });
    draw(mesh.labaBadan, B); draw(mesh.labaMata, B); if (kilau > 0.01) draw(mesh.labaKilau, B, { glow: kilau });
    draw(mesh.labaPerut, at(...W([-0.42, (gepeng ? 0.3 : 0.98) + tinggi, 0]), { ry, rz: rz + (lompat ? 0.10 : 0.04) + napas, s: S }));
    PINGGUL.forEach((p, i) => { for (const sisi of [-1, 1]) {
      const [tx, tz] = TAPAK[i], fase = fr(jarak / 1.5 + ((i + (sisi > 0 ? 1 : 0)) % 2) * 0.5 + i * 0.07), jalan = aksi === 'jalan', st = fase < 0.6, k = st ? fase / 0.6 : (fase - 0.6) / 0.4;
      let f = [tx + (jalan ? (st ? 0.45 - 0.9 * k : -0.45 + 0.9 * k * k * (3 - 2 * k)) : 0), jalan && !st ? Math.sin(Math.PI * k) * 0.35 : 0, tz * sisi], h = 1.62 - (i === 1 || i === 2 ? 0.06 : 0);
      if (i === 0 && siaga) f = [2.35 - 0.35 * siaga, 1.75 * siaga + Math.sin(t * 5 + sisi) * 0.07 * siaga, sisi * (1.35 + 0.15 * siaga)], h += 0.75 * siaga;
      if (lompat) { f = i < 2 ? [tx + 0.55, 0.95 + i * -0.15, tz * sisi * 0.75] : [tx - 1.0, 0.10, tz * sisi * 0.62]; h = i < 2 ? 1.65 : 1.05; }
      if (gepeng) { f = [tx * 1.15 + rnd(i, sisi + 2) * 0.3, 0.03, tz * sisi * 1.2]; h = 0.42 + 0.2 * rnd(i, sisi + 5) + Math.max(0, Math.sin(t * 23 + i * 2)) * 0.05; }
      const a = [p[0], p[1] + tinggi, p[2] * sisi]; if (gepeng) a[1] = 0.25;
      const u = [a[0] + (f[0] - a[0]) * 0.42, Math.max(h, 0.1), a[2] + (f[2] - a[2]) * 0.42], v = [a[0] + (f[0] - a[0]) * 0.80, f[1] + (h - f[1]) * 0.42, a[2] + (f[2] - a[2]) * 0.82], R = [0.19, 0.17, 0.14, 0.15][i] * s;
      draw(mesh.labaPaha, batang(W(a), W(u), R)); draw(mesh.labaBetis, batang(W(u), W(v), R)); draw(mesh.labaTapak, batang(W(v), W(f), R));
    } });
  },
};
/** Matrix that stretches a unit piece (0..1 along y) from p to q. */
export function batang(p, q, r) {
  const d = q.map((v, i) => v - p[i]), L = Math.hypot(...d) || 1e-4, y = d.map((v) => v / L), a = Math.abs(y[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0];
  let x = [a[1] * y[2] - a[2] * y[1], a[2] * y[0] - a[0] * y[2], a[0] * y[1] - a[1] * y[0]]; const l = Math.hypot(...x); x = x.map((v) => v / l); const z = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
  return new Float32Array([x[0] * r, x[1] * r, x[2] * r, 0, d[0], d[1], d[2], 0, z[0] * r, z[1] * r, z[2] * r, 0, p[0], p[1], p[2], 1]);
}
function ruas(r0, r1, seed) {
  return (b) => {
    const n = 14, P = [], R = [], K = []; for (let i = 0; i <= n; i++) { const u = i / n; P.push([0, u, 0]); R.push((r0 + (r1 - r0) * u) * (1 + 0.16 * Math.sin(Math.PI * Math.min(1, u * 1.2))) * (i === n ? 0.8 : 1)); K.push(mul(fr(u * 1.5 + seed * 0.3) > 0.62 ? KRIM : BULU, 0.85 + rnd(i, seed) * 0.3)); }
    b.addTube(P, R, K, WOL, 12);
    for (let i = 0; i < 46; i++) { const u = rnd(i, seed), a = rnd(i, seed + 3) * TAU, r = r0 + (r1 - r0) * u; b.addTube([[Math.cos(a) * r * 0.9, u, Math.sin(a) * r * 0.9], [Math.cos(a) * (r + 0.75), clamp(u + 0.05, 0, 1.05), Math.sin(a) * (r + 0.75)]], [0.07, 0.008], [mul(BULU, 1.3), KRIM], WOL, 4); }
    if (seed === 3) for (const s of [-1, 1]) b.addTube([[0, 0.96, 0], [0.3, 1.0, s * 0.35]], [0.12, 0.01], HITAM, WOL, 5);
  };
}
