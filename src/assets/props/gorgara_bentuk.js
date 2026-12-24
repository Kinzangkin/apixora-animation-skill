// Shapes of Gorgara and the Komodo dragon he came from. Every limb is built along +z from its joint: +y = back of the animal, -y = belly side.
// gorgara_kit.js poses them. kulit() is the tool to reuse: any smooth closed skin, with correct normals.
import { mix, mul, rnd } from './parts.js';
import { noise } from './laut_kit.js';

export const HIJAU = [0.035, 0.175, 0.150], TOSKA = [0.095, 0.300, 0.225], PASIR = [0.640, 0.470, 0.250], GADING = [0.62, 0.54, 0.38], BIRU = [0.16, 0.58, 1.0];
const LIDAH = [0.86, 0.20, 0.27], MULUT = [0.42, 0.075, 0.085], BAJA = [0.36, 0.40, 0.45], KULIT = [0.72, 0, 0, 'batu'], PI = Math.PI;
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const sm = (a, b, v) => { const u = clamp((v - a) / (b - a)); return u * u * (3 - 2 * u); };
/** Value from a table [[x, y], ...], eased between the points. */
export const tabel = (T, x) => { if (x <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (x <= T[i][0]) { const [x0, y0] = T[i - 1], [x1, y1] = T[i], m = (k) => { const a = T[Math.max(0, k - 1)], c = T[Math.min(T.length - 1, k + 1)]; return (c[1] - a[1]) / (c[0] - a[0]); }, h = x1 - x0, u = (x - x0) / h; return (1 + 2 * u) * (1 - u) ** 2 * y0 + u * (1 - u) ** 2 * h * m(i - 1) + u * u * (3 - 2 * u) * y1 + u * u * (u - 1) * h * m(i); } return T[T.length - 1][1]; };

/** Closed smooth skin along +z. f(a, u) -> { p: [x, y, z], col, mat? }; a = angle round the axis (0 = belly -y, +-PI = back +y), u = 0 at the start .. 1 at the end. */
export function kulit(b, segs, rings, f, mat = KULIT) {
  b.addGlobe(0, 0, 0, 1, (la, lo, d) => { const o = f((lo * PI) / 180, (la / 90 + 1) / 2); d[0] = o.p[0]; d[1] = o.p[1]; d[2] = o.p[2]; return { col: o.col, mat: o.mat }; }, segs, rings, mat);
}
/** Reptile skin colour. back 0 (belly) .. 1 (spine). */
export function sisik(p, back, k = 1) {
  const n = noise(p[0] * 1.1 * k + 7, p[1] * 1.1 * k, p[2] * 1.1 * k), f = noise(p[0] * 6 * k, p[1] * 6 * k, p[2] * 6 * k + 4);
  let c = mix(PASIR, TOSKA, sm(0.18, 0.42, back + (n - 0.5) * 0.12)); c = mix(c, HIJAU, sm(0.5, 0.95, back + (n - 0.5) * 0.35));
  return mul(mix(c, [0.36, 0.38, 0.17], sm(0.60, 0.74, n) * 0.55 * sm(0.3, 0.5, back)), 0.78 + f * 0.44);
}
const belakang = (a) => (1 - Math.cos(a)) / 2;
const pangkal = (u) => (1 - Math.cos(PI * u)) / 2;

/** Tapered capsule from 0 to L: neighbours that share a radius share a joint ball, so chains bend without gaps. */
export function ruas(b, L, r0, r1, { segs = 24, rings = 16, bulge = 0, flat = 1, scute = 0, folds = 0, k = 1, col = null, seed = 0, mat } = {}) {
  kulit(b, segs, rings, (a, u) => {
    const w = pangkal(u), z = -r0 + w * (L + r0 + r1), q = clamp(z / L);
    let r = r0 + (r1 - r0) * q + bulge * Math.sin(PI * q);
    if (z < 0) r *= Math.sqrt(Math.max(0, 1 - (z / r0) ** 2)); else if (z > L) r *= Math.sqrt(Math.max(0, 1 - ((z - L) / r1) ** 2));
    const back = belakang(a), g = scute ? Math.abs(((z / scute) % 1 + 1) % 1 - 0.5) * 2 : 0, on = scute * (1 - sm(0.10, 0.22, back));
    r *= 1 + (folds ? folds * Math.sin(z * 9 + Math.sin(a * 2) * 1.5) * (1 - back * 0.7) : 0) - (on ? 0.05 * sm(0.72, 1, g) : 0);
    const p = [Math.sin(a) * r, -Math.cos(a) * r * flat, z];
    return { p, col: col ? (typeof col === 'function' ? col(p, back, q) : col) : mul(sisik([p[0], p[1], z + seed * 3.7], back, k), on ? 1 - 0.38 * sm(0.72, 1, g) : 1) };
  }, mat);
}
const cakar = (b, p, dir, s) => b.addTube([p, p.map((v, i) => v + dir[i] * s * 0.55 + (i === 1 ? 0.10 * s : 0)), p.map((v, i) => v + dir[i] * s)], [0.17 * s, 0.12 * s, 0.012 * s], [GADING, GADING, mul(GADING, 0.55)], [0.35, 0, 0], 7);

// ---- torso: built upright, +y up, belly +z ----
export const LEBAR = [[-0.75, 0], [-0.55, 0.78], [0, 1.42], [0.8, 1.74], [1.7, 1.66], [2.5, 1.50], [3.1, 1.22], [3.6, 0.84], [3.85, 0]];
export const DEPAN = [[-0.75, 0], [-0.5, 0.75], [0.1, 1.42], [0.9, 1.72], [1.8, 1.42], [2.6, 1.16], [3.2, 0.98], [3.6, 0.78], [3.85, 0]];
export const PUNGGUNG = [[-0.75, 0], [-0.5, 0.85], [0.1, 1.16], [1, 1.12], [2, 1.14], [2.8, 1.10], [3.3, 0.90], [3.6, 0.72], [3.85, 0]];
function badan(b, { segs = 52, rings = 64, col = null, mat, inset = 1 } = {}) {
  b.at([0, 0, 0], { rx: -PI / 2 }, () => kulit(b, segs, rings, (a, u) => { // the tube axis becomes +y, its back (+y) becomes -z
    const y = -0.75 + 4.6 * pangkal(u), c = -Math.cos(a), back = belakang(a), g = Math.abs(((y * 2.3) % 1 + 1) % 1 - 0.5) * 2, on = (1 - sm(0.12, 0.20, back)) * sm(-0.5, -0.1, y);
    const r = inset * (1 - 0.028 * on * sm(0.66, 1, g)), p = [Math.sin(a) * tabel(LEBAR, y) * r, c * tabel(c > 0 ? PUNGGUNG : DEPAN, y) * r, y];
    return { p, col: col || mul(sisik([p[0], y, p[1]], back + 0.02), 1 - 0.42 * on * sm(0.66, 1, g)) };
  }, mat));
}

// ---- head: jaw joint near the origin, snout +z, 3 units long ----
const KL = [[-0.75, 0], [-0.5, 0.74], [0.1, 1.10], [0.8, 1.06], [1.5, 0.86], [2.2, 0.80], [2.65, 0.66], [2.9, 0.40], [3.0, 0]];
const KA = [[-0.75, 0], [-0.5, 0.62], [0.1, 0.94], [0.75, 0.96], [1.3, 0.74], [2.0, 0.58], [2.55, 0.50], [2.88, 0.28], [3.0, 0]];
const bibir = (z) => -0.10 + 0.24 * (1 - sm(0.35, 1.25, z)) + 0.05 * sm(1.8, 2.8, z); // the mouth line curls up at the corner: a friendly lizard
const KB = (z) => (z < 0.35 ? 0.62 * sm(-0.75, -0.3, z) * (1 - sm(-0.1, 0.35, z)) : 0);
const pow = (v, e) => Math.sign(v) * Math.abs(v) ** e;
function kepala(b, { segs = 48, rings = 46, col = null, mat } = {}) {
  kulit(b, segs, rings, (a, u) => {
    const z = -0.75 + 3.75 * pangkal(u), w = tabel(KL, z), h = tabel(KA, z), s = pow(Math.sin(a), 0.86), c = -Math.cos(a), back = belakang(a), lip = bibir(z) * sm(3.0, 2.8, z);
    const y = c > 0 ? lip + pow(c, 0.86) * (h - lip) : lip + c * KB(z), n = z > 0.3 && c < -0.12;
    const p = [s * w * (n ? 0.93 : 1), y, z];
    if (col) return { p, col };
    if (n) return { p, col: mix(MULUT, [0.60, 0.17, 0.16], -c * 0.6), mat: [0.45, 0, 0, 'polos'] };
    return { p, col: mul(sisik(p, 0.32 + 0.68 * sm(0.42, 0.95, back) - (z < 0.3 && c < 0 ? 0.3 * -c : 0), 1.3), z > 0.3 && c < 0.10 ? 0.45 : 1) };
  }, mat);
  if (col) return;
  for (const s of [-1, 1]) {
    b.at([s * 0.36, 0.43, 2.66], { ry: s * 0.6, rx: -0.55 }, () => { b.addSphere(0, 0, 0, 0.145, 0.115, 0.10, TOSKA, [0.6, 0, 0], 16, 10); b.addSphere(0, 0.012, 0.065, 0.082, 0.052, 0.05, [0.010, 0.022, 0.022], [0.5, 0, 0], 14, 8); });
    for (let i = 0; i < 5; i++) { const z = 1.05 + i * 0.40, w = tabel(KL, z) * 0.86, l = 0.16 + (i % 2) * 0.05; b.addTube([[s * w, bibir(z) + 0.04, z], [s * w * 0.985, bibir(z) - l * 0.6, z], [s * w * 0.95, bibir(z) - l, z - 0.03]], [0.062, 0.048, 0.010], [0.80, 0.76, 0.62], [0.3, 0, 0], 8); }
    for (let i = 0; i < 7; i++) { const y = 0.52 - rnd(i, s) * 0.42, z = 0.05 - (i % 3) * 0.17, x = tabel(KL, z) * 0.93; b.addSphere(s * x, y, z, 0.07, 0.075, 0.075, mix(TOSKA, PASIR, rnd(i, 4) * 0.7), [0.7, 0, 0], 10, 7); } // cheek scales
  }
}
/** Lower jaw. Pivot = (0, 0.05, 0.15) of the head; drawn with that point at the origin. */
export const RAHANG = [0, 0.05, 0.15];
function rahang(b, { segs = 36, rings = 28, col = null, mat } = {}) {
  kulit(b, segs, rings, (a, u) => {
    const z = -0.25 + 3.12 * pangkal(u), Z = z + RAHANG[2], c = -Math.cos(a), s = pow(Math.sin(a), 0.8), w = tabel(KL, Math.max(0.1, Z)) * 0.965 * sm(-0.27, 0.15, z) * Math.sqrt(sm(2.87, 2.45, z)), top = bibir(Z) - 0.02 - RAHANG[1], dip = c > 0.25 ? 0.17 * sm(0.25, 0.6, c) * sm(0.35, 0.8, z) * sm(2.8, 2.3, z) : 0;
    const p = [s * w, c > 0 ? top + c * 0.03 - dip : top + c * (0.62 - 0.26 * sm(0.4, 2.6, z)) * sm(-0.27, 0.1, z) * Math.sqrt(sm(2.87, 2.3, z)), z];
    if (col) return { p, col };
    if (c > 0.12) return { p, col: mix(mul(HIJAU, 0.45), [0.66, 0.20, 0.20], sm(0.35, 0.8, c)), mat: [0.4, 0, 0, 'polos'] };
    return { p, col: mul(sisik(p, 0.40 * sm(-0.75, -0.05, c), 1.3), c > -0.10 ? 0.5 : 1) };
  }, mat);
  if (!col) for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const z = 1.10 + i * 0.40, w = tabel(KL, z) * 0.82, y = bibir(z) - RAHANG[1] - 0.05; b.addTube([[s * w, y, z], [s * w, y + 0.10, z], [s * w * 0.97, y + 0.18, z]], [0.055, 0.042, 0.010], [0.80, 0.76, 0.62], [0.3, 0, 0], 8); }
}

