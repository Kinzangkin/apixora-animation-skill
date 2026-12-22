// Bunker Dalam: ruang beton melengkung yang sudah dihuni. Terowongan sepanjang z (-7 .. 9), pintu anti ledakan di dinding belakang.
// Pencahayaan: lampu gantung dan lampu dinding ikut `power`; `alarm` = lampu darurat merah berdenyut. Kubah tidak menjatuhkan bayangan,
// supaya cahaya utama bekerja seperti softbox dari atas dan bayangan perabot tetap jatuh ke lantai.
import { PINTU } from '../props/bunker_pintu.js';
import { C, METAL, PAINT, disc, mix, mul, rnd, strut, torus } from '../props/parts.js';

const CONCRETE = [0.34, 0.335, 0.325], TEAL = [0.10, 0.21, 0.20], STEEL = [0.30, 0.33, 0.36], YELLOW = [0.72, 0.42, 0.05], WARM = [1.0, 0.62, 0.22], RED = [1.0, 0.07, 0.03], DAY = [0.62, 0.82, 1.0];
const CON = [0.9, 0, 0, 'beton'], PIPE = [0.38, 0.45, 0, 'logam'], FLAT = [0.8, 0, 0];
const HW = 3.75, SPRING = 2.05, RISE = 1.75, Z0 = -7, Z1 = 9.4, F = 0.06; // setengah lebar, kaki lengkung, tinggi lengkung, ujung-ujung ruang, lantai
const DOOR = { x: 0.95, w: 1.9, h: 2.3 };                                 // lubang pintu di dinding belakang
const HANG = [[0, 3.05, 3.7], [0, 3.05, -0.9], [-0.5, 3.05, -4.8]];       // lampu gantung: [x, y bohlam, z]
const WALL = [[-1, 2.35, 5.9], [1, 2.35, 5.9], [-1, 2.35, 2.15], [1, 2.35, 2.15], [-1, 2.35, -2.35], [1, 2.35, -2.35], [-1, 2.35, -4.75], [1, 2.35, -4.75]];
const FAN = [-1.55, 2.72, Z0 + 0.10], BEACON = [[DOOR.x, 3.2, Z0 + 0.04], [-3.40, 2.75, 1.0], [3.40, 2.75, 1.0]];

/** Potongan melintang ruang: lantai kiri, dinding, lengkung, dinding, lantai kanan. inset > 0 = lebih ke dalam. */
const profile = (inset = 0, y0 = F, n = 18) => {
  const w = HW - inset, p = [[-w, y0], [-w, 1.12], [-w, SPRING]];
  for (let i = 1; i < n; i++) { const a = Math.PI * (1 - i / n); p.push([Math.cos(a) * w, SPRING + Math.sin(a) * (RISE - inset)]); }
  return [...p, [w, SPRING], [w, 1.12], [w, y0]];
};
const roofAt = (x) => SPRING + RISE * Math.sqrt(Math.max(0, 1 - (x / HW) ** 2));
const inward = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l, 0]; };

function vault(b) {
  const P = profile(), bays = 11, L = (Z1 - Z0) / bays;
  for (let k = 0; k < bays; k++) for (let i = 0; i < P.length - 1; i++) {
    const [p, q] = [P[i], P[i + 1]], low = i === 0 || i === P.length - 2, z0 = Z0 + k * L, z1 = z0 + L, tone = 0.90 + rnd(k * 31 + i, 5) * 0.16;
    const n = inward(p, q), col = low ? mul(TEAL, tone) : mul(CONCRETE, tone * (i > 2 && i < P.length - 3 ? 0.92 : 1)), mat = low ? [0.55, 0, 0, 'plester'] : CON;
    b.addQuad([p[0], p[1], z0], [p[0], p[1], z1], [q[0], q[1], z1], [q[0], q[1], z0], n, col, mat);
    b.addQuad([p[0] + n[0] * 0.004, p[1] + n[1] * 0.004, z1 - 0.007], [p[0] + n[0] * 0.004, p[1] + n[1] * 0.004, z1 + 0.007], [q[0] + n[0] * 0.004, q[1] + n[1] * 0.004, z1 + 0.007], [q[0] + n[0] * 0.004, q[1] + n[1] * 0.004, z1 - 0.007], n, mul(col, 0.6), FLAT);
  }
  // Rusuk beton: menonjol 16 cm, tepi bawah aus dan bergaris kuning-hitam di dekat pintu
  for (let k = 0; k <= 7; k++) {
    const z = [-6.75, -4.75, -2.35, 0.05, 2.15, 4.05, 5.9, 8.0][k], O = profile(0), I = profile(0.17), c = mul(CONCRETE, 1.10);
    for (let i = 0; i < I.length - 1; i++) {
      const n = inward(I[i], I[i + 1]), hazard = i === 0 || i === I.length - 2;
      const f = (A, B, za, zb, nn, col) => b.addQuad([A[0], A[1], za], [A[0], A[1], zb], [B[0], B[1], zb], [B[0], B[1], za], nn, col, CON);
      f(I[i], I[i + 1], z - 0.13, z + 0.13, n, mul(c, 0.94 + rnd(i, k) * 0.12));
      for (const s of [-1, 1]) {
        b.addQuad([O[i][0], O[i][1], z + s * 0.17], [I[i][0], I[i][1], z + s * 0.13], [I[i + 1][0], I[i + 1][1], z + s * 0.13], [O[i + 1][0], O[i + 1][1], z + s * 0.17], [n[0] * 0.2, n[1] * 0.2, s], mul(c, 0.86), CON);
      }
      if (hazard) { const x = I[i][0] - Math.sign(I[i][0]) * 0.006; for (let j = 0; j < 6; j++) b.addBox(x, F + 0.09 + j * 0.17, z, 0.008, 0.17, 0.262, j % 2 ? [0.04, 0.04, 0.045] : mul(YELLOW, 0.85), [0.6, 0, 0]); }
    }
  }
  // Garis cat di atas dinding hijau
  for (const s of [-1, 1]) b.addBox(s * (HW - 0.004), 1.14, (Z0 + Z1) / 2, 0.012, 0.05, Z1 - Z0, [0.62, 0.55, 0.40], [0.6, 0, 0]);
}

