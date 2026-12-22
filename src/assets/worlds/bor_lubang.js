// Lubang Bor: tanah dibelah tepat di tengah lubang bor, jadi isi lubang (dan Bori) terlihat dari depan.
// Bidang potong = z 0, lubang = setengah tabung berjari-jari R di z 0 .. -R, sumbunya x 0. Bori berdiri di z -0.3 dan y = ujung bornya.
// zona 0 = permukaan + 13 m pertama (diam, Bori yang turun; isi `gali` = y ujung bor supaya dasar lubang mengikutinya).
// zona 1..3 = 30 m, 4 km, 12 km: Bori diam di y 0, dunia yang bergulir ke atas lewat `turun` (0..1 = SCROLL meter).
// Yang padat memakai ubin setinggi P yang berulang; dasar lubang tersusun dari baris setinggi HR yang habis dimakan bor.
import { BOR_TEROWONGAN } from '../props/bor_tambang.js';
import * as BOR from '../props/bor_permukaan.js';
import { C, METAL, PAINT, mix, mul, rnd } from '../props/parts.js';

const R = 1.0, P = 10, HR = 0.4, SCROLL = 12, F = 0.06, FLAT = [0.8, 0, 0], TAU = Math.PI * 2, W1 = TAU / P;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), smooth = (v) => { const u = clamp(v); return u * u * (3 - 2 * u); }, fr = (v) => v - Math.floor(v), lerp = (a, b, u) => a + (b - a) * u;
const range = (n) => [...Array(n).keys()];
const ICE = [0.62, 0.86, 1.0], WARM = [1, 0.62, 0.22], TEAL = [0.10, 0.85, 0.78], EMBER = [1, 0.30, 0.07];

// ---------- ALAT BENTUK ----------
/** Kolom x: rapat di dekat lubang, jarang di tepi, selalu tepat di bibir lubang dan di batas tambahan. */
const columns = (far, extra = [], fine = 0.24) => { const xs = [-R, R, ...extra]; for (let x = R + fine; x < far; x += x < 5 ? fine : 0.62) xs.push(x, -x); return [...new Set(xs.map((x) => +x.toFixed(3)))].sort((a, b) => a - b); };
/** Bidang potong: kisi segitiga dengan warna dan tonjolan per titik. key(x, j) sama di atas dan bawah ubin supaya sambungannya tidak terlihat. */
function face(b, { xs, y0, y1, dy, col, z, mat, skip = () => false, periodic = true, jit = null }) {
  const n = Math.round((y1 - y0) / dy);
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < n; j++) {
    const pt = (x, q) => { const y = y0 + q * dy, k = periodic ? q % n : q; const e = jit && Math.abs(Math.abs(x) - R) > 0.02 ? jit(x, y) : 0, h = Math.round(x * 40); return { p: [x + e * (rnd(h, k + 51) - 0.5), y + e * (rnd(h, k + 77) - 0.5) * (periodic ? 1 : 0), z(x, y, k)], c: col(x, y, k) }; };
    const a = pt(xs[i], j), c = pt(xs[i + 1], j), d = pt(xs[i + 1], j + 1), e = pt(xs[i], j + 1), mx = (xs[i] + xs[i + 1]) / 2, my = y0 + (j + 0.5) * dy;
    if (skip(mx, my)) continue;
    const m = typeof mat === 'function' ? mat(mx, my) : mat, tri = (q, r, s) => b.addTri(q.p, r.p, s.p, [q.c, r.c, s.c], m, [mx, my, -9]);
    if ((i + j) % 2) { tri(a, c, d); tri(a, d, e); } else { tri(a, c, e); tri(c, d, e); }
  }
}
/** Dinding dalam lubang (setengah tabung) dengan alur ulir bekas bor. Terang di tengah supaya Bori punya tepi, gelap di samping. */
function bore(b, y0, y1, col, mat, { dy = 0.1, r = R, groove = 0.022, rough = 0.008, na = 36 } = {}) {
  const n = Math.round((y1 - y0) / dy);
  const pt = (i, q) => { const a = (i / na) * Math.PI, y = y0 + q * dy, k = q % n, g = Math.sin(y * TAU / 0.5 + a * 2) * groove, rr = r + g + (rnd(i, k + 3) - 0.5) * rough * (i % na ? 1 : 0); return [Math.cos(a) * rr, y, -Math.sin(a) * rr]; };
  const cc = (i, q) => { const a = (i / na) * Math.PI, y = y0 + q * dy; return mul(col(y, a), (0.42 + 0.62 * Math.sin(a) ** 1.3) * (0.90 + 0.10 * Math.sin(y * TAU / 0.5 + a * 2)) * (0.94 + rnd(i, (q % n) + 40) * 0.12)); };
  for (let i = 0; i < na; i++) for (let j = 0; j < n; j++) { const A = pt(i, j), B = pt(i + 1, j), D = pt(i + 1, j + 1), E = pt(i, j + 1), my = (A[1] + E[1]) / 2, out = [(A[0] + B[0]) * 4, my, (A[2] + B[2]) * 4]; b.addTri(A, B, D, [cc(i, j), cc(i + 1, j), cc(i + 1, j + 1)], mat, out); b.addTri(A, D, E, [cc(i, j), cc(i + 1, j + 1), cc(i, j + 1)], mat, out); }
}
/** Permukaan setengah lingkaran di dalam lubang: h(r, a) = tinggi. Untuk dasar lubang, bubur es, muka air. */
function bowl(b, h, col, mat, { r = R, nr = 9, na = 22 } = {}) {
  const pt = (i, k) => { const q = (i / nr) * r, a = (k / na) * Math.PI; return [Math.cos(a) * q, h(q, a), -Math.sin(a) * q]; };
  for (let i = 0; i < nr; i++) for (let k = 0; k < na; k++) { const A = pt(i, k), B = pt(i + 1, k), D = pt(i + 1, k + 1), E = pt(i, k + 1), c = [i, i + 1, i + 1, i].map((q, s) => col((q / nr) * r, ((k + (s > 1 ? 1 : 0)) / na) * Math.PI)), dn = [A[0], -60, A[2]]; b.addTri(A, B, D, [c[0], c[1], c[2]], mat, dn); if (i) b.addTri(A, D, E, [c[0], c[2], c[3]], mat, dn); }
}
const pit = (q) => 0.56 * (Math.abs(q) / R) ** 1.45; // penampang dasar lubang: kerucut landai bekas mata bor
/** Dasar lubang: mangkuk di belakang, irisan tanah di depan, dan tumpukan serpihan di tepinya. */
function crater(b, col, mat, seed, chip = col) {
  bowl(b, (q, a) => pit(q) + (rnd(Math.round(q * 20), Math.round(a * 9) + seed) - 0.5) * 0.05 * (q > 0.05 && q < R ? 1 : 0), (q) => mul(col, 0.42 + 0.5 * q), mat);
  for (let i = 0; i < 24; i++) { const a = -R + i * R / 12, c = a + R / 12, ya = pit(a), yc = pit(c); b.addTri([a, -0.02, 0], [c, -0.02, 0], [c, yc, 0], mul(col, 0.95), mat, [a, 0, -9]); b.addTri([a, -0.02, 0], [c, yc, 0], [a, ya, 0], mul(col, 1.02), mat, [a, 0, -9]); }
  for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, x = s * (0.42 + rnd(i, seed) * 0.52), r = 0.03 + rnd(i, seed + 1) * 0.06; b.addRock(x, pit(x) + r * 0.45, -0.02 - rnd(i, seed + 2) * 0.4, r * 1.2, r * 0.9, r, mul(chip, 0.8 + rnd(i, seed + 3) * 0.5), i + seed, 7, 5); }
}
const lip = (x) => { const d = Math.abs(x) - R; return d >= -0.001 && d < 0.02 ? 1.22 : d < 0.3 ? 1.06 : 1; }; // bibir potongan menangkap cahaya

// ---------- ZONA 0: PERMUKAAN DAN 13 METER PERTAMA ----------
const DEPTH = 13.2, LAY = [
  { d: 0.14, c: [0.10, 0.15, 0.04] }, { d: 0.95, c: [0.135, 0.078, 0.042] }, { d: 2.4, c: [0.30, 0.15, 0.07] }, { d: 4.0, c: [0.38, 0.235, 0.12] }, { d: 5.9, c: [0.29, 0.175, 0.105] },
  { d: 7.7, c: [0.22, 0.155, 0.125] }, { d: 9.6, c: [0.19, 0.155, 0.15] }, { d: 11.4, c: [0.145, 0.13, 0.145] }, { d: 99, c: [0.10, 0.095, 0.12] },
];
const land = (x, z = 0) => F + Math.max(0, Math.abs(x) - 6) * 0.03 * Math.sin(x * 0.5) + Math.max(0, -z - 7) * 0.04;
const layY = (k, x) => land(x) - LAY[k].d - (k ? (0.09 + k * 0.018) * Math.sin(x * (0.7 + k * 0.11) + k * 2.1) + 0.05 * Math.sin(x * 2.6 + k) : 0.03 * Math.sin(x * 6));
const layer = (x, y) => { let k = 0; while (k < LAY.length - 1 && y < layY(k, x)) k++; return k; };
const soilCol = (x, y, j = 0) => { const k = layer(x, y), top = k ? layY(k - 1, x) : land(x), e = clamp((top - y) / 0.3); return mul(LAY[k].c, (0.70 + 0.30 * e) * (0.84 + rnd(Math.round(x * 37), j + Math.round(y * 31)) * 0.30)); };
const soilZ = (x, y) => -0.05 + (Math.abs(Math.abs(x) - R) < 0.01 ? 0.05 : 0.03 * Math.sin(x * 3.1 + y * 2.3) + 0.024 * Math.sin(y * 7.1 - x * 1.7));
const POCKET = [-1.02, -5.02]; // mulut liang cacing di dinding kiri

