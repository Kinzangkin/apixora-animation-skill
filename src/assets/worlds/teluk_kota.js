// Teluk Kota: kota pelabuhan kecil di kaki gunung kembar, panggung untuk monster raksasa.
// Skala paksa: dermaga depan (z > 0.4) seukuran manusia; pelabuhan, kota, dan gunung (z < -4) miniatur sekitar 1:10.
// laut = 1 menukar latar dengan laut lepas malam hari, tempat Raja Laut muncul.
import { mat4 } from '../../engine/math.js';
import { C, METAL, PAINT, W, mix, mul, rnd } from '../props/parts.js';
import { kepul, noise } from '../props/laut_kit.js';
import { menara } from '../props/kota_kit.js';
import { GORGARA_MESHES, drawGorgara, arahMulut, titikGorgara } from '../props/gorgara_kit.js';
import { RAJA_LAUT_MESHES, drawRajaLaut, titikRajaLaut } from '../props/raja_laut_kit.js';
import { TINGKAT, batangSinar, belahan, bibir, buih, derekPelabuhan, dermagaKecil, ease, kapalIkan, mercusuar, petakOmbak, PILIN_L, pilin, sepanjang, tambatan, tinggiGunung } from '../props/teluk_kit.js';

const AIR = -0.55, PELAT = 0.02, GX = 3.0, GZ = -31, L = 10, SINAR = [0.30, 0.72, 1.0], PUTIH = [0.80, 0.94, 1.0], BARA = [1.0, 0.45, 0.12];
const POSE = ['tegak', 'patah', 'langkah', 'badan', 'toleh', 'tunduk', 'mulut', 'lidah', 'mata', 'marah', 'sirip', 'nyala', 'perut', 'baja', 'getar', 'panas'];
const mod = (v, m) => ((v % m) + m) % m, fr = (v) => mod(v, 1), lerp = (a, b, t) => a + (b - a) * t, lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const num = (v, d) => (typeof v === 'number' ? v : d);

/** Letak, arah, dan pose Gorgara. Saat `laser` atau `kapal` jalan, kepala otomatis mengikuti, kecuali posenya diisi sendiri. */
function gorgara(p, t) {
  const s = num(p.skala, 0.48), x = num(p.posX, -1.3), z = num(p.posZ, -11), wade = num(p.dalam, 1.5), las = num(p.laser, 0), k = p.kapal, eat = typeof k === 'number' && k > 0 && k < 1;
  const target = sasaran(p), aim = Math.atan2(target[0] - x, target[2] - z);
  const ry = num(p.hadap, las > 0.001 ? aim : 0.35), pose = {};
  for (const n of POSE) if (p[n] !== undefined) pose[n] = p[n];
  if (las > 0.001) { pose.mulut ??= Math.max(0.85, las); pose.nyala ??= 1; pose.marah ??= 0.6; pose.getar ??= 0.25 * las; }
  if (eat) { pose.tunduk ??= 0.95 * ease(0, 0.2, k) * (1 - ease(0.34, 0.6, k)) - 0.55 * ease(0.45, 0.62, k) * (1 - ease(0.86, 1, k)); pose.mulut ??= Math.max(ease(0.05, 0.24, k) * (1 - 0.62 * ease(0.26, 0.34, k)), ease(0.56, 0.64, k)) * (1 - ease(0.72, 0.78, k)) + 0.22 * ease(0.80, 0.84, k) * (1 - ease(0.86, 0.90, k)); }
  const base = xf(x, AIR - wade * s + Math.sin(t * 1.1) * 0.03 * s, z, ry, s);
  if (las > 0.001 && pose.tunduk === undefined) { // kepala mendongak sampai moncongnya tepat searah sinar
    let a = -1, b = 0.3;
    for (let i = 0; i < 9; i++) { pose.tunduk = (a + b) / 2; const o = titikGorgara(base, pose, t, 'tenggorok'), d = arahMulut(base, pose, t); if (d[1] / Math.hypot(d[0], d[2]) > (target[1] - o[1]) / Math.hypot(target[0] - o[0], target[2] - o[2])) a = pose.tunduk; else b = pose.tunduk; }
  }
  return { base, pose, s, x, z, ry };
}
const xf = (x, y, z, ry, s, rx = 0, rz = 0) => mat4.multiply(mat4.trs(x, y, z, ry, 1, 1, 1), mat4.multiply(rot(rx, rz), mat4.trs(0, 0, 0, 0, s, s, s)));
const rot = (rx, rz) => { const a = Math.cos(rx), b = Math.sin(rx), c = Math.cos(rz), d = Math.sin(rz); return new Float32Array([c, d * a, d * b, 0, -d, c * a, c * b, 0, 0, -b, a, 0, 0, 0, 0, 1]); };
/** Titik kena sinar: menyapu dari kaki ke puncak celah gunung. */
const sasaran = (p) => { const u = num(p.sapu, 1), z = lerp(4.4, 0.2, u); return [GX + 0.2, Math.max(0.4, tinggiGunung(0.2, z)) - 0.15, GZ + z + 0.2]; };
const denyut = (t) => 0.86 + 0.14 * Math.sin(t * 31) * Math.sin(t * 17.3);

