// Lab Telur kit: genetics lab in a converted barn. Shell, bench, brass sampling arm, DNA tube, incubator, monitor, straw, night egg store.
// All set pieces are modelled at the origin on y = 0, facing +z. Moving parts are drawn by src/assets/worlds/lab_telur.js.
import { C, mix, mul, rnd, strut, disc } from './parts.js';
export const TAU = Math.PI * 2;
export const KAYU = [0.34, 0.19, 0.09], KAYU2 = [0.46, 0.29, 0.15], KREM = [0.68, 0.60, 0.44], TEMBAGA = [0.62, 0.27, 0.12], KUNINGAN = [0.68, 0.44, 0.13], TOSKA = [0.07, 0.30, 0.29], GELAP = [0.05, 0.045, 0.045], JERAMI = [0.72, 0.50, 0.17], TULANG = [0.62, 0.50, 0.34];
export const MERAH = [1, 0.13, 0.05], EMAS = [1, 0.66, 0.10], HIJAU = [0.22, 1, 0.30], AMBER = [1, 0.55, 0.16];
const WD = [0.82, 0, 0, 'kayu'], LOGAM = [0.30, 0.65, 0], CAT = [0.38, 0.08, 0], KARET = [0.7, 0, 0], NY = (k) => [0.3, 0, k];
const box = (b, x, y, z, w, h, d, c, m = WD, r = 0.02) => b.addBevelBox(x, y, z, w, h, d, c, m, r);

/* ---------- STRAW ---------- */
/** Loose straw lying on a disc of radius R (hole r0), piled up to height h. */
export function serak(b, R, h, n, { r0 = 0, seed = 1, len = 0.34, col = JERAMI, ring = false } = {}) {
  for (let i = 0; i < n; i++) {
    const a = rnd(i, seed) * TAU, r = r0 + (R - r0) * Math.sqrt(rnd(i, seed + 1)), u = ring ? Math.sin(Math.PI * (r - r0) / (R - r0)) : 1 - (r / R) ** 2, y = 0.008 + h * u * (0.45 + 0.6 * rnd(i, seed + 2));
    const d = ring ? a + Math.PI / 2 + (rnd(i, seed + 3) - 0.5) * 1.1 : rnd(i, seed + 3) * TAU, L = len * (0.6 + rnd(i, seed + 4) * 0.8), up = (rnd(i, seed + 5) - 0.45) * 0.10 * (0.3 + u), p = [Math.cos(a) * r, y, Math.sin(a) * r], v = [Math.cos(d) * L / 2, up, Math.sin(d) * L / 2];
    b.addRibbon([p.map((q, k) => q - v[k]), [p[0], y + 0.018 * rnd(i, 9), p[2]], p.map((q, k) => q + v[k])].map((q) => [q[0], Math.max(0.006, q[1]), q[2]]), [0.016, 0.02, 0.012], mul(col, 0.62 + rnd(i, seed + 6) * 0.65), { flex: 0, rough: 0.8 });
  }
}
/** Ring-shaped straw nest, inner radius fits one egg. */
export function sarang(b) {
  b.addLathe(0, 0, [[0.62, 0.0, mul(JERAMI, 0.35)], [0.56, 0.10, mul(JERAMI, 0.5)], [0.44, 0.17, mul(JERAMI, 0.5)], [0.33, 0.14, mul(JERAMI, 0.4)], [0.22, 0.04, mul(JERAMI, 0.3)], [0, 0.03, mul(JERAMI, 0.3)]], 36, KARET);
  serak(b, 0.68, 0.19, 1100, { r0: 0.22, seed: 3, ring: true, len: 0.30 }); serak(b, 1.05, 0.03, 330, { r0: 0.4, seed: 23, len: 0.26 });
}
export function balJerami(b, seed = 0) {
  box(b, 0, 0.24, 0, 0.94, 0.46, 0.48, mul(JERAMI, 0.62), KARET, 0.05);
  for (let i = 0; i < 330; i++) { const f = i % 3, q = (k) => rnd(i, seed * 7 + k) - 0.5, p = f === 0 ? [q(1) * 0.92, 0.24 + q(2) * 0.44, 0.245] : f === 1 ? [q(1) * 0.92, 0.475, q(2) * 0.46] : [(q(3) > 0 ? 1 : -1) * 0.475, 0.24 + q(1) * 0.44, q(2) * 0.46], a = q(4) * 1.1, L = 0.09 + rnd(i, 5) * 0.09, d = f === 0 ? [Math.cos(a) * L, Math.sin(a) * L, 0.02] : f === 1 ? [Math.cos(a) * L, 0.02, Math.sin(a) * L] : [0.01 * Math.sign(p[0]), Math.sin(a) * L, Math.cos(a) * L]; b.addRibbon([p.map((v, k) => v - d[k]), p.map((v, k) => v + d[k])], [0.014, 0.012], mul(JERAMI, 0.7 + rnd(i, 6) * 0.6), { flex: 0 }); }
  for (const x of [-0.24, 0.24]) box(b, x, 0.24, 0, 0.02, 0.485, 0.505, [0.30, 0.10, 0.05], KARET, 0.005);
}

