// Benda dapur sehari-hari dilihat oleh tokoh setinggi 5 mm: 1 meter dunia = sekitar 3 mm asli.
// Butir nasi, gula, tetes air, kain lap, remah, gumpal debu, sandal jepit, celah dinding, koin, korek api.
import { noise } from './laut_kit.js';
import { C, METAL, mix, mul, rnd } from './parts.js';

const TAU = Math.PI * 2, fr = (v) => v - Math.floor(v), halus = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const KAIN = [0.95, 0, 0, 'polos'];

/** Permukaan dari fungsi tinggi, nx x nz petak. f(x, z) -> [x, y, z, warna]; normal halus. */
export function hamparan(b, x0, x1, z0, z1, nx, nz, f, mat = KAIN) {
  const G = []; for (let i = 0; i <= nx; i++) { G.push([]); for (let j = 0; j <= nz; j++) G[i].push(f(x0 + ((x1 - x0) * i) / nx, z0 + ((z1 - z0) * j) / nz)); }
  b.addSheet(G, mat);
}
/** Butir nasi 2.2 m, pusat di origin, memanjang x: ujung bertakik, permukaan mengilap agak bening. */
export const butirNasi = (seed = 1, matang = true) => (b) => b.at([0, 0, 0], { s: [1.12, 0.40, 0.43] }, () => b.addGlobe(0, 0, 0, 1, (la, lo, d) => {
  const n = noise(d[0] * 3 + seed, d[1] * 3, d[2] * 3), alur = 0.045 * Math.max(0, 1 - Math.abs(d[2]) * 5) * (d[1] > 0 ? 1 : 0), takik = 0.16 * halus(0.86, 1, d[0]) * halus(0.1, 0.7, d[1]);
  return { h: (n - 0.5) * 0.12 - alur - takik + 0.02 * noise(d[0] * 12, d[1] * 12, d[2] * 12 + seed), col: mul(mix([0.80, 0.77, 0.68], [0.66, 0.60, 0.46], halus(0.7, 1, Math.abs(d[0])) * 0.7), 0.90 + n * 0.16) };
}, 56, 34, [matang ? 0.20 : 0.5, 0, 0.035, 'polos']));
/** Kristal gula: kubus terpancung miring, bening keputihan. */
export function kristal(b, x, y, z, s, seed) { b.at([x, y, z], { ry: rnd(seed) * 6, rx: (rnd(seed, 1) - 0.5) * 1.4, rz: (rnd(seed, 2) - 0.5) * 1.4 }, () => { b.addBevelBox(0, 0, 0, s, s * (0.75 + rnd(seed, 3) * 0.5), s * (0.8 + rnd(seed, 4) * 0.4), mul([0.76, 0.79, 0.84], 0.82 + rnd(seed, 5) * 0.24), [0.08, 0.12, 0.05 + rnd(seed, 7) * 0.10, 'polos'], s * 0.13); }); }
/** Gundukan gula radius r. */
export function gundukGula(b, r = 2.4, h = 1.7, seed = 1) {
  b.at([0, 0, 0], { s: [r * 0.92, h * 0.9, r * 0.92] }, () => b.addGlobe(0, 0, 0, 1, (la, lo, d) => (d[1] < -0.1 ? null : { h: -0.18 * d[1] ** 2 + 0.06 * noise(d[0] * 9, d[1] * 9, d[2] * 9), col: [0.50, 0.52, 0.56] }), 40, 26, [0.5, 0, 0, 'polos']));
  for (let i = 0; i < 520; i++) { const a = i * 2.39996, q = Math.sqrt((i + 0.5) / 520) * 1.12, y = h * 0.74 * Math.max(0, Math.cos(Math.min(1, q) * 1.45)) ** 1.1; kristal(b, Math.cos(a) * q * r, y + 0.05, Math.sin(a) * q * r, 0.17 + rnd(i, seed) * 0.17, i + seed * 1000); }
  for (let i = 0; i < 70; i++) { const a = rnd(i, seed + 8) * TAU, q = r * (1.1 + rnd(i, seed + 9) ** 2 * 1.5); kristal(b, Math.cos(a) * q, 0.09, Math.sin(a) * q, 0.14 + rnd(i, seed + 3) * 0.14, i + 9000); }
}
/** Tetes air radius 1 di atas permukaan (y 0), agak pipih, alas menempel. Gambar dengan { kaca }. */
export const tetes = (b) => b.addGlobe(0, 0.72, 0, 1, (la, lo, d) => { const y = d[1]; return { h: y < 0 ? (y < -0.72 ? 0.72 / -y - 1 : 0.05 * -y) : -0.10 * y * y, col: [0.34, 0.60, 0.78] }; }, 72, 48, [0.05, 0, 0, 'polos']);
/** Gumpalan air bebas radius 1, tidak rata. */
export const gumpal = (seed) => (b) => b.addGlobe(0, 0, 0, 1, (la, lo, d) => ({ h: (noise(d[0] * 1.6 + seed, d[1] * 1.6, d[2] * 1.6) - 0.5) * 0.30, col: [0.34, 0.60, 0.78] }), 48, 32, [0.05, 0, 0, 'polos']);
/** Bayangan bening di alas tetes: genangan gelap dengan titik terang terkumpul. */
export const alasTetes = (b) => { b.addLathe(0, 0, [[1.02, 0.004, [0.20, 0.10, 0.045]], [0.92, 0.010, [0.15, 0.07, 0.03]], [0, 0.012, [0.17, 0.085, 0.035]]], 48, [0.12, 0, 0, 'polos']); b.addLathe(-0.22, -0.12, [[0.40, 0.014, [0.30, 0.16, 0.07]], [0.20, 0.016, [0.55, 0.34, 0.16]], [0, 0.017, [0.70, 0.48, 0.26]]], 28, [0.4, 0, 0.12, 'polos']); };

