// Gorgara: the home-made kaiju. A grown Komodo dragon, 10 units tall, feet at y = 0, facing +z, tail towards -z.
// A world spreads GORGARA_MESHES into its `meshes` and calls drawGorgara() inside animate(). Scale and turn it with `base`.
// CONTRACT (keep names and meaning; other files rely on it)
//   drawGorgara({ draw, mesh, life, shadow }, base, pose, t)    whole animal
//   drawIsiGorgara({ draw, mesh, life, shadow }, base, pose, t) x-ray: skeleton + organs only, same pose, same place
//   titikGorgara(base, pose, t, 'mulut' (jaw tip) | 'tenggorok' (inside the mouth, beam origin) | 'perut' | 'punggung' | 'kepala' | 'mata' | 'kaki') -> world [x, y, z]
//   arahMulut(base, pose, t) -> unit vector the open mouth points along (laser)
// Extra: KOMODO_MESHES + drawKomodo(ctx, base, { langkah, toleh, lidah }, t), JARAK_LANGKAH, rangka(pose, t).
// Shapes: gorgara_bentuk.js. X-ray: gorgara_isi.js.
import { mat4 } from '../../engine/math.js';
import { xform } from './life.js';
import { BENTUK, BENTUK_KOMODO, BETIS, EKOR_N, HASTA, KM, LEHER_L, LEHER_N, LENGAN, PAHA, PUNGGUNG, RAHANG, clamp, ekorL, ekorR, sm, tabel } from './gorgara_bentuk.js';
import { ISI_MESHES, gambarIsi } from './gorgara_isi.js';

export const POSE_GORGARA = {
  tegak: 1,     // 0 = collapsed on its belly, legs folded, 1 = standing upright
  patah: 0,     // 0..1 legs buckle and bend the wrong way (comic, no blood)
  langkah: 0,   // walk cycle, counts steps (1 = left + right); 0 = standing still
  badan: 0,     // torso yaw, radians
  toleh: 0,     // head yaw, radians (+ = towards its left)
  tunduk: 0,    // head pitch, -1 up .. 1 down
  mulut: 0,     // 0 closed .. 1 wide open
  lidah: 0,     // 0..1 tongue out (the lick)
  mata: 1,      // 0 closed .. 1 open
  marah: 0,     // 0 friendly .. 1 fierce brow
  sirip: 1,     // 0 = no dorsal fins yet .. 1 = full size
  rakit: 1,     // assembling the fins (keep sirip 1): 0 = nothing, ..0.55 each fin is printed out of light floating behind the back, ..1 they fly in and lock one by one
  nyala: 0,     // 0..1 fins glow blue
  perut: 0,     // 0..1 reactor glow through the belly
  baja: 0,      // 0..1 steel plates bolted on legs (skin) and bones (x-ray)
  jantung: 1,   // x-ray: 0..3 hearts, fractions grow the next one
  reaktor: 0,   // x-ray: 0..1 reactor in the belly
  getar: 0,     // 0..1 whole body shakes
  panas: 0,     // 0..1 skin reddens, overheating
};
/** Distance (units at s = 1) the body travels per 1 of `langkah`: move `base` by this much and the feet stay planted. */
export const JARAK_LANGKAH = 3.2;

export const GORGARA_MESHES = { ...BENTUK, ...ISI_MESHES };
export const KOMODO_MESHES = BENTUK_KOMODO;

const q = mat4.multiply, lerp = (a, b, k) => a + (b - a) * k, mix3 = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), sub = (a, b) => a.map((v, i) => v - b[i]);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
const titik = (m, [x, y, z]) => [0, 1, 2].map((r) => m[r] * x + m[4 + r] * y + m[8 + r] * z + m[12 + r]), arah = (m, [x, y, z]) => [0, 1, 2].map((r) => m[r] * x + m[4 + r] * y + m[8 + r] * z);
/** Matrix at o whose +z runs along `z` and whose +y leans towards `up`. */
function bingkai(o, z, up, s = 1) { const Z = unit(z), X = unit(cross(up, Z)), Y = cross(Z, X), S = Array.isArray(s) ? s : [s, s, s], m = new Float32Array(16); for (let r = 0; r < 3; r++) { m[r] = X[r] * S[0]; m[4 + r] = Y[r] * S[1]; m[8 + r] = Z[r] * S[2]; m[12 + r] = o[r]; } m[15] = 1; return m; }
/** Two-bone joint: elbow or knee position between a and c, bent towards `pole`. Also returns the reachable end. */
function tekuk(a, c, l1, l2, pole) { let d = sub(c, a), D = Math.hypot(...d); const M = (l1 + l2) * 0.995; if (D > M) { c = add(a, d, M / D); d = sub(c, a); D = M; } const u = unit(d), k = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - k * k)), P = unit(add(pole, u, -dot(pole, u))); return [add(add(a, u, k), P, h), c]; }