const MENARA = [ // x, z, tinggi, lebar, gaya
  [-3.4, -17.2, 11, 5, 'kaca'], [-5.2, -16.4, 17, 5, 'pita'], [-6.9, -17.4, 24, 6, 'kaca'], [-8.8, -16.6, 15, 5, 'beton'], [-4.4, -19.6, 21, 6, 'beton'], [-6.2, -20.4, 32, 6, 'kaca'], [-8.2, -20.6, 27, 6, 'pita'], [-10.6, -18.8, 20, 6, 'kaca'],
  [-2.6, -20.4, 14, 5, 'pita'], [-10.2, -22.6, 34, 7, 'kaca'], [-12.8, -20.6, 25, 6, 'beton'], [-4.6, -23.4, 26, 6, 'kaca'], [-7.4, -24.6, 38, 7, 'pita'], [-13.4, -16.8, 13, 5, 'pita'], [-15.4, -19.4, 18, 6, 'kaca'],
];
const RUMAH = Array.from({ length: 34 }, (_, i) => { const a = i / 33; return i < 20 ? [-14.5 + a * 24 + rnd(i) * 0.5, -14.55 - rnd(i, 2) * 0.9, i] : [3.2 + (i - 20) * 0.72 + rnd(i) * 0.3, -16.2 - rnd(i, 2) * 2.6, i]; }).filter(([x]) => Math.abs(x - 0.1) > 0.7);
const WALLS = [[0.70, 0.62, 0.48], [0.72, 0.70, 0.66], [0.62, 0.36, 0.24], [0.42, 0.56, 0.60], [0.68, 0.52, 0.30]], ROOFS = [[0.46, 0.13, 0.07], [0.36, 0.11, 0.07], [0.16, 0.26, 0.33], [0.42, 0.22, 0.10]];
const POHON = Array.from({ length: 46 }, (_, i) => [-16 + rnd(i, 4) * 29, -15.6 - rnd(i, 5) * 9, 0.16 + rnd(i, 6) * 0.13, i]).filter(([x, z]) => !MENARA.some(([a, c]) => Math.hypot(a - x, c - z) < 0.9) && !(Math.abs(x - GX) < 7 && z < -23));
const RUNTUH = Array.from({ length: 34 }, (_, i) => ({ v: rnd(i, 1), z: 3.6 - rnd(i, 2) * 5.5, dx: (rnd(i, 3) - 0.5) * 5.5, dz: 1.5 + rnd(i, 4) * 4.5, on: 0.10 + rnd(i, 5) * 0.45, r: 0.16 + rnd(i, 6) * 0.42 }));