/** Fan-shaped sail leaf with ribs: root at the origin, grows along +z, blade in the yz plane. */
function daun(b, { nyala = false } = {}) {
  kulit(b, 28, 11, (a, u) => {
    const q = u, th = Math.sin(a), side = Math.cos(a), fan = 1.15 * th * sm(0, 0.10, u) * (1 - 0.0 * u), R = Math.sin(q * PI / 2) * (1 - 0.13 * th * th) * (1 + 0.055 * Math.cos(fan * 13) * q * q), rib = 0.5 + 0.5 * Math.cos(fan * 13);
    const p = [side * (0.075 * (1 - q) ** 0.7 + 0.016 + rib * 0.022 * (1 - q * 0.6)) * (1 - q ** 8), Math.sin(fan) * R * 0.98, Math.cos(fan) * R - 0.03];
    if (nyala) return { p: [p[0] * 1.25, p[1] * 1.012, p[2] * 1.012], col: mix(mul([0.06, 0.36, 1.0], 0.35 + 0.35 * q), [0.30, 0.78, 1], sm(0.45, 1, rib) * 0.7) };
    return { p, col: mul(mix(mix(HIJAU, [0.10, 0.38, 0.34], q), [0.78, 0.44, 0.13], sm(0.55, 1, q) * 0.9), 0.66 + 0.40 * rib) };
  }, nyala ? [1, 0, 1] : [0.6, 0, 0, 'polos']);
}

