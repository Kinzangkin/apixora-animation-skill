// Kit Teluk Kota: gunung kembar yang bisa terbelah, kapal ikan, mercusuar, dermaga, ombak, sinar laser.
import { C, METAL, PAINT, W, mix, mul, rnd, strut } from './parts.js';
import { noise } from './laut_kit.js';
import { sheet } from './bumi_kit.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const fbm = (x, y, z = 0) => noise(x, y, z) * 0.55 + noise(x * 2.1, y * 2.1, z + 3) * 0.28 + noise(x * 4.3, y * 4.3, z + 7) * 0.17;
const ridge = (x, y, s) => 1 - Math.abs(noise(x, y, s) - 0.5) * 2;

// ---------- Gunung kembar ----------
export const GW = 10.5, GD = 7;
/** Garis retak: x sebagai fungsi z, berkelok tajam. */
export const seam = (z) => { const q = z * 1.15 + 40, i = Math.floor(q), f = q - i, k = (n) => (rnd(n, 3) - 0.5) * 1.5; return 0.15 + k(i) * (1 - f) + k(i + 1) * f; };
export function tinggiGunung(x, z) {
  const bell = (a, c, w, d, h) => h * Math.pow(Math.max(0, 1 - Math.hypot((x - a) / w, (z - c) / d)), 1.25);
  const base = Math.max(bell(0.1, -0.3, 7.4, 6.6, 13.6), bell(-4.8, -0.8, 5.6, 6, 7.2), bell(4.9, -0.6, 5.6, 6, 6.6));
  const k = clamp(base / 3);
  return Math.max(-0.4, base + (ridge(x * 0.75, z * 0.75, 2) - 0.6) * 1.9 * k + (ridge(x * 1.9, z * 1.9, 5) - 0.6) * 0.65 * k + (noise(x * 4, z * 4, 8) - 0.5) * 0.22 * k - 0.35);
}
const warnaGunung = (x, y, z) => {
  const n = fbm(x * 0.9, y * 0.7, z * 0.9), rock = mix([0.20, 0.175, 0.155], [0.36, 0.32, 0.27], n), green = mix([0.055, 0.15, 0.05], [0.13, 0.27, 0.075], noise(x * 2.4, z * 2.4));
  return mul(mix(green, rock, ease(4.2, 7.6, y + (n - 0.5) * 4.2)), 0.72 + ridge(x * 1.9, z * 1.9, 5) * 0.42);
};
/** side -1 = belahan kiri, 1 = kanan. Asal = kaki retakan. */
export function belahan(b, side) {
  const nu = 58, nv = 76, edge = side * GW, X = (u, z) => { const s = seam(z); return s + (edge - s) * Math.pow(u, 1.12); }, zz = (v) => GD - v * GD * 2;
  const pos = (u, v) => { const z = zz(v), x = X(u, z); return [x, tinggiGunung(x, z), z]; };
  sheet(b, nu, nv, pos, (u, v) => warnaGunung(...pos(u, v)), [0.94, 0, 0, 'batu'], (p) => [p[0], p[1] - 20, p[2]]);
  // dinding dalam: batu berlapis, bagian dekat permukaan masih membara
  for (let i = 0; i < nv; i++) {
    const za = zz(i / nv), zb = zz((i + 1) / nv), xa = seam(za), xb = seam(zb), ha = tinggiGunung(xa, za), hb = tinggiGunung(xb, zb), n = 12;
    if (Math.max(ha, hb) < 0) continue;
    for (let j = 0; j < n; j++) {
      const f0 = j / n, f1 = (j + 1) / n, P = (x, z, h, f) => [x + side * (noise(z * 2, f * 9) * 0.55) * Math.sin(f * Math.PI), -0.4 + (h + 0.4) * f, z];
      const a = P(xa, za, ha, f0), c = P(xb, zb, hb, f0), d = P(xb, zb, hb, f1), e = P(xa, za, ha, f1), y = (a[1] + d[1]) / 2;
      const layer = 0.5 + 0.5 * Math.sin(y * 4.2 + noise(za, y) * 3), col = mix([0.10, 0.065, 0.05], [0.26, 0.17, 0.12], layer);
      const from = [a[0] + side * 9, a[1], a[2]];
      b.addTri(a, c, d, col, [0.95, 0, 0, 'batu'], from); b.addTri(a, d, e, col, [0.95, 0, 0, 'batu'], from);
    }
  }
}
/** Bibir retakan yang meleleh dan urat bara di dinding dalam. */
export function bibir(b, side) {
  const pts = []; for (let i = 0; i <= 90; i++) { const z = GD - (i / 90) * GD * 2, x = seam(z), h = tinggiGunung(x, z); if (h > 0.05) pts.push([x + side * 0.04, h + 0.02, z]); }
  b.addTube(pts, pts.map((_, i) => 0.045 + rnd(i, side) * 0.05), [1.0, 0.42, 0.08], [0.6, 0, 2.6], 6);
  for (let k = 0; k < 17; k++) { let z = 4.6 - k * 0.52, y = tinggiGunung(seam(z), z); if (y < 1) continue; const p = []; for (let j = 0; j < 7; j++) { p.push([seam(z) + side * noise(z * 2, (y / 9) * 9) * 0.2 - side * 0.03, y, z]); y -= 0.35 + rnd(k, j) * 0.5; z += (rnd(k + 5, j) - 0.5) * 0.5; if (y < 0) break; } if (p.length > 2) b.addTube(p, p.map((_, j) => 0.075 * (1 - j / p.length) + 0.012), [1.0, 0.33, 0.05], [0.6, 0, 2.2], 5); }
}

