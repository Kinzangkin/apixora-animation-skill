// Menara Bor di Salju: rumah bor tinggi berlapis pelat tahun 1970-an di dataran kutub, terinspirasi lubang bor terdalam di dunia (tanpa logo dan bendera).
// Kamera di +z melihat ke -z. Tokoh di z 2.6. Menara berdiri di TW. sceneProps.tua 0 = proyek hidup, 1 = ditinggalkan, berkarat, tertimbun salju.
import { GLOW, TAU, clamp, fbm, mix3, noise, sheet, smooth } from '../props/bumi_kit.js';
import { METAL, PAINT, mul, rnd, strut } from '../props/parts.js';

const TW = [-0.5, -8.2], G = 0.06, TUTUP = [1.75, 1.15];                                   // menara, tanah, tutup lubang
const SNOW = [0.56, 0.63, 0.74], PANEL = [0.25, 0.36, 0.37], OCHRE = [0.50, 0.29, 0.09], STEEL = [0.20, 0.22, 0.25], RUST = [0.25, 0.095, 0.035], WARM = [1.0, 0.62, 0.24], LOGAM = [0.55, 0.35, 0, 'logam'];
const Y1 = 4.2, Y2 = 14.6, Y3 = 20.2;                                                      // kaki lebar, puncak pelat, puncak rangka
const hw = (y) => (y < Y1 ? 3.0 - y * 0.06 : 2.05 - ((y - Y1) / (Y2 - Y1)) * 0.85), hr = (y) => 1.05 - ((y - Y2) / (Y3 - Y2)) * 0.50;
const land = (x, z) => { const near = smooth((Math.hypot(x * 0.8, z + 2) - 5) / 7); return G - 0.02 + near * (fbm(x * 0.12, z * 0.12, 3, 3) - 0.42) * 1.9 + Math.max(0, -z - 16) * 0.05 + (noise(x * 0.9, z * 1.6, 5) - 0.5) * 0.07 * (0.3 + near); };

function ground(b) {
  const xs = (u) => { const k = (u - 0.5) * 2; return Math.sign(k) * (Math.abs(k) * 12 + Math.abs(k) ** 4 * 34); }, zs = (v) => 8 - v * 22 - v ** 4 * 30;
  sheet(b, 130, 90, (u, v) => [xs(u), land(xs(u), zs(v)), zs(v)], (u, v) => { const n = fbm(xs(u) * 0.5, zs(v) * 0.9, 2, 3); return mul(SNOW, 0.80 + n * 0.36); }, [0.9, 0, 0], (p) => [p[0], -60, p[2]]);
  for (const [x, z, w, h] of [[-26, -40, 20, 4.6], [2, -44, 26, 3.6], [28, -41, 18, 5.4]]) sheet(b, 36, 14, (u, v) => { const X = (u - 0.5) * 2, r = Math.max(0, 1 - X * X); return [x + X * w, -0.5 + Math.sin(v * Math.PI * 0.5) * h * r ** 0.7 * (0.72 + 0.5 * fbm(u * 5 + x, v, 3)), z + (1 - v) * 7]; }, (u, v) => mul([0.40, 0.48, 0.64], 0.75 + 0.5 * noise(u * 12, v * 5, x)), [0.95, 0, 0], (p) => [p[0], -50, p[2] - 30]);
  // jejak kaki menuju pintu, dan bekas roda truk
  const dent = (x, z, w, l, ry, c) => { const n = 8, y = land(x, z) + 0.012, P = []; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, q = Math.cos(a) * w, r = Math.sin(a) * l; P.push([x + q * Math.cos(ry) + r * Math.sin(ry), y, z - q * Math.sin(ry) + r * Math.cos(ry)]); } for (let i = 0; i < n; i++) b.addTri([x, y - 0.006, z], P[i], P[(i + 1) % n], [mul(c, 0.72), c, c], [0.95, 0, 0], [x, -9, z]); };
  for (let i = 0; i < 44; i++) { const u = i / 43, x = 0.55 + Math.sin(u * 3.0) * 0.75 + (i % 2 ? 0.11 : -0.11), z = 6.6 - u * 11.4; dent(x, z, 0.055, 0.14, 0.15 * Math.cos(u * 3), mul(SNOW, 0.62)); }
  for (let i = 0; i < 22; i++) { const u = i / 21; dent(-1.1 - u * 3.0 + (i % 2 ? 0.1 : -0.1), 3.9 - u * 5.4, 0.055, 0.14, 0.5, mul(SNOW, 0.62)); }
  for (const o of [0, 0.62]) for (let i = 0; i < 90; i++) { const u = i / 89, x = 3.2 + o + Math.sin(u * 2.4) * 1.0; dent(x, 7.6 - u * 12, 0.13, 0.06, 0, mul(SNOW, i % 2 ? 0.66 : 0.76)); }
}
/** Dinding pelat miring di empat sisi, disusun per lembar dengan rusuk tegak. */
function clad(b, y0, y1, rows, cols, f, tone) {
  for (let s = 0; s < 4; s++) b.at([0, 0, 0], { ry: (s * Math.PI) / 2 }, () => {
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const a = y0 + ((y1 - y0) * j) / rows, c = y0 + ((y1 - y0) * (j + 1)) / rows, ha = f(a), hc = f(c), u0 = (i / cols) * 2 - 1, u1 = ((i + 1) / cols) * 2 - 1, id = s * 1000 + j * 37 + i;
      const col = mul(tone(j / rows, s), 0.80 + rnd(id, 2) * 0.32), lip = 0.03;
      b.addQuad([u0 * ha, a, ha + lip], [u1 * ha, a, ha + lip], [u1 * hc, c, hc], [u0 * hc, c, hc], [0, 0.06, 1], col, LOGAM);
      if (rnd(id, 7) > 0.72) b.addQuad([u0 * ha + 0.05, a, ha + lip + 0.004], [u0 * ha + 0.05 + rnd(id, 8) * 0.2, a, ha + lip + 0.004], [u0 * hc + 0.10, c, hc + 0.004], [u0 * hc + 0.05, c, hc + 0.004], [0, 0.06, 1], mix3(col, RUST, 0.6), [0.9, 0, 0]); // lelehan karat
      const x = u0 * ha, x2 = u0 * hc; b.addQuad([x - 0.02, a, ha + 0.06], [x + 0.02, a, ha + 0.06], [x2 + 0.02, c, hc + 0.05], [x2 - 0.02, c, hc + 0.05], [0, 0, 1], mul(col, 1.18), LOGAM);
    }
  });
}
const FLOORS = [6.0, 7.8, 9.6, 11.4, 13.2];
const WINDOWS = [...FLOORS.flatMap((y, k) => [-0.52, 0, 0.52].map((u) => [u * hw(y), y, hw(y) + 0.05, 0.40, 0.62, 0, k])), ...[-2.1, -1.2, 1.25, 2.1].map((x) => [x, 2.35, hw(2.35) + 0.08, 0.55, 0.75, 0, 5]), ...FLOORS.map((y, k) => [0, y, hw(y) + 0.05, 0.5, 0.62, 1, k])];
const HALL = [4.6, 1.2, 3.4, 5.2]; // aula mesin di kanan: x tengah, z tengah, setengah lebar x, dalam
const HALLWIN = [-2.3, -1.15, 0, 1.15, 2.3];
function onSide(b, s, fn) { b.at([0, 0, 0], { ry: (s * Math.PI) / 2 }, fn); }