/* ---------- BARN SHELL ---------- */
export const LUMBUNG = { X: 3.9, Z: -5.2, D: 9.5, E: 3.3, H: 6.1 };
export function lantaiPapan(b, x1 = 6, z0 = -14, z1 = 9.5) {
  b.addBox(0, -0.06, (z0 + z1) / 2, x1 * 2, 0.1, z1 - z0, mul(KAYU, 0.2), KARET);
  const n = Math.round(x1 * 2 / 0.3); for (let i = 0; i < n; i++) for (let k = 0; k < 7; k++) { const L = (z1 - z0) / 7, off = (i % 3) * 0.6 - 0.6; b.addBevelBox(-x1 + (i + 0.5) * 0.3, 0.02, z0 + (k + 0.5) * L + off, 0.292, 0.08, L - 0.012, mul(KAYU2, 0.36 + rnd(i * 9 + k, 2) * 0.28), [0.72, 0, 0, 'kayu'], 0.006); }
}
/** Barn walls, trusses, hayloft window with daylight. Draw it without shadow: the roof would block the key light. siang = daylight in the cracks. */
export function lumbung(siang = 1) {
  return (b) => {
    const { X, Z, D, E, H } = LUMBUNG, dalam = [0.30, 0.15, 0.075], celah = siang ? [1, 0.80, 0.46] : [0.20, 0.34, 0.62], ck = NY(siang ? 1.25 : 0.45), top = (x) => E + (H - E) * (1 - Math.abs(x) / X), wx = 0, wy = 4.35;
    for (let i = 0; i < 27; i++) { const w = X * 2 / 27, x = -X + (i + 0.5) * w, h = top(x); // back wall planks; the ones behind the window stop below it
      const inside = Math.abs(x - wx) < 0.95; box(b, x, inside ? 1.7 : h / 2, Z, w - 0.012, inside ? 3.4 : h, 0.08, mul(dalam, 0.72 + rnd(i, 3) * 0.5), WD, 0.01); if (inside) box(b, x, (5.3 + h) / 2, Z, w - 0.012, Math.max(0.05, h - 5.3), 0.08, mul(dalam, 0.75 + rnd(i, 4) * 0.4), WD, 0.01);
      if (i % 4 === 1) b.addBox(x + w / 2, 1.9, Z + 0.02, 0.013, 2.3 + rnd(i, 8), 0.05, celah, ck); }
    b.addBox(wx, wy, Z - 0.06, 1.95, 2.0, 0.02, siang ? [0.90, 0.72, 0.46] : [0.05, 0.10, 0.24], NY(siang ? 0.62 : 0.7)); if (!siang) disc(b, wx + 0.42, wy + 0.36, Z - 0.04, 0.24, [0.86, 0.90, 1], NY(1.5));
    for (const x of [-0.96, 0, 0.96]) box(b, wx + x, wy, Z + 0.05, 0.11, 2.05, 0.12, mul(KREM, 0.75), WD, 0.02); for (const y of [-1, 0, 1]) box(b, wx, wy + y, Z + 0.05, 2.05, 0.11, 0.12, mul(KREM, 0.75), WD, 0.02);
    box(b, 0, 3.22, Z + 0.12, X * 2, 0.24, 0.2, mul(KAYU, 0.75), WD, 0.03);
    for (const s of [-1, 1]) {
      for (let k = 0; k < 40; k++) { const w = (D - Z) / 40, z = Z + (k + 0.5) * w; box(b, s * X, E / 2, z, 0.08, E, w - 0.012, mul(dalam, 0.66 + rnd(k, s + 5) * 0.5), WD, 0.01); if (k % 5 === 2) b.addBox(s * (X - 0.02), 1.8, z + w / 2, 0.05, 2.4, 0.012, celah, ck); }
      const L = Math.hypot(X, H - E), an = Math.atan2(H - E, X); // roof slopes in long boards
      for (let k = 0; k < 13; k++) b.at([s * X * (1 - (k + 0.5) / 13), E + (H - E) * ((k + 0.5) / 13), (D + Z) / 2], { rz: -s * an }, () => box(b, 0, 0.05, 0, L / 13 - 0.012, 0.06, D - Z, mul(KAYU, 0.42 + rnd(k, s + 9) * 0.3), WD, 0.01));
      for (const z of [-5, -2.5, 0, 2.5, 5]) { box(b, s * (X - 0.12), E / 2, z, 0.2, E, 0.2, mul(KAYU, 0.8), WD, 0.03); strut(b, [s * (X - 0.1), E, z], [0, H - 0.05, z], 0.09, mul(KAYU, 0.7), WD, 4); strut(b, [s * (X - 0.15), 2.3, z], [s * (X - 1.1), E + 0.05, z], 0.07, mul(KAYU, 0.85), WD, 4); }
    }
    for (const z of [-2.5, 0, 2.5, 5]) { box(b, 0, E + 0.06, z, X * 2, 0.2, 0.18, mul(KAYU, 0.8), WD, 0.03); box(b, 0, (E + H) / 2, z, 0.14, H - E, 0.14, mul(KAYU, 0.7), WD, 0.02); }
  };
}