/** Tinggi kain lap di (x, z); kain w x d, tepi depan di z = +d/2, terlipat dua dengan kerutan. */
export const tinggiKain = (x, z, w = 15, d = 11) => { const ex = halus(w / 2, w / 2 - 0.8, Math.abs(x)), ez = halus(d / 2, d / 2 - 0.9, Math.abs(z)), k = noise(x * 0.32 + 4, z * 0.30, 2), r = Math.abs(noise(x * 0.42, z * 0.16 + 7, 5) - 0.5); return 0.02 + ex * ez * (0.62 + k * 0.75 + Math.max(0, 0.20 - r) * 2.6); };
const tenun = (x, z) => 0.045 * (Math.sin(x * 11) * Math.sin(z * 11) + 0.5 * Math.sin(x * 22 + z * 3));
export function kainLap(b, w = 15, d = 11, basah = false) {
  const P = [0.74, 0.70, 0.60], M = [0.66, 0.10, 0.08];
  hamparan(b, -w / 2, w / 2, -d / 2, d / 2, 190, 140, (x, z) => {
    const a = fr(x / 5 + 0.1) < 0.42, c = fr(z / 5 + 0.2) < 0.42, t = tenun(x, z), col = mul(mix(P, M, a && c ? 1 : a || c ? 0.55 : 0), 0.86 + t * 3.0 + 0.10 * noise(x * 6, z * 6)), y = tinggiKain(x, z, w, d);
    return [x + 0.05 * Math.sin(z * 2.2), y + t * (y > 0.3 ? 1 : 0.2), z + 0.05 * Math.sin(x * 1.9), col];
  });
  for (let i = 0; i < 90; i++) { const s = i % 2 ? 1 : -1, z = (rnd(i) - 0.5) * d; b.addTube([[s * w * 0.495, 0.10, z], [s * (w / 2 + 0.25), 0.09 + rnd(i, 2) * 0.12, z + 0.1], [s * (w / 2 + 0.55 + rnd(i, 3) * 0.3), 0.03, z + (rnd(i, 4) - 0.5) * 0.7]], [0.035, 0.03, 0.012], i % 3 ? P : M, KAIN, 5); }
  for (let i = 0; i < 40; i++) { const x = (rnd(i, 5) - 0.5) * w * 0.9, z = (rnd(i, 6) - 0.5) * d * 0.9, y = tinggiKain(x, z, w, d); b.addTube([[x, y, z], [x + 0.1, y + 0.22, z + 0.05], [x + 0.25, y + 0.12, z + 0.2]], [0.022, 0.018, 0.005], P, KAIN, 4); }
}
/** Noda basah pada kain: tambalan bundar radius r yang mengikuti permukaan kain di sekitar (cx, cz). */
export const nodaBasah = (cx, cz, r) => (b) => {
  const n = 60, m = 16, f = (i, j) => { const a = (i / n) * TAU, q = ((j + 0.12) / m) * r * (0.82 + 0.34 * noise(Math.cos(a) * 1.7 + 5, Math.sin(a) * 1.7, 3)), x = cx + Math.cos(a) * q, z = cz + Math.sin(a) * q; const merah = (fr(x / 5 + 0.1) < 0.42) + (fr(z / 5 + 0.2) < 0.42); return [[x + 0.05 * Math.sin(z * 2.2) - cx, tinggiKain(x, z) + tenun(x, z) + 0.06, z + 0.05 * Math.sin(x * 1.9) - cz], mul(mix([0.36, 0.35, 0.32], [0.30, 0.035, 0.03], merah / 2), 0.85 + tenun(x, z) * 3)]; };
  b.addSheet(Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => { const [p, c] = f(i, j); return [...p, c]; })), [0.28, 0, 0, 'polos']);
};
/** Remah roti: batu berpori warna keemasan. */
export const remah = (seed, r = 0.5) => (b) => b.addGlobe(0, r * 0.7, 0, r, (la, lo, d) => { const p = noise(d[0] * 7 + seed, d[1] * 7, d[2] * 7), q = noise(d[0] * 1.6 + seed * 3, d[1] * 1.6, d[2] * 1.6), e = noise(d[0] * 15, d[1] * 15 + seed, d[2] * 15); return { h: (q - 0.5) * 0.55 - (p > 0.62 ? 0.13 : 0) + (e - 0.5) * 0.14, col: mul(p > 0.62 ? [0.34, 0.19, 0.07] : [0.62, 0.42, 0.18], 0.8 + p * 0.4) }; }, 52, 34, [0.92, 0, 0, 'polos']);
/** Gumpalan debu dan rambut. */
export function gumpalDebu(b, r = 1, seed = 1, n = 90) {
  b.addGlobe(0, r * 0.6, 0, r * 0.62, (la, lo, d) => ({ h: (noise(d[0] * 3 + seed, d[1] * 3, d[2] * 3) - 0.5) * 0.7, col: mul([0.20, 0.19, 0.19], 0.7 + 0.6 * noise(d[0] * 8, d[1] * 8, d[2] * 8 + seed)) }), 30, 20, [1, 0, 0, 'polos']);
  for (let i = 0; i < n; i++) { const p = []; let a = rnd(i, seed) * TAU, e = (rnd(i, seed + 1) - 0.4) * 1.6; for (let k = 0; k < 5; k++) { const q = r * (0.62 + rnd(i, k + 5) * 0.5); p.push([Math.cos(a) * Math.cos(e) * q, Math.max(0.02, r * 0.6 + Math.sin(e) * q), Math.sin(a) * Math.cos(e) * q]); a += 0.35 + rnd(i, k + 9) * 0.3; e += (rnd(i, k + 13) - 0.5) * 0.6; } b.addTube(p, [0.006, 0.014, 0.014, 0.012, 0.004], mul([0.34, 0.32, 0.31], 0.5 + rnd(i, 21) * 0.9), [0.95, 0, 0, 'polos'], 4); }
}
/** Setengah lebar tapak sandal pada u 0 (tumit) .. 1 (ujung jari). */
const lebarTapak = (u) => (0.155 + 0.085 * halus(0.30, 0.74, u) - 0.018 * halus(0.18, 0.40, u) * (1 - halus(0.40, 0.6, u))) * Math.sqrt(Math.max(0, 1 - Math.max(0, (u - 0.80) / 0.2) ** 2.3)) * Math.sqrt(Math.max(0, 1 - Math.max(0, (0.12 - u) / 0.12) ** 2.3));
/** Sandal jepit panjang 1 (tumit di x -0.5, ujung di +0.5), tapak bawah beralur di y 0, permukaan putih di atas. Skala bebas. */
export function sandalJepit(b, { bawah = [0.045, 0.20, 0.52], atas = [0.72, 0.74, 0.76], tali = [0.05, 0.22, 0.58] } = {}) {
  const n = 64, K = [0.7, 0, 0, 'polos'], T = [[0, 0.93, bawah], [0.012, 1, bawah], [0.034, 1, bawah], [0.036, 0.985, atas], [0.062, 0.985, atas], [0.070, 0.95, atas]];
  const tepi = []; for (let i = 0; i <= n; i++) { const u = 0.5 - 0.5 * Math.cos((i / n) * Math.PI); tepi.push([u - 0.5, lebarTapak(u)]); } const L = [...tepi, ...tepi.slice(1, -1).reverse().map(([x, w]) => [x, -w])], m = L.length;
  for (let k = 0; k < T.length - 1; k++) for (let i = 0; i < m; i++) { const [y0, s0, c] = T[k], [y1, s1] = T[k + 1], p = L[i], q = L[(i + 1) % m], v = ([x, z], y, s) => [x * s, y, z * s]; b.addTri(v(p, y0, s0), v(q, y0, s0), v(q, y1, s1), c, K, [(p[0] + q[0]) * 0.4, (y0 + y1) / 2, 0]); b.addTri(v(p, y0, s0), v(q, y1, s1), v(p, y1, s1), c, K, [(p[0] + q[0]) * 0.4, (y0 + y1) / 2, 0]); }
  for (let i = 0; i < n; i++) for (const [y, s, c, sisi] of [[0, 0.93, mul(bawah, 0.55), 1], [0.070, 0.95, atas, -1]]) { const [p, q] = [tepi[i], tepi[i + 1]], a = [p[0] * s, y, p[1] * s], d = [q[0] * s, y, q[1] * s], e = [q[0] * s, y, -q[1] * s], g = [p[0] * s, y, -p[1] * s]; b.addTri(a, d, e, c, K, [0, sisi, 0]); b.addTri(a, e, g, c, K, [0, sisi, 0]); }
  // tread: chevrons underneath, worn smooth at heel and ball
  for (let i = 0; i < 25; i++) { const u = 0.045 + i * 0.0375, w = lebarTapak(u) * 0.86; if (w < 0.03) continue; for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const z0 = (k / 3) * w, z1 = ((k + 1) / 3) * w, g = 0.022, dx = k % 2 ? [g, 0] : [0, g]; const aus = Math.min(1, Math.hypot((u - 0.15) * 5, z0 * 7)) * Math.min(1, Math.hypot((u - 0.74) * 5, z0 * 6)); b.addTube([[u - 0.5 + dx[0], -0.002, s * z0], [u - 0.5 + dx[1], -0.002, s * z1]], 0.004 + 0.0045 * aus, mul(bawah, 0.9 + rnd(i, k) * 0.35), K, 5); } }
  for (const [x, z] of [[0.27, 0], [-0.10, 0.135], [-0.10, -0.135]]) b.at([x, -0.004, z], {}, () => b.addLathe(0, 0, [[0, -0.004, tali], [0.030, -0.003, tali], [0.032, 0.004, tali], [0.02, 0.006, tali]], 22, K));
  for (const s of [-1, 1]) b.addTube([[0.27, 0.070, 0], [0.262, 0.115, s * 0.004], [0.20, 0.155, s * 0.055], [0.05, 0.165, s * 0.125], [-0.10, 0.072, s * 0.140]], [0.012, 0.014, 0.018, 0.021, 0.014], tali, [0.45, 0, 0, 'polos'], 10);
  for (let i = 0; i < 40; i++) for (const s of [-1, 1]) { const u = 0.08 + (i / 40) * 0.86, z = s * lebarTapak(u) * 0.83; b.addSphere(u - 0.5, 0.0705, z, 0.004, 0.002, 0.004, mul(atas, 0.72), K, 6, 4); }
}
/** Koin lebar 1 (radius 0.5) rebah, tebal 0.08, tepi bergerigi. */
export function koin(b) {
  const k = [0.52, 0.42, 0.20], M = [0.28, 0.7, 0, 'polos']; b.addLathe(0, 0, [[0.48, 0, k], [0.5, 0.012, k], [0.5, 0.068, k], [0.48, 0.08, k], [0.44, 0.08, k], [0.43, 0.068, mul(k, 0.8)], [0, 0.068, mul(k, 0.85)]], 72, M);
  for (let i = 0; i < 72; i++) { const a = (i / 72) * TAU; b.at([Math.cos(a) * 0.5, 0.04, Math.sin(a) * 0.5], { ry: -a }, () => b.addBox(0, 0, 0, 0.008, 0.05, 0.012, mul(k, 0.9), M)); }
  for (let i = 0; i < 9; i++) { const a = -0.9 + i * 0.225; b.addSphere(Math.sin(a) * 0.32, 0.070, -Math.cos(a) * 0.32, 0.030, 0.010, 0.05, k, M, 10, 6); } b.addLathe(0, 0.06, [[0.17, 0.066, k], [0.15, 0.084, k], [0.10, 0.080, k], [0.05, 0.092, k], [0, 0.094, k]], 6, M);
}
/** Batang korek panjang 1 sepanjang x, kepala merah di +x. */
export function korek(b) { b.addBevelBox(0, 0.024, 0, 0.94, 0.045, 0.045, [0.62, 0.45, 0.25], [0.85, 0, 0, 'kayu'], 0.004); b.addGlobe(0.48, 0.028, 0, 0.040, (la, lo, d) => ({ h: 0.5 * Math.max(0, -d[0]) + 0.1 * noise(d[0] * 7, d[1] * 7, d[2] * 7), col: mul([0.56, 0.06, 0.04], 0.8 + 0.4 * noise(d[0] * 11, d[1] * 11, d[2] * 11)) }), 26, 18, [0.9, 0, 0, 'polos']); }