function soil0(b) {
  const xs = columns(16);
  for (let i = 0; i < xs.length - 1; i++) { // tiap lapisan mengikuti garisnya sendiri, jadi batasnya halus
    const a = xs[i], c = xs[i + 1], m = (a + c) / 2; if (Math.abs(m) < R) continue;
    LAY.forEach((L, k) => {
      const up = (x) => (k ? layY(k - 1, x) : land(x)), lo = (x) => Math.max(-DEPTH, layY(k, x)), n = Math.max(1, Math.round((Math.min(DEPTH, L.d) - (LAY[k - 1]?.d ?? 0)) / 0.27));
      for (let j = 0; j < n; j++) {
        const pt = (x, q) => { const y = lerp(up(x), lo(x), q / n); return [x, y, soilZ(x, y)]; }, col = (p, q) => mul(L.c, (0.72 + 0.28 * clamp((up(p[0]) - p[1]) / 0.35)) * (0.84 + rnd(Math.round(p[0] * 40), q + k * 31) * 0.30) * lip(p[0]));
        const A = pt(a, j + 1), B = pt(c, j + 1), D = pt(c, j), E = pt(a, j), M = [0.95, 0, 0, k > 5 ? 'batu' : 'tanah'], cs = [col(A, j + 1), col(B, j + 1), col(D, j), col(E, j)];
        b.addTri(A, B, D, [cs[0], cs[1], cs[2]], M, [m, A[1], -9]); b.addTri(A, D, E, [cs[0], cs[2], cs[3]], M, [m, A[1], -9]);
      }
    });
  }
  bore(b, -DEPTH, 0, (y) => mix(mul(soilCol(0.3, y), 0.62), [0.07, 0.055, 0.06], 0.25), [0.95, 0, 0, 'tanah']);
  b.addBox(0, -DEPTH, -0.5, 2.1, 0.1, 1.0, [0.05, 0.04, 0.05]);
  const clear = (x, y, r) => Math.abs(x) > R + r + 0.04 && !(x < -0.9 && x > -3.1 && Math.abs(y - POCKET[1]) < 0.5 + r);
  for (let i = 0; i < 230; i++) { // kerikil di atas, bongkah di bawah
    const x = (rnd(i, 1) - 0.5) * (i % 3 ? 11 : 30), y = -1.1 - rnd(i, 2) * (DEPTH - 1.2), deep = -y / DEPTH, r = i % 5 ? 0.04 + rnd(i, 3) * 0.09 : 0.12 + rnd(i, 3) * (0.14 + deep * 0.16); if (!clear(x, y, r * 1.3)) continue;
    b.addRock(x, y, -0.03 - r * 0.25, r * (1 + rnd(i, 4) * 0.5), r * 0.82, r * 0.6, mix([[0.34, 0.31, 0.27], [0.26, 0.26, 0.28], [0.40, 0.30, 0.20]][i % 3], LAY[layer(x, y)].c, 0.2 + rnd(i, 5) * 0.3), i + 1, r > 0.14 ? 11 : 8, r > 0.14 ? 7 : 5);
  }
  // Akar: menyebar dari pohon, sebagian menjuntai masuk ke dalam lubang
  for (const [x0, n, s] of [[-4.9, 7, 1.25], [2.7, 7, 1.3], [-1.9, 5, 1.1], [7.4, 8, 1.4], [-8.6, 8, 1.4], [12, 6, 1.3]]) for (let i = 0; i < n; i++) {
    const dir = (i / (n - 1) - 0.5) * 2, L = (1.7 + rnd(i, x0) * 1.9) * s, pts = [], rad = []; let ok = true;
    for (let j = 0; j <= 11; j++) { const u = j / 11, x = x0 + dir * L * u * 0.85 + (Math.sin(u * 8 + i * 1.7) * 0.15 + Math.sin(u * 17 + i * 3) * 0.05) * (0.2 + u), y = F - 0.05 - u * L * (1.2 - Math.abs(dir) * 0.5) - Math.sin(u * 9 + i * 2) * 0.10; if (Math.abs(x) < R + 0.02) ok = false; if (ok) { pts.push([x, y, 0.025 - u * 0.02]); rad.push(0.056 * s * (1 - u) ** 0.8 + 0.007); } }
    const mid = pts[Math.floor(pts.length / 2)]; if (mid && mid[0] > -4.4 && mid[0] < -2.8) continue; if (pts.length > 2) { b.addTube(pts, rad, vary3([0.23, 0.145, 0.08], i), undefined, 8); const [px, py] = pts[Math.floor(pts.length / 2)]; b.addTube([[px, py, 0.02], [px + 0.18 * (dir || 0.4), py - 0.22, 0.02], [px + 0.2 * (dir || 0.4), py - 0.5, 0.0]].filter((p) => Math.abs(p[0]) > R + 0.02), 0.012, [0.22, 0.14, 0.08], undefined, 5); }
    if (pts.length < 12 && pts.length > 2) { const e = pts[pts.length - 1], sgn = Math.sign(e[0]); b.addTube([[e[0], e[1], -0.05], [sgn * 0.93, e[1] - 0.04, -0.12], [sgn * (0.80 - rnd(i, 6) * 0.12), e[1] - 0.20, -0.2], [sgn * (0.78 - rnd(i, 6) * 0.1), e[1] - 0.42 - rnd(i, 7) * 0.2, -0.24]], [rad[rad.length - 1], 0.024, 0.014, 0.004], [0.27, 0.17, 0.095], undefined, 7); }
  }
  b.at([1.85, -4.55, 0.0], { rz: 0.4 }, () => BOR.fosil(b, 'keong')); b.at([-2.75, -8.2, 0.0], { rz: 0.15, s: 1.15 }, () => BOR.fosil(b, 'ikan')); b.at([2.5, -10.1, 0.0], { rz: 2, s: 1.1 }, () => BOR.fosil(b, 'keong')); b.at([-5.2, -4.4, 0], { rz: -0.2 }, () => BOR.fosil(b, 'ikan'));
  liang(b);
}
const vary3 = (c, i) => mul(c, 0.82 + rnd(i, 91) * 0.36);
/** Liang cacing: rongga gelap berbibir, dengan ruang kecil di ujungnya. */
function liang(b) {
  const [x0, y] = POCKET, path = []; for (let i = 0; i <= 14; i++) { const u = i / 14; path.push([x0 - 0.05 - u * 1.75, y + Math.sin(u * 5.0) * 0.12, 0]); }
  b.at([0, 0, 0.012], { s: [1, 1, 0.12] }, () => { b.addTube(path, path.map((_, i) => 0.235 + (i > 10 ? 0.06 : 0)), [0.22, 0.12, 0.065], [0.95, 0, 0, 'tanah'], 16); b.addSphere(-2.85, y - 0.05, 0, 0.36, 0.32, 0.3, [0.22, 0.12, 0.065], [0.95, 0, 0, 'tanah'], 22, 14); });
  b.at([0, 0, 0.035], { s: [1, 1, 0.10] }, () => { b.addTube(path, 0.185, [0.045, 0.026, 0.018], [1, 0, 0], 16); b.addSphere(-2.85, y - 0.05, 0, 0.29, 0.25, 0.3, [0.045, 0.026, 0.018], [1, 0, 0], 22, 14); });
  b.addSphere(-0.99, y, -0.12, 0.05, 0.235, 0.21, [0.05, 0.03, 0.02], [1, 0, 0], 14, 12);
  // sarangnya: bantal daun dan lentera jamur kecil
  for (let i = 0; i < 7; i++) b.addLeaf([-2.85 + (i - 3) * 0.055, y - 0.24, 0.07], [(i - 3) * 0.3, 0.45, 0.4], 0.14, 0.07, [0.20, 0.30, 0.08], { flex: 0 }); b.addSphere(-2.68, y + 0.10, 0.08, 0.028, 0.028, 0.028, [1, 0.72, 0.3], [0.3, 0, 2], 10, 8);
}
function surface0(b, place) {
  const GR = [0.14, 0.27, 0.07], M = [0.95, 0, 0, 'rumput'], gc = (x, z) => mul(GR, 0.80 + rnd(Math.round(x * 5), Math.round(z * 5)) * 0.34), tri = (A, B, D) => b.addTri(A, B, D, [A, B, D].map((q) => gc(q[0], q[2])), M, [A[0], -60, A[2]]);
  const X = 2.0, na = 24, inn = (i, k) => { const a = (i / na) * Math.PI, c = Math.cos(a), s = Math.sin(a), e = X / Math.max(Math.abs(c), s), q = lerp(R + 0.02, e, k / 4); return [c * q, F, -s * q]; };
  for (let i = 0; i < na; i++) for (let k = 0; k < 4; k++) { const [A, B, D, E] = [inn(i, k), inn(i, k + 1), inn(i + 1, k + 1), inn(i + 1, k)]; tri(A, B, D); tri(A, D, E); }
  const xs = [-X, X, -X / 2, 0, X / 2], zs = [0.02, -0.7, -1.4, -X, -3, -4.2, -6, -8, -11, -15, -21, -29, -42]; for (let x = X + 0.7; x < 46; x += x < 11 ? 0.8 : 3.6) xs.push(x, -x); xs.sort((p, q) => p - q);
  for (let i = 0; i < xs.length - 1; i++) for (let k = 0; k < zs.length - 1; k++) { if (Math.abs((xs[i] + xs[i + 1]) / 2) < X && k < 3) continue; const p = (x, z) => [x, land(x, z), z], A = p(xs[i], zs[k]), B = p(xs[i + 1], zs[k]), D = p(xs[i + 1], zs[k + 1]), E = p(xs[i], zs[k + 1]); tri(A, B, D); tri(A, D, E); }
  // Kerah lubang: cincin kayu dan baja, tanah galian di sampingnya
  for (let i = 0; i < 15; i++) { const a = ((i + 0.5) / 15) * Math.PI; b.at([Math.cos(a) * 1.10, F + 0.05, -Math.sin(a) * 1.10], { ry: a + Math.PI / 2 }, () => b.addBevelBox(0, 0, 0, 0.215, 0.16, 0.17, mul([0.36, 0.22, 0.11], 0.8 + rnd(i, 8) * 0.4), [0.75, 0, 0, 'kayu'], 0.02)); }
  { const p = []; for (let i = 0; i <= 26; i++) { const a = (i / 26) * Math.PI; p.push([Math.cos(a) * 1.0, F + 0.15, -Math.sin(a) * 1.0]); } b.addTube(p, 0.035, [0.72, 0.42, 0.05], PAINT, 9); }
  for (let i = 0; i < 46; i++) { const a = rnd(i, 51) * TAU, q = rnd(i, 52) ** 0.7, r = 0.10 + rnd(i, 53) * 0.17; b.addRock(-2.35 + Math.cos(a) * q * 0.75, F + 0.02 + (1 - q) * 0.52, -1.35 + Math.sin(a) * q * 0.55, r * 1.2, r * 0.8, r, mix([0.26, 0.15, 0.08], [0.36, 0.23, 0.13], rnd(i, 54)), i + 5, 8, 6); }
  b.at([0, F, 0], {}, () => BOR.katrol(b));
  b.at([3.35, F, -2.9], {}, () => BOR.tenda(b)); b.at([3.15, F, -2.55], {}, () => BOR.meja(b)); b.at([-1.75, F, -0.95], { ry: 0.22, s: 0.92 }, () => BOR.papanPanah(b));
  place(b, 'peti', [4.75, F, -1.75], { s: 0.8, ry: 0.3 }); place(b, 'tong', [5.4, F, -2.3], { s: 0.9 }); place(b, 'generator', [6.4, F, -3.4], { s: 0.8, ry: -0.3 }); place(b, 'antena', [5.9, F, -5.2], { s: 1 });
  // Bendera
  b.addTube([[-3.1, F, -2.6], [-3.1, F + 1.8, -2.6], [-3.1, F + 3.6, -2.6]], 0.03, C.steel, [0.4, 0.4, 0, 'logam'], 9); b.addSphere(-3.1, F + 3.64, -2.6, 0.05, 0.05, 0.05, [0.72, 0.42, 0.05], PAINT, 12, 8);
  for (const [dy, c] of [[0, [0.62, 0.05, 0.04]], [-0.26, [0.72, 0.70, 0.66]]]) { const p = []; for (let i = 0; i <= 9; i++) p.push([-3.07 + i * 0.09, F + 3.38 + dy - i * 0.006, -2.6 + Math.sin(i * 0.9) * 0.05]); b.addRibbon(p, p.map(() => 0.26), c, { side: [0, 1, 0], flex: 0.09, phase: 0.2 }); }
  for (const [x, z, o] of [[-4.6, -3.0, { style: 'rimbun', s: 1.0, seed: 3, detail: 0.7 }], [-8.6, -2.6, { style: 'beringin', s: 1.1, seed: 2, detail: 0.5 }], [8.6, -4.0, { style: 'rimbun', s: 1.1, seed: 8, detail: 0.5 }], [0.2, -8, { style: 'mangga', s: 1.15, seed: 5, detail: 0.45 }], [-5.8, -9, { style: 'kelapa', s: 1.25, seed: 1, detail: 0.45 }], [5.4, -10, { style: 'kelapa', s: 1.3, seed: 4, detail: 0.45 }], [13, -5, { style: 'mangga', s: 1.2, seed: 6, detail: 0.35 }], [-14, -5, { style: 'rimbun', s: 1.3, seed: 9, detail: 0.35 }]]) place(b, 'pohon', [x, land(x, z) - 0.04, z], o);
  for (let i = 0; i < 76; i++) { const x = (i < 46 ? -7 + i * 0.31 : (rnd(i, 21) - 0.5) * 28) + rnd(i, 22) * 0.2; if (Math.abs(x) < 1.3) continue; const feet = Math.abs(x + 3.6) < 0.75; place(b, !feet && i % 6 === 3 ? 'bunga' : 'rumput', [x, land(x) - 0.03, feet ? -0.75 - rnd(i, 23) * 0.4 : -0.10 - rnd(i, 23) * 0.35], { ry: rnd(i, 24) * 6, s: 0.5 + rnd(i, 25) * 0.4, seed: i % 5, detail: 0.5 }); }
  for (let i = 0; i < 34; i++) { const x = (rnd(i, 31) - 0.5) * 20, z = -2.4 - rnd(i, 32) * 6; if (Math.abs(x) < 1.8 && z > -3 || x > 1.4 && x < 5.6 && z > -4.4) continue; place(b, i % 4 === 1 ? 'semak' : i % 4 === 2 ? 'bunga' : 'rumput', [x, land(x, z) - 0.02, z], { ry: i, s: 0.7 + rnd(i, 33) * 0.5, seed: i % 4, detail: 0.45 }); }
  for (const [x, z, s] of [[-19, -22, 1.6], [-6, -25, 1.8], [9, -23, 1.6], [23, -22, 1.8]]) place(b, 'bukit', [x, 0.4, z], { s, col: [[0.10, 0.20, 0.12], [0.08, 0.17, 0.14], [0.09, 0.19, 0.13], [0.10, 0.20, 0.10]][(s * 10) % 4 | 0] });
}
/** Baris tanah nomor k di bawah mata bor (zona 0): warnanya mengikuti lapisan di kedalaman itu. */
const X9 = [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1];
const row0 = (k) => (b) => { face(b, { xs: [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1], y0: -(k + 1) * HR, y1: -k * HR, dy: HR / 2, periodic: false, col: (x, y, j) => soilCol(x, y, j), z: soilZ, mat: [0.95, 0, 0, k > 18 ? 'batu' : 'tanah'] }); for (let i = 0; i < 5; i++) { const r = 0.03 + rnd(i, k + 5) ** 2 * 0.11, x = (rnd(i, k + 6) - 0.5) * 1.6, y = -(k + 0.2 + 0.6 * rnd(i, k + 7)) * HR; b.addRock(x, y, -0.04 - r * 0.2, r * 1.3, Math.min(r * 0.85, 0.09), r * 0.6, mix([[0.34, 0.31, 0.27], [0.26, 0.26, 0.28], [0.40, 0.30, 0.20]][i % 3], LAY[layer(x, y)].c, 0.3), i + k, 8, 5); } };

