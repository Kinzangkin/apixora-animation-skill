// Dump truck and concrete mixer truck, facing +x, on the shared chassis, cab and wheels of machines_kit.js.
import { mat4 } from '../../engine/math.js';
import { mul, rnd } from './parts.js';
import { KUNING, BAJA, GELAP, KROM, LUMPUR, CAT, BESI, KROM_M, KARET_M, lerp, jepit, mesin, titik, prisma, busur, putar, pin, silX, hadap, selang, rel, noda, gumpal, belang, gundukan, tabung, kabin, sasis, gandar } from './machines_kit.js';

/** Wheel radius in metres: roll = distance / RODA_R. */
export const RODA_R = 0.48;
const roda = (roll, xs) => xs.map(([n, x]) => [n, [[[x, RODA_R, 0], { rz: -roll }]]]);

// ================= dump truck =================
const HB = [-2.25, 1.02], TIP = 0.87, RA = [-0.3, 0.72], RB = [2.6, -0.02], RT = 0.68; // bed hinge, full tip angle, ram foot (truck), ram head (bed), stage length
const BL = 3.15, BH = 1.0, BZ = 0.97;

function dasarDump(b, { col = KUNING, trim = GELAP, seed = 1 }) {
  sasis(b, { x0: -2.5, x1: 2.4, axles: [1.72, -0.78, -1.78], seed, tank: 0.45, knalpot: [1.06, -0.72, 2.1], sepatbor: [] });
  b.at([1.15, 0.62, 0], {}, () => kabin(b, { L: 1.4, arch: [0.57, -0.14, 0.56], col, trim, seed }));
  for (const s of [-1, 1]) { // bed rests, hinge blocks, side guard, chocks
    b.addBevelBox(-0.5, 0.86, s * 0.36, 3.0, 0.1, 0.1, [0.2, 0.13, 0.08], [0.9, 0, 0, 'auto'], 0.015);
    prisma(b, [[HB[0] - 0.16, 0.76], [HB[0] + 0.2, 0.76], ...busur(HB[0], HB[1], 0.09, 0, Math.PI, 7)], s * 0.47, 0.06, GELAP, CAT, 0.01);
    prisma(b, [[-2.36, 0.62], [-2.28, 0.96], [-0.28, 0.96], [-0.2, 0.62], [-0.23, 0.61], [-0.31, 0.935], [-2.25, 0.935], [-2.33, 0.61]], s * 0.76, 0.5, GELAP, KARET_M, 0.004); // tandem fender
    b.addBevelBox(0.95, 0.52, s * 0.86, 0.08, 0.3, 0.12, trim, CAT, 0.012);
  }
  b.at([...RA, 0], { rx: 0 }, () => b.addBevelBox(0, -0.02, 0, 0.26, 0.16, 0.6, GELAP, CAT, 0.02));
  selang(b, [[-0.3, 0.72, 0.2], [0.1, 0.62, 0.26], [0.6, 0.7, 0.2], [1.0, 0.85, 0.12]], 0.022);
}
function bak(b, { col = KUNING, seed = 1 }) { // origin = hinge
  const D = mul(col, 0.8), IN = [0.26, 0.24, 0.21], M = [0.55, 0.3, 0, 'logam'];
  b.addBevelBox(BL / 2 - 0.15, 0.045, 0, BL + 0.3, 0.07, BZ * 2, D, CAT, 0.012); b.addBox(BL / 2 - 0.15, 0.085, 0, BL + 0.2, 0.012, BZ * 2 - 0.08, IN, M);
  for (const s of [-1, 1]) {
    prisma(b, [[-0.3, 0.02], [BL, 0.02], [BL, BH], [-0.22, BH], [-0.3, BH - 0.1]], s * BZ, 0.05, col, CAT, 0.01);
    prisma(b, [[-0.26, 0.09], [BL - 0.04, 0.09], [BL - 0.04, BH - 0.06], [-0.22, BH - 0.06]], s * (BZ - 0.029), 0.012, IN, M, 0.002);
    b.addBevelBox(BL / 2 - 0.12, BH + 0.02, s * (BZ + 0.01), BL + 0.2, 0.09, 0.12, D, CAT, 0.018); b.addBevelBox(BL / 2 - 0.15, 0.06, s * (BZ + 0.03), BL + 0.3, 0.12, 0.1, D, CAT, 0.018);
    for (let i = 0; i < 7; i++) prisma(b, [[-0.22 + i * 0.535, 0.1], [-0.08 + i * 0.535, 0.1], [-0.1 + i * 0.535, BH - 0.01], [-0.2 + i * 0.535, BH - 0.01]], s * (BZ + 0.05), 0.07, mul(col, 0.93), CAT, 0.014);
    prisma(b, [[0.1, 0.12], [0.18, 0.12], [BL - 0.1, 0.52], [BL - 0.1, 0.58]], s * (BZ + 0.03), 0.03, mul(col, 0.9), CAT, 0.008);
    b.addBevelBox(BL / 2 - 0.3, -0.05, s * 0.36, BL - 0.1, 0.14, 0.09, GELAP, CAT, 0.012); // sills under the floor
    hadap(b, [0, 0, s * (BZ + 0.026)], s > 0 ? 'z+' : 'z-', () => { for (let i = 0; i < 6; i++) { noda(b, s * (0.12 + i * 0.535), 0.2 + rnd(i, seed) * 0.12, 0.004, 0.11, seed + i + s * 3); if (rnd(i, seed + 2) > 0.4) noda(b, s * (0.2 + i * 0.535), 0.88, 0.004, 0.07, seed + 20 + i); } });
    pin(b, 0, 0, s * 0.47, 0.05, 0.2, KROM, KROM_M);
  }
  for (let i = 0; i < 6; i++) b.addBevelBox(0.05 + i * 0.6, -0.02, 0, 0.09, 0.08, 1.8, GELAP, CAT, 0.012);
  // headboard and the hood that protects the cab
  prisma(b, [[BL - 0.05, 0.02], [BL, 0.02], [BL + 0.02, 1.42], [BL + 0.52, 1.54], [BL + 0.52, 1.58], [BL - 0.03, 1.46]], 0, BZ * 2 + 0.05, col, CAT, 0.012);
  for (const z of [-0.8, -0.4, 0, 0.4, 0.8]) prisma(b, [[BL, 0.1], [BL + 0.055, 0.14], [BL + 0.07, 1.36], [BL + 0.5, 1.49], [BL + 0.5, 1.545], [BL + 0.02, 1.43]], z, 0.07, D, CAT, 0.01);
  for (const s of [-1, 1]) prisma(b, [[BL - 0.42, BH + 0.05], [BL, BH + 0.05], [BL + 0.02, 1.44]], s * BZ, 0.045, col, CAT, 0.01);
  b.addBevelBox(RB[0], RB[1] - 0.03, 0, 0.22, 0.12, 0.34, GELAP, CAT, 0.015); pin(b, RB[0], RB[1], 0, 0.04, 0.4, KROM, KROM_M);
  for (const s of [-1, 1]) b.addBevelBox(-0.27, BH + 0.04, s * (BZ - 0.04), 0.08, 0.14, 0.1, GELAP, CAT, 0.012);
  for (let i = 0; i < 12; i++) gumpal(b, 0.1 + rnd(i, seed) * 3.0, 0.085, (rnd(i, seed + 1) - 0.5) * 1.7, 0.03 + rnd(i, 3) * 0.05, seed + i, [0.19, 0.11, 0.06]);
}
function pintuBak(b, { col = KUNING, seed = 1 }) { // origin = top hinge, hangs down
  const D = mul(col, 0.85), h = BH - 0.08;
  b.addBevelBox(0, -h / 2 - 0.02, 0, 0.05, h, BZ * 2 - 0.08, col, CAT, 0.012); pin(b, 0.0, 0, 0, 0.035, BZ * 2 + 0.06, BAJA);
  for (const y of [-0.12, -0.48, -h + 0.04]) b.addBevelBox(-0.045, y, 0, 0.06, 0.08, BZ * 2 - 0.08, D, CAT, 0.014);
  for (const z of [-0.88, -0.3, 0.3, 0.88]) b.addBevelBox(-0.04, -h / 2 - 0.02, z, 0.06, h, 0.08, D, CAT, 0.014);
  hadap(b, [-0.075, -h + 0.04, 0], 'x-', () => belang(b, 0, 0, 0.002, 1.7, 0.07, 14, [0.6, 0.58, 0.54], [0.4, 0.03, 0.02]));
  hadap(b, [-0.028, 0, 0], 'x-', () => { noda(b, 0.5, -0.66, 0.004, 0.13, seed); noda(b, -0.55, -0.3, 0.004, 0.1, seed + 1); noda(b, 0.02, -0.7, 0.004, 0.12, seed + 2); });
}
const dumpParts = {
  dump_dasar: dasarDump, dump_bak: bak, dump_pintu: pintuBak,
  dump_tanah: (b, { seed = 1 }) => gundukan(b, BL + 0.1, BZ * 2 - 0.08, 0.95, seed, [0.21, 0.12, 0.065], 34, 20),
  dump_roda_d: (b, { seed = 1 }) => gandar(b, { r: RODA_R, velg: [0.6, 0.58, 0.52], seed }), dump_roda_b: (b, { seed = 1 }) => gandar(b, { r: RODA_R, w: 0.25, z: 0.88, ganda: true, velg: [0.6, 0.58, 0.52], seed: seed + 4 }),
  dump_tab: (b) => tabung(b, RT, 0.1, GELAP, 0.3),
  ...Object.fromEntries([0.082, 0.066, 0.05].map((r, i) => [`dump_tahap${i}`, (b) => { silX(b, RT / 2, 0, 0, r, RT, KROM, KROM_M, 18); silX(b, RT - 0.03, 0, 0, r + 0.009, 0.05, GELAP, BESI, 18); if (i === 2) pin(b, RT, 0, 0, 0.07, 0.2, GELAP); }])),
};
/** Telescopic ram of the dump truck: foot, head, stage length. */
export const silinderDump = (tip = 0) => { const a = TIP * jepit(tip), c = Math.cos(a), s = Math.sin(a); return [RA, [HB[0] + RB[0] * c - RB[1] * s, HB[1] + RB[0] * s + RB[1] * c], RT]; };
function susunDump({ roll = 0, tip = 0, load = 1 } = {}) {
  const a = TIP * jepit(tip), k = jepit(load), T = [[[...HB, 0], { rz: a }]], [A, B] = silinderDump(tip), d = Math.hypot(B[0] - A[0], B[1] - A[1]), g = Math.atan2(B[1] - A[1], B[0] - A[0]);
  const geser = jepit((tip - 0.35) / 0.65) * (1 - k); // what is left slides to the tailgate
  return [
    ['dump_dasar', []], ['dump_bak', T], ['dump_pintu', [...T, [[-0.3, BH, 0], { rz: -a }]]], ...roda(roll, [['dump_roda_d', 1.72], ['dump_roda_b', -0.78], ['dump_roda_b', -1.78]]),
    ...(k > 0.02 ? [['dump_tanah', [...T, [[BL / 2 - 0.13 - geser * 0.9, lerp(0.06, 0.7, k), 0], { s: [lerp(0.6, 1, k) * (1 - geser * 0.2), lerp(0.25, 1, k), lerp(0.85, 1, k ** 0.4)] }]]]] : []),
    ['dump_tab', [[[...A, 0], { rz: g }]]], ...[0, 1, 2].map((i) => { const x = ((d - RT) * (i + 1)) / 3; return [`dump_tahap${i}`, [[[...A, 0], { rz: g }], [[x, 0, 0]]]]; }),
  ];
}
export const DUMP = mesin(dumpParts, susunDump, { load: 1 });

