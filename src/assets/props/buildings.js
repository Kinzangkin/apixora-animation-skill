import { crown } from './plants_kit.js';
import { C, W, STONE_M, METAL, PAINT, GLASS_M, mul, rnd, strut, windowBox, doorBox, ring, torus, disc } from './parts.js';

export function rumahAtap(b, { w = 3.2, h = 2.4, d = 2.5, wall = C.cream, roof = [0.42, 0.15, 0.09], frame = C.wood, door = [0.16, 0.30, 0.34], glow = 0.62, chimney = true } = {}) {
  const f = d / 2;
  b.addBevelBox(0, 0.18, 0, w + 0.16, 0.36, d + 0.16, C.stone, STONE_M, 0.04);
  b.addBox(0, h / 2 + 0.15, 0, w, h - 0.3, d, wall, [0.92, 0, 0, 'plester']);
  b.addBox(0, 0.42, 0, w + 0.02, 0.12, d + 0.02, mul(wall, 0.55), W); // grime at the foot of the wall
  for (const s of [-1, 1]) b.addTri([s * w / 2, h, -f], [s * w / 2, h, f], [s * w / 2, h + 1.25, 0], mul(wall, 0.9), W, [0, h, 0]);
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.addBevelBox(x * (w / 2 - 0.05), h / 2 + 0.15, z * (f - 0.02), 0.15, h - 0.3, 0.13, frame, W, 0.02);
  b.addBevelBox(0, h - 0.06, f + 0.02, w + 0.08, 0.14, 0.11, frame, W, 0.02);
  b.addGableRoof(0, h, 0, w + 0.55, 1.3, d + 0.75, roof, [0.85, 0, 0], 7);
  if (chimney) { b.addBevelBox(w * 0.3, h + 1.05, -0.3, 0.42, 1.2, 0.42, [0.24, 0.13, 0.11], STONE_M, 0.03); b.addBevelBox(w * 0.3, h + 1.68, -0.3, 0.54, 0.1, 0.54, C.stone, STONE_M, 0.03); }
  doorBox(b, 0, 0.2, f, 0.8, 1.55, { frame, col: door });
  for (const s of [-1, 1]) {
    windowBox(b, s * w * 0.33, 1.42, f, 0.52, 0.66, { frame, glow });
    for (const k of [-1, 1]) b.addBevelBox(s * w * 0.33 + k * 0.42, 1.42, f + 0.05, 0.18, 0.78, 0.04, door, W, 0.01);
    for (let i = 0; i < 5; i++) crown(b, { center: [s * w * 0.33 - 0.24 + i * 0.12, 1.07, f + 0.15], r: [0.075, 0.07, 0.075], n: 16, len: 0.075, wid: 0.042, col: i % 2 ? [0.70, 0.14, 0.18] : C.leaf, flex: 0.006, seed: i + 1 });
  }
}