function backWall(b) {
  const x0 = DOOR.x - DOOR.w / 2 - 0.12, x1 = DOOR.x + DOOR.w / 2 + 0.12, top = F + DOOR.h + 0.14, n = 40, dx = (HW * 2) / n;
  for (let i = 0; i < n; i++) {
    const a = Math.max(-HW, -HW + i * dx), c = a + dx, hole = a + dx / 2 > x0 && a + dx / 2 < x1;
    const col = (y) => mul(CONCRETE, (0.82 + rnd(Math.floor(i / 5), Math.floor(y)) * 0.12));
    for (const [y0, y1, paint] of hole ? [[top, null, 0]] : [[F, 1.14, 1], [1.14, null, 0]]) {
      const ya = y1 ?? roofAt(a), yc = y1 ?? roofAt(c);
      b.addQuad([a, y0, Z0], [c, y0, Z0], [c, yc, Z0], [a, ya, Z0], [0, 0, 1], paint ? mul(TEAL, 0.95) : col(y0), paint ? [0.55, 0, 0, 'plester'] : CON);
    }
  }
  b.addBox(-1.95, 1.14, Z0 + 0.006, 3.6, 0.05, 0.012, [0.62, 0.55, 0.40], [0.6, 0, 0]);
  // Rumah kipas: cincin baja berbaut
  const [fx, fy, fz] = FAN; torus(b, fx, fy, Z0 + 0.03, 0.50, 0.075, STEEL, METAL, 40); disc(b, fx, fy, Z0 + 0.012, 0.47, [0.02, 0.022, 0.026], FLAT, 32);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; disc(b, fx + Math.cos(a) * 0.51, fy + Math.sin(a) * 0.51, Z0 + 0.09, 0.022, mul(STEEL, 0.6), METAL, 8); }
  // Lorong di balik pintu: tangga naik ke cahaya siang
  const cz = Z0 - 0.45, w = 1.35, h = 2.75, X = DOOR.x, dim = mul(CONCRETE, 0.8);
  b.addBox(X, F - 0.05, cz - 0.8, w * 2, 0.1, 2.6, mul(CONCRETE, 0.7), CON);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 12; i++) { const za = Z0 - i * 0.5, zb = za - 0.5, ya = h + (i / 12) * (6 - h), yb = h + ((i + 1) / 12) * (6 - h); b.addQuad([X + s * w, 0, za], [X + s * w, 0, zb], [X + s * w, yb, zb], [X + s * w, ya, za], [-s, 0, 0], mix(dim, [0.40, 0.48, 0.56], i / 12), [0.9, 0, 0.02 + i * 0.022, 'beton']); }
    b.addBox(X + s * 1.13, 1.2, Z0 - 0.22, 0.24, 2.9, 0.44, mul(CONCRETE, 0.75), CON);
    b.addTube([[X + s * 1.25, 0.95, -8.6], [X + s * 1.25, 3.9, -12.4]], 0.028, YELLOW, PAINT, 8);
    for (let i = 0; i < 4; i++) strut(b, [X + s * 1.32, 1.1 + i * 0.85, -8.8 - i * 1.1], [X + s * 1.25, 1.1 + i * 0.85, -8.8 - i * 1.1], 0.018, STEEL);
  }
  b.addBox(X, top + 0.12, Z0 - 0.22, w * 2, 0.26, 0.44, mul(CONCRETE, 0.75), CON);
  b.addQuad([X - w, h, Z0 - 0.44], [X + w, h, Z0 - 0.44], [X + w, 6, -13], [X - w, 6, -13], [0, -1, 0.3], mul(dim, 0.8), CON);
  for (let i = 0; i < 15; i++) { b.addBevelBox(X, F + i * 0.21 + 0.02, -8.75 - i * 0.28, w * 2, 0.30, 0.30, mix(mul(CONCRETE, 0.85 + rnd(i, 9) * 0.1), [0.42, 0.50, 0.58], i / 16), [0.9, 0, 0.03 + i * 0.019, 'beton'], 0.015); b.addBox(X, F + i * 0.21 + 0.172, -8.63 - i * 0.28, w * 2, 0.012, 0.05, mul(YELLOW, 0.8), FLAT); }
  b.addBox(X, 4.5, -13, w * 2, 3.4, 0.05, DAY, [1, 0, 0.9]);
}