// ---------- Laut ----------
/** Tinggi ombak yang tersedia: satu mesh per tingkat, karena skala y yang jauh dari 1 merusak arah normal. */
export const TINGKAT = [0.13, 0.17, 0.22, 0.29, 0.38, 0.49, 0.64, 0.82];
/** Petak ombak setinggi `A` yang berulang tiap `L` di kedua arah. */
export const petakOmbak = (A, L, w) => (b) => {
  const T = (Math.PI * 2) / L, WAVES = [[2, 3, 0.20, 0], [-1, 4, 0.20, 1.3], [3, 5, 0.13, 2.6], [-4, 5, 0.10, 4], [5, 3, 0.08, 0.7], [1, 8, 0.09, 3], [-6, 7, 0.055, 5], [8, 4, 0.045, 1], [4, 11, 0.045, 2], [-9, 9, 0.03, 4.4]];
  const h = (x, z) => { let s = 0; for (const [i, j, a, f] of WAVES) { const q = 0.5 + 0.5 * Math.sin((i * x + j * z) * T + f); s += a * (Math.pow(q, 1.7) * 2 - 0.85); } return s; };
  const D = 9;
  b.addGlobe(0, -D, 0, D, (la, lo, d) => { // ditembakkan dari bawah pusat petak: rapat di tengah, normalnya halus
    if (d[1] < 0.05) return null;
    const x = (d[0] * D) / d[1], z = (d[2] * D) / d[1]; if (Math.max(Math.abs(x), Math.abs(z)) > w / 2) return null;
    const k = h(x, z), foam = clamp((k - 0.42) * 2.6 + (noise(x * 4, z * 4) - 0.55) * 1.6) * clamp((k - 0.25) * 4) * clamp(A * 3);
    return { h: ((D + k * A) / d[1]) / D - 1, col: mix(mix([0.010, 0.062, 0.095], [0.035, 0.19, 0.22], clamp(0.38 + k * 0.9)), [0.62, 0.74, 0.76], foam * 0.8) };
  }, 190, 330, [0.30, 0.15, 0]);
};
/** Gumpalan buih putih. */
export const buih = (b) => { for (let i = 0; i < 34; i++) { const a = i * 2.4, r = Math.sqrt(i / 34) * 1.05, q = 0.05 + rnd(i) * 0.13; b.addSphere(Math.cos(a) * r, 0, Math.sin(a) * r * 0.7, q * 1.3, q * 0.28, q, mul([0.60, 0.72, 0.75], 0.85 + rnd(i, 4) * 0.2), [0.8, 0, 0.03], 9, 6); } };