export default {
  id: 'teluk_kota',
  title: 'Teluk Kota',
  desc: 'teluk berkota pelabuhan mini di kaki gunung kembar untuk adegan monster raksasa: Gorgara, kapal ikan yang dimakan, sinar laser, gunung terbelah; laut 1 = laut lepas malam tempat Raja Laut muncul',
  safeZone: { xMin: -3, xMax: 3, zMin: 1.4, zMax: 4.2 },
  sceneProps: [...POSE, 'monster', 'skala', 'posX', 'posZ', 'hadap', 'dalam', 'kapal', 'laser', 'sapu', 'belah', 'bara', 'asap', 'ombak', 'laut', 'raja', 'rajaX', 'rajaZ', 'rajaSkala', 'rajaMata', 'rajaMulut', 'rajaToleh', 'dermaga'],
  getLamps(t, p) {
    const G = gorgara(p, t), las = num(p.laser, 0), out = [];
    if (num(p.monster, 1) > 0.5) {
      if (las > 0.01) { out.push([...titikGorgara(G.base, G.pose, t, 'mulut'), 2.4 * las * denyut(t)], [...sasaran(p).map((v, i) => v + [0, 0.6, 2.2][i]), 3.2 * las * denyut(t)]); }
      const ny = num(G.pose.nyala, 0), pr = num(G.pose.perut, 0);
      if (ny > 0.05) out.push([...titikGorgara(G.base, G.pose, t, 'punggung'), 1.1 * ny * denyut(t)]);
      if (pr > 0.05) { const q = titikGorgara(G.base, G.pose, t, 'perut'); out.push([q[0] + Math.sin(G.ry) * 0.8, q[1], q[2] + Math.cos(G.ry) * 0.8, 1.2 * pr * denyut(t)]); }
    }
    if (num(p.raja, 0) > 0 || num(p.laut, 0) > 0.5) { const m = titikRajaLaut(raja(p, t).base, raja(p, t).pose, t, 'mata'); out.push([m[0], m[1], m[2] + 1.6, 0.9 * num(p.rajaMata, 1)]); }
    if (!out.length) out.push([-2.2, 2.6, 1.6, 0.8]);
    return out;
  },

  build() {}, // dua set yang bertukar: semua digambar di animate()

  meshes: {
    ...GORGARA_MESHES, ...RAJA_LAUT_MESHES,
    // dermaga depan seukuran manusia
    dermaga(b, place) {
      b.addBox(0, -1.44, 5.6, 26, 3, 10.4, [0.33, 0.32, 0.30], [0.94, 0, 0, 'beton']);
      b.addBevelBox(0, 0.10, 0.62, 26, 0.20, 0.46, [0.46, 0.44, 0.40], [0.9, 0, 0, 'beton'], 0.04);
      for (let i = 0; i < 26; i++) b.addBox(-13 + i, 0.105, 0.62, 0.5, 0.196, 0.47, i % 2 ? [0.66, 0.44, 0.06] : [0.10, 0.10, 0.11], [0.8, 0, 0, 'plester']);
      for (const x of [-2.35, 2.45, -6.4, 6.6]) b.at([x, 0.06, 1.25], {}, () => tambatan(b));
      for (const x of [-3.6, 0, 3.7]) for (let j = 0; j < 2; j++) b.at([x, -0.35 - j * 0.42, 0.34], { rx: Math.PI / 2 }, () => b.addLathe(0, 0, [[0.14, -0.1, C.iron], [0.31, -0.1, C.iron], [0.34, 0, C.iron], [0.31, 0.1, C.iron], [0.14, 0.1, C.iron]], 20, [0.95, 0, 0]));
      place(b, 'peti', [-3.5, 2.1], { ry: 0.2 }); place(b, 'peti', [-3.2, 1.35], { ry: -0.3, s: 0.8 }); place(b, 'tong', [3.35, 1.7], {}); place(b, 'tong', [3.85, 1.95], {});
      place(b, 'lampu_jalan', [-4.4, 1.5], {});
    },
    kota(b, place) {
      // daratan di sekeliling teluk: garis pantai bergelombang
      const pantai = (x) => -14.0 + Math.sin(x * 0.5) * 0.35 + Math.max(0, x - 3) * -0.22 + Math.max(0, -x - 11) * 0.9, step = 0.6;
      for (let i = 0; i < 120; i++) { const x0 = -36 + i * step, x1 = x0 + step, a = pantai(x0), c = pantai(x1), rows = [0, 0.35, 1.2, 4, 9, 16, 34];
        for (let j = 0; j < 6; j++) { const y = (r, x) => (r === 0 ? AIR - 0.25 : r === 0.35 ? PELAT - 0.10 : PELAT + Math.max(0, r - 9) * 0.05 * (0.4 + noise(x * 0.3, r * 0.3))), P = (x, z, r) => [x, y(r, x), z - r], urban = x0 < -1.8 && x0 > -18;
          const col = j === 0 ? [0.40, 0.35, 0.26] : j === 1 ? (urban ? [0.42, 0.41, 0.38] : [0.52, 0.45, 0.30]) : mul(urban && j < 5 ? [0.24, 0.25, 0.24] : mix([0.08, 0.20, 0.06], [0.15, 0.29, 0.09], noise(x0, j * 3)), 0.8 + rnd(i, j) * 0.3), m = [0.95, 0, 0, j === 1 && !urban ? 'tanah' : urban ? 'beton' : 'rumput'], f = [x0, -30, a];
          b.addTri(P(x0, a, rows[j]), P(x1, c, rows[j]), P(x1, c, rows[j + 1]), col, m, f); b.addTri(P(x0, a, rows[j]), P(x1, c, rows[j + 1]), P(x0, a, rows[j + 1]), col, m, f); } }
      const cols = [[0.55, 0.58, 0.62], [0.62, 0.50, 0.38], [0.70, 0.68, 0.62], [0.36, 0.45, 0.52]];
      MENARA.forEach(([x, z, h, w, style], i) => b.at([x, PELAT, z], { s: 0.17, ry: (rnd(i) - 0.5) * 0.3 }, () => menara(b, { w, d: w, h, style, seed: i + 1, floor: 1.9, lit: 0.45, col: cols[i % 4], mahkota: i % 3 ? 'datar' : 'antena' })));
      for (const [x, z, i] of RUMAH) place(b, i % 4 === 3 ? 'rumah_kota' : 'rumah_atap', [x, PELAT, z], { s: 0.20 + rnd(i, 7) * 0.06, ry: (rnd(i, 8) - 0.5) * 0.5, wall: WALLS[i % 5], ...(i % 4 === 3 ? {} : { roof: ROOFS[(i * 3) % 4] }) });
      for (const [x, z, s, i] of POHON) { const g = mix([0.05, 0.17, 0.05], [0.12, 0.28, 0.07], rnd(i, 9)); b.addCylinder(x, PELAT + s * 0.5, z, s * 0.16, s, 'y', [0.2, 0.12, 0.07], W, 6); b.addRock(x, PELAT + s * 1.7, z, s * 1.05, s * 1.15, s * 1.05, g, i, 9, 7); }
      // pelabuhan
      b.at([-1.9, -0.18, -14.2], { ry: Math.PI }, () => b.at([0, 0, 0], { ry: Math.PI }, () => dermagaKecil(b, { L: 3.4, w: 0.7 })));
      b.at([-4.6, -0.18, -14.2], {}, () => dermagaKecil(b, { L: 2.6, w: 0.6 }));
      b.addBevelBox(-7.4, -0.16, -13.1, 4.0, 0.7, 2.6, [0.38, 0.37, 0.35], [0.94, 0, 0, 'beton'], 0.05);
      b.at([-6.5, 0.19, -12.7], { ry: 0.2, s: 0.62 }, () => derekPelabuhan(b)); b.at([-8.2, 0.19, -12.9], { ry: -0.1, s: 0.56 }, () => derekPelabuhan(b, { col: [0.08, 0.34, 0.42] }));
      for (let i = 0; i < 16; i++) b.addBevelBox(-8.9 + (i % 6) * 0.52, 0.29 + Math.floor(i / 6) * 0.2, -13.75 + (i % 2) * 0.03, 0.46, 0.19, 0.22, [[0.60, 0.14, 0.06], [0.06, 0.30, 0.42], [0.66, 0.44, 0.07], [0.16, 0.36, 0.18]][(i * 5 + 2) % 4], PAINT, 0.012);
      // tanjung dan mercusuar di kanan
      b.surface('batu', () => { for (let i = 0; i < 26; i++) { const u = i / 25; b.addRock(5.8 - u * 2.6 + (rnd(i) - 0.5) * 0.7, AIR + 0.16, -15.4 + u * 3.6 + (rnd(i, 2) - 0.5) * 0.7, 0.55, 0.45 + rnd(i, 3) * 0.2, 0.5, [0.25, 0.23, 0.20], i + 1, 10, 7); } });
      b.at([3.1, -0.10, -11.7], { s: 0.52 }, () => mercusuar(b));
    },
    bukit(b) { // punggungan jauh
      for (const [z, h, col, s] of [[-40, 7.5, [0.12, 0.23, 0.13], 1], [-52, 12, [0.16, 0.25, 0.22], 2]]) for (let i = 0; i < 90; i++) { const X = (k) => -48 + k * 1.07, H = (x) => h * (0.35 + 0.75 * noise(x * 0.09 + s * 9, s) + 0.2 * noise(x * 0.4, s)), n = 5, x0 = X(i), x1 = X(i + 1);
        for (let j = 0; j < n; j++) { const P = (x, f) => [x, H(x) * f - 0.5, z + (1 - f) * 7 + noise(x * 0.6, f * 5) * 1.2], c = mul(col, 0.8 + rnd(i, j) * 0.25 + j * 0.06); b.addTri(P(x0, j / n), P(x1, j / n), P(x1, (j + 1) / n), c, [0.95, 0, 0, 'rumput'], [x0, 0, z - 30]); b.addTri(P(x0, j / n), P(x1, (j + 1) / n), P(x0, (j + 1) / n), c, [0.95, 0, 0, 'rumput'], [x0, 0, z - 30]); } }
    },
    kiri: (b) => belahan(b, -1), kanan: (b) => belahan(b, 1), bibirKiri: (b) => bibir(b, -1), bibirKanan: (b) => bibir(b, 1),
    lautan: (b) => b.addBox(0, AIR - 1.05, -40, 220, 1, 120, [0.012, 0.07, 0.10], [0.08, 0.5, 0]),
    ...Object.fromEntries(TINGKAT.map((A, i) => [`ombak${i}`, petakOmbak(A, L, 56)])), buih,
    kapalA: (b) => kapalIkan(b), kapalB: (b) => kapalIkan(b, { hull: [0.55, 0.11, 0.05], trim: [0.08, 0.30, 0.42] }), kapalC: (b) => kapalIkan(b, { hull: [0.10, 0.34, 0.24], trim: [0.72, 0.46, 0.08] }),
    papan: (b) => b.addBox(0, 0, 0, 0.5, 0.05, 0.12, [0.40, 0.25, 0.13], W), besi: (b) => b.addBevelBox(0, 0, 0, 0.28, 0.20, 0.05, [0.70, 0.68, 0.62], PAINT, 0.01),
    batu0: (b) => b.addRock(0, 0, 0, 1, 0.85, 0.95, [0.24, 0.19, 0.16], 3, 11, 8), batu1: (b) => b.addRock(0, 0, 0, 0.9, 1, 1, [0.30, 0.25, 0.20], 7, 11, 8),
    pijar: (b) => b.addSphere(0, 0, 0, 1, 1, 1, [1, 0.5, 0.14], [0.5, 0, 3], 8, 6), cipratan: (b) => b.addSphere(0, 0, 0, 1, 1, 1, [0.72, 0.84, 0.88], [0.3, 0, 0.25], 8, 6),
    debu0: kepul(1), debu1: kepul(2), debu2: kepul(3),
    inti: batangSinar(PUTIH), pilin: pilin([0.45, 0.82, 1]),
    karang(b) { b.surface('batu', () => { for (const [x, z, r, h] of [[-7.5, -17, 1.8, 2.6], [-9.2, -19, 2.4, 4.0], [9.5, -24, 2.6, 3.6], [7.6, -21, 1.2, 1.5]]) b.addRock(x, AIR + h * 0.2, z, r, h, r * 0.9, [0.11, 0.115, 0.13], Math.round(x + 20)); }); },
  },

  animate({ draw, mesh, life, t, p, at, shadow }) {
    const id = mat4.identity(), lepas = num(p.laut, 0) > 0.5, G = gorgara(p, t), las = num(p.laser, 0), belah = num(p.belah, 0), om = num(p.ombak, 0.12);
    if (num(p.dermaga, 1) > 0.5) draw(mesh.dermaga, id);
    laut({ draw, mesh, t, at, om });
    if (lepas) draw(mesh.karang, id);
    else {
      draw(mesh.kota, id); draw(mesh.bukit, id);
      gunung({ draw, mesh, life, t, p, at, belah, las });
      for (const [m, x, z, ry, s] of [['kapalB', -2.7, -12.4, 1.5, 0.36], ['kapalC', -5.4, -12.7, 1.7, 0.33], ['kapalA', -3.7, -12.5, 1.4, 0.3], ['kapalC', 4.6, -9.6, 2.7, 0.34]]) draw(mesh[m], xf(x, AIR + 0.05 + Math.sin(t * 1.2 + x) * 0.03, z, ry, s, Math.sin(t * 1.1 + x) * 0.05, 0));
      life.halo(draw, 3.1, 2.06, -11.7, 0.5, 0.5, [1, 0.8, 0.45]);
    }
    if (num(p.monster, 1) > 0.5) {
      drawGorgara({ draw, mesh, life, shadow }, G.base, G.pose, t);
      const r = 1.55 * G.s; // buih di garis air
      for (let i = 0; i < 9; i++) { const a = i * 0.698 + 0.3, w = 1 + 0.12 * Math.sin(t * 1.7 + i * 2); draw(mesh.buih, at(G.x + Math.cos(a) * r * 1.15 * w, AIR + 0.03 + om * 0.2, G.z + Math.sin(a) * r * w, { ry: a * 3, s: [G.s * 0.62, G.s * 0.9, G.s * 0.5] })); }
      if (typeof p.kapal === 'number' && p.kapal < 1) kapal({ draw, mesh, life, t, p, at }, G);
      if (las > 0.005 && !shadow) sinar({ draw, mesh, life, t, p, at }, G, las);
      if (num(p.nyala, 0) > 0.02) { const n = num(p.nyala, 0), b = titikGorgara(G.base, G.pose, t, 'punggung'); for (let i = 0; i < 26 * n; i++) { const u = fr(t * (0.5 + rnd(i) * 0.5) + rnd(i, 3)); life.halo(draw, b[0] + (rnd(i, 4) - 0.5) * 3.4 * G.s, b[1] + (u * 5 - 1.5) * G.s, b[2] + (rnd(i, 5) - 0.5) * 2.4 * G.s, 0.05 * G.s * (1 + rnd(i, 6)), 1.4 * n * (1 - u), PUTIH); } }
      if (num(p.panas, 0) > 0.05) { const q = titikGorgara(G.base, G.pose, t, 'punggung'); life.smoke(draw, t, q, { k: 3.2 * G.s * p.panas, rise: 5 * G.s, n: 10 }); }
    }
    if (num(p.raja, 0) > 0 || lepas) rajaLaut({ draw, mesh, life, t, p, at, shadow }, om);
    if (!shadow && !lepas && las < 0.01 && belah < 0.01 && num(p.nyala, 0) < 0.05) life.birds(draw, t, { count: 6, y: 5.5, z: -12, size: 0.8, color: [0.5, 0.52, 0.55] });
  },

  lighting: {
    tm_siang: { base: 'vibrant_day', lampColor: [1.0, 0.72, 0.4], sunDir: [-0.45, 0.72, 0.55], emissive: 0.12, fogColor: [0.62, 0.79, 0.90], fogDensity: 0.013, skyTop: [0.07, 0.34, 0.78], skyHorizon: [0.62, 0.83, 0.94], sunScreen: [0.2, 0.92], luma: [55, 205] },
    tm_laser: { base: 'storm_night', lampColor: [0.42, 0.76, 1.0], lampGlow: 2.6, stars: 0, emissive: 1.0, sunDir: [-0.5, 0.62, 0.55], sunColor: [0.30, 0.36, 0.52], skyColor: [0.13, 0.18, 0.30], groundColor: [0.05, 0.05, 0.08], fogColor: [0.075, 0.10, 0.17], fogDensity: 0.012, skyTop: [0.020, 0.030, 0.070], skyHorizon: [0.16, 0.17, 0.26], exposure: 1.15, luma: [8, 150] },
    tm_senja: { base: 'golden_hour', lampColor: [1.0, 0.66, 0.34], sunDir: [-0.55, 0.42, 0.62], sunColor: [1.75, 1.05, 0.56], emissive: 0.4, fogColor: [0.92, 0.58, 0.42], fogDensity: 0.011, skyTop: [0.14, 0.26, 0.56], skyHorizon: [1.0, 0.56, 0.30], luma: [45, 205] },
    tm_malam: { base: 'coastal_night', lampColor: [0.45, 0.85, 0.95], lampGlow: 1.8, sunDir: [0.35, 0.62, -0.55], sunColor: [0.42, 0.54, 0.86], skyColor: [0.09, 0.14, 0.27], fogColor: [0.035, 0.06, 0.12], fogDensity: 0.012, skyTop: [0.006, 0.012, 0.045], skyHorizon: [0.05, 0.09, 0.20], moonDisc: [0.24, 0.80, 1], exposure: 1.25, luma: [7, 135] },
  },

  shots: {
    tm_wide: { desc: 'jauh; pembuka: teluk, kota pelabuhan, mercusuar, dan gunung kembar di siang hari', showCharacter: false, sceneProps: { monster: 0, dermaga: 0 }, camera: { from: [-0.6, 5.2, 2.5], to: [-0.4, 3.9, 0.2], lookFrom: [-0.2, 1.4, -20], lookTo: [0.2, 1.8, -20], lensMm: 26, aperture: 0 } },
    tm_lapar: { desc: 'jauh; Gorgara berjalan di air pelabuhan mencari makan, kota setinggi pinggangnya', showCharacter: false, sceneProps: { dermaga: 0, langkah: { from: 0, to: 1.5 }, posX: { from: -2.4, to: -0.9 }, posZ: { from: -12, to: -10 }, hadap: 0.45, toleh: { from: -0.4, to: 0.35 }, tunduk: 0.25, ombak: 0.18 }, camera: { from: [0.5, 1.2, -0.6], to: [0.2, 1.0, -1.4], lookFrom: [-0.9, 1.75, -11], lookTo: [-0.7, 1.75, -11], lensMm: 30, aperture: 0 } },
    tm_kapal: { desc: 'sedang; satu kapal ikan utuh digigit, diangkat, dan ditelan (kapal 0>1)', showCharacter: false, sceneProps: { dermaga: 0, posX: -0.9, posZ: -9.6, hadap: 0.5, kapal: { from: 0.02, to: 0.999, start: 0.04, end: 0.92, ease: 'linear' }, ombak: 0.18 }, camera: { from: [1.0, 0.9, -1.8], to: [0.7, 1.1, -2.4], lookFrom: [-0.3, 1.5, -9], lookTo: [-0.4, 2.1, -9], lensMm: 32, aperture: 0 } },
    tm_isi: { desc: 'jauh rendah; energi menumpuk: sirip menyala biru, badan bergetar, langit gelap', showCharacter: false, lighting: 'tm_laser', sceneProps: { dermaga: 0, posX: -0.4, posZ: -9.2, hadap: 0.6, nyala: { from: 0.1, to: 1 }, perut: { from: 0.2, to: 1 }, getar: { from: 0.1, to: 0.8 }, marah: 0.2, tunduk: 0.2, ombak: 0.3 }, camera: { from: [0.9, -0.1, -2.2], to: [0.7, -0.15, -3.0], lookFrom: [-0.3, 1.9, -9], lookTo: [-0.3, 2.2, -9], lensMm: 30, aperture: 0 } },
    tm_perut: { desc: 'dekat; perut menyala dan bergetar', showCharacter: false, lighting: 'tm_laser', sceneProps: { dermaga: 0, posX: 0, posZ: -9, hadap: 0.25, nyala: 1, perut: { from: 0.4, to: 1 }, getar: 0.9, ombak: 0.3 }, camera: { from: [0.7, 0.7, -4.9], to: [0.5, 0.9, -5.5], lookFrom: [0, 1.0, -9], lookTo: [0, 1.05, -9], lensMm: 40, aperture: 0 } },
    tm_laser_samping: { desc: 'sedang; dari samping depan, laser menyembur dari mulut melewati kamera', showCharacter: false, lighting: 'tm_laser', sceneProps: { dermaga: 0, posX: -1.6, posZ: -11, laser: { from: 0, to: 1, start: 0.12, end: 0.22 }, ombak: 0.35, sapu: 0.6 }, camera: { from: [4.6, 1.7, -14.2], to: [4.2, 1.6, -14.8], lookFrom: [-0.7, 3.3, -12.5], lookTo: [-0.7, 3.35, -12.8], lensMm: 29, aperture: 0 } },
    tm_laser_belakang: { desc: 'jauh; dari balik punggung Gorgara, laser menyapu naik gunung', showCharacter: false, lighting: 'tm_laser', sceneProps: { dermaga: 0, posX: -1.5, posZ: -10, laser: { from: 0, to: 1, start: 0.04, end: 0.14 }, sapu: { from: 0, to: 1, start: 0.15, end: 0.95 }, ombak: 0.35 }, camera: { from: [-2.3, 2.6, -1.4], to: [-2.0, 2.8, -2.2], lookFrom: [0.5, 3.3, -20], lookTo: [0.7, 3.6, -20], lensMm: 29, aperture: 0 } },
    tm_belah: { desc: 'jauh; gunung terbelah dua: bibir meleleh, batu runtuh, debu (belah 0>1)', showCharacter: false, lighting: 'tm_laser', sceneProps: { dermaga: 0, monster: 0, belah: { from: 0, to: 1, start: 0.06, end: 0.95 }, ombak: 0.3 }, camera: { from: [1.2, 2.2, -9.5], to: [1.6, 2.6, -8.0], lookFrom: [3.0, 5.2, -31], lookTo: [3.0, 4.9, -31], lensMm: 30, aperture: 0 } },
    tm_sisa: { desc: 'jauh; sesudahnya: gunung terbelah berasap, Gorgara menatap hasilnya', showCharacter: false, lighting: 'tm_senja', sceneProps: { dermaga: 0, belah: 1, asap: 1, posX: -1.6, posZ: -10.5, hadap: 2.7, tunduk: 0.15 }, camera: { from: [-0.4, 2.0, -0.8], to: [-0.2, 2.3, 0.2], lookFrom: [0.6, 2.9, -20], lookTo: [0.6, 3.0, -20], lensMm: 29, aperture: 0 } },
    tm_menoleh: { desc: 'sedang; Gorgara berbalik lalu menatap lurus ke kamera', showCharacter: false, lighting: 'tm_senja', sceneProps: { dermaga: 0, belah: 1, asap: 0.8, posX: -0.2, posZ: -9.4, hadap: { from: 1.9, to: 0.12, start: 0.05, end: 0.7 }, toleh: { from: -0.6, to: 0, start: 0.1, end: 0.6 }, tunduk: 0.3, marah: 0.35 }, camera: { from: [0.3, 0.7, -2.4], to: [0.2, 0.8, -3.2], lookFrom: [-0.1, 1.9, -9], lookTo: [-0.1, 2.2, -9], lensMm: 31, aperture: 0 } },
    tm_mulut: { desc: 'dekat; kepala raksasa mendekat, mulut terbuka lebar', showCharacter: false, lighting: 'tm_senja', sceneProps: { belah: 1, asap: 0.6, skala: 0.9, posX: 0, posZ: { from: -6.8, to: -5.4 }, dalam: 5.6, hadap: 0.06, mulut: { from: 0, to: 1, start: 0.3, end: 0.85 }, marah: { from: 0.4, to: 0.1 } }, camera: { from: [0.2, 1.6, 4.6], to: [0.1, 1.7, 3.8], lookFrom: [0, 2.2, -4], lookTo: [0, 2.3, -4], lensMm: 32, aperture: 0 } },
    tm_jilat: { desc: 'sedang; Gorgara menjilat ilmuwan di dermaga', character: 'insinyur', heroPosition: [0.55, 0.056, 1.9], mood: 'surprised', lighting: 'tm_senja', sceneProps: { belah: 1, asap: 0.4, bara: 0.35, skala: 0.75, tunduk: -0.12, posX: -2.25, posZ: -0.9, dalam: 5.05, hadap: 0.75, mulut: { from: 0.15, to: 0.6, start: 0.2, end: 0.4 }, lidah: { from: 0, to: 0.62, start: 0.35, end: 0.55 } }, camera: { from: [0.2, 1.45, 7.2], to: [0.15, 1.45, 6.8], lookFrom: [-0.15, 1.3, 1], lookTo: [-0.15, 1.3, 1], lensMm: 42, aperture: 0.03 } },
    tm_teman: { desc: 'sedang; senja, ilmuwan mengelus Gorgara yang jinak dan memberi nama', character: 'insinyur', heroPosition: [0.72, 0.056, 2.2], mood: 'happy', characterProps: { look: -0.6 }, lighting: 'tm_senja', sceneProps: { belah: 1, asap: 0.25, bara: 0.15, skala: 0.75, posX: -2.05, posZ: -1.5, dalam: 5.6, hadap: 0.5, mata: 0.75, mulut: 0.12, tunduk: 0.1 }, camera: { from: [0.1, 1.5, 7.6], to: [0.05, 1.5, 7.0], lookFrom: [-0.15, 1.4, 1], lookTo: [-0.15, 1.4, 1], lensMm: 41, aperture: 0.03 } },
    tm_ilmuwan: { desc: 'dekat; wajah ilmuwan di dermaga, teluk di belakang', character: 'insinyur', heroPosition: [0.1, 0.056, 2.4], mood: 'talking', lighting: 'tm_senja', sceneProps: { belah: 1, asap: 0.4, bara: 0.4, posX: -1.9, posZ: -9 }, camera: { from: [-0.1, 1.5, 6.0], to: [0, 1.48, 5.6], lookFrom: [0.05, 1.3, 2.4], lookTo: [0.05, 1.3, 2.4], lensMm: 55, aperture: 0.1 } },
    tm_malam_laut: { desc: 'jauh; laut lepas malam di bawah bulan, ombak membesar, sesuatu bergerak di bawah air', showCharacter: false, lighting: 'tm_malam', sceneProps: { laut: 1, dermaga: 0, monster: 0, raja: 0, rajaMata: 0, ombak: { from: 0.12, to: 0.75 } }, camera: { from: [-0.4, 1.9, 1.0], to: [-0.2, 1.5, -0.8], lookFrom: [0, 1.6, -20], lookTo: [0, 1.3, -20], lensMm: 28, aperture: 0 } },
    tm_mata: { desc: 'sedang; sepasang mata menyala tepat di permukaan air', showCharacter: false, lighting: 'tm_malam', sceneProps: { laut: 1, dermaga: 0, monster: 0, raja: { from: 0, to: 0.08 }, rajaMata: { from: 0, to: 1, start: 0.1, end: 0.5 }, rajaZ: -15, ombak: 0.55 }, camera: { from: [0.8, 0.5, -3.0], to: [0.4, 0.4, -4.6], lookFrom: [0, 0.6, -15], lookTo: [0, 0.5, -15], lensMm: 36, aperture: 0 } },
    tm_raja: { desc: 'jauh; Raja Laut naik dari laut, air tumpah dari tubuhnya', showCharacter: false, lighting: 'tm_malam', sceneProps: { laut: 1, dermaga: 0, monster: 0, raja: { from: 0.05, to: 1, start: 0.05, end: 0.9 }, rajaMulut: { from: 0, to: 0.8, start: 0.75, end: 0.95 }, ombak: { from: 0.6, to: 1 } }, camera: { from: [0.5, 0.4, -2.4], to: [0.3, 0.9, -1.2], lookFrom: [0, 2.8, -20], lookTo: [0, 5.6, -20], lensMm: 27, aperture: 0 } },
    tm_raja_kecil: { desc: 'jauh; dari belakang Gorgara yang tampak kecil di hadapan Raja Laut', showCharacter: false, lighting: 'tm_malam', sceneProps: { laut: 1, dermaga: 0, skala: 0.34, posX: -1.25, posZ: -9.5, hadap: 3.0, tunduk: -0.5, raja: 1, rajaMulut: 0.25, ombak: 0.6, nyala: 0.45 }, camera: { from: [0.8, 0.5, -3.4], to: [0.5, 0.7, -2.4], lookFrom: [-0.1, 4.3, -20], lookTo: [-0.1, 4.6, -20], lensMm: 27, aperture: 0 } },
    tm_ilmuwan_malam: { desc: 'sedang; dari belakang ilmuwan di dermaga, Raja Laut menjulang di laut', character: 'insinyur', heroPosition: [0.35, 0.056, 2.4], characterProps: { facing: 'back' }, lighting: 'tm_malam', sceneProps: { laut: 1, monster: 0, raja: { from: 0.4, to: 1 }, rajaSkala: 1.05, ombak: 0.8 }, camera: { from: [0.7, 1.7, 7.0], to: [0.5, 1.6, 6.4], lookFrom: [0, 2.6, -6], lookTo: [0, 3.2, -6], lensMm: 30, aperture: 0.03 } },
  },
};

