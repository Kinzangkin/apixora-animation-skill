// Inside Gorgara: glowing skeleton, up to three hearts, a reactor. Posed by the same joints as the skin (rangka() in gorgara_kit.js).
import { mul } from './parts.js';
import { BETIS, EKOR_N, HASTA, LEHER_N, LENGAN, PAHA, clamp, ekorL, ekorR, kulit, ruas, selongsong, sm, tabel } from './gorgara_bentuk.js';

const TULANG = [0.66, 0.88, 0.92], T_M = [0.6, 0, 0.19, 'polos'], MERAH = [1.0, 0.07, 0.10], BIRU = [0.25, 0.75, 1], PI = Math.PI, VENA = [1, 0.10, 0.12];
/** Long bone along +z: slim shaft, double knob at both ends. */
const tulang = (L, r) => (b) => { b.addTube([[0, 0, 0], [0, 0.03, L * 0.25], [0, 0.03, L * 0.75], [0, 0, L]], [r * 1.25, r * 0.78, r * 0.72, r * 1.15], TULANG, T_M, 14); for (const z of [0, L]) for (const s of [-1, 1]) b.addSphere(s * r * 0.75, 0, z, r * 1.05, r * 1.15, r * 1.0, TULANG, T_M, 16, 10); };
const ruasTulang = (r) => (b) => { b.at([0, 0, 0], { rx: PI / 2 }, () => b.addLathe(0, 0, [[0, -0.15, TULANG], [r, -0.15, TULANG], [r * 0.78, 0, TULANG], [r, 0.15, TULANG], [0, 0.15, TULANG]], 20, T_M)); b.addTube([[0, r * 0.7, 0], [0, r * 2.2, -0.05]], [r * 0.32, r * 0.12], TULANG, T_M, 8); for (const s of [-1, 1]) b.addTube([[s * r * 0.7, 0, 0], [s * r * 1.9, r * 0.2, 0]], [r * 0.28, r * 0.10], TULANG, T_M, 8); };
const jari = (n, l, w) => (b) => { for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * 0.30, x = (i - (n - 1) / 2) * w; let p = [x, 0, 0.12]; for (let k = 0; k < 3; k++) { const L = l * (1 - k * 0.22), o = [p[0] + Math.sin(a) * L, p[1] - 0.05 * k, p[2] + Math.cos(a) * L]; b.addTube([p, p.map((v, j) => (v + o[j]) / 2), o], [0.075, 0.045, 0.07], TULANG, T_M, 8); p = o; } b.addTube([p, [p[0] + Math.sin(a) * 0.2, p[1] - 0.12, p[2] + Math.cos(a) * 0.2]], [0.06, 0.008], mul(TULANG, 0.8), T_M, 7); } b.addSphere(0, 0, 0.02, 0.22, 0.14, 0.18, TULANG, T_M, 14, 8); };