// ---------- ZONA 1: AIR TANAH ----------
const band = (x, y) => 0.5 + 0.5 * Math.sin(y * W1 * 3 + 0.35 * Math.sin(x * 0.8) + 0.5 * Math.sin(y * W1 * 7)); // 0 pasir .. 1 kerikil basah
const col1 = (x, y, j) => { const w = band(x, y), c = mix([0.36, 0.265, 0.16], [0.13, 0.155, 0.17], w); return mul(c, (0.90 + rnd(Math.round(x * 37), j + 7) * 0.18) * lip(x)); };
function pebbles(b, n, x0, x1, y0, y1, seed) {
  for (let i = 0; i < n; i++) {
    const x = lerp(x0, x1, rnd(i, seed)), y = lerp(y0, y1, rnd(i, seed + 1)), w = band(x, y), r = (0.035 + rnd(i, seed + 2) ** 2 * 0.17) * (0.5 + 0.7 * w); if (x0 < 0 && x1 > 0 && x1 > R && Math.abs(x) < R + r * 1.4) continue; if (y - r < y0 || y + r > y1) continue;
    const c = [[0.30, 0.32, 0.34], [0.42, 0.38, 0.32], [0.20, 0.24, 0.29], [0.37, 0.27, 0.19], [0.50, 0.49, 0.46]][i % 5]; b.at([x, y, -0.05], { rz: rnd(i, seed + 3) * 0.9 - 0.45 }, () => b.addSphere(0, 0, 0, r * 1.35, r * 0.88, r * 0.75, mul(c, 0.75 + rnd(i, seed + 4) * 0.4), [0.24, 0.05, 0], r > 0.1 ? 14 : 9, r > 0.1 ? 9 : 6));
  }
}
function tile1(b) {
  face(b, { xs: columns(15), y0: -5, y1: 5, dy: 0.25, col: col1, z: (x, y, j) => -0.05 + (Math.abs(x) > R + 0.01 ? (rnd(Math.round(x * 9), j) - 0.5) * 0.06 : 0.05), mat: [0.6, 0, 0, 'tanah'], jit: () => 0.15, skip: (x) => Math.abs(x) < R });
  bore(b, -5, 5, (y) => mix([0.20, 0.17, 0.13], [0.085, 0.125, 0.15], band(0, y)), [0.38, 0.05, 0, 'tanah']);
  pebbles(b, 330, -5.6, 5.6, -5, 5, 11); pebbles(b, 110, -15, -5.4, -5, 5, 31); pebbles(b, 110, 5.4, 15, -5, 5, 41);
  for (let i = 0; i < 26; i++) { const a = 0.35 + rnd(i, 61) * 2.4, y = -4.8 + rnd(i, 62) * 9.6, r = 0.05 + rnd(i, 63) * 0.09; b.addSphere(Math.cos(a) * 1.0, y, -Math.sin(a) * 1.0, r * 1.2, r * 0.8, r * 0.8, mul([0.30, 0.33, 0.36], 0.6 + rnd(i, 64) * 0.4), [0.22, 0.05, 0], 10, 7); }
  // Lensa air di antara kerikil: garis basah kebiruan
  for (let i = 0; i < 30; i++) { const s = i % 2 ? 1 : -1; let x = s * (R + 0.12 + rnd(i, 71) * (i < 14 ? 2.6 : 9)), y = -4.6 + rnd(i, 72) * 9.2; const p = []; for (let j = 0; j < 6; j++) { p.push([x, y, 0.012]); x += s * (0.10 + rnd(i * 7 + j, 73) * 0.2); y += (rnd(i * 5 + j, 74) - 0.5) * 0.12; } if (band(p[0][0], p[0][1]) > 0.45) b.at([0, 0, 0], { s: [1, 1, 0.8] }, () => b.addTube(p, [0.004, 0.022, 0.034, 0.028, 0.016, 0.003], [0.08, 0.34, 0.46], [0.08, 0.2, 0.10], 7)); }
}
const row1 = (k) => (b) => { face(b, { xs: X9, y0: -(k + 1) * HR, y1: -k * HR, dy: 0.2, periodic: false, col: (x, y, j) => col1(x * 0.98, y, 50 - k * 2 + j), z: () => -0.05, mat: [0.55, 0, 0, 'tanah'] }); pebbles(b, 20, -0.95, 0.95, -(k + 1) * HR, -k * HR, 81 + k * 9); };
/** Semburan air: busur tabung dari dinding ke tengah lubang. Titik asal = mulut retakan; panjang mengikuti kekuatan. */
const JETS = [[-1, 2.85, -0.52, 0.95], [1, 2.35, -0.60, 0.80], [-1, 1.45, -0.60, 0.55], [1, 3.70, -0.66, 0.70], [-1, 4.4, -0.70, 0.75]], T_JET = 0.72, CUTS = 7;
const jetAt = (v, u) => [v * u * T_JET * 1.25, 0.10 * u - 4.4 * (u * T_JET) ** 2];
const jet = (g) => (b) => {
  const p = [], r = [], c = []; for (let i = 0; i <= 5; i++) { const u = (g + i / 5) / CUTS, w = u * 16, [x, y] = jetAt(1, u); p.push([x + Math.sin(w * 2.1) * 0.012 * u, y, Math.sin(w * 1.3) * 0.02 * u]); r.push(0.050 * (0.75 + 1.1 * u) * (1 + 0.14 * Math.sin(w * 2.6))); c.push(mix([0.20, 0.50, 0.62], [0.50, 0.72, 0.80], 0.5 + 0.5 * Math.sin(w * 3.1))); }
  b.addTube(p, r, c, [0.14, 0.1, 0.04], 12);
  for (let i = 0; i < 9; i++) { const u = (g + rnd(i, g + 5)) / CUTS, [x, y] = jetAt(1, u), a = rnd(i, g + 6) * TAU, d = 0.05 + u * 0.16 * rnd(i, g + 7), q = 0.010 + rnd(i, g + 9) * 0.020; b.addSphere(x + Math.cos(a) * d, y + Math.sin(a) * d, (rnd(i, g + 8) - 0.5) * 0.2, q, q * 1.4, q, [0.60, 0.80, 0.88], [0.1, 0.1, 0.08], 7, 5); }
};
/** Segmen pipa baja, dibelah: dinding dalam mengkilap, bibir potong tebal, flensa berbaut, garis kuning. */
const SEG = 1.25;
function casing(b) {
  const ri = 0.885, ro = 0.985, na = 26, steel = [0.20, 0.25, 0.30], S = [0.30, 0.55, 0, 'logam'], z0 = 0.045;
  const arc = (r, i) => { const a = (i / na) * Math.PI; return [Math.cos(a) * r, i === 0 || i === na ? z0 : -Math.sin(a) * r]; };
  for (let i = 0; i < na; i++) { const [x0, za] = arc(ri, i), [x1, zb] = arc(ri, i + 1), am = ((i + 0.5) / na) * Math.PI, n = [-Math.cos(am), 0, Math.sin(am)]; for (const [ya, yb, c] of [[0, 0.16, mul(steel, 0.62)], [0.16, 0.56, steel], [0.56, 0.68, [0.66, 0.38, 0.05]], [0.68, SEG - 0.02, steel]]) b.addQuad([x0, ya, za], [x1, ya, zb], [x1, yb, zb], [x0, yb, za], n, mul(c, 0.55 + 0.55 * Math.sin(am)), S); }
  for (const s of [-1, 1]) { b.addBevelBox(s * (ri + ro) / 2, SEG / 2, z0 - 0.02, ro - ri + 0.02, SEG - 0.02, 0.06, [0.36, 0.42, 0.47], [0.28, 0.5, 0, 'logam'], 0.012); for (const y of [0.07, SEG - 0.09]) { b.addBevelBox(s * 0.955, y, z0 - 0.01, 0.20, 0.12, 0.10, [0.25, 0.30, 0.35], S, 0.014); for (const dx of [-0.05, 0.05]) b.addCylinder(s * 0.955 + dx, y, z0 + 0.05, 0.022, 0.03, 'z', [0.66, 0.38, 0.05], METAL, 6); } }
  for (const y of [0.07, SEG - 0.09]) { const p = []; for (let i = 0; i <= 26; i++) { const a = (i / 26) * Math.PI; p.push([Math.cos(a) * (ri - 0.012), y, -Math.sin(a) * (ri - 0.012)]); } b.addTube(p, 0.034, [0.28, 0.33, 0.38], S, 8); }
}

