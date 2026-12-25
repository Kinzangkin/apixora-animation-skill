// T-Rex hatchling: fluffy, clumsy, adorable. 1 unit = 1 metre: 1.0 long nose to tail, 0.66 tall standing (a chicken is 0.42). Feet at y = 0, facing +z.
// CONTRACT (keep names and meaning; worlds rely on it)
//   drawBayi({ draw, mesh, life, shadow }, base, pose, t)
//   titikBayi(base, pose, t, 'hidung' (snout tip) | 'mulut' | 'mata' | 'kepala' | 'punggung' | 'perut' | 'ekor') -> world [x, y, z]
// Shapes: trex_bayi_bentuk.js. Poses blend; ringkuk fits an egg 0.56 tall and 0.40 wide standing on the same y = 0.
import { mat4 } from '../../engine/math.js';
import { xform } from './life.js';
import { clamp, sm } from './gorgara_bentuk.js';
import { BENTUK_BAYI, BETIS, EKOR_L, EKOR_N, LEHER_L, LEHER_N, MATA, PAHA, RAHANG, UJUNG, ekorR } from './trex_bayi_bentuk.js';

export const POSE_BAYI = {
  langkah: 0,   // walk cycle, counts steps; wobbly
  toleh: 0,     // head yaw, radians (+ = its left)
  miring: 0,    // -1..1 curious head tilt
  tunduk: 0,    // -1 looks up .. 1 pecks the ground
  mulut: 0,     // 0..1 open
  kunyah: 0,    // 0..1 chews: jaw grinds, head nods, cheeks full
  mata: 1,      // 0 closed .. 1 open
  lirik: 0,     // -1 up .. 1 down
  jijik: 0,     // 0..1 disgusted face, tongue out, shakes head
  senang: 0,    // 0..1 bouncing, tail wag, eyes smile
  duduk: 0,     // 0..1 sits
  ringkuk: 0,   // 0..1 curled up (28% smaller, 7 cm up) to fit inside the egg; unfold it while it climbs out
  selip: 0,     // 0..1 crouches flat, head stretched low and forward to hide under a wing
  getar: 0,
};
export const JARAK_BAYI = 0.42; // body travel per 1 of langkah
export const BAYI_MESHES = BENTUK_BAYI;

const KEPALA = 1.16; // oversized baby head
const q = mat4.multiply, lerp = (a, b, k) => a + (b - a) * k, mix3 = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), sub = (a, b) => a.map((v, i) => v - b[i]), fr = (x) => x - Math.floor(x);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
const titik = (m, [x, y, z]) => [0, 1, 2].map((r) => m[r] * x + m[4 + r] * y + m[8 + r] * z + m[12 + r]), arah = (m, [x, y, z]) => [0, 1, 2].map((r) => m[r] * x + m[4 + r] * y + m[8 + r] * z);
function bingkai(o, z, up, s = 1) { const Z = unit(z), X = unit(cross(up, Z)), Y = cross(Z, X), S = Array.isArray(s) ? s : [s, s, s], m = new Float32Array(16); for (let r = 0; r < 3; r++) { m[r] = X[r] * S[0]; m[4 + r] = Y[r] * S[1]; m[8 + r] = Z[r] * S[2]; m[12 + r] = o[r]; } m[15] = 1; return m; }
/** Knee between hip a and ankle c, bent towards `pole`; also the reachable ankle. */
function tekuk(a, c, l1, l2, pole) { let d = sub(c, a), D = Math.hypot(...d); const M = (l1 + l2) * 0.995; if (D > M) { c = add(a, d, M / D); d = sub(c, a); D = M; } const u = unit(d), k = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - k * k)), P = unit(add(pole, u, -dot(pole, u))); return [add(add(a, u, k), P, h), c]; }

