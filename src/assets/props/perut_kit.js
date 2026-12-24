// Inside of a giant stomach, cartoon-clean: ribbed walls, acid pool, half-digested fishing boat, reactor, off switch.
import { mix, mul, rnd } from './parts.js';
import { noise } from './laut_kit.js';
import { BAJA, CAT, KROM, KUNING, STEEL, flensa } from './bunker_kit.js';

const TAU = Math.PI * 2;
const sm = (a, b, v) => { const u = Math.max(0, Math.min(1, (v - a) / (b - a))); return u * u * (3 - 2 * u); };
export const DAGING = [0.50, 0.135, 0.150], DAGING2 = [0.74, 0.30, 0.285], DALAM = [0.24, 0.040, 0.065], ASAM = [0.30, 0.36, 0.022], BIRU = [0.05, 0.34, 1.0], MERAH = [0.62, 0.006, 0.006];
const BASAH = [0.33, 0.05, 0.02];

/** Room shape: centre and radii of the stomach, open towards the camera. */
export const RUANG = { c: [0, 2.5, -2.6], r: [5.3, 4.9, 8.6] };
const lipat = (d) => { const z = d[2] * 8.6, a = Math.atan2(d[0], d[1]); return Math.pow(Math.abs(Math.cos(z * 0.98 + Math.sin(a * 2) * 0.35 * sm(0.1, 0.6, Math.hypot(d[0], d[1])) + 0.4)), 1.7); }; // arches around the room
const reliefDinding = (d) => 0.02 - 0.105 * lipat(d) - 0.022 * sm(0.25, 0.7, Math.hypot(d[0], d[1])) * Math.sin(Math.atan2(d[0], d[1]) * 9 + d[2] * 5) + (noise(d[0] * 6, d[1] * 6, d[2] * 6) - 0.5) * 0.05;
export function dinding(b) {
  // -2 - h turns the globe inside out: the surface faces the room
  b.at(RUANG.c, { s: RUANG.r }, () => b.addGlobe(0, 0, 0, 1, (la, lo, e) => {
    const d = e.map((v) => -v); if (d[2] > 0.80) return null;
    const k = lipat(d), n = noise(d[0] * 9, d[1] * 9, d[2] * 9);
    return { h: -2 - reliefDinding(d), col: mul(mix(mix(DALAM, DAGING, sm(0.02, 0.45, k)), DAGING2, sm(0.5, 1, k) * 0.8), 0.82 + n * 0.34) };
  }, 128, 84, BASAH));
}
/** Point on the wall in direction d, `off` metres into the room. */
export function diDinding(d, off = 0) { const l = Math.hypot(...d), e = d.map((v) => v / l), k = 1 + reliefDinding(e); return e.map((v, i) => RUANG.c[i] + v * (RUANG.r[i] * k - off)); }
/** Blood vessels on the wall, drawn apart so they can throb. */
export function urat(b) {
  const cabang = (a0, z0, n, r, s, depth) => { const P = [], R = []; let y = z0; for (let k = 0; k <= n; k++) { const x = a0 + Math.sin(k * 0.55 + s) * 0.07 + Math.sin(k * 0.23 + s * 2) * 0.10 + (depth ? 0 : k * 0.045 * (s % 2 ? 1 : -1)), q = Math.sqrt(1 - y * y); P.push(diDinding([Math.sin(x) * q, Math.cos(x) * q, y], 0.02)); R.push(r * (1 - 0.8 * (k / n))); if (depth && (k === 4 || k === 9)) cabang(x, y, 7, r * 0.6, s + k, 0); y += 0.065; } const Q = halus(P, 3); b.addTube(Q, Q.map((_, k) => R[0] * (1 - 0.8 * (k / Q.length))), [0.36, 0.030, 0.085], [0.3, 0.05, 0.03], 6); };
  for (let i = 0; i < 9; i++) cabang(-1.75 + i * 0.44, -0.42 + rnd(i, 1) * 0.2, 14, 0.06 + rnd(i, 3) * 0.03, i * 13 + 1, 1);
}
export const PULAU = [0, -1.35, 1.30]; // x, z, radius of the dry mound that carries the switch
/** Fleshy floor: shore in front, basin behind, round mound in the middle. */
export function tinggi(x, z) {
  const tepi = sm(0.75, -0.15, z + Math.sin(x * 1.3) * 0.16), q = Math.hypot(x - PULAU[0], (z - PULAU[1]) * 1.05), g = sm(PULAU[2] + 0.55, PULAU[2] - 0.35, q);
  const polos = 0.05 - 0.95 * tepi * (1 - g) + 0.10 * g * tepi, samping = sm(2.6, 5, Math.abs(x)) * 1.3, belakang = sm(-6.8, -10.5, z) * 2.2;
  const kerut = (noise(x * 1.6, z * 1.6) - 0.5) * 0.09 + 0.028 * Math.sin(z * 5 + Math.sin(x * 1.7) * 1.4), datar = z > 1.7 && Math.abs(x) < 2.4 ? 0.4 : 1;
  return polos + samping + belakang + kerut * datar * (1 - g * 0.8);
}
export const warnaLantai = (x, z) => { const h = tinggi(x, z), n = noise(x * 2.6, z * 2.6, 4); const w = 0.5 + 0.5 * Math.sin(z * 5 + Math.sin(x * 1.7) * 1.4); return mul(mix(mix(DAGING, DAGING2, 0.05 + n * 0.35 + w * 0.45), [0.45, 0.30, 0.06], sm(0.0, -0.25, h) * 0.7), 0.78 + n * 0.32); };

