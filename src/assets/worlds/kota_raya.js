// Kota Raya: jalan utama kota besar Indonesia, trotoar tempat tokoh berdiri di kiri, jalan empat lajur ke arah monumen berlidah api emas.
// Siang, tanpa matahari (dark), sampai beku (snow) memakai set yang sama. Trotoar kiri x -4.2..1.1, jalan 1.1..8.7, trotoar kanan 8.7..11.4.
import { bus, gundukan, lampuLalin, lidahApi, menara, mobil, monumen, reklame, SALJU, tongApi } from '../props/kota_kit.js';

const ASPAL = [0.075, 0.078, 0.088], UBIN = [0.34, 0.32, 0.30], CAT = [0.66, 0.66, 0.62], KUNING = [0.70, 0.45, 0.06], WARM = [1.0, 0.72, 0.38], API = [1.0, 0.42, 0.10];
const Y = 0.11, JALAN = 0.045, CX = 4.9;
const LAMPU = [[0.62, 0.2], [0.62, -7.5], [0.62, -15], [0.62, -22.5], [9.2, -3.6], [9.2, -11], [9.2, -18.5]];
const LAJUR = [[2.05, -1, 3.1], [3.95, -1, 4.2], [5.85, 1, 4.0], [7.75, 1, 3.0]]; // x, arah z, kecepatan
const PARKIR = [[2.0, -1.6, 1.52, 0, 'a'], [7.7, -5.6, -1.62, 0, 'b'], [2.15, -8.2, 1.62, 0, 'c'], [5.6, -11.5, 0.95, 0, 'd'], [7.6, 1.9, -1.5, 0, 'e'], [3.4, -17, 1.9, 0, 'b']];
const TONG = [-0.75, 2.0];
const MULUT = [[-1.62, 1.42, 2.3], [0.1, 1.42, 2.3], [-0.75, 1.1, 1.75]];
const fr = (v) => v - Math.floor(v), rn = (i) => fr(Math.sin(i * 91.7) * 4375.5);
const sala = (p) => p.emissiveScale ?? 1;

