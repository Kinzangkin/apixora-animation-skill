import { C, W, STONE_M, METAL, PAINT, mul, rnd, strut, ring, torus, disc } from './parts.js';

export function panelSurya(b, { w = 1.7, d = 1.05, tilt = 0.6, cell = [0.025, 0.065, 0.19], frame = C.steel, trim = null } = {}) {
  b.addBevelBox(0, 0.06, 0, 0.7, 0.12, 0.5, C.stone, STONE_M, 0.03); b.addLathe(0, 0, [[0.09, 0.1, mul(frame, 0.6)], [0.06, 0.2, frame], [0.055, 0.86, frame]], 14, METAL);
  strut(b, [0, 0.45, 0], [0, 0.72, 0.28], 0.025, frame);
  b.at([0, 0.98, 0], { rx: tilt }, () => {
    b.addBevelBox(0, 0, 0, w, 0.06, d, frame, METAL, 0.015);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { const x = (i - 2) * ((w - 0.08) / 5), z = (j - 1) * ((d - 0.08) / 3); b.addBox(x, 0.034, z, (w - 0.08) / 5 - 0.018, 0.012, (d - 0.08) / 3 - 0.018, mul(cell, 0.8 + rnd(i, j) * 0.7), [0.12, 0.35, 0.02]); for (const k of [-1, 1]) b.addBox(x + k * 0.07, 0.042, z, 0.005, 0.003, (d - 0.08) / 3 - 0.02, C.steel, METAL); }
    if (trim) b.addBox(0, 0.0, d / 2 + 0.005, w * 0.96, 0.025, 0.012, trim, [0.2, 0, 1.4]);
  });
}

export function kincirTiang(b, { h = 5, col = C.white, trim = C.cyan } = {}) {
  b.addLathe(0, 0, [[0.45, 0, mul(C.stone, 0.6)], [0.45, 0.14, C.stone], [0.27, 0.2, mul(col, 0.6)], [0.22, 0.5, col], [0.11, h - 0.1, col], [0.14, h - 0.08, C.steel], [0.14, h, C.steel]], 24, PAINT);
  ring(b, h * 0.30, 0.19, 0.02, trim, [0.2, 0, 1.3], 24); b.addBevelBox(0, 0.62, 0.21, 0.24, 0.5, 0.05, C.steel, METAL, 0.02);
  b.addSphere(0, h + 0.13, -0.10, 0.19, 0.18, 0.46, col, PAINT, 18, 12); b.addCylinder(0, h + 0.13, 0.32, 0.12, 0.10, 'z', C.steel, METAL, 16); b.addBevelBox(0, h + 0.36, -0.34, 0.03, 0.18, 0.2, trim, [0.3, 0, 0.8], 0.01);
}
/** Separate mesh. Origin = hub; place it at [x, h + 0.13, z + 0.42] of the mast and spin it about z. */
export function kincirBaling(b, { r = 1.9, n = 3, col = C.white, tip = [0.66, 0.16, 0.10] } = {}) {
  b.addSphere(0, 0, 0.02, 0.15, 0.15, 0.2, C.steel, PAINT, 14, 10);
  for (let k = 0; k < n; k++) b.at([0, 0, 0], { rz: (k / n) * Math.PI * 2 }, () => { // twisted, tapered aerofoil
    const M = 10, sec = (j) => { const u = j / M, y = 0.1 + u * (r - 0.1), wd = (u < 0.18 ? 0.05 + u * 0.75 : 0.185 * (1 - (u - 0.18) * 0.85)), tw = 0.55 * (1 - u); return [[-wd * 0.3, y, wd * 0.3 * tw + 0.018], [wd * 0.8, y, -wd * 0.8 * tw], [-wd * 0.3, y, wd * 0.3 * tw - 0.018]]; };
    for (let j = 0; j < M; j++) { const p = sec(j), q = sec(j + 1), c = j === M - 2 ? tip : col; b.addTri(p[0], p[1], q[1], c, PAINT, [0, p[0][1], -5]); b.addTri(p[0], q[1], q[0], c, PAINT, [0, p[0][1], -5]); b.addTri(p[2], p[1], q[1], mul(c, 0.8), PAINT, [0, p[0][1], 5]); b.addTri(p[2], q[1], q[2], mul(c, 0.8), PAINT, [0, p[0][1], 5]); b.addTri(p[0], p[2], q[2], c, PAINT, [5, p[0][1], 0]); b.addTri(p[0], q[2], q[0], c, PAINT, [5, p[0][1], 0]); }
  });
}

