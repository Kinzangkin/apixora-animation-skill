// Mobile lattice crane, facing +x: truck carrier on outriggers, turning upper house, jib, ropes and hook block.
import { mul, rnd } from './parts.js';
import { KUNING, BAJA, GELAP, KROM, CAT, BESI, KROM_M, KARET_M, lerp, mesin, matriks, titik, prisma, lempeng, busur, putar, pin, silX, baut, hadap, rel, kisi, noda, belang, kabin, sasis, gandar, kabinOperator, kacaOperator } from './machines_kit.js';

const R = 0.44, TB = [-0.75, 1.1], JP = [0.5, 0.5], LJ = 6.1, AT = [-0.62, 1.95], SR = 0.13, KAIT = -0.58; // wheel, turntable, jib foot, jib length, mast top, sheave radius, hook saddle below the block
const TALI = [0.09, 0.095, 0.105], TM = [0.45, 0.6, 0];
const sudutJib = (jib = 0.6) => lerp(0.5, 1.38, jib);

function pembawa(b, { col = KUNING, trim = GELAP, seed = 1 }) {
  sasis(b, { x0: -2.4, x1: 2.3, axles: [1.62, -1.05, -1.9], r: R, seed, tank: 0.35, y: 0.7, sepatbor: [] });
  b.at([1.1, 0.6, 0], {}, () => kabin(b, { L: 1.32, belt: 0.72, top: 1.28, arch: [0.52, -0.16, 0.5], col, trim, seed }));
  // deck with chequer strips, mudguards
  b.addBevelBox(-0.68, 0.98, 0, 3.42, 0.1, 1.9, mul(col, 0.95), CAT, 0.025); for (let i = 0; i < 11; i++) for (const s of [-1, 1]) b.addBox(-2.2 + i * 0.3, 1.032, s * 0.78, 0.2, 0.008, 0.26, GELAP, KARET_M);
  for (const s of [-1, 1]) hadap(b, [-0.68, 0.98, s * 0.95], s > 0 ? 'z+' : 'z-', () => { belang(b, 0, 0, 0.001, 3.3, 0.06, 22); for (let i = 0; i < 4; i++) noda(b, -1.4 + i * 0.9, -0.02, 0.012, 0.06, seed + i + s); });
  b.addLathe(TB[0], 0, [[0.62, 1.02, GELAP], [0.62, 1.05, GELAP], [0.54, 1.05, BAJA], [0.54, 1.1, BAJA], [0, 1.1, BAJA]], 36, BESI); for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.283; b.addCylinder(TB[0] + Math.cos(a) * 0.58, 1.055, Math.sin(a) * 0.58, 0.015, 0.025, 'y', KROM, BESI, 6); }
  // outriggers: box beam, jack with chrome leg, wide foot on a timber pad
  for (const x of [0.62, -1.48]) { b.addBevelBox(x, 0.8, 0, 0.2, 0.18, 1.98, mul(GELAP, 1.5), CAT, 0.015);
    for (const s of [-1, 1]) { const z = s * 1.06; b.addBevelBox(x, 0.8, s * 0.98, 0.15, 0.13, 0.24, col, CAT, 0.012); b.at([x, 0, z], {}, () => { b.addLathe(0, 0, [[0.085, 0.42, col], [0.085, 1.0, col], [0.095, 1.0, GELAP], [0.095, 1.05, GELAP], [0, 1.06, GELAP]], 18, CAT); b.addLathe(0, 0, [[0.05, 0.1, KROM], [0.05, 0.45, KROM]], 14, KROM_M); b.addLathe(0, 0, [[0.17, 0.06, GELAP], [0.17, 0.085, GELAP], [0.07, 0.13, GELAP], [0.05, 0.17, GELAP]], 18, BESI); for (const k of [-1, 0, 1]) b.addBevelBox(k * 0.13, 0.03, 0, 0.12, 0.06, 0.3, mul([0.3, 0.19, 0.1], 0.85 + rnd(k + 2, x * 9 + s) * 0.35), [0.85, 0, 0, 'kayu'], 0.01); }); } }
}
function atas(b, { col = KUNING, trim = GELAP, seed = 1 }) { // origin = slewing centre on the ring
  lempeng(b, [[-1.05, -0.66], [0.75, -0.66], [0.82, -0.5], [0.82, 0.84], [0.72, 0.9], [-1.05, 0.9]], 0, 0.13, GELAP, CAT, 0.02);
  const cw = [[-0.95, -0.72], ...busur(-0.92, -0.35, 0.42, Math.PI * 1.45, Math.PI, 6), ...busur(-0.92, 0.35, 0.42, Math.PI, Math.PI * 0.55, 6), [-0.95, 0.78], [-0.72, 0.78], [-0.72, -0.72]]; // stacked counterweight slabs
  for (let i = 0; i < 3; i++) lempeng(b, cw, 0.03 + i * 0.2, 0.22 + i * 0.2, mul(col, 1 - i * 0.05), CAT, 0.025);
  hadap(b, [-1.345, 0.33, 0], 'x-', () => belang(b, 0, 0, 0.002, 0.7, 0.13, 7));
  prisma(b, [[-0.72, 0.13], [0.0, 0.13], [0.0, 0.62], [-0.08, 0.7], [-0.72, 0.7]], -0.4, 0.5, col, CAT, 0.03); // engine house
  hadap(b, [-0.36, 0.42, -0.65], 'z-', () => { kisi(b, 0, 0, 0, 0.5, 0.34, 7); }); hadap(b, [-0.36, 0.42, -0.15], 'z+', () => b.addBox(0, 0, 0.001, 0.5, 0.36, 0.004, mul(col, 0.3), CAT));
  b.addLathe(-0.55, -0.5, [[0.06, 0.69, GELAP], [0.06, 0.9, GELAP], [0.04, 0.91, BAJA], [0.04, 1.08, BAJA]], 14, BESI);
  for (const [x, y, r] of [[-0.42, 0.36, 0.15], [0.06, 0.33, 0.13]]) { // two winches with wound rope
    putar(b, x, y, 0.1, [[0, -0.2], [r + 0.07, -0.2], [r + 0.07, -0.175], [r, -0.175], ...Array.from({ length: 13 }, (_, i) => [r + (i % 2 ? 0.013 : 0), -0.165 + i * 0.0275, i % 2 ? mul(BAJA, 0.8) : mul(BAJA, 0.4)]), [r, 0.175], [r + 0.07, 0.175], [r + 0.07, 0.2], [0, 0.2]], mul(GELAP, 1.6), BESI, 24); for (const s of [-1, 1]) prisma(b, [[x - 0.17, 0.12], [x + 0.17, 0.12], [x + 0.06, y + 0.07], [x - 0.06, y + 0.07]], 0.1 + s * 0.23, 0.035, mul(col, 0.85), CAT); }
  for (const s of [-1, 1]) { // jib foot brackets, A-mast with ladder rungs
    prisma(b, [[0.24, 0.12], [0.78, 0.12], ...busur(JP[0], JP[1], 0.1, -0.2, Math.PI * 1.1, 7)], s * 0.27, 0.05, mul(col, 0.9), CAT, 0.01);
    rel(b, [[0.28, 0.2, s * 0.34], [AT[0], AT[1], s * 0.16]], 0.04, col); rel(b, [[-0.7, 0.2, s * 0.34], [AT[0], AT[1], s * 0.16]], 0.034, col);
    const t = (k) => [lerp(0.28, AT[0], k), lerp(0.2, AT[1], k), lerp(0.34, 0.16, k)], u = (k) => [lerp(-0.7, AT[0], k), lerp(0.2, AT[1], k), lerp(0.34, 0.16, k)];
    for (const [p, q] of [[0.3, 0.45], [0.45, 0.6], [0.6, 0.75]]) { const a = t(p), c = u(q); rel(b, [[a[0], a[1], s * a[2]], [c[0], c[1], s * c[2]]], 0.018, mul(col, 0.9)); }
  }
  for (const k of [0.35, 0.6, 0.85]) rel(b, [[lerp(0.28, AT[0], k), lerp(0.2, AT[1], k), -lerp(0.34, 0.16, k)], [lerp(0.28, AT[0], k), lerp(0.2, AT[1], k), lerp(0.34, 0.16, k)]], 0.018, mul(col, 0.9));
  pin(b, ...AT, 0, 0.045, 0.44, BAJA); for (const z of [-0.07, 0.07]) putar(b, ...AT, z, [[0, -0.02], [0.13, -0.025], [0.11, 0], [0.13, 0.025], [0, 0.02]], mul(BAJA, 0.8), BESI, 20); pin(b, ...JP, 0, 0.045, 0.64, KROM, KROM_M);
  for (const z of [0.03, 0.08, 0.13, 0.18]) rel(b, [[-0.42 - 0.12, 0.44, z], [AT[0] - 0.1, AT[1], (z - 0.1) * 0.8]], 0.008, TALI); // luffing ropes, winch to mast
  b.at([-0.1, 0.13, 0.62], {}, () => kabinOperator(b, { L: 0.8, w: 0.56, h: 1.12, col, trim, seed }));
  rel(b, [[-0.98, 0.62, -0.62], [-0.98, 0.95, -0.62], [-0.1, 0.95, -0.62], [-0.06, 0.68, -0.62]], 0.015);
  hadap(b, [0, 0, 0.9], 'z+', () => { b.addBevelBox(-0.45, 0.3, -0.06, 0.5, 0.32, 0.14, mul(col, 0.94), CAT, 0.02); b.addBevelBox(-0.45, 0.33, 0.015, 0.12, 0.03, 0.02, GELAP, CAT, 0.006); noda(b, -0.6, 0.2, 0.012, 0.07, seed); });
}
function jib(b, { col = KUNING }) { // origin = foot pin, runs to +x; four tubes, real diagonals on all four sides
  const N = 15, X = (i) => (i / N) * (LJ - 0.12) + 0.06, H = (x) => 0.055 + 0.165 * Math.min(1, x / 1.2, (LJ - x + 0.12) / 1.5), Zw = (x) => 0.075 + 0.145 * Math.min(1, (LJ - x + 0.1) / 1.6), V = (i, a, c) => { const x = X(i); return [x, a * H(x), c * Zw(x)]; };
  const T = (p, q, r, c = col) => b.addTube([p, q], r, c, CAT, r > 0.02 ? 7 : 5);
  for (const a of [-1, 1]) for (const c of [-1, 1]) for (const s of [[0, 3], [3, 11], [11, N]]) T(V(s[0], a, c), V(s[1], a, c), 0.026);
  for (let i = 0; i <= N; i++) { const p = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; for (let k = 0; k < 4; k++) { const q = p[(k + 1) % 4]; if (i % 5 === 0 || k % 2) T(V(i, ...p[k]), V(i, ...q), 0.013, mul(col, 0.92)); if (i < N) { const f = (i + k) % 2; T(V(i, ...(f ? p[k] : q)), V(i + 1, ...(f ? q : p[k])), 0.012, mul(col, 0.92)); } } }
  for (const i of [5, 10]) for (const a of [-1, 1]) for (const c of [-1, 1]) { const p = V(i, a, c); silX(b, ...p, 0.04, 0.07, GELAP, BESI, 10); } // section joints
  for (const s of [-1, 1]) { prisma(b, [...busur(0, 0, 0.08, Math.PI * 0.5, Math.PI * 1.5, 7), [0.3, -0.1], [0.3, 0.1]], s * 0.2, 0.04, mul(col, 0.9), CAT, 0.008); prisma(b, [[LJ - 0.3, -0.07], [LJ + 0.02, -0.09], ...busur(LJ, 0, 0.09, -0.6, Math.PI * 0.6, 6), [LJ - 0.3, 0.1]], s * 0.085, 0.03, mul(col, 0.9), CAT, 0.006); }
  pin(b, LJ, 0, 0, 0.035, 0.26, KROM, KROM_M); putar(b, LJ, 0, 0, [[0.03, -0.03], [SR + 0.02, -0.032], [SR - 0.012, -0.008], [SR - 0.012, 0.008], [SR + 0.02, 0.032], [0.03, 0.03]], mul(BAJA, 0.8), BESI, 24);
  rel(b, [[0.1, -0.02, 0.06], [1.2, 0.25, 0.05], [LJ - 1.2, 0.25, 0.02], [LJ - 0.02, SR, 0]], 0.009, TALI); // hoist rope on top of the jib
  for (const x of [1.25, 3.1, LJ - 1.25]) putar(b, x, 0.255, 0.035, [[0, -0.03], [0.045, -0.03], [0.03, 0], [0.045, 0.03], [0, 0.03]], GELAP, BESI, 12);
  b.at([LJ - 0.1, 0.1, 0.13], { rz: 0 }, () => { b.addBevelBox(0, 0.0, 0, 0.06, 0.08, 0.06, GELAP, CAT, 0.01); b.addSphere(0.05, 0.02, 0, 0.032, 0.032, 0.032, [0.8, 0.05, 0.03], [0.3, 0, 0.8], 10, 7); });
}
function blok(b, { col = KUNING }) { // origin = sheave centre
  for (const s of [-1, 1]) { prisma(b, [...busur(0, 0, 0.17, 0, Math.PI, 12), [-0.13, -0.2], [-0.05, -0.28], [0.05, -0.28], [0.13, -0.2]], s * 0.055, 0.03, col, CAT, 0.008); hadap(b, [0, -0.02, s * 0.071], s > 0 ? 'z+' : 'z-', () => { belang(b, 0, -0.11, 0.001, 0.2, 0.09, 4, col, GELAP); putar(b, 0, 0.02, 0, [[0.05, 0], [0.045, 0.02], [0, 0.022]], BAJA, BESI, 12); for (const x of [-0.1, 0.1]) baut(b, x, 0.09, 0.005); }); }
  putar(b, 0, 0, 0, [[0.03, -0.03], [SR + 0.02, -0.032], [SR - 0.012, -0.008], [SR - 0.012, 0.008], [SR + 0.02, 0.032], [0.03, 0.03]], mul(BAJA, 0.8), BESI, 24);
  b.addLathe(0, 0, [[0.03, -0.4, BAJA], [0.05, -0.39, BAJA], [0.055, -0.3, BAJA], [0.075, -0.29, GELAP], [0.075, -0.25, GELAP], [0, -0.24, GELAP]], 18, BESI); // swivel
  const a = busur(0.0, -0.52, 0.075, Math.PI * 0.62, Math.PI * 2.16, 14); b.addTube([[0, -0.36, 0], [0, -0.41, 0], ...a.map(([x, y]) => [x, y, 0])], [0.03, 0.028, 0.026, ...a.slice(1).map((_, i) => 0.03 + 0.012 * Math.sin((i / 13) * Math.PI) - (i > 10 ? 0.008 * (i - 10) : 0))], [0.42, 0.12, 0.04], [0.4, 0.3, 0], 10);
  rel(b, [[0.0, -0.42, 0], [0.045, -0.45, 0], [0.07, -0.5, 0]], 0.009, KROM); // safety latch
}
const parts = {
  crane_dasar: pembawa, crane_atas: atas, crane_jib: jib, crane_blok: blok,
  crane_roda_d: (b, { seed = 1 }) => gandar(b, { r: R, seed }), crane_roda_b: (b, { seed = 1 }) => gandar(b, { r: R, w: 0.25, z: 0.85, ganda: true, seed: seed + 4 }),
  crane_tali: (b) => b.addTube([[0, 0, 0], [1, 0, 0]], 0.011, TALI, TM, 6), // one metre of rope, stretched to length
  crane_kaca: (b) => kacaOperator(b, { L: 0.8, w: 0.56, h: 1.12 }),
};
const tali = (chain, p, q) => { const d = q.map((v, i) => v - p[i]), l = Math.hypot(...d); return ['crane_tali', [...chain, [p, { ry: Math.atan2(-d[2], d[0]), rz: Math.asin(d[1] / l), s: [l, 1, 1] }]]]; };
function susun({ swing = 0, hook = 0.5, jib: lift = 0.6, ayun = 0, roll = 0, sling = null } = {}) {
  const a = sudutJib(lift), U = [[[TB[0], TB[1], 0], { ry: swing }]], P = [...U, [[...JP, 0], { rz: a }]], tip = [JP[0] + Math.cos(a) * LJ, JP[1] + Math.sin(a) * LJ], top = 0.55, bawah = TB[1] + tip[1] + KAIT - 0.12, D = lerp(top, bawah, hook);
  const G = [...U, [[...tip, 0], { rz: ayun }]], K = [...G, [[0, -D, 0]]], kait = [...K, [[0, KAIT, 0]]];
  const out = [
    ['crane_dasar', []], ['crane_roda_d', [[[1.62, R, 0], { rz: -roll }]]], ...[-1.05, -1.9].map((x) => ['crane_roda_b', [[[x, R, 0], { rz: -roll }]]]), ['crane_atas', U], ['crane_jib', P], ['crane_blok', K],
    ...[-SR, SR].map((x) => tali(G, [x, 0, 0], [x, -D, 0])), ...[-0.07, 0.07].map((z) => tali(U, [AT[0], AT[1] + 0.11, z], [tip[0] - Math.cos(a) * 0.12 - Math.sin(a) * 0.09, tip[1] - Math.sin(a) * 0.12 + Math.cos(a) * 0.09, z * 1.2])),
    ['crane_kaca', [...U, [[-0.1, 0.13, 0.62]]], { glow: 0.16 }],
  ];
  if (sling) { const [w, d, h] = sling; for (const x of [-1, 1]) for (const z of [-1, 1]) out.push(tali(kait, [0, 0.03, 0], [(x * w) / 2, -h, (z * d) / 2])); }
  out.kait = kait;
  return out;
}
export const CRANE = mesin(parts, susun, { jib: 0.72, hook: 0.45 }, (base, pose) => titik(matriks(base, susun(pose).kait)));