export default {
  id: 'kota_raya',
  title: 'Kota Raya',
  desc: 'jalan utama kota besar: menara kaca, reklame, mobil dan bus, monumen berlidah api emas; bisa siang, gelap berlampu, mati listrik, dan beku',
  groundY: Y,
  safeZone: { xMin: -3, xMax: 0.7, zMin: 1.2, zMax: 4.6 },
  lamps: [[1.3, 4.6, 0.2, 2.2], [1.3, 4.6, -7.5, 2.2], [8.5, 4.6, -3.6, 2.2], [-3.4, 1.7, -0.6, 1.4]],
  getLamps(t, p) {
    const k = sala(p), out = [[1.3, 4.6, 0.2, 2.2 * k], [1.3, 4.6, -7.5, 2.2 * k], [8.5, 4.6, -3.6, 2.2 * k], [-3.4, 1.7, -0.6, 1.4 * k]];
    if (p.api) { const f = p.api * (1 + 0.14 * Math.sin(t * 13) * Math.sin(t * 5.3) + 0.08 * Math.sin(t * 23)); out[3] = [TONG[0] + Math.sin(t * 9) * 0.03, 1.3, TONG[1] + 0.1, 0.95 * f]; }
    if (p.hp) out[3] = [-0.3, 1.18, 3.5, 1.5 * p.hp];
    return out;
  },
  sceneProps: ['lalu', 'api', 'napas', 'saljuTurun', 'tumpukan', 'hp'],

  build(b, place) {
    const at = (id, x, z, o = {}) => place(b, id, [x, Y, z], o);
    // jalan, trotoar, batu tepi
    b.addBox(CX, JALAN - 0.5, -15, 7.6, 1, 72, ASPAL, [0.92, 0, 0, 'aspal']);
    for (const [x, w] of [[-10.45, 23.1], [18.7, 20]]) b.addBox(x, Y - 0.5, -15, w, 1, 72, [0.25, 0.24, 0.235], [0.9, 0, 0, 'beton']);
    for (let z = 8; z > -30; z -= 0.8) for (let i = 0; i < 6; i++) { if (z < -14 && i % 2) continue; const w = z < -14 ? 1.72 : 0.86; b.addBevelBox(-3.8 + i * 0.86 + (z < -14 ? 0.43 : 0), Y - 0.03, z, w - 0.03, 0.08, 0.77, i === 4 ? KUNING.map((v) => v * 0.8) : UBIN.map((v) => v * (0.86 + rn(i * 7 + z * 3) * 0.28)), [0.85, 0, 0, 'beton'], 0.012); }
    for (const x of [1.08, 8.72]) for (let z = 8; z > -44; z -= 1.2) b.addBevelBox(x, Y - 0.02, z, 0.2, 0.18, 1.18, Math.round(z / 1.2) % 2 ? [0.62, 0.62, 0.6] : [0.09, 0.09, 0.1], [0.8, 0, 0, 'beton'], 0.025);
    // marka: garis putus, dua garis tengah, zebra, garis henti
    const M = [0.8, 0, 0];
    for (const x of [3.0, 6.8]) for (let z = 9; z > -44; z -= 2.6) if (Math.abs(z + 4.4) > 2.2) b.addBox(x, JALAN + 0.004, z, 0.12, 0.012, 1.3, CAT, M);
    for (const x of [CX - 0.1, CX + 0.1]) { b.addBox(x, JALAN + 0.004, 3.9, 0.08, 0.012, 13, CAT, M); b.addBox(x, JALAN + 0.004, -25.4, 0.08, 0.012, 38, CAT, M); }
    for (let i = 0; i < 9; i++) b.addBox(1.65 + i * 0.81, JALAN + 0.004, -4.4, 0.44, 0.012, 2.5, CAT, M);
    b.addBox(3.0, JALAN + 0.004, -2.6, 3.5, 0.012, 0.24, CAT, M); b.addBox(6.8, JALAN + 0.004, -6.2, 3.5, 0.012, 0.24, CAT, M);
    for (const [x, z] of [[3.6, 1.2], [6.2, -9]]) b.addCylinder(x, JALAN, z, 0.34, 0.02, 'y', [0.05, 0.05, 0.055], [0.5, 0.5, 0], 24);

    // menara: kiri dan kanan jalan, tinggi berselang supaya garis langitnya bergerigi
    const T = (x, z, o) => b.at([x, Y, z], {}, () => menara(b, o));
    T(-7.0, -2.0, { w: 5, d: 5.6, h: 13, style: 'pita', col: [0.62, 0.56, 0.47], lit: 0.5, seed: 3, toko: [0.62, 0.13, 0.07], mahkota: 'tangki' });
    T(-7.3, -8.8, { w: 5.4, d: 6, h: 22, style: 'kaca', glass: [0.05, 0.17, 0.27], lit: 0.42, seed: 8, toko: [0.06, 0.28, 0.42], step: [0.72, 0.74] });
    T(-7.2, -15.8, { w: 5.4, d: 5.6, h: 16, style: 'beton', col: [0.50, 0.30, 0.22], lit: 0.45, seed: 14, toko: [0.60, 0.36, 0.06], mahkota: 'tangki' });
    T(-7.0, -23.2, { w: 5.6, d: 6.4, h: 27, style: 'kaca', glass: [0.08, 0.20, 0.20], trim: [0.42, 0.40, 0.34], lit: 0.4, seed: 21, mahkota: 'garis' });
    T(-7.4, -31, { w: 6, d: 6, h: 19, style: 'beton', col: [0.52, 0.53, 0.56], lit: 0.4, seed: 27 });
    T(14.4, -1.4, { w: 5, d: 6, h: 17, style: 'kaca', glass: [0.05, 0.13, 0.25], lit: 0.42, seed: 33, toko: [0.10, 0.34, 0.20], mahkota: 'garis' });
    T(14.4, -8.6, { w: 5.2, d: 6, h: 12, style: 'beton', col: [0.66, 0.60, 0.50], lit: 0.5, seed: 38, toko: [0.62, 0.13, 0.07], mahkota: 'tangki' });
    T(14.6, -16, { w: 5.4, d: 6, h: 25, style: 'kaca', glass: [0.05, 0.17, 0.27], trim: [0.24, 0.27, 0.32], lit: 0.4, seed: 44, step: [0.6, 0.76] });
    T(14.2, -24, { w: 5.6, d: 6.6, h: 18, style: 'pita', col: [0.42, 0.46, 0.52], lit: 0.45, seed: 51 });
    T(14.6, -32, { w: 6, d: 6, h: 23, style: 'kaca', glass: [0.07, 0.15, 0.24], lit: 0.4, seed: 57 });
    for (const [x, z, h, s] of [[-15.5, -30, 24, 61], [-14.5, -14, 30, 66], [22, -26, 31, 71], [-3.5, -43, 15, 76], [13.6, -44, 17, 81]]) T(x, z, { w: 6, d: 5, h, style: s % 2 ? 'beton' : 'kaca', col: [0.42, 0.44, 0.50], lit: 0.36, seed: s, floor: 1.7, mahkota: s % 3 ? 'antena' : 'garis' });
    b.at([CX, JALAN, -41], { s: 1.12 }, () => monumen(b));

    // jalur hijau dan perabot jalan
    for (const [x, z, s] of [[-0.05, -3.8, 1.15], [0.0, -11.2, 1.3], [0, -18.6, 1.25], [10.2, -7.4, 1.25], [10.2, -14.8, 1.2], [10.3, 0.6, 1.1], [10.2, -22, 1.3], [0, -26, 1.3]]) {
      b.at([x, Y, z], {}, () => { b.addBevelBox(0, 0.06, 0, 1.3, 0.16, 1.3, [0.42, 0.41, 0.40], [0.9, 0, 0, 'beton'], 0.03); b.addBox(0, 0.13, 0, 1.06, 0.04, 1.06, [0.10, 0.065, 0.04], [0.95, 0, 0, 'tanah']); });
      at('pohon', x, z, { style: 'rimbun', s, seed: Math.round(Math.abs(z)) + 2 }); at('rumput', x + 0.3, z + 0.3, { s: 0.7 });
    }
    LAMPU.forEach(([x, z]) => at('lampu_jalan', x, z, { style: 'modern', h: 4.6, ry: x > 5 ? Math.PI : 0, col: [0.20, 0.23, 0.27], light: WARM }));
    b.at([0.72, Y, -2.3], {}, () => lampuLalin(b)); b.at([9.1, Y, -6.5], { ry: Math.PI }, () => lampuLalin(b));
    b.at([-3.5, Y, 1.0], { ry: 0.5 }, () => reklame(b, { gambar: 1, y: 3.6, w: 2.6, h: 1.8 })); b.at([10.6, Y, -10.6], { ry: -0.35 }, () => reklame(b, { gambar: 0, y: 5.2, w: 4, h: 2.4 })); b.at([-1.4, Y, -13.6], { ry: 0.3 }, () => reklame(b, { gambar: 2, y: 5.0, w: 3.6, h: 2.2 }));
    at('bangku', -2.7, -0.2, { ry: 0.12 }); at('bangku', -2.6, -5.6, { ry: 0.1 });
    for (const z of [-1.0, -5.8]) at('semak', -1.4, z, { s: 0.8 });
    for (const [x, z] of [[0.75, 3.2], [0.75, 1.9], [0.75, 4.5]]) b.at([x, Y, z], {}, () => b.addLathe(0, 0, [[0.1, 0, [0.12, 0.13, 0.15]], [0.08, 0.06, [0.12, 0.13, 0.15]], [0.075, 0.5, [0.7, 0.45, 0.06]], [0.075, 0.6, [0.12, 0.13, 0.15]], [0.09, 0.68, [0.12, 0.13, 0.15]], [0, 0.74, [0.12, 0.13, 0.15]]], 16, [0.4, 0.4, 0]));
  },

  meshes: {
    a: (b) => mobil(b, { col: [0.50, 0.05, 0.035] }), b: (b) => mobil(b, { col: [0.68, 0.69, 0.70], type: 'mpv' }), c: (b) => mobil(b, { col: [0.04, 0.24, 0.55], type: 'taksi' }), d: (b) => mobil(b, { col: [0.62, 0.36, 0.04] }), e: (b) => mobil(b, { col: [0.05, 0.27, 0.22], type: 'mpv' }),
    bus: (b) => bus(b, {}), tong: (b) => tongApi(b), api1: (b) => lidahApi(b, [1, 0.30, 0.05]), api2: (b) => lidahApi(b, [1, 0.62, 0.16]),
    salju: (b) => gundukan(b, 1), salju2: (b) => gundukan(b, 4, 0.2),
    bara: (b) => b.addSphere(0, 0, 0, 1, 1, 1, [1, 0.5, 0.12], [0.3, 0, 3.2], 6, 4),
  },

  animate({ draw, mesh, life, t, p, at }) {
    const gelap = p.dark ?? 0, nyala = sala(p) * (p.lampGlowScale ?? 1), jalanan = p.lalu ?? 0.7, tump = p.tumpukan ?? 0;
    // lalu lintas: tiap lajur satu kecepatan, jadi tidak pernah saling menabrak
    if (jalanan > 0.02) LAJUR.forEach(([x, arah, v], l) => {
      const n = Math.max(1, Math.round(4 * jalanan)), L = 60;
      for (let i = 0; i < n; i++) {
        const z = 14 - fr(((i + rn(l * 5 + i) * 0.35) / n) + 0.13 * l - (arah * v * t) / L) * L, isBus = l === 0 && i === 1 && n > 2, m = isBus ? mesh.bus : mesh['abcde'[(l * 2 + i * 3) % 5]];
        draw(m, at(x, JALAN, z, { ry: arah < 0 ? Math.PI / 2 : -Math.PI / 2, s: isBus ? 0.88 : 1 }));
        if (gelap > 0.05) for (const s of [-1, 1]) {
          const F = isBus ? 3.1 : 1.86;
          life.halo(draw, x + s * 0.52, JALAN + 0.62, z + arah * F, 0.42, 0.75 * gelap, [1, 0.92, 0.75]);
          life.halo(draw, x + s * 0.52, JALAN + 0.74, z - arah * F, 0.26, 0.6 * gelap, [1, 0.08, 0.04]);
        }
      }
    });
    else PARKIR.forEach(([x, z, ry, , m], i) => {
      const o = { ry }, mpv = m === 'b' || m === 'e', c = Math.cos(ry), s = Math.sin(ry), pos = (dx, y, dz) => [x + dx * c + dz * s, JALAN + y, z - dx * s + dz * c];
      draw(mesh[m], at(x, JALAN, z, o));
      if (tump > 0.02) {
        const k = tump * (0.85 + rn(i) * 0.3), cap = (dx, y, dz, sx, sy, sz, g = mesh.salju) => draw(g, at(...pos(dx, y, dz), { ry, s: [sx, sy * k + 0.001, sz] }));
        if (mpv) cap(-0.62, 1.56, 0, 2.2, 0.30, 1.22); else cap(-0.35, 1.33, 0, 1.36, 0.30, 1.2);
        cap(1.36, 0.76, 0, 1.0, 0.26, 1.42); if (!mpv) cap(-1.56, 0.88, 0, 0.62, 0.22, 1.36);
        for (const q of [-1, 1]) cap(0, -0.02, q * 0.92, 4.3, 0.42, 0.9, mesh.salju2);
        cap(2.0, -0.02, 0, 1.0, 0.40, 2.0, mesh.salju2); cap(-2.0, -0.02, 0, 0.9, 0.36, 1.9, mesh.salju2);
      }
    });
    // salju menumpuk di tepi jalan, di bangku, dan di kaki tembok
    if (tump > 0.02) {
      for (let i = 0; i < 16; i++) { const z = 7 - i * 3.0, h = 0.34 + rn(i) * 0.34; if (Math.abs(z + 4.4) < 1.9) continue; draw(i % 2 ? mesh.salju : mesh.salju2, at(1.25 + rn(i + 9) * 0.2, JALAN, z, { s: [1.3 + rn(i + 3) * 0.6, h * tump, 3.9] })); draw(i % 2 ? mesh.salju2 : mesh.salju, at(8.6, JALAN, z - 0.7, { s: [1.5, h * 1.1 * tump, 3.9] })); }
      for (let i = 0; i < 6; i++) draw(mesh.salju2, at(-4.05, Y, -1 - i * 5, { s: [1.5, (0.5 + rn(i + 20) * 0.3) * tump, 4.6] }));
      draw(mesh.salju, at(-2.7, Y + 0.44, -0.2, { ry: 0.12, s: [1.45, 0.2 * tump, 0.5] }));
    }
    for (const [x, z] of LAMPU) life.halo(draw, x + (x > 5 ? -0.7 : 0.7), 4.78, z, 0.62, 0.5 * nyala * gelap, WARM);
    life.halo(draw, CX, 21, -41, 3.0, 0.4 * nyala * gelap, [1, 0.62, 0.2]);

    if (p.api) {
      const [x, z] = TONG, k = p.api;
      draw(mesh.tong, at(x, Y, z));
      for (let i = 0; i < 7; i++) { const a = i * 2.4, r = i ? 0.10 : 0, fl = 0.75 + 0.25 * Math.sin(t * (9 + i * 1.7) + i * 2) * Math.sin(t * 5.1 + i), s = (i ? 0.36 : 0.62) * k * fl; draw(i % 2 ? mesh.api1 : mesh.api2, at(x + Math.cos(a) * r, Y + 0.76, z + Math.sin(a) * r, { rz: Math.sin(t * 6 + i * 1.3) * 0.16, s: [0.8 * k, s * 1.15, 0.8 * k] }), { glow: 0.55 }); }
      life.halo(draw, x, Y + 1.0, z, 0.62, 0.32 * k * (0.9 + 0.1 * Math.sin(t * 11)), API);
      for (let i = 0; i < 16; i++) { const u = fr(t * (0.35 + rn(i) * 0.3) + rn(i + 40)), s = 0.011 * (1 - u) * k + 0.001; draw(mesh.bara, at(x + Math.sin(t * 2 + i * 2.1) * 0.2 * u + (rn(i + 7) - 0.5) * 0.3, Y + 1.0 + u * 1.7, z + (rn(i + 3) - 0.5) * 0.3, { s })); }
    }
    if (p.napas) MULUT.forEach(([x, y, z], i) => { const u = fr(t * 0.33 + i * 0.37); if (u < 0.6) life.halo(draw, x + u * 0.3, y + u * 0.24, z + 0.12 + u * 0.15, 0.05 + u * 0.24, 0.30 * p.napas * Math.sin((u / 0.6) * Math.PI), [0.62, 0.72, 0.86]); });
    if (p.saljuTurun) { life.snow(draw, t, { count: Math.round(170 * p.saljuTurun), area: [-4, 5, 0, 6.5, -6, 5.5] }); life.snow(draw, t + 40, { count: Math.round(90 * p.saljuTurun), area: [0, 10, 0, 8, -12, 9], speed: 0.8 }); }
    if (gelap < 0.5 && !(p.snow > 0.3)) { life.birds(draw, t, { count: 5, y: 12, z: -20 }); life.clouds(draw, t, { count: 5, y: 26, z: -44, size: 2.2, spread: 60 }); }
  },

  crowd: [
    { character: 'ibu_hijab', x: -2.6, z: -2.4, speed: 0.55, range: [-3.6, -0.9], turn: true },
    { character: 'bapak_peci', x: -1.4, z: -6.6, speed: -0.5, range: [-3.6, -0.6], turn: true },
    { character: 'petani_muda', x: 10.0, z: -2.0, pose: 'idle', facing: 'side' },
    { character: 'bocah_sekolah', x: -2.0, z: -9.6, speed: 0.7, pose: 'walk_happy', range: [-3.4, -0.6], turn: true },
  ],

  lighting: {
    kr_siang: { base: 'vibrant_day', lampColor: [1.0, 0.66, 0.34], sunDir: [0.42, 0.80, 0.52], emissive: 0.10, fogColor: [0.66, 0.80, 0.92], fogDensity: 0.009, skyTop: [0.08, 0.34, 0.80], skyHorizon: [0.62, 0.82, 0.95], sunScreen: [0.72, 0.9], luma: [60, 205] },
    kr_pagi: { base: 'golden_hour', sunDir: [-0.30, 0.40, 0.62], sunColor: [1.75, 1.05, 0.55], emissive: 0.25, fogColor: [0.92, 0.62, 0.46], fogDensity: 0.012, skyTop: [0.16, 0.32, 0.64], skyHorizon: [1.0, 0.62, 0.36], sunScreen: [0.5, 0.46], sunDisc: [0.5, 0.46, 1], stars: 0, lampGlow: 0.3, luma: [45, 205] },
    kr_hp_malam: { base: 'kr_siang', lampColor: [0.45, 0.72, 1.0], luma: [6, 150] },
  },

  shots: {
    kr_wide: { desc: 'jauh; jalan raya siang hari, lalu lintas ramai menuju monumen', showCharacter: false, sceneProps: { lalu: 1 }, camera: { from: [4.4, 3.4, 11.5], to: [4.6, 2.9, 8.5], lookFrom: [4.9, 5.6, -20], lookTo: [4.9, 5.4, -20], lensMm: 28 } },
    kr_gelap_wide: { desc: 'jauh; siang tanpa matahari: langit hitam, jendela dan lampu kota menyala, mobil lewat', showCharacter: false, sceneProps: { dark: 1, lalu: 1 }, camera: { from: [5.2, 2.0, 9.5], to: [4.8, 3.4, 8.0], lookFrom: [4.9, 5.0, -20], lookTo: [4.9, 7.2, -20], lensMm: 27 } },
    kr_jendela: { desc: 'jauh; mendongak ke jendela menara dan langit penuh bintang', showCharacter: false, sceneProps: { dark: 1, crowd: false }, camera: { from: [5.6, 1.6, -7.4], to: [5.2, 1.8, -8.2], lookFrom: [-1.2, 11, -20], lookTo: [-0.2, 15, -20], lensMm: 28 } },
    kr_orang: { desc: 'sedang; tiga warga di trotoar menatap langit yang gelap', character: 'hero_streetwear', heroPosition: [-0.85, Y, 2.9], mood: 'look_up', sceneProps: { dark: 1, lalu: 0.7, crowd: false }, extras: [{ character: 'ibu_hijab', position: [-1.75, 2.3], mood: 'wonder' }, { character: 'bapak_peci', position: [0.05, 2.3], mood: 'look_up' }], camera: { from: [-0.6, 1.25, 8.4], to: [-0.6, 1.2, 7.6], lookFrom: [-0.5, 1.75, 1], lookTo: [-0.5, 1.95, 1], lensMm: 36 } },
    kr_hp: { desc: 'dekat; wajah diterangi layar ponsel di jalan yang gelap', character: 'hero_streetwear', heroPosition: [-0.4, Y, 2.9], mood: 'hold_item', characterProps: { held: 'phone', lookY: 0.9 }, lighting: 'kr_hp_malam', sceneProps: { dark: 1, hp: 1, crowd: false, lalu: 0.7 }, camera: { from: [-0.1, 1.35, 6.0], to: [-0.2, 1.38, 5.6], lookFrom: [-0.4, 1.28, 2.9], lookTo: [-0.4, 1.3, 2.9], lensMm: 60 } },
    kr_sepi: { desc: 'jauh; jalan raya kosong tertutup salju, mobil terkubur, maju pelan', showCharacter: false, sceneProps: { dark: 1, snow: 1, tumpukan: 1, lalu: 0, saljuTurun: 0.8, crowd: false }, camera: { from: [4.7, 1.7, 8.5], to: [4.8, 1.8, 5.2], lookFrom: [4.8, 3.6, -20], lookTo: [4.8, 4.2, -20], lensMm: 28 } },
    kr_mobil: { desc: 'dekat; mobil merah terkubur salju di tepi jalan', showCharacter: false, sceneProps: { dark: 1, snow: 1, tumpukan: 1, lalu: 0, saljuTurun: 0.7, crowd: false }, camera: { from: [5.3, 1.9, 2.9], to: [4.7, 1.6, 2.2], lookFrom: [2.1, 0.75, -1.6], lookTo: [2.1, 0.8, -1.6], lensMm: 38 } },
    kr_api_wide: { desc: 'sedang; warga berebut hangat mengelilingi tong api di kota yang beku', character: 'hero_streetwear', heroPosition: [-1.62, Y, 2.25], mood: 'hold_item', characterProps: { look: 0.7 }, sceneProps: { dark: 1, snow: 1, tumpukan: 1, lalu: 0, api: 1, napas: 1, saljuTurun: 0.6, crowd: false, emissiveScale: 0.25, lampGlowScale: 1 }, extras: [{ character: 'ibu_hijab', position: [0.12, 2.25], mood: 'hold_item', props: { look: -0.7, held: 'none' } }, { character: 'bapak_peci', position: [-1.1, 1.3], mood: 'shy' }, { character: 'bocah_sekolah', position: [-0.35, 1.3], mood: 'sad' }], camera: { from: [-0.5, 1.7, 8.2], to: [-0.6, 1.5, 7.2], lookFrom: [-0.75, 1.35, 1.8], lookTo: [-0.75, 1.25, 1.8], lensMm: 38 } },
    kr_api_cu: { desc: 'dekat; wajah anak diterangi api, tangan mendekat ke tong', character: 'bocah_sekolah', heroPosition: [-0.1, Y, 1.95], mood: 'hold_item', characterProps: { look: -0.7 }, sceneProps: { dark: 1, snow: 1, tumpukan: 1, lalu: 0, api: 1, napas: 0, saljuTurun: 0.5, crowd: false, emissiveScale: 0.25 }, camera: { from: [-0.45, 1.25, 5.2], to: [-0.42, 1.2, 4.7], lookFrom: [-0.36, 1.05, 1.95], lookTo: [-0.36, 1.03, 1.95], lensMm: 55, fitFace: false } },
    kr_padam: { desc: 'jauh; listrik kota padam, tinggal bintang', showCharacter: false, sceneProps: { dark: 1, snow: 0.35, lalu: 0, crowd: false, emissiveScale: { from: 1, to: 0, start: 0.45, end: 0.55 }, lampGlowScale: { from: 1, to: 0.05, start: 0.45, end: 0.55 } }, camera: { from: [4.2, 6.5, 11], to: [4.4, 6.2, 10], lookFrom: [4.8, 7.5, -20], lookTo: [4.8, 8.5, -20], lensMm: 27 } },
    kr_beku_jauh: { desc: 'jauh; dari ketinggian, seluruh kota dan monumen membeku', showCharacter: false, sceneProps: { dark: 1, snow: 1, tumpukan: 1, lalu: 0, crowd: false, emissiveScale: 0.12, lampGlowScale: 0.25, saljuTurun: 0.6 }, camera: { from: [4.4, 11.5, 9], to: [4.8, 14.5, 6], lookFrom: [4.9, 7.5, -30], lookTo: [4.9, 8, -30], lensMm: 28 } },
    kr_pagi: { desc: 'jauh; matahari kembali menyala di atas kota yang masih beku', showCharacter: false, lighting: 'kr_pagi', sceneProps: { dark: { from: 1, to: 0, start: 0.15, end: 0.7 }, snow: 1, tumpukan: 1, lalu: 0, crowd: false, emissiveScale: 0.2 }, camera: { from: [4.6, 2.6, 9], to: [4.8, 3.6, 7.5], lookFrom: [4.9, 5.5, -20], lookTo: [4.9, 6.2, -20], lensMm: 28 } },
  },
};
