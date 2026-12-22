// Potongan Bunker: tanah dibelah seperti rumah boneka. Bidang potong ada di z = 0 dan menghadap kamera; isi bunker ada di z 0 .. -2.7.
// y: rumput 6.6 | atap beton 3.5 .. 2.56 | lantai atas 0.06 (tempat tokoh) | lantai bawah -2.86 | batuan sampai -9.5.
// Tiap ruangan punya dua mesh (nyala dan gelap). Versi nyala membawa cahaya panggang (emissive kecil), karena mesin hanya punya 4 lampu.
import { PINTU } from '../props/bunker_pintu.js';
import { C, METAL, PAINT, disc, mix, mul, rnd, strut, torus } from '../props/parts.js';

const G = 6.6, F = 0.06, LF = -2.86, D = 2.7;                                                  // permukaan tanah, lantai atas, lantai bawah, dalam ruang
const X0 = -5.25, X1 = 5.25, YT = 3.5, YB = -3.75, IX0 = -4.4, IX1 = 4.4, UC = 2.56, LC = -0.34;  // sisi luar beton, sisi dalam, langit-langit
const SHAFT = [3.25, 4.4], SW = [2.93, 4.75], WALL_GAP = [3.0, 3.25];                             // lorong tangga dan dinding betonnya di dalam tanah
const CONCRETE = [0.42, 0.42, 0.41], TOP = [0.15, 0.085, 0.045], CLAY = [0.30, 0.15, 0.07], ROCK = [0.24, 0.22, 0.21], STEEL = [0.30, 0.33, 0.36], YELLOW = [0.72, 0.42, 0.05], WARM = [1.0, 0.62, 0.22], RAD = [0.62, 1.0, 0.18];
const CON = [0.92, 0, 0, 'beton'], FLAT = [0.8, 0, 0];

// Ruangan: x0, x1, lantai, langit-langit, warna dinding, urutan menyala
const ROOMS = [
  { id: 'hidup', x: [-1.92, 0.72], y: [F, UC], wall: [0.56, 0.44, 0.28], floor: [0.26, 0.14, 0.07], wood: true, k: 0 },
  { id: 'tidur', x: [IX0, -2.1], y: [F, UC], wall: [0.27, 0.34, 0.42], floor: [0.24, 0.15, 0.09], wood: true, k: 1 },
  { id: 'kendali', x: [0.9, 3.0], y: [F, UC], wall: [0.17, 0.27, 0.27], floor: [0.17, 0.18, 0.19], k: 2 },
  { id: 'pangan', x: [-0.95, 1.55], y: [LF, LC], wall: [0.52, 0.38, 0.16], floor: [0.24, 0.235, 0.22], k: 3 },
  { id: 'mesin', x: [IX0, -1.13], y: [LF, LC], wall: [0.26, 0.31, 0.28], floor: [0.20, 0.20, 0.20], k: 4 },
  { id: 'air', x: [1.73, IX1], y: [LF, LC], wall: [0.18, 0.32, 0.43], floor: [0.20, 0.22, 0.23], k: 5 },
];
const midX = (r) => (r.x[0] + r.x[1]) / 2, isOn = (r, power) => Math.max(0, Math.min(1, power * 6 - r.k));
/** Saat baru dinyalakan lampu berkedip dua kali, lalu tenang. */
const level = (r, power) => { const u = isOn(r, power); return u <= 0 ? 0 : u >= 1 ? 1 : u < 0.2 ? 1 : u < 0.35 ? 0 : u < 0.5 ? 0.9 : u < 0.6 ? 0.15 : 1; };
/** Tinggi permukaan tanah: datar di dekat bunker, bergelombang ke samping dan naik ke belakang. */
const ground = (x, z = 0) => { const far = Math.max(0, Math.abs(x) - 6) / 6, e = Math.min(1, far); return G + e * (Math.sin(x * 0.55) * 0.22 + Math.sin(x * 0.23 + 2) * 0.35) + Math.max(0, -z - 7) * 0.035 + Math.sin(x * 0.4 + z * 0.3) * 0.12 * Math.min(1, Math.max(0, -z - 4) / 4); };
const STRATA = [
  { d: 0.16, col: [0.10, 0.15, 0.04], mat: 'tanah' }, { d: 0.75, col: TOP, mat: 'tanah' }, { d: 1.75, col: CLAY, mat: 'tanah' }, { d: 2.45, col: [0.37, 0.23, 0.12], mat: 'tanah' },
  { d: 4.1, col: [0.27, 0.185, 0.12], mat: 'tanah' }, { d: 8.0, col: [0.185, 0.15, 0.13], mat: 'batu' }, { d: 12.1, col: [0.155, 0.15, 0.155], mat: 'batu' }, { d: 12.75, col: [0.06, 0.17, 0.25], mat: 'batu' }, { d: 19, col: [0.085, 0.085, 0.10], mat: 'batu' },
];
const edgeY = (k, x) => (k < 0 ? ground(x) : ground(x) - STRATA[k].d + (k === 0 ? 0.04 * Math.sin(x * 5) : (k < 6 ? 0.10 + k * 0.03 : 0.13) * Math.sin(x * (k < 6 ? 0.62 + k * 0.13 : 0.45) + (k < 6 ? k * 2.3 : 1 + (k - 6) * 0.25)) + 0.06 * Math.sin(x * 2.3 + k)));
const depthZ = (x, y) => -0.05 + 0.028 * Math.sin(x * 3.1 + y * 2.3) + 0.022 * Math.sin(y * 7.1 - x * 1.7);

function soil(b) {
  const xs = []; for (let x = -26; x < 26.01; x += Math.abs(x) >= 10 ? 0.65 : 0.26) xs.push(+x.toFixed(3));
  for (const v of [X0, X1, SW[0], SW[1]]) xs.push(v); xs.sort((a, c) => a - c);
  for (let i = 0; i < xs.length - 1; i++) {
    const [a, c] = [xs[i], xs[i + 1]], m = (a + c) / 2; if (c - a < 0.004) continue;
    const holes = [...(m > X0 && m < X1 ? [[YB, YT]] : []), ...(m > SW[0] && m < SW[1] ? [[YT, 99]] : [])];
    STRATA.forEach((s, k) => {
      const ya0 = edgeY(k, a), ya1 = edgeY(k - 1, a), yc0 = edgeY(k, c), yc1 = edgeY(k - 1, c), n = Math.max(1, Math.round((s.d - (STRATA[k - 1]?.d ?? 0)) / 0.32));
      for (let j = 0; j < n; j++) {
        const f = (u, p, q) => p + (q - p) * u;
        let P = [[a, f(j / n, ya0, ya1)], [c, f(j / n, yc0, yc1)], [c, f((j + 1) / n, yc0, yc1)], [a, f((j + 1) / n, ya0, ya1)]];
        for (const [h0, h1] of holes) { const my = (P[0][1] + P[1][1] + P[2][1] + P[3][1]) / 4, to = Math.abs(my - h0) < Math.abs(my - h1) ? h0 : h1; P = P.map(([x, y]) => [x, y > h0 && y < h1 ? to : y]); }
        if (P[3][1] - P[0][1] < 0.004 && P[2][1] - P[1][1] < 0.004) continue;
        const V = P.map(([x, y]) => [x, y, depthZ(x, y)]), col = (p) => { const t = 0.84 + 0.30 * rnd(Math.round(p[0] * 40), Math.round(p[1] * 40)) - 0.10 * Math.max(0, Math.sin(p[1] * 9 + Math.sin(p[0] * 0.8) * 1.4 + k)), e = Math.min(1, Math.max(0, edgeY(k - 1, p[0]) - p[1]) / 0.35); return mul(s.col, t * (0.72 + 0.28 * e)); };
        const M = [0.95, 0, 0, s.mat], from = [m, V[0][1], -9];
        b.addTri(V[0], V[1], V[2], [col(V[0]), col(V[1]), col(V[2])], M, from); b.addTri(V[0], V[2], V[3], [col(V[0]), col(V[2]), col(V[3])], M, from);
      }
    });
  }
  const inHole = (x, y, r) => (x > X0 - r && x < X1 + r && y > YB - r && y < YT + r) || (x > SW[0] - r && x < SW[1] + r && y > YT - r) || (x > -6.45 - r && x < X0 && y > -1.6 - r);
  // Batu tertanam: kerikil di lapisan tengah, bongkah di bawah
  for (let i = 0; i < 210; i++) {
    const wide = i % 3 === 0, x = (rnd(i, 1) - 0.5) * (wide ? 44 : 17), k = [2, 3, 3, 4, 4, 5, 5, 6][i % 8], y = f01(edgeY(k, x), edgeY(k - 1, x), 0.1 + rnd(i, 2) * 0.8), r = (k > 4 ? 0.13 + rnd(i, 3) * 0.30 : 0.05 + rnd(i, 3) * 0.12);
    if (!inHole(x, y, r + 0.05)) b.addRock(x, y, -0.05 - r * 0.25, r * (1 + rnd(i, 4) * 0.5), r * 0.8, r * 0.6, mix([0.27, 0.255, 0.24], STRATA[k].col, 0.25 + rnd(i, 5) * 0.3), i + 1, 9, 6);
  }
  // Retakan di batuan dasar
  for (let i = 0; i < 26; i++) { let x = (rnd(i, 11) - 0.5) * (i % 2 ? 16 : 40), y = -5.2 - rnd(i, 12) * 5; const pts = [[x, y, 0.004]]; for (let j = 0; j < 6; j++) { x += 0.16 + rnd(i * 7 + j, 13) * 0.3; y += (rnd(i * 5 + j, 14) - 0.5) * 0.42; pts.push([x, y, 0.004]); } if (pts.every((p) => !inHole(p[0], p[1], 0.1))) b.addTube(pts, [0.004, 0.012, 0.018, 0.015, 0.012, 0.008, 0.003], [0.05, 0.048, 0.05], FLAT, 5); }
  // Akar pohon menembus tanah atas
  for (const [x, n, s] of [[-3.9, 7, 1], [1.0, 5, 0.75], [-8.4, 7, 1.2], [7.6, 6, 1], [12.4, 6, 1.1], [-13.5, 6, 1.1]]) for (let i = 0; i < n; i++) {
    const dir = (i / (n - 1) - 0.5) * 2, L = (0.9 + rnd(i, x) * 0.7) * s, pts = [], R = [];
    for (let j = 0; j <= 7; j++) { const u = j / 7; pts.push([x + dir * L * u * 1.1 + Math.sin(u * 9 + i) * 0.05, ground(x) - 0.06 - u * L * (1.15 - Math.abs(dir) * 0.55) - Math.sin(u * 7 + i * 2) * 0.03, 0.012 - u * 0.03]); R.push(0.055 * s * (1 - u) ** 0.8 + 0.006); }
    if (pts.every((p) => !inHole(p[0], p[1], 0.05))) b.addTube(pts, R, [0.20, 0.125, 0.065], undefined, 7);
  }
  // Fosil keong di batuan: hadiah kecil untuk yang teliti
  const sp = []; for (let i = 0; i <= 40; i++) { const a = i * 0.42, r = 0.03 + i * 0.0085; sp.push([-3.3 + Math.cos(a) * r, -5.0 + Math.sin(a) * r, 0.03]); } b.addTube(sp, sp.map((_, i) => 0.012 + i * 0.0011), [0.42, 0.37, 0.28], [0.85, 0, 0, 'batu'], 8);
}
const f01 = (a, b, t) => a + (b - a) * t;

