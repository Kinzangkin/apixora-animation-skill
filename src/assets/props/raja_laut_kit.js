// Raja Laut: the second, bigger kaiju nobody built. 14 units tall when fully out, water line at y = 0, facing +z.
// CONTRACT: drawRajaLaut({ draw, mesh, life, shadow }, base, { naik, mata, mulut, toleh }, t)
//   naik 0..1 (0 = only a bulge and two eyes at the surface, 1 = risen to the waist), mata 0..1 glow, mulut 0..1, toleh radians
//   titikRajaLaut(base, pose, t, 'mata' | 'mulut' | 'puncak') -> world [x, y, z]
// The water of the world must be opaque and deep: at naik 0 the body hangs 13 units under y = 0. Foam and ripples are included.
import { mat4 } from '../../engine/math.js';
import { xform } from './life.js';
import { mix, mul, rnd } from './parts.js';
import { noise } from './laut_kit.js';

const TAU = Math.PI * 2, q = mat4.multiply;
const HIDE = [0.040, 0.078, 0.088], HIDE2 = [0.085, 0.125, 0.115], BELLY = [0.20, 0.20, 0.155], TERITIP = [0.44, 0.41, 0.34], KORAL = [0.26, 0.075, 0.075], UJUNG = [0.70, 0.40, 0.30], GUSI = [0.17, 0.028, 0.038], GIGI = [0.62, 0.80, 0.78], GANGGANG = [0.055, 0.12, 0.045];
const KULIT = [0.42, 0.08, 0], TULANG = [0.6, 0, 0];
const sm = (a, b, v) => { const u = Math.max(0, Math.min(1, (v - a) / (b - a))); return u * u * (3 - 2 * u); };
const norm = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
const DEG = Math.PI / 180, arahLL = (lon, lat) => [Math.sin(lon * DEG) * Math.cos(lat * DEG), Math.sin(lat * DEG), Math.cos(lon * DEG) * Math.cos(lat * DEG)];
/** Rotation that turns local +y into direction n. */
const tegakKe = (n) => ({ rx: Math.acos(Math.max(-1, Math.min(1, n[1]))), ry: Math.atan2(n[0], n[2]) });
const titik = (m, [x, y, z]) => [0, 1, 2].map((r) => m[r] * x + m[4 + r] * y + m[8 + r] * z + m[12 + r]);

// ---- sculpted surfaces: relief(d) = height fraction for a direction d ----
const kulit = (d, f = 5) => (noise(d[0] * f, d[1] * f, d[2] * f) - 0.5) * 0.075 + (noise(d[0] * f * 3.1, d[1] * f * 3.1, d[2] * f * 3.1) - 0.5) * 0.028;
const KC = [0, 1.35, 0.95], KR = [2.75, 1.85, 2.7]; // head
const EYES = [[34, 14, 0.40], [58, 25, 0.29], [20, 37, 0.21], [80, 13, 0.19]]; // lon, lat, radius; mirrored
const kepalaH = (d) => {
  const lon = Math.abs(Math.atan2(d[0], d[2])) / DEG, lat = Math.asin(d[1]) / DEG;
  let h = kulit(d) - 0.10 * sm(0.3, 1, d[2]) * sm(0.55, 0.1, Math.abs(d[1] + 0.1)) * 0.4;
  for (const [a, b, r] of EYES) { const e = Math.hypot((lon - a) * Math.cos(b * DEG), lat - b) / (r * 34); h += 0.085 * Math.exp(-((e - 1.25) ** 2) * 6) * (lat > b - 2 ? 1.25 : 0.6) - 0.05 * Math.exp(-e * e * 2.5); }
  h += 0.05 * sm(0.12, 0, Math.abs(d[0])) * sm(-0.1, 0.4, d[1]); // ridge along the skull
  if (d[1] < -0.16) h = Math.min(h, -0.16 / d[1] - 1 + 0.02); // flat palate
  return h;
};
const diKepala = (d, lift = 0) => { const k = 1 + kepalaH(d) + lift; return [0, 1, 2].map((i) => KC[i] + KR[i] * d[i] * k); };
const nKepala = (d) => norm([0, 1, 2].map((i) => d[i] / KR[i]));
const BC = [0, 2.7, -0.5], BR = [3.4, 6.7, 2.6]; // torso
const badanH = (d) => {
  const y = d[1] * BR[1], depan = sm(0.25, 0.7, d[2]) * sm(0.62, 0.4, Math.abs(d[0]));
  return kulit(d, 7) * 1.1 + depan * 0.085 * (Math.pow(Math.abs(Math.sin(y * 2.1)), 0.45) - 0.3) + 0.20 * Math.exp(-((y - 3.6) ** 2) / 3.2) * sm(0.2, 0.7, Math.abs(d[0])) + 0.05 * Math.exp(-((Math.abs(d[0]) - 0.33) ** 2) / 0.03) * Math.exp(-((y - 2.2) ** 2) / 2.5) * sm(0, 0.5, d[2]);
};
const diBadan = (d, lift = 0) => { const k = 1 + badanH(d) + lift; return [0, 1, 2].map((i) => BC[i] + BR[i] * d[i] * k); };
const nBadan = (d) => norm([0, 1, 2].map((i) => d[i] / BR[i]));

