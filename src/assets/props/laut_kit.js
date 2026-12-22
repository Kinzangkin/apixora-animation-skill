// Deep-sea parts: black smokers, tube worms, crabs, anglerfish, jellyfish, lantern fish, ice floes. Used by worlds/dasar_laut.js.
// Moving models are drawn piece by piece: MAKHLUK.<id>.meshes + MAKHLUK.<id>.draw(d, mesh, base, ...).
import { mat4 } from '../../engine/math.js';
import { xform } from './life.js';
import { mix, mul, rnd } from './parts.js';

const TAU = Math.PI * 2, sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const h3 = (x, y, z) => { const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return v - Math.floor(v); };
/** Smooth 0..1 noise in space. */
export function noise(x, y, z = 0) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = [x - X, y - Y, z - Z].map((t) => t * t * (3 - 2 * t)), l = (a, b, t) => a + (b - a) * t;
  const c = (i, j, k) => h3(X + i, Y + j, Z + k);
  return l(l(l(c(0, 0, 0), c(1, 0, 0), f[0]), l(c(0, 1, 0), c(1, 1, 0), f[0]), f[1]), l(l(c(0, 0, 1), c(1, 0, 1), f[0]), l(c(0, 1, 1), c(1, 1, 1), f[0]), f[1]), f[2]);
}
export const EMBER = [1.0, 0.36, 0.07], ROCK = [0.105, 0.095, 0.10], RED = [0.62, 0.035, 0.03], SHELL = [0.70, 0.62, 0.55], BIO = [0.22, 0.75, 1.0];

/** Smooth sea floor around (cx, cz): height(x, z) in metres, colour(x, z, y). reach in metres. */
export function lantai(b, cx, cz, height, colour, reach = 34, mat = [0.95, 0, 0, 'batu']) {
  const D = 9;
  b.addGlobe(cx, -D, cz, D, (lat, lon, d) => {
    if (d[1] < 0.02) return null;
    const k = D / d[1], r = Math.hypot(d[0], d[2]) * k;
    if (r > reach) return null;
    const x = cx + d[0] * k, z = cz + d[2] * k, y = height(x, z);
    return { h: ((D + y) / d[1]) / D - 1, col: colour(x, z, y) }; // along the same ray, so relief stays where it belongs (nearly)
  }, 220, 460, mat);
}

const chimneyR = (f, a, r, seed) => {
  const base = r * (1 - 0.62 * Math.pow(f, 0.7)) + r * 0.38 * Math.exp(-f * 9), flute = 0.16 * Math.sin(a * 5 + seed + f * 6) + 0.10 * Math.sin(a * 9 - f * 11 + seed * 2);
  const ledge = 0.24 * Math.pow(Math.max(0, Math.sin(f * 21 + Math.sin(a * 2 + seed) * 1.6 + seed)), 3);
  return base * (1 + flute * (1 - f * 0.4) + ledge + (noise(Math.cos(a) * 3 + seed, f * 16, Math.sin(a) * 3) - 0.5) * 0.55);
};
const lean = () => [0, 0]; // the tower is cast along rays from its core, so it stays upright
const onChimney = (f, a, h, r, seed, out = 0) => { const R = chimneyR(f, a, r, seed) + out, [lx, lz] = lean(f, seed); return [Math.cos(a) * R + lx * h * 0.35, f * h, Math.sin(a) * R + lz * h * 0.35]; };
export const mulut = (h, seed) => { const [x, z] = lean(1, seed); return [x * h * 0.35, h, z * h * 0.35]; };

