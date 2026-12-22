// Bumi Terbelah: bola dunia di ruang angkasa yang dibuka seperti kubah, dengan kerak, mantel, inti luar dan inti dalam di bidang potongnya.
// Pusat bumi di PC, jari-jari R meter (1 m = 1274 km). sceneProps.ruang memilih set: 0 planet, 1 di dalam mantel, 2 inti luar, 3 di depan inti dalam.
// Bujur-bola 0 = tengah bukaan. Bukaan dibatasi dua bidang potong di -buka*90 dan +buka*90 derajat; kulit bumi bergeser ke bawah kulit di belakangnya.
import { GLOW, RAD, TAU, awan, clamp, fbm, gempa, mix3, noise, onSphere, permukaan, pita, ramp, sheet, smooth } from '../props/bumi_kit.js';
import { mat4 } from '../../engine/math.js';
import { rnd } from '../props/parts.js';

const R = 5, RO = 2.73, RI = 0.96, PC = [0, 1.6, -2], A0 = 54, L0 = 198; // Indonesia ada di bujur-bola -80, tepat di kiri bukaan
const TEAL = [0.10, 1.0, 0.82], NF = 6, NW = 108, NS = 84, NR = 12, FROM = [0, 0, -60], DARK = [0.010, 0.016, 0.034];
const BOR = 58 * RAD;                                    // arah titik bor pada bidang potong kanan (derajat di atas khatulistiwa)
const QUAKE = 146 * RAD;                                 // arah pusat gempa saat bumi terbuka penuh
const polar = (r, th, z = 0) => [r * Math.cos(th), r * Math.sin(th), z];

// ---------- bidang potong ----------
const MANTLE = [[0, [0.86, 0.22, 0.035]], [0.10, [0.62, 0.115, 0.025]], [0.45, [0.36, 0.045, 0.020]], [0.80, [0.20, 0.026, 0.020]], [0.90, [0.12, 0.022, 0.020]], [1, [0.08, 0.020, 0.020]]];
/** Sel konveksi: panas naik di plume, dingin turun di antaranya. ph 0..1 memutar pola di dalam sel (berulang mulus). */
function cell(th, s, ph) {
  const w = (noise(th * 2.2 + 9, s * 2.5, 3) - 0.5) * 0.5, q = ((th + w * 0.5) / Math.PI + 0.5) * 6, k = Math.floor(q), u = q - k, dir = k % 2 ? -1 : 1;
  const x = u - 0.5, y = s - 0.48, a = Math.atan2(y, x * 1.05) * dir, rr = Math.hypot(x, y) * 2, plume = Math.exp(-(((dir > 0 ? 1 - u : u) / (0.10 + 0.16 * s * s)) ** 2));
  const flow = (0.5 + 0.5 * Math.sin(a * 2 - ph * TAU + rr * 7.5 + w * 7)) ** 3 * smooth(rr * 3) * smooth((1.15 - rr) * 3) + 0.5 * (0.5 + 0.5 * Math.sin(a * 5 - ph * TAU * 2 - rr * 9 + w * 9)) ** 4 * smooth(rr * 2.5) * smooth((1.1 - rr) * 3);
  return { plume: plume * (1 - smooth((s - 0.80) * 5)), flow };
}
function mantleFace(b, side) {
  const th = (u) => (u - 0.5) * Math.PI, r = (v) => RO + (R * 0.988 - RO) * v;
  sheet(b, 150, 30, (u, v) => { const n = fbm(th(u) * 7, v * 5, side, 3); return polar(side * r(v), side * th(u), -0.03 + n * 0.10); }, (u, v) => {
    const c = cell(th(u) * side, v, 0.2), n = fbm(th(u) * 9 + side * 5, v * 7, 2, 4), t = clamp(v - c.plume * 0.42 - (n - 0.5) * 0.45);
    return mix3(ramp(MANTLE, t), [0.04, 0.012, 0.012], v > 0.985 ? 0.6 : 0).map((q) => q * (0.72 + n * 0.6));
  }, [0.95, 0, 0.30], FROM);
}
function mantleFlow(b, side, k) {
  const th = (u) => (u - 0.5) * Math.PI, r = (v) => RO + (R * 0.97 - RO) * v;
  sheet(b, 130, 24, (u, v) => polar(side * r(v), side * th(u), 0.09), (u, v) => { const c = cell(th(u) * side, v, k / NF), e = smooth(v * 12) * smooth((1 - v) * 7), g = (c.flow * (0.34 - 0.20 * v) + c.plume * 0.20) * e; return [g * 1.0, g * 0.34, g * 0.06]; }, GLOW, FROM);
}
function crustFace(b, side) {
  const band = (r0, r1, z, col, e, n = 150) => sheet(b, n, 1, (u, v) => polar(side * (r0 + (r1 - r0) * v), side * (u - 0.5) * Math.PI, z), (u) => col.map((q) => q * (0.8 + 0.5 * noise(u * 90, side))), [0.8, 0, e], FROM);
  band(R * 0.985, R * 0.997, 0.105, [0.30, 0.20, 0.12], 0.25); band(R * 0.995, R * 0.9995, 0.115, [0.62, 0.50, 0.34], 0.45);
}
function coreBase(b, side) {
  sheet(b, 120, 20, (u, v) => { const r = RI * 0.8 + (RO - RI * 0.8) * v; return polar(side * r, side * (u - 0.5) * Math.PI, 0); }, (u, v) => { const n = fbm(u * 14, v * 6, 8 + side, 3); return ramp([[0, [0.80, 0.30, 0.04]], [0.5, [0.52, 0.135, 0.016]], [0.93, [0.40, 0.085, 0.012]], [1, [0.16, 0.03, 0.012]]], clamp(v + (n - 0.5) * 0.2)).map((q) => q * (0.7 + 0.45 * n)); }, [0.9, 0.1, 0.36], FROM);
}
/** Besi cair: guratan berpilin; dua lembar berputar berlainan kecepatan supaya polanya terus berubah. */
function swirl(b, seed, twist, z) {
  sheet(b, 200, 26, (u, v) => polar(RI * 0.95 + (RO * 0.99 - RI * 0.95) * v, u * TAU, z), (u, v) => {
    const a = (u % 1) * TAU + twist * v * v * 2.4 + 0.5 * Math.sin(u * TAU * 3 + v * 5), n = fbm(Math.cos(a) * 1.5 + seed, Math.sin(a) * 1.5, v * 6.5, 3), k = Math.max(0, 1 - Math.abs(n - 0.5) * 9) ** 2, m = noise(Math.cos(a * 1) * 2 + 4, Math.sin(a) * 2 + seed, v * 2);
    const e = smooth(v * 6) * smooth((1 - v) * 9), g = (k * 1.05 + smooth((n - 0.55) * 5) * 0.22) * e * (0.35 + m); return [g, g * 0.50, g * 0.10];
  }, GLOW, FROM);
}
function ringGlow(b, r, w0, w1, col) { sheet(b, 120, 2, (u, v) => polar(r + (v < 0.5 ? -w0 * (1 - v * 2) : w1 * (v * 2 - 1)), u * TAU, 0), (u, v) => (v > 0.2 && v < 0.8 ? col : [0, 0, 0]), GLOW, FROM); }
/** Cakram cahaya: terang di tengah, habis di tepi. pow besar = lebih terpusat. */
function discGlow(b, col, pow = 2, n = 14) { sheet(b, 48, n, (u, v) => polar(Math.max(1e-3, v), u * TAU, 0), (u, v) => col.map((q) => q * (1 - v) ** pow), GLOW, FROM); }