// ---------- ZONA 2: BATU KERAS 4 KM ----------
const HOLES = [[1.45, 13, 0, 2.5], [-12, -1.95, 0, 2.25]], inHole = (x, y, m = 0) => HOLES.some(([a, c, p, q]) => x > a - m && x < c + m && y > p - m && y < q + m);
const col2 = (x, y, j) => { const s = 0.5 + 0.5 * Math.sin(y * W1 * 2 + x * 0.35 + 0.8 * Math.sin(x * 0.5)), c = mix([0.070, 0.078, 0.112], [0.125, 0.105, 0.118], s); return mul(c, (0.82 + rnd(Math.round(x * 31), j + 3) * 0.34) * lip(x)); };
const z2 = (x, y, j) => (Math.abs(x) < R + 0.01 ? 0 : -0.08 + rnd(Math.round(x * 21), j + 13) * 0.12);
function veins(b, tunnel) {
  for (let i = 0; i < 20; i++) {
    const s = i % 2 ? 1 : -1; let x = s * (R + 0.15 + (i < 12 ? rnd(i, 1) * 1.6 : 2.4 + rnd(i, 1) * 9)), y = -4.7 + rnd(i, 2) * 9.0, a = (rnd(i, 3) - 0.5) * 2.2; const p = [], r = [];
    for (let j = 0; j < 11; j++) { p.push([x, y, 0.035]); r.push((0.012 + 0.03 * Math.sin((j / 10) * Math.PI)) * (0.7 + rnd(i * 11 + j, 4) * 0.9)); a += (rnd(i * 13 + j, 5) - 0.5) * 1.3; x += s * Math.abs(Math.cos(a)) * 0.24; y += Math.sin(a) * 0.23; }
    const ok = p.filter(([u, v]) => Math.abs(u) > R + 0.03 && v > -4.95 && v < 4.95 && !(tunnel && inHole(u, v, 0.12))); if (ok.length < p.length) continue;
    const gold = i % 4 !== 3; b.addTube(p, r, gold ? [0.80, 0.50, 0.10] : [0.52, 0.50, 0.50], gold ? [0.22, 0.65, 0.16] : [0.5, 0, 0], 6);
    if (gold) for (let j = 1; j < 10; j += 2) { const q = p[j], g = 0.03 + rnd(i * 3 + j, 6) * 0.05; b.addRock(q[0], q[1], 0.03, g * 1.2, g, g, [0.95, 0.62, 0.14], i * 9 + j, 6, 4); if (rnd(i + j, 7) > 0.4) b.addTube([q, [q[0] + 0.12 * (rnd(j, i) - 0.3), q[1] + 0.2 * (rnd(j + 4, i) - 0.5), 0.03], [q[0] + 0.3 * (rnd(j, i) - 0.3), q[1] + 0.5 * (rnd(j + 4, i) - 0.5), 0.02]], [0.014, 0.009, 0.002], [0.80, 0.50, 0.10], [0.22, 0.65, 0.16], 5); }
  }
}
const tile2 = (tunnel) => (b, place) => {
  face(b, { xs: columns(15, tunnel ? HOLES.flatMap((h) => h.slice(0, 2)) : []), y0: -5, y1: 5, dy: 0.25, col: col2, z: z2, mat: [0.80, 0.03, 0, 'batu'], jit: (x, y) => (tunnel && inHole(x, y, 0.13) ? 0 : 0.17), skip: (x, y) => Math.abs(x) < R || (tunnel && inHole(x, y)) });
  bore(b, -5, 5, (y) => mix([0.085, 0.085, 0.115], [0.125, 0.10, 0.105], 0.5 + 0.5 * Math.sin(y * W1 * 2)), [0.65, 0.05, 0, 'batu'], { groove: 0.026, rough: 0.016 });
  for (let i = 0; i < 90; i++) { const x = (rnd(i, 21) - 0.5) * (i % 3 ? 11 : 28), y = -4.6 + rnd(i, 22) * 9.2, r = 0.10 + rnd(i, 23) * 0.24; if (Math.abs(x) < R + r * 1.6 || (tunnel && inHole(x, y, r * 1.5))) continue; b.addRock(x, y, -0.05 - r * 0.2, r * 1.5, r, r * 0.55, mul(rnd(i, 24) > 0.5 ? [0.11, 0.115, 0.155] : [0.15, 0.125, 0.135], 0.8 + rnd(i, 25) * 0.5), i + 3, 8, 5); }
  veins(b, tunnel);
  if (tunnel) HOLES.forEach((h, i) => BOR_TEROWONGAN(b, place, h, i));
};
const row2 = (k) => (b) => { face(b, { xs: X9, y0: -(k + 1) * HR, y1: -k * HR, dy: 0.2, periodic: false, col: (x, y, j) => col2(x * 0.98, y, 50 - k * 2 + j), z: (x, y, j) => (Math.abs(x) > 0.99 ? 0 : z2(x * 40, y, 50 - k * 2 + j)), mat: [0.80, 0.03, 0, 'batu'], jit: () => 0.15 }); if (k % 5 === 3) { const p = [], q = rnd(k, 3) * 0.7 - 0.8; for (let j = 0; j < 9; j++) p.push([q + j * 0.11, -(k + 0.2 + 0.6 * (0.5 + 0.35 * Math.sin(j * 0.9 + k) + 0.3 * (rnd(j, k) - 0.5))) * HR, 0.03]); b.addTube(p, p.map((_, j) => 0.004 + 0.016 * Math.sin((j / 8) * Math.PI) * (0.6 + rnd(j, k + 1) * 0.8)), [0.80, 0.50, 0.10], [0.22, 0.65, 0.16], 6); for (const j of [2, 4, 6]) b.addRock(p[j][0], p[j][1], 0.03, 0.045, 0.035, 0.03, [0.95, 0.62, 0.14], k + j, 6, 4); } };
/** Lapisan cahaya di dinding lubang dan bidang potong di sekitarnya: bara (panas) atau beku (es). Digambar aditif. */
const skin = (hot) => (b) => {
  const na = 24, n = 50, dy = P / n, noise = (i, q) => { const y = (q % n) * dy, a = i * 0.26; return clamp(0.42 + 0.34 * Math.sin(y * W1 * 5 + a * 2.1) * Math.sin(y * W1 * 3 - a * 3.3 + 1) + 0.42 * (rnd(i, (q % n) + 9) - 0.35)) ** (hot ? 1.7 : 1.1); }, base = hot ? [1, 0.27, 0.05] : [0.40, 0.72, 0.95], M = [1, 0, 1];
  const c = (i, q, k = 1) => mul(base, noise(i, q) * k), pt = (i, q) => { const a = (i / na) * Math.PI; return [Math.cos(a) * 0.955, q * dy - 5, -Math.sin(a) * 0.955]; };
  for (let i = 0; i < na; i++) for (let q = 0; q < n; q++) { const A = pt(i, q), B = pt(i + 1, q), D = pt(i + 1, q + 1), E = pt(i, q + 1), out = [A[0] * 9, A[1], A[2] * 9]; b.addTri(A, B, D, [c(i, q), c(i + 1, q), c(i + 1, q + 1)], M, out); b.addTri(A, D, E, [c(i, q), c(i + 1, q + 1), c(i, q + 1)], M, out); }
  for (const s of [-1, 1]) for (let i = 0; i < 8; i++) for (let q = 0; q < n; q++) { const X = (k) => s * (R + (k / 8) * (hot ? 1.7 : 1.15)), fall = (k) => (1 - k / 8) ** 1.8, A = [X(i), q * dy - 5, 0.11], B = [X(i + 1), q * dy - 5, 0.11], D = [X(i + 1), (q + 1) * dy - 5, 0.11], E = [X(i), (q + 1) * dy - 5, 0.11], g = (k, w) => c(k + 40 + s * 9, w, fall(k)); b.addTri(A, B, D, [g(i, q), g(i + 1, q), g(i + 1, q + 1)], M, [A[0], A[1], -9]); b.addTri(A, D, E, [g(i, q), g(i + 1, q + 1), g(i, q + 1)], M, [A[0], A[1], -9]); }
};
/** Taring es di bibir lubang: tumbuh dari dinding ke dalam saat `es` naik (x 0 = dinding). */
const spikes = (b) => { for (let i = 0; i < 46; i++) { const y = -0.1 + rnd(i, 1) * 5.2, L = 0.07 + rnd(i, 2) ** 2 * 0.24, z = -rnd(i, 3) * 0.35; b.addTube([[-0.02, y, z], [L * 0.6, y - L * 0.35, z], [L, y - L * 1.0, z]], [0.035 + L * 0.13, 0.02 + L * 0.05, 0.002], mul([0.42, 0.62, 0.76], 0.8 + rnd(i, 4) * 0.3), [0.15, 0.1, 0.05], 7); if (i % 2) b.addSphere(0.0, y, z, 0.05, 0.035 + L * 0.3, 0.07, [0.55, 0.70, 0.80], [0.6, 0, 0.04], 9, 6); } };
const cube = (b, x, y, z, s, i) => b.at([x, y, z], { ry: rnd(i, 1) * 3, rx: rnd(i, 2) * 3, rz: rnd(i, 3) * 3 }, () => b.addBevelBox(0, 0, 0, s, s * 0.85, s * 0.9, mul([0.42, 0.66, 0.80], 0.8 + rnd(i, 4) * 0.4), [0.12, 0.1, 0.06], s * 0.16));
/** Aliran bubur es, satu periode 0.8 m; digulirkan ke bawah terus-menerus. */
const FLOW = 0.8, slurry = (b) => { const p = [], r = [], c = [], n = 16; for (let i = 0; i <= n; i++) { const y = -(i / n) * FLOW, a = (i / n) * TAU; p.push([Math.sin(a) * 0.018, y, Math.cos(a) * 0.012]); r.push(0.115 + 0.022 * Math.sin(a * 2) + 0.012 * Math.sin(a * 3 + 1)); c.push(mix([0.28, 0.52, 0.68], [0.58, 0.74, 0.82], 0.5 + 0.5 * Math.sin(a * 3))); } b.addTube(p, r, c, [0.25, 0.05, 0.05], 14); for (let i = 0; i < 26; i++) { const a = rnd(i, 11) * TAU; cube(b, Math.cos(a) * 0.115, -rnd(i, 12) * FLOW, Math.sin(a) * 0.115, 0.035 + rnd(i, 13) * 0.045, i); } };
const hose = (b) => { const p = [], T = [0.08, 0.30, 0.36]; for (let i = 0; i <= 30; i++) p.push([0.05 * Math.sin(i * 0.33), i * 0.26, 0.04 * Math.cos(i * 0.4)]); b.addTube(p, 0.17, p.map((_, i) => (i % 2 ? T : mul(T, 0.72))), [0.5, 0.05, 0], 18); for (let i = 1; i < 30; i += 3) b.addCylinder(p[i][0], p[i][1], p[i][2], 0.19, 0.06, 'y', C.steel, METAL, 20); b.addLathe(0, 0.04, [[0.15, -0.34, C.steel], [0.225, -0.33, C.steel], [0.225, -0.24, [0.72, 0.42, 0.05]], [0.20, -0.22, [0.72, 0.42, 0.05]], [0.20, 0.02, C.steel], [0.17, 0.06, C.steel]], 26, METAL); for (let i = 0; i < 8; i++) { const a = i * 0.785; b.addTube([[Math.cos(a) * 0.21, -0.32, 0.04 + Math.sin(a) * 0.21], [Math.cos(a) * 0.21, -0.40 - rnd(i, 2) * 0.12, 0.04 + Math.sin(a) * 0.21]], [0.022, 0.002], [0.74, 0.88, 0.95], [0.15, 0.1, 0.12], 6); } };
const slush = (b) => { const h = (q) => 0.30 + 0.34 * q * q, cc = [0.24, 0.55, 0.80]; bowl(b, (q, a) => h(q) + 0.03 * Math.sin(a * 5 + q * 9), (q) => mul(cc, 0.9 + 0.2 * rnd(Math.round(q * 9), 2)), [0.3, 0.05, 0.03], { r: 0.98 }); for (let i = 0; i < 20; i++) { const a = -0.98 + i * 0.098, c = a + 0.098; b.addTri([a, pit(a), -0.012], [c, pit(c), -0.012], [c, h(Math.abs(c)), -0.012], mul(cc, 0.70), [0.3, 0.05, 0.02], [a, 0, -9]); b.addTri([a, pit(a), -0.012], [c, h(Math.abs(c)), -0.012], [a, h(Math.abs(a)), -0.012], mul(cc, 0.95), [0.3, 0.05, 0.02], [a, 0, -9]); } for (let i = 0; i < 34; i++) { const s = i % 2 ? 1 : -1, x = s * (0.36 + rnd(i, 3) * 0.56); cube(b, x, h(Math.abs(x)) + 0.0 - (i % 3 === 0 ? 0.10 : 0), i % 3 === 0 ? -0.01 : -rnd(i, 4) * 0.5, 0.07 + rnd(i, 5) * 0.08, i); } };

