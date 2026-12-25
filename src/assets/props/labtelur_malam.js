// Lab Telur, back room at night: exactly 40 eggs on racks and straw round one hen, plus cheap shells and heads for the far ones.
import { mul, mix, rnd, strut } from './parts.js';
import { serak, KAYU, KAYU2, JERAMI, GELAP } from './labtelur_kit.js';
import { bibir, titikKulit } from './telur_bentuk.js';
const WD = [0.82, 0, 0, 'kayu'], TAU = Math.PI * 2, F = 0.06;
export const INDUK = [0, F + 0.42, 1.0]; // where the hen stands (crate top)
export const RAK_Y = [1.18, 1.86, 2.54], RAK_Z = [-2.15, -2.42, -2.69];
/** 40 slots: 12 near ones with full hatchlings, 28 cheap ones. ry = facing the hen. */
export const SLOT = (() => {
  const L = [], add = (x, y, z, penuh, s) => L.push({ x, y, z, s, penuh, ry: Math.atan2(INDUK[0] - x, INDUK[2] - z), i: L.length });
  for (const [deg, r] of [[80, 0.92], [-77, 0.95], [118, 0.96], [-115, 0.98], [152, 1.05], [-149, 1.08], [-80, 1.78], [126, 1.62], [-125, 1.64], [160, 1.72], [-159, 1.74], [86, 1.74]]) { const a = deg * Math.PI / 180; add(INDUK[0] + Math.sin(a) * r, F, INDUK[2] + Math.cos(a) * r, true, 0.94 + rnd(L.length, 2) * 0.12); }
  for (let i = 0; i < 7; i++) add(-1.74 + i * 0.58, F + 0.50, -1.72 + (i % 2) * 0.05, false, 0.92 + rnd(i, 5) * 0.12);
  for (let k = 0; k < 3; k++) for (let i = 0; i < 7; i++) add(-1.74 + i * 0.58, RAK_Y[k] + 0.07, RAK_Z[k], false, 0.90 + rnd(i, k + 7) * 0.12);
  return L;
})();

/** Delay of every egg in the hatching wave: starts at the back left, rolls forward to the hen. */
export const TUNDA = SLOT.map((s, i) => 0.55 * Math.min(1, Math.max(0, (3.0 - s.z * 0.6 + s.x * 0.25 - 2.0) / 3.2)) + 0.12 * rnd(i, 11));
const URUT = [...TUNDA].sort((a, b) => a - b), D0 = URUT[0], D1 = URUT[39];
/** Progress 0..1 of egg i for the shared control menetas 0..1. */
export const maju = (i, m) => Math.max(0, Math.min(1, (m - (1 - (TUNDA[i] - D0) / (D1 - D0)) * 0.55) / 0.45));

