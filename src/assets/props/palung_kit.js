// Parts for the trip to the deepest sea: research ship, Titanic bow, snailfish, plastic bag and litter, submersible, whale, giant thumb.
// Used by worlds/palung_laut.js. Moving models: PALUNG.<id>.meshes + PALUNG.<id>.draw(d, mesh, base, t, ...).
import { mat4 } from '../../engine/math.js';
import { GLOW, sheet } from './bumi_kit.js';
import { noise } from './laut_kit.js';
import { xform } from './life.js';
import { C, METAL, mix, mul, rnd, strut } from './parts.js';

const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const pw = (v, e) => Math.sign(v) * Math.abs(v) ** e;
const KULIT = [0.6, 0, 0], CAT = [0.45, 0.05, 0, 'polos'], KARAT = [0.95, 0, 0, 'polos'];

/** Hull along x (bow at +L): deck height, keel and beam taper toward the bow. */
function lambung(b, { L, W, deck, keel, bow = 0.55, flare = 0.25, col, mat, nu = 60, nv = 18 }) {
  const beam = (u) => W * (u < bow ? 1 - 0.12 * (1 - u / bow) ** 2 : Math.sqrt(Math.max(0, 1 - ((u - bow) / (1 - bow)) ** 2.3)));
  const P = (s) => (u, v) => { const x = -L + u * 2 * L + (v * v) * 0.10 * L * sm(bow, 1, u), w = beam(u) * (0.18 + 0.82 * v ** 0.45 * (1 - flare * (1 - v))), top = deck * (1 + 0.18 * sm(0.5, 1, u) ** 2); return [x, keel + (top - keel) * v, s * w]; };
  for (const s of [-1, 1]) sheet(b, nu, nv, P(s), (u, v) => col(u, v, s), mat, (p) => [Math.min(p[0], L * 0.7), p[1], 0]);
  const rim = (u, s) => P(s)(u, 1);
  sheet(b, nu, 2, (u, v) => { const a = rim(u, -1), c = rim(u, 1); return [a[0], a[1] - 0.06, a[2] + (c[2] - a[2]) * v]; }, (u) => col(u, 2, 0), mat, (p) => [p[0], p[1] - 5, p[2]]);
  return rim;
}
/** Railing along a list of deck points. */
function pagar(b, pts, h, r, col, mat, skip = () => false) {
  for (const k of [0.36, 0.68, 1]) for (let i = 0; i < pts.length - 1; i++) if (!skip(i, k)) b.addTube([[pts[i][0], pts[i][1] + h * k, pts[i][2]], [pts[i + 1][0], pts[i + 1][1] + h * k, pts[i + 1][2]]], k === 1 ? r * 1.25 : r, col, mat, 6);
  for (const [i, p] of pts.entries()) if (!skip(i, 0)) b.addTube([p, [p[0], p[1] + h, p[2]]], r * 1.2, col, mat, 6);
}

