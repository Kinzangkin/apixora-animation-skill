// Dasar Laut: palung gelap dengan cerobong hidrotermal, satu-satunya tempat hidup tanpa matahari.
// sceneProps.permukaan = 1 menukar set: permukaan laut di bawah bintang yang membeku lewat `snow` (0..1).
import { mat4 } from '../../engine/math.js';
import { xform } from '../props/life.js';
import { mix, mul, rnd } from '../props/parts.js';
import { BIO, EMBER, MAKHLUK, bara, bongkahEs, cacingTabung, cerobong, gunungEs, kepul, kerang, lantai, lavaBantal, mulut, noise, retakBara } from '../props/laut_kit.js';

const CZ = -2, HOT = [1.0, 0.42, 0.12];
const VENTS = [ // x, z, tinggi, jari-jari, seed
  { x: -1.0, z: -2.9, h: 3.5, r: 0.72, seed: 1 }, { x: 1.35, z: -4.1, h: 4.9, r: 0.92, seed: 2 }, { x: 0.55, z: -1.5, h: 1.45, r: 0.40, seed: 3 },
  { x: -3.9, z: -5.6, h: 4.3, r: 0.85, seed: 4 }, { x: 4.4, z: -7.2, h: 5.8, r: 1.1, seed: 5 },
];
const bumps = [...VENTS.map((v) => [v.x, v.z, v.r * 2.6, 0.42 * v.r]), [-5, -11, 6, 2.4], [6, -13, 7, 3.2], [-13, -9, 7, 3], [13, -8, 7, 2.6]];
const tanah = (x, z) => 0.05 + bumps.reduce((s, [a, c, r, h]) => s + h * Math.exp(-((x - a) ** 2 + (z - c) ** 2) / (r * r * 0.55)), 0) + (noise(x * 0.55, z * 0.55) - 0.35) * 0.24 * Math.min(1, Math.max(0.15, (2.4 - z) * 0.6)) + (noise(x * 2.2, z * 2.2, 3) - 0.5) * 0.06;
const near = (x, z) => Math.max(...VENTS.map((v) => Math.exp(-((x - v.x) ** 2 + (z - v.z) ** 2) / (v.r * v.r * 5))));
const warna = (x, z) => { const k = near(x, z), n = noise(x * 1.6, z * 1.6, 8), c = mix([0.085, 0.10, 0.125], [0.15, 0.10, 0.075], k); return mul(mix(c, [0.55, 0.50, 0.34], Math.max(0, Math.min(1, (n - 0.60 + k * 0.14) * 5)) * k * 0.75), 0.75 + noise(x * 5, z * 5) * 0.5); };
const WORMS = [[-0.05, -2.15, 1.05, 1], [-1.95, -2.1, 1.25, 2], [1.35, -2.35, 1.0, 3], [2.55, -3.3, 1.2, 4], [-2.6, -3.9, 1.1, 5]];
const JELLY = [[-2.1, 3.3, -1.2, 0.24], [1.6, 3.7, -1.6, 0.34], [0.3, 4.6, -3.2, 0.24], [-3.0, 4.4, -3.4, 0.36], [2.9, 2.4, 0.3, 0.17], [-0.6, 5.7, -5.5, 0.4], [3.6, 5.0, -5.5, 0.32]];
const FLOES = Array.from({ length: 22 }, (_, i) => ({ x: (rnd(i, 1) - 0.5) * (7 + i * 0.7), z: 3.2 - i * 0.95 - rnd(i, 2) * 0.8, s: 0.45 + rnd(i, 3) * 0.85 + i * 0.03, on: 0.10 + rnd(i, 4) * 0.55 }));
const ease = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const prefix = (id) => Object.fromEntries(Object.entries(MAKHLUK[id].meshes).map(([k, fn]) => [`${id}_${k}`, fn]));
const part = (mesh, id) => Object.fromEntries(Object.keys(MAKHLUK[id].meshes).map((k) => [k, mesh[`${id}_${k}`]]));

