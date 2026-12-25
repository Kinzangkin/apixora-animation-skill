// Trees. Every style is a function (b, o) in STYLES; o = { h, leaf, trunk, seed, detail }. Building blocks: plants_kit.js.
import { mul, rnd } from './parts.js';
import { crown, grow, roots, vary } from './plants_kit.js';

const BARK = [0.25, 0.155, 0.09];
const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k);

/** Trunk, limbs and crown masses shared by the broad-leaved trees. Returns the crown centres. */
function leafy(b, { h, trunk = BARK, seed, detail }, { col, fork = 0.42, limbs = 6, reach = 0.25, rise = 0.75, thick = 1, lean = 0.12, crownR = 0.14, flat = 0.8, leaves = {}, n = 230, mid = 0.62, rooty = 1, twist = 0.012 }) {
  const th = h * fork * (0.92 + rnd(seed, 11) * 0.16), lx = (rnd(seed, 1) - 0.5) * h * lean, lz = (rnd(seed, 2) - 0.5) * h * lean * 0.5, top = [lx, th, lz], K = h * thick, s = rnd(seed, 6) > 0.5 ? 1 : -1;
  b.addTube([[0, -0.05, 0], [h * twist * s * 0.5, h * 0.05, 0], [lx * 0.25 - h * twist * s, th * 0.42, h * twist * 0.6], [lx * 0.7 + h * twist * s * 0.4, th * 0.75, lz * 0.6], top], [K * 0.082, K * 0.056, K * 0.044, K * 0.040, K * 0.036], [mul(trunk, 0.6), trunk, trunk, trunk, trunk], undefined, 12);
  roots(b, { n: 6, r: K * 0.12 * rooty, thick: K * 0.026, col: mul(trunk, 0.75), seed });
  const tips = [];
  for (let i = 0; i < limbs; i++) { // main limbs all around, the last one goes straight up
    const a = (i / (limbs - 1)) * Math.PI * 2 + seed * 1.3 + rnd(i, seed + 12) * 0.5, up = i === limbs - 1;
    tips.push(...grow(b, { from: [lx * (up ? 1 : 0.8), th * (up ? 0.98 : 0.74 + i * 0.05), lz * 0.8], dir: up ? [0.1, 1, 0] : [Math.cos(a), rise + rnd(i, seed) * 0.4, Math.sin(a)], len: h * (up ? 0.24 : reach + rnd(i, seed + 3) * 0.07), r: K * 0.025, col: trunk, levels: 2, split: 2, seed: seed * 7 + i }));
  }
  tips.forEach((t, i) => {
    const r = h * (crownR + rnd(i, seed + 5) * 0.05), hi = Math.min(1, Math.max(0, (t.p[1] / h - 0.5) * 2.2));
    crown(b, { center: t.p, r: [r, r * flat, r], n, len: h * 0.058, wid: h * 0.030, col: mul(vary(col, i, seed), 0.80 + hi * 0.35), whole: [lx, h * mid, 0], detail, seed: seed * 13 + i, ...leaves });
  });
  return tips;
}

/** Broad leafy tree: bent trunk, real branches, a crown made of uneven leaf masses. The quality reference for the other styles. */
const rimbun = (b, o) => leafy(b, o, { col: o.leaf || [0.17, 0.42, 0.10] });

/** Mango: low round crown, long dark hanging leaves, ripe fruit on stalks. */
function mangga(b, o) {
  const { h, leaf, seed, detail } = o;
  const tips = leafy(b, o, { col: leaf || [0.085, 0.27, 0.075], fork: 0.34, reach: 0.27, rise: 0.8, crownR: 0.145, flat: 0.92, mid: 0.55, n: 208, leaves: { len: h * 0.082, wid: h * 0.023, hang: 0.95 } });
  tips.forEach((t, i) => { // fruit hangs just below the outer leaves
    if (rnd(i, seed + 20) > 0.8) return;
    const a = Math.atan2(t.p[2], t.p[0]) + (rnd(i, seed + 21) - 0.5) * 1.2, r = h * 0.15, p = [t.p[0] + Math.cos(a) * r, t.p[1] - h * 0.02, t.p[2] + Math.sin(a) * r];
    for (let k = 0; k < 2; k++) { const q = add(p, [k * h * 0.035, -h * (0.075 + k * 0.03), k * h * 0.015]); b.addTube([p, q], h * 0.003, [0.2, 0.3, 0.08], undefined, 4); b.at(add(q, [0, -h * 0.022, 0]), { rz: 0.3 }, () => b.addSphere(0, 0, 0, h * 0.019, h * 0.027, h * 0.018, k ? [0.80, 0.30, 0.05] : [0.78, 0.52, 0.06], [0.45, 0, 0], 9, 7)); }
  });
}