/** White and orange research ship, 11 m long, bow at +x, waterline y 0. Stern deck (x -5..-2, y 0.95) is free for a character. */
export function kapalRiset(b) {
  const RED = [0.55, 0.07, 0.03], W = [0.72, 0.74, 0.76], ORG = [0.78, 0.26, 0.03], NAVY = [0.03, 0.09, 0.17];
  const rim = lambung(b, { L: 5.5, W: 1.75, deck: 0.98, keel: -0.7, col: (u, v) => (v > 1.5 ? mul([0.20, 0.30, 0.27], 0.9 + 0.2 * rnd(Math.floor(u * 22))) : v > 0.93 ? W : v > 0.80 ? ORG : v > 0.46 ? NAVY : RED), mat: CAT });
  for (const s of [-1, 1]) pagar(b, Array.from({ length: 12 }, (_, i) => { const p = rim(0.44 + i * 0.05, s); return [p[0], p[1] - 0.04, p[2] * 0.96]; }), 0.62, 0.018, W, METAL);
  // superstructure: two decks, bridge with raked windows, funnel, mast with radar
  b.addBevelBox(0.9, 1.62, 0, 3.6, 1.4, 2.5, W, CAT, 0.07); b.addBevelBox(1.25, 2.36, 0, 3.1, 0.1, 2.9, ORG, CAT, 0.04); b.addBevelBox(1.5, 2.95, 0, 2.2, 1.1, 2.1, W, CAT, 0.08); b.addBevelBox(1.55, 3.55, 0, 2.6, 0.1, 2.5, ORG, CAT, 0.04);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) { const x = -0.45 + i * 0.85; b.addCylinder(x, 1.72, s * 1.26, 0.2, 0.05, 'z', [0.5, 0.52, 0.55], METAL, 20); b.addCylinder(x, 1.72, s * 1.275, 0.145, 0.05, 'z', [0.05, 0.12, 0.17], [0.08, 0.3, 0.12], 20); }
    for (let i = 0; i < 3; i++) b.addBevelBox(0.82 + i * 0.68, 3.08, s * 1.06, 0.56, 0.42, 0.03, [0.04, 0.12, 0.17], [0.08, 0.3, 0.12], 0.02);
  }
  for (let i = 0; i < 3; i++) b.addBevelBox(2.61, 3.08, -0.66 + i * 0.66, 0.03, 0.42, 0.54, [0.04, 0.12, 0.17], [0.08, 0.3, 0.12], 0.02);
  b.addLathe(0.1, 0, [[0.38, 2.4, ORG], [0.36, 2.9, ORG], [0.35, 3.05, W], [0.34, 3.2, W], [0.34, 3.35, NAVY], [0.30, 3.42, NAVY], [0.26, 3.3, [0.02, 0.02, 0.02]]], 26, CAT);
  b.addTube([[1.9, 3.6, 0], [1.9, 5.1, 0]], [0.05, 0.025], W, METAL, 10); b.addBevelBox(1.9, 4.35, 0, 0.12, 0.1, 1.15, W, CAT, 0.03); b.addLathe(1.9, 0, [[0.05, 4.7, W], [0.17, 4.76, W], [0.17, 4.86, W], [0.05, 4.92, W]], 18, CAT); b.addSphere(1.9, 5.14, 0, 0.05, 0.05, 0.05, [1, 0.2, 0.08], [0.3, 0, 1.8], 10, 8);
  // stern: A-frame crane leaning over the water, winch, coils of cable
  for (const s of [-1, 1]) { b.addTube([[-4.3, 0.95, s * 1.12], [-4.9, 2.4, s * 1.05], [-5.7, 3.55, s * 0.85]], [0.11, 0.10, 0.08], ORG, CAT, 12); strut(b, [-3.3, 0.98, s * 1.2], [-4.85, 2.3, s * 1.06], 0.05, C.steel); }
  b.addTube([[-5.7, 3.55, -0.9], [-5.7, 3.55, 0.9]], 0.09, ORG, CAT, 12); b.addLathe(-5.7, 0, [[0.03, 2.75, C.steel], [0.10, 2.9, C.steel], [0.10, 3.1, C.steel], [0.02, 3.5, C.steel]], 14, METAL);
  b.at([-1.7, 1.3, -0.7], { rx: Math.PI / 2 }, () => b.addLathe(0, 0, [[0.42, -0.42, ORG], [0.42, -0.34, ORG], [0.27, -0.33, C.iron], [0.30, 0, C.iron], [0.27, 0.33, C.iron], [0.42, 0.34, ORG], [0.42, 0.42, ORG]], 24, CAT));
  for (const s of [-1, 1]) for (const x of [-4.2, -3.1]) b.addLathe(x, s * 1.42, [[0.09, 0.95, C.iron], [0.07, 1.1, C.iron], [0.10, 1.16, C.iron], [0, 1.18, C.iron]], 12, METAL);
}

/** Sea surface tile (period P in x), waves baked in; slide it to make it move. */
export const ombak = (P, z0, z1, amp, seed) => (b) => { const k = TAU / P, H = (x, z) => amp * (Math.sin(k * 2 * x + z * 0.7 + seed) * 0.5 + Math.sin(k * 3 * x - z * 1.3 + seed * 2) * 0.32 + Math.sin(k * 7 * x + z * 2.1) * 0.13 + Math.sin(k * 11 * x - z * 3.4 + seed) * 0.08);
  sheet(b, 150, 64, (u, v) => { const x = (u - 0.5) * P * 2, zz = z0 + (z1 - z0) * v ** 1.8; return [x, H(x, zz) * (1 - v * 0.4), zz]; }, (u, v) => { const x = (u - 0.5) * P * 2, h = H(x, z0 + (z1 - z0) * v ** 1.8) / amp; return mix(mix([0.008, 0.075, 0.13], [0.03, 0.26, 0.33], clamp(h * 0.6 + 0.45)), [0.62, 0.76, 0.80], sm(0.62, 0.95, h) * 0.75); }, [0.16, 0.35, 0], (p) => [p[0], p[1] - 9, p[2]]); };