// ---------- ZONA 3: BATU LUNAK 12 KM ----------
// Lipatan tebal seperti plastisin: punggung gelap kusam, celahnya membara. fold = 0 di celah, 1 di punggung.
const CLAY = [[0.150, 0.060, 0.044], [0.105, 0.046, 0.042], [0.185, 0.078, 0.050], [0.125, 0.050, 0.050]], N3 = 14;
const phase3 = (x, y) => (y + 0.20 * Math.sin(x * 0.55 + y * W1) + 0.06 * Math.sin(x * 1.6 + y * W1 * 2 + 1)) * N3 / P + 0.22 * Math.sin(y * W1 * 3 + x * 0.25), fold = (x, y) => Math.abs(Math.sin(phase3(x, y) * Math.PI));
const col3 = (x, y, j) => { const f = fold(x, y), i = ((Math.floor(phase3(x, y)) % N3) + N3) % N3, c = mul(CLAY[(i * 3) % 4], (0.50 + 0.62 * f ** 0.6) * (0.93 + rnd(Math.round(x * 31), j + 5) * 0.14)); return f < 0.3 ? mix([0.30, 0.05, 0.02], c, f / 0.3) : c; };
const z3 = (x, y) => -0.11 + 0.13 * fold(x, y) ** 0.55, M3 = [0.9, 0, 0.055, 'batu'];
/** Garis membara tepat di dasar tiap celah, dipotong pada jendela y0..y1 supaya ubin dan baris saling menyambung. */
function creases(b, x0, x1, y0, y1, step) {
  const n = Math.round(Math.abs(x1 - x0) / step); for (let c = -N3; c <= N3; c++) {
    let p = [], r = []; const flush = () => { if (p.length > 1) b.addTube(p, r, [0.80, 0.13, 0.03], [0.8, 0, 0.42], 6); p = []; r = []; };
    for (let j = 0; j <= n; j++) { const x = lerp(x0, x1, j / n); let y = c * P / N3; for (let q = 0; q < 14; q++) y -= (phase3(x, y) - c) * P / N3 * 0.7; if (y < y0 - 0.02 || y > y1 + 0.02) { flush(); continue; } p.push([x, y, -0.075]); r.push(0.010 + 0.030 * Math.sin(x * 1.7 + c * 2.1) ** 2); } flush();
  }
}
function tile3(b) {
  face(b, { xs: columns(15, [], 0.2), y0: -5, y1: 5, dy: 0.1, col: col3, z: z3, mat: M3, skip: (x) => Math.abs(x) < R }); for (const k of [-1, 1]) { creases(b, k * R, k * 5.2, -5, 5, 0.14); creases(b, k * 5.2, k * 15, -5, 5, 0.4); }
  bore(b, -5, 5, (y, a) => mul(mix([0.085, 0.034, 0.034], [0.150, 0.050, 0.036], 0.5 + 0.5 * Math.sin(y * W1 * 6 + a * 2)), 1), [0.8, 0, 0.07, 'batu'], { groove: 0.045, rough: 0.004, dy: 0.1, na: 36 });
  for (let i = 0; i < 22; i++) { const s = i % 2 ? 1 : -1, x = s * (R + 0.35 + rnd(i, 1) * (i < 13 ? 1.9 : 9)), y = -4.7 + rnd(i, 2) * 9.4, r = 0.07 + rnd(i, 3) * 0.13; b.addRock(x, y, 0.0, r * 1.5, r, r * 0.6, [0.085, 0.066, 0.08], i + 2, 10, 6); }
}
const row3 = (k) => (b) => { face(b, { xs: range(11).map((i) => -1 + i * 0.2), y0: -(k + 1) * HR, y1: -k * HR, dy: 0.1, periodic: false, col: (x, y, j) => col3(x, y, 100 - k * 4 + j), z: z3, mat: M3 }); creases(b, -R, R, -(k + 1) * HR, -k * HR, 0.14); };
/** Jari batu lunak: lipatan yang terdorong ke dalam lubang. Panjang 1, pangkal di x 0, ujung membulat; diskala mendatar. */
const finger = (v) => (b) => { const p = [], r = [], n = 20; for (let j = 0; j <= n; j++) { const u = 1 - (1 - j / n) ** 1.5; p.push([-0.25 + 1.25 * u, 0.02 * Math.sin(u * 5 + v), 0]); r.push(0.31 * (u < 0.68 ? 1 : Math.sqrt(Math.max(0.0004, 1 - ((u - 0.68) / 0.32) ** 2.2)))); } b.at([0, 0, 0], { s: [1, 1, 1.7] }, () => b.addTube(p, r, p.map((_, j) => mul(CLAY[v % 4], 0.85 + 0.45 * (j / n) ** 2)), [0.85, 0, 0.07, 'polos'], 24)); };
// y tengah, jangkauan kiri, kanan, urutan 0..1. Di samping Bori hanya menghimpit; di atasnya menutup rapat.
const SQUEEZE = [[0.22, 0.46, 0.42, 0.10, 1.1], [0.62, 0.42, 0.50, 0, 1.2], [1.00, 0.52, 0.44, 0.16, 1.1], [1.78, 0.96, 1.10, 0.30, 1.25], [2.16, 1.22, 0.84, 0.24, 1.4], [2.62, 0.80, 1.24, 0.36, 1.5], [3.10, 1.16, 0.90, 0.30, 1.6], [3.62, 0.88, 1.16, 0.42, 1.6], [4.15, 1.18, 0.86, 0.36, 1.7], [4.75, 0.90, 1.14, 0.46, 1.8], [5.4, 1.10, 0.96, 0.42, 1.9], [6.1, 0.94, 1.12, 0.46, 2.0], [6.8, 1.12, 0.94, 0.46, 2.0], [7.5, 0.94, 1.12, 0.46, 2.0]];
/** Muka gelombang: cincin berjari-jari 1, terang di tepi luar dan memudar ke dalam. */
const front = (col, tail) => (b) => { const S = 128, K = 9, r = (k) => 1 - tail * (1 - k / K), c = (k) => mul(col, k === K ? 0 : (k / (K - 1)) ** 2.4); for (let i = 0; i < S; i++) for (let k = 0; k < K; k++) { const p = (q, w) => [Math.cos((w / S) * TAU) * r(q), Math.sin((w / S) * TAU) * r(q), 0], A = p(k, i), B = p(k + 1, i), D = p(k + 1, i + 1), E = p(k, i + 1); b.addTri(A, B, D, [c(k), c(k + 1), c(k + 1)], [1, 0, 1], [0, 0, -99]); b.addTri(A, D, E, [c(k), c(k + 1), c(k)], [1, 0, 1], [0, 0, -99]); } };
const SRC = [-3.2, -10.5]; // asal gelombang: jauh di bawah

const CHIP = [[0.30, 0.18, 0.10], [0.36, 0.34, 0.30], [0.24, 0.23, 0.27], [0.42, 0.10, 0.05]], DUST = [[0.42, 0.28, 0.17], [0.26, 0.40, 0.48], [0.36, 0.30, 0.30], [0.62, 0.16, 0.07]];