function surfaceLand(b, place) {
  // Padang rumput sampai ke bukit; tepi potongan sedikit menggantung
  const GR = [0.13, 0.25, 0.07], zs = [0.02, -0.5, -1.2, -2.2, -3.5, -5, -7, -9.5, -13, -18, -25, -34, -46], xs = []; for (let x = -46; x <= 46; x += Math.abs(x) >= 12 ? 3.4 : 0.8) xs.push(x);
  for (let i = 0; i < xs.length - 1; i++) for (let k = 0; k < zs.length - 1; k++) {
    const p = (x, z) => [x, ground(x, z), z], col = (x, z) => mul(GR, 0.80 + rnd(Math.round(x * 3), Math.round(z * 3)) * 0.34), A = p(xs[i], zs[k]), B = p(xs[i + 1], zs[k]), Cc = p(xs[i + 1], zs[k + 1]), Dd = p(xs[i], zs[k + 1]), below = [A[0], -60, A[2]];
    const cx = (A[0] + B[0]) / 2; if (cx > SW[0] - 0.2 && cx < SW[1] && k < 4) continue; // lubang lorong tangga
    for (const T of [[A, B, Cc], [A, Cc, Dd]]) b.addTri(...T, T.map((q) => col(q[0], q[2])), [0.95, 0, 0, 'rumput'], below);
  }
  b.addBox(3.9, G - 0.2, -3.2, 2.9, 0.4, 0.9, GR, [0.95, 0, 0, 'rumput']);
  for (let i = 0; i < 64; i++) { const x = (i < 42 ? -7.5 + i * 0.36 : (rnd(i, 21) - 0.5) * 40) + rnd(i, 22) * 0.2; if (x > 2.6 && x < 5.0) continue; place(b, i % 7 === 3 ? 'bunga' : 'rumput', [x, ground(x) - 0.03, -0.14 - rnd(i, 23) * 0.35], { ry: rnd(i, 24) * 6, s: 0.55 + rnd(i, 25) * 0.4, seed: i % 5, detail: 0.5 }); }
  for (let i = 0; i < 26; i++) { const x = (rnd(i, 31) - 0.5) * 26, z = -1.5 - rnd(i, 32) * 6; if (x > 0.4 && x < 5.6 && z > -3.6) continue; place(b, i % 4 === 1 ? 'semak' : i % 4 === 2 ? 'bunga' : 'rumput', [x, ground(x, z) - 0.02, z], { ry: i, s: 0.7 + rnd(i, 33) * 0.5, seed: i % 4, detail: 0.45 }); }
  const T = (x, z, o) => place(b, 'pohon', [x, ground(x, z) - 0.04, z], o);
  T(-3.9, -1.7, { style: 'rimbun', s: 0.98, seed: 3, detail: 0.8 }); T(0.95, -3.9, { style: 'mangga', s: 0.95, seed: 5, detail: 0.6 }); T(-8.4, -2.2, { style: 'beringin', s: 1.1, seed: 2, detail: 0.6 }); T(7.6, -1.9, { style: 'rimbun', s: 1.05, seed: 8, detail: 0.6 });
  T(-6.7, -7.5, { style: 'kelapa', s: 1.2, seed: 1, detail: 0.5 }); T(6.2, -8, { style: 'kelapa', s: 1.25, seed: 4, detail: 0.5 }); T(12.4, -3, { style: 'mangga', s: 1.15, seed: 6, detail: 0.45 }); T(-13.5, -3, { style: 'rimbun', s: 1.2, seed: 9, detail: 0.45 }); T(18, -6, { style: 'rimbun', s: 1.3, seed: 11, detail: 0.35 }); T(-19, -6, { style: 'mangga', s: 1.3, seed: 12, detail: 0.35 });
  place(b, 'rumah_atap', [-1.7, ground(-1.7, -8), -8], { ry: 0.18, wall: [0.62, 0.55, 0.42], roof: [0.44, 0.13, 0.07] });
  place(b, 'pagar', [-4.4, ground(-4.4, -6.2), -6.2], { style: 'kayu', length: 4 }); place(b, 'pagar', [4.6, ground(4.6, -6.6), -6.6], { style: 'kayu', length: 4 });
  for (const [x, z, s] of [[-19, -22, 1.6], [-6, -25, 1.8], [9, -23, 1.6], [23, -22, 1.8]]) place(b, 'bukit', [x, G + 0.4, z], { s, col: [[0.10, 0.20, 0.12], [0.08, 0.17, 0.14], [0.09, 0.19, 0.13], [0.10, 0.20, 0.10]][(s * 10) % 4 | 0] });
}

