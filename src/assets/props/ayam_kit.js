// Mom: the chicken, plus the T-Rex egg and the food. 1 unit = 1 metre: hen 0.42 tall, 0.40 long, feet at y = 0, facing +z. Egg 0.56 tall (taller than her), standing on y = 0.
// CONTRACT (keep names and meaning; worlds rely on it)
//   drawAyam({ draw, mesh, life, shadow }, base, pose, t)      hen
//   titikAyam(base, pose, t, 'kepala' | 'paruh' | 'mata' | 'punggung' | 'perut' (brooding contact point) | 'bawahSayap' (pocket under the raised LEFT wing, her +x side)) -> world [x, y, z]
//   drawTelur({ draw, mesh, life, shadow }, base, { retak, goyang, buka, cahaya }, t)
//   meshes usable directly by worlds: ay_telurRingan (cheap whole egg for crowds of 40), ay_telurMangkuk (cheap open bottom half), ay_jagung (single kernel), ay_tumpukJagung (0.5 wide heap), ay_steik (raw T-bone 0.34 long), ay_tulang (bare bone), ay_piring (plate, 0.46), ay_mangkukJagung (bowl of corn, 0.30)
// Extra: puncakTelur(base, pose, t) = top of the (rocking) egg; tinggiTelur(pose); dudukDi(titik, pose, t, hadap, s) = base matrix that puts her belly exactly on a point.
// Sitting on the egg:  drawAyam(ctx, dudukDi(puncakTelur(eggBase, egg, t), hen, t, hadap), hen, t)   with hen = { duduk: 1, ... }
// Shapes: ayam_bentuk.js, telur_bentuk.js, pakan_bentuk.js.
import { mat4 } from '../../engine/math.js';
import { xform } from './life.js';
import { BENTUK_AYAM, MATA, PAHA, PERUT, SAYAP, TULANG } from './ayam_bentuk.js';
import { TELUR_MESHES, gambarTelur, puncakTelur, tinggiTelur } from './telur_bentuk.js';
import { PAKAN_MESHES } from './pakan_bentuk.js';
export { puncakTelur, tinggiTelur };

export const POSE_AYAM = {
  langkah: 0,   // walk cycle: 1 = left + right step, head bobs twice. Both feet are on the ground at every multiple of 0.5: stop there
  toleh: 0,     // head yaw, radians (+ = her left)
  miring: 0,    // -1..1 head tilt (+ = crown towards her left, +x)
  tunduk: 0,    // -1 looks up .. 1 pecks the ground
  paruh: 0,     // 0..1 beak open (cluck)
  mata: 1,      // 0 closed .. 1 open
  marah: 0,     // 0..1 death glare, neck feathers and tail puffed up
  sayapKiri: 0, // 0..1 raises the left wing (her +x side) like a little roof
  sayapKanan: 0,
  duduk: 0,     // 0..1 brooding, legs folded, feathers spread
  napas: 0,     // 0..1 progress of one big sigh (chest up, then slump); 0 and 1 are both the rest pose
  lompat: 0,    // 0..1 bounced into the air, wings flap (1 = 0.25 up)
  getar: 0,
};
export const POSE_TELUR = { retak: 0, goyang: 0, buka: 0, cahaya: 0 }; // cracks spread | rocks | top shell lifts off in pieces, inside empty and visible | warm light from within
/** Metres she travels per 1 of `langkah` (scale 1): move `base` by this much and the feet stay planted. */
export const JARAK_AYAM = 0.3;
export const AYAM_MESHES = { ...BENTUK_AYAM, ...TELUR_MESHES, ...PAKAN_MESHES };

