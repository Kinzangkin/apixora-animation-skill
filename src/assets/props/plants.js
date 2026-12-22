// Small plants: bushes, grass, flowers and crops. Leaves come from plants_kit.js and b.addLeaf / b.addRibbon, never from visible balls.
import { C, mul, mix, rnd } from './parts.js';
import { crown, vary } from './plants_kit.js';

const SOIL_M = [0.96, 0, 0, 'tanah'], STEM_M = [0.8, 0, 0, 'polos'], TAU = Math.PI * 2;
const wind = (i, k) => rnd(i, k + 6) * TAU;

/** Curved blade from the ground: leans out over `reach` metres and bends over at the tip. n = segments. */
function blade(b, x, z, a, h, reach, w, col, { n = 3, bow = 1, flex = 0.05, phase = 0, fold = 0, y = 0 } = {}) {
  const pts = [], ws = [], cs = [], dx = Math.cos(a), dz = Math.sin(a), dark = mul(col, 0.42), tip = mul(col, 1.3);
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    pts.push([x + dx * reach * u ** 1.8, y + h * (u * (1 + 0.28 * bow) - 0.28 * bow * u ** 3), z + dz * reach * u ** 1.8]);
    ws.push(w * (i === n ? 0.06 : 0.75 + Math.sin(u * Math.PI) * 0.35 - u * 0.3)); cs.push(mix(dark, tip, u ** 0.8));
  }
  b.addRibbon(pts, ws, cs, { side: [-dz + 0.35 * dx, 0, dx + 0.35 * dz], flex, phase, fold });
}

/** kind 0 daisy (long thin petals), 1 cosmos (broad petals), 2 tulip (closed cup). Faces +y before `tilt`. */
function kepala(b, p, r, c, kind, { ry = 0, tilt = 0.6, phase = 0, flex = 0.03, heart = [0.82, 0.55, 0.10], simple = false } = {}) {
  b.at(p, { ry, rx: tilt }, () => {
    const o = { up: [0, 1, 0], phase, flex, base: 0.72, rough: 0.65 };
    if (kind === 2) {
      for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU, q = k % 2 ? 0.28 : 0.4; b.addLeaf([Math.cos(a) * r * 0.16, -r * 0.35, Math.sin(a) * r * 0.16], [Math.cos(a) * q, 1, Math.sin(a) * q], r * 1.5, r * 0.95, mul(c, k % 2 ? 0.85 : 1.05), { ...o, up: [Math.cos(a), 0.2, Math.sin(a)], droop: 0, center: [0, -r, 0] }); }
      return;
    }
    const n = simple ? 5 : kind ? 6 : 11, wide = simple ? 1.0 : kind ? 0.95 : 0.40;
    for (let k = 0; k < n; k++) { const a = (k / n) * TAU + rnd(k, 3) * 0.12; b.addLeaf([Math.cos(a) * r * 0.12, 0, Math.sin(a) * r * 0.12], [Math.cos(a), 0.22 + (k % 2) * 0.12, Math.sin(a)], r * (0.95 + rnd(k, 5) * 0.12), r * wide, mul(c, 0.9 + (k % 3) * 0.08), { ...o, droop: 0.22 }); }
    b.addSphere(0, r * 0.07, 0, r * 0.27, r * 0.17, r * 0.27, heart, [0.85, 0, 0], simple ? 5 : 8, simple ? 3 : 4);
  });
}