export function rumahKubah(b, { r = 1.9, wall = C.white, trim = C.cyan, panel = [0.03, 0.07, 0.18], door = [0.62, 0.30, 0.12], glow = 0.7 } = {}) {
  const prof = [[r + 0.22, 0, mul(C.stone, 0.6)], [r + 0.22, 0.14, C.stone], [r + 0.06, 0.20, mul(C.stone, 1.3)], [r + 0.02, 0.21, mul(wall, 0.6)], [r, 0.42, mul(wall, 0.9)]];
  const top = 0.75, H = r * 0.92, N = 13; // short drum, then the dome
  prof.push([r, top, wall]);
  for (let i = 1; i <= N; i++) { const a = (i / N) * Math.PI * 0.46; prof.push([Math.cos(a) * r, top + Math.sin(a) * H, wall]); }
  b.addLathe(0, 0, prof, 48, [0.5, 0, 0, 'plester']);
  ring(b, top, r + 0.01, 0.035, trim, [0.2, 0, 1.0], 48);
  // Skylight cap
  const y = top + H * 0.985;
  b.addLathe(0, 0, [[r * 0.24, y - 0.05, C.steel], [r * 0.24, y + 0.1, C.steel], [r * 0.19, y + 0.13, trim], [r * 0.12, y + 0.24, trim], [0, y + 0.28, trim]], 24, [0.2, 0.2, 0.6]);
  // Solar collar: tilted panels leaning on the back and sides of the dome
  const el = 0.62, pr = Math.cos(el) * r, py = top + Math.sin(el) * H;
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * (0.72 + (i / 8) * 1.56) - Math.PI / 2 + Math.PI / 2;
    b.at([Math.sin(a) * (pr + 0.05), py, Math.cos(a) * (pr + 0.05)], { ry: a, rx: -el }, () => {
      b.addBevelBox(0, 0, 0, 0.72, 0.80, 0.05, C.steel, METAL, 0.015);
      for (let c = 0; c < 6; c++) b.addBox(-0.22 + (c % 3) * 0.22, c < 3 ? -0.19 : 0.19, 0.028, 0.20, 0.35, 0.008, mul(panel, 1 + rnd(c + i) * 0.5), [0.14, 0.4, 0]);
    });
  }
  // Entrance: short round tunnel, round door with a glowing rim
  const z = r + 0.18, dy = 0.98, R = 0.68;
  b.at([0, dy, r - 0.35], { rx: Math.PI / 2 }, () => b.addLathe(0, 0, [[R + 0.12, 0, mul(wall, 0.8)], [R + 0.12, 0.50, wall], [R + 0.06, 0.55, wall], [R, 0.55, mul(wall, 0.7)], [R, 0.36, mul(wall, 0.4)]], 36, [0.5, 0, 0]));
  disc(b, 0, dy, z - 0.18, R, door, W, 32);
  for (let i = -2; i <= 2; i++) { const h = Math.sqrt(R * R - (i * 0.24) ** 2) * 2 - 0.16; b.addBevelBox(i * 0.24, dy, z - 0.145, 0.225, h, 0.035, mul(door, 0.85 + rnd(i + 5) * 0.3), W, 0.012); }
  torus(b, 0, dy, z + 0.02, R + 0.05, 0.03, trim, [0.2, 0, 1.3], 36);
  disc(b, 0, dy + 0.22, z - 0.12, 0.17, C.glass, [0.2, 0, glow], 18); torus(b, 0, dy + 0.22, z - 0.12, 0.18, 0.03, C.steel, METAL, 18);
  b.addSphere(0.42, dy - 0.05, z - 0.08, 0.05, 0.05, 0.05, C.steel, [0.2, 0.9, 0], 8, 6);
  for (const [w, yy, d] of [[1.5, 0.07, 0.75], [1.2, 0.2, 0.45]]) b.addBevelBox(0, yy, r + 0.12 + d / 2, w, 0.14, d, mul(C.stone, 1.3), STONE_M, 0.03);
  // Portholes
  for (const a of [-1.15, -0.72, 0.72, 1.15]) b.at([Math.sin(a) * r * 0.985, 1.12, Math.cos(a) * r * 0.985], { ry: a, rx: -0.2 }, () => { torus(b, 0, 0, 0, 0.27, 0.055, C.steel, METAL, 24); disc(b, 0, 0, 0.01, 0.25, C.glass, [0.2, 0, glow], 24); b.addBox(0, 0, 0.04, 0.025, 0.5, 0.02, C.steel, METAL); b.addBox(0, 0, 0.04, 0.5, 0.025, 0.02, C.steel, METAL); });
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) crown(b, { center: [s * (1.0 + i * 0.15), 0.27, r * 0.98 - i * i * 0.028 + 0.2], r: [0.14, 0.13 + rnd(i) * 0.06, 0.13], n: 30, len: 0.12, wid: 0.06, col: i % 3 === 1 ? [0.74, 0.24, 0.36] : mul(C.leaf, 1.0 + rnd(i, 4) * 0.5), flex: 0.01, seed: i + 1 });
}

