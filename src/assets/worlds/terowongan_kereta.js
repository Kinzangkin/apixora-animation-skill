// Terowongan Kereta. Satu file = set, cahaya, orang lewat, dan shot. Isi mengikuti brief dari knowledge/WORLD_DESIGN_SKILL.md.
// Kamera ada di +z dan melihat ke -z. Tokoh berdiri di z 2.6. Bangunan z -1..-7, latar jauh z -12..-20. Lantai y = 0.06.
// Lihat hasil: npm run -s assets -- terowongan_kereta      Daftar properti: npm run -s catalog      Gambar properti: npm run -s assets -- properti

// 1. PALET: 3 warna dasar + 1 aksen (linear, 0.05 gelap .. 0.80 terang)
const GROUND = [0.16, 0.30, 0.12], WALL = [0.60, 0.54, 0.42], ROOF = [0.42, 0.13, 0.08], ACCENT = [1.0, 0.72, 0.30];

export default {
  id: 'terowongan_kereta',
  title: 'Terowongan Kereta',
  desc: 'TODO: satu kalimat, dibaca AI lain di katalog',
  safeZone: { xMin: -3, xMax: 3, zMin: 1.9, zMax: 4.2 }, // tokoh tidak bisa keluar dari sini
  lamps: [[-2.4, 2.6, 1.4], [2.6, 2.6, 1.4]],             // maks 4: [x, y, z, kekuatan?]
  sceneProps: ['petals'],                                  // nama angka yang boleh diubah storyboard, dibaca sebagai p.nama

  // 2. SET DIAM. place(b, idProperti, [x, z], { ry, s, ...opsi }). Bentuk khusus: b.addLathe, b.addBevelBox, b.addRock (MODELING_SKILL.md)
  build(b, place) {
    b.addBox(0, -0.44, -8, 70, 1, 44, GROUND, [0.95, 0, 0, 'rumput']);
    place(b, 'jalan_setapak', [0, 2.6], {});
    // bangunan utama: siluet yang langsung menjelaskan temanya
    place(b, 'rumah_atap', [-2.6, -2.6], { ry: 0.25, wall: WALL, roof: ROOF });
    place(b, 'rumah_atap', [4.2, -4.6], { ry: -0.3, s: 0.9 });
    // lapisan tengah
    place(b, 'pohon', [2.2, -1.2], { style: 'bulat' });
    place(b, 'pohon', [-6.2, -4.0], { style: 'bulat', s: 1.2 });
    place(b, 'lampu_jalan', [-2.4, 1.4], {});
    place(b, 'lampu_jalan', [2.6, 1.4], {});
    // latar jauh
    for (const [x, z, s] of [[-13, -18, 1], [1, -20, 1.25], [14, -17, 0.95]]) place(b, 'bukit', [x, z], { s });
  },

  // 3. BENDA BERGERAK: mesh terpisah, digambar tiap frame di animate(). Pivot = titik asal.
  meshes: {
    drone: (b, place) => place(b, 'drone', [0, 0, 0], {}),
  },
  animate({ draw, mesh, life, t, p, at }) {
    draw(mesh.drone, at(Math.sin(t * 0.4) * 3, 3.6 + Math.sin(t * 1.7) * 0.12, -1.5, { ry: Math.cos(t * 0.4) }));
    for (const x of [-2.4, 2.6]) life.halo(draw, x, 2.6, 1.4, 0.45, 0.35, ACCENT);
    life.birds(draw, t, { count: 5 });
    life.petals(draw, t, { count: Math.round(30 * (p.petals ?? 1)) });
  },

  // 4. ORANG LEWAT: speed (m/detik, minus = ke kiri) untuk yang berjalan, pose untuk yang diam. Maks 9.
  // Berjalan: range = batas x. Tanpa turn, ia muncul lagi dari sisi lain (range harus di luar layar). turn: true = bolak-balik.
  crowd: [
    { character: 'gadis_desa', x: -4, z: -0.6, speed: 0.5, range: [-9, 9] },
    { character: 'bapak_peci', x: 3.4, z: 0.4, pose: 'hands_hips' },
  ],

  // 5. CAHAYA: mulai dari preset yang ada, ubah seperlunya. luma = batas terang rata-rata untuk snapshot. Yang pertama = bawaan.
  lighting: {
    terowongan_kereta_siang: { base: 'vibrant_day', luma: [70, 205] },
    terowongan_kereta_malam: { base: 'village_night', lampColor: ACCENT, luma: [15, 135] },
  },

  // 6. SHOT: minimal 8, campur jauh, sedang, dekat, dan detail. environment + cahaya bawaan terisi otomatis.
  shots: {
    terowongan_kereta_wide: { desc: 'jauh; seluruh tempat, kamera mendekat', showCharacter: false, camera: { from: [-1.6, 3.4, 11], to: [-0.8, 2.6, 8.8], lookFrom: [0, 1.8, -2], lookTo: [0, 1.6, -2], lensMm: 30 } },
    terowongan_kereta_malam_wide: { desc: 'jauh; tempat yang sama di malam hari', showCharacter: false, lighting: 'terowongan_kereta_malam', camera: { from: [1.4, 2.0, 9.5], to: [0.6, 2.0, 8.4], lookFrom: [0, 1.9, -2], lookTo: [0, 1.9, -2], lensMm: 32 } },
    terowongan_kereta_ms: { desc: 'sedang; tokoh bicara', heroPosition: [-0.25, 0.056, 2.6], mood: 'talking', camera: { from: [-0.6, 1.5, 6.9], to: [-0.3, 1.5, 6.3], lookFrom: [-0.2, 1.25, 2.6], lookTo: [-0.2, 1.25, 2.6], lensMm: 48 } },
    terowongan_kereta_cu: { sceneProps: { crowd: false }, desc: 'dekat; wajah tokoh', heroPosition: [-0.25, 0.056, 2.6], mood: 'idle', camera: { from: [-0.4, 1.4, 5.1], to: [-0.3, 1.4, 4.8], lookFrom: [-0.25, 1.3, 2.6], lookTo: [-0.25, 1.3, 2.6], lensMm: 68 } },
    terowongan_kereta_ngobrol: { desc: 'sedang; dua tokoh berhadapan (ganti extras sesuai cerita)', heroPosition: [-0.62, 0.056, 2.6], mood: 'talking', sceneProps: { crowd: false }, characterProps: { look: 0.6 }, extras: [{ character: 'gadis_desa', position: [0.62, 2.6], mood: 'idle', props: { look: -0.6 } }], camera: { from: [0, 1.5, 7.6], to: [0, 1.5, 7.1], lookFrom: [0, 1.2, 2.6], lookTo: [0, 1.2, 2.6], lensMm: 44 } },
    terowongan_kereta_belakang: { desc: 'sedang; dari balik punggung tokoh yang menatap tempat ini', heroPosition: [-0.1, 0.056, 2.8], characterProps: { facing: 'back' }, camera: { from: [0.3, 1.8, 7.2], to: [0.2, 1.8, 6.6], lookFrom: [0, 1.6, 0], lookTo: [0, 1.6, 0], lensMm: 38 } },
    terowongan_kereta_jalan: { desc: 'jauh; tokoh berjalan melintas', heroPosition: { from: [-1.8, 0.056, 2.6], to: [0.8, 0.056, 2.6], ease: 'linear' }, characterProps: { facing: 'side' }, mood: 'walk', camera: { from: [-0.9, 1.5, 8.6], to: [0.3, 1.5, 8.6], lookFrom: [-0.7, 1.4, 2], lookTo: [0.3, 1.4, 2], lensMm: 38 } },
    terowongan_kereta_detail: { desc: 'dekat; satu benda khas tempat ini, tanpa tokoh', showCharacter: false, camera: { from: [-1.2, 1.7, 3.2], to: [-1.5, 1.7, 2.6], lookFrom: [-2.6, 1.5, -2], lookTo: [-2.6, 1.5, -2], lensMm: 50 } },
  },
};