/** Anglerfish path: out of the black, past the vents, up to the camera. */
const PATH = [[-3.6, 3.0, -7.5], [-1.7, 2.5, -3.2], [-0.4, 1.95, 0.2], [0.12, 1.75, 2.2]];
const along = (u) => { const f = Math.max(0, Math.min(0.9999, u)) * 3, i = Math.floor(f), k = f - i, P = (n) => PATH[Math.max(0, Math.min(3, n))], [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)]; return a.map((_, j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * k + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * k * k + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * k ** 3)); };
function fishPose(u, t) {
  const p = along(u), q = along(Math.min(1, u + 0.04)), o = along(u - 0.04), yaw = Math.atan2(-(q[2] - o[2]), q[0] - o[0]) + 0.35; // three-quarter view: both the eye and the teeth show
  return xform([p[0], p[1] + Math.sin(t * 1.4) * 0.05, p[2]], { ry: yaw + Math.sin(t * 1.6) * 0.06, rz: -0.03 + Math.sin(t * 1.1) * 0.04 });
}
const lurePos = (m) => { const [x, y, z] = MAKHLUK.pemancing.lure; return [0, 1, 2].map((r) => m[r] * x + m[4 + r] * y + m[8 + r] * z + m[12 + r]); };
const flicker = (t, i) => 0.88 + 0.12 * Math.sin(t * 2.3 + i * 2) * Math.sin(t * 5.1 + i);