/** Pillow folds and little bumps lying on the floor. */
export function benjol(b) {
  for (let i = 0; i < 34; i++) { const s = i % 2 ? 1 : -1, x = s * (2.1 + rnd(i, 1) * 2.4), z = 2.9 - rnd(i, 2) * 7.5, r = 0.13 + rnd(i, 3) * 0.24; b.addSphere(x, tinggi(x, z) + r * 0.25, z, r * 1.15, r * 0.8, r, mix(DAGING, DAGING2, rnd(i, 4)), BASAH, 16, 10); }
}
/** Slime hanging from the ceiling. */
export function lendir(b) {
  for (let i = 0; i < 15; i++) { const a = (rnd(i, 1) - 0.5) * 1.7, z = -0.72 + rnd(i, 2) * 1.05, p = diDinding([Math.sin(a), Math.cos(a), z], -0.05), L = 0.35 + rnd(i, 3) * 0.75; b.addTube([p, [p[0], p[1] - L * 0.45, p[2]], [p[0], p[1] - L * 0.9, p[2]], [p[0], p[1] - L, p[2]]], [0.15, 0.045, 0.030, 0.02], [mul(DAGING2, 0.8), DAGING2, [0.82, 0.48, 0.40], [0.85, 0.55, 0.45]], [0.15, 0.05, 0.04], 9); b.addSphere(p[0], p[1] - L, p[2], 0.055, 0.075, 0.055, [0.85, 0.55, 0.45], [0.12, 0.05, 0.05], 10, 8); }
}

