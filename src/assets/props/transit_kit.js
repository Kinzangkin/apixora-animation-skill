// Transit kit: passenger jet, cloud banks, an empty flight deck, a metro train, a drain pump and things people left behind.
// Used by worlds/langit_pesawat.js and worlds/terowongan_kereta.js. Jet: nose +x, centre of the cabin at the origin. Train: runs along z, front faces +z.
import { noise } from './laut_kit.js';
import { C, METAL, PAINT, disc, mix, mul, rnd, strut, torus } from './parts.js';

const TAU = Math.PI * 2, CAT = [0.26, 0.08, 0, 'polos'], KARET = [0.9, 0, 0, 'polos'], LOGAM = [0.35, 0.6, 0, 'polos'], KACA = [0.08, 0.35, 0, 'polos'], KAIN = [0.95, 0, 0, 'polos'];
const PUTIH = [0.76, 0.78, 0.80], ABU = [0.40, 0.44, 0.49], TOSKA = [0.02, 0.27, 0.34], JINGGA = [0.80, 0.30, 0.04], GELAP = [0.028, 0.032, 0.04];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const seg = (list, x) => { let k = 0; while (k < list.length - 2 && x < list[k + 1][0]) k++; const a = list[k], b = list[k + 1], t = clamp((x - a[0]) / (b[0] - a[0])); return a.map((v, i) => lerp(v, b[i], t)); };

// --- jet --------------------------------------------------------------------------------------------------------------------
const BADAN = [[6.62, -0.17, 0.03], [6.56, -0.165, 0.14], [6.40, -0.15, 0.255], [6.1, -0.115, 0.385], [5.7, -0.07, 0.50], [5.2, -0.03, 0.595], [4.6, -0.005, 0.655], [3.9, 0, 0.68], [2, 0, 0.68], [0, 0, 0.68], [-2, 0, 0.68], [-3.0, 0.03, 0.655], [-4.0, 0.10, 0.56], [-5.0, 0.21, 0.40], [-5.9, 0.33, 0.225], [-6.5, 0.41, 0.10], [-6.62, 0.42, 0.03]]; // x, centre y, radius
const kulitDi = (x, a, side, k = 1.008) => { const [, y, r] = seg(BADAN, x); return [x, y + Math.sin(a) * r * k, side * Math.cos(a) * r * k]; };
/** A panel that follows the fuselage skin: x range, angle range (radians above the side), side -1 | 1. */
function tambal(b, x0, x1, a0, a1, side, col, mat, k = 1.008, n = 4) {
  const nx = Math.max(1, Math.round(Math.abs(x1 - x0) / 0.09)); if (nx > 1 && x0 > 5) { for (let i = 0; i < nx; i++) tambal(b, lerp(x0, x1, i / nx), lerp(x0, x1, (i + 1) / nx), a0, a1, side, col, mat, k, n); return; } // the nose curves
  for (let i = 0; i < n; i++) { const u = lerp(a0, a1, i / n), v = lerp(a0, a1, (i + 1) / n), m = (u + v) / 2; b.addQuad(kulitDi(x0, u, side, k), kulitDi(x1, u, side, k), kulitDi(x1, v, side, k), kulitDi(x0, v, side, k), [0, Math.sin(m), side * Math.cos(m)], col, mat); }
}
const PROFIL = [[1, 0], [0.8, 0.42], [0.55, 0.88], [0.3, 1], [0.12, 0.76], [0.03, 0.4], [0, 0]];
/** Wing-like surface through sections { p: leading edge, c: chord, t: half thickness }, up = thickness direction. */
function sayap(b, secs, up, col, mat = CAT, cut = 5) {
  const loop = ({ p, c, t }) => [...PROFIL.map(([s, h]) => [p[0] - s * c, p[1] + up[1] * h * t, p[2] + up[2] * h * t]), ...PROFIL.slice(1, -1).reverse().map(([s, h]) => [p[0] - s * c, p[1] - up[1] * h * t * 0.7, p[2] - up[2] * h * t * 0.7])];
  const fine = []; for (let k = 0; k < secs.length - 1; k++) for (let i = 0; i < cut; i++) { const u = i / cut, A = secs[k], B = secs[k + 1]; fine.push({ p: A.p.map((v, j) => lerp(v, B.p[j], u)), c: lerp(A.c, B.c, u), t: lerp(A.t, B.t, u) }); }
  fine.push(secs.at(-1));
  const n = PROFIL.length * 2 - 2;
  for (let k = 0; k < fine.length - 1; k++) {
    const A = loop(fine[k]), B = loop(fine[k + 1]), cen = [0, 1, 2].map((j) => (fine[k].p[j] + fine[k + 1].p[j]) / 2 - (j === 0 ? (fine[k].c + fine[k + 1].c) / 4 : 0));
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, c = typeof col === 'function' ? col(k / (fine.length - 1), i) : col; b.addTri(A[i], A[j], B[j], c, mat, cen); b.addTri(A[i], B[j], B[i], c, mat, cen); }
  }
  const tip = loop(fine.at(-1)), m = [0, 1, 2].map((j) => tip.reduce((s, p) => s + p[j], 0) / tip.length); for (let i = 0; i < n; i++) b.addTri(tip[i], tip[(i + 1) % n], m, typeof col === 'function' ? col(1, i) : col, mat);
}
export const MESIN_JET = [[0.95, -0.86, 2.02], [0.95, -0.86, -2.02]]; // fan centres
const SAYAP = [{ p: [1.7, -0.40, 0.35], c: 3.1, t: 0.20 }, { p: [0.45, -0.27, 2.1], c: 1.95, t: 0.13 }, { p: [-2.0, 0.12, 5.7], c: 0.82, t: 0.05 }];
export const LAMPU_SAYAP = [-2.05, 0.16, 5.76];

