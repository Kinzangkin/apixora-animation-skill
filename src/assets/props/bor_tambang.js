// Terowongan tambang yang terbelah (dunia bor_lubang, 4 km): dinding batu diterangi lampu gantung, rangka kayu, rel, lori emas.
// Cahaya lampu dipanggang sebagai emissive kecil karena mesin hanya punya 4 lampu.
import { C, METAL, PAINT, mul, rnd, strut, torus } from './parts.js';

const ROCK = [0.24, 0.175, 0.135], WOOD = [0.36, 0.215, 0.105], RAIL = [0.40, 0.38, 0.37], GOLD = [0.95, 0.62, 0.14], D = 2.3, FLAT = [0.8, 0, 0];

/** Lori tambang: bak miring berpelat, bingkai, 4 roda berjari, isi bijih emas. */
export function lori(b, e = 0.05) {
  const body = [0.17, 0.33, 0.34], M = [0.5, 0.2, e, 'logam'], h = 0.62, y0 = 0.30, w0 = 0.40, w1 = 0.56, d0 = 0.26, d1 = 0.38, P = (x, y, z) => [x, y, z];
  const side = (A, B, Cc, Dd, n) => b.addQuad(A, B, Cc, Dd, n, body, M);
  side(P(-w0, y0, d0), P(w0, y0, d0), P(w1, y0 + h, d1), P(-w1, y0 + h, d1), [0, -0.2, 1]); side(P(w0, y0, d0), P(w0, y0, -d0), P(w1, y0 + h, -d1), P(w1, y0 + h, d1), [1, -0.2, 0]); side(P(-w0, y0, -d0), P(-w0, y0, d0), P(-w1, y0 + h, d1), P(-w1, y0 + h, -d1), [-1, -0.2, 0]);
  const rim = [[-w1, d1], [w1, d1], [w1, -d1], [-w1, -d1]]; rim.forEach(([x, z], i) => { const q = rim[(i + 1) % 4]; strut(b, [x, y0 + h, z], [q[0], y0 + h, q[1]], 0.026, C.iron, METAL, 8); });
  for (const x of [-0.45, 0, 0.45]) { strut(b, [x * 0.86, y0, d0 + 0.01], [x * 1.18, y0 + h, d1 + 0.01], 0.016, C.iron, METAL, 6); for (const k of [0.2, 0.5, 0.8]) b.addSphere(x * (0.86 + 0.32 * k) + 0.05, y0 + h * k, d0 + (d1 - d0) * k + 0.012, 0.012, 0.012, 0.010, C.steel, METAL, 7, 5); }
  b.addBevelBox(0, y0 - 0.05, 0, 0.98, 0.09, 0.42, C.iron, METAL, 0.015); for (const x of [-0.53, 0.53]) b.addBevelBox(x, y0 - 0.05, 0, 0.09, 0.07, 0.09, [0.62, 0.36, 0.05], PAINT, 0.01);
  for (const x of [-0.29, 0.29]) for (const z of [-0.25, 0.25]) { torus(b, x, 0.14, z, 0.115, 0.024, [0.20, 0.19, 0.19], METAL, 22); b.addCylinder(x, 0.14, z + 0.01, 0.034, 0.07, 'z', C.steel, METAL, 12); for (let k = 0; k < 5; k++) strut(b, [x, 0.14, z + 0.01], [x + Math.cos(k * 1.2566) * 0.11, 0.14 + Math.sin(k * 1.2566) * 0.11, z + 0.01], 0.010, C.iron, METAL, 5); }
  for (let i = 0; i < 30; i++) { const a = rnd(i, 1) * 6.28, q = Math.sqrt(rnd(i, 2)), r = 0.06 + rnd(i, 3) * 0.08; b.addRock(Math.cos(a) * q * 0.44, y0 + h + 0.02 + (1 - q) * 0.16, Math.sin(a) * q * 0.28, r * 1.15, r * 0.85, r, i % 3 ? mul([0.24, 0.20, 0.20], 1.2) : GOLD, i + 4, 7, 5); }
}