/** Bidang potong beton: agregat, ujung besi beton, batang besi yang terbelah memanjang, garis cor. */
function section(b, x0, x1, y0, y1, { depth = D + 0.3, rebar = true, tone = 1 } = {}) {
  const w = x1 - x0, h = y1 - y0, col = mul([0.32, 0.345, 0.375], tone), area = w * h, id = Math.round((x0 * 7 + y0 * 13) * 10);
  b.addBevelBox((x0 + x1) / 2, (y0 + y1) / 2, 0.05 - depth / 2, w, h, depth, col, CON, 0.012);
  for (let i = 0; i < area * 34; i++) { // kerikil di dalam beton
    const r = 0.012 + rnd(i, id + 1) ** 2 * 0.032, x = x0 + r + rnd(i, id + 2) * (w - 2 * r), y = y0 + r + rnd(i, id + 3) * (h - 2 * r), n = 5 + (i % 3), P = [];
    for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2 + i; P.push([x + Math.cos(a) * r * (0.8 + rnd(i * 9 + k, 4) * 0.4), y + Math.sin(a) * r * (0.7 + rnd(i * 7 + k, 5) * 0.4), 0.0525]); }
    const c = mul([[0.30, 0.29, 0.28], [0.52, 0.50, 0.46], [0.36, 0.27, 0.20], [0.24, 0.26, 0.28]][i % 4], 0.8 + rnd(i, 6) * 0.4); for (let k = 1; k < n - 1; k++) b.addTri(P[0], P[k], P[k + 1], c, FLAT, [x, y, -5]);
  }
  if (!rebar) return;
  const horiz = w > h, L = horiz ? w : h, S = horiz ? h : w, rust = [0.20, 0.095, 0.045], put = (u, v) => (horiz ? [x0 + u, y0 + v] : [x0 + v, y0 + u]);
  for (const v of S > 0.6 ? [0.13, S - 0.13] : S > 0.3 ? [S / 2] : []) {
    const [ax, ay] = put(0.06, v), [cx, cy] = put(L - 0.06, v); b.addTube([[ax, ay, 0.05], [cx, cy, 0.05]], 0.017, rust, [0.5, 0.45, 0], 8);
    for (let u = 0.17; u < L - 0.1; u += 0.255) { const [x, y] = put(u, v + (v < S / 2 ? 0.045 : -0.045)); disc(b, x, y, 0.046, 0.027, mul(rust, 0.45), FLAT, 14); disc(b, x, y, 0.054, 0.021, [0.46, 0.40, 0.36], [0.35, 0.6, 0], 14); }
  }
  if (S > 0.6) for (let u = 0.70; u < L - 0.3; u += 1.53) { const [ax, ay] = put(u, 0.13), [cx, cy] = put(u, S - 0.13); b.addTube([[ax, ay, 0.05], [cx, cy, 0.05]], 0.012, rust, [0.5, 0.45, 0], 6); }
}

function concrete(b) {
  section(b, X0, SHAFT[0], UC, YT); section(b, SHAFT[1], X1, UC, YT); section(b, X0, X1, YB, LF - 0.03);
  section(b, X0, IX0, LF - 0.03, UC); section(b, IX1, X1, LF - 0.03, UC);
  section(b, IX0, SHAFT[0], LC, F - 0.03); section(b, WALL_GAP[0], WALL_GAP[1], F - 0.03, UC);
  for (const [x, y0, y1] of [[-2.01, F - 0.03, UC], [0.81, F - 0.03, UC], [-1.04, LF - 0.03, LC], [1.64, LF - 0.03, LC]]) section(b, x - 0.09, x + 0.09, y0, y1, { rebar: false, tone: 0.9 });
  // Lubang tangga di atap: atap di atas lorong digali ulang secara visual lewat dinding lorong yang gelap
  section(b, SW[0], SHAFT[0], YT, G); section(b, SHAFT[1], SW[1], YT, G);
  b.addBox(0, (YT + YB) / 2, -D - 0.3, X1 - X0, YT - YB, 0.4, mul(CONCRETE, 0.8), CON);
  // Pelapis: pelat baja di sisi dalam, membran hitam kedap air dan kerikil drainase di sisi luar
  const liner = (x0, x1, y0, y1) => b.addBox((x0 + x1) / 2, (y0 + y1) / 2, 0.066, x1 - x0, y1 - y0, 0.034, [0.40, 0.45, 0.50], [0.3, 0.65, 0, 'logam']);
  for (const r of ROOMS) { const [a, c] = r.x, [p, q] = r.y, t = 0.035; liner(a - t, a, p - t, q + t); liner(c, c + t, p - t, q + t); liner(a, c, q, q + t); liner(a, c, p - t, p); }
  const skin = (x0, x1, y0, y1) => b.addBox((x0 + x1) / 2, (y0 + y1) / 2, 0.03, x1 - x0, y1 - y0, 0.09, [0.028, 0.03, 0.034], [0.45, 0, 0]);
  skin(X0 - 0.05, SW[0], YT, YT + 0.05); skin(SW[1], X1 + 0.05, YT, YT + 0.05); skin(X0 - 0.05, X0, YB - 0.05, YT); skin(X1, X1 + 0.05, YB - 0.05, YT); skin(X0, X1, YB - 0.05, YB); skin(SW[0] - 0.05, SW[0], YT, G); skin(SW[1], SW[1] + 0.05, YT, G);
}

/** Lorong tangga: isi gelap berlapis beton, tangga besi, lampu kecil; di atasnya rumah pintu masuk dengan pintu baja terbuka. */
function entrance(b, place) {
  const [a, c] = SHAFT, w = c - a, mx = (a + c) / 2, wall = mul(CONCRETE, 0.78);
  b.addBox(mx, (LC + G) / 2, -D + 0.02, w, G - LC, 0.06, wall, CON);
  for (const [x, s] of [[a, 1], [c, -1]]) b.addQuad([x, YT - 1, 0], [x, YT - 1, -D], [x, G + 0.1, -D], [x, G + 0.1, 0], [s, 0, 0], mul(wall, 0.95), CON);
  for (let y = YT + 0.3; y < G; y += 0.75) b.addBox(mx, y, -D + 0.055, w, 0.02, 0.02, mul(wall, 0.6), FLAT);
  // Lantai kecil berkisi di tingkat atas, menyisakan lubang untuk tangga
  for (let i = 0; i < 12; i++) b.addBox(a + 0.03 + i * 0.045, F - 0.02, -D / 2, 0.012, 0.05, D, STEEL, METAL);
  b.addBevelBox(a + 0.27, F - 0.03, 0.01, 0.56, 0.07, 0.05, YELLOW, PAINT, 0.01); b.addBevelBox(a + 0.56, F - 0.03, -D / 2, 0.04, 0.07, D, YELLOW, PAINT, 0.01);
  place(b, 'tangga_besi', [mx + 0.17, LF, -D + 0.32], { h: G - LF + 0.55 });
  // Rumah pintu masuk di permukaan, ikut terbelah
  const y0 = G - 0.02, h = 2.35, kx0 = a - 0.38, kx1 = c + 0.40;
  const cut = (p, q, r, s, o) => b.at([0, 0, 0], {}, () => section(b, p, q, r, s, o));
  b.addBevelBox(kx1 - 0.2, y0 + h / 2, -D / 2, 0.40, h, D + 0.1, CONCRETE, CON, 0.02); b.addBevelBox(mx, y0 + h / 2, -D - 0.1, kx1 - kx0, h, 0.36, mul(CONCRETE, 0.9), CON, 0.02);
  for (const z of [-0.14, -2.56]) b.addBevelBox(a - 0.19, y0 + h / 2, z + 0.02, 0.38, h, 0.30, CONCRETE, CON, 0.02); // tiang di kiri-kanan pintu
  b.addBevelBox(a - 0.19, y0 + h - 0.07, -D / 2, 0.38, 0.16, D, CONCRETE, CON, 0.02);
  cut(kx0 - 0.25, kx1 + 0.12, y0 + h, y0 + h + 0.34, { depth: D + 0.5 });
  b.addBevelBox(mx - 0.05, y0 + h + 0.40, -D / 2, kx1 - kx0 + 0.2, 0.14, D + 0.3, [0.16, 0.26, 0.09], [0.95, 0, 0, 'rumput'], 0.05);
  for (let i = 0; i < 7; i++) place(b, 'rumput', [kx0 + 0.05 + i * 0.27, y0 + h + 0.45, -0.25 - rnd(i, 3) * 0.5], { s: 0.5 + rnd(i, 4) * 0.25, ry: i, detail: 0.5, seed: i % 3 });
  // Tanggul rumput di sisi kanan
  for (let i = 0; i < 6; i++) { const u = i / 6, x = kx1 + u * 2.0, y = G + (1 - u) ** 1.4 * 2.0; b.addTri([x, y, 0.03], [x + 0.34, G + Math.max(0, 1 - u - 1 / 6) ** 1.4 * 2.0, 0.03], [x, G - 0.05, 0.02], mul(TOP, 1.1), [0.95, 0, 0, 'tanah'], [x, y, -9]); b.addTri([x + 0.34, G + Math.max(0, 1 - u - 1 / 6) ** 1.4 * 2.0, 0.03], [x + 0.34, G - 0.05, 0.02], [x, G - 0.05, 0.02], mul(TOP, 1.1), [0.95, 0, 0, 'tanah'], [x, y, -9]);
    const y1 = G + Math.max(0, 1 - u - 1 / 6) ** 1.4 * 2.0; b.addQuad([x, y + 0.02, 0.06], [x + 0.34, y1 + 0.02, 0.06], [x + 0.34, y1 + 0.02, -3.2], [x, y + 0.02, -3.2], [0.6, 0.8, 0], mul([0.14, 0.26, 0.08], 0.9 + rnd(i, 1) * 0.2), [0.95, 0, 0, 'rumput']); if (i < 5) place(b, 'rumput', [x + 0.15, (y + y1) / 2 - 0.05, -0.2], { s: 0.6, ry: i, detail: 0.5 }); }
  place(b, 'pintu_baja', [a - 0.10, y0 + 0.02, -D / 2], { s: 0.78, ry: -Math.PI / 2, leaf: false });
  place(b, 'pintu_baja', [WALL_GAP[0] + 0.10, F, -D / 2], { s: 0.80, ry: Math.PI / 2 });
  // Penampang kusen pintu di ruang kendali: pelat baja berbaut dengan garis bahaya
  b.addBevelBox(3.055, F + 1.08, -0.375, 0.48, 2.17, 0.03, [0.15, 0.27, 0.26], [0.45, 0.2, 0], 0.012); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) disc(b, 3.055 + s * 0.20, F + 0.12 + i * 0.24, -0.36, 0.018, [0.42, 0.44, 0.45], METAL, 10); for (let i = 0; i < 12; i++) b.addQuad([3.0, F + 0.10 + i * 0.165, -0.358], [3.11, F + 0.17 + i * 0.165, -0.358], [3.11, F + 0.25 + i * 0.165, -0.358], [3.0, F + 0.18 + i * 0.165, -0.358], [0, 0, 1], mul(YELLOW, 0.95), FLAT);
  // Jalan masuk
  for (let i = 0; i < 5; i++) b.addBevelBox(kx0 - 0.42 - i * 0.62, G + 0.03, -1.35 + Math.sin(i) * 0.12, 0.54, 0.07, 1.1, mul(CONCRETE, 0.85 + rnd(i, 2) * 0.2), CON, 0.02);
}