export function pesawat(b) {
  // fuselage: white skin, grey belly pushed a little lower, stripes that follow the curve
  const pt = BADAN.map(([x, y]) => [x, y, 0]);
  b.addTube(pt, BADAN.map((q) => q[2]), PUTIH, CAT, 44);
  b.addTube(pt.map(([x, y]) => [x, y - 0.035, 0]), BADAN.map((q) => q[2] * 0.985), ABU, CAT, 44);
  for (const s of [-1, 1]) {
    for (let x = 4.9; x > -4.6; x -= 0.38) { tambal(b, x, x - 0.385, -0.42, -0.24, s, TOSKA, CAT, 1.006, 2); tambal(b, x, x - 0.385, -0.235, -0.19, s, JINGGA, CAT, 1.006, 1); }
    // cabin windows, doors with an outline and a small round pane
    for (let x = 4.05, i = 0; x > -3.5; x -= 0.205, i++) { if (Math.abs(x - 0.4) < 0.12) continue; tambal(b, x + 0.058, x - 0.058, 0.13, 0.36, s, mul(PUTIH, 0.62), CAT, 1.008, 2); tambal(b, x + 0.042, x - 0.042, 0.16, 0.33, s, mul([0.05, 0.10, 0.16], 0.8 + rnd(i, 3) * 0.6), KACA, 1.014, 2); }
    for (const x of [4.45, -3.75]) { tambal(b, x + 0.17, x - 0.17, -0.18, 0.72, s, mul(PUTIH, 0.42), CAT, 1.009, 6); tambal(b, x + 0.15, x - 0.15, -0.155, 0.70, s, mul(PUTIH, 0.95), CAT, 1.013, 6); tambal(b, x + 0.04, x - 0.04, 0.24, 0.38, s, [0.04, 0.08, 0.13], KACA, 1.018, 2); }
    tambal(b, 0.50, 0.30, 0.02, 0.50, s, mul(PUTIH, 0.42), CAT, 1.009, 4); tambal(b, 0.485, 0.315, 0.04, 0.48, s, mul(PUTIH, 0.95), CAT, 1.013, 4);
    // cockpit glass: three panes per side
    for (const [x0, x1, a0, a1] of [[6.12, 5.66, 0.92, 1.52], [5.98, 5.52, 0.40, 0.84], [5.46, 5.10, 0.40, 0.80]]) { tambal(b, x0 + 0.03, x1 - 0.03, a0 - 0.045, a1 + 0.045, s, mul(PUTIH, 0.35), KARET, 1.012, 5); tambal(b, x0, x1, a0, a1, s, [0.03, 0.06, 0.10], KACA, 1.022, 5); }
    // wing, with a darker leading edge, flaps, fairings and a curved tip
    const m = (q) => ({ ...q, p: [q.p[0], q.p[1], q.p[2] * s] });
    sayap(b, SAYAP.map(m), [0, 1, 0], (u, i) => (i >= 4 && i <= 6 ? mul(ABU, 1.25) : i < 4 ? mul(PUTIH, 0.82 + u * 0.08) : mul(ABU, 0.9)), CAT, 7);
    sayap(b, [SAYAP[2], { p: [-2.18, 0.24, 5.96], c: 0.66, t: 0.035 }, { p: [-2.42, 0.62, 6.06], c: 0.46, t: 0.024 }, { p: [-2.72, 1.02, 6.12], c: 0.26, t: 0.014 }].map(m), [0, 0.35, -0.94 * s], JINGGA, CAT, 3);
    for (const [q, w] of [[0.18, 0.32], [0.52, 0.30], [0.80, 0.18]]) { // flap track fairings and the gap line of the flaps
      const z = lerp(0.6, 5.4, q), i = z < 2.1 ? 0 : 1, A = SAYAP[i], B = SAYAP[i + 1], k = (z - A.p[2]) / (B.p[2] - A.p[2]), te = lerp(A.p[0] - A.c, B.p[0] - B.c, k), y = lerp(A.p[1], B.p[1], k);
      b.addSphere(te + 0.12, y - 0.09, z * s, w * 1.3, 0.07, 0.055, mul(ABU, 1.1), CAT, 14, 8);
    }
    for (const [A, B] of [[SAYAP[0], SAYAP[1]], [SAYAP[1], SAYAP[2]]]) { const g = (q, f) => [q.p[0] - q.c * f, q.p[1] + q.t * 0.62, q.p[2] * s]; b.addTube([g(A, 0.74), g(B, 0.74)], 0.012, mul(ABU, 0.45), KARET, 5); }
    // tail planes
    sayap(b, [{ p: [-4.75, 0.34, 0.2], c: 1.25, t: 0.06 }, { p: [-5.85, 0.50, 2.25], c: 0.5, t: 0.022 }].map(m), [0, 1, 0], (u, i) => (i >= 4 && i <= 6 ? mul(ABU, 1.2) : mul(PUTIH, 0.88)));
    // engine: nacelle with a polished lip, dark duct, core and cone, on a pylon
    const [ex, ey, ez] = MESIN_JET[0];
    b.at([ex, ey, ez * s], { rz: -Math.PI / 2 }, () => {
      b.addLathe(0, 0, [[0.235, -1.12, ABU], [0.30, -0.95, TOSKA], [0.385, -0.5, TOSKA], [0.425, -0.05, TOSKA], [0.43, 0.10, C.steel, LOGAM], [0.415, 0.20, C.steel, LOGAM], [0.385, 0.235, C.steel, LOGAM], [0.355, 0.20, mul(C.steel, 0.7), LOGAM], [0.34, 0.08, GELAP], [0.335, -0.10, GELAP], [0, -0.11, GELAP]], 40, CAT);
      b.addLathe(0, 0, [[0.0, -1.62, mul(C.steel, 0.5)], [0.09, -1.35, mul(C.steel, 0.6)], [0.17, -1.12, mul(C.steel, 0.7)], [0.22, -0.95, mul(C.steel, 0.4)]], 24, LOGAM);
    });
    sayap(b, [{ p: [ex - 0.12, ey + 0.36, ez * s], c: 1.35, t: 0.055 }, { p: [ex - 0.55, ey + 0.66, ez * s], c: 1.5, t: 0.055 }], [0, 0, 1], PUTIH);
  }
  // fin with two bands, belly fairing, beacons, antennas, wipers
  sayap(b, [{ p: [-3.6, 0.60, 0], c: 2.2, t: 0.05 }, { p: [-4.35, 0.82, 0], c: 1.72, t: 0.075 }, { p: [-6.0, 2.62, 0], c: 0.82, t: 0.035 }], [0, 0, 1], (u, i) => (u > 0.56 && u < 0.70 ? PUTIH : u > 0.80 ? JINGGA : TOSKA), CAT, 9);
  b.addSphere(0.1, -0.52, 0, 2.1, 0.30, 0.56, ABU, CAT, 30, 14);
  for (const [x, y] of [[2.6, 0.70], [-0.9, 0.70]]) b.addBevelBox(x, y + 0.03, 0, 0.16, 0.10, 0.02, PUTIH, CAT, 0.008);
}
/** Fan seen from the front; axis x. Swirl on the spinner shows how fast it turns. */
export function kipasJet(b) {
  for (let i = 0; i < 20; i++) b.at([0, 0, 0], { rx: (i / 20) * TAU }, () => { const q = [[0.02, 0.08, -0.02], [0.02, 0.33, 0.03], [-0.05, 0.33, 0.085], [-0.05, 0.08, 0.02]]; b.addQuad(...q, [0.85, 0, 0.5], mul(C.steel, i % 2 ? 0.42 : 0.6), LOGAM); });
  b.at([0.0, 0, 0], { rz: -Math.PI / 2 }, () => b.addLathe(0, 0, [[0.11, 0, GELAP], [0.09, 0.07, GELAP], [0.045, 0.14, GELAP], [0, 0.16, GELAP]], 20, CAT));
  b.addTube([[0.035, 0.10, 0], [0.09, 0.055, 0.045], [0.14, 0.0, 0.035], [0.155, -0.012, 0]], [0.014, 0.016, 0.014, 0.008], PUTIH, KARET, 6);
}
/** Cumulus bank, about 2 units wide; scale it. Warm white tops, blue-grey feet. */
export const awanGumpal = (seed) => (b) => {
  const n = 7; for (let i = 0; i < n; i++) {
    const a = i * 2.4 + seed, q = i ? 0.35 + 0.45 * rnd(i, seed) : 0, r = i ? 0.38 + 0.26 * rnd(i, seed + 2) : 0.72, y = i ? 0.05 + rnd(i, seed + 1) * 0.28 : 0.2;
    b.addGlobe(Math.cos(a) * q * 1.4, y, Math.sin(a) * q, r, (la, lo, d) => { const k = noise(d[0] * 2.3 + i * 3, d[1] * 2.3 + seed * 5, d[2] * 2.3), f = noise(d[0] * 6 + seed, d[1] * 6 + i, d[2] * 6), u = clamp(d[1] * 0.45 + 0.52 + y * 0.3 + (k - 0.5) * 0.3); return { h: (k - 0.5) * 0.42 + (f - 0.5) * 0.12, col: mix([0.22, 0.33, 0.52], [0.68, 0.70, 0.73], u) }; }, 40, 24, [1, 0, 0.10, 'polos']);
  }
};

