// The T-Rex egg: 0.56 tall, 0.40 wide, leathery-stony, standing on y = 0. Whole, cracking, opening. drawTelur() in ayam_kit.js is the way in.
// The shell is cut along fixed zigzag lines (rim, cap line, six meridians), so cracks, broken pieces and the bowl all share the same edges.
import { mat4 } from '../../engine/math.js';
import { xform } from './life.js';
import { mix, mul, rnd } from './parts.js';
import { noise } from './laut_kit.js';
import { kulit, sm, tabel, clamp } from './gorgara_bentuk.js';
import { lembar as lembar0 } from './ayam_bentuk.js';
const lembar = (b, nu, nv, f, mat) => lembar0(b, nu, nv, (u, v) => f(1 - u, v), mat); // round a standing axis: mirrored so the lit side is outside

const PI = Math.PI, q = mat4.multiply, NK = 6, SEK = PI / 3, TAHAP = 18, TEBAL = 0.93;
export const TINGGI_TELUR = 0.56, TINGGI_BIBIR = 0.275;
const KULITMAT = [0.62, 0, 0, 'batu'], DALAM = [0.70, 0.56, 0.44], PASIR = [0.53, 0.44, 0.27], ZAITUN = [0.25, 0.27, 0.15], UMBER = [0.115, 0.060, 0.030], KARATAN = [0.30, 0.150, 0.065], TEPI = [0.76, 0.68, 0.54];
const PR = [[0, 0], [0.012, 0.062], [0.05, 0.119], [0.12, 0.171], [0.21, 0.198], [0.29, 0.196], [0.38, 0.169], [0.46, 0.123], [0.52, 0.072], [0.55, 0.030], [0.56, 0]];
/** Point on the shell. a = angle round (0 = front +z), y = height, k = 1 outside .. TEBAL inside. */
const kerut = (X, y, Z) => Math.abs(noise(X * 5 + 3, y * 13 + noise(X * 4, y * 9, Z * 4) * 1.6, Z * 5) - 0.5) * 2; // meandering ridges: 0 on the crest
export function titikKulit(a, y, k = 1) {
  const r0 = tabel(PR, y), x = Math.sin(a), z = Math.cos(a), X = x * r0 * 5, Z = z * r0 * 5, pad = sm(0, 0.05, y) * sm(0.56, 0.50, y);
  const alur = kerut(X, y, Z), bintil = noise(X * 12 + 9, y * 60, Z * 12);
  const r = (r0 + pad * (0.0062 * sm(0.24, 0.0, alur) + 0.0032 * bintil - 0.003)) * k;
  return [x * r, k < 1 ? 0.28 + (y - 0.28) * (0.5 + k * 0.5) : y, z * r];
}
function warna(a, y) {
  const r = tabel(PR, y) * 5, x = Math.sin(a) * r, z = Math.cos(a) * r, n = noise(x * 2 + 11, y * 9, z * 2), f = noise(x * 10, y * 50, z * 10 + 5), b1 = noise(x * 5 + 31, y * 25 + 7, z * 5), alur = kerut(x, y, z);
  let c = mix(PASIR, ZAITUN, sm(0.40, 0.72, n) * 0.75 + sm(0.12, 0.0, y) * 0.4); c = mix(c, KARATAN, sm(0.60, 0.72, b1) * 0.62); c = mix(c, TEPI, sm(0.20, 0.02, alur) * 0.38);
  return mul(c, (0.60 + f * 0.34) * (0.66 + 0.34 * sm(0, 0.12, y)));
}
const luar = (a, y) => ({ p: titikKulit(a, y), col: warna(a, y) });
const utuh = (segs, rings, bintik) => (b) => { if (bintik) for (let m = -1; m <= NK; m++) bercak(b, m); kulit(b, segs, rings, (a, u) => { const y = 0.56 * (1 - Math.cos(PI * u)) / 2, o = luar(a, y); if (u === 0) o.p[1] = -0.0005; return o; }, KULITMAT); };

