// Animals with joints: deer (stag, doe, fawn), pet dog (two coats, collar), grey wolf. All face +x, feet on y = 0, metres.
// Moving: spread HEWAN.rusa.meshes into a world's meshes, then HEWAN.rusa.draw(draw, mesh, at(x, y, z, { ry }), pose).
// pose = { aksi 'diam'|'jalan'|'lari'|'duduk' (anjing, serigala)|'makan' (rusa, serigala), t, laju m/s, jarak metres walked so far (use it when speed changes), mula 0..1 cycle offset,
//          tunduk 0..1, toleh -1..1 (+ = toward its right, +z), ekor 0..1, telinga 0 up..1 back, miring -1..1 head tilt, jenis }
import { halus, jumbai, kulit, cermin, rantai, susun, tanam } from './hewan_rangka.js';
import { mix, mul, rnd } from './parts.js';

const Q = 1.26, TAU = Math.PI * 2, HITAM = [0.018, 0.016, 0.018], BASAH = [0.12, 0.1, 0], BULU = [0.95, 0, 0, 'polos'], TANDUK = [0.55, 0, 0, 'polos'];
const belang = (x, y, z, k = 1) => 1 + k * 0.05 * Math.sin(x * 61 + Math.sin(y * 40) * 2) * Math.sin(y * 53 + z * 47);

/** Eye: dark glossy ball in a rim, a lid on top and one catchlight. Side +z; mirrored by the caller. */
function mata(b, [x, y, z], r, iris, lid, { rim = HITAM, ry = 0.5, sayu = 0 } = {}) {
  for (const s of [-1, 1]) b.at([x, y, z * s], { ry: -s * (Math.PI / 2 - ry), rx: s * sayu }, () => { // local +x looks out of the eye; sayu > 0 = outer corner droops
    b.addSphere(-r * 0.12, 0, 0, r * 0.80, r * 1.10, r * 1.24, rim, [0.5, 0, 0], 18, 12);
    b.addSphere(r * 0.12, 0, 0, r * 0.72, r * 0.94, r * 1.02, iris, BASAH, 18, 12);
    b.addSphere(r * 0.36, 0, 0, r * 0.52, r * 0.62, r * 0.66, [0.006, 0.005, 0.006], BASAH, 16, 10);
    b.addSphere(r * 0.80, r * 0.34, r * 0.24, r * 0.15, r * 0.19, r * 0.19, [0.9, 0.92, 0.95], [0.2, 0, 0.9], 10, 8);
    b.addTube([-1, -0.5, 0, 0.5, 1].map((u) => [r * (0.62 - Math.abs(u) * 0.52), r * (0.98 - u * u * 0.60), u * r * 1.2]), [r * 0.12, r * 0.30, r * 0.36, r * 0.30, r * 0.12], lid, [0.7, 0, 0, 'polos'], 7);
  });
}
/** Leg bone skin: hangs from the joint along -y. otot = [[x, y, r], ...] from top to bottom. */
const tungkai = (b, titik, col, { pipih = 0.85, k = 0.03, segs = 20, rings = 22 } = {}) => { const y0 = titik[0][1], y1 = titik[titik.length - 1][1], m = (y0 + y1) / 2; kulit(b, { c: [titik.reduce((a, p) => a + p[0], 0) / titik.length, m, 0], S: [0.05 + Math.abs(y0 - y1) * 0.12, Math.abs(y0 - y1) / 2 + 0.03, 0.05 + Math.abs(y0 - y1) * 0.10], pipih, k, segs, rings, col, otot: titik.slice(1).map((p, i) => [titik[i][0], titik[i][1], 0, titik[i][2], p[0], p[1], 0, p[2]]) }); };