/** Dua cerobong udara, pipanya turun di tanah lalu masuk ke ruang mesin; pipa sumur turun ke lapisan air. */
function pipes(b, place) {
  const tube = (pts, r, col) => { b.addTube(pts, r, col, [0.4, 0.4, 0, 'logam'], 14); };
  const bend = (x, r, yEnd, xEnd, col) => { const R = 0.32, p = [[x, G + 0.1, -0.02], [x, yEnd + R, -0.02]]; for (let i = 1; i <= 6; i++) { const a = (i / 6) * Math.PI / 2; p.push([x + R - Math.cos(a) * R, yEnd + R - Math.sin(a) * R, -0.02]); } p.push([xEnd, yEnd, -0.02]); tube(p, r, col); for (let y = G - 0.6; y > yEnd + 0.5; y -= 1.35) { b.addCylinder(x, y, -0.02, r * 1.3, 0.09, 'y', mul(col, 0.7), METAL, 16); } b.at([X0 + 0.02, yEnd, -0.02], { rz: Math.PI / 2 }, () => b.addCylinder(0, 0, 0, r * 1.45, 0.10, 'y', C.iron, METAL, 18)); };
  bend(-5.62, 0.135, -0.95, IX0 - 0.3, [0.20, 0.36, 0.33]); bend(-6.12, 0.09, -1.5, IX0 - 0.3, [0.40, 0.17, 0.08]);
  place(b, 'pipa_udara', [-5.62, G, -0.30], { s: 0.72 }); place(b, 'pipa_udara', [-6.45, G, -0.75], { s: 0.55, ry: -0.5, col: [0.42, 0.2, 0.1] });
  tube([[2.25, LF - 0.05, 0.05], [2.25, -6.25, 0.05]], 0.07, [0.13, 0.30, 0.46]); for (let y = -4.2; y > -6; y -= 0.8) b.addCylinder(2.25, y, 0.05, 0.095, 0.08, 'y', C.iron, METAL, 14);
  b.addCylinder(2.25, -6.32, 0.05, 0.11, 0.34, 'y', STEEL, METAL, 16); for (let i = 0; i < 6; i++) b.addCylinder(2.25, -6.45 + i * 0.05, 0.05, 0.114, 0.012, 'y', [0.03, 0.03, 0.035], FLAT, 16);
}

/** Pembungkus alat bangun: semua bahan mendapat emissive kecil = cahaya yang dipanggang, supaya ruangan menyala tanpa lampu mesin. */
function baked(b, e) {
  if (!e) return b;
  const up = (m = FLAT) => (m[2] >= e ? m : [m[0], m[1], e, m[3]]), o = Object.create(b), at = { addBox: 7, addSphere: 7, addCylinder: 7, addBevelBox: 7, addQuad: 6, addTri: 4, addTube: 3 };
  for (const [k, i] of Object.entries(at)) o[k] = (...a) => { a[i] = up(a[i] || (k === 'addTube' ? [0.9, 0, 0, 'kulit_kayu'] : FLAT)); return b[k](...a); };
  o.addLathe = (cx, cz, p, s = 40, m = FLAT) => b.addLathe(cx, cz, p.map((q) => (q[3] ? [q[0], q[1], q[2], up(q[3])] : q)), s, up(m));
  return o;
}

/** Satu ruangan. on = lampunya menyala: dinding bergradasi terang dari lampu, perabot ikut terang, layar hidup. */
function room(raw, place, r, on) {
  const [x0, x1] = r.x, [y0, y1] = r.y, w = x1 - x0, h = y1 - y0, cx = midX(r), b = baked(raw, on ? 0.07 : 0), nx = 10, ny = 10, S = r.id === 'air' ? -1 : 1;
  const fall = (x, y, z) => { const d2 = (x - cx) ** 2 + (y - y1 + 0.45) ** 2 + (z + 1.2) ** 2; return on ? Math.min(0.29, 0.012 + 0.24 / (1 + 0.62 * d2)) : 0; };
  const warm = (c) => (on ? [c[0] * 1.12, c[1] * 0.98, c[2] * 0.78] : c), Z = -D + 0.005;
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { // dinding belakang, cat dua warna
    const a = x0 + (i / nx) * w, c = a + w / nx, p = y0 + (j / ny) * h, q = p + h / ny, mx = (a + c) / 2, my = (p + q) / 2, low = j < 4;
    raw.addQuad([a, p, Z], [c, p, Z], [c, q, Z], [a, q, Z], [0, 0, 1], warm(mul(r.wall, low ? 0.68 : 1)), [0.85, 0, fall(mx, my, Z), low ? 'plester' : 'beton']);
    if (j < 4) { // sisi dan plafon (10 x 4 ubin ke dalam)
      const z0 = -(j / 4) * D, z1 = z0 - D / 4, zm = (z0 + z1) / 2, u = y0 + (i / nx) * h, v = u + h / nx, uv = (u + v) / 2, lw = i < 4 ? 0.68 : 1;
      for (const [X, s] of [[x0 + 0.002, 1], [x1 - 0.002, -1]]) if (!(r.id === 'air' && s < 0 && false)) raw.addQuad([X, u, z0], [X, u, z1], [X, v, z1], [X, v, z0], [s, 0, 0], warm(mul(r.wall, lw * 0.92)), [0.85, 0, fall(X, uv, zm), 'beton']);
      raw.addQuad([a, y1 - 0.002, z0], [c, y1 - 0.002, z0], [c, y1 - 0.002, z1], [a, y1 - 0.002, z1], [0, -1, 0], warm(mul(CONCRETE, 0.95)), [0.9, 0, fall(mx, y1 - 0.3, zm) * 0.8, 'beton']);
    }
  }
  raw.addBox(cx, y0 + 0.4 * h, Z + 0.008, w, 0.035, 0.012, warm([0.60, 0.52, 0.36]), [0.6, 0, on ? 0.14 : 0]);
  // Lantai: papan kayu atau ubin semen
  const n = r.wood ? 11 : 5; for (let j = 0; j < n; j++) for (let i = 0; i < (r.wood ? 3 : 4); i++) {
    const m = r.wood ? 3 : 4, off = r.wood ? ((j * 0.37) % 1) * (w / m) : 0, a = Math.max(x0, x0 + (i / m) * w + off - (off ? w / m : 0) * (i === 0 ? 1 : 0)), c = Math.min(x1, x0 + ((i + 1) / m) * w + off), d = D / n; if (c - a < 0.03) continue;
    raw.addBevelBox((a + c) / 2, y0 - 0.02, -d * (j + 0.5), c - a - 0.006, 0.05, d - 0.006, warm(mul(r.floor, 0.82 + rnd(i * 5 + j, r.k) * 0.36)), [r.wood ? 0.55 : 0.8, 0, fall((a + c) / 2, y0, -d * (j + 0.5)) * 0.9, r.wood ? 'kayu' : 'beton'], 0.006);
  }
  // Pipa dan kabel di bawah plafon, lalu lampu gantung kecil
  const pc = { air: [0.12, 0.30, 0.50], mesin: [0.18, 0.40, 0.34] }[r.id] || [0.34, 0.36, 0.38];
  b.at([cx, y1 - 0.13, -D + 0.16], { ry: Math.PI / 2 }, () => { b.addCylinder(0, 0, 0, 0.055, w, 'z', pc, [0.4, 0.4, 0, 'logam'], 14); b.addCylinder(-0.0, -0.13, 0, 0.028, w, 'z', [0.42, 0.10, 0.05], PAINT, 10); for (let i = 0; i < 4; i++) b.addCylinder(0, 0, (i / 3 - 0.5) * (w - 0.3), 0.07, 0.05, 'z', C.iron, METAL, 14); });
  lamp(raw, cx, y1, -1.15, on);
  furnish(b, place, r, on, S);
}

