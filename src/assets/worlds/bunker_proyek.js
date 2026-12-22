// Proyek Bunker: lokasi terbuka di tepi bukit hijau tempat bunker nuklir dibangun, dari patok ukur sampai tertutup rumput lagi.
// Semua tahap diatur satu angka, sceneProps.tahap 0..5 (boleh pecahan: "0>1 @.1-.9" = time-lapse penggalian).
// sceneProps: tahap 0..5 | cor 0..1 = lantai dicor (pakai tahap 1.7) | pintu 0..1 = crane memasang pintu (pakai tahap 4; tanpa pintu, daun sudah terpasang mulai 3.95)
//   gali = kecepatan ekskavator (1 = 10 detik per putaran, 0 = parkir) | fase 0..1 = posisi pasti dalam satu putaran (gigit .15-.40, putar .49-.67, tuang .73-.80); fase menang atas gali
//   mesin 0..1 = semua alat berat; eks, truk, molen, crane = satu per satu (bawaan mengikuti tahap; pecahan = sedang masuk/keluar lokasi) | debu | rain
// Peta (meter, tanah atas y = 0.06): lubang x -3.2..3.2, z -0.8..-8.4, dasar -3.14. Tanjakan keluar di belakang kanan (x 0.8..3.2, z -8.4..-14.4).
// Bibir kiri = ekskavator dan truk, bibir kanan = molen dan crane, bibir depan (z 0..4) = orang. Pintu masuk bunker menghadap kamera di z -1.2.
import { xform } from '../props/life.js';
import { MESIN, RODA_R, ekskavatorSiklus, ekskavatorUjung, molenCorong } from '../props/machines.js';
import { C, W, mul, mix, rnd, strut } from '../props/parts.js';

const G = 0.06, D = 3.2, FLOOR = G - D, SLAB = -2.75, ROOF = 0.25;
const GRASS = [0.125, 0.225, 0.075], TOP = [0.105, 0.060, 0.034], CLAY = [0.27, 0.115, 0.050], ROCK = [0.20, 0.195, 0.19], MUD = [0.185, 0.115, 0.066];
const BETON = [0.42, 0.42, 0.41], YELLOW = [0.72, 0.42, 0.05], STEEL = [0.30, 0.33, 0.36], TEAL = [0.12, 0.24, 0.24], WARM = [1.0, 0.62, 0.22], RUST = [0.30, 0.13, 0.06], PLY = [0.44, 0.27, 0.12];
const SOIL_M = [0.96, 0, 0, 'tanah'], BETON_M = [0.9, 0, 0, 'beton'], STEEL_M = [0.38, 0.6, 0, 'logam'], PAINT_M = [0.45, 0.12, 0], DUST = [0.62, 0.46, 0.30];

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
/** Smooth 0..1 between two stages */
const seg = (v, a, b) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
/** Smooth value noise 0..1 over the ground plane */
const noise = (x, z, k = 0) => { const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), h = (a, b) => rnd(a * 57 + b * 113, k); return lerp(lerp(h(i, j), h(i + 1, j), u), lerp(h(i, j + 1), h(i + 1, j + 1), u), v); };

// ---------------------------------------------------------------- TANAH
/** Colour of the ground at depth d: grass skin, dark topsoil, banded clay, grey rock */
function soil(d, x, z) {
  const w = 0.10 * Math.sin(x * 1.1 + z * 0.8) + 0.07 * Math.sin(x * 2.3 - z * 1.7), v = 0.80 + noise(x * 2.6 + 9, z * 2.6 + d * 5, 2) * 0.42;
  if (d < 0.035) return mul(GRASS, 0.85 + noise(x * 1.5, z * 1.5, 5) * 0.4);
  if (d < 0.52 + w) return mul(TOP, v * (0.85 + d * 0.3));
  if (d < 1.80 + w * 1.4) { const band = Math.sin((d + w * 0.8) * 13); return mul(mix(CLAY, [0.36, 0.20, 0.10], band > 0.5 ? 0.7 : 0), v * (band < -0.7 ? 0.62 : 1)); }
  const band = Math.sin((d + w * 1.3) * 9 + 1); return mul(mix(ROCK, [0.27, 0.25, 0.22], band > 0.4 ? 0.7 : 0), v * (band < -0.6 ? 0.60 : 1));
}
/** Grid of triangles over [x0..x1] x [z0..z1]; h(x, z) = height, c(x, z, y) = colour, skip(cx, cz) leaves a hole */
function field(b, x0, x1, z0, z1, step, h, c, mat = SOIL_M, skip = null) {
  const nx = Math.round((x1 - x0) / step), nz = Math.round((z1 - z0) / step), P = [], K = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = x0 + ((x1 - x0) * i) / nx, z = z0 + ((z1 - z0) * j) / nz, y = h(x, z); P.push([x, y, z]); K.push(c(x, z, y)); }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const a = j * (nx + 1) + i, q = [a, a + 1, a + nx + 2, a + nx + 1], cx = (P[q[0]][0] + P[q[2]][0]) / 2, cz = (P[q[0]][2] + P[q[2]][2]) / 2;
    if (skip?.(cx, cz)) continue;
    const from = [cx, -60, cz], T = (i + j) % 2 ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 3], [1, 2, 3]];
    for (const [m, n, o] of T) b.addTri(P[q[m]], P[q[n]], P[q[o]], [K[q[m]], K[q[n]], K[q[o]]], mat, from);
  }
}
// Edge of the pit (inner) and where the flat ground starts (outer, 0.8 m further out)
const IN = [[-3.2, -0.8], [3.2, -0.8], [3.2, -14.4], [0.8, -14.4], [0.8, -8.4], [-3.2, -8.4]], OUT = [[-4, 0], [4, 0], [4, -15.2], [0, -15.2], [0, -9.2], [-4, -9.2]];
const insideOut = (x, z) => (Math.abs(x) < 4 && z < 0 && z > -9.2) || (x > 0 && x < 4 && z < 0 && z > -15.2);
/** Points along the pit edge: p = on the edge, o = direction out into the ground (o = 1 step of 0.8 m) */
const EDGE = IN.flatMap((a, i) => { const q = IN[(i + 1) % 6], A = OUT[i], Q = OUT[(i + 1) % 6], n = Math.round(Math.hypot(q[0] - a[0], q[1] - a[1]) / 0.2); return Array.from({ length: n }, (_, k) => { const f = k / n, p = [lerp(a[0], q[0], f), lerp(a[1], q[1], f)]; return { p, o: [lerp(A[0], Q[0], f) - p[0], lerp(A[1], Q[1], f) - p[1]] }; }); });
/** How far the wall is dug out sideways at depth d: leaning, lumpy, with bucket scoops. Between 0 and 0.62 of the 0.8 m rim */
const wallOff = (x, z, d) => clamp(0.30 - d * 0.08 + (noise(x * 1.4 + z * 1.4, d * 1.6, 7) - 0.5) * 0.34 + (noise(x * 4 + z * 4, d * 4.5, 8) - 0.5) * 0.16 + 0.06 * Math.sin((x + z) * 5.2) * clamp(d), 0.02, 0.6);
const GRASS_M = [0.96, 0, 0, 'rumput'], meadow = (x, z) => mul(GRASS, 0.78 + noise(x * 0.35, z * 0.35, 51) * 0.5 + noise(x * 1.3, z * 1.3, 52) * 0.15);
const lipY = (x, z) => G + 0.03 + noise(x * 2.1, z * 2.1, 3) * 0.10;