// ---- eye: looks along +z, radius 1 ----
const bola = (b) => {
  b.addSphere(0, 0, 0, 1, 1, 1, [0.80, 0.77, 0.66], [0.12, 0, 0.10, 'polos'], 28, 20);
  const lensa = (k, a, n, col, mat) => b.at([0, 0, 0], { rx: PI / 2 }, () => b.addLathe(0, 0, Array.from({ length: n + 1 }, (_, i) => { const r = a * (1 - i / n); return [Math.sin(r) * k, Math.cos(r) * k, col(r)]; }), 44, mat)); // turned caps: a clean circle at any distance
  lensa(1.006, 0.95, 3, () => [0.10, 0.05, 0.02], [0.12, 0, 0, 'polos']);
  lensa(1.014, 0.86, 14, (r) => mix([1.0, 0.62, 0.08], [0.72, 0.26, 0.03], sm(0.52, 0.86, r)), [0.14, 0, 0.10, 'polos']);
  lensa(1.024, 0.50, 5, () => [0.012, 0.012, 0.016], [0.12, 0, 0, 'polos']);
  b.addSphere(-0.22, 0.30, 0.96, 0.155, 0.155, 0.10, [1, 1, 1], [0.1, 0, 0.9], 12, 8); b.addSphere(0.20, -0.20, 1.01, 0.065, 0.065, 0.05, [1, 1, 1], [0.1, 0, 0.6], 10, 6);
};
const kelopak = (dir) => (b) => b.addGlobe(0, 0, 0, 1.13, (la, lo, d) => (la * dir < -3 ? null : { h: la * dir < 4 ? 0.035 : 0, col: mul(la * dir < 4 ? mul(TOSKA, 0.5) : dir > 0 ? TOSKA : mix(TOSKA, PASIR, 0.45), 0.85 + 0.35 * noise(d[0] * 5, d[1] * 5, d[2] * 5)) }), 26, 14, [0.7, 0, 0]);