export default {
  id: 'dasar_laut',
  title: 'Dasar Laut',
  desc: 'palung laut gelap: cerobong hidrotermal berasap, cacing tabung merah, kepiting, ikan pemancing, ubur-ubur; permukaan 1 = laut membeku di bawah bintang (pakai snow)',
  safeZone: { xMin: -3, xMax: 3, zMin: 1.9, zMax: 4.2 },
  sceneProps: ['asap', 'makhluk', 'panas', 'ikan', 'permukaan', 'gunung'],
  getLamps(t, p) {
    if (p.permukaan > 0.5) return [[1.35, 1.35, -3.2, 0.8]];
    const k = p.panas ?? 1, L = [[0.1, 1.5, 2.0, 0.36 * k * flicker(t, 0)], [0.5, 3.2, -1.7, 0.95 * k * flicker(t, 1)], [-2.5, 1.9, -2.7, 0.7 * k * flicker(t, 2)]];
    return [...L, p.ikan > 0 && p.ikan < 1.01 ? [...lurePos(fishPose(p.ikan, t)), 1.3] : [2.8, 1.6, -3.0, 0.7 * k * flicker(t, 3)]];
  },

  build() {}, // dua set yang saling menggantikan: semuanya digambar di animate()

  meshes: {
    dasar(b) {
      lantai(b, 0, CZ, tanah, warna);
      for (const v of VENTS) b.at([v.x, tanah(v.x, v.z) - 0.12, v.z], {}, () => cerobong(b, v));
      for (let i = 0; i < 26; i++) { const a = i * 2.4, q = 1.5 + rnd(i, 7) * 5.5, x = Math.cos(a) * q + 0.2, z = Math.sin(a) * q * 0.7 - 3.2, r = 0.22 + rnd(i, 8) * 0.42; if (z < 0.6 || Math.abs(x) > 1.6) lavaBantal(b, x, tanah(x, z) + r * 0.16, z, r, i + 1); }
      for (let i = 0; i < 9; i++) { const s = i % 2 ? 1 : -1, x = s * (1.75 + rnd(i, 3) * 1.6), z = 2.2 + rnd(i, 4) * 2.4, r = 0.16 + rnd(i, 5) * 0.3; b.addRock(x, tanah(x, z) + r * 0.2, z, r * 1.2, r * 0.8, r, [0.13, 0.135, 0.16], i + 3); }
      for (const [x, z, s] of [[-0.75, -0.9, 1], [0.95, -0.55, 2], [-1.35, 0.35, 3], [1.75, 0.9, 4], [-2.4, -1.0, 5], [2.3, -1.9, 6], [0.1, -0.75, 7]]) kerang(b, x, tanah(x, z), z, s, 11);
      for (const [x, z, h, r, s] of [[-7.5, -11, 6, 1.4, 11], [8.5, -13, 7, 1.7, 12], [0.4, -14, 6.5, 1.5, 13]]) b.at([x, tanah(x, z) - 0.2, z], {}, () => cerobong(b, { h, r, seed: s }));
    },
    bara(b) {
      for (const v of VENTS) b.at([v.x, tanah(v.x, v.z) - 0.12, v.z], {}, () => bara(b, v));
      for (const [x, z, h, r, s] of [[-7.5, -11, 6, 1.4, 11], [8.5, -13, 7, 1.7, 12], [0.4, -14, 6.5, 1.5, 13]]) b.at([x, tanah(x, z) - 0.2, z], {}, () => bara(b, { h, r, seed: s, cracks: 5 }));
      for (const [x, z, l, s] of [[-0.3, -1.4, 1.4, 1], [0.9, -2.2, 1.6, 2], [-1.7, -1.3, 1.5, 3], [1.9, -2.9, 1.7, 4], [-0.7, -0.6, 1.0, 5], [2.9, -5.4, 2, 6], [-3.2, -3.9, 1.8, 7]]) retakBara(b, x, z, l, s, tanah);
    },
    ...Object.fromEntries(WORMS.map(([, , h, s]) => [`cacing${s}`, (b) => cacingTabung(b, { n: 9 + (s % 3) * 2, h, seed: s, spread: 0.40 })])),
    ...Object.fromEntries([0, 1, 2].map((i) => [`asap${i}`, kepul(i + 1)])),
    ...prefix('kepiting'), ...prefix('pemancing'), ...prefix('ubur'), ...prefix('lentera'),
    salju: (b) => b.addSphere(0, 0, 0, 1, 1, 1, [0.55, 0.66, 0.78], [0.9, 0, 0.28], 8, 6),
    laut: (b) => b.addBox(0, -0.44, -12, 90, 1, 70, [0.02, 0.055, 0.10], [0.05, 0.6, 0]),
    es0: bongkahEs(1), es1: bongkahEs(2, 11), es2: bongkahEs(3, 15),
    gunungEs: (b) => { gunungEs(b, 3.6, 6.2, 2); b.at([5.4, 0, -1.5], {}, () => gunungEs(b, 1.7, 2.3, 5)); },
    perahu(b, place) { place(b, 'perahu', [0, 0, 0], { sail: null }); b.addTube([[0.95, 0.4, 0], [0.95, 1.25, 0], [0.80, 1.42, 0], [0.62, 1.40, 0]], [0.03, 0.025, 0.02, 0.015], [0.2, 0.12, 0.07], [0.8, 0, 0], 8); b.addLathe(0.62, 0, [[0.07, 1.10, [0.06, 0.07, 0.08]], [0.075, 1.14, [1, 0.7, 0.3]], [0.075, 1.27, [0.06, 0.07, 0.08]], [0.02, 1.36, [0.06, 0.07, 0.08]]], 14, [0.5, 0.4, 0]); b.addSphere(0.62, 1.2, 0, 0.066, 0.07, 0.066, [1, 0.72, 0.34], [0.4, 0, 1.8], 12, 8); },
  },

  animate({ draw, mesh, life, t, p, at, shadow }) {
    if (p.permukaan > 0.5) return permukaanLaut({ draw, mesh, life, t, p, at });
    const id = mat4.identity(), hot = p.panas ?? 1, mk = p.makhluk ?? 1, sk = p.asap ?? 1;
    draw(mesh.dasar, id);
    draw(mesh.bara, id, hot < 0.999 ? { tint: [0.05, 0.03, 0.03, 1 - hot] } : {});
    // worms sway with the current; the plumes pull in when makhluk is low
    for (const [x, z, , s] of WORMS) if (mk > 0.02) draw(mesh[`cacing${s}`], at(x, tanah(x, z), z, { rz: Math.sin(t * 0.9 + s * 1.7) * 0.035, rx: Math.cos(t * 0.7 + s) * 0.03, s: ease(0, 0.6, mk) }));
    // black smoke: billows that grow, turn and thin out into the dark
    VENTS.forEach((v, i) => {
      const m = mulut(v.h, v.seed), base = tanah(v.x, v.z) - 0.12, n = Math.round(15 * Math.min(1.4, sk)), top = v.h * 0.55 + 2.6;
      for (let k = 0; k < n; k++) {
        const u = (((t * 0.135 + k / n + i * 0.31) % 1) + 1) % 1, w = Math.pow(u, 0.85), r = v.r * (0.20 + w * 0.92) * (1 - ease(0.80, 1, u)) * (0.85 + rnd(k, i) * 0.35), drift = w * w * 1.1;
        if (r < 0.01) continue;
        const pos = [v.x + m[0] + drift * 0.55 + Math.sin(k * 2.4 + t * 0.35) * 0.30 * w * v.r, base + m[1] - 0.05 + w * top, v.z + m[2] - drift * 0.4 + Math.cos(k * 1.9 + t * 0.3) * 0.26 * w * v.r];
        draw(mesh[`asap${k % 3}`], at(...pos, { ry: k * 1.3 + t * 0.35, rx: k + t * 0.25, s: r }), { tint: [0.012, 0.022, 0.045, ease(0.25, 1, u) * 0.92] });
      }
      const y = base + v.h; life.halo(draw, v.x + m[0], y + 0.12, v.z + m[2], v.r * 0.95, 0.24 * hot * flicker(t, i), HOT); life.halo(draw, v.x, base + 0.3, v.z + v.r * 0.6, v.r * 2.1, 0.06 * hot, EMBER);
      for (let k = 0; k < 14; k++) { const u = (((t * (0.32 + rnd(k, i) * 0.2) + rnd(k, i + 4)) % 1) + 1) % 1; life.halo(draw, v.x + m[0] + Math.sin(k * 2.4 + t * 1.3) * (0.08 + u * 0.4), y + u * 1.9, v.z + m[2] + 0.15 + Math.cos(k * 3.1 + t) * (0.1 + u * 0.35), 0.022 + 0.02 * rnd(k, 9), 1.3 * hot * (1 - u) * Math.min(1, u * 8), [1, 0.5, 0.16]); }
    });
    // crabs: [start x, z, metres per second, walking range]
    const crab = part(mesh, 'kepiting');
    [[-0.35, 1.15, 0.15, 0.8, 1.15], [1.15, -0.35, -0.11, 0.9, 1], [-1.65, -0.75, 0.09, 0.7, 0.9]].forEach(([x0, z, v, range, s], i) => {
      if (mk < 0.2 + i * 0.2) return;
      const T = (4 * range) / Math.abs(v), f = (t / T + 0.2 + i * 0.37) % 1, tri = f < 0.5 ? f * 2 : 2 - f * 2, x = x0 + (tri - 0.5) * range * Math.sign(v) , travel = tri * range / s;
      MAKHLUK.kepiting.draw(draw, crab, at(x, tanah(x, z) + 0.01, z, { ry: i === 0 ? 0.15 : 0.3 * i, s }), travel * Math.sign(v), t + i);
    });
    // drifting lights
    const jelly = part(mesh, 'ubur'), J = Math.round(JELLY.length * mk);
    for (let i = 0; i < J; i++) { const [x, y, z, s] = JELLY[i], P = [x + Math.sin(t * 0.18 + i) * 0.4, y + Math.sin(t * 0.33 + i * 1.7) * 0.35, z]; MAKHLUK.ubur.draw(draw, jelly, P, s, t + i * 1.3, 0.9); life.halo(draw, P[0], P[1] + s * 0.3, P[2], s * 2, 0.07, BIO); }
    const fish = part(mesh, 'lentera'), F = Math.round(16 * mk);
    for (let i = 0; i < F; i++) { const a = t * 0.16 + i * 0.17 + (i % 3) * 0.05, R = 3.1 + rnd(i, 2) * 0.9; MAKHLUK.lentera.draw(draw, fish, [Math.cos(a) * R + 0.2, 3.1 + rnd(i, 3) * 1.1 + Math.sin(t * 0.7 + i) * 0.12, -3.4 + Math.sin(a) * R * 0.75], -a - Math.PI / 2 , 0.24 + rnd(i, 4) * 0.12, t + i); }
    // the hunter
    if (p.ikan > 0 && p.ikan <= 1) {
      const base = fishPose(p.ikan, t), [x, y, z] = lurePos(base);
      MAKHLUK.pemancing.draw(draw, part(mesh, 'pemancing'), base, t, 0.2 + 0.6 * ease(0.45, 1, p.ikan));
      life.halo(draw, x, y, z, 0.32, 0.5 + 0.15 * Math.sin(t * 4), [0.45, 0.95, 1]); life.halo(draw, x, y, z, 0.16, 1.2, [0.8, 1, 1]);
    }
    if (shadow) return;
    for (let i = 0; i < 170; i++) { // marine snow: flakes sink slowly and sideways
      const y = 8 - ((((rnd(i, 21) + (t * (0.05 + rnd(i, 24) * 0.06)) / 8) % 1) + 1) % 1) * 8, s = 0.007 + rnd(i, 25) * 0.011;
      draw(mesh.salju, at((rnd(i, 20) - 0.5) * 11 + Math.sin(t * 0.3 + i) * 0.25, y, 3 - rnd(i, 22) * 11, { s }));
    }
    life.bubbles(draw, t, { count: 12, area: [-1.6, 1.6, 0.4, 5, -3, -0.8], speed: 0.45, color: [0.35, 0.5, 0.62] });
  },

  lighting: {
    dl_gelap: {
      base: 'pitch_dark', stars: 0, emissive: 1, sunDir: [-0.35, 0.8, 0.45], sunColor: [0.045, 0.085, 0.16], skyColor: [0.045, 0.10, 0.20], groundColor: [0.012, 0.018, 0.035], fogColor: [0.004, 0.013, 0.032], fogDensity: 0.062,
      skyTop: [0.0008, 0.003, 0.010], skyHorizon: [0.006, 0.020, 0.046], lampGlow: 2.7, lampColor: [1.0, 0.58, 0.30], exposure: 1.2, charBoost: 0.3, charRim: 0.4, luma: [5, 95],
    },
    dl_es: { base: 'coastal_night', moonDisc: [0.2, 0.8, 0], stars: 1.5, sunColor: [0.22, 0.29, 0.48], skyColor: [0.10, 0.15, 0.29], fogColor: [0.025, 0.045, 0.10], fogDensity: 0.016, skyTop: [0.004, 0.009, 0.030], skyHorizon: [0.030, 0.055, 0.12], lampGlow: 1.8, exposure: 1.2, luma: [8, 130] },
  },

  shots: {
    dl_wide: { desc: 'jauh; cerobong hidrotermal berasap di kegelapan total, penuh kehidupan', showCharacter: false, camera: { from: [-1.1, 1.5, 6.6], to: [-0.3, 2.1, 4.6], lookFrom: [0.1, 1.9, -3], lookTo: [0.1, 2.5, -3], lensMm: 28, aperture: 0.05 } },
    dl_cerobong: { desc: 'sedang; mulut cerobong menyemburkan asap hitam, retakan bara', showCharacter: false, camera: { from: [-1.9, 2.0, 1.6], to: [-1.5, 3.1, 0.9], lookFrom: [-0.9, 2.3, -2.9], lookTo: [-0.8, 3.7, -2.9], lensMm: 36, aperture: 0.12 } },
    dl_cacing: { desc: 'dekat; cacing tabung raksasa berjumbai merah bergoyang', showCharacter: false, camera: { from: [-1.0, 0.95, 1.0], to: [-0.45, 1.15, 0.45], lookFrom: [-0.1, 0.85, -2.2], lookTo: [-0.05, 0.95, -2.2], lensMm: 50, aperture: 0.2 } },
    dl_kepiting: { desc: 'dekat; kepiting pucat berjalan menyamping di depan bara', showCharacter: false, camera: { from: [-0.9, 0.74, 4.1], to: [-0.5, 0.62, 3.6], lookFrom: [-0.35, 0.30, 1.1], lookTo: [-0.35, 0.26, 1.1], lensMm: 42, aperture: 0.22 } },
    dl_ikan: { desc: 'sedang; cahaya kecil mendekat dari gelap, ternyata ikan pemancing bergigi', showCharacter: false, sceneProps: { ikan: { from: 0.15, to: 1 }, panas: 0.55 }, camera: { from: [0.7, 1.75, 5.9], to: [0.75, 1.8, 5.5], lookFrom: [-0.1, 2.1, 0], lookTo: [0.4, 1.85, 1.5], lensMm: 36, aperture: 0.08 } },
    dl_ubur: { desc: 'sedang; ubur-ubur bercahaya berdenyut di atas cerobong', showCharacter: false, camera: { from: [-1.0, 2.7, 3.4], to: [-1.5, 3.2, 2.6], lookFrom: [-1.9, 3.3, -1.5], lookTo: [-2.2, 3.6, -1.5], lensMm: 38, aperture: 0.12 } },
    dl_jauh: { desc: 'sangat jauh; pulau cahaya kecil di kegelapan yang luas, kamera mundur', showCharacter: false, camera: { from: [0.4, 3.4, 7.5], to: [1.2, 7.0, 18.5], lookFrom: [0, 2.6, -3], lookTo: [0, 3.6, -3], lensMm: 30, aperture: 0 } },
    dl_turun: { desc: 'jauh; kamera tenggelam dari air gelap menuju cahaya cerobong', showCharacter: false, camera: { from: [0.8, 11.5, 7.5], to: [0.2, 2.6, 6.2], lookFrom: [0.5, 8.0, -3], lookTo: [0.1, 1.9, -3], lensMm: 28, aperture: 0 } },
    dl_es_wide: { desc: 'jauh; permukaan laut membeku di bawah bintang, gunung es muncul, perahu terjebak', showCharacter: false, lighting: 'dl_es', sceneProps: { permukaan: 1, dark: 1, snow: { from: 0, to: 1 }, gunung: { from: 0, to: 1 } }, camera: { from: [-1.0, 2.6, 7.2], to: [-0.4, 3.6, 8.2], lookFrom: [0.3, 1.3, -5], lookTo: [0.2, 1.8, -5], lensMm: 28, aperture: 0 } },
    dl_es_dekat: { desc: 'dekat; dari tepi air, es merambat mendekati kamera', showCharacter: false, lighting: 'dl_es', sceneProps: { permukaan: 1, dark: 1, snow: { from: 0.05, to: 0.95 }, gunung: 1 }, camera: { from: [0.3, 0.55, 5.2], to: [0.1, 0.48, 4.3], lookFrom: [0.6, 0.95, -4], lookTo: [0.8, 1.0, -4], lensMm: 32, aperture: 0.06 } },
  },
};