function teritip(b, p, n, r, seed) { // barnacle: ribbed cone with a dark mouth
  const c = mul(mix(TERITIP, [0.30, 0.36, 0.32], rnd(seed, 3)), 0.75 + rnd(seed, 4) * 0.5);
  b.at(p, tegakKe(n), () => b.addLathe(0, 0, [[r, -r * 0.3, mul(c, 0.55)], [r * 0.82, r * 0.35, c], [r * 0.5, r * 0.8, mul(c, 1.25)], [r * 0.36, r * 0.78, mul(c, 0.8)], [r * 0.22, r * 0.35, [0.02, 0.025, 0.025]], [0, r * 0.3, [0.02, 0.02, 0.02]]], 6, TULANG));
}
function rumpun(b, at3, nrm, lon, lat, n, r, seed) { // a colony of them
  for (let i = 0; i < n; i++) { const a = i * 2.4 + seed, w = Math.sqrt(i / n) * r * 26, d = arahLL(lon + Math.cos(a) * w, lat + Math.sin(a) * w * 0.7); teritip(b, at3(d, 0.005), nrm(d), r * (0.32 + rnd(i, seed) * 0.42), seed * 31 + i); }
}
const helai = (b, p, len, seed, out = [0, 0]) => { // hanging seaweed
  for (let k = 0; k < 3; k++) { const pts = [], w = [], c = []; const a = rnd(seed, k) * TAU, L = len * (0.6 + rnd(seed, k + 4) * 0.5);
    for (let i = 0; i <= 6; i++) { const u = i / 6; pts.push([p[0] + out[0] * u + Math.cos(a) * 0.12 * u + Math.sin(u * 7 + seed + k) * 0.07, p[1] - u * L, p[2] + out[1] * u + Math.sin(a) * 0.12 * u]); w.push(0.17 * Math.sin(Math.PI * Math.min(1, 0.18 + u * 0.82)) + 0.012); c.push(mul(mix(GANGGANG, [0.13, 0.15, 0.04], u), 0.8 + k * 0.2)); }
    b.addRibbon(pts, w, c, { flex: 0.16, phase: seed + k, side: [Math.cos(a * 0.3), 0, Math.sin(a * 0.3)], fold: 0.3 }); }
};
function tanduk(b, p, dir, len, r, seed) { // coral horn: knobbly stem, forked twigs with pale round tips
  const pts = [], rs = [], cs = [], bend = norm([dir[0] * 0.55, 1, dir[2] * 0.2]), n = 7;
  let c = [...p]; const dirs = [];
  for (let i = 0; i <= n; i++) { const u = i / n, d = norm([0, 1, 2].map((k) => dir[k] * (1 - u) + bend[k] * u + (rnd(seed + i, k) - 0.5) * 0.22)); pts.push([...c]); dirs.push(d); rs.push(r * (1 - u * 0.68) * (1 + 0.13 * Math.sin(i * 2.7 + seed))); cs.push(mix(KORAL, UJUNG, u ** 1.7)); c = c.map((v, k) => v + d[k] * (len / n)); }
  b.addTube(pts, rs, cs, TULANG, 8); const e = pts[n]; b.addSphere(...e, rs[n] * 1.25, rs[n] * 1.25, rs[n] * 1.25, UJUNG, TULANG, 10, 8);
  for (let j = 0; j < 3; j++) { const i = 2 + Math.round(j * 2.2), s = j % 2 ? 1 : -1, L = len * (0.40 - j * 0.055), a = norm([dirs[i][0] + s * 0.95, dirs[i][1] * 0.7, dirs[i][2] + (rnd(seed, j) - 0.5) * 0.9]), t = [], tr = [], tc = [];
    for (let k = 0; k <= 5; k++) { const u = k / 5; t.push([0, 1, 2].map((m) => pts[i][m] + a[m] * L * u + (m === 1 ? L * 0.55 * u * u : 0))); tr.push(rs[i] * (0.62 - 0.30 * u)); tc.push(mix(cs[i], UJUNG, u)); }
    b.addTube(t, tr, tc, TULANG, 6); b.addSphere(...t[5], tr[5] * 1.35, tr[5] * 1.35, tr[5] * 1.35, UJUNG, TULANG, 6, 4); }
}
const gigi = (b, p, tip, r) => { const m = p.map((v, i) => (v + tip[i]) / 2 + (i === 2 ? 0.05 : 0)); b.addTube([p, m, tip], [r, r * 0.68, r * 0.06], [mul(GIGI, 0.55), GIGI, [0.80, 0.95, 0.92]], [0.12, 0, 0.16], 6); };
const RC = [0, -0.92, 1.05], RR = [2.42, 1.12, 2.55]; // lower jaw bowl, relative to the hinge
const L1 = 4.2, L2 = 4.1; // upper arm, forearm