function services(b) {
  // Saluran udara bulat dengan flensa dan kisi hembus
  const dx = -1.35, dy = 3.22, col = [0.36, 0.38, 0.39];
  b.addCylinder(dx, dy, (Z0 + Z1) / 2, 0.24, Z1 - Z0, 'z', col, [0.36, 0.6, 0, 'logam'], 22);
  for (let z = Z0 + 0.9; z < Z1; z += 1.55) {
    b.addCylinder(dx, dy, z, 0.268, 0.06, 'z', mul(col, 0.75), METAL, 22);
    strut(b, [dx, dy + 0.22, z + 0.12], [dx, roofAt(dx) + 0.05, z + 0.12], 0.012, C.iron); b.addCylinder(dx, dy, z + 0.12, 0.248, 0.035, 'z', C.iron, METAL, 22);
    b.at([dx + 0.02, dy - 0.24, z + 0.8], {}, () => { b.addBevelBox(0, 0, 0, 0.26, 0.05, 0.42, mul(col, 0.8), METAL, 0.012); for (let i = 0; i < 6; i++) b.addBox(0, -0.028, -0.16 + i * 0.064, 0.20, 0.012, 0.026, [0.03, 0.03, 0.035], FLAT); });
  }
  // Rak kabel berlubang dengan kabel yang sedikit melendut
  const tx = 1.25, ty = 3.30;
  for (const s of [-1, 1]) b.addBox(tx + s * 0.17, ty, (Z0 + Z1) / 2, 0.012, 0.08, Z1 - Z0, mul(STEEL, 0.9), METAL);
  for (let z = Z0 + 0.2; z < Z1; z += 0.35) b.addBox(tx, ty - 0.035, z, 0.34, 0.012, 0.045, mul(STEEL, 0.8), METAL);
  for (let z = Z0 + 0.9; z < Z1; z += 1.55) for (const s of [-1, 1]) strut(b, [tx + s * 0.17, ty, z], [tx + s * 0.17, roofAt(tx + s * 0.17) + 0.03, z], 0.008, C.iron, METAL, 6);
  [[-0.11, [0.03, 0.03, 0.035], 0.024], [-0.05, [0.05, 0.05, 0.055], 0.030], [0.02, [0.42, 0.10, 0.03], 0.018], [0.07, [0.03, 0.03, 0.035], 0.026], [0.12, [0.06, 0.12, 0.22], 0.018]].forEach(([o, c, r], i) => {
    const pts = []; for (let z = Z0; z <= Z1 + 0.01; z += 0.41) pts.push([tx + o + Math.sin(z * 1.3 + i) * 0.012, ty + r + Math.abs(Math.sin(z * 2 + i * 1.7)) * 0.016 - 0.02, z]); b.addTube(pts, r, c, [0.6, 0, 0], 7);
  });
  // Pipa sepanjang dinding: air (biru), udara (hijau), pemadam (merah), dengan klem, sambungan, dan katup
  const run = (s, y, r, c, off) => {
    const x = s * (HW - 0.17 - r - off); b.addCylinder(x, y, (Z0 + Z1) / 2, r, Z1 - Z0, 'z', c, PIPE, 14);
    for (let z = Z0 + 0.5; z < Z1; z += 1.2) { b.addCylinder(x, y, z, r * 1.22, 0.05, 'z', C.iron, METAL, 14); b.addBevelBox(s * (HW - (HW - Math.abs(x)) / 2), y, z, HW - Math.abs(x), 0.03, 0.04, C.iron, METAL, 0.006); }
    for (let z = Z0 + 2; z < Z1; z += 3.4) b.addCylinder(x, y, z + off * 4, r * 1.35, 0.14, 'z', mul(c, 0.7), PIPE, 14);
  };
  run(-1, 2.02, 0.055, [0.07, 0.17, 0.28], 0); run(-1, 1.86, 0.035, [0.12, 0.28, 0.20], 0); run(1, 2.02, 0.055, [0.42, 0.07, 0.04], 0); run(1, 1.86, 0.035, STEEL, 0);
  for (const [s, z, c] of [[1, 0.75, RED], [-1, -4.55, [0.1, 0.3, 0.6]]]) b.at([s * 3.36, 2.02, z], { ry: s > 0 ? -Math.PI / 2 : Math.PI / 2 }, () => { strut(b, [0, 0, 0], [0, 0, 0.12], 0.016, C.iron); torus(b, 0, 0, 0.12, 0.085, 0.013, mul(c, 0.7), PAINT, 20); for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2; strut(b, [0, 0, 0.125], [Math.cos(a) * 0.085, Math.sin(a) * 0.085, 0.125], 0.008, mul(c, 0.7), PAINT, 6); } });
  // Konduit ke lampu dinding
  for (const [s, y, z] of WALL) strut(b, [s * (HW - 0.18), y + 0.28, z], [s * (HW - 0.55), roofAt(HW - 0.55) - 0.17, z], 0.012, STEEL, METAL, 6);
}