// ---------- Kapal, pelabuhan ----------
/** Kapal ikan 3 m, haluan ke +x, garis air y = 0. */
export function kapalIkan(b, { hull = [0.07, 0.24, 0.42], band = [0.78, 0.76, 0.70], cabin = [0.80, 0.78, 0.72], trim = [0.72, 0.20, 0.06] } = {}) {
  const half = (u) => 0.46 * Math.pow(Math.sin(Math.PI * clamp(0.18 + u * 0.82)), 0.62), sheer = (u) => 0.40 + 0.34 * Math.pow(Math.max(0, u - 0.35) / 0.65, 2) + 0.06 * (1 - u), X = (u) => -1.4 + u * 2.95;
  for (const s of [-1, 1]) sheet(b, 26, 8, (u, v) => { const y = -0.28 + (sheer(u) + 0.28) * v; return [X(u) + (v - 0.5) * 0.22 * u, y, s * half(u) * (0.30 + 0.70 * Math.pow(v, 0.55))]; }, (u, v) => (v < 0.36 ? [0.42, 0.07, 0.04] : v > 0.84 ? band : mul(hull, 0.85 + rnd(Math.round(u * 26), 2) * 0.25)), [0.42, 0.1, 0, 'plester'], [0, 0.1, 0]);
  sheet(b, 18, 2, (u, v) => [X(u) * 0.97, sheer(u) - 0.09, (v - 0.5) * 2 * half(u) * 0.95], () => [0.34, 0.21, 0.11], [0.8, 0, 0, 'kayu'], [0, -5, 0]);
  b.addBox(-1.41, 0.06, 0, 0.03, 0.62, 0.5, hull, [0.42, 0.1, 0, 'plester']);
  for (const s of [-1, 1]) b.addTube(Array.from({ length: 15 }, (_, i) => { const u = i / 14; return [X(u) + 0.11 * u, sheer(u) + 0.02, s * half(u)]; }), Array(15).fill(0.028), C.wood, W, 7);
  // kabin
  b.addBevelBox(-0.62, 0.66, 0, 0.80, 0.66, 0.60, cabin, PAINT, 0.05); b.addBevelBox(-0.60, 1.03, 0, 0.98, 0.07, 0.76, trim, PAINT, 0.02);
  for (const s of [-1, 1]) for (const x of [-0.82, -0.44]) { b.addBox(x, 0.76, s * 0.303, 0.24, 0.22, 0.012, C.iron, METAL); b.addBox(x, 0.76, s * 0.309, 0.19, 0.17, 0.012, [1, 0.72, 0.36], [0.3, 0, 0.7]); }
  b.addBox(-0.215, 0.78, 0, 0.012, 0.24, 0.44, [0.10, 0.19, 0.24], [0.1, 0.4, 0]);
  // tiang, derek jaring, lampu
  strut(b, [0.12, 0.35, 0], [0.12, 1.95, 0], 0.030, [0.70, 0.68, 0.62]); strut(b, [0.12, 0.75, 0], [1.05, 1.50, 0], 0.022, [0.70, 0.45, 0.08]); strut(b, [0.12, 1.88, 0], [1.05, 1.50, 0], 0.007, C.iron); strut(b, [0.12, 1.88, 0], [-0.98, 1.06, 0], 0.007, C.iron); strut(b, [0.12, 1.88, 0], [1.42, 0.72, 0], 0.007, C.iron);
  b.addSphere(0.12, 1.98, 0, 0.05, 0.05, 0.05, [1, 0.8, 0.45], [0.3, 0, 1.8], 10, 7); b.addTri([0.12, 1.80, 0.004], [0.12, 1.56, 0.004], [-0.26, 1.66, 0.004], [0.75, 0.10, 0.06], [0.9, 0, 0], [0.12, 1.6, -1]); b.addTri([0.12, 1.80, -0.004], [0.12, 1.56, -0.004], [-0.26, 1.66, -0.004], [0.75, 0.10, 0.06], [0.9, 0, 0], [0.12, 1.6, 1]);
  for (let i = 0; i < 9; i++) b.addSphere(0.35 + rnd(i) * 0.5, 0.42 + rnd(i, 2) * 0.12, (rnd(i, 3) - 0.5) * 0.4, 0.13, 0.09, 0.12, mix([0.06, 0.26, 0.20], [0.10, 0.36, 0.28], rnd(i, 5)), [0.98, 0, 0], 9, 6);
  for (let i = 0; i < 6; i++) b.addSphere(0.42 + rnd(i, 7) * 0.4, 0.55, (rnd(i, 8) - 0.5) * 0.4, 0.045, 0.045, 0.045, [0.85, 0.30, 0.05], PAINT, 9, 6);
  for (const x of [-0.9, -0.1, 0.7]) for (const s of [-1, 1]) b.at([x, 0.20, s * half((x + 1.4) / 2.95) * 0.97], { rx: Math.PI / 2 }, () => b.addLathe(0, 0, [[0.05, -0.03, C.iron], [0.11, -0.03, C.iron], [0.11, 0.03, C.iron], [0.05, 0.03, C.iron]], 14, [0.9, 0, 0]));
}
/** Mercusuar 4.6 m: badan bergaris, balkon, ruang lampu. */
export function mercusuar(b) {
  b.surface('batu', () => { for (let i = 0; i < 11; i++) { const a = i * 0.571; b.addRock(Math.cos(a) * 1.0, -0.12, Math.sin(a) * 1.0, 0.55, 0.42, 0.5, [0.24, 0.22, 0.20], i + 2); } });
  const R = (y) => 0.62 - y * 0.075, prof = []; for (let i = 0; i <= 5; i++) { const c = i % 2 ? [0.62, 0.09, 0.05] : [0.78, 0.76, 0.72], y = i * 0.6; prof.push([R(y), 0.2 + y, c], [R(y + 0.6), 0.2 + y + 0.6, c]); }
  b.addLathe(0, 0, prof, 32, [0.6, 0, 0, 'plester']);
  b.addLathe(0, 0, [[0.36, 3.72, C.iron], [0.56, 3.84, C.iron], [0.56, 3.90, C.iron], [0, 3.90, C.iron]], 28, METAL);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; strut(b, [Math.cos(a) * 0.52, 3.9, Math.sin(a) * 0.52], [Math.cos(a) * 0.52, 4.16, Math.sin(a) * 0.52], 0.012, C.iron); }
  b.addLathe(0, 0, [[0.50, 4.15, C.iron], [0.54, 4.15, C.iron], [0.54, 4.18, C.iron], [0.50, 4.18, C.iron]], 28, METAL);
  b.addLathe(0, 0, [[0.17, 3.9, [1, 0.84, 0.5]], [0.17, 4.42, [1, 0.84, 0.5]]], 18, [0.2, 0, 1.5]);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; strut(b, [Math.cos(a) * 0.29, 3.9, Math.sin(a) * 0.29], [Math.cos(a) * 0.29, 4.5, Math.sin(a) * 0.29], 0.016, C.iron); }
  b.addLathe(0, 0, [[0.40, 4.48, [0.45, 0.07, 0.04]], [0.30, 4.66, [0.55, 0.08, 0.05]], [0.05, 4.86, [0.62, 0.10, 0.06]], [0.03, 5.05, C.iron], [0, 5.07, C.iron]], 28, PAINT);
  b.addBevelBox(0, 0.52, 0.60, 0.30, 0.62, 0.08, [0.10, 0.24, 0.28], PAINT, 0.02); for (const y of [1.55, 2.6]) b.addBox(0, y, R(y - 0.2) + 0.005, 0.15, 0.24, 0.03, [1, 0.72, 0.36], [0.3, 0, 0.6]);
}
/** Dermaga kayu kecil di atas tiang, memanjang ke +z dari asal. */
export function dermagaKecil(b, { L = 5, w = 0.9 } = {}) {
  const n = Math.round(L / 0.17);
  for (let i = 0; i < n; i++) b.addBox((rnd(i) - 0.5) * 0.05, 0, (i + 0.5) * (L / n), w, 0.05, L / n - 0.025, mul([0.36, 0.23, 0.13], 0.75 + rnd(i, 2) * 0.45), W);
  for (let z = 0.1; z < L; z += 0.9) for (const s of [-1, 1]) { b.addCylinder(s * w * 0.46, -0.32, z, 0.055, 1.0, 'y', [0.20, 0.13, 0.08], W, 10); }
}
/** Derek pelabuhan 3.6 m. */
export function derekPelabuhan(b, { col = [0.75, 0.30, 0.04] } = {}) {
  for (const x of [-0.5, 0.5]) for (const z of [-0.4, 0.4]) { strut(b, [x, 0, z], [x * 0.7, 2.3, z * 0.7], 0.055, col, PAINT); }
  for (const y of [0.9, 1.7]) for (const s of [-1, 1]) { strut(b, [-0.45, y, s * 0.36], [0.45, y, s * 0.36], 0.03, col, PAINT); strut(b, [s * 0.45, y, -0.36], [s * 0.45, y, 0.36], 0.03, col, PAINT); }
  b.addBevelBox(0, 2.42, 0, 1.0, 0.22, 0.8, mul(col, 0.8), PAINT, 0.03); b.addBevelBox(-0.35, 2.72, 0, 0.5, 0.42, 0.5, [0.76, 0.75, 0.70], PAINT, 0.03); b.addBox(-0.09, 2.76, 0, 0.012, 0.22, 0.36, [0.1, 0.2, 0.26], [0.1, 0.4, 0]);
  strut(b, [-0.9, 2.95, 0], [2.6, 3.35, 0], 0.06, col, PAINT); strut(b, [0.1, 2.5, 0], [0.1, 3.75, 0], 0.045, col, PAINT); strut(b, [0.1, 3.7, 0], [2.5, 3.36, 0], 0.013, C.iron); strut(b, [0.1, 3.7, 0], [-0.9, 2.97, 0], 0.013, C.iron); b.addBevelBox(-0.85, 2.82, 0, 0.42, 0.36, 0.46, [0.24, 0.24, 0.26], [0.9, 0, 0, 'beton'], 0.03);
  strut(b, [2.4, 3.3, 0], [2.4, 1.7, 0], 0.010, C.iron); b.addBevelBox(2.4, 1.55, 0, 0.5, 0.3, 0.3, [0.10, 0.34, 0.40], PAINT, 0.02);
}
/** Tonggak tambat besi seukuran manusia. */
export function tambatan(b) { b.addLathe(0, 0, [[0.20, 0, C.iron], [0.20, 0.05, C.iron], [0.12, 0.09, C.iron], [0.11, 0.34, C.iron], [0.19, 0.40, [0.09, 0.10, 0.12]], [0.19, 0.48, [0.09, 0.10, 0.12]], [0, 0.53, [0.09, 0.10, 0.12]]], 24, [0.5, 0.5, 0]); for (let i = 0; i < 3; i++) b.addLathe(0, 0, [[0.115, 0.13 + i * 0.05, [0.5, 0.40, 0.24]], [0.155, 0.155 + i * 0.05, [0.62, 0.50, 0.30]], [0.115, 0.18 + i * 0.05, [0.5, 0.40, 0.24]]], 20, [0.95, 0, 0]); }