function pitWalls(b) {
  const R = 22, n = EDGE.length;
  const at3 = (i, j) => { const { p, o } = EDGE[i % n], d = (j / R) * (D + 0.25), k = wallOff(p[0], p[1], d); return [p[0] + o[0] * k, G - Math.max(d, 0.05), p[1] + o[1] * k]; };
  for (let i = 0; i < n; i++) for (let j = 0; j < R; j++) {
    const q = [at3(i, j), at3(i + 1, j), at3(i + 1, j + 1), at3(i, j + 1)], c = q.map((v) => soil(Math.max(0.05, G - v[1]), v[0], v[2])), { p, o } = EDGE[i], back = [p[0] + o[0] * 9, q[0][1], p[1] + o[1] * 9];
    b.addTri(q[0], q[1], q[2], [c[0], c[1], c[2]], SOIL_M, back); b.addTri(q[0], q[2], q[3], [c[0], c[2], c[3]], SOIL_M, back);
  }
  for (let i = 0; i < 120; i++) { // stones held in the clay and rock, roots hanging from the topsoil
    const e = EDGE[Math.floor(rnd(i, 1) * n)], d = i % 3 ? 0.7 + rnd(i, 2) * 2.4 : 1.9 + rnd(i, 2) * 1.2, k = wallOff(...e.p, d), r = 0.05 + rnd(i, 4) ** 2 * 0.17;
    b.addRock(e.p[0] + e.o[0] * k, G - d, e.p[1] + e.o[1] * k, r * 1.2, r * 0.8, r, mul(mix(ROCK, CLAY, d < 1.6 ? 0.4 : 0.1), 0.9 + rnd(i, 5) * 0.5), i, 7, 5);
  }
  for (let i = 0; i < 70; i++) {
    const e = EDGE[Math.floor(rnd(i, 11) * n)], d = 0.08 + rnd(i, 12) * 0.2, k = wallOff(...e.p, d) - 0.03, x = e.p[0] + e.o[0] * k, z = e.p[1] + e.o[1] * k, L = 0.18 + rnd(i, 13) * 0.4, s = (rnd(i, 14) - 0.5) * 0.3;
    b.addTube([[x, G - d, z], [x - e.o[0] * 0.10 + s * 0.4, G - d - L * 0.4, z - e.o[1] * 0.10 + s * 0.4], [x - e.o[0] * 0.08 + s, G - d - L, z - e.o[1] * 0.08 + s]], [0.014, 0.009, 0.003], [0.26, 0.17, 0.10], undefined, 4);
  }
}
/** Broken, muddy rim between the flat grass and the pit wall */
const RIMS = 48, rimSpan = (k) => [Math.round((EDGE.length * k) / RIMS), Math.round((EDGE.length * (k + 1)) / RIMS)];
/** When the digging reaches this piece of the rim (0..1, same spread as digState) */
/** Digging starts under the bucket at the left and spreads */
const reach = (x, z) => 0.62 * clamp(Math.hypot((x + 2.6) * 0.8, z + 4.5) / 10.5);
const RIM_AT = Array.from({ length: RIMS }, (_, k) => { const [a, c] = rimSpan(k); return Math.min(...EDGE.slice(a, c).map(({ p }) => reach(...p))) - 0.03; });
function rimGrass(b, k) { // the same strip before anyone dug there
  const [a, c] = rimSpan(k), n = EDGE.length, P = (i, f) => { const { p, o } = EDGE[i % n]; return [p[0] + o[0] * f, G + 0.016, p[1] + o[1] * f]; }, K = (v) => meadow(v[0], v[2]);
  for (let i = a; i < c; i++) for (const [f, g] of [[1.02, 0.5], [0.5, -0.05]]) { const q = [P(i, f), P(i + 1, f), P(i + 1, g), P(i, g)], from = [q[0][0], -60, q[0][2]]; b.addTri(q[0], q[1], q[2], [K(q[0]), K(q[1]), K(q[2])], GRASS_M, from); b.addTri(q[0], q[2], q[3], [K(q[0]), K(q[2]), K(q[3])], GRASS_M, from); }
}
function rim(b, k) {
  const [i0, i1] = rimSpan(k), n = EDGE.length, R = 6, at3 = (i, j) => { const { p, o } = EDGE[i % n], k0 = wallOff(...p, 0), f = Math.min(1, j / (R - 1)), k = lerp(1.07, k0, f), x = p[0] + o[0] * k, z = p[1] + o[1] * k; return [x, j === R ? G - 0.12 : lerp(G, lipY(...p), f) + Math.sin(f * Math.PI) * (0.02 + noise(x * 3, z * 3, 4) * 0.07), z]; };
  const col = (v, j) => mul(mix(mix(MUD, TOP, j / R), GRASS, clamp((noise(v[0] * 1.8, v[2] * 1.8, 6) - 0.60) * 3) * Math.sin((j / R) * Math.PI)), 0.8 + noise(v[0] * 4, v[2] * 4, 9) * 0.5);
  for (let i = i0; i < i1; i++) for (let j = 0; j < R; j++) { const q = [at3(i, j), at3(i + 1, j), at3(i + 1, j + 1), at3(i, j + 1)], c = q.map((v, k) => (j === R - 1 ? soil(0.2, v[0], v[2]) : col(v, j + (k > 1 ? 1 : 0)))), o = EDGE[i % n].o, from = j === R - 1 ? [q[0][0] + o[0] * 9, G, q[0][2] + o[1] * 9] : [q[0][0], -60, q[0][2]]; b.addTri(q[0], q[1], q[2], [c[0], c[1], c[2]], SOIL_M, from); b.addTri(q[0], q[2], q[3], [c[0], c[2], c[3]], SOIL_M, from); }
  for (let i = k * 2; i < k * 2 + 2; i++) { const e = EDGE[Math.floor(lerp(i0, i1, rnd(i, 21)))], q = 0.55 + rnd(i, 22) * 0.6, r = 0.02 + rnd(i, 23) * 0.045; b.addRock(e.p[0] + e.o[0] * q, G + 0.05, e.p[1] + e.o[1] * q, r * 1.3, r, r, mul(rnd(i, 24) > 0.4 ? MUD : ROCK, 0.9), i, 6, 4); }
}
const DIGS = 14;
/** Finished depth: flat uneven floor, loose soil against the walls, ramp at the back right */
function finalDepth(x, z) {
  const ramp = z < -8 ? clamp((-8 - z) / 6.4) : 0, toe = Math.max(0, 1 - (3.45 - Math.abs(x)) / 0.55, 1 - (-0.55 - z) / 0.55, x < 0.9 ? 1 - (z + 8.65) / 0.55 : 0);
  return (D + 0.09) * (1 - ramp) - (noise(x * 1.7, z * 1.7, 12) * 0.13 + noise(x * 5, z * 5, 13) * 0.05) * (1 - ramp * 0.4) - clamp(toe) * 0.34 * (1 - ramp) * noise(x * 2.4, z * 2.4, 14) * 1.6;
}
/** The pit at u = 1/14 .. 14/14. The excavator starts at the left middle, so the hole spreads from there. */
const digH = (u) => (x, z) => {
  const d = reach(x, z), s = clamp((u - d) / (1 - d)), step = 1 + (noise(x * 0.9 + 3, z * 0.9, 15) - 0.5) * 0.7 * (1 - u) + (noise(x * 3.1, z * 3.1, 16) - 0.5) * 0.18 * (1 - u);
  return G + 0.012 - finalDepth(x, z) * Math.min(1, s * step);
};
/** Heap of loose soil the excavator still has to clear, against the left wall */
const benchH = (x, z) => { const k = clamp(1 - Math.hypot((x + 2.95) / 1.55, (z + 4.6) / 1.75)); return FLOOR - 0.15 + k ** 0.8 * (0.62 + noise(x * 1.7, z * 1.7, 19) * 0.55) + (noise(x * 4.5, z * 4.5, 18) - 0.5) * 0.26 * Math.sqrt(k); };
/** Height of the soil inside the pit at stage s, the same shape that is drawn */
const soilY = (s, x, z) => { const u = clamp(s), k = Math.ceil(u * DIGS - 1e-6), y = k ? G + (digH(k / DIGS)(x, z) - G) * ((u * DIGS) / k) : G; return Math.max(y, benchH(x, z) - 0.95 * seg(s, 1.02, 1.2)); };
function digState(b, k) {
  const h = digH(k / DIGS);
  field(b, -3.9, 3.9, -15, -0.3, 0.3, h, (x, z, y) => { const d = G - y, c = d < 0.035 ? meadow(x, z) : soil(d, x, z); return d > 2.6 ? mul(mix(ROCK, CLAY, 0.35 + noise(x, z, 17) * 0.4), 0.75 + noise(x * 3, z * 3, 18) * 0.4) : mul(c, 1.02); }, SOIL_M, (x, z) => (z < -9 && x < 0.15) || z < -14.95);
}
/** How muddy the ground is, 0 = untouched grass: a ring around the pit, the haul road left, the crane pad right */
function mudAt(x, z) {
  const dx = Math.max(-4 - x, x - 4, 0), dz = Math.max(z, -9.2 - z, 0), near = 1.25 - Math.hypot(dx, dz) / 2.0;
  const left = 1.2 - Math.hypot(Math.max(0, Math.abs(x + 6.2) - 1.6), Math.max(0, Math.abs(z + 6.5) - 5)) / 1.4, right = 1.2 - Math.hypot(Math.max(0, Math.abs(x - 6.6) - 2.2), Math.max(0, Math.abs(z + 4) - 4)) / 1.5;
  const road = 1.05 - Math.abs(z - 1.1 - Math.sin(x * 0.4) * 0.4) / 0.9 * 1.0, back = 1.1 - Math.hypot(Math.max(0, Math.abs(x - 2) - 1.6), Math.max(0, Math.abs(z + 16.6) - 1.6)) / 1.4;
  return clamp(Math.max(near, left, right, road * 0.95, back) + (noise(x * 0.9, z * 0.9, 31) - 0.5) * 1.0 + (noise(x * 2.7, z * 2.7, 32) - 0.5) * 0.4);
}
function mudSkin(b) {
  field(b, -12, 12, -19.2, 4, 0.4, (x, z) => { const m = mudAt(x, z), e = Math.min(1, m * 2.2); return G - 0.05 * (1 - e) + e * (0.014 + noise(x * 2.4, z * 2.4, 33) * 0.035 * clamp((Math.hypot(Math.max(0, Math.abs(x) - 4), Math.max(0, z)) + (insideOut(x, z) ? 0 : 0.2)))); },
    (x, z) => mul(mix(mix(GRASS, MUD, 0.55), MUD, clamp(mudAt(x, z) * 1.6 - 0.3)), 0.78 + noise(x * 1.9, z * 1.9, 34) * 0.5), SOIL_M, insideOut);
  for (let i = 0, n = 0; i < 400 && n < 150; i++) { const x = -9 + rnd(i, 35) * 18, z = -11 + rnd(i, 36) * 13.5, q = 0.012 + rnd(i, 37) ** 2 * 0.04; if (insideOut(x, z) || mudAt(x, z) < 0.7) continue; n++; b.addRock(x, G + 0.03, z, q * 1.3, q * 0.8, q, mul(i % 3 ? MUD : ROCK, 0.9 + rnd(i, 38) * 0.4), i, 6, 4); }
  const track = (pts, w, gap, cleat) => { // tread marks pressed into the mud: broken, uneven, none on the grass
    for (let i = 0; i < pts.length - 1; i++) { const [a, c] = [pts[i], pts[i + 1]], L = Math.hypot(c[0] - a[0], c[1] - a[1]), dx = (c[0] - a[0]) / L, dz = (c[1] - a[1]) / L, ry = Math.atan2(-dz, dx); for (const q of [-1, 1]) for (let k = 0; k < L / cleat; k++) { const d = (k + 0.5) * cleat, o = (q * gap) / 2 + (noise(d * 0.8, i + q * 3, 39) - 0.5) * 0.16, x = a[0] + dx * d - dz * o, z = a[1] + dz * d + dx * o, m = mudAt(x, z); if (m < 0.75 || insideOut(x, z) || noise(d * 0.9, i * 5 + q, 40) < 0.36) continue; b.at([x, G + 0.026, z], { ry: ry + (rnd(k, i) - 0.5) * 0.12 }, () => { for (const e of [-1, 1]) b.at([0, 0, e * w * 0.25], { ry: e * 0.35 }, () => b.addBevelBox(0, 0, 0, cleat * 0.42, 0.034, w * 0.46, mul(MUD, 0.58 + rnd(k, i + 3) * 0.22), SOIL_M, 0.012)); }); } }
  };
  track([[-9.8, 1.7], [-6, 1.2], [-2, 1.35], [2.4, 1.0], [6.5, 1.3], [11, 1.9]], 0.30, 1.7, 0.16);
  track([[-9.5, -4.9], [-4.3, -4.6]], 0.46, 1.75, 0.2); track([[-10, -9.4], [-7, -9.6], [-4.6, -9.8]], 0.30, 1.6, 0.16);
  track([[4.5, -5.6], [7, -5.5], [11, -4.9]], 0.30, 1.7, 0.16); track([[4.6, -2.3], [8, -2.0], [11, -1.2]], 0.30, 1.8, 0.16);
}
/** Finished green mound over the bunker. Zero in front of the door, held back by the wing walls. */
function moundH(x, z) {
  const dx = Math.max(0, Math.abs(x) - 2.4), dz = z > -2.6 ? (z + 2.6) / 1.0 : Math.max(0, -6.6 - z), k = clamp(1 - Math.hypot(dx / 3.4, dz / 3.5));
  const s = k * k * (3 - 2 * k), door = clamp((-1.24 + Math.max(0, Math.abs(x) - 1.6) * 0.72 - z) / lerp(0.12, 0.9, clamp((Math.abs(x) - 3.2) / 0.9)));
  return (1.62 * s + (noise(x * 0.8, z * 0.8, 41) - 0.5) * 0.24 * s) * door;
}
const moundShape = (b, col, up, mat) => field(b, -6.4, 6.4, -10.9, 1.1, 0.2, (x, z) => { const h = moundH(x, z); return G + h + up(x, z) * clamp(h * 4) - 0.04 * (1 - clamp(h / 0.06)); }, col, mat, (x, z) => moundH(x, z) < 0.004 && moundH(x + 0.2, z) < 0.004 && moundH(x - 0.2, z) < 0.004 && moundH(x, z + 0.2) < 0.004 && moundH(x, z - 0.2) < 0.004);

function spoilHeap(b, r, h, seed) { // loose cone of dug soil with clods rolled to its foot
  const H = (x, z) => { const a = Math.atan2(z, x), k = 1 - Math.hypot(x, z) / (r * (0.88 + noise(Math.cos(a) * 2 + 5, Math.sin(a) * 2 + 5, seed) * 0.24)); return k <= 0 ? -0.05 : h * (1 - (1 - k) ** 1.5) * (0.84 + noise(x * 1.6 + seed, z * 1.6, seed) * 0.32) + noise(x * 5, z * 5, seed) * 0.07; };
  field(b, -r * 1.1, r * 1.1, -r * 1.1, r * 1.1, 0.22, H, (x, z, y) => mul(mix(TOP, mix(CLAY, ROCK, noise(x * 0.8, z * 0.8 + 4, seed + 1) > 0.6 ? 0.7 : 0.1), clamp(noise(x * 1.2, z * 1.2, seed + 2) * 1.5 - 0.15)), 0.75 + noise(x * 3.3, z * 3.3, seed) * 0.55), SOIL_M, (x, z) => H(x, z) < -0.01 && H(x + 0.2, z) < -0.01 && H(x - 0.2, z) < -0.01 && H(x, z + 0.2) < -0.01 && H(x, z - 0.2) < -0.01);
  for (let i = 0; i < 46; i++) { const a = rnd(i, seed) * 6.28, q = r * (0.35 + rnd(i, seed + 1) * 0.72), x = Math.cos(a) * q, z = Math.sin(a) * q, s = 0.04 + rnd(i, seed + 2) ** 2 * 0.16; b.addRock(x, Math.max(0, H(x, z)) + s * 0.3, z, s * 1.2, s * 0.8, s, mul(i % 3 ? CLAY : ROCK, 0.8 + rnd(i, 3) * 0.5), i, 7, 5); }
}