export function gudang(b) {
  const dalam = [0.30, 0.17, 0.10], X = 3.0, Z = -3.2, H = 3.9;
  for (let i = 0; i < 22; i++) { const w = X * 2 / 22; b.addBevelBox(-X + (i + 0.5) * w, H / 2, Z, w - 0.012, H, 0.08, mul(dalam, 0.7 + rnd(i, 3) * 0.5), WD, 0.01); if (i % 5 === 2) b.addBox(-X + (i + 1) * w, 1.9, Z + 0.02, 0.012, 2.6, 0.05, [0.24, 0.40, 0.75], [0.3, 0, 0.6]); }
  for (const s of [-1, 1]) for (let k = 0; k < 36; k++) { b.addBevelBox(s * X, H / 2, Z + (k + 0.5) * 0.3, 0.08, H, 0.288, mul(dalam, 0.65 + rnd(k, s + 5) * 0.5), WD, 0.01); if (k % 6 === 3) b.addBox(s * (X - 0.02), 1.8, Z + (k + 1) * 0.3, 0.05, 2.4, 0.012, [0.24, 0.40, 0.75], [0.3, 0, 0.6]); }
  for (let k = 0; k < 16; k++) b.addBevelBox(0, H, Z + (k + 0.5) * 0.68, X * 2, 0.08, 0.66, mul(KAYU, 0.4 + rnd(k, 2) * 0.25), WD, 0.01); for (const z of [-2.6, -0.4, 1.8, 4]) b.addBevelBox(0, H - 0.18, z, X * 2, 0.24, 0.2, mul(KAYU, 0.7), WD, 0.03);
  RAK_Y.forEach((y, k) => { b.addBevelBox(0, y, RAK_Z[k], 4.2, 0.06, 0.56, mul(KAYU2, 0.8), WD, 0.015); b.addBevelBox(0, y + 0.05, RAK_Z[k] + 0.27, 4.2, 0.10, 0.03, mul(KAYU2, 0.95), WD, 0.01); b.at([0, y + 0.03, RAK_Z[k]], { s: [2.05, 1, 0.26] }, () => serak(b, 1, 0.05, 300, { seed: 40 + k, len: 0.18 })); for (const x of [-2.06, -0.29, 0.29, 2.06]) if (Math.abs(x) > 1) b.addBevelBox(x, y / 2 + 0.03, RAK_Z[k], 0.10, y, 0.10, mul(KAYU, 0.85), WD, 0.02); });
  b.addBevelBox(0, F + 0.23, -1.72, 4.1, 0.46, 0.56, mul(JERAMI, 0.55), [0.8, 0, 0], 0.06); for (const x of [-1.02, 0, 1.02]) b.addBox(x, F + 0.23, -1.72, 0.03, 0.47, 0.57, mul(JERAMI, 0.2), [0.9, 0, 0]);
  for (let i = 0; i < 520; i++) { const x = (rnd(i, 1) - 0.5) * 4.0, y = F + 0.02 + rnd(i, 2) * 0.42, a = (rnd(i, 3) - 0.5) * 1.2, L = 0.07 + rnd(i, 4) * 0.08; b.addRibbon([[x - Math.cos(a) * L, y - Math.sin(a) * L, -1.437], [x + Math.cos(a) * L, y + Math.sin(a) * L, -1.43]], [0.014, 0.012], mul(JERAMI, 0.65 + rnd(i, 6) * 0.6), { flex: 0 }); }
  b.at([0, F + 0.46, -1.72], { s: [2.0, 1, 0.28] }, () => serak(b, 1, 0.05, 320, { seed: 51, len: 0.18 }));
  b.at([0, F, 0.4], { s: [1, 1, 0.8] }, () => serak(b, 2.7, 0.03, 1900, { seed: 61, len: 0.3 })); for (const [i, s] of SLOT.entries()) if (s.penuh) b.at([s.x, F, s.z], {}, () => serak(b, 0.36, 0.07, 70, { r0: 0.12, seed: 70 + i, ring: true, len: 0.22 }));
  // crate for the hen
  const [hx, hy, hz] = INDUK, h = hy - F; for (const y of [0.05, 0.155, 0.26, 0.365]) for (const s of [-1, 1]) { b.addBevelBox(hx, F + y, hz + s * 0.21, 0.50, 0.085, 0.025, mul(KAYU2, 0.95), WD, 0.006); b.addBevelBox(hx + s * 0.24, F + y, hz, 0.025, 0.085, 0.42, mul(KAYU2, 0.85), WD, 0.006); } for (let i = 0; i < 4; i++) b.addBevelBox(hx, F + h - 0.0125, hz - 0.165 + i * 0.11, 0.52, 0.025, 0.10, mul(KAYU2, 0.9 + rnd(i, 8) * 0.3), WD, 0.006); for (const x of [-1, 1]) for (const z of [-1, 1]) b.addBevelBox(hx + x * 0.23, F + h / 2, hz + z * 0.195, 0.05, h - 0.02, 0.05, KAYU, WD, 0.008);
}

/* ---------- CHEAP HATCHING EGG ---------- */
// Same outline and rim as the detailed egg (telur_bentuk.js); the open bowl is that kit's ay_telurMangkuk.
const N = 36, A = (k) => (k / N) * TAU - Math.PI, warna = (a, y) => mul(mix([0.40, 0.34, 0.20], [0.22, 0.17, 0.09], rnd(Math.round(a * 3), Math.round(y * 22))), 0.8);
export const cangkangAtas = (b) => { const M = 7; for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const P = (k, m, o = 1) => { const lo = bibir(A(k)); return titikKulit(A(k), lo + (0.5595 - lo) * Math.sin(m / M * Math.PI / 2), o); }, p = P(i, j), q = P(i + 1, j), r = P(i + 1, j + 1), s = P(i, j + 1), c = [(p[0] + r[0]) / 2 / 0.04, ((p[1] + r[1]) / 2 - 0.22) / 0.08, (p[2] + r[2]) / 2 / 0.04], l = Math.hypot(...c) || 1, n = c.map((v) => v / l); b.addQuad(p, q, r, s, n, warna(A(i), p[1]), [0.62, 0, 0]); b.addQuad(P(i + 1, j, 0.93), P(i, j, 0.93), P(i, j + 1, 0.93), P(i + 1, j + 1, 0.93), n.map((v) => -v), [0.62, 0.50, 0.38], [0.8, 0, 0]); } };
/** Glowing zigzag crack round the egg with short branches. */
export const garisRetak = (b) => { const P = (a, y) => titikKulit(a, y, 1.012), G = [[1, 0.56, 0.16], [0.3, 0, 2.0], 5]; for (let i = 0; i < N; i++) { strut(b, P(A(i), bibir(A(i))), P(A(i + 1), bibir(A(i + 1))), 0.0055, ...G); if (i % 4 === 0) { const s = i % 8 ? 1 : -1, y = bibir(A(i)); strut(b, P(A(i), y), P(A(i) + 0.12, y + s * 0.05), 0.004, ...G); strut(b, P(A(i) + 0.12, y + s * 0.05), P(A(i) + 0.02, y + s * 0.10), 0.003, ...G); } } };
