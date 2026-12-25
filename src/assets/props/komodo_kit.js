// Komodo dragon, hatchling to 3 m adult. Origin on the ground under the belly, facing +z, scale 1 = 3 m. Spread KOMODO2_MESHES into `meshes`.
//   drawKomodo2({ draw, mesh }, base, pose, t)      langkahDari(maju, skala, lari) = `langkah` for a distance walked, so feet stay planted
//   titikKomodo2(base, pose, t, 'moncong' | 'mulut' | 'kepala' | 'perut' | 'punggung' | 'ekor' | 'kaki0'..'kaki3') -> world point
import { mat4 } from '../../engine/math.js';
import { xform } from './life.js';
import { clamp, sm } from './gorgara_bentuk.js';
import { BENTUK_KOMODO2, KD, KP, MATA, RAHANG, WARNA_DEWASA } from './komodo_bentuk.js';

export const KOMODO2_MESHES = BENTUK_KOMODO2;
export const POSE_KOMODO2 = {
  langkah: 0,  // walk cycle; use langkahDari()
  putar: 0,    // -1..1 the steps turn the body on the spot instead of walking (PUTAR_LANGKAH rad per cycle)
  lari: 0,     // 0 walking .. 1 sprinting (longer strides, body off the ground)
  toleh: 0,    // head yaw, radians (+ = to its left, +x)
  tunduk: 0,   // -1 head high .. 1 nose on the ground
  mulut: 0,    // 0 closed .. 1 wide open
  lidah: 0,    // 0..1 forked tongue, flicking
  mata: 1,     // 0 closed .. 1 open
  marah: 0,    // 0..1 upper lids press down
  perut: 0,    // 0..1 stuffed belly
  rebah: 0,    // 0 standing .. 1 lying on its belly
  tegak: 0,    // 0..1 rears up on its hind legs, front claws scratching
  guling: 0,   // roll about the long axis, radians
  kotor: 0,    // 0..1 covered in dung
  usia: 1,     // 0 hatchling (bright, big head and eyes) .. 1 adult; the skins change colour gradually
  getar: 0,    // 0..1 shiver or strain
  ekor: 0,     // tail swing, radians per segment
};
const KOTOR = [0.105, 0.060, 0.028];
const q = mat4.multiply, lerp = (a, b, k) => a + (b - a) * k, mix3 = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), sub = (a, b) => a.map((v, i) => v - b[i]);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
const titik = (m, [x, y, z]) => [0, 1, 2].map((r) => m[r] * x + m[4 + r] * y + m[8 + r] * z + m[12 + r]);
/** Matrix at o: +z along `z`, +y leaning towards `up`. */
export function bingkai(o, z, up, s = 1) { const Z = unit(z), X = unit(cross(up, Z)), Y = cross(Z, X), S = Array.isArray(s) ? s : [s, s, s], m = new Float32Array(16); for (let r = 0; r < 3; r++) { m[r] = X[r] * S[0]; m[4 + r] = Y[r] * S[1]; m[8 + r] = Z[r] * S[2]; m[12 + r] = o[r]; } m[15] = 1; return m; }
function tekuk(a, c, l1, l2, pole) { let d = sub(c, a), D = Math.hypot(...d); const M = (l1 + l2) * 0.995; if (D > M) { c = add(a, d, M / D); d = sub(c, a); D = M; } const u = unit(d), k = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - k * k)), P = unit(add(pole, u, -dot(pole, u))); return [add(add(a, u, k), P, h), c]; }

const PANJANG = (lari) => lerp(0.62, 1.05, lari), TAPAK = (lari) => lerp(0.62, 0.40, lari);
export const PUTAR_LANGKAH = 0.9;
export const langkahDari = (maju, skala = 1, lari = 0) => maju / (PANJANG(clamp(lari)) * skala);