export function semak(b, { r = 0.5, leaf = C.leaf, bloom = null, seed = 1, detail = 1 } = {}) {
  const wood = [0.20, 0.13, 0.07], mid = [0, r * 0.35, 0], N = 5, tops = [];
  b.addLeafCore([0, r * 0.42, 0], [r * 0.62, r * 0.42, r * 0.50], mul(leaf, 0.20), { center: mid, seed }); // darkness deep inside, never visible as a shape
  for (let i = 0; i < N; i++) { // uneven masses: a tall one off centre, lower ones around it
    const a = (i / (N - 1)) * TAU + seed * 1.7, far = i ? r * (0.52 + rnd(i, seed) * 0.22) : r * 0.12, y = r * (i ? 0.42 + rnd(i, seed + 1) * 0.30 : 0.86), k = r * (i ? 0.40 + rnd(i, seed + 2) * 0.14 : 0.50);
    const p = [Math.cos(a) * far, y, Math.sin(a) * far * 0.8];
    b.addTube([[p[0] * 0.15, -0.02, p[2] * 0.15], [p[0] * 0.45, y * 0.45, p[2] * 0.45], p], [r * 0.045, r * 0.035, r * 0.02], wood, undefined, 5);
    crown(b, { center: p, r: [k, k * 0.85, k], n: bloom ? 84 : 100, len: r * 0.30, wid: r * 0.17, col: mul(vary(leaf, i, seed), 0.95 + (y / r) * 0.35), whole: mid, core: 0, hang: 0.45, seed: seed * 11 + i, detail: Math.max(0.55, detail) });
    tops.push([p, k]);
  }
  for (let i = 0; i < 12 * detail; i++) { const a = i * 2.4 + seed, q = r * (0.55 + rnd(i, seed + 3) * 0.3); b.addLeaf([Math.cos(a) * q, r * 0.10, Math.sin(a) * q * 0.8], [Math.cos(a), 0.35, Math.sin(a)], r * 0.36, r * 0.17, mul(leaf, 0.75 + rnd(i, 4) * 0.3), { center: mid, phase: wind(i, seed) }); } // skirt hides the feet
  if (bloom) for (let i = 0; i < 17 * Math.max(0.6, detail); i++) {
    const [p, k] = tops[i % N], a = rnd(i, seed) * TAU, u = 0.15 + rnd(i, seed + 1) * 1.15, d = [Math.cos(a) * Math.cos(u), Math.sin(u), Math.sin(a) * Math.cos(u)];
    kepala(b, [0, 1, 2].map((j) => p[j] + d[j] * k * (j === 1 ? 0.95 : 1.10)), r * 0.115, mul(bloom, 0.88 + rnd(i, 3) * 0.28), 1, { ry: Math.PI / 2 - a, tilt: Math.PI / 2 - u, phase: wind(i, seed), simple: true });
  }
}

export function rumput(b, { n = 34, r = 0.42, h = 0.32, col = [0.20, 0.44, 0.10], seed = 1, detail = 1 } = {}) {
  const total = Math.max(8, Math.round(n * 4.2 * detail)), clumps = Math.max(3, Math.round(n / 5)), wide = 0.017 / Math.sqrt(Math.max(0.3, detail));
  for (let i = 0; i < total; i++) {
    const k = i % clumps, ka = k * 2.4 + seed, kd = Math.sqrt((k + 0.2) / clumps) * r * 0.82, a = rnd(i, seed) * TAU, tall = (0.65 + rnd(k, seed + 4) * 0.6) * (1 - (kd / r) * 0.25), q = 0.5 + rnd(i, seed + 1) * 0.6;
    const x = Math.cos(ka) * kd + Math.cos(a) * 0.035 * rnd(i, seed + 7), z = Math.sin(ka) * kd + Math.sin(a) * 0.035 * rnd(i, seed + 7), dry = rnd(i, seed + 5) > 0.9;
    blade(b, x, z, a, h * tall * q, h * (0.18 + rnd(i, seed + 2) * 0.62) * tall, wide * (0.8 + rnd(i, seed + 3) * 0.6), dry ? mix(col, [0.52, 0.46, 0.16], 0.6) : mul(vary(col, k, seed, 0.22), 0.8 + rnd(i, 8) * 0.45), { n: 3, flex: 0.045, phase: ka });
  }
}

