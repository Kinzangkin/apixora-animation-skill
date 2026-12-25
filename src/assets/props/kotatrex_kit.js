// Toy-like army for the T-Rex city, invented design without any insignia: tank (hull, turret, barrel) and round rescue helicopter (body, rotors). True scale in metres, front = +z, y = 0 on the ground.
import { mat4 } from '../../engine/math.js';
import { C, METAL, mul, rnd, strut } from './parts.js';
import { xform } from './life.js';

const CAT = [0.45, 0.12, 0], HIJAU = [0.20, 0.33, 0.20], TUA = [0.10, 0.17, 0.11], KRIM = [0.72, 0.66, 0.48], KARET = [0.85, 0.1, 0], LAMPU = [1, 0.90, 0.66];

/** Rounded slab lofted along z: rows of [z, halfWidth, yBottom, yTop]. */
function badan(b, rows, col, mat = CAT, e = 0.35, n = 28) {
  const pw = (v) => Math.sign(v) * Math.abs(v) ** e, P = (k, i) => { const [z, w, y0, y1] = rows[k], a = ((i + 0.5) / n) * 6.28319; return [w * pw(Math.cos(a)), (y0 + y1) / 2 + ((y1 - y0) / 2) * pw(Math.sin(a)), z]; };
  const sub = (a, c) => a.map((v, i) => v - c[i]);
  for (let k = 0; k < rows.length - 1; k++) for (let i = 0; i < n; i++) {
    const q = [P(k, i), P(k, i + 1), P(k + 1, i + 1), P(k + 1, i)], u = sub(q[2], q[0]), v = sub(q[3], q[1]); let m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...m) || 1; m = m.map((x) => x / l);
    const c = [0, (rows[k][2] + rows[k][3]) / 2, (rows[k][0] + rows[k + 1][0]) / 2]; if (m[0] * (q[0][0] - c[0]) + m[1] * (q[0][1] - c[1]) + m[2] * (q[0][2] - c[2]) < 0) m = m.map((x) => -x);
    b.addQuad(...q, m, col, mat);
  }
  for (const [k, d] of [[0, -1], [rows.length - 1, 1]]) { const c = [0, (rows[k][2] + rows[k][3]) / 2, rows[k][0]]; for (let i = 0; i < n; i++) b.addTri(P(k, i), P(k, i + 1), c, col, mat, [0, c[1], c[2] - d]); }
}

function rantai(b, x) { // chunky track around seven wheels
  const L = 2.45, r = 0.52, n = 46, per = 4 * L + 2 * Math.PI * r, titik = (u) => { let d = (((u % 1) + 1) % 1) * per; if (d < 2 * L) return [-L + d, 2 * r, 0]; d -= 2 * L; if (d < Math.PI * r) { const a = d / r; return [L + Math.sin(a) * r, r + Math.cos(a) * r, a]; } d -= Math.PI * r; if (d < 2 * L) return [L - d, 0, Math.PI]; d -= 2 * L; const a = Math.PI + d / r; return [-L + Math.sin(a) * r, r + Math.cos(a) * r, a]; };
  for (let i = 0; i < n; i++) { const [z, y, a] = titik(i / n); b.at([x, y + 0.05, z], { rx: a }, () => { b.addBox(0, -0.03, 0, 0.62, 0.09, per / n * 0.90, [0.05, 0.055, 0.06], KARET); b.addBox(0, 0.025, 0, 0.5, 0.05, 0.09, [0.12, 0.125, 0.13], KARET); }); }
  for (let i = 0; i < 6; i++) { const z = -2.35 + i * 0.94; for (const s of [-1, 1]) b.at([x + s * 0.16, 0.56, z], { rz: -s * Math.PI / 2 }, () => b.addLathe(0, 0, [[0.42, -0.1, [0.05, 0.05, 0.06]], [0.42, 0.08, [0.05, 0.05, 0.06]], [0.33, 0.10, KRIM], [0.28, 0.04, mul(HIJAU, 0.9)], [0.12, 0.05, mul(HIJAU, 0.9)], [0.10, 0.13, KRIM], [0, 0.14, KRIM]], 22, CAT)); }
}

