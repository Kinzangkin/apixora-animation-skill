// Palung Laut: perjalanan dari kapal di permukaan sampai dasar palung terdalam. Satu dunia, enam ruang lewat `zona`:
// 0 permukaan (kapal riset, laut siang) · 1 kolom air (Bori melayang di x 0, z 0; `turun` menggulirkan air) · 2 bangkai Titanic
// 3 dasar palung · 4 potongan palung (1 satuan = 1 km, dasar y 0, permukaan y 11) · 5 jempol raksasa dan mobil.
import { mat4 } from '../../engine/math.js';
import { GLOW, sheet } from '../props/bumi_kit.js';
import { mobil } from '../props/kota_kit.js';
import { BIO, MAKHLUK, lantai, noise } from '../props/laut_kit.js';
import { xform } from '../props/life.js';
import { PALUNG, SAMPAH, haluan, jempol, kapalRiset, kapalSelam, ombak, panah, paus, teripang, udang } from '../props/palung_kit.js';
import { mix, mul, rnd } from '../props/parts.js';

const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, fr = (v) => v - Math.floor(v), lerp = (a, b, u) => a + (b - a) * u;
const BLUE = [0.45, 0.80, 1.0], PRESS = [1.0, 0.30, 0.10], PUSH = [0.20, 1.0, 0.85], LAMP = [1.0, 0.90, 0.66], P_SEA = 24, SCROLL = 26;
const DECK = 0.95;

// ---------- dasar laut ----------
const tanah = (x, z) => (noise(x * 0.5, z * 0.5) - 0.5) * 0.30 * ease(0.8, 3, Math.hypot(x, z)) + (noise(x * 2.4, z * 2.4, 4) - 0.5) * 0.05 + 7.5 * ease(8, 20, Math.abs(x) + noise(z * 0.3, 2) * 3) + 3.2 * ease(10, 24, -z);
const lumpur = (x, z, y) => { const n = noise(x * 1.4, z * 1.4, 8), g = noise(x * 6, z * 6, 2); return mul(mix(mix([0.33, 0.27, 0.19], [0.45, 0.38, 0.27], n), [0.13, 0.13, 0.15], ease(0.6, 3, y)), 0.82 + g * 0.3); };
const SAMPAHKU = [['botol', -0.95, 0.75, 0.5, 1.25], ['bungkus', 0.95, 0.95, -0.3, 1.0], ['kaleng', 1.45, -0.35, 0.9, 1.3], ['gelas', -1.55, -0.55, -0.6, 1.25], ['bungkus', -0.35, 1.45, 1.1, 0.9], ['botol', 0.65, -1.35, 2.3, 1.2], ['botol', 2.2, -1.9, 0.2, 1.2], ['bungkus', -2.1, 0.55, 0.4, 1], ['kaleng', -0.75, -1.75, 0.2, 1.3], ['gelas', 1.9, 0.75, 1.2, 1.2], ['bungkus', 0.15, -2.6, 0.2, 1.2], ['botol', -2.6, -2.2, 1.2, 1.3]];
const CREEP = [[-1.9, 1.3, 0.6, 1], [1.6, 1.75, 2.6, 2], [-0.9, -1.4, -0.4, 3], [2.6, -1.0, 1.4, 4], [-3.0, -0.9, 2.9, 5]];

// ---------- potongan palung ----------
const TOP = 11, half = (y, s) => 0.42 + 0.34 * y ** 0.95 + (noise(y * 0.9, s * 5) - 0.5) * 0.9 * ease(0, 2, y) + (noise(y * 4, s * 9) - 0.5) * 0.22 + 7 * ease(7.4, 8.6, y);
const air = (y) => { const u = clamp(y / TOP); return u > 0.90 ? mix([0.012, 0.10, 0.22], [0.09, 0.50, 0.66], (u - 0.90) * 10) : mix([0.0016, 0.004, 0.014], [0.012, 0.10, 0.22], (u / 0.90) ** 2.2); };

const part = (mesh, id) => mesh[id];
const kits = {}; for (const [k, src] of [['siput', PALUNG.siput], ['kantong', PALUNG.kantong], ['pemancing', MAKHLUK.pemancing], ['ubur', MAKHLUK.ubur], ['lentera', MAKHLUK.lentera]]) for (const [m, fn] of Object.entries(src.meshes)) kits[`${k}_${m}`] = fn;
const of = (mesh, id, src) => Object.fromEntries(Object.keys(src.meshes).map((k) => [k, part(mesh, `${id}_${k}`)]));

// Anglerfish: only its lure shows (ikan 0..0.35), then the head swims out of the black (1 = mouth open above Bori).
const fishBase = (k, t) => { const u = ease(0.35, 0.9, k), s = 1.75; return xform([lerp(-2.3, -1.25, u) + Math.sin(t * 0.8) * 0.05, lerp(2.0, 1.72, u) + Math.sin(t * 1.3) * 0.06, lerp(-3.2, -1.7, u)], { ry: -0.62 + Math.sin(t * 1.1) * 0.04, rz: -0.08, s }); };
const lure = (m) => { const [x, y, z] = MAKHLUK.pemancing.lure; return [0, 1, 2].map((r) => m[r] * x + m[4 + r] * y + m[8 + r] * z + m[12 + r]); };
/** Plastic bag: drifts in from the right, stays in the light in front of Bori. */
const bagPos = (k, t) => [lerp(3.4, 0.95, ease(0, 1, k)) + Math.sin(t * 0.6) * 0.06, 1.05 + Math.sin(t * 0.9) * 0.09 + (1 - ease(0, 1, k)) * 0.5, lerp(-1.6, 0.25, ease(0, 1, k))];

const cam = (from, to, lookFrom, lookTo, lensMm, o = {}) => ({ from, to, lookFrom, lookTo, lensMm, aperture: 0.03, ...o });
const bori = (o = {}) => ({ character: 'bori', heroPosition: [0, 0, 0], mood: 'float', ...o, characterProps: { bentuk: 'selam', kayuh: 1, ...o.characterProps } });
const berdiri = (o = {}) => bori({ ...o, characterProps: { kayuh: 0, ...o.characterProps } });