/** Bola logam berkristal: faset tak beraturan, tiap keping sedikit lain warnanya. */
function crystalBall(b, r, nu, nv, { e = 1, rough = 0.22, bump = 0.012, warm = 0 } = {}) {
  const P = (i, j) => { const jj = clamp(j, 0, nv), pole = jj === 0 || jj === nv, a = ((i % nu) + (pole ? 0 : (rnd(i % nu, jj + 3) - 0.5) * 0.75 + (jj % 2) * 0.5)) / nu * TAU, ph = ((jj + (pole ? 0 : (rnd(i % nu, jj + 90) - 0.5) * 0.7)) / nv) * Math.PI, k = r * (1 + (pole ? 0 : (rnd(i % nu, jj + 40) - 0.5) * bump)); return [Math.sin(ph) * Math.cos(a) * k, Math.cos(ph) * k, Math.sin(ph) * Math.sin(a) * k]; };
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) for (const T of [[[i, j], [i + 1, j], [i, j + 1]], [[i + 1, j], [i + 1, j + 1], [i, j + 1]]]) {
    const v = rnd(i * 3 + T.length + T[1][1], j * 7 + T[0][0]), c = mix3([1.0, 0.70 - warm * 0.30, 0.30 - warm * 0.21], [1.0, 0.93 - warm * 0.20, 0.74 - warm * 0.46], v).map((q) => q * (0.72 + v * 0.28));
    b.addTri(...T.map(([x, y]) => P(x, y)), c, [rough, 0.8, e * (0.45 + 0.75 * v)], [0, 0, 0]);
  }
}

// ---------- gelombang gempa ----------
const WAVES = {};
const wavesOf = (k) => (WAVES[k] ||= gempa(k, { frames: NW, from: QUAKE }));
const COLP = [0.30, 0.86, 1.0], COLS = [1.0, 0.30, 0.62];
function front(b, kind, f) {
  const P = wavesOf(kind), col = kind === 'P' ? COLP : COLS, near = (i) => { const A = P[i]?.[f], B = P[i + 1]?.[f]; return A && B && Math.hypot(A[0] - B[0], A[1] - B[1]) < 0.16; };
  const k = (i) => (near(i) && near(i - 1) ? 1 : 0); // ujung muka gelombang memudar
  for (let i = 0; i < P.length - 1; i++) if (near(i)) { const A = P[i][f], B = P[i + 1][f], g = Math.min(1, Math.hypot(A[0] - B[0], A[1] - B[1]) / 0.012); pita(b, [A[0] * R, A[1] * R], [B[0] * R, B[1] * R], 0.13, col, 0, k(i) * g, k(i + 1) * g); }
}
/** Titik tempat gelombang S padam: tepat di tepi inti luar yang cair. */
function padam(b) { for (const q of wavesOf('S')) { const e = q[q.length - 1], r = Math.hypot(e[0], e[1]); if (r > 0.62) continue; b.at([(e[0] / r) * RO, (e[1] / r) * RO, 0], { s: 0.24 }, () => discGlow(b, [1, 0.35, 0.62], 2, 5)); } }
/** Jejak sinar, dipotong per selang waktu supaya bisa tumbuh. */
function rays(b, kind, f0, f1) {
  const P = wavesOf(kind), col = kind === 'P' ? COLP : COLS;
  for (let i = 2; i < P.length; i += kind === 'P' ? 6 : 8) for (let f = f0; f < f1; f++) { const A = P[i][f], B = P[i][f + 1]; if (!A || !B) continue; pita(b, [A[0] * R, A[1] * R], [B[0] * R, B[1] * R], 0.035, col, 0); }
}

// ---------- apel ----------
const appleR = (ph) => 5.15 * (1 - 0.40 * Math.exp(-((ph / 0.42) ** 2)) - 0.16 * Math.exp(-(((Math.PI - ph) / 0.34) ** 2)) + 0.035 * Math.sin(ph) ** 2 - 0.10 * smooth((ph - 1.7) / 1.5) * Math.sin(ph));
const APPLE_CUT = 40;
function appleSkin(b) {
  const C = [0, 0, 0], col = (l, ph) => {
    const st = fbm(l * 0.42, ph * 0.9, 3, 3), sp = noise(l * 0.9, ph * 40, 7) > 0.93 ? 1 : 0; let c = mix3([0.50, 0.012, 0.016], [0.74, 0.055, 0.020], clamp((st - 0.35) * 2.4));
    c = mix3(c, [0.72, 0.42, 0.06], clamp(smooth(1 - ph / 0.62) * (0.5 + st) + smooth((ph - 2.5) / 0.5) * 0.6 * st)); return mix3(c, [0.86, 0.55, 0.22], sp * 0.30);
  };
  sheet(b, 160, 90, (u, v) => { const l = APPLE_CUT + u * (360 - 2 * APPLE_CUT), ph = 0.02 + v * (Math.PI - 0.04), r = appleR(ph) * (1 + 0.010 * Math.cos(5 * l * RAD) * smooth((ph - 1.2) / 1.6)); return [r * Math.sin(ph) * Math.sin(l * RAD), r * Math.cos(ph), r * Math.sin(ph) * Math.cos(l * RAD)]; }, (u, v) => col(APPLE_CUT + u * (360 - 2 * APPLE_CUT), v * Math.PI), [0.85, 0, 0.05], C);
  const stem = []; for (let i = 0; i <= 8; i++) { const u = i / 8; stem.push([u * u * 0.7, 2.7 + u * 2.6, -0.1 * u]); }
  b.addTube(stem, stem.map((_, i) => 0.13 + 0.05 * Math.abs(i / 8 - 0.35) + (i === 8 ? 0.06 : 0)), [0.20, 0.115, 0.05], undefined, 12);
  const L = [0.12, 0.34, 0.06]; // daun: lembar melengkung dengan tulang
  sheet(b, 18, 10, (u, v) => { const w = Math.sin(Math.PI * u ** 0.8) * 0.72, y = v * 2 - 1; return [0.45 + u * 2.7, 4.45 + Math.sin(u * 2.3) * 0.75 + y * w * 0.72 + Math.abs(y) * 0.10 * w, -0.05 + y * w * 0.45 + u * 0.4]; }, (u, v) => { const y = Math.abs(v * 2 - 1); return mix3(L, y < 0.12 ? [0.32, 0.52, 0.16] : [0.07, 0.24, 0.04], y < 0.12 ? 0.8 : 0.25 + 0.4 * Math.max(0, Math.sin(u * 40 - y * 9))); }, [0.7, 0, 0.10], [1.8, 3, -20]);
}
function appleFace(b, side) {
  const ph = (u) => u * Math.PI, at = (u, v, z) => { const r = appleR(ph(u)) * v; return [side * r * Math.sin(ph(u)), r * Math.cos(ph(u)), z]; };
  sheet(b, 100, 26, (u, v) => at(u, v * 0.990, 0.02 * noise(u * 30, v * 20, side)), (u, v) => { const n = fbm(u * 40, v * 18, side, 3), c = mix3([0.56, 0.44, 0.22], [0.62, 0.53, 0.30], n); return mix3(c, [0.66, 0.66, 0.30], smooth((v - 0.93) * 14) * 0.7).map((q) => q * (v < 0.42 ? 0.93 : 1)); }, [0.8, 0, 0.26], FROM);
  sheet(b, 100, 2, (u, v) => at(u, 0.988 + v * 0.012, 0.03), () => [0.62, 0.02, 0.02], [0.3, 0, 0.1], FROM); // kulit
  const core = (k, col, z) => sheet(b, 40, 1, (u, v) => { const y = (u - 0.5) * 3.6, w = (0.35 + 0.95 * Math.cos((u - 0.5) * Math.PI) ** 0.7) * k; return [side * w * v, y * k - 0.25, z]; }, () => col, [0.8, 0, 0.22], FROM);
  core(1, [0.44, 0.38, 0.13], 0.035); core(0.95, [0.62, 0.50, 0.26], 0.04); core(0.45, [0.34, 0.22, 0.08], 0.045);
  b.addSphere(side * 0.36, -0.1, 0.05, 0.17, 0.36, 0.09, [0.11, 0.035, 0.015], [0.25, 0, 0], 16, 12);
}