export default {
  id: 'bor_lubang',
  title: 'Lubang Bor',
  desc: 'penampang tanah dengan lubang bor terbuka ke kamera, empat kedalaman lewat `zona`: 0 permukaan, akar, cacing; 1 air tanah dan pipa baja; 2 batu keras berurat emas dan terowongan tambang; 3 batu lunak membara yang menjepit, gempa, gelombang',
  freeHeight: true,
  safeZone: { xMin: -6, xMax: 8, zMin: -3, zMax: 0.4 },
  sceneProps: ['zona', 'turun', 'gali', 'serpih', 'air', 'pipa', 'panas', 'es', 'terowongan', 'jepit', 'redup', 'gempa', 'gelombang', 'lampuY', 'cacing'],

  getLamps(t, p) {
    const z = Math.round(p.zona ?? 0), dim = 1 - 0.75 * (p.redup ?? 0), y = p.lampuY ?? p.gali ?? 0, me = [0.35, y + 1.7, 1.25, 1.15 * dim];
    if (z === 0) return [me, [3.35, 2.05, -2.6, 1.3], [0, y + 0.25, 0.7, 0.35]];
    if (z === 1) return [[0.4, 1.9, 1.3, 1.1 * dim], [-0.5, 3.6, 0.5, 0.8 * dim], [0.2, 0.2, 0.7, 0.35]];
    if (z === 2) { const tun = (p.terowongan ?? 1) > 0.5 ? 1 : 0; return [me, [2.75, 1.85, -0.9, 1.0 * tun], [5.6, 1.85, -0.9, 1.0 * tun], [-3.3, 1.75, -0.9, 1.0 * tun]]; }
    return [me, [0.1, 0.35, 0.55, (0.5 + 0.12 * Math.sin(t * 2.1)) * dim], [-1.6, -1.4, 1.2, 0.5 * dim], [1.8, 3.2, 1.3, 0.5 * dim]];
  },

  build() {},

  meshes: {
    tanah0: soil0, atas0: surface0,
    ...Object.fromEntries(range(33).map((k) => [`r0_${k}`, row0(k)])),
    k0: (b) => crater(b, [0.24, 0.15, 0.09], [0.95, 0, 0, 'tanah'], 3), k1: (b) => crater(b, [0.22, 0.19, 0.15], [0.45, 0, 0, 'tanah'], 5, [0.32, 0.33, 0.34]), k2: (b) => crater(b, [0.10, 0.10, 0.13], [0.7, 0.05, 0, 'batu'], 7, [0.15, 0.145, 0.18]), k3: (b) => crater(b, [0.16, 0.062, 0.045], [0.85, 0, 0.08, 'batu'], 9, [0.22, 0.085, 0.055]),
    tile1, tile2: tile2(false), tile2t: tile2(true), tile3,
    ...Object.fromEntries([row1, row2, row3].flatMap((f, z) => range(25).map((k) => [`r${z + 1}_${k}`, f(k)]))),
    ...Object.fromEntries(range(3).map((v) => [`jari${v}`, finger(v)])),
    ...Object.fromEntries(CHIP.map((c, z) => [`chip${z}`, (b) => b.addRock(0, 0, 0, 1, 0.8, 0.9, mul(c, 1.3), z + 2, 6, 4)])),
    ruas: BOR.cacing.ruas, ikat: BOR.cacing.ikat, kepala: BOR.cacing.kepala,
    ...Object.fromEntries(range(CUTS).map((g) => [`jet${g}`, jet(g)])), casing,
    airDepan: (b) => { const q = (i, j) => { const e = j / 8; return mul([0.045, 0.30, 0.42], 0.55 + 0.75 * e ** 2 + 0.18 * Math.sin(i * 1.4 + j)); }; for (let i = 0; i < 12; i++) for (let j = 0; j < 8; j++) { const x = (k) => (-1 + k / 6) * 0.985, A = [x(i), j / 8, 0], B = [x(i + 1), j / 8, 0], D = [x(i + 1), (j + 1) / 8, 0], E = [x(i), (j + 1) / 8, 0]; b.addTri(A, B, D, [q(i, j), q(i + 1, j), q(i + 1, j + 1)], [1, 0, 1], [0, 0, -9]); b.addTri(A, D, E, [q(i, j), q(i + 1, j + 1), q(i, j + 1)], [1, 0, 1], [0, 0, -9]); } },
    airBelakang: (b) => { const n = 20, m = 8; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const p = (k, q) => { const a = (k / n) * Math.PI; return [Math.cos(a) * 0.93, q / m, -Math.sin(a) * 0.93]; }, c = (k, q) => mul([0.035, 0.24, 0.33], (0.5 + 0.6 * Math.sin((k / n) * Math.PI)) * (0.55 + 0.75 * q / m)), A = p(i, j), B = p(i + 1, j), D = p(i + 1, j + 1), E = p(i, j + 1), o = [A[0] * 9, A[1], A[2] * 9]; b.addTri(A, B, D, [c(i, j), c(i + 1, j), c(i + 1, j + 1)], [0.3, 0, 0.22], o); b.addTri(A, D, E, [c(i, j), c(i + 1, j + 1), c(i, j + 1)], [0.3, 0, 0.22], o); } },
    airMuka: (b) => bowl(b, () => 0, () => [0.10, 0.42, 0.52], [0.05, 0.6, 0.05], { r: 0.96, nr: 6 }),
    airTepi: (b) => { const p = []; for (let i = 0; i <= 30; i++) p.push([-0.97 + i * 0.0647, 0.018 * Math.sin(i * 0.9) + 0.012 * Math.sin(i * 1.9), 0]); b.addTube(p, 0.017, [0.70, 0.90, 0.95], [0.1, 0.1, 0.3], 7); },
    buih: (b) => { for (let i = 0; i < 26; i++) { const a = rnd(i, 1) * TAU, q = rnd(i, 2) * 0.20, r = 0.015 + rnd(i, 3) * 0.035; b.addSphere(Math.cos(a) * q, r * 0.3, Math.sin(a) * q * 0.7, r, r * 0.8, r, [0.78, 0.88, 0.92], [0.4, 0, 0.12], 8, 6); } },
    gelembung: (b) => { for (let i = 0; i < 24; i++) { const r = 0.012 + rnd(i, 3) * 0.03; b.addSphere((rnd(i, 1) - 0.5) * 1.6, rnd(i, 2), -0.1 - rnd(i, 4) * 0.15, r, r, r, [0.42, 0.80, 0.95], [1, 0, 1], 9, 7); } },
    bara: skin(true), beku: skin(false), taring: spikes, selang: hose, bubur: slurry, tumpukan: slush, es1: (b) => cube(b, 0, 0, 0, 1, 3),
    kerikil: (b) => { for (let i = 0; i < 34; i++) { const r = 0.018 + rnd(i, 4) ** 2 * 0.055; b.addRock((rnd(i, 1) - 0.5) * 1.75, rnd(i, 2) * 4, -0.08 - rnd(i, 3) * 0.5, r * 1.2, r, r, [0.46, 0.24, 0.17], i, 6, 4); } },
    gTeal: front([0.07, 0.75, 0.70], 0.030), gOranye: front([1.0, 0.40, 0.09], 0.022),
  },

  animate({ draw, mesh, life, t, p, at, shadow }) {
    const z = clamp(Math.round(p.zona ?? 0), 0, 3), quake = p.gempa ?? 0, dim = clamp(p.redup ?? 0), s = z ? (p.turun ?? 0) * SCROLL : 0, tip = p.gali ?? 0;
    const qx = quake * 0.022 * (Math.sin(t * 43) + 0.6 * Math.sin(t * 71 + 1)), qy = quake * 0.016 * Math.sin(t * 57 + 2), heat = clamp(p.panas ?? 0), ice = clamp(p.es ?? 0);
    const tone = z === 2 && heat > 0 && dim < 0.01 ? [0.42, 0.10, 0.05, 0.22 * heat * (1 - 0.8 * ice)] : [0.012, 0.007, 0.010, 0.88 * dim], solid = (m, M) => draw(m, M, tone[3] > 0.005 ? { tint: tone } : {});
    if (z === 0) { draw(mesh.atas0, at(0, 0, 0)); if (!shadow) draw(mesh.tanah0, at(0, 0, 0)); }
    if (shadow) return; // bidang potong tidak ikut peta bayangan: cahaya masuk lewat sisi yang terbuka
    // Ubin dinding di sekitar Bori
    if (z) for (let k = -2; k <= 3; k++) { const y = -k * P + s; if (y - 5 > 11 || y + 5 < -11) continue; const id = z === 2 && k === 0 && (p.terowongan ?? 1) > 0.5 ? 'tile2t' : `tile${z}`; solid(mesh[id], at(qx, y + qy, 0)); if (z === 2) { const h = heat * (1 - ice) * (0.50 + 0.10 * Math.sin(t * 2.3 + k)); if (h > 0.01) draw(mesh.bara, at(qx, y, 0), { glow: h }); if (ice > 0.12) draw(mesh.beku, at(0, y, 0), { glow: 0.42 * smooth((ice - 0.12) / 0.7) }); } }
    // Dasar lubang: baris yang belum digali; baris teratas menyusut selama dimakan bor
    if (z || p.gali !== undefined) {
      for (let k = Math.max(0, Math.floor((s - tip) / HR)), n = 0; n < 19; k++, n++) { const top = -k * HR + s, y1 = Math.min(top, tip), h = (y1 - (top - HR)) / HR; if (h < 0.02) continue; if (z === 0 && k > 32) break; const kk = z ? k % 25 : k; /* dasar baris tetap di batuan, puncaknya turun ke mata bor */ solid(mesh[`r${z}_${kk}`], at(z ? qx : 0, top - HR + (kk + 1) * HR * h + (z ? qy : 0), 0, { s: [1, h, 1] })); }
      solid(mesh[`k${z}`], at(qx, tip - 0.005 + qy, 0));
    }
    const bits = clamp(p.serpih ?? 0); if (bits > 0.02) for (let i = 0; i < 26; i++) { // serpihan terlempar dari mata bor
      const n = Math.floor(t * 1.9 + i / 26 + rnd(i, 1)), u = fr(t * 1.9 + i / 26 + rnd(i, 1)), d = (rnd(i + n * 7, 2) - 0.5) * 2, vy = 1.5 + rnd(i + n * 5, 3) * 1.5, x = clamp(d * (0.18 + u * 1.0), -0.88, 0.88), y = tip + 0.12 + vy * u * 0.62 - 1.9 * u * u, r = (0.016 + rnd(i, 4) * 0.032) * bits; if (y < tip + pit(x) - 0.05) continue;
      draw(mesh[`chip${z}`], at(x, y, -0.12 - rnd(i, 5) * 0.25 + u * 0.2, { rx: t * 9 + i, rz: t * 7, s: r })); if (i < 9) life.halo(draw, d * (0.15 + u * 0.55), tip + 0.16 + u * 0.38, -0.12, 0.10 + u * 0.26, 0.20 * bits * Math.sin(Math.PI * u), DUST[z]);
    }
    if (z === 0) permukaan({ draw, mesh, life, t, p, at });
    if (z === 1) airTanah({ draw, mesh, life, t, p, at, s });
    if (z === 2) tambang({ draw, mesh, life, t, at, heat, ice, tun: (p.terowongan ?? 1) > 0.5, s });
    if (z === 3) lunak({ draw, mesh, life, t, p, at, quake, dim, solid, qx });
  },

  lighting: {
    bl_siang: { base: 'vibrant_day', sunDir: [0.42, 0.72, 0.76], sunColor: [1.42, 1.24, 0.98], skyColor: [0.34, 0.46, 0.62], groundColor: [0.21, 0.19, 0.21], fogDensity: 0.006, skyTop: [0.10, 0.34, 0.74], skyHorizon: [0.80, 0.80, 0.72], lampColor: [1.0, 0.72, 0.42], lampGlow: 0.9, exposure: 1.0, charBoost: 0.70, charRim: 0.6, luma: [45, 200] },
    bl_basah: { base: 'storm_night', emissive: 1, sunDir: [0.35, 0.55, 0.85], sunColor: [0.62, 0.72, 0.80], skyColor: [0.22, 0.36, 0.46], groundColor: [0.11, 0.13, 0.17], fogColor: [0.05, 0.12, 0.17], fogDensity: 0.012, skyTop: [0.10, 0.45, 0.58], skyHorizon: [0.45, 0.80, 0.88], lampColor: [0.72, 0.92, 1.0], lampGlow: 1.15, exposure: 1.12, charBoost: 0.72, charRim: 0.8, luma: [30, 165] },
    bl_panas_cahaya: { base: 'storm_night', emissive: 1, sunDir: [-0.38, 0.60, 0.80], sunColor: [0.62, 0.44, 0.32], skyColor: [0.24, 0.20, 0.24], groundColor: [0.17, 0.085, 0.06], fogColor: [0.17, 0.08, 0.05], fogDensity: 0.012, skyTop: [0.04, 0.03, 0.04], skyHorizon: [0.18, 0.08, 0.05], lampColor: [1.0, 0.64, 0.30], lampGlow: 1.35, exposure: 1.14, charBoost: 0.70, charRim: 0.8, luma: [22, 160] },
    bl_dalam: { base: 'storm_night', emissive: 1, sunDir: [0.40, 0.55, 0.85], sunColor: [0.46, 0.26, 0.21], skyColor: [0.20, 0.085, 0.10], groundColor: [0.15, 0.04, 0.03], fogColor: [0.09, 0.018, 0.015], fogDensity: 0.016, skyTop: [0.03, 0.01, 0.01], skyHorizon: [0.12, 0.02, 0.015], lampColor: [1.0, 0.50, 0.26], lampGlow: 1.10, exposure: 1.10, charBoost: 0.66, charRim: 0.7, luma: [10, 140] },
    bl_magis: { base: 'storm_night', emissive: 0.75, sunDir: [-0.35, 0.50, 0.85], sunColor: [0.22, 0.32, 0.42], skyColor: [0.10, 0.23, 0.30], groundColor: [0.09, 0.045, 0.08], fogColor: [0.02, 0.05, 0.08], fogDensity: 0.014, skyTop: [0.01, 0.03, 0.05], skyHorizon: [0.03, 0.10, 0.12], lampColor: [0.42, 0.92, 0.88], lampGlow: 1.0, exposure: 1.12, charBoost: 0.64, charRim: 0.9, luma: [10, 140] },
  },

  shots: {
    bl_lompat: { desc: 'bergerak; pembuka: Bori melompat dari permukaan ke dalam lubang, kamera ikut meluncur turun lewat lapisan tanah', character: 'bori', heroPosition: { from: [0, 2.15, -0.3], to: [0, -9.6, -0.3] }, mood: 'cheer', acting: '+0 cheer; +2.2 cheer spin=0.8', sceneProps: { zona: 0, lampuY: { from: 2.15, to: -9.6 } }, extras: [{ character: 'mandor', position: [1.72, -0.75], mood: 'wave', props: { look: -0.7 } }], camera: { from: [-0.5, 2.7, 7.7], to: [0.1, -8.6, 6.2], lookFrom: [0, 2.0, -0.4], lookTo: [0, -9.4, -0.4], lensMm: 36, aperture: 0.05 } },
    bl_akar: { desc: 'sedang; 10 meter: Bori mengebor melewati akar, batu, fosil', character: 'bori', heroPosition: { from: [0, -2.7, -0.3], to: [0, -4.7, -0.3], ease: 'linear' }, mood: 'drill', characterProps: { putar: 1 }, sceneProps: { zona: 0, serpih: 1, gali: { from: -2.7, to: -4.7, ease: 'linear' } }, camera: { from: [-0.5, -1.7, 6.4], to: [0.35, -4.0, 5.7], lookFrom: [0, -2.1, -0.2], lookTo: [0.1, -4.2, -0.2], lensMm: 40, aperture: 0.06 } },
    bl_akar_cu: { desc: 'dekat; Bori menyapa cacing yang keluar dari liangnya', character: 'bori', heroPosition: [0.14, -6.05, -0.3], mood: 'wave', sceneProps: { zona: 0, gali: -6.05, cacing: { from: 0, to: 1, start: 0.05, end: 0.45 } }, camera: { from: [-0.6, -4.95, 4.7], to: [-0.3, -5.05, 4.1], lookFrom: [-0.26, -5.42, -0.1], lookTo: [-0.20, -5.45, -0.1], lensMm: 46 } },
    bl_banjir: { desc: 'sedang; 30 meter: air menyembur dari dinding, Bori terapung', lighting: 'bl_basah', character: 'bori', heroPosition: { from: [0, 0, -0.3], to: [0, 0.95, -0.3], start: 0.2, end: 0.9 }, mood: 'float', characterProps: { basah: 1 }, sceneProps: { zona: 1, air: { from: 0.05, to: 1, start: 0.02, end: 0.9 } }, camera: { from: [0.5, 1.6, 6.0], to: [-0.25, 2.2, 5.3], lookFrom: [0, 0.95, -0.3], lookTo: [0, 1.35, -0.3], lensMm: 40, aperture: 0.06 } },
    bl_pipa: { desc: 'sedang; pipa baja turun bersusun, semburan berhenti, air surut, Bori mengebor lagi', lighting: 'bl_basah', character: 'bori', heroPosition: { from: [0, 0.95, -0.3], to: [0, 0, -0.3], start: 0.35, end: 0.72 }, mood: 'proud', acting: '+0 float; +2.8 proud', characterProps: { basah: 0.6 }, sceneProps: { zona: 1, air: 1, pipa: { from: 0, to: 1, start: 0.02, end: 0.76, ease: 'linear' }, turun: { from: 0, to: 0.12, start: 0.78, end: 1 }, serpih: { from: 0, to: 1, start: 0.78, end: 0.84 } }, camera: { from: [-0.5, 2.6, 7.4], to: [0.3, 1.5, 6.0], lookFrom: [0, 1.6, -0.3], lookTo: [0, 0.85, -0.3], lensMm: 40, aperture: 0.05 } },
    bl_panas: { desc: 'jauh; 4 km: batu berurat emas, terowongan tambang terdalam di samping lubang, dua penambang melihat Bori lewat', lighting: 'bl_panas_cahaya', character: 'bori', heroPosition: { from: [0, 2.2, -0.3], to: [0, -0.5, -0.3], ease: 'linear' }, mood: 'drill', characterProps: { putar: 1, panas: 0.25 }, sceneProps: { zona: 2, panas: 0.45, serpih: 1, gali: { from: 2.2, to: -0.5, ease: 'linear' } }, extras: [{ character: 'pekerja_proyek', position: [2.35, -1.0], mood: 'wave', props: { look: -0.7 } }, { character: 'insinyur', position: [4.6, -1.25], mood: 'surprised', props: { look: -0.7 } }], camera: { from: [1.3, 2.6, 11.2], to: [1.3, 1.6, 9.2], lookFrom: [1.3, 1.5, -0.3], lookTo: [1.3, 0.80, -0.3], lensMm: 38, aperture: 0.03 } },
    bl_panas_ms: { desc: 'sedang; dinding membara, uap, Bori kepanasan', lighting: 'bl_panas_cahaya', character: 'bori', heroPosition: [0, 0, -0.3], mood: 'hot', characterProps: { panas: { from: 0.35, to: 1 }, putar: 0.3 }, sceneProps: { zona: 2, terowongan: 0, turun: { from: 0, to: 0.1, ease: 'linear' }, panas: { from: 0.55, to: 1 }, serpih: 0.5 }, camera: { from: [-0.4, 1.3, 5.6], to: [0.2, 1.1, 4.7], lookFrom: [0, 0.78, -0.3], lookTo: [0, 0.68, -0.3], lensMm: 42 } },
    bl_es: { desc: 'sedang; bubur es dituang dari selang, dinding membeku, kabut dingin', lighting: 'bl_panas_cahaya', character: 'bori', heroPosition: [0, 0, -0.3], mood: 'cool', characterProps: { panas: { from: 0.9, to: 0, start: 0.15, end: 0.5 }, es: { from: 0, to: 1, start: 0.3, end: 0.8 } }, sceneProps: { zona: 2, terowongan: 0, panas: 0.9, es: { from: 0, to: 1, start: 0.02, end: 0.75 } }, camera: { from: [0.45, 2.1, 6.4], to: [-0.2, 1.5, 5.5], lookFrom: [0, 1.2, -0.3], lookTo: [0, 0.95, -0.3], lensMm: 40 } },
    bl_macet: { desc: 'sedang; 12 km: bor berhenti di batu merah lunak', lighting: 'bl_dalam', character: 'bori', heroPosition: [0, 0, -0.3], mood: 'stuck', acting: '+0 drill; +2.8 stuck', characterProps: { panas: 0.5 }, sceneProps: { zona: 3, turun: { from: 0, to: 0.18, start: 0, end: 0.5 }, serpih: { from: 1, to: 0, start: 0.4, end: 0.52 }, jepit: { from: 0, to: 0.12, start: 0.5, end: 1 } }, camera: { from: [0.6, 1.7, 7.0], to: [0.1, 0.95, 5.0], lookFrom: [0, 0.95, -0.3], lookTo: [0, 0.68, -0.3], lensMm: 40, shake: 0.012 } },
    bl_jepit: { desc: 'sedang; batu lunak mengembang dan menutup lubang di atas dan di sekitar Bori', lighting: 'bl_dalam', character: 'bori', heroPosition: [0, 0, -0.3], mood: 'stuck', characterProps: { panas: 0.6 }, sceneProps: { zona: 3, jepit: { from: 0.1, to: 1, start: 0.05, end: 0.82 } }, camera: { from: [-0.5, 1.9, 6.8], to: [0.15, 1.35, 5.8], lookFrom: [0, 1.25, -0.3], lookTo: [0, 0.98, -0.3], lensMm: 40, aperture: 0.06 } },
    bl_buntu: { desc: 'jauh; Bori kecil dan sendirian di kantong gelap, lubangnya sudah tertutup', lighting: 'bl_dalam', character: 'bori', heroPosition: [0, 0, -0.3], mood: 'sad', characterProps: { lampu: 0.7 }, sceneProps: { zona: 3, jepit: 0.96, redup: 0.72 }, camera: { from: [0.3, 1.4, 9.4], to: [0.1, 1.5, 11.6], lookFrom: [0, 0.9, -0.3], lookTo: [0, 1.0, -0.3], lensMm: 42, aperture: 0.02 } },
    bl_mandor: { desc: 'sedang; Mandor cemas di meja kendali dalam tenda, monitor di belakangnya', character: 'mandor', heroPosition: [2.5, 0.056, -1.35], mood: 'sad', sceneProps: { zona: 0 }, camera: { from: [1.7, 1.75, 3.1], to: [2.1, 1.6, 2.4], lookFrom: [2.75, 1.22, -1.7], lookTo: [2.72, 1.24, -1.7], lensMm: 42 } },
    bl_gempa: { desc: 'sedang; tanah bergetar, debu dan kerikil berjatuhan, Bori kaget', lighting: 'bl_dalam', character: 'bori', heroPosition: [0, 0, -0.3], mood: 'surprised', sceneProps: { zona: 3, jepit: 0.62, redup: { from: 0.55, to: 0.2, start: 0.1, end: 0.6 }, gempa: { from: 0, to: 1, start: 0.1, end: 0.35 }, gelombang: { from: 0, to: 0.7, start: 0.55, end: 1 } }, camera: { from: [0.3, 1.4, 6.8], to: [0, 1.1, 5.9], lookFrom: [0, 0.95, -0.3], lookTo: [0, 0.85, -0.3], lensMm: 40, shake: 0.05 } },
    bl_dengar: { desc: 'dekat; tenang dan ajaib: Bori mendengarkan, gelombang bercahaya melewati batu di sekitarnya', lighting: 'bl_magis', character: 'bori', heroPosition: [0.06, 0, 0.14], mood: 'listen', sceneProps: { zona: 3, jepit: 0.72, redup: 0.5, gelombang: 1 }, camera: { from: [-0.6, 1.2, 5.4], to: [0.25, 1.0, 4.5], lookFrom: [0, 0.80, 0], lookTo: [0, 0.72, 0], lensMm: 42, aperture: 0.05 } },
    bl_kaki: { desc: 'bergerak; penutup: kamera melesat naik dari dalam tanah, menembus rumput, berhenti di sepasang kaki orang biasa', character: 'petani_muda', heroPosition: [-3.6, 0.056, -0.38], mood: 'idle', characterProps: { hat: 'none', held: 'none' }, sceneProps: { zona: 0 }, focusTarget: true, camera: { from: [-2.4, -10.5, 6.0], to: [-3.5, 0.55, 2.05], lookFrom: [-2.6, -9.6, 0], lookTo: [-3.6, 0.21, -0.38], end: 0.7, lensMm: 68, fitFace: false, aperture: 0.05 } },
    bl_ms: { desc: 'sedang; Bori bicara di lubang batu', lighting: 'bl_panas_cahaya', character: 'bori', heroPosition: [0, 0, -0.3], mood: 'talking', sceneProps: { zona: 2, terowongan: 0 }, camera: { from: [-0.4, 1.2, 5.2], to: [0, 1.1, 4.7], lookFrom: [0, 0.72, -0.3], lookTo: [0, 0.70, -0.3], lensMm: 42 } },
    bl_cu: { desc: 'dekat; wajah Bori di lubang', lighting: 'bl_panas_cahaya', character: 'bori', heroPosition: [0, 0, -0.3], mood: 'idle', sceneProps: { zona: 2, terowongan: 0 }, camera: { from: [-0.25, 1.05, 3.6], to: [0, 1.0, 3.2], lookFrom: [0, 0.72, -0.3], lookTo: [0, 0.72, -0.3], lensMm: 58 } },
  },
};

