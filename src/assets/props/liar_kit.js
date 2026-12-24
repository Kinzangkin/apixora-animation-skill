// Overgrowth kit: what plants and weather do to a city nobody looks after. Every piece is a small mesh that is drawn many times,
// stands on y = 0 with its root at the origin, and may be scaled from 0 to 1 to grow. Used by kota_raya (sceneProps.liar).
import { C, METAL, PAINT, mix, mul, rnd } from './parts.js';
import { vary } from './plants_kit.js';
import { bunga, rumput } from './plants.js';

const TAU = Math.PI * 2, DAUN = [0.13, 0.33, 0.075], TUA = [0.055, 0.17, 0.05], LUMUT = [0.15, 0.25, 0.06], TANAH = [0.085, 0.06, 0.035];
const RETAK = [0.022, 0.021, 0.020], ASPAL = [0.10, 0.102, 0.108], SULUR = [0.16, 0.105, 0.055];

/** Polylines of one crack star, footprint radius about 1.5 m. Grass is planted on these points. */
export function retakJalur(seed = 1) {
  const out = [], arms = 4 + (seed % 2);
  for (let a = 0; a < arms; a++) {
    let ang = (a / arms) * TAU + rnd(a, seed) * 0.8, p = [0, 0]; const line = [p], n = 6 + Math.floor(rnd(a, seed + 1) * 4);
    for (let i = 0; i < n; i++) {
      ang += (rnd(i + a * 13, seed + 2) - 0.5) * 1.1; const l = 0.17 + rnd(i + a * 7, seed + 3) * 0.14;
      p = [p[0] + Math.cos(ang) * l, p[1] + Math.sin(ang) * l]; line.push(p);
      if (i === 2 || i === 4) { // side crack
        let q = p, g = ang + (rnd(i + a, seed + 5) > 0.5 ? 1 : -1) * (0.7 + rnd(a, seed + 6) * 0.5); const side = [q];
        for (let k = 0; k < 3; k++) { g += (rnd(k + i + a * 3, seed + 7) - 0.5) * 0.9; q = [q[0] + Math.cos(g) * 0.16, q[1] + Math.sin(g) * 0.16]; side.push(q); }
        out.push(side);
      }
    }
    out.push(line);
  }
  return out;
}

/** Broken asphalt: dark cracks with a pale lip, soil in the middle, a few slabs pushed up by roots. */
export function retakan(b, seed = 1) {
  const strip = (line, w, y, col) => { for (let i = 0; i < line.length - 1; i++) {
    const [a, c] = [line[i], line[i + 1]], L = Math.hypot(c[0] - a[0], c[1] - a[1]), nx = -(c[1] - a[1]) / L, nz = (c[0] - a[0]) / L, wa = w * (1 - i / line.length) ** 0.7, wc = w * (1 - (i + 1) / line.length) ** 0.7;
    b.addQuad([a[0] - nx * wa, y, a[1] - nz * wa], [a[0] + nx * wa, y, a[1] + nz * wa], [c[0] + nx * wc, y, c[1] + nz * wc], [c[0] - nx * wc, y, c[1] - nz * wc], [0, 1, 0], col, [0.96, 0, 0]);
  } };
  const J = retakJalur(seed);
  J.forEach((l, i) => { strip(l, 0.06, 0.006, mul(ASPAL, 1.55)); strip(l, i % 3 ? 0.032 : 0.040, 0.010, i % 2 ? RETAK : mul(TANAH, 0.55)); });
  for (let i = 0; i < 5; i++) {
    const a = i * 1.35 + seed, r = 0.16 + rnd(i, seed + 8) * 0.38, s = 0.18 + rnd(i, seed + 9) * 0.2;
    b.at([Math.cos(a) * r, 0.0, Math.sin(a) * r], { ry: a * 2.3, rz: 0.10 + rnd(i, seed + 10) * 0.16, rx: (rnd(i, seed + 11) - 0.5) * 0.24 }, () => { b.addBevelBox(0, 0.0, 0, s * 1.3, 0.07, s, mul(ASPAL, 0.9 + rnd(i, 3) * 0.4), [0.95, 0, 0, 'aspal'], 0.015); });
  }
  for (let i = 0; i < 14; i++) { const a = rnd(i, seed + 20) * TAU, r = rnd(i, seed + 21) * 0.8; b.addRock(Math.cos(a) * r, 0.012, Math.sin(a) * r, 0.022 + rnd(i, 5) * 0.02, 0.018, 0.02 + rnd(i, 6) * 0.02, mul(ASPAL, 1.3), seed + i, 6, 4); }
}