// --- flight deck: pilots look toward -z, floor y 0.06, panel at z -0.5 -----------------------------------------------------------
export const PANEL_Z = -0.44, BENSIN = [0, 0.99, 0.215], KEMUDI = [[-0.62, 0.42, 0.02], [0.62, 0.42, 0.02]], GAS = [[-0.055, 0.66, 0.12], [0.055, 0.66, 0.12]];
const layar = (b, x, y, w, h) => { b.addBevelBox(x, y, PANEL_Z, w + 0.06, h + 0.06, 0.03, [0.05, 0.055, 0.065], LOGAM, 0.012); b.addBox(x, y, PANEL_Z + 0.017, w, h, 0.004, [0.008, 0.016, 0.03], [0.2, 0, 0.3]); for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.addSphere(x + i * (w / 2 + 0.018), y + j * (h / 2 + 0.018), PANEL_Z + 0.016, 0.006, 0.006, 0.004, C.steel, METAL, 8, 6); };
export function kokpit(b) {
  const D = [0.12, 0.135, 0.155], D2 = [0.19, 0.21, 0.235], LIT = (c) => [0.3, 0, c];
  b.addBox(0, 0.03, 1.4, 3, 0.06, 5, [0.055, 0.06, 0.07], KAIN);
  // walls and ceiling, open toward the windows
  for (const s of [-1, 1]) { b.addBevelBox(s * 1.42, 0.62, 1.4, 0.16, 1.24, 4.2, D2, PAINT, 0.05); b.addBevelBox(s * 1.24, 0.66, 0.9, 0.24, 0.10, 2.4, D, PAINT, 0.03); b.addBevelBox(s * 1.40, 1.75, 2.2, 0.16, 1.3, 2.6, D2, PAINT, 0.05); for (let i = 0; i < 6; i++) b.addCylinder(s * 1.24, 0.72, 0.1 + i * 0.13, 0.018, 0.03, 'y', i % 2 ? C.steel : [0.5, 0.5, 0.5], LOGAM, 10); }
  b.addBevelBox(0, 2.34, 1.7, 3, 0.12, 4.2, D2, PAINT, 0.05);
  // windscreen frame: sill, header, posts
  const lo = [[-1.38, 1.24, 0.75], [-1.32, 1.24, -0.12], [-0.72, 1.24, -0.86], [0, 1.24, -1.02], [0.72, 1.24, -0.86], [1.32, 1.24, -0.12], [1.38, 1.24, 0.75]], hi = [[-1.32, 2.2, 0.85], [-1.20, 2.2, 0.14], [-0.64, 2.2, -0.34], [0, 2.2, -0.44], [0.64, 2.2, -0.34], [1.20, 2.2, 0.14], [1.32, 2.2, 0.85]];
  for (let i = 0; i < 6; i++) { strut(b, lo[i], lo[i + 1], 0.06, D2, PAINT, 12); strut(b, hi[i], hi[i + 1], 0.075, D2, PAINT, 12); }
  for (let i = 0; i < 7; i++) { strut(b, lo[i], hi[i], i === 3 ? 0.032 : 0.05, D2, PAINT, 12); b.addSphere(...lo[i], 0.062, 0.062, 0.062, D2, PAINT, 12, 8); b.addSphere(...hi[i], 0.077, 0.077, 0.077, D2, PAINT, 12, 8); }
  for (let i = 0; i < 6; i++) b.addQuad(lo[i], lo[i + 1], [lo[i + 1][0], 0.1, lo[i + 1][2]], [lo[i][0], 0.1, lo[i][2]], [0, 0, 1], D, PAINT);
  for (let i = 0; i < 6; i++) b.addQuad(hi[i], hi[i + 1], [hi[i + 1][0], 2.32, hi[i + 1][2] + 0.45], [hi[i][0], 2.32, hi[i][2] + 0.45], [0, -0.7, 0.7], D2, PAINT);
  for (const s of [-1, 1]) strut(b, [s * 0.12, 1.29, -0.98], [s * 0.5, 1.74, -0.66], 0.012, GELAP, KARET, 6); // wipers
  // main panel under a padded hood
  b.addBevelBox(0, 0.92, PANEL_Z - 0.10, 2.5, 0.66, 0.16, D, PAINT, 0.03);
  b.at([0, 1.265, PANEL_Z - 0.06], { rx: 0.10 }, () => b.addBevelBox(0, 0, 0, 2.52, 0.075, 0.44, [0.035, 0.037, 0.043], KAIN, 0.035));
  b.addBevelBox(0, 1.335, PANEL_Z + 0.02, 0.92, 0.10, 0.16, D2, PAINT, 0.02); // autopilot bar: lit figures as dashes, knobs
  for (let i = 0; i < 4; i++) { b.addBox(-0.33 + i * 0.22, 1.35, PANEL_Z + 0.102, 0.13, 0.035, 0.004, GELAP, KACA); for (let k = 0; k < 3; k++) b.addBox(-0.37 + i * 0.22 + k * 0.04, 1.35, PANEL_Z + 0.106, 0.024, 0.02, 0.003, [1, 0.62, 0.16], LIT(1.6)); b.at([-0.33 + i * 0.22, 1.31, PANEL_Z + 0.10], { rx: Math.PI / 2 }, () => b.addLathe(0, 0, [[0.017, 0, C.steel], [0.015, 0.03, C.steel], [0, 0.031, C.white]], 12, METAL)); }
  b.addBox(0.42, 1.35, PANEL_Z + 0.106, 0.05, 0.03, 0.004, [0.15, 1, 0.4], LIT(1.8)); // autopilot on
  for (const s of [-1, 1]) {
    layar(b, s * 0.96, 1.0, 0.30, 0.34); layar(b, s * 0.53, 1.0, 0.32, 0.34);
    // navigation map: arc, route, aircraft mark
    const X = s * 0.96, Z = PANEL_Z + 0.021, CY = [0.15, 0.85, 1];
    for (let i = 0; i < 14; i++) { const a = 0.5 + i * 0.165; b.addBox(X + Math.cos(a) * 0.12, 0.92 + Math.sin(a) * 0.17, Z, 0.014, 0.006, 0.002, [0.6, 0.75, 0.8], LIT(1)); }
    b.addTube([[X, 0.90, Z], [X, 1.0, Z], [X + 0.05, 1.07, Z], [X + 0.04, 1.14, Z]], 0.0035, [1, 0.3, 0.9], LIT(1.6), 5); b.addTri([X - 0.022, 0.875, Z + 0.002], [X + 0.022, 0.875, Z + 0.002], [X, 0.925, Z + 0.002], [1, 1, 1], LIT(1.4), [0, 0, -9]);
    for (const [i, j] of [[-0.08, 1.02], [0.09, 0.97], [-0.04, 1.10]]) b.addBox(X + i, j, Z, 0.012, 0.012, 0.002, CY, LIT(1.4));
    // attitude tapes
    for (const q of [-1, 1]) { b.addBox(s * 0.53 + q * 0.135, 1.0, Z + 0.006, 0.035, 0.28, 0.003, [0.05, 0.06, 0.075], LIT(0.3)); for (let i = 0; i < 9; i++) b.addBox(s * 0.53 + q * 0.127, 0.88 + i * 0.03, Z + 0.009, 0.014, 0.004, 0.002, [0.8, 0.85, 0.9], LIT(1)); }
    b.addBox(s * 0.53 - 0.045, 1.0, Z + 0.012, 0.045, 0.007, 0.003, [1, 0.8, 0.1], LIT(1.6)); b.addBox(s * 0.53 + 0.045, 1.0, Z + 0.012, 0.045, 0.007, 0.003, [1, 0.8, 0.1], LIT(1.6));
    for (let i = 0; i < 5; i++) b.addBevelBox(s * (0.40 + i * 0.16), 0.735, PANEL_Z - 0.01, 0.07, 0.04, 0.03, i % 2 ? D2 : [0.30, 0.31, 0.32], PAINT, 0.008);
    // seat seen from behind: shell, bolsters, headrest, arm rests, belts, column
    const x = s * 0.64, z = 0.98, K = [0.13, 0.17, 0.23], K2 = [0.24, 0.29, 0.36];
    b.addBevelBox(x, 0.14, z, 0.40, 0.16, 0.5, GELAP, LOGAM, 0.03); b.addBevelBox(x, 0.30, z, 0.22, 0.2, 0.3, C.steel, METAL, 0.03); b.addBevelBox(x, 0.46, z - 0.04, 0.52, 0.14, 0.54, K, KAIN, 0.06);
    b.at([x, 0.52, z + 0.22], { rx: 0.12 }, () => {
      b.addBevelBox(0, 0.36, 0, 0.46, 0.72, 0.10, K, KAIN, 0.05); b.addBevelBox(0, 0.36, 0.058, 0.34, 0.56, 0.02, K2, KAIN, 0.01); for (const q of [-1, 1]) { b.addSphere(q * 0.225, 0.36, -0.03, 0.055, 0.36, 0.09, K2, KAIN, 14, 12); b.addTube([[q * 0.09, 0.72, 0.0], [q * 0.09, 0.80, 0.0]], 0.012, C.steel, METAL, 8); b.addTube([[q * 0.10, 0.70, -0.06], [q * 0.12, 0.45, -0.075], [q * 0.05, 0.12, -0.09]], 0.014, JINGGA, KAIN, 6); }
      b.addBevelBox(0, 0.86, -0.01, 0.30, 0.17, 0.09, K, KAIN, 0.045); b.addBevelBox(0, 0.20, 0.07, 0.30, 0.02, 0.02, C.steel, METAL, 0.006); b.addBevelBox(0.05, 0.12, 0.075, 0.10, 0.14, 0.015, [0.62, 0.58, 0.45], KAIN, 0.005);
    });
    for (const q of [-1, 1]) { b.addBevelBox(x + q * 0.29, 0.70, z + 0.02, 0.06, 0.05, 0.40, K2, KAIN, 0.02); strut(b, [x + q * 0.28, 0.50, z + 0.1], [x + q * 0.29, 0.69, z + 0.1], 0.016, C.steel); }
  }
  // round fuel gauge in the middle: bezel, coloured arc, ticks, pump symbol
  const [gx, gy, R] = BENSIN, gz = PANEL_Z + 0.0;
  b.addBevelBox(gx, gy, PANEL_Z - 0.012, 0.50, 0.50, 0.03, [0.055, 0.06, 0.07], LOGAM, 0.02); torus(b, gx, gy, gz, R, 0.018, C.steel, METAL, 48); disc(b, gx, gy, gz - 0.012, R - 0.012, [0.012, 0.015, 0.02], [0.35, 0, 0], 48);
  const sudut = (f) => Math.PI / 2 + 2.15 - f * 4.3;
  for (let i = 0; i < 40; i++) { const f0 = i / 40, f1 = (i + 0.86) / 40, c = f0 < 0.2 ? [1, 0.08, 0.04] : f0 < 0.38 ? [1, 0.6, 0.08] : [0.12, 0.85, 0.40], q = (f, r) => [gx + Math.cos(sudut(f)) * r, gy + Math.sin(sudut(f)) * r, gz + 0.012]; b.addQuad(q(f0, R * 0.80), q(f1, R * 0.80), q(f1, R * 0.92), q(f0, R * 0.92), [0, 0, 1], c, LIT(0.9)); }
  for (let i = 0; i <= 8; i++) { const a = sudut(i / 8), r = i % 4 ? 0.70 : 0.62; b.addTube([[gx + Math.cos(a) * R * r, gy + Math.sin(a) * R * r, gz + 0.012], [gx + Math.cos(a) * R * 0.77, gy + Math.sin(a) * R * 0.77, gz + 0.012]], i % 4 ? 0.0028 : 0.0048, [0.85, 0.88, 0.9], LIT(0.9), 5); }
  const W = [0.9, 0.93, 0.95], py = gy - 0.115; b.addBox(gx - 0.008, py, gz + 0.013, 0.036, 0.055, 0.003, W, LIT(1)); b.addBox(gx - 0.008, py + 0.011, gz + 0.016, 0.022, 0.016, 0.002, GELAP, KACA); b.addBox(gx - 0.008, py - 0.031, gz + 0.013, 0.048, 0.007, 0.003, W, LIT(1)); b.addTube([[gx + 0.012, py - 0.012, gz + 0.013], [gx + 0.024, py - 0.018, gz + 0.013], [gx + 0.026, py + 0.012, gz + 0.013], [gx + 0.014, py + 0.028, gz + 0.013]], 0.0032, W, LIT(1), 5);
  b.addBevelBox(gx, gy + 0.262 - 0.55, PANEL_Z, 0.44, 0.10, 0.05, D2, PAINT, 0.012);
  // centre pedestal with trim wheels, slots, buttons
  b.addBevelBox(0, 0.34, 0.36, 0.34, 0.56, 1.25, D, PAINT, 0.04); b.addBevelBox(0, 0.63, 0.36, 0.32, 0.03, 1.22, D2, PAINT, 0.012);
  for (const x of [-0.055, 0.055]) b.addBox(x, 0.648, 0.10, 0.012, 0.004, 0.30, GELAP, KARET);
  for (const s of [-1, 1]) b.at([s * 0.185, 0.56, 0.16], { rz: Math.PI / 2 }, () => b.addLathe(0, 0, [[0.09, -0.012, GELAP], [0.11, -0.012, GELAP], [0.11, 0.012, GELAP], [0.09, 0.012, GELAP], [0, 0.013, mul(C.steel, 0.6)]], 28, LOGAM));
  for (let i = 0; i < 15; i++) { const x = -0.10 + (i % 3) * 0.10, z = 0.42 + Math.floor(i / 3) * 0.10, on = rnd(i, 4) > 0.6; b.addBevelBox(x, 0.652, z, 0.07, 0.025, 0.06, on ? [0.25, 0.9, 0.55] : [0.28, 0.30, 0.33], on ? LIT(0.9) : PAINT, 0.008); }
  // overhead panel full of toggles
  b.at([0, 2.20, 0.42], { rx: -0.42 }, () => { b.addBevelBox(0, 0, 0, 0.94, 0.06, 0.92, D, PAINT, 0.03); for (let r = 0; r < 6; r++) for (let c = 0; c < 8; c++) { const x = -0.38 + c * 0.108, z = -0.36 + r * 0.145, k = rnd(r * 8 + c, 7); b.addBevelBox(x, -0.034, z, 0.08, 0.012, 0.10, D2, PAINT, 0.005); if (k < 0.55) b.addCylinder(x, -0.055, z, 0.007, 0.035, 'y', C.white, METAL, 6); else if (k < 0.8) b.addCylinder(x, -0.05, z, 0.018, 0.025, 'y', C.steel, METAL, 10); else b.addBox(x, -0.043, z, 0.05, 0.008, 0.03, k > 0.93 ? [1, 0.55, 0.1] : [0.3, 0.9, 1], LIT(1.3)); } });
  // what the crew left: cap on the right seat's arm, a cup, a headset on the hook
  b.at([0.355, 0.735, 1.0], { rz: 0.12, ry: 0.5 }, () => { const N = [0.02, 0.035, 0.08]; b.addLathe(0, 0, [[0.085, 0, GELAP], [0.09, 0.035, [0.75, 0.52, 0.12]], [0.09, 0.04, N], [0.125, 0.075, N], [0.115, 0.095, N], [0, 0.10, N]], 28, KAIN); b.addSphere(0, 0.008, -0.085, 0.07, 0.008, 0.045, GELAP, [0.2, 0, 0], 16, 6); });
  b.addLathe(-0.10, 0.92, [[0.028, 0.645, C.white], [0.036, 0.73, C.white], [0.033, 0.732, C.white], [0.03, 0.715, [0.12, 0.05, 0.02]], [0, 0.715, [0.12, 0.05, 0.02]]], 18, PAINT);
}
/** Artificial horizon: a disc half blue, half brown, cut to fit the screen. */
export function horizon(b) { const Z = 0; for (const [s, c] of [[1, [0.04, 0.35, 0.85]], [-1, [0.38, 0.17, 0.04]]]) for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * s, q = ((i + 1) / 16) * Math.PI * s; b.addTri([0, 0, Z], [Math.cos(a) * 0.112, Math.sin(a) * 0.112, Z], [Math.cos(q) * 0.112, Math.sin(q) * 0.112, Z], c, [0.3, 0, 0.9], [0, 0, -9]); } b.addBox(0, 0, 0.002, 0.224, 0.005, 0.002, [1, 1, 1], [0.3, 0, 1.2]); for (const y of [-0.05, -0.025, 0.025, 0.05]) b.addBox(0, y, 0.002, Math.abs(y) > 0.03 ? 0.07 : 0.04, 0.004, 0.002, [1, 1, 1], [0.3, 0, 1]); }
/** Column (pivot at the floor joint) and the wheel on top (pivot = its own hub). */
export function kolomKemudi(b) { b.addLathe(0, 0, [[0.055, -0.04, GELAP], [0.05, 0.02, GELAP], [0.03, 0.06, mul(C.steel, 0.5)], [0.026, 0.34, mul(C.steel, 0.5)], [0.04, 0.36, GELAP], [0, 0.40, GELAP]], 18, LOGAM); }
export function setir(b) {
  const K = [0.045, 0.05, 0.06]; b.addTube([[-0.115, 0.13, 0.0], [-0.15, 0.10, 0.005], [-0.155, 0.02, 0.01], [-0.12, -0.035, 0.01], [0, -0.045, 0.01], [0.12, -0.035, 0.01], [0.155, 0.02, 0.01], [0.15, 0.10, 0.005], [0.115, 0.13, 0.0]], [0.017, 0.022, 0.022, 0.019, 0.019, 0.019, 0.022, 0.022, 0.017], K, [0.55, 0, 0, 'polos'], 12);
  b.addBevelBox(0, 0, 0.0, 0.10, 0.11, 0.05, K, LOGAM, 0.02); strut(b, [0, 0, 0], [0, -0.05, 0.01], 0.025, K); b.addBox(0, 0.012, 0.028, 0.05, 0.035, 0.005, [0.5, 0.52, 0.55], METAL); for (const s of [-1, 1]) b.addSphere(s * 0.14, 0.115, 0.018, 0.008, 0.008, 0.008, s < 0 ? [0.8, 0.05, 0.03] : C.steel, PAINT, 8, 6);
}
export function tuasGas(b) { strut(b, [0, 0, 0], [0, 0.15, 0], 0.011, C.steel); b.addBevelBox(0, 0.17, 0, 0.055, 0.045, 0.06, [0.70, 0.71, 0.72], PAINT, 0.016); b.addBox(0, 0.17, 0.031, 0.03, 0.012, 0.003, JINGGA, PAINT); }
export function jarum(b) { const c = [1, 0.36, 0.06]; b.addTri([-0.011, -0.03, 0.022], [0.011, -0.03, 0.022], [0, 0.172, 0.022], c, [0.3, 0, 1.8], [0, 0, -9]); disc(b, 0, 0, 0.014, 0.024, [0.16, 0.17, 0.19], METAL, 20); }
export function lampuBulat(b, col, on = true) { if (!on) col = mul(col, 0.10); b.at([0, 0, 0], { rx: Math.PI / 2 }, () => { b.addLathe(0, 0, [[0.05, -0.01, C.steel], [0.052, 0.012, C.steel], [0.042, 0.018, C.steel]], 24, METAL); b.addLathe(0, 0, [[0.042, 0.012, col], [0.034, 0.03, col], [0.018, 0.04, col], [0, 0.043, col]], 24, [0.25, 0, on ? 1.9 : 0]); }); }