export function bunga(b, { n = 7, r = 0.42, h = 0.42, petal = [0.80, 0.24, 0.32], petal2 = [0.82, 0.62, 0.14], seed = 1, detail = 1 } = {}) {
  rumput(b, { n: 26, r: r * 1.05, h: h * 0.72, seed, detail });
  const stem = [0.13, 0.34, 0.09];
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + seed, d = Math.sqrt((i + 0.4) / n) * r, x = Math.cos(a) * d, z = Math.sin(a) * d, y = h * (0.75 + rnd(i, seed) * 0.5), kind = (i + seed) % 3 === 2 ? 2 : (i + seed) % 3 === 1 ? 0 : 1;
    const c = i % 3 === 1 ? petal2 : petal, bx = (rnd(i, seed + 2) - 0.5) * 0.10, ph = wind(i, seed), top = [x + bx, y, z + 0.03];
    // Stem is a ribbon pair, so it sways together with the flower on top
    for (const side of [[1, 0, 0], [0, 0, 1]]) b.addRibbon([[x, 0, z], [x + bx * 0.25, y * 0.5, z], top], [0.016, 0.013, 0.010], [mul(stem, 0.6), stem, mul(stem, 1.2)], { side, flex: 0.03, phase: ph });
    for (let k = 0; k < 7; k++) { const q = k * 2.4 + i, v = 0.03 + k * 0.085; b.addLeaf([x + bx * v * v, y * v, z], [Math.cos(q), 0.8, Math.sin(q)], h * (0.44 - k * 0.035), h * 0.10, mul(stem, 0.85 + k * 0.1), { phase: ph, flex: 0.012, droop: 0.35 }); }
    if (kind === 1 && detail >= 0.6) { // a smaller side flower
      const q = i * 1.9, p = [x + Math.cos(q) * 0.09, y * 0.74, z + Math.sin(q) * 0.09];
      b.addRibbon([[x + bx * 0.25, y * 0.48, z], [x + Math.cos(q) * 0.06, y * 0.62, z + Math.sin(q) * 0.06], p], [0.009, 0.008, 0.007], stem, { flex: 0.02, phase: ph });
      kepala(b, p, 0.064, mul(c, 1.08), 1, { ry: Math.PI / 2 - q, tilt: 0.7, phase: ph, simple: true });
    }
    kepala(b, top, kind === 2 ? 0.072 : 0.098, mul(c, 0.92 + rnd(i, 9) * 0.16), kind, { ry: (rnd(i, 4) - 0.5) * 1.6, tilt: kind === 2 ? 0.12 : 0.5 + rnd(i, 5) * 0.55, phase: ph, heart: c === petal2 ? [0.36, 0.16, 0.05] : [0.86, 0.58, 0.10], simple: detail < 0.6 });
  }
}

