// Luar Angkasa: matahari yang bisa padam, bumi dengan benua asli, es yang tumbuh dari kutub, bulan, irisan inti bumi, dan orbit mini.
// Tidak ada lantai: tokoh tidak dipakai di sini. Bumi di E (jari-jari R), matahari di SUN (arah cahaya preset as_belakang).
import { earth, clouds, iceShell, iceScale, cityLights, earthCut, moon, sun, prominence, starfield } from '../props/planet_kit.js';
import { rnd } from '../props/parts.js';

const E = [0, 3, 0], R = 1.7, SUN = [-13, 7.5, -25], SR = 6, MOON = [3.1, 4.7, -1.8], MR = 0.52, CUT = [10, 104], FACE = -80; // FACE turns the open slice to the camera
const GOLD = [1, 0.62, 0.20], WHITE = [1, 0.90, 0.66], fr = (x) => x - Math.floor(x), len = (v) => Math.hypot(...v), unit = (v) => { const l = len(v) || 1; return v.map((x) => x / l); };
const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const aim = (d) => ({ ry: Math.atan2(d[0], d[2]), rx: -Math.asin(Math.max(-1, Math.min(1, d[1]))) }); // turns a mesh built along +z onto direction d
const FROM_LEFT = unit([-0.62, 0.34, 0.70]);
const OR = 1.9, OC = [0, 3, 0]; // small solar system: ring radius and centre