// --- metro: train, pump, belongings -------------------------------------------------------------------------------------------------
export const PEMBUKAAN = 1.3; // door opening
/** One metro car, x 0..2.6, floor y 0, from z 0 back to -L. Doors on the -x side stand open. depan = driver's cab at z 0. */
export function gerbong(b, { L = 9.6, depan = true, col = TOSKA } = {}) {
  const W = 2.6, H = 2.5, SK = [0.60, 0.63, 0.66], SKM = [0.32, 0.45, 0, 'polos'], IN = [0.55, 0.56, 0.54], INM = [0.6, 0, 0.10, 'polos'];
  b.addBevelBox(W / 2, -0.10, -L / 2, W, 0.2, L, mul(SK, 0.5), SKM, 0.04); b.addBevelBox(W / 2, -0.42, -L / 2, W - 0.5, 0.45, L - 1.2, GELAP, KARET, 0.05);
  for (let i = 0; i < 6; i++) b.addBevelBox(0.35, -0.42, -1.4 - i * 1.35, 0.3, 0.36, 0.9, mul(SK, 0.22 + rnd(i) * 0.12), LOGAM, 0.03);
  for (const z of [-1.3, -L + 1.3]) for (const d of [-0.42, 0.42]) for (const x of [0.52, W - 0.52]) b.at([x, -0.62, z + d], { rz: Math.PI / 2 }, () => b.addLathe(0, 0, [[0.34, -0.07, C.steel], [0.38, -0.05, C.steel], [0.33, 0.05, C.steel], [0.28, 0.06, mul(C.steel, 0.4)], [0, 0.07, mul(C.steel, 0.5)]], 24, METAL));
  // curved roof with ribs and air units
  const arc = (a) => [W / 2 - Math.cos(a) * W / 2, H - 0.42 + Math.sin(a) ** 0.8 * 0.55], N = 14; for (let i = 0; i < N; i++) { const p = arc((i / N) * Math.PI), q = arc(((i + 1) / N) * Math.PI), m = ((i + 0.5) / N) * Math.PI; b.addQuad([...p, 0], [...q, 0], [...q, -L], [...p, -L], [-Math.cos(m), Math.sin(m), 0], mul(SK, 0.85), SKM); }
  for (let k = 0; k < 2; k++) b.addBevelBox(W / 2, H + 0.18, -2.4 - k * 4.4, 1.5, 0.22, 2.2, mul(SK, 0.6), SKM, 0.05);
  // far side: closed wall with windows
  b.addBevelBox(W - 0.04, 0.45, -L / 2, 0.08, 0.9, L, IN, INM, 0.02); b.addBevelBox(W - 0.04, 1.95, -L / 2, 0.08, 0.42, L, IN, INM, 0.02); for (let z = -0.3; z > -L; z -= 1.5) { b.addBevelBox(W - 0.04, 1.3, z, 0.09, 0.9, 0.34, IN, INM, 0.02); b.addBox(W - 0.03, 1.3, z - 0.75, 0.02, 0.9, 1.2, [0.02, 0.03, 0.045], KACA); }
  // platform side: panels between door openings, sliding leaves pushed aside
  const P = 2.55, z0 = depan ? -1.55 : -0.7, doors = []; for (let z = z0 - 0.35; z - PEMBUKAAN > -L + 0.3; z -= P) doors.push(z);
  let prev = 0; for (const z of [...doors, -L]) {
    const len = prev - z; if (len > 0.05) {
      const c = (prev + z) / 2; b.addBevelBox(0.04, 0.42, c, 0.09, 0.84, len, SK, SKM, 0.02); b.addBevelBox(0.04, 1.90, c, 0.09, 0.46, len, SK, SKM, 0.02); b.addBox(-0.008, 0.34, c, 0.006, 0.20, len, col, CAT); b.addBox(-0.008, 0.20, c, 0.006, 0.05, len, JINGGA, CAT); b.addBox(-0.008, 1.86, c, 0.006, 0.12, len, col, CAT);
      const w = Math.max(0.1, len - 0.42); for (const s of [-1, 1]) b.addBevelBox(0.04, 1.26, c + s * (len / 2 - 0.09), 0.09, 0.88, 0.18, SK, SKM, 0.02); b.addBevelBox(0.05, 1.26, c, 0.05, 0.86, w + 0.06, GELAP, KARET, 0.02); b.addBox(0.012, 1.26, c, 0.01, 0.76, w - 0.04, [0.10, 0.14, 0.155], [0.12, 0.25, 0.30, 'polos']);
    }
    if (z === -L) break;
    const c = z - PEMBUKAAN / 2; b.addBevelBox(0.03, 2.0, c, 0.10, 0.26, PEMBUKAAN + 0.1, SK, SKM, 0.02); b.addBox(-0.024, 2.02, c, 0.005, 0.05, 0.5, [1, 0.62, 0.12], [0.3, 0, 1.0]); b.addBox(0.10, 0.012, c, 0.24, 0.02, PEMBUKAAN, [0.7, 0.45, 0.06], PAINT);
    for (const s of [-1, 1]) { const zc = c + s * (PEMBUKAAN / 2 + 0.17); b.addBevelBox(-0.035, 0.97, zc, 0.035, 1.86, 0.48, mul(SK, 1.12), SKM, 0.015); b.addBevelBox(-0.056, 1.22, zc, 0.006, 0.86, 0.32, GELAP, KARET, 0.003); b.addBox(-0.061, 1.22, zc, 0.004, 0.78, 0.25, [0.10, 0.15, 0.18], KACA); b.addBox(-0.056, 0.34, zc, 0.004, 0.2, 0.46, col, CAT); b.addBox(-0.054, 0.97, zc - s * 0.235, 0.012, 1.84, 0.02, GELAP, KARET); }
    prev = z - PEMBUKAAN;
  }
  // interior: floor, light strips, benches, poles, straps
  b.addBox(W / 2, 0.008, -L / 2, W - 0.2, 0.012, L - 0.1, [0.16, 0.18, 0.21], [0.5, 0, 0, 'polos']); b.addBox(W / 2, H - 0.16, -L / 2, W - 0.3, 0.03, L - 0.1, IN, INM);
  for (const x of [0.75, W - 0.75]) b.addBox(x, H - 0.19, -L / 2, 0.16, 0.025, L - 0.5, [1, 0.95, 0.84], [0.3, 0, 1.5]);
  b.addBevelBox(W - 0.32, 0.42, -L / 2, 0.44, 0.10, L - 1.6, col, KAIN, 0.04); b.addBevelBox(W - 0.13, 0.74, -L / 2, 0.08, 0.56, L - 1.6, mul(col, 1.3), KAIN, 0.03); b.addBevelBox(W - 0.3, 0.2, -L / 2, 0.34, 0.34, L - 1.8, mul(SK, 0.5), SKM, 0.03);
  for (let z = -1.2; z > -L + 0.6; z -= 1.28) { b.addTube([[1.25, 0, z], [1.25, H - 0.2, z]], 0.02, [0.75, 0.55, 0.12], METAL, 10); b.addTube([[1.85, H - 0.18, z - 0.3], [1.85, 1.78, z - 0.3]], 0.008, GELAP, KARET, 5); b.at([1.85, 1.70, z - 0.3], {}, () => torus(b, 0, 0, 0, 0.065, 0.012, C.white, PAINT, 16)); }
  if (!depan) { b.addBevelBox(W / 2, 1.1, 0.0, W - 0.1, 2.2, 0.1, SK, SKM, 0.04); return; }
  // cab: rounded front, big dark windscreen, stripe, lamps, coupler, wiper, empty seat behind the glass
  const F = 0.34, sec = (y, k) => Array.from({ length: 25 }, (_, i) => { const u = i / 12 - 1; return [W / 2 + u * (W / 2), y, k * F * (1 - Math.abs(u) ** 2.6)]; }), rows = [[-0.42, 0.72], [0.0, 1], [0.35, 1.05], [0.80, 1.0], [0.86, 0.96], [1.95, 0.46], [2.02, 0.40], [2.46, 0.10]].flatMap(([y, k], r, all) => { const m = all[r + 1], n = r === 4 ? 10 : r === 6 ? 5 : 1; return m ? Array.from({ length: n }, (_, i) => [lerp(y, m[0], i / n), lerp(k, m[1], i / n), r]) : [[y, k, r]]; }).map(([y, k, r]) => [y, sec(y, k), r]);
  for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < 24; i++) { const [y0, A, g] = rows[r], [, B] = rows[r + 1], glass = g === 4 && i > 1 && i < 22, c = glass ? [0.018, 0.028, 0.04] : g === 0 ? GELAP : g === 2 ? col : g === 4 || g === 3 ? GELAP : SK, top = g === 6; let q = [A[i], A[i + 1], B[i + 1], B[i]]; if (top) q = q.map((v) => { const u = (v[0] - W / 2) / (W / 2); return [v[0], Math.min(v[1], H - 0.42 + (1 - u * u) ** 0.42 * 0.55), v[2]]; }); b.addTri(q[0], q[1], q[2], c, glass ? KACA : SKM, [W / 2, y0, -3]); b.addTri(q[0], q[2], q[3], c, glass ? KACA : SKM, [W / 2, y0, -3]); }
  b.addBevelBox(W / 2, 2.12, 0.14, 1.3, 0.22, 0.12, GELAP, KARET, 0.02); for (let i = 0; i < 9; i++) if (i !== 3) b.addBox(W / 2 - 0.44 + i * 0.11, 2.12, 0.205, 0.075, 0.09, 0.006, [1, 0.55, 0.08], [0.3, 0, 1.5]); // destination board
  for (const s of [-1, 1]) { const x = W / 2 + s * 0.86; b.addBevelBox(x, 0.56, 0.24, 0.46, 0.20, 0.12, GELAP, KARET, 0.04); b.at([x - s * 0.06, 0.56, 0.30], { rx: Math.PI / 2 }, () => { b.addLathe(0, 0, [[0.085, 0, C.steel], [0.08, 0.025, C.steel], [0.066, 0.012, [1, 0.95, 0.8], [0.2, 0, 1.8]], [0.04, 0.03, [1, 0.95, 0.8], [0.2, 0, 1.8]], [0, 0.036, [1, 0.95, 0.8]]], 24, METAL); }); b.addBox(x + s * 0.12, 0.56, 0.305, 0.07, 0.09, 0.01, [0.7, 0.03, 0.02], [0.2, 0, 0.5]); }
  b.addTube([[W / 2 + 0.3, 0.88, 0.40], [W / 2 - 0.25, 1.30, 0.33]], 0.018, GELAP, KARET, 6); b.addTube([[W / 2 - 0.42, 0.98, 0.37], [W / 2 - 0.10, 1.62, 0.29]], 0.018, GELAP, KARET, 6);
  b.addBevelBox(W / 2, -0.32, 0.38, 0.34, 0.24, 0.34, mul(C.steel, 0.55), METAL, 0.05); b.addBevelBox(W / 2, -0.32, 0.56, 0.22, 0.14, 0.06, GELAP, LOGAM, 0.03); for (const s of [-1, 1]) b.addTube([[W / 2 + s * 0.3, -0.2, 0.3], [W / 2 + s * 0.36, -0.42, 0.42], [W / 2 + s * 0.24, -0.5, 0.36]], 0.024, GELAP, KARET, 7);
}

