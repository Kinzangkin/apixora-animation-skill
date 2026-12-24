// Langit Pesawat: pesawat penumpang di atas lautan awan (zona 0) dan ruang kemudinya yang kosong (zona 1). Tanpa tokoh.
// Arah terbang zona 0 = HEAD (ke kamera, serong kanan). Di zona 1 depan = -z, jadi awan datang ke arah kamera.
import { mat4 } from '../../engine/math.js';
import { rnd } from '../props/parts.js';
import { awanGumpal, BENSIN, GAS, horizon, jarum, KEMUDI, kipasJet, kokpit, kolomKemudi, LAMPU_SAYAP, lampuBulat, MESIN_JET, PANEL_Z, pesawat, setir, tuasGas } from '../props/transit_kit.js';

const RY = -0.98, HEAD = [Math.cos(RY), -Math.sin(RY)], P0 = [0, 7, 0]; // heading (x, z), jet position
const fr = (v) => v - Math.floor(v), sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const pt = (m, [x, y, z]) => [0, 1, 2].map((i) => m[i] * x + m[4 + i] * y + m[8 + i] * z + m[12 + i]);
const N = 74, MERAH = [1, 0.10, 0.05], HIJAU = [0.15, 1, 0.35], ORANYE = [1, 0.5, 0.10];