// ---------- ruang 1: arus batu mantel ----------
const PER = 14;
function current(b, seed, rad, hot, fine) {
  const ny = fine ? 124 : 66, nu = fine ? 70 : 36, H = (u, v) => { // guratan memanjang searah arus, berpilin pelan
    const a = v * TAU, c = Math.cos(a), s = Math.sin(a), w = (noise(u * 3.2, c * 1.1 + seed, s * 1.1) - 0.5) * 2.6, n = fbm(u * 5.5 + w, c * 0.75 + seed * 3, s * 0.75 + w * 0.2, 2), m = fbm(u * 3 + w * 0.7 + 8, c * 0.8 + seed, s * 0.8, 3);
    return { n, m, big: noise(u * 2.4 + 5, c * 0.9 + seed * 7, s * 0.9) };
  };
  sheet(b, ny, nu, (v, u) => { const h = H(u, v % 1), a = (u - 0.5) * 3.7, r = rad * (0.80 + h.big * 0.42 - Math.exp(-(((h.n - 0.5) / 0.05) ** 2)) * 0.05); return [Math.sin(a) * r, v * PER, Math.cos(a) * r * 0.75]; }, (v, u) => {
    const h = H(u, v % 1), d = Math.abs(h.n - 0.5), vein = 0.75 * Math.exp(-((d / 0.030) ** 2)) + 0.35 * Math.exp(-((d / 0.10) ** 2)) + 0.20 * Math.max(0, Math.sin(h.n * 70)) ** 3, warm = smooth((h.m - 0.60 + hot * 0.22) * 4.5), edge = Math.abs(u - 0.5) * 2;
    return mix3(mix3([0.050, 0.011, 0.012], [0.44, 0.070, 0.014], warm * (0.35 + hot * 0.65)), [1.0, 0.34, 0.05], vein * (0.22 + 0.72 * hot) * (0.35 + 0.65 * warm)).map((q) => q * (1 - 0.7 * edge ** 3) * (0.75 + h.big * 0.5));
  }, [0.95, 0, 0.55], (p) => [0, p[1], -1]);
}
const CURRENTS = [ // x, z, jari-jari, panas, kecepatan (naik +), miring
  [0.5, -7.2, 2.9, 0.95, 0.62, -0.10], [-4.1, -5.0, 2.5, 0.35, -0.38, 0.06], [4.7, -4.6, 2.3, 0.28, -0.44, -0.14], [-1.9, -10.5, 2.8, 0.60, 0.46, 0.10], [4.0, -10.8, 3.0, 0.55, 0.34, 0.03], [-7.6, -9.0, 3.0, 0.50, 0.40, -0.06], [8.6, -8.5, 3.0, 0.45, 0.36, 0.08], [-10.4, -5.0, 2.6, 0.25, -0.4, 0.1], [11.6, -5.5, 2.6, 0.25, -0.35, -0.1],
];

// ---------- ruang 2: lautan besi cair ----------
const TILE = 12;
function sea(b, seed, amp) {
  const W = []; for (let i = 0; i < 9; i++) { const kx = Math.round((rnd(i, seed) - 0.5) * 9), kz = Math.round((rnd(i, seed + 1) - 0.5) * 9) || 1; W.push([kx, kz, rnd(i, seed + 2) * TAU, 1 / (1 + Math.hypot(kx, kz) * 0.75)]); }
  const h = (x, z) => W.reduce((s, [a, c, p, k]) => s + k * (1 - 2 * Math.abs(Math.sin(((a * x + c * z) / TILE) * Math.PI + p))), 0) * amp;
  sheet(b, 44, 44, (u, v) => { const x = u * TILE, z = v * TILE; return [x, h(x, z), z]; }, (u, v) => { const k = clamp(h(u * TILE, v * TILE) / amp / 2.6 + 0.5); return ramp([[0, [0.11, 0.014, 0.006]], [0.40, [0.42, 0.075, 0.010]], [0.66, [0.80, 0.24, 0.030]], [0.86, [1.0, 0.50, 0.10]], [1, [1.0, 0.84, 0.46]]], k); }, [0.75, 0.2, 0.40], (p) => [p[0], -50, p[2]]);
}
function roof(b) { // dasar mantel: langit-langit batu yang membara dari bawah
  sheet(b, 96, 66, (u, v) => { const x = (u - 0.5) * 60, z = 6 - v * 42, n = fbm(x * 0.22, z * 0.22, 2, 4); return [x, 10.5 - n * 5.5 - Math.abs(x) * 0.05 + v * -1.5, z]; }, (u, v) => { const x = (u - 0.5) * 60, z = 6 - v * 42, n = fbm(x * 0.22, z * 0.22, 2, 4), c = Math.max(0, 1 - Math.abs(fbm(x * 0.4, z * 0.4, 9, 3) - 0.5) * 13); return mix3(mix3([0.022, 0.007, 0.010], [0.22, 0.035, 0.012], smooth((n - 0.45) * 3.4)), [1, 0.30, 0.04], c * 0.55); }, [0.95, 0, 0.42], (p) => [p[0], 60, p[2]]);
}
function whirl(b) { // pusaran pendar di permukaan
  sheet(b, 160, 22, (u, v) => { const r = 0.3 + v * 6.2; return [Math.cos(u * TAU) * r, 0, Math.sin(u * TAU) * r]; }, (u, v) => { const g = (0.5 + 0.5 * Math.sin(u * TAU * 3 + Math.log(0.08 + v) * 5.5)) ** 4 * smooth((1 - v) * 2.2) * smooth(v * 8) * (0.6 + 0.6 * noise(Math.cos(u * TAU) * 3, Math.sin(u * TAU) * 3, v * 8)); return [g, g * 0.66, g * 0.26]; }, GLOW, [0, -60, 0]);
}
/** Garis medan magnet: lengkung dipol r = L sin^2. */
const fieldPt = (L, u) => { const a = (0.10 + u * 0.80) * Math.PI, r = L * Math.sin(a) ** 2; return [-Math.cos(a) * r, Math.sin(a) * r * 1.18 - 0.6, 0]; };
const FIELD = [[3.4, 0.25], [4.7, -0.35], [6.0, 0.10], [7.4, 0.62], [7.8, -0.70], [9.6, 0.15]];