/** Drain pump facing +z: motor with fins and fan grille, volute, flanges, base. The rest of the pipework is in the world file. */
export function pompaAir(b) {
  const B = [0.03, 0.17, 0.36], K = [0.62, 0.40, 0.05], M = [0.38, 0.3, 0, 'polos'];
  b.addBevelBox(0, 0.10, -0.12, 0.86, 0.12, 1.5, K, M, 0.03); for (const [x, z] of [[-0.36, 0.52], [0.36, 0.52], [-0.36, -0.78], [0.36, -0.78]]) b.addCylinder(x, 0.17, z, 0.03, 0.04, 'y', C.steel, METAL, 6);
  b.at([0, 0.56, 0], { rx: Math.PI / 2 }, () => { b.addLathe(0, 0, [[0.27, -0.42, B], [0.285, -0.38, B], [0.285, 0.36, B], [0.30, 0.38, B], [0.30, 0.56, B], [0.27, 0.585, B], [0.235, 0.585, mul(B, 0.6)], [0.225, 0.50, GELAP], [0, 0.50, GELAP]], 40, M); for (let i = 0; i < 26; i++) b.at([0, 0, 0], { ry: (i / 26) * TAU }, () => b.addBevelBox(0.305, -0.02, 0, 0.05, 0.66, 0.014, mul(B, 1.15), M, 0.004)); });
  for (const r of [0.07, 0.13, 0.19]) torus(b, 0, 0.56, 0.575, r, 0.007, C.steel, METAL, 30); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4; b.addTube([[Math.cos(a) * 0.23, 0.56 + Math.sin(a) * 0.23, 0.58], [-Math.cos(a) * 0.23, 0.56 - Math.sin(a) * 0.23, 0.58]], 0.006, C.steel, METAL, 5); }
  for (const z of [-0.3, 0.3]) b.addBevelBox(0, 0.24, z, 0.44, 0.18, 0.12, mul(B, 0.8), M, 0.03);
  b.addBevelBox(0.30, 0.72, -0.05, 0.16, 0.20, 0.28, mul(B, 1.2), M, 0.03); b.addTube([[0.36, 0.76, -0.05], [0.46, 0.60, -0.02], [0.44, 0.2, -0.1], [0.40, 0.06, -0.5]], 0.018, GELAP, KARET, 8);
  // volute and flanges
  b.at([0, 0.56, -0.62], { rx: Math.PI / 2 }, () => b.addLathe(0, 0, [[0.18, -0.18, K], [0.36, -0.12, K], [0.40, 0, K], [0.36, 0.12, K], [0.16, 0.18, K]], 36, M)); b.addTube([[0.30, 0.56, -0.62], [0.33, 0.85, -0.62], [0.33, 1.02, -0.62]], [0.15, 0.13, 0.12], K, M, 20);
  b.addLathe(0.33, -0.62, [[0.12, 1.0, K], [0.20, 1.0, K], [0.20, 1.05, K], [0.12, 1.05, K]], 24, M); for (let i = 0; i < 6; i++) b.addCylinder(0.33 + Math.cos(i * 1.047) * 0.165, 1.06, -0.62 + Math.sin(i * 1.047) * 0.165, 0.018, 0.05, 'y', C.steel, METAL, 6);
}
export function kipasPompa(b) { for (let i = 0; i < 6; i++) b.at([0, 0, 0], { rz: (i / 6) * TAU }, () => b.addQuad([0.03, -0.045, 0.0], [0.21, -0.055, 0.0], [0.21, 0.045, 0.03], [0.03, 0.035, 0.03], [0, -0.4, 0.9], i ? [0.55, 0.57, 0.6] : [0.9, 0.35, 0.05], PAINT)); disc(b, 0, 0, 0.01, 0.045, C.steel, METAL, 16); }