export const RAJA_LAUT_MESHES = {
  rl_badan(b) {
    b.at(BC, { s: BR }, () => b.addGlobe(0, 0, 0, 1, (la, lo, d) => {
      const depan = sm(0.3, 0.75, d[2]) * sm(0.6, 0.38, Math.abs(d[0])), n = noise(d[0] * 9, d[1] * 9, d[2] * 9);
      return { h: badanH(d), col: mul(mix(mix(HIDE, HIDE2, n), BELLY, depan * 0.85), 0.72 + 0.35 * n + depan * 0.55 * (Math.pow(Math.abs(Math.sin(d[1] * BR[1] * 2.1)), 0.5) - 0.7)) };
    }, 46, 38, KULIT));
    for (const [lon, lat, n, r, s] of [[62, 18, 10, 0.42, 1], [-48, 8, 11, 0.46, 2], [-72, 30, 10, 0.36, 3], [40, -8, 12, 0.36, 4], [-28, -12, 9, 0.30, 5], [78, -4, 11, 0.40, 6], [150, 25, 8, 0.5, 7], [-150, 10, 8, 0.5, 8]]) rumpun(b, diBadan, nBadan, lon, lat, n, r, s);
    for (let i = 0; i < 8; i++) { const y = 6.8 - i * 1.15, d = norm([0, (y - BC[1]) / BR[1], -Math.sqrt(Math.max(0.05, 1 - ((y - BC[1]) / BR[1]) ** 2))]), p = diBadan(d, -0.03), L = 1.5 * Math.sin(0.5 + i * 0.32); for (const s of [-1, 0, 1]) b.addTube([[p[0] + s * 0.5, p[1], p[2]], [p[0] + s * 0.72, p[1] + L * 0.55, p[2] - L * 0.45], [p[0] + s * 0.75, p[1] + L * 1.05, p[2] - L * 0.6]], [0.30, 0.18, 0.04], [HIDE, KORAL, UJUNG], TULANG, 8); }
    for (const [lon, lat, l, s] of [[30, 38, 2.4, 1], [-36, 40, 2.8, 2], [66, 34, 3.0, 3], [-70, 36, 2.6, 4], [10, 20, 1.7, 5]]) { const p = diBadan(arahLL(lon, lat), 0.02); helai(b, p, l, s, [p[0] * 0.10, 0.15]); }
  },
  rl_insang(b) { // gill slits, drawn apart so they can pulse
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const pts = []; for (let k = 0; k <= 8; k++) { const u = k / 8; pts.push(diBadan(arahLL(s * (33 + i * 11 + Math.sin(u * Math.PI) * 6), 25 + u * 17 - i * 1.3), 0.004)); } b.addTube(pts, pts.map((_, k) => 0.025 + 0.085 * Math.sin((Math.PI * k) / 8)), [0.62, 0.045, 0.035], [0.4, 0, 1.0], 7); }
  },
  rl_kepala(b) { // pivot = neck
    b.at(KC, { s: KR }, () => b.addGlobe(0, 0, 0, 1, (la, lo, d) => {
      const n = noise(d[0] * 8, d[1] * 8, d[2] * 8), langit = sm(-0.17, -0.21, d[1]), bibir = Math.exp(-(((d[1] + 0.13) / 0.05) ** 2)) * sm(-0.2, 0.2, d[2]);
      return { h: kepalaH(d), col: mix(mul(mix(mix(HIDE, HIDE2, n), BELLY, bibir * 0.6), 0.75 + 0.4 * n), GUSI, langit) };
    }, 68, 44, KULIT));
    for (let i = 0; i < 21; i++) { const u = i / 20 - 0.5, a = u * 2.75, x = Math.sin(a) * KR[0] * 0.90, z = KC[2] + Math.cos(a) * KR[2] * 0.90, y = KC[1] - KR[1] * 0.17, big = i % 3 === 1 ? 1.30 : i % 3 ? 0.62 : 0.86, k = 1 - Math.abs(u) * 0.75; gigi(b, [x, y + 0.12, z], [x * 0.95, y - big * k, z - 0.10], 0.15 * (0.6 + big * 0.45)); }
    for (const [lon, lat, n, r, s] of [[-14, 52, 9, 0.34, 11], [70, 45, 12, 0.40, 12], [-60, 48, 10, 0.36, 13], [-96, 20, 12, 0.42, 14], [104, 22, 10, 0.4, 15], [0, 8, 5, 0.22, 16]]) rumpun(b, diKepala, nKepala, lon, lat, n, r, s);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const p = diKepala(arahLL(s * (88 + i * 14), -4 + i * 6), -0.03); b.addTube([p, [p[0] + s * 0.75, p[1] + 0.15, p[2] - 0.35], [p[0] + s * 1.25, p[1] + 0.62, p[2] - 0.75]], [0.30, 0.19, 0.04], [HIDE2, KORAL, UJUNG], TULANG, 9); } // cheek spines
    for (const [lon, lat, l, s] of [[46, 46, 1.7, 21], [-40, 50, 2.0, 22], [96, 10, 2.6, 23], [-98, 8, 2.4, 24]]) { const p = diKepala(arahLL(lon, lat), 0.02); helai(b, p, l, s, [Math.sign(p[0]) * 0.55, 0.1]); }
  },
  rl_mata(b) {
    for (const s of [-1, 1]) for (const [lon, lat, r] of EYES) { const d = arahLL(s * lon, lat), n = nKepala(d), p = diKepala(d, -0.02); b.addSphere(...p, r, r, r, [0.74, 0.98, 0.72], [0.12, 0, 1.5], 14, 10); // slit pupil
      const f = norm([n[0] * 0.55, n[1] * 0.4, n[2] + 0.35]); b.at(p.map((v, i) => v + f[i] * r * 0.72), { ry: Math.atan2(f[0], f[2]) }, () => b.addSphere(0, 0, 0, r * 0.11, r * 0.56, r * 0.32, [0.01, 0.03, 0.03], [0.2, 0, 0], 8, 6)); }
  },
  rl_mahkota(b) { // coral crown, pivot = top of the skull; folds back like a crest when the head is low
    const N = [[-2.0, 1.9, 0.20], [-1.35, 2.5, 0.25], [-0.68, 2.95, 0.29], [0, 3.3, 0.33], [0.68, 2.95, 0.29], [1.35, 2.5, 0.25], [2.0, 1.9, 0.20]];
    N.forEach(([x, l, r], i) => tanduk(b, [x, -0.28 - x * x * 0.17, -0.1 - Math.abs(x) * 0.1], norm([x * 0.52, 1, -0.12]), l, r, i * 7 + 3));
    for (const x of [-1.05, -0.35, 0.35, 1.05]) tanduk(b, [x, -0.20 - x * x * 0.2, -0.85], norm([x * 0.6, 1, -0.75]), 1.9, 0.20, Math.round(x * 10) + 60);
    helai(b, [-1.9, 1.0, 0.1], 1.6, 31, [-0.2, 0]); helai(b, [1.5, 1.4, 0.1], 1.9, 32, [0.25, 0]); helai(b, [0.7, 1.7, 0.1], 1.2, 33);
  },
  rl_rahang(b) { // pivot = hinge
    b.at(RC, { s: RR }, () => b.addGlobe(0, 0, 0, 1, (la, lo, d) => {
      const n = noise(d[0] * 8, d[1] * 8, d[2] * 8 + 4), atas = sm(0.30, 0.38, d[1]);
      return { h: d[1] > 0.30 ? Math.min(0.02, 0.30 / d[1] - 1) - 0.30 * sm(0.45, 1, d[1]) : kulit(d) + 0.03 * Math.sin(d[0] * 9) * sm(0, -0.6, d[1]), col: mix(mul(mix(HIDE2, BELLY, sm(-0.1, -0.7, d[1]) * 0.8), 0.7 + 0.45 * n), GUSI, atas) };
    }, 48, 28, KULIT));
    b.at([0, RC[1] + 0.22, 1.2], { s: [1.15, 0.26, 1.7] }, () => b.addGlobe(0, 0, 0, 1, (la, lo, d) => ({ h: -0.12 * sm(0.25, 0, Math.abs(d[0])) * sm(0, 0.5, d[1]), col: [0.34, 0.075, 0.10] }), 28, 18, [0.3, 0, 0])); // tongue
    for (let i = 0; i < 17; i++) { const u = i / 16 - 0.5, a = u * 2.5, x = Math.sin(a) * RR[0] * 0.86, z = RC[2] + Math.cos(a) * RR[2] * 0.86, y = RC[1] + 0.28, big = i % 3 === 1 ? 1.25 : i % 3 ? 0.55 : 0.8; gigi(b, [x, y - 0.1, z], [x * 1.02, y + big * (1 - Math.abs(u) * 0.8), z + 0.04], 0.15 * (0.6 + big * 0.45)); }
    for (let i = 0; i < 9; i++) { const x = (i - 4) * 0.42, z = RC[2] + Math.sqrt(1 - (x / RR[0]) ** 2) * RR[2] * 0.72; helai(b, [x, RC[1] - 0.78 + Math.abs(x) * 0.12, z], 1.0 + rnd(i, 9) * 1.1, 40 + i); } // beard
  },
  rl_lengan(b) { // along +y
    b.addSphere(0, 0.1, 0, 1.28, 1.35, 1.22, HIDE, KULIT, 20, 14);
    const P = [], R = [], K = []; for (let i = 0; i <= 14; i++) { const u = i / 14; P.push([Math.sin(u * 3.1) * 0.10, u * L1, 0]); R.push(1.10 - 0.42 * u + 0.16 * Math.sin(u * Math.PI) + 0.035 * Math.sin(i * 2.4)); K.push(mul(mix(HIDE, HIDE2, noise(i * 0.7, 2)), 0.9)); }
    b.addTube(P, R, K, KULIT, 18); b.addSphere(0, L1, 0, 0.78, 0.80, 0.78, HIDE2, KULIT, 16, 10);
    for (let i = 0; i < 20; i++) { const a = i * 2.4, y = 0.1 + rnd(i, 5) * 3.2, r = 1.10 - 0.42 * (y / L1) + 0.12; teritip(b, [Math.cos(a) * r, y, Math.sin(a) * r], [Math.cos(a), 0.1, Math.sin(a)], 0.10 + rnd(i, 6) * 0.16, i + 300); }
    for (let i = 0; i < 3; i++) b.addTube([[0, 0.6 + i * 0.95, -0.95], [0, 0.35 + i * 0.95, -1.6], [0, -0.1 + i * 0.95, -1.95]], [0.26, 0.15, 0.03], [HIDE, KORAL, UJUNG], TULANG, 8);
  },
  rl_hasta(b) {
    const P = [], R = [], K = []; for (let i = 0; i <= 14; i++) { const u = i / 14; P.push([0, u * L2, Math.sin(u * 3.1) * 0.14]); R.push(0.74 + 0.20 * Math.sin(Math.min(1, u * 1.5) * Math.PI) - 0.28 * u + 0.03 * Math.sin(i * 2.1)); K.push(mul(mix(HIDE, HIDE2, noise(i * 0.8, 5)), 0.95)); }
    b.addTube(P, R, K, KULIT, 20);
    for (let k = 0; k < 7; k++) { const u = k / 6, y = 0.3 + u * 3.1; b.addRibbon([[0, y, -0.55], [0, y - 0.35, -1.15 - Math.sin(u * 3.1) * 0.55], [0, y - 0.85, -1.5 - Math.sin(u * 3.1) * 0.9]], [0.62, 0.62, 0.10], [HIDE2, KORAL, mul(UJUNG, 0.7)], { flex: 0.05, phase: k * 0.4, side: [0, 1, 0] }); } // arm fin
    for (let i = 0; i < 12; i++) { const a = i * 2.4 + 1, y = 0.4 + rnd(i, 8) * 2.8; teritip(b, [Math.cos(a) * 0.80, y, Math.abs(Math.sin(a)) * 0.80], [Math.cos(a), 0.1, Math.abs(Math.sin(a))], 0.08 + rnd(i, 9) * 0.12, i + 400); }
  },
  rl_tangan(b) { // wrist at the origin, fingers along +y, palm towards +z
    b.at([0, 0.55, 0], { s: [0.92, 0.82, 0.48] }, () => b.addGlobe(0, 0, 0, 1, (la, lo, d) => ({ h: kulit(d), col: mul(mix(HIDE, HIDE2, noise(d[0] * 5, d[1] * 5, d[2] * 5)), 1) }), 32, 20, KULIT));
    const F = [[-0.70, 1.55], [-0.27, 2.05], [0.20, 2.0], [0.62, 1.5]].map(([x, l], i) => { const s = (i - 1.5) * 0.30, P = []; for (let k = 0; k <= 7; k++) { const u = k / 7; P.push([x + Math.sin(s) * l * u, 1.05 + Math.cos(s) * l * u * (1 - 0.12 * u), 0.16 * Math.sin(u * 3.1) - 0.05 + u * u * 0.95]); } return P; });
    F.forEach((P) => { b.addTube(P, [0.27, 0.25, 0.235, 0.25, 0.22, 0.20, 0.19, 0.16], HIDE2, KULIT, 12); const e = P[7]; b.addTube([e, [e[0] * 1.03, e[1] + 0.35, e[2] + 0.42], [e[0] * 1.05, e[1] + 0.40, e[2] + 1.0]], [0.19, 0.13, 0.012], [[0.10, 0.09, 0.08], [0.42, 0.40, 0.34], [0.68, 0.68, 0.60]], [0.25, 0, 0], 10); });
    b.addTube([[0.70, 0.35, 0.1], [1.25, 0.75, 0.40], [1.45, 1.25, 0.85]], [0.30, 0.25, 0.17], HIDE2, KULIT, 11); b.addTube([[1.45, 1.25, 0.85], [1.45, 1.45, 1.25], [1.36, 1.40, 1.75]], [0.17, 0.12, 0.012], [[0.10, 0.09, 0.08], [0.42, 0.40, 0.34], [0.68, 0.68, 0.60]], [0.25, 0, 0], 10);
    for (let i = 0; i < 3; i++) for (let k = 0; k < 5; k++) { // webbing sags between the fingers
      const w = (a, u) => { const A = F[i][a], B = F[i + 1][a], s = Math.sin(u * Math.PI) * (a / 7) * 0.55; return [A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u - s, A[2] + (B[2] - A[2]) * u - s * 0.25]; };
      for (let j = 0; j < 4; j++) { const P = [w(k, j / 4), w(k, (j + 1) / 4), w(k + 1, (j + 1) / 4), w(k + 1, j / 4)], c = mix([0.10, 0.16, 0.15], [0.26, 0.10, 0.09], k / 5); b.addQuad(...P, [0, 0, 1], c, [0.35, 0, 0.05]); b.addQuad(P[1], P[0], P[3], P[2], [0, 0, -1], mul(c, 0.7), [0.35, 0, 0.05]); } }
    helai(b, [0.1, 0.4, -0.45], 1.5, 71);
  },
  rl_buih(b) { // foam collar, radius 1
    for (let k = 0; k < 2; k++) for (let i = 0; i < 44; i++) { const a = (i / 44) * TAU + k * 0.06, r = 1 + k * 0.13 + (rnd(i, k + 1) - 0.5) * 0.11, s = (0.03 + rnd(i, k + 3) ** 2 * 0.085) * (1 - k * 0.3); b.addSphere(Math.cos(a) * r, 0, Math.sin(a) * r, s * 1.5, s * 0.6, s * 1.3, [0.60, 0.70, 0.74], [0.85, 0, 0.05], 6, 4); }
  },
  rl_riak: (b) => { const c = [0.42, 0.60, 0.70]; b.addLathe(0, 0, [[0.90, 0.0, [0, 0, 0]], [0.97, 0.05, c], [1.03, 0.0, [0, 0, 0]]], 72, [1, 0, 0.6]); },
  rl_tetes: (b) => b.addSphere(0, 0, 0, 0.026, 0.30, 0.026, [0.42, 0.60, 0.70], [0.15, 0, 0.06], 7, 6),
  rl_percik: (b) => b.addSphere(0, 0, 0, 1, 1, 1, [0.62, 0.74, 0.80], [0.6, 0, 0.12], 7, 5),
};