export default {
  id: 'palung_laut',
  title: 'Palung Laut',
  desc: 'dari kapal riset di permukaan sampai dasar palung terdalam lewat `zona`: 0 permukaan, 1 kolom air (ikan, paus, pemangsa berumpan, ikan siput, panah tekanan), 2 bangkai Titanic, 3 dasar palung (lampu, kantong plastik, sampah, kapal selam), 4 potongan palung berskala dengan Gunung Everest, 5 mobil di atas kuku jempol',
  freeHeight: true,
  snowFrom: 99,
  safeZone: { xMin: -8, xMax: 11, zMin: -3, zMax: 8 },
  sceneProps: ['zona', 'turun', 'dangkal', 'ubur', 'ikan', 'siput', 'besar', 'xray', 'tekan', 'balas', 'ceburan', 'lampu', 'debu', 'kantong', 'samar', 'sampah', 'selam', 'titik', 'gunung', 'mobil'],
  getLamps(t, p) {
    const z = Math.round(p.zona ?? 1), L = p.lampu ?? 1;
    if (z === 0 || z === 4) return [];
    if (z === 5) return [[-1.5, 3.2, 3.2, 1.2], [2.5, 2.2, 2.5, 0.8]];
    if (z === 2) return [[1.2, 2.4, 3.2, 2.2 * L], [4.0, 4.4, 2.6, 2.6 * L], [-1.5, 1.6, 2.2, 1.3 * L], [6.2, 5.5, 1.5, 1.6 * L]];
    if (z === 3) { const b = bagPos(p.kantong ?? 0, t), s = p.selam ?? 0; return [[0, 1.7, 1.2, 1.1 * L], (p.kantong ?? 0) > 0.02 ? [b[0] - 0.4, b[1] + 0.5, b[2] + 1.0, 0.20 * L] : [0.6, 0.8, 1.6, 0.5 * L], [0.2, 0.9, 0.9, 0.7 * L], s > 0.01 ? [-1.6, 2.6, 0.4, 0.9 * s] : [0, 2.4, -2.2, 0.6 * L]]; }
    const f = (p.ikan ?? 0) > 0.01 ? lure(fishBase(p.ikan, t)) : null, s = (p.siput ?? 0) > 0.005 ? [lerp(2.6, -2.6, p.siput), 1.5, 1.3, 0.9] : null;
    return [[0.1, 1.9, 1.4, 1.0 * L], f ? [f[0], f[1], f[2] + 0.35, 1.1 + 0.5 * ease(0.35, 0.9, p.ikan)] : (p.besar ?? 0) > 0.01 ? [-0.3, 2.2, 2.4, 1.0] : [0, -50, 0, 0], s || [-1.5, 0.8, 1.6, 0.25 * L], f && p.ikan > 0.4 ? [-0.2, 0.5, 1.3, 0.8 * ease(0.4, 0.9, p.ikan)] : [0, -50, 0, 0]];
  },

  build() {}, // enam ruang yang saling menggantikan: semuanya digambar di animate()

  meshes: {
    ...kits,
    kapal: (b) => kapalRiset(b),
    laut: ombak(P_SEA, 9, -46, 0.20, 1),
    cahayaAir: (b) => { for (let i = 0; i < 9; i++) { const x = -4 + i + rnd(i, 1), w = 0.25 + rnd(i, 2) * 0.55, tilt = 0.9; sheet(b, 3, 14, (u, v) => [x + (u - 0.5) * w * (1 + v * 1.8) + v * tilt, 9 - v * 11, -4 - rnd(i, 3) * 3], (u, v) => mul([0.30, 0.62, 0.72], (1 - v) ** 1.4 * (u > 0.2 && u < 0.8 ? 0.22 : 0)), GLOW, [0, 0, -99]); } },
    paus, haluan, selam: kapalSelam, jempol,
    ikan: (b) => { b.at([0, 0, 0], { s: [1, 0.38, 0.2] }, () => b.addGlobe(0, 0, 0, 0.16, (la, lo, d) => ({ h: -Math.max(0, -d[0]) * 0.25, col: mix([0.60, 0.68, 0.74], [0.05, 0.16, 0.26], ease(-0.1, 0.45, d[1])) }), 20, 12, [0.18, 0.5, 0])); for (const s of [-1, 1]) { b.addTri([-0.12, 0, 0], [-0.24, s * 0.075, 0], [-0.17, 0, 0], [0.30, 0.38, 0.44], [0.4, 0, 0]); b.addSphere(0.105, 0.012, s * 0.021, 0.013, 0.013, 0.008, [0.01, 0.01, 0.01], [0.1, 0, 0], 8, 6); } },
    serpih: (b) => b.addSphere(0, 0, 0, 1, 1, 1, [0.62, 0.72, 0.80], [0.9, 0, 0.35], 8, 6),
    tekan: panah(PRESS), balas: panah(PUSH),
    dasar(b) { lantai(b, 0, 0, tanah, lumpur, 34, [0.95, 0, 0, 'tanah']); for (let i = 0; i < 34; i++) { const a = i * 2.4, q = 2.6 + rnd(i, 1) * 8, x = Math.cos(a) * q, z = Math.sin(a) * q * 0.8 - 1.5, r = 0.10 + rnd(i, 2) ** 3 * 0.8; if (z > 1.2) continue; b.addRock(x, tanah(x, z) + r * 0.2, z, r * 1.3, r * 0.8, r, [0.20, 0.18, 0.17], i + 1, 14, 9); } },
    dasarKapal(b) { const H = (x, z) => (noise(x * 0.4, z * 0.4, 6) - 0.5) * 0.7 + (noise(x * 2, z * 2, 1) - 0.5) * 0.08 + 1.3 * Math.exp(-((z + 2.6) ** 2) / 5) * ease(9.5, 3, x); lantai(b, 1, -1, H, (x, z, y) => mul(lumpur(x, z, 0), 0.8), 34, [0.95, 0, 0, 'tanah']); for (let i = 0; i < 26; i++) { const x = -5 + rnd(i, 1) * 13, z = 0.9 + rnd(i, 2) * 2.6; if (Math.abs(x) < 1.2) continue; b.at([x, H(x, z) + 0.05, z], { ry: rnd(i, 3) * 6, rz: (rnd(i, 4) - 0.5) * 0.5 }, () => b.addBevelBox(0, 0, 0, 0.2 + rnd(i, 5) * 0.9, 0.05, 0.12 + rnd(i, 6) * 0.4, mix([0.10, 0.06, 0.04], [0.34, 0.15, 0.05], rnd(i, 7)), [0.95, 0, 0, 'polos'], 0.015)); } },
    ...Object.fromEntries(Object.entries(SAMPAH)), udang,
    ...Object.fromEntries([1, 2, 3].map((s) => [`teripang${s}`, (b) => teripang(b, s)])),
    sorot: (b) => b.addLightCone(4.4, 0.05, 1.25, LAMP, 0.20),
    awan: (b) => b.addSphere(0, 0, 0, 1, 1, 1, [0.55, 0.47, 0.36], [1, 0, 0.9], 20, 14),
    // potongan
    palung(b) {
      sheet(b, 2, 90, (u, v) => [-12 + u * 24, -1.5 + v * (TOP + 1.5), -1.2], (u, v) => air(-1.5 + v * (TOP + 1.5)), [1, 0, 1], [0, 5, -99]);
      for (const s of [-1, 1]) {
        sheet(b, 46, 190, (u, v) => { const y = -1.6 + v * 11.3, w = y < 0 ? 0 : half(y, s); return [s * (w + (13 - w) * u ** 1.6), y, 0.0 + 0.16 * noise(u * 20, y * 3, s) - 0.7 * (1 - u) ** 14]; }, (u, v) => { const y = -1.6 + v * 11.3, l = y + Math.sin(u * 5 + s) * 0.25 + noise(u * 9, y * 1.5, s) * 0.5, band = noise(Math.floor(l * 3.2), 3, s), n = noise(u * 40, y * 9, s * 3); return mul(mix(mix([0.050, 0.052, 0.085], [0.13, 0.105, 0.115], band), [0.20, 0.15, 0.13], ease(0.6, 0.9, n) * 0.6), (0.55 + 0.6 * clamp(y / 9)) * (1 + 0.9 * Math.exp(-u * 26))); }, [0.95, 0, 0.35, 'polos'], [0, 5, -99]);
      }
      sheet(b, 90, 30, (u, v) => { const x = -13 + u * 26; return [x, -7 + v * 7.02 + (v > 0.95 ? 0.14 * noise(x * 1.8, 3) + 0.03 * x * x * 0.2 : 0), 2.3]; }, (u, v) => mul([0.085, 0.075, 0.085], 0.45 + 0.55 * v + 0.4 * noise(u * 30, v * 14)), [0.95, 0, 0.35, 'polos'], [0, -3, -99]);
      for (let i = 1; i <= 10; i++) sheet(b, 40, 1, (u, v) => { const w = Math.min(4.2, half(i, 1) + 0.2); return [(u - 0.5) * 2 * w, i + v * 0.022, -0.9]; }, (u) => (Math.floor(u * 40) % 2 ? [0.12, 0.42, 0.55] : [0, 0, 0]), [1, 0, 1], [0, 5, -99]);
    },
    garisAir: (b) => sheet(b, 80, 1, (u, v) => [-12 + u * 24, TOP - 0.05 + v * 0.09 + 0.03 * Math.sin(u * 90), -1.1], () => [0.75, 0.95, 1.0], [1, 0, 1], [0, 5, -99]),
    everest(b) {
      const H = (x, z) => { const r = Math.hypot(x * 0.92, z * 1.25), a = Math.atan2(z, x), ridge = 0.62 * Math.abs(Math.sin(a * 2.5 + 0.7 + noise(r, a) * 0.7)) + 0.38 * Math.abs(Math.sin(a * 5.5 + r * 0.8)); return Math.max(0, 8.85 - r * (2.35 + ridge * 1.15) + (noise(x * 2.1, z * 2.1) - 0.5) * 1.1 * ease(0, 0.8, r) + (noise(x * 6, z * 6, 5) - 0.5) * 0.4 * ease(0, 0.5, r)); };
      sheet(b, 130, 130, (u, v) => { const x = (u - 0.5) * 7.2, z = (v - 0.5) * 5; return [x, H(x, z), z]; }, (u, v) => { const x = (u - 0.5) * 7.2, z = (v - 0.5) * 5, y = H(x, z), n = noise(x * 5, z * 5, 3); return mix(mix([0.10, 0.10, 0.13], [0.26, 0.24, 0.25], n), [0.80, 0.86, 0.92], ease(4.6, 6.2, y + (n - 0.5) * 3.2)); }, [0.85, 0, 0.10, 'polos'], (p) => [p[0], p[1] - 9, p[2]]);
    },
    mobil: (b) => mobil(b, { col: [0.62, 0.05, 0.03] }),
  },

  animate(c) {
    const z = Math.round(c.p.zona ?? 1);
    [permukaan, kolom, bangkai, dasar, potongan, jempolMobil][z]?.(c);
  },

  lighting: {
    pl_siang: { base: 'vibrant_day', sunDir: [0.45, 0.62, 0.72], fogDensity: 0.004, skyTop: [0.09, 0.36, 0.78], skyHorizon: [0.70, 0.86, 0.95], charBoost: 0.75, exposure: 0.98, luma: [60, 205] },
    pl_biru: { base: 'vibrant_day', emissive: 1, sunDir: [0.15, 0.95, 0.35], sunColor: [0.72, 1.05, 1.15], skyColor: [0.16, 0.46, 0.62], groundColor: [0.02, 0.10, 0.17], fogColor: [0.02, 0.24, 0.40], fogDensity: 0.040, skyTop: [0.10, 0.60, 0.78], skyHorizon: [0.012, 0.17, 0.34], sunGlow: [0, 0, 0], sunDisc: [0.5, 0.9, 0], lampColor: LAMP, lampGlow: 0.5, exposure: 1.02, charBoost: 0.62, charRim: 0.8, luma: [35, 170] },
    pl_senja: { base: 'storm_night', emissive: 1, stars: 0, sunDir: [0.1, 0.95, 0.35], sunColor: [0.20, 0.38, 0.52], skyColor: [0.07, 0.19, 0.32], groundColor: [0.01, 0.04, 0.08], fogColor: [0.006, 0.06, 0.13], fogDensity: 0.045, skyTop: [0.012, 0.16, 0.30], skyHorizon: [0.003, 0.028, 0.075], lampColor: LAMP, lampGlow: 0.95, exposure: 1.08, charBoost: 0.50, charRim: 0.9, luma: [12, 130] },
    pl_gelap: { base: 'pitch_dark', stars: 0, emissive: 1, sunDir: [-0.25, 0.75, 0.6], sunColor: [0.10, 0.15, 0.23], skyColor: [0.055, 0.10, 0.17], groundColor: [0.02, 0.03, 0.05], fogColor: [0.002, 0.008, 0.022], fogDensity: 0.050, skyTop: [0.001, 0.006, 0.018], skyHorizon: [0.003, 0.014, 0.036], lampColor: LAMP, lampGlow: 1.5, exposure: 1.15, charBoost: 0.45, charRim: 0.9, luma: [4, 100] },
    pl_umpan: { base: 'pitch_dark', stars: 0, emissive: 1, sunDir: [-0.25, 0.75, 0.6], sunColor: [0.06, 0.12, 0.18], skyColor: [0.035, 0.08, 0.12], groundColor: [0.01, 0.02, 0.03], fogColor: [0.001, 0.006, 0.016], fogDensity: 0.050, skyTop: [0.0006, 0.003, 0.010], skyHorizon: [0.002, 0.008, 0.022], lampColor: [0.50, 0.95, 0.92], lampGlow: 1.7, exposure: 1.18, charBoost: 0.38, charRim: 0.9, luma: [2, 95] },
    pl_diagram: { base: 'vibrant_day', emissive: 1, sunDir: [0.55, 0.55, 0.65], sunColor: [0.95, 0.98, 1.05], skyColor: [0.20, 0.28, 0.38], groundColor: [0.08, 0.09, 0.13], fogDensity: 0, skyTop: [0.20, 0.52, 0.85], skyHorizon: [0.75, 0.88, 0.95], charBoost: 0.8, luma: [12, 190] },
    pl_jempol: { base: 'storm_night', emissive: 1, stars: 0, sunDir: [-0.35, 0.72, 0.62], sunColor: [1.0, 1.05, 1.12], skyColor: [0.16, 0.27, 0.40], groundColor: [0.05, 0.07, 0.12], fogDensity: 0.004, fogColor: [0.01, 0.05, 0.10], skyTop: [0.010, 0.085, 0.19], skyHorizon: [0.004, 0.030, 0.08], lampColor: [1, 0.82, 0.62], lampGlow: 0.55, exposure: 1.04, luma: [15, 150] },
  },

  shots: {
    // permukaan
    pl_kapal: { desc: 'jauh; Bori di buritan kapal riset, laut siang terbuka', lighting: 'pl_siang', ...berdiri({ heroPosition: [-3.2, DECK, 0.9], mood: 'wave' }), sceneProps: { zona: 0 }, camera: cam([-5.4, 2.0, 11.5], [-4.0, 2.0, 9.0], [-2.2, 2.6, 0], [-2.7, 2.2, 0], 34, { aperture: 0 }) },
    pl_kapal_cu: { desc: 'dekat; Bori di geladak, siap menyelam', lighting: 'pl_siang', ...berdiri({ heroPosition: [-3.2, DECK, 0.9], mood: 'determined' }), sceneProps: { zona: 0 }, camera: cam([-2.5, 2.2, 5.9], [-2.8, 2.05, 5.2], [-3.1, 1.85, 0.9], [-3.2, 1.82, 0.9], 44) },
    pl_lompat: { desc: 'sedang; Bori melompat dari buritan dan tercebur', lighting: 'pl_siang', ...bori({ heroPosition: { from: [-3.7, DECK, 1.5], to: [-4.9, -2.3, 3.2], start: 0.4, end: 0.85 }, mood: 'cheer' }), sceneProps: { zona: 0, ceburan: { from: 0, to: 1, start: 0.66, end: 1, ease: 'linear' } }, camera: cam([-5.6, 1.3, 10.4], [-5.2, 1.1, 9.6], [-3.9, 1.7, 1], [-4.4, 1.0, 1.5], 36, { aperture: 0 }) },
    // kolom air
    pl_masuk: { desc: 'sedang; Bori baru masuk air biru terang: ikan perak, sinar matahari', lighting: 'pl_biru', ...bori({ heroPosition: { from: [0, 2.6, 0], to: [0, 0, 0], end: 0.6 }, mood: 'happy' }), sceneProps: { zona: 1, dangkal: 1, lampu: 0, turun: { from: 0, to: 0.25 } }, camera: cam([-0.7, 1.0, 7.4], [0.2, 0.9, 6.4], [0, 1.3, 0], [0, 0.95, 0], 36) },
    pl_paus: { desc: 'jauh; Bori kecil di samping paus bungkuk', lighting: 'pl_biru', ...bori({ heroPosition: { from: [0.8, 1.4, 1], to: [0.7, 0.2, 1] } }), sceneProps: { zona: 1, dangkal: 1, lampu: 0, turun: { from: 0.25, to: 0.45 } }, camera: cam([0.6, 0.9, 11.5], [0.2, 0.9, 10.4], [0.1, 1.6, -2], [0, 1.4, -2], 32, { aperture: 0 }) },
    pl_pudar: { desc: 'sedang; cahaya memudar, ubur-ubur mulai menyala', lighting: 'pl_senja', ...bori({ mood: 'look_up' }), sceneProps: { zona: 1, ubur: 1, dangkal: 0.15, lampu: { from: 0.2, to: 0.8 }, dark: { from: 0, to: 0.55 }, turun: { from: 0, to: 0.4 } }, camera: cam([0.6, 1.5, 6.8], [0.2, 1.0, 6.2], [0, 1.2, 0], [0, 1.0, 0], 36) },
    pl_gelap_wide: { desc: 'jauh; Bori titik cahaya kecil di kegelapan total', lighting: 'pl_gelap', ...bori({ mood: 'scared' }), sceneProps: { zona: 1, turun: { from: 0, to: 0.3 } }, camera: cam([0.3, 1.2, 6.5], [0.2, 1.6, 15], [0, 0.95, 0], [0, 1.2, 0], 34, { aperture: 0 }) },
    pl_turun: { desc: 'sedang; Bori turun di air gelap, serpihan naik melewatinya', lighting: 'pl_gelap', ...bori({ mood: 'determined' }), sceneProps: { zona: 1, turun: { from: 0, to: 0.5 } }, camera: cam([-0.8, 1.7, 6.4], [0.3, 0.9, 5.6], [0, 1.0, 0], [0, 0.95, 0], 38) },
    pl_umpan_jauh: { desc: 'dari belakang Bori; satu cahaya kecil jauh di kegelapan', lighting: 'pl_umpan', ...bori({ heroPosition: [0.75, 0, 1.2], characterProps: { facing: 'back' }, mood: 'neutral' }), sceneProps: { zona: 1, ikan: 0.12, lampu: 0.35 }, camera: cam([0.9, 1.3, 6.8], [0.7, 1.4, 6.0], [-0.2, 1.5, -2], [-0.2, 1.6, -2], 36) },
    pl_umpan_dekat: { desc: 'sedang; Bori mendekati cahaya umpan dengan kagum', lighting: 'pl_umpan', ...bori({ heroPosition: { from: [1.5, 0, 0], to: [0.62, 0.05, -0.5] }, mood: 'wonder', characterProps: { look: -0.7 } }), sceneProps: { zona: 1, ikan: { from: 0.2, to: 0.34 }, lampu: 0.3 }, camera: cam([0.4, 1.3, 5.6], [0.0, 1.45, 4.8], [0.2, 1.35, -0.8], [0.0, 1.45, -0.8], 38) },
    pl_umpan_kaget: { desc: 'sedang; kepala ikan pemangsa muncul, mulut menganga di atas Bori', lighting: 'pl_umpan', ...bori({ heroPosition: [0.72, 0, 0], mood: 'scared', characterProps: { look: -0.8 } }), sceneProps: { zona: 1, ikan: { from: 0.36, to: 1, end: 0.35 }, lampu: 0.7 }, camera: cam([0.15, 1.1, 6.0], [0.05, 1.15, 5.3], [-0.15, 1.5, -0.8], [-0.2, 1.45, -0.8], 34) },
    pl_kabur: { desc: 'bergerak; Bori melesat turun dari kejaran', lighting: 'pl_umpan', ...bori({ heroPosition: { from: [0.6, 1.6, 0], to: [0.1, -0.1, 0.8] }, mood: 'scared' }), sceneProps: { zona: 1, ikan: 1, turun: { from: 0, to: 1, ease: 'linear' }, lampu: 0.8 }, camera: cam([0.3, 0.2, 6.6], [0.0, -0.3, 6.6], [-0.2, 1.8, -0.6], [-0.2, 1.15, 0], 34) },
    // tekanan
    pl_tekan: { desc: 'sedang; panah tekanan mendorong Bori dari segala arah, badannya penyok', lighting: 'pl_gelap', ...bori({ mood: 'stuck', characterProps: { penyok: { from: 0, to: 0.8 } } }), sceneProps: { zona: 1, tekan: { from: 0.2, to: 1, end: 0.5 } }, camera: cam([-0.4, 1.0, 6.6], [0.1, 0.98, 5.4], [0, 1.0, 0], [0, 1.0, 0], 36) },
    pl_beban: { desc: 'jauh; tiang air makin tinggi menindih Bori dari atas', lighting: 'pl_gelap', ...bori({ heroPosition: [0, 0, 0], mood: 'look_up' }), sceneProps: { zona: 1, tekan: 0, balas: { from: 0, to: 1, end: 0.8 }, turun: { from: 0, to: 0.25 } }, camera: cam([0.2, 1.8, 8.4], [-0.1, 2.4, 9.6], [0, 1.7, 0], [0, 2.5, 0], 34) },
    pl_kosong: { desc: 'dekat; potongan badan Bori: di dalamnya hanya udara', lighting: 'pl_gelap', ...bori({ mood: 'look_down', characterProps: { potong: { from: 0, to: 1, end: 0.25 } } }), sceneProps: { zona: 1, tekan: { from: 0, to: 0.55 } }, camera: cam([0.2, 1.0, 5.4], [0, 1.0, 4.4], [0, 1.0, 0], [0, 1.0, 0], 42) },
    pl_penyok: { desc: 'dekat; badan Bori penyok mendadak', lighting: 'pl_gelap', ...bori({ mood: 'surprised', characterProps: { penyok: { from: 0, to: 0.55, start: 0.1, end: 0.25 } } }), sceneProps: { zona: 1, tekan: 1 }, camera: cam([0.15, 1.05, 4.7], [0, 1.02, 4.3], [0, 1.0, 0], [0, 1.0, 0], 44) },
    pl_minyak: { desc: 'dekat; badan kosong Bori terisi minyak, penyoknya pulih', lighting: 'pl_gelap', ...bori({ mood: 'happy', characterProps: { potong: 1, isi: { from: 0, to: 1, start: 0.1, end: 0.85 }, penyok: { from: 0.8, to: 0, start: 0.2, end: 0.9 } } }), sceneProps: { zona: 1 }, camera: cam([-0.2, 1.0, 5.0], [0, 1.0, 4.3], [0, 1.0, 0], [0, 1.0, 0], 42) },
    pl_tahan: { desc: 'sedang; tekanan dari luar ditahan cairan dari dalam, Bori bertahan', lighting: 'pl_gelap', ...bori({ mood: 'cheer' }), sceneProps: { zona: 1, tekan: 1, turun: { from: 0, to: 0.5 } }, camera: cam([0.4, 1.3, 5.4], [0, 1.0, 6.4], [0, 1.0, 0], [0, 1.05, 0], 36) },
    // ikan siput
    pl_siput: { desc: 'sedang; ikan siput pucat berenang santai di depan Bori yang penyok', lighting: 'pl_gelap', ...bori({ heroPosition: [0.1, 0, -0.4], mood: 'surprised', characterProps: { penyok: 0.9 } }), sceneProps: { zona: 1, siput: { from: 0.02, to: 0.62, ease: 'linear' } }, camera: cam([0, 1.15, 6.4], [0, 1.2, 5.8], [0, 1.1, 0], [0, 1.15, 0], 34) },
    pl_siput_cu: { desc: 'dekat; wajah ikan siput yang lembek seperti jeli', showCharacter: false, lighting: 'pl_gelap', sceneProps: { zona: 1, besar: 1 }, camera: cam([-0.7, 1.4, 7.0], [-0.5, 1.3, 6.0], [0.30, 1.25, 0], [0.22, 1.25, 0], 40) },
    pl_cairan: { desc: 'dekat; tubuh ikan penuh cairan yang menahan tekanan dari dalam', showCharacter: false, lighting: 'pl_gelap', sceneProps: { zona: 1, besar: 1, xray: { from: 0, to: 1, end: 0.35 }, tekan: 1, balas: { from: 0, to: 1, start: 0.35, end: 0.6 } }, camera: cam([-0.2, 1.25, 6.4], [0, 1.25, 5.8], [0, 1.25, 0], [0, 1.25, 0], 36) },
    // Titanic
    pl_titanic: { desc: 'jauh; haluan Titanic menjulang, Bori kecil lewat dengan lampunya', lighting: 'pl_gelap', ...bori({ heroPosition: { from: [9.3, 6.0, 6.0], to: [9.4, 2.0, 6.4] }, mood: 'look_up', characterProps: { look: 0.5 } }), sceneProps: { zona: 2 }, camera: cam([12.6, 1.8, 14.5], [11.2, 2.2, 12.8], [6.3, 4.2, 0], [6.3, 4.4, 0], 28, { aperture: 0 }) },
    pl_titanic_dekat: { desc: 'sedang; pagar haluan berkarat penuh untaian besi', showCharacter: false, lighting: 'pl_gelap', sceneProps: { zona: 2 }, camera: cam([10.6, 6.6, 7.6], [9.6, 7.4, 6.6], [6.8, 6.0, 0], [6.6, 6.6, 0], 34, { aperture: 0 }) },
    // potongan
    pl_ukur: { desc: 'jauh; potongan palung, titik cahaya turun dari permukaan sampai dasar', showCharacter: false, lighting: 'pl_diagram', sceneProps: { zona: 4, titik: { from: 0, to: 1, start: 0.1, end: 0.92 } }, camera: cam([0, 10.4, 11], [0, 1.9, 11], [0, 10.4, 0], [0, 1.9, 0], 30, { aperture: 0 }) },
    pl_everest: { desc: 'sangat jauh; Gunung Everest di dalam palung, puncaknya masih dua kilometer di bawah permukaan', showCharacter: false, lighting: 'pl_diagram', sceneProps: { zona: 4, gunung: { from: 0, to: 1, start: 0.05, end: 0.6 } }, camera: cam([0, 5.2, 17.5], [0, 6.0, 19.0], [0, 4.9, 0], [0, 5.9, 0], 30, { aperture: 0 }) },
    // dasar
    pl_mendarat: { desc: 'jauh; Bori menyentuh dasar palung, lumpur mengepul', lighting: 'pl_gelap', ...bori({ heroPosition: { from: [0, 3.6, 0], to: [0, 0.02, 0], end: 0.45 }, mood: 'look_down' }), sceneProps: { zona: 3, debu: { from: 0, to: 1, start: 0.42, end: 1, ease: 'linear' } }, camera: cam([-0.8, 1.3, 8.0], [0.2, 1.0, 6.8], [0, 1.5, 0], [0, 1.0, 0], 34) },
    pl_sunyi: { desc: 'sangat jauh; Bori sendirian di dasar palung yang luas dan gelap', lighting: 'pl_gelap', ...berdiri({ heroPosition: [0, 0.02, 0], mood: 'neutral' }), sceneProps: { zona: 3 }, camera: cam([1.2, 1.7, 7.6], [2.2, 3.4, 14.5], [0, 1.0, 0], [0, 1.6, 0], 32, { aperture: 0 }) },
    pl_sorot: { desc: 'sedang; lampu Bori menyala, sesuatu bergerak pelan di tepi cahaya', lighting: 'pl_gelap', ...berdiri({ heroPosition: [-0.75, 0.02, 0], mood: 'surprised', characterProps: { look: 0.8 } }), sceneProps: { zona: 3, lampu: { from: 0.25, to: 1, end: 0.2 }, kantong: { from: 0.02, to: 0.6, start: 0.2 } }, camera: cam([0.1, 1.2, 6.4], [0.3, 1.2, 5.8], [0.1, 1.1, 0], [0.25, 1.1, 0], 34) },
    pl_kantong: { desc: 'dekat; ternyata kantong plastik', showCharacter: false, lighting: 'pl_gelap', sceneProps: { zona: 3, kantong: 1 }, camera: cam([0.5, 1.3, 3.9], [0.8, 1.15, 3.0], [0.95, 1.05, 0.25], [0.95, 1.02, 0.25], 42) },
    pl_kantong_bori: { desc: 'sedang; Bori sedih menatap kantong plastik', lighting: 'pl_gelap', ...berdiri({ heroPosition: [-0.7, 0.02, 0], mood: 'sad', characterProps: { look: 0.6 } }), sceneProps: { zona: 3, kantong: 1 }, camera: cam([0.0, 1.2, 5.8], [0.1, 1.15, 5.2], [0.1, 1.05, 0], [0.12, 1.0, 0], 36) },
    pl_selam: { desc: 'jauh; kapal selam penjelajah menyorot kantong plastik di dasar palung', showCharacter: false, lighting: 'pl_gelap', sceneProps: { zona: 3, selam: 1, lampu: 0.5, kantong: 1, sampah: 0.35 }, camera: cam([1.6, 1.1, 7.8], [1.0, 1.2, 6.8], [-0.1, 1.3, -0.8], [-0.1, 1.3, -0.8], 32) },
    pl_sampah: { desc: 'jauh; kamera naik, dasar palung ternyata penuh sampah di sekeliling Bori', lighting: 'pl_gelap', ...berdiri({ heroPosition: [0, 0.02, 0], mood: 'sad' }), sceneProps: { zona: 3, sampah: 1, kantong: 0.9, lampu: 1 }, camera: cam([0.2, 1.1, 4.8], [0.5, 4.3, 7.4], [0, 1.0, 0], [0, 0.6, -0.2], 34) },
    // jempol
    pl_jempol: { desc: 'dekat; mobil merah jatuh dan menindih kuku jempol raksasa', showCharacter: false, lighting: 'pl_jempol', sceneProps: { zona: 5, mobil: { from: 0, to: 1, end: 0.45, ease: 'linear' } }, camera: cam([2.3, 1.9, 7.8], [1.6, 1.5, 6.6], [0.1, 0.15, 0], [0.15, 0.10, 0], 36, { aperture: 0 }) },
  },
};