// ---------- DEER ----------
const RUSA = {
  H: 0.98, bahu: [0.33, -0.03, 0.088], pinggul: [-0.40, 0.03, 0.078], depan: [0.27, 0.33, 0.29], belakang: [0.35, 0.40, 0.36], kaki: 0.075, tapak: [0.33, -0.44],
  leher: [0.38, 0.05], Ln: 0.50, miring: 0.50, kepalaMiring: -0.20, telinga: [-0.045, 0.075, 0.062], ekor: [-0.585, 0.10], Le: 0.09, ekorSudut: 1.15, ekorNaik: 1.7, kibas: 0.5,
  langkah: { jalan: 1.20, lari: 3.6 }, angkat: { jalan: 0.13, lari: 0.30 }, laju: { jalan: 1.1, lari: 7.5 }, makan: { pitch: 0.24, y: 0.93, leher: 2.25, kepala: -1.15 },
};
const R = { bulu: [0.40, 0.185, 0.075], tua: [0.23, 0.105, 0.045], perut: [0.62, 0.50, 0.36], kaki: [0.30, 0.15, 0.07], putih: [0.76, 0.70, 0.60] };
const rusaKulit = (x, y, z) => { const c = mix(R.bulu, R.tua, halus(0.10, 0.20, y) * 0.7); return mul(mix(c, R.perut, halus(-0.10, -0.19, y) * halus(0.36, 0.20, x)), belang(x, y, z)); };
const bintik = (x, y, z) => { let k = 0; for (let i = 0; i < 26; i++) { const px = -0.50 + (i % 9) * 0.108 + (rnd(i, 5) - 0.5) * 0.05, py = 0.13 - Math.floor(i / 9) * 0.085 + (rnd(i, 6) - 0.5) * 0.03; k = Math.max(k, halus(0.027, 0.015, Math.hypot(x - px, y - py))); } return k * halus(0.02, 0.05, Math.abs(z)); };
const rusaBadan = (anak) => (b) => {
  kulit(b, { c: [-0.03, 0, 0], S: [0.60, 0.23, 0.19], k: 0.09, pipih: 0.80, segs: anak ? 132 : 72, rings: anak ? 64 : 44, mat: BULU,
    otot: [[0.32, -0.02, 0, 0.215, -0.02, -0.02, 0, 0.205], [-0.02, -0.02, 0, 0.205, -0.38, 0.03, 0, 0.190], [0.24, 0.11, 0, 0.09, 0.42, 0.08, 0, 0.13], [-0.44, 0.04, 0, 0.16, -0.54, 0.02, 0, 0.09], ...cermin([0.36, 0.04, 0.07, 0.13, 0.32, -0.12, 0.10, 0.10], [-0.38, 0.05, 0.08, 0.15, -0.42, -0.10, 0.10, 0.12])],
    col: (x, y, z) => { let c = rusaKulit(x, y, z); c = mix(c, R.putih, halus(-0.555, -0.60, x) * halus(0.10, 0.04, y)); return anak ? mix(c, R.putih, bintik(x, y, z) * 0.9) : c; } });
};
const rusaLeher = (jantan) => (b) => {
  const Ln = RUSA.Ln, g = jantan ? 1.12 : 0.92;
  kulit(b, { c: [0, Ln * 0.42, 0], S: [0.13, Ln * 0.72, 0.11], k: 0.08, pipih: 0.80, segs: 40, rings: 40, mat: BULU,
    otot: [[0, 0, 0, 0.150 * g, 0.0, Ln * 0.45, 0, 0.108 * g], [0, Ln * 0.45, 0, 0.112 * g, 0.0, Ln * 1.0, 0, 0.076], [0.02, 0.02, 0, 0.12, 0.045, Ln * 0.55, 0, 0.078 * g]],
    relief: jantan ? (x, y, z) => 0.010 * halus(0.02, 0.08, x) * Math.max(0, Math.sin(y * 70 + Math.sin(z * 60) * 1.6)) * halus(Ln * 0.95, Ln * 0.7, y) : null,
    col: (x, y, z) => mul(mix(mix(R.bulu, R.tua, jantan ? 0.55 * halus(-0.02, 0.10, x) + 0.2 : 0), R.putih, halus(0.035, 0.065, x) * halus(Ln * 0.72, Ln * 0.92, y)), belang(x, y, z)) });
  if (jantan) for (let i = 0; i < 26; i++) { const y = Ln * (0.02 + 0.60 * rnd(i, 2)), a = (rnd(i, 3) - 0.5) * 1.9, r = 0.145 - y * 0.13; jumbai(b, [Math.cos(a) * r + 0.012, y, Math.sin(a) * r * 0.75], [0.035, -0.085, Math.sin(a) * 0.02], 0.014, mul(R.tua, 0.9 + rnd(i, 4) * 0.5), mul(R.tua, 1.5), 0.1); }
};
const rusaKepala = (b) => {
  kulit(b, { c: [0.08, 0, 0], S: [0.19, 0.095, 0.075], k: 0.035, pipih: 0.86, segs: 56, rings: 36, mat: BULU,
    otot: [[-0.02, 0.022, 0, 0.082, 0.07, 0.010, 0, 0.074], [0.07, 0.010, 0, 0.066, 0.235, -0.030, 0, 0.040], [0.0, -0.035, 0, 0.060, 0.19, -0.058, 0, 0.026], [0.222, -0.022, 0, 0.040, 0.240, -0.034, 0, 0.037], ...cermin([0.075, 0.048, 0.050, 0.026, 0.10, 0.043, 0.046, 0.018])],
    relief: (x, y, z) => -0.006 * Math.exp(-(((y + 0.047 + (x - 0.2) * 0.12) / 0.006) ** 2)) * halus(0.10, 0.16, x), // mouth line
    col: (x, y, z) => { let c = mix(R.bulu, R.tua, halus(0.03, 0.08, y) * 0.75 + 0.25 * halus(0.10, 0.2, x)); c = mix(c, R.putih, halus(-0.055, -0.075, y)); c = mix(c, R.putih, 0.85 * halus(0.185, 0.21, x) * halus(0.255, 0.235, x)); c = mix(c, R.putih, 0.6 * halus(0.036, 0.026, Math.hypot(x - 0.078, y - 0.018)) ); return mul(c, belang(x, y, z, 0.7)); } });
  b.addSphere(0.268, -0.020, 0, 0.016, 0.020, 0.028, HITAM, [0.18, 0, 0], 16, 10);
  for (const s of [-1, 1]) b.addSphere(0.268, -0.022, s * 0.019, 0.010, 0.010, 0.010, mul(HITAM, 1.6), [0.25, 0, 0], 10, 8);
  mata(b, [0.082, 0.026, 0.058], 0.0235, [0.09, 0.035, 0.012], mul(R.tua, 0.8), { ry: 0.50, sayu: 0.22 });
};
/** Leaf-shaped ear cup standing up from its root and leaning out to +z. */
function daunTelinga(b, { L, W, luar, dalam, lengkung = 0.25, keluar = 0.5, putar = 0.5, segitiga = false }) {
  b.at([0, 0, 0], { rx: keluar, ry: putar }, () => {
    const w = (u) => (segitiga ? W * Math.max(0, 1 - u) ** 0.72 * (0.86 + 0.5 * u) : W * Math.sin(Math.PI * Math.min(1, 0.16 + u * 0.84)) ** 0.75 * (1 - u * 0.12));
    kulit(b, { c: [0, L * 0.5, 0], S: [0.02, L * 0.56, W * 0.62], k: 0.01, segs: 28, rings: 26, mat: BULU, otot: Array.from({ length: 7 }, (_, i) => { const u = i / 7, v = (i + 1) / 7; return [0, u * L, 0, Math.max(0.004, w(u) * 0.5), 0, v * L, 0, Math.max(0.003, w(v) * 0.5)]; }),
      relief: null, col: (x, y, z) => mul(x > 0.0 && Math.abs(z) < w(Math.min(1, Math.max(0, y / L))) * 0.36 ? dalam : luar, 0.75 + 0.35 * halus(0, L * 0.5, y)) });
  });
}
const rusaTelinga = (b) => daunTelinga(b, { L: 0.165, W: 0.080, luar: R.bulu, dalam: mul(R.putih, 0.85), keluar: 0.95, putar: -0.35 });
const rusaTanduk = (b) => {
  const T = [0.15, 0.085, 0.04], U = [0.50, 0.38, 0.24], ruas = (pts, r0, r1) => { const n = pts.length - 1; b.addTube(pts, pts.map((_, i) => r0 + (r1 - r0) * (i / n)), pts.map((_, i) => mix(T, U, (i / n) ** 1.6)), TANDUK, 9); b.addSphere(...pts[n], r1, r1, r1, U, TANDUK, 8, 6); };
  for (const s of [-1, 1]) {
    const P = (u) => [-0.03 - 0.20 * Math.sin(u * 2.4) + 0.16 * u * u, 0.085 + 0.60 * u, s * (0.034 + 0.27 * Math.sin(u * 2.0))], M = Array.from({ length: 11 }, (_, i) => P(i / 10));
    b.addSphere(-0.03, 0.082, s * 0.034, 0.026, 0.018, 0.026, mul(T, 0.8), TANDUK, 14, 8);
    ruas(M, 0.026, 0.008);
    for (const [u, dx, dy, dz, l] of [[0.06, 1, 0.55, 0.30, 0.19], [0.36, 0.95, 0.75, 0.15, 0.20], [0.62, 0.75, 1.0, 0.05, 0.19], [0.80, -0.5, 1.0, 0.25, 0.14]]) { const p = P(u), q = l / Math.hypot(dx, dy, dz); ruas([0, 0.35, 0.7, 1].map((v) => [p[0] + dx * q * v, p[1] + dy * q * v * (0.55 + 0.45 * v) + 0.02 * v, p[2] + s * dz * q * v]), 0.019, 0.005); }
  }
};
const kakiRusa = (b) => {
  tungkai(b, [[0, 0.02, 0.019], [0.012, -0.022, 0.021], [0.024, -0.034, 0.018]], () => mul(R.kaki, 0.9), { rings: 14, k: 0.02 });
  for (const s of [-1, 1]) { b.at([0.022, -0.075, s * 0.0145], { rz: 0 }, () => { // cloven hoof: two pointed toes
    const sudut = 12, A = [[0, 1], [0.046, 0.82]]; for (let i = 0; i < sudut; i++) { const q = (k, l) => { const a = (k / sudut) * TAU, f = A[l][1], e = Math.cos(a) > 0 ? 1.45 : 1; return [Math.cos(a) * 0.022 * f * e - l * 0.012, A[l][0], Math.sin(a) * 0.0135 * f]; }; const n = ((i + 0.5) / sudut) * TAU; b.addQuad(q(i, 0), q(i + 1, 0), q(i + 1, 1), q(i, 1), [Math.cos(n) * 0.95, 0.3, Math.sin(n) * 0.95].map((v, _, a) => v / Math.hypot(...a)), HITAM, [0.35, 0, 0]); b.addTri(q(i, 1), q(i + 1, 1), [-0.012, 0.05, 0], mul(HITAM, 1.4), [0.4, 0, 0], [0, 0, 0]); }
  }); b.addSphere(-0.022, -0.012, s * 0.012, 0.010, 0.013, 0.007, HITAM, [0.4, 0, 0], 8, 6); }
};
const rusaEkor = (b) => { for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; jumbai(b, [0.01, Math.sin(a) * 0.012, Math.cos(a) * 0.016], [-0.10 - rnd(i) * 0.05, Math.sin(a) * 0.020, Math.cos(a) * 0.022], 0.018, Math.sin(a) > 0 ? R.tua : R.putih, Math.sin(a) > 0 ? R.bulu : R.putih, 0.05); } };
const rusaKakiCol = (x, y, z) => mul(R.kaki, belang(x, y, z));
const RUSA_MESH = {
  badan: rusaBadan(false), badan_anak: rusaBadan(true), leher: rusaLeher(true), leher_betina: rusaLeher(false), kepala: rusaKepala, tanduk: rusaTanduk, telinga: rusaTelinga, kaki: kakiRusa, ekor1: rusaEkor,
  depan1: (b) => tungkai(b, [[0.01, 0.04, 0.060], [-0.005, -0.12, 0.092], [0, -0.27, 0.058]], (x, y, z) => rusaKulit(0.4, y * 0.4, z), { pipih: 0.72, k: 0.05 }),
  depan2: (b) => tungkai(b, [[0, 0.02, 0.056], [0.004, -0.10, 0.050], [0, -0.22, 0.029], [0.004, -0.33, 0.031]], (x, y, z) => mul(mix(R.bulu, R.kaki, halus(0, -0.25, y)), belang(x, y, z))),
  depan3: (b) => tungkai(b, [[0.002, 0.0, 0.029], [0, -0.06, 0.019], [0, -0.23, 0.017], [0, -0.29, 0.021]], rusaKakiCol, { segs: 16 }),
  belakang1: (b) => tungkai(b, [[-0.03, 0.02, 0.08], [-0.02, -0.12, 0.135], [0.0, -0.27, 0.088], [0, -0.35, 0.064]], (x, y, z) => mul(R.bulu, belang(x, y, z)), { pipih: 0.66, k: 0.06, segs: 28 }),
  belakang2: (b) => tungkai(b, [[0, 0.01, 0.066], [-0.022, -0.10, 0.060], [-0.012, -0.25, 0.030], [0, -0.40, 0.030]], (x, y, z) => mul(mix(R.bulu, R.kaki, halus(-0.05, -0.32, y)), belang(x, y, z))),
  belakang3: (b) => tungkai(b, [[-0.014, 0.016, 0.026], [0, -0.05, 0.025], [0, -0.28, 0.0185], [0, -0.36, 0.022]], rusaKakiCol, { segs: 16, rings: 26 }),
};