function lamp(b, x, y, z, on) {
  strut(b, [x, y, z], [x, y - 0.26, z], 0.008, C.iron, METAL, 6);
  b.addLathe(x, z, [[0.17, y - 0.40, [0.10, 0.25, 0.24]], [0.10, y - 0.32, [0.08, 0.20, 0.19]], [0.035, y - 0.27, [0.08, 0.20, 0.19]], [0, y - 0.25, [0.08, 0.20, 0.19]]], 22, [0.35, 0.1, 0]);
  b.addSphere(x, y - 0.385, z, 0.055, 0.055, 0.055, on ? [1, 0.76, 0.42] : [0.3, 0.29, 0.27], [0.2, 0, on ? 2.2 : 0], 14, 10);
}

function furnish(b, place, r, on) {
  const [x0, x1] = r.x, [y0] = r.y, cx = midX(r), back = -D, g = on ? 1 : 0, put = (id, x, z, o = {}) => place(b, id, [x, y0 + (o.y || 0), z], (({ y, ...q }) => q)(o));
  const frame = (x, y, w, h, c) => { b.addBevelBox(x, y, back + 0.03, w, h, 0.04, [0.24, 0.13, 0.06], [0.6, 0, 0, 'kayu'], 0.01); b.addBox(x, y, back + 0.052, w - 0.07, h - 0.07, 0.006, mul(c, 0.7), FLAT); b.addTri([x - w * 0.36, y - h * 0.3, back + 0.058], [x + w * 0.2, y - h * 0.3, back + 0.058], [x - w * 0.08, y + h * 0.18, back + 0.058], mul(c, 1.25), FLAT); disc(b, x + w * 0.2, y + h * 0.16, back + 0.05, h * 0.09, [0.8, 0.55, 0.15], FLAT, 12); };
  if (r.id === 'tidur') { put('ranjang_susun', cx, back + 0.62, { s: 0.98, seed: 3, cloth: [0.50, 0.20, 0.09] }); rug(b, cx + 0.1, y0, -1.0, 1.3, 0.8, [0.14, 0.24, 0.36]); put('peti', x0 + 0.42, -0.95, { s: 0.75, ry: 0.15 }); b.addSphere(x0 + 0.42, y0 + 0.56, -0.93, 0.085, 0.10, 0.08, [0.42, 0.24, 0.10], [0.95, 0, 0], 14, 10); b.addSphere(x0 + 0.42, y0 + 0.71, -0.92, 0.07, 0.065, 0.065, [0.42, 0.24, 0.10], [0.95, 0, 0], 14, 10); for (const s of [-1, 1]) { b.addSphere(x0 + 0.42 + s * 0.055, y0 + 0.77, -0.92, 0.026, 0.026, 0.02, [0.36, 0.20, 0.08], [0.95, 0, 0], 8, 6); b.addSphere(x0 + 0.42 + s * 0.09, y0 + 0.57, -0.88, 0.035, 0.05, 0.035, [0.42, 0.24, 0.10], [0.95, 0, 0], 8, 6); } }
  if (r.id === 'hidup') {
    rug(b, cx, y0, -1.35, 2.15, 1.7, [0.44, 0.12, 0.06]); put('meja_makan', cx, -1.75, { s: 0.80, glow: g });
    frame(x0 + 0.48, y0 + 1.62, 0.46, 0.36, [0.20, 0.36, 0.42]); frame(x0 + 0.95, y0 + 1.72, 0.26, 0.32, [0.36, 0.42, 0.20]); frame(x1 - 0.95, y0 + 1.70, 0.30, 0.38, [0.42, 0.26, 0.16]);
    // Rak buku kecil di dinding
    b.addBevelBox(x1 - 0.42, y0 + 1.42, back + 0.12, 0.62, 0.035, 0.22, [0.30, 0.17, 0.08], [0.6, 0, 0, 'kayu'], 0.008); for (let i = 0; i < 9; i++) { const h = 0.15 + rnd(i, 7) * 0.09; b.addBevelBox(x1 - 0.68 + i * 0.05, y0 + 1.44 + h / 2, back + 0.12, 0.04, h, 0.14, [[0.46, 0.10, 0.06], [0.08, 0.24, 0.34], [0.60, 0.42, 0.12], [0.14, 0.30, 0.14], [0.55, 0.50, 0.42]][i % 5], FLAT, 0.005); }
    put('semak', x1 - 0.30, back + 0.40, { s: 0.55, r: 0.32, y: 0.32, seed: 2 }); b.addLathe(x1 - 0.30, back + 0.40, [[0.10, y0, [0.40, 0.17, 0.08]], [0.145, y0 + 0.26, [0.44, 0.19, 0.09]], [0.165, y0 + 0.27, [0.46, 0.2, 0.1]], [0.165, y0 + 0.33, [0.46, 0.2, 0.1]], [0, y0 + 0.31, C.soil]], 22, [0.85, 0, 0]);
  }
  if (r.id === 'kendali') { put('panel_kontrol', cx, back + 0.62, { s: 0.90, glow: g }); put('lampu_bunker', cx - 0.62, back + 0.02, { y: 2.0, s: 0.7, glow: on ? 1.5 : 0 }); b.at([x1 - 0.30, y0 + 1.95, back + 0.03], {}, () => { torus(b, 0, 0, 0, 0.13, 0.016, C.iron, METAL, 24); disc(b, 0, 0, 0, 0.13, [0.72, 0.70, 0.62], FLAT, 24); b.addBox(0, 0.04, 0.028, 0.01, 0.08, 0.004, [0.05, 0.05, 0.05], FLAT); b.addBox(0.025, 0, 0.028, 0.06, 0.01, 0.004, [0.05, 0.05, 0.05], FLAT); }); }
  if (r.id === 'pangan') { put('rak_logistik', cx, back + 0.36, { s: 0.98, w: 2.3, seed: 4 }); put('peti', x0 + 0.34, -1.30, { s: 0.85, ry: 0.1 }); put('peti', x0 + 0.92, -1.05, { s: 0.68, ry: -0.12 }); put('tong', x1 - 0.36, -1.25, { s: 0.95 }); sack(b, x1 - 0.92, y0, -1.30, 0); sack(b, x1 - 0.60, y0, -0.80, 2); }
  if (r.id === 'mesin') { put('filter_udara', x0 + 0.85, back + 0.55, { s: 0.95, glow: g }); put('generator', x1 - 0.98, back + 0.78, { s: 0.90, glow: g }); b.addTube([[IX0 - 0.1, -0.95, -0.30], [x0 + 0.18, -0.95, -0.30], [x0 + 0.34, -0.93, -0.6], [x0 + 0.42, -0.84, -1.2], [x0 + 0.432, -0.80, back + 0.75], [x0 + 0.432, -0.84, back + 0.58], [x0 + 0.432, -1.04, back + 0.55]], 0.115, [0.20, 0.36, 0.33], [0.4, 0.4, 0, 'logam'], 14); b.addTube([[IX0 - 0.1, -1.5, -0.12], [x0 + 0.08, -1.5, -0.12], [x0 + 0.12, -1.42, -0.18], [x0 + 0.12, -0.66, -0.24], [x0 + 0.3, -0.56, -0.5], [x1 - 1.2, -0.56, -0.9], [x1 - 0.70, -0.58, -1.7], [x1 - 0.665, -0.68, back + 0.60], [x1 - 0.665, -1.0, back + 0.564], [x1 - 0.665, -1.64, back + 0.564]], 0.06, [0.36, 0.17, 0.09], [0.45, 0.4, 0, 'logam'], 12); }
  if (r.id === 'mesin') { const px = x0 + 1.415; b.addTube([[px, -0.90, back + 0.55], [px, -0.62, back + 0.55], [px, -0.50, back + 0.48], [px, -0.47, back + 0.16]], 0.068, [0.30, 0.40, 0.35], [0.4, 0.3, 0, 'logam'], 14); b.addCylinder(px, -0.90, back + 0.55, 0.10, 0.05, 'y', STEEL, METAL, 18); b.addCylinder(x1 - 0.665, -1.60, back + 0.564, 0.085, 0.05, 'y', STEEL, METAL, 18); }
  if (r.id === 'air') { put('tangki_air', x0 + 0.72, back + 0.75, { s: 0.92 }); b.addTube([[2.25, y0 - 0.1, -0.12], [2.25, y0 + 0.35, -0.12], [2.27, y0 + 0.5, -0.25], [2.36, y0 + 0.52, -0.9], [2.40, y0 + 0.5, back + 0.9]], 0.05, [0.13, 0.30, 0.46], [0.4, 0.4, 0, 'logam'], 12); torus(b, 2.25, y0 + 0.28, -0.06, 0.075, 0.012, [0.5, 0.07, 0.04], PAINT, 18); for (let i = 0; i < 3; i++) jug(b, 2.95 + i * 0.28, y0, -0.85 + (i % 2) * 0.14); }
}

