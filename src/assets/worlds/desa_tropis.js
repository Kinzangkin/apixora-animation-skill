// Desa Tropis: kampung kayu Nusantara di tepi kolam teratai. Satu tempat untuk siang, tanpa matahari (dark), beku (snow), dan fajar.
// Semua keadaan lewat sceneProps umum dark / snow; di sini hanya burung, embun, es di atap, napas, salju turun, dan api unggun.
import { groundWithPond, pondWater, lotusPad, lotusFlower, icicles, taroLeaf, DROPS, frostStar, songbird, beakHalf, campfire, flame, wobble } from '../props/desa_kit.js';
import { rnd } from '../props/parts.js';

const GRASS = [0.13, 0.27, 0.075], MUD = [0.17, 0.10, 0.055], WARM = [1.0, 0.66, 0.30];
const POND = { x: 5.0, z: 0.5, rx: 3.75, rz: 3.3 }, WATER_Y = -0.1;
const HOUSE = [-2.5, -3.5, 0.2], LAMPS = [[-5.1, 2.62, -1.3], [1.35, 2.62, -3.0]], FIRE = [-0.05, 0.9];
const LEAF = [-2.15, 0.86, 3.75], BRANCH = [[-5.3, 2.5, 0.9], [-4.5, 3.0, 1.25], [-3.6, 3.12, 1.5], [-2.7, 3.02, 1.7], [-2.0, 3.1, 1.8]], PERCH = [[-3.82, 1], [-3.2, -1], [-2.62, -1]];
const branchY = (x) => { for (let i = 1; i < BRANCH.length; i++) if (x <= BRANCH[i][0]) { const [a, c] = [BRANCH[i - 1], BRANCH[i]], k = (x - a[0]) / (c[0] - a[0]); return [a[1] + (c[1] - a[1]) * k, a[2] + (c[2] - a[2]) * k]; } return [3.1, 1.8]; };
const fr = (x) => x - Math.floor(x), clamp = (v) => Math.max(0, Math.min(1, v));

const cam = (from, to, lookFrom, lookTo, lensMm, o = {}) => ({ from, to, lookFrom, lookTo, lensMm, ...o });
const WIDE = cam([1.0, 2.7, 11.4], [0.6, 2.4, 9.8], [-0.1, 2.75, -3], [-0.2, 2.75, -3], 27);
const FAMILY = [{ character: 'ibu_hijab', position: [0.62, 2.35], mood: 'look_up' }, { character: 'bocah_sekolah', position: [0.12, 2.95], mood: 'look_up' }];