export const ISI_MESHES = {
  gi_dada: (b) => { // spine, ribs, breastbone, pelvis: torso space (+y up, belly +z)
    for (let i = 0; i < 13; i++) b.at([0, -0.35 + i * 0.30, -0.55 - 0.12 * Math.sin((i / 12) * PI)], { rx: -PI / 2 }, () => ruasTulang(0.19)(b));
    for (let i = 0; i < 8; i++) { const y = 1.15 + i * 0.27, w = tabel([[0, 1.24], [3, 1.32], [6, 1.10], [7, 0.86]], i), f = i < 2 ? 0.62 : 1; for (const s of [-1, 1]) { const P = Array.from({ length: 14 }, (_, k) => { const a = (k / 13) * PI * 0.93 * f; return [s * Math.sin(a) * w, y - 0.42 * Math.sin(a * 0.75), -0.55 + (1 - Math.cos(a)) * 0.78]; }); b.addTube(P, P.map((_, k) => 0.082 - 0.03 * (k / 13)), TULANG, T_M, 10); } }
    b.addTube([[0, 1.45, 1.02], [0, 2.2, 1.04], [0, 2.85, 0.92]], [0.07, 0.12, 0.10], TULANG, T_M, 12);
    for (const s of [-1, 1]) { b.addTube([[s * 0.16, 0.35, -0.55], [s * 0.72, 0.42, -0.35], [s * 1.02, 0.05, 0.05], [s * 0.52, -0.34, 0.45], [s * 0.05, -0.40, 0.52]], [0.14, 0.22, 0.22, 0.13, 0.09], TULANG, T_M, 14); b.addTube([[s * 0.2, 3.0, -0.50], [s * 0.85, 2.95, -0.45], [s * 1.36, 2.72, 0.15]], [0.10, 0.17, 0.13], TULANG, T_M, 12); b.addTube([[s * 0.08, 2.85, 0.90], [s * 0.7, 3.0, 0.75], [s * 1.36, 2.72, 0.28]], [0.07, 0.06, 0.07], TULANG, T_M, 10); }
  },
  gi_tengkorak: (b) => {
    const W = [[-0.6, 0], [-0.4, 0.46], [0.1, 0.70], [0.7, 0.72], [1.2, 0.50], [2.0, 0.44], [2.6, 0.32], [2.85, 0]], H = [[-0.6, 0], [-0.4, 0.45], [0.1, 0.74], [0.7, 0.76], [1.3, 0.48], [2.1, 0.36], [2.65, 0.22], [2.85, 0]];
    kulit(b, 40, 36, (a, u) => { const z = -0.6 + 3.45 * (1 - Math.cos(PI * u)) / 2, c = -Math.cos(a); return { p: [Math.sin(a) * tabel(W, z), c > 0 ? 0.10 + c * tabel(H, z) : 0.10 + c * 0.16 * sm(-0.6, 0, z) * sm(2.85, 2.4, z), z], col: TULANG }; }, T_M);
    for (const s of [-1, 1]) { b.addSphere(s * 0.58, 0.56, 0.86, 0.27, 0.27, 0.27, [0.02, 0.07, 0.10], [0.9, 0, 0], 20, 14); b.at([s * 0.60, 0.56, 0.88], { ry: PI / 2 + s * 0.35 }, () => b.at([0, 0, 0], { rx: PI / 2 }, () => b.addLathe(0, 0, [[0.29, -0.05, TULANG], [0.36, 0.02, TULANG], [0.29, 0.07, TULANG]], 24, T_M))); b.addSphere(s * 0.17, 0.42, 2.42, 0.07, 0.07, 0.11, [0.02, 0.07, 0.10], [0.9, 0, 0], 12, 8);
      for (let i = 0; i < 6; i++) { const z = 1.0 + i * 0.29, x = tabel(W, z) * 0.93; b.addTube([[s * x, 0.02, z], [s * x, -0.20, z - 0.02]], [0.055, 0.010], TULANG, T_M, 7); } }
  },
  gi_rahang: (b) => { for (const s of [-1, 1]) { b.addTube([[s * 0.66, 0.10, -0.05], [s * 0.64, -0.22, 0.45], [s * 0.46, -0.26, 1.4], [s * 0.30, -0.22, 2.2], [0, -0.20, 2.5]], [0.11, 0.13, 0.11, 0.10, 0.09], TULANG, T_M, 12); for (let i = 0; i < 5; i++) { const z = 1.0 + i * 0.29, x = 0.53 - (z - 1) * 0.17; b.addTube([[s * x, -0.18, z], [s * x, 0.02, z]], [0.05, 0.010], TULANG, T_M, 7); } } },
  gi_paha: tulang(PAHA, 0.24), gi_betisA: tulang(BETIS * 0.5, 0.20), gi_betis: tulang(BETIS, 0.21), gi_lengan: tulang(LENGAN, 0.155), gi_hasta: tulang(HASTA, 0.13),
  gi_kaki: (b) => b.at([0, -0.30, -0.05], {}, () => { jari(4, 0.52, 0.24)(b); b.addSphere(0, -0.05, -0.4, 0.17, 0.16, 0.3, TULANG, T_M, 14, 8); }), gi_tangan: jari(4, 0.27, 0.14),
  gi_ruas: ruasTulang(0.19),
  gi_selongsong: (b) => selongsong(b, 1, 0.34, 0.32, { n: 6 }),
  gi_jantung: (b) => { // a plump heart, about 1 unit high, with two stubs
    b.at([0, 0, 0], { rx: -PI / 2 }, () => kulit(b, 40, 32, (a, u) => { const y = -0.5 + (1 - Math.cos(PI * u)) / 2, r = tabel([[-0.5, 0], [-0.3, 0.20], [0, 0.40], [0.25, 0.46], [0.42, 0.34], [0.5, 0]], y), notch = 0.16 * sm(0.15, 0.5, y) * Math.exp(-((Math.sin(a) * r) ** 2) / 0.012); return { p: [Math.sin(a) * r * 1.12, -Math.cos(a) * r * 0.80, y - notch], col: mul(MERAH, 0.75 + 0.35 * u) }; }, [0.28, 0, 0.22, 'polos']));
    b.addTube([[-0.12, 0.35, 0], [-0.16, 0.58, 0.02], [-0.05, 0.72, 0]], [0.10, 0.09, 0.08], [0.85, 0.16, 0.16], [0.3, 0, 0.35], 12); b.addTube([[0.14, 0.35, 0], [0.20, 0.60, -0.02]], [0.09, 0.075], [0.30, 0.25, 0.85], [0.3, 0, 0.35], 12);
  },
  gi_vena: (b) => { b.addTube([[0.30, 2.55, 0.45], [0.22, 3.0, 0.25], [0.08, 3.45, 0.12]], [0.07, 0.06, 0.05], VENA, [0.4, 0, 0.6], 10); for (const s of [-1, 1]) b.addTube([[0.1, 1.9, 0.5], [s * 0.45, 1.0, 0.35], [s * 0.85, 0.2, 0.2], [s * 1.0, -0.2, 0.1]], [0.05, 0.05, 0.045, 0.035], VENA, [0.4, 0, 0.45], 8); },
  gi_reaktor: (b) => {
    const G = [0.30, 0.55, 0, 'polos'], S = [0.42, 0.47, 0.53], Y = [0.80, 0.48, 0.05];
    b.addLathe(0, 0, [[0, -0.62, S], [0.46, -0.62, S], [0.50, -0.56, S], [0.50, -0.40, Y], [0.50, -0.32, S], [0.40, -0.30, S], [0, -0.30, S]], 32, G); b.addLathe(0, 0, [[0, 0.30, S], [0.40, 0.30, S], [0.50, 0.32, Y], [0.50, 0.40, S], [0.50, 0.56, S], [0.44, 0.62, S], [0, 0.62, S]], 32, G);
    b.addLathe(0, 0, [[0.27, -0.30, BIRU], [0.31, 0, [0.6, 0.95, 1]], [0.27, 0.30, BIRU]], 28, [0.2, 0, 0.7]);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; b.addCylinder(Math.cos(a) * 0.43, 0, Math.sin(a) * 0.43, 0.035, 0.64, 'y', S, G, 8); }
  },
  gi_hantu: (b) => ruas(b, 1, 1, 1, { segs: 20, rings: 12, col: [0.16, 0.58, 1], mat: [1, 0, 1] }),
};

