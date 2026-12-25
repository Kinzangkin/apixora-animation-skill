// T-Rex, adult (remaja 0) or lanky teenager (remaja 1). 1 unit = 1 metre: 12 long, hip 3.8 high, feet at y = 0, body centred on the hips, facing +z, tail towards -z.
// CONTRACT (keep names and meaning; worlds rely on it)
//   drawTrex({ draw, mesh, life, shadow }, base, pose, t)
//   titikTrex(base, pose, t, 'hidung' (very tip of the snout) | 'mulut' | 'mata' | 'kepala' | 'punggung' | 'perut' | 'ekorTengah' | 'ekor' (tip) | 'kakiKiri' | 'kakiKanan'
//     | 'moncongBawah' (under the chin) | 'pantat' (lowest point of the rump)) -> world [x, y, z]
// WALKING: move `base` by JARAK_TREX * scale per 1 of langkah and the feet stay planted. The right foot lands at langkah n + 0.2, the left at n + 0.7:
//   put the thuds there and stop there too (both feet on the ground), or fade `diam` 0>1 to put both feet under the hips.
// ANY OTHER PATH (curves, turning on the spot, stepping back): never move or turn `base` by hand, the feet would slide. Use jalurTrex below.
// Pushing the lying body forward: pass pose.geserKaki = [x, z], how far the feet stay behind in the animal's own space.
// Sitting down moves the rump 1.4 back and leaves the feet where they stand. Shapes: trex_bentuk.js, trex_kepala.js.
import { mat4 } from '../../engine/math.js';
import { xform } from './life.js';
import { clamp, sm } from './gorgara_bentuk.js';
import { ALAS_BADAN, BENTUK, BETIS, EKOR_L, EKOR_N, HASTA, LEHER_L, LEHER_N, LENGAN, PAHA, SOL, TELAPAK, ekorR, leherR } from './trex_bentuk.js';
import { ALAS_RAHANG, ARAH_MATA, DAGU, HIDUNG, KEPALA, LIUR, MATA, RAHANG } from './trex_kepala.js';

export const POSE_TREX = {
  remaja: 0,    // 0 adult .. 1 teenager proportions (slim, big eyes and feet, fluff on neck); size comes from base scale
  langkah: 0,   // walk cycle, counts steps (1 = left + right); 0 = standing
  diam: 0,      // 0..1 puts both feet back under the hips, whatever langkah is
  badan: 0,     // torso yaw, radians
  toleh: 0,     // head yaw, radians (+ = towards its left)
  tunduk: 0,    // -1 head thrown up to roar .. 0 .. 1 leaning far down, snout about 1.2 above the ground in front
  mulut: 0,     // 0 closed .. 1 wide open
  kunyah: 0,    // 0..1 chews: the jaw grinds, the head nods along
  mata: 1,      // 0 closed .. 1 open
  lirik: 0,     // pupils: -1 look up .. 1 look down
  marah: 0,     // 0 innocent .. 1 terrifying brow
  takut: 0,     // 0..1 frozen, wide eyes, shoulders up, little arms pulled in
  duduk: 0,     // 0..1 sits down on its rump like a puppy
  rebah: 0,     // 0..1 (with duduk 1) chest and chin flat on the ground, neck stretched forward
  ekor: 0,      // 0..1 happy tail wag, sideways
  ekorAyun: 0,  // radians the tail tip trails behind a turn (jalurTrex fills it in)
  getar: 0,     // 0..1 whole body shakes / electric tingle
};
/** Distance (units at scale 1) the body travels per 1 of `langkah`. */
export const JARAK_TREX = 5;
export const TREX_MESHES = { ...BENTUK, ...KEPALA };