/** Banyan: very wide crown on a bundle of fused stems, aerial roots reaching the ground. */
function beringin(b, o) {
  const { h, trunk = [0.23, 0.17, 0.12], leaf, seed } = o;
  for (let i = 0; i < 6; i++) { // fused stems around the trunk
    const a = i * 1.047 + seed, k = h * (0.055 + rnd(i, seed) * 0.02), c = [Math.cos(a), Math.sin(a)];
    b.addTube([[c[0] * k * 2.2, -0.04, c[1] * k * 2.2], [c[0] * k * 1.1, h * 0.09, c[1] * k * 1.1], [c[0] * k * 0.8, h * 0.22, c[1] * k * 0.8], [c[0] * k * 0.35, h * 0.40, c[1] * k * 0.35]], [h * 0.045, h * 0.032, h * 0.026, h * 0.012], mul(trunk, 0.75 + rnd(i, 3) * 0.35), undefined, 8);
  }
  const tips = leafy(b, { ...o, trunk }, { col: leaf || [0.12, 0.33, 0.10], fork: 0.36, limbs: 8, reach: 0.31, rise: 0.42, thick: 1.35, lean: 0.05, crownR: 0.150, flat: 0.74, mid: 0.50, rooty: 1.5, n: 150, leaves: { len: h * 0.068, wid: h * 0.037, hang: 0.7, core: 0.66 } });
  tips.forEach((t, i) => { for (let k = 0; k < 2; k++) { // some roots reach the soil and thicken, others still hang
    const x = t.p[0] * (0.62 + k * 0.32) + (rnd(i, k + seed) - 0.5) * h * 0.09, z = t.p[2] * (0.62 + k * 0.32) + (rnd(i, k + 5 + seed) - 0.5) * h * 0.09, y = t.p[1] - h * 0.02, down = rnd(i, k * 3 + seed) > 0.5, end = down ? -0.03 : h * (0.12 + rnd(i, k + 9) * 0.2), w = h * (down ? 0.0075 : 0.0035);
    b.addTube([[x, y, z], [x + h * 0.012, (y + end) * 0.55, z], [x + (rnd(k, i) - 0.5) * h * 0.03, end, z]], [w * 0.6, w * 0.8, down ? w * 1.7 : w * 0.3], mul(trunk, 1.15), undefined, 5);
  } });
}

/** Cherry tree: dark crooked trunk forking low, flat clouds of blossom, petals on the ground. */
function sakura(b, o) {
  const { h, leaf, trunk = [0.15, 0.085, 0.07], seed, detail } = o, c = leaf || [0.86, 0.42, 0.54];
  leafy(b, { ...o, trunk }, { col: c, fork: 0.30, reach: 0.33, rise: 0.72, lean: 0.22, twist: 0.018, crownR: 0.135, flat: 0.66, mid: 0.58, n: 215, leaves: { len: h * 0.044, wid: h * 0.040, hang: 0.12, base: 0.76, core: 0.72, coreTone: 0.60 } });
  for (let i = 0; i < Math.round(70 * detail); i++) { const a = i * 2.4 + seed, d = Math.sqrt(rnd(i, seed)) * h * 0.36, y = rnd(i, 2) * 6.28; b.addLeaf([Math.cos(a) * d, 0.012, Math.sin(a) * d], [Math.cos(y), 0.05, Math.sin(y)], h * 0.018, h * 0.015, mul(c, 0.9 + rnd(i, 3) * 0.25), { base: 0.85, droop: 0, flex: 0 }); }
}

