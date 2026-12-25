// Pieces of the Komodo island set: climbing tree, nest, dung, meat, rice mountain, 3D labels, savanna grass and ground.
import { crown, grow, roots, vary } from './plants_kit.js';
import { mix, mul, rnd } from './parts.js';
import { noise } from './laut_kit.js';
import { kulit, sm } from './gorgara_bentuk.js';

const PI = Math.PI, KULIT = [0.27, 0.20, 0.14];
export const JERAMI = [0.66, 0.46, 0.17];

// ---- climbing tree: its trunk and limb are formulas, so an animal can walk on them ----
export const batang = (y) => [0.14 * Math.sin(y * 0.9), y, 0.05 * Math.sin(y * 1.3 + 1)];
export const batangR = (y) => 0.27 - 0.022 * y + 0.20 * Math.exp(-y * 3.2);
export const dahan = (u) => { const a = batang(2.75); return [a[0] + 2.5 * u, 2.75 + 0.95 * u - 0.45 * u * u, a[2] + 0.35 * Math.sin(u * 2.2)]; };
export const dahanR = (u) => 0.135 - 0.075 * u;
export function pohonPanjat(b, { seed = 4 } = {}) {
  const N = 20, ys = Array.from({ length: N + 1 }, (_, i) => -0.05 + (i / N) * 4.1); b.addTube(ys.map(batang), ys.map(batangR), ys.map((y, i) => mul(KULIT, (0.62 + 0.12 * y) * (0.9 + rnd(i) * 0.2))), undefined, 18);
  roots(b, { n: 7, r: 0.95, thick: 0.10, col: mul(KULIT, 0.75), seed });
  const us = [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1]; b.addTube(us.map(dahan), us.map(dahanR), mul(KULIT, 1.05), undefined, 12);
  const tips = [...grow(b, { from: dahan(0.97), dir: [1, 0.5, 0.1], len: 0.7, r: 0.055, col: KULIT, seed: 3 })];
  for (const [y, dx, dy, dz, l] of [[3.2, -1, 0.75, 0.3, 1.5], [3.6, 0.2, 0.9, -1, 1.4], [3.9, 0.7, 1.1, 0.2, 1.3], [4.0, -0.4, 1.2, 0.5, 1.2], [3.4, -0.6, 0.6, -0.9, 1.4]]) tips.push(...grow(b, { from: batang(y), dir: [dx, dy, dz], len: l, r: 0.11, col: KULIT, seed: Math.round(y * 10 + l * 7) }));
  tips.forEach((t, i) => { const r = 0.62 + rnd(i, seed) * 0.25; crown(b, { center: t.p, r: [r * 1.15, r * 0.62, r], n: 190, len: 0.24, wid: 0.11, col: vary([0.215, 0.335, 0.085], i, seed), whole: [0.3, 4.2, 0], seed: seed * 11 + i, hang: 0.4 }); });
}

// ---- nest: a ring of dug earth, lower towards the viewer ----
export const tinggiSarang = (x, z) => { const r = Math.hypot(x, z * 1.05), depan = sm(-0.2, 0.75, z / Math.max(0.2, r)); return 0.32 * Math.exp(-(((r - 0.92) / 0.34) ** 2)) * (1 - 0.80 * depan) * (0.8 + 0.4 * noise(x * 3 + 5, z * 3)) - 0.012 * sm(1.7, 2.1, r); };
export function sarang(b) {
  const n = 64, G = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => { const x = (i / n - 0.5) * 4.2, z = (j / n - 0.5) * 4.2, y = tinggiSarang(x, z), r = Math.hypot(x, z); return [x, y + 0.004 + 0.018 * noise(x * 9, z * 9) * sm(2.0, 1.2, r), z, mul(mix([0.33, 0.205, 0.105], [0.44, 0.33, 0.165], sm(1.0, 2.0, r)), 0.75 + 0.5 * noise(x * 5, z * 5 + 3))]; }));
  b.addSheet(G, [0.96, 0, 0, 'tanah']);
  for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.75 + rnd(i) * 0.9, x = Math.cos(a) * r, z = Math.sin(a) * r, s = 0.025 + rnd(i, 3) * 0.05; b.addRock(x, tinggiSarang(x, z) + s * 0.4, z, s, s * 0.7, s, [0.36, 0.25, 0.15], i, 8, 6); }
  for (let i = 0; i < 40; i++) { const a = i * 1.7, r = 0.35 + rnd(i, 5) * 0.8, x = Math.cos(a) * r, z = Math.sin(a) * r, d = rnd(i, 6) * 6.28, y = tinggiSarang(x, z) + 0.022; b.addRibbon([[x, y, z], [x + Math.cos(d) * 0.13, y + 0.02, z + Math.sin(d) * 0.13], [x + Math.cos(d) * 0.27, y - 0.004, z + Math.sin(d) * 0.27]], [0.014, 0.012, 0.002], mul(JERAMI, 0.8 + rnd(i, 7) * 0.4), { flex: 0 }); }
}