/** Black smoker: craggy fluted mineral tower with side spires and an open, hot throat. h r seed. */
export function cerobong(b, { h = 3.4, r = 0.7, seed = 1, spires = 3 } = {}) {
  const tone = (f, a) => {
    const n = noise(Math.cos(a) * 2.4 + seed, f * h * 2.2, Math.sin(a) * 2.4), c = mix(ROCK, [0.15, 0.092, 0.065], sm(0.45, 0.75, n)); // rust
    const s = mix(c, [0.40, 0.37, 0.29], sm(0.60, 0.80, noise(Math.cos(a) * 3 + 9, f * h * 1.3 + seed, Math.sin(a) * 3)) * 0.75); // sulphide crust
    const deep = 0.55 + 0.9 * Math.min(0.6, Math.max(0, chimneyR(f, a, r, seed) / (r * (1 - 0.62 * Math.pow(f, 0.7)) + r * 0.38 * Math.exp(-f * 9)) - 0.6)); // hollows are darker
    return mul(s, (0.5 + 0.5 * sm(0, 0.12, f)) * (f > 0.985 ? 0.4 : 1) * deep * (0.8 + 0.4 * noise(Math.cos(a) * 9, f * h * 8, Math.sin(a) * 9 + seed)));
  };
  // Rays from the core of the tower to its skin: smooth normals, so the flutes and ledges catch the light softly
  const mid = h * 0.42, ky = h / r / 1.7;
  b.at([0, mid, 0], { s: [1, ky, 1] }, () => b.addGlobe(0, 0, 0, 1, (la, lo, d) => {
    const q = Math.hypot(d[0], d[2]), a = Math.atan2(d[2], d[0]), Y = (k) => mid + d[1] * k * ky;
    let k = r * 3.2; // walk inwards until the ray meets rock
    for (; k > 0.02; k -= 0.02) { const f = Y(k) / h; if (f <= 1 && f >= 0 && q * k <= chimneyR(f, a, r, seed)) break; }
    return { h: k - 1, col: tone(Math.max(0, Math.min(1, Y(k) / h)), a) };
  }, 96, Math.round(70 + h * 12), [0.9, 0, 0, 'batu']));
  for (let k = 0; k < spires; k++) {
    const a = rnd(k, seed) * TAU, f = 0.12 + rnd(k, seed + 1) * 0.4, p = onChimney(f, a, h, r, seed, -0.08), H = h * (0.16 + rnd(k, seed + 2) * 0.16), R = r * 0.26, dx = Math.cos(a), dz = Math.sin(a), pts = [], rad = [], col = [];
    for (let i = 0; i <= 9; i++) { const u = i / 9; pts.push([p[0] + dx * 0.34 * r * Math.min(1, u * 2.4), p[1] + u * H, p[2] + dz * 0.34 * r * Math.min(1, u * 2.4)]); rad.push(R * (1.15 - u * 0.75) * (0.85 + rnd(i, seed + k) * 0.35)); col.push(mul(mix(ROCK, [0.5, 0.45, 0.32], u * 0.6), 0.8 + rnd(i, k) * 0.4)); }
    b.addTube(pts, rad, col, [0.9, 0, 0, 'batu'], 11);
  }
}
/** Everything that glows on the same smoker: cracks running down the flutes and the hot throat. */
export function bara(b, { h = 3.4, r = 0.7, seed = 1, cracks = 9 } = {}) {
  for (let k = 0; k < cracks; k++) {
    let a = (k / cracks) * TAU + rnd(k, seed + 5), f = 1 - rnd(k, seed + 6) * 0.5; const pts = [], n = 26 + Math.floor(rnd(k, seed) * 26), rad = [];
    for (let i = 0; i <= n; i++) { pts.push(onChimney(Math.max(0.02, f), a, h, r, seed, -0.006)); rad.push(0.013 * Math.sin(Math.PI * (0.08 + 0.92 * i / n)) * (0.5 + noise(i * 0.6, k * 3) * 1.1) + 0.003); f -= 0.013 + rnd(i, k + 3) * 0.007; a += (noise(i * 0.35, k * 5 + seed) - 0.5) * 0.17; if (f < 0.03) break; }
    if (pts.length > 2) b.addTube(pts, rad.slice(0, pts.length), pts.map((_, i) => mix(EMBER, [1, 0.62, 0.2], rnd(i, k) * 0.6)), [0.8, 0, 0.95], 6);
  }
  const m = mulut(h, seed), R = chimneyR(1, 0, r, seed) * 0.72;
  b.addLathe(m[0], m[2], [[R, h + 0.002, EMBER], [R * 0.5, h + 0.008, [1, 0.55, 0.16]], [0, h + 0.01, [1, 0.72, 0.3]]], 20, [0.8, 0, 1.3]);
}
/** One billow of mineral smoke: a cauliflower ball, drawn many times at growing size. */
export const kepul = (seed) => (b) => b.addGlobe(0, 0, 0, 1, (la, lo, d) => {
  const n = 1 - Math.abs(noise(d[0] * 2.3 + seed * 7, d[1] * 2.3, d[2] * 2.3) - 0.5) * 2, m = 1 - Math.abs(noise(d[0] * 5 + seed, d[1] * 5, d[2] * 5 + 4) - 0.5) * 2, q = n * 0.65 + m * 0.35;
  return { h: q * 0.42 - 0.25, col: mul([0.15, 0.145, 0.155], 0.35 + q * 0.95) };
}, 40, 24, [1, 0, 0]);