/** Bow of the Titanic standing in the mud, about 9 m high; tip at +x. Rust icicles, broken rail, anchor, hawse holes. */
export function haluan(b) {
  const L = 9, rust = (x, y, z) => { const n = noise(x * 0.9, y * 1.7, z), m = noise(x * 4, y * 1.1, z * 3 + 7); return mix(mix([0.075, 0.055, 0.052], [0.24, 0.095, 0.035], n), [0.40, 0.19, 0.06], sm(0.55, 0.85, m) * 0.65); };
  const rim = lambung(b, { L, W: 3.0, deck: 6.4, keel: -1.2, bow: 0.5, flare: 0.15, nu: 130, nv: 44, mat: KARAT, col: (u, v, s) => (v > 1.5 ? mul(rust(u * 18, 3, 0), 0.8 + 0.4 * rnd(Math.floor(u * 60))) : mul(rust(u * 18, v * 8, s), (Math.floor(v * 11) % 2 ? 0.86 : 1.06) * (Math.abs(v * 11 - Math.round(v * 11)) < 0.13 ? 0.55 : 1) * (0.5 + v * 0.6))) });
  for (const s of [-1, 1]) {
    const pts = Array.from({ length: 26 }, (_, i) => { const p = rim(0.30 + i * 0.0278, s); return [p[0], p[1] - 0.05, p[2] * 0.97]; });
    pagar(b, pts, 0.95, 0.035, [0.26, 0.12, 0.055], KARAT, (i) => s > 0 && (i === 9 || i === 10 || i === 17));
    for (let i = 0; i < 90; i++) { // rusticles hang from the deck edge and the plate seams
      const u = 0.22 + rnd(i, 1) * 0.77, row = i % 3 ? 1 : 0.62 + rnd(i, 2) * 0.2, p = rim(u, s), len = (0.35 + rnd(i, 3) * 1.5) * (i % 3 ? 1 : 0.7), y = p[1] * row - 0.02, z = p[2] * (row === 1 ? 1.01 : 0.985), c = mix([0.42, 0.17, 0.045], [0.62, 0.33, 0.09], rnd(i, 4));
      b.addTube([[p[0], y, z + s * 0.03], [p[0] + 0.03, y - len * 0.5, z + s * 0.09], [p[0], y - len, z + s * 0.05]], [0.075 + rnd(i, 5) * 0.05, 0.06, 0.008], [c, mul(c, 0.85), mul(c, 0.6)], KARAT, 7);
    }
    for (let i = 0; i < 7; i++) { const p = rim(0.12 + i * 0.075, s), y = 4.3; b.addCylinder(p[0], y, s * (Math.abs(p[2]) * 0.965), 0.26, 0.10, 'z', [0.34, 0.16, 0.06], KARAT, 18); b.addCylinder(p[0], y, s * (Math.abs(p[2]) * 0.985), 0.18, 0.10, 'z', [0.008, 0.012, 0.018], [0.2, 0.2, 0], 18); }
    // anchor in its hawse hole
    const q = rim(0.86, s); b.at([q[0] - 0.15, 4.5, q[2] * 0.93], { ry: s * 0.45 }, () => { const A = [0.17, 0.09, 0.05]; b.addTube([[0, 0.6, 0], [0, -0.75, s * 0.12]], [0.10, 0.13], A, KARAT, 9); b.addTube([[-0.62, -0.25, s * 0.14], [-0.40, -0.72, s * 0.14], [0, -0.86, s * 0.14], [0.40, -0.72, s * 0.14], [0.62, -0.25, s * 0.14]], [0.03, 0.10, 0.14, 0.10, 0.03], A, KARAT, 9); });
  }
  b.addTube([[-7.5, 6.6, 0], [-3.5, 8.0, 0.2], [0.6, 8.6, 0.4]], [0.30, 0.24, 0.14], [0.20, 0.10, 0.05], KARAT, 14); // the fallen mast
  for (const [x, z] of [[4.4, 0.8], [4.4, -0.8], [2.6, 0]]) b.addLathe(x, z, [[0.34, 6.5, [0.2, 0.1, 0.05]], [0.24, 6.7, [0.24, 0.12, 0.05]], [0.22, 7.0, [0.24, 0.12, 0.05]], [0.36, 7.15, [0.3, 0.15, 0.06]], [0, 7.2, [0.3, 0.15, 0.06]]], 16, KARAT);
}