/* ---------- GLASS JARS, SHELVES ---------- */
const CAIR = [[0.10, 0.75, 0.55], [1, 0.55, 0.14], [0.35, 0.80, 0.22], [0.95, 0.28, 0.16], [0.20, 0.55, 0.90]];
/** Glass cylinder with glowing liquid, brass foot and lid. */
export function tabung(b, r, h, seed = 0) {
  const c = CAIR[seed % 5], lv = 0.45 + rnd(seed, 2) * 0.35;
  b.addLathe(0, 0, [[r * 1.12, 0, GELAP], [r * 1.12, h * 0.05, KUNINGAN], [r, h * 0.08, KUNINGAN], [r, h * 0.08, mul(c, 0.32), NY(0.9)], [r, h * lv, mul(c, 0.62), NY(0.9)], [0, h * lv, c, NY(0.9)]], 26, LOGAM);
  b.addLathe(0, 0, [[r * 1.1, h * 0.92, KUNINGAN], [r * 1.12, h * 0.98, KUNINGAN], [r * 0.5, h * 1.02, mul(KUNINGAN, 0.8)], [0, h * 1.03, KUNINGAN]], 26, LOGAM);
  for (const a of [0.5, 1.2, 2.2, 3.7, 5]) b.addBox(Math.cos(a) * r, h * (lv + 0.92) / 2, Math.sin(a) * r, 0.006, h * (0.92 - lv), 0.006, [0.62, 0.78, 0.74], [0.1, 0.2, 0.25]); // edges of the empty glass
  const k = seed % 3; b.at([0, h * lv * 0.55, r * 0.72], {}, () => { if (k === 0) b.addSphere(0, 0, 0, r * 0.34, r * 0.46, r * 0.34, [0.80, 0.70, 0.5], NY(0.5), 14, 10); else for (let i = 0; i < 5; i++) b.addSphere((rnd(i, seed) - 0.5) * r, (rnd(i, seed + 3) - 0.4) * h * 0.4, 0, 0.012, 0.012, 0.012, [1, 1, 0.9], NY(1), 8, 6); });
}
/** Wooden shelf wall full of cylinders, books and small incubating eggs, 1.7 wide, 2.5 high. */
export function rakLab(b, seed = 0) {
  const w = 1.7, d = 0.42; for (const x of [-w / 2, w / 2]) box(b, x, 1.25, 0, 0.07, 2.5, d, KAYU, WD); b.addBox(0, 1.25, -d / 2, w, 2.5, 0.03, mul(KAYU, 0.42), WD);
  [0.12, 0.72, 1.30, 1.88, 2.48].forEach((y, k) => { box(b, 0, y, 0, w + 0.06, 0.05, d + 0.04, mul(KAYU2, 0.9), WD); if (k > 3) return;
    let x = -w / 2 + 0.15; for (let i = 0; x < w / 2 - 0.12; i++) { const q = rnd(i + k * 7, seed), s = seed * 5 + k * 3 + i;
      if (q < 0.52) { const r = 0.065 + rnd(i, k + seed) * 0.035; b.at([x + r * 0.3, y + 0.026, 0.02], {}, () => tabung(b, r, 0.30 + rnd(i, k + 4) * 0.13, s)); x += r * 2 + 0.07; }
      else if (q < 0.78) { for (let j = 0; j < 4; j++) { const h = 0.24 + rnd(j, s) * 0.12; box(b, x - 0.03 + j * 0.048, y + 0.025 + h / 2, 0.02, 0.042, h, 0.24, [[0.45, 0.10, 0.06], TOSKA, [0.60, 0.40, 0.12], [0.16, 0.20, 0.34]][(s + j) % 4], CAT, 0.006); } x += 0.25; }
      else { b.addLathe(x + 0.03, 0.02, [[0.05, y + 0.025, JERAMI], [0.11, y + 0.07, mul(JERAMI, 0.8)], [0.07, y + 0.08, JERAMI], [0, y + 0.07, JERAMI]], 16, KARET); b.addSphere(x + 0.03, y + 0.15, 0.02, 0.062, 0.085, 0.062, [0.74, 0.62, 0.46], [0.5, 0, 0], 16, 12); x += 0.26; } } });
}
export function kabel(b) { // cables across the floor: bench, tube, incubator, monitor
  const run = (p, r, c) => b.addTube(p.map(([x, z], i) => [x, 0.06 + r * (0.9 + 0.15 * Math.sin(i * 3)), z]), r, c, [0.6, 0, 0], 9);
  run([[-1.4, -1.2], [-0.9, -0.55], [-0.2, -1.1], [0.5, -0.8], [1.0, -1.4], [1.4, -1.5]], 0.032, GELAP); run([[1.5, -1.9], [1.1, -2.7], [1.5, -3.6], [1.2, -4.6]], 0.036, [0.42, 0.06, 0.03]); run([[-1.5, -1.7], [-0.6, -2.6], [0.4, -3.1], [1.1, -4.5]], 0.028, TOSKA);
  run([[-3.4, 0.2], [-2.6, 0.9], [-1.9, 0.5], [-1.2, 0.8], [-1.1, 0.0]], 0.03, GELAP); run([[3.4, 1.0], [2.4, 0.5], [1.8, 1.1], [1.1, 0.25]], 0.034, [0.55, 0.30, 0.05]); run([[1.45, -1.2], [1.9, -0.4], [2.6, -0.6], [3.4, -1.6]], 0.026, TOSKA);
}

/** Slatted crate with painted label, straw and cable or eggs inside. */
export function peti(b, w, h, d, s = 1) {
  const c = [[0.10, 0.27, 0.26], [0.42, 0.13, 0.07], [0.40, 0.27, 0.13]][s % 3]; b.addBox(0, h * 0.42, 0, w - 0.05, h * 0.8, d - 0.05, mul(c, 0.25), KARET);
  for (let i = 0; i < 3; i++) { const y = h * (i + 0.5) / 3; for (const k of [-1, 1]) { box(b, 0, y, k * (d / 2 - 0.012), w, h / 3 - 0.018, 0.024, mul(c, 0.85 + rnd(i, s) * 0.3), WD, 0.006); box(b, k * (w / 2 - 0.012), y, 0, 0.024, h / 3 - 0.018, d - 0.05, mul(c, 0.75 + rnd(i, s + 3) * 0.3), WD, 0.006); } }
  for (const k of [-1, 1]) { box(b, k * (w / 2 - 0.045), h / 2, d / 2 + 0.008, 0.05, h, 0.02, mul(c, 0.7), WD, 0.005); for (const y of [0.17, 0.5, 0.83]) b.addSphere(k * (w / 2 - 0.045), h * y, d / 2 + 0.02, 0.007, 0.007, 0.005, C.steel, LOGAM, 8, 6); }
  box(b, 0, h * 0.5, d / 2 + 0.004, w * 0.42, h * 0.30, 0.012, mul(KREM, 1.05), KARET, 0.004); b.addSphere(-w * 0.10, h * 0.5, d / 2 + 0.011, 0.022, 0.030, 0.003, mul(TEMBAGA, 0.6), KARET, 14, 8); for (let i = 0; i < 3; i++) b.addBox(w * 0.07, h * (0.56 - i * 0.06), d / 2 + 0.012, w * 0.16, 0.007, 0.002, GELAP, KARET);
  b.at([0, h * 0.82, 0], { s: [w * 0.92, 1, d * 0.9] }, () => serak(b, 0.5, 0.09, 90, { seed: 90 + s, len: 0.3 }));
}