/** A wild tuft: grass, a rosette of broad weed leaves and seed stalks. mekar = with flowers. */
export function gulma(b, { seed = 1, mekar = false, h = 0.36, detail = 0.6 } = {}) {
  const col = mix(DAUN, [0.30, 0.38, 0.09], rnd(seed, 2) * 0.6);
  if (mekar) bunga(b, { n: 6, r: 0.24, h: h * 1.25, seed, detail, petal: seed % 2 ? [0.80, 0.62, 0.10] : [0.74, 0.74, 0.70], petal2: seed % 2 ? [0.74, 0.74, 0.70] : [0.55, 0.30, 0.62] });
  else rumput(b, { n: 26, r: 0.24, h, col: mul(col, 1.25), seed, detail });
  for (let i = 0; i < 9; i++) { const a = i * 2.4 + seed, l = 0.13 + rnd(i, seed) * 0.09; b.addLeaf([Math.cos(a) * 0.02, 0.015, Math.sin(a) * 0.02], [Math.cos(a), 0.45 + rnd(i, seed + 1) * 0.5, Math.sin(a)], l, l * 0.42, mul(vary(col, i, seed), 0.9), { droop: 0.35, flex: 0.012, phase: seed }); }
  for (let i = 0; i < 4; i++) { // seed heads
    const a = i * 1.9 + seed, H = h * (1.25 + rnd(i, seed + 4) * 0.5), lean = 0.10 + rnd(i, seed + 5) * 0.12, dx = Math.cos(a), dz = Math.sin(a), tip = [dx * lean, H, dz * lean], ph = seed + i;
    b.addRibbon([[dx * 0.03, 0, dz * 0.03], [dx * lean * 0.4, H * 0.55, dz * lean * 0.4], tip], [0.009, 0.008, 0.005], mul(col, 1.2), { side: [-dz, 0, dx], flex: 0.05, phase: ph });
    for (let k = 0; k < 7; k++) { const q = k * 2.4; b.addLeaf([dx * lean * (0.8 + k * 0.03), H * (0.82 + k * 0.026), dz * lean * (0.8 + k * 0.03)], [Math.cos(q) * 0.6, 1, Math.sin(q) * 0.6], 0.045, 0.016, [0.50, 0.40, 0.16], { flex: 0.05, phase: ph, droop: 0 }); }
  }
}

/** Climbing plant on a wall: covers x -w/2..w/2, y 0..h, faces +z. Stack copies upward; scale y from 0 to grow. n = leaves. */
export function rambat(b, { w = 2.6, h = 3, n = 420, len = 0.24, seed = 1 } = {}) {
  const S = 5, stem = (s, v) => (s / (S - 1) - 0.5) * w * 0.8 + Math.sin(v * 3.1 + s * 2 + seed) * 0.16 * w * 0.5 * v * (1 - v) * 2.4;
  for (let s = 0; s < S; s++) {
    const pts = Array.from({ length: 7 }, (_, i) => { const v = i / 6; return [stem(s, v), v * h, 0.03 + 0.03 * Math.sin(i * 2 + s)]; });
    b.addTube(pts, pts.map((_, i) => 0.030 - i * 0.0022), mul(SULUR, 0.8 + rnd(s, seed) * 0.4), undefined, 5);
    for (let k = 0; k < 4; k++) { const v = 0.12 + k * 0.23, d = (k + s) % 2 ? 1 : -1, x = stem(s, v), y = v * h; b.addTube([[x, y, 0.03], [x + d * 0.18, y + 0.20, 0.05], [x + d * 0.36, y + 0.30, 0.04]], [0.016, 0.011, 0.005], SULUR, undefined, 4); }
  }
  const lit = [0, h * 0.5, -h * 0.75];
  for (let i = 0; i < n; i++) {
    const s = i % S, v = rnd(i, seed + 1), spread = (rnd(i, seed + 2) + rnd(i, seed + 3) - 1), x = stem(s, v) + spread * w * 0.23, layer = rnd(i, seed + 4);
    const clump = 0.5 + 0.5 * Math.sin(x * 3.3 + seed) * Math.sin(v * h * 2.6 + seed * 2), z = 0.05 + layer * (0.08 + clump * 0.16), q = (0.65 + rnd(i, seed + 5) * 0.6) * len;
    const young = rnd(i, seed + 6) > 0.86, col = mul(vary(young ? [0.17, 0.32, 0.07] : mix(TUA, DAUN, layer * 0.75), i, seed, 0.2), 0.55 + clump * 0.45 + layer * 0.2);
    b.addLeaf([x, v * h, z], [(rnd(i, seed + 7) - 0.5) * 1.3, -0.85 - rnd(i, seed + 8) * 0.4, 0.35 + rnd(i, seed + 9) * 0.45], q, q * 0.78, col, { center: lit, up: [0, 0.35, 1], droop: 0.10, base: 0.7, flex: 0.022, phase: x * 2 + v * 5 });
  }
}