// ---- feet and hands ----
function telapak(b) { // ankle at the origin, sole at y = -0.55
  kulit(b, 26, 16, (a, u) => { const z = -0.72 + 1.95 * pangkal(u), c = -Math.cos(a), e = Math.sqrt(sm(-0.72, -0.35, z) * sm(1.23, 0.8, z)), p = [pow(Math.sin(a), 0.8) * (0.56 + 0.14 * sm(-0.2, 0.9, z)) * e, c > 0 ? -0.36 + c * (0.62 - 0.40 * sm(-0.1, 1.1, z)) * e : -0.36 + pow(c, 0.5) * 0.19 * e, z]; return { p, col: sisik(p, 0.45 + 0.3 * c, 1.2) }; });
  for (const [x, ry, l] of [[-0.50, -0.42, 0.42], [-0.17, -0.12, 0.60], [0.17, 0.14, 0.58], [0.50, 0.44, 0.38]]) b.at([x, -0.35, 0.86], { ry }, () => { b.at([0, 0, 0], { rx: 0.05 }, () => ruas(b, l, 0.21, 0.185, { segs: 12, rings: 8, k: 1.5 })); cakar(b, [0, -0.03, l + 0.12], [0, -0.22, 0.95], 0.46); });
  cakar(b, [0, -0.36, -0.66], [0, -0.3, -0.9], 0.30);
}
function tangan(b) { // wrist at the origin, fingers along +z, back of the hand +y
  b.at([0, 0, 0.26], { s: [1.05, 0.62, 1] }, () => kulit(b, 18, 12, (a, u) => { const q = PI * u, p = [Math.sin(a) * Math.sin(q) * 0.38, -Math.cos(a) * Math.sin(q) * 0.38, -Math.cos(q) * 0.42]; return { p, col: sisik(p, belakang(a), 1.6) }; }));
  for (const [x, ry, l] of [[-0.27, -0.42, 0.34], [-0.09, -0.12, 0.46], [0.10, 0.14, 0.46], [0.28, 0.44, 0.34]]) b.at([x, 0.02, 0.52], { ry }, () => { ruas(b, l * 0.6, 0.125, 0.115, { segs: 8, rings: 6, k: 2 }); b.at([0, 0, l * 0.6], { rx: 0.55 }, () => { ruas(b, l * 0.55, 0.115, 0.10, { segs: 8, rings: 6, k: 2 }); cakar(b, [0, 0, l * 0.55 + 0.05], [0, -0.3, 0.95], 0.32); }); });
}
/** Steel sleeve round a limb: two rims, bolts, a hazard ring. Axis +z. */
export function selongsong(b, L, r0, r1, { n = 8 } = {}) {
  const M = [0.30, 0.55, 0, 'polos'], D = mul(BAJA, 0.45), Y = [0.72, 0.42, 0.05], R = (y) => r0 + (r1 - r0) * (y / L);
  b.at([0, 0, 0], { rx: PI / 2 }, () => {
    b.addLathe(0, 0, [[R(0) - 0.1, 0, D], [R(0) + 0.05, 0, BAJA], [R(0) + 0.08, 0.04, BAJA], [R(0.16 * L) + 0.08, 0.16 * L, BAJA], [R(0.2 * L) + 0.02, 0.2 * L, BAJA], [R(0.62 * L) + 0.02, 0.62 * L, Y], [R(0.72 * L) + 0.02, 0.72 * L, BAJA], [R(0.8 * L) + 0.02, 0.8 * L, BAJA], [R(0.84 * L) + 0.08, 0.84 * L, BAJA], [R(L) + 0.08, L - 0.04, BAJA], [R(L) + 0.05, L, D], [R(L) - 0.1, L, D]], 26, M);
    for (const y of [0.10 * L, 0.92 * L]) for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2 + 0.2; b.addSphere(Math.cos(a) * (R(y) + 0.09), y, Math.sin(a) * (R(y) + 0.09), 0.055, 0.055, 0.055, mul(BAJA, 1.3), [0.25, 0.6, 0], 8, 6); }
  });
}