function rug(b, x, y, z, w, d, c) { b.addBevelBox(x, y + 0.012, z, w, 0.018, d, c, [0.95, 0, 0, 'plester'], 0.006); for (const s of [-1, 1]) { b.addBox(x, y + 0.023, z + s * (d / 2 - 0.1), w - 0.12, 0.004, 0.05, [0.62, 0.46, 0.24], FLAT); b.addBox(x + s * (w / 2 - 0.1), y + 0.023, z, 0.05, 0.004, d - 0.2, [0.62, 0.46, 0.24], FLAT); } b.at([x, y + 0.023, z], { ry: Math.PI / 4 }, () => b.addBox(0, 0, 0, d * 0.32, 0.004, d * 0.32, mul(c, 1.5), FLAT)); }
/** Karung beras: badan menggembung, ujung terikat, jahitan. */
function sack(b, x, y, z, i) { const c = mul([0.52, 0.42, 0.27], 0.88 + rnd(i, 3) * 0.2); b.at([x, y + 0.115, z], { ry: 0.2 + i * 0.5, rz: Math.PI / 2, s: [0.62, 1, 1] }, () => { b.addLathe(0, 0, [[0, -0.27, c], [0.10, -0.265, mul(c, 0.8)], [0.165, -0.2, c], [0.185, 0, c], [0.165, 0.18, c], [0.07, 0.235, mul(c, 0.8)], [0.10, 0.285, c], [0, 0.27, mul(c, 0.6)]], 18, [0.95, 0, 0, 'plester']); b.addLathe(0, 0, [[0.076, 0.222, [0.42, 0.08, 0.05]], [0.082, 0.235, [0.42, 0.08, 0.05]], [0.076, 0.248, [0.42, 0.08, 0.05]]], 16, FLAT); b.addLathe(0, 0, [[0.187, -0.03, [0.16, 0.34, 0.16]], [0.187, 0.04, [0.16, 0.34, 0.16]]], 18, FLAT); }); }
/** Galon air biru bertutup. */
function jug(b, x, y, z) { const c = [0.16, 0.42, 0.62]; b.addLathe(x, z, [[0, y + 0.005, c], [0.115, y + 0.01, mul(c, 0.7)], [0.128, y + 0.05, c], [0.128, y + 0.13, c], [0.118, y + 0.15, mul(c, 0.8)], [0.128, y + 0.17, c], [0.128, y + 0.29, c], [0.06, y + 0.37, c], [0.042, y + 0.38, c], [0.042, y + 0.41, [0.7, 0.72, 0.74]], [0.046, y + 0.44, [0.7, 0.72, 0.74]], [0, y + 0.445, [0.7, 0.72, 0.74]]], 22, [0.18, 0.05, 0]); }

/** Sorotan lapisan: bidang tipis dan garis tepi bercahaya, digambar aditif. */
const glowRect = (b, x0, x1, y0, y1, col, fill, line = 0.045) => {
  const q = (a, c, p, r, e, z = 0.11) => b.addQuad([a, p, z], [c, p, z], [c, r, z], [a, r, z], [0, 0, 1], col, [1, 0, e]);
  if (fill) q(x0, x1, y0, y1, fill, 0.10);
  if (line) { q(x0, x1, y0, y0 + line, 1); q(x0, x1, y1 - line, y1, 1); q(x0, x0 + line, y0 + line, y1 - line, 1); q(x1 - line, x1, y0 + line, y1 - line, 1); }
};
/** Cakram cahaya halus (radius 1) untuk kilat di cakrawala. */
const glowDisc = (b, col) => { const R = 12, S = 48, p = (i, k) => [Math.cos((k / S) * Math.PI * 2) * (i / R), Math.sin((k / S) * Math.PI * 2) * (i / R), 0], c = (i) => mul(col, (1 - i / R) ** 2.2); for (let i = 0; i < R; i++) for (let k = 0; k < S; k++) { b.addTri(p(i, k), p(i + 1, k), p(i + 1, k + 1), [c(i), c(i + 1), c(i + 1)], [1, 0, 1], [0, 0, -9]); if (i) b.addTri(p(i, k), p(i + 1, k + 1), p(i, k + 1), [c(i), c(i + 1), c(i)], [1, 0, 1], [0, 0, -9]); } };
const CYAN = [0.16, 0.70, 1.0], AMBER = [1.0, 0.58, 0.16], EARTH = [0.62, 0.90, 0.22];