const side2 = (name, fn) => ({ [`${name}K`]: (b) => fn(b, -1), [`${name}N`]: (b) => fn(b, 1) });

export default {
  id: 'bumi_belah',
  title: 'Bumi Terbelah',
  desc: 'planet bumi yang dibuka: kerak, mantel yang mengalir, inti luar besi cair, inti dalam menyala; gelombang gempa, perbandingan apel, dan tiga ruang di dalam bumi',
  freeHeight: true,
  safeZone: { xMin: -3, xMax: 3, zMin: -1, zMax: 5 },
  sceneProps: ['ruang', 'buka', 'arah', 'lapis', 'gelombang', 'titik', 'target', 'apel', 'kilau'],
  getLamps: (t, p) => { const r = Math.round(p.ruang ?? 0); return r === 1 ? [[0.5, 3, -2.0, 1.6], [-3.4, 0.5, 1, 0.8], [3.6, 5, 0, 0.8]] : r === 2 ? [[0, 1.6, -7, 5], [-4, 1.6, -1, 1.2], [4, 1.6, -2, 1.2]] : r === 3 ? [[-1.9, 1.8, 0.8, 3], [2.0, 2.6, 0.8, 3]] : [[PC[0], PC[1], PC[2] + 2.6, 1.0 * smooth((p.buka ?? 0.6) * 3) * smooth((p.lapis ?? 1) * 4 - 3) * (1 - smooth((p.apel ?? 0) * 3))]]; },

  build() {},
  meshes: {
    kulitA: (b) => permukaan(b, 90, 270, R, L0),
    kulitK2: (b) => permukaan(b, -90, -A0, R, L0), kulitK1: (b) => permukaan(b, -A0, 0, R, L0), kulitN1: (b) => permukaan(b, 0, A0, R, L0), kulitN2: (b) => permukaan(b, A0, 90, R, L0),
    awanA: (b) => awan(b, 90, 270, R), awanK2: (b) => awan(b, -90, -A0, R), awanK1: (b) => awan(b, -A0, 0, R), awanN1: (b) => awan(b, 0, A0, R), awanN2: (b) => awan(b, A0, 90, R),
    ...side2('mantel', mantleFace), ...side2('kerak', crustFace), ...side2('luar', coreBase),
    ...Object.fromEntries(Array.from({ length: NF }, (_, k) => [[`alirK${k}`, (b) => mantleFlow(b, -1, k)], [`alirN${k}`, (b) => mantleFlow(b, 1, k)]]).flat()),
    pusar1: (b) => swirl(b, 3, 1.4, 0.012), pusar2: (b) => swirl(b, 11, -0.9, 0.018),
    intiDalam: (b) => crystalBall(b, RI, 44, 26, { e: 1.15 }),
    garisKerak: (b) => ringGlow(b, R * 0.99, 0.30, 0.05, [0.9, 0.55, 0.25]), garisMantel: (b) => ringGlow(b, (R + RO) / 2, 1.1, 1.1, [0.9, 0.22, 0.05]), garisLuar: (b) => ringGlow(b, RO, 0.45, 0.10, [1, 0.62, 0.16]), garisDalam: (b) => ringGlow(b, RI, 0.1, 0.5, [1, 0.86, 0.5]),
    tepiGelap: (b) => { ringGlow(b, RO, 0.03, 0.03, [0.10, 0.24, 0.36]); ringGlow(b, RI, 0.03, 0.03, [0.10, 0.24, 0.36]); },
    udara: (b) => { ringGlow(b, R * 1.022, 0.12, 0.62, [0.10, 0.34, 0.85]); ringGlow(b, R * 1.03, 0.10, 0.16, [0.22, 0.50, 0.95]); },
    cahaya: (b) => discGlow(b, [1, 0.80, 0.42], 2.6), cahayaPutih: (b) => discGlow(b, [1, 0.95, 0.82], 3), teal: (b) => discGlow(b, TEAL, 2.4, 10), bara: (b) => discGlow(b, [1, 0.40, 0.09], 1.7),
    ...Object.fromEntries(Array.from({ length: 8 }, (_, g) => [`putus${g}`, (b) => { for (let i = g * 4; i < g * 4 + 4; i++) { const st = (R - 0.12 - RI) / 32, a = R - 0.12 - i * st, c = a - st * 0.56; pita(b, [0, a], [0, c], 0.055, [0.75, 1.0, 0.95], 0); pita(b, [0, a], [0, c], 0.02, [0.8, 0.9, 0.9], 0.002); } }])), // garis tujuan tumbuh dari permukaan ke inti
    garisBor: (b) => { pita(b, [0, 0], [0, -1], 0.05, TEAL, 0); pita(b, [0, 0], [0, -1], 0.018, [0.8, 1, 0.95], 0.002); },
    butir: (b) => b.addSphere(0, 0, 0, 1, 1, 1, [0.02, 0.62, 0.50], [0.5, 0, 0.9], 20, 14), gores: (b) => b.addBox(0, -0.5, 0, 1, 1, 0.02, [0.06, 0.008, 0.006], [0.9, 0, 0]),
    cincin: (b) => ringGlow(b, 1, 0.16, 0.16, TEAL),
    bintang: (b) => { for (let i = 0; i < 620; i++) { const y = rnd(i, 1) * 1.7 - 0.85, a = (rnd(i, 2) - 0.5) * 3.3, band = i % 3 === 0, yy = band ? Math.sin(a) * 0.45 + (rnd(i, 7) - 0.5) * 0.3 : y, d = [Math.sin(a) * Math.sqrt(1 - yy * yy), yy, -Math.cos(a) * Math.sqrt(1 - yy * yy)], p = d.map((v) => v * 44), s = 0.028 + rnd(i, 3) ** 7 * 0.13, c = mix3([0.55, 0.72, 1], [1, 0.82, 0.6], rnd(i, 4)).map((q) => q * (0.35 + rnd(i, 5) * 0.65)); b.at(p, { ry: -a }, () => { b.addQuad([-s, 0, 0], [0, -s, 0], [s, 0, 0], [0, s, 0], [0, 0, 1], c, [1, 0, 1.4]); }); } },
    kabut: (b) => discGlow(b, [0.14, 0.16, 0.42], 1.6), kabut2: (b) => discGlow(b, [0.34, 0.10, 0.30], 1.6),
    ...Object.fromEntries(['P', 'S'].flatMap((k) => Array.from({ length: k === 'P' ? NW - 1 : NS }, (_, f) => [`gel${k}${f}`, (b) => front(b, k, f + 1)]))),
    ...Object.fromEntries(['P', 'S'].flatMap((k) => Array.from({ length: 12 }, (_, f) => [`sinar${k}${f}`, (b) => rays(b, k, f * 9, f * 9 + 9)]))),
    padam,
    apel: appleSkin, ...side2('apelMuka', appleFace),
    ...Object.fromEntries(CURRENTS.map((c, i) => [`arus${i}`, (b) => current(b, i * 3.7 + 1, c[2], c[3], i < 3)])),
    laut1: (b) => sea(b, 5, 0.24), laut2: (b) => sea(b, 23, 0.22), atap: roof, pusaran: whirl,
    ...Object.fromEntries(FIELD.map(([L], i) => [`medan${i}`, (b) => { const pts = Array.from({ length: 41 }, (_, k) => fieldPt(L, k / 40)); b.addTube(pts, 0.032, [0.05, 0.62, 0.95], [1, 0, 1], 8); }])),
    intiBesar: (b) => crystalBall(b, 1, 74, 46, { e: 0.46, rough: 0.2, bump: 0.026, warm: 0.8 }),
    guratan: (b) => { for (let i = 0; i < 46; i++) { const r = 1.08 + rnd(i, 1) * 0.75, a = rnd(i, 2) * TAU, L = 0.5 + rnd(i, 3) * 1.3, y = (rnd(i, 4) - 0.5) * 0.34, w = 0.008 + rnd(i, 5) * 0.022, c = mix3([1, 0.42, 0.08], [1, 0.78, 0.36], rnd(i, 6)); const P = (u, s) => { const q = a + u * L, rr = r + s * w; return [Math.cos(q) * rr, y + Math.sin(q * 2 + i) * 0.03, Math.sin(q) * rr]; }; for (const s of [-1, 1]) sheet(b, 26, 1, (u, v) => { const p = P(u, 0); return [p[0], p[1] + v * s * w, p[2]]; }, (u, v) => c.map((q) => (v > 0.5 ? 0 : q * Math.sin(Math.PI * u))), GLOW, [0, 0, 0]); } },
  },

  animate({ draw, mesh, life, t, p, at, shadow }) {
    const ruang = Math.round(p.ruang ?? 0), kil = p.kilau ?? 1;
    if (ruang === 1) return mantel(draw, mesh, life, at, t, shadow);
    if (ruang === 2) return intiLuar(draw, mesh, life, at, t, kil, shadow);
    if (ruang === 3) return intiDalam(draw, mesh, life, at, t, kil, shadow);
    planet({ draw, mesh, life, t, p, at, shadow, kil });
  },

  lighting: {
    be_ruang: { base: 'coastal_night', stars: 0, moonDisc: [0.5, 0.5, 0], sunDir: [-0.80, 0.55, 0.46], sunColor: [1.95, 1.84, 1.66], skyColor: [0.16, 0.30, 0.66], groundColor: [0.05, 0.05, 0.10], fogDensity: 0, skyTop: [0.004, 0.006, 0.020], skyHorizon: [0.010, 0.010, 0.034], sunGlow: [0, 0, 0], lampGlow: 1.2, lampColor: [1.0, 0.66, 0.26], exposure: 1.02, charBoost: 0.8, charRim: 0.7, luma: [15, 150] },
    be_gelap: { base: 'coastal_night', stars: 0, moonDisc: [0.5, 0.5, 0], sunDir: [-0.75, 0.55, 0.40], sunColor: [0.80, 0.92, 1.25], skyColor: [0.10, 0.20, 0.50], groundColor: [0.03, 0.035, 0.08], fogDensity: 0, skyTop: [0.003, 0.005, 0.016], skyHorizon: [0.006, 0.008, 0.028], sunGlow: [0, 0, 0], lampGlow: 1.2, lampColor: [1.0, 0.66, 0.26], exposure: 1.05, charBoost: 0.6, charRim: 0.7, luma: [6, 130] },
    be_inti: { base: 'coastal_night', stars: 0, moonDisc: [0.5, 0.5, 0], sunDir: [-0.45, 0.65, 0.62], sunColor: [0.52, 0.27, 0.13], skyColor: [0.24, 0.07, 0.035], groundColor: [0.34, 0.08, 0.02], fogColor: [0.50, 0.11, 0.02], fogDensity: 0.020, skyTop: [0.05, 0.010, 0.008], skyHorizon: [0.26, 0.055, 0.012], sunGlow: [0, 0, 0], lampGlow: 1.0, lampColor: [1.0, 0.56, 0.20], exposure: 1.0, charBoost: 0.95, charRim: 1.3, luma: [25, 190] },
    be_temu_cahaya: { base: 'coastal_night', stars: 0, moonDisc: [0.5, 0.5, 0], sunDir: [-0.45, 0.65, 0.62], sunColor: [0.52, 0.27, 0.13], skyColor: [0.24, 0.07, 0.035], groundColor: [0.34, 0.08, 0.02], fogColor: [0.50, 0.11, 0.02], fogDensity: 0.020, skyTop: [0.05, 0.010, 0.008], skyHorizon: [0.26, 0.055, 0.012], sunGlow: [0, 0, 0], lampGlow: 1.0, lampColor: [1.0, 0.56, 0.20], exposure: 0.78, charBoost: 0.95, charRim: 1.3, luma: [25, 190] },
  },

  shots: {
    be_misi: { desc: 'jauh; bumi berputar dari Indonesia, terbuka seperti kubah, garis tujuan turun sampai ke inti', showCharacter: false, aperture: 0, lighting: 'be_ruang', sceneProps: { arah: { from: 82, to: 24, start: 0, end: 0.55 }, buka: { from: 0, to: 0.6, start: 0.22, end: 0.62 }, target: { from: 0, to: 1, start: 0.60, end: 0.9 }, titik: 0 }, camera: { from: [1.2, 2.6, 22.5], to: [0.2, 3.2, 18.6], lookFrom: [0, 1.7, -2], lookTo: [0.2, 1.75, -2], lensMm: 40 } },
    be_jarak: { desc: 'dari titik kecil di permukaan mundur sampai seluruh jarak ke inti terlihat', showCharacter: false, aperture: 0, lighting: 'be_ruang', sceneProps: { arah: 14, buka: 0.62, titik: 0.002, target: { from: 0, to: 1, start: 0.25, end: 0.85 } }, camera: { from: [2.5, 6.9, 5.4], to: [0.3, 3.0, 19.6], lookFrom: [2.72, 5.78, -1.0], lookTo: [0.2, 1.7, -2], lensMm: 40 } },
    be_apel: { desc: 'bumi berubah menjadi apel; lubang bor hanya goresan kecil di kulitnya, kamera mendekat ke goresan', showCharacter: false, aperture: 0, lighting: 'be_ruang', sceneProps: { arah: 16, buka: { from: 0.6, to: 0.445, start: 0, end: 0.25 }, apel: { from: 0, to: 1, start: 0.10, end: 0.36 }, titik: 0.002 }, camera: { from: [0.3, 3.0, 20.0], to: [2.3, 5.3, 4.0], lookFrom: [0.1, 1.9, -2], lookTo: [3.1, 4.85, 0.1], lensMm: 40 } },
    be_gelombang: { desc: 'jauh; bumi terbuka penuh dan gelap, gelombang gempa merambat, berbelok di inti, satu jenis hilang', showCharacter: false, aperture: 0, lighting: 'be_gelap', sceneProps: { arah: 0, buka: 1, lapis: { from: 0, to: 0.3, start: 0.55, end: 1 }, gelombang: { from: 0, to: 1, start: 0.03, end: 0.72 } }, camera: { from: [-0.8, 2.4, 20.6], to: [0.4, 2.0, 18.8], lookFrom: [0, 1.6, -2], lookTo: [0, 1.6, -2], lensMm: 40 } },
    be_nyala: { desc: 'jauh; bagian dalam yang gelap menyala lapis demi lapis dari luar ke dalam', showCharacter: false, aperture: 0, lighting: 'be_gelap', sceneProps: { arah: { from: 10, to: 24 }, buka: 0.62, lapis: { from: 0, to: 1, start: 0.06, end: 0.85 } }, camera: { from: [0.2, 2.6, 20.4], to: [0.2, 2.9, 17.8], lookFrom: [0.1, 1.7, -2], lookTo: [0.2, 1.7, -2], lensMm: 40 } },
    be_mantel: { desc: 'di dalam mantel; arus batu raksasa yang membara bergerak pelan naik dan turun', showCharacter: false, aperture: 0.05, lighting: 'be_inti', sceneProps: { ruang: 1 }, camera: { from: [-1.0, 1.0, 7.6], to: [0.6, 2.2, 5.6], lookFrom: [0.0, 2.0, -6], lookTo: [0.2, 3.4, -6], lensMm: 30 } },
    be_inti_luar: { desc: 'inti luar; lautan besi cair dengan pusaran dan garis medan magnet', showCharacter: false, aperture: 0.03, lighting: 'be_inti', sceneProps: { ruang: 2 }, camera: { from: [-1.4, 1.9, 8.0], to: [0.8, 2.8, 5.8], lookFrom: [0, 1.8, -7], lookTo: [0, 1.9, -7], lensMm: 30 } },
    be_inti_dalam: { desc: 'inti dalam; bola logam raksasa berkristal menyala putih keemasan', showCharacter: false, aperture: 0.03, lighting: 'be_inti', sceneProps: { ruang: 3 }, camera: { from: [2.2, 0.4, 13.0], to: [-0.4, 2.0, 7.6], lookFrom: [0, 2.0, -11], lookTo: [0, 2.0, -11], lensMm: 34 } },
    be_temu: { desc: 'sedang; Bori melayang dan tersenyum di depan cahaya inti (bayangannya sendiri)', heroPosition: { from: [0, 0.30, 2.6], to: [0, 0.55, 2.6] }, mood: 'happy', aperture: 0.05, lighting: 'be_temu_cahaya', sceneProps: { ruang: 3 }, camera: { from: [-0.9, 1.0, 9.2], to: [-0.2, 1.3, 7.2], lookFrom: [0, 1.55, 0], lookTo: [0, 1.62, 0], lensMm: 40 } },
    be_wide: { desc: 'jauh; seluruh bumi terbelah dengan semua lapisan menyala. Gambar utama', showCharacter: false, aperture: 0, lighting: 'be_ruang', sceneProps: { arah: { from: 20, to: 32 }, buka: 0.62 }, camera: { from: [-0.6, 3.6, 19.8], to: [0.6, 3.0, 17.8], lookFrom: [0.1, 1.7, -2], lookTo: [0.1, 1.7, -2], lensMm: 40 } },
    be_cu: { desc: 'dekat; inti dalam, pusaran besi cair, dan tepi mantel pada bidang potong', showCharacter: false, aperture: 0, lighting: 'be_ruang', sceneProps: { arah: 22, buka: 0.62 }, camera: { from: [1.0, 3.0, 9.4], to: [0.5, 2.2, 7.2], lookFrom: [0.7, 1.9, -1.5], lookTo: [0.5, 1.7, -1.5], lensMm: 40 } },
    be_ms: { desc: 'sedang; Bori melayang di depan bumi yang terbelah', heroPosition: { from: [-0.75, -0.55, 4.4], to: [-0.75, -0.35, 4.4] }, mood: 'wonder', aperture: 0.03, lighting: 'be_ruang', sceneProps: { arah: 24, buka: 0.62 }, camera: { from: [-0.4, 1.2, 12.6], to: [0.1, 1.2, 11.4], lookFrom: [0, 1.25, 0], lookTo: [0.1, 1.25, 0], lensMm: 34 } },
    be_bola: { desc: 'jauh; bumi utuh berputar pelan dengan Indonesia di depan', showCharacter: false, aperture: 0, lighting: 'be_ruang', sceneProps: { arah: { from: 70, to: 90 }, buka: 0 }, camera: { from: [0, 2.4, 20.5], to: [0, 1.9, 18.5], lookFrom: [0, 1.6, -2], lookTo: [0, 1.6, -2], lensMm: 40 } },
  },
};

