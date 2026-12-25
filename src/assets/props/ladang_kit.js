// Shapes for ladang_pagar: the giant timber fence, the T-Rex shaped hole, broken planks, field dressing, footprints and the far city.
// Fence line runs along x with its front at z = 0 of these meshes. The electric fence lives in ladang_listrik.js.
import { mix, mul, rnd, strut } from './parts.js';

export const TINGGI = 8, LEBAR = 0.45, PAPAN_N = 36, SETENGAH = (LEBAR * PAPAN_N) / 2, HOLE_R = 2.7; // the hole panel covers x -2.7 .. 2.7
export const KAYU = [0.40, 0.235, 0.115], SEGAR = [0.52, 0.33, 0.15], TUA = [0.17, 0.095, 0.05], BESI = [0.10, 0.10, 0.11], TANAH = [0.17, 0.10, 0.058];
const KM = [0.85, 0, 0, 'kayu'], PI = Math.PI;
export const RANGKA_Y = [1.05, 3.95, 6.75];
export const papanX = (i) => -SETENGAH + LEBAR * (i + 0.5);
const tinggi = (i) => TINGGI - 0.35 + rnd(i, 7) * 0.55, tone = (i) => mix(mul(KAYU, 0.74 + rnd(i, 3) * 0.52), [0.33, 0.27, 0.20], rnd(i, 5) * 0.35);

/** One pointed plank, foot at the origin, front face at z = 0.10. */
export function papan(b, i) {
  const h = tinggi(i), w = LEBAR - 0.022, c = tone(i), u = w / 2, T = 0.16, y0 = h - T; b.addBevelBox(0, y0 / 2, 0.05, w, y0, 0.10, c, KM, 0.014);
  for (const [z, n] of [[0.10, 1], [0, -1]]) b.addTri([-u, y0, z], [u, y0, z], [0, h, z], c, KM, [0, y0, 0.05 - n * 0.01 + 0.05 * (n < 0 ? 2 : 0) - 0.05 * (n > 0 ? 1 : 0)]);
  for (const s of [-1, 1]) b.addQuad([s * u, y0, 0.10], [s * u, y0, 0], [0, h, 0], [0, h, 0.10], [s * 0.4, 0.9, 0], mul(c, 1.15), KM);
  for (const y of RANGKA_Y) for (const s of [-1, 1]) b.addSphere(s * 0.11, y + (rnd(i, y) - 0.5) * 0.05, 0.105, 0.020, 0.020, 0.012, BESI, [0.4, 0.6, 0], 8, 5);
}
/** Square post with stone footing and an iron cap, behind the planks. */
export function tiangKayu(b) { b.addBevelBox(0, 4.0, -0.30, 0.36, 8.1, 0.36, mul(KAYU, 0.62), KM, 0.03); b.addBevelBox(0, 0.16, -0.30, 0.74, 0.36, 0.74, [0.30, 0.29, 0.28], [0.9, 0, 0, 'beton'], 0.05); b.addBevelBox(0, 8.08, -0.30, 0.46, 0.10, 0.46, BESI, [0.4, 0.6, 0], 0.02); for (const y of RANGKA_Y) b.addBevelBox(0, y, -0.30, 0.40, 0.10, 0.40, BESI, [0.4, 0.6, 0], 0.012); strut(b, [0, 4.4, -0.42], [0, 0.1, -2.3], 0.10, mul(KAYU, 0.6), KM, 8); }
export const palang = (L) => (b) => b.addBevelBox(L / 2, 0, -0.07, L, 0.22, 0.13, mul(KAYU, 0.78), KM, 0.02); // rail from x = 0 to L