export const TANK = { menara: [0, 1.62, -0.25], laras: [0, 0.42, 1.05], ujung: 2.75, tinggi: 2.75 };
export const MILITER_MESHES = {
  kt_badan(b) {
    for (const s of [-1, 1]) { rantai(b, s * 1.28); badan(b, [[-3.05, 0.38, 1.05, 1.22], [-2.7, 0.40, 1.10, 1.34], [2.6, 0.40, 1.10, 1.34], [3.05, 0.36, 0.98, 1.20]].map((r) => r), HIJAU); }
    badan(b, [[-2.95, 0.95, 0.62, 1.25], [-2.6, 1.02, 0.42, 1.50], [1.6, 1.02, 0.40, 1.52], [2.6, 1.0, 0.45, 1.22], [3.05, 0.9, 0.62, 0.98]], HIJAU);
    for (const s of [-1, 1]) {
      b.addBevelBox(s * 1.28, 1.24, 0, 0.74, 0.12, 5.9, HIJAU, CAT, 0.05); b.addBevelBox(s * 1.62, 0.96, 0, 0.07, 0.44, 5.2, mul(HIJAU, 0.85), CAT, 0.03);
      for (let i = 0; i < 4; i++) b.addSphere(s * 1.66, 0.96, -2 + i * 1.33, 0.05, 0.05, 0.05, KRIM, METAL, 8, 6);
      b.at([s * 1.24, 1.42, 2.62], {}, () => { b.addSphere(0, 0, 0, 0.21, 0.21, 0.24, TUA, CAT, 18, 12); b.addSphere(0, 0, 0.12, 0.165, 0.165, 0.15, LAMPU, [0.1, 0, 1.9], 18, 12); });
      b.addBevelBox(s * 1.24, 1.42, -2.9, 0.34, 0.16, 0.1, [0.9, 0.05, 0.03], [0.2, 0, 1.2], 0.03); b.addBevelBox(s * 1.28, 1.42, -1.6, 0.5, 0.26, 1.0, KRIM, CAT, 0.06);
    }
    for (let i = 0; i < 5; i++) b.addBevelBox(0, 1.54, -1.4 - i * 0.24, 1.4, 0.06, 0.12, TUA, CAT, 0.02);
    for (let i = 0; i < 3; i++) b.addTube([[-0.55 + i * 0.02, 0.78, 3.02], [0, 0.55, 3.14], [0.55, 0.78, 3.02]], 0.04, KRIM, METAL, 8);
  },
  kt_menara(b) {
    b.addLathe(0, 0, [[1.02, -0.12, TUA], [1.04, 0.0, TUA], [1.18, 0.08, HIJAU], [1.22, 0.34, HIJAU], [1.08, 0.66, HIJAU], [0.78, 0.84, HIJAU], [0, 0.90, HIJAU]], 40, CAT);
    b.addSphere(0, 0.42, 0.98, 0.42, 0.36, 0.34, mul(HIJAU, 0.85), CAT, 22, 14); b.addBevelBox(0, 0.36, -1.24, 1.5, 0.46, 0.6, KRIM, CAT, 0.10);
    b.addLathe(0.42, -0.18, [[0.36, 0.80, TUA], [0.37, 0.98, TUA], [0.30, 1.05, HIJAU], [0, 1.09, HIJAU]], 24, CAT); b.addBevelBox(-0.45, 0.94, 0.05, 0.34, 0.26, 0.28, TUA, CAT, 0.05); b.addBox(-0.45, 0.96, 0.195, 0.24, 0.13, 0.01, [0.4, 0.85, 1], [0.1, 0, 0.9]);
    strut(b, [-0.8, 0.7, -0.6], [-0.95, 2.3, -0.75], 0.018, C.iron); b.addSphere(-0.95, 2.32, -0.75, 0.05, 0.05, 0.05, [1, 0.2, 0.08], [0.2, 0, 1.8], 8, 6);
  },
  kt_laras(b) { b.at([0, 0, 0], { rx: Math.PI / 2 }, () => b.addLathe(0, 0, [[0.24, -0.2, TUA], [0.24, 0.45, TUA], [0.17, 0.52, HIJAU], [0.16, 2.05, HIJAU], [0.27, 2.12, TUA], [0.29, 2.62, TUA], [0.25, 2.72, TUA], [0.15, 2.73, [0.01, 0.01, 0.01]], [0.13, 2.2, [0.01, 0.01, 0.01]]], 26, CAT)); },
  kt_peluru(b) { b.at([0, 0, 0], { rx: Math.PI / 2 }, () => b.addLathe(0, 0, [[0, -0.24, KRIM], [0.13, -0.24, [0.7, 0.35, 0.05]], [0.13, 0.05, [0.95, 0.55, 0.10]], [0.10, 0.20, [0.95, 0.55, 0.10]], [0, 0.32, [1, 0.8, 0.4]]], 16, [0.3, 0.4, 0.7])); },

  kh_badan(b) {
    const B = [0.13, 0.30, 0.42], P = [0.95, 0.56, 0.10];
    badan(b, [[-1.9, 0.35, 0.5, 1.4], [-1.5, 0.85, 0.12, 1.85], [-0.6, 1.12, -0.12, 2.05], [0.5, 1.12, -0.16, 2.0], [1.2, 0.98, -0.10, 1.72], [1.75, 0.66, 0.06, 1.2], [2.0, 0.3, 0.3, 0.85]], B, CAT, 0.62, 32);
    b.addSphere(0, 1.02, 0.95, 0.98, 0.80, 0.98, [0.10, 0.30, 0.42], [0.08, 0.35, 0.10], 28, 18); // bubble canopy
    for (const s of [-1, 1]) b.addTube([[s * 0.03, 1.84, 0.9], [s * 0.05, 1.62, 1.55], [s * 0.05, 1.1, 1.95]], 0.035, P, CAT, 6);
    b.addTube([[0, 1.15, -1.5], [0, 1.3, -3.0], [0, 1.55, -5.0]], [0.50, 0.26, 0.15], B, CAT, 18); b.addBevelBox(0, 1.98, -5.0, 0.12, 1.2, 0.62, P, CAT, 0.05); b.addBevelBox(0, 1.42, -4.4, 1.7, 0.09, 0.42, P, CAT, 0.03);
    b.addBevelBox(0, 2.12, -0.3, 0.95, 0.42, 1.7, B, CAT, 0.15); b.addCylinder(0, 2.5, -0.1, 0.10, 0.55, 'y', C.steel, METAL, 12); b.addBox(0, 0.58, -0.1, 2.27, 0.16, 1.7, P, CAT);
    for (const s of [-1, 1]) { b.addTube([[s * 0.95, -0.62, -1.5], [s * 0.95, -0.62, 1.3], [s * 0.95, -0.45, 1.75]], 0.07, C.iron, METAL, 10); for (const z of [-0.8, 0.8]) strut(b, [s * 0.95, -0.6, z], [s * 0.6, 0.05, z], 0.05, C.iron); b.addSphere(s * 1.14, 1.0, -0.7, 0.05, 0.28, 0.28, LAMPU, [0.2, 0, 0.7], 14, 10); }
    b.addSphere(0, -0.22, 1.2, 0.26, 0.24, 0.26, TUA, CAT, 16, 12); b.addSphere(0, -0.28, 1.34, 0.19, 0.17, 0.17, LAMPU, [0.1, 0, 2.6], 16, 12); b.addSphere(0, 2.62, -5.0, 0.09, 0.09, 0.09, [1, 0.12, 0.05], [0.2, 0, 2.4], 8, 6);
  },
  kh_rotor(b) { b.addCylinder(0, 0, 0, 0.18, 0.16, 'y', C.iron, METAL, 14); for (let i = 0; i < 4; i++) b.at([0, 0.03, 0], { ry: i * Math.PI / 2 }, () => { b.addBevelBox(1.95, 0, 0, 3.7, 0.035, 0.26, [0.10, 0.11, 0.13], CAT, 0.012); b.addBox(3.55, 0.004, 0, 0.45, 0.04, 0.262, [0.95, 0.56, 0.10], CAT); }); },
  kh_ekor(b) { for (let i = 0; i < 3; i++) b.at([0, 0, 0], { rx: i * 2.0944 }, () => b.addBevelBox(0, 0.34, 0, 0.03, 0.66, 0.12, [0.75, 0.72, 0.62], CAT, 0.01)); },
  kh_kabur(b) { b.addLathe(0, 0, [[0.3, 0, [0.30, 0.36, 0.44], [1, 0, 0.20]], [2.6, 0.01, [0.30, 0.36, 0.44], [1, 0, 0.3]], [3.75, 0.0, [0.30, 0.36, 0.44], [1, 0, 0.3]]], 40, [1, 0, 0.3]); },
  kh_sorot(b) { b.addLightCone(1, 0.012, 0.105, [0.80, 0.90, 1.0], 0.55, 1, 30, 14); },
  kt_awan(b) { for (let i = 0; i < 9; i++) { const a = i * 2.4, r = i ? 0.52 : 0; b.addSphere(Math.cos(a) * r, (rnd(i, 2) - 0.4) * 0.6, Math.sin(a) * r, 0.42 + rnd(i) * 0.22, 0.40 + rnd(i, 1) * 0.2, 0.42 + rnd(i) * 0.2, [0.86, 0.84, 0.80], [1, 0, 0.10], 14, 10); } },
  kt_helm(b) { b.addLathe(0, 0, [[0.17, 0, TUA], [0.18, 0.03, HIJAU], [0.15, 0.10, HIJAU], [0.10, 0.17, HIJAU], [0, 0.20, HIJAU]], 20, CAT); },
};