function floor(b) {
  // Lantai semen halus: petak cor, garis kuning jalur jalan, got berkisi, zebra bahaya di depan pintu
  for (let i = 0; i < 4; i++) for (let k = 0; k < 11; k++) { const w = (HW * 2) / 4, d = (Z1 - Z0) / 11; b.addBevelBox(-HW + (i + 0.5) * w, F - 0.05, Z0 + (k + 0.5) * d, w - 0.008, 0.1, d - 0.008, mul([0.30, 0.295, 0.28], 0.90 + rnd(i * 13 + k, 2) * 0.18), [0.62, 0.02, 0, 'beton'], 0.006); }
  b.addBox(0, F - 0.09, (Z0 + Z1) / 2, HW * 2, 0.1, Z1 - Z0, [0.05, 0.05, 0.05], FLAT);
  for (const s of [-1, 1]) {
    for (let z = Z0 + 1.3; z < Z1; z += 0.62) if (rnd(Math.round(z * 10), 4) > 0.05) b.addBox(s * 2.05 + (s < 0 ? 0 : 0), F + 0.002, z, 0.075, 0.004, 0.60, mul(YELLOW, 0.72 + rnd(Math.round(z * 7), s) * 0.3), [0.6, 0, 0, 'aspal']);
  }
  for (let i = 0; i < 9; i++) b.at([DOOR.x - 1.12 + i * 0.28, F + 0.003, Z0 + 0.95], { ry: 0.5 }, () => b.addBox(0, 0, 0, 0.13, 0.004, 0.62, i % 2 ? [0.035, 0.035, 0.04] : mul(YELLOW, 0.95), [0.6, 0, 0, 'aspal']));
  for (const z of [0.7]) b.at([0.95, F + 0.003, z], {}, () => { const c = mul(YELLOW, 0.85), m = [0.6, 0, 0, 'aspal']; b.addBox(0, 0, 0.25, 0.13, 0.004, 0.5, c, m); b.addTri([-0.24, 0.002, 0.02], [0.24, 0.002, 0.02], [0, 0.002, -0.38], c, m, [0, -9, 0]); });
  b.at([-1.0, F + 0.002, 5.6], {}, () => { b.addLathe(0, 0, [[0.17, 0, STEEL], [0.165, 0.006, mul(STEEL, 1.3)], [0.13, 0.006, STEEL], [0, 0.003, [0.03, 0.03, 0.035]]], 28, METAL); for (let i = -3; i <= 3; i++) b.addBox(i * 0.036, 0.006, 0, 0.012, 0.006, 2 * Math.sqrt(0.0169 - (i * 0.036) ** 2), mul(STEEL, 0.9), METAL); });
  for (let z = Z0 + 0.4; z < Z1; z += 0.09) b.addBox(2.42, F + 0.004, z, 0.16, 0.008, 0.045, mul(STEEL, 0.55), METAL);
  for (const s of [-1, 1]) b.addBox(2.42 + s * 0.095, F + 0.004, (Z0 + Z1) / 2, 0.02, 0.01, Z1 - Z0, mul(STEEL, 0.7), METAL);
}

/** Barang kecil yang membuat ruang ini rumah: karpet, sandal, gambar anak, tanaman, kardus. */
function home(b, place) {
  b.at([-0.95, F, -2.7], { ry: 0.05 }, () => {
    b.addBevelBox(0, 0.008, 0, 3.0, 0.016, 2.5, [0.34, 0.10, 0.055], [0.95, 0, 0, 'plester'], 0.006);
    for (const s of [-1, 1]) { b.addBox(0, 0.018, s * 1.05, 2.8, 0.004, 0.09, [0.62, 0.45, 0.22], FLAT); b.addBox(s * 1.32, 0.018, 0, 0.07, 0.004, 2.1, [0.62, 0.45, 0.22], FLAT); }
    for (let i = 0; i < 30; i++) for (const s of [-1, 1]) b.addBox(s * 1.53, 0.008, -1.2 + i * 0.083, 0.07, 0.008, 0.02, [0.62, 0.52, 0.36], FLAT);
  });
  // Gambar anak-anak ditempel di dinding belakang: matahari, rumah, pohon
  [[-2.75, 1.62, 0.36, 0.28, 0.05], [-2.72, 2.02, 0.30, 0.36, -0.06], [-2.30, 1.66, 0.28, 0.34, -0.03]].forEach(([x, y, w, h, r], i) => b.at([x, y, Z0 + 0.012], { rz: r }, () => {
    b.addBox(0, 0, 0, w, h, 0.008, [0.72, 0.70, 0.62], [0.9, 0, 0]); disc(b, -w * 0.25, h * 0.25, 0.002, 0.035, [0.85, 0.50, 0.05], FLAT, 14);
    b.addBox(0, -h * 0.33, 0.005, w * 0.8, 0.03, 0.004, [0.16, 0.42, 0.12], FLAT); b.addBox(w * 0.1, -h * 0.16, 0.005, w * 0.28, h * 0.22, 0.004, [[0.62, 0.16, 0.10], [0.14, 0.34, 0.58], [0.66, 0.36, 0.10]][i], FLAT);
    b.addTri([w * -0.08, -h * 0.05, 0.008], [w * 0.28, -h * 0.05, 0.008], [w * 0.1, h * 0.12, 0.008], [0.30, 0.14, 0.08], FLAT); b.addBox(0, h * 0.47, 0.006, 0.05, 0.02, 0.004, [0.7, 0.66, 0.45], FLAT);
  }));
  // Jam dinding dan papan petunjuk di belakang
  b.at([-0.42, 2.72, Z0 + 0.02], {}, () => { torus(b, 0, 0, 0, 0.19, 0.022, C.iron, METAL, 28); disc(b, 0, 0, 0, 0.185, [0.74, 0.72, 0.64], FLAT, 28); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; b.at([Math.sin(a) * 0.155, Math.cos(a) * 0.155, 0.024], { rz: -a }, () => b.addBox(0, 0, 0, i % 3 ? 0.008 : 0.014, 0.03, 0.004, [0.05, 0.05, 0.06], FLAT)); } b.at([0, 0, 0.03], { rz: 0.9 }, () => b.addBox(0, 0.045, 0, 0.014, 0.10, 0.004, [0.05, 0.05, 0.06], FLAT)); b.at([0, 0, 0.034], { rz: -0.6 }, () => b.addBox(0, 0.06, 0, 0.009, 0.14, 0.004, [0.05, 0.05, 0.06], FLAT)); });
  // Tabung pemadam
  for (const [x, z] of [[-1.62, Z0 + 0.2], [3.42, 2.75]]) b.at([x, 0.75, z], {}, () => { b.addLathe(0, 0, [[0, -0.27, RED], [0.075, -0.26, mul([0.5, 0.04, 0.03], 1)], [0.082, -0.22, [0.5, 0.04, 0.03]], [0.082, 0.16, [0.5, 0.04, 0.03]], [0.05, 0.23, [0.5, 0.04, 0.03]], [0.022, 0.25, C.iron], [0.022, 0.30, C.iron], [0, 0.30, C.iron]], 20, [0.3, 0.2, 0]); b.addBevelBox(0.02, 0.32, 0.02, 0.03, 0.03, 0.14, C.iron, METAL, 0.006); b.addTube([[0, 0.27, 0.03], [0.09, 0.2, 0.06], [0.10, 0.02, 0.05], [0.09, -0.16, 0.04]], 0.012, [0.03, 0.03, 0.035], [0.6, 0, 0], 7); b.addBox(0, -0.02, 0.0825, 0.07, 0.12, 0.004, [0.74, 0.72, 0.64], FLAT); });
  // Pot tanaman kecil di bawah lampu tanam
  place(b, 'peti', [-1.95, -6.45], { s: 0.9, ry: 0.06 }); place(b, 'semak', [-1.95, 0.6, -6.45], { r: 0.26, s: 0.62, seed: 4 });
}