function laut({ draw, mesh, t, at, om }) {
  draw(mesh.lautan, mat4.identity());
  const h = (0.10 + om * 0.72) * (1 + 0.08 * Math.sin(t * 0.9)), i = TINGKAT.reduce((q, A, k) => (Math.abs(Math.log(A / h)) < Math.abs(Math.log(TINGKAT[q] / h)) ? k : q), 0);
  draw(mesh[`ombak${i}`], at(mod(t * 0.35, L) - L / 2, AIR - h * 0.1, -20 + mod(t * 0.6, L) - L / 2, { s: [1, h / TINGKAT[i], 1] }));
}

function gunung({ draw, mesh, life, t, p, at, belah, las }) {
  const b = ease(0, 1, belah), geser = 1.5 * b, miring = 0.24 * b, rung = belah > 0 && belah < 1 ? Math.sin(t * 41) * 0.03 : 0, asap = num(p.asap, belah > 0 && belah < 1 ? 1 : 0);
  const M = (s) => xf(GX + s * geser + rung, -0.05 - 0.3 * b, GZ, 0, 1, 0, -s * miring);
  draw(mesh.kiri, M(-1)); draw(mesh.kanan, M(1));
  if (belah > 0.004) { const dingin = 1 - num(p.bara, 1), o = dingin > 0.01 ? { tint: [0.05, 0.035, 0.03, dingin] } : {}; draw(mesh.bibirKiri, M(-1), o); draw(mesh.bibirKanan, M(1), o); for (let i = 0; i < 7; i++) life.halo(draw, GX, 1 + i * 1.05, GZ + 4.2 - i * 0.6, 0.6 + 1.1 * b, 0.16 * Math.min(1, belah * 8) * (1 - b), BARA); }
  if (belah > 0.02 && belah < 0.999) RUNTUH.forEach((r, i) => { // batu jatuh menurut `belah`, jadi selalu bisa diulang
    const u = (belah - r.on) / 0.42; if (u < 0 || u > 1) return;
    const y0 = tinggiGunung(0.2, r.z) , y = y0 + 1.6 * u - (y0 + 1.6) * u * u;
    draw(mesh[`batu${i % 2}`], at(GX + r.dx * u, y + 0.1, GZ + r.z + r.dz * u, { rx: u * 7 + i, rz: u * 5, s: r.r }));
    if (i % 3 === 0) life.halo(draw, GX + r.dx * u, y + 0.1, GZ + r.z + r.dz * u, r.r * 1.8, 0.35 * (1 - u), BARA);
  });
  if (asap > 0.01) for (let i = 0; i < 26; i++) {
    const live = belah < 1 ? ease(0.03, 0.4, belah) : 1, u = belah < 1 && belah > 0 ? fr(belah * 1.1 + rnd(i, 11)) : fr(t * 0.07 + rnd(i, 11)), ground = i % 2 && belah < 1, r = (0.35 + u * 1.5) * (1 - ease(0.72, 1, u)) * live * asap * (ground ? 0.9 : 0.5); if (r < 0.02) continue;
    const zz = 4.2 - rnd(i, 12) * 4.6, y = ground ? 0.2 + u * 0.8 : Math.max(0.5, tinggiGunung(0.2, zz)) * 0.8 + u * 5.2, x = GX + (rnd(i, 13) - 0.5) * (ground ? 12 : 2.4) * (0.3 + u) + u * 0.8;
    draw(mesh[`debu${i % 3}`], at(x, y, GZ + zz + (ground ? 3 : 0), { ry: i + t * 0.2, rx: i * 2, s: r }), { tint: [0.30, 0.25, 0.23, 0.55 + 0.3 * u] });
  }
}