/** Turret angle and barrel pitch that point at a world position. base = hull matrix without tilt: x, z, ry. */
export function bidik([x, y, z], ry, sasar) {
  const m = xform([x, y, z], { ry }), o = mat4.multiply(m, xform([TANK.menara[0], TANK.menara[1] + TANK.laras[1], TANK.menara[2]])), d = [sasar[0] - o[12], sasar[1] - o[13], sasar[2] - o[14]];
  return { putar: Math.atan2(d[0], d[2]) - ry, naik: Math.min(0.62, Math.max(-0.12, Math.atan2(d[1], Math.hypot(d[0], d[2])))) };
}
const kali = (...m) => m.reduce((a, c) => mat4.multiply(a, c));
/** base = matrix of the hull. mundur = 0..1 recoil. Returns the muzzle position. */
export function drawTank({ draw, mesh }, base, { putar = 0, naik = 0, mundur = 0 } = {}, opt) {
  const T = kali(base, xform(TANK.menara, { ry: putar })), L = kali(T, xform(TANK.laras, { rx: -naik })), l = kali(L, xform([0, 0, -0.55 * mundur]));
  draw(mesh.kt_badan, base, opt); draw(mesh.kt_menara, T, opt); draw(mesh.kt_laras, l, opt);
  const u = kali(L, xform([0, 0, TANK.ujung])); return [u[12], u[13], u[14]];
}
/** base = matrix of the helicopter (origin = middle of the belly). laju = rotor speed factor. */
export function drawHeli({ draw, mesh, shadow }, base, t, laju = 1) {
  draw(mesh.kh_badan, base); draw(mesh.kh_rotor, kali(base, xform([0, 2.78, -0.1], { ry: t * 23 * laju }))); draw(mesh.kh_ekor, kali(base, xform([0.12, 1.75, -5.0], { rx: t * 31 * laju })));
  if (!shadow && laju > 0.3) draw(mesh.kh_kabur, kali(base, xform([0, 2.80, -0.1])), { glow: 1.6 });
}
/** Matrix that stretches a unit cone along +x from a to b. */
export function arah(a, c, lebar = 1) { const d = c.map((v, i) => v - a[i]), L = Math.hypot(...d); return xform(a, { rz: Math.asin(d[1] / L), ry: Math.atan2(-d[2], d[0]), s: [L, L * lebar, L * lebar] }); }