// ---------- GERAK TIAP RUANG ----------
function permukaan({ draw, mesh, life, t, p, at, shadow }) {
  const bob = Math.sin(t * 1.1) * 0.03;
  if (!shadow) draw(mesh.laut, at(fr((t * 0.55) / P_SEA) * P_SEA - P_SEA / 2, 0, 0));
  draw(mesh.kapal, at(0, bob * 0.4, 0, { rz: Math.sin(t * 0.8) * 0.004 }));
  life.clouds(draw, t, { count: 7, y: 9.5, z: -34, spread: 56, size: 1.7 }); life.birds(draw, t, { count: 5, y: 5.4, z: -9 });
  const c = p.ceburan ?? 0;
  if (c > 0.005 && c < 0.995) { // crown of water where Bori went in
    for (let i = 0; i < 46; i++) { const a = i * 2.4, v = 0.5 + rnd(i, 1), u = c * (0.8 + rnd(i, 2) * 0.5), h = u * (3.6 + rnd(i, 3) * 2.4) - 6.2 * u * u; if (h < -0.05) continue; draw(mesh.serpih, at(-4.35 + Math.cos(a) * (0.25 + u * v * 1.1), h, 2.6 + Math.sin(a) * (0.25 + u * v * 0.9), { s: 0.045 + rnd(i, 4) * 0.055 })); }
    for (let i = 0; i < 9; i++) { const a = i * 0.7; life.halo(draw, -4.35 + Math.cos(a) * (0.3 + c * 0.7), 0.15 + Math.sin(c * Math.PI) * 0.5, 2.6 + Math.sin(a) * 0.4, 0.42, 0.5 * Math.sin(c * Math.PI), [0.75, 0.92, 1]); }
  }
}

