// Pulau Komodo: savana kering bukit kerucut, pohon lontar, teluk toska. Panggung berjajar di sumbu x (semua tokoh di z sekitar 1.2):
//   sarang x 0 | pohon panjat x -6 | padang lapang x 6..9 | kotoran x 4 | gunung nasi x 13.
// Tiga komodo: bayi (0.78 m), besar (3 m), lawan (3.4 m). Prop = nama + kunci, misal bayiMaju, besarMulut. Kaki menapak sendiri karena langkah dihitung dari Maju.
import * as K from '../props/komodo_kit.js';
import * as P from '../props/pulau_kit.js';
import { drawTelur } from '../props/ayam_kit.js';
import { TELUR_MESHES } from '../props/telur_bentuk.js';
import { noise as noise2 } from '../props/laut_kit.js';
import { mat4 } from '../../engine/math.js';
import { mix, mul, rnd } from '../props/parts.js';

const F = 0.06, TAU = Math.PI * 2, q = mat4.multiply, SARANG = [0, 1.2], POHON = [-6, 0], KOTOR = [4, 1.2], NASI = [13, 0.2], SUDUT = 0.55; // SUDUT = sisi batang tempat memanjat
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sm = (a, b, v) => { const u = clamp((v - a) / (b - a)); return u * u * (3 - 2 * u); }, lerp = (a, b, k) => a + (b - a) * k;
const cam = (from, to, lookFrom, lookTo, lensMm, o = {}) => ({ from, to, lookFrom, lookTo, lensMm, ...o });
const ramp = (from, to, start = 0, end = 1, ease = 'linear') => ({ from, to, start, end, ease });

const TEMPAT = { // untuk tiap komodo
  Ada: 0, X: 0, Y: 0, Z: 1.2, Hadap: 0, Skala: 1,
  Maju: 0,     // meter berjalan ke arah hadap dari X, Z
  Belok: 0,    // radian berputar di tempat, ditambahkan ke Hadap; kaki ikut melangkah bila <nama>Putar 1 (searah jarum jam: -1) selama berputar
  Dongak: 0,   // badan miring ke atas (radian)
  Panjat: 0,   // tinggi di batang pohon (meter), > 0 = memanjat, kepala ke atas; < 0 = turun, kepala ke bawah
  Dahan: -1,   // 0..1 posisi di dahan, -1 = tidak
  Balik: 0,    // 1 = menghadap ke pangkal dahan
};
const HEWAN = { bayi: { Skala: 0.26, usia: 0 }, besar: {}, lawan: { Skala: 1.13 } };
const PULAU = {
  sarang: 1,     // 0 = tanpa telur di sarang
  tetas: 0,      // 0..1 telur tengah: retak (..0.4), pecah (..0.7), bayi muncul (..1)
  makan: 0,      // 0..3 potong daging ditelan komodo besar satu per satu
  muntah: 0,     // 0..1 daging, tulang, lendir keluar dari mulut komodo besar lalu menumpuk
  bau: 1,        // uap dan lalat di kotoran
  debu: 0,       // 0..1 debu di belakang bayi dan komodo besar yang berlari
  ukur: 0,       // 0..1 tongkat ukur 3 m di depan komodo besar
};
const kunci = (n) => [...Object.keys(TEMPAT), ...Object.keys(K.POSE_KOMODO2).filter((k) => k !== 'langkah').map((k) => k[0].toUpperCase() + k.slice(1))].map((k) => n + k);
const TULISAN = [0.80, 0.76, 0.66, 0.85], CANGKANG = ['ay_telur', 'ay_telurRingan', 'ay_mangkukRinci', 'ay_topi', ...[0, 1, 2, 3, 4, 5].map((i) => `ay_pecahan${i}`)];
const TELUR = [[-0.34, 0.10, 1.3, 0.4], [0.36, 0.06, 1.2, 2.2], [-0.16, -0.32, 1.35, 1.2], [0.20, -0.34, 1.1, 5.1], [-0.42, -0.20, 1.25, 3.6], [0.46, -0.24, 1.3, 0.9], [0.02, -0.52, 1.2, 4.2]];

