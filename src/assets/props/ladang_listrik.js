// Shapes for ladang_pagar: the 8 m electric fence (posts in 4 bendable pieces), cables, transformer, switch panel, warning lamps.
import { mix, mul, rnd, strut } from './parts.js';

export const RUAS = 2, TIANG2_X = [-8, -4.8, -1.6, 1.6, 4.8, 8], KABEL_Y = [0.55, 1.45, 2.45, 3.45, 4.45, 5.45, 6.45, 7.45]; // cable heights, two per post piece
const BAJA = [0.30, 0.34, 0.39], GELAP = [0.11, 0.125, 0.15], KUNING = [0.85, 0.50, 0.03], HITAM = [0.03, 0.03, 0.035], KERAMIK = [0.40, 0.13, 0.07], BETON = [0.34, 0.33, 0.32];
const LM = [0.38, 0.45, 0, 'logam'], CAT = [0.45, 0.1, 0, 'polos'], PI = Math.PI;
const PETIR = [[0.10, 0.50], [-0.26, -0.06], [-0.03, -0.06], [-0.12, -0.52], [0.26, 0.10], [0.03, 0.10], [0.20, 0.50]];
/** Lightning bolt, facing +z. */
export function petir(b, x, y, z, s, col = HITAM, mat = CAT) { const P = PETIR.map(([a, c]) => [x + a * s, y + c * s, z]), t = (i, j, k) => b.addTri(P[i], P[j], P[k], col, mat, [x, y, z - 1]); t(0, 1, 5); t(0, 5, 6); t(1, 2, 5); t(2, 3, 4); t(2, 4, 5); }
const segitiga = (b, y, z, s, col) => b.addTri([-s, y - s * 0.6, z], [s, y - s * 0.6, z], [0, y + s * 1.1, z], col, CAT, [0, y, z - 1]);

/** Post piece n (0 = bottom .. 3 = top): H-beam 2 m tall from the origin, with ceramic insulators at the cable heights. */
export const ruasTiang = (n) => (b) => {
  b.addBevelBox(0, 1, 0, 0.07, 2.02, 0.26, BAJA, LM, 0.01); for (const s of [-1, 1]) b.addBevelBox(0, 1, s * 0.14, 0.34, 2.02, 0.05, mul(BAJA, 0.9 + n * 0.05), LM, 0.012);
  for (const y of [0.08, 1.92]) { b.addBevelBox(0, y, 0, 0.42, 0.09, 0.40, GELAP, LM, 0.012); for (const x of [-0.14, 0.14]) b.addSphere(x, y, 0.21, 0.025, 0.025, 0.018, mul(BAJA, 1.5), LM, 8, 5); }
  for (const Y of KABEL_Y) if (Math.floor(Y / RUAS) === n) b.at([0, Y - n * RUAS, 0.165], { rx: PI / 2 }, () => b.addLathe(0, 0, [[0.05, 0, GELAP], [0.05, 0.03, GELAP], [0.095, 0.035, KERAMIK], [0.10, 0.055, KERAMIK], [0.05, 0.07, KERAMIK], [0.095, 0.085, KERAMIK], [0.10, 0.105, KERAMIK], [0.05, 0.12, KERAMIK], [0.085, 0.135, KERAMIK], [0.09, 0.155, KERAMIK], [0.04, 0.17, KERAMIK], [0.04, 0.215, BAJA], [0, 0.22, BAJA]], 18, [0.18, 0, 0, 'polos']));
  if (n === 0) { b.addBevelBox(0, 0.14, 0, 0.95, 0.34, 0.95, BETON, [0.9, 0, 0, 'beton'], 0.06); for (let i = 0; i < 8; i++) b.addBox(0, 0.62 + i * 0.13, 0.168, 0.30, 0.066, 0.004, i % 2 ? HITAM : KUNING, CAT); }
  if (n === 3) { b.addBevelBox(0, 2.02, 0, 0.44, 0.08, 0.44, GELAP, LM, 0.015); b.addLathe(0, 0, [[0.15, 2.06, GELAP], [0.15, 2.12, GELAP], [0.09, 2.13, GELAP]], 18, LM); }
};
/** Warning lamp on a post cap: glass dome in a cage. */
export const suar = (b) => { b.addLathe(0, 0, [[0.115, 0, [1, 0.34, 0.03]], [0.12, 0.13, [1, 0.40, 0.05]], [0.08, 0.21, [1, 0.45, 0.08]], [0, 0.235, [1, 0.45, 0.08]]], 18, [0.2, 0, 0.35, 'polos']); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + 0.4, c = Math.cos(a) * 0.14, s = Math.sin(a) * 0.14; b.addTube([[c, 0, s], [c, 0.16, s], [c * 0.4, 0.27, s * 0.4]], 0.010, GELAP, LM, 6); } };
/** Taut cable, length 1 along +z from the origin, twisted strands. */
export const kabel = (b) => { b.addCylinder(0, 0, 0.5, 0.026, 1, 'z', [0.42, 0.40, 0.36], [0.35, 0.6, 0], 8); };
/** Yellow warning plate with a bolt, hangs on the cables. */
export const rambu = (b) => { b.addBevelBox(0, 0, 0, 0.98, 0.92, 0.03, KUNING, CAT, 0.012); b.addBox(0, 0, -0.018, 0.94, 0.88, 0.008, GELAP, LM); segitiga(b, -0.02, 0.017, 0.40, HITAM); segitiga(b, -0.015, 0.020, 0.325, KUNING); petir(b, 0, 0.0, 0.023, 0.44); for (const x of [-1, 1]) for (const y of [-1, 1]) b.addSphere(x * 0.42, y * 0.39, 0.02, 0.022, 0.022, 0.012, GELAP, LM, 8, 5); };