/* ---------- WORKBENCH ---------- */
export const MEJA_Y = 0.98;
export function meja(b) {
  for (let i = 0; i < 4; i++) box(b, 0, MEJA_Y - 0.04, -0.33 + i * 0.22, 2.5, 0.08, 0.214, mul(KAYU2, 0.8 + rnd(i, 6) * 0.35), [0.5, 0, 0, 'kayu'], 0.015);
  box(b, 0, 0.82, 0, 2.3, 0.14, 0.74, mul(KAYU, 0.9)); for (const x of [-1.08, 1.08]) for (const z of [-0.32, 0.32]) box(b, x, 0.4, z, 0.13, 0.8, 0.13, mul(KAYU, 0.8)); box(b, 0, 0.22, 0, 2.2, 0.05, 0.62, mul(KAYU, 0.85));
  for (const x of [-0.7, 0, 0.7]) { box(b, x, 0.82, 0.375, 0.62, 0.12, 0.03, KAYU2, WD, 0.01); b.addSphere(x, 0.82, 0.41, 0.024, 0.024, 0.024, KUNINGAN, LOGAM, 12, 8); }
  for (const [x, s, w] of [[-0.76, 1, 0.44], [-0.22, 2, 0.50], [0.40, 3, 0.52]]) b.at([x, 0.245, 0.03], { ry: (s - 2) * 0.08 }, () => peti(b, w, 0.32, 0.44, s)); b.at([0.92, 0.245, 0.1], {}, () => tabung(b, 0.12, 0.40, 2));
}
/** Small things on the bench ends (the middle stays free for skull or hen). */
export function isiMeja(b) {
  b.at([0.98, MEJA_Y, 0.02], { ry: -0.5 }, () => mikroskop(b));
  for (const [x, z, r, h, s] of [[-1.10, -0.18, 0.055, 0.30, 0], [-0.94, -0.26, 0.05, 0.22, 3], [-1.12, 0.05, 0.05, 0.18, 1]]) b.at([x, MEJA_Y, z], {}, () => tabung(b, r, h, s));
  b.at([-1.0, MEJA_Y, 0.24], { ry: 0.25 }, () => { box(b, 0, 0.018, 0, 0.26, 0.035, 0.2, [0.45, 0.10, 0.06], CAT, 0.008); box(b, 0.01, 0.045, 0, 0.23, 0.02, 0.18, [0.80, 0.76, 0.64], KARET, 0.004); for (let i = 0; i < 5; i++) b.addBox(0.01 - i * 0.008, 0.056, -0.055 + i * 0.024, 0.16 - i * 0.016, 0.002, 0.005, [0.12, 0.14, 0.25], KARET); });
}
export function mikroskop(b) {
  box(b, 0, 0.022, 0, 0.17, 0.044, 0.22, GELAP, CAT, 0.015); b.addTube([[0, 0.04, -0.08], [0, 0.16, -0.10], [0, 0.27, -0.07], [0, 0.31, 0.0]], [0.03, 0.028, 0.028, 0.03], TOSKA, [0.35, 0.2, 0], 12); box(b, 0, 0.13, 0.02, 0.13, 0.016, 0.13, GELAP, CAT, 0.005); b.addSphere(0, 0.142, 0.03, 0.02, 0.008, 0.02, HIJAU, NY(1.6), 12, 8);
  b.at([0, 0.29, 0.02], { rx: 0.32 }, () => b.addLathe(0, 0, [[0.012, -0.11, GELAP], [0.022, -0.09, KUNINGAN], [0.030, -0.05, KUNINGAN], [0.030, 0.10, KREM], [0.036, 0.10, KUNINGAN], [0.036, 0.13, KUNINGAN], [0.02, 0.18, GELAP], [0, 0.18, GELAP]], 20, LOGAM)); b.addTube([[-0.05, 0.17, -0.09], [0.05, 0.17, -0.09]], 0.024, KUNINGAN, LOGAM, 16);
}
/** T-Rex skull fossil on a brass stand, 1.0 long, snout towards +z, lying at y = 0. */
export function tengkorak(b) {
  const bump = (d, c, r) => Math.max(0, 1 - Math.hypot(d[0] - c[0], d[1] - c[1], d[2] - c[2]) / r), dip = (d, c, r) => { const q = bump([Math.abs(d[0]), d[1], d[2]], c, r); return q * q * (3 - 2 * q); };
  const LB = [[[0.72, 0.34, -0.52], 0.42], [[0.86, 0.05, 0.12], 0.40], [[0.80, -0.32, -0.55], 0.36], [[0.42, 0.10, 0.90], 0.24]];
  b.at([0, 0.33, 0], {}, () => {
    b.at([0, 0.03, 0], { s: [0.165, 0.20, 0.50] }, () => b.addGlobe(0, 0, 0, 1, (la, lo, d) => { const n = 3, k = (Math.abs(d[0]) ** n + Math.abs(d[1]) ** n + Math.abs(d[2]) ** n) ** (-1 / n), L = LB.reduce((q, [c, r]) => Math.max(q, dip(d, c, r)), 0), front = Math.max(0, d[2]), t = 0.82 + 0.25 * rnd(Math.round(la / 9), Math.round(lo / 13)); let h = k - 1 - L * 0.55; h -= front * 0.10 * (d[1] > 0 ? 1.6 : 0.5); h += 0.10 * bump([Math.abs(d[0]), d[1], d[2]], [0.45, 0.85, -0.25], 0.5); return { col: mul(mix(TULANG, [0.05, 0.03, 0.02], Math.min(1, L * 1.5)), t), h }; }, 72, 46, [0.8, 0, 0, 'batu']));
    b.at([0, -0.21, -0.03], { rx: 0.16, s: [0.145, 0.065, 0.47] }, () => b.addGlobe(0, 0, 0, 1, (la, lo, d) => { const n = 3.4, k = (Math.abs(d[0]) ** n + Math.abs(d[1]) ** n + Math.abs(d[2]) ** n) ** (-1 / n); return { col: mul(TULANG, 0.72 + 0.2 * rnd(Math.round(lo / 12), 4)), h: k - 1 }; }, 48, 20, [0.8, 0, 0, 'batu']));
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const z = 0.44 - i * 0.068, L = 0.045 + 0.05 * Math.sin((i + 1.5) * 0.42) + rnd(i, 7) * 0.012, x = s * (0.10 + 0.045 * Math.min(1, i / 3)); b.at([x, -0.125 + (i < 2 ? 0.02 : 0), z], { rz: Math.PI, rx: -0.18 }, () => b.addLathe(0, 0, [[0.018, -0.02, [0.55, 0.42, 0.26]], [0.015, L * 0.5, [0.72, 0.62, 0.44]], [0, L, [0.80, 0.72, 0.55]]], 9, [0.35, 0, 0])); if (i % 2 === 0) b.at([x * 0.92, -0.17 + (0.05 - i * 0.011), z - 0.03], { rx: 0.2 }, () => b.addLathe(0, 0, [[0.014, -0.02, [0.55, 0.42, 0.26]], [0, L * 0.75, [0.78, 0.70, 0.52]]], 8, [0.35, 0, 0])); }
  });
  for (const z of [-0.28, 0.2]) { strut(b, [-0.12, 0, z], [0, 0.10, z], 0.012, KUNINGAN, LOGAM); strut(b, [0.12, 0, z], [0, 0.10, z], 0.012, KUNINGAN, LOGAM); box(b, 0, 0.09, z, 0.26, 0.02, 0.05, KUNINGAN, LOGAM, 0.006); }
}
/** Brass jointed arm hanging from the beam: tip at the origin, points down. kind 0 = drill syringe, 1 = tweezers (one half, mirror with sx). */
export const lengan = (b) => { b.addTube([[0, 0.34, 0], [0, 0.5, 0], [0, 0.62, -0.05], [0, 0.95, -0.35], [0, 1.4, -0.40], [0, 3.2, -0.40]], [0.03, 0.03, 0.03, 0.034, 0.04, 0.045], KUNINGAN, LOGAM, 12); for (const p of [[0, 0.62, -0.05], [0, 0.95, -0.35]]) b.addSphere(...p, 0.055, 0.055, 0.055, GELAP, LOGAM, 16, 10); b.addTube([[0.05, 0.4, 0], [0.13, 0.7, -0.1], [0.07, 1.1, -0.35], [0.06, 2, -0.36]], 0.012, [0.5, 0.06, 0.03], [0.6, 0, 0], 7); };
export const suntik = (b) => { b.addLathe(0, 0, [[0, 0, C.steel], [0.004, 0.02, C.steel], [0.006, 0.12, C.steel], [0.02, 0.13, KUNINGAN], [0.028, 0.15, KUNINGAN], [0.028, 0.15, [0.5, 0.75, 0.7], [0.1, 0, 0.25]], [0.028, 0.30, [0.5, 0.75, 0.7], [0.1, 0, 0.25]], [0.036, 0.30, KUNINGAN], [0.036, 0.35, KUNINGAN], [0.0, 0.36, KUNINGAN]], 18, LOGAM); for (let i = 0; i < 5; i++) b.at([0, 0.03 + i * 0.02, 0], { ry: i, rz: 0.5 }, () => b.addBox(0, 0, 0, 0.022, 0.004, 0.006, C.steel, LOGAM)); };
export const pinset = (b) => { b.addTube([[0.004, 0, 0], [0.03, 0.10, 0], [0.034, 0.22, 0], [0.01, 0.35, 0]], [0.004, 0.008, 0.010, 0.012], C.steel, LOGAM, 8); };
export const isiSuntik = (b) => b.addCylinder(0, 0.5, 0, 0.029, 1, 'y', MERAH, NY(1.5), 16);
/** One loose feather, quill at the origin, points up, 0.16 long. */
export const bulu = (b) => { b.addTube([[0, 0, 0], [0.005, 0.08, 0], [0.02, 0.16, 0]], [0.003, 0.002, 0.001], [0.8, 0.74, 0.62], [0.6, 0, 0], 5); for (const s of [-1, 1]) for (let i = 0; i < 12; i++) { const u = i / 12; b.addLeaf([0.02 * u * u, 0.03 + u * 0.12, 0], [s, 0.9, 0.1], 0.034 * Math.sin(0.5 + u * 2.3), 0.02, mul([0.74, 0.62, 0.46], 0.8 + rnd(i, 2) * 0.4), { flex: 0 }); } };