/** Kapal ikan: mengapung, digigit, diangkat, ditelan. */
function kapal({ draw, mesh, life, t, p, at }, G) {
  const k = num(p.kapal, 0), s = 0.62 * (G.s / 0.48), f = [Math.sin(G.ry), Math.cos(G.ry)], m = titikGorgara(G.base, G.pose, t, 'mulut'), air = [G.x + f[0] * 5.2 * G.s, AIR + 0.06, G.z + f[1] * 5.2 * G.s];
  const angkat = ease(0.20, 0.36, k), telan = ease(0.60, 0.74, k), pos = lerp3(air, m, angkat), size = s * (1 - telan * 0.94), goyang = Math.sin(t * 7) * 0.12 * angkat * (1 - telan);
  if (k < 0.745) draw(mesh.kapalB, xf(pos[0], pos[1] + Math.sin(t * 1.4) * 0.03 * (1 - angkat) - 0.25 * size * angkat, pos[2], G.ry + 0.25 * (1 - angkat), size, 0.05 * Math.sin(t * 1.3), goyang + telan * 0.9));
  const cip = (k - 0.20) / 0.26; // cipratan saat kapal tercabut dari air
  if (cip > 0 && cip < 1) for (let i = 0; i < 46; i++) { const a = i * 2.4, v = 0.4 + rnd(i, 1) * 1.1, y = (1.2 + rnd(i, 2) * 3.4) * cip - 4.2 * cip * cip; if (y > -0.1) draw(mesh.cipratan, at(air[0] + Math.cos(a) * v * cip, AIR + y, air[2] + Math.sin(a) * v * cip, { s: (0.02 + rnd(i, 3) * 0.05) * (1.2 - cip) })); }
  const kr = (k - 0.72) / 0.26; // kunyahan: serpihan
  if (kr > 0 && kr < 1) for (let i = 0; i < 24; i++) { const a = rnd(i, 4) * 6.3, v = 0.4 + rnd(i, 5) * 1.3; draw(i % 3 ? mesh.papan : mesh.besi, at(m[0] + Math.cos(a) * v * kr, m[1] + (0.4 + rnd(i, 6) * 1.2) * kr - 5.2 * kr * kr, m[2] + Math.sin(a) * v * kr + 0.1, { rx: kr * 9 + i, rz: kr * 7, s: 0.55 * G.s * (0.6 + rnd(i, 7)) })); }
}

