// Terowongan Kereta: stasiun bawah tanah tanpa orang. Peron kiri (x -3.7..0.55), rel di parit kanan, kereta kosong berpintu terbuka, pompa air di depan kiri, tangga di belakang.
// air 0..1 menaikkan permukaan dari parit rel sampai merendam peron; pompa dan lampu mati lewat sceneProps.
import { BARANG, gerbong, kipasPompa, lampuBulat, pompaAir } from '../props/transit_kit.js';
import { C, METAL, PAINT, disc, mix, mul, rnd, strut, torus } from '../props/parts.js';

const Y = 0.06, PIT = -1.12, XE = 0.55, XL = -3.7, XR = 3.95, ZN = 9, ZF = -25, KX = 0.72, KZ = -0.6;
const TOSKA = [0.02, 0.27, 0.34], KREM = [0.58, 0.55, 0.47], GELAP = [0.03, 0.033, 0.04], BET = [0.9, 0, 0, 'beton'], KERAMIK = [0.25, 0.05, 0, 'polos'];
const NEON = [[-1.5, 3], [-1.5, -2.2], [-1.5, -7.4], [-1.5, -12.6], [-1.5, -17.8]], DARURAT = [[-3.5, 2.75, -5.2], [-3.5, 2.75, 2.4], [-0.1, 3.0, -23.9]];
const POMPA = [-2.55, 0.4], PANEL = [-3.15, -1.15], PUTIH = [1, 0.95, 0.84], MERAH = [1, 0.10, 0.04], HIJAU = [0.12, 1, 0.35];
const fr = (v) => v - Math.floor(v), sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const permukaan = (p) => PIT - 0.06 + 1.72 * Math.max(0, Math.min(1, p.air ?? 0)); // water level in metres
/** Fluorescent light: steady at 1, stutters on the way down, dead at 0. */
const nyala = (t, p, i = 0) => { const L = p.lampu ?? 1; if (L >= 0.995) return 1; if (L <= 0.005) return 0; const k = rnd(Math.floor(t * 11) + i * 7, 3) * 0.6 + rnd(Math.floor(t * 3.3) + i * 3, 5) * 0.4; return k < L ? 0.75 + 0.25 * L : 0.05; };
const darurat = (t, p) => (1 - sm(0.05, 0.6, p.lampu ?? 1)) * (0.8 + 0.2 * Math.sin(t * 2.2));
const BENDA = [['koper', -0.75, 1.5, 0.5, 0.13, 1.25], ['payung', -1.5, 3.1, 1.2, 0.02, 0], ['gelas', -0.15, 2.5, 0, 0.05, 1.5], ['bola', -1.75, -1.6, 0.4, 0.09, 0], ['koper', -2.3, -6.2, 1.9, 0.13, 1.35], ['gelas', -1.2, 0.2, 2, 0.05, 1.5]]; // id, x, z, ry, draught, tilt when afloat
const TETES = [[-0.9, 3.6, 0.6], [0.3, 3.7, 2.7], [-2.2, 3.5, -3.4], [-1.2, 3.7, -7], [0.66, 3.7, -1.6], [-2.9, 3.4, 3.4]];

const tabung = (b, col, e) => { for (const x of [-0.09, 0.09]) b.at([x, 0, 0], { rx: Math.PI / 2 }, () => b.addLathe(0, 0, [[0.02, -1.18, C.steel], [0.028, -1.15, col], [0.028, 1.15, col], [0.02, 1.18, C.steel]], 12, [0.3, 0, e])); };