export default {
  id: 'bunker_dalam',
  title: 'Bunker Dalam',
  desc: 'ruang bunker beton melengkung berpenghuni: pintu anti ledakan, ranjang susun, rak logistik, filter udara, generator, tangki air, meja kendali',
  safeZone: { xMin: -1.9, xMax: 1.9, zMin: 1.4, zMax: 4.6 },
  lamps: [[HANG[0][0], 2.9, HANG[0][2], 1], [HANG[1][0], 2.9, HANG[1][2], 1], [HANG[2][0], 2.9, HANG[2][2], 1], [DOOR.x, 2.3, -6.2, 0.6]],
  sceneProps: ['pintu', 'power', 'alarm', 'getar', 'kipas'],

  getLamps(t, p) {
    const pw = p.power ?? 1, pulse = (p.alarm ?? 0) * (0.35 + 0.65 * Math.max(0, Math.sin(t * 3.6))), fl = (p.getar ?? 0) > 0.05 ? 0.78 + 0.22 * Math.sin(t * 31) * Math.sin(t * 13.7) : 1;
    const k = pw * fl, sw = (i) => swing(t, i, p);
    return [...HANG.map(([x, , z], i) => [x + Math.sin(sw(i)) * 0.9, 2.85, z, 1.05 * k + pulse * 0.55]), [DOOR.x, 2.2, -6.0, 0.55 * k + pulse * 1.3 + (p.pintu ?? 0) * 0.5]];
  },

  build(b, place) {
    floor(b); home(b, place);
    const L = Math.PI / 2, R = -Math.PI / 2;
    // Kiri: meja kendali, dua ranjang susun, tangki air
    place(b, 'panel_kontrol', [-3.06, 1.1], { ry: L });
    place(b, 'ranjang_susun', [-3.05, -1.2], { ry: L, seed: 1 });
    place(b, 'ranjang_susun', [-3.05, -3.55], { ry: L, seed: 2, cloth: [0.44, 0.18, 0.09] });
    place(b, 'tangki_air', [-2.95, -5.75], { ry: 0.6 });
    // Kanan: rak, filter udara, generator
    place(b, 'rak_logistik', [3.22, 1.15], { ry: R, seed: 1 });
    place(b, 'rak_logistik', [3.22, -1.15], { ry: R, seed: 2 });
    place(b, 'filter_udara', [3.05, -3.55], { ry: R });
    place(b, 'generator', [3.02, -5.75], { ry: R });
    b.addTube([[3.26, 1.40, -5.40], [3.26, 2.95, -5.40]], 0.05, [0.17, 0.10, 0.07], [0.55, 0.45, 0, 'logam'], 14); b.addCylinder(3.26, 1.45, -5.40, 0.075, 0.05, 'y', STEEL, METAL, 18); b.addCylinder(3.26, 2.86, -5.40, 0.10, 0.05, 'y', STEEL, METAL, 18); // knalpot ke luar
    b.addTube([[3.05, 2.05, -2.955], [3.05, 3.15, -2.955]], 0.072, [0.30, 0.40, 0.35], PIPE, 16); b.addCylinder(3.05, 2.98, -2.955, 0.13, 0.06, 'y', STEEL, METAL, 18); // udara bersih
    // Tengah: meja makan di atas karpet
    place(b, 'meja_makan', [-0.95, -2.7], { ry: 0.05 });
    // Dekat kamera, hanya terlihat di shot lebar
    place(b, 'rak_logistik', [3.22, 5.0], { ry: R, seed: 3 }); place(b, 'rak_logistik', [-3.22, 5.0], { ry: L, seed: 5 });
    place(b, 'peti', [-3.1, 3.2], { ry: 0.2 }); place(b, 'peti', [-3.12, 0.66, 3.22], { ry: -0.1, s: 0.8 }); place(b, 'tong', [-3.0, 2.55], {});
    place(b, 'peti', [3.1, 3.55], { ry: -0.15 }); place(b, 'peti', [2.98, 7.0], { ry: 0.3 }); place(b, 'tong', [-3.0, 7.1], { s: 1.1 });
  },

  meshes: {
    shell: (b, place) => { vault(b); backWall(b); services(b); place(b, 'pintu_baja', [DOOR.x, F, Z0], { leaf: false }); },
    ...PINTU.meshes,
    lampOn: (b, place) => place(b, 'lampu_bunker', [0, 0, 0], { glow: 2.0 }),
    lampOff: (b, place) => place(b, 'lampu_bunker', [0, 0, 0], { glow: 0.02 }),
    hangOn: (b) => hanging(b, 2.1), hangOff: (b) => hanging(b, 0.02),
    fan: (b) => { b.addCylinder(0, 0, 0.02, 0.085, 0.10, 'z', STEEL, METAL, 20); for (let i = 0; i < 6; i++) b.at([0, 0, 0], { rz: (i / 6) * Math.PI * 2 }, () => b.at([0, 0.25, 0.02], { ry: 0.55 }, () => b.addBevelBox(0, 0, 0, 0.17, 0.36, 0.014, mul([0.46, 0.44, 0.38], 0.9 + (i % 2) * 0.12), PAINT, 0.005))); },
    guard: (b) => { for (const r of [0.12, 0.22, 0.32, 0.42]) torus(b, 0, 0, 0.09, r, 0.006, mul(STEEL, 0.8), METAL, 32); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; strut(b, [0, 0, 0.10], [Math.cos(a) * 0.49, Math.sin(a) * 0.49, 0.06], 0.007, mul(STEEL, 0.8), METAL, 6); } },
    beacon: (b) => { b.addLathe(0, 0, [[0.10, -0.03, C.iron, METAL], [0.10, 0.02, C.iron, METAL], [0.075, 0.03, C.iron, METAL], [0.07, 0.04, RED], [0.075, 0.12, RED], [0.05, 0.17, RED], [0, 0.185, RED]], 22, [0.15, 0.1, 0.12]); for (const a of [0, 1, 2, 3]) b.addTube([[Math.cos(a * 1.57) * 0.095, 0.02, Math.sin(a * 1.57) * 0.095], [Math.cos(a * 1.57) * 0.09, 0.14, Math.sin(a * 1.57) * 0.09], [0, 0.21, 0]], 0.006, C.iron, METAL, 6); },
    chip: (b) => b.addRock(0, 0, 0, 1, 0.7, 0.9, mul(CONCRETE, 0.9), 3, 6, 4),
    shaft: (b) => b.addLightCone(5.2, 0.85, 1.7, DAY, 0.30, 1, 28, 12),
    cone: (b) => b.addLightCone(2.6, 0.15, 1.25, WARM, 0.22, 1, 24, 10),
  },

  animate({ draw, mesh, life, t, p, at, shadow }) {
    const pw = Math.max(0, p.power ?? 1), al = Math.max(0, p.alarm ?? 0), open = Math.max(0, Math.min(1, p.pintu ?? 0)), shake = Math.max(0, p.getar ?? 0), on = pw > 0.08;
    // roda berputar dan batang kunci masuk dulu (12% pertama), lalu daun berayun
    const swingIn = Math.max(0, (open - 0.18) / 0.82), lock = Math.min(1, open / 0.18);
    PINTU.draw(draw, mesh, at(DOOR.x, F, Z0), { buka: swingIn * 1.75, putar: lock * 5, kunci: 1 - lock });
    if (shadow) return; // kubah dan lampu tidak menjatuhkan bayangan
    draw(mesh.shell, at(0, 0, 0));
    for (const [s, y, z] of WALL) { draw(on ? mesh.lampOn : mesh.lampOff, at(s * 3.31, y, z, { ry: -s * Math.PI / 2 })); if (on) life.halo(draw, s * 3.20, y + 0.15, z, 0.24, 0.40 * pw, WARM); }
    HANG.forEach(([x, y, z], i) => {
      const a = swing(t, i, p), top = roofAt(x) - 0.02, m = at(x, top, z, { rz: a }); draw(on ? mesh.hangOn : mesh.hangOff, m);
      if (on) { const L = top - y + 0.02; life.halo(draw, x + Math.sin(a) * L, top - Math.cos(a) * L, z, 0.42, 0.45 * pw, WARM); draw(mesh.cone, at(x + Math.sin(a) * L, top - Math.cos(a) * L, z, { rz: a - Math.PI / 2 }), { glow: 0.35 * pw }); }
    });
    draw(mesh.fan, at(FAN[0], FAN[1], FAN[2] - 0.06, { rz: -t * 5.5 * (p.kipas ?? 1) })); draw(mesh.guard, at(...FAN));
    const pulse = al * (0.15 + 0.85 * Math.max(0, Math.sin(t * 3.6)));
    BEACON.forEach(([x, y, z], i) => { draw(mesh.beacon, at(x, y, z, i ? { rz: Math.sign(x) * Math.PI / 2 } : { rx: Math.PI / 2 })); if (al > 0.02) { life.halo(draw, x * (i ? 0.97 : 1), y, z + (i ? 0 : 0.1), 0.16, 2.2 * pulse, RED); life.halo(draw, x, y, z + 0.1, i ? 0.9 : 1.5, 0.55 * pulse, RED); } });
    if (open > 0.02) { draw(mesh.shaft, at(DOOR.x + 0.1, 2.6, -8.6, { ry: -Math.PI / 2, rz: -0.32 }), { glow: 0.42 * open }); life.halo(draw, DOOR.x, 3.9, -11.5, 1.6, 0.45 * open, DAY); }
    // Getaran: debu mengalir dari sambungan rusuk, serpih kecil jatuh
    if (shake > 0.02) for (let i = 0; i < 60; i++) {
      const src = i % 8, u = (t * (0.42 + rnd(i, 1) * 0.3) + rnd(i, 2)) % 1, x = (rnd(src, 3) - 0.5) * 5.2 + (rnd(i, 4) - 0.5) * 0.35, z = [-4.75, -2.35, 0.05, 2.15][src % 4] + (rnd(i, 5) - 0.5) * 0.4, y = roofAt(x) - 0.15 - u * u * 3.2;
      if (i % 3) life.halo(draw, x + Math.sin(t * 2 + i) * 0.05, y, z, 0.16 + u * 0.42, 0.15 * shake * (1 - u) * Math.min(1, u * 8) * (0.35 + 0.65 * pw), [0.85, 0.72, 0.55]);
      else if (y > F) { const s = 0.012 + rnd(i, 6) * 0.016; draw(mesh.chip, at(x, y, z, { rx: t * 6 + i, rz: t * 4, s })); }
    }
    life.motes(draw, t, { count: 8, area: [-2.8, 2.8, 0.8, 3, -6.5, -1.5], size: 0.008, color: [1, 0.85, 0.6] });
  },

  crowd: [
    { character: 'ibu_hijab', x: -1.95, z: -2.2, pose: 'hold_item' },
    { character: 'bocah_sekolah', x: 0.35, z: -2.1, pose: 'happy' },
    { character: 'bapak_peci', x: 1.75, z: -4.0, pose: 'hands_hips' },
  ],

  lighting: {
    bd_hangat: { base: 'room_warm', stars: 0, moonDisc: [0, 0, 0], sunDir: [-0.42, 0.95, 0.62], sunColor: [0.36, 0.33, 0.30], skyColor: [0.23, 0.26, 0.31], groundColor: [0.13, 0.115, 0.11], fogColor: [0.05, 0.05, 0.055], fogDensity: 0.016, lampColor: [1.0, 0.63, 0.32], lampGlow: 1.75, exposure: 1.05, charBoost: 0.60, charRim: 0.45, luma: [45, 170] },
    bd_redup: { base: 'room_dark', emissive: 1, sunDir: [-0.42, 0.95, 0.62], sunColor: [0.16, 0.20, 0.30], skyColor: [0.13, 0.16, 0.24], groundColor: [0.05, 0.05, 0.07], fogColor: [0.02, 0.03, 0.05], lampGlow: 1.5, lampColor: [1.0, 0.62, 0.30], exposure: 1.15, charBoost: 0.36, charRim: 0.45, luma: [12, 110] },
    bd_alarm: { base: 'room_dark', emissive: 1, sunDir: [-0.42, 0.95, 0.62], sunColor: [0.20, 0.17, 0.20], skyColor: [0.16, 0.15, 0.20], groundColor: [0.07, 0.04, 0.05], fogColor: [0.05, 0.015, 0.015], lampGlow: 2.1, lampColor: [1.0, 0.17, 0.08], exposure: 1.15, charBoost: 0.36, charRim: 0.5, luma: [12, 110] },
  },

  shots: {
    bd_wide: { desc: 'jauh; seluruh ruang bunker: kubah beton, ranjang, rak, mesin, pintu baja. Pembuka', showCharacter: false, camera: { from: [0.35, 1.95, 8.3], to: [0.15, 1.8, 6.6], lookFrom: [0, 2.0, -3], lookTo: [0.1, 1.9, -4], lensMm: 24 } },
    bd_keluarga: { desc: 'sedang; keluarga di sekitar meja makan', showCharacter: false, camera: { from: [0.9, 1.75, 2.6], to: [0.5, 1.6, 1.7], lookFrom: [-0.7, 1.0, -2.6], lookTo: [-0.75, 1.0, -2.6], lensMm: 32 } },
    bd_ms: { desc: 'sedang; tokoh bicara di dalam bunker', heroPosition: [-0.3, 0.056, 2.6], mood: 'talking', camera: { from: [-0.5, 1.55, 6.9], to: [-0.35, 1.5, 6.3], lookFrom: [-0.15, 1.35, 2.6], lookTo: [-0.15, 1.3, 2.6], lensMm: 44 } },
    bd_cu: { sceneProps: { crowd: false }, desc: 'dekat; wajah tokoh', heroPosition: [-0.3, 0.056, 2.6], mood: 'idle', camera: { from: [-0.4, 1.4, 5.1], to: [-0.33, 1.4, 4.8], lookFrom: [-0.28, 1.3, 2.6], lookTo: [-0.28, 1.3, 2.6], lensMm: 68 } },
    bd_ngobrol: { desc: 'sedang; dua tokoh mengobrol (ganti extras sesuai cerita)', heroPosition: [-0.66, 0.056, 2.6], mood: 'talking', sceneProps: { crowd: false }, characterProps: { look: 0.6 }, extras: [{ character: 'ibu_hijab', position: [0.66, 2.6], mood: 'idle', props: { look: -0.6 } }], camera: { from: [0, 1.55, 7.6], to: [0, 1.5, 7.1], lookFrom: [0, 1.25, 2.6], lookTo: [0, 1.25, 2.6], lensMm: 42 } },
    bd_belakang: { desc: 'sedang; dari balik punggung tokoh, pintu baja terbuka, cahaya siang masuk', heroPosition: [-0.35, 0.056, 2.4], characterProps: { facing: 'back' }, sceneProps: { pintu: 1, crowd: false }, camera: { from: [0.5, 1.75, 6.8], to: [0.35, 1.75, 6.0], lookFrom: [0.35, 1.5, -2], lookTo: [0.5, 1.5, -3], lensMm: 34 } },
    bd_pintu: { desc: 'dekat; pintu anti ledakan menutup, cahaya siang hilang', showCharacter: false, sceneProps: { pintu: { from: 1, to: 0, start: 0.1, end: 0.75 }, crowd: false }, camera: { from: [-0.2, 1.65, -2.3], to: [0.35, 1.5, -2.9], lookFrom: [0.95, 1.35, -7], lookTo: [0.95, 1.3, -7], lensMm: 36 } },
    bd_roda: { desc: 'detail; roda putar dan batang kunci pintu baja', showCharacter: false, sceneProps: { crowd: false }, camera: { from: [0.35, 1.45, -4.9], to: [0.6, 1.4, -5.3], lookFrom: [0.95, 1.25, -6.8], lookTo: [0.95, 1.25, -6.8], lensMm: 48 } },
    bd_rak: { desc: 'detail; rak persediaan makanan dan air', showCharacter: false, sceneProps: { crowd: false }, camera: { from: [0.9, 1.5, 0.5], to: [1.2, 1.35, -0.1], lookFrom: [3.2, 1.2, -0.7], lookTo: [3.2, 1.1, -1.1], lensMm: 40 } },
    bd_filter: { desc: 'detail; mesin filter udara dan generator bekerja', showCharacter: false, sceneProps: { crowd: false, kipas: 1.6 }, camera: { from: [0.4, 1.55, -2.3], to: [0.7, 1.4, -2.7], lookFrom: [3.1, 1.15, -3.7], lookTo: [3.1, 1.1, -3.9], lensMm: 34 } },
    bd_kendali: { desc: 'sedang; tokoh di meja kendali, memeriksa panel', heroPosition: [-1.75, 0.056, 1.5], characterProps: { facing: 'side', dir: -1 }, mood: 'think', sceneProps: { crowd: false }, camera: { from: [0.8, 1.7, 5.0], to: [0.4, 1.6, 4.5], lookFrom: [-2.2, 1.25, 1.2], lookTo: [-2.3, 1.2, 1.2], lensMm: 36 } },
    bd_ranjang: { desc: 'sedang; ranjang susun dan tangki air, lampu redup, waktunya tidur', lighting: 'bd_redup', showCharacter: false, sceneProps: { crowd: false, power: 0.45 }, camera: { from: [0.9, 1.6, 1.6], to: [0.5, 1.5, 1.0], lookFrom: [-3.0, 1.1, -2.6], lookTo: [-3.0, 1.0, -2.9], lensMm: 30 } },
    bd_alarm_wide: { desc: 'jauh; alarm merah berdenyut, ruang bergetar, debu jatuh dari langit-langit', lighting: 'bd_alarm', showCharacter: false, sceneProps: { power: 0.12, alarm: 1, getar: 1 }, camera: { from: [0.3, 1.7, 6.8], to: [0.15, 1.65, 5.6], lookFrom: [0.1, 1.75, -3], lookTo: [0.2, 1.7, -4], lensMm: 26, shake: 0.03 } },
    bd_alarm_ms: { desc: 'sedang; tokoh menengadah saat ruang bergetar', lighting: 'bd_alarm', heroPosition: [-0.3, 0.056, 2.6], mood: 'look_up', sceneProps: { power: 0.35, alarm: 1, getar: 0.8, crowd: false }, camera: { from: [-0.45, 1.5, 6.4], to: [-0.35, 1.5, 5.9], lookFrom: [-0.2, 1.4, 2.6], lookTo: [-0.2, 1.4, 2.6], lensMm: 44, shake: 0.025 } },
  },
};