const tempat = (p, n) => { const o = { ...TEMPAT, ...HEWAN[n] }; for (const k of Object.keys(TEMPAT)) if (p[n + k] !== undefined) o[k] = p[n + k]; return o; };
function basis(o, at) {
  const s = o.Skala;
  if (o.Dahan >= 0) { const u = clamp(o.Dahan), a = P.dahan(u), e = P.dahan(u + 0.02), v = e.map((x, i) => (x - a[i]) * (o.Balik > 0.5 ? -1 : 1)); return K.bingkai([a[0] + POHON[0], a[1] + F + P.dahanR(u) - 0.01, a[2] + POHON[1]], v, [0, 1, 0], s); }
  if (o.Panjat) { const y = Math.abs(o.Panjat), a = P.batang(y), e = P.batang(y + 0.02), v = e.map((x, i) => (x - a[i]) * Math.sign(o.Panjat)), n = [Math.sin(SUDUT), 0, Math.cos(SUDUT)], r = P.batangR(y) - 0.005; return K.bingkai([a[0] + POHON[0] + n[0] * r, y + F, a[2] + POHON[1] + n[2] * r], v, n, s); }
  return at(o.X + Math.sin(o.Hadap + o.Belok) * o.Maju, F + o.Y, o.Z + Math.cos(o.Hadap + o.Belok) * o.Maju, { ry: o.Hadap + o.Belok, rx: -o.Dongak, s });
}
function pose(p, n, o) {
  const v = { usia: HEWAN[n].usia ?? 1 }; for (const k of Object.keys(K.POSE_KOMODO2)) { const w = p[n + k[0].toUpperCase() + k.slice(1)]; if (w !== undefined) v[k] = w; }
  // mulai dari 5 supaya kaki sudah di fase jalan; berhenti rapi bila Maju berakhir di kelipatan 0.31 x Skala
  const jalan = o.Panjat || o.Dahan >= 0 || p[n + 'Maju'] !== undefined || o.Belok; v.langkah = (jalan ? 5 : 0) + K.langkahDari(o.Panjat ? Math.abs(o.Panjat) : o.Dahan >= 0 ? o.Dahan * 2.6 : o.Maju, o.Skala, v.lari || 0) + Math.abs(o.Belok) / K.PUTAR_LANGKAH; return v;
}

/** Tempat dan pose satu komodo dari sceneProps; dipakai juga oleh tests/langkah_komodo.test.mjs. */
export const komodoDi = (p, n, at) => { const o = tempat(p, n); return { o, base: basis(o, at), pose: pose(p, n, o) }; };