function planet({ draw, mesh, life, t, p, at, shadow, kil }) {
  const yaw = (p.arah ?? 22) * RAD + Math.sin(t * 0.13) * 0.02, buka = clamp(p.buka ?? 0.6), deg = buka * 90, ap = clamp(p.apel ?? 0), lp = clamp(p.lapis ?? 1), wv = clamp(p.gelombang ?? 0);
  const g0 = at(PC[0], PC[1], PC[2], { ry: yaw }), swap = ap >= 0.5, red = smooth(ap * 2.1), sq = 1 - 0.10 * Math.sin(Math.PI * clamp(ap * 2)) + (swap ? 0.06 * Math.sin(Math.PI * clamp((ap - 0.5) * 4)) : 0);
  const G = mat4.multiply(g0, at(0, 0, 0, { s: sq })), T = (o, [x, y, z] = [0, 0, 0]) => mat4.multiply(G, at(x, y, z, o));
  if (!shadow) {
    draw(mesh.bintang, at(0, 1.6, -2, { ry: t * 0.0025 }));
    draw(mesh.kabut, at(-9, 9, -34, { s: [24, 15, 1], rz: 0.5 }), { glow: 0.16 }); draw(mesh.kabut2, at(10, -8, -34, { s: [22, 13, 1], rz: 0.4 }), { glow: 0.10 });
  }
  const ry = [(90 - deg) * RAD, (deg - 90) * RAD], flat = deg > 89.5; // bidang potong kiri dan kanan
  const bor = mat4.multiply(T({ ry: ry[1] }), at(0, 0, 0.16, { rz: BOR - Math.PI / 2 })), u = p.titik, dot = u !== undefined && u >= 0;
  if (swap) {
    if (shadow) return; draw(mesh.apel, G); for (const [k, i] of [['apelMukaK', 0], ['apelMukaN', 1]]) draw(mesh[k], T({ ry: (i ? -1 : 1) * (90 - APPLE_CUT) * RAD }));
    if (!shadow) {
      for (const [l, ph, w, h, k] of [[-66, 1.0, 0.9, 1.6, 0.75], [-60, 1.85, 0.35, 0.8, 0.30]]) { const r = appleR(ph) + 0.06; draw(mesh.cahayaPutih, mat4.multiply(G, at(r * Math.sin(ph) * Math.sin(l * RAD), r * Math.cos(ph), r * Math.sin(ph) * Math.cos(l * RAD), { ry: l * RAD, rx: ph - Math.PI / 2, s: [w, h, 1] })), { glow: k }); }
      const fl = 1 - clamp((ap - 0.5) * 5); if (fl > 0.01) draw(mesh.cahaya, at(PC[0], PC[1], PC[2] + 6, { s: 11 }), { glow: 1.3 * fl });
      const a = 0.85, r = appleR(a), pos = [r * Math.sin(a), r * Math.cos(a), 0.06], k = smooth((ap - 0.7) * 4), S = mat4.multiply(T({ ry: -(90 - APPLE_CUT) * RAD }), at(...pos, { rz: -a }));
      if (dot && k > 0) { const pu = 0.85 + 0.15 * Math.sin(t * 5); draw(mesh.gores, mat4.multiply(S, at(0, 0.006, 0, { s: [0.022, 0.034, 1] }))); draw(mesh.butir, mat4.multiply(S, at(0, 0.030, 0.02, { s: 0.026 * k }))); draw(mesh.teal, mat4.multiply(S, at(0, 0.03, 0.03, { s: 0.09 })), { glow: 0.8 * k * pu }); const w = (t * 0.7) % 1; draw(mesh.cincin, mat4.multiply(S, at(0, 0, 0.02, { s: 0.06 + w * 0.26 })), { glow: 0.8 * k * (1 - w) }); }
    }
    return;
  }
  // kulit bumi: pintu kubah bergeser ke bawah kulit di belakangnya
  const s1 = deg, s2 = Math.max(0, deg - A0), tint = red > 0.01 ? [0.62, 0.02, 0.02, red * 0.95] : undefined, drift = Math.sin(t * 0.05 + 0.6) * 3 * RAD, seen = (k) => k < 0.99;
  for (const [k, sg, s] of [['A', 0, 0], ['K2', -1, s2], ['N2', 1, s2], ['K1', -1, s1], ['N1', 1, s1]]) {
    const under = Math.min(1, s / 2.5), z = 1 - (k[1] === '1' ? 0.009 : 0.006) * under; if (k[1] === '1' && s >= A0 && !seen(under) && s1 > 89) continue;
    draw(mesh[`kulit${k}`], T({ ry: sg * s * RAD, s: z }), { tint });
    if (red < 0.6) draw(mesh[`awan${k}`], T({ ry: sg * s * RAD + drift * (s > 0 ? 0 : 1), s: (z - 0.012 * under) * (1 - red * 0.03) }));
  }
  if (shadow) return;
  draw(mesh.udara, at(PC[0], PC[1], PC[2] - 0.4, { s: sq }), { glow: 0.85 * (1 - red) });
  if (deg < 0.5) return;
  // lapisan: 0 kerak, 1 mantel, 2 inti luar, 3 inti dalam
  const on = [0, 1, 2, 3].map((i) => smooth(lp * 4 - i)), burst = [0, 1, 2, 3].map((i) => Math.sin(Math.PI * clamp(lp * 4 - i)) * (lp < 1 ? 1 : 0)), dim = (k, d = DARK) => (k < 0.999 ? [...d, 1 - k] : undefined);
  const faces = [['K', T({ ry: ry[0] })], ['N', T({ ry: ry[1] })]], fr = ((t * 0.55) % NF + NF) % NF, f0 = Math.floor(fr), w1 = fr - f0;
  for (const [s, F] of faces) {
    draw(mesh[`kerak${s}`], F, { tint: tint || dim(0.35 + 0.65 * on[0], [0.03, 0.05, 0.09]) }); draw(mesh[`mantel${s}`], F, { tint: tint || dim(on[1]) }); draw(mesh[`luar${s}`], F, { tint: tint || dim(on[2]) });
    const k = on[1] * (1 - red); if (k > 0.01) { draw(mesh[`alir${s}${f0}`], F, { glow: k * smooth(1 - w1) }); draw(mesh[`alir${s}${(f0 + 1) % NF}`], F, { glow: Math.max(0.001, k * smooth(w1)) }); }
  }
  const discs = flat ? [T({}, [0, 0, 0.09])] : faces.map(([, F]) => mat4.multiply(F, at(0, 0, 0.004)));
  for (const F of discs) {
    const k = on[2] * (1 - red) * (0.8 + 0.2 * kil);
    if (k > 0.01) { draw(mesh.pusar1, mat4.multiply(F, at(0, 0, 0, { rz: t * 0.30 })), { glow: 0.95 * k }); draw(mesh.pusar2, mat4.multiply(F, at(0, 0, 0.01, { rz: -t * 0.17 })), { glow: 0.75 * k }); }
    draw(mesh.garisLuar, mat4.multiply(F, at(0, 0, 0.10)), { glow: Math.max(0.001, (0.16 * on[2] + burst[2] * 1.0) * (1 - red)) });
    if (on[2] < 0.99) draw(mesh.tepiGelap, mat4.multiply(F, at(0, 0, 0.1)), { glow: 0.8 * (1 - on[2]) * (0.35 + 0.65 * Math.max(wv, smooth(lp * 3))) });
    [['garisKerak', burst[0]], ['garisMantel', burst[1] * 0.55]].forEach(([m, k2]) => { if (k2 > 0.01) draw(mesh[m], mat4.multiply(F, at(0, 0, 0.12)), { glow: k2 }); });
  }
  draw(mesh.intiDalam, T({ ry: t * 0.25, rz: 0.2 }), { tint: tint || dim(on[3], [0.008, 0.012, 0.024]) });
  const core = on[3] * (1 - red) * kil, pul = 0.92 + 0.08 * Math.sin(t * 1.9);
  if (core > 0.01) { draw(mesh.cahaya, at(PC[0], PC[1], PC[2] + 1.6, { s: 2.7 }), { glow: 0.30 * core * pul }); draw(mesh.cahayaPutih, at(PC[0], PC[1], PC[2] + 1.65, { s: 1.25 }), { glow: 0.42 * core * pul }); }
  if (burst[3] > 0.01) draw(mesh.cahayaPutih, at(PC[0], PC[1], PC[2] + 1.7, { s: 5.5 }), { glow: burst[3] * 0.9 });

  // garis tujuan dan titik Bori, pada bidang potong kanan
  const tg = clamp(p.target ?? 0) * (1 - red);
  if (tg > 0.01) { for (let i = 0; i < 8; i++) { const k = clamp(tg * 8 - i); if (k > 0.01) draw(mesh[`putus${i}`], bor, { glow: 1.15 * k }); } if (tg < 0.99) draw(mesh.teal, mat4.multiply(bor, at(0, R - tg * (R - RI), 0.02, { s: 0.55 })), { glow: 1.4 }); else draw(mesh.cincin, mat4.multiply(bor, at(0, RI, 0.03, { s: 0.14 + 0.03 * Math.sin(t * 4) })), { glow: 1 }); }
  if (dot && red < 0.9) {
    const y = R * (1 - clamp(u)), pu = 0.85 + 0.15 * Math.sin(t * 5), w = (t * 0.6) % 1, k = 1 - red;
    draw(mesh.garisBor, mat4.multiply(bor, at(0, R + 0.02, 0.02, { s: [1, Math.max(0.03, R - y + 0.02), 1] })), { glow: 1.4 * k }); draw(mesh.butir, mat4.multiply(bor, at(0, y, 0.02, { s: 0.062 }))); draw(mesh.teal, mat4.multiply(bor, at(0, y, 0.09, { s: 0.24 })), { glow: 0.9 * pu * k });
    draw(mesh.cincin, mat4.multiply(bor, at(0, y, 0.03, { s: 0.08 + w * 0.55 })), { glow: 0.9 * (1 - w) * k });
  }
  if (wv > 0.001) waves(draw, mesh, T, at, t, wv);
}

