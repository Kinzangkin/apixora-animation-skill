// Ladang Berpagar: padang di belakang rumah petani tempat T-Rex remaja dikurung. Garis pagar di z = -5, kandang di belakangnya (z -5..-21).
// Lubang T-Rex di x = 0. Tokoh di z 2.6. Kota ada di cakrawala +z: hanya terlihat dari dalam kandang pada malam hari.
// Pose hewan = sceneProps trex<Pose> dan ayam<Pose> (trexMulut = POSE_TREX.mulut). Yang khusus ladang dijelaskan di LADANG.
import * as A from '../props/ayam_kit.js';
import * as K from '../props/ladang_kit.js';
import * as E from '../props/ladang_listrik.js';
import * as X from '../props/trex_kit.js';
import { ARAH_MATA, MATA } from '../props/trex_kepala.js';
import { mat4 } from '../../engine/math.js';
import { mix, rnd } from '../props/parts.js';

const F = 0.06, FZ = -5, ZA = -13, ZB = 3.4, TAU = Math.PI * 2; // lantai, garis pagar, awal dan akhir jalan-jalan T-Rex saat jebol
const LADANG = {
  pagar: 0,      // 0..1 pagar kayu 8 m merakit diri: tiang, palang, papan satu per satu
  jebol: 0,      // 0..1 T-Rex berjalan dari dalam kandang menembus pagar kayu (mulai ~0.3) dan keluar; lubang berbentuk T-Rex, papan terbang
  pagar2: 0,     // 0..1 pagar baja listrik merakit diri: tiang, isolator, kabel, rambu, trafo, panel
  listrik: 0,    // 0..1 tuas ditarik (0..0.3), lalu busur listrik, percikan, lampu peringatan, trafo menyala
  geli: 0,       // 0..1 T-Rex menggosok badan ke pagar listrik dan tertawa kegelian
  malam: 0,      // 0..1 kota menyala di cakrawala, lampu tiang, kunang-kunang (pakai bersama cahaya pg_malam)
  kabur: 0,      // 0..1 tiang tengah bengkok, kabel putus, jejak kaki menuju kota; T-Rex hilang
  trexAda: 1,    // 0 = tanpa T-Rex
  trexX: 0, trexZ: -11, trexHadap: 0.35, trexSkala: 0.65, // jebol dan geli mengatur tempatnya sendiri; X dan Z lalu diabaikan
  panel: 1,      // 0 = tanpa panel saklar di depan pagar (untuk bidikan yang tertutup olehnya)
  ayam: 0,       // 0..1 ayam ikut menonton
  ayamX: 0.9, ayamZ: 2.9, ayamHadap: 0.5,
};
const kunci = (awal, pose) => Object.fromEntries(Object.keys(pose).map((k) => [k, awal + k[0].toUpperCase() + k.slice(1)]));
const PT = kunci('trex', X.POSE_TREX), PA = kunci('ayam', A.POSE_AYAM);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), smooth = (v) => { const u = clamp(v); return u * u * (3 - 2 * u); }, lerp = (a, b, k) => a + (b - a) * k, q = mat4.multiply;
const jatuh = (u) => { const v = clamp(u); return v < 0.7 ? 1 - (v / 0.7) ** 2 : 0.10 * Math.sin(((v - 0.7) / 0.3) * Math.PI) * (1 - v); }; // 1 di atas .. 0 mendarat, memantul sekali
const cam = (from, to, lookFrom, lookTo, lensMm, o = {}) => ({ from, to, lookFrom, lookTo, lensMm, ...o });
const ramp = (from, to, start = 0, end = 1) => ({ from, to, start, end, ease: 'linear' });
const AMBER = [1.0, 0.62, 0.22], BIRU = [0.42, 0.74, 1.0], PUTIH = [0.92, 0.97, 1], DEBU = [0.60, 0.47, 0.32], ORANYE = [1, 0.42, 0.06];
const SAMPING = [[-K.SETENGAH, 1], [K.SETENGAH, -1]], TRAFO = [5.2, -2.9], PANEL = [1.75, 1.0], LAMPU = [-2.9, -2.9];

// serpihan papan: titik acak di dalam lubang, dengan arah terbangnya
const SERPIH = []; for (let i = 0; SERPIH.length < 54; i++) { const x = (rnd(i, 1) - 0.5) * 3.4, y = rnd(i, 2) * 4.3; if (K.bentukLubang(x, y)) SERPIH.push({ x, y, v: i % 4, vx: x * (y > 2.3 ? 3.4 : 1.8) + (rnd(i, 3) - 0.5) * 2.2, vy: 1.4 + rnd(i, 4) * 4.0 + (y > 2.3 ? 2.2 : 0), vz: (y > 2.3 ? 0.8 : 2.0) + rnd(i, 5) * (y > 2.3 ? 2.6 : 4.6), r: rnd(i, 6) * TAU, w: (rnd(i, 7) - 0.5) * 16 }); }
const JEJAK = Array.from({ length: 27 }, (_, i) => { const z = -14 + i * 1.75, x = -4.6 * smooth((z + 2) / 34) + (i % 2 ? 0.52 : -0.52); return [x, z, -0.13 * smooth((z + 2) / 14)]; });