/* ---------- DNA TUBE ---------- */
export const DNA = { y0: 0.62, y1: 2.22, r: 0.40 };
export function tabungDNA(b) {
  const { y0, y1, r } = DNA;
  b.addLathe(0, 0, [[0.60, 0, GELAP], [0.60, 0.07, GELAP], [0.54, 0.10, KREM], [0.52, 0.44, KREM], [0.56, 0.47, TEMBAGA], [0.56, 0.52, TEMBAGA], [r + 0.05, 0.60, KUNINGAN], [r + 0.03, y0, KUNINGAN], [r - 0.05, y0, GELAP], [0, y0 - 0.01, GELAP]], 48, CAT);
  b.addLathe(0, 0, [[r + 0.03, y1, KUNINGAN], [r + 0.06, y1 + 0.04, KUNINGAN], [r + 0.06, y1 + 0.10, TEMBAGA], [0.34, y1 + 0.24, KREM], [0.16, y1 + 0.32, KREM], [0.07, y1 + 0.34, GELAP], [0.07, y1 + 1.6, GELAP]], 48, CAT); b.addLathe(0, 0, [[0, y1 - 0.01, GELAP], [r + 0.03, y1, GELAP]], 40, CAT);
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.78; strut(b, [Math.cos(a) * (r + 0.035), y0, Math.sin(a) * (r + 0.035)], [Math.cos(a) * (r + 0.035), y1, Math.sin(a) * (r + 0.035)], 0.013, KUNINGAN, LOGAM); }
  for (let i = 0; i < 3; i++) { b.addCylinder(-0.2 + i * 0.12, 0.27, 0.52, 0.042, 0.04, 'z', KUNINGAN, LOGAM, 20); b.addCylinder(-0.2 + i * 0.12, 0.27, 0.542, 0.033, 0.01, 'z', [0.80, 0.76, 0.62], NY(0.35), 20); b.at([-0.2 + i * 0.12, 0.27, 0.55], { rz: 0.6 - i * 0.7 }, () => b.addBox(0, 0.012, 0, 0.005, 0.026, 0.003, MERAH, KARET)); }
  for (const a of [2.6, 0.6]) b.addTube([[Math.cos(a) * 0.3, y1 + 0.2, Math.sin(a) * 0.3], [Math.cos(a) * 0.72, y1 + 0.3, Math.sin(a) * 0.72], [Math.cos(a) * 0.80, 1.4, Math.sin(a) * 0.80], [Math.cos(a) * 0.66, 0.4, Math.sin(a) * 0.66], [Math.cos(a) * 0.5, 0.3, Math.sin(a) * 0.5]], 0.024, a > 1 ? TEMBAGA : TOSKA, LOGAM, 10);
}
export const lampuDNA = (b) => { for (const y of [DNA.y0 + 0.005, DNA.y1 - 0.02]) b.addLathe(0, 0, [[0.34, y, [1, 1, 1], NY(1.1)], [0.36, y + 0.008, [1, 1, 1], NY(1.1)], [0.31, y + 0.012, [1, 1, 1], NY(1.1)]], 40); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; b.addSphere(Math.cos(a) * 0.565, 0.495, Math.sin(a) * 0.565, 0.02, 0.02, 0.02, [1, 1, 1], NY(1.3), 10, 8); } };
/** Glass: additive, brightest on the left and right edge like a real cylinder. */
export const kaca = (b) => { for (const [a, w, k] of [[0.35, 0.10, 0.5], [2.72, 0.16, 0.6], [2.35, 0.03, 0.8], [0.75, 0.03, 0.7]]) { const n = 5; for (let i = 0; i < n; i++) { const p = a - w + 2 * w * i / n, q = a - w + 2 * w * (i + 1) / n, P = (g, y) => [Math.cos(g) * DNA.r, y, Math.sin(g) * DNA.r]; b.addQuad(P(q, DNA.y0), P(p, DNA.y0), P(p, DNA.y1), P(q, DNA.y1), [0, 0, 1], [0.55, 0.80, 0.78], [1, 0, k * Math.sin(Math.PI * (i + 0.5) / n)]); } } };
export const butir = (col, k = 1.25) => (b) => b.addSphere(0, 0, 0, 1, 1, 1, col, NY(k), 14, 10);
export const batangDNA = (col, k = 1.0) => (b) => b.addTube([[0, 0, 0], [1, 0, 0]], 1, col, NY(k), 10);
export const untai = (col, k = 0.9) => (b) => b.addCylinder(0, 0, 0.5, 1, 1, 'z', col, NY(k), 10);
export const keping = (b) => b.addRock(0, 0, 0, 1, 1, 1, [0.46, 0.34, 0.22], 3, 6, 4);
/** Helix inside the DNA tube. dna = present, debu = crumbles bottom-up, rusak = gaps, isi = chicken pieces fly in, hijau = success. */
export function drawDNA({ draw, mesh, life, at }, [X, Y, Z], { dna = 1, debu = 0, rusak = 0, isi = 0, hijau = 0 }, t) {
  if (dna < 0.01) return; const n = 22, H = 1.36, R = 0.215, y0 = Y + DNA.y0 + 0.12, sm = (v) => { const u = Math.max(0, Math.min(1, v)); return u * u * (3 - 2 * u); }, spin = t * 0.7, ujung = {};
  for (let i = 0; i < n; i++) {
    const a = spin + i * 0.52, y = y0 + (i + 0.5) / n * H, tampil = sm(dna * 1.6 - i / n * 0.6), lob = [3, 4, 5, 9, 10, 14, 15, 16, 19].includes(i);
    const gugur = Math.max(0, Math.min(1, debu * 1.75 - (rnd(i, 5) * 0.35 + (1 - i / n) * 0.4))), emas = lob && rusak > 0.5, masuk = emas ? sm(isi * 1.7 - [3, 4, 5, 9, 10, 14, 15, 16, 19].indexOf(i) * 0.078) : 1;
    if (gugur < 0.02) {
      if (masuk < 0.01) continue; const k = emas ? 'emas' : 'merah', far = (1 - masuk) * 1.3, pop = 1 + 0.7 * Math.sin(Math.PI * masuk) * (emas ? 1 : 0);
      for (const s of [0, Math.PI]) { const q = a + s, r = R + far, yy = y + (1 - masuk) * 0.5 * Math.sin(i * 2 + s), jit = debu > 0.01 ? Math.sin(t * 60 + i) * 0.006 : 0; const P = [X + Math.cos(q) * r + jit, yy, Z + Math.sin(q) * r], O = ujung[s]; draw(mesh[`butir_${k}`], at(...P, { s: 0.043 * tampil * pop })); if (O && O.i === i - 1 && masuk > 0.97) { const d = P.map((v, j) => v - O.P[j]), L = Math.hypot(...d); draw(mesh[emas ? 'untai_emas' : 'untai_merah'], at(...O.P, { ry: Math.atan2(d[0], d[2]), rx: -Math.asin(d[1] / L), s: [0.02 * tampil, 0.02 * tampil, L] })); } if (masuk > 0.97) ujung[s] = { i, P };  draw(mesh[`batang_${k}${s ? 'B' : ''}`], at(X + Math.cos(q) * (0.0 + far), yy, Z + Math.sin(q) * far, { ry: -q, s: [R * 0.96 * tampil, 0.017 * pop, 0.017 * pop] })); if (emas && masuk < 0.98) life.halo(draw, X + Math.cos(q) * r, yy, Z + Math.sin(q) * r, 0.12, 0.9, EMAS); }
    } else for (let j = 0; j < 9; j++) { // grains fall, bounce outward and settle on the plate as a small heap
      const w = Math.max(0, Math.min(1, gugur * 1.5 - rnd(i * 9 + j, 1) * 0.5)), u = -R + 2 * R * j / 8, fall = w * w, r = Math.abs(u), an = a + (u < 0 ? Math.PI : 0) + (rnd(j, i) - 0.5) * 2.2 * w, rr = r + (0.27 * Math.sqrt(rnd(i * 9 + j, 2)) - r) * w, tumpuk = Y + DNA.y0 + 0.015 + 0.09 * (1 - (rr / 0.3) ** 2) * rnd(i * 9 + j, 3); draw(mesh.keping, at(X + Math.cos(an) * rr, y + (tumpuk - y) * fall, Z + Math.sin(an) * rr, { rx: w * 9 + i, rz: w * 7 + j, s: (0.02 + 0.014 * rnd(j, i + 4)) * (1 - 0.25 * w) })); }
  }
  life.halo(draw, X, y0 + H / 2, Z, 0.62, 0.16 * dna * (1 - debu) * (1 - hijau) + 0.12 * hijau, hijau > 0.5 ? HIJAU : MERAH);
  if (debu > 0.05 && debu < 0.95) for (let i = 0; i < 9; i++) life.halo(draw, X + Math.sin(i * 2.4 + t) * 0.16, y0 + rnd(i, 3) * H * (1.1 - debu), Z + Math.cos(i * 1.7) * 0.14, 0.15 + 0.1 * rnd(i, 4), 0.35 * Math.sin(Math.PI * debu), [0.55, 0.42, 0.28]);
}