export default {
  id: 'langit_pesawat',
  title: 'Langit Pesawat',
  desc: 'pesawat penumpang terbang sendiri di atas lautan awan (zona 0) dan kokpit kosong dengan setir, tuas gas, dan jarum bensin yang bergerak sendiri (zona 1); tanpa tokoh',
  safeZone: { xMin: -1, xMax: 1, zMin: 1.9, zMax: 3 },
  lamps: [],
  getLamps: (t, p) => { if ((p.zona ?? 0) < 0.5) return []; const w = warn(t, p); return [[0, 1.12, 0.05, 0.30], [0, 1.9, 1.5, 0.22], [0, 1.32, 0.0, 0.5 * w], [0, 0, 0, 0]]; },
  // zona 0 luar, 1 kokpit | bensin 1..0 jarum turun, lampu peringatan di bawah 0.25, mesin berhenti di 0 | turun 0..1 hidung menunduk lalu hilang ke dalam awan | awan 0..1.5 kepadatan
  sceneProps: ['zona', 'bensin', 'turun', 'awan'],
  build(b) { b.addBox(0, -60, 0, 0.1, 0.1, 0.1, [0.5, 0.6, 0.7]); },
  meshes: {
    jet: pesawat, kipas: kipasJet, kokpit, horizon, kolom: kolomKemudi, setir, tuas: tuasGas, jarum,
    awan0: awanGumpal(1), awan1: awanGumpal(2), awan2: awanGumpal(3),
    alas: (b) => b.addBox(0, -0.5, 0, 160, 1, 160, [0.42, 0.53, 0.70], [1, 0, 0.12, 'polos']),
    merah: (b) => lampuBulat(b, MERAH), mati: (b) => lampuBulat(b, MERAH, false), nav: (b) => b.addSphere(0, 0, 0, 0.05, 0.035, 0.05, [1, 1, 1], [0.2, 0, 1.6], 12, 8),
  },

  animate({ draw, mesh, life, t, p, at, shadow }) {
    const luar = (p.zona ?? 0) < 0.5, fuel = p.bensin ?? 1, turun = p.turun ?? 0, power = sm(0, 0.12, fuel), padat = p.awan ?? 1;
    // cloud sea: banks drift against the flight direction and wrap around far away
    const v = luar ? 2.6 : 5.5, dir = luar ? [-HEAD[0], -HEAD[1]] : [0, 1], n = Math.round(N * Math.min(1.5, padat)), X = luar ? 36 : 30, Z = 66, zMax = luar ? 13 : -9, up = luar ? 0 : -4.6 + 7.4 * sm(0.25, 1, turun);
    if (!shadow) draw(mesh.alas, at(0, up - 0.7, luar ? 0 : -89)); // zona 1: the cloud floor stays outside the windscreen
    if (!shadow) for (let i = 0; i < n; i++) {
      const x = (fr((((i * 0.618) % 1) * 2 * X + dir[0] * v * t) / (2 * X)) - 0.5) * 2 * X, z = zMax - Z * (1 - fr(rnd(i, 2) + (dir[1] * v * t) / Z)), s = 2.3 + rnd(i, 3) * 2.6, edge = sm(0, 5, z - zMax + Z) * (luar ? 1 : sm(0, 5, zMax - z));
      draw(mesh[`awan${i % 3}`], at(x, up - 0.75 + rnd(i, 4) * 0.55, z, { ry: i * 1.9, s: [s * 1.25, s * (0.55 + rnd(i, 5) * 0.4) * edge + 0.01, s] }));
    }
    if (luar) {
      // the jet breathes in the air; with `turun` the nose drops first, then it slides into the clouds
      const d = sm(0.12, 1.1, turun) ** 1.4, nose = 0.02 - 0.24 * sm(0, 0.45, turun), base = at(P0[0] + HEAD[0] * d * 5, P0[1] + Math.sin(t * 0.7) * 0.10 * (1 - d) - d * 10, P0[2] + HEAD[1] * d * 5, { ry: RY, rz: nose + Math.sin(t * 0.55) * 0.012, rx: Math.sin(t * 0.43) * 0.03 + 0.10 * d });
      draw(mesh.jet, base);
      const spin = t * (2.2 + 21 * power) * (power > 0.02 ? 1 : 0.45);
      for (const [x, y, z] of MESIN_JET) {
        draw(mesh.kipas, mat4.multiply(base, at(x - 0.06, y, z, { rx: spin })));
        const e = 1 - 0.9 * d; if (power > 0.03 && !shadow) for (let i = 0; i < 16; i++) { const u = fr(i / 16 + t * 0.5), q = pt(base, [x - 2.4 - u * 15, y + 0.06 * Math.sin(i * 2 + t), z]); life.halo(draw, ...q, 0.10 + u * 0.36, 0.30 * power * e * Math.sin(Math.PI * Math.min(1, u * 1.2 + 0.08)) * (1 - u), [0.85, 0.9, 1]); }
      }
      const blink = fr(t * 0.9) < 0.12 ? 1 : 0;
      for (const [s, c] of [[1, HIJAU], [-1, MERAH]]) { const q = pt(base, [LAMPU_SAYAP[0], LAMPU_SAYAP[1], LAMPU_SAYAP[2] * s]); draw(mesh.nav, at(...q), { tint: [...c, 0.85] }); life.halo(draw, ...q, 0.22, 0.9, c); life.halo(draw, ...q, 0.40, 0.9 * blink, [1, 1, 1]); }
      for (const l of [[0.1, 0.72, 0], [-0.3, -0.85, 0]]) { const q = pt(base, l); draw(mesh.nav, at(...q), { tint: [...MERAH, 0.85] }); life.halo(draw, ...q, 0.42, 1.0 * (fr(t * 0.9 + 0.5) < 0.16 ? 1 : 0.08), MERAH); }
      return;
    }
    // flight deck: the autopilot moves the controls, nobody is there
    draw(mesh.kokpit, at(0, 0, 0));
    const roll = Math.sin(t * 0.8) * 0.16 + Math.sin(t * 1.7 + 1) * 0.07 * (1 + 2 * turun), pitch = Math.sin(t * 0.6) * 0.03 + 0.09 * sm(0, 0.6, turun);
    for (const k of KEMUDI) { const base = at(...k, { rx: 0.12 - pitch }); draw(mesh.kolom, base); draw(mesh.setir, mat4.multiply(base, at(0, 0.38, 0.045, { rz: -roll }))); }
    GAS.forEach((g, i) => draw(mesh.tuas, at(...g, { rx: -0.42 + 0.14 * Math.sin(t * 0.7 + i * 0.35) + 0.75 * (1 - power) })));
    for (const s of [-1, 1]) draw(mesh.horizon, at(s * 0.53, 1.0 + 0.045 * sm(0.1, 0.8, turun), PANEL_Z + 0.022, { rz: roll * 0.5, s: 0.95 }));
    const f = Math.max(0, Math.min(1, fuel)), a = 2.15 - f * 4.3 + (f > 0.02 ? Math.sin(t * 7) * 0.012 : 0);
    draw(mesh.jarum, at(BENSIN[0], BENSIN[1], PANEL_Z, { rz: a }));
    const w = warn(t, p);
    for (const s of [-1, 1]) { draw(w > 0.5 ? mesh.merah : mesh.mati, at(s * 0.18, 1.225, PANEL_Z + 0.10, { s: 0.8 })); life.halo(draw, s * 0.18, 1.225, PANEL_Z + 0.14, 0.085, 0.8 * w, MERAH); }
  },

  crowd: [],

  lighting: {
    lp_siang: { base: 'vibrant_day', sunDir: [0.62, 0.55, 0.42], sunColor: [1.45, 1.32, 1.12], skyColor: [0.24, 0.42, 0.70], groundColor: [0.20, 0.25, 0.34], sunGlow: [0.55, 0.52, 0.42], emissive: 0.55, fogColor: [0.66, 0.80, 0.93], fogDensity: 0.012, skyTop: [0.05, 0.27, 0.74], skyHorizon: [0.66, 0.83, 0.95], sunScreen: [0.8, 0.92], luma: [60, 215] },
    lp_senja: { base: 'golden_hour', sunDir: [-0.45, 0.42, 0.62], emissive: 0.7, fogColor: [0.95, 0.58, 0.44], fogDensity: 0.013, skyTop: [0.10, 0.17, 0.46], skyHorizon: [1.0, 0.54, 0.34], sunScreen: [0.24, 0.55], sunDisc: [0.24, 0.55, 1], luma: [45, 205] },
    lp_kabin: { base: 'vibrant_day', sunDir: [0.25, 0.78, 0.55], sunColor: [0.95, 0.90, 0.80], skyColor: [0.30, 0.42, 0.60], groundColor: [0.12, 0.13, 0.17], emissive: 1, fogColor: [0.66, 0.80, 0.93], fogDensity: 0.012, skyTop: [0.05, 0.27, 0.74], skyHorizon: [0.66, 0.83, 0.95], sunScreen: [0.8, 0.95], lampGlow: 1.2, lampColor: [1, 0.62, 0.42], luma: [35, 200] },
    lp_kabin_senja: { base: 'lp_kabin', sunColor: [0.95, 0.52, 0.28], skyColor: [0.20, 0.22, 0.40], fogColor: [0.95, 0.58, 0.44], skyTop: [0.10, 0.17, 0.46], skyHorizon: [1.0, 0.54, 0.34], sunScreen: [0.3, 0.6], sunDisc: [0.3, 0.6, 1], luma: [25, 190] },
  },

  shots: {
    lp_wide: { desc: 'jauh; pesawat penumpang meluncur ke arah kamera di atas lautan awan', showCharacter: false, camera: { from: [12.0, 10.4, 9.0], to: [10.6, 9.4, 8.0], lookFrom: [0.2, 6.6, 0.4], lookTo: [0.3, 6.8, 0.4], lensMm: 29, aperture: 0 } },
    lp_samping: { desc: 'sedang; kamera terbang di samping badan pesawat, jendela dan mesin berputar', showCharacter: false, camera: { from: [-8.0, 9.2, 15.5], to: [-6.0, 8.7, 16.2], lookFrom: [1.0, 6.6, 2.0], lookTo: [2.0, 6.7, 2.8], lensMm: 32, aperture: 0 } },
    lp_mesin: { desc: 'dekat; kipas mesin berputar, lalu melambat saat bensin habis', showCharacter: false, sceneProps: { bensin: { from: 0.12, to: 0 } }, camera: { from: [5.6, 6.6, 5.6], to: [5.2, 6.5, 5.0], lookFrom: [2.1, 6.3, -0.3], lookTo: [2.1, 6.25, -0.3], lensMm: 48, aperture: 0 } },
    lp_atas: { desc: 'jauh; dari atas, bayangan sayap di hamparan awan', showCharacter: false, camera: { from: [-2, 25, 11], to: [-1, 23, 10], lookFrom: [0.4, 6, 0.2], lookTo: [0.4, 6, 0.4], lensMm: 34, aperture: 0 } },
    lp_kokpit: { desc: 'sedang; ruang kemudi kosong, setir dan tuas gas bergerak sendiri', showCharacter: false, lighting: 'lp_kabin', sceneProps: { zona: 1 }, camera: { from: [0.10, 1.78, 3.3], to: [0.03, 1.66, 2.75], lookFrom: [0, 1.14, -0.4], lookTo: [0, 1.12, -0.4], lensMm: 25, aperture: 0 } },
    lp_setir: { desc: 'dekat; setir berbelok sendiri di depan kursi kosong', showCharacter: false, lighting: 'lp_kabin', sceneProps: { zona: 1 }, camera: { from: [-0.10, 1.45, 1.35], to: [-0.22, 1.38, 1.15], lookFrom: [-0.48, 0.98, -0.4], lookTo: [-0.5, 1.0, -0.4], lensMm: 32, aperture: 0 } },
    lp_jarum: { desc: 'dekat; jarum bensin turun ke merah, lampu peringatan berkedip', showCharacter: false, lighting: 'lp_kabin_senja', sceneProps: { zona: 1, bensin: { from: 0.55, to: 0.02 } }, camera: { from: [0.14, 1.20, 0.95], to: [0.05, 1.12, 0.62], lookFrom: [0, 1.05, -0.44], lookTo: [0, 1.04, -0.44], lensMm: 46, aperture: 0 } },
    lp_kokpit_turun: { desc: 'sedang; dari kokpit kosong, awan naik menelan kaca depan', showCharacter: false, lighting: 'lp_kabin_senja', sceneProps: { zona: 1, bensin: 0.02, turun: { from: 0.1, to: 0.95 } }, camera: { from: [0.0, 1.70, 2.6], to: [0.0, 1.62, 1.9], lookFrom: [0, 1.25, -0.4], lookTo: [0, 1.4, -0.4], lensMm: 25, aperture: 0 } },
    lp_menghilang: { desc: 'jauh; senja, mesin diam, hidung pesawat menunduk pelan lalu hilang ke dalam awan', showCharacter: false, lighting: 'lp_senja', sceneProps: { bensin: 0, turun: { from: 0, to: 1, start: 0.05, end: 0.95 } }, camera: { from: [-8.6, 8.8, 13.5], to: [-8.0, 7.6, 15.5], lookFrom: [0.6, 6.3, 0], lookTo: [2.4, 2.6, 3], lensMm: 30, aperture: 0 } },
  },
};
/** Warning lamp 0..1: blinks once the tank is nearly empty. */
function warn(t, p) { const f = p.bensin ?? 1; return f > 0.25 ? 0 : fr(t * 1.6) < 0.55 ? 1 : 0.06; }