export default {
  id: 'angkasa',
  title: 'Luar Angkasa',
  desc: 'matahari yang bisa padam, bumi dengan benua asli, awan, lampu kota, es dari kutub, bulan berkawah, irisan inti bumi, orbit yang lepas; tanpa tokoh',
  safeZone: { xMin: -3, xMax: 3, zMin: 1.9, zMax: 4.2 },
  lamps: [],
  // matahari 1 menyala..0 padam (pasangkan dengan lightScale) | cahaya 0..1 ekor cahaya terakhir berjalan ke bumi (-1 = tanpa sinar) | es 0..1 | lampu 0..1 lampu kota
  // potong 0/1 irisan bumi | laju 0..1 garis kecepatan | orbit >0 tata surya mini: 0..1 mengitari, 1..2 lepas lurus | pantul 0..1 sinar memantul | jarak 0..1 matahari mengecil | putar derajat awal bumi
  sceneProps: ['matahari', 'cahaya', 'es', 'lampu', 'potong', 'laju', 'orbit', 'pantul', 'jarak', 'putar'],

  build(b) { starfield(b); },

  meshes: {
    earth: (b) => earth(b), clouds: (b) => clouds(b), ice: (b) => iceShell(b), cities: (b) => cityLights(b), moon: (b) => moon(b), sun: (b) => sun(b), prom: (b) => prominence(b, 3),
    cut: (b) => { earth(b, { cut: CUT }); earthCut(b, CUT); }, cutClouds: (b) => clouds(b, { cut: CUT }),
    ray: (b) => b.addTube([[0, 0, -0.5], [0, 0, 0], [0, 0, 0.5]], [0.12, 1, 0.12], WHITE, [1, 0, 1.6], 6),
    ring: (b) => { const n = 120; for (let i = 0; i < n; i += 2) { const p = (k) => { const a = (k / n) * Math.PI * 2; return [Math.cos(a), 0, Math.sin(a)]; }; b.addTube([p(i), p(i + 0.7), p(i + 1.35)], 0.0045, [0.35, 0.62, 1], [1, 0, 0.9], 6); } },
  },

  animate({ draw, mesh, life, t, p, at, shadow }) {
    const power = p.matahari ?? 1, day = (p.lightScale ?? 1), glow = (x, y, z, r, k, c) => life.halo(draw, x, y, z, r, k, c);
    const star = (c, r) => {
      const k = power * (0.96 + 0.04 * Math.sin(t * 2.3));
      draw(mesh.sun, at(...c, { ry: t * 0.05, s: r }), { tint: [0.035, 0.012, 0.010, 1 - k] });
      if (power < 0.02) return;
      for (const [rz, rx, s] of [[0.9, 0.2, 1], [-1.2, -0.1, 1.25], [2.6, 0.15, 0.9], [-2.3, 0.1, 1.1]]) draw(mesh.prom, at(...c, { rz: rz + Math.sin(t * 0.2 + rz) * 0.03, rx, s: r * (0.996 + 0.012 * Math.sin(t * 0.8 + rz * 3)) }), { tint: [0, 0, 0, 1 - k] });
      glow(...c, r * 1.22, 0.30 * k, [1, 0.42, 0.08]); glow(...c, r * 1.7, 0.42 * k, [1, 0.36, 0.07]); glow(...c, r * 2.7, 0.30 * k, [1, 0.30, 0.06]);
    };
    if (p.orbit !== undefined) { // small model of the orbit: the Earth goes round, then flies off along the tangent
      const o = p.orbit, a0 = 2.5, a1 = 6.03, a = a0 + (a1 - a0) * Math.min(1, o), on = [OC[0] + Math.cos(a) * OR, OC[1], OC[2] + Math.sin(a) * OR], dir = [-Math.sin(a), 0, Math.cos(a)], far = Math.max(0, o - 1) * 3.4, q = add(on, dir, far);
      star(OC, 0.62);
      draw(mesh.ring, at(...OC, { s: OR }));
      const e = 0.30; draw(mesh.earth, at(...q, { ry: t * 0.5, s: e })); draw(mesh.clouds, at(...q, { ry: t * 0.55, s: e * 1.012 }));
      if (!shadow) {
        glow(...add(q, [0, 0, -0.06]), e * 1.35, 0.35, [0.25, 0.55, 1]);
        for (let i = 0; i < 26; i++) { const b = i * 0.085, back = far - b; if (far > 0 && back > -0.02) glow(...add(on, dir, back), 0.05 * (1 - i / 34), 1.1 * (1 - i / 26), [0.45, 0.75, 1]); }
      }
      return;
    }
    const away = p.jarak ?? 0, S = add(SUN, [-6, 2, -14], away);
    if (!shadow && power >= 0) star(S, SR * (1 - away * 0.80));
    // Earth
    const spin = ((p.putar ?? -100) * Math.PI) / 180 + 0.16 * Math.sin(t * 0.13), es = iceScale(p.es ?? 0);
    if (p.potong) {
      const ry = (FACE * Math.PI) / 180 + Math.sin(t * 0.25) * 0.05;
      draw(mesh.cut, at(...E, { ry, s: R })); draw(mesh.cutClouds, at(...E, { ry, s: R * 1.012 }));
      const beat = 1 + 0.12 * Math.sin(t * 2.2); glow(E[0], E[1], E[2], R * 0.30, 0.16 * beat, [1, 0.62, 0.20]); glow(E[0], E[1], E[2], R * 0.8, 0.07 * beat, [1, 0.32, 0.06]);
    } else {
      draw(mesh.earth, at(...E, { ry: spin, s: R }));
      if (es) draw(mesh.ice, at(...E, { ry: spin, s: R * es }));
      if ((p.es ?? 0) < 0.98) draw(mesh.clouds, at(...E, { ry: spin + 0.12 * Math.sin(t * 0.05), s: R * (1.014 - 0.03 * sm(0.55, 0.98, p.es ?? 0)) }));
      const c = (p.lampu ?? 0); if (c > 0.01 && !shadow) draw(mesh.cities, at(...E, { ry: spin, s: R * (0.985 + 0.02 * c) }));
    }
    draw(mesh.moon, at(...MOON, { ry: 0.6 + t * 0.02, s: MR }));
    if (shadow) return;
    const back = unit(add(E, p.camPos || [0, 3, 9], -1)), air = add(E, back, R * (p.potong ? 1.75 : 0.62));
    glow(...air, R * (p.potong ? 1.6 : 1.42), 0.10 + 0.34 * Math.min(1, day), [0.16, 0.42, 1]); // air, seen past the edge

    // The last light: streaks on their way from the sun to the Earth. Its tail has passed everything behind `cahaya`.
    const tail = p.cahaya ?? -1;
    if (tail > -1) {
      const way = add(E, S, -1), L = len(way), d = unit(way), o = aim(d), side = unit([d[2], 0, -d[0]]), up = [d[1] * side[2], d[2] * side[0] - d[0] * side[2], -d[1] * side[0]];
      for (let i = 0; i < 260; i++) {
        const u = fr(rnd(i, 1) + t * (0.10 + rnd(i, 4) * 0.03)), k = u * L; if (u < tail || k < SR * 0.95 || k > L - R * 0.9) continue;
        const a = rnd(i, 2) * 6.283, r = Math.sqrt(rnd(i, 3)) * (SR * 0.55 * (1 - u) + R * 1.0 * u), q = add(add(add(S, d, k), side, Math.cos(a) * r), up, Math.sin(a) * r), edge = sm(tail, tail + 0.03, u);
        draw(mesh.ray, at(...q, { ...o, s: [0.016, 0.016, (0.6 + rnd(i, 5) * 1.0) * edge + 0.01] }));
      }
      if (tail > 0.12 && tail < 0.99) { const q = add(S, d, tail * L); glow(...q, 0.9 * (1 - tail) + 1.5 * tail, 0.5, GOLD); }
    }
    // Sunlight thrown back by the ice
    const refl = p.pantul ?? 0;
    if (refl > 0) for (let i = 0; i < 46; i++) {
      const a = rnd(i, 1) * 6.283, r = Math.sqrt(rnd(i, 2)) * 0.80, sx = unit([FROM_LEFT[2], 0, -FROM_LEFT[0]]), sy = [FROM_LEFT[1] * sx[2], FROM_LEFT[2] * sx[0] - FROM_LEFT[0] * sx[2], -FROM_LEFT[1] * sx[0]];
      const n = add(add(FROM_LEFT.map((v) => v * Math.sqrt(1 - r * r)), sx, Math.cos(a) * r), sy, Math.sin(a) * r), hit = add(E, n, R * 1.02), c = n[0] * FROM_LEFT[0] + n[1] * FROM_LEFT[1] + n[2] * FROM_LEFT[2], out = unit(add(n.map((v) => v * 2 * c), FROM_LEFT, -1));
      const u = fr(rnd(i, 3) + t * 0.42) * 2 - 1, inn = u < 0, q = inn ? add(hit, FROM_LEFT, -u * 5) : add(hit, out, u * 4 * refl), k = inn ? 1 : (1 - u) * refl;
      if (k > 0.02) { draw(mesh.ray, at(...q, { ...aim(inn ? FROM_LEFT : out), s: [0.011, 0.011, 0.55 * Math.min(1, Math.abs(u) * 5 + 0.05)] })); if (!inn && u < 0.14) glow(...hit, 0.16, 1.1 * (1 - u / 0.14) * refl, WHITE); }
    }
    // Speed: dust streaks rush past while the Earth stays in the middle of the frame
    const v = p.laju ?? 0;
    if (v > 0.01) for (let i = 0; i < 90; i++) { const x = 11 - fr(rnd(i, 1) + t * (0.35 + rnd(i, 4) * 0.5)) * 22, a = rnd(i, 2) * 6.283, r = 2.3 + rnd(i, 3) * 5; draw(mesh.ray, at(x, E[1] + Math.sin(a) * r, E[2] + Math.cos(a) * r * 0.8, { ry: Math.PI / 2, s: [0.008, 0.008, (0.5 + rnd(i, 5) * 2.4) * v] })); }
  },

  crowd: [],

  lighting: {
    as_depan: { base: 'pitch_dark', sunDir: FROM_LEFT, sunColor: [2.5, 2.35, 2.15], skyColor: [0.05, 0.13, 0.34], groundColor: [0.008, 0.012, 0.03], fogColor: [0, 0, 0], fogDensity: 0, skyTop: [0.0025, 0.004, 0.014], skyHorizon: [0.006, 0.007, 0.026], stars: 0, emissive: 1, lampGlow: 1.2, lampColor: [1, 0.55, 0.2], exposure: 1.08, luma: [1, 140] },
    as_belakang: { base: 'as_depan', sunDir: unit(add(SUN, E, -1)), sunColor: [3.4, 2.7, 2.0], skyColor: [0.026, 0.055, 0.14], luma: [1, 185] },
    as_bintang: { base: 'as_depan', sunColor: [0.42, 0.56, 0.90], skyColor: [0.05, 0.11, 0.26], luma: [1, 140] },
  },

  shots: {
    as_matahari: { desc: 'dekat; matahari raksasa mendidih memenuhi layar, lalu padam (matahari 1>0)', showCharacter: false, lighting: 'as_belakang', sceneProps: { matahari: { from: 1, to: 0, start: 0.45, end: 0.65 }, lightScale: { from: 1, to: 0, start: 0.45, end: 0.65 } }, camera: { from: [-10.5, 6.6, -1.5], to: [-11.0, 6.8, -4.0], lookFrom: [-13, 7.1, -25], lookTo: [-13, 7.3, -25], lensMm: 38, aperture: 0 } },
    as_hidup: { desc: 'sedang; bumi biru yang hidup, berputar pelan', showCharacter: false, sceneProps: { matahari: -1 }, camera: { from: [0.8, 3.6, 11.6], to: [0.3, 3.3, 10.0], lookFrom: [0, 3, 0], lookTo: [0, 3, 0], lensMm: 48, aperture: 0 } },
    as_cahaya: { desc: 'jauh; cahaya terakhir berjalan dari matahari ke bumi, ekornya makin dekat (cahaya 0>1)', showCharacter: false, lighting: 'as_belakang', sceneProps: { matahari: 0, cahaya: { from: 0.1, to: 0.9, ease: 'linear' } }, camera: { from: [5.4, 7.7, 5.4], to: [4.8, 7.2, 5.0], lookFrom: [-0.9, 5.0, -2.6], lookTo: [-0.9, 4.8, -2.6], lensMm: 29, aperture: 0 } },
    as_gelap: { desc: 'sedang; sinar di bumi padam, lampu kota menyala', showCharacter: false, sceneProps: { matahari: -1, putar: -112, lightScale: { from: 1, to: 0.03, start: 0.25, end: 0.6 }, lampu: { from: 0, to: 1, start: 0.45, end: 0.75 } }, camera: { from: [0.6, 3.5, 11], to: [0.2, 3.3, 9.6], lookFrom: [0, 3, 0], lookTo: [0, 3, 0], lensMm: 48, aperture: 0 } },
    as_bulan: { desc: 'dekat; bulan berkawah kehilangan cahaya', showCharacter: false, sceneProps: { matahari: -1, lightScale: { from: 1, to: 0.02, start: 0.3, end: 0.75 } }, camera: { from: [1.2, 4.4, 2.4], to: [1.5, 4.5, 1.6], lookFrom: [3.1, 4.7, -1.8], lookTo: [3.1, 4.7, -1.8], lensMm: 62, aperture: 0 } },
    as_orbit: { desc: 'jauh; bumi lepas dari orbit dan melesat lurus (orbit 0>2)', showCharacter: false, sceneProps: { matahari: 0, orbit: { from: 0, to: 2, ease: 'linear' }, lightScale: 0.8 }, camera: { from: [0.3, 9.4, 7.0], to: [1.6, 9.2, 8.0], lookFrom: [0.1, 3, 0.3], lookTo: [1.3, 3, 1.2], lensMm: 40, aperture: 0 } },
    as_laju: { desc: 'sedang; bumi gelap melesat, garis cahaya lewat', showCharacter: false, lighting: 'as_bintang', sceneProps: { matahari: -1, laju: 1, lampu: 1, lightScale: 0.6, putar: -125 }, camera: { from: [-4.4, 4.0, 9.6], to: [-2.6, 3.4, 10.4], lookFrom: [0, 3, 0], lookTo: [0, 3, 0], lensMm: 46, shake: 0.02, aperture: 0 } },
    as_beku: { desc: 'sedang; es menjalar dari kutub sampai seluruh bumi putih (es 0>1)', showCharacter: false, lighting: 'as_bintang', sceneProps: { matahari: -1, lightScale: 1.5, es: { from: 0, to: 1, ease: 'linear' }, putar: -105 }, camera: { from: [0.4, 4.6, 10.6], to: [0.1, 3.4, 9.8], lookFrom: [0, 3, 0], lookTo: [0, 3, 0], lensMm: 48, aperture: 0 } },
    as_potong: { desc: 'sedang; bumi teriris, mantel dan inti menyala', showCharacter: false, lighting: 'as_bintang', sceneProps: { matahari: -1, potong: 1, lightScale: 1.4 }, camera: { from: [0.9, 5.4, 10.8], to: [0.3, 4.2, 8.4], lookFrom: [0, 3, 0], lookTo: [0, 3, 0], lensMm: 48, aperture: 0 } },
    as_inti: { desc: 'dekat; inti bumi berpijar di dalam irisan', showCharacter: false, lighting: 'as_bintang', sceneProps: { matahari: -1, potong: 1, lightScale: 1.2 }, camera: { from: [0.4, 4.0, 6.0], to: [0.2, 3.6, 4.9], lookFrom: [0, 3, 0], lookTo: [0, 3, 0], lensMm: 50, aperture: 0 } },
    as_terbit: { desc: 'jauh; matahari menyala lagi di balik bumi beku (matahari 0>1)', showCharacter: false, lighting: 'as_belakang', sceneProps: { es: 1, putar: -105, matahari: { from: 0, to: 1, start: 0.3, end: 0.6 }, lightScale: { from: 0.03, to: 1, start: 0.3, end: 0.6 } }, camera: { from: [3.4, 4.2, 7.6], to: [3.4, 4.9, 7.6], lookFrom: [-0.6, 4.1, -2], lookTo: [-0.6, 4.4, -2], lensMm: 32, aperture: 0 } },
    as_jauh: { desc: 'jauh; bumi beku di depan, matahari tinggal titik kecil', showCharacter: false, lighting: 'as_belakang', sceneProps: { es: 1, laju: 0.5, putar: -105, jarak: { from: 0.1, to: 0.4 } }, camera: { from: [2.8, 4.8, 5.6], to: [4.4, 6.4, 9.0], lookFrom: [-0.6, 4.2, -2], lookTo: [-0.8, 4.8, -2], lensMm: 34, aperture: 0 } },
    as_pantul: { desc: 'sedang; bumi putih memantulkan sinar matahari ke angkasa', showCharacter: false, sceneProps: { matahari: -1, lightScale: 0.55, es: 1, pantul: 1, putar: -105 }, camera: { from: [1.6, 3.7, 11.8], to: [0.8, 3.4, 10.6], lookFrom: [-0.3, 3.2, 0], lookTo: [-0.3, 3.2, 0], lensMm: 42, aperture: 0 } },
  },
};