function tower(b) {
  b.addBevelBox(0, 0.25, 0, 6.5, 0.7, 6.5, [0.26, 0.26, 0.27], [0.9, 0, 0, 'beton'], 0.05);
  clad(b, 0.5, Y1, 4, 8, hw, () => mul(PANEL, 0.86)); clad(b, Y1, Y2, 13, 6, hw, (v) => (v > 0.76 && v < 0.93 ? OCHRE : PANEL));
  b.at([0, Y1, 0], {}, () => { for (let s = 0; s < 4; s++) onSide(b, s, () => b.addQuad([-2.95, -0.03, 2.95], [2.95, -0.03, 2.95], [2.05, 0.55, 2.05], [-2.05, 0.55, 2.05], [0, 0.85, 0.5], mul(STEEL, 1.1), LOGAM)); });
  for (const y of [Y1, 7.0, 8.8, 10.6, 12.4, Y2]) { const h = hw(y === Y1 ? Y1 - 0.01 : y) + 0.05; for (let s = 0; s < 4; s++) onSide(b, s, () => b.addBevelBox(0, y, h, h * 2 + 0.12, 0.13, 0.12, mul(STEEL, 0.9), METAL, 0.02)); }
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { b.addTube([[sx * hw(Y1), Y1, sz * hw(Y1)], [sx * hw(Y2), Y2, sz * hw(Y2)]], 0.09, mul(STEEL, 0.85), [0.5, 0.5, 0, 'logam'], 8); b.addTube([[sx * hw(0.4), 0.5, sz * hw(0.4)], [sx * hw(Y1 - 0.01), Y1, sz * hw(Y1 - 0.01)]], 0.10, mul(STEEL, 0.85), [0.5, 0.5, 0, 'logam'], 8); }
  for (const [x, y, z, w, h, s] of WINDOWS) onSide(b, s, () => { b.addBevelBox(x, y, z, w + 0.14, h + 0.14, 0.10, mul(STEEL, 0.8), PAINT, 0.02); b.addBox(x, y, z + 0.052, w, h, 0.01, [0.035, 0.05, 0.07], [0.15, 0.3, 0]); b.addBox(x, y, z + 0.066, 0.03, h, 0.02, STEEL, METAL); b.addBox(x, y + 0.06, z + 0.066, w, 0.03, 0.02, STEEL, METAL); b.addBevelBox(x, y - h / 2 - 0.09, z + 0.05, w + 0.2, 0.05, 0.16, [0.60, 0.66, 0.75], [0.9, 0, 0], 0.015); });
  // pintu besar + kanopi + tangga pendek
  const z = hw(1) + 0.03; b.addBevelBox(0.05, 1.62, z, 1.65, 2.3, 0.14, mul(STEEL, 0.7), PAINT, 0.03); for (const s of [-1, 1]) { b.addBevelBox(0.05 + s * 0.36, 1.58, z + 0.07, 0.70, 2.1, 0.07, mul(OCHRE, 0.8), [0.6, 0.2, 0, 'logam'], 0.02); for (const y of [0.9, 1.6, 2.3]) b.addBox(0.05 + s * 0.36, y, z + 0.112, 0.62, 0.05, 0.02, mul(OCHRE, 0.5), METAL); b.addTube([[0.05 + s * 0.1, 1.4, z + 0.12], [0.05 + s * 0.1, 1.4, z + 0.17], [0.05 + s * 0.1, 1.75, z + 0.17], [0.05 + s * 0.1, 1.75, z + 0.12]], 0.018, STEEL, [0.4, 0.6, 0], 6); }
  b.addBevelBox(0.05, 2.98, z + 0.45, 2.1, 0.09, 1.0, mul(STEEL, 0.9), LOGAM, 0.02); b.addBevelBox(0.05, 3.06, z + 0.45, 2.05, 0.08, 0.96, SNOW, [0.9, 0, 0], 0.035); for (const s of [-1, 1]) strut(b, [0.05 + s * 0.95, 2.45, z + 0.05], [0.05 + s * 0.95, 2.94, z + 0.85], 0.025, STEEL);
  for (let i = 0; i < 3; i++) b.addBevelBox(0.05, 0.40 - i * 0.14, z + 0.35 + i * 0.28, 1.9, 0.14, 0.32, [0.24, 0.25, 0.27], [0.8, 0.3, 0, 'logam'], 0.02);
  // tangga luar zigzag di sisi kiri depan
  for (let k = 0; k < 5; k++) { const y0 = Y1 + 0.35 + k * 1.95, d = k % 2 ? 1 : -1, w = 0.78, zf = (y) => hw(y) + 0.42; const A = [-d * w - 0.2, y0, zf(y0)], B = [d * w - 0.2, y0 + 1.95, zf(y0 + 1.95)];
    b.at([0, 0, 0], { ry: -Math.PI / 2 }, () => { for (const o of [0, 0.42]) { strut(b, [A[0], A[1], A[2] + o - 0.2], [B[0], B[1], B[2] + o - 0.2], 0.035, OCHRE); strut(b, [A[0], A[1] + 0.8, A[2] + o - 0.2], [B[0], B[1] + 0.8, B[2] + o - 0.2], 0.018, OCHRE); } for (let i = 0; i < 9; i++) { const u = (i + 0.5) / 9; b.addBox(A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u, A[2] + (B[2] - A[2]) * u, 0.16, 0.02, 0.42, STEEL, METAL); } b.addBevelBox(B[0], B[1], B[2] - 0.05, 0.6, 0.05, 0.62, STEEL, METAL, 0.01); }); }
  // pipa uap dan kabel di muka
  b.addTube([[-1.9, 0.6, 3.05], [-1.9, 3.9, 2.95], [-1.72, 4.9, 2.2], [-1.35, 9.4, 1.78], [-1.0, 14.4, 1.42]], 0.075, [0.34, 0.33, 0.31], [0.4, 0.5, 0, 'logam'], 10);
}
function lattice(b) { // rangka baja terbuka di puncak, titik asal di Y2
  const P = (sx, sz, y) => [sx * hr(y), y - Y2, sz * hr(y)], C = [[-1, -1], [1, -1], [1, 1], [-1, 1]], n = 5;
  b.addBevelBox(0, 0.06, 0, 2.9, 0.1, 2.9, STEEL, METAL, 0.02); for (let s = 0; s < 4; s++) onSide(b, s, () => { for (const y of [0.5, 0.95]) b.addTube([[-1.4, y, 1.4], [1.4, y, 1.4]], 0.02, OCHRE, METAL, 6); for (let i = 0; i <= 6; i++) strut(b, [-1.4 + i * 0.467, 0.1, 1.4], [-1.4 + i * 0.467, 0.95, 1.4], 0.018, OCHRE); });
  C.forEach(([x, z], k) => { const [x2, z2] = C[(k + 1) % 4]; b.addTube([P(x, z, Y2), P(x, z, Y3)], 0.07, mul(OCHRE, 0.9), [0.5, 0.4, 0, 'logam'], 8); for (let i = 0; i < n; i++) { const a = Y2 + ((Y3 - Y2) * i) / n, c = Y2 + ((Y3 - Y2) * (i + 1)) / n; strut(b, P(x, z, a), P(x2, z2, c), 0.028, mul(OCHRE, 0.8)); strut(b, P(x2, z2, a), P(x, z, c), 0.028, mul(OCHRE, 0.8)); strut(b, P(x, z, c), P(x2, z2, c), 0.036, OCHRE); } });
  b.addBevelBox(0, Y3 - Y2 + 0.08, 0, 1.5, 0.14, 1.5, STEEL, METAL, 0.03); for (const s of [-1, 1]) b.at([s * 0.18, Y3 - Y2 + 0.42, 0], {}, () => b.addCylinder(0, 0, 0, 0.30, 0.09, 'z', mul(OCHRE, 0.8), METAL, 18)); strut(b, [0, Y3 - Y2 + 0.1, 0], [0, Y3 - Y2 + 1.5, 0], 0.03, STEEL); b.addTube([[0.18, Y3 - Y2 + 0.2, 0], [0.12, 0.2, 0]], 0.014, [0.08, 0.08, 0.09], METAL, 5); b.addTube([[-0.18, Y3 - Y2 + 0.2, 0], [-0.12, 0.2, 0]], 0.014, [0.08, 0.08, 0.09], METAL, 5);
}
function hall(b) { // aula mesin beratap pelana, menempel di kanan menara
  const [x, z, w, d] = HALL, x0 = x - w, x1 = x + w, h = 2.9;
  b.addBevelBox(x, 0.2, z - d / 2, w * 2 + 0.2, 0.5, d + 0.2, [0.25, 0.25, 0.26], [0.9, 0, 0, 'beton'], 0.04);
  for (let i = 0; i < 18; i++) { const a = x0 + (i / 18) * w * 2, c = x0 + ((i + 1) / 18) * w * 2, col = mul([0.38, 0.26, 0.15], 0.8 + rnd(i, 3) * 0.35); b.addBox((a + c) / 2, h / 2 + 0.3, z, c - a - 0.02, h, 0.08 + (i % 2) * 0.03, col, LOGAM); }
  for (const X of [x0, x1]) { b.addBox(X, h / 2 + 0.3, z - d / 2, 0.08, h, d, [0.34, 0.24, 0.14], LOGAM); }
  const ry = h + 0.3, top = 1.25; for (const s of [-1, 1]) { const zc = z - d / 2; b.addQuad([x0 - 0.2, ry - 0.08, zc + s * (d / 2 + 0.25)], [x1 + 0.2, ry - 0.08, zc + s * (d / 2 + 0.25)], [x1 + 0.2, ry + top, zc], [x0 - 0.2, ry + top, zc], [0, 0.9, s * 0.45], SNOW, [0.92, 0, 0]); b.addBevelBox(x, ry - 0.13, zc + s * (d / 2 + 0.25), w * 2 + 0.4, 0.12, 0.1, STEEL, METAL, 0.02); }
  for (const X of [x0 - 0.02, x1 + 0.02]) b.addTri([X, ry - 0.05, z], [X, ry - 0.05, z - d], [X, ry + top - 0.05, z - d / 2], [0.33, 0.23, 0.14], LOGAM, [x, 0, z - d / 2]);
  for (const X of HALLWIN) { b.addBevelBox(x + X, 2.0, z + 0.07, 0.86, 1.02, 0.1, mul(STEEL, 0.8), PAINT, 0.02); b.addBox(x + X, 2.0, z + 0.125, 0.72, 0.88, 0.01, [0.035, 0.05, 0.07], [0.15, 0.3, 0]); for (const o of [-0.12, 0.12]) b.addBox(x + X + o, 2.0, z + 0.14, 0.025, 0.88, 0.02, STEEL, METAL); b.addBox(x + X, 2.1, z + 0.14, 0.72, 0.03, 0.02, STEEL, METAL); b.addBevelBox(x + X, 1.46, z + 0.13, 0.98, 0.06, 0.2, [0.60, 0.66, 0.75], [0.9, 0, 0], 0.02); }
  for (let i = 0; i < 16; i++) { const X = x0 + 0.1 + rnd(i, 5) * w * 2, L = 0.12 + rnd(i, 6) * 0.35; b.addTube([[X, ry - 0.18, z + 0.27], [X, ry - 0.18 - L, z + 0.27]], [0.028, 0.003], [0.55, 0.68, 0.82], [0.15, 0.2, 0], 6); } // es menggantung
  b.at([x + 1.9, 0, z - 1.6], {}, () => b.addLathe(0, 0, [[0.30, 3.2, STEEL], [0.27, 6.2, mul(STEEL, 1.1)], [0.34, 6.25, STEEL], [0.34, 6.45, STEEL], [0.24, 6.45, [0.02, 0.02, 0.02]], [0, 6.4, [0.02, 0.02, 0.02]]], 20, [0.5, 0.4, 0, 'logam']));
}
/** Tumpukan pipa bor di rak kayu; ujung pipa berlubang. */
function pipes(b, n = 6, L = 4.6) {
  const r = 0.115, col = (i) => mix3([0.20, 0.21, 0.23], RUST, rnd(i, 4) * 0.55); let id = 0;
  for (const z of [-1.4, 0, 1.4]) { b.addBevelBox(0, 0.09, z, n * r * 2 + 0.5, 0.18, 0.2, [0.26, 0.16, 0.085], [0.85, 0, 0, 'kayu'], 0.02); for (const s of [-1, 1]) b.addBevelBox(s * (n * r + 0.12), 0.45, z, 0.10, 0.75, 0.10, STEEL, METAL, 0.015); }
  for (let j = 0; j < 4; j++) for (let i = 0; i < n - (j % 2); i++) { const x = (i - (n - 1 - (j % 2)) / 2) * r * 2.04, y = 0.18 + r + j * r * 1.78, c = col(id++), o = (rnd(id, 2) - 0.5) * 0.3;
    b.at([x, y, o], { rx: Math.PI / 2 }, () => b.addLathe(0, 0, [[r * 0.72, L / 2 - 0.3, [0.01, 0.01, 0.012]], [r * 0.72, L / 2, mul(c, 0.5)], [r, L / 2, c]].map(([a, y2, k]) => [a, y2, k]), 14, [0.5, 0.5, 0, 'logam'])); b.addCylinder(x, y, o, r, L, 'z', c, [0.45, 0.5, 0, 'logam'], 14); b.addCylinder(x, y, o + L / 2 - 0.16, r * 1.16, 0.26, 'z', mul(c, 1.25), [0.4, 0.6, 0, 'logam'], 14); b.addCylinder(x, y, o + L / 2 - 0.028, r * 0.72, 0.012, 'z', [0.008, 0.008, 0.01], [1, 0, 0], 12); }
}
/** Truk bak tua berhidung, menghadap +z. */
function truck(b) {
  const body = [0.20, 0.27, 0.17], dark = [0.05, 0.055, 0.06], P = [0.45, 0.15, 0, 'logam'];
  for (const s of [-1, 1]) b.addBevelBox(s * 0.42, 0.62, -0.3, 0.12, 0.16, 5.4, dark, METAL, 0.02);
  for (const [z, k] of [[1.75, 1], [-1.35, 2], [-2.35, 2]]) for (const s of [-1, 1]) for (let i = 0; i < k; i++) b.at([s * (0.92 - i * 0.28), 0.48, z], { rz: Math.PI / 2 }, () => { b.addLathe(0, 0, [[0.24, -0.12, dark], [0.44, -0.12, dark], [0.48, -0.07, dark], [0.48, 0.07, dark], [0.44, 0.12, dark], [0.24, 0.12, dark]], 26, [0.9, 0, 0]); b.addLathe(0, 0, [[0.24, -0.09, mul(body, 1.3)], [0.24, 0.09, mul(body, 1.3)], [0.10, 0.06, body], [0.09, 0.13, STEEL], [0, 0.13, STEEL]], 16, PAINT); b.addLathe(0, 0, [[0.24, 0.09, body], [0.24, -0.09, body], [0.10, -0.06, body], [0.09, -0.13, STEEL], [0, -0.13, STEEL]], 16, PAINT); for (let q = 0; q < 14; q++) b.at([Math.cos((q / 14) * TAU) * 0.475, 0, Math.sin((q / 14) * TAU) * 0.475], { ry: -(q / 14) * TAU }, () => b.addBox(0, 0, 0, 0.03, 0.22, 0.09, dark, [0.95, 0, 0])); });
  b.addBevelBox(0, 1.12, 2.0, 1.15, 0.72, 1.35, body, P, 0.12); b.addBevelBox(0, 0.92, 2.72, 1.0, 0.62, 0.08, mul(body, 0.6), PAINT, 0.03); for (let i = 0; i < 7; i++) b.addBox(-0.36 + i * 0.12, 0.95, 2.775, 0.035, 0.46, 0.02, [0.42, 0.44, 0.44], METAL);
  for (const s of [-1, 1]) { b.at([s * 0.82, 0.86, 1.78], {}, () => { b.addBevelBox(0, 0.16, 0, 0.42, 0.10, 1.25, body, P, 0.05); b.addBevelBox(0, -0.06, 0.62, 0.42, 0.42, 0.08, body, P, 0.03); }); b.at([s * 0.82, 1.18, 2.42], { rx: Math.PI / 2 }, () => b.addLathe(0, 0, [[0.06, -0.10, body], [0.14, 0, body], [0.14, 0.05, [0.5, 0.5, 0.5]], [0.12, 0.05, [0.9, 0.8, 0.55]], [0, 0.07, [0.95, 0.85, 0.6]]], 18, [0.2, 0.3, 0.1])); b.addTube([[s * 0.78, 1.6, 1.25], [s * 1.12, 1.75, 1.35]], 0.015, dark, METAL, 6); b.addBevelBox(s * 1.14, 1.85, 1.35, 0.04, 0.32, 0.18, dark, METAL, 0.01); }
  b.addBevelBox(0, 0.62, 2.86, 2.1, 0.20, 0.14, mul(STEEL, 0.8), METAL, 0.03); b.addBevelBox(0, 1.30, 0.70, 1.85, 1.20, 1.25, body, P, 0.08); b.addBevelBox(0, 2.05, 0.66, 1.70, 0.62, 1.10, body, P, 0.10); b.addBox(0, 2.02, 1.218, 1.44, 0.42, 0.02, [0.05, 0.075, 0.10], [0.1, 0.3, 0]); b.addBox(0, 2.02, 1.232, 0.05, 0.44, 0.02, body, P); for (const s of [-1, 1]) { b.addBox(s * 0.856, 2.02, 0.68, 0.02, 0.40, 0.78, [0.05, 0.075, 0.10], [0.1, 0.3, 0]); b.addBox(s * 0.93, 1.3, 0.35, 0.02, 0.04, 0.16, STEEL, METAL); }
  b.addBevelBox(0, 2.40, 0.64, 1.66, 0.12, 1.06, SNOW, [0.92, 0, 0], 0.05); b.addBevelBox(0, 1.50, 2.0, 1.0, 0.07, 1.1, SNOW, [0.92, 0, 0], 0.03);
  b.addBevelBox(0, 0.98, -1.75, 2.15, 0.14, 3.5, [0.24, 0.15, 0.08], [0.85, 0, 0, 'kayu'], 0.02); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.addBevelBox(s * 1.05, 1.16 + i * 0.20, -1.75, 0.06, 0.17, 3.5, mul([0.25, 0.16, 0.085], 0.85 + rnd(i, s + 3) * 0.3), [0.85, 0, 0, 'kayu'], 0.015); for (let i = 0; i < 3; i++) b.addBevelBox(0, 1.16 + i * 0.20, -3.48, 2.1, 0.17, 0.06, mul([0.25, 0.16, 0.085], 0.9), [0.85, 0, 0, 'kayu'], 0.015);
  b.at([0, 1.04, -1.75], {}, () => { for (let i = 0; i < 9; i++) b.addCylinder(-0.8 + (i % 5) * 0.38 + (i > 4 ? 0.19 : 0), 0.15 + (i > 4 ? 0.26 : 0), 0, 0.14, 3.2, 'z', mix3([0.2, 0.21, 0.23], RUST, rnd(i, 9) * 0.5), [0.45, 0.5, 0, 'logam'], 12); });
}
/** Tutup besi kecil berkarat di atas lubang bor 23 cm: benda yang benar-benar ada di sana. */
function cap(b) {
  const rust = (k) => mul(mix3([0.075, 0.032, 0.018], [0.27, 0.095, 0.032], k), 1), R0 = 0.155, M = [0.75, 0.35, 0, 'batu'];
  b.at([0, 0.02, 0], {}, () => { for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; b.addRock(Math.cos(a) * 0.42, -0.02, Math.sin(a) * 0.42, 0.12 + rnd(i, 1) * 0.07, 0.05, 0.11, [0.27, 0.26, 0.26], i + 3, 10, 6); } });
  b.addLathe(0, 0, [[0.36, 0, [0.24, 0.23, 0.23]], [0.34, 0.045, [0.28, 0.27, 0.27]], [0.12, 0.05, [0.25, 0.24, 0.23]]], 36, [0.95, 0, 0, 'beton']);
  b.addLathe(0, 0, [[0.135, 0.03, rust(0.1)], [0.135, 0.125, rust(0.4)], [R0 + 0.02, 0.13, rust(0.2)], [R0 + 0.025, 0.155, rust(0.7)], [R0 + 0.01, 0.17, rust(0.9)], [0.10, 0.178, rust(0.6)], [0.03, 0.184, rust(0.8)], [0, 0.184, rust(0.8)]], 44, M);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + 0.1, x = Math.cos(a) * 0.142, z = Math.sin(a) * 0.142; b.at([x, 0.17, z], { ry: a }, () => { b.addLathe(0, 0, [[0.017, 0, rust(0.2)], [0.017, 0.016, rust(1)], [0.009, 0.018, rust(0.6)], [0.008, 0.03, rust(0.4)], [0, 0.031, rust(0.4)]], 6, [0.5, 0.5, 0]); }); }
  b.addTube([[-0.045, 0.18, 0], [-0.045, 0.225, 0], [0.045, 0.225, 0], [0.045, 0.18, 0]], 0.008, rust(0.5), [0.6, 0.5, 0, 'logam'], 8);
  for (let i = 0; i < 26; i++) { const a = rnd(i, 21) * TAU, r = Math.sqrt(rnd(i, 22)) * 0.13, s = 0.006 + rnd(i, 23) * 0.016; b.addSphere(Math.cos(a) * r, 0.181, Math.sin(a) * r, s, 0.0025, s, i % 3 ? rust(1) : mul(RUST, 0.45), [0.95, 0, 0], 8, 4); }
}
const litBox = (b, x, y, z, w, h, k = 0.9) => { b.addBox(x, y, z, w, h, 0.01, WARM, [0.3, 0, k]); };
const flakes = (b, n, seed, s0, s1) => { for (let i = 0; i < n; i++) { const p = [rnd(i, seed) * 16, rnd(i, seed + 1) * 8, rnd(i, seed + 2) * 10], s = s0 + rnd(i, seed + 3) ** 2 * (s1 - s0); b.addSphere(...p, s, s, s, [0.80, 0.85, 0.95], [1, 0, 0.22], 6, 4); } };
/** Tirai aurora: sinar tegak yang memudar ke atas. */
function curtain(b, seed) { sheet(b, 120, 8, (u, v) => { const x = (u - 0.5) * 62; return [x, 8 + Math.sin(u * 7 + seed) * 2.2 + v * (8 + 5 * noise(u * 9, seed)), -40 + Math.sin(u * 11 + seed) * 2.5]; }, (u, v) => { const k = (0.25 + 0.95 * noise(u * 34, seed, 2) ** 1.5) * smooth(v * 7) * (1 - v) ** 1.5 * smooth(u * 5) * smooth((1 - u) * 5); return mix3([0.10, 0.95, 0.50], [0.45, 0.20, 0.85], v ** 0.8).map((q) => q * k); }, GLOW, [0, 10, -90]); }
const HOLES = Array.from({ length: 14 }, (_, i) => { const y = 1.4 + rnd(i, 1) * 12.2, u = (rnd(i, 2) - 0.5) * 1.5; return { y, u, s: i % 3 === 2 ? 1 : 0, w: 0.42 + rnd(i, 3) * 0.5, h: 0.5 + rnd(i, 4) * 0.55, at: 0.30 + (i / 14) * 0.6 }; }).filter((h) => Math.abs(h.u * hw(h.y)) > 1.1 || h.y > 4.4);