/** Strand hanging down from the origin, 1 m long: from balconies, lamp arms and billboards. */
export function juntai(b, seed = 1) {
  for (let s = 0; s < 4; s++) {
    const x = (s - 1.5) * 0.16, L = 0.6 + rnd(s, seed) * 0.4, sway = (rnd(s, seed + 1) - 0.5) * 0.2;
    b.addTube([[x, 0.04, 0], [x + sway * 0.4, -L * 0.5, 0.05], [x + sway, -L, 0.03]], [0.012, 0.009, 0.003], SULUR, undefined, 4);
    for (let i = 0; i < 24; i++) { const v = (i + 0.5) / 24, a = i * 2.4, q = 0.15 * (1.1 - v * 0.5) * (0.8 + rnd(i, seed + s) * 0.4); b.addLeaf([x + sway * v, -L * v, 0.03], [Math.cos(a) * 0.7, -0.8, Math.sin(a) * 0.6 + 0.25], q, q * 0.72, mul(vary(mix(TUA, DAUN, 0.4 + v * 0.8), i, seed + s, 0.2), 1.05), { center: [0, -0.3, -0.6], flex: 0.02 + v * 0.05, phase: seed + s }); }
  }
}

/** Dead tower window: soot black hole with a star of jagged glass still in the frame. 0.95 x 0.9 m, faces +z, centre at the origin. */
export function jendelaPecah(b, seed = 1) {
  const n = 13, W = 0.40, H = 0.38, glass = [0.20, 0.27, 0.28];
  const P = Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU, k = i % 2 ? 0.96 : 0.52 + rnd(i, seed) * 0.34, m = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))); return [[Math.cos(a) * W * m * k, Math.sin(a) * H * m * k, 0.012], [Math.cos(a) * W * m, Math.sin(a) * H * m, 0.010]]; });
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; b.addTri([0, 0, 0.012], P[i][0], P[j][0], [0.010, 0.012, 0.013], [0.95, 0, 0], [0, 0, -5]); b.addQuad(P[i][0], P[i][1], P[j][1], P[j][0], [0, 0, 1], mul(glass, 0.7 + rnd(i, seed + 2) * 0.7), [0.25, 0.2, 0]); }
}