/** Conifer: straight trunk, whorls of drooping boughs covered in needles, longest at the bottom. */
function pinus(b, { h, leaf, trunk = [0.22, 0.13, 0.08], seed, detail }) {
  const c = leaf || [0.055, 0.21, 0.115], lean = (rnd(seed, 1) - 0.5) * h * 0.05, wide = 0.86 + rnd(seed, 2) * 0.3, y0 = h * (0.13 + rnd(seed, 3) * 0.08), at = (y) => [lean * (y / h) ** 2, y, 0];
  b.addTube([[0, -0.05, 0], at(h * 0.05), at(h * 0.4), at(h * 0.75), at(h * 0.97)], [h * 0.055, h * 0.036, h * 0.027, h * 0.015, h * 0.004], [mul(trunk, 0.6), trunk, trunk, trunk, trunk], undefined, 10);
  roots(b, { n: 5, r: h * 0.075, thick: h * 0.018, col: mul(trunk, 0.75), seed });
  const rows = 11, big = 1 / Math.sqrt(Math.max(0.2, detail));
  for (let j = 0; j < rows; j++) {
    const u = j / (rows - 1), y = y0 + (h * 0.93 - y0) * u ** 0.92, len = h * (0.32 * (1 - u) ** 0.85 + 0.035) * wide * (0.88 + rnd(j, seed + 4) * 0.24), m = Math.round(9 - u * 4);
    for (let i = 0; i < m; i++) {
      const a = (i / m) * Math.PI * 2 + j * 1.1 + seed + rnd(i, j + seed) * 0.35, L = len * (0.82 + rnd(i, j + seed + 1) * 0.32), d = [Math.cos(a), Math.sin(a)], o = at(y), tip = u > 0.8 ? 0.5 : 0.10;
      const pt = (k) => [o[0] + d[0] * L * k, y + L * (tip * k - (u > 0.8 ? 0 : 0.52) * k * k + (u > 0.8 ? 0 : 0.16) * k ** 4), d[1] * L * k];
      b.addTube([pt(0), pt(0.5), pt(0.92)], [h * 0.008, h * 0.005, h * 0.002], trunk, undefined, 4);
      const n = Math.max(5, Math.round((8 + (L / h) * 62) * detail)), center = add(o, [0, -L * 0.7, 0]), tone = vary(c, i + j * 9, seed, 0.12);
      for (let k = 0; k < n; k++) { // needle sprays alternate left, right and on top of the bough
        const f = 0.12 + (k / (n - 1)) * 0.86, s = [1, -1, 0][k % 3], p = pt(f), q = L * 0.10 + h * 0.050 * (1.15 - f * 0.4), dir = [d[0] * 0.75 - d[1] * s * 0.8, s ? -0.20 : 0.22, d[1] * 0.75 + d[0] * s * 0.8];
        b.addLeaf(p, dir, q * Math.sqrt(big), h * 0.017 * big, mul(tone, 0.72 + f * 0.62 + (s ? 0 : 0.18) + (rnd(k, i + j) - 0.5) * 0.2), { center, base: 0.5, droop: 0.22, fold: 0.5, flex: 0.02 * f, phase: j + i });
      }
    }
    b.addLeafCore([at(y)[0], y - len * 0.16, 0], [len * 0.36, h * 0.055, len * 0.36], mul(c, 0.30), { center: at(y - len), seed: seed + j, segs: 9, rings: 4 });
  }
  for (let i = 0; i < 5; i++) b.addLeaf(at(h * 0.93), i ? [Math.cos(i * 1.6) * 0.5, 1, Math.sin(i * 1.6) * 0.5] : [0, 1, 0], h * (i ? 0.06 : 0.08), h * 0.014, mul(c, 1.35), { center: at(h * 0.8), droop: 0 });
}

