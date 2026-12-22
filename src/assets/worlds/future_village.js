// Pedesaan Futuristik: desa sawah yang hangat (60%), dibentuk ulang dengan rumah kubah dan energi bersih (30%), aksen cahaya toska (10%).
// Contoh lengkap file dunia. Untuk membuat dunia baru: npm run -s new-world -- <id> "Judul".
const GRASS = [0.13, 0.27, 0.09], SOIL = [0.15, 0.085, 0.045], CREAM = [0.70, 0.62, 0.50], TERRA = [0.52, 0.17, 0.09], TEAL = [0.25, 0.95, 0.88], WARM = [1.0, 0.70, 0.32];
const LAMPS = [[-5.0, 2.9, 1.3], [3.1, 2.9, -0.2]], TURBINES = [[-8.2, -10.5, 1.35, 0], [5.6, -13.5, 1.6, 1.1], [11.5, -11.5, 1.25, 2.2]];
const HUB = [5.13, 0.42]; // poros kincir_tiang pada s = 1: tinggi, maju

export default {
  id: 'future_village',
  title: 'Pedesaan Futuristik',
  desc: 'desa sawah berteknologi: rumah kubah, kincir, panel surya, traktor robot, drone, papan hologram',
  safeZone: { xMin: -3, xMax: 3, zMin: 1.9, zMax: 4.2 },
  lamps: [...LAMPS, [-3.3, 1.5, -0.6, 0.9], [4.0, 1.4, -1.6, 0.8]],
  sceneProps: ['power', 'wind', 'drones', 'fireflies', 'rain'],

  build(b, place) {
    b.addBox(0, -0.44, -8, 70, 1, 46, GRASS, [0.96, 0, 0, 'rumput']);
    place(b, 'jalan_setapak', [0, 2.7], { length: 30, ry: Math.PI / 2 });
    place(b, 'jalan_setapak', [-0.9, -1.4], { length: 6 });

    // Hero: the big dome home, then two smaller neighbours
    place(b, 'rumah_kubah', [-3.4, -2.9], { ry: 0.32, wall: CREAM, trim: TERRA });
    place(b, 'rumah_kubah', [-8.6, -6.2], { ry: 0.6, s: 0.8, wall: [0.62, 0.66, 0.62], trim: [0.12, 0.34, 0.33] });
    place(b, 'rumah_kubah', [1.0, -9.2], { ry: -0.15, s: 0.78, wall: [0.70, 0.58, 0.44], trim: [0.50, 0.26, 0.08] });

    // Fields on the right, stepped like a real terrace
    [[4.9, -1.7, 0.0], [5.3, -4.8, 0.22], [5.7, -7.9, 0.44]].forEach(([x, z, y], i) => {
      b.addBevelBox(x, y - 0.12, z, 6.4, 0.46, 2.9, SOIL, [0.95, 0, 0, 'tanah'], 0.08);
      place(b, 'petak_tanaman', [x, y + 0.11, z], { rows: 5, w: 5.8, d: 2.4, crop: 'padi', edge: TEAL.map((v) => v * 0.35), col: [[0.20, 0.48, 0.10], [0.50, 0.44, 0.09], [0.14, 0.40, 0.16]][i] });
    });
    place(b, 'rumah_kaca', [9.6, -4.4], { ry: -0.5 });
    place(b, 'panel_surya', [-6.0, -0.9], { ry: 0.5 });
    place(b, 'panel_surya', [-7.6, -2.2], { ry: 0.5 });
    place(b, 'menara_air', [-1.0, -12.0], { s: 1.1 });
    place(b, 'papan_holo', [1.75, 0.1], { trim: TEAL });

    // Mid layer: things people use
    place(b, 'lampu_jalan', [-5.3, 1.3], { style: 'modern' }); place(b, 'lampu_jalan', [2.7, -0.2], { style: 'modern' });
    place(b, 'pagar', [5.1, 0.35], { style: 'neon', length: 4.6, trim: TEAL });
    place(b, 'pagar', [-6.4, 1.0], { style: 'neon', length: 4.6, trim: TEAL });
    place(b, 'bangku', [-5.0, 1.75], { ry: 0.2 });
    place(b, 'peti', [-5.0, -0.2], { ry: 0.3 }); place(b, 'tong', [-4.5, 0.2], {});
    place(b, 'pohon', [-5.9, -4.4], { style: 'bulat', s: 1.15 });
    place(b, 'pohon', [1.7, -4.2], { style: 'sakura', s: 1.05 });
    place(b, 'pohon', [-11.5, -8.5], { style: 'bulat', s: 1.4 }); place(b, 'pohon', [13.0, -9.0], { style: 'bulat', s: 1.4 });
    place(b, 'pohon', [-3.4, -13.0], { style: 'kelapa', s: 1.3 }); place(b, 'pohon', [8.6, -14.5], { style: 'kelapa', s: 1.4 });
    for (let i = 0; i < 16; i++) { const h = Math.abs(Math.sin(i * 91.7) * 437.5) % 1, x = -8 + i * 1.08; if (Math.abs(x + 0.9) > 1) place(b, i % 3 ? 'rumput' : 'bunga', [x, 0.75 + h * 0.7], { ry: h * 6, s: 0.8 + h * 0.5 }); }
    for (const [x, z] of [[-2.0, -1.4], [-5.2, -1.6], [0.6, -2.2], [2.0, -6.8]]) place(b, 'semak', [x, z], { ry: x });

    // Foreground, only near the sides: it frames wide shots and never covers the character
    for (let i = 0; i < 26; i++) { const h = Math.abs(Math.sin(i * 47.3) * 917.1) % 1, side = i % 2 ? 1 : -1; place(b, ['rumput', 'bunga', 'rumput', 'semak'][i % 4], [side * (1.15 + h * 2.2), 4.3 + ((i * 0.37) % 1) * 2.6], { ry: h * 6, s: 0.55 + h * 0.35 }); }
    place(b, 'batu', [-2.5, 5.4], { s: 0.6 }); place(b, 'batu', [3.0, 4.6], { s: 0.5, ry: 2 });

    for (const [x, z, s] of TURBINES) place(b, 'kincir_tiang', [x, z], { s });
    [[-18, -19, 1.2], [-6, -23, 1.5], [8, -24, 1.7], [21, -20, 1.3]].forEach(([x, z, s], i) => place(b, 'bukit', [x, z], { s, col: [[0.12, 0.25, 0.13], [0.10, 0.21, 0.16], [0.09, 0.20, 0.18], [0.12, 0.24, 0.12]][i] }));
  },

  meshes: {
    blades: (b, place) => place(b, 'kincir_baling', [0, 0, 0], {}),
    drone: (b, place) => place(b, 'drone', [0, 0, 0], { trim: TEAL }),
    tractor: (b, place) => place(b, 'traktor', [0, 0, 0], { trim: TEAL }),
    car: (b, place) => place(b, 'mobil_terbang', [0, 0, 0], { trim: TEAL }),
  },

  animate({ draw, mesh, life, t, speed, p, at }) {
    const power = p.power ?? 1, wind = p.wind ?? 1;
    for (const [x, z, s, ph] of TURBINES) draw(mesh.blades, at(x, 0.06 + HUB[0] * s, z + HUB[1] * s, { rz: -(t * 0.9 * wind + ph), s }));
    const n = Math.round(p.drones ?? 3);
    for (let i = 0; i < n; i++) { const a = t * (0.32 + i * 0.05) + i * 2.1, x = [2.4, -4.4, 1.2, -0.4, 6][i % 5] + Math.sin(a) * 1.7, y = [2.5, 4.3, 5.2, 3.2, 3.8][i % 5] + Math.sin(t * 1.9 + i) * 0.1, z = [-3.6, -2.0, -6.4, 0.2, -5][i % 5] + Math.cos(a) * 0.8; draw(mesh.drone, at(x, y, z, { ry: Math.cos(a) * 0.8 })); life.halo(draw, x, y - 0.12, z, 0.22, 0.6 * power, TEAL); }
    const tx = 5.3 + Math.sin(t * 0.16) * 2.2; draw(mesh.tractor, at(tx, 0.41, -4.8, { ry: Math.cos(t * 0.16) > 0 ? 0 : Math.PI, s: 0.85 }));
    const cx = ((t * 2.2 * speed + 6) % 40) - 20; draw(mesh.car, at(cx, 3.4 + Math.sin(t * 1.3) * 0.08, -8.0));
    for (const [x, y, z] of LAMPS) life.halo(draw, x, y, z, 0.42, 0.32 * power, WARM);
    life.hologram(draw, t, [1.75, 1.75, 0.1], { color: TEAL, s: 0.34 * power + 0.001 });
    life.clouds(draw, t, { count: 5, y: 9.5, z: -24 });
    life.birds(draw, t, { count: 6, y: 6.4, z: -9 });
    if (p.rain) life.rain(draw, t, { amount: p.rain });
    if (p.fireflies) life.fireflies(draw, t, { count: Math.round(p.fireflies), area: [-5, 5, 0.4, 2.8, -4, 1.6] });
  },

  crowd: [
    { character: 'petani_muda', x: 6.0, z: 0.9, pose: 'hold_item' },
    { character: 'robot_ladang', x: -5, z: 0.0, speed: 0.45, range: [-9, 1.0], turn: true },
    { character: 'ibu_hijab', x: -3.4, z: 0.7, speed: -0.4, range: [-9, 1.2], turn: true },
    { character: 'bocah_sekolah', x: -1.5, z: -1.6, speed: 0.75, pose: 'walk_happy', range: [-1.6, 1.3], turn: true },
  ],

  lighting: {
    fv_pagi: { base: 'golden_hour', sunDir: [0.62, 0.50, 0.60], sunColor: [1.65, 1.12, 0.66], skyColor: [0.34, 0.50, 0.80], fogColor: [0.86, 0.66, 0.50], fogDensity: 0.013, skyTop: [0.13, 0.36, 0.66], skyHorizon: [0.98, 0.70, 0.42], stars: 0, lampGlow: 0.4, exposure: 0.98, luma: [55, 205] },
    fv_siang: { base: 'vibrant_day', luma: [70, 205] },
    fv_malam: { base: 'village_night', lampColor: [1.0, 0.74, 0.42], lampGlow: 1.7, skyTop: [0.010, 0.030, 0.085], skyHorizon: [0.06, 0.16, 0.26], fogColor: [0.04, 0.10, 0.17], luma: [15, 135] },
  },

  shots: {
    fv_wide: { desc: 'jauh; seluruh desa: rumah kubah, sawah, kincir. Pembuka', showCharacter: false, camera: { from: [-0.6, 3.6, 11.0], to: [-0.2, 2.8, 9.0], lookFrom: [-0.4, 2.9, -3], lookTo: [-0.4, 2.9, -3], lensMm: 26 } },
    fv_sawah: { desc: 'jauh; sawah bertingkat, traktor robot dan drone bekerja', showCharacter: false, camera: { from: [3.7, 2.7, 3.2], to: [4.3, 2.4, 2.4], lookFrom: [5.0, 1.0, -4.5], lookTo: [5.2, 1.0, -4.5], lensMm: 34 } },
    fv_rumah: { desc: 'sedang; rumah kubah utama, lampu menyala', showCharacter: false, camera: { from: [-1.6, 1.8, 4.6], to: [-2.0, 1.8, 3.4], lookFrom: [-3.3, 1.7, -2.6], lookTo: [-3.3, 1.7, -2.6], lensMm: 34 } },
    fv_kincir: { desc: 'jauh; kincir angin berputar, mobil terbang melintas', showCharacter: false, camera: { from: [3.9, 2.4, -0.6], to: [4.2, 3.4, -1.2], lookFrom: [5.8, 4.6, -13], lookTo: [5.8, 6.0, -13], lensMm: 40 } },
    fv_holo: { desc: 'dekat; papan hologram desa berputar', showCharacter: false, camera: { from: [0.9, 1.6, 3.8], to: [1.3, 1.65, 3.0], lookFrom: [1.75, 1.45, 0.1], lookTo: [1.75, 1.5, 0.1], lensMm: 50 } },
    fv_ms: { desc: 'sedang; tokoh bicara dengan desa di belakangnya', heroPosition: [-0.25, 0.056, 2.6], mood: 'talking', camera: { from: [-0.7, 1.55, 6.9], to: [-0.4, 1.5, 6.3], lookFrom: [-0.2, 1.3, 2.6], lookTo: [-0.2, 1.3, 2.6], lensMm: 46 } },
    fv_cu: { sceneProps: { crowd: false }, desc: 'dekat; wajah tokoh', heroPosition: [-0.25, 0.056, 2.6], mood: 'idle', camera: { from: [-0.4, 1.4, 5.1], to: [-0.3, 1.4, 4.8], lookFrom: [-0.25, 1.3, 2.6], lookTo: [-0.25, 1.3, 2.6], lensMm: 68 } },
    fv_ngobrol: { desc: 'sedang; dua tokoh mengobrol (ganti extras sesuai cerita)', heroPosition: [-0.65, 0.056, 2.6], mood: 'talking', sceneProps: { crowd: false }, characterProps: { look: 0.6 }, extras: [{ character: 'petani_muda', position: [0.65, 2.6], mood: 'idle', props: { look: -0.6 } }], camera: { from: [0, 1.55, 7.8], to: [0, 1.5, 7.2], lookFrom: [0, 1.2, 2.6], lookTo: [0, 1.2, 2.6], lensMm: 42 } },
    fv_jalan: { desc: 'jauh; tokoh berjalan di jalan desa', heroPosition: { from: [-1.8, 0.056, 2.6], to: [0.6, 0.056, 2.6], ease: 'linear' }, characterProps: { facing: 'side' }, mood: 'walk', camera: { from: [-0.9, 1.7, 8.6], to: [0.2, 1.7, 8.6], lookFrom: [-0.7, 1.5, 1.5], lookTo: [0.3, 1.5, 1.5], lensMm: 36 } },
    fv_belakang: { desc: 'sedang; dari balik punggung tokoh yang memandang sawah', heroPosition: [0.1, 0.056, 2.8], characterProps: { facing: 'back' }, camera: { from: [0.3, 1.9, 7.2], to: [0.4, 2.0, 6.6], lookFrom: [0.8, 1.7, -2], lookTo: [0.9, 1.8, -2], lensMm: 32 } },
    fv_malam_wide: { desc: 'jauh; desa bercahaya di malam hari, kunang-kunang', lighting: 'fv_malam', showCharacter: false, sceneProps: { fireflies: 60 }, camera: { from: [0.6, 2.6, 10.6], to: [0.1, 2.4, 9.0], lookFrom: [-0.6, 2.8, -3], lookTo: [-0.6, 2.8, -3], lensMm: 27 } },
    fv_malam_ms: { desc: 'sedang; tokoh duduk di malam hari, merenung', lighting: 'fv_malam', heroPosition: [-0.3, 0.056, 2.5], mood: 'sit_look_up', sceneProps: { fireflies: 40 }, camera: { from: [-0.5, 1.2, 6.6], to: [-0.4, 1.3, 6.0], lookFrom: [-0.3, 1.15, 2.4], lookTo: [-0.3, 1.2, 2.4], lensMm: 40 } },
  },
};