function sinar({ draw, mesh, life, t, p, at }, G, k) {
  const a = titikGorgara(G.base, G.pose, t, 'tenggorok'), c = sasaran(p), f = denyut(t), r = (0.26 + 0.05 * Math.sin(t * 23)) * k * (G.s / 0.48), q = lerp3(a, c, Math.min(1, k * 1.25));
  draw(mesh.inti, sepanjang(a, q, r * 0.8), { glow: 1.6 });
  const M = sepanjang(a, q, r * 1.5), ca = Math.cos(t * 16), sa = Math.sin(t * 16), R = new Float32Array([ca, 0, -sa, 0, 0, 1, 0, 0, sa, 0, ca, 0, 0, 0, 0, 1]); draw(mesh.pilin, mat4.multiply(mat4.multiply(M, R), mat4.trs(0, 0, 0, 0, 1, 1 / PILIN_L, 1)), { glow: 0.35 });
  life.halo(draw, ...a, r * 1.7, 0.45 * f, SINAR); life.halo(draw, ...a, r * 0.9, 0.9, PUTIH);
  const n = Math.hypot(q[0] - a[0], q[1] - a[1], q[2] - a[2]);
  for (let d = 0.35; d < n; d += 0.2 + d * 0.022) { const w = r * (0.5 + ease(0.2, 2.4, d) * 1.15) * (1 + 0.10 * Math.sin(d * 5 - t * 40)); life.halo(draw, ...lerp3(a, q, d / n), w, 0.36 * f, SINAR); life.halo(draw, ...lerp3(a, q, d / n), w * 0.55, 0.36, PUTIH); }
  if (k < 0.8) return;
  life.halo(draw, ...c, 2.6 * f, 0.30, SINAR); life.halo(draw, ...c, 1.1 * f, 0.9, PUTIH); life.halo(draw, c[0], c[1], c[2], 1.8, 0.4, BARA);
  for (let i = 0; i < 40; i++) { const u = fr(t * (0.9 + rnd(i) * 0.8) + rnd(i, 2)), an = rnd(i, 3) * 6.3, v = 1.4 + rnd(i, 4) * 3.2; draw(mesh.pijar, at(c[0] + Math.cos(an) * v * u, c[1] + Math.sin(an) * v * u + 1.2 * u - 3.2 * u * u, c[2] + 0.4 + 2.2 * u * rnd(i, 5), { s: 0.085 * (1 - u) + 0.01 })); }
}