/** Transformer: ribbed tank, three bushings on top, conservator drum, bolt sign. About 1.9 wide, 2.5 tall. */
export function trafo(b) {
  const H = [0.16, 0.29, 0.26]; b.addBevelBox(0, 0.10, 0, 2.2, 0.22, 1.5, BETON, [0.9, 0, 0, 'beton'], 0.05); b.addBevelBox(0, 0.90, 0, 1.35, 1.35, 0.85, H, LM, 0.05); b.addBevelBox(0, 1.60, 0, 1.50, 0.08, 1.0, mul(H, 0.7), LM, 0.02);
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) b.addBevelBox(-0.60 + i * 0.15, 0.88, s * 0.53, 0.045, 1.10, 0.24, mul(H, 0.85 + (i % 2) * 0.1), LM, 0.012);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.addBevelBox(s * 0.77, 0.88, -0.3 + i * 0.2, 0.22, 1.10, 0.05, mul(H, 0.9), LM, 0.012);
  for (let i = -1; i <= 1; i++) { b.addLathe(i * 0.42, 0.12, [[0.12, 1.64, GELAP], ...Array.from({ length: 12 }, (_, k) => [k % 2 ? 0.075 : 0.135 - k * 0.004, 1.68 + k * 0.045, KERAMIK]), [0.05, 2.23, KERAMIK], [0.05, 2.30, BAJA], [0.075, 2.33, [0.70, 0.40, 0.14]], [0.06, 2.41, [0.70, 0.40, 0.14]], [0, 2.43, [0.70, 0.40, 0.14]]], 20, [0.2, 0, 0, 'polos']); }
  b.addCylinder(0, 1.90, -0.36, 0.17, 1.2, 'x', H, LM, 22); b.addBevelBox(0, 0.98, 0.66, 0.66, 0.62, 0.03, KUNING, CAT, 0.012); petir(b, 0, 0.98, 0.68, 0.46);
}
export const UJUNG_TRAFO = [[-0.42, 2.42, 0.12], [0, 2.42, 0.12], [0.42, 2.42, 0.12]];
/** Switch panel, 1.55 tall, front +z. The lever is separate: hinge at TUAS. */
export const TUAS = [0.44, 1.02, 0.10];
export function panelSaklar(b) {
  for (const x of [-0.24, 0.24]) b.addBevelBox(x, 0.34, 0, 0.07, 0.70, 0.07, GELAP, LM, 0.01); b.addBevelBox(0, 0.04, 0, 0.80, 0.08, 0.5, BETON, [0.9, 0, 0, 'beton'], 0.02);
  b.addBevelBox(0, 1.10, 0, 0.72, 0.90, 0.26, [0.36, 0.38, 0.40], LM, 0.03); b.addBevelBox(0, 1.60, 0.03, 0.82, 0.06, 0.40, GELAP, LM, 0.015); b.addBevelBox(0, 1.10, 0.135, 0.62, 0.80, 0.02, [0.44, 0.46, 0.48], LM, 0.01);
  b.addBevelBox(-0.02, 0.93, 0.15, 0.40, 0.38, 0.012, KUNING, CAT, 0.006); petir(b, -0.02, 0.93, 0.160, 0.32);
  for (const [x, c] of [[-0.18, 0], [0, 1], [0.18, 2]]) b.at([x, 1.33, 0.145], { rx: PI / 2 }, () => b.addLathe(0, 0, [[0.055, 0, GELAP], [0.055, 0.022, GELAP], [0.043, 0.026, GELAP]], 18, LM));
  b.addBevelBox(0.44, 1.02, 0.02, 0.16, 0.34, 0.16, GELAP, LM, 0.02); b.addTube([[-0.2, 0.68, 0], [-0.2, 0.3, 0.02], [-0.24, 0.08, 0.10], [-0.5, 0.05, 0.05], [-1.2, 0.05, -0.4]], 0.035, HITAM, [0.6, 0, 0, 'polos'], 10);
}
export const LAMPU_PANEL = [[-0.18, 1.33, 0.175], [0, 1.33, 0.175], [0.18, 1.33, 0.175]];
export const tuas = (b) => { b.addCylinder(0, 0, 0, 0.055, 0.20, 'x', BAJA, LM, 18); strut(b, [0.03, 0, 0], [0.03, 0.40, 0], 0.024, mul(BAJA, 1.3), LM, 10); b.addLathe(0.03, 0, [[0.03, 0.38, [0.70, 0.03, 0.02]], [0.052, 0.41, [0.75, 0.035, 0.02]], [0.050, 0.55, [0.75, 0.035, 0.02]], [0.03, 0.59, [0.75, 0.035, 0.02]], [0, 0.60, [0.75, 0.035, 0.02]]], 18, [0.25, 0, 0, 'polos']); };
/** A snapped cable end that curls: root at the origin, falls towards -y and +x. */
export const kabelPutus = (L, k) => (b) => { const P = [], n = 16; let p = [0, 0, 0], a = -0.25 - k * 0.2; for (let i = 0; i <= n; i++) { P.push(p); a -= (i < 9 ? 0.15 : 0.42 + 0.05 * k) * (1 - 0.15 * k); p = [p[0] + Math.cos(a) * L / n, p[1] + Math.sin(a) * L / n, p[2] + 0.02 * i * (k % 2 ? 1 : -0.6) * L / n * 2]; } b.addTube(P, 0.026, [0.42, 0.40, 0.36], [0.35, 0.6, 0, 'polos'], 8); for (let j = 0; j < 5; j++) { const c = j * 1.26; b.addTube([p, [p[0] + Math.cos(c) * 0.05, p[1] + Math.sin(c) * 0.05, p[2] + 0.03], [p[0] + Math.cos(c) * 0.13, p[1] + Math.sin(c) * 0.11, p[2] + 0.05]], [0.010, 0.008, 0.003], [0.70, 0.40, 0.14], [0.3, 0.6, 0, 'polos'], 5); } };
/** Jagged spark line through points (world space): list of [a, b] pieces. New shape every `langkah` tick. */
export function bunga(a, c, tick, n = 7, liar = 0.16) { const d = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]), P = Array.from({ length: n + 1 }, (_, i) => a.map((v, j) => v + (c[j] - v) * (i / n) + (i && i < n ? (rnd(i + tick * 13.7, j + 3) - 0.5) * liar * d * 2 : 0))); return P.slice(1).map((q, i) => [P[i], q]); }