/** Coconut palm: ringed leaning trunk, arching fronds with hanging leaflets, a bunch of coconuts. */
function kelapa(b, { h, leaf, trunk = [0.34, 0.25, 0.16], seed, detail }) {
  const c = leaf || [0.15, 0.38, 0.09], a0 = rnd(seed, 1) * 6.28, bow = h * (0.10 + rnd(seed, 2) * 0.17), H = h * 0.84, P = [], R = [], K = [], rings = 22;
  const stem = (u) => [Math.cos(a0) * bow * u ** 1.8, H * u, Math.sin(a0) * bow * u ** 1.8 * 0.5];
  for (let i = 0; i <= rings * 2; i++) { const u = i / (rings * 2), r = h * (0.026 + 0.028 * Math.exp(-u * 11) - u * 0.007); P.push(add(stem(u), [0, i ? 0 : -0.05, 0])); R.push(i % 2 ? r * 1.10 : r * 0.96); K.push(mul(trunk, (i % 2 ? 1.12 : 0.72) * (0.8 + u * 0.3))); }
  b.addTube(P, R, K, undefined, 9);
  const top = stem(1), n = 13 + Math.round(rnd(seed, 3) * 3), big = 1 / Math.sqrt(Math.max(0.2, detail));
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + seed, el = 1.05 - (i / n) * 1.35, L = h * (0.40 + rnd(i, seed) * 0.08), d = [Math.cos(a), 0, Math.sin(a)], s = [-d[2], 0, d[0]], sag = 0.62 + rnd(i, seed + 1) * 0.25;
    const pt = (u) => [0, 1, 2].map((j) => top[j] + d[j] * L * u * Math.cos(el * 0.8) + (j === 1 ? L * (Math.sin(el) * u * 1.05 - sag * u * u) + h * 0.01 : 0));
    const tone = i > n - 3 ? [c[0] * 2.4, c[1] * 1.0, c[2] * 0.8] : vary(c, i, seed); // the oldest fronds turn yellow
    b.addTube([0, 0.25, 0.5, 0.75, 1].map(pt), [h * 0.010, h * 0.007, h * 0.005, h * 0.003, h * 0.001], mul(tone, 1.25), [0.7, 0, 0, 'polos'], 5);
    const m = Math.round(26 * detail);
    for (let k = 0; k < m; k++) {
      const u = 0.12 + (k / (m - 1)) * 0.87, p = pt(u), q = h * 0.155 * Math.sin(Math.PI * Math.min(0.97, 0.16 + u * 0.80)) + h * 0.022, fw = add(pt(Math.min(1, u + 0.05)), pt(u - 0.05), -1), fl = Math.hypot(...fw);
      for (const side of [-1, 1]) b.addLeaf(p, [0, 1, 2].map((j) => s[j] * side * 0.85 + (fw[j] / fl) * (0.55 + u * 0.7) - (j === 1 ? 0.30 : 0)), q, h * 0.0115 * big, mul(tone, (0.85 + u * 0.4) * (0.9 + rnd(k, i) * 0.2)), { droop: 0.42, fold: 0.6, base: 0.7, flex: 0.02 + u * 0.05, phase: i + u, center: add(top, [0, -h * 0.35, 0]) });
    }
  }
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + seed, k = h * (0.036 + (i % 2) * 0.010); b.at(add(top, [Math.cos(a) * k, -h * (0.030 + (i % 2) * 0.024), Math.sin(a) * k]), { rz: Math.cos(a) * 0.4 }, () => b.addSphere(0, 0, 0, h * 0.027, h * 0.032, h * 0.027, i % 3 ? [0.30, 0.38, 0.08] : [0.42, 0.22, 0.07], [0.5, 0, 0], 11, 8)); }
}

