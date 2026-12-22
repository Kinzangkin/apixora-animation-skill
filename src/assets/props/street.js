import { C, W, STONE_M, METAL, PAINT, mul, rnd, strut } from './parts.js';

export function lampuJalan(b, { style = 'klasik', h = null, col = null, light = null } = {}) {
  if (style === 'modern') {
    const H = h || 3.0, c = col || C.white, L = light || C.cyan;
    b.addLathe(0, 0, [[0.2, 0, mul(c, 0.5)], [0.2, 0.08, c], [0.09, 0.14, c], [0.06, H * 0.55, c], [0.05, H - 0.1, c]], 20, PAINT); b.addBox(0, H * 0.32, 0.066, 0.025, H * 0.38, 0.012, L, [0.2, 0, 1.5]);
    let p = [0, H - 0.12, 0]; for (let i = 1; i <= 6; i++) { const a = (i / 6) * 1.5, q = [Math.sin(a) * 0.55 * 1.05, H - 0.12 + (1 - Math.cos(a)) * 0 + Math.sin(a) * 0.3, 0]; strut(b, p, q, 0.045, c, PAINT, 10); p = q; }
    b.addLathe(p[0] + 0.12, 0, [[0.05, p[1] - 0.10, L], [0.24, p[1] - 0.09, L]], 24, [0.2, 0, 1.9]); b.addLathe(p[0] + 0.12, 0, [[0.25, p[1] - 0.09, mul(c, 0.8)], [0.27, p[1] - 0.05, c], [0.18, p[1] + 0.05, c], [0, p[1] + 0.08, c]], 24, PAINT); return;
  }
  const H = h || 3.1, c = col || C.iron, L = light || [1, 0.70, 0.32], t = H - 0.62;
  b.addLathe(0, 0, [[0.17, 0, c], [0.16, 0.12, c], [0.08, 0.24, c], [0.055, 0.34, c], [0.045, t, c], [0.08, t + 0.04, c], [0.13, t + 0.1, c], [0.13, t + 0.13, mul(c, 2)], [0, t + 0.131, c]], 20, METAL);
  for (let i = 0; i < 4; i++) { const a = i * 1.5708 + 0.785; b.addCylinder(Math.cos(a) * 0.125, t + 0.30, Math.sin(a) * 0.125, 0.011, 0.34, 'y', c, METAL, 6); }
  b.addSphere(0, t + 0.29, 0, 0.085, 0.13, 0.085, L, [0.1, 0, 2.0], 12, 9); b.addLathe(0, 0, [[0.19, t + 0.46, c], [0.2, t + 0.49, c], [0.07, t + 0.6, c], [0.025, t + 0.7, c], [0, t + 0.71, c]], 20, METAL); b.addBevelBox(0, t - 0.2, 0, 0.5, 0.035, 0.035, c, METAL, 0.01);
}

export function pagar(b, { style = 'kayu', length = 3, h = 0.9, col = null, trim = C.cyan } = {}) {
  const n = Math.max(1, Math.round(length / 1.5));
  if (style === 'neon') {
    const c = col || C.white; for (let i = 0; i <= n; i++) { const x = -length / 2 + (i * length) / n; b.addBevelBox(x, h / 2, 0, 0.11, h, 0.13, c, PAINT, 0.03); b.addBox(x, h + 0.02, 0, 0.09, 0.04, 0.11, trim, [0.2, 0, 1.5]); }
    for (const y of [0.35, 0.66]) { b.addBevelBox(0, h * y, 0, length, 0.07, 0.05, mul(c, 0.85), PAINT, 0.015); b.addBox(0, h * y, 0.03, length, 0.022, 0.01, trim, [0.2, 0, 1.3]); } return;
  }
  const c = col || C.woodLight, k = Math.round(length / 0.21);
  for (let i = 0; i <= n; i++) b.addBevelBox(-length / 2 + (i * length) / n, h * 0.5, -0.05, 0.10, h, 0.10, mul(c, 0.7), W, 0.02);
  for (const y of [0.3, 0.72]) b.addBevelBox(0, h * y, -0.01, length + 0.1, 0.075, 0.04, mul(c, 0.85), W, 0.012);
  for (let i = 0; i < k; i++) { const x = -length / 2 + ((i + 0.5) * length) / k, hh = h * (0.92 + rnd(i) * 0.08), cc = mul(c, 0.85 + rnd(i, 2) * 0.35); b.addBevelBox(x, hh / 2 + 0.03, 0.03, 0.12, hh - 0.06, 0.03, cc, W, 0.01); for (const z of [0.015, 0.045]) b.addTri([x - 0.06, hh, z], [x + 0.06, hh, z], [x, hh + 0.09, z], cc, W, [x, hh, 0.03]); for (const s of [-1, 1]) { b.addQuad([x + s * 0.06, hh, 0.015], [x + s * 0.06, hh, 0.045], [x, hh + 0.09, 0.045], [x, hh + 0.09, 0.015], [s * 0.83, 0.55, 0], mul(cc, 1.1), W); } }
}