// ---------------------------------------------------------------- BAGIAN BANGUNAN yang hanya ada di lokasi ini
/** Formwork panel facing +z: plywood, timber studs, steel walers, tie plates, two raking props */
function formwork(b, w, h, seed = 1) {
  const n = Math.round(w / 1.0);
  for (let i = 0; i < n; i++) { const pw = w / n, x = -w / 2 + pw * (i + 0.5); b.addBevelBox(x, h / 2, 0.012, pw - 0.012, h, 0.024, mul(PLY, 0.85 + rnd(i, seed) * 0.35), [0.8, 0, 0, 'kayu'], 0.004); b.addBox(x, 0.35 + rnd(i, seed + 2) * 0.4, 0.026, pw * 0.8, 0.5, 0.004, mul(BETON, 0.8), BETON_M); }
  for (let i = 0; i <= n * 3; i++) b.addBevelBox(-w / 2 + (w * i) / (n * 3), h / 2, 0.065, 0.06, h, 0.085, mul(C.woodLight, 0.8 + rnd(i, seed + 1) * 0.4), W, 0.008);
  for (const y of [0.45, 1.3, 2.15]) { for (const s of [-1, 1]) b.addBevelBox(0, y + s * 0.045, 0.145, w + 0.1, 0.055, 0.075, mul(YELLOW, 0.75), PAINT_M, 0.008); for (let i = 0; i < n * 2; i++) { const x = -w / 2 + (w * (i + 0.5)) / (n * 2); b.addCylinder(x, y, 0.2, 0.012, 0.14, 'z', RUST, STEEL_M, 6); b.addCylinder(x, y, 0.195, 0.05, 0.025, 'z', STEEL, STEEL_M, 8); } }
  for (const x of [-w * 0.3, w * 0.3]) {
    strut(b, [x, 1.95, 0.18], [x, 0.05, 1.35], 0.032, mul(YELLOW, 0.95), PAINT_M); strut(b, [x, 1.25, 0.72], [x, 0.80, 0.99], 0.042, STEEL, STEEL_M); strut(b, [x, 0.6, 0.18], [x, 0.05, 1.25], 0.024, STEEL, STEEL_M);
    b.addBevelBox(x, 0.03, 1.32, 0.2, 0.05, 0.24, mul(STEEL, 0.8), STEEL_M, 0.01); b.addBevelBox(x, 1.95, 0.19, 0.12, 0.12, 0.05, STEEL, STEEL_M, 0.01);
  }
}
function floorMat(b) { // two layers of floor bars, chairs, timber edge form
  for (let i = 0; i <= 24; i++) b.addCylinder(-2.7 + i * 0.225, -2.87, -4.65, 0.011, 6.5, 'z', mul(RUST, 0.8 + rnd(i) * 0.5), STEEL_M, 5);
  for (let i = 0; i <= 28; i++) b.addCylinder(0, -2.848, -7.85 + i * 0.228, 0.011, 5.5, 'x', mul(RUST, 0.8 + rnd(i, 2) * 0.5), STEEL_M, 5);
  for (const [x, z, w, d] of [[0, -7.98, 5.9, 0.05], [0, -1.32, 5.9, 0.05], [-2.93, -4.65, 0.05, 6.6], [2.93, -4.65, 0.05, 6.6]]) b.addBevelBox(x, -2.87, z, w, 0.27, d, mul(C.woodLight, 0.9), W, 0.008);
  for (let i = 0; i < 26; i++) { const f = (i % 13) / 12, s = i < 13 ? -1 : 1; b.addBevelBox(s * 3.0, -2.93, -7.8 + f * 6.3, 0.05, 0.36, 0.05, mul(C.wood, 1.2), W, 0.006); }
}
function shoring(b) { // steel props and timber beams under the roof
  for (let i = 0; i < 4; i++) { const z = -4.75 - i * 0.82; b.addBevelBox(0, -0.24, z, 4.5, 0.14, 0.09, mul(C.woodLight, 0.8 + rnd(i) * 0.3), W, 0.01); for (const x of [-1.8, -0.6, 0.6, 1.8]) { b.addCylinder(x, -2.0, z, 0.036, 1.5, 'y', mul(YELLOW, 0.8), PAINT_M, 8); b.addCylinder(x, -0.8, z, 0.026, 1.0, 'y', STEEL, STEEL_M, 8); b.addCylinder(x, -1.27, z, 0.055, 0.06, 'y', STEEL, STEEL_M, 8); b.addBevelBox(x, -2.735, z, 0.16, 0.02, 0.16, STEEL, STEEL_M, 0.004); b.addBevelBox(x, -0.32, z, 0.13, 0.02, 0.13, STEEL, STEEL_M, 0.004); } }
  b.addBevelBox(0, -0.145, -6.0, 4.7, 0.05, 3.1, PLY, [0.8, 0, 0, 'kayu'], 0.01);
}
function roofMat(b) { for (let i = 0; i <= 26; i++) b.addCylinder(-2.6 + i * 0.2, 0.10, -6.2, 0.011, 3.5, 'z', mul(RUST, 0.8 + rnd(i) * 0.5), STEEL_M, 5); for (let i = 0; i <= 16; i++) b.addCylinder(0, 0.124, -7.85 + i * 0.21, 0.011, 5.4, 'x', mul(RUST, 0.8 + rnd(i, 2) * 0.5), STEEL_M, 5); for (let i = 0; i < 24; i++) { const s = i % 2 ? 1 : -1; b.addCylinder(s * 1.32 + (s * (i >> 2)) * 0.22, 0.10, -3.0, 0.011, 2.9, 'z', RUST, STEEL_M, 5); } }
function stairs(b) { // concrete stair between two walls, from the door down to the shelter
  const N = 14; for (let i = 0; i < N; i++) { const y = G - 0.05 - ((i + 1) * (G - 0.05 - SLAB)) / N; b.addBevelBox(0, (y + SLAB) / 2 - 0.02, -1.95 - i * 0.2, 1.7, y - SLAB + 0.04, 0.21, mul(BETON, 0.9 + rnd(i) * 0.2), BETON_M, 0.012); }
  for (const s of [-1, 1]) { b.addBevelBox(s * 1.0, -1.45, -3.2, 0.3, 2.62, 3.1, mul(BETON, 0.95), BETON_M, 0.015); for (let i = 0; i < 3; i++) b.addBox(s * 1.0, -1.45, -2.1 - i * 1.0, 0.31, 2.6, 0.012, mul(BETON, 0.7), BETON_M); strut(b, [s * 0.78, 0.55, -1.9], [s * 0.78, -1.95, -4.6], 0.024, mul(YELLOW, 0.8), PAINT_M); }
}
/** Entrance: portal for the blast door, sloping roof that disappears into the hill, splayed wing walls */
function headHouse(b) {
  const x1 = 1.62, zf = -1.2, zb = -4.6, h0 = 3.05, h1 = 0.95, box = (x, y, z, w, h, d, k = 1, bv = 0.03) => b.addBevelBox(x, y, z, w, h, d, mul(BETON, k), BETON_M, bv);
  for (const s of [-1, 1]) box(s * 1.42, G + 1.45, zf - 0.28, 0.46, 2.94, 0.62, 1.02); // cheeks
  box(0, G + 2.98, zf - 0.26, 3.5, 0.44, 0.86, 1.05); box(0, G + 3.23, zf - 0.22, 3.66, 0.09, 1.0, 0.85, 0.02); // lintel and drip edge
  for (const s of [-1, 1]) { // side walls follow the stair
    const P = (z, y, x) => [x * s, y, z], xo = x1, xi = x1 - 0.28, o = [0, 1, -3];
    const A = P(zf - 0.5, -0.4, xo), B = P(zb, -0.4, xo), Cc = P(zb, G + h1, xo), Dd = P(zf - 0.5, G + h0, xo);
    b.addTri(A, B, Cc, mul(BETON, 0.92), BETON_M, o); b.addTri(A, Cc, Dd, mul(BETON, 0.92), BETON_M, o);
    b.addTri(P(zf - 0.5, -0.4, xi), P(zb, -0.4, xi), P(zb, G + h1, xi), mul(BETON, 0.5), BETON_M, [s * 9, 1, -3]); b.addTri(P(zf - 0.5, -0.4, xi), P(zb, G + h1, xi), P(zf - 0.5, G + h0, xi), mul(BETON, 0.5), BETON_M, [s * 9, 1, -3]);
  }
  { const len = Math.hypot(zf - 0.5 - zb, h0 - h1); b.at([0, G + (h0 + h1) / 2 + 0.02, (zf - 0.5 + zb) / 2], { rx: -Math.atan2(h0 - h1, zf - 0.5 - zb) }, () => { b.addBevelBox(0, 0, 0, x1 * 2 + 0.16, 0.24, len + 0.1, BETON, BETON_M, 0.03); for (let i = 1; i < 4; i++) b.addBox(0, 0.122, -len / 2 + (len * i) / 4, x1 * 2 + 0.1, 0.008, 0.02, mul(BETON, 0.6), BETON_M); }); }
  for (const s of [-1, 1]) b.at([s * 1.66, G, zf + 0.02], { ry: s > 0 ? -0.62 : Math.PI + 0.62 }, () => { // wing wall, top slopes down and outward
    const L = 2.15, hA = 2.75, hB = 0.55, t = 0.16, q = (x, y, z) => [x, y, z], F = [q(-0.3, -0.5, t), q(L, -0.5, t), q(L, hB, t), q(0, hA, t), q(-0.3, hA, t)], K = F.map((v) => [v[0], v[1], -t]), c = mul(BETON, 0.97), dk = mul(BETON, 0.7), mid = [L / 2, 0.8, 0];
    b.addTri(F[0], F[1], F[2], [dk, dk, c], BETON_M, mid); b.addTri(F[0], F[2], F[3], [dk, c, c], BETON_M, mid); b.addTri(K[0], K[1], K[2], [dk, dk, c], BETON_M, mid); b.addTri(K[0], K[2], K[3], [dk, c, c], BETON_M, mid); b.addTri(F[1], K[1], K[2], c, BETON_M, mid); b.addTri(F[1], K[2], F[2], c, BETON_M, mid);
    b.addTri(F[0], F[3], F[4], [dk, c, c], BETON_M, mid); b.addTri(K[0], K[3], K[4], [dk, c, c], BETON_M, mid);
    const a = Math.atan2(hA - hB, L); b.at([L / 2, (hA + hB) / 2 + 0.03, 0], { rz: -a }, () => b.addBevelBox(0, 0, 0, Math.hypot(L, hA - hB) + 0.08, 0.09, t * 2 + 0.1, mul(BETON, 1.1), BETON_M, 0.02));
    for (const f of [0.34, 0.68]) { const h = lerp(hA, hB, f); for (const z of [t, -t]) b.addBox(L * f, h / 2 - 0.05, z, 0.022, h, 0.012, mul(BETON, 0.55), BETON_M); }
    for (let i = 0; i < 5; i++) for (const z of [t, -t]) b.addCylinder(L * (0.12 + i * 0.17), 0.55, z, 0.022, 0.012, 'z', mul(BETON, 0.45), BETON_M, 8);
  });
  for (let i = 0; i < 13; i++) b.at([-1.5 + i * 0.25, G + 2.82, zf + 0.175], { rz: 0 }, () => { const c = i % 2 ? [0.05, 0.05, 0.05] : mul(YELLOW, 1.05); b.addTri([-0.125, -0.045, 0], [0.125, -0.045, 0], [0.185, 0.045, 0], c, PAINT_M, [0, 0, -9]); b.addTri([-0.125, -0.045, 0], [0.185, 0.045, 0], [-0.065, 0.045, 0], c, PAINT_M, [0, 0, -9]); });
}
function apron(b) { for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) b.addBevelBox(-1.1 + i * 1.1, G + 0.01, -0.86 + j * 0.76, 1.085, 0.17, 0.745, mul(BETON, 0.88 + rnd(i, j) * 0.2), BETON_M, 0.015); b.addBox(0, G + 0.02, -1.12, 2.4, 0.1, 0.1, mul(STEEL, 0.5), STEEL_M); for (let i = 0; i < 22; i++) b.addBox(-1.1 + i * 0.105, G + 0.073, -1.12, 0.05, 0.012, 0.09, mul(STEEL, 0.9), STEEL_M); }