export function rumahPanggung(b, { w = 3.4, d = 2.6, wall = [0.40, 0.25, 0.13], roof = [0.30, 0.19, 0.10], trim = C.woodLight, glow = 0.65 } = {}) {
  const L = 1.05, h = 1.75, f = d / 2;
  for (const x of [-1, 0, 1]) for (const z of [-1, 1]) { b.addBevelBox(x * (w / 2 - 0.15), 0.08, z * (f + (z > 0 ? 0.55 : -0.15)), 0.36, 0.16, 0.36, C.stone, STONE_M, 0.04); b.addLathe(x * (w / 2 - 0.15), z * (f + (z > 0 ? 0.55 : -0.15)), [[0.10, 0.14, mul(C.wood, 0.6)], [0.085, L, C.wood]], 10, W); }
  for (let i = 0; i < 12; i++) b.addBevelBox(0, L, -f + 0.12 + i * ((d + 0.75) / 12), w + 0.3, 0.09, (d + 0.75) / 12 - 0.015, mul(trim, 0.8 + rnd(i) * 0.35), W, 0.012);
  b.addBox(0, L + h / 2, -0.05, w - 0.1, h, d - 0.1, mul(wall, 0.6), W);
  for (let i = 0; i < 14; i++) { const x = -w / 2 + 0.12 + i * ((w - 0.24) / 13); if (Math.abs(x) > 0.42) b.addBevelBox(x, L + h / 2, f - 0.08, (w - 0.24) / 13 - 0.012, h, 0.06, mul(wall, 0.85 + rnd(i, 2) * 0.35), W, 0.01); }
  doorBox(b, 0, L + 0.05, f - 0.07, 0.72, 1.4, { frame: trim, col: [0.24, 0.12, 0.07], step: null });
  for (const s of [-1, 1]) windowBox(b, s * w * 0.32, L + 0.98, f - 0.06, 0.5, 0.55, { frame: trim, glow });
  // Veranda posts and rail
  for (const x of [-w / 2, -0.55, 0.55, w / 2]) b.addBevelBox(x, L + 0.9, f + 0.55, 0.1, 1.72, 0.1, trim, W, 0.02);
  for (const s of [-1, 1]) { const x0 = 0.55, x1 = w / 2; b.addBevelBox(s * (x0 + x1) / 2, L + 0.68, f + 0.55, x1 - x0, 0.07, 0.09, trim, W, 0.015); for (let i = 1; i < 6; i++) b.addBox(s * (x0 + ((x1 - x0) * i) / 6), L + 0.36, f + 0.55, 0.04, 0.62, 0.04, mul(trim, 0.8), W); }
  for (let i = 0; i < 5; i++) b.addBevelBox(0, 0.14 + i * 0.2, f + 1.62 - i * 0.2, 0.95, 0.07, 0.25, mul(trim, 0.85 + rnd(i, 7) * 0.3), W, 0.015);
  for (const s of [-1, 1]) strut(b, [s * 0.44, 0.02, f + 1.72], [s * 0.44, L, f + 0.68], 0.05, C.wood, W);
  // Steep roof with crossed ridge horns
  b.addGableRoof(0, L + h, 0.2, w + 0.9, 1.75, d + 1.9, roof, [0.95, 0, 0], 9);
  for (const s of [-1, 1]) { b.addTri([s * w / 2, L + h, -f], [s * w / 2, L + h, f], [s * w / 2, L + h + 1.35, 0.1], wall, W, [0, L + h, 0]); for (const k of [-1, 1]) strut(b, [s * (w / 2 + 0.45), L + h + 1.5, 0.2 + k * 0.32], [s * (w / 2 + 0.45), L + h + 2.2, 0.2 - k * 0.24], 0.05, trim, W); }
}