/** Half-digested fishing boat, 4.4 m, bow towards +x, keel at y = 0. The stern side has melted into bare ribs. */
export function kapal(b) {
  const CAT1 = [0.10, 0.30, 0.42], CAT2 = [0.62, 0.58, 0.48], KAYU = [0.26, 0.14, 0.07], KARAT = [0.30, 0.13, 0.05], Lx = 2.2;
  const lebar = (u) => 0.80 * Math.pow(Math.sin(Math.PI * Math.min(0.5, 0.17 + (1 - u) * 0.62)), 0.9) * sm(1.02, 0.82, u), atas = (u) => 0.95 + 0.62 * Math.pow(Math.abs(u - 0.36), 2) * 2.1;
  const P = (u, v, s, k = 1) => { const y = v * atas(u), w = lebar(u) * Math.pow(Math.sin(Math.min(1, v * 0.86 + 0.14) * Math.PI / 2), 0.7); return [(-1 + 2 * u) * Lx + v * 0.32 * sm(0.7, 1, u), y, s * w * k]; };
  const hilang = (u, v, s) => noise(u * 7 + s * 3, v * 4.2, 2) + (0.42 - u) * 0.95 - v * 0.05 > 0.60;
  const NU = 44, NV = 12;
  for (const s of [-1, 1]) for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) {
    const u = i / NU, v = j / NV, du = 1 / NU, dv = 1 / NV; if (hilang(u + du / 2, v + dv / 2, s)) continue;
    const tep = hilang(u - du, v + dv / 2, s) || hilang(u + du * 1.5, v + dv / 2, s) || hilang(u, v + dv * 1.5, s) || hilang(u, v - dv, s), pap = 0.86 + 0.2 * rnd(Math.floor(j / 2), 7), c = tep ? [0.34, 0.36, 0.07] : mul(mix(v > 0.80 ? CAT2 : v > 0.36 ? CAT1 : [0.34, 0.07, 0.05], KARAT, sm(0.55, 0.75, noise(u * 12, v * 5, 6))), pap);
    const Q = [P(u, v, s), P(u + du, v, s), P(u + du, v + dv, s), P(u, v + dv, s)], I = [P(u, v, s, 0.93), P(u + du, v, s, 0.93), P(u + du, v + dv, s, 0.93), P(u, v + dv, s, 0.93)], n = [0.05, -0.35, s];
    b.addQuad(...(s > 0 ? Q : [Q[1], Q[0], Q[3], Q[2]]), n, c, [0.6, 0, 0, 'plester']); b.addQuad(...(s < 0 ? I : [I[1], I[0], I[3], I[2]]), [-0.05, 0.35, -s], mul(KAYU, pap), [0.85, 0, 0, 'kayu']);
  }
  for (let i = 0; i < 11; i++) { const u = 0.05 + i * 0.085, R = []; for (let k = -8; k <= 8; k++) R.push(P(u, Math.abs(k) / 8, k < 0 ? -1 : 1, 0.90)); b.addTube(R, 0.032, mul(KAYU, 1.25), [0.85, 0, 0, 'kayu'], 7); } // ribs
  for (const s of [-1, 1]) { const R = []; for (let k = 5; k <= 20; k++) R.push(P(k / 20.4, 1, s, 1.01)); b.addTube(R, 0.045, CAT2, [0.55, 0, 0], 8); }
  b.addTube([[-Lx, 0.02, 0], [0, -0.03, 0], [Lx * 0.86, 0.03, 0], [Lx + 0.1, 0.5, 0], [Lx + 0.42, 1.52, 0]], 0.06, KAYU, [0.85, 0, 0, 'kayu'], 8);
  b.at([-0.1, 0.62, 0], { rz: 0.05 }, () => { // wheelhouse, one corner melted
    for (const [x, z] of [[-0.42, 0.42], [0.42, 0.42], [0.42, -0.42], [-0.42, -0.42]]) b.addBevelBox(x, 0.55, z, 0.08, 1.1, 0.08, CAT2, CAT, 0.015);
    b.addBevelBox(0, 0.26, 0.42, 0.84, 0.50, 0.05, CAT2, CAT, 0.012); b.addBevelBox(0.42, 0.26, 0, 0.05, 0.50, 0.84, CAT2, CAT, 0.012); b.addBevelBox(0, 0.26, -0.42, 0.84, 0.5, 0.05, CAT2, CAT, 0.012);
    b.at([0.03, 1.14, 0], { rz: -0.07 }, () => { b.addBevelBox(0, 0, 0, 1.06, 0.09, 1.04, [0.55, 0.13, 0.07], CAT, 0.03); b.addLathe(-0.2, 0.1, [[0.10, 0.04, STEEL], [0.09, 0.42, STEEL], [0.12, 0.44, mul(STEEL, 1.3)], [0.12, 0.5, STEEL], [0.06, 0.5, [0.02, 0.02, 0.02]]], 16, BAJA); });
  });
  b.addTube([[0.95, 0.55, 0], [1.0, 1.5, 0.02], [1.02, 2.05, 0.03]], [0.05, 0.042, 0.035], KAYU, [0.85, 0, 0, 'kayu'], 9); b.addTube([[1.02, 2.03, 0.03], [1.35, 1.92, 0.12], [1.55, 1.55, 0.18]], [0.035, 0.03, 0.02], KAYU, [0.85, 0, 0, 'kayu'], 8);
  for (const [x, z] of [[Lx + 0.36, 0], [-0.3, 0.45]]) b.addTube([[1.02, 2.0, 0.03], [(1.02 + x) / 2, 1.55, z / 2], [x, 1.45, z]], 0.009, [0.16, 0.14, 0.11], [0.9, 0, 0], 5);
  b.at([1.42, 0.98, 0.70], { rx: 1.35, rz: 0.1 }, () => b.addLathe(0, 0, [[0.24, 0, [0.75, 0.20, 0.06]], [0.30, 0.055, [0.80, 0.24, 0.07]], [0.24, 0.11, [0.75, 0.20, 0.06]], [0.15, 0.11, [0.66, 0.62, 0.54]], [0.11, 0.055, [0.66, 0.62, 0.54]], [0.15, 0, [0.6, 0.56, 0.5]], [0.24, 0, [0.7, 0.2, 0.06]]], 24, [0.6, 0, 0])); // life ring
}