const q = mat4.multiply, TAU = Math.PI * 2, lerp = (a, b, k) => a + (b - a) * k, mix3 = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), sub = (a, b) => a.map((v, i) => v - b[i]), fr = (x) => x - Math.floor(x);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], pj = (a) => Math.hypot(a[0], a[1], a[2]), unit = (a) => { const l = pj(a) || 1; return a.map((v) => v / l); };
const titik = (m, [x, y, z]) => [0, 1, 2].map((r) => m[r] * x + m[4 + r] * y + m[8 + r] * z + m[12 + r]), arah = (m, [x, y, z]) => [0, 1, 2].map((r) => m[r] * x + m[4 + r] * y + m[8 + r] * z);
/** Matrix at o whose +z runs along `z` and whose +y leans towards `up`. */
function bingkai(o, z, up, s = 1) { const Z = unit(z), X = unit(cross(up, Z)), Y = cross(Z, X), S = Array.isArray(s) ? s : [s, s, s], m = new Float32Array(16); for (let r = 0; r < 3; r++) { m[r] = X[r] * S[0]; m[4 + r] = Y[r] * S[1]; m[8 + r] = Z[r] * S[2]; m[12 + r] = o[r]; } m[15] = 1; return m; }
/** Two-bone joint: middle joint between a and c, bent towards `pole`; also the end it can really reach. */
function tekuk(a, c, l1, l2, pole) { let d = sub(c, a), D = pj(d); const M = (l1 + l2) * 0.995; if (D > M) { c = add(a, d, M / D); d = sub(c, a); D = M; } const u = unit(d), k = clamp((l1 * l1 - l2 * l2 + D * D) / (2 * D), -l1, l1), h = Math.sqrt(Math.max(0, l1 * l1 - k * k)), P = unit(add(pole, u, -dot(pole, u))); return [add(add(a, u, k), P, h), c]; }