const q = mat4.multiply, { sin, cos, PI, abs, max, min, hypot, floor } = Math, clamp = (v, a = 0, b = 1) => max(a, min(b, v)), sm = (a, b, v) => { const u = clamp((v - a) / (b - a)); return u * u * (3 - 2 * u); };
const lerp = (a, b, k) => a + (b - a) * k, mix3 = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = hypot(...a) || 1; return a.map((v) => v / l); };
const titik = (m, [x, y, z]) => [0, 1, 2].map((r) => m[r] * x + m[4 + r] * y + m[8 + r] * z + m[12 + r]), arah = (m, [x, y, z]) => [0, 1, 2].map((r) => m[r] * x + m[4 + r] * y + m[8 + r] * z);
/** Matrix at o: +z along Z, +y leaning to `up`; mx = -1 mirrors x (right-hand parts). */
function bingkai(o, Z0, up, s = 1, mx = 1) { const Z = unit(Z0), X = unit(cross(up, Z)), Y = cross(Z, X), S = Array.isArray(s) ? s : [s, s, s], m = new Float32Array(16); for (let r = 0; r < 3; r++) { m[r] = X[r] * S[0] * mx; m[4 + r] = Y[r] * S[1]; m[8 + r] = Z[r] * S[2]; m[12 + r] = o[r]; } m[15] = 1; return m; }
function lutut(a, c, l1, l2, pole) { let d = sub(c, a), D = hypot(...d); D = clamp(D, 0.03, (l1 + l2) * 0.995); const u = unit(d), k = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(max(0, l1 * l1 - k * k)), P = unit(add(pole, u, -dot(pole, u))); return add(add(a, u, k), P, h); }
const bez = (P, s) => { const r = 1 - s; return [0, 1, 2].map((i) => r * r * r * P[0][i] + 3 * r * r * s * P[1][i] + 3 * r * s * s * P[2][i] + s * s * s * P[3][i]); };
const PINGGUL = 0.214;