// ---------- Laser ----------
/** Matriks untuk mesh satuan yang memanjang di +y: dari a ke b dengan jari-jari r. */
export function sepanjang(a, c, r) {
  const d = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], l = Math.hypot(...d) || 1e-4, n = d.map((v) => v / l), h = Math.abs(n[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0];
  const s = [h[1] * n[2] - h[2] * n[1], h[2] * n[0] - h[0] * n[2], h[0] * n[1] - h[1] * n[0]], q = Math.hypot(...s), x = s.map((v) => v / q), z = [x[1] * n[2] - x[2] * n[1], x[2] * n[0] - x[0] * n[2], x[0] * n[1] - x[1] * n[0]];
  return new Float32Array([...x.map((v) => v * r), 0, ...d, 0, ...z.map((v) => v * r), 0, ...a, 1]);
}
export const batangSinar = (col) => (b) => b.addLathe(0, 0, [[0.55, 0, col], [1, 0.03, col], [1, 0.06, col], [1, 0.5, col], [1, 1, col]], 24, [1, 0, 1]);
/** Pilin energi yang membelit sinar. Dibuat sepanjang PILIN_L lalu dimampatkan ke y 0..1, supaya tabungnya tidak melar menembus pangkal sinar. */
export const PILIN_L = 45;
export const pilin = (col) => (b) => { for (const k of [0, Math.PI]) b.addTube(Array.from({ length: 241 }, (_, i) => { const a = k + i * 0.21, e = Math.min(1, 0.25 + i / 60); return [Math.cos(a) * e, 0.5 + (i / 240) * (PILIN_L - 1), Math.sin(a) * e]; }), Array.from({ length: 241 }, (_, i) => 0.09 * Math.min(1, 0.2 + i / 40)), col, [1, 0, 1], 5); };