// ---------- GERAK TIAP ZONA ----------
function permukaan({ draw, mesh, life, t, p, at }) {
  life.clouds(draw, t, { count: 6, y: 10, z: -29, spread: 52, size: 1.5 }); life.birds(draw, t, { count: 5, y: 6.6, z: -14 });
  life.halo(draw, 0, F + 4.32, -0.45, 0.32, 0.5 + 0.4 * Math.sin(t * 5), [1, 0.25, 0.08]); life.halo(draw, 3.35, F + 1.95, -2.7, 0.5, 0.35, WARM);
  life.halo(draw, 0, -DEPTH + 0.2, -0.35, 1.5, 0.42 + 0.06 * Math.sin(t * 3), EMBER); life.halo(draw, 0, -DEPTH + 1.2, -0.4, 1.7, 0.16, EMBER); // janji pembuka: ada yang membara di bawah
  life.motes(draw, t, { count: 16, area: [-0.9, 0.9, -11, 0, -0.6, 0.2], color: [0.9, 0.75, 0.5], size: 0.012 });
  // Cacing: merayap keluar dari liang, kepalanya menengok ke dalam lubang
  const out = p.cacing ?? 0.55, [x0, y0] = POCKET, head = x0 - 0.42 + out * 0.86, N = 15;
  for (let i = N - 1; i >= 0; i--) { const x = head - 0.10 - i * 0.092 * (1 + 0.10 * Math.sin(t * 3 - i * 0.7)), u = clamp((x0 - 0.05 - x) / 1.75), inn = smooth((x0 + 0.10 - x) / 0.25), y = y0 + Math.sin(u * 5.0) * 0.12 * inn + (1 - inn) * (0.10 * clamp((x - x0) / 0.35) + 0.018 * Math.sin(t * 2.2)) - 0.03 * inn + 0.012 * Math.sin(t * 3 - i * 0.8), r = 0.092 * (i > N - 5 ? (N - i) / 5 : 1); draw(mesh[i === 3 || i === 4 ? 'ikat' : 'ruas'], at(x, y, 0.07 * inn + 0.05, { s: [r * 0.86, r, r] })); }
  const bob = 0.018 * Math.sin(t * 2.2), up = clamp((head - x0) / 0.35); draw(mesh.kepala, at(head, y0 + 0.10 * up + bob, 0.09, { ry: 0.42 + 0.12 * Math.sin(t * 1.3), rz: 0.12 * Math.sin(t * 2.6), s: 0.108 }));
}