export default {
  id: 'bunker_potongan',
  snowFrom: G - 0.35, // sceneProps.snow hanya menutup permukaan tanah, ruangan tetap kering
  title: 'Potongan Bunker',
  desc: 'belahan tanah seperti rumah boneka: rumput, pohon, lapisan tanah dan batu, bunker beton dua lantai berisi enam ruangan menyala dan satu keluarga',
  safeZone: { xMin: -4.0, xMax: 2.8, zMin: -1.7, zMax: -0.45 },
  lamps: [[-2.0, 1.7, -0.8, 1], [1.4, 1.7, -0.8, 1], [-2.6, -1.2, -0.8, 1], [1.9, -1.2, -0.8, 1]],
  sceneProps: ['power', 'lapis', 'awan', 'rad', 'pintu', 'mendung'],

  getLamps(t, p) {
    const pw = p.power ?? 1, v = Object.fromEntries(ROOMS.map((r) => [r.id, level(r, pw)]));
    const at2 = (a, b, xa, xb, y) => { const k = v[a] + v[b]; return [k ? (xa * v[a] + xb * v[b]) / k : xa, y, -0.3, 0.52 * k]; };
    return [at2('tidur', 'hidup', -3.2, -0.8, 1.75), [1.9, 1.75, -0.3, 0.80 * v.kendali], at2('mesin', 'pangan', -2.9, 0.2, -1.1), [2.9, -1.1, -0.3, 0.85 * v.air]];
  },

  build(b, place) { surfaceLand(b, place); entrance(b, place); pipes(b, place); },

  meshes: {
    ...Object.fromEntries(ROOMS.flatMap((r) => [[`${r.id}_1`, (b, place) => room(b, place, r, true)], [`${r.id}_0`, (b, place) => room(b, place, r, false)]])),
    ...PINTU.meshes,
    potongan: (b) => { soil(b); concrete(b); }, // bidang potong: tidak ikut peta bayangan (belang), digantikan pelat `shade` di belakangnya
    shade: (b) => { b.addBox(0, (G - 10) / 2 - 0.1, -0.22, 52, G + 10, 0.02, [0, 0, 0]); for (const r of ROOMS) b.addBox(midX(r), (r.y[0] + r.y[1]) / 2, -0.06, r.x[1] - r.x[0], r.y[1] - r.y[0], 0.02, [0, 0, 0]); b.addBox((SHAFT[0] + SHAFT[1]) / 2, (LF + G) / 2, -0.06, 1.15, G - LF, 0.02, [0, 0, 0]); },
    debu: (b) => b.addSphere(0, 0, 0, 1, 1, 1, [0.95, 0.66, 0.42], [1, 0.6, 1], 24, 16),
    kilat: (b) => glowDisc(b, [1, 0.86, 0.66]), bara: (b) => glowDisc(b, [1, 0.40, 0.13]),
    lapBaja: (b) => { for (const r of ROOMS) glowRect(b, r.x[0] - 0.05, r.x[1] + 0.05, r.y[0] - 0.05, r.y[1] + 0.05, CYAN, 0.10, 0.085); },
    lapBeton: (b) => { for (const [x0, x1, y0, y1] of [[X0, X1, UC + 0.06, YT], [X0, X1, YB, LF - 0.06], [X0, IX0 - 0.06, LF - 0.06, UC + 0.06], [IX1 + 0.06, X1, LF - 0.06, UC + 0.06]]) glowRect(b, x0, x1, y0, y1, AMBER, 0.30, 0); glowRect(b, X0 - 0.03, X1 + 0.03, YB - 0.03, YT + 0.03, AMBER, 0, 0.055); },
    lapTanah: (b) => { const q = (x0, x1) => { for (let x = x0; x < x1 - 0.01; x += 0.2) { const c = Math.min(x1, x + 0.2); b.addQuad([x, YT + 0.08, 0.09], [c, YT + 0.08, 0.09], [c, ground(c), 0.09], [x, ground(x), 0.09], [0, 0, 1], EARTH, [1, 0, 0.15]); b.addQuad([x, ground(x) - 0.03, 0.11], [c, ground(c) - 0.03, 0.11], [c, ground(c) + 0.03, 0.11], [x, ground(x) + 0.03, 0.11], [0, 0, 1], EARTH, [1, 0, 1]); } b.addQuad([x0, YT + 0.08, 0.11], [x1, YT + 0.08, 0.11], [x1, YT + 0.13, 0.11], [x0, YT + 0.13, 0.11], [0, 0, 1], EARTH, [1, 0, 1]); }; q(-7.4, SW[0] - 0.06); q(SW[1] + 0.06, 7.4); },
  },

  animate({ draw, mesh, life, t, p, at, shadow }) {
    const pw = p.power ?? 1, open = Math.max(0, Math.min(1, p.pintu ?? 0));
    for (const r of ROOMS) { const v = level(r, pw); draw(mesh[`${r.id}_${v > 0.5 ? 1 : 0}`], at(0, 0, 0)); if (v > 0.05) { life.halo(draw, midX(r), r.y[1] - 0.40, -1.1, 0.30, 0.65 * v, WARM); life.halo(draw, midX(r), r.y[1] - 0.55, -1.2, 0.95, 0.07 * v, WARM); } }
    PINTU.draw(draw, mesh, at(SHAFT[0] - 0.10, G, -D / 2, { ry: -Math.PI / 2, s: 0.78 }), { buka: open * 1.6, putar: 4 * open, kunci: open > 0.05 ? 0 : 1 });
    if (shadow) { draw(mesh.shade, at(0, 0, 0)); return; }
    draw(mesh.potongan, at(0, 0, 0)); // matahari berhenti di bidang potong: di dalam hanya ada cahaya lampu
    if (pw > 0.02) life.halo(draw, 3.8, 2.2, -2.2, 0.45, 0.4 * Math.min(1, pw * 6), WARM);

    const lp = Math.max(0, p.lapis ?? 0), step = (i) => { const u = Math.max(0, Math.min(1, lp * 3 - i)); return u * u * (3 - 2 * u); };
    [['lapBaja', 1.6], ['lapBeton', 0.85], ['lapTanah', 0.8]].forEach(([k, a], i) => { const u = step(i), next = i < 2 ? step(i + 1) : 0; if (u > 0.01) draw(mesh[k], at(0, 0, 0), { glow: a * u * (1 - 0.55 * next) * (0.9 + 0.1 * Math.sin(t * 4 - i)) }); });

    const aw = Math.max(0, Math.min(1, p.awan ?? 0)); if (aw > 0.001) storm(draw, mesh, life, at, t, aw);
    const rad = Math.max(0, p.rad ?? 0); if (rad > 0.01) fallout(draw, life, t, rad);
    const dull = p.mendung ?? 0; life.clouds(draw, t, dull > 0.5 ? { count: 5, y: 20, z: -24.5, spread: 60, size: 2.0, color: [0.10, 0.095, 0.12] } : { count: 6, y: 14.5, z: -29, spread: 52, size: 1.5 });
    if (dull < 0.5) life.birds(draw, t, { count: 5, y: 12.2, z: -14 });
  },

  crowd: [
    { character: 'bapak_peci', x: -1.42, z: -1.15, pose: 'talking' },
    { character: 'ibu_hijab', x: 0.24, z: -1.1, pose: 'laugh', props: { held: 'none' } },
    { character: 'bocah_sekolah', x: -0.62, z: -0.75, pose: 'cheer', props: { backpack: null } },
    { character: 'petani_muda', x: 1.52, z: -1.0, pose: 'explain', props: { hat: 'none' } },
  ],

  lighting: {
    bc_senja: { base: 'golden_hour', sunDir: [0.48, 0.62, 0.78], sunColor: [1.10, 0.77, 0.48], skyColor: [0.28, 0.35, 0.52], groundColor: [0.17, 0.13, 0.15], fogColor: [0.62, 0.42, 0.38], fogDensity: 0.005, skyTop: [0.13, 0.22, 0.48], skyHorizon: [0.98, 0.56, 0.30], sunGlow: [0.8, 0.55, 0.22], sunScreen: [0.78, 0.74], lampColor: [1.0, 0.66, 0.34], lampGlow: 1.5, exposure: 1.0, charBoost: 0.62, luma: [50, 190] },
    bc_siang: { base: 'vibrant_day', sunDir: [0.45, 0.75, 0.72], sunColor: [1.40, 1.30, 1.10], skyColor: [0.32, 0.46, 0.62], groundColor: [0.20, 0.20, 0.23], fogDensity: 0.007, lampColor: [1.0, 0.68, 0.38], lampGlow: 1.35, exposure: 0.98, charBoost: 0.68, luma: [60, 200] },
    bc_badai: { base: 'storm_night', emissive: 1, sunDir: [-0.45, 0.62, 0.72], sunColor: [0.30, 0.30, 0.38], skyColor: [0.17, 0.19, 0.27], groundColor: [0.07, 0.065, 0.08], fogColor: [0.16, 0.11, 0.10], fogDensity: 0.010, skyTop: [0.035, 0.04, 0.07], skyHorizon: [0.24, 0.13, 0.09], sunGlow: [0.12, 0.05, 0.02], sunScreen: [0.24, 0.72], lampColor: [1.0, 0.66, 0.34], lampGlow: 1.5, exposure: 1.10, charBoost: 0.52, luma: [18, 130] },
  },

  shots: {
    bc_wide: { desc: 'jauh; seluruh potongan: pohon, tanah berlapis, bunker dua lantai dengan enam ruangan menyala. Gambar utama', showCharacter: false, aperture: 0, camera: { from: [-0.25, 7.6, 26.6], to: [-0.25, 7.0, 25.2], lookFrom: [-0.25, 2.5, 0], lookTo: [-0.25, 2.3, 0], lensMm: 46 } },
    bc_turun: { desc: 'bergerak; kamera turun dari rumput, menembus lapisan tanah, sampai ke ruang keluarga', showCharacter: false, aperture: 0.04, camera: { from: [-1.6, 9.4, 11.0], to: [-0.6, 1.5, 9.2], lookFrom: [-1.4, 8.0, 0], lookTo: [-0.6, 0.6, 0], lensMm: 34 } },
    bc_nyala: { desc: 'jauh; ruangan menyala satu per satu', lighting: 'bc_badai', showCharacter: false, aperture: 0, sceneProps: { power: { from: 0, to: 1, start: 0.08, end: 0.85 }, mendung: 1 }, camera: { from: [-0.1, 4.0, 15.2], to: [-0.1, 3.4, 13.8], lookFrom: [-0.1, 0.4, 0], lookTo: [-0.1, 0.1, 0], lensMm: 36 } },
    bc_lapis: { desc: 'sedang; lapisan pelindung menyala bergantian: baja, beton, tanah', showCharacter: false, aperture: 0, sceneProps: { lapis: { from: 0, to: 1, start: 0.05, end: 0.8 } }, camera: { from: [-0.4, 6.2, 14.6], to: [-0.4, 5.8, 13.8], lookFrom: [-0.4, 2.6, 0], lookTo: [-0.4, 2.6, 0], lensMm: 36 } },
    bc_awan: { desc: 'jauh; kilat dan awan badai jauh di cakrawala, angin menerpa pohon, di dalam tetap tenang', lighting: 'bc_badai', showCharacter: false, aperture: 0, sceneProps: { awan: { from: 0, to: 1, start: 0.06, end: 1 }, wind: { from: 1, to: 2, start: 0.25, end: 0.45 }, mendung: 1 }, camera: { from: [-0.6, 7.4, 24.6], to: [-0.6, 7.2, 23.6], lookFrom: [-0.6, 5.0, 0], lookTo: [-0.6, 4.8, 0], lensMm: 42 } },
    bc_rad: { desc: 'jauh; partikel jatuh dari atas dan padam di dalam tanah sebelum sampai ke ruangan', lighting: 'bc_badai', showCharacter: false, aperture: 0, sceneProps: { rad: 1, mendung: 1 }, camera: { from: [-0.4, 7.4, 15.6], to: [-0.4, 6.6, 14.6], lookFrom: [-0.4, 4.0, 0], lookTo: [-0.4, 3.4, 0], lensMm: 36 } },
    bc_keluarga: { desc: 'dekat; ruang keluarga, satu keluarga bersama di meja makan', showCharacter: false, camera: { from: [-0.6, 1.75, 5.2], to: [-0.6, 1.6, 4.5], lookFrom: [-0.6, 1.25, -1], lookTo: [-0.6, 1.2, -1], lensMm: 40 } },
    bc_tidur: { desc: 'dekat; ruang tidur dengan ranjang susun dan boneka', showCharacter: false, camera: { from: [-2.9, 1.8, 4.6], to: [-3.1, 1.6, 4.0], lookFrom: [-3.25, 1.2, -1.4], lookTo: [-3.25, 1.15, -1.4], lensMm: 42 } },
    bc_kendali: { desc: 'dekat; ruang kendali, tokoh menjelaskan keadaan', heroPosition: [1.6, 0.056, -0.9], mood: 'talking', sceneProps: { crowd: false }, camera: { from: [1.7, 1.7, 4.6], to: [1.8, 1.6, 4.0], lookFrom: [1.95, 1.25, -1], lookTo: [1.95, 1.25, -1], lensMm: 42 } },
    bc_pangan: { desc: 'dekat; gudang makanan: rak kaleng, karung beras, peti', showCharacter: false, camera: { from: [0.5, -1.0, 4.6], to: [0.35, -1.15, 4.0], lookFrom: [0.3, -1.65, -1.4], lookTo: [0.3, -1.7, -1.4], lensMm: 42 } },
    bc_mesin: { desc: 'dekat; filter udara dan generator, pipa udara masuk dari kiri', showCharacter: false, camera: { from: [-2.4, -1.0, 5.6], to: [-2.6, -1.15, 5.0], lookFrom: [-2.85, -1.6, -1.4], lookTo: [-2.8, -1.65, -1.4], lensMm: 42 } },
    bc_air: { desc: 'dekat; tangki air dan pipa sumur ke lapisan air tanah', showCharacter: false, camera: { from: [2.9, -1.6, 6.0], to: [2.9, -2.4, 6.0], lookFrom: [2.95, -1.7, -1], lookTo: [2.95, -3.2, -1], lensMm: 40 } },
    bc_cu: { desc: 'dekat; wajah tokoh di ruang keluarga', heroPosition: [-0.6, 0.056, -0.9], mood: 'idle', sceneProps: { crowd: false }, camera: { from: [-0.7, 1.45, 1.9], to: [-0.65, 1.42, 1.5], lookFrom: [-0.6, 1.32, -0.9], lookTo: [-0.6, 1.32, -0.9], lensMm: 62 } },
    bc_ngobrol: { desc: 'sedang; dua tokoh mengobrol di ruang keluarga', heroPosition: [-1.2, 0.056, -0.9], mood: 'talking', characterProps: { look: 0.6 }, sceneProps: { crowd: false }, extras: [{ character: 'ibu_hijab', position: [0.0, -0.9], mood: 'idle', props: { look: -0.6 } }], camera: { from: [-0.6, 1.6, 4.4], to: [-0.6, 1.5, 3.9], lookFrom: [-0.6, 1.25, -0.9], lookTo: [-0.6, 1.25, -0.9], lensMm: 42 } },
    bc_masuk: { desc: 'sedang; pintu baja di permukaan tanah dan lorong tangga di bawahnya, pintu menutup', showCharacter: false, aperture: 0.05, sceneProps: { pintu: { from: 1, to: 0, start: 0.1, end: 0.6 } }, camera: { from: [-3.6, 8.9, 5.4], to: [-2.6, 8.4, 5.0], lookFrom: [2.7, 7.3, -1.2], lookTo: [2.9, 7.0, -1.2], lensMm: 42 } },
    bc_beton: { desc: 'detail; penampang beton tebal: besi tulangan, kerikil, pelat baja, tanah', showCharacter: false, camera: { from: [-3.4, 3.7, 3.6], to: [-3.9, 3.5, 3.0], lookFrom: [-4.4, 3.0, 0], lookTo: [-4.6, 2.9, 0], lensMm: 42 } },
  },
};