// ---- proportions shared with the rig ----
export const PAHA = 2.05, BETIS = 1.95, LENGAN = 1.30, HASTA = 1.20, EKOR_N = 12, LEHER_N = 4;
export const ekorL = (i) => 0.86 - i * 0.012, ekorR = (i) => 1.06 * (1 - i / (EKOR_N + 0.55)) ** 1.15 + 0.035, leherR = (i) => 1.00 - 0.055 * i;
export const LEHER_L = 0.45;

export const BENTUK = {
  gg_badan: (b) => badan(b),
  gg_kepala: (b) => kepala(b), gg_rahang: (b) => rahang(b), gg_mata: bola, gg_kelopakA: kelopak(1), gg_kelopakB: kelopak(-1),
  gg_alis: (b) => ruas(b, 0.62, 0.15, 0.11, { segs: 14, rings: 10, bulge: 0.03, k: 2, col: (p) => mul(HIJAU, 0.8 + noise(p[0] * 9, p[1] * 9, p[2] * 9) * 0.5) }),
  gg_paha: (b) => ruas(b, PAHA, 1.02, 0.66, { segs: 26, rings: 18, bulge: 0.06, col: (p, k) => sisik(p, 0.36 + 0.55 * k) }),
  gg_betis: (b) => ruas(b, BETIS, 0.68, 0.50, { segs: 24, rings: 16, bulge: 0.05, col: (p, k) => sisik([p[0], p[1], p[2] + 9], 0.36 + 0.5 * k) }),
  gg_telapak: telapak, gg_tangan: tangan,
  gg_lengan: (b) => ruas(b, LENGAN, 0.60, 0.42, { segs: 20, rings: 14, bulge: 0.05, col: (p, k) => sisik([p[0], p[1], p[2] + 5], 0.36 + 0.55 * k) }),
  gg_hasta: (b) => ruas(b, HASTA, 0.44, 0.31, { segs: 18, rings: 13, bulge: 0.05, col: (p, k) => sisik([p[0], p[1], p[2] + 2], 0.36 + 0.5 * k, 1.3) }),
  ...Object.fromEntries(Array.from({ length: LEHER_N }, (_, i) => [`gg_leher${i}`, (b) => ruas(b, LEHER_L, leherR(i), leherR(i + 1), { segs: 32, rings: 16, folds: 0.035, seed: i * 0.12 })])),
  ...Object.fromEntries(Array.from({ length: EKOR_N }, (_, i) => [`gg_ekor${i}`, (b) => ruas(b, ekorL(i), ekorR(i), ekorR(i + 1), { segs: 26 - i, rings: 14, scute: i < 9 ? 0.29 : 0, seed: i * 0.24, k: 1 + i * 0.06 })])),
  gg_daun: (b) => daun(b), gg_daunNyala: (b) => daun(b, { nyala: true }),
  gg_perutNyala: (b) => b.at([0, 0, 0], { rx: -PI / 2 }, () => kulit(b, 40, 40, (a, u) => { // additive patch, fades to black at its edge
    const y = -0.15 + 2.6 * u, q = Math.sin(a) * 0.95 * Math.sin(PI * u) ** 0.5, g = Math.abs(((y * 2.3) % 1 + 1) % 1 - 0.5) * 2, e = (1 - Math.abs(q / 0.95) ** 1.6) * Math.sin(PI * u) * (1 - 0.55 * sm(0.62, 1, g));
    return { p: [Math.sin(q) * tabel(LEBAR, y) * 1.02, -Math.cos(q) * tabel(DEPAN, y) * 1.02 + (Math.cos(a) < 0 ? 0.03 : 0), y], col: mix([0, 0, 0], [0.16, 0.62, 1], e) };
  }, [1, 0, 1])),
  gg_lidah: (b) => ruas(b, 0.5, 0.30, 0.30, { segs: 20, rings: 12, flat: 0.34, col: (p, k) => mul(LIDAH, (0.72 + 0.3 * k) * (1 - 0.35 * Math.exp(-((p[0] / 0.045) ** 2)) * (k > 0.6 ? 1 : 0))), mat: [0.28, 0, 0, 'polos'] }),
  gg_lidahUjung: (b) => { for (const s of [-1, 1]) b.at([s * 0.13, 0, 0], { ry: s * 0.34 }, () => ruas(b, 0.55, 0.17, 0.06, { segs: 14, rings: 10, flat: 0.5, col: (p, k) => mul(LIDAH, 0.75 + 0.3 * k), mat: [0.28, 0, 0, 'polos'] })); },
  gg_bajaPaha: (b) => selongsong(b, 0.95, 0.98, 0.84, { n: 10 }), gg_bajaBetis: (b) => selongsong(b, 1.05, 0.73, 0.60),
  gg_bajaLutut: (b) => { b.addGlobe(0, 0, 0, 0.80, (la, lo, d) => (d[1] < 0.15 ? null : { col: d[1] < 0.28 ? mul(BAJA, 0.5) : BAJA }), 28, 24, [0.3, 0.55, 0]); b.at([0, 0.80, 0], {}, () => b.addSphere(0, 0, 0, 0.15, 0.07, 0.15, [0.72, 0.42, 0.05], [0.3, 0.5, 0], 14, 8)); },
  // light volumes for the x-ray ghost
  gg_hantuBadan: (b) => badan(b, { segs: 32, rings: 28, col: BIRU, mat: [1, 0, 1] }), gg_hantuKepala: (b) => kepala(b, { segs: 28, rings: 24, col: BIRU, mat: [1, 0, 1] }),
};