function rangka(pose, t) {
  const p = { ...POSE_KOMODO2, ...pose }, L = clamp(p.lari), gerak = sm(0, 0.12, Math.abs(p.langkah)), w = Math.sin(p.langkah * Math.PI * 2), gul = sm(0, 0.35, Math.abs(p.guling)) * sm(0, 0.35, Math.abs(Math.PI * 2 * Math.round(Math.abs(p.guling) / (Math.PI * 2)) - Math.abs(p.guling)) + (Math.abs(p.guling) > 0.4 && Math.abs(p.guling) < 5.9 ? 1 : 0)), reb = sm(0, 1, p.rebah);
  const g = 0.010 * p.getar, muda = 1 - clamp(p.usia), H0 = lerp(0.37 + 0.02 * L + 0.09 * p.perut, 0.185 + 0.10 * p.perut, reb) + Math.sin(t * 1.7) * 0.004 + Math.abs(w) * 0.022 * gerak * (0.4 + L);
  const R = { p, muda, kaki: [], ekor: [], leher: [] }, th = 1.02 * sm(0, 1, p.tegak), M = xform([Math.sin(t * 57) * g, H0 + 0.36 * Math.sin(th), Math.sin(t * 49 + 1) * g - 0.36 * (1 - Math.cos(th))], { ry: w * lerp(0.11, 0.17, L) * gerak, rz: -w * 0.05 * gerak, rx: -0.03 * L + 0.02 * reb - th }); R.B = M;
  // legs
  for (const [s, z0, ph] of [[1, 0.36, 0], [-1, 0.36, 0.5], [1, -0.36, 0.5], [-1, -0.36, 0]]) {
    const st = TAPAK(L), f = ((p.langkah + ph) % 1 + 1) % 1, u = f < st ? 0.5 - f / st : (f - st) / (1 - st) - 0.5, up = f < st ? 0 : Math.sin(((f - st) / (1 - st)) * Math.PI), h = titik(M, [s * 0.135, -0.035, z0]);
    let foot = [s * lerp(0.34 + 0.06 * p.perut, 0.43, reb), 0.045 + up * lerp(0.085, 0.14, L) * gerak, z0 + 0.04 + u * PANJANG(L) * st * gerak * (1 - Math.abs(p.putar)) + reb * (z0 > 0 ? 0.10 : -0.05)];
    if (p.putar) { const al = u * PUTAR_LANGKAH * st * p.putar, [x, y, z] = foot; foot = [x * Math.cos(al) + z * Math.sin(al), y, z * Math.cos(al) - x * Math.sin(al)]; }
    if (gul > 0) foot = mix3(foot, titik(M, [s * (0.36 + 0.03 * Math.sin(t * 11 + ph * 7)), -0.16 + 0.10 * Math.sin(t * 12 + ph * 6 + z0 * 4), z0 + 0.10 * Math.cos(t * 12 + ph * 6)]), gul);
    if (th > 0 && z0 > 0) foot = mix3(foot, titik(M, [s * 0.24, -0.26 - 0.04 * Math.sin(t * 9 + ph * 6), z0 + 0.22 + 0.10 * Math.sin(t * 9 + ph * 6)]), sm(0, 0.3, p.tegak));
    const pole = [s * 0.8, 0.9, z0 > 0 ? -0.55 : 0.45], [K, A] = tekuk(h, foot, KD.PAHA, KD.BETIS, pole); R.kaki.push({ h, K, A, pole, F: xform(A, { ry: s * (z0 > 0 ? 0.35 : 0.55), rx: up * 0.7 * gerak }) });
  }
  // neck and head
  const N = titik(M, [0, 0.020, 0.47]), td = p.tunduk, yaw = p.toleh - w * 0.10 * gerak, el = 0.42 - 0.95 * Math.max(0, td) - 0.75 * Math.min(0, td) - 0.20 * L - 0.28 * reb * (1 - Math.max(0, -td)) + 0.55 * th, LN = KD.LEHER * KD.leherL * 0.98;
  const e1 = lerp(el, 0.1, 0.35), arahN = (a, e) => [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)]; let P = N; R.leher.push(P);
  for (let i = 0; i < KD.LEHER; i++) { const k = (i + 1) / KD.LEHER; P = add(P, arahN(yaw * 0.62 * k, lerp(e1, el, k)), LN / KD.LEHER); R.leher.push(P); }
  const pitch = 0.10 + 0.42 * Math.max(0, td) + 0.52 * Math.min(0, td) - 0.30 * clamp(p.mulut) - 0.6 * th + Math.sin(t * 1.1) * 0.02, sk = KP * lerp(1, 1.36, muda);
  R.kepala = q(xform(P, { ry: yaw, rx: pitch, rz: 0.05 * Math.sin(t * 0.8) }), xform([0, 0, 0], { s: sk / KP })); R.sk = sk;
  R.rahang = q(R.kepala, xform(RAHANG.map((v) => v * KP), { rx: 0.012 + 0.72 * clamp(p.mulut) + 0.06 * clamp(p.lidah) }));
  // tail: leaves the pelvis, settles on the ground, swings against the walk
  P = titik(M, [0, 0.012, -0.50]); let a0 = Math.PI + w * 0.12 * gerak; const h0 = P[1]; R.ekor.push(P);
  for (let i = 0; i < KD.EKOR; i++) {
    const l = KD.ekorL, r = KD.ekorR(i + 1), alas = lerp(r + 0.01 + 0.16 * L * gerak, h0, gul), y = alas + (h0 - alas) * Math.max(0, 1 - (i + 1) / 7.5) ** 1.5, dy = clamp(y - P[1], -l * 0.7, l * 0.5);
    a0 += p.ekor + 0.05 * Math.sin(t * 1.4 - i * 0.55) - w * 0.10 * gerak * Math.cos(i * 0.55) - Math.sin(p.langkah * Math.PI * 2 - i * 0.6) * 0.05 * gerak; const k = Math.sqrt(l * l - dy * dy); P = [P[0] + Math.sin(a0) * k, P[1] + dy, P[2] + Math.cos(a0) * k]; R.ekor.push(P);
  }
  R.G = p.guling ? q(xform([0, 0.20, 0], { rz: p.guling }), xform([0, -lerp(0.20, H0, gul), 0])) : null;
  return R;
}
const regang = (a, c, L) => Math.max(0.05, Math.hypot(...sub(c, a)) / L);