// ---- dung, meat ----
export function kotoran(b) {
  const gumpal = (p, r, h, i) => b.at(p, { ry: i }, () => kulit(b, 20, 14, (a, u) => { const q = PI * u, k = 1 + 0.16 * noise(Math.sin(a) * 2 + i, Math.cos(a) * 2, u * 4); const v = [Math.sin(a) * Math.sin(q) * r * k, -Math.cos(a) * Math.sin(q) * h * k, -Math.cos(q) * r * k]; return { p: v, col: mul([0.088, 0.048, 0.022], 0.65 + 0.8 * noise(v[0] * 22, v[1] * 22, v[2] * 22 + i)) }; }, [0.88, 0, 0, 'tanah']));
  for (let i = 0; i < 64; i++) { const a = i * 2.4, d = 0.72 * Math.sqrt(i / 64); gumpal([Math.cos(a) * d, 0.02 + 0.09 * (1 - d / 0.74), Math.sin(a) * d * 0.7], 0.075 + rnd(i) * 0.045, 0.060, i); }
  for (const [y, r, i] of [[0.10, 0.20, 40], [0.20, 0.145, 41], [0.285, 0.095, 42], [0.35, 0.05, 43]]) gumpal([-0.30 + y * 0.05, y, -0.30], r, r * 0.55, i);
}
/** Cartoon haunch: bone end at -z, thick meat at +z. 0.62 long. */
export function daging(b) {
  kulit(b, 30, 26, (a, u) => { const z = -0.16 + 0.46 * (1 - Math.cos(PI * u)) / 2, w = 0.155 * Math.sqrt(Math.max(0, Math.sin(PI * Math.min(1, u * 0.86 + 0.07 * (u > 0) + 0.07 * u)))) * (0.42 + 0.72 * sm(0, 0.75, u)), g = noise(Math.sin(a) * 3, Math.cos(a) * 3, u * 6); return { p: [Math.sin(a) * w, -Math.cos(a) * w * 0.86, z], col: mix([0.40, 0.075, 0.05], [0.74, 0.46, 0.34], sm(0.60, 0.72, g)) }; }, [0.38, 0, 0, 'polos']);
  const T = [0.82, 0.76, 0.62]; b.addTube([[0, 0, -0.08], [0, 0.004, -0.22], [0, 0, -0.31]], [0.034, 0.026, 0.032], T, [0.4, 0, 0, 'polos'], 10); for (const s of [-1, 1]) b.addSphere(s * 0.026, 0, -0.325, 0.036, 0.034, 0.034, T, [0.4, 0, 0], 12, 8);
}
export const tulang = (b) => { const T = [0.80, 0.74, 0.58]; b.addTube([[0, 0, -0.17], [0, 0.006, 0], [0, 0, 0.17]], [0.028, 0.021, 0.028], T, [0.4, 0, 0, 'polos'], 10); for (const z of [-1, 1]) for (const s of [-1, 1]) b.addSphere(s * 0.026, 0, z * 0.18, 0.034, 0.030, 0.030, T, [0.4, 0, 0], 12, 8); };
export const lendir = (b) => b.addSphere(0, 0, 0, 1, 1, 1, [0.36, 0.44, 0.075], [0.16, 0, 0, 'polos'], 18, 12);
export const genangan = (b) => b.addLathe(0, 0, [[1, 0, [0.28, 0.34, 0.06]], [0.96, 0.022, [0.34, 0.42, 0.075]], [0.6, 0.040, [0.38, 0.46, 0.085]], [0, 0.046, [0.40, 0.48, 0.09]]], 36, [0.14, 0, 0, 'polos']);