const CROPS = {
  /** One clump: arching leaves plus nodding golden panicles. */
  padi(b, c, i, { detail, gold }) {
    const n = Math.max(7, Math.round(17 * detail)), w = 0.017 / Math.sqrt(Math.max(0.4, detail)), H = 0.42 + rnd(i, 2) * 0.10;
    for (let k = 0; k < n; k++) { const a = k * 2.4 + i, q = 0.6 + rnd(k, i) * 0.55; blade(b, Math.cos(a) * 0.025, Math.sin(a) * 0.025, a, H * q, 0.07 + rnd(k, i + 1) * 0.17, w, mul(vary(c, k, i, 0.14), 0.85 + rnd(k, i + 2) * 0.35), { n: 3, bow: 1.4, flex: 0.045, phase: i * 0.7 }); }
    for (let k = 0; k < (detail < 0.6 ? 1 : 2); k++) {
      const a = k * 2.7 + rnd(i, 5) * TAU, dx = Math.cos(a), dz = Math.sin(a), y = H * (1.08 + rnd(k, i + 4) * 0.12), P = [[0, 0.05, 0], [dx * 0.03, y * 0.75, dz * 0.03], [dx * 0.09, y, dz * 0.09], [dx * 0.17, y * 0.93, dz * 0.17], [dx * 0.215, y * 0.74, dz * 0.215]];
      b.addRibbon(P, [0.007, 0.007, 0.007, 0.006, 0.004], mix(c, gold, 0.6), { flex: 0.05, phase: i * 0.7 });
      const m = detail < 0.6 ? 3 : 6;
      for (let j = 0; j < m; j++) { const u = j / (m - 1), s = Math.min(1, u * 2), t = Math.max(0, u * 2 - 1), L = u < 0.5 ? [P[2], P[3], s] : [P[3], P[4], t], p = mix(L[0], L[1], L[2]); b.addLeaf(p, [dx * 0.4 + (j % 2 ? dz : -dz) * 0.5, -1, dz * 0.4 + (j % 2 ? -dx : dx) * 0.5], 0.075, 0.030 / Math.sqrt(detail), mul(gold, 0.85 + rnd(j, i) * 0.35), { up: [dx, 0.3, dz], droop: 0, flex: 0.045, phase: i * 0.7, base: 0.75 }); }
    }
  },
  /** Leafy head: open ruffled leaves outside, pale tight heart. */
  sayur(b, c, i, { detail }) {
    for (const [n, out, len, y, tone] of [[9, 1.0, 0.21, 0.015, 0.72], [8, 0.6, 0.18, 0.03, 1.0], [7, 0.28, 0.15, 0.045, 1.35], [5, 0.08, 0.12, 0.05, 1.7]]) for (let k = 0; k < Math.max(4, n * detail); k++) {
      const a = (k / Math.max(4, n * detail)) * TAU + y * 40 + i; b.addLeaf([Math.cos(a) * 0.02, y, Math.sin(a) * 0.02], [Math.cos(a) * out, 0.62, Math.sin(a) * out], len * (0.9 + rnd(k, i) * 0.25), len * 0.85, mul(vary(c, k, i, 0.12), tone), { fold: 0.7, droop: 0.25 * out, flex: 0.008, phase: i, base: 0.6, center: [0, -0.06, 0] });
    }
  },
  jagung(b, c, i, { detail, gold }) {
    const H = 1.15 + rnd(i, 3) * 0.2, st = mul(c, 0.95), ph = i * 0.9;
    for (const side of [[1, 0, 0], [0, 0, 1]]) b.addRibbon([[0, 0, 0], [0, H * 0.5, 0], [0, H, 0]], [0.055, 0.042, 0.022], [mul(st, 0.55), st, mul(st, 1.15)], { side, flex: 0.05, phase: ph });
    const n = detail < 0.6 ? 6 : 9;
    for (let k = 0; k < n; k++) {
      const a = k * 2.75 + i, u = 0.14 + (k / n) * 0.72, L = 0.40 * (1 - Math.abs(u - 0.5) * 0.7), dx = Math.cos(a), dz = Math.sin(a), y = H * u, cc = mul(vary(c, k, i, 0.12), 0.9 + u * 0.4);
      b.addRibbon([[0, y, 0], [dx * L * 0.35, y + L * 0.42, dz * L * 0.35], [dx * L * 0.75, y + L * 0.44, dz * L * 0.75], [dx * L * 1.1, y + L * 0.08, dz * L * 1.1]], [0.05, 0.075, 0.055, 0.005], [mul(cc, 0.6), cc, mul(cc, 1.1), mul(cc, 1.3)], { fold: 0.45, flex: 0.045, phase: ph + k });
    }
    for (let k = 0; k < (i % 2 ? 2 : 1); k++) { // cob in its husk, silk on top
      const a = 0.9 + k * 2.6 + rnd(i, 6), y = H * (0.46 + k * 0.12); b.at([Math.cos(a) * 0.03, y, Math.sin(a) * 0.03], { ry: Math.PI / 2 - a, rx: 0.42 }, () => {
        b.addSphere(0, 0.10, 0, 0.034, 0.105, 0.034, [0.80, 0.56, 0.09], [0.6, 0, 0], 8, 6);
        for (let j = 0; j < 4; j++) { const q = j * 1.57 + 0.5; b.addLeaf([Math.cos(q) * 0.022, 0, Math.sin(q) * 0.022], [Math.cos(q) * 0.28, 1, Math.sin(q) * 0.28], 0.17, 0.065, mul(c, 1.35), { up: [Math.cos(q), 0, Math.sin(q)], droop: 0, flex: 0.01, phase: ph }); }
        for (let j = 0; j < 3; j++) b.addLeaf([0, 0.19, 0], [(j - 1) * 0.5, 1, 0.3], 0.07, 0.014, [0.45, 0.20, 0.07], { flex: 0.02, phase: ph });
      });
    }
    for (let k = 0; k < 6; k++) { const a = k * 1.05; b.addLeaf([0, H - 0.02, 0], [Math.cos(a) * (k ? 0.5 : 0.05), 1, Math.sin(a) * (k ? 0.5 : 0.05)], 0.19, 0.022, gold, { droop: 0.2, flex: 0.055, phase: ph }); }
  },
  wortel(b, c, i, { detail }) {
    b.addLathe(0, 0, [[0.030, -0.03, [0.62, 0.17, 0.03]], [0.042, 0.02, [0.86, 0.30, 0.04]], [0.036, 0.045, [0.88, 0.36, 0.06]], [0.010, 0.056, [0.40, 0.30, 0.06]]], 9, [0.6, 0, 0, 'polos']);
    const n = Math.max(4, Math.round(7 * detail)), m = detail < 0.6 ? 3 : 5;
    for (let k = 0; k < n; k++) {
      const a = k * 2.4 + i, L = 0.24 + rnd(k, i) * 0.12, R = 0.09 + rnd(k, i + 1) * 0.08, dx = Math.cos(a), dz = Math.sin(a), pt = (u) => [dx * R * u ** 1.7, 0.05 + L * (u * 1.25 - 0.25 * u ** 3), dz * R * u ** 1.7], cc = mul(vary(c, k, i, 0.14), 0.95 + rnd(k, 4) * 0.3);
      b.addRibbon([pt(0), pt(0.5), pt(1)], [0.008, 0.007, 0.003], mul(cc, 0.8), { flex: 0.04, phase: i + k });
      for (let j = 0; j < m; j++) { const u = 0.38 + (j / m) * 0.6, s = 0.105 * (1.15 - u * 0.7); for (const q of [-1, 1]) b.addLeaf(pt(u), [dx * 0.4 - dz * q, 0.55, dz * 0.4 + dx * q], s, s * 0.34, mul(cc, 0.85 + u * 0.4), { flex: 0.04 * u, phase: i + k, base: 0.7 }); }
    }
  },
};
const SPACING = { padi: 0.18, sayur: 0.34, jagung: 0.36, wortel: 0.22 }, GREEN = { padi: [0.30, 0.48, 0.09], sayur: [0.24, 0.52, 0.14], jagung: [0.17, 0.40, 0.09], wortel: [0.20, 0.46, 0.10] };