/** Patch of moss lying on the ground, radius about 1 m, with tiny leaves. */
export function lumut(b, seed = 1) {
  b.at([0, -0.012, 0], { s: [1, 0.05, 1] }, () => b.addGlobe(0, 0, 0, 1, (la, lo, d) => {
    if (la < -4) return null;
    const a = Math.atan2(d[0], d[2]), edge = 0.14 * Math.sin(a * 3 + seed) + 0.09 * Math.sin(a * 5 + seed * 2) + 0.06 * Math.sin(a * 9 + seed), k = 0.5 + 0.5 * Math.sin(d[0] * 9 + seed) * Math.sin(d[2] * 8 + seed * 3);
    return { h: edge, col: mix(mul(LUMUT, 0.75), [0.23, 0.33, 0.08], k) };
  }, 40, 10, [0.97, 0, 0, 'rumput']));
  for (let i = 0; i < 110; i++) { const a = i * 2.4, r = Math.sqrt((i + 0.5) / 110) * 0.92, q = 0.05 + rnd(i, seed) * 0.05; b.addLeaf([Math.cos(a) * r, 0.03 * (1 - r) + 0.006, Math.sin(a) * r], [Math.cos(a * 3), 0.7 + rnd(i, seed + 1), Math.sin(a * 3)], q, q * 0.6, vary([0.20, 0.36, 0.08], i, seed, 0.3), { droop: 0.4, flex: 0.004 }); }
}

/** Leafy blanket, footprint 1 x 1, about 0.3 high: on car roofs, benches and awnings. Scale y with care, leaves scale too. */
export function selimut(b, seed = 1) {
  const H = (x, z) => 0.16 * Math.max(0, 1 - Math.abs(x * 2) ** 4) * Math.max(0, 1 - Math.abs(z * 2) ** 4) * (0.8 + 0.3 * Math.sin(x * 9 + seed) * Math.cos(z * 8 + seed));
  const N = 10; for (let i = 0; i < N; i++) for (let k = 0; k < N; k++) {
    const g = (u, v) => { const x = u / N - 0.5, z = v / N - 0.5, m = 0.94 + 0.05 * Math.sin((u + v) * 2 + seed); return [x * m, H(x, z), z * m]; };
    b.addQuad(g(i, k), g(i + 1, k), g(i + 1, k + 1), g(i, k + 1), [0, 1, 0], mul(mix(LUMUT, TUA, rnd(i * 10 + k, seed) * 0.6), 0.9), [0.97, 0, 0, 'rumput']);
  }
  for (let i = 0; i < 230; i++) {
    const x = rnd(i, seed + 1) - 0.5, z = rnd(i, seed + 2) - 0.5, far = Math.max(Math.abs(x), Math.abs(z)) * 2, a = Math.atan2(z, x) + (rnd(i, seed + 3) - 0.5) * 1.6, q = 0.09 + rnd(i, seed + 4) * 0.07, rim = far > 0.8;
    b.addLeaf([x, H(x, z) + 0.01, z], [Math.cos(a), rim ? -0.6 : 0.35 + rnd(i, seed + 5) * 0.5, Math.sin(a)], q * (rim ? 1.35 : 1), q * 0.75, mul(vary(mix(TUA, DAUN, rnd(i, seed + 6) * 1.3), i, seed, 0.2), 1.05), { center: [0, -0.7, 0], droop: 0.25, flex: 0.008, phase: i });
  }
}

/** Dry leaves blown into a loose drift, radius about 0.8 m. */
export function daunKering(b, seed = 1) {
  const cols = [[0.40, 0.20, 0.05], [0.30, 0.14, 0.05], [0.48, 0.31, 0.07], [0.22, 0.12, 0.05]];
  for (let i = 0; i < 80; i++) { const a = rnd(i, seed) * TAU, r = 0.8 * rnd(i, seed + 1) ** 0.8, q = 0.07 + rnd(i, seed + 2) * 0.05, t = rnd(i, seed + 3) * TAU; b.addLeaf([Math.cos(a) * r, 0.012 + rnd(i, seed + 4) * 0.025, Math.sin(a) * r], [Math.cos(t), 0.12 + rnd(i, seed + 5) * 0.3, Math.sin(t)], q, q * 0.55, mul(cols[i % 4], 0.8 + rnd(i, seed + 6) * 0.5), { fold: 0.6, flex: 0.002, droop: 0.2 }); }
}