// ---------- DOG AND WOLF: one anatomy, two sets of proportions ----------
const ANJING = {
  H: 0.47, bahu: [0.165, -0.02, 0.050], pinggul: [-0.185, 0.015, 0.046], depan: [0.150, 0.170, 0.100], belakang: [0.180, 0.190, 0.130], kaki: 0.040, tapak: [0.165, -0.215],
  leher: [0.180, 0.045], Ln: 0.175, miring: 0.62, kepalaMiring: -0.06, telinga: [-0.020, 0.062, 0.050], ekor: [-0.285, 0.055], Le: 0.13, ekorSudut: 0.95, ekorNaik: 1.75,
  langkah: { jalan: 0.62, lari: 1.9 }, angkat: { jalan: 0.060, lari: 0.15 }, laju: { jalan: 0.8, lari: 4.2 }, makan: { pitch: 0.16, y: 0.94, leher: 2.15, kepala: -0.75 },
  duduk: { pitch: 1.04, y: 0.316, x: -0.02, depan: 0.030, belakang: 0.150, leher: 0.30, ekor: 0.26 },
};
const SERIGALA = {
  H: 0.76, bahu: [0.27, -0.03, 0.078], pinggul: [-0.31, 0.02, 0.074], depan: [0.250, 0.275, 0.165], belakang: [0.290, 0.310, 0.215], kaki: 0.062, tapak: [0.27, -0.355],
  leher: [0.31, 0.06], Ln: 0.28, miring: 0.98, kepalaMiring: -0.12, telinga: [-0.045, 0.080, 0.052], ekor: [-0.455, 0.07], Le: 0.21, ekorSudut: 1.10, ekorNaik: 1.1, kibas: 0.6,
  langkah: { jalan: 1.05, lari: 3.2 }, angkat: { jalan: 0.10, lari: 0.25 }, laju: { jalan: 1.2, lari: 7.0 }, makan: { pitch: 0.17, y: 0.94, leher: 2.15, kepala: -0.75 },
  duduk: { pitch: 1.04, y: 0.512, x: -0.03, depan: 0.050, belakang: 0.245, leher: 0.42, ekor: 0.24 },
};
const WARNA = {
  cokelat: { atas: [0.50, 0.255, 0.085], punggung: [0.38, 0.175, 0.055], bawah: [0.76, 0.66, 0.50], kaki: [0.72, 0.60, 0.44], telinga: [0.27, 0.115, 0.04], dalam: [0.46, 0.27, 0.19], alis: [0.74, 0.58, 0.38], kalung: [0.62, 0.035, 0.03] },
  hitam: { atas: [0.052, 0.050, 0.058], punggung: [0.035, 0.034, 0.042], bawah: [0.76, 0.75, 0.72], kaki: [0.74, 0.73, 0.70], telinga: [0.030, 0.028, 0.034], dalam: [0.35, 0.22, 0.20], alis: [0.46, 0.22, 0.07], kalung: [0.03, 0.26, 0.55], belah: true },
  abu: { atas: [0.165, 0.160, 0.160], punggung: [0.055, 0.053, 0.060], bawah: [0.50, 0.46, 0.40], kaki: [0.36, 0.31, 0.25], telinga: [0.17, 0.155, 0.145], dalam: [0.50, 0.44, 0.38], alis: [0.5, 0.47, 0.42] },
};
/** cfg proportions, W colours, liar = wolf (shaggy, long jaw, pointed ears). q = size against the dog. */
function anjingan(cfg, W, liar) {
  const q = cfg.H / ANJING.H, [bx, by] = cfg.bahu, [px, py] = cfg.pinggul, o = (...K) => K, dada = (liar ? 0.128 : 0.112) * q, bulu = liar ? 1.1 : 0.5, sapu = (x, y, z) => belang(x / q, y / q, z / q, bulu);
  const badanCol = (x, y, z) => { const u = y / q + (liar ? 0.012 * Math.sin((x / q) * 55) : 0); let c = mix(W.atas, W.punggung, halus(liar ? 0.0 : 0.035, liar ? 0.075 : 0.095, u)); c = mix(c, W.bawah, halus(liar ? -0.075 : -0.045, liar ? -0.115 : -0.085, u)); c = mix(c, W.bawah, halus(bx + 0.075 * q, bx + 0.115 * q, x) * halus(0.07, 0.01, u)); return mul(c, sapu(x, y, z)); };
  const relief = liar ? (x, y, z) => 0.010 * q * (0.5 + 0.5 * Math.sin((x * 46 + y * 30 + Math.sin(z * 40 + x * 21) * 1.4) / q)) * (0.45 + 0.55 * halus(-0.1, 0.25, x)) : null;
  const part = {
    badan(b) {
      kulit(b, { c: [-0.01 * q, 0, 0], S: [0.30 * q, 0.125 * q, 0.10 * q], k: 0.045 * q, pipih: 0.80, segs: liar ? 108 : 72, rings: liar ? 60 : 44, mat: BULU, relief, col: badanCol,
        otot: [o(bx - 0.005 * q, -0.012 * q, 0, dada, bx - 0.13 * q, -0.010 * q, 0, dada * 0.94), o(bx - 0.13 * q, -0.010 * q, 0, dada * 0.94, px + 0.05 * q, 0.020 * q, 0, 0.082 * q), o(px + 0.05 * q, 0.022 * q, 0, 0.084 * q, px - 0.055 * q, 0.030 * q, 0, 0.072 * q), o(bx, 0.045 * q, 0, 0.070 * q, bx + 0.05 * q, 0.045 * q, 0, 0.072 * q), ...cermin(o(bx + 0.01 * q, 0.02 * q, 0.045 * q, 0.062 * q, bx, -0.05 * q, 0.055 * q, 0.050 * q), o(px, 0.018 * q, 0.045 * q, 0.070 * q, px - 0.01 * q, -0.04 * q, 0.055 * q, 0.055 * q))] });
      if (liar) for (let i = 0; i < 170; i++) { const u = rnd(i, 1), x = px - 0.03 + u * (bx - px + 0.10), a = (rnd(i, 2) - 0.5) * 2.4 + (i % 3 ? 0 : Math.PI), R0 = (0.078 + 0.047 * u) * q, y = Math.cos(a) * R0 * 0.98, z = Math.sin(a) * R0 * 0.80; if (Math.cos(a) < 0.35 || u < 0.45) continue; jumbai(b, [x, y, z], [-0.075 * (0.7 + rnd(i, 3) * 0.6), Math.cos(a) * 0.022, Math.sin(a) * 0.018], 0.011, badanCol(x, y, z), mul(badanCol(x, y, z), 1.3), 0.18); }
    },
    leher(b) {
      const Ln = cfg.Ln, g = liar ? 1.30 : 1, col = (x, y, z) => mul(mix(mix(W.atas, W.punggung, halus(-0.02, -0.07, x / q)), W.bawah, halus(0.020, 0.055, x / q + (W.belah ? 0.01 : 0))), sapu(x, y, z));
      kulit(b, { c: [0, Ln * 0.4, 0], S: [0.080 * q * g, Ln * 0.85, 0.075 * q * g], k: 0.04 * q, pipih: 0.86, segs: liar ? 60 : 36, rings: 34, mat: BULU, relief, col, otot: [o(0, 0, 0, 0.082 * q * g, 0, Ln * 0.5, 0, 0.070 * q * g), o(0, Ln * 0.5, 0, 0.072 * q * g, 0, Ln, 0, 0.064 * q)] });
      if (liar) for (let i = 0; i < 230; i++) { const a = i * 2.4, u = -0.05 + 0.95 * ((i + 0.5) / 230), r = (0.100 - u * 0.026) * q, x = Math.cos(a) * r, z = Math.sin(a) * r * 0.9, y = Ln * u, c = col(x, y, z); jumbai(b, [x, y, z], [Math.cos(a) * 0.040, -0.115 * (0.75 + rnd(i, 3) * 0.5), Math.sin(a) * 0.040], 0.0135, mul(c, 0.8 + 0.4 * rnd(i, 8)), mul(c, 1.3), 0); }
      else {
        b.at([0.004, Ln * 0.50, 0], { rz: 0.22 }, () => { // collar with buckle and name tag
          const r = 0.081, K = W.kalung; b.at([0, 0, 0], { s: [1, 1, 0.89] }, () => b.addLathe(0, 0, [[r - 0.012, -0.013, mul(K, 0.6)], [r, -0.012, mul(K, 0.85)], [r + 0.004, 0, K], [r, 0.012, mul(K, 1.1)], [r - 0.012, 0.013, mul(K, 0.7)]], 40, [0.5, 0, 0]));
          b.addTube(Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * TAU; return [r + 0.012, -0.019 + Math.cos(a) * 0.010, Math.sin(a) * 0.010]; }), 0.0024, [0.6, 0.58, 0.5], [0.25, 0.8, 0, 'polos'], 6);
          b.at([r + 0.018, -0.047, 0], { rz: -Math.PI / 2 + 0.05 }, () => b.addLathe(0, 0, [[0, -0.003, [0.72, 0.47, 0.10]], [0.019, -0.003, [0.72, 0.47, 0.10]], [0.021, 0, [0.80, 0.56, 0.16]], [0.019, 0.004, [0.72, 0.47, 0.10]], [0.013, 0.003, [0.55, 0.34, 0.06]], [0, 0.003, [0.55, 0.34, 0.06]]], 24, [0.28, 0.55, 0]));
        });
      }
    },
    kepala(b) {
      const L = liar ? 1.16 : 0.88, e = (v) => v * q * (liar ? 0.92 : Q), P = (...K) => K.map((v, i) => (i === 0 || i === 4 ? e(v) * L : e(v)));
      const col = (x, y, z) => { const X = x / e(1) / L, Y = y / e(1), Z = Math.abs(z) / e(1); let c = mix(W.atas, W.punggung, halus(0.02, 0.06, Y) * halus(0.09, 0.03, X)); if (W.belah) c = mix(c, W.bawah, Math.max(halus(0.016, 0.008, Z + (0.10 - X) * 0.05) * halus(-0.02, 0.02, X), halus(0.092, 0.112, X))); else c = mix(c, W.bawah, halus(0.005, -0.014, Y + (liar ? -Z * 0.25 : 0)) * halus(-0.05, 0.0, X)); c = mix(c, HITAM, 0.8 * Math.exp(-(((Y + 0.040 - 0.010 * halus(0.09, 0.04, X)) / 0.0042) ** 2)) * halus(0.050, 0.07, X)); if (!liar && !W.belah) c = mix(c, W.telinga, 0.45 * halus(0.095, 0.135, X)); return mul(c, sapu(x, y, z)); };
      kulit(b, { c: [e(0.045) * L, 0, 0], S: [e(0.115) * L, e(0.068), e(0.060)], k: e(0.022), pipih: 0.92, segs: 84, rings: 84, mat: BULU, col,
        otot: [P(-0.012, 0.012, 0, 0.066, 0.030, 0.010, 0, 0.061), P(0.050, -0.012, 0, 0.043, 0.128, -0.017, 0, liar ? 0.030 : 0.035), P(0.020, -0.034, 0, 0.036, 0.112, -0.044, 0, liar ? 0.018 : 0.023), ...cermin(P(0.030, -0.018, 0.034, 0.032, 0.0, -0.022, 0.036, 0.030), P(0.046, 0.036, 0.026, 0.020, 0.030, 0.040, 0.034, 0.018), P(0.100, -0.026, 0.014, 0.022, 0.125, -0.026, 0.012, 0.020))],
        relief: (x, y, z) => { const X = x / e(1) / L, Y = y / e(1), Z = Math.abs(z) / e(1); return e(-0.0050) * Math.exp(-(((Y + 0.040 - 0.010 * halus(0.09, 0.04, X)) / 0.0062) ** 2)) * halus(0.045, 0.07, X) - e(0.0025) * Math.exp(-((Z / 0.004) ** 2)) * halus(0, 0.03, Y) * halus(0.06, 0.03, X); } });
      // nose with nostrils
      b.addSphere(e(liar ? 0.153 : 0.158) * L, e(-0.003), 0, e(0.013), e(0.0125), e(0.0175), HITAM, [0.16, 0, 0], 18, 12);
      for (const s of [-1, 1]) b.addSphere(e(liar ? 0.161 : 0.166) * L, e(-0.004), s * e(0.0095), e(0.005), e(0.005), e(0.0045), [0.004, 0.003, 0.004], [0.5, 0, 0], 8, 6);
      mata(b, [e(liar ? 0.061 : 0.0715) * L, e(liar ? 0.024 : 0.026), e(liar ? 0.0375 : 0.0315)], e(liar ? 0.0135 : 0.0195), liar ? [0.62, 0.34, 0.05] : [0.17, 0.07, 0.022], mul(W.punggung, liar ? 0.6 : 0.85), { ry: liar ? 0.80 : 1.05, sayu: liar ? -0.12 : 0.34 });
      if (liar) for (const s of [-1, 1]) for (let i = 0; i < 34; i++) { const u = i / 33, p = [e(0.022 - 0.030 * rnd(i, 2)), e(0.022 - u * 0.075), s * e(0.052 - u * 0.012)]; jumbai(b, p, [e(-0.050), e(-0.034 - u * 0.014), s * e(0.024)], e(0.0065), i % 3 ? W.bawah : W.atas, mul(W.bawah, 1.1), 0.1); }
    },
    telinga(b) {
      if (liar) return daunTelinga(b, { L: 0.125, W: 0.092, luar: W.telinga, dalam: W.dalam, keluar: 0.20, putar: -0.45, segitiga: true });
      // folded ear: rises a little, then hangs beside the cheek
      b.at([0, 0, 0.004], { rx: -0.20, rz: 0.12 }, () => kulit(b, { c: [0.006, -0.044, 0], S: [0.040, 0.076, 0.014], k: 0.05, pipih: 0.34, segs: 40, rings: 34, mat: BULU, col: (x, y, z) => mul(z < 0 && y < -0.02 ? W.dalam : W.telinga, 0.9 + 0.25 * halus(-0.1, 0, y)), relief: (x, y) => 0.0015 * Math.sin(x * 190 + y * 40), otot: [o(-0.004, 0.012, 0, 0.018, 0.0, -0.030, 0, 0.032), o(0, -0.030, 0, 0.032, 0.012, -0.078, 0, 0.026), o(0.012, -0.078, 0, 0.026, 0.018, -0.104, 0, 0.014)] }));
    },
    alis(b) { const e = (v) => v * Q; b.addTube([-1, -0.5, 0, 0.5, 1].map((u) => [e(0.0045 * (1 - u * u)), 0, e(0.0145 * u)]), [0.0015, e(0.0058), e(0.0068), e(0.0054), 0.0015], W.alis, BULU, 9); },
    ekor1(b) { kulit(b, { c: [-cfg.Le / 2, 0, 0], S: [cfg.Le * 0.66, 0.03 * q, 0.03 * q], k: 0.02, pipih: 1, segs: 24, rings: 18, mat: BULU, relief, col: (x, y, z) => mul(mix(W.punggung, W.bawah, liar ? halus(0.0, -0.05, y) : halus(-0.008, -0.02, y) * 0.6), sapu(x, y, z)), otot: [o(0.015 * q, 0, 0, 0.028 * q, -cfg.Le, 0, 0, (liar ? 0.044 : 0.023) * q)] }); if (liar) part.jambul(b, 0.0, cfg.Le, 0.052, 0.066, 34); },
    ekor2(b) { const Le = cfg.Le * (liar ? 1 : 0.95); kulit(b, { c: [-Le / 2, 0, 0], S: [Le * 0.64, 0.03 * q, 0.03 * q], k: 0.02, pipih: 1, segs: 24, rings: 22, mat: BULU, relief, col: (x, y, z) => mul(mix(W.punggung, liar ? mul(W.punggung, 0.35) : W.bawah, halus(-Le * 0.62, -Le * 0.84, x)), sapu(x, y, z)), otot: [o(0, 0, 0, (liar ? 0.044 : 0.0235) * q, -Le * 0.55, 0, 0, (liar ? 0.042 : 0.022) * q), o(-Le * 0.55, 0, 0, (liar ? 0.042 : 0.022) * q, -Le, 0.004, 0, 0.007 * q)] }); if (liar) part.jambul(b, 0.02, Le * 0.85, 0.066, 0.038, 40); },
    jambul(b, x0, x1, r0, r1, n) { for (let i = 0; i < n; i++) { const u = i / n, a = i * 2.4, r = (r0 + (r1 - r0) * u) * 0.92, up = Math.sin(a), c = mix(up > -0.1 ? W.punggung : W.atas, mul(W.punggung, 0.5), r1 < r0 ? u : 0); jumbai(b, [-x0 - (x1 - x0) * u, up * r, Math.cos(a) * r], [-0.085, up * 0.020, Math.cos(a) * 0.020], 0.018, c, mul(c, 1.3), 0.12); } },
    kaki(b) { // paw: pad, four toes with claws
      const k = cfg.kaki, w = q * (liar ? 0.95 : 1.05), c = W.kaki;
      kulit(b, { c: [0.022 * w, -k * 0.52, 0], S: [0.045 * w, k * 0.55, 0.030 * w], k: 0.008 * w, pipih: 1, segs: 40, rings: 24, mat: BULU, col: (x, y, z) => mul(c, (0.72 + 0.34 * halus(-k, -k * 0.55, y)) * belang(x, y, z)), otot: [o(-0.002 * w, 0, 0, 0.0195 * w, 0.018 * w, -k * 0.62, 0, 0.0165 * w), ...[-0.0225, -0.0078, 0.0078, 0.0225].map((z, i) => { const f = i % 3 ? 0.052 : 0.041; return o(0.018 * w, -k + 0.0150 * w, z * w * 0.9, 0.0140 * w, f * w, -k + 0.0118 * w, z * w, 0.0115 * w); })] });
      for (const [i, z] of [-0.0225, -0.0078, 0.0078, 0.0225].entries()) { const f = (i % 3 ? 0.062 : 0.051) * w; b.addTube([[f - 0.004, -k + 0.0125 * w, z * w], [f + 0.007 * w, -k + 0.008 * w, z * w], [f + 0.011 * w, -k + 0.002, z * w]], [0.0032 * w, 0.0025 * w, 0.0006], HITAM, [0.3, 0, 0, 'polos'], 6); }
    },
  };
  const [A1, A2, A3] = cfg.depan, [B1, B2, B3] = cfg.belakang, kakiCol = (a, z0, z1) => (x, y, z) => mul(mix(a, W.kaki, halus(z0, z1, y)), sapu(x, y, z));
  Object.assign(part, {
    depan1: (b) => tungkai(b, [[0.004, 0.01 * q, 0.036 * q], [0, -A1 * 0.45, 0.053 * q], [0, -A1, 0.035 * q]], (x, y, z) => mul(W.atas, sapu(x, y, z)), { pipih: 0.72, k: 0.03 * q }),
    depan2: (b) => { tungkai(b, [[-0.004 * q, 0.004, 0.036 * q], [0, -A2 * 0.35, 0.030 * q], [0, -A2 * 0.8, 0.0215 * q], [0, -A2, 0.0225 * q]], kakiCol(W.atas, -A2 * 0.35, -A2 * 0.75), { k: 0.015 * q }); if (liar) for (let i = 0; i < 9; i++) jumbai(b, [-0.030 * q, -A2 * (0.02 + i * 0.075), (i % 2 - 0.5) * 0.012], [-0.022, -0.055, 0], 0.011, W.atas, W.bawah, 0); },
    depan3: (b) => tungkai(b, [[0.001, 0.002, 0.0225 * q], [0, -A3 * 0.5, 0.0195 * q], [0, -A3, 0.0205 * q]], kakiCol(W.kaki, 0, -1), { k: 0.012 * q, segs: 16, rings: 16 }),
    belakang1: (b) => tungkai(b, [[-0.012 * q, 0.005 * q, 0.045 * q], [-0.006 * q, -B1 * 0.42, 0.074 * q], [0, -B1 * 0.8, 0.049 * q], [0.002, -B1, 0.036 * q]], (x, y, z) => mul(W.atas, sapu(x, y, z)), { pipih: 0.66, k: 0.035 * q, segs: 28 }),
    belakang2: (b) => { tungkai(b, [[0, 0.004, 0.038 * q], [-0.013 * q, -B2 * 0.28, 0.035 * q], [-0.007 * q, -B2 * 0.68, 0.0205 * q], [0, -B2, 0.0195 * q]], kakiCol(W.atas, -B2 * 0.25, -B2 * 0.8), { k: 0.018 * q }); if (liar) for (let i = 0; i < 9; i++) jumbai(b, [-0.040 * q + i * 0.0022 * q, -B2 * (0.08 + i * 0.07), (i % 2 - 0.5) * 0.02], [-0.026, -0.060, 0], 0.014, W.atas, W.bawah, 0); },
    belakang3: (b) => tungkai(b, [[-0.008 * q, 0.008 * q, 0.0165 * q], [0, -B3 * 0.16, 0.0195 * q], [0, -B3 * 0.6, 0.0175 * q], [0, -B3, 0.0200 * q]], kakiCol(W.kaki, 0, -1), { k: 0.012 * q, segs: 16, rings: 20 }),
  });
  const { jambul, alis, ...meshes } = part; if (!liar) meshes.alis = alis;
  return meshes;
}

