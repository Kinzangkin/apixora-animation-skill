// Food for the hen and the baby T-Rex: corn, steak, bones, plate and bowl. Everything lies on y = 0. Units are metres.
import { mix, mul, rnd } from './parts.js';
import { noise } from './laut_kit.js';
import { kulit, sm, tabel } from './gorgara_bentuk.js';
import { lembar } from './ayam_bentuk.js';

const PI = Math.PI, KUNING = [0.84, 0.52, 0.045], JINGGA = [0.80, 0.34, 0.025], PUCAT = [0.82, 0.70, 0.40], HUSK = [0.36, 0.46, 0.13], HUSK2 = [0.66, 0.66, 0.34], TULANG = [0.76, 0.66, 0.47], LICIN = [0.30, 0, 0];
const DAGING = [0.56, 0.045, 0.045], LEMAK = [0.80, 0.62, 0.48];
/** One kernel: a fat tooth, 0.012 long, lying on its side. */
function biji(b, segs = 12, rings = 8, col = KUNING, s = 1) {
  kulit(b, segs, rings, (a, u) => { const w = (1 - Math.cos(PI * u)) / 2, r = 0.0056 * Math.sin(PI * w ** 0.72) ** 0.62 * (0.62 + 0.42 * w), z = (w - 0.5) * 0.0125; return { p: [Math.sin(a) * r * s, (0.0040 - Math.cos(a) * r * 0.74) * s, z * s], col: mix(PUCAT, col, sm(0.02, 0.30, w)) }; }, LICIN);
}
/** Whole cob along +z, 0.19 long, husk leaves pulled back. */
export function tongkol(b, { segs = 28, rings = 48, husk = 7 } = {}) {
  const L = 0.17, R = (w) => tabel([[0, 0.012], [0.08, 0.0235], [0.4, 0.0255], [0.75, 0.021], [0.94, 0.012], [1, 0]], w), baris = 14;
  kulit(b, segs * 2, rings * 2, (a, u) => { const w = (1 - Math.cos(PI * u)) / 2, z = w * L, br = (a / (2 * PI) + 0.5) * baris, k = Math.floor(z / 0.0078 + 0), fa = Math.sin(PI * (br % 1)), fz = Math.sin(PI * ((z / 0.0078) % 1)), g = Math.sqrt(Math.abs(fa * fz)), r = R(w) * (0.86 + 0.16 * g) * (u === 0 ? 0 : 1), n = rnd(Math.floor(br) % baris, k); return { p: [Math.sin(a) * r, -Math.cos(a) * r, z - 0.0004], col: mul(mix(KUNING, n > 0.86 ? PUCAT : JINGGA, n > 0.86 ? 0.5 : n * 0.45), 0.42 + 0.62 * g) }; }, LICIN);
  b.addTube([[0, 0, 0.01], [0, 0.002, -0.022], [0.004, 0.006, -0.040]], [0.011, 0.0075, 0.0065], HUSK2, [0.8, 0, 0], 8);
  for (let i = 0; i < husk; i++) { const a = (i / husk) * 2 * PI + 0.4, len = 0.075 + rnd(i, 2) * 0.045, buka = 0.35 + rnd(i, 3) * 0.55;
    lembar(b, 6, 9, (u, v) => { const s = u * 2 - 1, w = tabel([[0, 0.5], [0.4, 1], [0.8, 0.55], [1, 0.03]], v) * 0.0155, th = a + (s * w) / 0.028, r = 0.014 + 0.016 * sm(0, 0.3, v) + buka * 0.055 * v * v; return { p: [Math.sin(th) * r, Math.max(-0.0262 + 0.001 * u, Math.cos(th) * r), -0.004 + len * v], col: mul(mix(HUSK2, HUSK, sm(0.05, 0.75, v)), (u * 6) % 2 ? 1.0 : 0.80) }; }, [0.75, 0, 0]); }
}
const kernelDi = (b, p, k, s = 1, segs = 5, rings = 5) => { const n = rnd(k, 3); b.at(p, { ry: rnd(k) * 6.3, rx: (rnd(k, 1) - 0.5) * 1.8, rz: rnd(k, 2) * 6.3, s: s * (0.9 + n * 0.35) }, () => biji(b, segs, rings, mix(KUNING, JINGGA, rnd(k, 4) * 0.8))); };
const bukit = (x, z, lx, lz, h) => { const d = Math.hypot(x / lx, z / lz), n = noise(x * 16 + 4, z * 16, 2) - 0.5; return h * Math.max(0, 1 - d * d) ** 0.85 * (1 + n * 0.5) - 0.002; };
function gundukan(b, lx, lz, h, n, s) {
  lembar(b, 34, 34, (u, v) => { const x = (u * 2 - 1), z = (v * 2 - 1), X = x * Math.sqrt(1 - z * z / 2) * lx * 0.96, Z = z * Math.sqrt(1 - x * x / 2) * lz * 0.96, g = noise(X * 150, Z * 150, 7); return { p: [X, bukit(X, Z, lx, lz, h) + g * 0.004, Z], col: mul([0.62, 0.27, 0.025], 0.16 + 0.34 * g) }; }, [0.7, 0, 0]);
  for (let i = 0; i < n; i++) { const r = Math.sqrt((i + 0.5) / n) * 0.99, a = i * 2.39996, x = Math.cos(a) * r * lx, z = Math.sin(a) * r * lz; kernelDi(b, [x, Math.max(0.001, bukit(x, z, lx, lz, h)) + 0.0015, z], i, s); }
}
function tumpukJagung(b) {
  gundukan(b, 0.235, 0.185, 0.085, 560, 2.0);
  for (let i = 0; i < 34; i++) { const a = rnd(i, 21) * 6.3, r = 1.02 + rnd(i, 22) * 0.24; kernelDi(b, [Math.cos(a) * 0.235 * r, 0.001, Math.sin(a) * 0.185 * r], i + 900, 1.9); }
  b.at([-0.105, 0.080, 0.035], { ry: 1.05, rx: 0.16 }, () => tongkol(b, { segs: 17, rings: 21 }));
  b.at([0.150, 0.052, 0.075], { ry: -0.75, rx: 0.20, rz: 1 }, () => tongkol(b, { segs: 17, rings: 21 }));
  b.at([0.045, 0.098, -0.055], { ry: 2.5, rx: 0.05, rz: 2 }, () => tongkol(b, { segs: 17, rings: 21 }));
}