/** Banana plant: green layered stem, huge torn leaves, a hanging bunch with its purple heart, a young shoot. */
function pisang(b, { h, leaf, trunk = [0.30, 0.36, 0.12], seed, detail }) {
  const c = leaf || [0.19, 0.46, 0.09];
  const plant = (x, z, H, sd, fruit) => {
    const lean = (rnd(sd, 1) - 0.5) * H * 0.14, sh = H * 0.56, top = [x + lean, sh, z];
    b.addTube([[x, -0.04, z], [x + lean * 0.1, H * 0.06, z], [x + lean * 0.4, sh * 0.5, z], top], [H * 0.058, H * 0.050, H * 0.040, H * 0.026], [mul(trunk, 0.6), trunk, mul(trunk, 1.1), mul(c, 1.1)], [0.6, 0, 0, 'polos'], 12);
    for (let i = 0; i < 6; i++) { const a = i * 2.1 + sd, y = sh * (0.02 + i * 0.09), k = H * (0.053 - i * 0.002), d = [Math.cos(a), Math.sin(a)], bx = (yy) => x + lean * (yy / sh) ** 1.4 * 0.9; b.addRibbon([[bx(y) + d[0] * k, y, z + d[1] * k], [bx(y + sh * 0.25) + d[0] * k * 0.93, y + sh * 0.25, z + d[1] * k * 0.93], [bx(y + sh * 0.5) + d[0] * k * 0.74, y + sh * 0.5, z + d[1] * k * 0.74]], [H * 0.06, H * 0.045, H * 0.012], i % 3 === 1 ? [0.34, 0.20, 0.08] : mul(trunk, 1.35), { side: [-d[1], 0, d[0]], flex: 0, center: [bx(y), y + sh * 0.2, z] }); }
    const n = 8 + Math.round(rnd(sd, 4) * 2);
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996 + sd, el = 1.30 - (i / n) * 0.95, L = H * (0.48 + rnd(i, sd) * 0.10), d = [Math.cos(a), 0, Math.sin(a)], s = [-d[2], 0, d[0]], sag = 0.42 + (i / n) * 0.55, wide = H * 0.125;
      const pt = (u) => [0, 1, 2].map((j) => top[j] + d[j] * L * u * (Math.cos(el) * 0.75 + u * 0.38) + (j === 1 ? L * (Math.sin(el) * u - sag * u * u * u) - H * 0.02 : 0));
      const tone = i === n - 1 ? [c[0] * 2.2, c[1] * 0.85, c[2]] : vary(c, i, sd, 0.2);
      b.addTube([0, 0.2, 0.45, 0.7, 1].map(pt), [H * 0.014, H * 0.010, H * 0.007, H * 0.004, H * 0.001], [0.42, 0.56, 0.20], [0.6, 0, 0, 'polos'], 6);
      const m = Math.max(9, Math.round(20 * Math.sqrt(detail))), step = 0.80 / m;
      for (let k = 0; k < m; k++) for (const side of [-1, 1]) { // each half blade = parallel strips; some gaps are torn open
        const u = 0.20 + k * step, tear = rnd(k * 2 + (side > 0), i + sd), w = wide * Math.sin(Math.PI * Math.min(0.985, 0.13 + (k / m) * 0.86)) ** 0.62 * (0.9 + tear * 0.2), p = pt(u + step / 2), fw = add(pt(u + step), pt(u), -1), fl = Math.hypot(...fw), fd = fw.map((v) => v / fl), drop = 0.10 + (tear > 0.72 ? 0.55 : 0.12) + u * 0.12;
        const q = (f) => [0, 1, 2].map((j) => p[j] + s[j] * side * w * f + fd[j] * w * f * 0.28 + (j === 1 ? w * (0.16 * f - drop * f * f) : 0)), wd = fl * (tear > 0.72 ? 0.86 : 1.06), t = mul(tone, 0.86 + (k % 2) * 0.10 + tear * 0.16);
        b.addRibbon([q(0), q(0.5), q(1)], [wd, wd, wd * 0.8], [mul(t, 0.85), t, mul(t, 1.12)], { side: fd, flex: 0.035, phase: i + tear, center: add(top, [0, -H * 0.5, 0]) });
      }
    }
    b.addTube([add(top, [0, -0.02, 0]), add(top, [0.01, H * 0.16, 0]), add(top, [0.03, H * 0.33, 0.01])], [H * 0.013, H * 0.015, H * 0.002], mul(c, 1.6), [0.6, 0, 0, 'polos'], 7); // rolled young leaf
    if (!fruit) return;
    const fa = 1.15 + (rnd(sd, 7) - 0.5) * 1.2, f = [Math.cos(fa), Math.sin(fa)], st = [[0, 0, 0], [0.07, 0.05, 0], [0.135, -0.01, 0], [0.15, -0.12, 0], [0.15, -0.30, 0]].map(([r, y]) => [top[0] + f[0] * r * H, top[1] + y * H, top[2] + f[1] * r * H]);
    b.addTube(st, H * 0.009, [0.28, 0.40, 0.10], [0.6, 0, 0, 'polos'], 6);
    for (let row = 0; row < 4; row++) for (let k = 0; k < 9; k++) { const a = k * 0.698 + row * 0.35, d = [Math.cos(a), Math.sin(a)], o = add(st[3], [0, H * (0.055 - row * 0.043), 0]), r = H * (0.040 - row * 0.004), g = mul(row < 2 ? [0.80, 0.60, 0.07] : [0.50, 0.56, 0.09], 0.88 + (k % 2) * 0.2); b.addTube([[0.2, 0], [0.75, -0.10], [1.1, 0.35], [1.12, 0.85]].map(([q, y]) => [o[0] + d[0] * r * q, o[1] + r * y, o[2] + d[1] * r * q]), [H * 0.004, H * 0.0095, H * 0.0095, H * 0.003], g, [0.45, 0, 0, 'polos'], 6); }
    b.addLathe(st[4][0], st[4][2], [[0, 0], [0.013, 0.018], [0.020, 0.042], [0.014, 0.068], [0.004, 0.085]].map(([r, y]) => [r * H, st[4][1] - H * 0.075 + y * H, mul([0.34, 0.06, 0.13], 0.8 + y * 5)]), 12, [0.5, 0, 0]);
  };
  plant(0, 0, h, seed, true);
  const a = 2.6 + rnd(seed, 9) * 1.6; plant(Math.cos(a) * h * 0.17, Math.sin(a) * h * 0.13, h * (0.42 + rnd(seed, 10) * 0.16), seed + 31, false);
}