// ---------------------------------------------------------------- PERLENGKAPAN PROYEK
function barrier(b, w = 1.5) { // striped A-frame barrier with a warning lamp
  for (const y of [0.88, 0.52]) { b.addBevelBox(0, y, 0, w, 0.2, 0.03, mul(C.white, 0.9), PAINT_M, 0.006); const n = Math.round(w / 0.25); for (let i = 0; i < n; i++) for (const z of [0.0165, -0.0165]) { const x = -w / 2 + (w * (i + 0.18)) / n, k = w / n * 0.46; for (const T of [[[0, -0.095], [k, -0.095], [k * 1.5, 0.095]], [[0, -0.095], [k * 1.5, 0.095], [k * 0.5, 0.095]]]) b.addTri(...T.map(([a, c]) => [x + a, y + c, z]), mul(WARM, 0.8).map((v, j) => v * [0.95, 0.42, 0.2][j]), PAINT_M, [x, y, 0]); } }
  for (const s of [-1, 1]) for (const f of [-1, 1]) strut(b, [s * w * 0.42, 1.02, 0], [s * w * 0.42, 0, f * 0.3], 0.018, STEEL, STEEL_M, 6);
  for (const s of [-1, 1]) { b.addCylinder(s * w * 0.42, 1.06, 0, 0.05, 0.05, 'y', mul(YELLOW, 0.6), PAINT_M, 10); b.addSphere(s * w * 0.42, 1.13, 0, 0.055, 0.065, 0.055, [1.0, 0.48, 0.08], [0.2, 0, 0.75], 10, 8); }
}
const cone = (b, x, z, s = 1) => { b.addBevelBox(x, G + 0.03, z, 0.36 * s, 0.045, 0.36 * s, [0.05, 0.05, 0.055], [0.9, 0, 0], 0.01); b.addLathe(x, z, [[0.135, 0.05, [0.72, 0.20, 0.04]], [0.10, 0.26, [0.72, 0.20, 0.04]], [0.10, 0.26, C.white], [0.07, 0.42, C.white], [0.07, 0.42, [0.72, 0.20, 0.04]], [0.028, 0.66, [0.72, 0.20, 0.04]], [0, 0.67, [0.6, 0.16, 0.03]]].map(([r, y, c]) => [r * s, G + y * s, c]), 16, [0.6, 0, 0]); };
function workLight(b) { // tripod mast with two flood lights, looks toward +z and down
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; strut(b, [Math.cos(a) * 0.07, 1.25, Math.sin(a) * 0.07], [Math.cos(a) * 0.62, 0.02, Math.sin(a) * 0.62], 0.02, mul(YELLOW, 0.9), PAINT_M); strut(b, [0, 0.5, 0], [Math.cos(a) * 0.38, 0.52, Math.sin(a) * 0.38], 0.011, STEEL, STEEL_M, 6); b.addCylinder(Math.cos(a) * 0.62, 0.02, Math.sin(a) * 0.62, 0.045, 0.04, 'y', C.rubber, [0.9, 0, 0], 8); }
  b.addCylinder(0, 1.2, 0, 0.032, 1.9, 'y', mul(YELLOW, 0.8), PAINT_M, 10); b.addCylinder(0, 2.4, 0, 0.022, 1.5, 'y', STEEL, STEEL_M, 8); b.addCylinder(0, 2.08, 0, 0.045, 0.08, 'y', STEEL, STEEL_M, 8); b.addBevelBox(0, 3.14, 0, 1.0, 0.045, 0.045, STEEL, STEEL_M, 0.008);
  for (const s of [-1, 1]) b.at([s * 0.29, 3.28, 0.03], { rx: 0.5 }, () => { b.addBevelBox(0, 0, 0, 0.46, 0.32, 0.12, mul(YELLOW, 0.9), PAINT_M, 0.025); b.addBox(0, 0, 0.062, 0.38, 0.24, 0.012, [1, 0.88, 0.62], [0.2, 0, 1.9]); for (let i = -2; i <= 2; i++) b.addBox(i * 0.09, 0, 0.075, 0.007, 0.26, 0.007, C.iron, STEEL_M); for (let i = -2; i <= 2; i++) b.addBox(i * 0.08, 0, -0.075, 0.012, 0.26, 0.04, mul(STEEL, 0.6), STEEL_M); });
  b.addTube([[0.03, 3.1, -0.03], [0.09, 2.2, -0.06], [0.05, 1.2, -0.06], [0.2, 0.15, -0.3], [0.7, 0.02, -0.5], [1.2, 0.02, -0.2]], 0.012, [0.03, 0.03, 0.03], [0.6, 0, 0, 'polos'], 6);
}
function cableReel(b, r = 0.55, col = C.woodLight) { // standing drum, axis along x
  b.at([0, r, 0], { rz: Math.PI / 2 }, () => { for (const s of [-1, 1]) { b.addLathe(0, 0, [[0.05, s * 0.34 - 0.03, mul(col, 0.7)], [r, s * 0.34 - 0.03, col], [r, s * 0.34 + 0.03, mul(col, 1.1)], [0.05, s * 0.34 + 0.03, mul(col, 0.8)]], 26, [0.8, 0, 0, 'kayu']); for (let i = 0; i < 6; i++) b.at([0, 0, 0], { ry: i * 1.047 }, () => b.addCylinder(r * 0.72, s * 0.375, 0, 0.022, 0.03, 'y', C.iron, STEEL_M, 6)); } for (let i = 0; i < 11; i++) { const y = -0.29 + i * 0.058; b.addLathe(0, 0, [[r * 0.66, y - 0.028, [0.03, 0.03, 0.035]], [r * 0.7, y, [0.07, 0.07, 0.08]], [r * 0.66, y + 0.028, [0.03, 0.03, 0.035]]], 24, [0.55, 0, 0]); } });
  b.addTube([[0.1, r * 1.68, 0.05], [0.12, r * 1.3, r * 0.75], [0.15, 0.3, r * 1.1], [0.2, 0.02, r * 1.5], [0.6, 0.02, r * 2.1], [0.3, 0.02, r * 2.6]], 0.024, [0.04, 0.04, 0.045], [0.55, 0, 0, 'polos'], 7);
}
function pallet(b, w = 1.2, d = 1.0) { for (let i = 0; i < 6; i++) b.addBevelBox(-w / 2 + (w * (i + 0.5)) / 6, 0.13, 0, w / 6 - 0.03, 0.025, d, mul(C.woodLight, 0.7 + rnd(i) * 0.4), W, 0.005); for (const z of [-0.42, 0, 0.42]) b.addBevelBox(0, 0.06, z * d, w, 0.09, 0.09, mul(C.wood, 1.2), W, 0.008); }
function cementBags(b, layers = 5, seed = 1) { pallet(b); for (let k = 0; k < layers; k++) for (let i = 0; i < 6; i++) { if (k === layers - 1 && i > 3) continue; const x = -0.39 + (i % 3) * 0.39, z = i < 3 ? -0.24 : 0.24; b.at([x + (rnd(i, k) - 0.5) * 0.04, 0.215 + k * 0.135, z], { ry: (rnd(i, k + seed) - 0.5) * 0.12 }, () => { b.addSphere(0, 0, 0, 0.215, 0.082, 0.27, mul([0.50, 0.46, 0.38], 0.85 + rnd(i, k + 5) * 0.25), [0.9, 0, 0, 'plester'], 14, 8); b.addBox(0, 0.079, 0, 0.2, 0.006, 0.18, TEAL, [0.8, 0, 0]); for (const s of [-1, 1]) b.addBevelBox(0, 0.0, s * 0.262, 0.3, 0.03, 0.03, [0.42, 0.38, 0.30], [0.9, 0, 0], 0.006); }); } }
function barBundle(b, L = 4, n = 26) { for (const x of [-L * 0.33, 0, L * 0.33]) b.addBevelBox(x, 0.05, 0, 0.1, 0.1, 0.9, C.wood, W, 0.01); for (let i = 0; i < n; i++) { const r = i % 9, k = Math.floor(i / 9); b.addCylinder((rnd(i, 3) - 0.5) * 0.3, 0.12 + k * 0.034, -0.28 + r * 0.068 + (k % 2) * 0.034, 0.016, L, 'x', mul(RUST, 0.75 + rnd(i) * 0.7), STEEL_M, 6); } for (const x of [-L * 0.3, L * 0.3]) b.addBevelBox(x, 0.16, 0, 0.03, 0.14, 0.72, STEEL, STEEL_M, 0.006); }
function pipeStack(b, L = 2.2) { const one = (y, z, i) => b.at([0, y, z], { rz: Math.PI / 2 }, () => b.addLathe(0, 0, [[0.25, -L / 2, mul(BETON, 0.5)], [0.31, -L / 2, BETON], [0.36, -L / 2 + 0.02, BETON], [0.36, -L / 2 + 0.18, BETON], [0.31, -L / 2 + 0.22, mul(BETON, 0.9 + rnd(i) * 0.2)], [0.31, L / 2, BETON], [0.25, L / 2, mul(BETON, 0.6)], [0.25, -L / 2, mul(BETON, 0.3)]], 26, BETON_M)); [-0.74, 0, 0.74].forEach((z, i) => one(0.36, z, i)); [-0.37, 0.37].forEach((z, i) => one(0.96, z, i + 4)); for (const z of [-1.16, 1.16]) for (const x of [-0.7, 0.7]) b.addBevelBox(x, 0.09, z, 0.16, 0.18, 0.12, C.wood, W, 0.01); }
function plankStack(b, L = 2.6, n = 7, seed = 2) { for (const x of [-L * 0.35, L * 0.35]) b.addBevelBox(x, 0.05, 0, 0.09, 0.09, 1.0, C.wood, W, 0.01); for (let k = 0; k < n; k++) for (let i = 0; i < 4; i++) b.at([(rnd(i, k + seed) - 0.5) * 0.16, 0.12 + k * 0.052, -0.36 + i * 0.24], { ry: (rnd(i, k) - 0.5) * 0.03 }, () => b.addBevelBox(0, 0, 0, L, 0.045, 0.22, mul(C.woodLight, 0.65 + rnd(i, k + 4) * 0.6), W, 0.006)); }
function container(b, L = 5.2, col = TEAL) { // site office: corrugated steel, door, lit window, AC unit
  const H = 2.45, d = 2.3; b.addBox(0, H / 2 + 0.12, 0, L - 0.1, H - 0.1, d - 0.12, mul(col, 0.8), PAINT_M);
  const nx = Math.round(L / 0.2); for (let i = 0; i < nx; i++) for (const s of [-1, 1]) b.addBevelBox(-L / 2 + 0.16 + (i * (L - 0.32)) / (nx - 1), H / 2 + 0.12, s * (d / 2 - 0.045), 0.10, H - 0.3, 0.05, mul(col, 0.92 + rnd(i, s + 2) * 0.16), PAINT_M, 0.02);
  for (let i = 0; i < 11; i++) for (const s of [-1, 1]) b.addBevelBox(s * (L / 2 - 0.045), H / 2 + 0.12, -d / 2 + 0.16 + i * 0.198, 0.05, H - 0.3, 0.1, mul(col, 0.95), PAINT_M, 0.02);
  for (const y of [0.13, H + 0.1]) { for (const s of [-1, 1]) { b.addBevelBox(0, y, s * (d / 2 - 0.02), L, 0.14, 0.09, mul(col, 0.65), PAINT_M, 0.015); b.addBevelBox(s * (L / 2 - 0.02), y, 0, 0.09, 0.14, d, mul(col, 0.65), PAINT_M, 0.015); } } for (const x of [-1, 1]) for (const z of [-1, 1]) b.addBevelBox(x * (L / 2 - 0.03), H / 2 + 0.12, z * (d / 2 - 0.03), 0.12, H, 0.12, mul(col, 0.65), PAINT_M, 0.015);
  b.addBevelBox(0, H + 0.19, 0, L - 0.05, 0.04, d - 0.05, mul(col, 0.75), PAINT_M, 0.01);
  b.addBevelBox(L * 0.24, 1.18, d / 2 + 0.01, 0.98, 2.06, 0.06, mul(C.white, 0.8), PAINT_M, 0.015); b.addBox(L * 0.24, 1.62, d / 2 + 0.045, 0.5, 0.55, 0.01, C.glass, [0.2, 0, 0.7]); b.addCylinder(L * 0.24 - 0.38, 1.12, d / 2 + 0.07, 0.025, 0.12, 'x', C.iron, STEEL_M, 8); b.addBevelBox(L * 0.24, 0.07, d / 2 + 0.35, 1.1, 0.14, 0.6, mul(C.wood, 1.2), W, 0.015);
  b.addBevelBox(-L * 0.2, 1.62, d / 2 + 0.01, 1.6, 1.0, 0.07, mul(C.white, 0.75), PAINT_M, 0.015); b.addBox(-L * 0.2, 1.62, d / 2 + 0.05, 1.44, 0.84, 0.01, C.glass, [0.15, 0, 0.75]); for (const x of [-0.36, 0, 0.36]) b.addBox(-L * 0.2 + x, 1.62, d / 2 + 0.06, 0.03, 0.84, 0.015, mul(C.white, 0.7), PAINT_M); b.addBox(-L * 0.2, 1.7, d / 2 + 0.058, 1.44, 0.03, 0.015, mul(C.white, 0.7), PAINT_M);
  b.addBevelBox(-L * 0.42, 2.0, d / 2 + 0.2, 0.62, 0.42, 0.32, mul(C.white, 0.85), PAINT_M, 0.03); for (let i = 0; i < 6; i++) b.addBox(-L * 0.42, 1.86 + i * 0.055, d / 2 + 0.365, 0.5, 0.018, 0.01, [0.2, 0.2, 0.2], PAINT_M);
}
function fenceRun(b, L, seed = 1) { // steel mesh panels on concrete feet with a green shade cloth on some panels
  const n = Math.round(L / 2.4), w = L / n;
  for (let i = 0; i < n; i++) b.at([-L / 2 + w * (i + 0.5), 0, 0], { ry: (rnd(i, seed) - 0.5) * 0.05, rz: (rnd(i, seed + 1) - 0.5) * 0.02 }, () => {
    for (const s of [-1, 1]) b.addCylinder((s * (w - 0.06)) / 2, 1.0, 0, 0.022, 2.0, 'y', mul(STEEL, 1.4), STEEL_M, 6); for (const y of [0.18, 1.96]) b.addCylinder(0, y, 0, 0.018, w - 0.06, 'x', mul(STEEL, 1.4), STEEL_M, 6);
    if (rnd(i, seed + 2) > 0.45) b.addBox(0, 1.05, -0.012, w - 0.1, 1.65, 0.008, mul([0.10, 0.23, 0.16], 0.8 + rnd(i, seed + 3) * 0.4), [0.95, 0, 0, 'plester']); else { for (let k = 1; k < 12; k++) b.addBox(-w / 2 + (w * k) / 12, 1.06, 0, 0.007, 1.8, 0.007, mul(STEEL, 1.3), STEEL_M); for (let k = 1; k < 8; k++) b.addBox(0, 0.18 + k * 0.22, 0, w - 0.08, 0.007, 0.007, mul(STEEL, 1.3), STEEL_M); }
    b.addBevelBox(w / 2, 0.07, 0, 0.26, 0.14, 0.62, mul(BETON, 0.85), BETON_M, 0.03);
  });
}
function siteSign(b) { for (const s of [-1, 1]) b.addBevelBox(s * 0.85, 0.95, -0.04, 0.09, 1.9, 0.09, C.wood, W, 0.01); b.addBevelBox(0, 1.45, 0.02, 2.0, 1.2, 0.05, mul(C.white, 0.85), PAINT_M, 0.012); b.addBox(0, 1.93, 0.048, 1.96, 0.2, 0.006, YELLOW, PAINT_M); for (let i = 0; i < 3; i++) b.addBox(-0.3, 1.68 - i * 0.12, 0.048, [1.2, 0.95, 1.1][i], 0.05, 0.006, [0.12, 0.14, 0.17], PAINT_M); b.addTri([-0.82, 1.0, 0.05], [-0.42, 1.0, 0.05], [-0.62, 1.32, 0.05], YELLOW, PAINT_M, [0, 1, -5]); b.addBox(-0.62, 1.13, 0.054, 0.035, 0.14, 0.006, [0.04, 0.04, 0.04], PAINT_M); b.addBox(-0.62, 1.03, 0.054, 0.035, 0.03, 0.006, [0.04, 0.04, 0.04], PAINT_M); b.addBox(0.4, 1.14, 0.05, 0.9, 0.34, 0.006, TEAL, PAINT_M); for (let i = 0; i < 2; i++) b.addBox(0.4, 1.2 - i * 0.12, 0.055, 0.7 - i * 0.2, 0.04, 0.006, mul(C.white, 0.9), PAINT_M); }

function surveySet(b) { // stage 0: stakes, string lines, lime marks, ribbons, theodolite
  const S = [[-3.2, -0.8], [0, -0.8], [3.2, -0.8], [3.2, -4.6], [3.2, -8.4], [0, -8.4], [-3.2, -8.4], [-3.2, -4.6]], CORE = [[-1.6, -1.2], [1.6, -1.2], [1.6, -4.6], [-1.6, -4.6]];
  const line = (a, c) => { const L = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.ceil(L / 0.5), ry = Math.atan2(-(c[1] - a[1]), c[0] - a[0]); for (let i = 0; i < n; i++) { const f = (i + 0.5) / n; b.at([lerp(a[0], c[0], f), G + 0.018, lerp(a[1], c[1], f)], { ry }, () => b.addBox((rnd(i, 4) - 0.5) * 0.05, 0, (rnd(i, 3) - 0.5) * 0.03, (L / n) * (0.8 + rnd(i, 6) * 0.25), 0.012, 0.075 + rnd(i, 5) * 0.03, mul(C.white, 0.95), [0.95, 0, 0, 'plester'])); } };
  S.forEach((p, i) => {
    const q = S[(i + 1) % 8]; line(p, q);
    b.at([p[0], 0, p[1]], { ry: rnd(i) * 0.6, rz: (rnd(i, 2) - 0.5) * 0.08 }, () => { b.addBevelBox(0, G + 0.36, 0, 0.06, 0.8, 0.06, mul(C.woodLight, 1.25), W, 0.008); b.addBevelBox(0, G + 0.72, 0, 0.066, 0.12, 0.066, [0.74, 0.24, 0.05], PAINT_M, 0.008); });
    b.addTube([0, 1, 2, 3, 4].map((k) => [lerp(p[0], q[0], k / 4), G + 0.6 - Math.sin((k / 4) * Math.PI) * 0.035, lerp(p[1], q[1], k / 4)]), 0.009, [0.80, 0.62, 0.20], [0.7, 0, 0, 'polos'], 5);
    for (const f of [0.33, 0.67]) { const x = lerp(p[0], q[0], f), z = lerp(p[1], q[1], f), a = rnd(i, f * 9) * 6; b.addRibbon([[x, G + 0.57, z], [x + 0.09 * Math.cos(a), G + 0.46, z + 0.09 * Math.sin(a)], [x + 0.2 * Math.cos(a), G + 0.38, z + 0.2 * Math.sin(a)], [x + 0.3 * Math.cos(a), G + 0.36, z + 0.3 * Math.sin(a)]], [0.07, 0.08, 0.08, 0.06], [0.80, 0.27, 0.05], { side: [0, 1, 0], flex: 0.10, phase: i + f }); }
  });
  CORE.forEach((p, i) => line(p, CORE[(i + 1) % 4]));
}
function theodolite(b) { for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.4; strut(b, [Math.cos(a) * 0.06, 1.18, Math.sin(a) * 0.06], [Math.cos(a) * 0.46, 0, Math.sin(a) * 0.46], 0.02, mul(YELLOW, 1.05), PAINT_M); strut(b, [Math.cos(a) * 0.09, 1.0, Math.sin(a) * 0.09], [Math.cos(a) * 0.28, 0.5, Math.sin(a) * 0.28], 0.028, C.woodLight, W); } b.addCylinder(0, 1.2, 0, 0.1, 0.04, 'y', STEEL, STEEL_M, 14); b.addLathe(0, 0, [[0.075, 1.22, STEEL], [0.075, 1.27, mul(YELLOW, 1)], [0.06, 1.30, mul(YELLOW, 1)], [0.0, 1.31, YELLOW]], 14, PAINT_M); for (const s of [-1, 1]) b.addBevelBox(s * 0.07, 1.37, 0, 0.035, 0.18, 0.08, mul(YELLOW, 1.05), PAINT_M, 0.01); b.addCylinder(0, 1.40, 0, 0.038, 0.24, 'z', [0.10, 0.11, 0.12], [0.4, 0.3, 0], 14); b.addCylinder(0, 1.40, -0.125, 0.045, 0.04, 'z', C.iron, STEEL_M, 14); }