/** Badan T-Rex sebagai bola-bola di dunia: [x, y, z, jari-jari]. */
function bolaTrex(R, base, S) {
  const di = (m, v) => [0, 1, 2].map((r) => m[r] * v[0] + m[4 + r] * v[1] + m[8 + r] * v[2] + m[12 + r]), K1 = R.kepalaS, o = [], taruh = (m, v, r, kepala = 0) => o.push([...di(base, di(m, v)), r * S + 0.04, kepala]);
  for (const [z, y, r] of [[-0.6, 0.05, 0.80], [0, 0, 1.0], [0.6, -0.05, 1.08], [1.2, -0.08, 1.08], [1.8, 0.05, 1.0]]) taruh(R.Ts, [0, y, z], r * 0.86);
  R.leher.forEach((v, i) => o.push([...di(base, v), (1.0 - 0.06 * i) * R.leherT * S + 0.04]));
  for (const [y, z, r] of [[0.28, 0.15, 0.62], [0.28, 0.6, 0.60], [0.18, 1.05, 0.50], [0.12, 1.5, 0.43], [0.10, 1.78, 0.36]]) taruh(R.kepala, [0, y, z], r * K1, 1);
  for (const [y, z, r] of [[-0.12, 0.5, 0.36], [-0.12, 1.0, 0.33], [-0.10, 1.5, 0.28]]) taruh(R.rahang, [0, y, z], r * K1, 1);
  return o;
}
/** Kabel sebagai tali tegang yang didorong bola-bola itu: tidak pernah menembus badan. sisi 1 = lewat di atas kepala, -1 = di bawah dagu. null = tidak tersentuh. */
function tekan(a, d, bola, sisi, n = 30) {
  const dekat = bola.filter(([x, y, z, r, o_kepala]) => x + r > Math.min(a[0], d[0]) && x - r < Math.max(a[0], d[0]) && (o_kepala || Math.abs(y - (a[1] + d[1]) / 2) < r + 0.5) && Math.abs(z - a[2]) < r + 0.8);
  if (!dekat.length) return null;
  const P = Array.from({ length: n + 1 }, (_, i) => a.map((v, j) => lerp(v, d[j], i / n))); let kena = false;
  for (let u = 0; u < 60; u++) {
    if (u) for (let i = 1; i < n; i++) for (const j of [1, 2]) P[i][j] = (P[i - 1][j] + P[i + 1][j]) / 2;
    for (let i = 1; i < n; i++) for (const [x, y, z, r, kepala] of dekat) { const R2 = r * r - (P[i][0] - x) ** 2; if (R2 <= 0) continue; const R = Math.sqrt(R2), dy = P[i][1] - y, dz = P[i][2] - z; if (kepala) { if (dz * dz >= R2) continue; const batas = y + sisi * Math.sqrt(R2 - dz * dz); if ((P[i][1] - batas) * sisi < 0) { P[i][1] = batas; kena = true; } continue; } if (dy * dy + dz * dz >= R2) continue; kena = true; const z2 = Math.max(dz, 0.35 * R), l = Math.hypot(dy, z2); P[i][1] = y + (dy / l) * R; P[i][2] = z + (z2 / l) * R; }
  }
  return kena ? P : null;
}