/** Every joint of the pose, in the animal's own space (multiply by base to place it). */
export function rangkaTrex(pose, t) {
  const p = { ...POSE_TREX, ...pose }, R = { p, kaki: [], lengan: [], ekor: [], leher: [] }, rj = clamp(p.remaja), rb = sm(0, 1, p.rebah), dd = Math.max(sm(0, 1, p.duduk), rb), tk = clamp(p.takut), mr = clamp(p.marah), turun = clamp(p.tunduk) * (1 - rb), naik = clamp(-p.tunduk) * (1 - rb), ky = clamp(p.kunyah) * (1 - rb), kt = t * 13, buka = lerp(clamp(p.mulut), 0.07 + 0.36 * (0.5 + 0.5 * Math.sin(kt)), ky);
  const L = p.langkah, jl = (p.kaki ? p.kaki.ayun : sm(0, 0.22, L)) * (1 - clamp(p.diam)) * (1 - dd), napas = Math.sin(t * lerp(1.5, 2.4, tk * (1 - rb))) * (1 - 0.6 * tk * (1 - rb)), w = Math.cos(L * TAU);
  const j = 0.035 * p.getar, G = [Math.sin(t * 53) * j, Math.abs(Math.sin(t * 61)) * j * 0.6, Math.sin(t * 47 + 1) * j]; R.napas = napas;
  const lb = lerp(1, 0.80, rj), tb = lerp(1, 0.84, rj); R.badanS = [lb, tb, lerp(1, 0.96, rj)]; // teenager: slimmer trunk
  const kp = lerp(1.14, 1.24, rj); R.kepalaS = kp;

  // trunk: standing the rump follows the legs, sitting it rests on the ground
  const pitch = lerp(lerp(-0.13 + 0.60 * turun - 0.36 * naik - 0.05 * tk + 0.02 * napas * 0.5 + 0.025 * jl * Math.cos(L * TAU * 2 + 0.6), -0.86 + 0.30 * turun - 0.14 * naik, dd), 0.015 + 0.006 * napas, rb);
  const rot = { ry: p.badan * (1 - 0.6 * dd) + 0.07 * jl * Math.sin(L * TAU), rx: pitch, rz: 0.05 * jl * w }, M0 = xform([0, 0, 0], rot), alas = -Math.min(...ALAS_BADAN.map((v) => arah(M0, [0, v[1] * tb, v[2] * R.badanS[2]])[1]));
  const berdiri = 3.80 - 0.42 * turun + 0.05 * naik - 0.16 * tk + 0.10 * jl * (Math.cos(L * TAU * 2) - 1) + 0.015 * napas, lompat = 0; // sinks a little after each footfall
  const hip = [G[0] + 0.13 * jl * w, Math.max(alas - 0.02, lerp(berdiri, alas - 0.02, dd)) + G[1] + lompat, G[2] - 1.4 * dd - 0.10 * turun - 0.10 * tk * (1 - dd)];
  const T = R.T = xform(hip, rot), Ts = R.Ts = q(T, xform([0, 0, 0], { s: R.badanS })); R.hip = hip;

  // legs
  const half = xform(hip, { ry: p.badan * 0.5, rx: pitch * 0.5 * (1 - dd) + pitch * dd, rz: rot.rz }), ks = lerp(1, 1.22, rj); R.kakiS = ks;
  for (const s of [-1, 1]) { // -1 = right, +1 = left
    const H = titik(half, [s * 0.60 * lb, lerp(-0.12, 0.02, dd), 0.02]), f = fr(L + (s > 0 ? 0.3 : 0.8)), st = 0.6, awal = s < 0 && L < 0.2, v = clamp((f - st) / (1 - st)), z = f < st ? 0.5 - f / st : sm(0, 1, v) - 0.5, up = f < st ? 0 : awal ? Math.sin((clamp(L / 0.2)) * Math.PI) : Math.sin(v * Math.PI);
    const tp = p.kaki?.[s > 0 ? 1 : 0], maju = tp ? tp.z : z * JARAK_TREX * st * jlPenuh(L, p, dd), naikKaki = tp ? tp.up * 0.95 : up * 0.95 * (1 - clamp(p.diam)) * (1 - dd), x = tp ? tp.x : s * lerp(lerp(0.64, 0.80, 1 - jl), lerp(1.55, 1.85, rb), dd) * lerp(1, 0.88, rj);
    const gs = p.geserKaki ?? [0, 0], B = [x + gs[0], SOL * ks + naikKaki, maju + gs[1] + lerp(0.10, lerp(0.25, 0.75, rb), dd)], miring = lerp(0.42 + 0.24 * maju + 0.85 * naikKaki, lerp(1.22, 1.38, rb), dd), yaw = s * lerp(0.10, 0.42, dd) + (tp ? tp.yaw : p.badan * 0.2 * (1 - jl));
    const A = add(B, [-Math.sin(yaw) * Math.sin(miring) * TELAPAK, Math.cos(miring) * TELAPAK, -Math.cos(yaw) * Math.sin(miring) * TELAPAK]), pole = mix3([s * 0.12, 0.15, 1], [s * lerp(0.80, 1.5, rb), lerp(0.75, 0.10, rb), lerp(0.75, 0.55, rb)], dd), [K, A2] = tekuk(H, A, PAHA, BETIS, pole);
    R.kaki.push({ s, H, K, A: A2, B, pole, F: xform(B, { ry: yaw, rx: naikKaki > 0 ? 0.75 * naikKaki * (1 - (tp ? tp.v : v) * 0.9) : 0 }) });
  }
  // neck and head: the head keeps its own aim, whatever the trunk does
  const N = titik(Ts, [0, 0.36, 2.02]), yaw = p.badan * 0.6 + p.toleh, sy = Math.sin(yaw), cy = Math.cos(yaw), rahangX = 0.72 * buka;
  const bebas = mix3([0, 0.66 - 1.55 * turun + 0.16 * naik + 0.10 * tk, 0.62 + 0.62 * turun - 0.28 * naik - 0.34 * tk], [0, 1.02 - 1.25 * turun + 0.10 * naik + 0.02 * tk, 0.62 + 0.60 * turun - 0.30 * naik - 0.10 * tk], dd), jauh = lerp(1, 1.10, rj);
  const o = mix3(bebas, [0, 0, 1.34], rb).map((v) => v * jauh), hp = add(N, [sy * (o[2] + 0.12), o[1], cy * o[2]]);
  const goyang = 0.012 * napas - 0.03 * jl * Math.cos(L * TAU * 2 + 1.2), pt = lerp(lerp(0.05, 0.24, dd) + (0.30 * turun) - (0.80 * naik) + 0.05 * tk + goyang + 0.07 * ky * Math.sin(kt + 0.9) - buka * (0.16 - 0.04 * naik), 0.165 - rahangX * 0.96, rb);
  const kr = { ry: yaw, rx: pt, rz: (0.05 * Math.sin(t * 0.7) * (1 - mr) * (1 - tk) + 0.10 * tk * (1 - rb) * (1 - mr)) * (1 - rb) - 0.03 * jl * w + 0.02 * mr * buka * Math.sin(t * 31) };
  const J0 = q(xform([0, 0, 0], { ...kr, s: kp }), xform(RAHANG, { rx: rahangX })), dagu = -Math.min(...ALAS_RAHANG.map((v) => titik(J0, v)[1]));
  hp[1] = Math.max(dagu + 0.01, lerp(hp[1], dagu + 0.01, rb)); R.kepala = xform(hp, { ...kr, s: kp }); R.rahang = q(R.kepala, xform(add(RAHANG, [0.05 * ky * Math.sin(kt * 0.5), 0, 0.03 * ky * Math.cos(kt)]), { rx: rahangX, rz: 0.05 * ky * Math.sin(kt * 0.5) })); R.bukaan = rahangX;
  const h0 = titik(R.kepala, [0, 0.20, -0.18]), depan = arah(T, [0, 0.12, 1]), Hb = unit(arah(R.kepala, [0, -0.18, -1])), D = pj(sub(h0, N)), c1 = add(N, unit(depan), D * 0.36), c2 = add(h0, Hb, D * 0.34), bz = (u) => { const v = 1 - u; return [0, 1, 2].map((i) => v * v * v * N[i] + 3 * v * v * u * c1[i] + 3 * v * u * u * c2[i] + u * u * u * h0[i]); };
  R.leher = Array.from({ length: LEHER_N + 1 }, (_, i) => bz(i / LEHER_N)); R.leherAtas = (i) => mix3(arah(T, [0, 1, 0]), unit(arah(R.kepala, [0, 1, 0])), i / LEHER_N); R.leherT = lerp(1, 0.78, rj);
  for (let i = 1; i <= LEHER_N; i++) R.leher[i][1] = Math.max(R.leher[i][1], leherR(i) * R.leherT * 0.98 * sm(0, 0.3, rb) * (1 - 0.12 * (i / LEHER_N))); // never sinks when lying

  // arms: tiny, always a little too short
  const goy = Math.sin(t * 2.1) * 0.03, panik = Math.max(0, tk - rb);
  for (const s of [-1, 1]) {
    const S = titik(Ts, [s * 0.70, -0.42 + 0.12 * panik, 1.98]), sw = 0.05 * jl * s * Math.sin(L * TAU);
    const biasa = [s * 0.74, -0.86 + goy, 2.50 + sw], galak = [s * 0.98, -0.72 + 0.05 * Math.sin(t * 17 + s) * mr, 2.60], ciut = [s * 0.34, -0.66 + 0.02 * Math.sin(t * 23 + s), 2.62], tidur = [s * 1.08, -0.98, 2.42];
    const W0 = titik(T, mix3(mix3(mix3(biasa, galak, mr * Math.max(buka, 0.5)), ciut, panik), tidur, rb).map((v, i) => (i === 0 ? v * lb : v))); W0[1] = Math.max(0.12, W0[1]);
    const [E, W] = tekuk(S, W0, LENGAN, HASTA, arah(T, [s * 0.75, -0.45, -0.8])); if (E[1] < 0.14) E[1] = 0.14;
    R.lengan.push({ s, S, E, W, M: bingkai(W, mix3(arah(T, [-s * 0.15 * (1 - mr), lerp(-0.75, -0.25, mr), 0.75]), [s * 0.25, -0.05, 1], rb), arah(T, [s * 0.45, 0.6, 0.6])) });
  }
  // tail: a stiff balance beam when standing, lies on the ground when sitting; wags as a wave
  const es = lerp(1, 0.84, rj), wag = clamp(p.ekor), root = titik(Ts, [0, 0.10, -0.72]), back = arah(T, [0, 0, -1]); let P = root, a0 = Math.atan2(back[0], back[2]); R.ekorS = es; R.ekor.push(P);
  for (let i = 0; i < EKOR_N; i++) {
    const u = (i + 1) / EKOR_N, el = pitch * 0.55 * (1 - 0.75 * u) - 0.13 + 0.40 * u * u - 0.16 * naik * (1 - u) + 0.07 * Math.sin(t * 1.3 - u * 2.4) * u + 0.10 * tk * u, rest = ekorR(i + 1) * es * 1.05, y = rest + Math.max(0, root[1] - rest) * Math.max(0, 1 - u / 0.42) ** 1.6 + 0.16 * wag * sm(0.5, 1, u) * (1 + Math.sin(t * 9.4 * 2 - i)) * 0.6;
    const dy = Math.max(lerp(Math.sin(el) * EKOR_L, clamp(y - P[1], -EKOR_L * 0.80, EKOR_L * 0.4), sm(0, 0.9, dd)), rest - P[1] > EKOR_L * 0.95 ? EKOR_L * 0.95 : rest - P[1]);
    a0 += p.ekorAyun * 2 * u / (EKOR_N + 1) + 0.022 * Math.sin(t * 0.9 - i * 0.45) * (0.5 + u) * (1 - 0.7 * tk) + 0.030 * jl * Math.sin(L * TAU - i * 0.33) + lerp(0.018, 0.045, dd) * (1 - wag) * dd + wag * 0.135 * Math.sin(t * 9.4 - i * 0.42) * (0.55 + 0.6 * u);
    const h = Math.sqrt(Math.max(0.01, EKOR_L * EKOR_L - dy * dy)); P = [P[0] + Math.sin(a0) * h, P[1] + dy, P[2] + Math.cos(a0) * h]; R.ekor.push(P);
  }
  return R;
}
/**
 * Walk along any path with planted feet: straight, curved, backwards or turning on the spot.
 * jalur(k 0..1) -> [x, z, heading]; u 0..1 = progress in time; N = walk cycles (2 steps each); s = scale of the animal.
 * Starts and ends standing; start u above 0 or stop below 1 to cut into a walk. Returns { x, z, ry, L, pose } (merge pose, build base from x, z, ry).
 * Every footprint is fixed in the world before the foot lands, so body motion can never drag a foot.
 */