// ---------- put together ----------
/** Turns part builders and proportions into { meshes, draw, prop, langkah, titik }. */
function hewan(id, cfg, ragam, awal, pilih) {
  const meshes = {}; for (const [j, parts] of Object.entries(ragam)) for (const [k, fn] of Object.entries(parts)) meshes[`${id}_${j ? `${j}_` : ''}${k}`] = fn;
  const daftar = (pose) => { const jenis = pose.jenis ?? awal, { s = 1, nama, extra } = pilih(jenis, pose), { out, kepala } = susun(cfg, { ...pose, skala: s }), all = [...out, ...(extra?.(kepala) || [])]; return all.map(([p, chain]) => [nama(p), s === 1 ? chain : [[[0, 0, 0], { s }], ...chain]]).filter(([n]) => n); };
  const cek = (pose) => { if (pose.jenis && !pilih.jenis.includes(pose.jenis)) throw new Error(`${id}: jenis "${pose.jenis}" tidak ada. Pilihan: ${pilih.jenis.join(', ')}`); if (pose.aksi && !pilih.aksi.includes(pose.aksi)) throw new Error(`${id}: aksi "${pose.aksi}" tidak ada. Pilihan: ${pilih.aksi.join(', ')}`); };
  return {
    meshes, jenis: pilih.jenis, aksi: pilih.aksi, susun: (pose = {}) => daftar(pose),
    draw(draw, mesh, base, pose = {}) { cek(pose); for (const [n, chain] of daftar(pose)) draw(mesh[n], rantai(base, chain)); },
    /** Natural speed in m/s: move the animal by exactly pose.laju, or pass pose.jarak. */
    langkah: (aksi = 'jalan') => cfg.laju[aksi] ?? 0,
    prop(b, { jenis = awal, aksi = 'diam', tunduk = 0, toleh = 0 } = {}) { const pose = { jenis, aksi, tunduk, toleh, t: 0.4 }; cek(pose); for (const [n, chain] of daftar(pose)) tanam(b, chain, () => meshes[n](b)); },
  };
}
const pilihRusa = Object.assign((jenis) => ({ s: { jantan: 1, betina: 0.90, anak: 0.56 }[jenis], extra: (kepala) => (jenis === 'jantan' ? [['tanduk', kepala]] : []),
  nama: (p) => (p === 'ekor2' ? null : `rusa_${p === 'badan' && jenis === 'anak' ? 'badan_anak' : p === 'leher' && jenis !== 'jantan' ? 'leher_betina' : p === 'kaki_b' ? 'kaki' : p}`) }), { jenis: ['jantan', 'betina', 'anak'], aksi: ['diam', 'jalan', 'lari', 'makan'] });