function kolom({ draw, mesh, life, t, p, at, shadow }) {
  const turun = (p.turun ?? 0) * SCROLL, shallow = p.dangkal ?? 0, q = mat4.multiply;
  if (shallow > 0.02) {
    if (shallow > 0.5) { draw(mesh.cahayaAir, at(Math.sin(t * 0.3) * 0.4, turun * 0.25, 0), { glow: (0.8 + 0.2 * Math.sin(t * 1.3)) * shallow }); draw(mesh.paus, at(-9.5 + fr(t * 0.028 + 0.83) * 19, 2.6 + Math.sin(t * 0.5) * 0.25, -8.5, { rz: Math.sin(t * 0.5 + 1) * 0.06 })); }
    const n = Math.round(74 * shallow);
    for (let i = 0; i < n; i++) { // a school that wheels around Bori
      const g = i % 2, a = t * (g ? 0.42 : -0.34) + i * 0.085 + rnd(i, 1) * 0.5, R = 2.1 + rnd(i, 2) * 1.3, d = g ? 1 : -1, y = (g ? 2.55 : -0.35) + (rnd(i, 3) - 0.5) * 1.0 + Math.sin(a * 2) * 0.2;
      draw(mesh.ikan, at(Math.cos(a) * R, y, -1.7 + Math.sin(a) * R * 0.72, { ry: -a - d * Math.PI / 2 + Math.sin(t * 11 + i) * 0.10, s: 0.85 + rnd(i, 4) * 0.5 }));
    }
  }
  const J = p.ubur ?? 0;
  if (J > 0.02) { const m = of(mesh, 'ubur', MAKHLUK.ubur); [[-1.7, 2.7, -1.6, 0.34], [1.8, 1.5, -2.0, 0.42], [-2.0, 0.0, -2.6, 0.30], [0.9, 3.7, -3.4, 0.36], [2.3, 3.2, -4.4, 0.3], [-0.6, -1.0, -3.2, 0.3]].forEach(([x, y, z, s], i) => { const Y = fr((y + 2 + turun * 0.18) / 7.5) * 7.5 - 2; MAKHLUK.ubur.draw(draw, m, [x + Math.sin(t * 0.3 + i) * 0.2, Y, z], s, t + i * 1.3, 0.9 * J); life.halo(draw, x, Y + s * 0.3, z, s * 2, 0.10 * J, BIO); }); }
  // the hunter and its lure
  const k = p.ikan ?? 0;
  if (k > 0.005) {
    const base = fishBase(k, t), [x, y, z] = lure(base), seen = ease(0.35, 0.62, k), up = turun * 0.32;
    if (seen > 0.01) { const d = (m, M) => draw(m, q(at(0, up, 0), M), seen < 0.99 ? { tint: [0.002, 0.006, 0.014, 1 - seen] } : {}); MAKHLUK.pemancing.draw(d, of(mesh, 'pemancing', MAKHLUK.pemancing), base, t, 0.15 + 0.95 * ease(0.45, 0.8, k) * (0.85 + 0.15 * Math.sin(t * 5))); }
    life.halo(draw, x, y + up, z, 0.055, 2.4, [0.9, 1, 1]); life.halo(draw, x, y + up, z, 0.17, 1.2, [0.7, 1, 1]); life.halo(draw, x, y + up, z, 0.46, 0.42 + 0.12 * Math.sin(t * 4), [0.40, 0.95, 1]);
  }
  // snailfish: small and passing by, or big for a close-up
  if ((p.siput ?? 0) > 0.005) { const x = lerp(2.9, -2.9, p.siput); PALUNG.siput.draw(draw, of(mesh, 'siput', PALUNG.siput), at(x, 1.86 + Math.sin(t * 1.4) * 0.07, 1.0, { ry: Math.PI + 0.35, rz: Math.sin(t * 1.4 + 1) * 0.04, s: 1.05 }), t); }
  if ((p.besar ?? 0) > 0.005) {
    const x = p.xray ?? 0; PALUNG.siput.draw(draw, of(mesh, 'siput', PALUNG.siput), at(-0.02, 1.25 + Math.sin(t * 1.4) * 0.05, 0, { ry: Math.PI + 0.42, rz: Math.sin(t * 1.2) * 0.03, s: 1.75 }), t, x);
    if (x > 0.05) for (let i = 0; i < 26; i++) { const a = i * 2.4 + t * 0.5, r = Math.sqrt(rnd(i, 1)) * 0.42; life.halo(draw, -0.25 + Math.cos(a) * r * 1.15, 1.25 + Math.sin(a) * r * 0.75, 0.55, 0.022 + rnd(i, 2) * 0.02, 1.0 * x, PUSH); }
  }
  // pressure from outside (red) and what holds it from inside (teal)
  const T = p.tekan ?? 0, B = p.balas ?? 0, big = (p.besar ?? 0) > 0.005, C = big ? [-0.12, 1.25] : [0, 0.80];
  if (T > 0.01) for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + 0.26, beat = fr(t * 0.9 + (i % 2) * 0.5), r = (big ? 1.02 : 1.0) + (1 - beat) * 0.42 + (1 - T) * 1.2, L = 0.62; draw(mesh.tekan, at(C[0] + Math.cos(a) * r * 0.98, C[1] + Math.sin(a) * r * (big ? 0.80 : 1.12), 0.35, { rz: a - Math.PI / 2, s: [1.05, L, 1] }), { glow: 1.0 * T * Math.sin(Math.PI * clamp(beat * 0.9 + 0.1)) }); }
  if (B > 0.01 && big) for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + 0.26 + Math.PI / 12, beat = fr(t * 0.9 + (i % 2) * 0.5), r = 0.52 + beat * 0.30; draw(mesh.balas, at(C[0] + Math.cos(a) * r * 1.1, C[1] + Math.sin(a) * r * 0.8, 0.75, { rz: a + Math.PI / 2, s: [0.8, 0.36, 1] }), { glow: 1.1 * B * Math.sin(Math.PI * beat) }); }
  if (B > 0.01 && !big) { // the column of water above: rows of arrows stacking up
    const rows = 9; for (let r = 0; r < rows; r++) { const on = ease(r / rows, (r + 1.6) / rows, B * 1.25); if (on < 0.02) continue; for (let c = -1; c <= 1; c++) { const y = 2.25 + r * 0.74 - fr(t * 0.7) * 0.74 * 0.35; draw(mesh.tekan, at(c * 0.62, y, 0.2, { s: [1.5, 0.62, 1] }), { glow: on * (0.95 - r * 0.045) }); } }
  }
  if (shadow) return;
  const count = shallow > 0.5 ? 60 : 210;
  for (let i = 0; i < count; i++) { const H = 11, y = fr(rnd(i, 21) + (turun * (0.8 + rnd(i, 24) * 0.4) + t * 0.05) / H) * H - 3.6, s = 0.006 + rnd(i, 25) ** 2 * 0.016, v = clamp(Math.abs(p._v ?? 0)); draw(mesh.serpih, at((rnd(i, 20) - 0.5) * 11 + Math.sin(t * 0.3 + i) * 0.2, y, 3.2 - rnd(i, 22) * 10, { s: [s, s * (1.3 + v), s] })); }
  life.bubbles(draw, t, { count: shallow > 0.5 ? 44 : 12, area: shallow > 0.5 ? [-1.4, 1.4, -2, 6, -1.6, 0.8] : [-0.7, 0.7, 0.6, 5, -0.9, -0.2], speed: 1.0, color: BLUE.map((v) => v * 0.8) });
}