/** Every joint of the pose in her own space (multiply by base to place it). */
export function rangkaAyam(pose, t = 0) {
  const p = { ...POSE_AYAM, ...pose }, dud = sm(0, 1, p.duduk), mar = clamp(p.marah), lom = max(0, p.lompat), udara = sm(0, 0.35, lom), jalan = sm(0, 0.3, abs(p.langkah)) * (1 - dud) * (1 - udara), fase = p.langkah;
  const n = clamp(p.napas), tarik = n < 0.46 ? sm(0, 0.36, n) : 1 - sm(0.46, 0.60, n), kempis = sm(0.46, 0.68, n) * (1 - sm(0.80, 1, n)), kepak = udara * sin(t * 27);
  const J = p.getar * 0.006 + mar * 0.0006, G = [sin(t * 57) * J, abs(sin(t * 63)) * J * 0.5, sin(t * 49 + 1) * J], isi = sin(t * 2.1) * 0.5 + 0.5, peck = max(0, p.tunduk), naik = max(0, -p.tunduk);
  const ayun = sin(fase * PI * 2), bob = -0.004 * cos(fase * PI * 4) * jalan, angkat = 0.25 * lom;
  const tinggi = lerp(PINGGUL, 0.142, dud) + bob + 0.006 * tarik - 0.014 * kempis * (1 - dud * 0.6) - 0.022 * peck * (1 - dud) + 0.008 * mar * (1 - dud);
  const T = xform([G[0] + ayun * 0.006 * jalan, tinggi + angkat + G[1], G[2] + 0.004 * mar], { rx: -0.05 + (0.50 * peck - 0.10 * naik) * (1 - dud * 0.75) - 0.15 * mar * (1 - dud * 0.6) - 0.10 * tarik + 0.10 * kempis - 0.12 * udara, rz: -ayun * 0.05 * jalan, ry: ayun * 0.04 * jalan });
  const kembang = 1.075 + 0.10 * mar + 0.05 * tarik - 0.05 * kempis + 0.006 * isi;
  const BS = q(T, xform([0, 0, 0], { s: [kembang * lerp(1, 1.20, dud), kembang * lerp(1, 0.94, dud) * (1 + 0.03 * tarik), kembang * lerp(1, 1.08, dud) * (1 + 0.02 * mar)] }));
  const R = { p, T, BS, dud, mar, kepak, udara, tarik, kempis, kaki: [], sayap: [], leher: [], ekor: [] };

  // head: the target moves on an arc between looking up, resting and pecking; while walking it holds still, then thrusts
  const u2 = ((fase * 2) % 1 + 1) % 1, dorong = (u2 < 0.62 ? 0.5 - u2 / 0.62 : -0.5 + sm(0.62, 1, u2)) * 0.034 * jalan;
  const H0 = [0, 0.362, 0.110], H1 = [0, 0.078 + 0.10 * dud, 0.243 + 0.01 * dud], Hm = [0, 0.285, 0.235], pk = peck, r = 1 - pk;
  let H = [0, 1, 2].map((i) => r * r * H0[i] + 2 * r * pk * Hm[i] + pk * pk * H1[i]);
  const w = 1 - pk;
  H = add(H, [G[0] * 0.5 + ayun * 0.003 * jalan, (lerp(PINGGUL, 0.142, dud) - PINGGUL) * w + bob * 0.4 + angkat + G[1] - 0.022 * dud * w + 0.014 * naik + 0.016 * tarik - 0.036 * kempis - 0.026 * mar * w + 0.012 * udara, dorong - 0.022 * naik + 0.034 * mar * w - 0.006 * tarik + 0.022 * kempis + G[2] * 0.5]);
  const sentak = sin(t * 0.9) > 0.55 ? 0.05 : sin(t * 0.63 + 2) > 0.6 ? -0.04 : 0, diam = (1 - mar) * w; // tiny idle look-abouts
  const pitch = 1.22 * pk * (1 - 0.35 * dud) - 0.72 * naik + 0.20 * mar * w - 0.20 * tarik + 0.42 * kempis - 0.10 * udara - 0.10 * p.paruh * w, yaw = p.toleh + sentak * diam;
  R.K = xform(H, { ry: yaw, rx: pitch, rz: -p.miring * 0.62 + sentak * 0.6 * diam });
  // neck
  const N0 = titik(BS, [0, 0.022, 0.074]), top = titik(R.K, [0, -0.008, -0.010]), jauh = hypot(...sub(top, N0)), keluar = arah(T, unit([0, 0.92, 0.34 + 0.5 * pk])), turun = arah(R.K, unit([0, -1, -0.42 - 0.35 * pk]));
  const P = [N0, add(N0, keluar, jauh * 0.36), add(top, turun, jauh * 0.36), top], M = 8, depan = arah(xform([0, 0, 0], { ry: 0 }), [0, 0, 1]);
  for (let i = 0; i < M; i++) {
    const s = 0.03 + (i / (M - 1)) ** 1.15 * 0.89, c = bez(P, s), d = unit(sub(bez(P, s - 0.05), bez(P, s + 0.05))), g = lerp(2.05, 1.0, s ** 0.62), ruff = mar * sin(PI * clamp(s * 0.95 + 0.1)) ** 0.8;
    const side = arah(xform([0, 0, 0], { ry: yaw * s * 0.8 }), [0, 0, 1]), up = abs(dot(side, d)) > 0.96 ? [0, 1, 0] : side, wid = g * (1 + (0.45 + 0.25 * s) * ruff + 0.06 * tarik + 0.10 * dud * (1 - s)), long = lerp(1.15, 0.86, s) * (1 - 0.30 * ruff) * clamp(jauh / 0.10, 0.85, 1.5);
    R.leher.push(q(bingkai(c, d, up, [wid, wid * (1 - 0.08 * ruff), long]), xform([0, 0, 0], { rz: (i % 2) * 0.19 })));
  }
  // legs
  for (const s of [-1, 1]) {
    const f = ((fase + (s > 0 ? 0 : 0.5)) % 1 + 1) % 1, tum = f < 0.6, v = tum ? f / 0.6 : (f - 0.6) / 0.4, z = (tum ? 0.09 - 0.18 * v : -0.09 + 0.18 * sm(0, 1, v)) * jalan, y = tum ? 0 : sin(PI * v) * 0.040 * jalan;
    const pinggul = titik(T, [s * 0.043, -0.030, -0.014]), tumit = tum ? sm(0.86, 1, v) * 0.35 * jalan : sin(PI * min(1, v * 1.15)) * 0.9 * jalan;
    let F = [s * lerp(0.047, 0.040, jalan), 0.0125 + y, z + 0.006], tilt = tumit;
    const gantung = titik(T, [s * 0.050, -0.166, -0.020 + 0.012 * s * sin(t * 15)]);
    F = mix3(F, gantung, sm(0.03, 0.30, lom)); tilt = lerp(tilt, 0.85 + 0.25 * sin(t * 15 + s), udara);
    F = mix3(F, titik(T, [s * 0.058, PERUT * 1.01 + 0.004, 0.104]), dud * (1 - udara)); tilt = lerp(tilt, 0.42, dud * (1 - udara));
    const lt = lutut(pinggul, F, PAHA, TULANG, [s * 0.10, 0.05, -1]);
    R.kaki.push({ paha: bingkai(pinggul, sub(lt, pinggul), [0, 0.3, 1]), betis: bingkai(lt, sub(F, lt), [0, 0.2, 1], [1, 1, hypot(...sub(F, lt)) / TULANG]), cakar: xform(F, { rx: tilt, ry: s * lerp(0.10, 0.28, dud) }) });
  }
  // wings: folded on the flank -> little roof. Built for the left (+x) side, then mirrored
  for (const s of [-1, 1]) {
    const mau = clamp(s > 0 ? p.sayapKiri : p.sayapKanan), a = clamp(max(sm(0, 1, mau), udara * (0.62 + 0.36 * kepak))), kesal = mar * (1 - a) * (1 - 0.6 * dud), sg = (v) => [v[0] * s, v[1], v[2]];
    const Zt = [mix3(mix3([-0.10, -0.16, -1], [0.30, -0.40, -0.86], kesal), [0.12, -0.20, -1], dud * 0.5), [0.86, 0.56, 0.16]], Yt = [mix3([1, 0.32, -0.12], [0.92, 0.42, 0.10], kesal), [-0.52, 0.84, 0.10]], Zm = [0.62, 0.10, -0.70], Ym = [0.35, 0.92, 0.42];
    const lew = (A) => (a < 0.5 ? mix3(unit(A[0]), unit(A[2]), a * 2) : mix3(unit(A[2]), unit(A[1]), a * 2 - 1)), Z = unit(lew([Zt[0], Zt[1], Zm])), Y = unit(lew([Yt[0], Yt[1], Ym]));
    const O = titik(BS, [s * lerp(0.082, 0.070, a), lerp(0.030, 0.050, a), 0.052]), Wd = arah(T, sg(Z)), Wu = arah(T, sg(Y)), besar = lerp(1, 1.14, a) * (1 + 0.05 * mar), W = bingkai(O, Wd, Wu, besar, s), bulu = [];
    const buka = clamp(a * 1.1 + kesal * 0.36), N = 9;
    for (let i = 0; i < N; i++) {
      const k = i / (N - 1), ang = lerp(lerp(-0.05, 0.13, k), lerp(-0.22, 1.62, k ** 0.92), buka), akar = [lerp(-0.012, 0.026, k), -0.0035 - 0.0013 * i, lerp(SAYAP - 0.018, 0.022, k) - 0.016 * (1 - buka) * (1 - k)], jatuh = lerp(0.03, 0.20 + 0.10 * k, a);
      bulu.push(q(W, bingkai(akar, [sin(ang), -jatuh, cos(ang)], [0, 1, 0], [1, 1, lerp(1.0, 0.86, k) * lerp(0.82, 1, buka)])));
    }
    R.sayap.push({ W, bulu, a, s });
  }
  // tail: a tent of quills at rest, a full fan when angry
  const E0 = titik(BS, [0, 0.050, -0.106]), el = 0.86 + 0.42 * mar + 0.10 * naik - 0.16 * kempis + 0.10 * tarik - 0.25 * dud * (1 - mar) + 0.03 * sin(fase * PI * 4) * jalan, lebar = 0.52 + 0.95 * mar + 0.10 * udara, NE = 11;
  const U = arah(T, [0, sin(el), -cos(el)]), X = arah(T, [1, 0, 0]), Fz = arah(T, [0, cos(el), sin(el)]);
  for (let lapis = 0; lapis < 2; lapis++) for (let i = 0; i < NE - lapis * 2; i++) {
    const m = NE - lapis * 2, k = (i / (m - 1)) * 2 - 1, th = k * lebar * (lapis ? 0.92 : 1), d = add(add(U.map((v) => v * cos(th)), X, sin(th)), Fz, -(1 - mar) * abs(k) * 0.42), o = add(add(E0, X, k * 0.020), Fz, 0.004 * (1 - abs(k)) + lapis * 0.008);
    R.ekor.push([lapis, bingkai(o, add(d, Fz, lapis * 0.16), add(Fz, X, k * (1 - mar) * 0.9), [1 + 0.15 * mar, 1, (1 - 0.20 * k * k) * (1 + 0.16 * mar)])]);
  }
  // eyes
  const kedip = mar > 0.4 ? 0 : max(0, 1 - abs(((t + 1.3) % 3.7) - 1.85) / 0.075), lihat = clamp(p.mata * (1 - kedip) * (1 - 0.55 * kempis) * (1 - 0.15 * dud));
  R.mata = [-1, 1].map((s) => ({ s, o: [MATA[0] * s, MATA[1], MATA[2]], ry: s * lerp(0.40, 0.10, mar), atas: lerp(-0.16, lerp(0.86 + 0.30 * udara, 0.33, mar), lihat), bawah: lerp(-0.16, lerp(-0.92, -0.50, mar), lihat), roll: s * (lerp(-0.06, 0.44, mar) - 0.28 * kempis) }));
  return R;
}