// ---- where it breaks ----
const zz = (x, s) => { const i = Math.floor(x), f = x - i; return (rnd(i, s) * (1 - f) + rnd(i + 1, s) * f) * 2 - 1; };
const kel = (a) => (((a / (2 * PI)) % 1 + 1) % 1) * 36; // 36 corners round the egg
const zk = (a, s) => { const x = kel(a), i = Math.floor(x + 1e-6), f = Math.max(0, x - i), h = (j) => ((j % 36) % 2 ? 1 : -1) * (0.35 + 0.65 * rnd(j % 36, s)); return h(i) * (1 - f) + h(i + 1) * f; };
export const bibir = (a) => TINGGI_BIBIR + zk(a, 3) * 0.024;
const tutup = (a) => 0.462 + zk(a, 8) * 0.013;
const batas = (k, v) => (((k % NK) + NK) % NK - 0.5) * SEK + (k >= NK ? 2 * PI : 0) + Math.sin(PI * v) * zz(v * 5, 20 + ((k % NK) + NK) % NK) * 0.13;
const sudutPecah = (k) => k * SEK;

/** Raised dark speckles, each owned by one piece of the shell so it flies away with it (m = -1 bowl, 0..5 sides, 6 cap). */
const BERCAK = Array.from({ length: 300 }, (_, i) => { const a = (rnd(i, 71) - 0.5) * 2 * PI, y = 0.03 + 0.51 * rnd(i, 72), r = 0.0028 + 0.0095 * rnd(i, 73) ** 2.6, R = tabel(PR, y), j = r * 1.3, k = Math.round(a / SEK), kk = ((k % NK) + NK) % NK;
  if (Math.abs(y - bibir(a)) < j + 0.012 || Math.abs(y - tutup(a)) < j + 0.008) return null;
  const m = y < bibir(a) ? -1 : y > tutup(a) ? NK : kk; if (m >= 0 && m < NK && Math.abs(Math.abs(a - k * SEK) - SEK / 2) * R < j + 0.028) return null; return { a, y, r, m, i }; }).filter(Boolean);
function bercak(b, pemilik) { for (const { a, y, r, m, i } of BERCAK) if (m === pemilik) {
  const R = Math.max(0.05, tabel(PR, y)), c = i % 7 === 0 ? TEPI : mix(UMBER, KARATAN, rnd(i, 75) * 0.7);
  lembar0(b, 9, 3, (u, v) => { const th = u * 2 * PI, q = v * r * (1 + 0.16 * Math.sin(th * 2 + i) + 0.09 * Math.sin(th * 3 + i * 2)); return { p: titikKulit(a + (Math.cos(th) * q) / R, y + Math.sin(th) * q * 1.15, 1 + (0.0002 + 0.0012 * (1 - v ** 3)) / R), col: c }; }, [0.5, 0, 0]);
} }
function mangkuk(b, nu = 72, no = 16, ni = 12) {
  const A = (u) => PI - u * 2 * PI; // seam at the back; dv x du points out
  const yo = (a, v) => 0.0006 + (bibir(a) - 0.0006) * (1 - Math.cos(v * PI / 2)) ** 0.9;
  lembar(b, nu, no, (u, v) => luar(A(1 - u), yo(A(1 - u), v)), KULITMAT);
  lembar(b, nu, ni, (u, v) => { const a = A(u), y = yo(a, v); return { p: titikKulit(a, y, TEBAL), col: mul(DALAM, 0.42 + 0.58 * sm(0, 0.24, y)) }; }, [0.8, 0, 0]);
  lembar(b, nu, 1, (u, v) => { const a = A(1 - u); return { p: titikKulit(a, bibir(a), v ? TEBAL : 1), col: v ? TEPI : mul(TEPI, 0.8) }; }, [0.85, 0, 0]);
  if (nu > 50) bercak(b, -1);
}
function pecahan(k) { return (b) => { bercak(b, k); // one side piece
  const f = (u, v, t) => { const a0 = batas(k, v), a1 = batas(k + 1, v), a = a0 + (a1 - a0) * u, y = bibir(a) + (tutup(a) - bibir(a)) * v; return [titikKulit(a, y, t), a, y]; };
  lembar(b, 12, 14, (u, v) => { const [p, a, y] = f(u, v, 1); return { p, col: warna(a, y) }; }, KULITMAT);
  lembar(b, 12, 10, (u, v) => ({ p: f(1 - u, v, TEBAL)[0], col: DALAM }), [0.8, 0, 0]);
  for (const v of [0, 1]) lembar(b, 12, 1, (u, w) => ({ p: f(v ? u : 1 - u, v, w ? TEBAL : 1)[0], col: TEPI }), [0.85, 0, 0]);
  for (const u of [0, 1]) lembar(b, 14, 1, (v, w) => ({ p: f(u, u ? 1 - v : v, w ? TEBAL : 1)[0], col: TEPI }), [0.85, 0, 0]);
}; }
function topi(b) {
  bercak(b, NK);
  const A = (u) => PI - u * 2 * PI, Y = (a, v) => tutup(a) + (0.5594 - tutup(a)) * Math.sin(v * PI / 2);
  lembar(b, 72, 10, (u, v) => luar(A(1 - u), Y(A(1 - u), v)), KULITMAT);
  lembar(b, 72, 8, (u, v) => ({ p: titikKulit(A(u), Y(A(u), v), TEBAL), col: DALAM }), [0.8, 0, 0]);
  lembar(b, 72, 1, (u, v) => { const a = A(u); return { p: titikKulit(a, tutup(a), v ? TEBAL : 1), col: TEPI }; }, [0.85, 0, 0]);
}