/** Cracked cushion of young lava. */
export function lavaBantal(b, x, y, z, r, seed) {
  b.at([x, y, z], { ry: seed * 2.1, s: [1, 0.55, 0.8 + rnd(seed, 2) * 0.4] }, () => b.addGlobe(0, 0, 0, r, (la, lo, d) => {
    const n = noise(d[0] * 2 + seed * 5, d[1] * 2, d[2] * 2), fold = Math.sin(d[0] * 9 + n * 7 + seed) * 0.5 + 0.5;
    return { h: (n - 0.5) * 0.26 + fold * 0.035, col: mul([0.085, 0.082, 0.095], 0.55 + fold * 0.5 + d[1] * 0.35) };
  }, 40, 24, [0.62, 0, 0, 'batu']));
}
/** Ember crack lying on the ground: height(x, z) keeps it on the terrain. */
export function retakBara(b, x, z, len, seed, height) {
  let a = seed * 1.9; const pts = [[x, height(x, z) + 0.002, z]], n = 14;
  for (let i = 1; i <= n; i++) { a += (rnd(i, seed) - 0.5) * 1.1; const p = pts[i - 1], X = p[0] + Math.cos(a) * len / n, Z = p[2] + Math.sin(a) * len / n; pts.push([X, height(X, Z) + 0.002, Z]); }
  b.addTube(pts, pts.map((_, i) => 0.004 + 0.022 * Math.sin((Math.PI * i) / n) * (0.6 + rnd(i, seed + 2) * 0.7)), EMBER, [0.9, 0, 1.0], 6);
}

/** Bunch of giant tube worms: chalky ringed tubes with crimson feather plumes. */
export function cacingTabung(b, { n = 9, seed = 1, h = 1.1, spread = 0.42 } = {}) {
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + seed, q = Math.sqrt((i + 0.4) / n) * spread, L = h * (0.62 + rnd(i, seed) * 0.55), bx = Math.cos(a) * q * 0.6, bz = Math.sin(a) * q * 0.6, ox = Math.cos(a) * q * 1.3 + (rnd(i, seed + 1) - 0.5) * 0.3, oz = Math.sin(a) * q * 1.0 + (rnd(i, seed + 2) - 0.5) * 0.2, R = 0.030 + rnd(i, seed + 3) * 0.013, pts = [], rad = [], col = [], K = 22;
    for (let j = 0; j <= K; j++) { const u = j / K, e = u * u * (3 - 2 * u); pts.push([bx + (ox - bx) * e + Math.sin(u * 5 + i) * 0.028, -0.06 + u * L, bz + (oz - bz) * e]); rad.push(R * (0.85 + u * 0.35) * (j % 3 === 0 ? 1.14 : 1)); col.push(mul(mix([0.30, 0.27, 0.22], [0.76, 0.73, 0.66], Math.min(1, u * 1.5)), j % 3 === 0 ? 0.72 : 1)); }
    b.addTube(pts, rad, col, [0.6, 0, 0], 10);
    const top = pts[K], T = 0.17 + rnd(i, seed + 4) * 0.07;
    b.addTube([top, [top[0], top[1] + T * 0.45, top[2]], [top[0], top[1] + T * 1.05, top[2]]], [R * 0.85, R * 0.7, 0.006], [[0.72, 0.10, 0.07], RED, RED], [0.5, 0, 0], 8);
    for (let k = 0; k < 26; k++) {
      const f = (k % 13) / 13, s = k < 13 ? 1 : -1, an = f * Math.PI + (s > 0 ? 0 : Math.PI), y = top[1] + 0.01 + (k % 5) * T * 0.17, d = [Math.cos(an) * 0.62, 0.95, Math.sin(an) * 0.62];
      b.addLeaf([top[0] + Math.cos(an) * R * 0.5, y, top[2] + Math.sin(an) * R * 0.5], d, T * (0.75 + rnd(k, i) * 0.4), 0.042, mul(RED, 0.8 + rnd(k, seed) * 0.7), { center: [top[0], top[1] + T * 0.3, top[2]], droop: 0.35, flex: 0.03, phase: i + k * 0.2, base: 0.45 });
    }
  }
}
/** Clump of mussels, half buried. */
export function kerang(b, x, y, z, seed = 1, n = 9) {
  for (let i = 0; i < n; i++) { const a = i * 2.4 + seed, q = 0.05 + Math.sqrt(i / n) * 0.24, r = 0.07 + rnd(i, seed) * 0.05;
    b.at([x + Math.cos(a) * q, y + 0.03, z + Math.sin(a) * q], { ry: rnd(i, seed + 1) * 6, rz: (rnd(i, seed + 2) - 0.5) * 1.4, rx: 0.5, s: [1, 0.42, 0.62] }, () => b.addGlobe(0, 0, 0, r, (la, lo, d) => ({ h: (1 - Math.abs(d[1])) * 0.04 * Math.sin(d[0] * 30) - (d[0] < 0 ? 0.12 : 0), col: mix([0.10, 0.075, 0.05], [0.42, 0.30, 0.14], Math.max(0, Math.sin(d[0] * 16)) * 0.45 + 0.12) }), 20, 12, [0.4, 0, 0])); }
}