export function petakTanaman(b, { w = 3, d = 2.2, rows = 4, crop = 'padi', col = null, soil = C.soil, edge = C.woodLight, detail = 1 } = {}) {
  if (!CROPS[crop]) throw new Error(`crop "${crop}" tidak ada. Pilihan: ${Object.keys(CROPS).join(', ')}`);
  const WOOD = [0.85, 0, 0, 'auto'], G = col || GREEN[crop], rowD = d / rows;
  // A green field carries young green panicles, a yellow one ripe gold: the colour option tells the story
  const dry = Math.max(0, Math.min(1, (G[0] / Math.max(0.01, G[1]) - 0.42) / 0.3)), ripe = crop === 'padi' ? mix([0.36, 0.56, 0.13], [0.74, 0.52, 0.13], dry) : [0.74, 0.52, 0.13];
  b.addBox(0, 0.03, 0, w, 0.06, d, mul(soil, 0.7), SOIL_M);
  if (edge) for (const s of [-1, 1]) { b.addBevelBox(0, 0.08, s * d / 2, w + 0.16, 0.18, 0.09, edge, WOOD, 0.02); b.addBevelBox(s * w / 2, 0.08, 0, 0.09, 0.18, d, mul(edge, 0.9), WOOD, 0.02); }
  for (let r = 0; r < rows; r++) {
    const z = -d / 2 + (r + 0.5) * rowD, wide = rowD * 0.36, ridge = 0.075, seg = Math.round(w * 3), rings = 6;
    // Raised row with a wobbly crest instead of a smooth sausage
    const at2 = (i, k) => { const x = -w / 2 + 0.07 + (i / seg) * (w - 0.14), v = (k / rings) * 2 - 1, e = i === 0 || i === seg ? 0.35 : 1, lump = 0.75 + rnd(i * 7 + k, r) * 0.5; return [x, 0.055 + Math.max(0, 1 - v * v) * ridge * lump * e, z + v * wide * (0.9 + rnd(i, r + 4) * 0.2)]; };
    b.surface('tanah', () => { for (let i = 0; i < seg; i++) for (let k = 0; k < rings; k++) { const A = at2(i, k), B = at2(i + 1, k), D = at2(i + 1, k + 1), E = at2(i, k + 1), t = 0.85 + rnd(i + k * 9, r) * 0.3; b.addTri(A, B, D, mul(soil, t), [0.96, 0, 0], [A[0], -9, A[2]]); b.addTri(A, D, E, mul(soil, t), [0.96, 0, 0], [A[0], -9, A[2]]); } });
    const n = Math.max(2, Math.round(w / (SPACING[crop] / Math.sqrt(Math.max(0.5, detail)))));
    for (let i = 0; i < n; i++) {
      const id = r * 53 + i, x = -w / 2 + 0.2 + (i * (w - 0.4)) / (n - 1) + (rnd(id, 1) - 0.5) * 0.05, k = rnd(id, 2);
      b.at([x, 0.11, z + (rnd(id, 3) - 0.5) * 0.07], { ry: k * TAU, s: 0.88 + rnd(id, 4) * 0.26 }, () => CROPS[crop](b, mul(vary(G, id, 3, 0.12), 0.88 + k * 0.28), id, { detail, gold: ripe }));
    }
  }
}