export function drawAyam({ draw, mesh }, base, pose = {}, t = 0) {
  const R = rangkaAyam(pose, t), { p, mar, dud } = R, d = (n, m) => draw(mesh[n], q(base, m)), K = R.K;
  d('ay_badan', R.BS);
  if (dud > 0.02) { const k = lerp(0.55, 1, dud), lift = (1 - dud) * 0.035; d('ay_rok', q(R.T, xform([0, lift, 0.004], { s: [k * (1.10 + 0.06 * mar), k, k * 1.08] }))); }
  for (const m of R.leher) d('ay_kalung', m);
  for (const [l, m] of R.ekor) d(l ? 'ay_buluTutup' : 'ay_buluEkor', m);
  for (const k of R.kaki) { d('ay_paha', k.paha); d('ay_betis', k.betis); d('ay_cakar', k.cakar); }
  for (const w of R.sayap) { d('ay_sayap', w.W); for (const m of w.bulu) d('ay_buluSayap', m); }
  d('ay_kepala', q(K, xform([0, 0, 0], { s: 1 + 0.05 * mar })));
  const buka = clamp(p.paruh + 0.35 * R.kempis), goy = sin(t * 5.3) * 0.05 + sin(p.langkah * PI * 4) * 0.16 + sin(t * 31) * 0.10 * clamp(p.getar + R.udara);
  d('ay_paruhAtas', q(K, xform([0, 0, 0], { rx: -0.12 * buka }))); d('ay_paruhBawah', q(K, xform([0, -0.0065, 0.030], { rx: 0.05 + 0.62 * buka })));
  d('ay_jengger', q(K, xform([0, 0.0345, -0.001], { rz: goy * 0.5, s: [1, 1 + 0.10 * mar, 1] })));
  for (const s of [-1, 1]) d('ay_pial', q(K, xform([s * 0.0085, -0.0185, 0.0285 - 0.004 * buka], { rx: -max(-0.7, min(0.9, (0.9 * max(0, p.tunduk) - 0.5 * max(0, -p.tunduk)))) + goy, rz: s * 0.16 + goy * 0.8 })));
  for (const e of R.mata) {
    const E = q(K, xform(e.o, {})), roll = xform([0, 0, 0], { ry: e.s * 0.42, rz: e.roll });
    d('ay_bola', q(E, xform([0, 0, 0], { ry: e.ry, rx: 0.02 + 0.05 * mar })));
    d('ay_kelopak', q(q(E, roll), xform([0, 0, 0], { rx: -(e.atas + PI / 2) }))); d('ay_kelopak', q(q(E, xform([0, 0, 0], { ry: e.s * 0.42, rz: -e.roll * 0.35 })), xform([0, 0, 0], { rx: -(e.bawah - PI / 2), s: 0.985 })));
    const br = xform([0, lerp(0.0190, 0.0128, mar) - 0.003 * R.kempis, lerp(0.0015, 0.0045, mar)], { rx: lerp(-0.25, 0.10, mar), s: [e.s, 1, 1].map((v) => v * (1 + 0.15 * mar)) });
    d('ay_alis', q(q(E, roll), br));
  }
}