function airTanah({ draw, mesh, life, t, p, at, s }) {
  const water = clamp(p.air ?? 0), pipe = clamp(p.pipa ?? 0), n = 6, land1 = (i) => clamp((pipe - (i / n) * 0.72) / 0.24), done = (y) => { const i = clamp(Math.floor((y + 0.1) / SEG), 0, n - 1); return land1(i); };
  if (pipe > 0.001) for (let i = 0; i < n; i++) { const u = land1(i); if (u <= 0) continue; const drop = (1 - u) ** 2 * 7.5 + (u > 0.86 && u < 1 ? 0.03 * Math.sin(((u - 0.86) / 0.14) * Math.PI) : 0); draw(mesh.casing, at(0, -0.1 + i * SEG + drop + s, 0)); }
  const level = lerp(-0.05, 1.92, water) * (1 - smooth((pipe - 0.42) / 0.5)) + 0.02 * Math.sin(t * 2.6) * water, on = smooth(water * 6);
  JETS.forEach(([side, y, z, v], i) => {
    const k = on * (1 - smooth((done(y) - 0.45) / 0.4)) * smooth(water * 7 - i * 0.55) * (1 + 0.07 * Math.sin(t * 17 + i * 2)); if (k < 0.03) return;
    const M = at(side * 0.99, y + s, z, { s: [-side * v * k, 1 * k, 0.6 + 0.4 * k] }); for (let g = 0; g < CUTS; g++) if (y + s + jetAt(v, g / CUTS)[1] * k > level - 0.05) draw(mesh[`jet${g}`], M);
    for (let d = 0; d < 3; d++) { const u = fr(t * 1.5 + d / 3 + i * 0.13), [jx, jy] = jetAt(v, u); if (y + s + jy * k > level) life.halo(draw, side * (0.99 - jx * k), y + s + jy * k + 0.03, z + 0.1, 0.08 + 0.08 * u, 0.22 * k, [0.55, 0.88, 1]); }
    const u = Math.sqrt(clamp((y + s - level) / (4.4 * T_JET * T_JET))), hit = side * (0.99 - v * u * T_JET * 1.25 * k); if (level > 0.1 && u < 1) { draw(mesh.buih, at(hit, level + 0.01, z + 0.1, { ry: t * 0.8 + i, s: 1.1 + 0.2 * Math.sin(t * 6 + i) })); life.halo(draw, hit, level + 0.05, z + 0.12, 0.26, 0.20 * k, [0.55, 0.88, 1]); }
    life.halo(draw, side * 0.96, y + s, z, 0.14, 0.25 * k, [0.6, 0.9, 1]);
  });
  if (level > 0.02) {
    draw(mesh.airBelakang, at(0, 0, 0, { s: [1, level, 1] })); draw(mesh.airMuka, at(0, level, 0)); draw(mesh.airTepi, at(0, level, 0.0, { s: [1, 1 + 0.5 * Math.sin(t * 3), 1] })); draw(mesh.airDepan, at(0, 0, -0.015, { s: [1, level, 1] }), { glow: 0.62 });
    for (let i = 0; i < 6; i++) draw(mesh.buih, at((i / 5 - 0.5) * 1.6 + 0.05 * Math.sin(t * 1.3 + i), level + 0.008 + 0.012 * Math.sin(t * 2.4 + i * 1.7), -0.12 - 0.42 * rnd(i, 4), { ry: i + t * 0.2, s: 0.55 + 0.3 * rnd(i, 5) }));
    for (const o of [0, 0.5]) { const u = fr(t * 0.33 + o); draw(mesh.gelembung, at(0.03 * Math.sin(t * 2 + o), u * level * 0.75, 0, { s: [1, Math.max(0.05, level * 0.24), 1] }), { glow: 0.55 * Math.sin(Math.PI * u) }); }
  }
}

function tambang({ draw, mesh, life, t, at, heat, ice, tun, s }) {
  if (tun) { for (const x of [2.75, 5.6, 8.4, -3.3, -6.2, -9.1]) { life.halo(draw, x, 1.93 + s, -0.95, 0.34, 0.55, WARM); life.halo(draw, x, 1.7 + s, -1.0, 1.0, 0.10, WARM); } life.motes(draw, t, { count: 14, area: [1.6, 6, 0.3 + s, 2.2 + s, -1.6, -0.2], color: [1, 0.75, 0.4], size: 0.012 }); }
  const hot = heat * (1 - smooth(ice * 1.6));
  if (hot > 0.03) { // uap naik dari celah, udara bergetar
    for (let i = 0; i < 16; i++) { const u = fr(t * 0.24 + i / 16 + rnd(i, 1)), x = (rnd(i, 2) - 0.5) * 1.6; life.halo(draw, x + Math.sin(t * 1.6 + i * 2) * 0.12 * u, 0.1 + u * 3.6, -0.72 + rnd(i, 3) * 0.25, 0.14 + u * 0.36, 0.17 * hot * Math.sin(Math.PI * u), i % 3 ? [0.75, 0.55, 0.45] : EMBER); }
    for (let i = 0; i < 12; i++) { const u = fr(t * 0.42 + rnd(i, 4)); life.halo(draw, (rnd(i, 5) - 0.5) * 1.7 + 0.1 * Math.sin(t * 2 + i), u * 3.4, -0.1 - rnd(i, 6) * 0.6, 0.014, 1.5 * hot * (1 - u), [1, 0.55, 0.15]); }
    life.halo(draw, 0, 0.2, -0.75, 1.0, 0.36 * hot, EMBER);
  }
  if (ice > 0.01) {
    const yn = 2.55 + (1 - smooth(ice / 0.16)) * 3.2, flow = smooth((ice - 0.14) / 0.12), len = yn - 0.28 - 1.2; draw(mesh.selang, at(0.02 * Math.sin(t * 9) * flow, yn, -0.34));
    if (flow > 0.01) { // aliran: potongan berulang yang bergeser turun; ujung atasnya tersembunyi di dalam corong
      const reach = len * smooth(flow * 1.2), o = fr(t * 2.3) * FLOW; for (let k = -1; k < 2; k++) { const a = k * FLOW + o, top = Math.max(0, a), bot = Math.min(reach, a + FLOW); if (bot - top < 0.03) continue; const f = (bot - top) / FLOW; draw(mesh.bubur, at(0, yn - 0.22 - top, -0.31, { s: [1, f, 1] })); }
      if (flow > 0.6) for (let i = 0; i < 24; i++) { const n = Math.floor(t * 1.7 + rnd(i, 1)), u = fr(t * 1.7 + rnd(i, 1)), d = (rnd(i + n * 3, 2) - 0.5) * 2, x = clamp(d * (0.12 + u * 1.15), -0.86, 0.86), y = 1.30 + (0.5 + rnd(i + n, 3) * 0.9) * u - 2.9 * u * u; if (y < 0.4) continue; draw(mesh.es1, at(x, y, -0.22 + 0.22 * u, { rx: t * 5 + i, rz: t * 4 + i, s: 0.035 + rnd(i, 4) * 0.055 })); }
      life.halo(draw, 0, 1.32, -0.2, 0.36, 0.28 * flow, ICE);
    }
    const pile = smooth((ice - 0.3) / 0.6), grow = smooth((ice - 0.3) / 0.65); if (pile > 0.02) draw(mesh.tumpukan, at(0, -0.01, 0, { s: [0.4 + 0.6 * pile, (0.4 + 0.6 * pile) ** 1.45, 0.4 + 0.6 * pile] }));
    if (grow > 0.02) for (const k of [-1, 1]) draw(mesh.taring, at(k * 1.0, 0.35, 0, { s: [-k * grow, 1, 1] }));
    for (let i = 0; i < 20; i++) { const u = fr(t * 0.13 + i / 20), dir = i % 2 ? 1 : -1; life.halo(draw, dir * (0.15 + u * 0.75) + 0.08 * Math.sin(t + i), 0.45 + 0.5 * rnd(i, 7) + u * 1.0, -0.65 + rnd(i, 8) * 0.75, 0.24 + u * 0.34, 0.11 * smooth(ice * 1.5) * Math.sin(Math.PI * u), ICE); }
  }
}

function lunak({ draw, mesh, life, t, p, at, quake, dim, solid, qx }) {
  const sq = clamp(p.jepit ?? 0), lit = 1 - 0.85 * dim;
  if (sq > 0.005) SQUEEZE.forEach(([y, l, r, d, fat], i) => { const u = smooth((sq - d * 0.7) / 0.6) * (1 + 0.035 * Math.sin(t * 1.9 + i * 1.3) * (1 - sq * 0.5)); if (u < 0.02) return; for (const [k, reach] of [[-1, l], [1, r]]) solid(mesh[`jari${(i + (k > 0 ? 1 : 0)) % 3}`], at(k * 1.02 + qx, y + 0.03 * Math.sin(i * 2.2 + k), -0.56, { s: [-k * reach * u, fat * (0.85 + 0.15 * u), 1] })); });
  life.halo(draw, 0, 0.12, -0.55, 1.0, 0.30 * lit * (1 + 0.15 * Math.sin(t * 2.1)), EMBER);
  for (let i = 0; i < 14; i++) { const u = fr(t * 0.2 + rnd(i, 4)); life.halo(draw, (rnd(i, 5) - 0.5) * 1.6 + 0.08 * Math.sin(t * 1.6 + i), u * (sq > 0.5 ? 1.25 : 3.4), -0.05 - rnd(i, 6) * 0.5, 0.013, 1.2 * lit * (1 - u), [1, 0.42, 0.12]); }
  if (dim > 0.1) life.halo(draw, 0, 0.75, -0.75, 1.05, 0.13 * dim, [1, 0.72, 0.36]); // sisa cahaya lampu Bori
  if (quake > 0.02) {
    for (const o of [0, 0.5]) { const u = fr(t * 0.36 + o); draw(mesh.kerikil, at(0, 5.0 - u * 9.5, 0)); }
    for (let i = 0; i < 16; i++) { const u = fr(t * 0.4 + rnd(i, 21)); life.halo(draw, (rnd(i, 22) - 0.5) * 2.2, 3.1 - u * 1.5, 0.12 + rnd(i, 23) * 0.4, 0.16 + u * 0.40, 0.24 * quake * Math.sin(Math.PI * u), [0.62, 0.36, 0.26]); }
    for (let i = 0; i < 12; i++) { const u = fr(t * 0.8 + rnd(i, 31)), x = (i % 2 ? 1 : -1) * (1.2 + rnd(i, 32) * 2.4); draw(mesh.chip3, at(x, 3.2 * rnd(i, 33) - 3.4 * u * u, 0.16, { rx: t * 6 + i, rz: t * 5, s: (0.03 + 0.045 * rnd(i, 34)) * quake })); }
  }
  const wv = clamp(p.gelombang ?? 0);
  if (wv > 0.01) {
    const N = 8, rad = (i) => 4 + fr(t * 0.13 + i / N) * 15, k = (i) => wv * smooth(Math.sin(Math.PI * fr(t * 0.13 + i / N)) * 2.2);
    for (let i = 0; i < N; i++) { const q = rad(i); draw(mesh[i % 2 ? 'gOranye' : 'gTeal'], at(SRC[0], SRC[1], 0.09, { s: [q, q, 1] }), { glow: 0.85 * k(i) }); }
    for (let i = 0; i < 70; i++) { const wide = i > 44, x = (rnd(i, 41) - 0.5) * (wide ? 18 : 6), y = -3 + rnd(i, 42) * 7.5; if (Math.abs(x) < 1.05) continue; const d = Math.hypot(x - SRC[0], y - SRC[1]); let e = 0.05, who = 0; for (let j = 0; j < N; j++) { const q = d - rad(j), g = k(j) * (q < 0 ? Math.exp(q * 1.3) : Math.exp(-q * 9)); if (g > e) { e = g; who = j; } } const c = who % 2 ? [1, 0.55, 0.16] : TEAL; if (e > 0.1) life.halo(draw, x, y, 0.13, 0.035 + 0.025 * rnd(i, 43), 2.4 * e, c); if (e > 0.25) life.halo(draw, x, y, 0.12, 0.17, 0.5 * e, c); }
  }
}