export default {
  id: 'ladang_pagar',
  title: 'Ladang Berpagar',
  desc: 'Padang belakang rumah petani: pagar kayu raksasa yang jebol berbentuk T-Rex, pagar listrik 8 m, malam T-Rex kabur ke arah kota',
  safeZone: { xMin: -3.2, xMax: 3.2, zMin: 1.6, zMax: 4.4 },
  lamps: [[LAMPU[0] + 0.1, 3.0, LAMPU[1], 1], [-10.6, 2.4, -7.4, 0.8]],
  sceneProps: [...Object.keys(LADANG), ...Object.values(PT), ...Object.values(PA)],

  build(b, place) {
    b.addBox(0, -0.44, 8, 130, 1, 104, [0.17, 0.30, 0.085], [0.95, 0, 0, 'rumput']);
    // tanah kandang yang terinjak-injak dan jalan masuk
    for (let i = 0; i < 24; i++) K.petak(b, (rnd(i, 1) - 0.5) * 12.5, -6.5 - rnd(i, 2) * 13, 1.0 + rnd(i, 3) * 1.8, i, F + 0.002 + i * 0.0006);
    for (let i = 0; i < 34; i++) { const z = -15 + i * 1.5; K.petak(b, -4.6 * smooth((z + 2) / 34) + (rnd(i, 7) - 0.5) * 0.5, z, 1.25 + rnd(i, 8) * 0.55, i + 40, F + 0.012 + i * 0.0004); }
    K.padang(b, { x0: -13, x1: 13, z0: -23, z1: 9, n: 2300, seed: 3, skip: (x, z) => (Math.abs(x) < 5.5 && z < -6 && z > -19) || Math.abs(x + 4.6 * smooth((z + 2) / 34)) < 1.15 + rnd(Math.round(z * 3), 2) * 0.5 });
    K.padang(b, { x0: -14, x1: 11, z0: 9, z1: 30, n: 420, seed: 13, skip: (x, z) => Math.abs(x + 4.6 * smooth((z + 2) / 34)) < 1.7 });
    // rumah petani, lumbung, pekarangan (kiri belakang)
    place(b, 'rumah_atap', [-12.6, -9.5], { ry: 0.55, s: 1.35, wall: [0.66, 0.58, 0.44], roof: [0.40, 0.10, 0.06] });
    place(b, 'lumbung_silo', [-15.5, -18], { ry: 0.45, s: 1.7 });
    place(b, 'pagar', [-10.9, -4.6], { length: 4.6, h: 0.9, ry: 0.35 }); place(b, 'sumur', [-9.6, -6.6], { ry: 0.4 });
    place(b, 'pohon', [-17.4, -8.0], { style: 'rimbun', s: 1.8, seed: 4 }); place(b, 'pohon', [-9.6, -21], { style: 'bulat', s: 1.7, seed: 2 });
    place(b, 'pohon', [12.8, -12], { style: 'rimbun', s: 1.9, seed: 7 }); place(b, 'pohon', [11.6, -22], { style: 'pinus', s: 2.0 }); place(b, 'pohon', [16.8, -19], { style: 'pinus', s: 2.3, seed: 5 });
    place(b, 'pohon', [-15, 21], { style: 'rimbun', s: 1.8, seed: 9, detail: 0.5 }); place(b, 'pohon', [11, 24], { style: 'bulat', s: 1.9, seed: 3, detail: 0.5 });
    place(b, 'petak_tanaman', [11.4, -3.2], { crop: 'jagung', w: 3.4, d: 5.5, rows: 5, detail: 0.5 }); place(b, 'lampu_jalan', LAMPU, { style: 'klasik' });
    for (const [x, z, ry, s] of [[-7.6, -1.9, 0.3, 1], [-6.0, -2.7, 1.2, 0.95], [-6.9, -2.3, 0.6, 0], [9.6, 1.6, -0.5, 1]]) if (s) b.at([x, F, z], { ry, s }, () => K.balok(b));
    b.at([-6.85, F + 1.12, -2.3], { ry: 0.7, s: 0.92 }, () => K.balok(b));
    place(b, 'gerobak', [-8.6, 0.6], { ry: 0.5, load: 'jerami' });
    for (const [x, z, s, r] of [[-20, -31, 1.5, 1], [2, -36, 1.9, 2], [22, -30, 1.6, 3]]) place(b, 'bukit', [x, z], { s, seed: r });
  },

  meshes: {
    ...X.TREX_MESHES, ...A.AYAM_MESHES,
    ...Object.fromEntries(Array.from({ length: K.PAPAN_N }, (_, i) => [`papan${i}`, (b) => K.papan(b, i)])),
    tiangKayu: K.tiangKayu, palangSisi: K.palang(K.SETENGAH - K.HOLE_R), palangTengah: K.palang(K.HOLE_R * 2), panelLubang: K.panelLubang,
    ...Object.fromEntries([0, 1, 2, 3].map((v) => [`serpih${v}`, K.serpihan(v)])),
    // satu ruas pagar samping 3.15 m (7 papan) sepanjang +x, untuk sisi kandang
    ruasSisi: (b) => { for (let i = 0; i < 7; i++) b.at([K.LEBAR * (i + 0.5), 0, 0], {}, () => K.papan(b, i * 3 + 2)); b.at([0.1, 0, 0], {}, () => K.tiangKayu(b)); for (const y of K.RANGKA_Y) b.at([0, y, 0], {}, () => K.palang(3.15)(b)); },
    ...Object.fromEntries([0, 1, 2, 3].map((n) => [`baja${n}`, E.ruasTiang(n)])),
    suar: E.suar, kabel: E.kabel, rambu: E.rambu, trafo: E.trafo, panel: E.panelSaklar, tuas: E.tuas, putus0: E.kabelPutus(1.9, 0), putus1: E.kabelPutus(1.5, 1), putus2: E.kabelPutus(2.3, 2),
    busur: (b) => b.addCylinder(0, 0, 0.5, 1, 1, 'z', [0.55, 0.80, 1], [1, 0, 1], 6), percik: (b) => b.addSphere(0, 0, 0, 1, 1, 1, [1, 0.86, 0.55], [0.1, 0, 4], 6, 4),
    mataTawa: K.mataTawa,
    tetes: (b) => b.addLathe(0, 0, [[0, -0.7, [0.45, 0.78, 1]], [0.5, -0.5, [0.45, 0.78, 1]], [0.62, -0.1, [0.55, 0.85, 1]], [0.3, 0.5, [0.7, 0.92, 1]], [0, 1.1, [0.8, 0.95, 1]]], 14, [0.08, 0, 0.25, 'polos']),
    jejak: K.jejak, kota: K.kotaJauh, sayap: K.sayapKupu, badanKupu: (b) => b.addSphere(0, 0, 0.01, 0.012, 0.012, 0.075, [0.06, 0.03, 0.02], [0.6, 0, 0], 8, 6),
    bohlam: (b) => b.addSphere(0, 0, 0, 0.042, 0.042, 0.022, [1, 1, 1], [0.2, 0, 0.9], 14, 8), bohlamMerah: (b) => b.addSphere(0, 0, 0, 0.043, 0.043, 0.024, [1, 0.06, 0.03], [0.2, 0, 2.2], 14, 8), bohlamHijau: (b) => b.addSphere(0, 0, 0, 0.043, 0.043, 0.024, [0.08, 1, 0.20], [0.2, 0, 2.0], 14, 8),
  },

  animate(c) {
    const { draw, mesh, life, t, shadow, at } = c, p = { ...LADANG, ...Object.fromEntries(Object.entries(c.p).filter(([, v]) => v !== undefined)) };
    const pilih = (P) => Object.fromEntries(Object.entries(P).filter(([, k]) => p[k] !== undefined).map(([k, n]) => [k, p[n]]));
    const S = p.trexSkala, j = clamp(p.jebol), g = clamp(p.geli), kb = clamp(p.kabur), L2 = clamp(p.listrik), hidup = smooth((L2 - 0.3) / 0.25), tick = Math.floor(t * 17);
    const garis = (a, d, r, k) => { const v = d.map((n, i) => n - a[i]), l = Math.hypot(...v) || 1e-3; draw(mesh.busur, at(...a, { ry: Math.atan2(v[0], v[2]), rx: -Math.asin(clamp(v[1] / l, -1, 1)), s: [r, r, l] }), { glow: k }); };
    const petir = (a, d, k = 1, n = 7, liar = 0.12, seed = 0) => { for (const [u, w] of E.bunga(a, d, tick + seed * 31, n, liar)) { garis(u, w, 0.034, 0.55 * k); garis(u, w, 0.013, 2.2 * k); } life.halo(draw, ...a, 0.20, 0.7 * k, BIRU); life.halo(draw, ...d, 0.18, 0.7 * k, BIRU); };
    const percik = (o, n, seed, k) => { for (let i = 0; i < n; i++) { const v = 1.2 + rnd(i, seed), u = (t * v + rnd(i, seed + 1)) % 1, ke = Math.floor(t * v + rnd(i, seed + 1)), a = rnd(i + ke * 7, seed + 2) * TAU, r = 0.5 + rnd(i + ke, seed + 3) * 1.1; draw(mesh.percik, at(o[0] + Math.cos(a) * r * u, Math.max(F + 0.02, o[1] + (0.7 + rnd(i, 4)) * u - 3.4 * u * u), o[2] + 0.1 + Math.abs(Math.sin(a)) * r * u, { s: 0.026 * (1 - u) * k })); } };

    // --- T-Rex
    let bola = []; // bola-bola badan T-Rex yang menekan kabel
    const hidungDepan = 4.98 * S, kena = clamp((FZ - hidungDepan - ZA) / (ZB - ZA)), detik = Math.max(0, j - kena) / (1 - kena) * 2.6; // saat moncong menyentuh papan
    const pose = { remaja: 1, ...pilih(PT) }; let base = at(p.trexX, F, p.trexZ, { ry: p.trexHadap, s: S });
    if (j > 0) { base = at(0, F, lerp(ZA, ZB, j), { s: S }); pose.langkah = p.trexLangkah ?? (j * (ZB - ZA)) / (X.JARAK_TREX * S); pose.mata = p.trexMata ?? 0.86; pose.lirik = p.trexLirik ?? -0.35; pose.toleh = p.trexToleh ?? 0.16 * Math.sin(j * 9); pose.ekor = p.trexEkor ?? 0.10; pose.mulut = p.trexMulut ?? 0.14; }
    const tawa = Math.abs(Math.sin(t * 9.5)); // hi-hi-hi
    if (g > 0) {
      const w = g * Math.sin(t * 6.2), dulu = { ...pose }; base = at(-2.55 * S, F, FZ - 0.30 - 1.12 * S - 0.7 * (1 - smooth(g * 2)), { ry: lerp(p.trexHadap, 1.36, smooth(g * 2)), rz: 0.05 * w * Math.sin(1.36), rx: 0.035 * g * Math.sin(t * 6.2 + 0.6), s: S });
      const ke = (k, v) => { pose[k] = p[PT[k]] ?? lerp(dulu[k] ?? X.POSE_TREX[k], v, smooth(g * 1.6)); };
      ke('toleh', -0.98 + 0.12 * Math.sin(t * 3.1)); ke('tunduk', 0.26 - 0.07 * tawa); ke('mulut', 0.08 + 0.16 * tawa); ke('mata', 0); ke('getar', 0.75); ke('ekor', 0.55); ke('takut', 0.32); ke('badan', 0.05 * w);
    }
    if (p.trexAda > 0.5 && kb < 0.5) {
      if (g > 0) bola = bolaTrex(X.rangkaTrex(pose, t), base, S);
      X.drawTrex(c, base, pose, t);
      if (g > 0.55 && p.trexMata === undefined) { // mata tertawa: kelopak menggembung, garis lengkung
        const R = X.rangkaTrex(pose, t), e = 0.235 * smooth((g - 0.55) * 5); for (const s of [-1, 1]) draw(mesh.mataTawa, q(q(base, R.kepala), at(s * (MATA[0] - 0.005), MATA[1] + 0.05 + 0.02 * tawa, MATA[2] - 0.02, { ry: s * Math.atan2(ARAH_MATA[0], ARAH_MATA[2]), s: Math.max(0.001, e) })));
      }
      if (j > 0.02 && !shadow) { // kupu-kupu yang ia ikuti: sebabnya ia tidak sadar ada pagar
        const n = X.titikTrex(base, pose, t, 'hidung'), P = [n[0] + 0.45 * Math.sin(t * 2.3), n[1] + 0.95 + 0.22 * Math.sin(t * 3.7), n[2] + 0.45 + 0.2 * Math.cos(t * 2.1)], kepak = 0.25 + 0.95 * Math.abs(Math.sin(t * 13)); if (!(P[2] > FZ - 0.5 && P[2] < FZ + 0.4)) for (const s of [-1, 1]) draw(mesh.sayap, q(at(...P, { ry: 0.6 * Math.sin(t * 2.3), rx: 0.8 }), at(0, 0, 0, { rz: s * kepak, s: [s * 2.6, 2.6, 2.6] }))); draw(mesh.badanKupu, at(...P, { ry: 0.6 * Math.sin(t * 2.3), s: 1.5 }));
      }
    }
    if (p.ayam > 0.01) { const o = pilih(PA); o.toleh ??= 0.35 * Math.sin(t * 0.7); A.drawAyam(c, at(p.ayamX, F, p.ayamZ, { ry: p.ayamHadap, s: smooth(p.ayam) }), o, t); }

    // --- Pagar kayu
    const pg = clamp(p.pagar);
    if (pg > 0) {
      const bolong = j > kena, naik = (u, v = 7) => jatuh(u) * v, debuKaki = (x, z, u) => { if (u > 0.68 && u < 1) { const k = (u - 0.68) / 0.32; life.halo(draw, x, F + 0.12, z, 0.3 + k * 0.6, 0.35 * (1 - k), DEBU); } };
      [-8.05, -5.35, -2.75, 2.75, 5.35, 8.05].forEach((x, i) => { const u = clamp((pg - i * 0.022) / 0.16); if (u > 0) { draw(mesh.tiangKayu, at(x, F + naik(u), FZ)); debuKaki(x, FZ, u); } });
      K.RANGKA_Y.forEach((y, i) => { const u = smooth((pg - 0.16 - i * 0.05) / 0.12); if (u > 0) { draw(mesh.palangSisi, at(-K.SETENGAH - (1 - u) * 9, F + y, FZ)); draw(mesh.palangSisi, at(K.HOLE_R + (1 - u) * 9, F + y, FZ)); if (!bolong) draw(mesh.palangTengah, at(-K.HOLE_R, F + y + (1 - u) * 6, FZ)); } });
      const goyang = bolong ? 0.05 * Math.exp(-detik * 2.2) * Math.sin(detik * 22) : 0;
      for (let i = 0; i < K.PAPAN_N; i++) { const u = clamp((pg - 0.32 - (i / K.PAPAN_N) * 0.54) / 0.13), dalam = i >= K.PAPAN_N / 2 - 6 && i < K.PAPAN_N / 2 + 6; if (u <= 0 || (bolong && dalam)) continue; const x = K.papanX(i); draw(mesh[`papan${i}`], at(x, F + naik(u, 5), FZ, { rz: (1 - smooth(u)) * (rnd(i, 1) - 0.5) * 0.7, rx: goyang * (1 - Math.abs(x) / 9) })); debuKaki(x, FZ + 0.2, u); }
      if (bolong) draw(mesh.panelLubang, at(0, F, FZ, { rx: goyang * 0.6 }));
      for (const [x, s] of SAMPING) for (let i = 0; i < 5; i++) { const u = smooth((pg - 0.30 - i * 0.10 - (s < 0 ? 0.05 : 0)) / 0.16); if (u > 0) draw(mesh.ruasSisi, at(x, F - (1 - u) * 8.6, FZ - 0.15 - i * 3.15, { ry: Math.PI / 2, s: [1, 1, s] })); }
      if (bolong) {
        for (const o of SERPIH) { const T = detik, tl = (o.vy + Math.sqrt(o.vy ** 2 + 2 * 9.8 * Math.max(0, o.y - 0.05))) / 9.8, U = Math.min(T, tl), geser = T > tl ? 0.35 * (1 - Math.exp(-(T - tl) * 4)) : 0, rebah = smooth((T - tl + 0.12) / 0.16), y = Math.max(0.055, o.y + o.vy * U - 4.9 * U * U); draw(mesh[`serpih${o.v}`], at(o.x + o.vx * (U + geser), F + y, FZ + 0.1 + o.vz * (U + geser), { rx: lerp(o.w * U, Math.PI / 2, rebah), ry: o.r * rebah, rz: lerp(o.w * 0.4 * U, 0, rebah) })); }
        if (detik < 2.4) { const d = detik / 2.4; for (let i = 0; i < 26; i++) { const a = rnd(i, 1) * TAU, e = 1 - (1 - d) ** 3, R = 0.7 + e * (1.4 + rnd(i, 2) * 2.4), r = 0.45 + e * (0.8 + rnd(i, 3) * 0.8); life.halo(draw, Math.cos(a) * R, F + 0.3 + rnd(i, 4) * 3.4 * (1 - d * 0.4), FZ + 0.4 + e * rnd(i, 5) * 3.0, r, 0.15 * (1 - d) * Math.min(1, d * 14), DEBU); } for (let i = 0; i < 40; i++) { const u = detik, v = rnd(i, 8) * 5; draw(mesh.percik, at((rnd(i, 6) - 0.5) * 2.4 * (1 + u * 1.6), Math.max(F + 0.02, 0.5 + rnd(i, 7) * 3.6 + v * u - 4.9 * u * u), FZ + rnd(i, 9) * 7 * Math.min(u, 0.9), { s: 0.016 }), { tint: [0.6, 0.42, 0.2, 1] }); } }
      }
    }

    // --- Pagar baja listrik
    const p2 = clamp(p.pagar2);
    if (p2 > 0) {
      const titikKabel = {}; // [tiang][kabel] = posisi isolator di dunia
      const tiang = (x, z, ry, i, bengkok, arah) => {
        const u = smooth((p2 - i * 0.035) / 0.22); if (u <= 0) return null; let M = at(x, F - (1 - u) * 8.8, z, { ry }), pts = [];
        for (let n = 0; n < 4; n++) { M = q(M, at(0, n ? 2 : 0, 0, { rx: n ? bengkok * [0, 0.10, 0.34, 0.50][n] : bengkok * 0.10, rz: n ? arah * bengkok * [0, 0.06, 0.20, 0.26][n] : 0 })); draw(mesh[`baja${n}`], M); for (const Y of E.KABEL_Y) if (Math.floor(Y / 2) === n) { const m = q(M, at(0, Y - n * 2, 0.36)); pts.push([m[12], m[13], m[14]]); } }
        const s = q(M, at(0, 2.13, 0)); draw(mesh.suar, s);
        if (u < 1) life.halo(draw, x, F + 0.2, z, 0.9, 0.5 * Math.sin(Math.PI * u), DEBU);
        const kd = Math.max(0, Math.sin(t * 7 + i * 1.6)); if (hidup > 0.02 && kb < 0.5) { life.halo(draw, s[12], s[13] + 0.12, s[14], 0.75, 1.5 * hidup * kd, ORANYE); life.halo(draw, s[12], s[13] + 0.12, s[14], 0.24, 1.6 * hidup * kd, [1, 0.8, 0.5]); }
        return pts;
      };
      const depan = E.TIANG2_X.map((x, i) => tiang(x, FZ, 0, i, Math.abs(x) < 2 ? kb * 0.95 : Math.abs(x) < 5 ? kb * 0.05 : 0, Math.sign(-x))), kiri = [1, 2, 3, 4].map((i) => tiang(-8, FZ - i * 4, -Math.PI / 2, i + 1, 0, 0)), kanan = [1, 2, 3, 4].map((i) => tiang(8, FZ - i * 4, Math.PI / 2, i + 1, 0, 0));
      const tarik = (a, d, u) => { const v = d.map((n, i) => (n - a[i]) * u), l = Math.hypot(...v); if (l > 0.01) draw(mesh.kabel, at(...a, { ry: Math.atan2(v[0], v[2]), rx: -Math.asin(v[1] / l), s: [1, 1, l] })); };
      const bentang = (A1, B1, u0, putus) => { if (A1 && B1) A1.forEach((a, k) => { const u = clamp((p2 - u0 - k * 0.018) / 0.10); if (u <= 0) return; if (putus && kb > 0.35) return; const L = u >= 1 ? tekan(a, B1[k], bola, k > 2 ? 1 : -1) : null; if (L) L.slice(1).forEach((v, i) => tarik(L[i], v, 1)); else tarik(a, B1[k], u); }); };
      depan.forEach((d, i) => { if (i) bentang(depan[i - 1], d, 0.40 + i * 0.05, i === 3); });
      for (const [s, a0] of [[kiri, depan[0]], [kanan, depan[5]]]) s.forEach((d, i) => bentang(i ? s[i - 1] : a0, d, 0.46 + i * 0.05, false));
      if (kb > 0.35) for (const [i, s] of [[2, 1], [3, -1]]) depan[i]?.forEach((a, k) => draw(mesh[`putus${(k + i) % 3}`], at(...a, { ry: s > 0 ? 0.5 * (k % 3 - 1) : Math.PI + 0.4 * (k % 3 - 1), rz: 0.05 * Math.sin(t * 1.1 + k), s: 0.7 + rnd(k, i) * 0.4 })));
      const pop = (u) => { const v = clamp(u); return v < 1 ? v * (1 + 0.5 * Math.sin(v * Math.PI)) : 1; };
      for (const [x, y, k] of [[-3.2, 1.95, 0], [3.2, 1.95, 1], [-6.4, 1.95, 2], [6.4, 1.95, 3]]) { const u = pop((p2 - 0.84 - k * 0.02) / 0.08); if (u > 0) draw(mesh.rambu, at(x, F + y + 0.05, FZ + 0.42, { rz: 0.02 * Math.sin(t * 1.5 + k), s: u })); }
      const uT = pop((p2 - 0.80) / 0.10), uP = pop((p2 - 0.88) / 0.10) * clamp(p.panel); if (uT > 0) draw(mesh.trafo, at(TRAFO[0], F, TRAFO[1], { ry: -0.25, s: uT }));
      const MP = at(PANEL[0], F, PANEL[1], { ry: -0.28, s: Math.max(0.001, uP) }), naikTuas = smooth(L2 / 0.28);
      if (uP > 0) { draw(mesh.panel, MP); draw(mesh.tuas, q(MP, at(...E.TUAS, { rx: lerp(2.35, 0.25, naikTuas) }))); E.LAMPU_PANEL.forEach((l, i) => { const on = L2 > 0.27, m = q(MP, at(...l)); draw(mesh[on && !kb ? 'bohlamMerah' : i === 0 && !kb ? 'bohlamHijau' : 'bohlam'], m); if (on && !kb) life.halo(draw, m[12], m[13], m[14] + 0.03, 0.16, 1.1 * (0.6 + 0.4 * Math.sin(t * 12 + i * 2)), [1, 0.12, 0.05]); }); }
      if (uT >= 1) E.UJUNG_TRAFO.forEach((o, i) => { const m = q(at(TRAFO[0], F, TRAFO[1], { ry: -0.25 }), at(...o)), a = [m[12], m[13], m[14]], d = depan[4]?.[2 + i]; if (d) tarik(a, d, 1); });

      if (hidup > 0.02 && kb < 0.5 && !shadow) { // arus
        const fl = 0.7 + 0.3 * Math.sin(t * 41) * Math.sin(t * 17), awal = Math.exp(-(((L2 - 0.42) / 0.10) ** 2)); // kilat saat menyala
        for (let i = 0; i < 5; i++) for (let k = 0; k < 8; k++) if (depan[i] && depan[i + 1]) { const L = tekan(depan[i][k], depan[i + 1][k], bola, k > 2 ? 1 : -1) || [depan[i][k], depan[i + 1][k]]; L.slice(1).forEach((v, n) => garis(L[n], v, 0.030, (0.20 + 0.75 * Math.max(0, Math.sin(t * 9 - i * 1.4 + k * 0.9)) ** 3) * hidup)); }
        for (let i = 0; i < 14; i++) { const r = (n) => rnd(tick * 3 + i * 17, n); if (r(1) > 0.35 + 0.55 * hidup) continue; const s = Math.floor(r(2) * 5), k = Math.floor(r(3) * 7), u = 0.06 + r(4) * 0.84, A1 = depan[s], B1 = depan[s + 1]; if (!A1 || !B1) continue; const P = A1[k].map((v, n) => lerp(v, B1[k][n], u)), Q = A1[k + 1].map((v, n) => lerp(v, B1[k + 1][n], clamp(u + (r(5) - 0.5) * 0.7))); petir(P, Q, hidup * fl, 6, 0.13, i); }
        const TR = E.UJUNG_TRAFO.map((o) => { const m = q(at(TRAFO[0], F, TRAFO[1], { ry: -0.25 }), at(...o)); return [m[12], m[13], m[14]]; }); for (let i = 0; i < 2; i++) petir(TR[i], TR[i + 1], hidup * fl, 6, 0.28, 40 + i); life.halo(draw, TR[1][0], TR[1][1], TR[1][2], 1.3, 0.45 * hidup * fl, BIRU); percik(TR[1], 18, 60, hidup);
        for (const [i, k] of [[1, 5], [2, 2], [3, 6], [4, 3]]) if (depan[i] && Math.sin(t * 3 + i * 2) > -0.2) percik(depan[i][k], 12, 20 + i * 9, hidup);
        if (awal > 0.02) { life.halo(draw, 0, 4, FZ, 7, 0.55 * awal, BIRU); const M = q(MP, at(0.44, 1.02, 0.12)); life.halo(draw, M[12], M[13], M[14], 0.5, 1.3 * awal, PUTIH); percik([M[12], M[13], M[14]], 16, 90, awal); }
        if (g > 0.15 && p.trexAda > 0.5) { // arus merambat di bulunya: menggelitik
          const kk = smooth((g - 0.15) * 2) * fl, T = (n) => X.titikTrex(base, pose, t, n), pr = T('perut'), pu = T('punggung'), kp = T('kepala'), ek = T('ekorTengah'), mid = pr.map((v, i) => (v + pu[i]) / 2), hal = (o, dx, dy) => [o[0] + dx, o[1] + dy, o[2] + 0.72 * S];
          for (const [i, o, dx, dy] of [[0, mid, -0.9, 0.1], [1, mid, 0.5, 0.35], [2, pu, -0.5, -0.3], [3, ek, 0.2, 0]]) { const P = hal(o, dx * S, dy * S + (rnd(tick, i) - 0.5) * 0.5), Kb = [P[0] + (rnd(tick, i + 5) - 0.5) * 0.8, P[1] + (rnd(tick, i + 9) - 0.5) * 0.7, FZ + 0.36]; petir(P, Kb, 0.95 * kk, 5, 0.25, 70 + i); }
          petir(hal(pu, -0.7 * S, 0), hal(pu, 0.8 * S, 0.1), 0.8 * kk, 8, 0.10, 81); petir([pu[0], pu[1] + 0.12, pu[2]], [kp[0], kp[1] + 0.55 * S, kp[2]], 0.8 * kk, 8, 0.10, 82); percik(hal(mid, 0, 0.2), 20, 130, kk);
          const mt = T('mata'); for (let i = 0; i < 5; i++) { const u = (t * 1.5 + i / 5) % 1, a = (i - 2) * 0.55; draw(mesh.tetes, at(mt[0] + Math.sin(a) * 0.5 * u - 0.1, mt[1] + 0.12 + 0.55 * u - 1.1 * u * u, mt[2] + 0.30 + 0.15 * u, { rz: -a, s: S * 0.085 * Math.sin(Math.PI * Math.min(1, u * 1.2 + 0.1)) * g })); } // air mata tawa life.halo(draw, mid[0], mid[1], FZ + 0.2, 1.9, 0.20 * kk, BIRU);
        }
      }
    }

    // --- Malam dan jejak
    const m = clamp(p.malam); if (kb > 0) JEJAK.forEach(([x, z, ry], i) => { if (kb * JEJAK.length > i) draw(mesh.jejak, at(x, F + 0.020, z, { ry, s: 0.85 })); });
    if (shadow) return;
    if (m > 0.02) { draw(mesh.kota, at(-5, -0.3, 40)); for (const [x, r, k] of [[-7, 9, 0.30], [2, 7, 0.20], [-16, 6, 0.16]]) life.halo(draw, x, 1.5, 42.5, r, k * m, [1, 0.50, 0.20]); life.halo(draw, LAMPU[0], F + 2.55, LAMPU[1], 0.85, 0.75 * m, AMBER); life.halo(draw, LAMPU[0], F + 2.55, LAMPU[1], 0.25, 1.4 * m, [1, 0.86, 0.6]); life.fireflies(draw, t, { count: Math.round(24 * m), area: [-7, 7, 0.4, 2.4, -3, 9], size: 0.45 }); }
    else { life.birds(draw, t, { count: 5, y: 10.5, z: -22, size: 1.5, color: [0.10, 0.07, 0.09] }); life.motes(draw, t, { count: 40, area: [-6, 6, 0.4, 6, -9, 0], size: 0.016, color: [1, 0.86, 0.55] }); }
    life.smoke(draw, t, [-13.4, 6.3, -9.8], { k: 1.5, color: mix([0.62, 0.52, 0.48], [0.10, 0.12, 0.18], m), rise: 2.6 });
  },

  crowd: [],

  lighting: {
    pg_sore: { base: 'harvest_gold', sunDir: [0.55, 0.50, 0.68], sunColor: [1.95, 1.28, 0.70], skyColor: [0.42, 0.52, 0.80], groundColor: [0.27, 0.21, 0.17], fogColor: [0.96, 0.66, 0.42], fogDensity: 0.010, exposure: 1.02, charBoost: 0.92, charRim: 0.7, lampGlow: 0.2, luma: [70, 205] },
    pg_senja: { base: 'golden_hour', sunDir: [-0.55, 0.42, 0.72], sunColor: [0.95, 0.50, 0.34], skyColor: [0.32, 0.34, 0.66], groundColor: [0.17, 0.12, 0.20], fogColor: [0.52, 0.27, 0.36], fogDensity: 0.011, skyTop: [0.055, 0.075, 0.27], skyHorizon: [0.88, 0.34, 0.26], sunGlow: [0.9, 0.42, 0.24], sunScreen: [0.24, 0.52], stars: 0.35, emissive: 1, exposure: 1.12, charBoost: 0.62, charRim: 0.75, lampGlow: 1.2, lampColor: AMBER, luma: [32, 160] },
    pg_malam: { base: 'village_night', sunDir: [0.42, 0.88, 0.22], sunColor: [0.42, 0.55, 0.92], skyColor: [0.14, 0.20, 0.40], fogColor: [0.055, 0.075, 0.16], fogDensity: 0.009, skyTop: [0.010, 0.020, 0.075], skyHorizon: [0.17, 0.13, 0.22], sunScreen: [0.74, 0.86], moonDisc: [0.74, 0.86, 1.0], lampGlow: 2.4, lampColor: AMBER, exposure: 1.20, charBoost: 0.50, charRim: 0.6, luma: [14, 130] },
  },

  shots: {
    pg_wide: { desc: 'jauh; padang, rumah petani di kiri, T-Rex remaja berdiri bebas, belum ada pagar', showCharacter: false, sceneProps: { trexX: -2.2, trexZ: -7.5, trexHadap: 0.9, trexEkor: 0.35 }, camera: cam([4.4, 2.6, 4.4], [3.6, 2.3, 2.6], [-4.3, 2.7, -9.5], [-3.9, 2.6, -9.5], 23) },
    pg_bangun: { desc: 'jauh; pagar kayu 8 m merakit diri papan demi papan, ilmuwan bangga di depannya (pagar 0>1)', character: 'ilmuwan', heroPosition: [-0.75, 0.056, 2.7], mood: 'proud', sceneProps: { pagar: ramp(0.05, 1, 0, 0.88), trexX: 2.9, trexZ: -9.5, trexHadap: -0.25, trexTunduk: -0.1, trexEkor: 0.3 }, camera: cam([0.6, 1.5, 10.2], [0.4, 1.5, 9.6], [0, 3.7, -4], [0, 3.8, -4], 25) },
    pg_tembus: { desc: 'sedang, dari samping depan; T-Rex berjalan santai menembus pagar mengikuti kupu-kupu, papan beterbangan (jebol 0>1). Pahlawan', showCharacter: false, sceneProps: { pagar: 1, jebol: ramp(0.14, 0.86) }, camera: cam([6.6, 2.5, 6.6], [6.2, 2.4, 7.4], [0.0, 2.55, -5], [0.1, 2.3, -1.6], 31, { shake: 0.02 }) },
    pg_tembus_depan: { desc: 'jauh rendah, dari depan; pagar meledak berbentuk T-Rex dan ia keluar ke arah kamera (jebol 0>0.75)', showCharacter: false, sceneProps: { pagar: 1, jebol: ramp(0.18, 0.72) }, camera: cam([0.9, 1.3, 9.4], [0.8, 1.3, 9.9], [0, 2.8, -5], [0, 2.5, -4], 32, { shake: 0.025 }) },
    pg_lubang: { desc: 'sedang; ilmuwan dari belakang menatap lubang berbentuk T-Rex, ayam di sampingnya', character: 'ilmuwan', heroPosition: [-1.15, 0.056, 1.6], characterProps: { facing: 'back' }, mood: 'idle', sceneProps: { pagar: 1, jebol: 1, trexAda: 0, ayam: 1, ayamX: 0.75, ayamZ: 1.5, ayamHadap: 2.7 }, camera: cam([0.1, 1.9, 8.8], [0.0, 1.9, 7.6], [0, 2.7, -5], [0, 2.6, -5], 30) },
    pg_baja: { desc: 'rendah; pagar baja listrik tumbuh dari tanah, kabel ditarik (pagar2 0>1), T-Rex menonton dari dalam', showCharacter: false, sceneProps: { pagar2: ramp(0.04, 1, 0, 0.92), trexX: 0.4, trexZ: -10.5, trexHadap: 0.25, trexTunduk: -0.25, trexToleh: ramp(-0.4, 0.5) }, camera: cam([-3.6, 0.8, 5.2], [-3.0, 0.8, 4.4], [0.3, 3.9, -5], [0.4, 4.2, -5], 24) },
    pg_saklar: { desc: 'dekat; tuas listrik ditarik, lampu merah menyala, busur menyambar di pagar (listrik 0>1)', lighting: 'pg_senja', showCharacter: false, sceneProps: { pagar2: 1, listrik: ramp(0, 1, 0.12, 0.75), trexX: -1.6, trexZ: -10, trexHadap: 0.5 }, camera: cam([1.0, 1.55, 4.7], [1.05, 1.5, 4.2], [1.35, 1.55, 0.5], [1.35, 1.6, 0.5], 32) },
    pg_listrik: { desc: 'jauh; seluruh pagar menyala, busur dan lampu peringatan, ilmuwan bersorak', lighting: 'pg_senja', character: 'ilmuwan', heroPosition: [-0.85, 0.056, 2.7], mood: 'cheer', sceneProps: { pagar2: 1, listrik: ramp(0.3, 1, 0, 0.3), trexX: 0.6, trexZ: -10, trexHadap: 0.1, trexToleh: 0.25 }, camera: cam([0.8, 1.4, 10.0], [0.6, 1.4, 9.4], [0, 3.6, -4], [0, 3.7, -4], 25) },
    pg_geli: { desc: 'sedang; T-Rex menggosok badan ke pagar listrik, menggeliat dan tertawa, ayam tidak terkesan', lighting: 'pg_senja', showCharacter: false, sceneProps: { pagar2: 1, listrik: 1, geli: ramp(0.3, 1, 0, 0.25), panel: 0, ayam: 1, ayamX: -0.1, ayamZ: 1.4, ayamHadap: 0.5 }, camera: cam([0.0, 1.3, 5.6], [-0.1, 1.35, 5.1], [-1.15, 1.6, -5], [-1.05, 1.65, -5], 28) },
    pg_geli_wajah: { desc: 'dekat; wajah T-Rex kegelian: mata menyipit, mulut tertawa, bulu berdiri, percikan', lighting: 'pg_senja', showCharacter: false, sceneProps: { pagar2: 1, listrik: 1, geli: 1, panel: 0 }, camera: cam([0.3, 2.75, 1.0], [0.25, 2.8, 0.5], [-0.25, 2.85, -5], [-0.25, 2.85, -5], 40) },
    pg_kabur: { desc: 'jauh, malam, dari dalam kandang; kandang kosong, tiang baja bengkok, jejak kaki menuju lampu kota di cakrawala', lighting: 'pg_malam', showCharacter: false, sceneProps: { pagar2: 1, kabur: 1, malam: 1 }, camera: cam([1.6, 2.5, -17.5], [1.0, 2.3, -15.6], [-0.4, 3.3, -3], [-0.6, 3.1, -3], 27) },
    pg_jejak: { desc: 'dekat, malam; jejak kaki raksasa diterangi lampu, kota di kejauhan', lighting: 'pg_malam', showCharacter: false, sceneProps: { pagar2: 1, kabur: 1, malam: 1 }, camera: cam([0.7, 1.5, -6.3], [0.5, 1.35, -5.4], [-0.35, 0.35, -1.6], [-0.4, 0.55, -0.4], 30) },
    pg_kabur_depan: { desc: 'jauh, malam, dari luar; ilmuwan dari belakang menatap celah pagar dan kandang kosong', lighting: 'pg_malam', character: 'ilmuwan', heroPosition: [-0.75, 0.056, 2.4], characterProps: { facing: 'back' }, sceneProps: { pagar2: 1, kabur: 1, malam: 1 }, camera: cam([0.4, 1.9, 9.6], [0.3, 1.9, 8.8], [0, 2.9, -5], [0, 2.9, -5], 28) },
    pg_ms: { desc: 'sedang; ilmuwan bicara di depan pagar', character: 'ilmuwan', heroPosition: [-0.25, 0.056, 2.6], mood: 'talking', sceneProps: { pagar: 1, trexAda: 0 }, camera: cam([-0.6, 1.5, 7.2], [-0.4, 1.5, 6.7], [-0.15, 1.5, 2.6], [-0.15, 1.5, 2.6], 42) },
    pg_cu: { desc: 'dekat; wajah ilmuwan', character: 'ilmuwan', heroPosition: [-0.25, 0.056, 2.6], mood: 'idle', sceneProps: { pagar: 1, trexAda: 0 }, camera: cam([-0.4, 1.4, 5.2], [-0.3, 1.4, 4.9], [-0.25, 1.36, 2.6], [-0.25, 1.36, 2.6], 62) },
    pg_belakang: { desc: 'sedang rendah; dari balik punggung ilmuwan menatap T-Rex di padang', character: 'ilmuwan', heroPosition: [-0.85, 0.056, 2.8], characterProps: { facing: 'back' }, sceneProps: { trexX: 0.9, trexZ: -7.5, trexHadap: -0.35, trexTunduk: 0.2, trexEkor: 0.4 }, camera: cam([0.1, 1.6, 8.4], [0, 1.6, 7.8], [0.1, 2.0, -3], [0.1, 2.0, -3], 30) },
  },
};