/** Bamboo clump: jointed culms that arch outward, twigs with narrow leaves at the upper nodes. */
function bambu(b, { h, leaf, trunk = [0.34, 0.46, 0.13], seed, detail }) {
  const c = leaf || [0.22, 0.46, 0.10], n = 11 + Math.round(rnd(seed, 1) * 4), big = 1 / Math.sqrt(Math.max(0.2, detail));
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + seed, d = Math.sqrt((i + 0.3) / n) * h * 0.13, H = h * (0.72 + rnd(i, seed) * 0.30), out = h * (0.05 + rnd(i, seed + 1) * 0.14), nodes = 11, r = h * (0.013 + rnd(i, seed + 2) * 0.005);
    const pt = (u) => [Math.cos(a) * (d + out * u ** 2.2), H * (u - 0.05 * u ** 4), Math.sin(a) * (d + out * u ** 2.2)], P = [], R = [], K = [], tone = i % 4 === 3 ? [trunk[0] * 1.45, trunk[1] * 1.05, trunk[2]] : mul(trunk, 0.8 + rnd(i, 5) * 0.35);
    for (let k = 0; k <= nodes; k++) { const u = k / nodes, w = r * (1 - u * 0.72); for (const [o, f, t] of [[0, 0.96, 0.95], [0.10, 1.22, 1.5], [0.20, 0.98, 0.62]]) { if (k === nodes && o) break; P.push(pt(u + o / nodes)); R.push(w * f); K.push(mul(tone, t)); } } // swollen pale joint, dark line under it
    b.addTube(P, R, K, [0.45, 0, 0, 'polos'], 7);
    for (let k = 4; k <= nodes; k++) for (let j = 0; j < 2; j++) {
      const p = pt(Math.min(1, k / nodes + 0.01)), q = a + k * 2.4 + j * 2.7 + rnd(k, i) * 0.8, L = h * (0.095 + rnd(k, i + j) * 0.07), e = [p[0] + Math.cos(q) * L, p[1] + L * 0.28, p[2] + Math.sin(q) * L], m = [0, 1, 2].map((v) => (p[v] + e[v]) / 2 + (v === 1 ? L * 0.12 : 0));
      b.addTube([p, m, e], [h * 0.0035, h * 0.0025, h * 0.001], tone, [0.6, 0, 0, 'polos'], 4);
      const g = Math.max(4, Math.round(8.5 * detail));
      for (let v = 0; v < g; v++) { const f = v / (g - 1), o = f < 0.5 ? add(p, add(m, p, -1), f * 2) : add(m, add(e, m, -1), f * 2 - 1), w = q + (v % 2 ? 1 : -1) * (0.75 - f * 0.6); b.addLeaf(o, [Math.cos(w), -0.35 - rnd(v, k) * 0.45, Math.sin(w)], h * 0.075 * big ** 0.7 * (0.8 + rnd(v, i) * 0.4), h * 0.0135 * big, mul(vary(c, v + k * 7, seed + i, 0.14), 0.68 + (k / nodes) * 0.5), { center: [0, h * 0.5, 0], base: 0.7, droop: 0.25, flex: 0.05, phase: i + k * 0.4 }); }
    }
  }
}