// ---- cracks: segments [a0, y0, a1, y1, w0, w1, time, owner]; owner -2 = a cutting line, -1 = bowl, 0..5 = side piece, 6 = cap ----
const JALUR = (() => {
  const S = [], st = PI / 18, wkt = (a) => Math.abs(((a + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI) / PI * 0.80;
  for (let i = -18; i < 18; i++) { const a = i * st, e = a + st, w = wkt(a + st / 2); S.push([a, bibir(a), e, bibir(e), 0.0062, 0.0062, w, -2]); S.push([a, tutup(a), e, tutup(e), 0.0044, 0.0044, Math.min(0.99, w * 0.8 + 0.20), -2]); }
  for (let k = 0; k < NK; k++) for (let j = 0; j < 6; j++) { const v0 = j / 6, v1 = (j + 1) / 6, P = (v) => { const a = batas(k, v); return [a, bibir(a) + (tutup(a) - bibir(a)) * v]; }; S.push([...P(v0), ...P(v1), 0.0056, 0.0050, Math.min(0.99, wkt(batas(k, 0)) + v0 * 0.18), -2]); }
  const cabang = (a, y, dy, n, w, t, milik, seed) => { let A = a, Y = y, W = w; for (let j = 0; j < n; j++) { const e = A + (rnd(seed, j) - 0.5) * 0.36 + (j % 2 ? 0.09 : -0.09), z = Y + dy * (0.7 + rnd(seed, j + 9) * 0.6), v = w * (1 - (j + 1) / n) + 0.0004; if (z < 0.035 || z > 0.545) break; S.push([A, Y, e, z, W, v, Math.min(0.99, t + (j / n) * 0.22), milik]); if (j === 1 && n > 3) cabang(e, z, dy * 0.62, 2, v * 0.8, t + 0.12, milik, seed + 50); A = e; Y = z; W = v; } };
  for (let i = -18; i < 18; i += 2) { const a = i * st, depan = 1 - Math.abs(i) / 18; cabang(a, bibir(a), -0.026 - 0.016 * depan * rnd(i, 4), 3 + Math.round(3 * rnd(i, 5) * (0.5 + depan)), 0.0046, wkt(a) + 0.03, -1, i + 60); }
  for (let k = 0; k < NK; k++) { const a = sudutPecah(k); cabang(a, bibir(a), 0.030, 5, 0.0046, wkt(a) + 0.03, k, k + 120); cabang(a + 0.17, tutup(a + 0.17), -0.020, 3, 0.0032, Math.min(0.9, wkt(a) + 0.25), k, k + 140); cabang(a - 0.1, tutup(a - 0.1), 0.018, 4, 0.0034, Math.min(0.9, wkt(a) * 0.7 + 0.3), 6, k + 160); }
  return S;
})();
const garis = (b, [a0, y0, a1, y1, w0, w1], nyala) => {
  const P = (v) => titikKulit(a0 + (a1 - a0) * v, y0 + (y1 - y0) * v, nyala ? 1.007 : 1.0045), T = (y1 - y0), G = (a1 - a0) * 0.19, L = Math.hypot(T, G) || 1;
  lembar0(b, nyala ? 2 : 4, 3, (u, v) => { const s = u * 2 - 1, w = (w0 + (w1 - w0) * v) * (nyala ? 1.0 : 1.25), a = a0 + (a1 - a0) * v, p = P(v), k = s * w; return { p: [p[0] - Math.cos(a) * k * (T / L), p[1] + k * (G / L), p[2] + Math.sin(a) * k * (T / L)], col: nyala ? mul([1, 0.62, 0.20], Math.abs(s) > 0.6 ? 0.25 : 1) : Math.abs(s) > 0.9 ? mul(TEPI, 0.95) : [0.022, 0.012, 0.008] }; }, nyala ? [1, 0, 1] : [0.9, 0, 0]);
};
const retakan = (pilih, nyala) => (b) => { let n = 0; for (const s of JALUR) if (pilih(s)) { garis(b, s, nyala); n++; } if (!n) b.addSphere(0, 0.28, 0, 0.001, 0.001, 0.001, UMBER); };
const serpihan = (b) => { const P = [0, 1, 2, 3, 4].map((i) => { const a = (i / 5) * 2 * PI + rnd(i, 6) * 0.7, r = 0.011 + rnd(i, 7) * 0.007; return [Math.cos(a) * r, Math.sin(a) * r]; }); P.forEach((p, i) => { const e = P[(i + 1) % 5], f = 0.0032, c = [0, 0, 0]; b.addTri([0, 0, f], [...p, f * 0.7], [...e, f * 0.7], PASIR, KULITMAT, c); b.addTri([0, 0, -f], [...p, -f], [...e, -f], DALAM, [0.8, 0, 0], c); b.addTri([...p, f * 0.7], [...e, f * 0.7], [...e, -f], TEPI, [0.8, 0, 0], c); b.addTri([...p, f * 0.7], [...e, -f], [...p, -f], TEPI, [0.8, 0, 0], c); }); };
/** Light through the shell, with the shadow of the little one curled up inside. Additive. */
function tembus(b) {
  const jarak = (x, y) => { let d = Math.hypot(x + 0.035, y - 0.345) - 0.050; d = Math.min(d, Math.hypot((x + 0.078) * 0.9, y - 0.322) - 0.027); for (let i = 0; i <= 14; i++) { const w = i / 14, a = 1.15 - w * 4.3; d = Math.min(d, Math.hypot(x - 0.004 - Math.cos(a) * 0.082, y - 0.245 - Math.sin(a) * 0.098) - (0.046 * Math.sin(PI * Math.min(1, w * 0.72 + 0.22)) + 0.006)); } return d; };
  kulit(b, 96, 76, (a, u) => { const y = u === 0 ? -0.0005 : 0.56 * (1 - Math.cos(PI * u)) / 2, p = titikKulit(a, y, 1.004), g = 0.30 + 0.70 * sm(0.55, 0.10, Math.abs(y - 0.27) * 1.9), urat = Math.abs(noise(p[0] * 26, p[1] * 22, p[2] * 26) - 0.5) * 2, k = g * (0.06 + 0.94 * sm(-0.008, 0.016, jarak(p[0] * 1.3, 0.27 + (p[1] - 0.262) * 1.3))) * (0.72 + 0.28 * sm(0.0, 0.18, urat)); return { p, col: [k, k * (0.34 + 0.16 * g), k * 0.07] }; }, [1, 0, 1]);
}

export const TELUR_MESHES = {
  ay_telur: utuh(96, 76, true), ay_telurRingan: utuh(24, 19), ay_telurMangkuk: (b) => mangkuk(b, 36, 6, 4), ay_mangkukRinci: (b) => mangkuk(b), ay_topi: topi, ay_serpihan: serpihan, ay_telurTembus: tembus,
  ...Object.fromEntries(Array.from({ length: NK }, (_, k) => [`ay_pecahan${k}`, pecahan(k)])),
  ...Object.fromEntries(Array.from({ length: TAHAP }, (_, i) => [[`ay_retak${i}`, retakan((s) => Math.floor(s[6] * TAHAP) === i)], [`ay_retakNyala${i}`, retakan((s) => Math.floor(s[6] * TAHAP) === i, true)]]).flat()),
  ...Object.fromEntries([-1, 0, 1, 2, 3, 4, 5, 6].map((m) => [`ay_retakMilik${m + 1}`, retakan((s) => s[7] === m)])),
};

// ---- posing ----
const titik = (m, [x, y, z]) => [0, 1, 2].map((r) => m[r] * x + m[4 + r] * y + m[8 + r] * z + m[12 + r]);
function goyangan(p, t) { // rolls on its round foot instead of sliding
  const k = clamp(p.goyang ?? 0, 0, 2) * (1 - sm(0, 0.12, p.buka ?? 0)), R = 0.143, rz = 0.12 * k * Math.sin(t * 9) * (0.65 + 0.35 * Math.sin(t * 2.3)), rx = 0.05 * k * Math.sin(t * 7.1 + 1);
  return q(xform([-rz * R, R, rx * R], { rx, rz }), xform([0, -R, 0]));
}
/** Height of the bowl's rim above the egg's foot (mean; the teeth reach 0.024 more or less). A closed egg gives its full height. */
export const tinggiTelur = (pose = {}) => ((pose.buka ?? 0) > 0 ? TINGGI_BIBIR : TINGGI_TELUR);
/** World point on top of the closed, possibly rocking egg. */
export const puncakTelur = (base, pose = {}, t = 0) => titik(q(base, goyangan(pose, t)), [0, TINGGI_TELUR, 0]);

const KEPING = Array.from({ length: NK + 1 }, (_, k) => { // samples for resting on the ground
  const P = []; if (k < NK) for (let i = 0; i <= 6; i++) for (let j = 0; j <= 4; j++) { const a = batas(k, j / 4) + (batas(k + 1, j / 4) - batas(k, j / 4)) * (i / 6); P.push(titikKulit(a, bibir(a) + (tutup(a) - bibir(a)) * (j / 4))); } else for (let i = 0; i < 24; i++) for (const v of [0, 0.35, 0.7, 1]) { const a = (i / 24) * 2 * PI; P.push(titikKulit(a, tutup(a) + (0.5594 - tutup(a)) * v)); }
  const c = [0, 1, 2].map((j) => P.reduce((s, v) => s + v[j], 0) / P.length); return { c, P: P.map((v) => v.map((x, j) => x - c[j])) };
});
function jatuh(k, buka) { // matrix of piece k (6 = cap)
  const top = k === NK, mulai = top ? 0 : 0.10 + rnd(k, 31) * 0.24, u = clamp((buka - mulai) / 0.62), { c, P } = KEPING[k];
  if (u <= 0) return null;
  const th = top ? 2.45 : sudutPecah(k), dir = [Math.sin(th), 0, Math.cos(th)], lepas = top ? 0.12 : 0.34, w = clamp((u - lepas) / (1 - lepas) / 0.86), akhir = top ? 2.85 : 1.60 + rnd(k, 32) * 0.35;
  const ang = top ? akhir * sm(0, 0.95, u) : 0.75 * sm(0, lepas, u) * (1 - w) + akhir * (w > 0 ? Math.max(w, 0) : 0) + 0;
  const rot = q(q(xform([0, 0, 0], { ry: th }), xform([0, 0, 0], { rx: ang })), xform([0, 0, 0], { ry: -th }));
  const bawah = -Math.min(...P.map((v) => titik(rot, v)[1])), jauh = top ? 0.50 : 0.17 + rnd(k, 33) * 0.12;
  let pos;
  if (top) pos = [c[0] + dir[0] * jauh * u, c[1] + 0.62 * u - 1.25 * u * u, c[2] + dir[2] * jauh * u];
  else { const L = [Math.hypot(c[0], c[2]) - 0.196, c[1] - TINGGI_BIBIR], s = Math.sin(ang), k2 = Math.cos(ang), h = [0.196 + L[0] * k2 + L[1] * s, TINGGI_BIBIR + L[1] * k2 - L[0] * s], r = h[0] + jauh * w, y = h[1] + 0.10 * w - 0.75 * w * w; pos = [dir[0] * r, y, dir[2] * r]; }
  pos[1] = Math.max(pos[1], bawah + 0.001);
  return q(q(xform(pos), rot), xform(c.map((v) => -v)));
}
export function gambarTelur({ draw, mesh, life, shadow }, base, p, t) {
  const buka = clamp(p.buka), retak = clamp(Math.max(p.retak, buka * 12)), M0 = q(base, goyangan(p, t)), nyala = clamp(p.cahaya, 0, 2), denyut = 0.88 + 0.12 * Math.sin(t * 2.6);
  if (buka <= 0) {
    draw(mesh.ay_telur, M0);
    for (let i = 0; i < TAHAP; i++) if (retak * TAHAP > i + 0.02) { if (!shadow) draw(mesh[`ay_retak${i}`], M0); if (nyala > 0.01) draw(mesh[`ay_retakNyala${i}`], M0, { glow: 1.6 * nyala * denyut }); }
  } else {
    draw(mesh.ay_mangkukRinci, M0); draw(mesh.ay_retakMilik0, M0);
    for (let k = 0; k <= NK; k++) { const m = jatuh(k, buka), M = m ? q(base, m) : M0; draw(mesh[k === NK ? 'ay_topi' : `ay_pecahan${k}`], M); draw(mesh[`ay_retakMilik${k + 1}`], M); }
  }
  if (nyala > 0.01) { // warm light
    const tutupan = 1 - sm(0, 0.12, buka); if (tutupan > 0.01) draw(mesh.ay_telurTembus, M0, { glow: 0.75 * nyala * denyut * tutupan });
    const s = Math.hypot(base[0], base[1], base[2]), o = titik(M0, [0, 0.24, 0]); life.halo(draw, ...o, 0.44 * s, 0.22 * nyala * denyut * (1 + buka), [1, 0.55, 0.18]);
  }
  for (let i = 0; i < 18; i++) { // chips jump off as the crack passes
    const s = JALUR[Math.floor(rnd(i, 41) * 100)], mulai = clamp(s[6] + 0.03, 0, 0.84), u = clamp((retak - mulai) / 0.16); if (u <= 0) continue;
    const a = s[0], P = titikKulit(a, s[1]), v = 0.09 + rnd(i, 43) * 0.16, r = 0.55 + rnd(i, 44) * 0.75, gy = Math.max(0.004 * r, P[1] + 0.30 * u - (P[1] + 0.32) * u * u), rest = sm(0.8, 1, u);
    draw(mesh.ay_serpihan, q(base, xform([P[0] + Math.sin(a) * v * u, gy, P[2] + Math.cos(a) * v * u], { rx: u * 9 * (1 - rest) + rest * (rnd(i, 45) > 0.5 ? PI / 2 : -PI / 2), ry: a + u * 4, rz: 0, s: r })));
  }
}