/** Rentetan muka gelombang yang terus lahir di pusat gempa; `wv` = sejauh mana gelombang pertama sudah sampai. */
function waves(draw, mesh, T, at, t, wv) {
  const F = T({}, [0, 0, 0.20]), reach = wv * 1.04, q = [Math.cos(QUAKE) * R, Math.sin(QUAKE) * R], N = 4;
  for (let i = 0; i < N; i++) {
    const s = ((t * 0.16 + i / N) % 1) , a = clamp((reach - s) * 9) * smooth((1 - s) * 8) * smooth(s * 14); if (a < 0.02) continue;
    for (const [k, n, g] of [['P', NW - 1, 0.95], ['S', NS, 1.05]]) { const f = s * NW, j = Math.floor(f), w = f - j; if (j < n) draw(mesh[`gel${k}${j}`], F, { glow: Math.max(0.001, a * g * (1 - w)) }); if (j + 1 < n) draw(mesh[`gel${k}${j + 1}`], F, { glow: Math.max(0.001, a * g * w) }); }
  }
  for (let j = 0; j < 12; j++) { const a = clamp((reach - j / 12) * 10); if (a > 0.02) { draw(mesh[`sinarP${j}`], F, { glow: 0.50 * a }); if (j < 9) draw(mesh[`sinarS${j}`], F, { glow: 0.42 * a }); } }
  const off = clamp((reach - 0.30) * 6); if (off > 0.01) draw(mesh.padam, F, { glow: off * (0.55 + 0.35 * Math.sin(t * 5)) });
  const b = 0.75 + 0.25 * Math.sin(t * 9); draw(mesh.cahayaPutih, mat4.multiply(F, at(q[0], q[1], 0.05, { s: 0.85 })), { glow: 1.5 * b * clamp(wv * 20) });
  for (let i = 0; i < 2; i++) { const w = (t * 0.9 + i / 2) % 1; draw(mesh.cincin, mat4.multiply(F, at(q[0], q[1], 0.05, { s: 0.1 + w * 0.8 })), { glow: 0.8 * (1 - w) * clamp(wv * 20) }); }
}