/** Satu rangka penyangga: dua tiang kayu, balok atas, siku, pelat baut. */
function rangka(b, x, y0, y1, z, e, seed) {
  const M = [0.78, 0, e, 'kayu'], c = (i) => mul(WOOD, 0.8 + rnd(seed, i) * 0.4);
  for (const zz of [z, z - 1.75]) { b.addBevelBox(x, (y0 + y1) / 2 - 0.05, zz, 0.17, y1 - y0 - 0.1, 0.17, c(1 + zz), M, 0.022); b.addBevelBox(x, y1 - 0.42, zz, 0.21, 0.05, 0.21, C.iron, METAL, 0.01); }
  b.addBevelBox(x, y1 - 0.10, z - 0.88, 0.21, 0.20, 2.0, c(3), M, 0.025);
}

/** hole = [x0, x1, y0, y1]. i = 0 kanan (utama), 1 kiri. Mulutnya ada di bidang potong z = 0. */
export function BOR_TEROWONGAN(b, place, [x0, x1, y0, y1], i) {
  const s = i ? -1 : 1, near = i ? x1 : x0, far = i ? x0 : x1, lamps = i ? [-3.3, -6.2, -9.1] : [2.75, 5.6, 8.4], w = x1 - x0, h = y1 - y0, n = Math.round(w / 0.36), m = 7, Z = -D;
  const glow = (x, y, z) => { let e = 0.012; for (const L of lamps) e = Math.max(e, 0.30 / (1 + 0.9 * ((x - L) ** 2 + (y - y1 + 0.55) ** 2 + (z + 0.95) ** 2))); return e; }, fade = (x) => Math.max(0.25, 1 - Math.max(0, Math.abs(x) - 7) * 0.12);
  const jag = (a, q, k) => (rnd(a * 3 + i * 97, q + k * 41) - 0.5) * 0.22, warm = (c, x, a, q) => mul([c[0] * 1.12, c[1], c[2] * 0.86], (0.74 + rnd(a + i * 50, q + 11) * 0.5) * fade(x));
  const quad = (A, B, Cc, Dd, col, from) => { const mx = (A[0] + Cc[0]) / 2, e = glow(mx, (A[1] + Cc[1]) / 2, (A[2] + Cc[2]) / 2) * fade(mx), M = [0.9, 0, e, 'batu']; b.addTri(A, B, Cc, col, M, from); b.addTri(A, Cc, Dd, col, M, from); };
  for (let a = 0; a < n; a++) {
    const X = (k) => x0 + (k / n) * w, xa = X(a), xb = X(a + 1), mx = (xa + xb) / 2;
    for (let q = 0; q < m; q++) { const Y = (k) => y0 + (k / m) * h, V = (k, l) => [X(k), Y(l), Z + jag(k, l, 1)]; quad(V(a, q), V(a + 1, q), V(a + 1, q + 1), V(a, q + 1), warm(ROCK, mx, a, q), [mx, Y(q), -9]); }
    for (let q = 0; q < 6; q++) { const zz = (k) => (k / 6) * Z, U = (k, l) => [X(k), y1 + (l ? jag(k, l, 2) * 0.7 - 0.02 : 0), zz(l) + (l === 6 ? jag(k, 7, 1) : 0)], Fl = (k, l) => [X(k), y0 + 0.055, zz(l)]; quad(U(a, q), U(a + 1, q), U(a + 1, q + 1), U(a, q + 1), warm(mul(ROCK, 0.85), mx, a, q + 20), [mx, 60, 0]); quad(Fl(a, q), Fl(a + 1, q), Fl(a + 1, q + 1), Fl(a, q + 1), warm([0.25, 0.185, 0.135], mx, a, q + 30), [mx, -60, 0]); }
  }
  for (const [X, d] of [[near, s], [far, -s]]) for (let q = 0; q < m; q++) for (let k = 0; k < 6; k++) { const Y = (l) => y0 + (l / m) * h, zz = (l) => (l / 6) * Z, V = (u, l) => [X + d * (l ? 0.05 + rnd(u, l + 60) * 0.10 : 0), Y(u), zz(l)]; quad(V(q, k), V(q, k + 1), V(q + 1, k + 1), V(q + 1, k), warm(ROCK, X, q, k), [X - d * 9, Y(q), -1]); }
  b.addBox((x0 + x1) / 2, y0 + 0.025, -0.02, w, 0.07, 0.10, [0.20, 0.145, 0.105], [0.9, 0, 0.03, 'tanah']);
  for (let k = 0, x = near + s * 0.42; Math.abs(x) < Math.abs(far) - 0.2; x += s * 1.9, k++) rangka(b, x, y0 + 0.05, y1, -0.16, 0.05, k + i * 9);
  for (let k = 0; k < w / 0.5; k++) { const x = x0 + 0.2 + k * 0.5; b.addBevelBox(x, y0 + 0.075, -1.28, 0.16, 0.05, 0.86, mul(WOOD, 0.5 + rnd(k, 5) * 0.3), [0.85, 0, 0.03, 'kayu'], 0.01); }
  for (const z of [-1.53, -1.03]) { b.addBevelBox((x0 + x1) / 2, y0 + 0.135, z, w - 0.1, 0.03, 0.05, RAIL, [0.3, 0.6, 0.05, 'logam'], 0.008); b.addBevelBox((x0 + x1) / 2, y0 + 0.108, z, w - 0.1, 0.04, 0.022, mul(RAIL, 0.5), METAL, 0.005); }
  // Kabel dan lampu kurung
  const p = []; for (let k = 0; k <= 40; k++) { const x = x0 + 0.1 + (k / 40) * (w - 0.2); p.push([x, y1 - 0.26 - 0.07 * Math.abs(Math.sin(x * 1.65)), -0.95]); } b.addTube(p, 0.012, [0.04, 0.035, 0.035], FLAT, 6);
  for (const x of lamps) { strut(b, [x, y1 - 0.08, -0.95], [x, y1 - 0.42, -0.95], 0.010, C.iron, METAL, 6); b.addLathe(x, -0.95, [[0.15, y1 - 0.52, [0.08, 0.26, 0.24]], [0.06, y1 - 0.42, [0.08, 0.26, 0.24]], [0, y1 - 0.40, [0.08, 0.26, 0.24]]], 18, PAINT); b.addSphere(x, y1 - 0.54, -0.95, 0.055, 0.065, 0.055, [1, 0.76, 0.40], [0.2, 0, 2.2], 12, 8); }
  // Emas di dinding belakang
  for (let k = 0; k < 9; k++) { let x = near + s * (0.5 + rnd(k, 71 + i) * (w - 2)), y = y0 + 0.5 + rnd(k, 72) * (h - 1); const v = []; for (let j = 0; j < 7; j++) { v.push([x, y, Z + 0.10]); x += 0.15 + rnd(k * 9 + j, 73) * 0.12; y += (rnd(k * 7 + j, 74) - 0.5) * 0.28; } b.addTube(v, [0.006, 0.03, 0.05, 0.035, 0.045, 0.025, 0.004], GOLD, [0.25, 0.6, 0.14], 6); }
  if (i === 0) {
    b.at([3.55, y0 + 0.15, -1.28], {}, () => lori(b)); place(b, 'peti', [6.8, y0 + 0.06, -0.75], { s: 0.7, ry: 0.2 }); place(b, 'tong', [7.6, y0 + 0.06, -0.8], { s: 0.7 });
    // Beliung bersandar dan helm di peti
    b.at([1.98, y0 + 0.06, -0.42], { rz: -0.16 }, () => { b.addTube([[0, 0, 0], [0, 0.45, 0], [0, 0.88, 0]], 0.022, WOOD, undefined, 8); b.addTube([[-0.27, 0.77, 0], [-0.12, 0.87, 0], [0, 0.89, 0], [0.12, 0.87, 0], [0.27, 0.77, 0]], [0.006, 0.024, 0.032, 0.024, 0.006], RAIL, [0.3, 0.5, 0.04, 'logam'], 8); });
  } else b.at([-4.4, y0 + 0.15, -1.28], {}, () => lori(b));
}