export default {
  id: 'desa_tropis',
  title: 'Desa Tropis',
  desc: 'kampung kayu Nusantara di tepi kolam teratai: rumah panggung, sawah, kelapa, perahu; bisa siang, tanpa matahari, beku, dan fajar',
  safeZone: { xMin: -3, xMax: 1.5, zMin: 1.4, zMax: 4.2 },
  lamps: LAMPS,
  getLamps: (t, p) => [...LAMPS.map((l) => [...l, 0.9]), [-2.2, 2.2, -0.9, 0.9], p.api ? [FIRE[0], 0.75, FIRE[1] + 0.15, 1.9 * p.api * (0.9 + 0.1 * Math.sin(t * 11) + 0.07 * Math.sin(t * 23))] : [0, -50, 0, 0]],
  sceneProps: ['burung', 'embun', 'es', 'napas', 'saljuTurun', 'api'],

  build(b, place) {
    groundWithPond(b, POND, { grass: GRASS, mud: MUD });
    pondWater(b, POND, WATER_Y);
    place(b, 'jalan_setapak', [-1.0, 1.9], { length: 7.5, w: 1.25, col: [0.30, 0.26, 0.21], ry: 0.12 });

    place(b, 'rumah_panggung', [HOUSE[0], HOUSE[1]], { ry: HOUSE[2], wall: [0.42, 0.24, 0.12], roof: [0.36, 0.13, 0.075] });
    place(b, 'rumah_atap', [-8.2, -7.4], { ry: 0.5, s: 0.95, wall: [0.62, 0.52, 0.36], roof: [0.40, 0.15, 0.09] });
    place(b, 'rumah_atap', [1.4, -11.2], { ry: -0.15, s: 1.0, wall: [0.56, 0.46, 0.34], roof: [0.33, 0.12, 0.08] });
    place(b, 'rumah_panggung', [8.8, -10.8], { ry: -0.4, s: 0.9, roof: [0.27, 0.17, 0.10] });
    place(b, 'warung', [-6.6, -2.4], { ry: 0.55 });

    // Paddies step up behind the pond
    [[5.0, -4.7, 0], [5.5, -7.3, 0.2]].forEach(([x, z, y], i) => {
      b.addBevelBox(x, y - 0.1, z, 6.6, 0.44, 2.4, MUD, [0.95, 0, 0, 'tanah'], 0.08);
      place(b, 'petak_tanaman', [x, y + 0.12, z], { rows: 5, w: 6.1, d: 2.0, crop: 'padi', edge: [0.24, 0.17, 0.09], col: i ? [0.42, 0.44, 0.09] : [0.18, 0.46, 0.09] });
    });

    // Life around the pond
    for (let i = 0; i < 17; i++) { const a = rnd(i, 1) * 6.28, k = 0.25 + rnd(i, 2) * 0.6, x = POND.x + Math.cos(a) * POND.rx * k, z = POND.z + Math.sin(a) * POND.rz * k; if (Math.hypot(x - 4.9, (z + 0.7) * 1.8) < 1.7) continue; b.at([x, WATER_Y + 0.004, z], { ry: i }, () => lotusPad(b, 0.2 + rnd(i, 3) * 0.17, i)); if (i % 3 === 0) b.at([x + 0.2, WATER_Y + 0.02, z + 0.16], {}, () => lotusFlower(b, 0.17 + rnd(i, 4) * 0.05, i % 2 ? [0.80, 0.34, 0.48] : [0.80, 0.68, 0.70])); }
    for (const [x, z, r] of [[2.35, 1.5, 0.33], [2.75, 1.95, 0.25], [2.2, 0.75, 0.24]]) b.at([x, WATER_Y + 0.004, z], { ry: x * 5 }, () => lotusPad(b, r, x * 9));
    b.at([2.45, WATER_Y + 0.02, 1.12], {}, () => lotusFlower(b, 0.21));
    for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.28 + rnd(i, 5) * 0.2, w = wobble(a) * (1.05 + rnd(i, 6) * 0.05), x = POND.x + Math.cos(a) * POND.rx * w, z = POND.z + Math.sin(a) * POND.rz * w; if (z > 2.9 && x < 6) continue; place(b, 'rumput', [x, z], { s: 0.7 + rnd(i, 7) * 0.7, ry: i, seed: i, detail: 0.7 }); }

    // Trees frame the village
    place(b, 'pohon', [-5.6, 0.6], { style: 'mangga', h: 4.2, seed: 3 });
    place(b, 'pohon', [2.5, -2.95], { style: 'pisang', s: 0.95, seed: 2 });
    place(b, 'pohon', [-0.05, -6.6], { style: 'kelapa', h: 5.6, seed: 4 });
    place(b, 'pohon', [3.4, -9.6], { style: 'kelapa', h: 6.4, seed: 7 });
    place(b, 'pohon', [-5.4, -7.2], { style: 'kelapa', h: 6.8, seed: 5 });
    place(b, 'pohon', [-5.0, -4.9], { style: 'pisang', s: 1.1, seed: 9 });
    place(b, 'pohon', [9.7, -2.6], { style: 'mangga', h: 4.4, seed: 6 });
    place(b, 'pohon', [-10.5, -11], { style: 'beringin', s: 1.3, seed: 2 }); place(b, 'pohon', [11.8, -8.2], { style: 'kelapa', h: 6.2, seed: 3 });

    place(b, 'sumur', [0.55, -2.3], { ry: -0.35, s: 0.82 });
    for (const [x, , z] of LAMPS) place(b, 'lampu_jalan', [x, z], {});
    place(b, 'pagar', [-5.6, 1.9], { style: 'kayu', length: 3.2, ry: 0.1 });
    place(b, 'tong', [-0.35, -1.7], {}); place(b, 'peti', [-4.6, -0.9], { ry: 0.4 }); place(b, 'gerobak', [-5.2, -0.6], { ry: 0.5, load: 'buah' });
    for (const [x, z] of [[-3.9, -1.0], [-0.55, -3.2], [1.7, -3.8], [-6.8, 1.2]]) place(b, 'semak', [x, z], { ry: x, seed: Math.round(z * 7), bloom: [0.80, 0.25, 0.14] });
    for (let i = 0; i < 26; i++) { const x = -5 + rnd(i, 11) * 6, z = -1.4 + rnd(i, 12) * 2.6; if (Math.abs(x + 1.0) > 0.85 && Math.hypot(x - FIRE[0], z - FIRE[1]) > 0.8) place(b, i % 4 ? 'rumput' : 'bunga', [x, z], { ry: i, s: 0.55 + rnd(i, 13) * 0.5, seed: i, detail: 0.7 }); }
    // Foreground, sides only
    for (let i = 0; i < 20; i++) { const s = i % 2 ? 1 : -1; place(b, i % 5 === 1 ? 'bunga' : 'rumput', [s > 0 ? 1.7 + rnd(i, 14) * 2.6 : -1.5 - rnd(i, 14) * 2.6, 4.5 + rnd(i, 15) * 2.4], { ry: i, s: 0.6 + rnd(i, 16) * 0.5, seed: i + 40, detail: 0.7 }); }

    // Mango branch where the birds sit
    b.addTube(BRANCH, [0.075, 0.058, 0.045, 0.032, 0.014], [0.20, 0.13, 0.075]);
    for (let i = 0; i < 34; i++) { const x = -4.5 + (i / 33) * 2.55, [y, z] = branchY(x), up = i % 3 ? 1 : -1; if (up > 0 && PERCH.some(([q]) => Math.abs(q - x) < 0.17)) continue; const a = rnd(i, 21) * 6.28; b.addLeaf([x, y, z], [0.5 + Math.cos(a) * 0.5, up * (0.25 + rnd(i, 22) * 0.5), Math.sin(a) * 0.8], 0.22 + rnd(i, 23) * 0.13, 0.075, [0.12 + rnd(i, 24) * 0.09, 0.36 + rnd(i, 25) * 0.1, 0.08], { phase: i, droop: 0.4 }); }

    // Taro plant: the hero leaf of the dew shots
    b.at(LEAF, { ry: 0.25, rx: 0.12, s: 0.62 }, () => taroLeaf(b));
    b.at([LEAF[0] - 0.62, 0.6, LEAF[2] - 0.36], { ry: -0.8, rx: 0.2, s: 0.52 }, () => taroLeaf(b, 1, [0.09, 0.31, 0.12]));
    b.at([LEAF[0] + 0.34, 0.5, LEAF[2] - 0.62], { ry: 1.0, rx: 0.25, s: 0.44 }, () => taroLeaf(b, 1, [0.12, 0.38, 0.13]));

    [[-19, -19, 1.3], [-6, -24, 1.7], [9, -25, 1.9], [22, -20, 1.4]].forEach(([x, z, s], i) => place(b, 'bukit', [x, z], { s, h: 3, col: [[0.10, 0.23, 0.12], [0.08, 0.19, 0.15], [0.08, 0.18, 0.17], [0.10, 0.22, 0.11]][i] }));
  },

  meshes: {
    perahu: (b, place) => place(b, 'perahu', [0, 0, 0], { col: [0.30, 0.15, 0.07], stripe: [0.10, 0.36, 0.42], sail: null }),
    es: (b) => b.at([0, 0, 0], {}, () => icicles(b, 4.2, 3)),
    tetes: (b) => { b.addSphere(0, 0, 0, 1, 0.78, 1, [0.30, 0.58, 0.52], [0.06, 0.2, 0.06], 20, 14); b.addSphere(-0.34, 0.50, 0.34, 0.2, 0.15, 0.15, [0.85, 0.95, 1], [0.1, 0, 1.2], 10, 8); },
    beku: (b) => { b.addGlobe(0, 0, 0, 1, (la, lo) => { const n = Math.sin(la * 0.07) * Math.sin((lo * Math.PI) / 60) + Math.sin(la * 0.05 + (lo * Math.PI) / 90); return { h: n * 0.03, col: [0.36 + n * 0.10, 0.60 + n * 0.08, 0.76], mat: [0.08, 0, 0.16] }; }, 40, 24); b.at([0, 0.1, 0], { s: 1.05 }, () => frostStar(b, 2)); },
    bintangEs: (b) => frostStar(b, 7),
    burung: (b) => songbird(b), burung2: (b) => songbird(b, [0.10, 0.17, 0.30], [0.78, 0.42, 0.22]),
    paruhA: (b) => beakHalf(b, 1), paruhB: (b) => beakHalf(b, -1),
    unggun: (b) => campfire(b), lidah: (b) => flame(b, [1.0, 0.34, 0.05]), lidahDalam: (b) => flame(b, [1.0, 0.72, 0.22]),
    kilau: (b) => b.addSphere(0, 0, 0, 1, 1, 1, [0.9, 0.95, 1], [0.1, 0, 2.2], 6, 4),
  },

  animate({ draw, mesh, life, t, p, at }) {
    const dark = p.dark ?? 0, snow = p.snow ?? 0, day = 1 - clamp(dark * 1.6), wind = p.wind ?? 1, frozen = clamp(snow * 1.4 - 0.3);
    draw(mesh.perahu, at(5.0, WATER_Y - 0.17 + Math.sin(t * 1.1) * 0.015 * (1 - frozen), -0.7, { ry: 0.35 + Math.sin(t * 0.4) * 0.03 * (1 - frozen), rz: Math.sin(t * 0.9) * 0.02 * (1 - frozen) }));

    // Icicles on the front eave of the main house
    const es = p.es ?? 0;
    if (es > 0.02) { const [hx, hz, r] = HOUSE, l = 2.49; draw(mesh.es, at(hx + Math.sin(r) * l, 0.06 + 2.79, hz + Math.cos(r) * l, { ry: r, s: [1, es, 1] })); }

    // Dew on the taro leaf: liquid, then frozen from the tip upwards
    const k = clamp(p.embun ?? 0), cs = Math.cos(0.25), sn = Math.sin(0.25), cx = Math.cos(0.12), sx = Math.sin(0.12), S = 0.62;
    const onLeaf = ([x, y, z]) => { const y2 = y * cx - z * sx, z2 = y * sx + z * cx; return [LEAF[0] + (x * cs + z2 * sn) * S, LEAF[1] + y2 * S, LEAF[2] + (-x * sn + z2 * cs) * S]; };
    DROPS.forEach((d, i) => {
      const q = clamp(k * 1.7 - rnd(i, 31) * 0.7), pos = onLeaf(d), r = d[3] * S * 1.25;
      if (q < 0.98) draw(mesh.tetes, at(...pos, { s: r * (1 - q * 0.15) }), { tint: [0.62, 0.78, 0.88, q * 0.7] });
      if (q > 0.02) draw(mesh.beku, at(...pos, { ry: i, s: [r * (0.5 + 0.55 * q), r * (0.4 + 0.45 * q), r * (0.5 + 0.55 * q)] }));
      if (q > 0.3 && i % 2) draw(mesh.bintangEs, at(...onLeaf([d[0] * 0.8 + 0.03, d[1] - 0.012, d[2] + 0.05]), { ry: i * 2, s: 0.026 * (q - 0.3) }));
    });

    // Songbirds on the branch
    if (p.burung ?? 1) PERCH.slice(0, Math.max(1, Math.round((p.burung ?? 1) * 3))).forEach(([x, dir], i) => {
      const [y, z] = branchY(x), beat = fr(t * 0.55 + i * 0.37), sing = beat < 0.55 ? Math.abs(Math.sin(t * 13 + i)) : 0, hop = Math.max(0, Math.sin(fr(t * 0.31 + i * 0.41) * 20)) * (fr(t * 0.31 + i * 0.41) < 0.157 ? 0.05 : 0), s = 1.55, ry = dir > 0 ? -0.55 : Math.PI + 0.55, tilt = sing * 0.10 + 0.04, m = { ry, rz: tilt, s };
      const base = [x, y + 0.035 + hop, z];
      draw(i % 2 ? mesh.burung2 : mesh.burung, at(...base, m));
      const hx = 0.112, hy = 0.168, c = Math.cos(tilt), n = Math.sin(tilt), lx = (hx * c - hy * n) * s, ly = (hx * n + hy * c) * s, bk = [base[0] + Math.cos(ry) * lx, base[1] + ly, base[2] - Math.sin(ry) * lx];
      draw(mesh.paruhA, at(...bk, { ry, rz: tilt + sing * 0.35, s })); draw(mesh.paruhB, at(...bk, { ry, rz: tilt - sing * 0.35, s }));
    });

    // Fire
    const api = p.api ?? 0;
    if (api > 0.02) {
      const [fx, fz] = FIRE;
      draw(mesh.unggun, at(fx, 0.06, fz));
      for (let i = 0; i < 7; i++) { const a = i * 2.4, w = 0.8 + 0.2 * Math.sin(t * (7 + i) + i * 2), h = (0.55 + rnd(i, 41) * 0.45) * api * (0.85 + 0.2 * Math.sin(t * (9 + i * 1.3) + i)); draw(i % 2 ? mesh.lidahDalam : mesh.lidah, at(fx + Math.cos(a) * 0.12, 0.13, fz + Math.sin(a) * 0.10, { ry: a, rz: Math.sin(t * 5 + i) * 0.13, rx: Math.cos(t * 4.3 + i) * 0.10, s: [0.75 * w * api, h, 0.75 * w * api] }), { glow: 0.75 }); }
      life.halo(draw, fx, 0.55, fz, 1.15, 0.30 * api, [1, 0.42, 0.12]);
      for (let i = 0; i < 12; i++) { const u = fr(t * (0.35 + rnd(i, 42) * 0.3) + i / 12); life.halo(draw, fx + Math.sin(t * 2 + i * 2) * 0.22 * u + (rnd(i, 43) - 0.5) * 0.2, 0.4 + u * 1.9, fz, 0.022, 1.6 * (1 - u) * api, [1, 0.5, 0.14]); }
    }

    // Breath: number = strength for the default standing spot; or a list of mouths [[x, y, z], ...]
    if (p.napas) (Array.isArray(p.napas) ? p.napas : [[-0.25, 1.17, 2.8]]).forEach(([x, y, z], i) => {
      const u = fr(t / 2.6 + i * 0.37) * 1.7; if (u < 1) for (let j = 0; j < 9; j++) { const v = clamp(u - j * 0.045); life.halo(draw, x + v * (0.10 + j * 0.045), y - 0.02 + v * (0.02 + (j % 3) * 0.05) + Math.sin(j * 2.3) * 0.05 * v, z + 0.06 + v * (0.1 + (j % 2) * 0.1), 0.02 + v * (0.07 + (j % 4) * 0.018), (Array.isArray(p.napas) ? 1 : p.napas) * 0.10 * Math.sin(Math.PI * v) * (1 - j * 0.1), [0.62, 0.74, 0.90]); }
    });

    if (day > 0.02) { if (snow < 0.5) life.clouds(draw, t, { count: 5, y: 10.5 + (1 - day) * 14, z: -26, color: [0.80, 0.82, 0.86] }); if ((p.burung ?? 1) && dark < 0.5) life.birds(draw, t, { count: Math.round(7 * (p.burung ?? 1)), y: 7.2, z: -11, size: 1.15 }); }
    if (p.saljuTurun) life.snow(draw, t, { count: Math.round(230 * Math.min(1, p.saljuTurun)), area: [-6, 6, 0, 7.5, -7, 6.5], speed: 0.6 * (0.6 + wind * 0.5) });
    // Sunlit snow glitters
    if (snow > 0.6 && dark < 0.8) for (let i = 0; i < 150; i++) { const a = Math.max(0, Math.sin(t * (1.5 + rnd(i, 51) * 2.5) + i * 1.9)) ** 12 * (1 - dark); if (a > 0.05) { const s = (0.007 + rnd(i, 52) * 0.010) * a; draw(mesh.kilau, at(-3.4 + rnd(i, 53) * 5, 0.075, -1 + rnd(i, 54) * 7.5, { s })); } }
  },

  crowd: [
    { character: 'ibu_hijab', x: -3.2, z: 0.2, speed: 0.4, range: [-4.2, 0.4], turn: true },
    { character: 'bapak_peci', x: 0.85, z: -1.3, pose: 'hands_hips' },
    { character: 'gadis_desa', x: -1.6, z: -0.5, speed: -0.7, pose: 'walk_happy', range: [-3.4, 0.2], turn: true },
  ],

  lighting: {
    dt_siang: { base: 'vibrant_day', sunDisc: [0.74, 0.86, 1], sunScreen: [0.74, 0.86], sunGlow: [0.75, 0.68, 0.48], skyTop: [0.05, 0.30, 0.82], skyHorizon: [0.50, 0.78, 0.96], fogColor: [0.56, 0.78, 0.94], fogDensity: 0.005, exposure: 0.92, lampColor: WARM, luma: [70, 205] },
    dt_pagi: { base: 'golden_hour', sunDir: [0.50, 0.30, -0.42], sunColor: [2.5, 1.15, 0.40], skyColor: [0.34, 0.40, 0.62], groundColor: [0.24, 0.18, 0.24], fogColor: [0.95, 0.52, 0.26], fogDensity: 0.014, skyTop: [0.12, 0.30, 0.62], skyHorizon: [1.0, 0.50, 0.18], sunDisc: [0.68, 0.73, 1], sunScreen: [0.68, 0.73], sunGlow: [0.95, 0.55, 0.18], lampGlow: 0.4, lampColor: WARM, exposure: 0.88, luma: [50, 200] },
    dt_fajar: { base: 'golden_hour', sunDir: [0.30, 0.42, -0.60], sunColor: [1.60, 1.02, 0.55], skyColor: [0.40, 0.48, 0.72], fogColor: [0.92, 0.66, 0.46], fogDensity: 0.012, skyTop: [0.10, 0.30, 0.66], skyHorizon: [1.0, 0.64, 0.34], sunDisc: [0.60, 0.72, 1], sunScreen: [0.60, 0.72], sunGlow: [0.90, 0.60, 0.26], lampGlow: 0.2, lampColor: WARM, exposure: 0.95, charBoost: 0.62, luma: [50, 205] },
    dt_langit_cerah: { base: 'vibrant_day', sunDir: [0.05, 0.75, -0.55], sunDisc: [0.5, 0.64, 1], sunScreen: [0.5, 0.64], sunGlow: [0.85, 0.72, 0.42], skyTop: [0.05, 0.27, 0.76], skyHorizon: [0.56, 0.78, 0.92], fogColor: [0.5, 0.7, 0.88], exposure: 0.95, luma: [60, 210] },
  },

  shots: {
    dt_wide: { desc: 'jauh; seluruh desa siang hari, matahari di langit, burung terbang. Pembuka; padamkan matahari dengan dark 0>1', showCharacter: false, camera: WIDE },
    dt_burung: { desc: 'dekat; tiga burung bernyanyi di dahan mangga', showCharacter: false, sceneProps: { crowd: false }, camera: cam([-2.75, 2.9, 5.6], [-2.95, 2.95, 5.0], [-3.2, 3.22, 1.5], [-3.2, 3.22, 1.5], 50, { aperture: 0.22 }) },
    dt_anak: { desc: 'sedang; anak sekolah menatap langit', character: 'bocah_sekolah', heroPosition: [-0.5, 0.056, 2.6], mood: 'look_up', sceneProps: { crowd: false }, camera: cam([-0.1, 0.95, 6.4], [-0.2, 0.9, 5.7], [-0.45, 1.25, 2.6], [-0.45, 1.25, 2.6], 42) },
    dt_keluarga: { desc: 'sedang; bapak, ibu, dan anak menatap langit gelap', character: 'bapak_peci', heroPosition: [-0.65, 0.056, 2.5], mood: 'look_up', extras: FAMILY, sceneProps: { crowd: false, dark: 1, burung: 0 }, camera: cam([0.1, 1.35, 7.9], [0, 1.3, 7.2], [0, 1.5, 2.5], [0, 1.5, 2.5], 38) },
    dt_gelap_wide: { desc: 'jauh; desa tanpa matahari, hanya lampu dan jendela', showCharacter: false, sceneProps: { dark: 1, burung: 0 }, camera: cam([-0.4, 2.0, 10.2], [0.4, 2.3, 9.4], [-0.3, 2.9, -3], [-0.2, 2.9, -3], 27) },
    dt_jam12: { desc: 'jauh; langit penuh bintang, desa jadi siluet kecil di bawah', showCharacter: false, sceneProps: { dark: 1, burung: 0, crowd: false }, camera: cam([-0.6, 1.4, 9.6], [-0.6, 1.4, 9.2], [-0.6, 5.0, -3], [-0.6, 6.6, -3], 25) },
    dt_sawah: { desc: 'dekat; padi di petak sawah', showCharacter: false, sceneProps: { crowd: false, burung: 0 }, camera: cam([5.2, 1.3, -1.5], [5.7, 1.2, -2.0], [5.4, 0.8, -5.2], [5.8, 0.8, -5.2], 38) },
    dt_pohon: { desc: 'dekat; dahan dan tajuk pohon mangga dari bawah', showCharacter: false, sceneProps: { crowd: false, burung: 0 }, camera: cam([-2.6, 1.3, 5.0], [-3.0, 1.5, 4.3], [-4.6, 3.0, 0.9], [-4.6, 3.1, 0.9], 32) },
    dt_embun: { desc: 'makro; tetes embun di daun talas membeku jadi kristal es', showCharacter: false, sceneProps: { crowd: false, burung: 0, dark: 1, embun: { from: 0, to: 1, start: 0.15, end: 0.85 }, snow: { from: 0, to: 0.36, start: 0.3, end: 1 } }, camera: cam([-1.7, 1.44, 5.0], [-1.85, 1.34, 4.75], [-2.08, 0.86, 3.85], [-2.08, 0.86, 3.85], 58, { aperture: 0.12 }) },
    dt_beku_wide: { desc: 'jauh; desa membeku: salju, es di atap, kolam jadi es', showCharacter: false, sceneProps: { dark: 1, snow: 1, es: 1, saljuTurun: 0.8, burung: 0, crowd: false }, camera: cam([1.5, 2.1, 9.6], [0.8, 2.3, 8.4], [-0.2, 2.5, -3], [-0.4, 2.5, -3], 28) },
    dt_kolam: { desc: 'dekat rendah; kolam teratai membeku', showCharacter: false, sceneProps: { dark: 1, snow: { from: 0, to: 1, start: 0.1, end: 0.9 }, burung: 0, crowd: false }, camera: cam([2.3, 1.05, 4.9], [2.6, 0.85, 4.1], [4.0, 0.1, 0.4], [4.0, 0.15, 0.2], 34) },
    dt_petani_cu: { desc: 'dekat; petani muda kedinginan, napas berembun', character: 'petani_muda', heroPosition: [-0.25, 0.056, 2.6], mood: 'sad', sceneProps: { dark: 1, snow: 0.8, napas: 1, saljuTurun: 0.6, burung: 0, crowd: false }, camera: cam([-0.5, 1.4, 5.3], [-0.35, 1.4, 4.9], [-0.25, 1.32, 2.6], [-0.25, 1.32, 2.6], 64) },
    dt_api: { desc: 'sedang; keluarga menghangatkan diri di api unggun di tengah salju', character: 'bapak_peci', heroPosition: [-0.95, 0.056, 1.5], mood: 'sit_sad', extras: [{ character: 'ibu_hijab', position: [1.03, 1.45], mood: 'sit_sad' }, { character: 'bocah_sekolah', position: [0.5, 2.05], mood: 'sit_sad' }], sceneProps: { dark: 1, snow: 1, api: 1, es: 1, saljuTurun: 0.5, burung: 0, crowd: false }, camera: cam([-0.3, 1.5, 7.0], [-0.1, 1.35, 6.2], [0, 0.95, 1.0], [0, 0.95, 1.0], 38) },
    dt_matahari_kembali: { desc: 'jauh; matahari menyala lagi di atas desa beku (dark 1>0)', lighting: 'dt_pagi', showCharacter: false, sceneProps: { snow: 1, es: 1, dark: { from: 1, to: 0, start: 0.15, end: 0.6 }, burung: 0, crowd: false }, camera: cam([1.2, 2.2, 10.4], [0.7, 2.5, 9.2], [0.1, 2.7, -3], [0, 2.9, -3], 27) },
    dt_pantul: { desc: 'dekat rendah; salju berkilau memantulkan matahari', lighting: 'dt_pagi', showCharacter: false, sceneProps: { snow: 1, es: 1, burung: 0, crowd: false }, camera: cam([0.2, 0.42, 6.6], [0.4, 0.5, 5.8], [1.0, 1.35, -2], [1.1, 1.5, -2], 30) },
    dt_langit_pagi: { desc: 'sedang; anak dari belakang menatap matahari pagi, tanpa salju', lighting: 'dt_fajar', character: 'bocah_sekolah', heroPosition: [-0.45, 0.056, 2.9], characterProps: { facing: 'back' }, mood: 'idle', sceneProps: { crowd: false }, camera: cam([0.1, 1.15, 7.0], [0.05, 1.2, 6.5], [0.0, 1.85, 0], [0.0, 2.1, 0], 34) },
    dt_langit: { desc: 'langit; matahari di tengah, pucuk kelapa di tepi bawah. Untuk kalimat penutup; padamkan dengan dark 0>1', lighting: 'dt_langit_cerah', showCharacter: false, sceneProps: { crowd: false, burung: 0 }, camera: cam([1.9, 1.5, 4.6], [1.9, 1.5, 4.2], [1.9, 7.6, -5], [1.9, 8.1, -5], 30) },
  },
};