// ---------------------------------------------------------------- TAHAP
const WALLS = [ // [mesh, x, z, ry, start of its turn]; the side that faces the room gets the formwork
  ['B', -1.37, -7.72, 0, 0.0], ['B', 1.37, -7.72, 0, 0.10], ['L', -2.52, -6.2, Math.PI / 2, 0.18], ['R', 2.52, -6.2, -Math.PI / 2, 0.26],
  ['R', -2.52, -3.1, Math.PI / 2, 0.36], ['L', 2.52, -3.1, -Math.PI / 2, 0.44], ['F', -1.37, -1.55, Math.PI, 0.52], ['F', 1.37, -1.55, Math.PI, 0.58]];
const TUFT = (b, place, x, y, z, i, s = 1) => place(b, 'rumput', [x, y, z], { ry: rnd(i, 1) * 6, s: s * (0.7 + rnd(i, 2) * 0.5), seed: i % 7, detail: 0.5 });
/** Which machines are there. Every flag can be set by the storyboard; between 0 and 1 the machine drives in. */
const flags = (p, s) => { const all = p.mesin ?? 1, on = (v, d) => clamp((v ?? d) * all); return { eks: on(p.eks, s > 0.02 && s < 1.6 ? 1 : 0), truk: on(p.truk, s > 0.02 && s < 1.4 ? 1 : 0), molen: on(p.molen, s >= 1.4 && s < 2.9 ? 1 : 0), crane: on(p.crane, (s >= 2.95 && s < 4.5) || p.pintu != null ? 1 : 0) }; };
const SPOT = { eks: [-5.5, -4.6], truk: [-6.8, -9.0], molen: [6.35, -5.5], crane: [5.6, -2.0] }, POUR = [1.95, -0.42, -5.5];
/** Crane pose that brings the hook to a point in the world (base x, z; turned to face the back; scale q) */
const CRANE_S = 1.35, NOP = () => {};
function craneTo(x0, [x, y, z]) {
  const base = xform([x0, G, SPOT.crane[1]], { ry: Math.PI / 2, s: CRANE_S }), h = (jib, hook, swing) => MESIN.crane.draw(NOP, {}, base, { swing, jib, hook });
  const f = h(0.5, 0, 0), k = h(0.5, 0, Math.PI), cx = (f[0] + k[0]) / 2, cz = (f[2] + k[2]) / 2, swing = Math.atan2(cx - x, cz - z), R = Math.hypot(x - cx, z - cz); // middle of the turntable
  let a = 0, c = 1; for (let i = 0; i < 14; i++) { const m = (a + c) / 2, q = h(m, 0, 0); if (Math.hypot(q[0] - cx, q[2] - cz) > R) a = m; else c = m; }
  const y0 = h(a, 0, swing)[1], y1 = h(a, 1, swing)[1]; return [base, { swing, jib: a, hook: clamp((y0 - y) / (y0 - y1)) }];
}
const LIGHTS = [[-4.7, 0.7, 2.45], [8.2, 2.3, -2.4], [-3.9, -10.3, 0.55], [4.9, -9.8, -0.75]]; // x, z, ry of the work lights

const HILLS = [[-15, -30, 13, 5.2], [-1, -39, 17, 8.4], [16, -33, 14, 6.4], [33, -30, 14, 4.6], [-34, -30, 14, 5.4]]; // x, z, radius, height
const WOODS = Array.from({ length: 30 }, (_, i) => { const [x, z, r, h] = HILLS[i % 3 === 2 ? 2 : i % 3], a = 0.35 + rnd(i, 131) * 2.4, u = 0.12 + rnd(i, 132) * 0.62; return [x + Math.cos(a) * r * u, G + h * (Math.cos(u * Math.PI) * 0.5 + 0.5) - 0.25, z + Math.sin(a) * r * 0.6 * u, 0.8 + rnd(i, 133) * 0.7, i]; }).concat([[-17, G, -3.5, 1.5, 33], [-15.6, G, -13, 1.3, 36], [-20, G, -9, 1.7, 39], [-16.5, G, -16, 1.6, 34], [17.5, G, -13, 1.4, 42], [18.5, G, -3, 1.6, 45]]);