export function rumahKota(b, { w = 3.6, h = 4.6, d = 2.8, wall = C.white, accent = [0.62, 0.24, 0.10], trim = C.iron, glow = 0.6, floors = 2 } = {}) {
  const f = d / 2, fh = h / floors;
  b.addBevelBox(0, 0.1, 0, w + 0.2, 0.2, d + 0.2, mul(C.stone, 0.9), STONE_M, 0.03);
  b.addBevelBox(0, h / 2 + 0.1, 0, w, h - 0.05, d, wall, [0.8, 0, 0, 'plester'], 0.04);
  b.addBevelBox(-w * 0.27, h / 2 + 0.18, f + 0.10, w * 0.38, h + 0.1, 0.28, accent, W, 0.03); // colour volume
  for (let i = 0; i < Math.round(h / 0.22); i++) b.addBox(-w * 0.27, 0.26 + i * 0.22, f + 0.243, w * 0.37, 0.02, 0.01, mul(accent, 0.5), W);
  b.addBevelBox(0, h + 0.18, 0, w + 0.18, 0.2, d + 0.24, trim, [0.5, 0.2, 0], 0.03);
  for (let k = 0; k < floors; k++) {
    const y = k * fh;
    if (k) { // balcony
      b.addBevelBox(w * 0.22, y + 0.12, f + 0.42, w * 0.5, 0.14, 0.86, mul(wall, 0.85), W, 0.03);
      for (let i = 0; i <= 8; i++) b.addCylinder(w * 0.22 - w * 0.24 + (i * w * 0.48) / 8, y + 0.5, f + 0.8, 0.013, 0.66, 'y', trim, METAL, 6);
      b.addBevelBox(w * 0.22, y + 0.84, f + 0.8, w * 0.5, 0.05, 0.07, trim, METAL, 0.015);
      windowBox(b, w * 0.22, y + 1.12, f, w * 0.36, 1.5, { frame: trim, glow, sill: false });
    } else windowBox(b, w * 0.24, 1.25, f, w * 0.34, 1.1, { frame: trim, glow });
    if (k) windowBox(b, -w * 0.27, y + 1.2, f + 0.24, 0.55, 1.1, { frame: trim, glow, sill: false });
  }
  doorBox(b, -w * 0.27, 0.16, f + 0.24, 0.82, 1.7, { frame: trim, col: [0.09, 0.20, 0.24] });
  b.addBevelBox(-w * 0.27, 2.14, f + 0.52, 1.3, 0.09, 0.75, trim, [0.4, 0.3, 0], 0.02);
  b.addBevelBox(w * 0.2, h + 0.5, -0.4, 0.8, 0.5, 0.6, C.steel, METAL, 0.03); // rooftop unit
}