export default {
  id: 'menara_salju',
  title: 'Menara Bor di Salju',
  desc: 'menara bor raksasa tahun 1970-an di dataran salju kutub saat senja, dari proyek yang sibuk sampai ditinggalkan dan berkarat; tutup besi kecil di atas lubang terdalam',
  safeZone: { xMin: -2.6, xMax: 2.4, zMin: 1.9, zMax: 4.4 },
  sceneProps: ['salju', 'asap', 'tua', 'aurora'],
  getLamps: (t, p) => { const k = 1 - smooth((p.tua ?? 0) * 3.2); return [[TW[0] + 0.05, 2.7, TW[1] + 4.2, 1.7 * k], [-3.6, 3.5, 0.6, 3.0 * k], [HALL[0] + TW[0] - 0.3, 2.4, TW[1] + HALL[1] + 1.4, 2.6 * k]]; },

  build(b, place) {
    ground(b);
    for (let i = 0; i < 7; i++) { const x = -15 + i * 5.2, z = -21 - i * 0.7; strut(b, [x, 0, z], [x, 5.2, z], 0.09, [0.12, 0.085, 0.06], [0.9, 0, 0, 'kayu']); b.addBevelBox(x, 4.8, z, 1.5, 0.12, 0.12, [0.12, 0.085, 0.06], [0.9, 0, 0, 'kayu'], 0.02); if (i < 6) for (const o of [-0.6, 0.6]) b.addTube(Array.from({ length: 9 }, (_, k) => { const u = k / 8; return [x + o + 5.2 * u, 4.9 - Math.sin(Math.PI * u) * 0.7, z - 0.7 * u]; }), 0.018, [0.03, 0.03, 0.04], METAL, 4); }
    b.at([-4.7, G, -2.3], { ry: 0.42 }, () => pipes(b)); b.at([4.6, G, -3.0], { ry: -0.25 }, () => pipes(b, 5, 3.6));
    for (const [x, z, s] of [[2.55, -4.1, 0.9], [3.05, -4.4, 0.9], [2.75, -3.6, 0.85], [-2.9, -4.6, 0.9]]) place(b, 'tong', [x, z], { s, col: s > 0.88 ? [0.10, 0.22, 0.30] : [0.42, 0.14, 0.05] }); place(b, 'peti', [-2.6, -3.9], { ry: 0.4 }); place(b, 'peti', [-3.3, -4.2], { ry: -0.2, s: 1.2 });
    
    for (const x of [-3.6]) { strut(b, [x, 0, 0.3], [x, 3.7, 0.3], 0.055, STEEL); b.addTube([[x, 3.65, 0.3], [x, 3.85, 0.45], [x, 3.75, 0.7]], 0.03, STEEL, METAL, 8); b.at([x, 3.62, 0.72], {}, () => b.addLathe(0, 0, [[0.24, -0.08, STEEL], [0.10, 0.10, mul(STEEL, 1.4)], [0, 0.12, STEEL]], 20, METAL)); }
    for (let i = 0; i < 9; i++) { const x = (rnd(i, 1) - 0.5) * 16, z = 4.4 - rnd(i, 2) * 2 - Math.abs(x) * 0.2; if (Math.abs(x) > 3.4) b.addRock(x, land(x, z) + 0.04, z, 0.35 + rnd(i, 3) * 0.4, 0.22, 0.3, [0.42, 0.47, 0.55], i + 2, 12, 8); }
  },

  meshes: {
    tutup: (b) => b.at([0, 0, 0], { ry: 0.3 }, () => cap(b)),
    menara: tower, rangka: lattice, aula: hall, truk: truck,
    jendela: (b) => { for (const [x, y, z, w, h, s] of WINDOWS) if (rnd(x * 9 + y, s) > 0.18) onSide(b, s, () => litBox(b, x, y, z + 0.060, w, h, 0.5 + rnd(y, x * 5) * 0.5)); litBox(b, 0.05, 2.72, hw(1) + 0.13, 1.3, 0.10, 1.4); },
    jendela2: (b) => { for (const X of HALLWIN) litBox(b, HALL[0] + X, 2.0, HALL[1] + 0.133, 0.72, 0.88, 0.55 + rnd(X * 3, 2) * 0.35); },
    bohlam: (b) => b.addSphere(0, 0, 0, 0.07, 0.06, 0.07, [1, 0.82, 0.5], [0.2, 0, 2.2], 12, 8),
    merah: (b) => b.addSphere(0, 0, 0, 0.11, 0.13, 0.11, [1, 0.06, 0.03], [0.2, 0, 2.2], 12, 8),
    kerucut: (b) => b.at([0, 0, 0], {}, () => b.addLathe(0, 0, [[1.5, -3.4, [0, 0, 0]], [0.9, -2, mul(WARM, 0.10)], [0.12, 0, mul(WARM, 0.45)]], 28, [1, 0, 1])),
    ...Object.fromEntries(HOLES.map((h, i) => [`lubang${i}`, (b) => onSide(b, h.s, () => { const z = hw(h.y) + 0.075, x = h.u * hw(h.y), P = []; for (let k = 0; k < 7; k++) { const a = (k / 7) * TAU + i; P.push([x + Math.cos(a) * h.w * (0.5 + rnd(k, i) * 0.25), h.y + Math.sin(a) * h.h * (0.5 + rnd(k, i + 9) * 0.25), z - Math.sin(a) * h.h * 0.04]); } for (let k = 0; k < 7; k++) { b.addTri([x, h.y, z], P[k], P[(k + 1) % 7], [0.010, 0.011, 0.014], [1, 0, 0], [x, h.y, -5]); b.addTube([P[k], P[(k + 1) % 7]], 0.022, mul(RUST, 0.9), [0.8, 0.2, 0], 5); } b.addTube([[x - h.w * 0.6, h.y, z + 0.01], [x + h.w * 0.6, h.y + 0.05, z + 0.01]], 0.022, RUST, [0.8, 0.2, 0], 5); })])),
    puing: (b) => { for (let i = 0; i < 16; i++) { const x = -4 + rnd(i, 1) * 8, z = -4.4 + rnd(i, 2) * 3.4; b.at([x, G + 0.05 + rnd(i, 3) * 0.1, z], { ry: i, rx: (rnd(i, 4) - 0.5) * 0.5, rz: (rnd(i, 5) - 0.5) * 0.6 }, () => (i % 3 ? b.addBox(0, 0, 0, 0.7 + rnd(i, 6) * 0.6, 0.025, 0.45, mix3(PANEL, RUST, rnd(i, 7)), LOGAM) : strut(b, [-0.7, 0, 0], [0.7, 0.15, 0], 0.035, RUST))); } },
    timbunan: (b) => { const M2 = [[-4.7, -2.0, 2.6, 0.95], [4.7, -2.6, 2.4, 0.8], [-3.0, -4.6, 2.0, 0.9], [2.9, -4.3, 1.9, 0.9], [0.2, -5.0, 2.0, 0.62], [6.4, -6.2, 4.0, 1.5], [-5.4, -7, 3.6, 1.6]]; const h = (x, z) => M2.reduce((s, [a, c, r, k]) => s + k * Math.exp(-(((x - a) ** 2 + (z - c) ** 2 * 1.6) / (r * r * 0.45))), 0) * (0.8 + 0.4 * noise(x, z, 3)); sheet(b, 80, 44, (u, v) => { const x = -10 + u * 20, z = -0.6 - v * 8.4; return [x, h(x, z) - 0.03, z]; }, (u, v) => mul(SNOW, 0.86 + 0.3 * noise(u * 30, v * 20, 4)), [0.92, 0, 0], (p) => [p[0], -60, p[2]]); },
    topiSalju: (b) => { for (const y of FLOORS.concat([Y1])) for (let s = 0; s < 2; s++) onSide(b, s, () => { const h = hw(y === Y1 ? Y1 - 0.01 : y + 0.9), Y = (y === Y1 ? Y1 : y + 0.9) + 0.07, pts = [], rr = []; for (let i = 0; i <= 26; i++) { const u = i / 26; pts.push([(u - 0.5) * h * 2, Y + (noise(u * 7, y) - 0.5) * 0.06, h + 0.05]); rr.push(0.045 + 0.10 * noise(u * 5 + y, s * 3, 2) * smooth(u * 9) * smooth((1 - u) * 9)); } b.addTube(pts, rr, SNOW, [0.92, 0, 0], 9); }); },
    saljuDekat: (b) => flakes(b, 170, 1, 0.010, 0.022), saljuJauh: (b) => flakes(b, 260, 11, 0.022, 0.050),
    aurora1: (b) => curtain(b, 1), aurora2: (b) => curtain(b, 5.3),
    hembus: (b) => b.addSphere(0, 0, 0, 1, 1, 1, [0.62, 0.72, 0.92], [1, 0.5, 1], 20, 12),
    toples: (b) => { for (let i = 0; i < 46; i++) { const a = (i / 46) * TAU * 2, r = 0.50 + rnd(i, 2) * 0.32; b.addSphere(Math.cos(a) * r, 0.0, Math.sin(a) * r, 0.17 + rnd(i, 3) * 0.12, 0.035 + rnd(i, 4) * 0.035, 0.17 + rnd(i, 5) * 0.12, SNOW, [0.92, 0, 0], 20, 10); } for (let i = 0; i < 9; i++) { const a = 2.2 + rnd(i, 6) * 1.8, r = 0.05 + rnd(i, 7) * 0.085; b.addSphere(Math.cos(a) * r, 0.187, Math.sin(a) * r, 0.03, 0.010, 0.026, SNOW, [0.92, 0, 0], 10, 6); } },
  },

  animate({ draw, mesh, life, t, p, at, shadow }) {
    const tua = clamp(p.tua ?? 0), on = 1 - smooth(tua * 3.2), rust = (k) => (tua > 0.01 ? [...RUST, clamp(tua * k)] : undefined), T = at(TW[0], 0, TW[1]), wind = p.wind ?? 1;
    draw(mesh.menara, T, { tint: rust(0.52) }); draw(mesh.aula, T, { tint: rust(0.38) });
    const lean = smooth((tua - 0.55) * 2.2); draw(mesh.rangka, at(TW[0] + lean * 0.12, Y2, TW[1], { rz: -0.13 * lean, rx: 0.05 * lean }), { tint: rust(0.7) });
    if (tua < 0.34) { const out = smooth((tua - 0.12) * 4.5); draw(mesh.truk, at(2.55 + out * 4.2, G, -1.3 + out * 10, { ry: 0.32 })); }
    HOLES.forEach((h, i) => { if (tua > h.at) draw(mesh[`lubang${i}`], T); });
    if (tua > 0.3) draw(mesh.puing, at(0, -0.3 * (1 - smooth((tua - 0.3) * 4)), 0));
    if (tua > 0.02) { draw(mesh.timbunan, at(0, G - 0.12, 0, { s: [1, 0.05 + tua * 0.95, 1] })); }
    if (tua > 0.45) draw(mesh.topiSalju, at(TW[0], -0.12 * (1 - smooth((tua - 0.45) * 3)), TW[1]));
    const cp = smooth((tua - 0.45) * 5); if (cp > 0.01) { draw(mesh.tutup, at(TUTUP[0], G - 0.035 - 0.24 * (1 - cp), TUTUP[1])); draw(mesh.toples, at(TUTUP[0], G - 0.02 - 0.2 * (1 - cp), TUTUP[1])); }
    if (shadow) return;
    if (on > 0.02) {
      if (on > 0.35) draw(mesh.jendela, T); if (on > 0.6) draw(mesh.jendela2, T);
      const f = on * (0.94 + 0.06 * Math.sin(t * 11)); draw(mesh.bohlam, at(-3.6, 3.60, 0.72)); draw(mesh.kerucut, at(-3.6, 3.58, 0.72), { glow: 0.55 * f }); life.halo(draw, -3.6, 3.6, 0.72, 0.55, 0.7 * f, WARM); life.halo(draw, TW[0] + 0.05, 2.7, TW[1] + 3.5, 0.9, 0.45 * f, WARM);
      for (const X of HALLWIN) life.halo(draw, TW[0] + HALL[0] + X, 2.0, TW[1] + HALL[1] + 0.3, 0.8, 0.13 * f, WARM);
      const bl = Math.max(0, Math.sin(t * 2.4)) ** 2; draw(mesh.merah, at(TW[0], Y3 + 1.6, TW[1])); life.halo(draw, TW[0], Y3 + 1.6, TW[1], 0.9, (0.25 + 0.9 * bl) * on, [1, 0.10, 0.05]);
      const a = (p.asap ?? 1) * on; if (a > 0.03) { for (let i = 0; i < 16; i++) { const u = (t * 0.11 + i / 16) % 1; life.halo(draw, TW[0] + HALL[0] + 1.9 + u * u * 4.2 * wind + Math.sin(t * 0.7 + i * 2) * 0.2 * u, 6.5 + u * 5.2, TW[1] + HALL[1] - 1.6, 0.35 + u * 1.5, 0.17 * a * Math.sin(Math.PI * Math.min(1, u * 1.15)) * (1 - u * 0.4), [0.62, 0.56, 0.62]); } }
    }
    const au = p.aurora ?? 0; if (au > 0.01) { draw(mesh.aurora1, at(Math.sin(t * 0.13) * 2.5, 2, 0), { glow: 0.75 * au * (0.8 + 0.2 * Math.sin(t * 0.7)) }); draw(mesh.aurora2, at(-Math.sin(t * 0.11 + 1) * 3, 4.5, -2), { glow: 0.55 * au * (0.75 + 0.25 * Math.sin(t * 0.5 + 2)) }); }
    const sn = p.salju ?? 1; if (sn > 0.02) for (const [m, y, vy, vx, z, n] of [['saljuDekat', 0, 0.95, 0.55, -4.5, 1], ['saljuJauh', 0, 1.25, 0.75, -13, 2]]) { const oy = 8 - ((t * vy * (0.6 + sn * 0.4)) % 8), ox = (t * vx * wind) % 16; for (let i = 0; i < 2; i++) for (let j = 0; j < n + 1; j++) draw(mesh[m], at(-24 + ox + i * 16 + (n - 1) * 0 + 8, y + oy + (j - 1) * 8, z)); }
    for (let i = 0; i < 9; i++) { const u = (t * (0.05 + rnd(i, 1) * 0.04) * (0.5 + wind * 0.5) + rnd(i, 2)) % 1, z = 1.2 - rnd(i, 3) * 11; draw(mesh.hembus, at(-11 + u * 22, 0.16 + rnd(i, 4) * 0.2, z, { s: [1.9 + rnd(i, 5) * 1.6, 0.14 + rnd(i, 6) * 0.12, 0.6] }), { glow: 0.13 * Math.sin(Math.PI * u) * Math.min(1.6, sn * wind) }); }
  },

  crowd: [
    { character: 'pekerja_proyek', x: 0.2, z: -2.0, speed: 0.42, turn: true, range: [-1.0, 1.1], props: { scarfColor: '#a8483a', topColor: '#3a4660' } },
    { character: 'bapak_peci', x: -1.75, z: -2.7, pose: 'explain', props: { hat: 'beanie', hatColor: '#7c3a2e', outfit: 'jacket', outfitColor: '#4d5a46', scarfColor: '#c9a24a', held: 'none' } },
    { character: 'petani_muda', x: -2.45, z: -2.9, pose: 'idle', props: { hat: 'beanie', hatColor: '#36506e', outfit: 'jacket', outfitColor: '#8a4f2c', scarfColor: '#d8d2c4', held: 'none' } },
  ],

  lighting: {
    ms_senja: { base: 'golden_hour', sunDir: [-0.72, 0.40, 0.50], sunColor: [1.22, 0.66, 0.42], skyColor: [0.30, 0.42, 0.78], groundColor: [0.20, 0.20, 0.34], fogColor: [0.46, 0.36, 0.50], fogDensity: 0.012, skyTop: [0.055, 0.085, 0.26], skyHorizon: [0.86, 0.42, 0.34], sunGlow: [0.55, 0.30, 0.18], sunScreen: [0.16, 0.42], stars: 0.35, lampGlow: 1.4, lampColor: [1.0, 0.62, 0.26], exposure: 1.0, charBoost: 0.70, charRim: 0.7, luma: [35, 170] },
    ms_biru: { base: 'village_night', sunDir: [-0.55, 0.62, 0.55], sunColor: [0.42, 0.52, 0.86], skyColor: [0.16, 0.24, 0.50], groundColor: [0.09, 0.10, 0.20], fogColor: [0.10, 0.14, 0.28], fogDensity: 0.012, skyTop: [0.010, 0.018, 0.075], skyHorizon: [0.12, 0.17, 0.36], moonDisc: [0.5, 0.5, 0], stars: 1.0, lampGlow: 1.7, lampColor: [1.0, 0.62, 0.26], exposure: 1.10, charBoost: 0.55, luma: [12, 130] },
    ms_kelabu: { base: 'vibrant_day', sunDir: [-0.60, 0.55, 0.55], sunColor: [0.66, 0.64, 0.66], skyColor: [0.36, 0.44, 0.60], groundColor: [0.22, 0.24, 0.32], fogColor: [0.40, 0.45, 0.55], fogDensity: 0.020, skyTop: [0.18, 0.22, 0.32], skyHorizon: [0.50, 0.52, 0.60], sunGlow: [0.10, 0.09, 0.08], stars: 0, lampGlow: 1, exposure: 1.0, charBoost: 0.72, luma: [40, 185] },
  },

  shots: {
    ms_wide: { desc: 'jauh; menara bor menjulang di dataran salju saat senja, jendela menyala, pekerja dan truk', showCharacter: false, aperture: 0, camera: { from: [-3.2, 2.6, 14.5], to: [-1.6, 2.2, 12.0], lookFrom: [0.3, 7.4, -8], lookTo: [0.3, 7.6, -8], lensMm: 30 } },
    ms_menara: { desc: 'rendah; menatap ke puncak menara dari bawah', showCharacter: false, aperture: 0, camera: { from: [-2.6, 0.7, 2.6], to: [-1.8, 0.9, 1.2], lookFrom: [-0.4, 7.6, -8], lookTo: [-0.4, 9.8, -8], lensMm: 24 } },
    ms_waktu: { desc: 'time-lapse; puluhan tahun lewat: dari proyek sibuk sampai ditinggalkan, berkarat, dan tertimbun salju', showCharacter: false, aperture: 0, sceneProps: { crowd: false, tua: { from: 0, to: 1, start: 0.06, end: 0.94 } }, camera: { from: [-2.2, 2.2, 13.0], to: [-0.8, 2.0, 12.6], lookFrom: [0.3, 7.8, -8], lookTo: [0.3, 8.2, -8], lensMm: 30 } },
    ms_tutup: { desc: 'detail; tutup besi kecil berkarat di atas lubang bor selebar 23 cm, menara tua di belakang', showCharacter: false, lighting: 'ms_kelabu', aperture: 0.03, sceneProps: { crowd: false, tua: 1 }, camera: { from: [2.3, 0.95, 3.7], to: [2.02, 0.56, 2.35], lookFrom: [1.5, 0.75, 0], lookTo: [1.45, 0.20, 0], lensMm: 30 } },
    ms_ms: { desc: 'sedang; tokoh bicara di depan menara', heroPosition: [0.1, 0.056, 2.6], mood: 'talking', sceneProps: { crowd: false }, camera: { from: [-0.5, 1.3, 7.2], to: [-0.2, 1.3, 6.6], lookFrom: [0.1, 1.35, 2.6], lookTo: [0.1, 1.35, 2.6], lensMm: 40 } },
    ms_cu: { desc: 'dekat; wajah tokoh', heroPosition: [0.1, 0.056, 2.6], mood: 'idle', sceneProps: { crowd: false }, camera: { from: [-0.1, 1.1, 5.6], to: [0.0, 1.1, 5.2], lookFrom: [0.1, 0.98, 2.6], lookTo: [0.1, 0.98, 2.6], lensMm: 60 } },
    ms_jalan: { desc: 'jauh; pekerja lalu-lalang di antara pipa, truk, dan pintu menara', showCharacter: false, aperture: 0.03, camera: { from: [-2.6, 1.7, 5.4], to: [-0.4, 1.7, 5.0], lookFrom: [-0.4, 1.9, -5], lookTo: [0.9, 1.9, -5], lensMm: 34 } },
    ms_malam: { desc: 'jauh; malam kutub, menara menyala di bawah aurora', showCharacter: false, aperture: 0, lighting: 'ms_biru', sceneProps: { aurora: 1, crowd: false, salju: 0.5 }, camera: { from: [2.6, 1.6, 14.0], to: [1.6, 1.8, 12.4], lookFrom: [0.3, 8.6, -8], lookTo: [0.2, 9.0, -8], lensMm: 28 } },
    ms_sepi: { desc: 'jauh; menara tua yang ditinggalkan dalam kabut salju', showCharacter: false, aperture: 0, lighting: 'ms_kelabu', sceneProps: { crowd: false, tua: 1, salju: 1.4 }, camera: { from: [2.4, 1.7, 13.4], to: [1.4, 1.9, 11.6], lookFrom: [0.2, 6.8, -8], lookTo: [0.2, 6.8, -8], lensMm: 30 } },
  },
};