export default {
  id: 'pulau_komodo',
  title: 'Pulau Komodo',
  desc: 'Savana kering Nusa Tenggara: bukit kerucut keemasan, pohon lontar, teluk toska, sarang telur, pohon panjat; komodo bayi dan dewasa yang bisa berlari, memanjat, berguling, makan',
  safeZone: { xMin: -9, xMax: 16, zMin: -0.5, zMax: 4.2 },
  lamps: [],
  sceneProps: [...Object.keys(PULAU), ...Object.keys(HEWAN).flatMap(kunci)],

  build(b, place) {
    const n = 90, m = 56, G = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => { const x = -38 + (i / n) * 80, z = -11.5 + (j / m) * 30, a = noise2(x * 0.35, z * 0.5), c = noise2(x * 1.7 + 9, z * 1.7); return [x, F - 0.55 * sm(-8.5, -11.5, z), z, mul(mix([0.46, 0.33, 0.165], [0.60, 0.44, 0.20], a), 0.80 + 0.35 * c)]; }));
    b.addSheet(G, [0.96, 0, 0, 'tanah']);
    // teluk, buih, pulau seberang
    b.addBox(0, -0.42, -21, 130, 0.5, 21, [0.035, 0.36, 0.42], [0.16, 0.05, 0]); b.addBox(0, -0.39, -12.2, 130, 0.5, 3.2, [0.12, 0.55, 0.52], [0.2, 0, 0]);
    for (let i = 0; i < 60; i++) b.addBox(-38 + i * 1.3, -0.12, -10.95 - 0.22 * Math.sin(i * 1.3), 1.25, 0.03, 0.12, [0.80, 0.84, 0.82], [0.6, 0, 0]);
    for (const [x, z, r, h, s] of [[-15, -27, 11, 7.0, 1], [-3.5, -30, 12, 8.6, 2], [9, -27, 10, 6.2, 3], [20, -30, 13, 9.0, 4], [-28, -31, 13, 8.2, 5], [34, -31, 12, 7.2, 6]]) b.at([x, -0.3, z], {}, () => P.bukitKering(b, r, h, s));
    // lontar dan semak
    for (const [x, z, h, s] of [[-2.7, -4.6, 6.4, 1], [2.9, -6.4, 7.4, 2], [-9.8, -5.0, 6.8, 3], [7.0, -4.8, 6.6, 4], [10.8, -7.2, 7.6, 5], [16.4, -4.6, 6.4, 6], [-14.5, -7.0, 7.0, 7], [4.6, -8.6, 6.0, 8]]) place(b, 'pohon', [x, z], { style: 'lontar', h, seed: s });
    for (const [x, z, s] of [[-4.4, -5.6, 1.1], [1.0, -5.4, 0.9], [5.4, -6.4, 1.2], [9.2, -4.9, 0.9], [-12, -4.8, 1.1], [13.2, -6.2, 1.2]]) place(b, 'semak', [x, z], { s, leaf: [0.24, 0.30, 0.10], seed: Math.round(x * 3 + 60) });
    for (const [x, z, r, s] of [[-1.9, -1.9, 0.42, 3], [2.3, -2.4, 0.5, 5], [-8.4, -1.6, 0.45, 7], [6.4, -2.2, 0.38, 9], [10.2, -2.0, 0.5, 11], [15.6, -1.5, 0.4, 12]]) place(b, 'batu', [x, z], { r, col: [0.30, 0.255, 0.21], seed: s });
    b.at([POHON[0], F, POHON[1]], {}, () => P.pohonPanjat(b)); b.at([SARANG[0], F, SARANG[1]], {}, () => P.sarang(b)); b.at([KOTOR[0], F, KOTOR[1]], {}, () => P.kotoran(b));
    b.at([NASI[0], F, NASI[1]], {}, () => P.gunungNasi(b)); b.at([NASI[0] + 1.05, F, NASI[1] + 1.75], { ry: -0.22 }, () => P.papanBerat(b));
    // rumput: tinggi di belakang, rendah dan jarang di jalur tokoh
    for (let i = 0; i < 620; i++) { const x = -17 + rnd(i, 1) * 37, z = -1.3 - rnd(i, 2) ** 1.4 * 7.2; if (Math.hypot(x - NASI[0], z - NASI[1]) < 1.8) continue; P.tufa(b, x, z, 0.34 + rnd(i, 3) * 0.42, z > -4 ? 15 : 9, i); }
    for (let i = 0; i < 230; i++) { const x = -15 + rnd(i, 11) * 33, z = -0.9 + rnd(i, 12) * 4.6; if (Math.hypot(x - SARANG[0], z - SARANG[1]) < 1.7 || Math.hypot(x - NASI[0], z - NASI[1]) < 2.4 || Math.hypot(x - POHON[0], z) < 0.7 || Math.hypot(x - KOTOR[0], z - KOTOR[1]) < 0.9) continue; P.tufa(b, x, z, 0.07 + rnd(i, 13) * 0.10, 8, i + 900); }
    for (let i = 0; i < 70; i++) { const x = -14 + rnd(i, 21) * 32, z = -0.9 + rnd(i, 22) * 5, r = 0.02 + rnd(i, 23) * 0.05; if (Math.hypot(x - NASI[0], z - NASI[1]) > 2) b.addRock(x, F + r * 0.3, z, r, r * 0.6, r, [0.38, 0.30, 0.22], i, 8, 6); }
  },

  meshes: {
    ...K.KOMODO2_MESHES, ...TELUR_MESHES, daging: P.daging, tulang: P.tulang, lendir: P.lendir, genangan: P.genangan, ukur: P.tongkatUkur, label3m: P.label3m,
    lalat: (b) => { b.addSphere(0, 0, 0, 0.011, 0.009, 0.015, [0.03, 0.035, 0.04], [0.3, 0.2, 0], 8, 6); for (const s of [-1, 1]) b.addSphere(s * 0.013, 0.007, -0.004, 0.012, 0.002, 0.007, [0.6, 0.65, 0.7], [0.2, 0, 0], 8, 4); },
  },

  animate(ctx) {
    const { draw, mesh, life, t, p, shadow, at } = ctx, v = { ...PULAU, ...p }, B = {}, S = {};
    for (const n of Object.keys(HEWAN)) { const o = tempat(p, n); if (o.Ada < 0.5) continue; B[n] = basis(o, at); S[n] = pose(p, n, o); K.drawKomodo2(ctx, B[n], S[n], t); }

    // --- sarang
    const E = [SARANG[0], F + 0.0, SARANG[1]], putih = { ...ctx, draw: (m, M, o = {}) => draw(m, M, o.glow ? o : { ...o, ...(CANGKANG.some((k) => mesh[k] === m) ? { tint: TULISAN } : {}) }) };
    if (v.sarang > 0.5) {
      TELUR.forEach(([x, z, rz, ry], i) => draw(mesh.ay_telurRingan, at(E[0] + x, E[1] + 0.09 + P.tinggiSarang(x, z), E[2] + z, { ry, rz, s: 0.46 + rnd(i) * 0.05 }), { tint: TULISAN }));
      const h = clamp(v.tetas), buka = sm(0.36, 0.72, h);
      drawTelur(putih, at(E[0], E[1] - 0.015, E[2] + 0.10, { s: 0.56 }), { retak: clamp(h / 0.36), goyang: h > 0.02 && h < 0.45 ? 1 : 0, buka, cahaya: 0.35 * sm(0.05, 0.3, h) * (1 - buka) }, t);
      if (h > 0.45) { const u = sm(0.45, 0.95, h), s = 0.26; K.drawKomodo2(ctx, at(E[0], E[1] + lerp(-0.16, 0.115, u), E[2] + lerp(0.06, 0.09, u), { ry: 0.12 * Math.sin(t * 3), rx: -lerp(1.25, 0.72, u), s }), { usia: 0, tunduk: lerp(0, 0.75, u), toleh: 0.4 * Math.sin(t * 2.6) * u, mulut: 0.30 * Math.max(0, Math.sin(t * 5)) * u, tegak: 0.0, getar: 0.6 * (1 - u) }, t); }
    }

    // --- daging ditelan
    if (B.besar && v.makan > 0 && v.makan < 3) { const u = v.makan % 1, m = K.titikKomodo2(B.besar, S.besar, t, 'mulut'), a = K.titikKomodo2(B.besar, S.besar, t, 'moncong'), d = a.map((x, i) => x - m[i]), L = Math.hypot(...d), k = lerp(1.0, -0.75, sm(0.05, 0.85, u)); if (u < 0.86) draw(mesh.daging, K.bingkai(m.map((x, i) => x + (d[i] / L) * k * 0.55), d.map((x) => -x), [0, 1, 0], 0.80 - 0.25 * sm(0.45, 0.85, u))); }

    // --- muntah: tiap benda terbang dari mulut lalu mendarat dan diam
    if (B.besar && v.muntah > 0) {
      const m = K.titikKomodo2(B.besar, S.besar, t, 'moncong'), c = K.titikKomodo2(B.besar, S.besar, t, 'kepala'), ar = Math.atan2(m[0] - c[0], m[2] - c[2]), G = sm(0.25, 0.8, v.muntah);
      draw(mesh.genangan, at(m[0] + Math.sin(ar) * 0.62, F + 0.004, m[2] + Math.cos(ar) * 0.62, { ry: 1, s: [0.72 * G + 0.001, 1, 0.50 * G + 0.001] }));
      for (let i = 0; i < 40; i++) {
        const u = clamp((v.muntah - (i / 40) * 0.62) / 0.34); if (u <= 0) continue;
        const s = ar + (rnd(i, 1) - 0.5) * 1.1, r = 0.30 + rnd(i, 2) * 0.72, jenis = i % 8 === 3 ? 'daging' : i % 8 === 6 ? 'tulang' : 'lendir', dasar = F + (jenis === 'lendir' ? 0.03 : 0.10), y = lerp(m[1], dasar, u) + 0.34 * Math.sin(Math.PI * u) * (0.6 + rnd(i, 3) * 0.6), k = jenis === 'lendir' ? 0.035 + 0.045 * rnd(i, 4) : jenis === 'daging' ? 0.62 : 0.9;
        draw(mesh[jenis], at(m[0] + Math.sin(s) * r * u, y, m[2] + Math.cos(s) * r * u, { ry: s + rnd(i, 5) * 5, rx: jenis === 'lendir' ? 0 : (1 - u) * 7, s: jenis === 'lendir' ? [k * lerp(1, 1.5, u), k * lerp(1, 0.6, u), k * lerp(1, 1.5, u)] : k }));
      }
    }

    // --- tongkat ukur di depan komodo besar yang menghadap samping
    if (B.besar && v.ukur > 0.01) { const o = tempat(p, 'besar'), ek = K.titikKomodo2(B.besar, S.besar, t, 'ekor'), mc = K.titikKomodo2(B.besar, S.besar, t, 'moncong'), x0 = Math.min(ek[0], mc[0]), x1 = Math.max(ek[0], mc[0]), k = sm(0, 0.7, v.ukur), pop = sm(0.65, 0.9, v.ukur) * (1 + 0.25 * Math.sin(Math.PI * sm(0.65, 1, v.ukur))); draw(mesh.ukur, at(x0, F, o.Z + 0.75, { ry: Math.PI / 2, s: [1, 1, (k * (x1 - x0)) / 3 + 0.001] })); if (pop > 0.01) draw(mesh.label3m, at((x0 + x1) / 2, F + 1.05, o.Z, { s: 2.1 * pop })); }
    if (shadow) return;

    // --- bau, lalat, debu
    if (v.bau > 0) { for (let i = 0; i < 7; i++) { const u = (t * 0.28 + i / 7) % 1; life.halo(draw, KOTOR[0] + 0.24 * Math.sin(i * 2.4) + 0.10 * Math.sin(t * 2 + i + u * 5), F + 0.25 + u * 0.85, KOTOR[1] + 0.1 * Math.cos(i * 2), 0.07 + 0.10 * u, 0.16 * v.bau * Math.sin(Math.PI * u), [0.42, 0.62, 0.10]); } lalat(KOTOR[0], F + 0.45, KOTOR[1], 0.5); }
    function lalat(x, y, z, r) { for (let i = 0; i < 9; i++) { const a = t * (3 + i * 0.5) + i * 2.2; draw(mesh.lalat, at(x + Math.cos(a) * r * (0.5 + 0.5 * rnd(i, 3)), y + 0.16 * Math.sin(a * 1.7 + i), z + Math.sin(a) * r * 0.6, { ry: -a, s: 1.25 })); } }
    for (const n of Object.keys(B)) if ((S[n].kotor || 0) > 0.5) { const m = K.titikKomodo2(B[n], S[n], t, 'punggung'), s = tempat(p, n).Skala; lalat(m[0], m[1] + 0.6 * s, m[2], 0.28); for (let i = 0; i < 4; i++) { const u = (t * 0.5 + i / 4) % 1; life.halo(draw, m[0] + 0.10 * Math.sin(t * 2.5 + i * 2 + u * 4), m[1] + 0.05 + u * 0.55, m[2], 0.05 + 0.06 * u, 0.20 * Math.sin(Math.PI * u), [0.42, 0.62, 0.10]); } }
    if (v.debu > 0) for (const n of Object.keys(B)) { const o = tempat(p, n), s = o.Skala; if (!S[n].lari) continue; for (let i = 0; i < 12; i++) { const u = (t * 1.6 + i / 12) % 1, L = o.Maju - 0.45 * s - u * (0.8 + s); life.halo(draw, o.X + Math.sin(o.Hadap) * L + (rnd(i, 7) - 0.5) * 0.3 * s, F + (0.05 + 0.35 * u) * (0.4 + s * 0.6), o.Z + Math.cos(o.Hadap) * L + (rnd(i, 8) - 0.5) * 0.5 * s, (0.07 + 0.26 * u) * (0.35 + 0.65 * s), 0.20 * v.debu * (1 - u), [0.80, 0.60, 0.36]); } }
    life.birds(draw, t, { count: 5, y: 9.5, z: -21, size: 1.3, color: [0.10, 0.09, 0.09] }); life.clouds(draw, t, { count: 6, y: 13, z: -44, size: 2.0, spread: 90, speed: 0.4 });
    life.motes(draw, t, { count: 60, area: [-9, 16, 0.2, 3.0, -4, 3], size: 0.010, color: [1, 0.86, 0.55] });
  },

  crowd: [],

  lighting: {
    pk_siang: { base: 'vibrant_day', sunDir: [0.50, 0.72, 0.62], sunColor: [1.95, 1.62, 1.15], skyColor: [0.36, 0.56, 0.88], groundColor: [0.36, 0.28, 0.20], fogColor: [0.72, 0.84, 0.92], fogDensity: 0.006, skyTop: [0.05, 0.30, 0.78], skyHorizon: [0.62, 0.84, 0.94], sunScreen: [0.82, 0.90], exposure: 0.95, luma: [70, 205] },
    pk_senja: { base: 'golden_hour', sunDir: [0.60, 0.46, 0.55], sunColor: [2.30, 1.20, 0.52], skyColor: [0.34, 0.40, 0.72], groundColor: [0.26, 0.17, 0.16], fogColor: [0.98, 0.56, 0.32], fogDensity: 0.010, skyTop: [0.10, 0.17, 0.50], skyHorizon: [1.0, 0.50, 0.24], sunScreen: [0.24, 0.66], sunGlow: [1.0, 0.62, 0.26], exposure: 1.0, luma: [50, 195] },
  },

  shots: (() => {
    const S = (desc, lighting, sceneProps, camera, o = {}) => ({ desc, lighting, showCharacter: false, sceneProps, camera, ...o }), BR = -Math.PI / 2;
    const hidung = { besarAda: 1, besarX: 0.12, besarZ: -0.18, besarHadap: 0.02 };
    return {
      pk_menetas: S('dekat; telur retak, pecah, bayi komodo muncul (tetas 0.2>1). Hook', 'pk_senja', { tetas: ramp(0.20, 1, 0, 0.9) }, cam([0.10, 0.60, 3.30], [0.05, 0.52, 2.95], [0, 0.26, 1.2], [0, 0.30, 1.2], 56)),
      pk_intai: S('dekat rendah; bayi di telur, kepala komodo dewasa turun di belakangnya dan mulutnya terbuka', 'pk_senja', { tetas: 1, ...hidung, besarMaju: ramp(-0.62, 0, 0, 0.6, 'easeOut'), besarTunduk: ramp(-0.35, -0.05, 0.1, 0.6), besarMulut: ramp(0, 1, 0.42, 0.75), besarMarah: 0.8, lightScale: 0.95 }, cam([0.34, 0.40, 3.35], [0.26, 0.34, 3.0], [0.03, 0.50, 0.9], [0.03, 0.52, 0.9], 38)),
      pk_lari: S('sedang, kamera mengikuti dari samping; bayi berlari ke pohon, komodo dewasa mengejar', 'pk_senja', { bayiAda: 1, bayiX: -1.6, bayiHadap: BR, bayiLari: 1, bayiMaju: ramp(0.0, 3.0), bayiMulut: 0.25, besarAda: 1, besarX: 0.35, besarZ: 1.0, besarHadap: BR, besarLari: 1, besarMaju: ramp(0.0, 3.25), besarMulut: 0.55, besarMarah: 1, debu: 1 }, cam([-1.5, 0.62, 5.0], [-4.5, 0.60, 4.8], [-1.10, 0.42, 1.0], [-4.10, 0.42, 1.0], 31, { ease: 'linear', shake: 0.02 })),
      pk_gigit: S('dekat; rahang mengatup tepat di belakang ekor bayi', 'pk_senja', { bayiAda: 1, bayiX: -3.0, bayiHadap: BR, bayiLari: 1, bayiMaju: ramp(0.0, 1.9), besarAda: 1, besarX: -1.30, besarZ: 1.15, besarHadap: BR, besarLari: 1, besarMaju: ramp(0.0, 1.62), besarTunduk: 0.42, besarMulut: { from: 1, to: 0, start: 0.45, end: 0.62 }, besarMarah: 1, debu: 1 }, cam([-2.7, 0.42, 3.8], [-4.45, 0.40, 3.7], [-2.35, 0.32, 1.15], [-4.10, 0.30, 1.15], 36, { ease: 'linear', shake: 0.03 })),
      pk_panjat: S('sedang rendah; bayi memanjat batang, komodo dewasa tiba di bawah dan berdiri mencakar', 'pk_senja', { bayiAda: 1, bayiPanjat: ramp(0.35, 2.35, 0, 1), bayiLari: 0.6, besarAda: 1, besarX: -4.35, besarZ: 1.35, besarHadap: -2.24, besarMaju: ramp(0.0, 0.62, 0, 0.4), besarTegak: ramp(0, 0.85, 0.35, 0.65), besarMulut: ramp(0.2, 0.8, 0.5, 0.7), besarMarah: 1, besarTunduk: -0.3 }, cam([-3.9, 0.65, 5.4], [-4.1, 0.9, 5.2], [-5.6, 1.30, 0.2], [-5.6, 1.6, 0.2], 30)),
      pk_melorot: S('sedang; komodo dewasa berdiri di batang, cakarnya melorot turun, terlalu berat', 'pk_siang', { besarAda: 1, besarX: -5.05, besarZ: 0.92, besarHadap: -2.24, besarTegak: { from: 1, to: 0.05, start: 0.45, end: 0.85 }, besarMaju: ramp(0.08, 0, 0.45, 0.85), besarGetar: ramp(1, 0, 0.4, 0.6), besarTunduk: -0.5, besarMarah: ramp(0.8, 0.1, 0.4, 0.8), bayiAda: 1, bayiDahan: 0.40, bayiBalik: 0 }, cam([-3.1, 1.0, 5.6], [-3.2, 1.0, 5.4], [-5.2, 1.35, 0.3], [-5.2, 1.15, 0.3], 30)),
      pk_dahan: S('dekat; bayi di dahan menoleh ke bawah, aman, lidah menjulur', 'pk_siang', { bayiAda: 1, bayiDahan: ramp(0.36, 0.48, 0, 0.5), bayiTunduk: ramp(0, 0.7, 0.35, 0.6), bayiToleh: 0.55, bayiLidah: ramp(0, 1, 0.5, 0.7) }, cam([-3.7, 3.75, 2.6], [-3.8, 3.65, 2.3], [-4.65, 3.32, 0.2], [-4.65, 3.32, 0.2], 40)),
      pk_dari_atas: S('jauh, dari atas dahan; komodo dewasa mondar-mandir di bawah menatap ke atas', 'pk_siang', { bayiAda: 1, bayiDahan: 0.52, bayiTunduk: 0.8, besarAda: 1, besarX: -3.5, besarZ: 6.3, besarHadap: 3.45, besarMaju: ramp(0, 0.6), besarTunduk: -0.9, besarLidah: 1 }, cam([-4.9, 5.0, -1.9], [-4.85, 4.9, -1.8], [-4.5, 1.6, 1.8], [-4.5, 1.6, 1.8], 27)),
      pk_lapar: S('dekat; bayi lapar di dahan, badannya gemetar, menatap tanah', 'pk_siang', { bayiAda: 1, bayiDahan: 0.46, bayiTunduk: ramp(0.1, 0.9, 0.1, 0.5), bayiToleh: 0.35, bayiGetar: ramp(0, 1, 0.45, 0.6), bayiMata: ramp(1, 0.55, 0.3, 0.6) }, cam([-3.6, 3.45, 1.95], [-3.65, 3.40, 1.7], [-4.68, 3.32, 0.2], [-4.68, 3.32, 0.2], 42)),
      pk_turun: S('sedang; bayi turun di batang dengan kepala di bawah', 'pk_siang', { bayiAda: 1, bayiPanjat: ramp(-2.5, -0.65), bayiLari: 0.3, bayiTunduk: -0.5, bayiToleh: ramp(-0.5, 0.5) }, cam([-4.0, 1.55, 3.9], [-4.1, 0.95, 3.7], [-5.7, 1.75, 0.2], [-5.7, 0.95, 0.2], 36)),
      pk_guling: S('dekat; bayi berguling di kotoran sampai badannya cokelat (kotor 0>1)', 'pk_siang', { bayiAda: 1, bayiX: ramp(3.62, 4.30, 0.05, 0.9), bayiY: 0.15, bayiZ: 1.42, bayiHadap: 0.35, bayiGuling: { from: 0, to: -12.566, start: 0.05, end: 0.95 }, bayiKotor: ramp(0, 1, 0.12, 0.75), bayiMata: 0.4 }, cam([4.35, 0.95, 3.9], [4.25, 0.85, 3.55], [4.0, 0.26, 1.25], [4.0, 0.26, 1.25], 46)),
      pk_endus: S('dekat; komodo dewasa mengendus bayi yang penuh kotoran, lidahnya hampir menyentuh', 'pk_siang', { bayiAda: 1, bayiX: 4.75, bayiZ: 1.55, bayiHadap: 1.15, bayiKotor: 1, bayiGetar: 0.5, bayiTunduk: 0.2, besarAda: 1, besarX: 6.94, besarZ: 1.5, besarHadap: BR, besarMaju: ramp(0, 0.31, 0, 0.6), besarTunduk: 0.62, besarLidah: ramp(0, 1, 0.35, 0.5) }, cam([5.35, 0.62, 4.3], [5.3, 0.55, 3.95], [5.18, 0.34, 1.5], [5.16, 0.34, 1.5], 36)),
      pk_jijik: S('sedang; komodo dewasa tersentak jijik lalu berbalik pergi, bayi melirik', 'pk_siang', { bayiAda: 1, bayiX: 4.75, bayiZ: 1.55, bayiHadap: 1.15, bayiKotor: 1, bayiToleh: 0.2, besarAda: 1, besarX: 6.75, besarZ: 1.5, besarHadap: BR, besarBelok: { from: 0, to: 2.7, start: 0.34, end: 0.80, ease: 'easeInOut' }, besarPutar: { from: 1, to: 0, start: 0.76, end: 0.90 }, besarMaju: ramp(0, 0.5, 0.81, 1), besarTunduk: { from: 0.4, to: -0.9, start: 0.02, end: 0.14 }, besarMulut: { from: 0, to: 0.55, start: 0.05, end: 0.2 }, besarMata: ramp(1, 0.15, 0.03, 0.12), besarGetar: ramp(0.8, 0, 0.3, 0.45) }, cam([5.6, 0.85, 5.9], [5.7, 0.85, 5.6], [5.45, 0.50, 1.4], [5.65, 0.50, 1.4], 31)),
      pk_tumbuh: S('jauh; bayi tumbuh menjadi komodo dewasa di depan mata', 'pk_siang', { bayiAda: 1, bayiX: 7.6, bayiZ: 1.2, bayiHadap: 0.75, bayiSkala: { from: 0.26, to: 1, start: 0.08, end: 0.85, ease: 'easeInOut' }, bayiUsia: { from: 0, to: 1, start: 0.08, end: 0.85, ease: 'easeInOut' }, bayiTunduk: ramp(0.3, -0.5, 0.1, 0.9), bayiLidah: ramp(0, 1, 0.85, 0.9) }, cam([8.4, 0.55, 3.7], [8.75, 0.90, 5.6], [7.65, 0.18, 1.3], [7.85, 0.48, 1.4], 36)),
      pk_tiga_meter: S('jauh, dari samping; komodo sepanjang 3 m dengan tongkat ukur (ukur 0>1)', 'pk_siang', { besarAda: 1, besarX: 7.9, besarZ: 1.0, besarHadap: Math.PI / 2, besarToleh: ramp(0, 0.5, 0.5, 0.8), besarLidah: 0.8, ukur: ramp(0, 1, 0, 0.42) }, cam([7.75, 0.95, 7.7], [7.75, 0.9, 7.3], [7.62, 0.66, 1.2], [7.62, 0.66, 1.2], 26)),
      pk_gigi: S('sangat dekat; mulut terbuka, gigi bergerigi bertepi jingga (besi)', 'pk_siang', { besarAda: 1, besarX: 7.6, besarZ: 0.6, besarHadap: 0.95, besarMulut: ramp(0.25, 0.85, 0, 0.5), besarTunduk: -0.1 }, cam([8.95, 0.60, 2.55], [8.92, 0.62, 2.30], [8.52, 0.49, 1.25], [8.55, 0.50, 1.28], 62, { aperture: 0.05 })),
      pk_buru: S('dekat rendah; komodo dewasa berjalan ke arah kamera sambil menjulurkan lidah, mencari mangsa', 'pk_siang', { besarAda: 1, besarX: 7.2, besarZ: -0.7, besarHadap: 0.12, besarMaju: ramp(0, 1.1), besarTunduk: 0.15, besarLidah: 1, besarMarah: 0.8 }, cam([7.75, 0.42, 4.7], [7.75, 0.40, 4.5], [7.38, 0.42, 0.6], [7.42, 0.42, 1.0], 36)),
      pk_ancam: S('dekat rendah; komodo lawan yang lebih besar mengancam ke arah kamera', 'pk_siang', { lawanAda: 1, lawanX: 6.6, lawanZ: -0.4, lawanHadap: 0.30, lawanMaju: ramp(0, 0.75), lawanMarah: 1, lawanMulut: ramp(0.1, 1, 0.15, 0.5), lawanTunduk: -0.1 }, cam([7.55, 0.36, 4.0], [7.5, 0.36, 3.7], [7.05, 0.58, 0.9], [7.08, 0.60, 1.2], 38, { shake: 0.015 })),
      pk_sepi: S('jauh, senja, dari belakang; komodo betina menatap savana kosong sampai ke laut, tidak ada komodo lain', 'pk_senja', { besarAda: 1, besarX: -1.5, besarZ: 1.5, besarHadap: 2.75, besarToleh: ramp(0.6, -0.6, 0.1, 0.9), besarTunduk: -0.55 }, cam([-1.9, 1.35, 6.6], [-1.9, 1.7, 7.2], [-1.1, 1.0, -2], [-1.1, 1.1, -2], 28)),
      pk_makan: S('dekat; komodo menelan paha daging besar satu per satu (makan 0>3)', 'pk_siang', { besarAda: 1, besarX: 7.4, besarZ: 0.9, besarHadap: 1.0, besarMulut: 0.80, besarTunduk: -0.35, besarPerut: ramp(0, 0.7, 0.2, 1), makan: ramp(0.02, 2.9) }, cam([9.35, 0.85, 4.4], [9.25, 0.85, 4.1], [8.0, 0.50, 1.25], [7.95, 0.50, 1.25], 34)),
      pk_kenyang: S('sedang, dari samping; perut menggembung hampir menyentuh tanah', 'pk_siang', { besarAda: 1, besarX: 6.9, besarZ: 1.0, besarHadap: 1.35, besarPerut: ramp(0.55, 1.15, 0, 0.6), besarMaju: ramp(0, 0.35), besarMata: 0.55, besarLidah: ramp(0, 1, 0.6, 0.8) }, cam([7.6, 0.6, 5.5], [7.6, 0.55, 5.1], [7.1, 0.40, 1.1], [7.2, 0.40, 1.1], 33)),
      pk_nasi: S('jauh; orang kecil di depan gunungan nasi 48 kg', 'pk_siang', {}, cam([13.45, 1.35, 8.6], [13.4, 1.4, 7.9], [13.15, 1.22, 0.8], [13.15, 1.22, 0.8], 32), { showCharacter: true, character: 'hero_streetwear', heroPosition: [12.15, 0.056, 2.0], mood: 'surprised' }),
      pk_lambat: S('sedang; komodo kekenyangan berjalan berat, lawan yang lebih besar muncul di belakangnya', 'pk_siang', { besarAda: 1, besarX: 7.7, besarZ: 1.5, besarHadap: 0.55, besarPerut: 1.15, besarMaju: ramp(0, 0.40), besarMata: ramp(0.5, 1, 0.6, 0.7), besarToleh: ramp(0, -0.9, 0.6, 0.8), lawanAda: 1, lawanX: 5.9, lawanZ: -1.7, lawanHadap: 0.62, lawanMaju: ramp(0, 1.1), lawanMarah: 1, lawanMulut: ramp(0, 0.6, 0.45, 0.7) }, cam([8.5, 0.80, 6.0], [8.4, 0.80, 5.7], [7.3, 0.62, 1.2], [7.3, 0.62, 1.2], 33)),
      pk_muntah: S('sedang; komodo memuntahkan semua isi perutnya, versi kartun (muntah 0>1)', 'pk_siang', { besarAda: 1, besarX: 7.0, besarZ: 1.0, besarHadap: 1.2, besarMulut: ramp(0.2, 1, 0, 0.12), besarMata: ramp(1, 0.1, 0.02, 0.12), besarPerut: { from: 1.15, to: 0, start: 0.1, end: 0.8 }, besarGetar: 0.8, besarTunduk: ramp(-0.3, 0.12, 0, 0.15), muntah: ramp(0, 1, 0.08, 0.95) }, cam([8.5, 0.85, 5.9], [8.55, 0.8, 5.5], [8.05, 0.45, 1.3], [8.1, 0.45, 1.3], 30)),
      pk_kabur: S('jauh; komodo yang kini ringan melesat pergi, debu mengepul', 'pk_siang', { besarAda: 1, besarX: 6.4, besarZ: 1.2, besarHadap: Math.PI / 2, besarLari: 1, besarMaju: ramp(0, 4.6), lawanAda: 1, lawanX: 4.4, lawanZ: 0.2, lawanHadap: Math.PI / 2, lawanMarah: 1, lawanMulut: 0.7, debu: 1 }, cam([7.6, 0.75, 6.8], [12.0, 0.75, 6.6], [6.9, 0.55, 1.1], [11.4, 0.55, 1.1], 27, { ease: 'linear', shake: 0.015 })),
      pk_sendiri: S('jauh, senja; komodo betina sendirian di samping sarang di savana luas', 'pk_senja', { besarAda: 1, besarX: -1.55, besarZ: 0.5, besarHadap: 0.95, besarToleh: ramp(-0.6, 0.5, 0.1, 0.8), besarTunduk: -0.4 }, cam([0.4, 1.3, 7.6], [0.2, 1.2, 6.8], [-0.45, 1.05, -1], [-0.45, 0.95, -1], 29)),
      pk_betina: S('dekat, senja; wajah komodo betina menunduk ke telurnya', 'pk_senja', { besarAda: 1, besarX: -1.35, besarZ: 0.72, besarHadap: 1.12, besarTunduk: ramp(-0.3, 0.45, 0.1, 0.6), besarMata: ramp(1, 0.6, 0.5, 0.8) }, cam([0.85, 0.75, 3.9], [0.75, 0.7, 3.6], [-0.38, 0.42, 1.15], [-0.32, 0.38, 1.15], 40)),
      pk_telur: S('sedang, senja; sarang penuh telur dilihat dari atas, belum retak', 'pk_senja', {}, cam([0.35, 1.75, 3.3], [0.2, 1.35, 3.0], [0, 0.10, 1.1], [0, 0.14, 1.1], 40)),
      pk_retak: S('dekat, senja; telur bergoyang dan retak. Akhirnya sama persis dengan awal pk_menetas', 'pk_senja', { tetas: ramp(0, 0.20, 0.1, 1) }, cam([0.0, 0.85, 3.9], [0.10, 0.60, 3.30], [0, 0.18, 1.2], [0, 0.26, 1.2], 56)),
    };
  })(),
};