/** Thick roots creeping out of a wall (root at origin, wall behind at -z), 1.7 m reach. */
export function akar(b, seed = 1) {
  for (let i = 0; i < 6; i++) {
    const a = 0.35 + (i / 5) * 2.44 + (rnd(i, seed) - 0.5) * 0.3, L = 1 + rnd(i, seed + 1) * 0.8, pts = [[Math.cos(a) * 0.10, 1.1 + rnd(i, seed + 2) * 0.7, 0.02], [Math.cos(a) * 0.16, 0.45, 0.06]], R = [0.045, 0.075];
    for (let k = 1; k <= 5; k++) { const u = k / 5; pts.push([Math.cos(a) * L * u + Math.sin(u * 7 + i + seed) * 0.09, 0.07 * (1 - u) + 0.015 + (k % 2) * 0.02, 0.08 + Math.sin(a) * L * u]); R.push(0.075 * (1 - u) + 0.012); }
    b.addTube(pts, R, mul([0.20, 0.135, 0.075], 0.75 + rnd(i, seed + 4) * 0.5), undefined, 7);
  }
}

/** Crumpled bonnet for a car that faces +x: torn, folded sheet metal over the engine bay. Lay it on top of mobil(). */
export function kapPenyok(b, col) {
  const p = [[0.86, 0.94], [1.12, 1.20], [1.28, 0.98], [1.46, 1.13], [1.66, 0.86], [1.80, 0.66]], half = (i) => 0.70 - i * 0.02;
  for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < 4; k++) {
    const g = (q, s) => { const z = (s / 4 - 0.5) * 2 * half(q), j = Math.sin(q * 2.3 + s * 1.9) * 0.05; return [p[q][0] + j, p[q][1] - Math.abs(z) * 0.16 + j, z]; }, [A, B2, D, E] = [g(i, k), g(i + 1, k), g(i + 1, k + 1), g(i, k + 1)], up = (p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]), l = Math.hypot(up, 1);
    b.addQuad(A, B2, D, E, [-up / l, 1 / l, 0], mul(col, 0.8 + rnd(i * 4 + k, 2) * 0.4), PAINT);
  }
  b.addBox(1.3, 0.72, 0, 0.9, 0.3, 1.2, [0.02, 0.02, 0.022], [0.9, 0, 0]);
  for (let i = 0; i < 5; i++) b.addTube([[1.2 + i * 0.12, 0.8, -0.3 + i * 0.14], [1.4 + i * 0.09, 0.98 + (i % 2) * 0.08, -0.34 + i * 0.16], [1.72, 0.80, -0.4 + i * 0.2]], 0.014, i % 2 ? C.steel : [0.04, 0.04, 0.045], METAL, 5);
  b.at([1.88, 0.40, 0.2], { ry: 0.25, rx: 0.3 }, () => b.addBevelBox(0, 0, 0, 0.09, 0.15, 1.25, mul(col, 0.7), PAINT, 0.03)); // bumper hanging off
}

/** Small broken pieces: kind 0 glass, 1 body colour, 2 black plastic. About 1 m, scale it down. */
export function serpihan(b, kind = 0, col = [0.5, 0.05, 0.035]) {
  const c = kind === 0 ? [0.55, 0.70, 0.74] : kind === 1 ? col : [0.03, 0.03, 0.035], m = kind === 0 ? [0.1, 0.3, 0.1] : PAINT;
  if (kind === 2) b.addBevelBox(0, 0, 0, 1, 0.3, 0.5, c, m, 0.08);
  else { b.addTri([-0.5, 0, -0.3], [0.55, 0.05, -0.1], [-0.1, 0.12, 0.5], c, m, [0, -5, 0]); b.addTri([-0.5, -0.05, -0.3], [0.55, 0, -0.1], [-0.1, 0.07, 0.5], mul(c, 0.7), m, [0, 5, 0]); }
}

/** Puff of dirty smoke, radius 1: lumpy, matt, darker underneath. */
export function asap(b, seed = 1) {
  b.addGlobe(0, 0, 0, 1, (la, lo, d) => { const n = Math.sin(d[0] * 5 + seed) * Math.sin(d[1] * 6 + seed * 2) * Math.cos(d[2] * 5 + seed * 3), g = 0.20 + 0.14 * (d[1] * 0.5 + 0.5); return { h: n * 0.10, col: [g, g, g * 1.04] }; }, 26, 16, [1, 0, 0.14]);
}