/** Humpback seen from the side, faces +x, about 8 m long: arched back, long jaw line, pleated pale throat, long white flippers, raised flukes. */
export function paus(b) {
  const top = (u) => 0.10 + 0.72 * Math.sin(Math.min(1, u * 1.9) * Math.PI / 2) * (u < 0.45 ? 1 : 1 - 0.86 * sm(0.42, 1, u)), bot = (u) => -0.16 - 0.86 * Math.sin(Math.min(1, u * 2.4) * Math.PI / 2) * (u < 0.36 ? 1 : 1 - 0.95 * sm(0.34, 0.86, u)), wid = (u) => 0.10 + 0.78 * Math.sin(Math.min(1, u * 2.1) * Math.PI / 2) * (1 - 0.92 * sm(0.4, 0.98, u)), line = (u) => 0.42 * sm(0, 1, u) * 0.5 + 0.35 * sm(0.75, 1, u);
  const jaw = (u) => 0.03 - 0.22 * Math.sin(Math.min(1, u / 0.3) * Math.PI);
  sheet(b, 120, 72, (u, v) => { const a = v * TAU, s = Math.sin(a), y = s > 0 ? s * top(u) : -s * bot(u), pleat = s < -0.15 && u < 0.52 ? 0.022 * Math.sin(a * 34) * sm(0.52, 0.4, u) : 0; return [4 - u * 7.4, line(u) + y * (1 + pleat), Math.cos(a) * wid(u) * (1 + pleat)]; }, (u, v) => { const a = v * TAU, s = Math.sin(a), y = s > 0 ? s * top(u) : -s * bot(u), lip = u < 0.3 && Math.abs(y - jaw(u)) < 0.030; const pale = sm(-0.18, -0.42, y) * sm(0.66, 0.5, u); return lip ? [0.01, 0.02, 0.03] : mix([0.035, 0.075, 0.115], mul([0.62, 0.70, 0.74], s < -0.15 ? 0.78 + 0.22 * Math.sin(a * 34) : 1), pale); }, KULIT, (p) => [p[0], 0.1, 0]);
  for (const s of [-1, 1]) {
    b.addSphere(2.05, -0.10, s * 0.735, 0.055, 0.05, 0.035, [0.005, 0.005, 0.008], [0.08, 0, 0], 12, 8);
    sheet(b, 26, 8, (u, v) => { const w = 0.52 * (1 - u) ** 0.55 * (0.75 + 0.25 * Math.sin(u * 22)); return [1.35 - u * 1.35 + (v - 0.5) * w, -0.45 - u * 1.65, s * (0.66 + u * 0.75) + 0.05 * Math.sin(v * Math.PI)]; }, (u, v) => (v > 0.72 || u > 0.8 ? [0.62, 0.70, 0.74] : [0.10, 0.16, 0.21]), KULIT, (p) => [p[0], p[1], 0]);
    sheet(b, 24, 8, (u, v) => { const w = 0.95 * (1 - u ** 1.7) + 0.02; return [-3.25 - Math.sin(u * 1.5) * 0.65 - (v - 0.35) * w, 0.62 + u * 0.75 + 0.05 * Math.sin(v * 3), s * u * 1.55]; }, (u, v) => (v > 0.8 ? [0.30, 0.38, 0.43] : [0.04, 0.085, 0.125]), KULIT, (p) => [p[0], p[1] - 3, p[2]]);
  }
  b.addRibbon([[-0.7, 0.55, 0], [-1.05, 0.80, 0], [-1.35, 0.86, 0]], [0.7, 0.42, 0.06], [0.04, 0.08, 0.12], { flex: 0, side: [1, 0.2, 0] });
  for (let i = 0; i < 9; i++) b.addSphere(3.65 - (i % 5) * 0.30, 0.34 + (i % 5) * 0.075, (i < 5 ? 1 : -1) * (0.10 + (i % 5) * 0.035), 0.05, 0.035, 0.05, [0.06, 0.11, 0.15], KULIT, 10, 6);
}