/* ---------- INCUBATOR ---------- */
export const INK_Y = 1.18; // top rim
export function inkubator(b) {
  b.addLathe(0, 0, [[0.66, 0, GELAP], [0.68, 0.10, GELAP], [0.60, 0.13, TEMBAGA], [0.66, 0.20, KREM], [0.74, 0.45, KREM], [0.75, 0.72, KREM], [0.70, 0.94, KREM], [0.60, 1.08, mul(KREM, 0.95)], [0.60, 1.10, TEMBAGA], [0.63, 1.13, TEMBAGA], [0.63, INK_Y, TEMBAGA], [0.50, INK_Y, KUNINGAN], [0.46, INK_Y - 0.05, GELAP], [0.44, 0.8, GELAP], [0, 0.8, GELAP]], 64, CAT);
  for (const [y, r] of [[0.33, 0.715], [0.86, 0.735]]) { b.addLathe(0, 0, [[r, y - 0.03, TEMBAGA], [r + 0.022, y - 0.015, TEMBAGA], [r + 0.022, y + 0.015, TEMBAGA], [r, y + 0.03, TEMBAGA]], 64, LOGAM); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; b.addSphere(Math.cos(a) * (r + 0.02), y, Math.sin(a) * (r + 0.02), 0.013, 0.013, 0.013, KUNINGAN, LOGAM, 8, 6); } }
  b.at([0, 0.595, 0.735], { rx: Math.PI / 2 }, () => b.addLathe(0, 0, [[0.23, -0.05, TEMBAGA], [0.23, 0.03, TEMBAGA], [0.19, 0.045, KUNINGAN], [0.17, 0.02, KUNINGAN], [0.165, 0.0, [1, 0.42, 0.08], NY(0.5)], [0.10, 0.01, [1, 0.62, 0.18], NY(1.3)], [0, 0.012, [1, 0.78, 0.34], NY(1.6)]], 36, LOGAM)); b.addSphere(0, 0.585, 0.75, 0.075, 0.105, 0.02, [0.42, 0.16, 0.04], NY(0.5), 20, 14);
  b.addTube([[0.68, 0.3, 0.1], [0.92, 0.32, 0.0], [0.98, 0.34, -0.5], [0.95, 0.5, -1.2], [0.95, 1.1, -2.2]], 0.05, TEMBAGA, LOGAM, 14); b.addTube([[-0.68, 0.3, 0.1], [-0.95, 0.34, 0.05], [-0.98, 0.7, -0.05], [-0.94, 1.6, -0.35], [-0.9, 3.1, -0.4]], 0.055, TEMBAGA, LOGAM, 14); b.addLathe(-0.98, -0.05, [[0.055, 0.66, KUNINGAN], [0.085, 0.67, KUNINGAN], [0.085, 0.73, KUNINGAN], [0.055, 0.74, KUNINGAN]], 18, LOGAM);
  for (const s of [-1, 1]) {
    b.at([s * 0.40, 0.60, 0.63], { ry: s * 0.56 }, () => { b.addCylinder(0, 0.1, 0, 0.062, 0.05, 'z', KUNINGAN, LOGAM, 24); b.addCylinder(0, 0.1, 0.027, 0.05, 0.004, 'z', [0.82, 0.78, 0.64], NY(0.4), 24); b.at([0, 0.1, 0.032], { rz: s * 0.8 }, () => b.addBox(0, 0.018, 0, 0.006, 0.04, 0.003, [0.8, 0.05, 0.02], KARET)); for (let i = 0; i < 3; i++) b.addSphere(-0.04 + i * 0.04, -0.03, 0.01, 0.013, 0.013, 0.01, [AMBER, HIJAU, MERAH][i], NY(1.4), 10, 8); }); }
  b.addLathe(0, 0, [[0.44, 0.85, mul(JERAMI, 0.3)], [0, 0.86, mul(JERAMI, 0.3)]], 24, KARET);
}
/** Half of the dome lid, hinge at the origin (x = 0 edge at +x side of the rim); mirror with ry = PI. */
export const tutup = (b) => { const n = 14, m = 7, R = 0.6, P = (i, j) => { const a = -Math.PI / 2 + i / n * Math.PI, f = j / m * Math.PI / 2; return [Math.cos(a) * Math.cos(f) * R - R, Math.sin(f) * R * 0.62, Math.sin(a) * Math.cos(f) * R]; }; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const p = P(i, j), q = P(i + 1, j), r = P(i + 1, j + 1), s = P(i, j + 1), c = [(p[0] + r[0]) / 2 + R, (p[1] + r[1]) / 2 * 1.5, (p[2] + r[2]) / 2], l = Math.hypot(...c); b.addQuad(p, q, r, s, c.map((v) => v / l), j === 0 || i % 7 === 0 ? TEMBAGA : [0.30, 0.46, 0.40], j === 0 || i % 7 === 0 ? LOGAM : [0.12, 0.35, 0.06]); } };
export const alasTelur = (b) => { b.addLathe(0, 0, [[0.06, -1.0, KUNINGAN], [0.06, -0.10, KUNINGAN], [0.40, -0.07, TEMBAGA], [0.42, -0.01, TEMBAGA], [0.38, 0.0, mul(JERAMI, 0.4)], [0, 0.01, mul(JERAMI, 0.4)]], 32, LOGAM); serak(b, 0.40, 0.05, 260, { r0: 0.1, seed: 31, ring: true, len: 0.2 }); };