function snowfall({ draw, mesh, t, at }, n = 170, span = 13) { for (let i = 0; i < n; i++) { const y = 8 - fr(rnd(i, 21) + (t * (0.05 + rnd(i, 24) * 0.06)) / 8) * 8, s = 0.006 + rnd(i, 25) ** 2 * 0.015; draw(mesh.serpih, at((rnd(i, 20) - 0.5) * span + Math.sin(t * 0.3 + i) * 0.25, y, 5 - rnd(i, 22) * 12, { s })); } }

function bangkai(c) {
  const { draw, mesh, life, t, at, shadow } = c;
  draw(mesh.dasarKapal, mat4.identity()); draw(mesh.haluan, at(0, 0.2, -2.4, { ry: -0.42, rx: -0.05 }));
  const m = of(mesh, 'lentera', MAKHLUK.lentera); for (let i = 0; i < 9; i++) { const a = t * 0.2 + i * 0.5; MAKHLUK.lentera.draw(draw, m, [4 + Math.cos(a) * 3.6, 6.3 + rnd(i, 3) * 1.6, 0.5 + Math.sin(a) * 2.6], -a - Math.PI / 2, 0.3 + rnd(i, 4) * 0.15, t + i); }
  if (!shadow) { snowfall({ draw, mesh, t, at }, 240, 22); life.halo(draw, 4, 4.4, 1.5, 3.2, 0.03, LAMP); }
}