/** Ayunan lampu gantung (radian): pelan saat tenang, kuat saat bergetar. */
function swing(t, i, p) { const k = p.getar ?? 0; return Math.sin(t * 2.1 + i * 1.3) * (0.012 + k * 0.16) + Math.sin(t * 5.3 + i) * k * 0.03; }

/** Lampu gantung industri: kabel, topi enamel, bohlam, kerangkeng. Titik gantung di origin. */
function hanging(b, glow) {
  const len = 0.62, teal = [0.07, 0.17, 0.165];
  b.addLathe(0, 0, [[0, -0.04, C.iron], [0.07, -0.03, C.iron], [0.07, 0, C.iron]], 18, METAL); b.addTube([[0, -0.02, 0], [0, -len, 0]], 0.010, [0.03, 0.03, 0.035], [0.6, 0, 0], 7);
  b.at([0, -len - 0.02, 0], {}, () => {
    b.addLathe(0, 0, [[0.27, -0.14, mul(teal, 1.5)], [0.272, -0.125, teal], [0.20, -0.06, teal], [0.10, -0.01, teal], [0.055, 0.02, teal], [0.05, 0.09, teal], [0.02, 0.11, teal]], 30, [0.3, 0.15, 0]);
    b.addLathe(0, 0, [[0.05, 0.0, [0.75, 0.72, 0.66]], [0.19, -0.068, [0.75, 0.72, 0.66]], [0.262, -0.138, [0.75, 0.72, 0.66]]].reverse(), 30, [0.4, 0, glow > 1 ? 0.28 : 0]);
    b.addSphere(0, -0.10, 0, 0.055, 0.07, 0.055, glow > 1 ? [1, 0.78, 0.45] : [0.35, 0.33, 0.30], [0.2, 0, glow], 16, 12);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, x = Math.cos(a), z = Math.sin(a); b.addTube([[x * 0.2, -0.12, z * 0.2], [x * 0.13, -0.22, z * 0.13], [0, -0.25, 0]], 0.005, C.iron, METAL, 5); }
    b.at([0, -0.19, 0], {}, () => b.addLathe(0, 0, [[0.155, -0.004, C.iron], [0.163, 0, C.iron], [0.155, 0.004, C.iron]], 24, METAL));
  });
}