const SNAIL = [0.62, 0.33, 0.36];
export const PALUNG = {
  /** Mariana snailfish, faces +x, about 1.2 m long at s = 1 (really 25 cm): big soft head, tadpole tail, wide fins. */
  siput: {
    meshes: {
      kepala: (b) => {
        b.at([0.14, 0, 0], { s: [1.18, 0.86, 0.78] }, () => b.addGlobe(0, 0, 0, 0.30, (la, lo, d) => { const n = noise(d[0] * 4, d[1] * 4, d[2] * 4); return { h: (d[0] > 0.6 && d[1] < 0 ? -0.10 * sm(0.6, 1, d[0]) : 0) + (n - 0.5) * 0.05 - 0.22 * sm(0.2, 1, -d[0]), col: mix(mix(SNAIL, [0.72, 0.46, 0.47], n), [0.60, 0.17, 0.22], sm(0.1, 0.8, -d[1]) * 0.45) }; }, 60, 40, [0.28, 0, 0.10]));
        for (const s of [-1, 1]) { b.addSphere(0.36, 0.075, s * 0.165, 0.040, 0.043, 0.028, [0.86, 0.80, 0.80], [0.15, 0, 0.15], 16, 10); b.addSphere(0.374, 0.080, s * 0.181, 0.026, 0.028, 0.018, [0.015, 0.015, 0.03], [0.05, 0, 0], 14, 10); b.addSphere(0.386, 0.092, s * 0.194, 0.008, 0.008, 0.006, [1, 1, 1], [0.1, 0, 1.2], 8, 6); }
        b.addTube([[0.40, -0.075, -0.13], [0.475, -0.055, -0.06], [0.488, -0.05, 0], [0.475, -0.055, 0.06], [0.40, -0.075, 0.13]], [0.004, 0.009, 0.010, 0.009, 0.004], [0.42, 0.13, 0.17], [0.4, 0, 0], 8); // a small smile
        for (const s of [-1, 1]) for (let k = 0; k < 3; k++) b.addSphere(0.30 - k * 0.06, -0.10 - k * 0.012, s * (0.205 + k * 0.006), 0.008, 0.008, 0.005, [0.5, 0.2, 0.24], [0.5, 0, 0], 8, 6);
      },
      ekor: (b) => { // drawn as overlapping pieces that follow a wave; unit piece, pivot at its front
        b.at([-0.06, 0, 0], { s: [1.25, 1, 0.55] }, () => b.addGlobe(0, 0, 0, 0.115, (la, lo, d) => ({ h: 0, col: mix(SNAIL, [0.70, 0.45, 0.46], clamp(d[1])) }), 24, 16, [0.3, 0, 0.12]));
        for (const s of [-1, 1]) for (let k = 0; k < 1; k++) b.addRibbon([[-0.02, s * 0.09, 0], [-0.06, s * 0.135, 0], [-0.10, s * 0.155, 0]], [0.06, 0.055, 0.035], [0.66, 0.40, 0.42], { flex: 0.01, phase: k, side: [1, 0, 0] });
      },
      sirip: (b) => { for (let k = 0; k < 9; k++) { const a = -1.2 + k * 0.2; b.addRibbon([[0, 0, 0], [Math.sin(a) * 0.12 - 0.07, -0.05 + a * 0.015, 0.13], [Math.sin(a) * 0.21 - 0.13, -0.07 + Math.cos(a) * 0.02, 0.24 - Math.abs(a) * 0.04]], [0.03, 0.055, 0.016], mix([0.88, 0.64, 0.62], [0.95, 0.80, 0.78], k / 9), { flex: 0.02, phase: k * 0.3, side: [1, 0, 0] }); } },
      cairan: (b) => b.at([0.14, 0, 0], { s: [1.18, 0.86, 0.78] }, () => b.addGlobe(0, 0, 0, 0.315, () => ({ h: 0, col: [0.25, 0.80, 1.0] }), 40, 26, [1, 0, 1])),
    },
    /** xray 0..1 shows that the body is full of liquid */
    draw(d, m, base, t, xray = 0) {
      const q = mat4.multiply, tint = xray > 0 ? { tint: [0.10, 0.36, 0.50, 0.55 * xray] } : {};
      d(m.kepala, q(base, xform([0, 0, 0], { ry: Math.sin(t * 4.2 + 0.6) * 0.05 })), tint);
      let x = -0.06, z = 0; for (let i = 0; i < 24; i++) { const u = i / 23, a = Math.sin(t * 4.2 - u * 4.4) * (0.04 + u * 0.40), s = 1.95 * (1 - u) ** 0.9 + 0.16; d(m.ekor, q(base, xform([x, 0.02 * u, z], { ry: a, s: [1, s, s] })), tint); x -= Math.cos(a) * 0.040; z += Math.sin(a) * 0.040; }
      for (const s of [-1, 1]) d(m.sirip, q(base, xform([0.05, -0.08, s * 0.19], { rx: s * (0.15 + Math.sin(t * 5 + s) * 0.35), s: [1, 1, s] })), tint);
      if (xray > 0.01) { d(m.cairan, base, { glow: 1.1 * xray }); }
    },
  },
  /** Plastic carrier bag, 0.75 m, opening upward, two handles. Drifts and breathes with the current. */
  kantong: {
    meshes: {
      badan: (b) => {
        const R = (a, v) => { const c = Math.cos(a), s = Math.sin(a), k = (0.155 + 0.095 * Math.sin(v * 2.7 + 0.1)) * (1 + 0.10 * Math.sin(a * 3 + v * 4) + 0.055 * Math.sin(a * 7 - v * 5) + 0.030 * Math.sin(a * 13 + v * 4) * (0.4 + v)); return [pw(c, 0.75) * k * 1.12, -0.36 + v * 0.62 + 0.035 * Math.sin(a * 3 + 1) * v, pw(s, 0.8) * k * 0.55]; };
        const col = (u, v) => { const a = u * TAU, f = clamp(0.5 + 0.35 * Math.sin(a * 7 - v * 5) + 0.25 * Math.sin(a * 13 + v * 4)), logo = Math.abs(((u + 0.0) % 1) - 0.25) < 0.085 && v > 0.30 && v < 0.62; return logo ? mix([0.34, 0.008, 0.008], [0.62, 0.03, 0.025], f) : mix([0.22, 0.30, 0.36], [0.60, 0.68, 0.73], f); };
        sheet(b, 110, 40, (u, v) => R(u * TAU, v), col, [0.22, 0, 0.06], (p) => [0, p[1], 0]); sheet(b, 110, 12, (u, v) => { const p = R(u * TAU, 0.55 + v * 0.45); return [p[0] * 0.95, p[1], p[2] * 0.95]; }, () => [0.30, 0.36, 0.42], [0.4, 0, 0.05], (p) => [p[0] * 3, p[1], p[2] * 3]);
        b.at([0, -0.355, 0], { s: [1.08, 0.35, 0.55] }, () => b.addGlobe(0, 0, 0, 0.185, (la, lo, d) => (d[1] > 0.15 ? null : { h: 0.05 * Math.sin(lo * 0.12), col: [0.36, 0.45, 0.51] }), 50, 24, [0.22, 0, 0.06]));
        for (const s of [-1, 1]) sheet(b, 26, 3, (u, v) => { const a = u * Math.PI, w = 0.028 * (v - 0.5) * 2; return [Math.cos(a) * (0.13 + w), 0.22 + Math.sin(a) * (0.17 + w), s * (0.12 - 0.04 * Math.sin(a)) + 0.012 * Math.sin(u * 14)]; }, (u) => mix([0.32, 0.40, 0.46], [0.60, 0.67, 0.71], Math.sin(u * 20) * 0.5 + 0.5), [0.22, 0, 0.06], (p) => [p[0], p[1], -s * 9]);
      },
      cahaya: (b) => b.at([0, -0.05, 0], { s: [1, 1.15, 0.6] }, () => b.addSphere(0, 0, 0, 0.36, 0.36, 0.36, [0.75, 0.88, 1], [1, 0, 1], 24, 16)),
    },
    draw(d, m, base, t, k = 1) { const w = 1 + 0.07 * Math.sin(t * 1.7), h = 1 + 0.05 * Math.sin(t * 1.7 + 2); d(m.badan, mat4.multiply(base, xform([0, 0, 0], { rx: Math.sin(t * 0.9) * 0.10, s: [w, h, 2 - w] }))); if (k > 0.01) d(m.cahaya, base, { glow: 0.10 * k }); },
  },
};