function dasar(c) {
  const { draw, mesh, life, t, p, at, shadow } = c, L = p.lampu ?? 1, S = p.sampah ?? 0, B = p.kantong ?? 0, D = p.debu ?? 0;
  draw(mesh.dasar, mat4.identity());
  CREEP.forEach(([x, z, ry, s], i) => draw(mesh[`teripang${(s % 3) + 1}`], at(x + Math.sin(t * 0.05 + i) * 0.1, tanah(x, z), z, { ry, s: [1 + 0.05 * Math.sin(t * 0.8 + i), 1, 1] })));
  for (let i = 0; i < 16; i++) { // amphipods hop
    const n = Math.floor(t * 0.5 + rnd(i, 1)), f = fr(t * 0.5 + rnd(i, 1)), hop = f < 0.3 ? f / 0.3 : 1, a = rnd(i + n * 7, 2) * TAU, x0 = (rnd(i, 3) - 0.5) * 5, z0 = -1.6 + rnd(i, 4) * 3.6, x = x0 + Math.cos(a) * 0.22 * hop, z = z0 + Math.sin(a) * 0.22 * hop;
    draw(mesh.udang, at(x, tanah(x, z) + Math.sin(hop * Math.PI) * 0.16, z, { ry: -a, s: 1.15 }));
  }
  if (S > 0.01) SAMPAHKU.forEach(([id, x, z, ry, s], i) => { const u = clamp(S * (SAMPAHKU.length + 2) - i * 1.0, 0, 3) / 3, f = S > 0.995 ? 0 : (1 - u) ** 1.6; if (u > 0.001) draw(mesh[id], at(x + Math.sin(f * 7 + i) * 0.25 * f, tanah(x, z) - 0.015 + f * 3.6, z, { ry: ry + f * 4, rx: (rnd(i, 1) - 0.5) * 0.25 + Math.sin(f * 9 + i) * 0.5 * Math.min(1, f * 4), s })); }); // litter sinks one by one while `sampah` rises
  if ((p.selam ?? 0) > 0.01) { draw(mesh.selam, at(-0.95, 0.42 + Math.sin(t * 0.9) * 0.05, -2.1, { ry: 0.42 })); for (const x of [-1.25, -0.35]) for (const e of [[0.16, 0.6], [0.45, 0.10]]) life.halo(draw, x + 0.32, 0.82, -1.35, e[0], e[1], LAMP); draw(mesh.sorot, at(-0.5, 0.85, -1.3, { ry: -0.82, s: [0.62, 0.7, 0.7] }), { glow: 1.1 }); }
  if (B > 0.01) { const sm = p.samar ?? 0, [x, y, z] = bagPos(B, t); PALUNG.kantong.draw(sm > 0.01 ? (m, M, o) => draw(m, M, { ...o, tint: [0.10, 0.13, 0.16, 0.92 * sm] }) : draw, of(mesh, 'kantong', PALUNG.kantong), at(x, y, z, { ry: 0.25 + Math.PI * sm + Math.sin(t * 0.5) * 0.35, rz: Math.PI * sm + Math.sin(t * 0.7) * 0.16, s: 1.25 }), t, ease(0.4, 0.9, B)); }
  if (D > 0.002) for (let i = 0; i < 44; i++) { const a = i * 2.4, u = clamp(D * 1.15 - rnd(i, 3) * 0.12), r = 0.25 + Math.sqrt(u) * (0.8 + rnd(i, 1) * 1.1); if (u <= 0) continue; life.halo(draw, Math.cos(a) * r, 0.22 + u * (0.25 + rnd(i, 2) * 0.55), 0.25 + Math.sin(a) * r * 0.6, 0.18 + u * 0.36, 0.055 * Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.08)), [0.44, 0.35, 0.24]); }
  if (!shadow) { snowfall(c); if (B > 0.01 && L > 0.77) draw(mesh.sorot, at(-0.72, 1.24, -0.12, { rz: -0.04, ry: -0.05, s: [0.62, 0.62, 0.62] }), { glow: 0.95 * ease(0.76, 0.98, L) }); }
}