const raja = (p, t) => { const n = num(p.raja, 0), s = num(p.rajaSkala, 0.72); return { s, n, base: xf(num(p.rajaX, 0), AIR + Math.sin(t * 0.8) * 0.05, num(p.rajaZ, -20), 0, s), pose: { naik: n, mata: num(p.rajaMata, 1), mulut: num(p.rajaMulut, 0), toleh: num(p.rajaToleh, 0) } }; };
function rajaLaut({ draw, mesh, life, t, p, at, shadow }, om) {
  const R = raja(p, t), x = R.base[12], z = R.base[14], r = (2.0 + 2.6 * R.n) * R.s;
  if (R.n > 0.001 || R.pose.mata > 0.01) drawRajaLaut({ draw, mesh, life, shadow }, R.base, R.pose, t);
  for (let i = 0; i < 16; i++) { const a = i * 0.3927, w = 1.05 + 0.16 * Math.sin(t * 1.5 + i * 2.2); draw(mesh.buih, at(x + Math.cos(a) * r * w * 1.15, AIR + 0.05 + om * 0.28, z + Math.sin(a) * r * w, { ry: a * 5, s: [0.9 * R.s + 0.3, 0.9, 0.7 * R.s + 0.2] })); }
  if (shadow || R.n < 0.12) return;
  const top = titikRajaLaut(R.base, R.pose, t, 'puncak')[1], tumpah = R.n < 0.999 ? 1 : 0.35;
  for (let i = 0; i < 90 * tumpah; i++) { const u = fr(t * (0.45 + rnd(i) * 0.3) + rnd(i, 2)), a = i * 2.4, h = (top - AIR) * (0.25 + rnd(i, 3) * 0.6); draw(mesh.cipratan, at(x + Math.cos(a) * r * (0.55 + u * 0.3), AIR + h * (1 - u * u), z + Math.abs(Math.sin(a)) * r * (0.6 + u * 0.3), { s: [0.03, 0.10 + u * 0.12, 0.03] })); }
}