export function bangku(b, { w = 1.5, col = C.woodLight, leg = C.iron } = {}) {
  for (let i = 0; i < 4; i++) b.addBevelBox(0, 0.46, 0.2 - i * 0.125, w, 0.05, 0.11, mul(col, 0.85 + rnd(i) * 0.3), W, 0.015);
  for (let i = 0; i < 3; i++) b.at([0, 0.62 + i * 0.13, -0.27 - i * 0.03], { rx: -0.2 }, () => b.addBevelBox(0, 0, 0, w, 0.11, 0.04, mul(col, 0.85 + rnd(i, 4) * 0.3), W, 0.015));
  for (const s of [-1, 1]) { const x = s * (w / 2 - 0.16); strut(b, [x, 0, 0.27], [x, 0.44, 0.18], 0.026, leg); strut(b, [x, 0, -0.32], [x, 0.44, -0.2], 0.026, leg); strut(b, [x, 0.42, -0.2], [x, 0.96, -0.36], 0.026, leg); b.addBevelBox(x, 0.425, 0, 0.05, 0.04, 0.5, leg, METAL, 0.01); strut(b, [x, 0.66, -0.26], [x, 0.66, 0.2], 0.022, leg); strut(b, [x, 0.66, 0.2], [x, 0.44, 0.2], 0.022, leg); }
}

/** Blank sign: `lines` = decorative text bars. Real words go in captions. */
export function papanNama(b, { w = 1.3, h = 0.7, col = C.woodLight, board = [0.10, 0.22, 0.20], text = C.cream, glow = 0, lines = 2 } = {}) {
  for (const s of [-1, 1]) { b.addBevelBox(s * w * 0.4, 0.75, -0.04, 0.10, 1.5, 0.10, mul(col, 0.75), W, 0.02); b.addSphere(s * w * 0.4, 1.54, -0.04, 0.07, 0.07, 0.07, col, W, 9, 7); }
  b.addBevelBox(0, 1.08, 0.04, w, h, 0.08, col, W, 0.025); b.addBox(0, 1.08, 0.085, w - 0.14, h - 0.14, 0.012, board, W);
  for (let i = 0; i < lines; i++) { const y = 1.08 + ((lines - 1) / 2 - i) * (h * 0.32), L = (w - 0.4) * (i % 2 ? 0.65 : 1); let x = -L / 2; for (let k = 0; x < L / 2 - 0.04; k++) { const q = Math.min(L / 2 - x, 0.10 + rnd(k, i) * 0.2); b.addBox(x + q / 2, y, 0.096, q, h * 0.11, 0.012, text, [0.6, 0, glow]); x += q + 0.05; } }
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const a = i * 1.257 + s, k = 0.09 + rnd(i, s + 2) * 0.05; b.addSphere(s * w * 0.4 + Math.cos(a) * 0.12, k * 0.7, -0.02 + Math.sin(a) * 0.11, k, k * 1.05, k, mul(C.leaf, 0.8 + rnd(i, 2) * 0.6), W, 9, 6); }
}

export function tong(b, { r = 0.27, h = 0.72, col = C.wood, hoop = C.iron } = {}) {
  const segs = 20; for (let i = 0; i < segs; i++) { const c = mul(col, 0.8 + rnd(i) * 0.45), a0 = (i / segs) * Math.PI * 2, a1 = ((i + 0.94) / segs) * Math.PI * 2; let q = null; for (let j = 0; j <= 6; j++) { const u = j / 6, R = r * (0.80 + Math.sin(u * Math.PI) * 0.20), p = [[Math.cos(a0) * R, u * h, Math.sin(a0) * R], [Math.cos(a1) * R, u * h, Math.sin(a1) * R]]; if (q) { const am = (a0 + a1) / 2; b.addQuad(q[0], q[1], p[1], p[0], [Math.cos(am), 0, Math.sin(am)], mul(c, 0.6 + Math.min(0.4, u * 2)), W); } q = p; } }
  b.addLathe(0, 0, [[r * 0.79, 0, mul(col, 0.3)], [r * 0.79, h * 0.96, mul(col, 0.4)], [0, h * 0.965, mul(col, 0.9)]], 20, W);
  for (const u of [0.10, 0.32, 0.68, 0.90]) { const R = r * (0.80 + Math.sin(u * Math.PI) * 0.20); b.addLathe(0, 0, [[R, u * h - 0.022, hoop], [R + 0.012, u * h - 0.02, mul(hoop, 2)], [R + 0.012, u * h + 0.02, mul(hoop, 2)], [R, u * h + 0.022, hoop]], 24, METAL); }
}