/** Kejadian jauh di cakrawala: kilat, kubah cahaya, awan naik, lalu gelombang angin berdebu di atas rumput. Bergaya, tanpa korban. */
function storm(draw, mesh, life, at, t, a) {
  const X = -7, Y = 9.4, Z = -30, flash = a < 0.10 ? a / 0.10 : Math.max(0, 1 - (a - 0.10) / 0.22), ease = 1 - (1 - a) ** 2, heat = Math.max(0, 1 - a * 0.75);
  const disc3 = (m, z, r, k) => { if (k > 0.01) draw(m, at(X, Y + (m === mesh.bara ? 1 : 0), z, { s: r }), { glow: k }); }; // glow 0 = digambar padat, jadi dilewati
  disc3(mesh.kilat, Z, 30, 1.1 * flash); disc3(mesh.kilat, Z + 0.1, 8, 1.6 * flash); disc3(mesh.bara, Z, 17, 0.75 * heat * Math.min(1, a * 8));
  if (a > 0.08) { // awan: batang lalu tajuk yang mengembang
    const h = 1 + ease * 8.5, col = (k) => [1, 0.46 + 0.2 * k, 0.20 + 0.16 * k];
    for (let i = 0; i < 9; i++) { const u = i / 8; life.halo(draw, X + Math.sin(t * 0.5 + i) * 0.12, Y - 1 + u * h, Z, 1.5 + u * 0.5 + ease * 0.5, 0.24 * heat, col(u * 0.7)); }
    for (let i = 0; i < 14; i++) { const g = (i / 14) * Math.PI * 2 + t * 0.10, R = 1.0 + ease * 3.4; life.halo(draw, X + Math.cos(g) * R, Y - 0.6 + h + Math.sin(g) * R * 0.34 + Math.sin(t * 0.7 + i) * 0.1, Z + Math.sin(g), 1.5 + ease * 1.3, 0.20 * heat, col(rnd(i, 3) * 0.8)); }
  }
  const w = (a - 0.26) / 0.5; if (w > 0 && w < 1) for (let i = 0; i < 46; i++) { // debu tersapu melintasi rumput
    const x = -17 + ((rnd(i, 1) + w * 1.5 + t * 0.12) % 1.25) * 30, y = ground(x) + 0.15 + rnd(i, 2) ** 2 * 2.6; const r = 0.5 + rnd(i, 4) * 0.8; draw(mesh.debu, at(x, y, -0.7 - rnd(i, 3) * 5, { rz: Math.sin(t * 3 + i) * 0.08, s: [r * 2.2, r * 0.34, r * 0.6] }), { glow: 0.02 + 0.09 * Math.sin(Math.PI * w) });
  }
  if (a > 0.26) life.petals(draw, t * 3.2, { count: 26, color: [0.20, 0.30, 0.08], area: [-9, 9, G + 0.3, G + 4.2, -4, 0.8], speed: 0.35, size: 1.6 });
}

/** Partikel bergaya: turun dari langit, melambat di dalam tanah, padam sebelum atap beton. */
function fallout(draw, life, t, k) {
  for (let i = 0; i < 90; i++) {
    const x = -7.2 + rnd(i, 1) * 14.4, u = (t * (0.10 + rnd(i, 2) * 0.07) + rnd(i, 3)) % 1, reach = 0.7 + rnd(i, 4) * 1.75; if (x > SW[0] - 0.2 && x < SW[1] + 0.9) continue;
    const top = ground(x), y = u < 0.72 ? top + 6.4 * (1 - u / 0.72) : top - ((u - 0.72) / 0.28) ** 0.7 * reach, deep = Math.max(0, top - y) / reach, s = 0.032 + rnd(i, 5) * 0.028, fade = Math.min(1, u * 9) * (1 - deep) ** 1.3 * k;
    const px = x + Math.sin(t * 0.9 + i) * 0.14 * (u < 0.72 ? 1 : 0.3), pz = u < 0.70 ? 0.25 - rnd(i, 6) * 1.6 * (1 - u / 0.72) : 0.16; if (fade < 0.02) continue;
    life.halo(draw, px, y, pz, s, 2.2 * fade, RAD); life.halo(draw, px, y, pz, s * 3.4, 0.45 * fade, RAD);
  }
}