/* ---------- MONITOR ---------- */
export function monitor(b) { // wooden cabinet screen, 1.9 x 1.25, bottom of the case at y = 1.15
  box(b, 0, 1.92, -0.12, 2.12, 1.52, 0.34, KAYU2, WD, 0.06); box(b, 0, 1.98, 0.055, 1.94, 1.30, 0.04, KREM, CAT, 0.04); b.addBox(0, 1.98, 0.078, 1.74, 1.10, 0.01, [0.01, 0.05, 0.045], NY(0.8));
  for (let i = 0; i < 9; i++) b.addBox(-0.8 + i * 0.2, 1.98, 0.084, 0.004, 1.08, 0.002, [0.03, 0.20, 0.17], NY(0.6)); for (let i = 0; i < 6; i++) b.addBox(0, 1.48 + i * 0.2, 0.084, 1.72, 0.004, 0.002, [0.03, 0.20, 0.17], NY(0.6));
  for (const x of [-0.9, 0.9]) box(b, x, 0.6, -0.1, 0.12, 1.2, 0.2, KAYU); box(b, 0, 0.82, 0.1, 2.0, 0.07, 0.5, KAYU2); for (let i = 0; i < 26; i++) box(b, -0.55 + (i % 13) * 0.09, 0.87, 0.12 + Math.floor(i / 13) * 0.09, 0.075, 0.03, 0.075, i % 5 ? KREM : TEMBAGA, CAT, 0.01);
  for (const x of [-0.7, -0.55]) b.addCylinder(x, 1.24, 0.06, 0.035, 0.04, 'z', KUNINGAN, LOGAM, 16); b.addTube([[0.8, 2.6, -0.1], [0.9, 2.9, -0.1], [0.7, 3.4, -0.1]], 0.03, GELAP, KARET, 8);
}
const ikon = (b, f, m = NY(1)) => f((x, y, rx, ry, c) => b.addSphere(x, y, 0, rx, ry, 0.004, c, m, 18, 12), (p, q, r, c) => b.addTri([...p, 0.004], [...q, 0.004], [...r, 0.004], c, m, [0, 0, -9]));
export const ikonTrex = (b) => ikon(b, (o, tr) => { const c = MERAH; o(0, 0, 0.13, 0.085, c); o(0.13, 0.12, 0.10, 0.055, c); o(0.07, 0.06, 0.06, 0.075, c); tr([-0.08, 0.05], [-0.08, -0.05], [-0.34, 0.06], c); for (const x of [-0.03, 0.05]) { tr([x - 0.05, -0.02], [x + 0.05, -0.02], [x, -0.17], c); o(x + 0.02, -0.17, 0.04, 0.015, c); } });
export const ikonAyam = (b) => ikon(b, (o, tr) => { const c = EMAS; o(0, 0, 0.11, 0.085, c); o(0.09, 0.10, 0.045, 0.05, c); o(0.06, 0.05, 0.05, 0.07, c); tr([-0.06, 0.05], [-0.06, -0.03], [-0.18, 0.13], c); tr([0.12, 0.12], [0.12, 0.08], [0.18, 0.095], MERAH); o(0.09, 0.155, 0.03, 0.018, MERAH); for (const x of [-0.02, 0.03]) tr([x - 0.01, -0.06], [x + 0.01, -0.06], [x, -0.16], c); });