/** Handful of leaves for hills far away: reads as a tree, costs almost nothing. */
export const farTree = (b, p, r, col, seed) => crown(b, { center: p, r: [r, r * 0.9, r], n: 22, len: r * 0.75, wid: r * 0.42, col, seed, flex: 0 });

/** Lontar (Borassus): straight grey trunk, round head of stiff fan leaves, a skirt of dead ones. The palm of the dry Lesser Sunda savanna. */
function lontar(b, { h, leaf, trunk = [0.23, 0.195, 0.16], seed, detail }) {
  const c = leaf || [0.22, 0.34, 0.12], H = h * 0.80, lean = (rnd(seed, 1) - 0.5) * h * 0.07, P = [], R = [], K = [], n = 26;
  for (let i = 0; i <= n; i++) { const u = i / n; P.push([lean * u * u, H * u - (i ? 0 : 0.05), 0]); R.push(h * (0.024 + 0.022 * Math.exp(-u * 9) + 0.006 * Math.exp(-(((u - 0.6) / 0.2) ** 2))) * (i % 2 ? 1.06 : 0.97)); K.push(mul(trunk, (i % 2 ? 1.12 : 0.78) * (0.85 + u * 0.25))); }
  b.addTube(P, R, K, undefined, 11);
  const top = [lean, H, 0], m = Math.round(26 * Math.max(0.6, detail)), jari = Math.max(9, Math.round(17 * detail));
  for (let i = 0; i < m; i++) {
    const a = i * 2.39996 + seed, el = 1.35 - (i / m) * 2.25, kering = i > m - 7, L = h * (0.115 + rnd(i, seed) * 0.03), d = [Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)], q = top.map((v, j) => v + d[j] * L), s = [-Math.sin(a), 0, Math.cos(a)];
    const up = [d[1] * -Math.cos(a), Math.cos(el), d[1] * -Math.sin(a)], tone = kering ? [0.36, 0.25, 0.12] : vary(c, i, seed), r = h * (0.135 + rnd(i, seed + 2) * 0.02) * (kering ? 0.8 : 1);
    b.addTube([top, q], [h * 0.006, h * 0.004], mul(tone, 1.2), [0.7, 0, 0, 'polos'], 5);
    for (let k = 0; k < jari; k++) { const f = (k / (jari - 1) - 0.5) * 3.7; b.addLeaf(q, [0, 1, 2].map((j) => d[j] * Math.cos(f) + s[j] * Math.sin(f) + up[j] * 0.10 * Math.cos(f * 2)), r * (0.82 + 0.18 * Math.cos(f)), (r * 5.2) / jari, mul(tone, 0.85 + rnd(k, i) * 0.3), { up, fold: 0.7, droop: kering ? 0.5 : 0.16, base: 0.75, flex: 0.03, phase: i, center: top }); }
  }
  for (let i = 0; i < 7; i++) { const a = i * 0.9 + seed; b.at([lean + Math.cos(a) * h * 0.035, H - h * 0.035 - (i % 2) * h * 0.02, Math.sin(a) * h * 0.035], {}, () => b.addSphere(0, 0, 0, h * 0.018, h * 0.018, h * 0.018, [0.075, 0.045, 0.045], [0.45, 0, 0], 10, 8)); }
}

const STYLES = { lontar, rimbun, bulat: rimbun, mangga, beringin, sakura, pinus, kelapa, pisang, bambu };

export function pohon(b, { style = 'rimbun', h = 3.2, leaf = undefined, trunk = undefined, seed = 1, detail = 1 } = {}) {
  STYLES[style](b, { h, leaf: leaf || undefined, trunk: trunk || undefined, seed, detail });
}
