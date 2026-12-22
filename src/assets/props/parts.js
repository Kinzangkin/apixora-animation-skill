// Small shared parts for the prop library: colour helpers, struts, windows, doors.
// 4th value = surface texture (src/engine/surfaces.js). 'auto' = wood grain on brown colours only.
export const W = [0.82, 0, 0, 'auto'], STONE_M = [0.9, 0, 0, 'batu'], METAL = [0.32, 0.6, 0], PAINT = [0.35, 0.1, 0], GLASS_M = [0.12, 0.3, 0];
export const C = { wood: [0.28, 0.16, 0.08], woodLight: [0.42, 0.27, 0.14], stone: [0.27, 0.27, 0.30], iron: [0.06, 0.07, 0.09], steel: [0.42, 0.46, 0.52], white: [0.74, 0.75, 0.76], cream: [0.68, 0.60, 0.47], glass: [1.0, 0.70, 0.34], cyan: [0.16, 0.85, 0.90], leaf: [0.13, 0.36, 0.11], soil: [0.15, 0.085, 0.05], rubber: [0.035, 0.035, 0.04] };
export const mul = (c, f) => c.map((v) => Math.min(1, v * f));
export const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
/** Deterministic 0..1 noise from an index: never Math.random in a mesh. */
export const rnd = (i, k = 0) => { const v = Math.sin(i * 127.1 + k * 311.7 + 1.3) * 43758.5453; return v - Math.floor(v); };

/** Straight round bar between any two points. */
export function strut(b, p, q, r, col, mat = METAL, segs = 8) {
  const d = q.map((v, i) => v - p[i]), len = Math.hypot(...d);
  // The cylinder is built along +z, then pitched and yawed onto the direction
  b.at(p.map((v, i) => (v + q[i]) / 2), { ry: Math.atan2(d[0], d[2]), rx: -Math.asin(d[1] / len) }, () => b.addCylinder(0, 0, 0, r, len, 'z', col, mat, segs));
}

/** Framed window on a wall facing +z. (x, y) = centre, z = wall surface. */
export function windowBox(b, x, y, z, w, h, { frame = C.wood, glass = C.glass, glow = 0.62, sill = true, cross = true } = {}) {
  b.addBevelBox(x, y, z + 0.02, w + 0.14, h + 0.14, 0.10, frame, W, 0.02);
  b.addBox(x, y, z + 0.075, w, h, 0.01, glass, [0.2, 0, glow]);
  if (cross) { b.addBox(x, y, z + 0.085, 0.03, h, 0.02, frame, W); b.addBox(x, y + h * 0.1, z + 0.085, w, 0.03, 0.02, frame, W); }
  if (sill) b.addBevelBox(x, y - h / 2 - 0.10, z + 0.08, w + 0.24, 0.07, 0.18, mul(frame, 1.5), W, 0.015);
}

/** Plank door facing +z with frame, hinges, knob and a step. */
export function doorBox(b, x, y, z, w, h, { frame = C.wood, col = [0.16, 0.30, 0.34], step = C.stone } = {}) {
  if (step) b.addBevelBox(x, y + 0.05, z + 0.24, w + 0.35, 0.12, 0.46, mul(step, 1.2), STONE_M, 0.03);
  b.addBevelBox(x, y + h / 2 + 0.06, z + 0.02, w + 0.18, h + 0.14, 0.12, frame, W, 0.025);
  for (let i = 0; i < 4; i++) b.addBevelBox(x + (i - 1.5) * (w / 4), y + h / 2 + 0.03, z + 0.08, w / 4 - 0.012, h, 0.05, mul(col, 0.88 + rnd(i, 3) * 0.28), W, 0.01);
  for (const k of [0.24, 0.78]) b.addBox(x - w * 0.12, y + h * k, z + 0.112, w * 0.62, 0.045, 0.012, C.iron, METAL);
  b.addSphere(x + w * 0.34, y + h * 0.48, z + 0.14, 0.035, 0.035, 0.035, [0.6, 0.42, 0.15], [0.25, 0.8, 0], 8, 6);
}

/** Flat ring around the y axis (trim, hoop, rail). */
export const ring = (b, y, r, t, col, mat = METAL, segs = 32) => b.addLathe(0, 0, [[r, y - t, mul(col, 0.6)], [r + t, y, col], [r, y + t, col]], segs, mat);
/** Porthole-style torus on a wall facing +z. */
export function torus(b, x, y, z, R, r, col, mat, segs = 24) {
  b.at([x, y, z], { rx: Math.PI / 2 }, () => b.addLathe(0, 0, [[R + r, 0, col], [R + r * 0.7, r * 0.8, col], [R - r * 0.7, r * 0.8, col], [R - r, 0, col]], segs, mat));
}
/** Solid disc facing +z. */
export const disc = (b, x, y, z, r, col, mat, segs = 24) => b.at([x, y, z], { rx: Math.PI / 2 }, () => b.addLathe(0, 0, [[r, 0, col], [r, 0.02, col], [0, 0.021, col]], segs, mat));