// ================= concrete mixer =================
const KREM = [0.62, 0.58, 0.47], TOSKA = [0.05, 0.30, 0.30], BETON = [0.36, 0.36, 0.35];
const MIR = 0.235, DP = [1.0, 1.52]; // drum tilt, front end of the drum axis
const PROFIL = [[0, 0], [0.3, 0.01], [0.42, 0.05], [0.7, 0.32], [0.84, 0.56], [0.89, 0.8], [0.9, 1.2], [0.87, 1.55], [0.72, 2.0], [0.54, 2.5], [0.42, 2.84], [0.39, 2.96]]; // [radius, distance along the axis]
const CORONG = [-3.0, 0.98, 0];

const jari = (y) => { let i = 0; while (i < PROFIL.length - 2 && y > PROFIL[i + 1][1]) i++; const [a, b] = [PROFIL[i], PROFIL[i + 1]]; return lerp(a[0], b[0], (y - a[1]) / (b[1] - a[1])); };
function drum(b, { col = KREM, trim = TOSKA, seed = 1 }) {
  const cM = [0.42, 0.08, 0], n = 40, rows = 46, Y = 2.96;
  // one skin with smooth normals between the facets; the painted spiral bands are raised a finger's width like the welded fins inside
  const P = (y, a, o = 0) => { const r = jari(y) + o; return [Math.cos(a) * r, y, Math.sin(a) * r]; };
  b.addLathe(0, 0, PROFIL.map(([r, y], i) => [r, y, mul(col, 0.9 + 0.1 * (i % 2))]), 52, cM);
  const lilit = (y) => 2.1 * Math.PI * 2 * (y / Y) ** 0.9;
  for (let st = 0; st < 2; st++) for (let i = 0; i < rows * 2; i++) {
    const y0 = 0.16 + (i / (rows * 2)) * (Y - 0.3), y1 = 0.16 + ((i + 1) / (rows * 2)) * (Y - 0.3), w = 0.17 * (0.55 + 0.45 * jari(y0) / 0.9), a0 = lilit(y0) + st * Math.PI, a1 = lilit(y1) + st * Math.PI, S = (jari(y1 + 0.02) - jari(y0 - 0.02)) / (y1 - y0 + 0.04);
    for (const [off, h, c, ww] of [[0, 0.016, trim, w], [w * 0.62, 0.036, mul(trim, 0.75), 0.03]]) {
      const q = [P(y0 + off, a0, h), P(Math.min(Y - 0.02, y0 + off + ww), a0, h), P(Math.min(Y - 0.02, y1 + off + ww), a1, h), P(y1 + off, a1, h)], am = (a0 + a1) / 2, l = Math.hypot(1, S);
      b.addQuad(...q, [Math.cos(am) / l, -S / l, Math.sin(am) / l], c, cM);
      if (h > 0.02) for (const [e, f, d] of [[0, 3, -1], [1, 2, 1]]) { const dn = (p) => { const k = 1 - (h - 0.0) / Math.hypot(p[0], p[2]); return [p[0] * k, p[1], p[2] * k]; }; b.addQuad(q[e], q[f], dn(q[f]), dn(q[e]), [0, d, 0], mul(c, 0.7), cM); }
    }
  }
  b.addLathe(0, 0, [[0.86, 1.6, GELAP], [0.93, 1.6, BAJA], [0.93, 1.69, BAJA], [0.8, 1.69, GELAP]], 48, BESI); // roller track
  b.addLathe(0, 0, [[0.16, -0.16, GELAP], [0.16, -0.02, GELAP], [0.32, -0.02, BAJA], [0.32, 0.03, BAJA]], 28, BESI); for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283; b.addCylinder(Math.cos(a) * 0.26, -0.03, Math.sin(a) * 0.26, 0.02, 0.03, 'y', KROM, BESI, 6); }
  b.addLathe(0, 0, [[0.4, 2.9, BAJA], [0.435, 2.92, BAJA], [0.435, 2.98, BAJA], [0.36, 2.98, BAJA], [0.32, 2.7, [0.03, 0.03, 0.03]], [0, 2.68, [0.03, 0.03, 0.03]]], 32, BESI); // mouth
  for (let i = 0; i < 9; i++) { const y = 2.3 + rnd(i, seed) * 0.55, a = rnd(i, seed + 1) * 6.283, p = P(y, a, -0.004); b.at(p, { ry: -a }, () => b.at([0, 0, 0], { rz: -Math.PI / 2 }, () => b.at([0, -0.01, 0], { s: [1, 0.45, 1.3] }, () => gumpal(b, 0, 0, 0, 0.03 + rnd(i, 2) * 0.04, seed + i, mul(col, 0.62))))); } // dried concrete near the mouth
}
const parit = (b, pts, r, col, mat, t = 0.02) => { // open U-shaped trough along pts [[x, y], ...]
  const N = 8, R = (p, a, q) => [p[0], p[1] - Math.sin(a) * q + r * 0.35, Math.cos(a) * q * (p[2] || 1)];
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < N; k++) { const a = (k / N) * Math.PI, c = ((k + 1) / N) * Math.PI, m = (a + c) / 2, [p, q] = [pts[i], pts[i + 1]]; b.addQuad(R(p, a, r), R(q, a, r), R(q, c, r), R(p, c, r), [0, -Math.sin(m), Math.cos(m)], col, mat); b.addQuad(R(p, a, r - t), R(p, c, r - t), R(q, c, r - t), R(q, a, r - t), [0, Math.sin(m), -Math.cos(m)], mul(BETON, 0.8), [0.85, 0, 0, 'beton']); }
  for (const s of [-1, 1]) b.addTube(pts.map((p) => [p[0], p[1] + r * 0.35, s * (r - t / 2) * (p[2] || 1)]), 0.016, mul(col, 0.85), BESI, 6);
};
const TALANG = [[-2.2, 1.98, 1.25], [-2.42, 1.62, 1.1], [-2.7, 1.3], [CORONG[0], CORONG[1] + 0.06]];
function dasarMolen(b, { col = KREM, trim = TOSKA, seed = 1 }) {
  sasis(b, { x0: -2.5, x1: 2.55, axles: [1.87, -0.7, -1.7], seed, tank: 0.55, knalpot: null, sepatbor: [[-0.7, 0.56], [-1.7, 0.56]] });
  b.at([1.3, 0.62, 0], {}, () => kabin(b, { L: 1.4, arch: [0.57, -0.14, 0.56], col, trim, seed }));
  const K = mul(trim, 0.9);
  b.addBevelBox(-0.55, 0.86, 0, 3.6, 0.1, 0.84, K, CAT, 0.02); // sub-frame
  // front pedestal with the drive motor
  prisma(b, [[0.86, 0.9], [1.24, 0.9], [1.2, 1.4], [1.12, 1.62], [1.02, 1.6]], 0.3, 0.07, K, CAT); prisma(b, [[0.86, 0.9], [1.24, 0.9], [1.2, 1.4], [1.12, 1.62], [1.02, 1.6]], -0.3, 0.07, K, CAT);
  b.at([DP[0], DP[1], 0], { rz: -MIR }, () => { silX(b, 0.15, 0, 0, 0.24, 0.16, GELAP, CAT, 22); silX(b, 0.23, 0, 0, 0.13, 0.12, BAJA, BESI, 16); b.addBevelBox(0.13, 0, 0, 0.09, 0.2, 0.62, K, CAT, 0.015); });
  // rear pedestal: A-frame, two rollers under the track ring, platform, hopper
  for (const s of [-1, 1]) {
    prisma(b, [[-1.0, 0.9], [-0.7, 0.9], [-0.56, 1.12], [-0.5, 1.2], [-0.74, 1.2]], s * 0.5, 0.08, K, CAT);
    const c = 1.645, ax = [DP[0] - Math.cos(MIR) * c, DP[1] + Math.sin(MIR) * c]; // roller sits at 38 degrees below the axis
    b.at([ax[0], ax[1], 0], { rz: -MIR }, () => { silX(b, 0, -1.02 * Math.cos(0.62), s * 1.02 * Math.sin(0.62), 0.09, 0.13, BAJA, BESI, 16); b.addBevelBox(0, -1.02 * Math.cos(0.62) - 0.05, s * 1.02 * Math.sin(0.62), 0.24, 0.1, 0.16, GELAP, CAT, 0.012); });
    prisma(b, [[-2.46, 0.9], [-2.3, 0.9], [-2.06, 1.72], [-2.18, 1.76]], s * 0.6, 0.07, K, CAT); prisma(b, [[-1.72, 0.9], [-1.62, 0.9], [-2.08, 1.74], [-2.16, 1.68]], s * 0.6, 0.06, K, CAT);
  }
  b.addBevelBox(-2.13, 1.74, 0, 0.12, 0.09, 1.3, K, CAT, 0.015);
  // hopper: open funnel above the drum mouth
  const T = [[-2.62, 0.4], [-1.86, 0.4], [-1.86, -0.4], [-2.62, -0.4]], B = [[-2.2, 0.17], [-1.96, 0.17], [-1.96, -0.17], [-2.2, -0.17]], ty = 2.92, by = 2.36;
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, m = [(T[i][0] + T[j][0]) / 2 + 2.24, (T[i][1] + T[j][1]) / 2], l = Math.hypot(...m), N = [(m[0] / l) * 0.8, -0.6, (m[1] / l) * 0.8]; const q = [[T[i][0], ty, T[i][1]], [T[j][0], ty, T[j][1]], [B[j][0], by, B[j][1]], [B[i][0], by, B[i][1]]]; b.addQuad(...q, N, col, CAT); b.addQuad(...q.map((p) => { const c = p[1] === ty ? -2.24 : -2.08; return [c + (p[0] - c) * 0.94, p[1], p[2] * 0.94]; }), N.map((v) => -v), mul(BETON, 0.85), [0.85, 0, 0, 'beton']); rel(b, [q[0], q[1]], 0.025, trim); }
  for (const s of [-1, 1]) { rel(b, [[-2.5, 2.74, s * 0.34], [-2.4, 2.2, s * 0.56], [-2.13, 1.76, s * 0.6]], 0.026, K); rel(b, [[-1.95, 2.76, s * 0.34], [-2.02, 2.2, s * 0.56], [-2.13, 1.76, s * 0.6]], 0.026, K); }
  // discharge collar and swinging chute with its jack
  parit(b, TALANG, 0.24, trim, CAT);
  for (let i = 0; i < 5; i++) gumpal(b, lerp(-2.45, -2.98, i / 4), lerp(1.45, 0.92, i / 4), (rnd(i, seed) - 0.5) * 0.2, 0.045, seed + i, BETON);
  rel(b, [[-2.48, 0.92, 0], [-2.52, 1.3, 0], [-2.66, 1.17, 0]], 0.03, BAJA); rel(b, [[-2.5, 1.0, 0.2], [-2.86, 0.98, 0.16]], 0.02, KROM); hadap(b, [-2.5, 0.92, 0], 'x-', () => b.addBevelBox(0, 0, 0, 0.3, 0.12, 0.1, GELAP, CAT, 0.015));
  // ladder and platform on the +z side
  for (const x of [-1.98, -1.7]) rel(b, [[x, 0.62, 1.0], [x, 1.62, 0.86], [x, 1.8, 0.8]], 0.018, KUNING); for (let i = 0; i < 6; i++) { const y = 0.7 + i * 0.17; rel(b, [[-1.98, y, 1.0 - (y - 0.62) * 0.14], [-1.7, y, 1.0 - (y - 0.62) * 0.14]], 0.014, KUNING); }
  b.addBevelBox(-1.92, 1.66, 0.72, 0.62, 0.035, 0.34, BAJA, BESI, 0.008); for (let i = 0; i < 6; i++) b.addBox(-2.17 + i * 0.1, 1.681, 0.72, 0.05, 0.008, 0.3, GELAP, KARET_M);
  rel(b, [[-2.2, 1.68, 0.88], [-2.2, 2.3, 0.88], [-2.14, 2.36, 0.88], [-1.7, 2.36, 0.88], [-1.64, 2.3, 0.88], [-1.64, 1.68, 0.88]], 0.017, KUNING); rel(b, [[-2.2, 2.03, 0.88], [-1.64, 2.03, 0.88]], 0.013, KUNING);
  // water tank with gauge glass, hose reel
  b.at([0.78, 1.14, 0.62], {}, () => { silX(b, 0, 0, 0, 0.2, 0.74, [0.5, 0.56, 0.6], [0.35, 0.3, 0], 24); for (const x of [-0.24, 0.24]) { silX(b, x, 0, 0, 0.208, 0.04, GELAP, CAT, 24); b.addBevelBox(x, -0.2, 0, 0.06, 0.12, 0.3, GELAP, CAT, 0.01); } hadap(b, [0, 0, 0.2], 'z+', () => { b.addBevelBox(0.05, 0, 0.004, 0.05, 0.26, 0.02, GELAP, CAT, 0.006); b.addBox(0.05, -0.03, 0.016, 0.022, 0.17, 0.006, [0.25, 0.55, 0.8], [0.15, 0, 0.12]); }); selang(b, [[-0.34, -0.14, 0.1], [-0.6, -0.12, 0.16], [-1.0, -0.05, 0.2], [-1.3, 0.1, 0.24]], 0.02, [0.05, 0.12, 0.2]); });
  putar(b, 0.62, 1.12, -0.62, [[0.2, -0.07], [0.2, -0.05], [0.12, -0.04], [0.12, 0.04], [0.2, 0.05], [0.2, 0.07], [0, 0.07]], GELAP, CAT, 20, -1); for (const r of [0.14, 0.165]) for (const z of [-0.025, 0.02]) b.addTube(busur(0.62, 1.12, r, 0, 6.283, 20).map(([x, y]) => [x, y, -0.62 + z]), 0.018, KUNING, [0.6, 0, 0], 6);
  hadap(b, [0, 0, 0.42], 'z+', () => { for (let i = 0; i < 6; i++) noda(b, -1.9 + i * 0.5, 0.86, 0.004, 0.06, seed + i, i % 2 ? BETON : LUMPUR); });
}
const molenParts = {
  molen_dasar: dasarMolen, molen_drum: drum,
  molen_roda_d: (b, { seed = 1 }) => gandar(b, { r: RODA_R, velg: mul(KREM, 0.95), seed }), molen_roda_b: (b, { seed = 1 }) => gandar(b, { r: RODA_R, w: 0.25, z: 0.88, ganda: true, velg: mul(KREM, 0.95), seed: seed + 4 }),
  // wet concrete lying in the chute, ending in a tongue over the lip
  molen_beton: (b) => { const p = [...TALANG, [CORONG[0] - 0.07, CORONG[1] - 0.02]], n = 6; for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < n; k++) { const Q = (q, j) => { const v = (j / n) * 2 - 1; return [q[0], q[1] - 0.07 + 0.05 * (1 - v * v) + 0.012 * rnd(j, q[0] * 10), v * 0.19 * (q[2] || 1)]; }; b.addQuad(Q(p[i], k), Q(p[i], k + 1), Q(p[i + 1], k + 1), Q(p[i + 1], k), [-0.6, 0.8, 0], mul(BETON, 0.8 + rnd(i, k) * 0.15), [0.35, 0, 0]); } },
};
const susunMolen = ({ roll = 0, spin = 0, tuang = 0 } = {}) => [
  ['molen_dasar', []], ['molen_drum', [[[...DP, 0], { rz: Math.PI / 2 - MIR }], [[0, 0, 0], { ry: spin }]]], ...roda(roll, [['molen_roda_d', 1.87], ['molen_roda_b', -0.7], ['molen_roda_b', -1.7]]),
  ...(tuang > 0.02 ? [['molen_beton', [[[0, -0.1 * (1 - jepit(tuang)), 0]]]]] : []),
];
/** World position of the chute mouth: start the concrete stream here. */
export const molenCorong = (base) => titik(base || mat4.identity(), CORONG);
export const MOLEN = mesin(molenParts, susunMolen, { spin: 0.6 }, molenCorong);