/** Reactor on the wall, 3.4 m tall, faces +z. The core glass is drawn apart (reaktorInti). */
export function reaktor(b) {
  const C = [0.30, 0.33, 0.36], D = [0.12, 0.135, 0.15];
  b.addLathe(0, 0, [[1.0, -0.6, D], [1.0, 0.22, C], [0.94, 0.30, mul(C, 1.25)], [0.80, 0.32, C], [0.76, 0.62, D], [0.80, 0.72, C], [0.80, 0.84, mul(C, 1.2)], [0.62, 0.86, D]], 48, BAJA);
  b.addLathe(0, 0, [[0.62, 2.42, D], [0.80, 2.44, C], [0.80, 2.58, mul(C, 1.2)], [0.72, 2.68, C], [0.70, 2.95, D], [0.55, 3.22, C], [0.24, 3.36, mul(C, 1.2)], [0, 3.38, C]], 48, BAJA);
  for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * TAU; b.addCylinder(Math.cos(a) * 0.70, 1.64, Math.sin(a) * 0.70, 0.045, 1.6, 'y', mul(C, 1.15), KROM, 12); }
  for (const y of [0.26, 0.79, 2.51]) for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU, r = y < 0.5 ? 0.965 : 0.81; b.addSphere(Math.cos(a) * r, y, Math.sin(a) * r, 0.034, 0.034, 0.034, mul(C, 1.5), KROM, 8, 6); }
  belangLingkar(b, 1.004, -0.10, 0.13, 26);
  for (const [s, y0, y1] of [[-1, 0.05, 1.1], [1, 2.85, 2.2], [-1, 2.9, 3.1], [1, 0.0, 0.5]]) { const P = [[s * 0.55, y0, 0.1], [s * 1.15, y0 + 0.05, 0.1], [s * 1.5, (y0 + y1) / 2, 0], [s * 1.75, y1, -0.5], [s * 2.3, y1 + 0.35, -1.6]], Q = halus(P, 6); b.addTube(Q, 0.135, y0 > 2 ? [0.45, 0.20, 0.07] : C, BAJA, 14); for (const k of [6, 15]) b.at(Q[k], {}, () => b.addSphere(0, 0, 0, 0.185, 0.185, 0.185, mul(D, 1.4), BAJA, 16, 10)); }
  for (let i = 0; i < 3; i++) b.addLathe(-0.42 + i * 0.42, 0.90, [[0.075, 0.42, D], [0.075, 0.5, mul(C, 1.3)], [0, 0.5, [0.9, 0.9, 0.8]]], 12, KROM);
  flensa(b, [0, 2.98, 0], 'y', 0.52, C, 10);
}
const halus = (P, n) => { const o = []; for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < n; k++) { const u = k / n, [a, c, d, e] = [P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(P.length - 1, i + 2)]]; o.push(a.map((_, j) => 0.5 * (2 * c[j] + (d[j] - a[j]) * u + (2 * a[j] - 5 * c[j] + 4 * d[j] - e[j]) * u * u + (3 * c[j] - a[j] - 3 * d[j] + e[j]) * u ** 3))); } o.push(P[P.length - 1]); return o; };
export const reaktorInti = (b) => { b.addLathe(0, 0, [[0.50, 0.84, BIRU], [0.50, 2.44, BIRU]], 36, [0.1, 0, 0.75]); for (let i = 0; i < 5; i++) b.addLathe(0, 0, [[0.505, 0.98 + i * 0.31, [0.35, 0.75, 1]], [0.53, 1.03 + i * 0.31, [0.35, 0.75, 1]], [0.505, 1.08 + i * 0.31, [0.35, 0.75, 1]]], 36, [0.1, 0, 1.5]); };