const LEHER = [0, 8.0, 0.35], TURUN = 8.95, ENGSEL = [0, 0.95, 0.05];
function rangka(base, { naik = 1, mulut = 0.25, toleh = 0 } = {}, t = 0) {
  const k = Math.max(0, Math.min(1, naik)), napas = Math.sin(t * 0.9), up = sm(0.35, 1, k), bob = Math.sin(t * 0.7) * 0.10 * (1 - k * 0.5);
  const badan = q(base, xform([0, -TURUN * (1 - k) + bob, 0], { rx: 0.05 * (1 - up) - 0.03 * up + napas * 0.012, rz: Math.sin(t * 0.47) * 0.025, ry: toleh * 0.25 }));
  const kepala = q(badan, xform(LEHER, { ry: toleh * 0.75 + Math.sin(t * 0.31) * 0.04, rx: 0.10 * (1 - up) + 0.10 * up - 0.16 * mulut * up + napas * 0.02, rz: Math.sin(t * 0.43 + 1) * 0.025 }));
  return { k, up, napas, badan, kepala, rahang: q(kepala, xform(ENGSEL, { rx: 0.06 + mulut * 0.62 + napas * 0.015 })), mahkota: q(kepala, xform([0, KC[1] + KR[1] * 0.93, 0.55], { rx: -1.62 * (1 - sm(0.06, 0.45, k)) + Math.sin(t * 0.8) * 0.02 })) };
}
/** Two-bone arm: shoulder and wrist fixed, elbow bends towards `pole`. Returns the elbow. */
function siku(S, W, pole) {
  const v = W.map((x, i) => x - S[i]), l = Math.min(Math.hypot(...v), L1 + L2 - 0.05), n = norm(v), c = (L1 * L1 + l * l - L2 * L2) / (2 * L1 * l), s = Math.sqrt(Math.max(0, 1 - c * c)), dp = pole[0] * n[0] + pole[1] * n[1] + pole[2] * n[2], p = norm(pole.map((x, i) => x - n[i] * dp));
  return S.map((x, i) => x + n[i] * L1 * c + p[i] * L1 * s);
}