export function menaraAir(b, { h = 3.4, r = 0.95, tank = [0.50, 0.17, 0.12], leg = C.steel, band = C.white } = {}) {
  for (const x of [-1, 1]) for (const z of [-1, 1]) { b.addBevelBox(x * 0.85, 0.06, z * 0.85, 0.3, 0.12, 0.3, C.stone, STONE_M, 0.03); strut(b, [x * 0.85, 0.08, z * 0.85], [x * 0.58, h, z * 0.58], 0.055, leg); }
  const lv = [0.15, h * 0.5, h - 0.05], q = (y) => 0.85 - 0.27 * (y / h);
  for (let k = 0; k < 2; k++) { const a = q(lv[k]), c = q(lv[k + 1]); for (const s of [-1, 1]) { strut(b, [-a, lv[k], s * a], [c, lv[k + 1], s * c], 0.02, leg); strut(b, [a, lv[k], s * a], [-c, lv[k + 1], s * c], 0.02, leg); strut(b, [s * a, lv[k], -a], [s * c, lv[k + 1], c], 0.02, leg); strut(b, [-c, lv[k + 1], s * c], [c, lv[k + 1], s * c], 0.03, leg); } }
  b.addLathe(0, 0, [[0, h - 0.02, leg], [r + 0.22, h, mul(leg, 0.7)], [r + 0.22, h + 0.08, leg], [r, h + 0.08, leg], [r, h + 0.1, mul(tank, 0.6)], [r * 1.03, h + 0.35, tank], [r * 1.04, h + 0.62, band], [r * 1.04, h + 0.84, tank], [r * 1.0, h + 1.35, mul(tank, 0.8)], [r * 1.12, h + 1.36, mul(tank, 0.7)], [r * 1.1, h + 1.43, mul(tank, 1.25)], [0.1, h + 1.95, tank], [0.07, h + 2.12, leg], [0, h + 2.16, leg]], 36, PAINT);
  ring(b, h + 0.62, r * 1.05, 0.02, leg); ring(b, h + 0.84, r * 1.05, 0.02, leg); ring(b, h + 0.45, r + 0.2, 0.018, leg);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; b.addCylinder(Math.cos(a) * (r + 0.2), h + 0.27, Math.sin(a) * (r + 0.2), 0.014, 0.38, 'y', leg, METAL, 6); }
  for (const s of [-1, 1]) strut(b, [s * 0.16, 0, 1.3], [s * 0.16, h + 0.1, r + 0.2], 0.022, leg);
  for (let i = 1; i < 12; i++) { const k = i / 12; strut(b, [-0.16, h * k, 1.3 + (r - 1.1) * k], [0.16, h * k, 1.3 + (r - 1.1) * k], 0.015, leg); }
}

export function lumbungSilo(b, { wall = [0.48, 0.10, 0.07], roof = [0.20, 0.20, 0.23], silo = C.steel, glow = 0.5 } = {}) {
  const w = 3, d = 2.4, h = 1.9, f = d / 2;
  b.addBevelBox(0, 0.1, 0, w + 0.14, 0.2, d + 0.14, C.stone, STONE_M, 0.03);
  b.addBox(0, h / 2 + 0.1, 0, w - 0.06, h, d - 0.06, mul(wall, 0.6), W);
  for (let i = 0; i < 16; i++) b.addBevelBox(-w / 2 + (i + 0.5) * (w / 16), h / 2 + 0.12, f - 0.01, w / 16 - 0.012, h, 0.05, mul(wall, 0.85 + rnd(i) * 0.3), W, 0.01);
  // Front-facing gambrel: profile extruded along z
  const y = h + 0.1, P = [[-w / 2 - 0.18, y - 0.12], [-w * 0.34, y + 0.95], [0, y + 1.5], [w * 0.34, y + 0.95], [w / 2 + 0.18, y - 0.12]];
  for (let i = 0; i < 4; i++) { const [p, q] = [P[i], P[i + 1]], len = Math.hypot(q[0] - p[0], q[1] - p[1]); b.at([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0], { rz: Math.atan2(q[1] - p[1], q[0] - p[0]) }, () => { b.addBevelBox(0, 0, 0, len + 0.05, 0.09, d + 0.5, roof, [0.6, 0.2, 0], 0.02); for (let k = 0; k < 7; k++) b.addBox(0, 0.06, -d / 2 + (k * d) / 6, len, 0.03, 0.035, mul(roof, 1.4), [0.6, 0.2, 0]); b.addBevelBox(0, -0.06, f + 0.2, len + 0.04, 0.12, 0.07, C.white, W, 0.015); }); }
  const z = f - 0.02; b.addTri([-w / 2, y, z], [w / 2, y, z], [-w * 0.34, y + 0.95, z], wall, W, [0, y, 0]); b.addTri([w / 2, y, z], [w * 0.34, y + 0.95, z], [-w * 0.34, y + 0.95, z], wall, W, [0, y, 0]); b.addTri([-w * 0.34, y + 0.95, z], [w * 0.34, y + 0.95, z], [0, y + 1.5, z], wall, W, [0, y, 0]);
  for (const s of [-1, 1]) { // X-braced double door
    b.addBevelBox(s * 0.52, 0.92, f + 0.05, 1.0, 1.6, 0.06, mul(wall, 1.15), W, 0.02);
    for (const yy of [0.18, 1.66]) b.addBox(s * 0.52, yy, f + 0.09, 0.98, 0.1, 0.03, C.white, W); for (const xx of [0.07, 0.97]) b.addBox(s * xx, 0.92, f + 0.09, 0.09, 1.5, 0.03, C.white, W);
    for (const k of [-1, 1]) b.at([s * 0.52, 0.92, f + 0.09], { rz: k * 1.04 }, () => b.addBox(0, 0, 0, 1.62, 0.08, 0.025, C.white, W));
  }
  windowBox(b, 0, y + 0.6, f, 0.55, 0.5, { frame: C.white, glow, sill: false });
  const X = 2.45, R = 0.72; // silo
  const prof = [[R + 0.1, 0, C.stone], [R + 0.1, 0.16, C.stone], [R, 0.16, mul(silo, 0.6)]];
  for (let i = 0; i < 9; i++) prof.push([R + 0.03, 0.4 + i * 0.36, silo], [R, 0.46 + i * 0.36, mul(silo, 0.75)]);
  for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI * 0.5; prof.push([Math.cos(a) * (R + 0.04), 3.55 + Math.sin(a) * 0.62, mul(silo, 1.15)]); }
  b.addLathe(X, -0.1, prof, 32, [0.35, 0.5, 0]); b.addCylinder(X, 4.22, -0.1, 0.1, 0.16, 'y', silo, METAL, 12);
  for (let i = 0; i < 9; i++) b.addBox(X, 0.5 + i * 0.36, R - 0.04, 0.28, 0.03, 0.04, C.iron, METAL); for (const s of [-1, 1]) b.addBox(X + s * 0.14, 1.95, R - 0.05, 0.03, 3.2, 0.04, C.iron, METAL);
}