/** The sea at night. Waves lie down and floes grow together as `snow` rises. */
function permukaanLaut({ draw, mesh, life, t, p, at }) {
  const s = p.snow ?? 0, calm = 1 - ease(0.3, 0.9, s), up = ease(0, 1, p.gunung ?? 1);
  draw(mesh.laut, mat4.identity());
  FLOES.forEach((f, i) => { const k = ease(f.on - 0.08, f.on + 0.3, s + 0.12); if (k > 0.02) draw(mesh[`es${i % 3}`], at(f.x + Math.sin(t * 0.12 + i) * 0.35 * calm, 0.05 + Math.sin(t * 0.9 + i) * 0.03 * calm - (1 - k) * 0.12, f.z, { ry: i * 1.7 + Math.sin(t * 0.1 + i) * 0.25 * calm, rz: Math.sin(t * 0.8 + i * 2) * 0.03 * calm, s: [f.s * k, 1, f.s * k] })); });
  if (up > 0.01) draw(mesh.gunungEs, at(-2.6, 0.06 - (1 - up) * 7.2, -13.5, { ry: 0.4, rz: (1 - up) * 0.14 }));
  const bob = Math.sin(t * 0.9) * 0.05 * calm, x = 1.9, z = -3.2; // an abandoned boat gives the scale
  draw(mesh.perahu, at(x, -0.02 + bob, z, { ry: 0.35, rz: Math.sin(t * 0.8) * 0.05 * calm + s * 0.07 }));
  life.halo(draw, x + 0.58, 1.18 + bob, z - 0.21, 0.55, 0.5, [1, 0.66, 0.28]);
  if (s > 0.15) life.snow(draw, t, { count: Math.round(110 * s), area: [-5, 5, 0, 6, -8, 5], speed: 0.45 });
}