export function drawKomodo2({ draw, mesh }, base0, pose = {}, t = 0) {
  const R = rangka(pose, t), p = R.p, base = R.G ? q(base0, R.G) : base0, tua = p.usia > 0.5, k = tua ? 'kd' : 'kb', baur = 1 - Math.abs(clamp(p.usia) * 2 - 1), kt = clamp(p.kotor);
  const tint = kt > 0.01 ? { tint: [...KOTOR, kt * 0.90] } : baur > 0.01 ? { tint: [...WARNA_DEWASA, baur * 0.92] } : {};
  const d = (n, m, o = tint) => draw(mesh[`${k}_${n}`], q(base, m), o);
  d('badan', R.B);
  const kenyang = clamp(p.perut, 0, 1.2); if (kenyang > 0.02) d('perut', q(R.B, xform([0, -0.045 - 0.075 * kenyang, -0.02], { s: [0.75 + 1.25 * kenyang, 0.80 + 0.95 * kenyang + 0.02 * Math.sin(t * 2.2), 0.80 + 0.25 * kenyang] })));
  for (let i = 0; i < KD.LEHER; i++) { const a = R.leher[i], c = R.leher[i + 1]; d(`leher${i}`, bingkai(a, sub(c, a), [0, 1, 0], [1, 1, regang(a, c, KD.leherL)])); }
  for (let i = 0; i < KD.EKOR; i++) d(`ekor${i}`, bingkai(R.ekor[i], sub(R.ekor[i + 1], R.ekor[i]), [0, 1, 0]));
  for (const { h, K, A, pole, F } of R.kaki) { d('paha', bingkai(h, sub(K, h), pole)); d('betis', bingkai(K, sub(A, K), pole)); d('kaki', F); }
  d('kepala', R.kepala); d('rahang', R.rahang);
  const kedip = Math.max(0, 1 - Math.abs(((t + 0.9) % 3.3) - 0.12) / 0.09), buka = clamp(p.mata) * (1 - kedip), [mp, md] = MATA, r = lerp(0.225, 0.31, R.muda) * KP, S = (o) => o.map((v) => v * KP), lid = kt > 0.3 ? KOTOR : tua ? [0.17, 0.135, 0.10] : [0.42, 0.36, 0.08];
  for (const s of [-1, 1]) {
    const E = q(base, q(R.kepala, bingkai(S([s * (mp[0] - 0.03 * R.muda), mp[1] - 0.02, mp[2]]), [s * md[0], md[1], md[2]], [0, 1, 0], r))), o = { tint: [...lid, 0.9] };
    draw(mesh.k_mata, E, {}); draw(mesh.k_kelopakA, q(E, xform([0, 0, 0], { rz: s * 0.55 * p.marah * buka, rx: lerp(0.42, lerp(-0.42, -0.70, R.muda) + 0.36 * p.marah, buka) })), o); draw(mesh.k_kelopakB, q(E, xform([0, 0, 0], { rx: lerp(-0.40, 0.68 - 0.30 * p.marah, buka) })), o);
  }
  if (p.lidah > 0.02) { const jl = clamp(p.lidah) * (0.72 + 0.28 * Math.sin(t * 7)); draw(mesh.k_lidah, q(base, q(R.rahang, xform(S([0, -0.02, 2.0]), { rx: -0.14 + 0.24 * Math.sin(t * 13) * p.lidah, ry: 0.12 * Math.sin(t * 5), s: [1.3, 1.3, Math.max(0.05, jl)] }))), {}); }
}

export function titikKomodo2(base0, pose = {}, t = 0, nama = 'kepala') {
  const R = rangka(pose, t), base = R.G ? q(base0, R.G) : base0, S = (o) => o.map((v) => v * KP);
  const m = { moncong: [R.kepala, S([0, 0.05, 3.0])], mulut: [R.kepala, S([0, -0.25, 1.9])], kepala: [R.kepala, S([0, 0.3, 1])], perut: [R.B, [0, -0.1, 0]], punggung: [R.B, [0, 0.14, 0]], ekor: [mat4.identity(), R.ekor[KD.EKOR]], ...Object.fromEntries(R.kaki.map((k, i) => [`kaki${i}`, [mat4.identity(), k.A]])) }[nama];
  if (!m) throw new Error(`titikKomodo2: "${nama}" tidak ada`);
  return titik(q(base, m[0]), m[1]);
}