/** Slanted yellow/black stripes around a cylinder. */
export function belangLingkar(b, r, y, h, n = 16, slant = 0.9) {
  const N = n * 6; for (let i = 0; i < N; i++) for (let j = 0; j < 3; j++) { const a = (k, m) => ((k / N) + (m / 3) * (slant / n)) * TAU, p = (k, m) => [Math.cos(a(k, m)) * r, y + (h * m) / 3, Math.sin(a(k, m)) * r], c = i % 6 < 3 ? KUNING : [0.02, 0.02, 0.022], m = a(i + 0.5, j + 0.5); b.addQuad(p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), [Math.cos(m), 0, Math.sin(m)], c, [0.5, 0.1, 0, 'plester']); }
}
export const TOMBOL_Y = 0.98; // top plate of the pedestal
/** Riveted pedestal, 0.98 m. The button and the dome are separate meshes with the same origin. */
export function tumpuan(b) {
  const C = [0.33, 0.36, 0.39], D = [0.13, 0.145, 0.16], T = TOMBOL_Y;
  b.addLathe(0, 0, [[0.62, -0.25, D], [0.62, 0.07, C], [0.58, 0.11, mul(C, 1.3)], [0.42, 0.13, C], [0.36, 0.19, D], [0.34, 0.60, C], [0.36, 0.66, mul(C, 1.2)], [0.50, 0.74, C], [0.50, 0.95, C], [0.47, T, mul(C, 1.35)], [0.37, T, C], [0.36, T - 0.025, D], [0, T - 0.025, D]], 48, BAJA);
  belangLingkar(b, 0.505, 0.765, 0.165, 13);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; b.addSphere(Math.cos(a) * 0.505, 0.105, Math.sin(a) * 0.505, 0.034, 0.030, 0.034, mul(C, 1.5), KROM, 10, 6); b.addSphere(Math.cos(a) * 0.425, T, Math.sin(a) * 0.425, 0.022, 0.018, 0.022, mul(C, 1.6), KROM, 8, 6); }
  for (const y of [0.27, 0.40, 0.53]) for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + y; b.addSphere(Math.cos(a) * 0.35, y, Math.sin(a) * 0.35, 0.02, 0.02, 0.02, mul(C, 1.5), KROM, 7, 5); }
  for (const s of [-1, 1]) b.addTube(halus([[s * 0.30, 0.62, 0.08], [s * 0.62, 0.50, 0.12], [s * 0.70, 0.18, 0.1], [s * 0.98, 0.0, -0.1], [s * 1.45, -0.35, -0.3], [s * 1.7, -1.0, -0.4]], 5), 0.038, s > 0 ? [0.55, 0.05, 0.03] : [0.05, 0.05, 0.055], [0.5, 0, 0], 9);
  b.addLathe(0, 0, [[0.335, T - 0.03, D], [0.335, T + 0.055, mul(C, 1.1)], [0.31, T + 0.075, mul(C, 1.5)], [0.275, T + 0.075, C], [0.27, T + 0.02, D]], 40, KROM);
}
export const tombol = (b) => { const T = TOMBOL_Y, c = MERAH, h = mul(MERAH, 1.05); b.addLathe(0, 0, [[0.262, T, mul(c, 0.5)], [0.262, T + 0.13, c]], 44, [0.22, 0.05, 0.06]); b.at([0, T + 0.13, 0], { s: [0.262, 0.085, 0.262] }, () => b.addGlobe(0, 0, 0, 1, (la, lo, d) => (d[1] < -0.2 ? null : { h: 0, col: h }), 44, 24, [0.16, 0.05, 0.06])); };
/** Glass dome: drawn with glow, so it only adds light. */
export function kubah(b) {
  const T = TOMBOL_Y, R = 0.40, P = []; for (let i = 0; i <= 16; i++) { const a = (i / 16) * Math.PI / 2; P.push([R * Math.cos(a), T + 0.02 + R * 1.05 * Math.sin(a), mul([0.34, 0.50, 0.58], 0.035 + 0.16 * Math.pow(1 - i / 16, 2))]); }
  b.addLathe(0, 0, P, 44, [1, 0, 0.5]);
  for (const [lo, w, k] of [[-0.62, 0.17, 1], [-0.28, 0.05, 0.6], [0.8, 0.08, 0.5]]) for (let i = 0; i < 14; i++) { const q = (a, u) => { const e = 0.30 + u * 0.85, m = lo + a * w; return [Math.sin(m) * Math.cos(e) * R * 1.004, T + 0.02 + Math.sin(e) * R * 1.054, Math.cos(m) * Math.cos(e) * R * 1.004]; }, f = Math.sin(Math.PI * ((i + 0.5) / 14)) * k; b.addQuad(q(-1, i / 14), q(1, i / 14), q(1, (i + 1) / 14), q(-1, (i + 1) / 14), [0, 0.3, 1], mul([0.7, 0.85, 0.9], f), [1, 0, 0.9]); }
}
/** Bright rim of the dome as seen from the front. */
export const kubahTepi = (b) => { const P = Array.from({ length: 29 }, (_, i) => { const a = (i / 28) * Math.PI; return [Math.cos(a) * 0.4, TOMBOL_Y + 0.02 + Math.sin(a) * 0.42, 0]; }); b.addTube(P, 0.0065, [0.55, 0.75, 0.82], [1, 0, 0.7], 6); };
export const kubahAlas = (b) => { const T = TOMBOL_Y; b.addLathe(0, 0, [[0.385, T, STEEL], [0.425, T + 0.01, mul(STEEL, 2)], [0.42, T + 0.04, mul(STEEL, 2.6)], [0.39, T + 0.05, mul(STEEL, 2)]], 44, KROM); b.at([0, T + 0.03, -0.42], {}, () => b.addCylinder(0, 0, 0, 0.03, 0.2, 'x', mul(STEEL, 2), KROM, 12)); };