export function antena(b, { h = 2.6, col = C.white, trim = [1, 0.22, 0.16] } = {}) {
  b.addBevelBox(0, 0.1, 0, 0.8, 0.2, 0.7, C.stone, STONE_M, 0.03); b.addBevelBox(0.24, 0.42, 0.18, 0.3, 0.46, 0.22, C.steel, METAL, 0.03);
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5, g = i * 2.094 + 2.594; const P = (y, q) => [Math.cos(q) * 0.24 * (1 - y / (h * 1.5)), y + 0.15, Math.sin(q) * 0.24 * (1 - y / (h * 1.5))]; strut(b, P(0, a), P(h, a), 0.025, C.steel); for (let k = 0; k < 6; k++) strut(b, P((k * h) / 6, a), P(((k + 1) * h) / 6, g), 0.012, C.steel, METAL, 5); }
  b.at([0, h * 0.82, 0.16], { rx: -0.45, ry: 0.35 }, () => { b.at([0, 0, 0], { rx: Math.PI / 2 }, () => { const p = []; for (let i = 0; i <= 7; i++) { const u = i / 7; p.push([0.03 + u * 0.72, u * u * 0.24, i % 2 ? col : mul(col, 0.92)]); } p.push([0.77, 0.27, C.steel], [0.73, 0.25, mul(col, 0.8)]); b.addLathe(0, 0, p, 32, PAINT); }); for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.52; strut(b, [Math.cos(a) * 0.6, Math.sin(a) * 0.6, 0.18], [0, 0, 0.58], 0.012, C.steel, METAL, 5); } b.addSphere(0, 0, 0.58, 0.06, 0.06, 0.08, C.iron, METAL, 10, 7); });
  b.addCylinder(0, h + 0.4, 0, 0.015, 0.55, 'y', C.steel, METAL, 6); b.addSphere(0, h + 0.7, 0, 0.055, 0.055, 0.055, trim, [0.1, 0, 2.0], 9, 7);
}

/** Emitter pedestal. The world draws life.hologram(draw, t, [x, 1.5, z]) above it. */
export function papanHolo(b, { r = 0.42, col = C.white, trim = C.cyan } = {}) {
  b.addLathe(0, 0, [[r + 0.1, 0, mul(col, 0.4)], [r + 0.1, 0.07, mul(col, 0.8)], [r * 0.7, 0.13, col], [r * 0.45, 0.42, col], [r * 0.55, 0.62, col], [r, 0.78, col], [r, 0.86, C.steel], [r * 0.86, 0.88, C.iron], [r * 0.84, 0.84, C.iron]], 32, PAINT);
  b.addLathe(0, 0, [[r * 0.84, 0.845, C.iron], [r * 0.62, 0.85, trim], [r * 0.5, 0.86, C.iron], [r * 0.24, 0.865, trim], [0, 0.87, trim]].map((p, i) => [...p, i % 2 ? [0.2, 0, 1.3] : METAL]), 32); ring(b, 0.82, r, 0.02, trim, [0.2, 0, 1.5]);
  b.at([0, 0.56, r * 0.62], { rx: -0.5 }, () => { b.addBevelBox(0, 0, 0, 0.32, 0.2, 0.05, C.iron, METAL, 0.015); for (let i = 0; i < 6; i++) b.addBox(-0.09 + (i % 3) * 0.09, i < 3 ? 0.035 : -0.035, 0.03, 0.05, 0.035, 0.01, i % 4 === 1 ? [1, 0.55, 0.2] : trim, [0.2, 0, 1.0]); });
}