export function gambarIsi({ draw, mesh, life, shadow }, base, R, t, { q, bingkai, titik, sub, pas, xform }) {
  const p = R.p, s0 = Math.hypot(base[0], base[1], base[2]), baja = clamp(p.baja), panas = clamp(p.panas), o = panas > 0.01 ? { tint: [1, 0.25, 0.06, panas * 0.7] } : {};
  const d = (k, m, opt = o) => draw(mesh[k], q(base, m), opt), hantu = (k, m, g) => { if (!shadow) draw(mesh[k], q(base, m), { glow: g }); };
  d('gi_dada', R.T); d('gi_tengkorak', R.kepala); d('gi_rahang', R.rahang);
  for (let i = 0; i <= LEHER_N; i++) { const a = R.leher[Math.min(i, LEHER_N - 1)], c = R.leher[Math.min(i + 1, LEHER_N)]; d('gi_ruas', bingkai(R.leher[i], sub(c, a), R.leherAtas(i))); }
  for (let i = 0; i < EKOR_N; i++) { const k = 1.15 * (1 - i / (EKOR_N + 1)) + 0.12, a = R.ekor[i], c = R.ekor[i + 1]; for (const u of [0.15, 0.65]) d('gi_ruas', bingkai(a.map((v, j) => v + (c[j] - v) * u), sub(c, a), [0, 1, 0], k)); }
  const muncul = (i) => { const u = clamp(baja * 4.4 - i); return u <= 0 ? 0 : 1 + 0.9 * (1 - u) ** 2; };
  R.kaki.forEach(({ s, H, K, A, pole, F }, n) => {
    const mp = bingkai(H, sub(K, H), pole), mb = bingkai(K, sub(A, K), pole), pt = clamp(p.patah);
    d('gi_paha', mp);
    if (pt > 0.05) { d('gi_betisA', q(mb, xform([0, 0, 0], { rx: -0.50 * pt, ry: s * 0.3 * pt }))); d('gi_betisA', q(mb, xform([s * -0.24 * pt, 0.20 * pt, BETIS * 0.5], { rx: 0.42 * pt }))); if (!shadow) life.halo(draw, ...titik(q(base, mb), [0, 0.1, BETIS * 0.5]), 0.75 * s0, pt * (0.8 + 0.3 * Math.sin(t * 10)), [1, 0.18, 0.08]); } else d('gi_betis', mb);
    d('gi_kaki', F);
    [[mp, 0.55], [mb, 0.48]].forEach(([m, z], i) => { const g = muncul(i * 2 + n); if (g) d('gi_selongsong', q(m, xform([0, 0.02, z], { s: [g, g, 1] })), {}); });
    hantu('gi_hantu', q(mp, xform([0, 0, 0], { s: [0.85, 0.85, PAHA] })), 0.07); hantu('gi_hantu', q(mb, xform([0, 0, 0], { s: [0.6, 0.6, BETIS] })), 0.07);
  });
  for (const { S, E, W, M, s } of R.lengan) { const up = [s * 0.5, 0.6, 0.5], a = bingkai(S, sub(E, S), up), h = bingkai(E, sub(W, E), up); d('gi_lengan', a); d('gi_hasta', h); d('gi_tangan', M); hantu('gi_hantu', q(a, xform([0, 0, 0], { s: [0.5, 0.5, LENGAN] })), 0.07); hantu('gi_hantu', q(h, xform([0, 0, 0], { s: [0.38, 0.38, HASTA] })), 0.07); }
  for (let i = 0; i < EKOR_N; i++) hantu('gi_hantu', bingkai(R.ekor[i], sub(R.ekor[i + 1], R.ekor[i]), [0, 1, 0], [ekorR(i), ekorR(i), ekorL(i)]), 0.06);
  hantu('gg_hantuBadan', R.T, 0.09); hantu('gg_hantuKepala', R.kepala, 0.08);
  // organs: the first heart sits in the chest, two more below it
  const J = clamp(p.jantung, 0, 3);
  [[0.34, 2.30, 1.12, 1.0], [-0.52, 1.95, 1.18, 0.86], [0.12, 1.32, 1.36, 0.86]].forEach(([x, y, z, k], i) => {
    const g = clamp(J - i); if (g < 0.02) return;
    const f = ((t * 1.25 + i * 0.16) % 1 + 1) % 1, beat = Math.exp(-((f - 0.12) ** 2) / 0.004) + 0.6 * Math.exp(-((f - 0.34) ** 2) / 0.005), s = k * g * (1 + 0.14 * beat) * (g < 1 ? 1 + 0.4 * Math.sin(g * Math.PI) : 1);
    d('gi_jantung', q(R.T, xform([x, y, z], { rz: i === 1 ? 0.25 : -0.18, s })), {}); if (!shadow) life.halo(draw, ...titik(q(base, R.T), [x, y, z + 0.3]), 0.95 * k * s0, (0.18 + 0.4 * beat) * g, [1, 0.12, 0.12]);
  });
  if (J > 0.02) d('gi_vena', R.T, { tint: [0.10, 0.03, 0.05, 0.75 * (1 - clamp(J / 3))] });
  const r = clamp(p.reaktor);
  if (r > 0.01) { d('gi_reaktor', q(R.T, xform([0, 0.45, 0.62], { ry: t * 0.6, s: 0.98 * r * (1 + 0.35 * Math.sin(r * Math.PI)) })), {}); if (!shadow) life.halo(draw, ...titik(q(base, R.T), [0, 0.45, 0.9]), 1.1 * s0, r * (0.22 + 0.15 * Math.sin(t * 8) + 0.3 * clamp(p.perut)), BIRU); }
}