/** Litter for the sea bed, all on y 0: crushed bottle, candy wrapper, cup with straw, tin can. */
export const SAMPAH = {
  botol(b) { b.at([0, 0.105, 0], { rz: Math.PI / 2 - 0.05 }, () => { const G = [0.30, 0.55, 0.62]; b.addLathe(0, 0, [[0, -0.34, G], [0.085, -0.34, G], [0.10, -0.31, G], [0.10, -0.18, mul(G, 1.2)], [0.080, -0.14, G], [0.10, -0.09, G], [0.082, -0.04, G], [0.10, 0.02, mul(G, 1.2)], [0.10, 0.14, G], [0.045, 0.27, G], [0.036, 0.31, G]], 26, [0.08, 0.35, 0.08, 'polos']); b.addLathe(0, 0, [[0.102, -0.10, [0.06, 0.24, 0.62]], [0.104, -0.09, [0.06, 0.24, 0.62]], [0.104, 0.09, [0.08, 0.32, 0.75]], [0.102, 0.10, [0.08, 0.32, 0.75]]], 26, [0.4, 0, 0.05]); b.addLathe(0, 0, [[0.045, 0.29, [0.75, 0.10, 0.04]], [0.048, 0.36, [0.75, 0.10, 0.04]], [0, 0.365, [0.75, 0.10, 0.04]]], 18, [0.4, 0, 0.05]); }); },
  bungkus(b) { sheet(b, 46, 16, (u, v) => { const x = (u - 0.5) * 0.52, e = Math.abs(u - 0.5) * 2, pinch = 1 - 0.55 * Math.exp(-(((e - 0.62) / 0.12) ** 2)); return [x, 0.05 + 0.055 * (1 - e) + 0.022 * Math.sin(u * 40 + v * 9) + 0.02 * Math.sin(v * 17 + u * 11), (v - 0.5) * 0.24 * pinch * (1 + e * 0.35)]; }, (u, v) => { const e = Math.abs(u - 0.5) * 2; return e > 0.62 ? [0.80, 0.80, 0.84] : Math.floor(u * 11 + v * 3) % 2 ? [0.82, 0.10, 0.28] : [0.95, 0.55, 0.05]; }, [0.2, 0.25, 0.10], (p) => [p[0], -3, p[2]]); },
  gelas(b) { b.at([0, 0.095, 0], { rz: Math.PI / 2 + 0.06, ry: 0.4 }, () => { b.addLathe(0, 0, [[0, -0.17, [0.8, 0.8, 0.78]], [0.075, -0.17, [0.8, 0.8, 0.78]], [0.088, -0.02, [0.10, 0.44, 0.24]], [0.095, 0.06, [0.10, 0.44, 0.24]], [0.103, 0.17, [0.8, 0.8, 0.78]], [0.110, 0.175, [0.8, 0.8, 0.78]], [0.096, 0.17, [0.2, 0.2, 0.2]], [0.07, -0.10, [0.06, 0.06, 0.06]]], 28, [0.4, 0, 0.05]); b.addTube([[0.02, -0.1, 0], [0.05, 0.22, 0.02], [0.08, 0.36, 0.03], [0.15, 0.42, 0.03]], 0.012, [0.85, 0.12, 0.10], [0.4, 0, 0.05], 8); }); },
  kaleng(b) { b.at([0, 0.075, 0], { rz: Math.PI / 2, rx: 0.5 }, () => b.addLathe(0, 0, [[0, -0.13, C.steel], [0.06, -0.135, C.steel], [0.075, -0.11, [0.72, 0.05, 0.04]], [0.066, -0.02, [0.78, 0.78, 0.8]], [0.075, 0.04, [0.72, 0.05, 0.04]], [0.074, 0.11, [0.72, 0.05, 0.04]], [0.058, 0.135, C.steel], [0, 0.125, mul(C.steel, 0.6)]], 26, [0.25, 0.45, 0.05])); },
};