/** Hovering quadcopter centred on the origin (not on the ground). */
export function drone(b, { col = C.white, trim = C.cyan, cargo = false } = {}) {
  b.addSphere(0, 0, 0, 0.23, 0.12, 0.27, col, PAINT, 20, 12); b.addSphere(0, 0.055, 0.02, 0.15, 0.10, 0.17, C.iron, [0.08, 0.5, 0], 16, 10);
  b.addSphere(0, -0.06, 0.2, 0.07, 0.07, 0.07, C.iron, METAL, 12, 8); b.addSphere(0, -0.06, 0.255, 0.035, 0.035, 0.025, trim, [0.1, 0, 2.0], 10, 7);
  for (const x of [-1, 1]) for (const z of [-1, 1]) { const p = [x * 0.42, 0.06, z * 0.38]; strut(b, [x * 0.14, 0, z * 0.14], p, 0.03, mul(col, 0.85), PAINT, 8); b.addLathe(p[0], p[2], [[0.05, 0.02, C.iron], [0.05, 0.10, C.iron], [0, 0.12, C.steel]], 12, METAL); b.addLathe(p[0], p[2], [[0.205, 0.05, trim, [0.2, 0, 0.9]], [0.225, 0.065, trim, [0.2, 0, 0.9]], [0.22, 0.10, col], [0.20, 0.10, col], [0.20, 0.05, col]], 26, PAINT); for (let k = 0; k < 2; k++) b.at([p[0], 0.115, p[2]], { ry: k * 1.571 + x + z }, () => b.addBox(0, 0, 0, 0.36, 0.006, 0.03, C.steel, METAL)); }
  for (const s of [-1, 1]) { strut(b, [s * 0.12, -0.08, 0.1], [s * 0.17, -0.22, 0.12], 0.012, C.steel, METAL, 6); strut(b, [s * 0.12, -0.08, -0.1], [s * 0.17, -0.22, -0.12], 0.012, C.steel, METAL, 6); strut(b, [s * 0.17, -0.22, -0.2], [s * 0.17, -0.22, 0.2], 0.014, C.steel, METAL, 6); }
  if (cargo) { b.addBevelBox(0, -0.30, 0, 0.3, 0.22, 0.28, C.woodLight, W, 0.02); b.addBox(0, -0.30, 0, 0.05, 0.226, 0.286, trim, [0.4, 0, 0.3]); }
}

export function robotKecil(b, { col = [0.72, 0.43, 0.06], trim = C.cyan, tool = true } = {}) {
  for (const s of [-1, 1]) { b.addBevelBox(s * 0.3, 0.16, 0, 0.17, 0.26, 0.62, C.rubber, W, 0.07); for (let i = 0; i < 7; i++) b.addBox(s * 0.3, 0.295, -0.24 + i * 0.08, 0.18, 0.02, 0.03, mul(C.rubber, 2), W); for (const z of [-0.18, 0, 0.18]) b.at([s * 0.385, 0.16, z], { ry: s * 1.571 }, () => disc(b, 0, 0, 0, 0.075, C.steel, METAL, 14)); }
  b.addBevelBox(0, 0.5, 0, 0.5, 0.42, 0.46, col, PAINT, 0.07); b.addBevelBox(0, 0.31, 0, 0.44, 0.08, 0.5, C.iron, METAL, 0.02); b.addBevelBox(0, 0.5, 0.235, 0.28, 0.2, 0.02, C.iron, METAL, 0.01); for (let i = 0; i < 4; i++) b.addBox(-0.09 + i * 0.06, 0.47 + rnd(i) * 0.03, 0.25, 0.035, 0.06 + rnd(i, 2) * 0.09, 0.01, trim, [0.2, 0, 1.2]);
  b.addCylinder(0, 0.76, 0, 0.06, 0.12, 'y', C.steel, METAL, 12); b.addBevelBox(0, 0.96, 0, 0.46, 0.32, 0.36, mul(col, 1.1), PAINT, 0.09); b.addBevelBox(0, 0.96, 0.18, 0.37, 0.21, 0.03, [0.02, 0.04, 0.08], [0.1, 0.3, 0], 0.015);
  for (const s of [-1, 1]) { b.addSphere(s * 0.085, 0.975, 0.2, 0.036, 0.052, 0.012, trim, [0.1, 0, 2.0], 12, 8); b.addSphere(s * 0.25, 0.96, 0, 0.04, 0.08, 0.08, C.steel, METAL, 10, 7); }
  strut(b, [0.12, 1.1, 0], [0.15, 1.3, 0], 0.012, C.steel); b.addSphere(0.15, 1.33, 0, 0.035, 0.035, 0.035, trim, [0.1, 0, 2.0], 9, 6);
  if (tool) { strut(b, [0.27, 0.6, 0], [0.42, 0.45, 0.2], 0.035, C.steel); strut(b, [0.42, 0.45, 0.2], [0.38, 0.5, 0.42], 0.03, C.steel); b.addSphere(0.42, 0.45, 0.2, 0.05, 0.05, 0.05, col, PAINT, 9, 7); for (const k of [-1, 1]) strut(b, [0.38, 0.5, 0.42], [0.38 + k * 0.05, 0.5, 0.54], 0.015, C.iron); strut(b, [-0.27, 0.6, 0], [-0.4, 0.42, 0.1], 0.035, C.steel); b.addLathe(-0.42, 0.18, [[0.08, 0.26, C.leaf], [0.1, 0.44, mul(C.leaf, 1.3)], [0.08, 0.44, C.iron]], 14, PAINT); strut(b, [-0.42, 0.32, 0.26], [-0.42, 0.46, 0.44], 0.018, C.leaf, PAINT); }
}