export function jalurTrex(jalur, u, N, s = 1, lunak = true) {
  const mulai = -0.2, L = mulai + (N + 0.9) * clamp(u), r = Math.min(0.5, 0.3 / N), E = (k) => { k = clamp(k); if (!lunak) return k; const V = 1 / (1 - r); return k < r ? V * k * k / (2 * r) : k > 1 - r ? 1 - V * (1 - k) ** 2 / (2 * r) : V * (k - r / 2); };
  const di = (l) => jalur(E(l / N)), [x, z, ry] = di(L), c = Math.cos(ry), n = Math.sin(ry), gerak = sm(-0.2, 0.3, L) * (1 - sm(N - 0.1, N + 0.5, L));
  const kaki = [-1, 1].map((sisi) => {
    const awal = sisi < 0 ? 0.2 : 0.7, i = Math.floor(L - awal), f = L - awal - i, tapak = (j) => { const [a, b, h] = di(j + awal + 0.3), w = sisi * 0.70 * s; return [a + Math.cos(h) * w, b - Math.sin(h) * w, h]; };
    const A = tapak(i), B = tapak(i + 1), v = clamp((f - 0.6) / 0.4), P = mix3(A, B, sm(0, 1, v)), pindah = Math.hypot(B[0] - A[0], B[1] - A[1]) / s + Math.abs(B[2] - A[2]) * 0.8, dx = (P[0] - x) / s, dz = (P[1] - z) / s;
    return { x: c * dx - n * dz, z: n * dx + c * dz, yaw: P[2] - ry, up: Math.sin(v * Math.PI) * Math.min(1, pindah / 0.8), v };
  });
  kaki.ayun = gerak;
  return { x, z, ry, L, pose: { langkah: Math.max(0, L), kaki, ekorAyun: 1.3 * (di(L - 0.16)[2] - ry) } };
}
const jlPenuh = (L, p, dd) => (1 - clamp(p.diam)) * (1 - dd); // no ramp here: the first step already starts from standing
const pas = (a, c, L) => Math.max(0.05, pj(sub(c, a)) / L);