/* ---------- LAMPS ---------- */
export const lampuPanas = (b) => { b.addLathe(0, 0, [[0.0, 0.02, [1, 0.50, 0.16], NY(2.2)], [0.09, 0.03, [1, 0.42, 0.12], NY(1.8)], [0.11, 0.10, GELAP]].reverse(), 24, CAT); b.addLathe(0, 0, [[0.24, 0, TEMBAGA], [0.25, 0.02, TEMBAGA], [0.20, 0.12, TEMBAGA], [0.08, 0.21, TEMBAGA], [0.05, 0.28, GELAP], [0.012, 0.30, GELAP], [0.012, 3.2, GELAP]], 32, [0.32, 0.55, 0]); };
export const bohlam = (b) => { b.addSphere(0, -0.05, 0, 0.035, 0.045, 0.035, [1, 0.74, 0.36], NY(1.9), 12, 9); b.addCylinder(0, 0.005, 0, 0.018, 0.03, 'y', GELAP, KARET, 10); };
/** Points of the sagging light string. */
export const TALI = Array.from({ length: 15 }, (_, i) => { const u = i / 14, k = (u * 2) % 1; return [-3.4 + u * 6.8, 3.15 - Math.sin(Math.PI * (i === 14 ? 1 : k)) * 0.42, -2.3 + 0.35 * Math.sin(u * 5)]; });
export const tali = (b) => b.addTube(TALI, 0.01, GELAP, KARET, 6);
export const papanTulis = (b) => { box(b, 0, 0, 0, 1.25, 0.85, 0.05, KAYU2); b.addBox(0, 0, 0.028, 1.13, 0.73, 0.01, [0.03, 0.08, 0.065], KARET); const g = [0.75, 0.75, 0.68], S = (p, q, c = g) => strut(b, [...p, 0.036], [...q, 0.036], 0.006, c, KARET, 5); for (let k = 0; k < 2; k++) for (let i = 0; i < 16; i++) { const f = (u) => [-0.42 + Math.sin(u * 0.5 + k * Math.PI) * 0.08, -0.28 + u * 0.035]; S(f(i), f(i + 1), k ? [0.9, 0.35, 0.2] : g); }
  b.at([0.12, 0.10, 0.036], { s: [1.1, 1.1, 0.4] }, () => { const E = (cx, cy, rx, ry) => { for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, c = (i + 1) / 18 * TAU; strut(b, [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, 0], [cx + Math.cos(c) * rx, cy + Math.sin(c) * ry, 0], 0.005, g, KARET, 5); } }; E(0, 0, 0.10, 0.14); }); S([0.32, 0.1], [0.40, 0.1]); S([0.36, 0.06], [0.36, 0.14]); for (let i = 0; i < 4; i++) S([-0.12, -0.12 - i * 0.055], [0.35 - rnd(i, 3) * 0.25, -0.12 - i * 0.055]); };
export const tanggaKayu = (b) => { for (const x of [-0.24, 0.24]) strut(b, [x, 0, 0.5], [x, 3.4, -0.35], 0.032, KAYU2, WD, 6); for (let i = 1; i < 11; i++) { const u = i / 11; strut(b, [-0.24, u * 3.4, 0.5 - u * 0.85], [0.24, u * 3.4, 0.5 - u * 0.85], 0.022, KAYU2, WD, 6); } };
export const garpu = (b) => { strut(b, [0, 0.35, 0], [0, 1.6, -0.1], 0.018, KAYU2, WD, 8); for (const x of [-0.08, 0, 0.08]) b.addTube([[0, 0.38, 0], [x, 0.30, 0.01], [x, 0.0, 0.06]], 0.008, GELAP, LOGAM, 6); };