const L = 0.17, M = 0.21; // crab leg: thigh and shin
export const MAKHLUK = {
  /** Pale vent crab, faces +z, walks along x. Hips at y 0.15. */
  kepiting: {
    meshes: {
      badan: (b) => {
        b.at([0, 0.17, 0], { s: [1, 0.42, 0.74] }, () => b.addGlobe(0, 0, 0, 0.2, (la, lo, d) => ({ h: 0.05 * Math.sin(d[0] * 7) * Math.max(0, d[1]) + (d[2] > 0.4 && Math.abs(d[1]) < 0.35 ? 0.06 * Math.abs(Math.sin(d[0] * 14)) : 0), col: mix(SHELL, [0.62, 0.34, 0.22], sm(0.45, 0.75, noise(d[0] * 5, d[1] * 5, d[2] * 5)) * 0.55 + (d[1] < -0.1 ? 0 : 0.05)) }), 36, 22, [0.42, 0, 0]));
        for (const s of [-1, 1]) { b.addTube([[s * 0.055, 0.21, 0.12], [s * 0.065, 0.265, 0.155]], [0.014, 0.010], SHELL, [0.5, 0, 0], 7); b.addSphere(s * 0.067, 0.282, 0.16, 0.022, 0.024, 0.022, [0.02, 0.02, 0.025], [0.1, 0, 0], 12, 8); b.addSphere(s * 0.067 + 0.006, 0.292, 0.178, 0.006, 0.006, 0.005, [0.8, 0.85, 0.9], [0.2, 0, 0.8], 6, 4); b.addTube([[s * 0.02, 0.17, 0.145], [s * 0.05, 0.19, 0.24]], [0.005, 0.002], SHELL, [0.6, 0, 0], 5); }
      },
      paha: (b) => { b.addTube([[0, 0, 0], [L * 0.5, 0.018, 0], [L, 0, 0]], [0.018, 0.024, 0.016], [SHELL, mul(SHELL, 1.05), mul(SHELL, 0.8)], [0.5, 0, 0], 9); b.addSphere(L, 0, 0, 0.018, 0.018, 0.018, mul(SHELL, 0.7), [0.5, 0, 0], 8, 6); },
      betis: (b) => b.addTube([[0, 0, 0], [M * 0.45, 0.012, 0], [M, -0.01, 0]], [0.015, 0.012, 0.003], [mul(SHELL, 0.95), SHELL, [0.35, 0.18, 0.10]], [0.5, 0, 0], 8),
      capit: (b) => { b.addTube([[0, 0, 0], [0.09, 0.02, 0.05], [0.10, 0.02, 0.13]], [0.020, 0.024, 0.022], SHELL, [0.5, 0, 0], 9); b.at([0.09, 0.02, 0.19], { s: [0.72, 0.62, 1.15] }, () => b.addGlobe(0, 0, 0, 0.062, (la, lo, d) => ({ h: 0, col: mix(SHELL, [0.66, 0.34, 0.22], Math.max(0, d[2]) * 0.6) }), 20, 12, [0.4, 0, 0])); b.addTube([[0.115, 0.025, 0.235], [0.125, 0.03, 0.29], [0.095, 0.025, 0.335]], [0.022, 0.015, 0.003], [[0.68, 0.45, 0.33], [0.5, 0.24, 0.15], [0.2, 0.09, 0.06]], [0.45, 0, 0], 8); },
      jepit: (b) => b.addTube([[0, 0, 0], [-0.028, 0.004, 0.05], [0.006, 0, 0.098]], [0.018, 0.012, 0.003], [[0.68, 0.45, 0.33], [0.5, 0.24, 0.15], [0.2, 0.09, 0.06]], [0.45, 0, 0], 8),
    },
    /** travel = metres walked along its own x axis: feet stay planted while the body passes over them. */
    draw(d, m, base, travel, t) {
      const q = (...o) => mat4.multiply(...o), bob = Math.abs(Math.sin(travel * 22)) * 0.008, B = q(base, xform([0, bob, 0], { rz: Math.sin(travel * 22) * 0.03 }));
      d(m.badan, B);
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
        const ph = travel / 0.20 + (i % 2) * 0.5 + (s > 0 ? 0.25 : 0), f = ph - Math.floor(ph), swing = f < 0.6 ? 0.5 - f / 0.6 : (f - 0.6) / 0.4 - 0.5, lift = f < 0.6 ? 0 : Math.sin(((f - 0.6) / 0.4) * Math.PI) * 0.05;
        const yaw = (i - 1.5) * 0.42, hx = 0.135, hz = (1.5 - i) * 0.055, reach = 0.235 + s * swing * 0.10, hipY = 0.15 + bob, D = Math.hypot(reach, hipY - lift), al = Math.acos(Math.max(-1, Math.min(1, (L * L + D * D - M * M) / (2 * L * D)))), dn = Math.atan2(hipY - lift, reach), th = al - dn, kn = Math.PI - Math.acos(Math.max(-1, Math.min(1, (L * L + M * M - D * D) / (2 * L * M))));
        const hip = q(base, q(xform([s * hx, hipY, hz], { ry: s > 0 ? yaw : Math.PI - yaw }), xform([0, 0, 0], { rz: th })));
        d(m.paha, hip); d(m.betis, q(hip, xform([L, 0, 0], { rz: -kn })));
      }
      for (const s of [-1, 1]) {
        const w = Math.sin(t * 1.3 + s) * 0.12, C = q(B, q(xform([0, 0, 0], { s: [s, 1, 1] }), xform([0.12, 0.17, 0.09], { rx: -0.25 - w, ry: -0.1 })));
        d(m.capit, C); d(m.jepit, q(C, xform([0.062, 0.025, 0.235], { ry: -0.12 - 0.35 * Math.max(0, Math.sin(t * 2.1 + s * 2)) })));
      }
    },
  },
  /** Anglerfish, faces +x, centre at the origin, about 1.5 m long. */
  pemancing: {
    lure: [1.02, 0.66, 0],
    meshes: {
      badan: (b) => {
        b.at([0, 0, 0], { s: [1.12, 0.98, 0.76] }, () => b.addGlobe(0, 0, 0, 0.52, (la, lo, d) => {
          const back = Math.max(0, -d[0]), n = noise(d[0] * 6, d[1] * 6, d[2] * 6), jaw = d[0] > 0.45 && d[1] < 0.12 && d[1] > -0.72;
          return { h: back * back * 0.35 - Math.pow(1 - Math.abs(d[0]), 2) * 0.02 + (n - 0.5) * 0.09 - (jaw ? 0.30 * sm(0.45, 0.72, d[0]) : 0), col: jaw && d[0] > 0.62 ? [0.10, 0.018, 0.022] : mul(mix([0.13, 0.10, 0.105], [0.27, 0.19, 0.16], n), 0.75 + d[1] * 0.25) };
        }, 72, 48, [0.55, 0, 0]));
        for (let i = 0; i < 15; i++) { const a = (i / 14 - 0.5) * 1.9, big = i % 2 ? 0.10 : 0.19; b.addTube([[0.50 * Math.cos(a) + 0.04, 0.10, 0.38 * Math.sin(a)], [0.53 * Math.cos(a) + 0.06, 0.10 - big * 0.6, 0.38 * Math.sin(a)], [0.50 * Math.cos(a) + 0.04, 0.10 - big, 0.36 * Math.sin(a)]], [0.017, 0.011, 0.002], [0.74, 0.72, 0.62], [0.25, 0, 0.12], 6); }
        for (const s of [-1, 1]) { // eye in a socket, side fin
          b.addSphere(0.34, 0.25, s * 0.285, 0.085, 0.085, 0.055, [0.09, 0.07, 0.075], [0.6, 0, 0], 16, 10); b.addSphere(0.365, 0.26, s * 0.312, 0.060, 0.060, 0.040, [0.72, 0.80, 0.62], [0.12, 0, 0.35], 16, 10); b.addSphere(0.390, 0.265, s * 0.338, 0.026, 0.028, 0.018, [0.01, 0.01, 0.012], [0.08, 0, 0], 12, 8);
          for (let k = 0; k < 7; k++) b.addRibbon([[-0.12, -0.10, s * 0.36], [-0.26, -0.14 + (k - 3) * 0.035, s * 0.47], [-0.40, -0.17 + (k - 3) * 0.075, s * 0.53]], [0.05, 0.07, 0.02], mul([0.24, 0.15, 0.13], 0.8 + k * 0.06), { flex: 0.03, phase: k * 0.3, side: [0, 1, 0] });
        }
        for (let k = 0; k < 9; k++) b.addRibbon([[-0.05 - k * 0.055, 0.42 - k * 0.022, 0], [-0.15 - k * 0.06, 0.58 - k * 0.02, 0], [-0.27 - k * 0.06, 0.66 - k * 0.03, 0]], [0.06, 0.06, 0.012], [0.22, 0.14, 0.12], { flex: 0.03, phase: k * 0.4, side: [1, 0, 0] });
        const rod = []; for (let i = 0; i <= 10; i++) { const u = i / 10; rod.push([0.22 + u * 0.80, 0.44 + Math.sin(u * 2.5) * 0.52 - u * 0.09, 0]); }
        b.addTube(rod, rod.map((_, i) => 0.020 - i * 0.0013), [0.24, 0.16, 0.13], [0.6, 0, 0], 8);
        for (let k = 0; k < 5; k++) b.addTube([[1.02, 0.66, 0], [1.02 + Math.cos(k * 1.26) * 0.05, 0.57, Math.sin(k * 1.26) * 0.05]], [0.006, 0.002], [0.4, 0.8, 0.9], [0.5, 0, 0.8], 5);
        b.addSphere(1.02, 0.67, 0, 0.055, 0.062, 0.055, [0.72, 1.0, 0.95], [0.2, 0, 2.6], 16, 10);
      },
      rahang: (b) => { // pivot = jaw joint
        b.at([0.26, -0.10, 0], { s: [1.15, 0.52, 1.02] }, () => b.addGlobe(0, 0, 0, 0.36, (la, lo, d) => (d[1] > 0.42 ? { h: -0.22 * sm(0.42, 0.8, d[1]) - 0.1, col: [0.13, 0.022, 0.026] } : { h: (noise(d[0] * 6, d[1] * 6, d[2] * 6 + 3) - 0.5) * 0.08, col: mul([0.21, 0.15, 0.135], 0.8 + noise(d[0] * 9, d[1] * 9, d[2] * 9) * 0.5) }), 52, 34, [0.55, 0, 0]));
        for (let i = 0; i < 15; i++) { const a = (i / 14 - 0.5) * 2.5, big = i % 2 ? 0.24 : 0.12, x = 0.26 + 0.355 * Math.cos(a), z = 0.31 * Math.sin(a); b.addTube([[x, -0.05, z], [x + 0.03, -0.05 + big * 0.6, z], [x - 0.01, -0.05 + big, z * 0.95]], [0.018, 0.012, 0.002], [0.76, 0.74, 0.64], [0.25, 0, 0.12], 6); }
      },
      ekor: (b) => { // pivot = tail root, points to -x
        b.addTube([[0.12, 0, 0], [-0.10, 0, 0], [-0.26, 0, 0]], [0.19, 0.11, 0.055], [0.17, 0.12, 0.115], [0.55, 0, 0], 14);
        for (let k = 0; k < 9; k++) { const a = (k - 4) * 0.17; b.addRibbon([[-0.22, a * 0.12, 0], [-0.40, Math.sin(a) * 0.24, 0], [-0.58, Math.sin(a) * 0.46, 0]], [0.045, 0.085, 0.02], mul([0.24, 0.15, 0.13], 0.8 + (k % 2) * 0.3), { flex: 0.02, phase: k * 0.3, side: [0, 1, 0] }); }
      },
    },
    draw(d, m, base, t, jaw = 0.4) {
      const q = mat4.multiply; d(m.badan, base);
      d(m.rahang, q(base, xform([0.16, -0.17, 0], { rz: -0.10 - jaw * 0.55 })));
      d(m.ekor, q(base, xform([-0.66, 0.0, 0], { ry: Math.sin(t * 3.2) * 0.4 })));
    },
  },
  /** Small glowing jellyfish; everything additive. */
  ubur: {
    meshes: {
      lonceng: (b) => { const P = []; for (let i = 0; i <= 14; i++) { const u = i / 14; P.push([Math.cos(u * 1.5) * (1 + 0.06 * Math.sin(u * 9)), Math.sin(u * 1.57) * 0.85, mix(BIO, [0.75, 0.5, 1], u * 0.6)]); } b.addLathe(0, 0, P, 36, [1, 0, 0.42]); b.addLathe(0, 0, P.map(([r, y, c]) => [r * 0.62, y * 0.62, mix(c, [1, 0.6, 0.85], 0.4)]), 28, [1, 0, 0.22]); },
      renda: (b) => { for (let k = 0; k < 24; k++) { const a = (k / 24) * TAU; b.addSphere(Math.cos(a) * 0.99, 0, Math.sin(a) * 0.99, 0.045, 0.045, 0.045, [0.6, 0.95, 1], [0.3, 0, 1.7], 8, 6); } },
      tentakel: (b) => { for (let k = 0; k < 16; k++) { const a = k * 2.4, r = k < 5 ? 0.28 : 0.93, len = k < 5 ? 1.7 : 1.7 + rnd(k, 3) * 1.8, c = k < 5 ? [0.85, 0.55, 0.95] : BIO, pts = []; for (let i = 0; i <= 12; i++) { const u = i / 12; pts.push([Math.cos(a) * r * (1 - u * 0.35) + Math.sin(u * 7 + k) * 0.13 * u, -u * len, Math.sin(a) * r * (1 - u * 0.35) + Math.cos(u * 6 + k * 2) * 0.13 * u]); } b.addTube(pts, pts.map((_, i) => (k < 5 ? 0.055 : 0.020) * (1 - i / 13)), pts.map((_, i) => mul(c, 0.55 * (1 - i / 14))), [0.6, 0, 0.75], 6); } },
    },
    draw(d, m, pos, s, t, k = 1) {
      const u = Math.sin(t * 2.2), w = 1 - u * 0.13, h = 1 + u * 0.16, rz = Math.sin(t * 0.5) * 0.16;
      d(m.lonceng, xform(pos, { rz, s: [s * w, s * h, s * w] }), { glow: 0.95 * k }); d(m.renda, xform(pos, { rz, s: [s * w, s, s * w] })); d(m.tentakel, xform(pos, { rz: rz * 0.5 + Math.sin(t * 1.1) * 0.06, rx: Math.cos(t * 0.9) * 0.06, s: [s * w, s * (1.05 - u * 0.05), s * w] }), { glow: 0.9 * k });
    },
  },
  /** Lantern fish, faces +x, 1 m long at s = 1. */
  lentera: {
    meshes: { ikan: (b) => {
      b.at([0, 0, 0], { s: [1, 0.36, 0.2] }, () => b.addGlobe(0, 0, 0, 0.42, (la, lo, d) => ({ h: -Math.max(0, -d[0]) * 0.1, col: mix([0.10, 0.16, 0.22], [0.42, 0.52, 0.60], Math.max(0, -d[1]) * 0.8 + 0.1) }), 28, 16, [0.3, 0.3, 0]));
      for (const s of [-1, 1]) { b.addTri([-0.34, 0, 0], [-0.62, s * 0.20, 0], [-0.46, 0, 0], [0.2, 0.28, 0.36], [0.6, 0, 0]); b.addSphere(0.27, 0.03, s * 0.055, 0.040, 0.044, 0.022, [0.7, 0.9, 0.9], [0.1, 0, 0.7], 10, 6); b.addSphere(0.285, 0.03, s * 0.073, 0.018, 0.02, 0.010, [0.01, 0.01, 0.01], [0.1, 0, 0], 8, 5); for (let k = 0; k < 7; k++) b.addSphere(0.20 - k * 0.075, -0.085 + Math.abs(k - 2) * 0.008, s * (0.066 - k * 0.005), 0.014, 0.014, 0.012, BIO, [0.3, 0, 2.4], 6, 4); }
      b.addTri([0.05, 0.13, 0], [-0.16, 0.23, 0], [-0.18, 0.10, 0], [0.18, 0.26, 0.34], [0.6, 0, 0]);
    } },
    draw(d, m, pos, ry, s, t) { d(m.ikan, xform(pos, { ry: ry + Math.sin(t * 9) * 0.14, s })); },
  },
};