// ---- rice mountain on a woven tray ----
export function gunungNasi(b) {
  const A = [0.52, 0.35, 0.16]; b.addLathe(0, 0, [[1.18, 0, mul(A, 0.5)], [1.30, 0.10, A], [1.34, 0.16, mul(A, 1.2)], [1.26, 0.16, A], [1.16, 0.07, mul(A, 0.8)], [0, 0.07, mul(A, 0.8)]], 56, [0.85, 0, 0, 'kayu']);
  for (let i = 0; i < 26; i++) { const a = i * 0.2417, d = [Math.cos(a), 0, Math.sin(a)]; b.addLeaf([d[0] * 0.85, 0.12, d[2] * 0.85], [d[0], 0.12, d[2]], 0.62, 0.36, [0.14, 0.36, 0.09], { flex: 0, droop: 0.22, base: 0.8 }); }
  const R = (y) => 1.02 * (1 - (y / 1.72) ** 1.5) ** 0.72, W = [0.80, 0.78, 0.70];
  kulit(b, 64, 40, (a, u) => { const y = u * 1.72, r = R(Math.min(1.7199, y)) * (1 + 0.05 * noise(Math.sin(a) * 4, y * 4, Math.cos(a) * 4)); return { p: [Math.sin(a) * r, 0.09 + y, Math.cos(a) * r], col: mul(W, 0.80 + 0.2 * noise(Math.sin(a) * 30, y * 30, Math.cos(a) * 30)) }; }, [0.7, 0, 0, 'polos']);
  for (let i = 0; i < 1500; i++) { const a = i * 2.39996, y = 1.70 * (1 - Math.sqrt(1 - (i + 0.5) / 1500)), r = R(y) * (1 + 0.05 * noise(Math.sin(a) * 4, y * 4, Math.cos(a) * 4)) + 0.006; if (Math.cos(a) < -0.35) continue; b.at([Math.sin(a) * r, 0.09 + y, Math.cos(a) * r], { ry: a + rnd(i) * 3, rx: rnd(i, 2) * 3, rz: rnd(i, 3) * 3 }, () => b.addSphere(0, 0, 0, 0.030, 0.0125, 0.0125, mul([0.84, 0.82, 0.75], 0.88 + rnd(i, 4) * 0.12), [0.45, 0, 0], 6, 4)); }
  for (let i = 0; i < 7; i++) { const a = -1.3 + i * 0.43; b.at([Math.sin(a) * 1.10, 0.20, Math.cos(a) * 1.10], { ry: a, rx: -0.5 }, () => { if (i % 2) { b.addSphere(0, 0, 0, 0.095, 0.075, 0.12, [0.84, 0.82, 0.76], [0.35, 0, 0], 16, 10); b.addSphere(0, 0.045, 0.0, 0.055, 0.045, 0.06, [0.88, 0.48, 0.06], [0.4, 0, 0], 12, 8); } else b.addTube([[-0.12, 0, 0], [-0.03, 0.04, 0], [0.08, 0.03, 0], [0.17, -0.01, 0]], [0.022, 0.034, 0.024, 0.003], [0.74, 0.055, 0.03], [0.25, 0, 0, 'polos'], 9); }); }
}