function mantel(draw, mesh, life, at, t, shadow) {
  CURRENTS.forEach(([x, z, , hot, v, rz], i) => { const o = (((t * v) / PER + rnd(i, 3)) % 1 + 1) % 1 * PER; for (let k = -1; k < 1; k++) { const y = -4 + o + k * PER; draw(mesh[`arus${i}`], at(x - Math.sin(rz) * y, y * Math.cos(rz), z, { rz })); } if (o < 5) return; draw(mesh[`arus${i}`], at(x - Math.sin(rz) * (o - 4 - 2 * PER), o - 4 - 2 * PER, z, { rz })); });
  if (shadow) return;
  draw(mesh.bara, at(0.4, 3, -14, { s: 13 }), { glow: 0.7 }); draw(mesh.bara, at(0.4, 3.5 + Math.sin(t * 0.4) * 0.5, -3.4, { s: 5.5 }), { glow: 0.14 });
}
function intiLuar(draw, mesh, life, at, t, kil, shadow) {
  for (const [m, vx, vz, y] of [['laut1', 0.85, 0.30, -0.45], ['laut2', -0.60, 0.42, -0.42]]) { const mod = (v) => ((v % TILE) + TILE) % TILE; for (let j = -3; j < 1; j++) for (let i = j < -1 ? -3 : -2; i < (j < -1 ? 3 : 2); i++) draw(mesh[m], at(i * TILE + mod(vx * t), y + Math.sin(t * 0.9 + vx * 9) * 0.10, j * TILE + mod(vz * t))); }
  draw(mesh.atap, at(0, 0, 0)); if (shadow) return;
  draw(mesh.pusaran, at(0, 0.42, -6.5, { ry: t * 0.55 }), { glow: 0.85 * kil }); draw(mesh.pusaran, at(0, 0.52, -6.5, { ry: t * 0.32 + 1, s: 1.5 }), { glow: 0.45 * kil });
  draw(mesh.bara, at(0, 1.2, -30, { s: [30, 7, 1] }), { glow: 0.7 }); draw(mesh.cahaya, at(0, 1.4, -29, { s: [12, 2.6, 1] }), { glow: 0.8 });
  FIELD.forEach(([L, ry], i) => { const y = ry + Math.sin(t * 0.25 + i) * 0.06, A = at(0, 0, -6.5, { ry: y }); draw(mesh[`medan${i}`], A, { glow: 0.55 + 0.2 * Math.sin(t * 1.5 + i * 2) }); for (let k = 0; k < 3; k++) { const q = (t * (0.16 + 0.02 * i) + k / 3 + i * 0.13) % 1, P = fieldPt(L, i % 2 ? 1 - q : q); life.halo(draw, P[0] * Math.cos(y), P[1], -6.5 - P[0] * Math.sin(y), 0.15, 1.1 * Math.sin(Math.PI * q), [0.30, 0.90, 1.0]); } });
  for (let i = 0; i < 22; i++) { const u = (t * (0.35 + rnd(i, 1) * 0.2) + rnd(i, 2)) % 1, x = (rnd(i, 3) - 0.5) * 9, z = -9 + rnd(i, 4) * 9; life.halo(draw, x + (rnd(i, 6) - 0.5) * u, 0.2 + Math.sin(Math.PI * u) * (0.6 + rnd(i, 5) * 1.6), z, 0.05 + rnd(i, 7) * 0.05, 1.6 * Math.sin(Math.PI * u), [1, 0.72, 0.30]); }
}
function intiDalam(draw, mesh, life, at, t, kil, shadow) {
  const C = [0, 2, -11], S = 5.6; draw(mesh.intiBesar, at(...C, { ry: t * 0.045, rz: 0.15, s: S })); if (shadow) return;
  draw(mesh.bara, at(0, 2, -17, { s: 20 }), { glow: 0.45 }); draw(mesh.cahaya, at(0, 2, -11.5, { s: 13 }), { glow: 1.5 * kil }); draw(mesh.cahayaPutih, at(0, 2, -5.1, { s: 5.4 }), { glow: 0.7 * kil }); draw(mesh.cahaya, at(-1.4, 3.4, -5.2, { s: 5.2 }), { glow: 0.50 * kil * (0.93 + 0.07 * Math.sin(t * 1.4)) });
  [[0.16, 0.15, 0.35, 1], [-0.11, -0.35, -0.2, 1.12], [0.08, 0.5, 0.1, 1.28]].forEach(([v, rz, rx, s], i) => draw(mesh.guratan, mat4.multiply(at(...C, { rz, rx }), at(0, 0, 0, { ry: t * v + i * 2, s: S * s })), { glow: 0.42 }));
  for (let i = 0; i < 20; i++) { const a = rnd(i, 1) * TAU + t * 0.06, tw = Math.max(0, Math.sin(t * (1.1 + rnd(i, 2)) + i * 2.4)) ** 6, la = (rnd(i, 3) - 0.5) * 2.2, q = [Math.sin(a) * Math.cos(la), Math.sin(la), Math.cos(a) * Math.cos(la)]; if (q[2] < 0.3 || tw < 0.05) continue; life.halo(draw, C[0] + q[0] * S * 1.01, C[1] + q[1] * S * 1.01, C[2] + q[2] * S * 1.01, 0.22, 1.6 * tw * kil, [1, 0.96, 0.85]); }
}