/** Full-ocean-depth submersible: tall white lozenge, three windows, lamps below, thrusters. Faces +z, 2.9 m tall, base y 0. */
export function kapalSelam(b) {
  const W = [0.76, 0.78, 0.80], O = [0.85, 0.36, 0.03], K = [0.03, 0.035, 0.045];
  b.at([0, 1.55, 0], { s: [1.35, 1.35, 0.72] }, () => b.addGlobe(0, 0, 0, 1, (la, lo, d) => { const p = 1 / Math.max(1e-6, (Math.abs(d[0]) ** 3.2 + Math.abs(d[1]) ** 3.2 + Math.abs(d[2]) ** 3.2) ** (1 / 3.2)) - 1; return { h: p, col: d[1] > 0.62 ? O : Math.abs(d[1] + 0.52) < 0.035 || Math.abs(d[0]) < 0.012 ? mul(W, 0.55) : W }; }, 90, 60, [0.35, 0.05, 0]));
  for (const [x, y, r] of [[0, 1.05, 0.25], [-0.55, 0.88, 0.17], [0.55, 0.88, 0.17]]) { b.addCylinder(x, y, 0.73, r * 1.35, 0.12, 'z', C.steel, METAL, 28); b.addCylinder(x, y, 0.765, r, 0.12, 'z', [0.95, 0.75, 0.38], [0.1, 0, 1.0], 28); }
  for (const s of [-1, 1]) { b.addTube([[s * 0.95, 0.35, 0.25], [s * 1.0, 0.12, 0.35], [s * 1.0, 0.10, -0.5]], 0.05, K, METAL, 8); for (const x of [0.35, 0.85]) { b.addCylinder(s * x, 0.36, 0.70, 0.11, 0.22, 'z', K, METAL, 16); b.addCylinder(s * x, 0.36, 0.79, 0.085, 0.08, 'z', [0.9, 0.97, 1], [0.1, 0, 2.2], 16); }
    b.at([s * 1.42, 1.7, 0], { rz: Math.PI / 2 }, () => b.addLathe(0, 0, [[0.27, -0.12, K], [0.31, 0, K], [0.27, 0.12, K], [0.23, 0.1, K], [0.23, -0.1, K]], 26, METAL)); b.addTube([[s * 0.7, 0.55, 0.7], [s * 0.85, 0.30, 1.05], [s * 0.55, 0.22, 1.35]], [0.06, 0.05, 0.04], O, METAL, 9); }
  b.addBevelBox(0, 2.98, 0, 0.7, 0.22, 0.5, O, CAT, 0.06); b.addTube([[0.2, 3.05, 0], [0.2, 3.5, 0]], 0.02, K, METAL, 6); b.addSphere(0.2, 3.52, 0, 0.04, 0.04, 0.04, [1, 0.25, 0.1], [0.3, 0, 1.6], 8, 6);
}

/** Giant thumb coming from the lower left, nail on top (y ~ 0) and centred near the origin; it points to +x. */
export function jempol(b) {
  const S = [0.66, 0.36, 0.22], rad = (u) => 1.28 * (u < 0.62 ? 1 - 0.10 * Math.exp(-(((u - 0.42) / 0.12) ** 2)) + 0.05 * Math.exp(-(((u - 0.24) / 0.09) ** 2)) : Math.sqrt(Math.max(0, 1 - ((u - 0.62) / 0.38) ** 4)));
  const P = (u, a) => { const r = rad(u), x = -5.2 + u * 7.4, flat = a > 0 && a < Math.PI ? sm(0.60, 0.74, u) * 0.03 * Math.sin(a) : 0; return [x, -1.22 + r * Math.sin(a) * (0.92 - flat) - (1 - u) ** 2 * 1.1, r * Math.cos(a)]; };
  sheet(b, 170, 90, (u, v) => { const a = v * TAU, p = P(u, a), top = Math.max(0, Math.sin(a)), kn = Math.exp(-(((u - 0.26) / 0.06) ** 2)) * top * 0.045 * Math.sin(u * 190); return [p[0], p[1] + kn, p[2]]; }, (u, v) => { const a = v * TAU, top = Math.max(0, Math.sin(a)), kn = Math.exp(-(((u - 0.26) / 0.07) ** 2)) * top * (0.5 + 0.5 * Math.sin(u * 190)), n = noise(u * 22, Math.cos(a) * 3, Math.sin(a) * 3), print = u > 0.7 && top === 0 ? 0.92 + 0.08 * Math.sin(u * 150 + Math.cos(a) * 14) : 1; return mul(mix(mix(S, [0.80, 0.42, 0.30], n * 0.5 + sm(0.75, 1, u) * 0.45), [0.40, 0.17, 0.10], kn * 0.55), print); }, [0.55, 0, 0, 'polos'], (p) => [Math.min(p[0], 1.2), -1.3 - Math.max(0, -p[0]) * 0.1, 0]);
  const N = (u, v, up) => { const x = -0.62 + u * 2.35, w = 0.86 * (1 - 0.10 * (1 - u)) * (u > 0.85 ? Math.sqrt(Math.max(0, 1 - ((u - 0.85) / 0.15) ** 2 * 0.35)) : u < 0.12 ? 0.82 + 0.18 * Math.sqrt(u / 0.12) : 1), k = (v - 0.5) * 2; return [x, 0.015 - 0.34 * k * k - 0.30 * u ** 2.4 + up, k * w]; };
  sheet(b, 70, 40, (u, v) => N(u, v, 0.02), (u, v) => { const k = (v - 0.5) * 2, moon = ((u - 0.0) / 0.24) ** 2 + (k / 0.72) ** 2 < 1; return u > 0.93 ? [0.86, 0.80, 0.70] : moon ? [0.86, 0.68, 0.62] : mix([0.84, 0.50, 0.44], [0.88, 0.58, 0.50], Math.sin(v * 60) * 0.25 + 0.5); }, [0.14, 0.12, 0, 'polos'], (p) => [p[0], -4, 0]);
  for (const s of [0, 1]) b.addTube(Array.from({ length: 15 }, (_, i) => { const p = N(i / 14 * 0.9, s, 0.0); return [p[0], p[1] + 0.02, p[2] * 1.05]; }), Array.from({ length: 15 }, (_, i) => 0.07 + 0.05 * Math.sin((i / 14) * Math.PI)), [0.70, 0.36, 0.25], [0.55, 0, 0, 'polos'], 10);
  b.addTube(Array.from({ length: 15 }, (_, i) => { const p = N(0, i / 14, 0); return [p[0] - 0.04 - 0.10 * Math.sin((i / 14) * Math.PI), p[1] + 0.03, p[2] * 1.03]; }), 0.10, [0.70, 0.35, 0.25], [0.55, 0, 0, 'polos'], 10);
}