/** Celah retak di kaki dinding. Dinding menghadap +z di z 0; lubang di x 0, tinggi sekitar h. Digambar sebagai lubang gelap dengan bibir plester pecah. */
export function dindingCelah(b, { w = 90, h = 5.2, lis = 16, tinggi = 90, seed = 3 } = {}) {
  const krem = [0.60, 0.46, 0.27], kayu = [0.50, 0.49, 0.43], N = 22, pts = [];
  for (let i = 0; i <= N; i++) { const u = i / N, v = Math.sin(Math.PI * u) ** 0.55; pts.push([-1.9 + 3.8 * u + (rnd(i, seed) - 0.5) * 0.45, i === 0 || i === N ? 0 : v * h * (0.62 + 0.38 * halus(0.2, 0.62, u)) + (rnd(i, seed + 1) - 0.5) * 0.7]); }
  // skirting board broken around the hole: vertical strips above the outline
  for (let i = 0; i < N; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], q = [[x0, y0, 0], [x1, y1, 0], [x1, lis, 0], [x0, lis, 0]]; if (x1 <= x0) continue; b.addTri(q[0], q[1], q[2], kayu, [0.55, 0, 0, 'plester'], [x0, y0, -9]); b.addTri(q[0], q[2], q[3], kayu, [0.55, 0, 0, 'plester'], [x0, y0, -9]); const g = mul([0.50, 0.32, 0.17], 0.8 + rnd(i, 8) * 0.4); b.addTri([x0, y0, 0], [x1, y1, 0], [x1 * 0.86, y1 * 0.88, -1.3], g, [0.95, 0, 0, 'polos'], [0, 9, -1]); b.addTri([x0, y0, 0], [x1 * 0.86, y1 * 0.88, -1.3], [x0 * 0.86, y0 * 0.88, -1.3], g, [0.95, 0, 0, 'polos'], [0, 9, -1]); }
  const L = pts[0][0], R = pts[N][0]; b.addBox((L - w / 2) / 2, lis / 2, -0.5, w / 2 + L, lis, 1, kayu, [0.55, 0, 0, 'plester']); b.addBox((R + w / 2) / 2, lis / 2, -0.5, w / 2 - R, lis, 1, kayu, [0.55, 0, 0, 'plester']);
  b.addBevelBox(0, lis + 0.6, 0.35, w, 1.3, 1.7, mul(kayu, 1.12), [0.5, 0, 0, 'plester'], 0.4); b.addBox(0, (tinggi + lis) / 2, -1.2, w, tinggi - lis, 1, krem, [0.9, 0, 0, 'plester']);
  b.addBox(0, 4, -5, 14, 9, 0.2, [0.010, 0.007, 0.006], [1, 0, 0, 'polos']); b.addBox(0, 7.6, -2.6, 14, 0.2, 5, [0.010, 0.007, 0.006], [1, 0, 0, 'polos']); for (const s of [-1, 1]) b.addBox(s * 4.6, 4, -2.6, 0.2, 9, 5, [0.012, 0.008, 0.006], [1, 0, 0, 'polos']);
  // cracks running up, splinters and plaster dust at the foot
  const retak = (x, y, dx, n, r, cabang) => { const T = [[x, y, 0.01]]; for (let i = 0; i < n; i++) { const p = T[i], g = rnd(i + n, seed + x); T.push([p[0] + dx * (g * 2.2 - 0.6), p[1] + 0.45 + rnd(i, seed + 5 + x) * 0.6, 0.01]); } b.addTube(T, T.map((_, i) => r * (1 - i / T.length) + 0.006), [0.10, 0.075, 0.05], [1, 0, 0, 'polos'], 5); if (cabang) for (const k of [2, 4, 7]) if (T[k]) retak(T[k][0], T[k][1], -dx * 0.9, 4, r * 0.5, false); };
  retak(0.4, h * 0.84, 0.45, 13, 0.075, true); retak(-0.9, h * 0.70, -0.55, 9, 0.06, true); retak(1.5, h * 0.5, 0.8, 5, 0.045, false);
  for (let i = 0; i < 46; i++) { const a = rnd(i, 31), s = 0.08 + rnd(i, 33) ** 3 * 0.55; b.addRock((a - 0.5) * 7, s * 0.4, 0.5 + rnd(i, 32) * 2.2, s, s * 0.7, s * 0.8, i % 3 ? [0.55, 0.50, 0.42] : [0.34, 0.20, 0.10], i + 3, 8, 6); }
  for (let i = 0; i < 9; i++) { const u = 0.15 + rnd(i, 41) * 0.7, [x, y] = pts[Math.round(u * N)]; b.addTube([[x, y + 0.25, 0.02], [x * 0.8, y - 0.1, 0.35], [x * 0.7, y - 0.55 - rnd(i, 42) * 0.5, 0.5]], [0.10, 0.06, 0.006], [0.50, 0.32, 0.17], [0.9, 0, 0, 'kayu'], 5); }
}