function potongan({ draw, mesh, life, t, p, at }) {
  const id = mat4.identity(), d = p.titik ?? 0, g = p.gunung ?? 0;
  draw(mesh.palung, id); draw(mesh.garisAir, at(0, Math.sin(t * 1.2) * 0.015, 0)); draw(mesh.kapal, at(0.1, TOP + 0.03 + Math.sin(t * 1.2) * 0.015, -0.6, { s: 0.13, rz: Math.sin(t) * 0.02 }));
  if (d > 0.001) { const y = lerp(TOP - 0.1, 0.35, d); for (let i = 0; i < 40; i++) { const yy = TOP - 0.15 - i * 0.27; if (yy < y) break; life.halo(draw, 0, yy, 0.15, 0.035, 0.9, [1, 0.8, 0.3]); } life.halo(draw, 0, y, 0.2, 0.10, 2.2, [1, 0.95, 0.75]); life.halo(draw, 0, y, 0.2, 0.34 + 0.05 * Math.sin(t * 6), 0.7, [1, 0.75, 0.25]); }
  if (g > 0.001) { draw(mesh.everest, at(0, -8.95 * (1 - g), 0.95, { s: [0.98, 1, 0.5] })); if (g > 0.97) { const k = 0.5 + 0.3 * Math.sin(t * 3); for (let i = 0; i < 9; i++) life.halo(draw, 0, 9.05 + i * 0.22, 1.2, 0.085, 1.5 + k, PUSH); life.halo(draw, 0, 8.9, 1.2, 0.26, 1.3, PUSH); life.halo(draw, 0, 10.92, 1.2, 0.26, 1.3, PUSH); } }
}