export function rumahKaca(b, { w = 3, d = 2.2, h = 1.6, frame = C.white, trim = C.cyan, crop = [0.20, 0.50, 0.13] } = {}) {
  const f = d / 2, ridge = h + 0.75;
  b.addBevelBox(0, 0.14, 0, w + 0.1, 0.28, d + 0.1, mul(C.stone, 1.1), STONE_M, 0.03);
  for (let i = 0; i <= 5; i++) { const x = -w / 2 + (i * w) / 5; for (const s of [-1, 1]) { b.addBox(x, h / 2 + 0.2, s * f, 0.055, h - 0.1, 0.055, frame, PAINT); strut(b, [x, h + 0.12, s * f], [x, ridge, 0], 0.028, frame, PAINT, 6); } }
  for (const s of [-1, 1]) { for (const y of [0.32, 0.95, h + 0.12]) b.addBox(0, y, s * f, w, 0.05, 0.06, frame, PAINT); strut(b, [-w / 2, (h + ridge) / 2 + 0.06, s * f / 2], [w / 2, (h + ridge) / 2 + 0.06, s * f / 2], 0.02, frame, PAINT, 6); b.addBox(s * w / 2, h + 0.12, 0, 0.055, 0.05, d, frame, PAINT); b.addBox(s * w / 2, h / 2 + 0.2, 0, 0.055, h, 0.055, frame, PAINT); }
  b.addBevelBox(0, ridge, 0, w + 0.12, 0.09, 0.12, frame, PAINT, 0.02); b.addBox(0, ridge + 0.06, 0, w, 0.025, 0.04, trim, [0.2, 0, 1.1]);
  // Planting benches in three tiers, readable through the frames
  for (let r = 0; r < 3; r++) { const z = 0.7 - r * 0.62, y = 0.42 + r * 0.3; b.addBevelBox(0, y, z, w - 0.25, 0.2, 0.38, C.woodLight, W, 0.02); b.addBox(0, y + 0.1, z, w - 0.32, 0.03, 0.3, C.soil, W); for (let i = 0; i < 11; i++) { const x = -w / 2 + 0.3 + i * ((w - 0.6) / 10), k = 0.13 + rnd(i, r) * 0.06; b.addSphere(x, y + 0.2, z, k, k * 1.2, k, mul(crop, 0.75 + rnd(i, r + 5) * 0.6), W, 8, 6); if ((i + r) % 3 === 0) b.addSphere(x + 0.05, y + 0.24, z + 0.12, 0.05, 0.05, 0.05, [0.72, 0.09, 0.05], [0.3, 0, 0], 7, 5); } }
  for (let i = 0; i < 4; i++) b.addBox(-w / 2 + 0.5 + i * ((w - 1) / 3), h + 0.02, 0.2, 0.5, 0.03, 0.05, [0.85, 0.35, 0.75], [0.2, 0, 1.0]); // grow lights
}