// ---- 3D lettering: 5 x 7 blocks ----
const HURUF = { 0: '0E11111111110E', 3: '1E01010E01011E', 4: '11111F01010101', 8: '0E11110E11110E', K: '11121418141211', G: '0E11101711110E', M: '111B1515111111', ' ': '00000000000000' };
HURUF[4] = '1212121F020202';
export function tulisan(b, teks, u, col, mat = [0.5, 0, 0.12, 'polos']) {
  const L = teks.length * 6 - 1; [...teks].forEach((c, k) => { for (let r = 0; r < 7; r++) { const v = parseInt(HURUF[c].slice(r * 2, r * 2 + 2), 16); for (let q = 0; q < 5; q++) if (v & (16 >> q)) b.addBevelBox((k * 6 + q - (L - 1) / 2) * u, (3 - r) * u, 0, u * 1.02, u * 1.02, u * 0.9, col, mat, u * 0.12); } });
}
export function papanBerat(b) {
  const W = [0.40, 0.25, 0.12]; for (const s of [-1, 1]) b.addBevelBox(s * 0.52, 0.42, -0.04, 0.09, 0.84, 0.08, mul(W, 0.7), [0.85, 0, 0, 'kayu']);
  for (let i = 0; i < 3; i++) b.addBevelBox(0, 0.80 + i * 0.205, 0, 1.52, 0.195, 0.06, mul(W, 0.9 + rnd(i) * 0.3), [0.85, 0, 0, 'kayu']);
  b.at([0, 1.005, 0.05], {}, () => tulisan(b, '48 KG', 0.047, [0.84, 0.80, 0.68]));
}
/** 3 m measuring rod along z, bands every 25 cm, starts at z = 0. */
export const tongkatUkur = (b) => { for (let i = 0; i < 12; i++) b.addBevelBox(0, 0.05, 0.125 + i * 0.25, 0.09, 0.09, 0.248, i % 2 ? [0.82, 0.80, 0.74] : [0.80, 0.10, 0.05], [0.4, 0, 0.1, 'polos'], 0.012); };
export const label3m = (b) => tulisan(b, '3M', 0.055, [0.78, 0.06, 0.02], [0.4, 0, 0, 'polos']);

// ---- ground ----
export function tufa(b, x, z, h, n, seed, y = 0.06) { // one clump of dry grass
  for (let i = 0; i < n; i++) { const a = rnd(i, seed) * 6.28, d = rnd(i, seed + 1) * h * 0.22, l = h * (0.6 + rnd(i, seed + 2) * 0.55), k = 0.18 + rnd(i, seed + 3) * 0.42, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d, c = mul(mix(JERAMI, [0.50, 0.40, 0.14], rnd(i, seed + 4)), 0.75 + rnd(i, seed + 5) * 0.5);
    b.addRibbon([[X, y - 0.01, Z], [X + Math.cos(a) * l * k * 0.25, y + l * 0.55, Z + Math.sin(a) * l * k * 0.25], [X + Math.cos(a) * l * k * 0.65, y + l * 0.88, Z + Math.sin(a) * l * k * 0.65], [X + Math.cos(a) * l * k * 1.1, y + l * 0.96, Z + Math.sin(a) * l * k * 1.1]], [0.016, 0.013, 0.009, 0.002], [mul(c, 0.55), c, mul(c, 1.15), mul(c, 1.25)], { flex: h * 0.10, phase: rnd(i, seed + 6) * 6.28 }); }
}
/** Dry conical hill with folds, green in the gullies. */
export function bukitKering(b, r, h, seed) {
  const n = 56, G = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => { const x = (i / n - 0.5) * 2, z = (j / n - 0.5) * 2, d = Math.hypot(x, z), a = Math.atan2(z, x), lipat = 0.5 + 0.5 * Math.sin(a * 7 + seed + noise(d * 3, a * 2, seed) * 3), y = h * Math.max(0, 1 - d) ** 1.25 * (0.80 + 0.26 * lipat * sm(0, 0.4, d)) + h * 0.10 * noise(x * 4 + seed, z * 4) * sm(1, 0.6, d);
    const hijau = sm(0.38, 0.12, lipat) * sm(0.12, 0.4, d) * sm(1.0, 0.7, d); return [x * r, y - 0.25 * sm(0.85, 1.1, d), z * r, mul(mix(mix([0.55, 0.40, 0.17], [0.66, 0.50, 0.23], y / h), [0.17, 0.24, 0.085], hijau * 0.9), 0.85 + 0.3 * noise(x * 14, z * 14, seed))]; }));
  b.addSheet(G, [0.95, 0, 0, 'rumput']);
}