const pilihAnjing = Object.assign((jenis, pose) => { const sedih = pose.sedih ?? (pose.aksi === 'duduk' ? 1 : 0.35), e = (v) => v * Q;
  return { nama: (p) => `anjing_${jenis}_${p === 'kaki_b' ? 'kaki' : p}`, // sad = inner ends of the brows go up
    extra: (kepala) => [-1, 1].map((s) => ['alis', [...kepala, [[e(0.0600), e(0.0535 + 0.003 * sedih), s * e(0.0275)], { rx: s * (sedih * 0.50 + 0.12), ry: -s * 0.50 }]]]) }; }, { jenis: ['cokelat', 'hitam'], aksi: ['diam', 'jalan', 'lari', 'duduk', 'makan'] });
const pilihSerigala = Object.assign(() => ({ nama: (p) => `serigala_${p === 'kaki_b' ? 'kaki' : p}` }), { jenis: ['abu'], aksi: ['diam', 'jalan', 'lari', 'duduk', 'makan'] });

export const HEWAN = {
  rusa: hewan('rusa', RUSA, { '': RUSA_MESH }, 'jantan', pilihRusa),
  anjing: hewan('anjing', ANJING, { cokelat: anjingan(ANJING, WARNA.cokelat, false), hitam: anjingan(ANJING, WARNA.hitam, false) }, 'cokelat', pilihAnjing),
  serigala: hewan('serigala', SERIGALA, { '': anjingan(SERIGALA, WARNA.abu, true) }, 'abu', pilihSerigala),
};
export const rusa = HEWAN.rusa.prop, anjing = HEWAN.anjing.prop, serigala = HEWAN.serigala.prop;