export default {
  id: 'bunker_proyek',
  title: 'Proyek Bunker',
  desc: 'proyek bunker nuklir di tepi bukit hijau: patok ukur, lubang galian berlapis tanah, besi, dinding, atap, pintu baja, sampai tertutup rumput; alat berat bekerja',
  safeZone: { xMin: -3, xMax: 3, zMin: 1.9, zMax: 4.2 },
  lamps: LIGHTS.map(([x, z]) => [x, 3.3, z, 3]),
  getLamps(t, p) { // work lights during construction, later only the lamp above the door
    const s = p.tahap ?? 1; if (s >= 4.7) return [[0, 2.55, -0.55, 2.2], [0, 0.9, 1.2, 0.8]];
    return LIGHTS.map(([x, z, ry]) => [x + Math.sin(ry) * 0.5, 3.1, z + Math.cos(ry) * 0.5, z > 0 ? (x > 0 ? 9 : 5) : 12]);
  },
  sceneProps: ['tahap', 'cor', 'gali', 'fase', 'mesin', 'eks', 'truk', 'molen', 'crane', 'debu', 'rain', 'pintu'],

  build(b, place) {
    const near = (x, z) => Math.abs(x) < 8 && z > -17.6 && z < 8;
    field(b, -8, 8, -17.6, 8, 0.4, () => G, meadow, GRASS_M, insideOut);
    field(b, -40, 40, -49.6, 14.4, 1.6, (x, z) => (near(x, z) || (Math.abs(x) < 9.7 && z > -19.3 && z < 9.7) ? G : G + clamp((-19 - z) / 30) * 1.2), meadow, GRASS_M, near);
    pitWalls(b);
    // green hills and woods behind the site
    HILLS.forEach(([x, z, r, h], i) => place(b, 'bukit', [x, z], { r, h, seed: i + 2, col: [[0.11, 0.25, 0.10], [0.09, 0.21, 0.12], [0.10, 0.23, 0.10], [0.11, 0.24, 0.10], [0.10, 0.22, 0.11]][i] }));
    [[-7.6, -19.6, 1.5, 'rimbun'], [-11.4, -17.6, 1.7, 'pinus'], [-4.2, -21.2, 1.35, 'rimbun'], [0.2, -21.6, 1.5, 'pinus'], [5.0, -21.4, 1.4, 'rimbun'], [8.6, -19.6, 1.7, 'pinus'], [12.6, -17.2, 1.5, 'rimbun'], [-13.4, -9.5, 1.5, 'rimbun'], [14.2, -8.0, 1.6, 'rimbun']].forEach(([x, z, s, style], i) => place(b, 'pohon', [x, z], { s, style, seed: i + 1, ry: i, detail: 0.35 }));
    for (let i = 0; i < 12; i++) place(b, 'semak', [(rnd(i, 61) - 0.5) * 24, -18.4 - rnd(i, 62) * 1.6], { ry: i, s: 1 + rnd(i, 63) * 0.7, seed: i % 5 });
    for (let i = 0; i < 34; i++) { const s = i % 2 ? 1 : -1, x = s * (4.4 + rnd(i, 64) * 6.5), z = 2.2 + rnd(i, 65) * 3.4; TUFT(b, place, x, G, z, i, 1.1); }
    // foreground: grass and flowers at the sides only
    for (let i = 0; i < 22; i++) { const s = i % 2 ? 1 : -1; place(b, i % 5 === 4 ? 'bunga' : 'rumput', [s * (1.5 + rnd(i, 66) * 2.2), 4.6 + rnd(i, 67) * 2.4], { ry: i, s: 0.55 + rnd(i, 68) * 0.4, seed: i % 6 }); }
    for (let i = 0; i < 46; i++) { const x = (rnd(i, 58) - 0.5) * 11, z = 2.5 + rnd(i, 59) * 6; if (Math.abs(x) > 0.9 || z > 5) place(b, 'rumput', [x, z], { ry: i, s: 0.3 + rnd(i, 60) * 0.3, seed: i % 5, detail: 0.45, col: mul([0.20, 0.44, 0.10], 0.75) }); }
    place(b, 'batu', [-3.1, 4.9], { s: 0.5 }); place(b, 'batu', [3.4, 5.2], { s: 0.55, ry: 2, seed: 4 });
  },

  meshes: {
    ...Object.assign({}, ...Object.values(MESIN).map((m) => m.meshes)),
    ...Object.fromEntries(Array.from({ length: DIGS + 1 }, (_, i) => [`dig${i}`, (b) => digState(b, i)])),
    ...Object.fromEntries(Array.from({ length: RIMS }, (_, k) => [[`rim${k}`, (b) => rim(b, k)], [`rimGrass${k}`, (b) => rimGrass(b, k)]]).flat()),
    mud: mudSkin, survey: surveySet, teodolit: theodolite,
    cover: (b, place) => { for (let i = 0; i < 46; i++) TUFT(b, place, -3.6 + rnd(i, 72) * 7.2, G, -8.8 + rnd(i, 73) * 8.6, i, 1.0); for (let i = 0; i < 7; i++) place(b, 'bunga', [-3.4 + rnd(i, 74) * 6.8, -7.5 + rnd(i, 75) * 7], { s: 0.6, seed: i, detail: 0.5 }); },
    heapA: (b) => spoilHeap(b, 2.7, 1.9, 3), heapB: (b) => spoilHeap(b, 2.1, 1.35, 8),
    bench: (b) => field(b, -4.0, -1.2, -6.6, -2.6, 0.2, benchH, (x, z, y) => mul(mix(CLAY, ROCK, noise(x * 1.5, z * 1.5, 20) * 0.7), 0.6 + noise(x * 4, z * 4, 21) * 0.5), SOIL_M),
    puddle: (b) => { const n = 44, P = (i) => { const a = (i / n) * 6.283, r = 0.5 + 0.10 * Math.sin(a * 2 + 1) + 0.07 * Math.sin(a * 3) + 0.035 * Math.sin(a * 5 + 2); return [Math.cos(a) * r * 1.5, 0, Math.sin(a) * r * 0.8]; }; for (let i = 0; i < n; i++) b.addTri([0, 0, 0], P(i), P(i + 1), [0.16, 0.12, 0.08], [0.05, 0.5, 0], [0, -9, 0]); },
    // structure
    gravel: (b) => { field(b, -3.5, 3.5, -8.7, -0.5, 0.25, (x, z) => noise(x * 5, z * 5, 82) * 0.05, (x, z) => mul(ROCK, 0.9 + noise(x * 6, z * 6, 83) * 0.7), [0.95, 0, 0, 'batu']); for (let i = 0; i < 130; i++) { const r = 0.025 + rnd(i, 84) * 0.04; b.addRock(-3.2 + rnd(i, 85) * 6.4, 0.04, -8.4 + rnd(i, 86) * 7.5, r * 1.3, r, r, mul(ROCK, 1 + rnd(i, 87) * 0.6), i, 5, 4); } },
    floorMat, shoring, roofMat, stairs,
    slab: (b) => { field(b, -2.9, 2.9, -3.3, 3.3, 0.24, (x, z) => (noise(x * 2.6, z * 2.6, 88) - 0.5) * 0.022, (x, z) => mul(BETON, 0.82 + noise(x * 1.1, z * 1.1, 89) * 0.3), [0.72, 0, 0, 'beton']); b.addBox(0, -0.16, 0, 5.78, 0.28, 6.58, mul(BETON, 0.8), BETON_M); },
    rebarL: (b, place) => place(b, 'besi_beton', [0, 0, 0], { w: 3.0, h: 2.72, d: 0.26, seed: 2 }), rebarB: (b, place) => place(b, 'besi_beton', [0, 0, 0], { w: 2.6, h: 2.72, d: 0.26, seed: 5 }),
    wallL: (b, place) => place(b, 'dinding_beton', [0, 0, 0], { w: 3.1, h: 2.65, d: 0.42, seed: 1 }), wallR: (b, place) => place(b, 'dinding_beton', [0, 0, 0], { w: 3.1, h: 2.65, d: 0.42, seed: 4 }), wallB: (b, place) => place(b, 'dinding_beton', [0, 0, 0], { w: 2.74, h: 2.65, d: 0.42, seed: 7 }), wallF: (b, place) => place(b, 'dinding_beton', [0, 0, 0], { w: 2.74, h: 2.65, d: 0.42, seed: 9 }),
    formL: (b) => formwork(b, 2.9, 2.6, 1), formB: (b) => formwork(b, 2.45, 2.6, 5),
    roofBack: (b) => { b.addBevelBox(0, 0, 1.78, 5.66, 0.36, 3.56, BETON, BETON_M, 0.025); for (let i = 1; i < 3; i++) b.addBox(0, 0.181, i * 1.18, 5.6, 0.006, 0.02, mul(BETON, 0.6), BETON_M); for (const x of [-0.95, 0.95]) b.addBox(x, 0.181, 1.78, 0.02, 0.006, 3.5, mul(BETON, 0.65), BETON_M); for (const x of [-2.2, 2.2]) for (const z of [0.5, 2.9]) b.addTube([[x - 0.07, 0.17, z], [x - 0.06, 0.28, z], [x + 0.06, 0.28, z], [x + 0.07, 0.17, z]], 0.012, RUST, [0.6, 0.4, 0, 'logam'], 6); },
    roofSide: (b) => { for (const s of [-1, 1]) b.addBevelBox(s * 2.0, 0, 1.55, 1.66, 0.36, 3.1, mul(BETON, 0.97), BETON_M, 0.025); },
    head: headHouse, apron, vent: (b, place) => place(b, 'pipa_udara', [0, 0, 0], { h: 2.5, col: mul(TEAL, 1.5) }), door: (b, place) => place(b, 'pintu_baja', [0, 0, 0], {}), lampu: (b, place) => place(b, 'lampu_bunker', [0, 0, 0], { glow: 1.6 }),
    fill: (b) => field(b, -3.95, 3.95, -15.1, 0.05, 0.3, (x, z) => (noise(x * 1.8, z * 1.8, 91) - 0.5) * 0.16 + (noise(x * 5, z * 5, 92) - 0.5) * 0.08, (x, z) => mul(mix(TOP, CLAY, noise(x * 1.1, z * 1.1, 93) * 0.9), 0.75 + noise(x * 3, z * 3, 94) * 0.5), SOIL_M, (x, z) => (Math.abs(x) < 2.4 && z > -7.7 && z < -1.7) || (z < -9.2 && x < 0)),
    moundSoil: (b) => moundShape(b, (x, z) => mul(mix(TOP, CLAY, noise(x * 1.1, z * 1.1, 95) * 0.8), 0.75 + noise(x * 3, z * 3, 96) * 0.5), (x, z) => (noise(x * 4, z * 4, 97) - 0.5) * 0.06, SOIL_M),
    moundGrass: (b) => moundShape(b, meadow, () => 0.05, [0.96, 0, 0, 'rumput']),
    flatGrass: (b) => field(b, -4.4, 4.4, -15.6, 0.4, 0.4, (x, z) => (insideOut(x, z) ? G + 0.05 : G - 0.05), meadow, GRASS_M, (x, z) => z < -9.6 && x < -0.3),
    tufts: (b, place) => { let n = 0; for (let i = 0; i < 150 && n < 74; i++) { const x = -5.6 + rnd(i, 101) * 11.2, z = -10 + rnd(i, 102) * 10, h = moundH(x, z); if (h < 0.05 && (Math.abs(x) < 3.2 || z > -0.6)) continue; if (Math.abs(x) < 1.9 && z > -4.4) continue; TUFT(b, place, x, G + h + 0.02, z, i, 1.05); n++; } },
    blooms: (b, place) => { [[-3.6, -2.4], [-4.3, -4.2], [3.4, -2.6], [4.4, -3.9], [-2.3, -4.0], [2.6, -5.4], [0.4, -5.6], [-3.4, -0.4], [3.5, -0.3]].forEach(([x, z], i) => place(b, i % 3 === 2 ? 'semak' : 'bunga', [x, G + moundH(x, z), z], { s: i % 3 === 2 ? 0.7 : 0.8, seed: i, ry: i })); },
    pine: (b, place) => place(b, 'pohon', [0, 0, 0], { style: 'pinus', detail: 0.3 }), oak: (b, place) => place(b, 'pohon', [0, 0, 0], { detail: 0.3 }),
    // site equipment
    fence: (b) => { b.at([0, G, -17.0], {}, () => fenceRun(b, 26.4, 3)); b.at([-12.2, G, -8], { ry: Math.PI / 2 }, () => fenceRun(b, 16.8, 5)); b.at([12.4, G, -8], { ry: Math.PI / 2 }, () => fenceRun(b, 16.8, 7)); b.at([8.6, G, -13.2], { ry: -0.42 }, () => container(b)); b.at([-10.0, G, -13.6], { ry: 0.5 }, () => container(b, 4.6, [0.42, 0.20, 0.07])); },
    gear: (b, place) => {
      LIGHTS.forEach(([x, z, ry]) => b.at([x, G, z], { ry }, () => workLight(b)));
      for (const [x, z, ry, w] of [[-3.15, 0.38, 0.06, 1.5], [3.3, 0.32, -0.08, 1.5], [-3.2, -9.65, 0.08, 1.4], [4.45, -7.6, 1.62, 1.4]]) b.at([x, G, z], { ry }, () => barrier(b, w));
      cone(b, -2.15, 0.5); cone(b, 2.3, 0.45); cone(b, 3.9, 2.3); cone(b, -4.6, 2.1); cone(b, 0.0, -15.8);
      b.at([-6.5, G, 1.9], { ry: 0.25 }, () => plankStack(b)); b.at([6.3, G, 3.0], { ry: -0.3 }, () => cementBags(b)); b.at([9.6, G, 3.0], { ry: 0.4 }, () => cementBags(b, 4, 3)); b.at([-5.6, G, -0.7], { ry: 0.7 }, () => cableReel(b)); b.at([7.5, G, -8.6], { ry: 0.1 }, () => pipeStack(b)); b.at([6.4, G, -10.6], { ry: 0.05 }, () => barBundle(b)); b.at([-8.7, G, 0.2], { ry: 0.12 }, () => barBundle(b, 3.6)); b.at([-2.4, G, -11.0], { ry: -0.1 }, () => plankStack(b, 2.8, 5, 6)); b.at([8.9, G, 0.9], { ry: 1.1 }, () => cableReel(b, 0.45, [0.2, 0.3, 0.33]));
      b.at([-7.9, G, 3.1], { ry: 0.45 }, () => siteSign(b)); place(b, 'generator', [-6.9, -0.9], { ry: 0.2, s: 0.8 });
      for (let i = 0; i < 3; i++) b.at([-1.2 + i * 0.27, G + 0.06, -10.0], { ry: Math.PI / 2 + (rnd(i) - 0.5) * 0.1 }, () => b.addBevelBox(0, 0, 0, 2.6, 0.05, 0.22, mul(C.woodLight, 0.8 + rnd(i, 2) * 0.4), W, 0.006));
    },
    // concrete pour
    clod: (b) => b.addRock(0, 0, 0, 1, 0.8, 0.9, [0.30, 0.17, 0.09], 5, 7, 5), bundle: (b) => barBundle(b, 3.0, 30),
    chute: (b) => { // steel gutter from the mixer to the pour, on a timber trestle; origin = mouth of the mixer's own chute
      const A = [0.12, -0.10], Z = [POUR[0] - (SPOT.molen[0] - 3), POUR[1] - (G + 0.98) + 0.05], n = 9, P = (f, j) => { const a = Math.PI * (j / 8), x = lerp(A[0], Z[0], f), y = lerp(A[1], Z[1], f); return [x, y + 0.02 - Math.sin(a) * 0.17, Math.cos(a) * 0.21]; };
      for (let i = 0; i < n; i++) for (let j = 0; j < 8; j++) { const q = [P(i / n, j), P((i + 1) / n, j), P((i + 1) / n, j + 1), P(i / n, j + 1)], c = mul(STEEL, 0.75 + rnd(i, j) * 0.35), mid = [(q[0][0] + q[2][0]) / 2, (A[1] + Z[1]) / 2 + 9, 0]; b.addTri(q[0], q[1], q[2], c, STEEL_M, mid); b.addTri(q[0], q[2], q[3], c, STEEL_M, mid); }
      for (const f of [0.02, 0.35, 0.68, 0.98]) b.addTube(Array.from({ length: 9 }, (_, j) => P(f, j)), 0.02, mul(YELLOW, 0.8), PAINT_M, 6); for (const z of [-0.21, 0.21]) strut(b, [A[0], A[1] + 0.02, z], [Z[0], Z[1] + 0.02, z], 0.018, mul(YELLOW, 0.9), PAINT_M, 6);
      for (const s of [-1, 1]) { strut(b, [0.10, -0.2, s * 0.2], [0.34, -0.96, s * 0.46], 0.035, C.woodLight, W, 6); strut(b, [0.02, -0.2, s * 0.2], [-0.12, -0.96, s * 0.46], 0.035, C.woodLight, W, 6); } strut(b, [0.05, -0.55, -0.34], [0.05, -0.55, 0.34], 0.026, C.woodLight, W, 6);
    },
    chuteWet: (b) => { const Z = [POUR[0] - (SPOT.molen[0] - 3), POUR[1] - (G + 0.98) + 0.05]; for (let i = 0; i < 12; i++) { const f = i / 12, g = (i + 1) / 12, q = (k, z) => [lerp(0.12, Z[0], k), lerp(-0.10, Z[1], k) - 0.075 + 0.02 * Math.sin(k * 21 + z * 9), z]; for (const [a, c] of [[-0.17, -0.06], [-0.06, 0.06], [0.06, 0.17]]) { const up = (v) => [v[0], v[1] + (Math.abs(v[2]) < 0.1 ? 0.03 : 0), v[2]], w = [q(f, a), q(g, a), q(g, c), q(f, c)].map(up), k = mul(BETON, 0.55 + rnd(i, a * 50) * 0.2); b.addTri(w[0], w[1], w[2], k, [0.3, 0.05, 0, 'beton'], [0, -30, 0]); b.addTri(w[0], w[2], w[3], k, [0.3, 0.05, 0, 'beton'], [0, -30, 0]); } } },
    stream: (b) => { const N = 9; for (const [o, r, k] of [[0, 0.062, 1], [0.05, 0.036, 1.12], [-0.045, 0.032, 0.85], [0.015, 0.028, 1.25]]) b.addTube(Array.from({ length: N + 1 }, (_, i) => [o * (1 - i / N * 0.4) + Math.sin(i * 1.7 + o * 40) * 0.012, -i / N, Math.cos(i * 2.1 + o * 30) * 0.014]), Array.from({ length: N + 1 }, (_, i) => r * (1.15 - 0.45 * Math.sin((i / N) * 2.6) + rnd(i, r * 90) * 0.18)), mul(BETON, 0.62 * k), [0.32, 0.05, 0, 'beton'], 10); },
    blob: (b) => b.addRock(0, 0, 0, 1, 0.8, 0.9, mul(BETON, 0.7), 4, 8, 6),
    wet: (b) => { const H = (x, z) => { const a = Math.atan2(z, x), r = Math.hypot(x, z) / (0.82 + noise(Math.cos(a) * 1.8 + 6, Math.sin(a) * 1.8 + 6, 111) * 0.36); return r > 1 ? (1 - r) * 0.7 : 0.17 * Math.cos(r * 1.57) + 0.014 * Math.sin(r * 24) * (1 - r); }; field(b, -1.2, 1.2, -1.2, 1.2, 0.1, H, (x, z) => mul(BETON, 0.55 + noise(x * 5, z * 5, 112) * 0.22), [0.30, 0.04, 0, 'beton'], (x, z) => H(x, z) < -0.14); },
  },

  animate({ draw, mesh, life, t, p, at }) {
    const s = clamp(p.tahap ?? 1, 0, 5), u = clamp(s), on = flags(p, s), dust = p.debu ?? (s > 0 && s < 1.3 ? 1 : s < 3.9 ? 0.3 : 0);
    // ---- ground and pit
    const site = seg(s, 0, 0.25) * (1 - seg(s, 4.55, 4.95));
    draw(mesh.mud, at(0, (site - 1) * 0.07, 0));
    for (let k = 0; k < RIMS; k++) { const q = u > 0 ? seg(u, RIM_AT[k] + 0.005, RIM_AT[k] + 0.06) : 0; if (q < 1) draw(mesh[`rimGrass${k}`], at(0, -0.10 * q, 0)); if (q > 0) draw(mesh[`rim${k}`], at(0, -0.14 * (1 - q) - 0.24 * seg(s, 4.25, 4.45), 0)); }
    if (u < 0.12) draw(mesh.cover, at(0, -0.5 * seg(u, 0.0, 0.12), 0));
    if (s < 4.75) { const k = Math.ceil(u * DIGS - 1e-6), f = k ? (u * DIGS) / k : 1; draw(mesh[`dig${k}`], at(0, G * (1 - f), 0, { s: [1, f, 1] })); }
    if (s < 0.3) { const k = seg(s, 0.02, 0.10); draw(mesh.survey, at(0, -0.95 * k, 0)); draw(mesh.teodolit, at(1.9, G - 1.7 * seg(s, 0.05, 0.2), 0.75, { ry: 0.3 })); }
    const heap = seg(s, 0.05, 1) * (1 - 0.95 * seg(s, 4.05, 4.8)); if (heap > 0.06) { draw(mesh.heapA, at(-3.6, G, -13.0, { s: [0.45 + 0.55 * heap, heap, 0.45 + 0.55 * heap], ry: 0.4 })); draw(mesh.heapB, at(-9.6, G, -3.4, { s: [0.45 + 0.55 * heap, heap, 0.45 + 0.55 * heap] })); }
    if (s > 0.35 && s < 1.22) draw(mesh.bench, at(0, -0.95 * seg(s, 1.02, 1.2), 0));
    if (s > 0.97 && s < 1.25) draw(mesh.puddle, at(0.6, FLOOR + 0.05 - seg(s, 1.05, 1.2) * 0.12, -4.0, { ry: 0.4 }));

    // ---- structure
    const pour = p.cor ?? 0, slab = Math.max(seg(s, 1.72, 1.98), pour), rise = (k, h) => (k - 1) * h;
    if (s > 1.01 && s < 4.4) draw(mesh.gravel, at(0, FLOOR - 0.12 + 0.29 * seg(s, 1.0, 1.2), 0));
    if (s > 1.2 && s < 2.4) draw(mesh.floorMat, at(0, rise(seg(s, 1.2, 1.42), 0.45), 0));
    if (slab > 0.002 && s > 1.3) { const yR = lerp(-3.06, SLAB, clamp(slab * 1.5)), yL = lerp(-3.62, SLAB, slab), wet = pour > 0 && s < 2 ? 1 : 1 - seg(s, 1.98, 2.3); draw(mesh.slab, at(0, (yR + yL) / 2, -4.65, { rz: Math.atan((yR - yL) / 5.8) }), wet > 0.02 ? { tint: [0.20, 0.20, 0.195, 0.75 * wet] } : {}); }
    const topY = (k) => SLAB + rise(k, 2.95);
    WALLS.forEach(([id, x, z, ry, st]) => {
      const bar = seg(s, 1.38 + st * 0.5, 1.60 + st * 0.5), form = seg(s, 2.02 + st * 0.7, 2.18 + st * 0.7) * (1 - seg(s, 3.05 + st * 0.35, 3.25 + st * 0.35)), wall = seg(s, 2.14 + st * 0.8, 2.48 + st * 0.8), long = id === 'L' || id === 'R';
      if (bar > 0.01 && wall < 1) draw(mesh[long ? 'rebarL' : 'rebarB'], at(x, topY(bar) - 0.02, z, { ry }));
      if (wall > 0.01) draw(mesh[`wall${id}`], at(x, topY(wall), z, { ry }));
      if (form > 0.01 && id !== 'F') draw(mesh[long ? 'formL' : 'formB'], at(x + Math.sin(ry) * 0.22, topY(form) + 0.02, z + Math.cos(ry) * 0.22, { ry }));
    });
    if (s > 2.5 && s < 5) draw(mesh.stairs, at(0, rise(seg(s, 2.55, 2.95), 3.0), 0));
    if (s > 3.05 && s < 4.3) draw(mesh.shoring, at(0, rise(seg(s, 3.05, 3.3), 3.0), 0));
    if (s > 3.2 && s < 4) draw(mesh.roofMat, at(0, rise(seg(s, 3.22, 3.42), 0.5), 0));
    const rb = seg(s, 3.35, 3.72), rs = seg(s, 3.62, 3.85);
    if (rb > 0.01) draw(mesh.roofBack, at(0, ROOF - 0.18, -8.0, { s: [1, 1, rb] })); if (rs > 0.01) draw(mesh.roofSide, at(0, ROOF - 0.18, -4.45, { s: [1, 1, rs] }));
    if (s > 3.6) { const k = seg(s, 3.6, 3.9); draw(mesh.head, at(0, rise(k, 3.4), 0)); [[-1.95, -5.9, 0.4, 1], [2.0, -6.7, -0.5, 1.1], [1.9, -4.7, -0.2, 0.85]].forEach(([x, z, ry, q], i) => draw(mesh.vent, at(x, ROOF - 0.05 + rise(seg(s, 3.68 + i * 0.06, 3.86 + i * 0.06), 2.8), z, { ry, s: [q, 1, q] }))); if (k > 0.99) draw(mesh.lampu, at(0, G + 2.95, -0.99)); }
    if (s > 4.2) draw(mesh.apron, at(0, rise(seg(s, 4.25, 4.45), 0.25), 0));
    // ---- earth comes back
    if (s > 4.0) draw(mesh.fill, at(0, lerp(FLOOR - 0.2, G - 0.14, seg(s, 4.02, 4.42)), 0));
    const m = seg(s, 4.32, 4.72); if (m > 0.01) draw(mesh.moundSoil, at(0, G * (1 - m), 0, { s: [1, m, 1] }));
    const g = seg(s, 4.68, 4.92); if (g > 0.01) { draw(mesh.moundGrass, at(0, -0.14 * (1 - g), 0)); draw(mesh.flatGrass, at(0, -0.14 * (1 - g), 0)); }
    const tf = seg(s, 4.78, 5); if (tf > 0.02) { draw(mesh.tufts, at(0, -0.4 * (1 - tf), 0)); draw(mesh.blooms, at(0, -0.6 * (1 - tf), 0)); }

    // ---- site equipment
    const gear = seg(s, 0.02, 0.18) * (1 - seg(s, 4.5, 4.8)); if (gear > 0.01) { draw(mesh.gear, at(0, rise(gear, 3.6), 0)); if (gear > 0.98) for (const [x, z, ry] of LIGHTS) for (const o of [-0.29, 0.29]) life.halo(draw, x + Math.cos(ry) * o + Math.sin(ry) * 0.1, G + 3.28, z - Math.sin(ry) * o + Math.cos(ry) * 0.1, 0.34, 0.35, [1, 0.80, 0.50]); }
    const fence = 1 - seg(s, 4.55, 4.85); if (fence > 0.01) draw(mesh.fence, at(0, rise(fence, 3.2), 0));

    // ---- machines
    const drive = (k, dx) => (1 - k) * dx;
    if (on.eks > 0.01) {
      const base = at(SPOT.eks[0] - drive(on.eks, 9), G, SPOT.eks[1]), speed = p.gali ?? (s < 1.3 ? 1 : 0), cyc = p.fase ?? (speed > 0.001 ? (t * speed) / 10 + 0.1 : 0.47), c = cyc - Math.floor(cyc), pose = ekskavatorSiklus(c, { swingDump: 1.62 });
      const deep = (o) => { const e = ekskavatorUjung(base, { ...pose, boom: pose.boom + o }); return e[1] - soilY(s, e[0], e[2]) + 0.24; }; // teeth go at most 24 cm into the soil that is there now
      if (c < 0.52 || c > 0.93) { if (deep(0) < 0) { let a = 0, q = 0.7; for (let k = 0; k < 11; k++) { const m = (a + q) / 2; if (deep(m) < 0) a = m; else q = m; } pose.boom += q; } }
      const e = MESIN.ekskavator.draw(draw, mesh, base, pose);
      if (c > 0.13 && c < 0.42) for (let i = 0; i < 4; i++) life.halo(draw, e[0] + (rnd(i, 141) - 0.5) * 0.9, e[1] + 0.6 + rnd(i, 142) * 0.4, e[2] + (rnd(i, 143) - 0.3) * 0.9, 0.35 + rnd(i, 144) * 0.4, 0.045 * dust * Math.sin((Math.PI * (c - 0.13)) / 0.29), DUST);
      if (c > 0.38 && c < 0.6 || c > 0.73 && c < 0.80) { const dump = c > 0.69, n = dump ? 26 : 9, drop = dump ? 1.1 : 1.6; for (let i = 0; i < n; i++) { const f = (t * (dump ? 1.7 : 1.1) + rnd(i, 145)) % 1; draw(mesh.clod, at(e[0] + (rnd(i, 146) - 0.5) * 0.55 + (dump ? 0.05 : 0.2), e[1] + 0.05 - f * f * drop, e[2] + (rnd(i, 147) - 0.5) * 0.6 + (dump ? 0.35 : 0), { s: (0.03 + rnd(i, 148) * 0.06) * (dump ? 1.2 : 0.8), rx: t * 4 + i, ry: i })); } if (dump) for (let i = 0; i < 4; i++) life.halo(draw, e[0] + (i - 1.5) * 0.4, e[1] - 0.6, e[2] + 0.4, 0.7, 0.10 * Math.max(dust, 0.4), DUST); }
      if (on.truk > 0.01) { const k = Math.floor(cyc) % 3; MESIN.dump_truck.draw(draw, mesh, at(SPOT.truk[0] - drive(on.truk, 10), G, SPOT.truk[1], { ry: Math.PI }), { roll: drive(on.truk, 10) / RODA_R, load: 0.25 + 0.25 * (k + seg(c, 0.72, 0.80)) }); }
    } else if (on.truk > 0.01) MESIN.dump_truck.draw(draw, mesh, at(SPOT.truk[0] - drive(on.truk, 10), G, SPOT.truk[1], { ry: Math.PI }), { roll: drive(on.truk, 10) / RODA_R, load: 1 });
    if (on.molen > 0.01) {
      const base = at(SPOT.molen[0] + drive(on.molen, 10), G, SPOT.molen[1]); MESIN.truk_molen.draw(draw, mesh, base, { roll: -drive(on.molen, 10) / RODA_R, spin: t * 1.6, tuang: pour > 0.002 && pour < 0.998 ? 1 : 0 });
      if (on.molen > 0.99 && s < 2.2) { const m = molenCorong(base); draw(mesh.chute, at(m[0], m[1], m[2])); if (pour > 0.002 && pour < 0.998) draw(mesh.chuteWet, at(m[0], m[1] + Math.sin(t * 7) * 0.008, m[2])); }
    }
    let door = p.pintu == null && s > 3.95 ? [0, G + 0.02, -1.3] : null;
    if (p.pintu != null) { const q = p.pintu, a = 0.95 * (1 - seg(q, 0, 0.45)), low = seg(q, 0.40, 0.82), x0 = SPOT.crane[0], z0 = -0.30 - SPOT.crane[1]; door = [x0 + (-x0 * Math.cos(a) + z0 * Math.sin(a)), G + 0.09 + (1 - low) * 1.75, SPOT.crane[1] + (x0 * Math.sin(a) * 0.9 + z0 * Math.cos(a)) - 1.0 * seg(q, 0.86, 1)]; }
    if (door) draw(mesh.door, at(...door, p.pintu != null ? { rz: Math.sin(t * 1.3) * 0.012 * (1 - seg(p.pintu, 0.6, 0.82)), ry: Math.sin(t * 0.7) * 0.05 * (1 - seg(p.pintu, 0.5, 0.8)) } : {}));
    if (on.crane > 0.01) {
      const x0 = SPOT.crane[0] + drive(on.crane, 10), off = drive(on.crane, 10); let goal, sling = null;
      if (door && p.pintu != null) { const free = seg(p.pintu, 0.83, 0.90); goal = [door[0], door[1] + 2.72 + 0.85 + free * 0.5, door[2] + 1.0 * seg(p.pintu, 0.86, 1)]; if (free < 0.05) sling = [2.0 / CRANE_S, 0.3 / CRANE_S, 0.85 / CRANE_S]; }
      else { goal = [0.9 + Math.sin(t * 0.23) * 1.5, 3.3 + Math.sin(t * 0.31) * 0.5, -4.4 + Math.cos(t * 0.19) * 1.1]; if (s < 3.7) sling = [2.2 / CRANE_S, 0.4 / CRANE_S, 0.9 / CRANE_S]; }
      const [base, pose] = craneTo(x0, [goal[0] + off, goal[1], goal[2]]), hook = MESIN.crane.draw(draw, mesh, base, { ...pose, sling, roll: -off / RODA_R, ayun: 0 });
      if (sling && !door) draw(mesh.bundle, at(hook[0], hook[1] - 1.12, hook[2], { ry: Math.PI / 2 + pose.swing }));
    }

    // ---- concrete pour
    if (pour > 0.002 && pour < 0.998) { const C0 = POUR, y1 = lerp(-2.98, SLAB, clamp(pour * 1.5)); draw(mesh.stream, at(C0[0], C0[1], C0[2], { ry: t * 2.2, s: [1, C0[1] - y1, 1] })); draw(mesh.wet, at(C0[0] - 0.05, y1 - 0.03, C0[2], { ry: 1, s: [0.7 + pour * 0.9, 1 + 0.12 * Math.sin(t * 9), 0.7 + pour * 0.7] })); for (let i = 0; i < 9; i++) { const f = (t * 1.9 + i / 9) % 1, a = i * 2.4 + Math.floor(t * 1.9 + i / 9) * 1.3; draw(mesh.blob, at(C0[0] + Math.cos(a) * f * 0.5, y1 + 0.12 + f * 0.7 - f * f * 0.95, C0[2] + Math.sin(a) * f * 0.5, { s: 0.022, rx: t * 5 + i })); } }

    for (const [x, y, z, k, i] of WOODS) draw(mesh[i % 3 ? 'pine' : 'oak'], at(x, y, z, { s: k, ry: i }));

    // ---- life: far, middle, near
    life.clouds(draw, t, { count: 6, y: 13, z: -34, size: 1.7, spread: 60 }); life.birds(draw, t, { count: 5, y: 9.5, z: -18 });
    if (dust > 0.02) for (let i = 0; i < 12; i++) { const f = (t * (0.10 + rnd(i, 121) * 0.06) + rnd(i, 122)) % 1, x = (i % 3 ? -2.4 : 1.5) + (rnd(i, 123) - 0.5) * 5 + f * 1.4, z = -4.6 + (rnd(i, 124) - 0.5) * 6; life.halo(draw, x, G - 1.2 + f * 2.6, z, 0.7 + f * 1.3, 0.055 * dust * Math.sin(Math.PI * f), DUST); }
    life.motes(draw, t, { count: Math.round(5 + 7 * dust), color: [0.75, 0.62, 0.42], area: [-4, 4, 0.2, 1.8, -4, 3.2], size: 0.007 });
    if (s >= 4.7) life.petals(draw, t, { count: 14, color: [0.62, 0.66, 0.30], area: [-5, 5, 0.3, 4, -6, 3.5], speed: 0.3, size: 0.9 });
    if (p.rain) life.rain(draw, t, { amount: p.rain, area: [-6, 6, -2.5, 8.5, -8, 5] });
  },

  // All of them stand on the flat ground around the pit (never z < 0.2 between x -4 and 4)
  crowd: [
    { character: 'pekerja_proyek', x: -2.75, z: 1.05, pose: 'work', facing: 'side', dir: 1 },
    { character: 'pekerja_proyek', x: -4.7, z: 1.5, pose: 'point_side' },
    { character: 'mandor', x: 2.45, z: 1.25, pose: 'explain' },
    { character: 'pekerja_proyek', x: -8, z: 1.5, speed: 0.62, range: [-10, 10] },
    { character: 'pekerja_proyek', x: 4.7, z: -8.6, pose: 'hands_hips' },
    { character: 'pekerja_proyek', x: -0.4, z: -10.9, pose: 'work', facing: 'side' },
  ],

  lighting: {
    bp_siang: { base: 'vibrant_day', sunDir: [0.48, 0.86, 0.52], sunColor: [1.72, 1.52, 1.22], skyColor: [0.34, 0.52, 0.74], groundColor: [0.28, 0.24, 0.20], fogColor: [0.60, 0.74, 0.84], fogDensity: 0.007, skyTop: [0.09, 0.36, 0.80], skyHorizon: [0.62, 0.80, 0.90], sunGlow: [0.55, 0.50, 0.38], exposure: 0.92, luma: [70, 205] },
    bp_pagi: { base: 'golden_hour', sunDir: [0.60, 0.62, 0.66], sunColor: [1.85, 1.30, 0.80], skyColor: [0.36, 0.52, 0.80], groundColor: [0.26, 0.20, 0.18], fogColor: [0.86, 0.68, 0.52], fogDensity: 0.010, skyTop: [0.13, 0.36, 0.68], skyHorizon: [0.98, 0.74, 0.48], stars: 0, lampGlow: 0.12, exposure: 1.02, luma: [55, 205] },
    bp_malam: { base: 'village_night', lampColor: [1.0, 0.80, 0.52], lampGlow: 1.5, sunColor: [0.30, 0.38, 0.62], skyTop: [0.010, 0.026, 0.085], skyHorizon: [0.07, 0.14, 0.27], fogColor: [0.05, 0.09, 0.17], luma: [15, 135] },
  },

  shots: {
    // tanpa tokoh: seluruh lokasi
    bp_patok: { desc: 'jauh; tahap 0, padang rumput dengan patok, benang, garis kapur dan alat ukur', showCharacter: false, sceneProps: { tahap: 0, mesin: 0, crowd: false }, camera: { from: [3.4, 3.6, 7.6], to: [2.6, 3.0, 6.2], lookFrom: [-0.3, 0.5, -4.2], lookTo: [-0.4, 0.5, -4.2], lensMm: 28, aperture: 0.1 } },
    bp_wide: { desc: 'jauh; pembuka besar: ekskavator menggali, truk menunggu, lubang, bukit hijau', showCharacter: false, lighting: 'bp_pagi', sceneProps: { tahap: 0.8 }, camera: { from: [4.4, 5.4, 9.4], to: [3.4, 4.4, 7.6], lookFrom: [-1.7, 0.1, -4.8], lookTo: [-1.9, 0.0, -4.8], lensMm: 27, aperture: 0.1 } },
    bp_gali_waktu: { desc: 'jauh; time-lapse penggalian, tahap 0 ke 1', showCharacter: false, sceneProps: { tahap: { from: 0, to: 1, start: 0.06, end: 0.94, ease: 'linear' }, crowd: false }, camera: { from: [3.6, 6.4, 6.4], to: [2.8, 5.8, 5.4], lookFrom: [-0.9, -0.7, -4.8], lookTo: [-0.8, -1.0, -5.0], lensMm: 25, aperture: 0.05 } },
    bp_lubang: { desc: 'jauh; dari atas ke dalam lubang: tanah hitam, lempung, batu terbaca jelas', showCharacter: false, sceneProps: { tahap: 1, crowd: false }, camera: { from: [1.7, 4.4, 1.6], to: [1.2, 3.4, 0.6], lookFrom: [-0.7, -1.7, -6.6], lookTo: [-0.6, -1.7, -6.8], lensMm: 28, aperture: 0.05 } },
    bp_ember: { desc: 'dekat; ember ekskavator menggigit tanah (fase = bagian putaran gali)', showCharacter: false, sceneProps: { tahap: 0.8, crowd: false, debu: 1.4, fase: { from: 0.06, to: 0.47, ease: 'linear' } }, camera: { from: [0.3, 0.2, -1.5], to: [0.0, 0.0, -1.9], lookFrom: [-2.5, -1.3, -4.7], lookTo: [-2.5, -1.2, -4.7], lensMm: 32 } },
    bp_truk: { desc: 'sedang; ember menuang tanah ke bak truk', showCharacter: false, sceneProps: { tahap: 0.8, crowd: false, fase: { from: 0.52, to: 0.86, ease: 'linear' } }, camera: { from: [-0.9, 2.6, -3.6], to: [-1.3, 2.8, -4.0], lookFrom: [-6.0, 1.7, -8.0], lookTo: [-6.0, 1.7, -8.2], lensMm: 27 } },
    bp_lantai_waktu: { desc: 'jauh; time-lapse kerikil, besi beton dan lantai, tahap 1 ke 2', showCharacter: false, sceneProps: { tahap: { from: 1.02, to: 2, start: 0.05, end: 0.95, ease: 'linear' }, eks: 0, truk: 0, crowd: false }, camera: { from: [-2.4, 5.4, 4.4], to: [-1.8, 4.8, 3.4], lookFrom: [0.5, -1.9, -5.2], lookTo: [0.5, -2.0, -5.4], lensMm: 25, aperture: 0.05 } },
    bp_besi: { desc: 'dekat; anyaman besi beton berdiri di dasar lubang', showCharacter: false, lighting: 'bp_pagi', sceneProps: { tahap: 2, crowd: false }, camera: { from: [1.0, -1.45, -3.4], to: [0.3, -1.55, -3.9], lookFrom: [-2.2, -1.7, -6.8], lookTo: [-2.3, -1.6, -7.2], lensMm: 32 } },
    bp_molen: { desc: 'sedang; truk molen berputar menuang beton lewat talang', showCharacter: false, sceneProps: { tahap: 1.7, crowd: false, cor: { from: 0.05, to: 0.6, ease: 'linear' } }, camera: { from: [-1.7, 2.3, 0.2], to: [-1.2, 1.9, -0.4], lookFrom: [3.2, -0.5, -5.6], lookTo: [3.1, -0.6, -5.6], lensMm: 27 } },
    bp_cor: { desc: 'dekat; beton segar jatuh dan menyebar di atas besi', showCharacter: false, sceneProps: { tahap: 1.7, crowd: false, cor: { from: 0.15, to: 0.85, ease: 'linear' } }, camera: { from: [-0.6, -1.0, -3.3], to: [-0.3, -1.15, -3.7], lookFrom: [1.9, -2.1, -5.6], lookTo: [1.9, -2.1, -5.6], lensMm: 32 } },
    bp_dinding_waktu: { desc: 'jauh; time-lapse dinding beton naik dengan bekisting, tahap 2 ke 3', showCharacter: false, sceneProps: { tahap: { from: 2, to: 3, start: 0.05, end: 0.95, ease: 'linear' }, molen: 1, crane: 0, crowd: false }, camera: { from: [-2.8, 4.8, 4.6], to: [-2.0, 4.3, 3.6], lookFrom: [0.5, -1.2, -5.0], lookTo: [0.5, -1.2, -5.2], lensMm: 25, aperture: 0.05 } },
    bp_atap_waktu: { desc: 'jauh; time-lapse atap, rumah pintu dan pipa udara, tahap 3 ke 4', showCharacter: false, sceneProps: { tahap: { from: 3, to: 4, start: 0.05, end: 0.95, ease: 'linear' }, crowd: false }, camera: { from: [-3.6, 4.6, 6.8], to: [-2.9, 4.0, 6.0], lookFrom: [0.5, 0.2, -4.4], lookTo: [0.5, 0.5, -4.0], lensMm: 25, aperture: 0.05 } },
    bp_pintu: { desc: 'jauh; crane menurunkan pintu baja ke rumah pintu (pintu 0 ke 1)', showCharacter: false, lighting: 'bp_pagi', sceneProps: { tahap: 4, pintu: { from: 0.12, to: 1, start: 0, end: 0.96, ease: 'linear' }, crowd: false }, camera: { from: [-1.9, 1.7, 8.6], to: [-1.4, 1.6, 7.4], lookFrom: [0.7, 2.7, -1.8], lookTo: [0.4, 2.1, -1.8], lensMm: 26, aperture: 0.1 } },
    bp_timbun_waktu: { desc: 'jauh; time-lapse tanah menutup bunker lalu rumput tumbuh, tahap 4 ke 5', showCharacter: false, sceneProps: { tahap: { from: 4, to: 5, start: 0.05, end: 0.92, ease: 'linear' }, crane: 0, crowd: false }, camera: { from: [6.4, 5.8, 3.6], to: [5.8, 5.2, 3.2], lookFrom: [0.2, 0.3, -4.0], lookTo: [0.2, 0.4, -3.8], lensMm: 25, aperture: 0.05 } },
    bp_selesai: { desc: 'jauh; bunker selesai tertutup rumput, hanya pintu dan pipa udara terlihat', showCharacter: false, lighting: 'bp_pagi', sceneProps: { tahap: 5, crowd: false }, camera: { from: [4.0, 2.8, 5.6], to: [5.4, 4.6, 6.6], lookFrom: [0.5, 1.2, -2.6], lookTo: [0.6, 0.8, -3.2], lensMm: 27, aperture: 0.1 } },
    bp_malam_wide: { desc: 'jauh; proyek malam hari di bawah lampu sorot', showCharacter: false, lighting: 'bp_malam', sceneProps: { tahap: 2.6 }, camera: { from: [-3.4, 5.2, 8.8], to: [-2.6, 4.4, 7.4], lookFrom: [0.4, -0.2, -4.4], lookTo: [0.4, -0.3, -4.4], lensMm: 26, aperture: 0.1 } },
    // dengan tokoh (berdiri di tanah datar depan lubang)
    bp_ms: { desc: 'sedang; mandor menjelaskan, alat berat bekerja di belakang', character: 'mandor', heroPosition: [0.35, 0.056, 2.6], mood: 'talking', sceneProps: { tahap: 0.8, crowd: false }, camera: { from: [0.9, 1.75, 6.9], to: [0.7, 1.7, 6.3], lookFrom: [-0.1, 1.3, 2.4], lookTo: [-0.1, 1.3, 2.4], lensMm: 38 } },
    bp_cu: { desc: 'dekat; wajah mandor', character: 'mandor', heroPosition: [0.1, 0.056, 2.6], mood: 'idle', sceneProps: { tahap: 0.8, crowd: false }, camera: { from: [0.25, 1.4, 5.1], to: [0.15, 1.4, 4.8], lookFrom: [0.08, 1.3, 2.6], lookTo: [0.08, 1.3, 2.6], lensMm: 68 } },
    bp_ngobrol: { desc: 'sedang; mandor dan pekerja berhadapan di tepi lubang', character: 'mandor', heroPosition: [-0.65, 0.056, 2.6], mood: 'explain', characterProps: { look: 0.6 }, extras: [{ character: 'pekerja_proyek', position: [0.65, 2.6], mood: 'idle', props: { look: -0.6 } }], sceneProps: { tahap: 2, crowd: false }, camera: { from: [0, 1.7, 7.6], to: [0, 1.65, 7.0], lookFrom: [0, 1.25, 2.6], lookTo: [0, 1.25, 2.6], lensMm: 40 } },
    bp_belakang: { desc: 'sedang; dari balik punggung pekerja yang memandang galian', character: 'pekerja_proyek', heroPosition: [0.7, 0.056, 2.0], mood: 'hands_hips', characterProps: { facing: 'back' }, sceneProps: { tahap: 1, crowd: false }, camera: { from: [1.7, 3.3, 6.4], to: [1.5, 3.1, 5.9], lookFrom: [-0.5, 0.2, -3.2], lookTo: [-0.5, 0.1, -3.4], lensMm: 28 } },
    bp_jalan: { desc: 'jauh; mandor berjalan melintasi proyek', character: 'mandor', heroPosition: { from: [-1.9, 0.056, 2.5], to: [1.0, 0.056, 2.5], ease: 'linear' }, characterProps: { facing: 'side' }, mood: 'walk', sceneProps: { tahap: 3.2 }, camera: { from: [-1.1, 2.0, 8.8], to: [0.3, 2.0, 8.8], lookFrom: [-0.8, 1.7, 0], lookTo: [0.4, 1.7, 0], lensMm: 32 } },
    bp_malam_ms: { desc: 'sedang; pekerja menatap bunker yang hampir jadi di malam hari', character: 'pekerja_proyek', lighting: 'bp_malam', heroPosition: [-0.95, 0.056, 2.4], mood: 'look_up', sceneProps: { tahap: 4.05, crane: 0, crowd: false }, camera: { from: [-0.9, 1.7, 8.0], to: [-0.7, 1.6, 7.4], lookFrom: [0.0, 1.6, 0], lookTo: [0.0, 1.6, 0], lensMm: 32 } },
  },
};