export default {
  id: 'terowongan_kereta',
  title: 'Terowongan Kereta',
  desc: 'stasiun kereta bawah tanah yang ditinggalkan: peron, rel, kereta kosong berpintu terbuka, pompa air berlampu, tangga keluar; air naik dari rel sampai merendam peron',
  groundY: Y,
  safeZone: { xMin: -2.2, xMax: 0.2, zMin: 1.2, zMax: 4.4 },
  lamps: [[-1.5, 3.3, 3, 2.4], [-1.5, 3.3, -3, 2.4], [2, 2.0, -4, 1.6], [-1.5, 3.3, -11, 2.2]],
  getLamps(t, p) {
    const e = darurat(t, p), a = nyala(t, p, 0), c = nyala(t, p, 1), d = nyala(t, p, 3), w = 1 - (p.pompa ?? 1);
    return [[-1.5, 3.3, 3 - e * 0.4, 2.4 * a + 0.9 * e], [-1.5 - e * 1.6, 3.3 - e * 0.5, -3 - e * 2, 2.4 * c + 1.5 * e], [2, 1.9, -4, 1.6 * nyala(t, p, 2) + 0.25 * e], a + c < 0.4 ? [PANEL[0] + 0.3, 1.7, PANEL[1] + 0.6, 0.22 * w] : [-1.5, 3.3, -11, 2.2 * d]];
  },
  // air 0 kering, .55 rel terendam, .7 setinggi peron, 1 peron terendam 0,5 m | pompa 1 hidup, 0 mati (lampu merah) | lampu 1 terang, antara = berkedip, 0 = lampu darurat | tetes 0..1
  sceneProps: ['air', 'pompa', 'lampu', 'tetes'],

  build(b, place) {
    // track pit and platform
    b.addBox((XE + XR) / 2, PIT - 0.5, -8, XR - XE, 1, 34, [0.10, 0.10, 0.105], BET); b.addBox((XL + XE) / 2, (Y + PIT) / 2 - 0.5, -8, XE - XL, Y - PIT + 1, 34, [0.17, 0.17, 0.175], BET);
    for (let z = ZN - 0.45; z > ZF; z -= 0.9) for (let i = 0; i < 4; i++) b.addBevelBox(XL + 0.48 + i * 0.94, Y - 0.02, z, 0.925, 0.05, 0.885, mul([0.33, 0.33, 0.34], 0.82 + rnd(i * 13 + Math.round(z * 10), 2) * 0.32), [0.38, 0, 0, 'beton'], 0.008);
    for (let z = ZN - 0.25; z > -20; z -= 0.5) { b.addBevelBox(0.17, Y, z, 0.42, 0.04, 0.48, mul([0.72, 0.47, 0.05], 0.85 + rnd(Math.round(z * 4), 3) * 0.2), PAINT, 0.01); if (z > -8) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) b.addSphere(0.04 + i * 0.13, Y + 0.02, z - 0.16 + j * 0.16, 0.028, 0.012, 0.028, [0.75, 0.5, 0.07], PAINT, 8, 4); }
    for (let z = ZN - 0.6; z > ZF; z -= 1.2) b.addBevelBox(0.47, Y - 0.06, z, 0.20, 0.18, 1.18, [0.52, 0.52, 0.5], BET, 0.025);
    // sleepers, rails, third rail, drain channel
    for (let z = ZN - 0.3; z > -24; z -= 0.72) { b.addBevelBox(2.02, PIT + 0.05, z, 2.2, 0.13, 0.27, mul([0.24, 0.235, 0.225], 0.8 + rnd(Math.round(z * 10), 1) * 0.35), BET, 0.02); for (const x of [1.30, 2.74]) b.addBevelBox(x, PIT + 0.13, z, 0.26, 0.04, 0.12, [0.10, 0.07, 0.05], METAL, 0.01); }
    for (const x of [1.30, 2.74]) { b.addBox(x, PIT + 0.145, -8, 0.15, 0.03, 34, [0.20, 0.11, 0.07], METAL); b.addBox(x, PIT + 0.2, -8, 0.03, 0.10, 34, [0.16, 0.10, 0.07], METAL); b.addBevelBox(x, PIT + 0.265, -8, 0.075, 0.05, 34, [0.55, 0.57, 0.60], [0.2, 0.8, 0, 'polos'], 0.012); }
    b.addBevelBox(3.5, PIT + 0.26, -8, 0.14, 0.10, 34, [0.62, 0.42, 0.05], PAINT, 0.02); for (let z = 8; z > -24; z -= 2.4) b.addLathe(3.5, z, [[0.09, PIT, C.white], [0.05, PIT + 0.08, C.white], [0.08, PIT + 0.14, C.white], [0.05, PIT + 0.22, C.white]], 12, PAINT);
    // walls: tiles below, coloured band, plaster above; vaulted ceiling with ribs
    b.addBox(XL - 0.2, 1.6, -8, 0.4, 5.6, 34, [0.40, 0.39, 0.36], BET); b.addBox(XR + 0.2, 1.4, -8, 0.4, 6, 34, [0.30, 0.30, 0.30], BET);
    for (let z = ZN - 0.3, k = 0; z > -23; z -= 0.6, k++) for (let r = 0; r < 5; r++) { const c = r === 3 ? TOSKA : r === 0 ? mul(KREM, 0.6) : KREM; b.addBevelBox(XL + 0.02, Y + 0.2 + r * 0.41, z, 0.05, 0.395, 0.585, mul(c, 0.84 + rnd(k * 5 + r, 6) * 0.26), KERAMIK, 0.012); }
    b.addBevelBox(XL + 0.05, 2.20, -7, 0.10, 0.06, 32, C.steel, METAL, 0.015);
    const arc = (i, n = 12) => { const a = Math.PI * (i / n), x = (XL + XR) / 2 - Math.cos(a) * (XR - XL) / 2; return [x, 3.05 + Math.sin(a) ** 0.75 * 1.05]; };
    for (let i = 0; i < 12; i++) { const p = arc(i), q = arc(i + 1); b.addQuad([...p, ZN], [...q, ZN], [...q, ZF], [...p, ZF], [0, -1, 0], [0.34, 0.34, 0.35], BET); }
    for (let z = 6; z > -24; z -= 3) for (let i = 0; i < 12; i++) strut(b, [arc(i)[0], arc(i)[1] - 0.05, z], [arc(i + 1)[0], arc(i + 1)[1] - 0.05, z], 0.10, [0.42, 0.42, 0.42], BET, 8);
    // far end: wall with the dark tunnel mouth
    b.addBox(-1.6, 2, ZF, 4.4, 6, 0.3, [0.28, 0.28, 0.29], BET); b.addBox(2.2, 0.8, ZF - 0.1, 3.6, 4, 0.1, [0.004, 0.005, 0.007], [1, 0, 0]);
    // stairs to the street on the left, with a hand rail and pale light from above
    for (let i = 0; i < 17; i++) { b.addBevelBox(-2.72, Y + 0.10 + i * 0.19, -9.6 - i * 0.34, 1.85, 0.20 + i * 0.001, 0.38, mul([0.40, 0.40, 0.40], 0.9 + rnd(i, 4) * 0.16), BET, 0.015); b.addBox(-2.72, Y + 0.202 + i * 0.19, -9.44 - i * 0.34, 1.85, 0.008, 0.05, [0.72, 0.47, 0.05], PAINT); if (i) b.addBox(-2.72, Y + i * 0.095, -9.6 - i * 0.34, 1.85, i * 0.19, 0.34, [0.22, 0.22, 0.22], BET); }
    for (const x of [-3.58, -1.76]) { strut(b, [x, 1.0, -9.4], [x, 4.0, -14.9], 0.028, C.steel); for (let i = 0; i < 6; i++) strut(b, [x, 0.12 + i * 0.6, -9.45 - i * 1.07], [x, 1.03 + i * 0.6, -9.45 - i * 1.07], 0.018, C.steel); }
    b.addBox(-1.70, 1.0, -12.6, 0.1, 1.9, 6, [0.30, 0.30, 0.30], BET);
    // pillars, station signs (pictograms only), benches, bins, posters
    for (const z of [-4.4, -8.6]) { b.addLathe(-1.35, z, [[0.34, Y, GELAP], [0.34, 0.25, GELAP], [0.27, 0.32, KREM], [0.27, 1.5, KREM], [0.275, 1.5, TOSKA], [0.275, 1.72, TOSKA], [0.27, 1.72, KREM], [0.27, 3.1, KREM], [0.44, 3.5, [0.42, 0.42, 0.42]], [0.44, 3.95, [0.42, 0.42, 0.42]]], 32, KERAMIK); }
    for (const z of [-3.2, -10.5]) { for (const x of [-1.35, 0.05]) strut(b, [x, 2.92, z], [x, 3.95, z], 0.014, C.steel); b.addBevelBox(-0.65, 2.72, z, 1.75, 0.40, 0.09, [0.02, 0.10, 0.16], PAINT, 0.03); b.addBox(-0.65, 2.55, z + 0.048, 1.68, 0.035, 0.004, [0.85, 0.32, 0.04], [0.4, 0, 0.8]); const W = [0.85, 0.88, 0.9], G = [0.4, 0, 0.8], zz = z + 0.05; b.addBevelBox(-1.28, 2.76, zz, 0.20, 0.20, 0.008, W, G, 0.02); b.addBox(-1.28, 2.79, zz + 0.006, 0.13, 0.07, 0.004, [0.02, 0.10, 0.16], PAINT); for (const s of [-1, 1]) b.addBox(-1.28 + s * 0.05, 2.69, zz + 0.006, 0.03, 0.025, 0.004, [0.02, 0.10, 0.16], PAINT); for (let i = 0; i < 3; i++) b.addBox(-0.72, 2.71 + i * 0.05, zz, 0.62 - i * 0.12, 0.022, 0.004, W, G); b.addTri([-0.02, 2.66, zz], [0.12, 2.76, zz], [-0.02, 2.86, zz], W, G, [0, 2.7, 0]); b.addBox(-0.12, 2.76, zz, 0.22, 0.05, 0.004, W, G); }
    place(b, 'bangku', [-3.05, Y, -3.6], { ry: Math.PI / 2 }); place(b, 'bangku', [-3.05, Y, -6.0], { ry: Math.PI / 2 });
    for (const [z, c, d] of [[-2.6, [0.75, 0.33, 0.05], [0.90, 0.70, 0.35]], [-5.0, [0.06, 0.30, 0.42], [0.70, 0.80, 0.75]], [-7.4, [0.42, 0.07, 0.12], [0.88, 0.60, 0.45]]]) { b.addBevelBox(XL + 0.08, 1.35, z, 0.05, 1.1, 0.8, C.steel, METAL, 0.012); b.addBox(XL + 0.108, 1.35, z, 0.006, 1.0, 0.7, c, PAINT); b.at([XL + 0.112, 1.42, z], { ry: Math.PI / 2 }, () => { disc(b, 0.08, 0.12, 0, 0.13, d, PAINT, 24); b.addTri([-0.34, -0.3, 0.004], [-0.06, 0.1, 0.004], [0.2, -0.3, 0.004], mul(d, 0.6), PAINT, [0, 0, -9]); b.addTri([-0.05, -0.3, 0.006], [0.17, 0.0, 0.006], [0.34, -0.3, 0.006], mul(d, 0.4), PAINT, [0, 0, -9]); }); }
    b.addLathe(-1.85, -4.3, [[0.17, Y, C.steel], [0.19, 0.6, C.steel], [0.20, 0.62, GELAP], [0.16, 0.74, GELAP], [0.10, 0.76, GELAP], [0.09, 0.70, [0.01, 0.01, 0.01]], [0, 0.70, [0.01, 0.01, 0.01]]], 24, METAL);
    for (const [y, r, c] of [[2.95, 0.06, [0.42, 0.07, 0.04]], [2.75, 0.045, C.steel], [2.60, 0.03, GELAP]]) { b.addTube([[XL + 0.13, y, ZN], [XL + 0.13, y, -8], [XL + 0.13, y, -23]], r, c, [0.4, 0.3, 0, 'polos'], 12); for (let z = 7; z > -22; z -= 2.6) b.addBevelBox(XL + 0.08, y, z, 0.16, r * 2 + 0.05, 0.05, C.steel, METAL, 0.01); }
    // light housings
    for (const [x, z] of NEON) { b.addBevelBox(x, 3.60, z, 0.34, 0.09, 2.5, [0.32, 0.33, 0.35], PAINT, 0.025); for (const d of [-1, 1]) strut(b, [x, 3.62, z + d], [x, 4.05, z + d], 0.012, C.steel); }
    for (const [x, y, z] of DARURAT) { b.addBevelBox(x - 0.02, y, z, 0.12, 0.20, 0.34, GELAP, PAINT, 0.03); }
    // pump station: plinth, suction pipe over the edge, discharge pipe up the wall, valve, control cabinet
    const [px, pz] = POMPA, B = [0.03, 0.17, 0.36], M = [0.38, 0.3, 0, 'polos'], vx = px + 0.33, vz = pz - 0.62;
    b.addBevelBox(px, Y + 0.0, pz - 0.1, 1.2, 0.10, 1.9, [0.30, 0.30, 0.30], BET, 0.03); for (let i = 0; i < 8; i++) b.addBox(px - 0.52 + i * 0.15, Y + 0.054, pz + 0.83, 0.08, 0.004, 0.035, i % 2 ? [0.75, 0.5, 0.05] : GELAP, PAINT);
    b.addTube([[vx, 1.1, vz], [vx, 1.75, vz], [vx - 0.08, 1.98, vz], [vx - 0.5, 2.06, vz], [XL + 0.25, 2.2, vz], [XL + 0.22, 2.6, vz], [XL + 0.22, 3.4, vz]], 0.095, B, M, 18);
    b.addTube([[px + 0.02, 0.62, vz - 0.12], [px + 0.02, 0.62, vz - 0.42], [px + 0.12, 0.36, vz - 0.58], [px + 0.5, 0.26, vz - 0.6], [0.55, 0.26, vz - 0.6], [0.72, 0.20, vz - 0.6], [0.78, 0.0, vz - 0.6], [0.78, PIT + 0.18, vz - 0.6]], 0.095, B, M, 18);
    for (const x of [-1.6, -0.6, 0.3]) b.at([x, 0.26, vz - 0.6], { rz: Math.PI / 2 }, () => { b.addLathe(0, 0, [[0.095, -0.05, C.steel], [0.15, -0.05, C.steel], [0.15, 0.05, C.steel], [0.095, 0.05, C.steel]], 20, METAL); }); for (const x of [-1.2, 0.0]) b.addBevelBox(x, 0.13, vz - 0.6, 0.10, 0.16, 0.24, [0.28, 0.28, 0.28], BET, 0.015);
    b.addLathe(0.78, vz - 0.6, [[0.10, PIT + 0.05, C.steel], [0.16, PIT + 0.08, GELAP], [0.16, PIT + 0.28, GELAP], [0.10, PIT + 0.30, C.steel]], 20, METAL);
    b.addBevelBox(vx, 1.42, vz, 0.26, 0.22, 0.26, mul(B, 1.3), M, 0.05); strut(b, [vx, 1.42, vz], [vx, 1.42, vz + 0.26], 0.02, C.steel); torus(b, vx, 1.42, vz + 0.27, 0.13, 0.016, [0.65, 0.06, 0.03], PAINT, 28); for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3 + 0.3; strut(b, [vx + Math.cos(a) * 0.13, 1.42 + Math.sin(a) * 0.13, vz + 0.275], [vx - Math.cos(a) * 0.13, 1.42 - Math.sin(a) * 0.13, vz + 0.275], 0.009, [0.65, 0.06, 0.03], PAINT); }
    const [cx, cz] = PANEL; for (const s of [-1, 1]) strut(b, [cx + s * 0.25, Y, cz], [cx + s * 0.25, 1.1, cz], 0.022, C.steel);
    b.addBevelBox(cx, 1.58, cz, 0.68, 1.0, 0.24, [0.36, 0.39, 0.41], PAINT, 0.03); b.addBevelBox(cx, 1.58, cz + 0.125, 0.60, 0.92, 0.02, [0.44, 0.47, 0.49], PAINT, 0.012); for (const y of [1.28, 1.88]) b.addBevelBox(cx - 0.31, y, cz + 0.13, 0.03, 0.09, 0.03, C.steel, METAL, 0.006);
    b.addTri([cx - 0.09, 1.20, cz + 0.138], [cx + 0.09, 1.20, cz + 0.138], [cx, 1.35, cz + 0.138], [0.85, 0.60, 0.05], PAINT, [0, 0, -9]); b.addTri([cx + 0.012, 1.315, cz + 0.142], [cx - 0.022, 1.255, cz + 0.142], [cx + 0.004, 1.262, cz + 0.142], GELAP, PAINT, [0, 0, -9]); b.addTri([cx - 0.010, 1.215, cz + 0.142], [cx + 0.022, 1.268, cz + 0.142], [cx - 0.004, 1.262, cz + 0.142], GELAP, PAINT, [0, 0, -9]);
    disc(b, cx, 1.90, cz + 0.135, 0.085, [0.82, 0.82, 0.78], PAINT, 28); torus(b, cx, 1.90, cz + 0.137, 0.09, 0.012, GELAP, METAL, 28); for (let i = 0; i < 9; i++) { const a = -0.4 + i * 0.49; b.addBox(cx + Math.cos(a) * 0.066, 1.90 + Math.sin(a) * 0.066, cz + 0.158, 0.012, 0.012, 0.003, i < 2 ? [0.7, 0.05, 0.03] : GELAP, PAINT); }
    b.addLathe(cx + 0.18, cz + 0.17, [[0.03, 1.40, GELAP], [0.03, 1.48, GELAP], [0, 1.485, GELAP]], 14, PAINT); b.addTube([[cx, 1.08, cz], [cx + 0.02, 0.6, cz + 0.1], [cx + 0.35, 0.16, cz + 0.4], [px + 0.2, 0.2, pz - 0.3]], 0.022, GELAP, PAINT, 8);
    // newspaper pages and one shoe-sized phone left on the floor
    for (const [x, z, r] of [[-0.3, 3.6, 0.4], [-2.1, 2.3, 1.1], [-0.55, -1.0, 2]]) b.at([x, Y + 0.012, z], { ry: r }, () => { b.addBox(0, 0, 0, 0.34, 0.008, 0.26, [0.60, 0.58, 0.52], [0.9, 0, 0]); for (let i = 0; i < 5; i++) b.addBox(-0.02, 0.005, -0.08 + i * 0.04, 0.26, 0.003, 0.012, [0.25, 0.25, 0.25], [0.9, 0, 0]); });
  },

  meshes: {
    kereta: (b) => gerbong(b, { col: TOSKA }), kereta2: (b) => gerbong(b, { depan: false, col: TOSKA }),
    pompa: pompaAir, kipas: kipasPompa, hijau: (b) => lampuBulat(b, HIJAU), merah: (b) => lampuBulat(b, MERAH), hijauMati: (b) => lampuBulat(b, HIJAU, false), merahMati: (b) => lampuBulat(b, MERAH, false), jarum: (b) => b.addTri([-0.007, -0.015, 0.03], [0.007, -0.015, 0.03], [0, 0.066, 0.03], [0.75, 0.06, 0.03], PAINT, [0, 0, -9]),
    neon: (b) => tabung(b, PUTIH, 2), neonMati: (b) => tabung(b, [0.20, 0.20, 0.21], 0),
    darurat: (b) => b.addBevelBox(0.05, 0, 0, 0.05, 0.13, 0.26, [1, 0.30, 0.06], [0.3, 0, 2.0], 0.015), daruratMati: (b) => b.addBevelBox(0.05, 0, 0, 0.05, 0.13, 0.26, [0.16, 0.04, 0.02], PAINT, 0.015),
    // rippled water: two wave trains, periodic along z so it can slide
    air: (b) => { const n = 80, m = 340, x0 = -3.9, w = 8, L = 40, P = (i, j) => { const x = x0 + (i / n) * w, z = 12 - (j / m) * L, k = Math.PI / 2; return [x, 0.016 * Math.sin(k * z + x * 0.9) + 0.007 * Math.sin(k * 3 * z - x * 2.6) + 0.0035 * Math.sin(k * 5 * z + x * 5.1), z]; }; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], c = (v) => mix([0.012, 0.050, 0.058], [0.045, 0.125, 0.130], Math.max(0, Math.min(1, 0.5 + v[1] * 14))), M = [0.06, 0.35, 0, 'polos'], o = [0, -99, 0]; b.addTri(q[0], q[1], q[2], [c(q[0]), c(q[1]), c(q[2])], M, o); b.addTri(q[0], q[2], q[3], [c(q[0]), c(q[2]), c(q[3])], M, o); } },
    kilau: (b) => b.addSphere(0, 0, 0, 1, 1, 1, [1, 0.94, 0.80], [1, 0, 1], 14, 8), kilauMerah: (b) => b.addSphere(0, 0, 0, 1, 1, 1, [1, 0.28, 0.06], [1, 0, 1], 14, 8),
    riak: (b) => b.addLathe(0, 0, [[0.90, 0, [0.6, 0.85, 0.9]], [1, 0.006, [0.6, 0.85, 0.9]], [1.02, 0, [0.6, 0.85, 0.9]]], 32, [1, 0, 1]), tetes: (b) => b.addSphere(0, 0, 0, 0.018, 0.045, 0.018, [0.45, 0.65, 0.72], [0.1, 0.1, 0.5], 8, 8),
    ...BARANG,
  },

  animate({ draw, mesh, life, t, p, at, shadow }) {
    const L = permukaan(p), hidup = p.pompa ?? 1, mati = 1 - hidup, em = darurat(t, p), wave = (x, z) => Math.sin(t * 1.3 + x * 1.7 + z) * 0.02;
    draw(mesh.kereta, at(KX, Y, KZ)); draw(mesh.kereta2, at(KX, Y, KZ - 9.85));
    // pump: shakes while it runs, then coasts to a stop
    const [px, pz] = POMPA, j = hidup * 0.006; draw(mesh.pompa, at(px + Math.sin(t * 71) * j, Y + 0.04 + Math.sin(t * 83) * j, pz)); draw(mesh.kipas, at(px, Y + 0.60, pz + 0.53, { rz: hidup > 0.97 ? t * 23 : Math.PI * 8 * hidup * hidup + t * 2 * hidup }));
    const [cx, cz] = PANEL, on = sm(0.3, 0.6, hidup), red = sm(0.5, 0.8, mati) * (fr(t * 1.1) < 0.6 ? 1 : 0.12);
    draw(on > 0.5 ? mesh.hijau : mesh.hijauMati, at(cx - 0.15, 1.62, cz + 0.135)); draw(red > 0.5 ? mesh.merah : mesh.merahMati, at(cx + 0.15, 1.62, cz + 0.135));
    life.halo(draw, cx - 0.15, 1.62, cz + 0.18, 0.14, 0.7 * on, HIJAU); life.halo(draw, cx + 0.15, 1.62, cz + 0.18, 0.19, 1.0 * red, MERAH);
    draw(mesh.jarum, at(cx, 1.90, cz + 0.135, { rz: 1.75 - 2.5 * hidup + (hidup > 0.2 ? Math.sin(t * 19) * 0.03 : 0) }));
    // lights
    NEON.forEach(([x, z], i) => { const k = nyala(t, p, i); draw(k > 0.4 ? mesh.neon : mesh.neonMati, at(x, 3.53, z)); for (const d of [-0.8, 0, 0.8]) life.halo(draw, x, 3.5, z + d, 0.42, 0.16 * k, PUTIH); });
    DARURAT.forEach(([x, y, z]) => { draw(em > 0.3 ? mesh.darurat : mesh.daruratMati, at(x, y, z)); life.halo(draw, x + 0.1, y, z, 0.42, 0.7 * em, [1, 0.28, 0.06]); });
    for (const s of [-1, 1]) life.halo(draw, KX + 1.3 + s * 0.80, Y + 0.56, KZ + 0.42, 0.24, 0.55 * (p.emissiveScale ?? 1), PUTIH);
    life.halo(draw, -2.7, 3.7, -15.4, 1.3, 0.22, [0.45, 0.65, 0.9]);
    // belongings: on the floor until the water lifts them, then they drift and turn
    BENDA.forEach(([id, x, z, ry, sink, tilt], i) => { const up = sm(0, 0.16, L - Y - sink * 0.5), rest = Y + (id === 'payung' ? 0.10 : 0), fl = Math.max(rest, L - sink + wave(x, z) + (tilt ? 0.10 * up : 0)); draw(mesh[id], at(x + up * (Math.sin(t * 0.21 + i * 2) * 0.35), up > 0.02 ? fl : rest, z + up * Math.cos(t * 0.17 + i) * 0.4, { ry: ry + up * Math.sin(t * 0.15 + i) * 0.9, rx: id === 'payung' ? 0.75 * (1 - up) : tilt * up + up * Math.sin(t * 1.1 + i) * 0.06, rz: up * Math.sin(t * 0.9 + i * 1.6) * 0.08 })); });
    if (shadow) return;
    const basah = (p.air ?? 0) > 0.03;
    if (basah) {
      draw(mesh.air, at(0, L, fr(t * 0.11) * 4 - 4));
      // mirror glints: each lamp's true reflection point on the water, broken up by the ripples
      const c = p.camPos || [0, 1.6, 8], glint = (l, k, m, w) => { if (k < 0.02 || c[1] <= L) return; const q = (c[1] - L) / (c[1] - L + l[1] - L); for (let i = -9; i <= 9; i++) { const u = q * (1 + i * 0.042), x = c[0] + (l[0] - c[0]) * u, z = c[2] + (l[2] - c[2]) * u, f = 0.55 + 0.45 * Math.sin(t * 3.1 + i * 2.3 + l[2]); if (u > 0.97 || (L < Y && x < XE)) continue; draw(m, at(x + Math.sin(t * 1.9 + i * 1.7) * 0.05, L + 0.012, z, { ry: Math.sin(i * 5.1) * 0.2, s: [w * (0.55 + 0.6 * f) * (1 - Math.abs(i) / 16), 0.004, 0.028 + 0.02 * f] }), { glow: k * f * (1 - Math.abs(i) / 11) }); } };
      NEON.forEach(([x, z], i) => glint([x, 3.5, z], 0.75 * nyala(t, p, i), mesh.kilau, 0.17)); DARURAT.forEach((l) => glint(l, 0.9 * em, mesh.kilauMerah, 0.13));
      for (const s of [-1, 1]) glint([KX + 1.3 + s * 0.8, Y + 0.56, KZ + 0.4], 0.8 * (p.emissiveScale ?? 1), mesh.kilau, 0.10);
    }
    const drip = p.tetes ?? 0.4; TETES.forEach(([x, y, z], i) => { if (i >= Math.ceil(drip * TETES.length)) return; for (let k = 0; k < (drip > 0.7 ? 3 : 1); k++) { const T = 1.5 + rnd(i, 1), u = fr(t / T + rnd(i, 2) + k * 0.31) * T, floor = Math.max(L, x > XE ? PIT : Y), H = y - floor, fall = Math.sqrt(H / 4.9); if (u < fall) draw(mesh.tetes, at(x, y - 4.9 * u * u, z)); else { const r = (u - fall) / 0.9; if (r < 1) for (const g of [1, 0.55]) draw(mesh.riak, at(x, floor + 0.022, z, { s: [0.05 + r * 0.55 * g, 1, 0.05 + r * 0.55 * g] }), { glow: 0.5 * (1 - r) * (floor === L && basah ? 1 : 0.4) }); } } });
    if (hidup > 0.5 && L < Y) for (let i = 0; i < 3; i++) { const r = fr(t * 0.7 + i / 3); if (basah) draw(mesh.riak, at(0.95, L + 0.024, POMPA[1] - 1.22, { s: [0.7 * (1 - r) + 0.1, 1, 0.7 * (1 - r) + 0.1] }), { glow: 0.35 * r }); }
  },

  crowd: [],

  lighting: {
    tk_terang: { base: 'pitch_dark', stars: 0, emissive: 1, sunDir: [-0.3, 0.85, 0.42], sunColor: [0.10, 0.11, 0.12], skyColor: [0.12, 0.145, 0.17], groundColor: [0.045, 0.05, 0.055], fogColor: [0.030, 0.040, 0.048], fogDensity: 0.022, skyTop: [0.004, 0.006, 0.009], skyHorizon: [0.01, 0.014, 0.018], lampGlow: 2.3, lampColor: [1.0, 0.92, 0.78], exposure: 1.15, luma: [18, 150] },
    tk_darurat: { base: 'tk_terang', sunColor: [0.035, 0.045, 0.07], skyColor: [0.055, 0.085, 0.12], groundColor: [0.02, 0.025, 0.035], fogColor: [0.008, 0.013, 0.02], lampColor: [1.0, 0.34, 0.12], luma: [5, 95] },
  },

  shots: {
    tk_wide: { desc: 'jauh; stasiun bawah tanah tanpa orang, kereta berpintu terbuka, koper tertinggal', showCharacter: false, camera: { from: [-0.9, 2.3, 8.2], to: [-0.6, 1.95, 6.9], lookFrom: [0.35, 1.25, -4], lookTo: [0.35, 1.2, -4], lensMm: 25, aperture: 0 } },
    tk_pompa: { desc: 'sedang; pompa air bergetar lalu berhenti, lampu hijau berganti merah', showCharacter: false, sceneProps: { pompa: { from: 1, to: 0, start: 0.35, end: 0.6 } }, camera: { from: [-1.5, 1.75, 4.3], to: [-1.75, 1.6, 3.7], lookFrom: [-2.62, 1.08, -0.6], lookTo: [-2.7, 1.12, -0.6], lensMm: 32, aperture: 0 } },
    tk_panel: { desc: 'dekat; lampu merah berkedip di panel pompa yang mati', showCharacter: false, lighting: 'tk_darurat', sceneProps: { pompa: 0, lampu: 0 }, camera: { from: [-2.85, 1.62, 0.75], to: [-3.0, 1.62, 0.45], lookFrom: [-3.13, 1.57, -1.1], lookTo: [-3.14, 1.58, -1.1], lensMm: 40, aperture: 0 } },
    tk_rel: { desc: 'dekat; air merayap naik di antara rel di depan kereta', showCharacter: false, sceneProps: { pompa: 0, air: { from: 0.05, to: 0.32 }, tetes: 0.8 }, camera: { from: [0.9, 0.9, 5.6], to: [1.2, 0.55, 5.0], lookFrom: [2.0, -0.25, -0.4], lookTo: [2.0, 0.1, -0.4], lensMm: 30, aperture: 0 } },
    tk_lampu: { desc: 'jauh; lampu stasiun berkedip lalu padam, tinggal lampu darurat merah', showCharacter: false, sceneProps: { pompa: 0, air: 0.3, lampu: { from: 1, to: 0, start: 0.3, end: 0.65 }, dark: { from: 0, to: 1, start: 0.3, end: 0.65 }, tetes: 0.6 }, camera: { from: [-1.1, 1.9, 7.6], to: [-0.9, 1.9, 6.8], lookFrom: [0.2, 1.4, -4], lookTo: [0.2, 1.4, -4], lensMm: 26, aperture: 0 } },
    tk_rendam: { desc: 'jauh; air naik dari rel sampai menelan peron, koper dan payung terapung', showCharacter: false, lighting: 'tk_darurat', sceneProps: { pompa: 0, lampu: 0, air: { from: 0.45, to: 1, start: 0.02, end: 0.9 }, tetes: 1 }, camera: { from: [-0.8, 1.9, 7.4], to: [-0.6, 1.6, 6.6], lookFrom: [0.35, 0.9, -3], lookTo: [0.3, 1.05, -3], lensMm: 26, aperture: 0 } },
    tk_kereta: { desc: 'sedang; pintu kereta terbuka, bangku kosong, lampu gerbong masih menyala', showCharacter: false, camera: { from: [-1.1, 1.65, -1.2], to: [-0.8, 1.6, -1.6], lookFrom: [1.7, 1.15, -5.0], lookTo: [1.8, 1.15, -5.0], lensMm: 27, aperture: 0 } },
    tk_apung: { desc: 'dekat; koper terapung pelan di depan kereta yang terendam', showCharacter: false, lighting: 'tk_darurat', sceneProps: { pompa: 0, lampu: 0, air: 1, tetes: 1, lightScale: 1.4 }, camera: { from: [0.1, 1.30, 5.0], to: [-0.1, 1.10, 4.4], lookFrom: [-0.55, 0.75, 0], lookTo: [-0.5, 0.75, 0], lensMm: 34, aperture: 0 } },
    tk_tangga: { desc: 'sedang; tangga keluar yang sepi, cahaya samar dari jalan', showCharacter: false, camera: { from: [-1.5, 1.6, -4.4], to: [-1.9, 1.6, -5.4], lookFrom: [-2.65, 1.7, -12], lookTo: [-2.7, 1.9, -12], lensMm: 28, aperture: 0 } },
  },
};
