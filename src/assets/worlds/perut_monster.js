// Perut Monster: bagian dalam lambung raksasa, tempat tombol mati darurat Gorgara ternyata berada.
// Danau asam di tengah, gundukan kering di z -1.35 membawa tombol; tokoh berdiri di tepi depan (z 2.6).
import { rnd } from '../props/parts.js';
import { lantai, noise } from '../props/laut_kit.js';
import { ASAM, BIRU, PULAU, RUANG, TOMBOL_Y, benjol, dinding, kapal, kubah, kubahAlas, kubahTepi, lendir, reaktor, reaktorInti, tinggi, tombol, tumpuan, urat, warnaLantai } from '../props/perut_kit.js';

const TX = PULAU[0], TZ = PULAU[1], TY = 0.10, REAKTOR = [1.95, -0.15, -5.0], KAPAL = [-2.0, -0.62, -4.1];
/** Heartbeat: lub-dub, 0..1. */
const detakan = (t) => { const u = (t * 1.15) % 1, p = (c, w) => Math.exp(-(((u - c) / w) ** 2)); return p(0.12, 0.055) + 0.6 * p(0.34, 0.06); };
const kedip = (t) => 0.5 + 0.5 * Math.sin(t * 6.2);
const muka = (p) => -0.62 + 0.62 * (p.asam ?? 0.6); // acid surface: 0 = nearly empty, 1 = at the shoreline
const F = (v) => v - Math.floor(v);