export function drawRajaLaut({ draw, mesh, life, shadow }, base, pose = {}, t = 0) {
  const r = rangka(base, pose, t), { k, up } = r, mata = pose.mata ?? 1, skala = Math.hypot(base[4], base[5], base[6]);
  draw(mesh.rl_badan, r.badan); draw(mesh.rl_kepala, r.kepala); draw(mesh.rl_rahang, r.rahang); draw(mesh.rl_mahkota, r.mahkota);
  draw(mesh.rl_insang, r.badan, { tint: [0.10, 0.012, 0.012, 0.55 - 0.35 * Math.sin(t * 1.8)] });
  draw(mesh.rl_mata, r.kepala, mata < 0.995 ? { tint: [0.02, 0.035, 0.035, 1 - mata] } : {});
  for (const s of [-1, 1]) {
    const w = Math.sin(t * 0.8 + s) * 0.22, S = [s * 2.75, 5.9, 0.1], W = [s * (4.5 + up * 0.55 + w * 0.4), 0.4 + up * 5.3 + w, 2.6 + up * 1.7], E = siku(S, W, [s * 1.1, -0.35, -0.6]), arah = (a, b) => norm(b.map((v, i) => v - a[i]));
    draw(mesh.rl_lengan, q(r.badan, xform(S, tegakKe(arah(S, E))))); draw(mesh.rl_hasta, q(r.badan, xform(E, tegakKe(arah(E, W)))));
    const T = q(r.badan, q(xform(W, { rx: 0.95 + Math.sin(t * 1.1 + s * 2) * 0.12, rz: s * -0.12, ry: -s * 0.30 }), xform([0, 0, 0], { s: [-s, 1, 1] }))); draw(mesh.rl_tangan, T);
  }
  if (shadow) return;
  // water line: foam collar, spreading ripples, spray
  const R = 3.0 + 0.75 * sm(0.12, 0.38, k) - 0.35 * sm(0.55, 0.95, k), maju = 1.15 * (1 - sm(0.28, 0.5, k)), F = (a) => a - Math.floor(a);
  draw(mesh.rl_buih, q(base, xform([0, 0.06 + Math.sin(t * 1.7) * 0.03, maju], { ry: t * 0.05, s: [R * 1.06, 1.5, R * 0.94] })));
  for (let i = 0; i < 4; i++) { const u = F(t * 0.13 + i / 4); draw(mesh.rl_riak, q(base, xform([0, 0.07, maju], { s: [R * (1.15 + u * 2.1), 1, R * (1.05 + u * 1.7)] })), { glow: 0.55 * (1 - u) * Math.min(1, u * 6) }); }
  for (let i = 0; i < 26; i++) { const u = F(t * 0.9 + rnd(i, 2)), a = i * 2.4, h = (0.4 + rnd(i, 4) * 1.1) * 4 * u * (1 - u), z = 0.05 + rnd(i, 5) * 0.06; draw(mesh.rl_percik, q(base, xform([Math.cos(a) * R * (1 + u * 0.22), h, maju + Math.sin(a) * R * (0.92 + u * 0.22)], { s: z * (1 - u * 0.5) }))); }
  // water still running off the body, thickest while it rises
  const alir = 0.45 + 0.55 * Math.sin(Math.PI * Math.min(1, k * 1.05)), src = [[r.kepala, -2.5, 1.0, 1.9], [r.kepala, 2.5, 1.0, 1.9], [r.kepala, 1.3, 1.0, 3.3], [r.kepala, -1.2, 1.0, 3.35], [r.rahang, -0.9, -1.6, 3.0], [r.rahang, 0.7, -1.6, 3.1], [r.badan, -3.4, 5.2, 1.0], [r.badan, 3.5, 5.0, 1.0], [r.badan, 2.0, 4.2, 2.2], [r.badan, -2.1, 4.4, 2.2]];
  src.forEach(([m, x, y, z], j) => { const p = titik(m, [x, y, z]), dy = (p[1] - base[13]); if (dy < 0.4 * skala) return; const n = Math.round(9 * alir); for (let i = 0; i < n; i++) { const u = F(t * (0.75 + 0.2 * rnd(j, 1)) + i / n + rnd(j, i) * 0.06), f = u * u; draw(mesh.rl_tetes, xform([p[0] + (rnd(i, j) - 0.5) * 0.5 * skala, p[1] - f * dy, p[2] + (rnd(i, j + 3) - 0.5) * 0.3 * skala], { s: [skala, skala * (0.5 + u * 1.5), skala] })); } });
  if (life && mata > 0.02) for (const s of [-1, 1]) for (const [lon, lat, e] of EYES) { const p = titik(r.kepala, diKepala(arahLL(s * lon, lat), 0.06)); if (p[1] < base[13]) continue; life.halo(draw, ...p, e * 2.1 * skala, 0.36 * mata * (0.9 + 0.1 * Math.sin(t * 2 + lon)), [0.55, 1.0, 0.62]); }
}

const LOKAL = { mata: [0, 1.9, 3.5], mulut: [0, 0.75, 3.7], puncak: [0, 6.2, -0.1] };
export const titikRajaLaut = (base, pose = {}, t = 0, nama = 'mata') => { const r = rangka(base, pose, t); return titik(r.kepala, LOKAL[nama] || LOKAL.mata); };