export function gerbang(b, { style = 'kayu', w = 3.2, h = 2.9, col = null, trim = C.cyan } = {}) {
  if (style === 'neon') {
    const c = col || C.white, x = w / 2;
    for (const s of [-1, 1]) { b.addBevelBox(s * x, 0.15, 0, 0.62, 0.3, 0.62, C.stone, STONE_M, 0.04); b.addBevelBox(s * x, h / 2, 0, 0.32, h, 0.34, c, PAINT, 0.06); b.addBox(s * x, h / 2 + 0.1, 0.175, 0.05, h - 0.7, 0.015, trim, [0.2, 0, 1.6]); b.at([s * (x - 0.22), h - 0.22, 0], { rz: s * 0.78 }, () => b.addBevelBox(0, 0, 0, 0.6, 0.16, 0.24, c, PAINT, 0.03)); }
    b.addBevelBox(0, h + 0.05, 0, w + 0.75, 0.3, 0.42, c, PAINT, 0.07); b.addBevelBox(0, h - 0.42, 0, w - 0.3, 0.42, 0.14, [0.05, 0.08, 0.14], [0.2, 0.3, 0], 0.03);
    b.addBox(0, h + 0.05, 0.215, w + 0.4, 0.05, 0.015, trim, [0.2, 0, 1.6]);
    for (let i = 0; i < 7; i++) b.addBevelBox((i - 3) * 0.33, h - 0.42, 0.08, 0.2, i % 2 ? 0.2 : 0.12, 0.02, i % 3 ? trim : [1, 0.6, 0.25], [0.2, 0, 1.2], 0.01);
    return;
  }
  const c = col || [0.46, 0.09, 0.05], x = w / 2;
  for (const s of [-1, 1]) { b.addLathe(s * x, 0, [[0.27, 0, mul(C.stone, 0.6)], [0.27, 0.22, C.stone], [0.18, 0.28, C.stone], [0.17, 0.28, mul(c, 0.6)], [0.135, h - 0.3, c], [0.17, h - 0.26, C.wood], [0.17, h - 0.12, C.wood]], 20, W); }
  b.addBevelBox(0, h - 0.62, 0, w + 0.55, 0.17, 0.15, c, W, 0.03); b.addBevelBox(0, h - 0.36, 0.02, 0.52, 0.42, 0.1, C.woodLight, W, 0.02);
  b.addBevelBox(0, h, 0, w + 0.9, 0.2, 0.26, c, W, 0.04); b.addGableRoof(0, h + 0.1, 0, w + 1.3, 0.34, 0.85, [0.13, 0.14, 0.17], [0.7, 0, 0], 3);
  for (const s of [-1, 1]) { b.addCylinder(s * w * 0.3, h - 0.76, 0.02, 0.01, 0.2, 'y', C.iron, METAL, 5); b.addLathe(s * w * 0.3, 0.02, [[0.07, h - 1.22, C.wood], [0.13, h - 1.15, [1, 0.36, 0.12]], [0.15, h - 1.02, [1, 0.42, 0.14]], [0.12, h - 0.89, [1, 0.36, 0.12]], [0.07, h - 0.85, C.wood]], 16, [0.4, 0, 0.8]); }
}