export default {
  id: 'perut_monster',
  title: 'Perut Monster',
  desc: 'bagian dalam lambung raksasa bergaya kartun: dinding daging berusuk, danau asam menggelegak, kapal nelayan setengah tercerna, reaktor biru, dan tombol merah darurat di bawah kubah kaca',
  safeZone: { xMin: -1.8, xMax: 1.8, zMin: 1.7, zMax: 3.6 },
  sceneProps: ['napas', 'detak', 'tombol', 'asam', 'getar', 'reaktor'],
  getLamps(t, p) {
    const d = detakan(t) * (p.detak ?? 1), r = p.reaktor ?? 1, k = (p.tombol ?? 0.7) * (0.35 + 0.65 * kedip(t));
    return [[0, 4.4, 1.0, 1.35 + d * 0.35], [-2.4, 2.9, -3.0, 0.95 + d * 0.25], [TX, TY + TOMBOL_Y + 0.75, TZ + 0.7, 0.25 + k * 0.75], [1.1, 1.2, -2.6, 0.35 + 0.45 * r]];
  },

  build() {}, // dinding tidak boleh membayangi ruang: semuanya digambar di animate()
  meshes: {
    dinding, urat, lendir, reaktor, reaktorInti, tumpuan, tombol, kubah, kubahAlas, kubahTepi,
    lantai(b) { lantai(b, 0, -1.5, tinggi, warnaLantai, 13, [0.34, 0.05, 0.02]); benjol(b); },
    kapal: (b) => kapal(b),
    asam: (b) => lantai(b, 0, -3.2, (x, z) => (noise(x * 1.3, z * 1.3) - 0.5) * 0.05, (x, z) => { const n = noise(x * 1.1, z * 1.1, 7), e = 0.75 + n * 0.6; return [ASAM[0] * e * (1 + n * 0.5), ASAM[1] * e, ASAM[2] * e]; }, 9, [0.10, 0.12, 0.10]),
    gelembung: (b) => b.addSphere(0, 0, 0, 1, 1, 1, [0.46, 0.54, 0.05], [0.08, 0.08, 0.12], 16, 10),
    cincin: (b) => b.addLathe(0, 0, [[0.86, 0, [0, 0, 0]], [0.96, 0.02, [0.62, 0.80, 0.2]], [1.05, 0, [0, 0, 0]]], 28, [1, 0, 0.6]),
  },

  animate({ draw, mesh, life, t, p, at, shadow }) {
    const g = p.getar ?? 0, n = p.napas ?? 1, d = detakan(t) * (p.detak ?? 1), nap = Math.sin(t * 1.25) * n;
    const gx = g * (Math.sin(t * 41) * 0.035 + Math.sin(t * 23.7) * 0.03), gy = g * Math.abs(Math.sin(t * 37)) * 0.045, o = [gx, gy, 0], id = at(...o);
    const y = muka(p) + Math.sin(t * 0.9) * 0.02 + g * Math.sin(t * 9) * 0.03;
    if (!shadow) {
      const s = [1 + nap * 0.022 - d * 0.010, 1 + nap * 0.030 - d * 0.014, 1], c = RUANG.c, W = at(c[0] * (1 - s[0]) + gx, c[1] * (1 - s[1]) + gy, 0, { s });
      draw(mesh.dinding, W, { tint: [0.62, 0.14, 0.14, d * 0.13] }); draw(mesh.lendir, W);
      draw(mesh.urat, W, { tint: [0.85, 0.10, 0.16, 0.15 + d * 0.65] });
      draw(mesh.asam, at(0, y, 0));
    }
    draw(mesh.lantai, id);
    // boat rocks on the acid
    draw(mesh.kapal, at(KAPAL[0] + gx, KAPAL[1] + (y + 0.25) * 0.4 + Math.sin(t * 0.8) * 0.04, KAPAL[2], { ry: 0.55, rz: 0.20 + Math.sin(t * 0.7) * 0.025, rx: 0.16 + Math.sin(t * 0.55 + 1) * 0.03, s: 0.95 }));
    // reactor
    const R = at(REAKTOR[0] + gx, REAKTOR[1] + gy, REAKTOR[2], { ry: -0.3 }), rk = p.reaktor ?? 1, h = rk * (0.86 + 0.10 * Math.sin(t * 7) * Math.sin(t * 2.3) + g * 0.12 * Math.sin(t * 31));
    draw(mesh.reaktor, R); draw(mesh.reaktorInti, R, { tint: [0.02, 0.05, 0.09, Math.max(0, 1 - h)] });
    for (let i = 0; i < 3; i++) life.halo(draw, REAKTOR[0] + gx, 1.0 + i * 0.5 + gy, REAKTOR[2] + 0.35, 1.2, 0.13 * h, [0.12, 0.45, 1.0]);
    // the switch
    const B = at(TX + gx, TY + gy, TZ), k = p.tombol ?? 0.7, nyala = k * (0.25 + 0.75 * kedip(t));
    draw(mesh.tumpuan, B); draw(mesh.kubahAlas, B); draw(mesh.tombol, B, { tint: [1.0, 0.02, 0.01, nyala * 0.6] }); draw(mesh.kubah, B, { glow: 0.85 }); draw(mesh.kubahTepi, B, { glow: 0.8 });
    life.halo(draw, TX + gx, TY + TOMBOL_Y + 0.14, TZ, 0.66, nyala * 0.26, [1, 0.03, 0.02]); life.halo(draw, TX + gx, TY + TOMBOL_Y + 0.14, TZ, 0.36, nyala * 0.18, [1, 0.04, 0.02]);
    // acid: bubbles swell, pop and leave a ring; vapour drifts up
    for (let i = 0; i < 26; i++) {
      const u = F(t * (0.32 + rnd(i, 1) * 0.3) + rnd(i, 2)), c = Math.floor(t * (0.32 + rnd(i, 1) * 0.3) + rnd(i, 2)), x = (rnd(i + c * 7, 3) - 0.5) * 7, z = -0.3 - rnd(i + c * 5, 4) * 6.4, r = 0.07 + rnd(i, 5) ** 2 * 0.22;
      if (tinggi(x, z) > y - 0.08) continue;
      if (u < 0.8) { const q = r * Math.sqrt(u / 0.8); draw(mesh.gelembung, at(x, y + q * 0.25, z, { s: [q, q * 0.9, q] })); } else draw(mesh.cincin, at(x, y + 0.03, z, { s: r * (1 + (u - 0.8) * 5) }), { glow: 0.8 * (1 - (u - 0.8) * 5) });
    }
    for (const [x, z, s] of [[-1.7, -2.4, 0], [1.5, -2.7, 0.4], [0.2, -5.6, 0.7], [-3.2, -1.2, 0.2]]) life.smoke(draw, t + s * 9, [x, y, z], { k: 1.5, color: [0.42, 0.50, 0.12], rise: 1.7, n: 7 });
    life.motes(draw, t, { count: 22, color: [1, 0.80, 0.42], area: [-3, 3, 0.4, 4.2, -5, 2.6], size: 0.016 });
  },

  lighting: {
    pm_hangat: { base: 'room_warm', stars: 0, moonDisc: [0, 0, 0], sunDir: [-0.35, 0.95, 0.62], sunColor: [0.62, 0.50, 0.44], skyColor: [0.34, 0.24, 0.25], groundColor: [0.22, 0.14, 0.08], fogColor: [0.16, 0.035, 0.045], fogDensity: 0.022, skyTop: [0.05, 0.01, 0.015], skyHorizon: [0.12, 0.03, 0.03], lampColor: [1.0, 0.62, 0.42], lampGlow: 1.7, exposure: 1.08, charBoost: 0.6, charRim: 0.45, luma: [40, 170] },
    pm_bahaya: { base: 'room_dark', emissive: 1, stars: 0, moonDisc: [0, 0, 0], sunDir: [-0.35, 0.95, 0.62], sunColor: [0.24, 0.13, 0.17], skyColor: [0.18, 0.10, 0.17], groundColor: [0.10, 0.07, 0.03], fogColor: [0.05, 0.008, 0.02], fogDensity: 0.030, skyTop: [0.02, 0.004, 0.01], skyHorizon: [0.05, 0.01, 0.02], lampColor: [1.0, 0.24, 0.13], lampGlow: 1.9, exposure: 1.15, charBoost: 0.4, charRim: 0.55, luma: [14, 125] },
  },

  shots: {
    pm_wide: { desc: 'jauh; seluruh isi perut terungkap: tombol di tengah, kapal nelayan, reaktor. Pembuka', showCharacter: false, camera: { from: [0.2, 1.8, 3.6], to: [0, 2.45, 6.6], lookFrom: [0, 1.25, -2], lookTo: [0, 1.6, -3], lensMm: 26 } },
    pm_dorong: { desc: 'jauh ke dekat; kamera meluncur di atas asam sampai ke tombol merah', showCharacter: false, camera: { from: [-0.5, 2.5, 6.6], to: [0.05, 1.75, 0.75], lookFrom: [0, 1.4, -2], lookTo: [0, 1.10, TZ], lensMm: 30 } },
    pm_tombol: { desc: 'dekat; tombol merah besar di bawah kubah kaca, berkedip', showCharacter: false, sceneProps: { tombol: 1 }, camera: { from: [0.45, 1.70, 1.15], to: [0.25, 1.62, 0.70], lookFrom: [0, 1.10, TZ], lookTo: [0, 1.14, TZ], lensMm: 40, aperture: 0.06 } },
    pm_tombol_bahaya: { desc: 'dekat; tombol berkedip dalam gelap merah, semuanya bergetar', showCharacter: false, lighting: 'pm_bahaya', sceneProps: { tombol: 1, getar: 0.6 }, camera: { from: [-0.5, 1.55, 1.4], to: [-0.25, 1.5, 0.8], lookFrom: [0, 1.05, TZ], lookTo: [0, 1.08, TZ], lensMm: 38, shake: 0.02 } },
    pm_reaktor: { desc: 'sedang; reaktor biru di dinding perut, pipa menembus daging', showCharacter: false, camera: { from: [0.2, 1.5, 0.6], to: [0.6, 1.7, -0.2], lookFrom: [1.9, 1.6, -5], lookTo: [1.95, 1.75, -5], lensMm: 32 } },
    pm_kapal: { desc: 'sedang; kapal nelayan setengah tercerna, terapung di asam', showCharacter: false, camera: { from: [-2.1, 1.6, 1.4], to: [-2.2, 1.45, 0.5], lookFrom: [-1.85, 0.75, -4], lookTo: [-1.9, 0.75, -4], lensMm: 28 } },
    pm_asam: { desc: 'dekat rendah; permukaan asam menggelegak, tombol di kejauhan', showCharacter: false, camera: { from: [-1.35, 0.55, 2.3], to: [-1.1, 0.45, 1.7], lookFrom: [0.1, 0.75, -2.4], lookTo: [0.1, 0.8, -2.4], lensMm: 32, aperture: 0.05 } },
    pm_bahaya_wide: { desc: 'jauh; perut bergejolak, asam naik, reaktor berdenyut, lampu merah', showCharacter: false, lighting: 'pm_bahaya', sceneProps: { getar: 1, tombol: 1, asam: { from: 0.5, to: 0.95 }, detak: 1.4 }, camera: { from: [0.3, 1.9, 6.2], to: [0.1, 1.8, 5.0], lookFrom: [0, 1.45, -2], lookTo: [0, 1.4, -2], lensMm: 26, shake: 0.03 } },
    pm_ms: { desc: 'sedang; tokoh bicara di tepi danau asam, tombol di belakangnya', heroPosition: [-0.55, 0.056, 2.6], mood: 'talking', camera: { from: [-0.3, 1.6, 6.9], to: [-0.2, 1.55, 6.3], lookFrom: [-0.15, 1.35, 2.2], lookTo: [-0.15, 1.3, 2.2], lensMm: 42 } },
    pm_cu: { desc: 'dekat; wajah tokoh', heroPosition: [-0.25, 0.056, 2.6], mood: 'surprised', camera: { from: [-0.4, 1.4, 5.1], to: [-0.3, 1.4, 4.8], lookFrom: [-0.25, 1.3, 2.6], lookTo: [-0.25, 1.3, 2.6], lensMm: 68 } },
    pm_belakang: { desc: 'sedang; dari balik punggung tokoh yang melihat tombol di seberang asam', heroPosition: [-0.75, 0.056, 2.3], characterProps: { facing: 'back' }, camera: { from: [0.35, 1.9, 6.6], to: [0.25, 1.85, 5.9], lookFrom: [0.05, 1.25, -1.5], lookTo: [0.1, 1.2, -1.5], lensMm: 34 } },
  },
};