// ---- the ordinary Komodo dragon: 2.6 units long, belly 0.2 above the ground ----
export const KM = { S: 0.155, EKOR: 9, ekorL: 0.145, ekorR: (i) => 0.125 * (1 - i / 9.4) ** 1.1 + 0.008, PAHA: 0.25, BETIS: 0.22 };
export const BENTUK_KOMODO = {
  km_badan: (b) => { b.at([0, 0, -0.42], { s: [1.12, 0.86, 1] }, () => ruas(b, 0.80, 0.165, 0.155, { segs: 40, rings: 34, bulge: 0.055, scute: 0.06, k: 5 })); },
  km_leher: (b) => ruas(b, 0.17, 0.142, 0.122, { segs: 30, rings: 18, folds: 0.03, k: 5 }),
  km_kepala: (b) => b.at([0, 0, 0], { s: KM.S }, () => kepala(b, { segs: 44, rings: 40 })), km_rahang: (b) => b.at([0, 0, 0], { s: KM.S }, () => rahang(b, { segs: 32, rings: 26 })),
  km_mata: (b) => b.at([0, 0, 0], { s: KM.S }, () => bola(b)), km_kelopak: (b) => b.at([0, 0, 0], { s: KM.S }, () => kelopak(1)(b)),
  km_paha: (b) => ruas(b, KM.PAHA, 0.092, 0.062, { segs: 20, rings: 14, k: 7, col: (p, k) => sisik(p, 0.4 + 0.5 * k, 6) }),
  km_betis: (b) => ruas(b, KM.BETIS, 0.062, 0.046, { segs: 18, rings: 14, k: 7, col: (p, k) => sisik(p, 0.4 + 0.5 * k, 6) }),
  km_kaki: (b) => { b.at([0, 0.03, 0.02], { s: [1, 0.55, 1.1] }, () => ruas(b, 0.05, 0.06, 0.055, { segs: 16, rings: 10, k: 7 })); for (let i = -2; i <= 2; i++) b.at([i * 0.022, 0.022, 0.07], { ry: i * 0.30 }, () => { ruas(b, 0.055, 0.017, 0.013, { segs: 8, rings: 6, k: 8 }); cakar(b, [0, 0, 0.06], [0, -0.25, 0.95], 0.06); }); },
  km_lidah: (b) => { b.addTube([[0, 0, 0], [0, 0.004, 0.13], [0, -0.004, 0.24]], [0.017, 0.015, 0.012], LIDAH, [0.3, 0, 0], 8); for (const s of [-1, 1]) b.addTube([[0, -0.004, 0.23], [s * 0.022, 0, 0.29], [s * 0.055, 0.012, 0.34]], [0.011, 0.008, 0.002], LIDAH, [0.3, 0, 0], 7); },
  ...Object.fromEntries(Array.from({ length: KM.EKOR }, (_, i) => [`km_ekor${i}`, (b) => ruas(b, KM.ekorL, KM.ekorR(i), KM.ekorR(i + 1), { segs: 22 - i, rings: 12, k: 5, seed: i * 0.04 })])),
};