/** Floating slab of sea ice: irregular outline, thick bluish edge, raised rim of snow. Top at y = 0.10. */
export const bongkahEs = (seed, n = 13) => (b) => {
  const P = (i, r, y) => { const a = ((i % n) / n) * TAU, k = r * (0.72 + rnd(i % n, seed) * 0.42); return [Math.cos(a) * k, y, Math.sin(a) * k]; }, W = [0.74, 0.81, 0.88], E = [0.24, 0.48, 0.62], up = [0, -9, 0], c = [0, 0, 0];
  for (let i = 0; i < n; i++) {
    b.addTri(P(i, 0.90, 0.10), P(i + 1, 0.90, 0.10), [0, 0.085, 0], [mul(W, 0.92 + rnd(i, 4) * 0.1), W, W], [0.85, 0, 0], up);
    b.addTri(P(i, 1, 0.05), P(i + 1, 1, 0.05), P(i, 0.90, 0.10), mul(W, 0.9), [0.6, 0, 0], c); b.addTri(P(i + 1, 1, 0.05), P(i + 1, 0.90, 0.10), P(i, 0.90, 0.10), mul(W, 0.9), [0.6, 0, 0], c);
    b.addTri(P(i, 1, 0.05), P(i + 1, 1, 0.05), P(i, 0.97, -0.14), E, [0.25, 0, 0.03], c); b.addTri(P(i + 1, 1, 0.05), P(i + 1, 0.97, -0.14), P(i, 0.97, -0.14), E, [0.25, 0, 0.03], c);
  }
};
/** Iceberg: stacked tilted facets, 1 unit = r. Waterline at y = 0. */
export function gunungEs(b, r = 4, h = 5, seed = 1) {
  const S = 22, N = 13, pt = (i, j) => { const u = j / N, a = ((i % S) / S) * TAU, ridge = 1 + 0.35 * Math.sin(a * 2 + seed) + 0.16 * Math.sin(a * 5 + seed * 3), k = (1 - Math.pow(u, 1.5) * 0.92) * (0.80 + rnd((i % S) * 3 + Math.floor(j / 2), seed) * 0.36 + (j % 4 === 1 ? 0.06 : 0)) * r; return [Math.cos(a) * k + u * u * r * 0.35, -0.8 + u * (h + 0.8) * (0.72 + 0.28 * ridge * (j === N ? 0.95 : 1)), Math.sin(a) * k * 0.75]; };
  const col = (p, i) => mix([0.10, 0.42, 0.60], [0.74, 0.82, 0.90], sm(-0.1, 2.2, p[1] + rnd(i, seed) * 1.1));
  for (let j = 0; j < N; j++) for (let i = 0; i < S; i++) { const A = pt(i, j), B = pt(i + 1, j), C = pt(i, j + 1), D = pt(i + 1, j + 1), o = [0, h * 0.25, 0]; b.addTri(A, B, C, [col(A, i), col(B, i), col(C, i)], [0.35, 0, 0.02], o); b.addTri(B, D, C, [col(B, i + 7), col(D, i + 7), col(C, i + 7)], [0.35, 0, 0.02], o); }
  for (let i = 0; i < S; i++) b.addTri(pt(i, N), pt(i + 1, N), [r * 0.35, h * 1.02, 0], [0.72, 0.80, 0.88], [0.5, 0, 0], [0, 0, 0]);
}