export function titikAyam(base, pose = {}, t = 0, nama = 'kepala') {
  const R = rangkaAyam(pose, t);
  if (nama === 'bawahSayap') { const w = R.sayap[1]; return titik(q(base, w.W), [lerp(0.004, 0.022, w.a), lerp(-0.012, -0.050, w.a), lerp(0.055, 0.080, w.a)]); }
  const [m, v] = { kepala: [R.K, [0, 0, 0]], paruh: [R.K, [0, -0.015, 0.074]], mata: [R.K, [MATA[0], MATA[1], MATA[2] + 0.017]], punggung: [R.BS, [0, 0.088, -0.03]], perut: [R.BS, [0, PERUT, 0.005]] }[nama] || (() => { throw new Error(`titikAyam: "${nama}" tidak ada`); })();
  return titik(q(base, m), v);
}
/** Base matrix that puts her belly exactly on a world point (egg top, nest, head of the baby), facing `hadap`, scale s. */
export function dudukDi(tujuan, pose = {}, t = 0, hadap = 0, s = 1) {
  const o = titikAyam(xform([0, 0, 0], { ry: hadap, s }), { ...pose, getar: 0, lompat: 0 }, t, 'perut');
  return xform(sub(tujuan, o), { ry: hadap, s });
}
export function drawTelur(ctx, base, pose = {}, t = 0) { gambarTelur(ctx, base, { ...POSE_TELUR, ...pose }, t); }