export const BARANG = {
  koper: (b) => { const K = [0.62, 0.10, 0.06]; b.addBevelBox(0, 0.33, 0, 0.42, 0.56, 0.24, K, PAINT, 0.07); for (const x of [-0.13, 0, 0.13]) b.addBevelBox(x, 0.33, 0.122, 0.035, 0.48, 0.014, mul(K, 1.25), PAINT, 0.006); for (const s of [-1, 1]) { b.addSphere(s * 0.15, 0.035, 0, 0.035, 0.035, 0.03, C.rubber, KARET, 10, 8); b.addTube([[s * 0.09, 0.6, -0.08], [s * 0.09, 0.92, -0.08]], 0.009, C.steel, METAL, 7); } b.addBevelBox(0, 0.93, -0.08, 0.22, 0.03, 0.035, C.rubber, KARET, 0.01); b.addBox(0.12, 0.5, 0.135, 0.08, 0.10, 0.004, [0.85, 0.75, 0.3], PAINT); },
  payung: (b) => { const n = 8, Y = [0.80, 0.50, 0.05]; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, q = ((i + 1) / n) * TAU, m = (a + q) / 2, p = (t, r, y) => [Math.cos(t) * r, y, Math.sin(t) * r], c = i % 2 ? Y : C.white; b.addTri(p(a, 0.28, 0.23), p(q, 0.28, 0.23), [0, 0.32, 0], c, KAIN, [0, 0, 0]); b.addTri(p(a, 0.28, 0.23), p(a, 0.5, 0.05), p(m, 0.45, 0.08), c, KAIN, [0, -0.2, 0]); b.addTri(p(a, 0.28, 0.23), p(m, 0.45, 0.08), p(q, 0.28, 0.23), c, KAIN, [0, -0.2, 0]); b.addTri(p(q, 0.28, 0.23), p(m, 0.45, 0.08), p(q, 0.5, 0.05), c, KAIN, [0, -0.2, 0]); b.addTube([[0, 0.31, 0], p(a, 0.28, 0.22), p(a, 0.5, 0.045)], 0.005, C.steel, METAL, 5); } b.addTube([[0, 0.40, 0], [0, -0.30, 0], [0.02, -0.38, 0], [0.07, -0.38, 0], [0.08, -0.33, 0]], 0.011, [0.25, 0.13, 0.06], W_, 7); },
  gelas: (b) => b.addLathe(0, 0, [[0.036, 0, C.white], [0.05, 0.13, C.white], [0.054, 0.13, [0.12, 0.07, 0.04]], [0.05, 0.155, [0.12, 0.07, 0.04]], [0, 0.156, [0.12, 0.07, 0.04]]], 20, PAINT),
  bola: (b) => b.addGlobe(0, 0.13, 0, 0.13, (la, lo) => ({ col: Math.floor((lo + 180) / 60) % 2 ? [0.75, 0.07, 0.04] : C.white }), 48, 20, PAINT),
};
const W_ = [0.7, 0, 0, 'polos'];