/** Arrow for pressure, points to -y, tip at the origin, 1 m long; drawn with { glow }. */
export const panah = (col) => (b) => { sheet(b, 1, 8, (u, v) => [(u - 0.5) * 0.15, 0.36 + v * 0.64, 0], (u, v) => mul(col, (1 - v) ** 0.8), GLOW, [0, 0, -9]); b.addTri([0, 0, 0], [-0.21, 0.38, 0], [0.21, 0.38, 0], [mul(col, 1), mul(col, 0.8), mul(col, 0.8)], GLOW, [0, 0, -9]); };

/** Sea cucumber, faces +x, 0.45 m; the most common animal down there next to amphipods. */
export function teripang(b, seed = 1) { b.at([0, 0.075, 0], { s: [2.3, 0.75, 1] }, () => b.addGlobe(0, 0, 0, 0.1, (la, lo, d) => ({ h: 0.12 * Math.max(0, noise(d[0] * 9 + seed, d[1] * 7, d[2] * 7) - 0.45), col: mix([0.52, 0.30, 0.42], [0.80, 0.62, 0.70], noise(d[0] * 5, d[1] * 5 + seed, d[2] * 5)) }), 36, 22, [0.35, 0, 0.05])); for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1, x = -0.18 + (i >> 1) * 0.07; b.addTube([[x, 0.05, s * 0.07], [x + 0.01, 0.0, s * 0.10]], [0.016, 0.009], [0.74, 0.55, 0.62], KULIT, 6); if (i % 3 === 0) b.addTube([[x, 0.13, s * 0.03], [x - 0.03, 0.22, s * 0.05]], [0.012, 0.003], [0.74, 0.55, 0.62], KULIT, 6); } }
/** Amphipod: pale hopping shrimp, 0.16 m, faces +x. */
export function udang(b) { const n = 8; for (let i = 0; i < n; i++) { const a = -0.5 + i * 0.30, r = 0.024 * (1 - Math.abs(i - 2.5) * 0.10); b.addSphere(0.05 - Math.sin(a * 0.9) * 0.062, 0.035 + Math.cos(a) * 0.028, 0, 0.018, r, r * 0.75, mix([0.86, 0.72, 0.60], [0.90, 0.84, 0.78], i / n), [0.3, 0, 0.12], 12, 8); if (i < 6) for (const s of [-1, 1]) b.addTube([[0.05 - i * 0.017, 0.04, s * 0.012], [0.055 - i * 0.017, 0.005, s * 0.028]], [0.004, 0.0015], [0.85, 0.65, 0.5], KULIT, 5); } for (const s of [-1, 1]) { b.addTube([[0.075, 0.055, s * 0.008], [0.12, 0.08, s * 0.03], [0.16, 0.07, s * 0.05]], [0.004, 0.003, 0.001], [0.85, 0.6, 0.5], KULIT, 5); b.addSphere(0.078, 0.052, s * 0.014, 0.005, 0.005, 0.004, [0.02, 0.01, 0.02], [0.1, 0, 0], 6, 5); } }