/** Every joint of the pose in the animal's own space. */
function rangka(pose, t) {
  const p = { ...POSE_BAYI, ...pose }, r = sm(0, 1, p.ringkuk), se = sm(0, 1, p.selip) * (1 - r), du = sm(0, 1, p.duduk) * (1 - r) * (1 - se), ji = clamp(p.jijik), sn = clamp(p.senang) * (1 - r) * (1 - se);
  const tu = clamp(p.tunduk) * (1 - r) * (1 - se), ta = clamp(-p.tunduk) * (1 - r) * (1 - se), jalan = sm(0, 0.25, p.langkah) * (1 - r) * (1 - du), F = p.langkah, ay = Math.sin(F * Math.PI * 2), W = (a, d, s, k) => a + (d - a) * du + (s - a) * se + (k - a) * r; // stand, sit, slip, curl
  const g = 0.007 * p.getar, G = [Math.sin(t * 53) * g, Math.abs(Math.sin(t * 61)) * g * 0.5, Math.sin(t * 47 + 1) * g], napas = Math.sin(t * 2.6) * 0.5 + 0.5;
  const lompat = Math.abs(Math.sin(t * 8.5)) * 0.055 * sn * (1 - du * 0.75), S = 1 - 0.29 * r;
  const hip = [G[0] - ay * 0.020 * jalan, W(0.262, 0.138, 0.140, 0.195) - 0.012 * tu * (1 - du) + Math.abs(Math.cos(F * Math.PI * 2)) * 0.016 * jalan + lompat + G[1], W(-0.03, -0.03, -0.05, -0.050) + G[2]];
  const T = xform(hip, { rx: W(-0.42, -0.86, -0.06, -0.92) + tu * lerp(0.56, 0.62, du) - 0.14 * ta - 0.08 * ji, ry: ay * 0.11 * jalan, rz: -ay * 0.17 * jalan * (1 - se * 0.6) + 0.06 * sn * Math.sin(t * 8.5) });
  const R = { p, T, S, napas, kaki: [], lengan: [], ekor: [], r, se, du, sn, ji };
  for (const s of [-1, 1]) {
    const f = fr(F + (s > 0 ? 0 : 0.5)), st = 0.6, z = f < st ? 0.5 - f / st : (f - st) / (1 - st) - 0.5, up = f < st ? 0 : Math.sin(((f - st) / (1 - st)) * Math.PI), jk = jalan * (1 - se * 0.4);
    const H = titik(T, [s * 0.066, -0.022, 0.0]), kaki = titik(T, [s * 0.06, 0, 0]), A = [s * W(0.080, 0.128, 0.140, 0.070) + G[0] * 0.3, W(0.070, 0.074, 0.070, 0.112) + up * 0.062 * jk + lompat * 0.9, W(-0.022, 0.118, -0.018, 0.046) + z * JARAK_BAYI * st * jk];
    const [K, C] = tekuk(H, A, PAHA, BETIS, [s * W(0.25, 0.9, 1.1, 0.35), W(0.1, 0.75, 0.75, 0.6), 1]);
    R.kaki.push({ H, K, C, F: xform(C, { ry: s * W(0.22, 0.42, 0.45, 0.02), rx: W(0, -0.95, 0, 0.30) + up * jk * (f > 0.82 ? -0.35 : 0.55) + lompat * 6 }) });
    const kepak = sn * Math.sin(t * 17 + s) * 0.55, sw = -ay * s * 0.35 * jalan;
    R.lengan.push(q(T, xform([s * 0.083, -0.030, 0.128], { ry: s * (0.30 + 0.5 * sn + 0.5 * ji - 0.45 * r), rx: 0.42 + Math.sin(t * 2.6 + s) * 0.06 + sw + kepak - 0.9 * sn - 0.7 * ji - 0.35 * du + 0.4 * r, s: [s, 1, 1] })));
  }
  // neck and head: the head aims for itself, whatever the body does
  const N = titik(T, [0, 0.022, 0.148]), gel = ji * Math.sin(t * 15) * 0.30, yaw = (p.toleh + gel) * (1 - 0.6 * r) - ay * 0.10 * jalan, mi = clamp(p.miring, -1, 1);
  let hp = [N[0] + Math.sin(yaw) * 0.030 - mi * 0.022, N[1] + W(0.108, 0.112, -0.030, 0.092) - 0.012 * ji + 0.012 * ta, N[2] + W(0.036, 0.052, 0.140, 0.010) - 0.030 * ta - 0.026 * ji - 0.012 * jalan * Math.abs(ay)];
  hp = mix3(hp, [Math.sin(yaw) * 0.10, 0.2285, lerp(0.262, 0.270, du)], tu); if (se) hp[1] = lerp(hp[1], 0.124 + 0.004 * napas, se);
  const ky = clamp(p.kunyah) * (1 - r), kt = t * 17;
  const pitch = 0.10 * ky * Math.sin(kt + 0.9) + lerp(W(0.05, 0.02, -0.03, 1.05) - 0.62 * ta - 0.16 * ji - 0.10 * clamp(p.mulut) * (1 - r) + Math.sin(t * 2.6 - 0.6) * 0.014, 1.16, tu);
  R.kepala = xform(hp, { ry: yaw, rx: pitch, rz: -0.52 * mi * (1 - r) + ay * 0.13 * jalan + 0.10 * gel + 0.05 * sn * Math.sin(t * 8.5 + 1), s: KEPALA });
  R.buka = clamp(Math.max(p.mulut, ji * 0.72, sn * (0.34 + 0.12 * Math.sin(t * 8.5)))); R.buka = lerp(R.buka, 0.08 + 0.55 * (0.5 + 0.5 * Math.sin(kt)), ky); R.rahang = q(R.kepala, xform(add(RAHANG, [0.007 * ky * Math.sin(kt * 0.5), 0, 0]), { rx: 0.01 + 0.62 * R.buka, rz: 0.10 * ky * Math.sin(kt * 0.5) }));
  const h0 = titik(R.kepala, [0, 0.020, -0.045]), D = Math.hypot(...sub(h0, N)), c1 = add(N, unit(arah(T, [0, 0.35, 1])), D * 0.36), c2 = add(h0, unit(arah(R.kepala, [0, -0.75, -0.9])), D * 0.34), bz = (u) => { const v = 1 - u; return [0, 1, 2].map((i) => v * v * v * N[i] + 3 * v * v * u * c1[i] + 3 * v * u * u * c2[i] + u * u * u * h0[i]); };
  R.leher = Array.from({ length: LEHER_N + 1 }, (_, i) => bz(i / LEHER_N));
  // tail: short and thick, held out behind; wraps round the feet when curled
  let P = titik(T, [0, -0.004, -0.088]), a0 = Math.PI + ay * 0.12 * jalan; const el0 = W(-0.10, -0.55, -0.20, -0.62) + 0.30 * tu; R.ekor.push(P);
  for (let i = 0; i < EKOR_N; i++) {
    const u = (i + 1) / EKOR_N, wag = sn * Math.sin(t * 15 - i * 0.7) * 0.30, idle = Math.sin(t * 1.9 - i * 0.5) * 0.05 * (1 - r); a0 += lerp(wag + idle - ay * 0.10 * jalan + 0.10 * du + 0.03 * se, i ? 0.58 : 1.35, r);
    const el = el0 + (W(0.10, 0.62, 0.30, 0.35) + 0.25 * sn) * u + 0.10 * Math.sin(u * 3), L = EKOR_L * (1 - 0.16 * r), y = Math.max(ekorR(i + 1) * 0.95 + 0.006, P[1] + Math.sin(el) * L), dy = clamp(y - P[1], -L * 0.95, L * 0.95), h = Math.sqrt(L * L - dy * dy);
    P = [P[0] + Math.sin(a0) * h, P[1] + dy, P[2] + Math.cos(a0) * h]; R.ekor.push(P);
  }
  R.muat = xform([0, 0.072 * r, 0.006 * r], { s: S }); // curled up small enough for the shell
  return R;
}