// ---- steak ----
const garisSteik = (a) => { const d = ((a - 2.75 + 3 * PI) % (2 * PI)) - PI; return 0.128 * (1 + 0.10 * Math.cos(a * 2 + 0.6) - 0.13 * Math.exp(-(d * d) / 0.10) + 0.05 * Math.sin(a * 3 + 1)); };
function steik(b) {
  const T = 0.046, sx = 1.22, sz = 0.92, RG = [0, 0.18, 0.36, 0.54, 0.72, 0.86, 0.900, 0.915, 0.95, 0.98, 1], HT = [1, 1, 1, 1, 1, 1.0, 0.99, 1.03, 1.02, 0.94, 0.78];
  const P = [...RG.map((r, i) => [r, 0.5 + 0.5 * HT[i]]), [1.015, 0.70], [1.02, 0.5], [1.01, 0.28], [0.97, 0.06], [0.90, 0], [0.5, 0], [0, 0]], n = P.length - 1;
  kulit(b, 60, n, (a, u) => { // from the middle of the top, over the fat rim, to the middle of the underside
    const i = Math.round(u * n), [r, h] = P[i], R = garisSteik(PI - a) * r, x = Math.sin(a) * R * sx, z = -Math.cos(a) * R * sz, atas = i <= 5, g = noise(x * 60, z * 60, 3), lebar = noise(x * 18 + 5, z * 18, 8);
    const y = T * h + (atas ? 0.0035 * (lebar - 0.5) + 0.0012 * (g - 0.5) : 0);
    const c = i <= 6 ? mul(mix(DAGING, [0.68, 0.10, 0.085], g * 0.7), 0.86 + 0.28 * lebar) : i >= 11 ? mul(mix(DAGING, [0.70, 0.12, 0.09], g * 0.6), 1.0) : mul(mix(LEMAK, [0.84, 0.58, 0.44], i > 11 ? 0.5 : g * 0.2), 0.95);
    return { p: [x, u === 1 ? -0.0003 : y, z], col: c };
  }, [0.32, 0, 0]);
  // the T: crossbar near the back rim, stem to the front
  const y = T * 1.0, tl = (Q, R) => b.at([0, y, 0], { s: [1, 0.36, 1] }, () => b.addTube(Q, R, TULANG, [0.5, 0, 0], 12));
  tl([[-0.112, 0, -0.060], [-0.078, 0, -0.072], [-0.03, 0, -0.066], [0.02, 0, -0.064], [0.070, 0, -0.076], [0.108, 0, -0.066]], [0.0120, 0.0135, 0.0125, 0.0145, 0.0135, 0.0115]);
  tl([[-0.004, 0, -0.066], [-0.002, 0, -0.030], [0.006, 0, 0.010], [0.018, 0, 0.044], [0.022, 0, 0.062]], [0.0175, 0.0120, 0.0098, 0.0080, 0.0040]);
  for (const [x, z] of [[-0.112, -0.060], [0.108, -0.066]]) b.addSphere(x, y, z, 0.0125, 0.0047, 0.0125, TULANG, [0.5, 0, 0], 12, 8);
  b.addSphere(-0.003, y + 0.0043, -0.062, 0.0085, 0.0018, 0.0068, [0.62, 0.20, 0.14], [0.4, 0, 0], 12, 6);
  // marbling: thin wandering veins of fat
  const urat = (x, z, a, len, w, k) => { const Q = []; for (let i = 0; i < 6; i++) { const e = i / 5; Q.push([x + Math.cos(a) * len * (e - 0.5) + Math.sin(a) * Math.sin(e * 5 + k) * 0.006, y - 0.0002 + 0.0035 * (noise(x * 18 + 5, z * 18, 8) - 0.5), z + Math.sin(a) * len * (e - 0.5) - Math.cos(a) * Math.sin(e * 5 + k) * 0.006]); } b.addTube(Q, [0.0006, w * 0.8, w, w * 0.9, w * 0.7, 0.0005], mul(LEMAK, 0.98), [0.4, 0, 0], 6); };
  for (const [x, z, a, l, w] of [[-0.075, 0.000, 0.5, 0.060, 0.0024], [-0.050, 0.035, 0.9, 0.055, 0.0021], [-0.092, 0.030, 1.3, 0.042, 0.0017], [-0.035, -0.022, 0.2, 0.034, 0.0016], [-0.030, 0.066, 0.1, 0.044, 0.0018], [0.062, -0.018, -0.4, 0.062, 0.0024], [0.085, 0.015, -0.9, 0.050, 0.0020], [0.052, 0.040, -0.2, 0.046, 0.0021], [0.110, -0.020, -1.2, 0.034, 0.0016], [0.030, 0.082, 0.3, 0.030, 0.0015], [-0.065, 0.062, 0.6, 0.026, 0.0014], [0.040, -0.034, 0.2, 0.026, 0.0013]]) urat(x, z, a, l, w, x * 90);
}
/** Clean cartoon bone, 0.24 long, lying along x. */
function tulang(b) {
  const T = [[-0.112, 0.0135], [-0.080, 0.0150], [-0.045, 0.0108], [0, 0.0100], [0.045, 0.0108], [0.080, 0.0150], [0.112, 0.0135]], Y = 0.0215;
  b.addTube(T.map(([x]) => [x, Y, 0]), T.map((v) => v[1]), T.map(([x]) => mul(TULANG, Math.abs(x) > 0.07 ? 1.0 : 0.92)), [0.48, 0, 0], 16);
  for (const s of [-1, 1]) for (const z of [-1, 1]) b.addSphere(s * (0.108 - (z > 0 ? 0.004 : 0)), Y, z * 0.0155, 0.0195, 0.0205, 0.0195, TULANG, [0.48, 0, 0], 20, 14);
}
const piring = (b) => b.addLathe(0, 0, [[0.110, 0, [0.5, 0.5, 0.5]], [0.118, 0.002, [0.72, 0.71, 0.68]], [0.122, 0.010, [0.76, 0.75, 0.72]], [0.222, 0.026, [0.78, 0.77, 0.74]], [0.230, 0.030, [0.80, 0.79, 0.76]], [0.228, 0.034, [0.80, 0.79, 0.76]], [0.219, 0.033, [0.12, 0.30, 0.52]], [0.207, 0.0305, [0.80, 0.79, 0.76]], [0.155, 0.0215, [0.74, 0.73, 0.70]], [0.140, 0.015, [0.78, 0.77, 0.74]], [0.0, 0.014, [0.78, 0.77, 0.74]]], 64, [0.16, 0, 0]);
function mangkukJagung(b) {
  const C = [0.10, 0.36, 0.42], D = [0.80, 0.77, 0.68];
  b.addLathe(0, 0, [[0.070, 0, mul(C, 0.5)], [0.076, 0.003, C], [0.074, 0.012, C], [0.100, 0.028, C], [0.128, 0.055, C], [0.140, 0.074, D], [0.146, 0.088, C], [0.150, 0.102, C], [0.1505, 0.107, C], [0.147, 0.109, C], [0.143, 0.106, mul(D, 0.9)], [0.130, 0.070, mul(D, 0.6)], [0.05, 0.03, mul(D, 0.5)]], 56, [0.2, 0, 0]);
  b.at([0, 0.090, 0], {}, () => { gundukan(b, 0.141, 0.141, 0.040, 250, 1.85); });
  for (const [x, z, k] of [[0.19, 0.06, 1], [-0.17, 0.11, 2], [0.12, 0.17, 3], [0.21, 0.0, 4]]) kernelDi(b, [x, 0.001, z], k + 700, 1.5, 9, 7);
}
export const PAKAN_MESHES = { ay_jagung: (b) => biji(b), ay_tumpukJagung: tumpukJagung, ay_tongkol: (b) => b.at([0, 0.027, -0.085], {}, () => tongkol(b)), ay_steik: steik, ay_tulang: tulang, ay_piring: piring, ay_mangkukJagung: mangkukJagung };