function jempolMobil({ draw, mesh, life, t, p, at, shadow }) {
  const u = p.mobil ?? 1, fall = u < 0.55 ? (u / 0.55) ** 2 : 1, b = u > 0.55 ? Math.abs(Math.sin(((u - 0.55) / 0.45) * Math.PI * 2)) * (1 - (u - 0.55) / 0.45) * 0.22 : 0, press = ease(0.5, 0.62, u) * (1 - b * 2);
  draw(mesh.jempol, at(0, -0.10 * press, 0, { rz: -0.035 * press, s: [1, 1 - 0.035 * press, 1 + 0.03 * press] }));
  draw(mesh.mobil, at(0.42, 0.02 - 0.12 * press + (1 - fall) * 5.2 + b, 0, { rz: -0.05 * press + (1 - fall) * 0.12, s: 0.60 }));
  if (u > 0.54 && u < 1) for (let i = 0; i < 14; i++) { const a = i * 0.45, q = (u - 0.54) / 0.46; life.halo(draw, 0.42 + Math.cos(a) * (0.9 + q * 1.4), 0.1 + q * 0.2, Math.sin(a) * (0.6 + q), 0.16 + q * 0.2, 0.55 * (1 - q), [0.8, 0.9, 1]); }
  if (shadow) return;
  for (let i = 0; i < 70; i++) { const y = fr(rnd(i, 1) + t * 0.02) * 8 - 3; draw(mesh.serpih, at((rnd(i, 2) - 0.5) * 12, y, 2 - rnd(i, 3) * 9, { s: 0.008 + rnd(i, 4) * 0.014 })); }
}