/** Every joint of the pose, in the animal's own space (multiply by base to place it). */
export function rangka(pose, t) {
  const p = { ...POSE_GORGARA, ...pose }, teg = sm(0, 1, p.tegak), pt = clamp(p.patah), jalan = sm(0, 0.35, p.langkah) * teg, fase = p.langkah, napas = Math.sin(t * 1.5) * 0.5 + 0.5, turun = Math.max(0, p.tunduk), naik = Math.max(0, -p.tunduk);
  const j = 0.055 * p.getar, G = [Math.sin(t * 53) * j, Math.abs(Math.sin(t * 61)) * j * 0.6, Math.sin(t * 47 + 1) * j];
  const bob = Math.abs(Math.cos(fase * Math.PI * 2)) * 0.12 * jalan, goyang = Math.sin(fase * Math.PI * 2);
  const hipY = lerp(1.42, 3.78, teg) - 1.55 * pt * teg - 0.35 * turun * teg + bob - 0.10 * jalan, hip = [G[0] - goyang * 0.16 * jalan, hipY + G[1], G[2] - 0.35 * teg + 0.12 * pt];
  const T = xform(hip, { ry: p.badan + goyang * 0.07 * jalan, rx: lerp(1.46, 0.17, teg) + 0.34 * turun * teg - 0.16 * naik * teg + 0.10 * pt, rz: -goyang * 0.045 * jalan + 0.10 * pt * Math.sin(t * 9) });
  const R = { p, T, hip, napas, kaki: [], lengan: [], ekor: [], leher: [] };
  // legs
  const half = xform(hip, { ry: p.badan * 0.5 });
  for (const s of [-1, 1]) {
    const H = titik(half, [s * 1.02, 0.05, 0.05]), f = ((fase + (s > 0 ? 0 : 0.5)) % 1 + 1) % 1, st = 0.62, z = f < st ? 0.5 - f / st : (f - st) / (1 - st) - 0.5, up = f < st ? 0 : Math.sin(((f - st) / (1 - st)) * Math.PI);
    const x = lerp(2.9, 1.40, teg) + 0.95 * pt * teg, foot = [s * x, 0.55 + up * 0.85 * jalan, lerp(-1.3, 0.10, teg) + z * JARAK_LANGKAH * st * jalan];
    const pole = mix3(mix3([s * 1, 0.42, 0.5], [s * 0.42, 0.05, 1], teg), [-s * 1.0, 0.1, -0.75], pt * teg), [K, A] = tekuk(H, foot, PAHA, BETIS, pole);
    R.kaki.push({ s, H, K, A, pole, F: xform(A, { ry: s * lerp(1.2, 0.24, teg) + s * 0.55 * pt, rx: up * 0.45 * jalan * (f > 0.8 ? -0.6 : 1), rz: -s * 0.35 * pt }) });
  }
  // arms: hands rest in front of the chest, spread on the ground when lying, fly up when the legs give way
  for (const s of [-1, 1]) {
    const S = titik(T, [s * 1.36, 2.72, 0.28]), sw = goyang * s * 0.38 * jalan, idle = Math.sin(t * 1.5 + s) * 0.05;
    const tegakT = titik(T, [s * 1.62, 1.72 + idle, 1.62 + sw]), rebah = [S[0] + s * 1.5, 0.22, S[2] + 1.0], kaget = titik(T, [s * 3.0, 4.2 + Math.sin(t * 13 + s) * 0.28, 1.0]);
    const [E, W] = tekuk(S, mix3(mix3(rebah, tegakT, teg), kaget, pt * teg), LENGAN, HASTA, mix3([s * 0.9, 0.5, -0.7], arah(T, [s * 1.1, -0.7, -0.6]), teg));
    const d = mix3(mix3([s * 0.35, -0.12, 1], unit(add(unit(sub(W, E)), [0, -0.35, 0.25])), teg), [s * 0.4, 1, 0.3], pt * teg);
    R.lengan.push({ s, S, E, W, M: bingkai(W, d, mix3([0, 1, 0.05], [s * 0.35, 0.8, 0.45], teg)) });
  }
  // neck and head: the head keeps its own aim, whatever the torso does
  const N = titik(T, [0, 3.18, 0.0]), yaw = p.badan * 0.6 + p.toleh, off = mix3([Math.sin(yaw) * 0.9, -0.80, 0.55 + Math.cos(yaw)], [Math.sin(yaw) * (0.75 + turun), 1.34 - 1.75 * turun + 0.22 * naik, 0.10 + Math.cos(yaw) * (0.62 + 1.05 * turun - 0.55 * naik)], teg), hp = add(N, off);
  const pitch = lerp(0.04, 0.10 + (p.tunduk > 0 ? 0.62 : 0.85) * p.tunduk + 0.12 * p.mulut * -1, teg) + Math.sin(t * 1.5 - 0.6) * 0.012 + 0.25 * pt * teg * Math.sin(t * 7) * 0.3;
  R.kepala = xform(hp, { ry: yaw, rx: pitch, rz: 0.10 * Math.sin(t * 0.7) * (1 - p.marah) * teg });
  const Tup = arah(T, [0, 1, 0]), Hb = arah(R.kepala, [0, 0.10, -1]), c1 = add(N, unit(Tup), 0.62), h0 = titik(R.kepala, [0, 0.12, -0.05]), c2 = add(h0, unit(Hb), 0.55), bz = (u) => { const v = 1 - u; return [0, 1, 2].map((i) => v * v * v * N[i] + 3 * v * v * u * c1[i] + 3 * v * u * u * c2[i] + u * u * u * h0[i]); };
  R.leher = Array.from({ length: LEHER_N + 1 }, (_, i) => bz(i / LEHER_N)); R.leherAtas = (i) => mix3(arah(T, [0, 0.15, -1]), arah(R.kepala, [0, 1, 0]), i / LEHER_N);
  R.rahang = q(R.kepala, xform(RAHANG, { rx: -0.012 + 0.65 * clamp(p.mulut) + 0.05 * clamp(p.lidah) }));
  // tail: leaves the pelvis, comes down to the ground, then sways along it
  const root = titik(T, [0, 0.05, -0.55]), back = arah(xform([0, 0, 0], { ry: p.badan * 0.4 }), [0, 0, -1]); let P = root, a0 = Math.atan2(back[0], back[2]);
  R.ekor.push(P);
  for (let i = 0; i < EKOR_N; i++) {
    const L = ekorL(i), u = (i + 1) / EKOR_N, rest = ekorR(i + 1) * 0.96, y = rest + Math.max(0, root[1] - rest) * Math.max(0, 1 - u / 0.62) ** 1.7 + 0.10 * sm(0.75, 1, u) * (1 + Math.sin(t * 1.9)), dy = clamp(y - P[1], -L * 0.86, L * 0.5);
    a0 += 0.085 + 0.055 * Math.sin(t * 1.25 - i * 0.55) * (0.4 + u) + 0.06 * jalan * Math.sin(fase * Math.PI * 2 - i * 0.5);
    const h = Math.sqrt(L * L - dy * dy); P = [P[0] + Math.sin(a0) * h, P[1] + dy, P[2] + Math.cos(a0) * h]; R.ekor.push(P);
  }
  return R;
}
const pas = (a, c, L) => Math.max(0.05, Math.hypot(...sub(c, a)) / L); // stretch a segment so it always reaches its neighbour
const MATA = [[0.80, 0.70, 0.92], [0.42, 0.10, 0.90], 0.42];