/** The silhouette he leaves: front view of a strolling teenage T-Rex with two tiny arms and a tail swinging out. True = air. */
export function bentukLubang(x, y) {
  const ax = Math.abs(x), el = (cx, cy, rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1, elS = (cx, cy, rx, ry) => ((ax - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1;
  const garis = (px, a, bb, r) => { const d = [bb[0] - a[0], bb[1] - a[1]], k = Math.max(0, Math.min(1, ((px - a[0]) * d[0] + (y - a[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2))); return Math.hypot(px - a[0] - d[0] * k, y - a[1] - d[1] * k) < r; };
  if (y < 1.75 && y > -0.1 && ax > 0.17 && ax < 0.86 + 0.10 * Math.sin(y * 2)) return true; // legs
  if (y < 0.42 && elS(0.66, 0.02, 0.66, 0.40)) return true; // clumsy feet
  if (el(0, 1.98, 1.00, 0.80) || el(0, 2.55, 0.88, 0.62)) return true; // belly, chest
  if (ax < 0.76 && y > 2.4 && y < 3.4) return true; // neck
  if (elS(0.18, 3.46, 0.84, 0.72) || elS(0.56, 4.02, 0.27, 0.24)) return true; // head, brows
  if (garis(ax, [0.7, 2.56], [1.38, 2.42], 0.165) || garis(ax, [1.32, 2.42], [1.58, 2.70], 0.085) || garis(ax, [1.32, 2.42], [1.72, 2.36], 0.085)) return true; // arms, two fingers each
  const T = [[0.7, 1.62, 0.34], [1.25, 1.34, 0.27], [1.72, 1.36, 0.20], [2.10, 1.68, 0.16], [2.32, 2.16, 0.09]]; // tail
  for (let i = 0; i < T.length - 1; i++) { const [a, c] = [T[i], T[i + 1]]; for (let k = 0; k <= 6; k++) { const u = k / 6; if (Math.hypot(x - a[0] - (c[0] - a[0]) * u, y - a[1] - (c[1] - a[1]) * u) < a[2] + (c[2] - a[2]) * u) return true; } }
  for (let i = -2; i <= 2; i++) { const cx = i * 0.17, top = 4.42 - Math.abs(i) * 0.05; if (y > 4 && y < top && Math.abs(x - cx - (y - 4.1) * i * 0.12) < 0.085 * (top - y) / 0.35) return true; } // crest
  return false;
}
/** Planks -2.7 .. 2.7 with the hole sawn out, splintered edges, fresh wood inside. */
export function panelLubang(b) {
  const n = 9, w = (LEBAR - 0.018) / n, i0 = PAPAN_N / 2 - 6;
  for (let i = i0; i < i0 + 12; i++) { const X = papanX(i), h = tinggi(i), c = tone(i);
    for (let k = 0; k < n; k++) {
      const x = X + (k - (n - 1) / 2) * w, atas = h - (Math.abs(x - X) / (LEBAR / 2)) * 0.16, id = i * n + k, jag = () => (rnd(id, 11) - 0.5) * 0.09; let mulai = 0, udara = bentukLubang(x, 0.02);
      const iris = (a, z, potA, potB) => { if (z - a < 0.02) return; b.addBox(x, (a + z) / 2, 0.05, w + 0.001, z - a, 0.10, mul(c, 0.95 + rnd(id, 4) * 0.1), KM); for (const [y, on, s] of [[a, potA, -1], [z, potB, 1]]) if (on) { b.addBox(x, y - s * 0.03, 0.05, w + 0.004, 0.075, 0.108, mul(SEGAR, 0.85 + rnd(id, 9) * 0.25), KM); if (id % 3 === 0) b.addTri([x - w * 0.5, y, 0.06], [x + w * 0.5, y, 0.06], [x + (rnd(id, 2) - 0.5) * 0.05, y + s * (0.05 + rnd(id, 6) * 0.13), 0.07], SEGAR, KM, [x, y, -1]); } };
      for (let y = 0.02; y < atas; y += 0.03) { const u = bentukLubang(x, y); if (u && !udara) iris(mulai, y + jag(), mulai > 0, true); if (!u && udara) mulai = y + jag() * 0.8; udara = u; }
      if (!udara) iris(mulai, atas, mulai > 0, false);
    } }
  for (const [y, tepi] of [[RANGKA_Y[0], [-1.05, 1.75]], [RANGKA_Y[1], [-1.0, 1.0]], [RANGKA_Y[2], null]]) { // snapped rails behind
    if (!tepi) { b.at([-HOLE_R, y, 0], {}, () => palang(HOLE_R * 2)(b)); continue; }
    for (const [a, z, e] of [[-HOLE_R, tepi[0], 1], [tepi[1], HOLE_R, -1]]) { b.at([a, y, 0], {}, () => palang(z - a)(b)); for (let k = 0; k < 6; k++) { const yy = y - 0.09 + k * 0.036, x = e > 0 ? z : a; b.addTri([x, yy - 0.018, -0.04], [x, yy + 0.018, -0.04], [x + e * (0.06 + rnd(k, y) * 0.16), yy, -0.05], SEGAR, KM, [x, yy, -1]); } }
  }
}
/** Broken plank, centre at the origin, splintered at both ends. v = variant. */
export const serpihan = (v) => (b) => { const L = [1.25, 0.8, 0.5, 0.3][v], w = [0.40, 0.30, 0.22, 0.12][v], c = tone(v * 5 + 1), n = 4 - (v >> 1); b.addBevelBox(0, 0, 0, w, L * 0.8, 0.09, c, KM, 0.012); for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const x = (i + 0.5 - n / 2) * (w / n), l = 0.02 + rnd(i, v + s) ** 2 * 0.24 * (L + 0.3); for (const z of [-0.035, 0.035]) b.addTri([x - w / n / 2, s * L * 0.395, z], [x + w / n / 2, s * L * 0.395, z], [x + (rnd(i, 8 + s) - 0.5) * w / n, s * (L * 0.4 + l), 0], mix(c, SEGAR, 0.6), KM, [x, s * L * 0.4, -z * 9]); } };

export function balok(b) { // round hay bale, axis along x
  b.at([0, 0.62, 0], { rz: PI / 2 }, () => b.addLathe(0, 0, [[0.05, -0.55, [0.42, 0.29, 0.10]], [0.30, -0.56, [0.62, 0.45, 0.17]], [0.32, -0.545, [0.40, 0.28, 0.10]], [0.55, -0.56, [0.66, 0.48, 0.18]], [0.62, -0.50, [0.58, 0.41, 0.15]], [0.63, 0, [0.66, 0.48, 0.19]], [0.62, 0.50, [0.58, 0.41, 0.15]], [0.55, 0.56, [0.66, 0.48, 0.18]], [0.32, 0.545, [0.40, 0.28, 0.10]], [0.30, 0.56, [0.62, 0.45, 0.17]], [0.05, 0.55, [0.42, 0.29, 0.10]]], 30, [0.95, 0, 0, 'polos']));
  for (let i = 0; i < 150; i++) { const a = rnd(i, 1) * PI * 2, x = (rnd(i, 2) - 0.5) * 1.05, r = 0.62, p = [x, 0.62 + Math.sin(a) * r, Math.cos(a) * r]; if (p[1] < 0.06) continue; b.addRibbon([p, [x + (rnd(i, 3) - 0.5) * 0.16, 0.62 + Math.sin(a + 0.1) * (r + 0.03), Math.cos(a + 0.1) * (r + 0.03)], [x + (rnd(i, 3) - 0.5) * 0.3, 0.62 + Math.sin(a + 0.22) * (r + 0.05), Math.cos(a + 0.22) * (r + 0.05)]], [0.014, 0.011, 0.002], mul([0.74, 0.55, 0.22], 0.75 + rnd(i, 4) * 0.4), { flex: 0.004 }); }
  for (const x of [-0.25, 0.25]) b.at([x, 0.62, 0], { rz: PI / 2 }, () => b.addLathe(0, 0, [[0.632, -0.012, TUA], [0.642, 0, TUA], [0.632, 0.012, TUA]], 30, [0.8, 0, 0]));
}
/** Short meadow grass scattered over an area, skipping places where skip(x, z) is true. */
export function padang(b, { x0, x1, z0, z1, n, seed = 1, skip = () => false }) {
  for (let i = 0; i < n; i++) { const x = x0 + rnd(i, seed) * (x1 - x0), z = z0 + rnd(i, seed + 1) * (z1 - z0); if (skip(x, z)) continue; const c = mix([0.12, 0.27, 0.06], [0.36, 0.36, 0.10], rnd(i, seed + 2) * 0.8); for (let k = 0; k < 5; k++) { const a = k * 1.26 + rnd(i, k), h = 0.10 + rnd(i * 5 + k, seed + 3) * 0.20, d = 0.05 + rnd(i * 5 + k, seed + 4) * 0.09, X = x + Math.cos(a) * 0.05, Z = z + Math.sin(a) * 0.05; b.addRibbon([[X, 0.05, Z], [X + Math.cos(a) * d * 0.4, 0.06 + h * 0.6, Z + Math.sin(a) * d * 0.4], [X + Math.cos(a) * d, 0.06 + h, Z + Math.sin(a) * d]], [0.030, 0.022, 0.002], [mul(c, 0.6), c, mul(c, 1.25)], { flex: 0.03, phase: rnd(i, 9) * 6 }); } }
}
/** Three-toed footprint pressed into soft soil: dark hollow, raised crumbly rim. Toes towards +z, 1.0 long, lies on y = 0. */
export function jejak(b) {
  const jari = [[-0.52, 0.62], [0, 0.80], [0.52, 0.62]], f = (x, z) => { let d = Math.hypot(x / 1.05, (z + 0.05) / 1.0) - 0.21; for (const [a, L] of jari) { const k = Math.max(0, Math.min(1, (x * Math.sin(a) + z * Math.cos(a)) / L)); d = Math.min(d, Math.hypot(x - Math.sin(a) * L * k, z - Math.cos(a) * L * k) - 0.105 * (1 - k * 0.72)); } return d; };
  const N = 44, R = 1.05, g = (i) => -R + (2 * R * i) / N, H = (x, z) => { const d = f(x, z), n = rnd(Math.round(x * 40), Math.round(z * 40)); return d < 0 ? 0.012 : d < 0.13 ? 0.012 + 0.032 * Math.sin(Math.min(1, d / 0.13) * PI) * (0.6 + n * 0.8) : -0.02; };
  const col = (x, z) => { const d = f(x, z); return d < -0.004 ? mul(TANAH, 0.22) : mix(mul(TANAH, 1.75), mul(TANAH, 1.45), Math.min(1, Math.max(0, d) / 0.13)); };
  for (let i = 0; i < N; i++) for (let k = 0; k < N; k++) { const q = [[g(i), g(k)], [g(i + 1), g(k)], [g(i + 1), g(k + 1)], [g(i), g(k + 1)]]; if (Math.min(...q.map(([x, z]) => f(x, z))) > 0.14) continue; const P = q.map(([x, z]) => [x, H(x, z), z]), C = q.map(([x, z]) => col(x, z)), o = [g(i), -9, g(k)]; b.addTri(P[0], P[1], P[2], [C[0], C[1], C[2]], [0.95, 0, 0], o); b.addTri(P[0], P[2], P[3], [C[0], C[2], C[3]], [0.95, 0, 0], o); }
}
/** City on the horizon, facing -z (towards the pen): dark blocks, hundreds of lit windows. */
export function kotaJauh(b) {
  for (let i = 0; i < 46; i++) { const u = (i + 0.5) / 46, x = -34 + u * 68, pusat = Math.exp(-(((x + 2) / 13) ** 2)), h = 1.6 + rnd(i, 1) * 2.0 + pusat * (3 + rnd(i, 2) * 6.5), w = 1.3 + rnd(i, 3) * 1.4, z = rnd(i, 4) * 3; b.addBox(x, h / 2, z, w, h, 1.6, [0.022, 0.030, 0.058], [0.9, 0, 0]);
    if (i % 6 === 2) { b.addBox(x, h + 0.8, z, 0.06, 1.6, 0.06, [0.03, 0.03, 0.05], [0.9, 0, 0]); b.addSphere(x, h + 1.65, z, 0.10, 0.10, 0.10, [1, 0.12, 0.06], [0.3, 0, 2.4], 8, 6); }
    const nx = Math.floor(w / 0.30), ny = Math.floor(h / 0.36); for (let a = 0; a < nx; a++) for (let c = 0; c < ny; c++) if (rnd(a * 31 + c, i) > 0.64) b.addBox(x + (a - (nx - 1) / 2) * 0.30, 0.25 + c * 0.36, z - 0.81, 0.11, 0.14, 0.02, rnd(a + c * 7, i + 3) > 0.25 ? [1, 0.70, 0.32] : [0.6, 0.82, 1], [0.3, 0, 0.95]); }
}
/** Two butterfly wings are drawn separately; this is the right one, hinge along z at the origin. */
export function sayapKupu(b) { const c = [0.80, 0.22, 0.015], d = [0.05, 0.02, 0.012], M = [0.95, 0, 0, 'polos']; const kipas = (P, col) => { for (let i = 1; i < P.length - 1; i++) for (const s of [-1, 1]) b.addTri(...[P[0], P[i], P[i + 1]].map(([x, y, z]) => [x, y + s * (col === d ? 0.004 : 0.0015), z]), col, M, [0.05, -s, 0]); }; kipas([[0, 0, 0.02], [0.05, 0, 0.13], [0.15, 0, 0.16], [0.19, 0, 0.10], [0.13, 0, 0.01], [0.04, 0, -0.01]], c); kipas([[0, 0, -0.01], [0.11, 0, 0.0], [0.13, 0, -0.07], [0.07, 0, -0.13], [0.02, 0, -0.08]], mul(c, 0.85)); kipas([[0.12, 0, 0.155], [0.15, 0, 0.170], [0.200, 0, 0.10], [0.17, 0, 0.09]], d); }
/** Trampled soil: flat patch with an uneven edge, slightly raised in the middle. */
export function petak(b, x, z, r, seed, y) { const n = 30, R = (i) => r * (0.72 + 0.30 * rnd(i % n, seed) + 0.12 * Math.sin((i * PI * 2 * 3) / n + seed)), T = (i, k, h) => { const a = (i / n) * PI * 2; return [x + Math.cos(a) * R(i) * k, y + h, z + Math.sin(a) * R(i) * k]; }, tepi = [0.215, 0.235, 0.095], tengah = [0.29, 0.20, 0.105], M = [0.95, 0, 0, 'tanah'], o = [x, -9, z]; for (let i = 0; i < n; i++) { b.addTri(T(i, 1, 0), T(i + 1, 1, 0), T(i, 0.78, 0.003), [tepi, tepi, tengah], M, o); b.addTri(T(i + 1, 1, 0), T(i + 1, 0.78, 0.003), T(i, 0.78, 0.003), [tepi, tengah, tengah], M, o); b.addTri(T(i, 0.78, 0.003), T(i + 1, 0.78, 0.003), [x, y + 0.004, z], tengah, M, o); } }
/** Laughing eye, radius 1, looking +z: a puffed lid squeezed shut into an arc. */
export function mataTawa(b) { b.addSphere(0, -0.02, 0, 1.10, 1.06, 1.08, [0.20, 0.080, 0.038], [0.7, 0, 0, 'polos'], 26, 18); const P = Array.from({ length: 15 }, (_, i) => { const a = -0.92 + (i / 14) * 1.84, y = 0.16 - 0.62 * (a / 0.92) ** 2, k = Math.sqrt(Math.max(0.05, 1.10 ** 2 - y * y)); return [Math.sin(a) * k, y, Math.cos(a) * k]; }); b.addTube(P, P.map((_, i) => 0.07 + 0.10 * Math.sin((i / 14) * PI)), [0.012, 0.007, 0.006], [0.5, 0, 0, 'polos'], 8); }