export function peti(b, { s = 0.6, col = C.woodLight, frame = C.wood } = {}) {
  b.addBox(0, s / 2, 0, s * 0.92, s * 0.94, s * 0.92, mul(col, 0.4), W);
  for (let i = 0; i < 4; i++) { const y = s * (0.14 + i * 0.24), c = mul(col, 0.8 + rnd(i) * 0.4); b.addBevelBox(0, y, 0, s * 0.96, s * 0.225, s * 0.96, c, W, 0.012); b.addBevelBox((i - 1.5) * s * 0.24, s * 0.985, 0, s * 0.225, 0.03, s * 0.96, mul(col, 0.9 + rnd(i, 3) * 0.35), W, 0.01); }
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.addBevelBox(x * s * 0.46, s / 2, z * s * 0.46, s * 0.13, s, s * 0.13, frame, W, 0.015);
  for (const y of [0.06, 0.94]) for (const k of [-1, 1]) { b.addBevelBox(0, y * s, k * s * 0.485, s * 0.86, s * 0.1, s * 0.05, frame, W, 0.01); b.addBevelBox(k * s * 0.485, y * s, 0, s * 0.05, s * 0.1, s * 0.86, frame, W, 0.01); }
  b.at([0, s / 2, s * 0.485], { rz: 0.72 }, () => b.addBevelBox(0, 0, 0, s * 1.05, s * 0.1, s * 0.04, frame, W, 0.01));
}

export function sumur(b, { r = 0.62, stone = C.stone, roof = [0.40, 0.14, 0.09], wood = C.wood } = {}) {
  for (let k = 0; k < 4; k++) for (let i = 0; i < 13; i++) { const a = ((i + (k % 2) / 2) / 13) * Math.PI * 2; b.at([Math.sin(a) * r, 0.1 + k * 0.175, Math.cos(a) * r], { ry: a }, () => b.addBevelBox(0, 0, 0, 0.29, 0.165, 0.2, mul(stone, (0.7 + rnd(i, k) * 0.6) * (k ? 1 : 0.7)), STONE_M, 0.03)); }
  b.addLathe(0, 0, [[r + 0.16, 0.70, stone], [r + 0.16, 0.78, mul(stone, 1.4)], [r - 0.12, 0.78, mul(stone, 1.3)], [r - 0.12, 0.45, mul(stone, 0.3)], [0, 0.45, [0.03, 0.10, 0.14]]], 26, [0.5, 0, 0]);
  for (const s of [-1, 1]) b.addBevelBox(s * (r + 0.02), 1.32, 0, 0.11, 1.15, 0.11, wood, W, 0.02);
  strut(b, [-r - 0.12, 1.55, 0], [r + 0.22, 1.55, 0], 0.05, mul(wood, 1.4), W, 10); strut(b, [-0.14, 1.55, 0], [0.14, 1.55, 0], 0.085, C.cream, W, 12); strut(b, [r + 0.2, 1.55, 0], [r + 0.2, 1.36, 0.1], 0.02, C.iron); strut(b, [0, 1.5, 0.08], [0, 1.2, 0.08], 0.012, C.cream, W, 5);
  b.addLathe(0, 0.08, [[0, 0.93, wood], [0.10, 0.93, wood], [0.13, 1.16, mul(wood, 1.6)], [0.11, 1.16, mul(wood, 0.5)], [0.09, 0.98, mul(wood, 0.3)]], 14, W); b.addGableRoof(0, 1.85, 0, r * 2 + 0.6, 0.5, 1.35, roof, [0.85, 0, 0], 4);
}

/** Stepping tiles along z, centred. trim adds glowing edge lights. */
export function jalanSetapak(b, { length = 4, w = 1.4, col = [0.42, 0.41, 0.40], trim = null } = {}) {
  const n = Math.round(length / 0.46);
  b.addBox(0, 0.004, 0, w + 0.12, 0.008, length, mul(col, 0.38), STONE_M);
  for (let i = 0; i < n; i++) { const z = -length / 2 + ((i + 0.5) * length) / n, k = i % 2 ? [0.36, 0.64] : [0.6, 0.4]; let x = -w / 2; k.forEach((q, j) => { b.addBevelBox(x + (q * w) / 2, 0.022, z, q * w - 0.04, 0.045, length / n - 0.045, mul(col, 0.8 + rnd(i, j) * 0.4), [0.75, 0, 0], 0.018); x += q * w; }); }
  if (trim) for (const s of [-1, 1]) for (let i = 0; i < Math.round(length / 0.9); i++) b.addBevelBox(s * (w / 2 + 0.12), 0.05, -length / 2 + 0.45 + i * 0.9, 0.07, 0.10, 0.34, trim, [0.2, 0, 1.4], 0.02);
}