export function drawGorgara({ draw, mesh, life, shadow }, base, pose = {}, t = 0) {
  const R = rangka(pose, t), p = R.p, panas = clamp(p.panas), tint = panas > 0.01 ? { tint: [0.80, 0.10, 0.03, panas * (0.50 + 0.10 * Math.sin(t * 6))] } : {};
  const d = (k, m, o = tint) => draw(mesh[k], q(base, m), o), glow = (k, m, g) => { if (g > 0.01 && !shadow) draw(mesh[k], q(base, m), { glow: g }); };
  const nafas = 1 + R.napas * 0.012, T = q(R.T, xform([0, 0, 0], { s: [nafas, 1, 1 + R.napas * 0.022] }));
  d('gg_badan', T);
  for (let i = 0; i < LEHER_N; i++) d(`gg_leher${i}`, bingkai(R.leher[i], sub(R.leher[i + 1], R.leher[i]), R.leherAtas(i), [1, 1, pas(R.leher[i], R.leher[i + 1], LEHER_L)]));
  for (let i = 0; i < EKOR_N; i++) d(`gg_ekor${i}`, bingkai(R.ekor[i], sub(R.ekor[i + 1], R.ekor[i]), [0, 1, 0]));
  const muncul = (i, n) => { const u = clamp(p.baja * (n + 1) * 0.86 - i * 0.86); return u <= 0 ? 0 : 1 + 0.9 * (1 - u) ** 2; };
  R.kaki.forEach(({ s, H, K, A, pole, F }, n) => {
    const mp = bingkai(H, sub(K, H), pole), mb = bingkai(K, sub(A, K), pole); d('gg_paha', mp); d('gg_betis', mb); d('gg_telapak', F);
    [['gg_bajaPaha', mp, [0, 0, 0.95]], ['gg_bajaBetis', mb, [0, 0, 0.55]], ['gg_bajaLutut', mb, [0, 0.02, 0]]].forEach(([k, m, o], i) => { const g = muncul(i * 2 + n, 6); if (g) d(k, q(m, xform(o, { s: [g, g, 1] })), {}); });
  });
  for (const { S, E, W, M, s } of R.lengan) { const up = [s * 0.5, 0.6, 0.5]; d('gg_lengan', bingkai(S, sub(E, S), up)); d('gg_hasta', bingkai(E, sub(W, E), up)); d('gg_tangan', M); }
  // head
  d('gg_kepala', R.kepala); d('gg_rahang', R.rahang);
  const kedip = Math.max(0, 1 - Math.abs(((t + 0.6) % 3.7) - 0.12) / 0.10), buka = clamp(p.mata) * (1 - kedip), [mp, md, mr] = MATA;
  for (const s of [-1, 1]) {
    const E = q(R.kepala, bingkai([s * mp[0], mp[1], mp[2]], [s * md[0], md[1], md[2]], [0, 1, 0], mr)), atas = lerp(0.42, -0.60 + 0.42 * p.marah, buka), bawah = lerp(-0.40, 0.80 - 0.40 * p.marah, buka);
    d('gg_mata', E, {}); d('gg_kelopakA', q(E, xform([0, 0, 0], { rz: s * 0.52 * p.marah * buka, rx: atas }))); d('gg_kelopakB', q(E, xform([0, 0, 0], { rx: bawah })));
    const al = q(R.kepala, xform([s * lerp(0.56, 0.40, p.marah), lerp(1.01, 0.90, p.marah), lerp(0.74, 1.30, p.marah)], { ry: s * lerp(1.25, 1.30, p.marah), rx: lerp(-0.02, -0.42, p.marah), s: [0.8, lerp(0.6, 0.8, p.marah), lerp(0.8, 1, p.marah)] })); d('gg_alis', al);
  }
  if (p.lidah > 0.01) { // slides out of the mouth, then curls up at the tip
    let o = [0, 0.02, 0.9], a = -0.02; const n = 7, L = clamp(p.lidah), out = 1.5 + 2.6 * L, step = out / n;
    for (let i = 0; i <= n; i++) { const w = 1.35 * Math.min(1, 0.5 + L) * (1 - 0.05 * i), m = q(R.rahang, xform(o, { rx: a, ry: Math.sin(t * 5 - i * 0.5) * 0.10 * L * (i / n) })); d(i < n ? 'gg_lidah' : 'gg_lidahUjung', q(m, xform([0, 0, 0], { s: [w, w, i < n ? step / 0.5 : 1.25 * w] })), {}); o = add(o, [0, -Math.sin(a) * step, Math.cos(a) * step]); a += o[2] > 2.6 ? 0.34 * L * (i < n - 3 ? 1 : -1.5) + Math.sin(t * 5) * 0.05 : -0.02; }
  }
  // sail leaves: pairs along the back, single ones on the tail
  const ny = clamp(p.nyala) * (0.86 + 0.14 * Math.sin(t * 11)), sir = clamp(p.sirip);
  if (sir > 0.01) {
    const rk = clamp(p.rakit);
    const cetak = (o, z, up, size, i) => { // printed out of light, then docked with a flash
      const n = i / 10, form = sm(0.02 + n * 0.22, 0.26 + n * 0.22, rk), solid = sm(0.12 + n * 0.22, 0.36 + n * 0.22, rk), a = 0.60 + n * 0.20, dock = clamp((rk - a) / 0.16), jauh = 1 - dock * dock * dock; if (form < 0.01) return;
      const c = add(add(o, unit(z), 2.1 * jauh), [0, Math.sin(t * 2.2 + i) * 0.07 * jauh, 0]), panas = 1 - sm(0.40 + n * 0.12, 0.60, rk) * 0.75, kilat = Math.exp(-(((rk - a - 0.17) / 0.035) ** 2));
      if (solid > 0.02) d('gg_daun', bingkai(c, z, up, [size * 0.985, size * 0.985, size * solid]), tint);
      glow('gg_daunNyala', bingkai(c, z, up, [size * 1.02, size * 1.02, size * form]), (dock < 1 ? 1.5 * panas : 0) + 2.2 * kilat);
      if (shadow) return;
      const S = Math.hypot(base[0], base[1], base[2]), W = (v) => titik(base, v);
      if (form < 0.99) life.halo(draw, ...W(add(c, unit(z), size * form)), 0.28 * S, 0.7, [0.45, 0.82, 1]);
      if (kilat > 0.03) { life.halo(draw, ...W(o), 0.9 * S, 1.1 * kilat, [0.35, 0.75, 1]); life.halo(draw, ...W(o), 0.35 * S, 1.6 * kilat, [0.9, 0.97, 1]); }
    };
    const daun = (o, z, up, size, i) => { if (rk < 0.999) { cetak(o, z, up, size, i); return; } const u = clamp(sir * 1.7 - i * 0.09), k = size * (u < 1 ? u * (1 + 0.35 * Math.sin(u * Math.PI)) : 1); if (k < 0.02) return; const m = bingkai(o, z, up, [k, k, k]); d('gg_daun', m, tint); glow('gg_daunNyala', m, ny * 1.25); if (ny > 0.05 && !shadow && i % 2 === 0) { const c = titik(q(base, m), [0, 0, 0.6]), r = Math.hypot(base[0], base[1], base[2]) * size * 1.15; life.halo(draw, ...c, r, 0.22 * ny, [0.16, 0.5, 1]); } };
    [[-0.05, 1.10], [0.62, 1.42], [1.32, 1.78], [2.02, 1.92], [2.68, 1.66], [3.24, 1.22]].forEach(([y, z], i) => { for (const s of [-1, 1]) daun(titik(T, [s * 0.30, y, -tabel(PUNGGUNG, y) * 0.93]), arah(R.T, [s * 0.62, 0.46, -0.80]), arah(R.T, [0, 1, 0.5]), z, 5 - i); });
    for (let i = 1; i < 7; i++) { const o = R.ekor[i], v = sub(R.ekor[i + 1], o); daun(add(o, [0, ekorR(i) * 0.9, 0]), add([0, 1, 0], unit(v), 0.35), v, 1.28 - i * 0.13, 4 + i); }
  }
  const pr = clamp(p.perut) * (0.82 + 0.18 * Math.sin(t * 8));
  if (pr > 0.01 && !shadow) { glow('gg_perutNyala', T, pr * 1.0); const s = Math.hypot(base[0], base[1], base[2]); life.halo(draw, ...titik(q(base, R.T), [0, 0.95, 1.55]), 1.9 * s, 0.30 * pr, [0.2, 0.62, 1]); }
}