export function drawTrex({ draw, mesh, shadow }, base, pose = {}, t = 0) {
  const R = rangkaTrex(pose, t), p = R.p, d = (k, m, o) => draw(mesh[k], q(base, m), o), nf = 1 + R.napas * 0.012, rj = clamp(p.remaja), mr = clamp(p.marah), tk = clamp(p.takut), rb = sm(0, 1, p.rebah), kp = R.kepalaS;
  d('tx_badan', q(R.Ts, xform([0, 0, 0], { s: [nf, 1 + R.napas * 0.006, 1] })));
  for (let i = 0; i < LEHER_N; i++) { const l = pas(R.leher[i], R.leher[i + 1], LEHER_L), T = R.leherT; d(`tx_leher${i}`, bingkai(R.leher[i], sub(R.leher[i + 1], R.leher[i]), R.leherAtas(i), [T, T, Math.min(l, 1.35)])); if (l > 1.35) d(`tx_leher${i}`, bingkai(mix3(R.leher[i], R.leher[i + 1], 0.5), sub(R.leher[i + 1], R.leher[i]), R.leherAtas(i), [T * 0.985, T * 0.985, Math.min(l, 1.35)])); }
  // ridge of thin feathers: all that is left of the fluffy hatchling
  const bs = lerp(0.85, 1.25, rj) * (1 + 0.35 * tk * (1 - rb)), tegak = 0.45 * Math.max(tk * (1 - rb), mr * 0.6) + 0.03 * Math.sin(t * 2.3);
  for (let i = 0; i < LEHER_N * 2; i++) { const n = i >> 1, c = mix3(R.leher[n], R.leher[n + 1], (i % 2) * 0.5), dir = sub(R.leher[n + 1], R.leher[n]), up = R.leherAtas(n + (i % 2) * 0.5), M = bingkai(c, dir, up), r = leherR(n) * R.leherT * 0.97; for (const s of rj > 0.05 ? [0, -1, 1] : [0]) { const g = bs * (s ? rj * 0.95 : 1); if (g > 0.05) d(`tx_bulu${(i + (s ? 1 : 0)) % 2}`, q(M, q(xform([0, 0, 0], { rz: -s * 0.62 }), xform([0, r, 0], { rx: tegak, s: g })))); } }
  for (let i = 0; i < EKOR_N; i++) d(`tx_ekor${i}`, bingkai(R.ekor[i], sub(R.ekor[i + 1], R.ekor[i]), [0, 1, 0], [R.ekorS, R.ekorS, 1]));
  const kt = lerp(1, 0.80, rj);
  for (const { H, K, A, B, pole, F } of R.kaki) { d('tx_paha', bingkai(H, sub(K, H), pole, [kt, kt, 1])); d('tx_betis', bingkai(K, sub(A, K), pole, [kt, kt, 1])); d('tx_tulangkaki', bingkai(A, sub(B, A), pole, [kt, kt, pas(A, B, TELAPAK)])); d('tx_telapak', q(F, xform([0, 0, 0], { s: R.kakiS }))); }
  const ls = lerp(1, 1.15, rj);
  for (const { S, E, W, M } of R.lengan) { const up = [0, 0.6, 0.5]; d('tx_lengan', bingkai(S, sub(E, S), up, [ls, ls, pas(S, E, LENGAN)])); d('tx_hasta', bingkai(E, sub(W, E), up, [ls, ls, pas(E, W, HASTA)])); d('tx_tangan', q(M, xform([0, 0, 0], { s: ls }))); }

  // head
  const buka = R.bukaan; d('tx_kepala', R.kepala); d('tx_rahang', R.rahang);
  for (let i = 0; i < 4; i++) { const m = q(R.kepala, xform(RAHANG, { rx: buka * (i + 0.5) / 4 + 0.01 })); d('tx_pipiL', m); d('tx_pipiR', m); }
  const manis = clamp((1 - mr) * (0.22 + 0.62 * Math.max(tk, rb) + 0.40 * rj)), kedip = Math.max(0, 1 - Math.abs(((t + 0.6) % 4.3) - 0.12) / 0.10) * (1 - 0.9 * tk * (1 - rb)), mb = clamp(p.mata) * (1 - kedip), er = lerp(0.155, 0.245, manis) * (0.92 + 0.08 * mb), lirik = clamp(p.lirik, -1, 1);
  for (const s of [-1, 1]) {
    const E = q(R.kepala, bingkai([s * (MATA[0] - 0.02 * manis), MATA[1] + 0.035 * manis, MATA[2] - 0.045 * manis], [s * ARAH_MATA[0], ARAH_MATA[1], ARAH_MATA[2]], [0, 1, 0], er)), G = q(E, xform([0, 0, 0], { rx: 0.50 * lirik + 0.02 * Math.sin(t * 1.1), ry: -s * lerp(0.20, 0.10, manis) + 0.05 * Math.sin(t * 0.63) * (1 - tk) }));
    const pg = lerp(1, 1.30, manis) * (1 - 0.22 * tk * (1 - rb)); d('tx_mata', G); d('tx_pupil', q(G, xform([0, 0, 0], { s: [lerp(pg, 0.28, mr), lerp(pg, 1.20, mr), 1] }))); if (mb > 0.25) d('tx_kilau', q(G, xform([0, 0, 0], { s: [lerp(1, 0.7, mr), lerp(1, 0.7, mr), 1] })));
    d('tx_kelopakA', q(E, xform([0, 0, 0], { rz: -s * lerp(0.16 * manis, -0.42, mr) * mb, rx: lerp(0.34, lerp(-0.62 - 0.22 * tk, -0.30, mr) + 0.20 * Math.max(0, lirik) * (1 - tk), mb) }))); d('tx_kelopakB', q(E, xform([0, 0, 0], { rz: s * 0.10 * mr * mb, rx: lerp(0.33, lerp(0.72, 0.46, mr) + 0.16 * Math.max(0, lirik), mb) })));
    // brow: angry = low, front end down; frightened = lifted, front end up
    const sd = clamp(Math.max(tk, rb) * (1 - mr)), y = lerp(lerp(0.70, 0.665, sd), 0.655, mr) + er * 0.30 * (1 - mr), rx = lerp(lerp(0.02, -0.30, sd), 0.42, mr);
    d('tx_alis', q(R.kepala, xform([s * lerp(0.52, 0.55, mr), y, lerp(0.50, 0.55, mr)], { ry: -s * 0.34, rx, s: [lerp(1.0, 1.35, mr), lerp(0.70, 0.98, mr), lerp(lerp(0.88, 0.80, sd), 1.06, mr)] })));
  }
  // tongue: rests in the jaw, its tip lifts and trembles in a roar
  { let o = [0, 0.115, 0.42], a = 0.03; const n = 5, step = 0.262, hidup = clamp(p.mulut); for (let i = 0; i < n; i++) { const w = [1.10, 1.12, 1.06, 0.98, 0.90][i]; d(i < n - 1 ? 'tx_lidah' : 'tx_lidahUjung', q(R.rahang, xform(o, { rx: a, s: [w, w * lerp(0.6, 1, hidup), step / 0.30] }))); o = add(o, [0, -Math.sin(a) * step, Math.cos(a) * step]); a += [0.02, -0.10, -0.10, 0.04][i] * hidup + (0.03 + 0.05 * mr) * Math.sin(t * 19 - i) * hidup; } }
  // saliva: strings that thin out as the jaw opens, plus falling drops
  const lr = sm(0.22, 0.5, p.mulut) * (0.25 + 0.75 * mr);
  if (lr > 0.02 && !shadow) LIUR.forEach(([a, c], i) => { const A = titik(R.kepala, a), C = titik(R.rahang, c), l = pj(sub(C, A)), g = 0.017 * lr * kp * Math.min(1.5, 0.75 / Math.max(0.3, l)) * (0.8 + 0.3 * Math.sin(i * 7)); d('tx_liur', bingkai(A, sub(C, A), [1, 0, 0.1], [g, g, l])); const u = fr(t * 0.55 + i * 0.37), T0 = titik(R.rahang, [c[0] * 1.12, c[1] - 0.12, c[2] + 0.04]), jt = u < 0.45 ? 0 : (u - 0.45) ** 2 * 9, b = 0.028 * lr * Math.min(1, u * 3); if (T0[1] - jt > 0.05) d('tx_tetes', xform([T0[0], T0[1] - jt, T0[2]], { s: [b, b * (1 + jt), b] })); });
}

const TITIK = { hidung: ['kepala', HIDUNG], mulut: ['kepala', [0, -0.05, 1.70]], mata: ['kepala', [0.60, 0.50, 0.92]], kepala: ['kepala', [0, 0.45, 0.60]], moncongBawah: ['rahang', DAGU], punggung: ['Ts', [0, 1.05, 0.5]], perut: ['Ts', [0, -1.16, 1.10]] };
export function titikTrex(base, pose = {}, t = 0, nama = 'kepala') {
  const R = rangkaTrex(pose, t), k = TITIK[nama], kaki = (i) => [R.kaki[i].B[0], R.kaki[i].B[1] - SOL * R.kakiS, R.kaki[i].B[2] + 0.35];
  const v = k ? titik(R[k[0]], k[1]) : { ekorTengah: () => R.ekor[EKOR_N >> 1], ekor: () => R.ekor[EKOR_N], kakiKiri: () => kaki(1), kakiKanan: () => kaki(0), pantat: () => { const m = ALAS_BADAN.map((a) => titik(R.Ts, a)); return m.reduce((a, c) => (c[1] < a[1] ? c : a)); } }[nama]?.();
  if (!v) throw new Error(`titikTrex: "${nama}" tidak ada`);
  return titik(base, v);
}