export function drawBayi({ draw, mesh, shadow }, base, pose = {}, t = 0) {
  const R = rangka(pose, t), p = R.p, B = q(base, R.muat), d = (k, m) => draw(mesh[k], q(B, m)), nf = 1 + R.napas * 0.016;
  d('tb_badan', q(R.T, xform([0, 0, 0], { s: [nf, nf, 1] })));
  for (let i = 0; i < LEHER_N; i++) { const v = sub(R.leher[i + 1], R.leher[i]); d(`tb_leher${i}`, bingkai(R.leher[i], v, mix3(arah(R.T, [0, 1, -0.3]), arah(R.kepala, [0, 1, 0]), i / LEHER_N), [1, 1, Math.max(0.5, Math.hypot(...v) / LEHER_L)])); }
  for (let i = 0; i < EKOR_N; i++) d(`tb_ekor${i}`, bingkai(R.ekor[i], sub(R.ekor[i + 1], R.ekor[i]), [0, 1, 0]));
  for (const { H, K, C, F } of R.kaki) { d('tb_paha', bingkai(H, sub(K, H), arah(R.T, [0, 1, 0.3]))); d('tb_betis', bingkai(K, sub(C, K), [0, 0.2, 1])); d('tb_kaki', F); }
  for (const m of R.lengan) d('tb_lengan', m);
  d('tb_kepala', R.kepala); d('tb_rahang', R.rahang);
  const kedip = Math.max(0, 1 - Math.abs(fr((t + 0.9) / 3.3) * 3.3 - 0.12) / 0.10), buka = clamp(p.mata) * (1 - kedip) * (1 - 0.30 * R.ji), ny = R.sn, ji = R.ji;
  for (const s of [-1, 1]) {
    const sq = ji * (s > 0 ? 1 : 0.55), E = q(R.kepala, bingkai([s * MATA.p[0], MATA.p[1], MATA.p[2]], [s * MATA.d[0], MATA.d[1], MATA.d[2]], [0, 1, 0], MATA.r));
    d('tb_mata', q(E, xform([0, 0, 0], { rx: 0.42 * p.lirik, ry: -s * 0.22 }))); if (buka > 0.25) d('tb_kilau', E);
    d('tb_kelopakA', q(E, xform([0, 0, 0], { rx: lerp(0.52, -0.80 + 0.42 * sq - 0.25 * ny + 0.12 * Math.max(0, p.lirik), buka), rz: s * 0.20 * ji }))); d('tb_kelopakB', q(E, xform([0, 0, 0], { rx: lerp(-0.22, 0.92 - 0.55 * sq - 0.74 * ny, buka) })));
    const an = ji, y = 0.104 + 0.010 * ny - 0.008 * an + 0.008 * Math.abs(p.miring) * (s * p.miring > 0 ? 1.4 : 0) + 0.007 * (1 - buka) * -1; d('tb_alis', q(R.kepala, xform([s * 0.050, y - 0.012 * an, 0.108], { ry: s * 2.55, rx: 0.42 - 0.62 * an * (s > 0 ? 1 : 0.4) })));
  }
  const lid = Math.max(ji, 0); d('tb_lidah', q(R.rahang, xform([0, -0.006 + 0.004 * lid, 0.062 + 0.072 * lid], { rx: lid * (0.10 + 0.10 * Math.sin(t * 15)), s: [1, lerp(0.35, 1, lid), 1 + 0.35 * lid] })));
  if (ji > 0.05 && !shadow) { const M = titik(R.rahang, [0, 0.01, 0.17]), f = arah(R.kepala, [0, 0, 1]); for (let i = 0; i < 6; i++) { const u = fr(t * 0.85 + i / 6), a = i * 2.4, T = u * 0.62, y = Math.max(0.008, M[1] - 0.10 * T - 3.2 * T * T); const v = 0.10 + 0.05 * (i % 3), k = Math.min(T, 0.36); d('tb_jagung', xform([M[0] + Math.sin(a) * 0.05 * (0.3 + k * 2) + f[0] * v * k * 2, y, M[2] + f[2] * v * k * 2.2], { rx: a + (y > 0.009 ? t * 9 : 0), ry: a, s: Math.min(1, ji * 2) * Math.min(1, (1 - u) * 8) })); } }
}

export function titikBayi(base, pose = {}, t = 0, nama = 'kepala') {
  const R = rangka(pose, t), I = mat4.identity(), m = { hidung: [R.kepala, UJUNG], mulut: [R.rahang, [0, 0.010, 0.175]], mata: [R.kepala, [MATA.p[0] + 0.036, MATA.p[1] + 0.004, MATA.p[2] + 0.030]], kepala: [R.kepala, [0, 0.035, 0.03]], punggung: [R.T, [0, 0.085, 0.03]], perut: [R.T, [0, -0.118, 0.04]], ekor: [I, R.ekor[EKOR_N]] }[nama];
  if (!m) throw new Error(`titikBayi: "${nama}" tidak ada`);
  return titik(q(q(base, R.muat), m[0]), m[1]);
}