export function drawIsiGorgara(c, base, pose = {}, t = 0) { gambarIsi(c, base, rangka(pose, t), t, { q, bingkai, titik, arah, sub, add, pas, xform }); }

export function titikGorgara(base, pose = {}, t = 0, nama = 'kepala') {
  const R = rangka(pose, t), m = { mulut: [R.rahang, [0, 0.10, 2.55]], tenggorok: [R.kepala, [0, -0.12, 0.95]], perut: [R.T, [0, 0.95, 1.70]], punggung: [R.T, [0, 1.9, -1.3]], kepala: [R.kepala, [0, 0.6, 0.6]], mata: [R.kepala, MATA[0]], kaki: [mat4.identity(), [0, 0, 1]] }[nama];
  if (!m) throw new Error(`titikGorgara: "${nama}" tidak ada`);
  return titik(q(base, m[0]), m[1]);
}
export function arahMulut(base, pose = {}, t = 0) { const p = { ...POSE_GORGARA, ...pose }; return unit(arah(q(base, rangka(pose, t).kepala), [0, -Math.sin(0.22 * clamp(p.mulut)), 1])); }

/** The animal it all started with: on four legs, 2.6 units long, nose towards +z. langkah counts strides of 0.55 units. */
export function drawKomodo({ draw, mesh }, base, { langkah = 0, toleh = 0, lidah = 0 } = {}, t = 0) {
  const d = (k, m) => draw(mesh[k], q(base, m)), jl = sm(0, 0.3, langkah), w = Math.sin(langkah * Math.PI * 2), B = xform([0, 0.40 + Math.sin(t * 1.6) * 0.004, 0], { ry: w * 0.10 * jl });
  d('km_badan', B);
  const N = titik(B, [0, 0.02, 0.42]), yaw = toleh * 0.5 - w * 0.06 * jl, H = add(N, [Math.sin(yaw) * 0.19, 0.075, Math.cos(yaw) * 0.19]); d('km_leher', bingkai(N, sub(H, N), [0, 1, 0], [1, 1, pas(N, H, 0.17)]));
  const K = xform(add(H, [0, -0.02, 0]), { ry: toleh, rx: 0.10 + Math.sin(t * 0.9) * 0.05 }), z = (o) => o.map((v) => v * KM.S); d('km_kepala', K); d('km_rahang', q(K, xform(z(RAHANG), { rx: 0.03 + 0.10 * lidah })));
  const [mp, md, mr] = MATA, kedip = Math.abs(((t + 1.1) % 3.1) - 0.12) < 0.09;
  for (const s of [-1, 1]) { const E = q(K, bingkai(z([s * mp[0], mp[1], mp[2]]), [s * md[0], md[1], md[2]], [0, 1, 0], mr * 0.9)); d('km_mata', E); d('km_kelopak', q(E, xform([0, 0, 0], { rx: kedip ? 1.1 : -0.42 }))); }
  if (lidah > 0.02) d('km_lidah', q(K, xform(z([0, -0.08, 2.3]), { rx: 0.10 + Math.sin(t * 9) * 0.22 * lidah, s: [1, 1, lidah] })));
  for (const [s, zz, ph] of [[1, 0.30, 0], [-1, 0.30, 0.5], [1, -0.30, 0.5], [-1, -0.30, 0]]) {
    const f = ((langkah + ph) % 1 + 1) % 1, st = 0.62, u = f < st ? 0.5 - f / st : (f - st) / (1 - st) - 0.5, up = f < st ? 0 : Math.sin(((f - st) / (1 - st)) * Math.PI), h = titik(B, [s * 0.15, -0.03, zz]);
    const [k, a] = tekuk(h, [s * 0.37, 0.05 + up * 0.07 * jl, zz + 0.05 + u * 0.55 * st * jl], KM.PAHA, KM.BETIS, [s * 0.7, 1, zz > 0 ? -0.4 : 0.4]); d('km_paha', bingkai(h, sub(k, h), [0, 1, 0.01])); d('km_betis', bingkai(k, sub(a, k), [s, 0.3, 0.01])); d('km_kaki', xform([a[0], a[1] - 0.05, a[2]], { ry: s * 0.45, rx: up * 0.4 * jl }));
  }
  let P = titik(B, [0, 0.0, -0.46]), a0 = Math.PI + w * 0.10 * jl;
  for (let i = 0; i < KM.EKOR; i++) { const L = KM.ekorL, r = KM.ekorR(i + 1), y = r + (0.38 - r) * Math.max(0, 1 - (i + 1) / 6.5) ** 1.5, dy = clamp(y - P[1], -L * 0.7, L * 0.5), n0 = P; a0 += 0.05 + 0.07 * Math.sin(t * 1.4 - i * 0.6) - w * 0.10 * jl * Math.cos(i * 0.6); const h = Math.sqrt(L * L - dy * dy); P = [P[0] + Math.sin(a0) * h, P[1] + dy, P[2] + Math.cos(a0) * h]; d(`km_ekor${i}`, bingkai(n0, sub(P, n0), [0, 1, 0])); }
}