export function warung(b, { w = 2.4, d = 1.3, awning = [0.66, 0.12, 0.09], awning2 = C.white, wood = C.woodLight, goods = 'buah' } = {}) {
  const f = d / 2;
  for (const x of [-1, 1]) { b.addBevelBox(x * w / 2, 1.0, f, 0.09, 2.0, 0.09, C.wood, W, 0.015); b.addBevelBox(x * w / 2, 1.2, -f, 0.09, 2.4, 0.09, C.wood, W, 0.015); }
  for (let i = 0; i < 10; i++) b.addBevelBox(-w / 2 + (i + 0.5) * (w / 10), 0.45, f - 0.1, w / 10 - 0.012, 0.84, 0.05, mul(wood, 0.8 + rnd(i) * 0.35), W, 0.01);
  b.addBevelBox(0, 0.9, f - 0.28, w + 0.1, 0.08, 0.62, mul(wood, 1.2), W, 0.02); b.addBox(0, 1.2, -f, w, 1.9, 0.05, mul(wood, 0.45), W);
  for (const y of [1.25, 1.65]) { b.addBevelBox(0, y, -f + 0.16, w - 0.15, 0.05, 0.28, wood, W, 0.01); for (let i = 0; i < 8; i++) b.addLathe(-w / 2 + 0.3 + i * ((w - 0.6) / 7), -f + 0.16, [[0.065, y + 0.03, C.iron], [0.07, y + 0.17, [[0.62, 0.30, 0.08], [0.20, 0.42, 0.40], [0.60, 0.13, 0.10]][i % 3]], [0.04, y + 0.2, C.wood], [0.04, y + 0.25, C.wood], [0, y + 0.255, C.wood]], 10, [0.3, 0, 0]); }
  const N = 9, sw = (w + 0.4) / N; // striped awning with scalloped drop
  for (let i = 0; i < N; i++) { const x = -(w + 0.4) / 2 + (i + 0.5) * sw, c = i % 2 ? awning2 : awning; b.at([x, 2.2, 0.16], { rx: 0.27 }, () => b.addBevelBox(0, 0, 0, sw, 0.045, d + 0.75, c, W, 0.01)); disc(b, x, 1.92, f + 0.52, sw / 2, c, W, 12); b.addBox(x, 1.965, f + 0.525, sw, 0.09, 0.03, c, W); }
  const cols = { buah: [[0.70, 0.09, 0.05], [0.80, 0.40, 0.05], [0.25, 0.48, 0.08], [0.78, 0.62, 0.10]], tekno: [C.cyan, [0.8, 0.25, 0.7], [0.3, 0.5, 0.9], C.cyan] }[goods] || [C.woodLight];
  for (let k = 0; k < 4; k++) { const x = -w / 2 + 0.32 + k * ((w - 0.64) / 3); b.at([x, 1.0, f - 0.25], { rx: 0.25 }, () => { b.addBevelBox(0, 0, 0, 0.5, 0.12, 0.42, C.wood, W, 0.015); for (let i = 0; i < 12; i++) b.addSphere(-0.17 + (i % 4) * 0.113, 0.09 + rnd(i, k) * 0.03, -0.12 + Math.floor(i / 4) * 0.12, 0.062, 0.06, 0.062, mul(cols[k % cols.length], 0.8 + rnd(i, k + 9) * 0.35), goods === 'tekno' ? [0.3, 0, 0.8] : [0.35, 0, 0], 7, 5); }); }
  for (const s of [-1, 1]) { b.addCylinder(s * w * 0.28, 1.95, f + 0.1, 0.008, 0.2, 'y', C.iron, METAL, 5); b.addSphere(s * w * 0.28, 1.8, f + 0.1, 0.07, 0.09, 0.07, [1, 0.72, 0.34], [0.2, 0, 1.8], 10, 7); }
}
