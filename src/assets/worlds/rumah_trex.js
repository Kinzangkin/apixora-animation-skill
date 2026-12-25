// Rumah T-Rex: bayi T-Rex dibesarkan di rumah desa. Tiga tempat lewat `zona`: 0 pekarangan (jagung), 1 dapur + ruang tamu (steik, kulkas, timbangan, kandang, pintu), 2 muka rumah yang runtuh.
// Hewan digambar oleh kit masing-masing; semua pose bisa diatur dengan awalan: ayamToleh, bayiJijik, trexMulut, ... ditambah X Y Z Hadap Skala Ada.
import { AYAM_MESHES, JARAK_AYAM, POSE_AYAM, drawAyam, titikAyam } from '../props/ayam_kit.js';
import { BAYI_MESHES, POSE_BAYI, drawBayi, titikBayi } from '../props/trex_bayi_kit.js';
import { POSE_TREX, JARAK_TREX, TREX_MESHES, drawTrex, jalurTrex, titikTrex } from '../props/trex_kit.js';
import { PINTU_X, RT_MESHES, ZB, gambarKandang, gambarKulkas, gambarTimbang, jerami, jeramiTabur, ruangTutup, ruangan } from '../props/rumahtrex_kit.js';
import { RUMAH, RUNTUH_MESHES, cl, debu, gambarRumah, lp, sm } from '../props/rumahtrex_runtuh.js';
import { C, mul, rnd } from '../props/parts.js';

const F = 0.06, H = Math.PI / 2, RUMPUT = [0.20, 0.36, 0.10], TANAH = [0.40, 0.27, 0.15];
const JAGUNG = [0, F, 1.5], PIRING = [-1.75, F, 0.35], TIMBANG = [0.55, -0.55], KANDANG = [0.55, -0.55], TINGGI_TREX = 6.1, TUKAR = 0.52; // tumbuh > TUKAR: bayi berganti T-Rex remaja
const cam = (from, to, lookFrom, lookTo, lensMm, o = {}) => ({ from, to, lookFrom, lookTo, lensMm, ...o });
const ramp = (from, to, start = 0, end = 1, ease) => ({ from, to, start, end, ...(ease && { ease }) });
const awal = (pre, POSE, lain) => [...Object.keys(POSE), 'x', 'y', 'z', 'hadap', 'skala', 'ada', ...lain].map((k) => pre + k[0].toUpperCase() + k.slice(1));
const BIASA = { // letak bawaan tiap zona
  0: { ayam: { ada: 1, hadap: 0.95 }, bayi: { ada: 1, hadap: -0.80 }, trex: { ada: 0 } },
  1: { ayam: { ada: 1, x: -0.1, y: 0.65, z: -1.35, hadap: -0.5 }, bayi: { ada: 1, x: -1.35, z: -0.2, hadap: 0.5, skala: 1.25 }, trex: { ada: 0, x: 1.4, z: -0.4, hadap: 0.4, skala: 0.3 } },
  2: { ayam: { ada: 0 }, bayi: { ada: 0 }, trex: { ada: 1, x: 0, skala: 0.36, hadap: 0 } },
};
const ambil = (p, pre, POSE, z) => { const d = BIASA[z][pre], g = (k, v) => p[pre + k[0].toUpperCase() + k.slice(1)] ?? d[k] ?? v, o = { ada: g('ada', 0), x: g('x', null), y: g('y', 0), z: g('z', null), hadap: g('hadap', 0), skala: g('skala', 1), makan: g('makan', 0), pose: {} }; for (const k of Object.keys(POSE)) { const v = p[pre + k[0].toUpperCase() + k.slice(1)]; if (v !== undefined) o.pose[k] = v; } return o; };
/** Berdiri tepat sehingga mulut menyentuh `target` saat makan = 1: cari tunduk yang tingginya pas, lalu mundurkan badan. */
function santap(titik, nama, a, t, target, at) {
  const pose = (u) => ({ ...a.pose, tunduk: u, mulut: 0, paruh: 0, jijik: 0, senang: 0, toleh: 0, miring: 0, getar: 0, kunyah: 0 }), di = (u) => titik(at(0, F + a.y, 0, { ry: a.hadap, s: a.skala }), pose(u), 0, nama);
  let lo = -0.6, hi = 1; for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; if (di(m)[1] > target[1]) lo = m; else hi = m; } const T = (lo + hi) / 2, q = di(T);
  if (a.pose.kunyah > 0 && a.makan > 0.9) a.makan -= 0.22 * a.pose.kunyah * (0.5 + 0.5 * Math.sin(t * 17)); // merenggut, mengunyah, merenggut lagi
  else if (a.makan > 0.5 && a.makan < 1) a.makan += 0.03 * Math.sin(t * 11); if (a.makan) a.pose.tunduk = lp(a.pose.tunduk ?? 0, T, a.makan); a.x ??= target[0] - q[0]; a.z ??= target[2] - q[2];
}
/** T-Rex berjalan lurus dari z0 ke z1 dengan tapak tertanam; u 0..1 = kemajuan waktu. */
function melangkah(a, z0, z1, u) { const J = jalurTrex((k) => [a.x ?? 0, lp(z0, z1, k), a.hadap], u, Math.max(0.4, Math.abs(z1 - z0) / (JARAK_TREX * a.skala)), a.skala); a.z = J.z; Object.assign(a.pose, J.pose); }
/** Kusen di leher: palang atas bertumpu di tengkuk, kedua tiang patah menggantung di kiri dan kanan. */
function kalungDi(trex, base, t, at, k) {
  const a = titikTrex(base, trex.pose, t, 'kepala'), b = titikTrex(base, trex.pose, t, 'punggung'), s = trex.skala, u = 0.40, n = a.map((v, i) => lp(v, b[i], u)), ry = Math.atan2(a[0] - b[0], a[2] - b[2]);
  const P = [n[0], n[1] + LEHER * s, n[2]], z = Math.max(0.03, P[2]); return at(lp(0, P[0], k), lp(F + RUMAH.ph, P[1], k), lp(0.03, trex.hadap ? P[2] : z, k), { ry: ry * k, rx: 0.12 * k, rz: 0.17 * k + Math.sin(t * 2.2) * 0.012 * k });
}
const LEHER = 0.62;

function lanskap(b, place, dekat) {
  b.addBox(0, F - 0.52, -20, 90, 1, 80, RUMPUT, [0.95, 0, 0, 'rumput']);
  for (const [x, z, s, r] of [[-14, -30, 1.5, 6], [3, -36, 1.9, 7], [17, -30, 1.4, 6]]) place(b, 'bukit', [x, z], { s, trees: 5, seed: r });
  for (let i = 0; i < 6; i++) b.addBox(-26 + i * 10 + (i % 2) * 2, F - 0.005, -19 - (i % 3) * 2.5, 9.5, 0.03, 6, i % 2 ? [0.52, 0.42, 0.13] : [0.26, 0.42, 0.11], [0.95, 0, 0, 'rumput']);
  for (const [x, z, s, seed] of dekat) place(b, 'pohon', [x, z], { style: 'bulat', s, seed, detail: 0.6 });
}
/** Tanah telanjang: beberapa bulatan pipih bertumpuk, tepi tak rata. */
const titian = (b, x, z, rx, rz, seed) => { for (let i = 0; i < 9; i++) b.at([x + (i ? (rnd(i, seed) - 0.5) * rx * 0.9 : 0), F - 0.004 + i * 0.0012, z + (i ? (rnd(i, seed + 1) - 0.5) * rz * 0.9 : 0)], { ry: i * 1.3, s: [rx * (i ? 0.30 : 0.52), 1, rz * (i ? 0.30 : 0.52)] }, () => { const c = mul(TANAH, 0.93 + rnd(i, seed + 2) * 0.12); b.addLathe(0, 0, [[1, 0, c], [0.96, 0.004, c], [0, 0.004, c]], 30, [0.95, 0, 0, 'tanah']); }); };

export default {
  id: 'rumah_trex',
  title: 'Rumah T-Rex',
  desc: 'rumah desa tempat bayi T-Rex dibesarkan ayam, lewat `zona`: 0 pekarangan (makan jagung, jijik, ingin daging), 1 dapur dan ruang tamu (steik, kulkas dikosongkan, timbangan, kandang meledak, kepala di pintu), 2 muka rumah yang runtuh keping demi keping (`rusak`)',
  groundY: F,
  safeZone: { xMin: -3.5, xMax: 3.5, zMin: -2, zMax: 4.5 },
  lamps: [[0, 2.5, 0.6, 1]],
  sceneProps: ['zona', 'jagung', 'pikir', 'steik', 'tulang', 'kulkas', 'pintuKulkas', 'tumbuh', 'kandang', 'pintu', 'retakDinding', 'rusak', 'kalung', 'ayamJalan', 'kepul', 'bangku', 'lampu', 'gigitan', 'jalan', 'keZ', ...awal('ayam', POSE_AYAM, ['makan']), ...awal('bayi', POSE_BAYI, ['makan']), ...awal('trex', POSE_TREX, ['makan'])],
  getLamps(t, p) {
    if (Math.round(p.zona ?? 0) !== 1) return [];
    const k = p.pintuKulkas ?? 0, l = p.lampu ?? 1; return [[-1.9, 2.45, 0.4, l], [1.9, 2.45, 0.3, l], [3.7, 1.7, -1.8, 0.5 * l], [-0.75, 1.25, -1.35, (0.15 + 0.35 * (1 - l)) * k]];
  },
  build(b) { b.addBox(0, -30, 0, 0.1, 0.1, 0.1, C.stone); },

  meshes: {
    ...AYAM_MESHES, ...BAYI_MESHES, ...TREX_MESHES, ...RT_MESHES, ...RUNTUH_MESHES,
    z0(b, place) {
      lanskap(b, place, [[-6.5, -9, 1.3, 2], [5.6, -8.5, 1.35, 5], [9, -13, 1.6, 8], [-11, -15, 1.7, 3]]);
      titian(b, 0, 0.9, 3.4, 2.6, 3); titian(b, 0.4, -1.6, 2.6, 2.6, 21);
      place(b, 'lumbung_silo', [-1.7, -5.2], { ry: 0.16 }); b.at([1.75, F, -1.5], { ry: -0.35 }, () => jerami(b, 1)); b.at([1.62, F + 0.475, -1.55], { ry: -0.15 }, () => jerami(b, 7)); b.at([-1.75, F, -1.1], { ry: 0.5 }, () => jerami(b, 4));
      jeramiTabur(b, 0, 1.45, 1.0, 190, 2); jeramiTabur(b, 1.7, -1.2, 0.9, 70, 9); jeramiTabur(b, -1.7, -0.8, 0.9, 70, 12);
      for (const [x, z, ry, L] of [[-3.6, -2.6, 0.1, 3.4], [3.5, -2.9, -0.12, 3.6]]) place(b, 'pagar', [x, z], { ry, length: L });
      place(b, 'tong', [0.62, -2.2], { s: 0.9 }); place(b, 'gerobak', [3.1, -4.6], { ry: -0.5, load: 'jerami', s: 0.9 });
      for (const [x, z, s] of [[-2.6, 0.2, 0.8], [2.7, 0.3, 0.9], [-2.9, 2.4, 0.7], [2.2, 2.6, 0.6], [-3.4, -1.8, 1]]) place(b, 'rumput', [x, z], { s, seed: Math.round(x * 9 + 40) }); place(b, 'bunga', [-2.5, -2.1], { s: 0.9, seed: 3 }); place(b, 'bunga', [2.6, -2.2], { s: 0.9, seed: 6 });
    },
    z1: ruangan, tutup1: ruangTutup,
    kebun(b, place) { b.addBox(0, F - 0.54, -14, 60, 1, 22.6, RUMPUT, [0.95, 0, 0, 'rumput']); place(b, 'jalan_setapak', [PINTU_X, -5.2], { length: 5 }); place(b, 'pagar', [0.6, -8], { length: 7 }); place(b, 'semak', [1.2, -4.2], { bloom: [0.74, 0.2, 0.3] }); place(b, 'semak', [3.4, -4.6], {}); place(b, 'pohon', [4.4, -9], { style: 'bulat', detail: 0.6 }); place(b, 'pohon', [0.4, -11], { style: 'bulat', detail: 0.6, seed: 4 }); place(b, 'bukit', [3, -22], { s: 1.4 }); },
    z2(b, place) {
      lanskap(b, place, [[-5.2, -5.5, 1.35, 2], [5.6, -7, 1.5, 5], [9.5, -13, 1.6, 8], [-10, -13, 1.7, 3]]);
      place(b, 'jalan_setapak', [0, 5.4], { length: 5, w: 1.3 }); titian(b, 0, 1.6, 2.4, 2.6, 8);
      for (const s of [-1, 1]) { place(b, 'pagar', [s * 3.9, 3.2], { length: 2.6, col: [0.72, 0.70, 0.64] }); place(b, 'semak', [s * 3.35, 0.7], { s: 0.9, seed: 4 + s, bloom: s > 0 ? [0.74, 0.2, 0.3] : null }); place(b, 'bunga', [s * 3.6, 2.6], { seed: 5 + s }); place(b, 'rumput', [s * 2.9, 4.4], { seed: 9 + s }); }
      b.at([2.35, F, 4.1], { ry: -0.25 }, () => { b.addBevelBox(0, 0.5, 0, 0.09, 1.0, 0.09, C.woodLight, [0.8, 0, 0, 'auto'], 0.015); b.addBevelBox(0, 1.08, 0.03, 0.24, 0.2, 0.42, [0.60, 0.10, 0.06], [0.35, 0.1, 0], 0.05); b.addBox(0, 1.08, 0.243, 0.17, 0.02, 0.01, [0.1, 0.02, 0.02]); b.addBevelBox(0.135, 1.2, 0.05, 0.015, 0.16, 0.03, [0.78, 0.6, 0.1], [0.4, 0, 0], 0.004); });
    },
  },

  animate({ draw, mesh, life, t, p, at, shadow }) {
    const z = Math.round(p.zona ?? 0), ctx = { draw, mesh, life, t, shadow, at };
    const ayam = ambil(p, 'ayam', POSE_AYAM, z), bayi = ambil(p, 'bayi', POSE_BAYI, z), trex = ambil(p, 'trex', POSE_TREX, z); trex.pose.remaja ??= 1;
    const taruh = (a, dx = 0, dz = 0) => at(a.x ?? dx, F + a.y, a.z ?? dz, { ry: a.hadap, s: a.skala });

    if (z === 0) {
      draw(mesh.z0, at(0, 0, 0)); const j = p.jagung ?? 1; if (j > 0.02) draw(mesh.ay_tumpukJagung, at(...JAGUNG, { ry: 0.3, s: 1.25 * Math.cbrt(j) }));
      for (let i = 0; i < 26; i++) { const a = rnd(i) * 6.28, r = 0.30 + rnd(i, 1) * 0.28; draw(mesh.ay_jagung, at(JAGUNG[0] + Math.cos(a) * r, F + 0.012, JAGUNG[2] + Math.sin(a) * r * 0.7, { ry: i * 2 })); }
      santap(titikAyam, 'paruh', ayam, t, [JAGUNG[0] - 0.14, F + 0.055, JAGUNG[2] + 0.02], at); santap(titikBayi, 'mulut', bayi, t, [JAGUNG[0] + 0.14, F + 0.055, JAGUNG[2] - 0.02], at);
      if (!shadow) { life.motes(draw, t, { count: 22, area: [-2.5, 2.5, 0.2, 2.4, -2, 2.4], size: 0.010 }); life.birds(draw, t, { count: 4, y: 9, z: -22 }); }
    }

    if (z === 1) {
      draw(mesh.z1, at(0, 0, 0)); draw(mesh.kebun, at(0, 0, 0)); if (!shadow) draw(mesh.tutup1, at(0, 0, 0));
      for (const [s, m] of [[-1, 'rtTiraiKiri'], [1, 'rtTiraiKanan']]) draw(mesh[m], at(-2.75 + s * 0.62, F + 2.40, ZB + 0.12, { rz: Math.sin(t * 0.8 + s) * 0.012 }));
      const g = p.retakDinding ?? 0, gg = g > 0 && g < 1 ? Math.sin(t * 41) * 0.012 * g : 0; draw(mesh.rrKusen, at(PINTU_X + gg, F + RUMAH.ph + 0.05 * g, ZB + 0.02 + 0.07 * g, { rz: 0.05 * g + gg, rx: 0.05 * g })); for (const s of [-1, 1]) draw(mesh.rrKaki, at(PINTU_X + s * (RUMAH.pw / 2 + 0.065 + 0.05 * g), F + 0.5, ZB + 0.02 + 0.03 * g, { rz: -s * 0.06 * g }));
      draw(mesh.rrPintu, at(PINTU_X - 0.47 + Math.cos((p.pintu ?? 0) * 1.75) * 0.47, F, ZB + 0.03 + Math.sin((p.pintu ?? 0) * 1.75) * 0.47, { ry: -(p.pintu ?? 0) * 1.75 }));
      if (g > 0.05) { draw(mesh.rtRetak, at(PINTU_X, F, ZB + 0.012, { s: [0.72 + 0.4 * g, 0.86 + 0.14 * g, 1] })); if (!shadow) for (let i = 0; i < 16; i++) { const u = (t * 0.8 + rnd(i)) % 1; draw(mesh.rrDebu1, at(PINTU_X + (rnd(i, 1) - 0.5) * 1.7, F + 2.5 - u * u * 2.4, ZB + 0.15 + rnd(i, 2) * 0.3, { s: 0.03 * g * (1 - u * 0.5) })); } }
      gambarKulkas(ctx, p.kulkas ?? 0, p.pintuKulkas ?? 0);
      const n = p.steik; let target = [PIRING[0], F + 0.06, PIRING[2]];
      if (n !== undefined) {
        const besar = n > 1.01 || (p.tulang ?? 0) > 0, ts = 0.062; draw(mesh[besar ? 'rtTalenan' : 'rtPiring'], at(...PIRING)); const N = Math.ceil(n - 0.001);
        for (let i = 0; i < N; i++) { const s = i === N - 1 ? Math.min(1, n - i) : 1, x = PIRING[0] + (rnd(i, 3) - 0.5) * 0.11, zz = PIRING[2] + (rnd(i, 4) - 0.5) * 0.08; if (s > 0.06) draw(mesh.ay_steik, at(x, F + 0.022 + i * ts, zz, { ry: 0.4 + i * 2.1, rz: (rnd(i, 5) - 0.5) * 0.12, s: 1.22 * s })); }
        target = [PIRING[0], F + 0.05 + Math.max(0, n - 1) * ts, PIRING[2]];
      }
      for (let i = 0; i < Math.round(p.tulang ?? 0); i++) { const a = 0.4 + i * 2.4, r = 0.52 + rnd(i, 2) * 0.28; draw(mesh.ay_tulang, at(PIRING[0] + Math.cos(a) * r, F + 0.004 + (i % 3) * 0.004, PIRING[2] + Math.sin(a) * r * 0.75, { ry: i * 1.7 })); }
      if (p.bangku ?? (ayam.ada && ayam.y > 0.5)) draw(mesh.rtBangku, at(ayam.x, F, ayam.z));
      if (bayi.makan) { bayi.x = p.bayiX ?? null; bayi.z = p.bayiZ ?? null; santap(titikBayi, 'mulut', bayi, t, target, at); }
      if (p.gigitan > 0.02) { const m = titikBayi(taruh(bayi), bayi.pose, t, 'mulut'); draw(mesh.ay_steik, at(...m, { ry: bayi.hadap + 1.2, rz: 0.25 * Math.sin(t * 17), s: p.gigitan * bayi.skala })); } // potongan yang masih menjulur dari mulut
      if (p.jalan !== undefined) melangkah(trex, trex.z, p.keZ ?? trex.z, p.jalan);
      if (p.tumbuh !== undefined) { // satu garis besar badan: tinggi kepala naik mulus, ganti badan di balik kepulan
        const k = cl(p.tumbuh), remaja = k > TUKAR, hb = lp(0.66, 1.38, Math.min(1, k / TUKAR)), ht = lp(1.38, 2.35, cl((k - TUKAR) / (1 - TUKAR))), a = remaja ? trex : bayi; bayi.ada = remaja ? 0 : 1; trex.ada = remaja ? 1 : 0;
        a.x = p[remaja ? 'trexX' : 'bayiX'] ?? TIMBANG[0] - (remaja ? 0.22 : 0); a.z = p[remaja ? 'trexZ' : 'bayiZ'] ?? TIMBANG[1]; a.hadap = p[remaja ? 'trexHadap' : 'bayiHadap'] ?? (remaja ? 0.78 : 0.95); a.y = 0.15; const sk = remaja ? ht / TINGGI_TREX : hb / 0.66; a.skala = sk * (1 + 0.04 * Math.sin(k * 60) * (k > 0 && k < 1 ? 1 : 0));
        gambarTimbang(ctx, k, TIMBANG, 0.15 + (remaja ? ht : hb)); if (!shadow) debu(draw, mesh, at, [TIMBANG[0], F + 0.7, TIMBANG[1] + 0.2], (k - TUKAR + 0.07) / 0.17, { n: 16, luas: 0.85, r: 0.46, naik: 0.9, seed: 2 }, t);
      }
      if (p.kandang !== undefined) { gambarKandang(ctx, p.kandang, ...KANDANG); for (const [a, pre] of [[trex, 'trex'], [bayi, 'bayi']]) { a.x = p[`${pre}X`] ?? KANDANG[0] + (a === trex ? 0.12 : 0); a.z = p[`${pre}Z`] ?? KANDANG[1]; a.hadap = p[`${pre}Hadap`] ?? H * 0.93; a.y = 0.07; } trex.skala = p.trexSkala ?? lp(0.205, 0.27, sm(p.kandang)); bayi.ada = p.bayiAda ?? 0; trex.ada = p.trexAda ?? 1; if (p.kandang > 0.1 && p.kandang < 0.5) trex.pose.getar ??= 0.6; }
      if (!shadow) life.motes(draw, t, { count: 20, area: [-3, 3, 0.5, 2.5, -2, 1], size: 0.007 });
    }

    if (z === 2) {
      const r = cl(p.rusak ?? 0), s = trex.skala; if (trex.z === null) melangkah(trex, -2.15, 0.35, cl((r - 0.13) / 0.55)); // melangkah keluar, berhenti sebelum muka rumah rebah
      draw(mesh.z2, at(0, 0, 0)); const base = taruh(trex), k = p.kalung ?? sm(r, 0.36, 0.46); gambarRumah(ctx, r, { F, kalung: k > 0 && trex.ada ? kalungDi(trex, base, t, at, k) : null });
      const j = p.ayamJalan; if (j !== undefined) { ayam.ada = 1; ayam.x ??= lp(0.62, 0.42, sm(j, 0.3, 1)); ayam.z ??= lp(-0.8, 3.3, j); ayam.y ||= 0.05 * Math.exp(-(((ayam.z - 2.0) / 0.8) ** 2)); ayam.pose.langkah ??= j * 4.1 / JARAK_AYAM; ayam.hadap = p.ayamHadap ?? -0.06; }
      if (!shadow) { life.birds(draw, t, { count: 5, y: 9, z: -20 }); if (r > 0.85) life.motes(draw, t, { count: 40, area: [-3, 3, 0.2, 2.6, -3, 2.5], size: 0.016, color: [0.8, 0.7, 0.52] }); }
    }

    if (ayam.ada) drawAyam(ctx, taruh(ayam), ayam.pose, t); if (bayi.ada) drawBayi(ctx, taruh(bayi), bayi.pose, t); if (trex.ada) drawTrex(ctx, taruh(trex), trex.pose, t);
    const kp = p.kepul ?? 0; if (kp > 0 && !shadow) { const a = trex.ada ? trex : bayi; debu(draw, mesh, at, [a.x ?? 0, F + 0.4, a.z ?? 0], kp, { n: 18, luas: 1.2, r: 0.5, naik: 0.9, seed: 4 }, t); }
    const pk = p.pikir ?? 0; if (pk > 0.01 && !shadow) { // balon pikiran di kiri atas kepala bayi
      const a = titikBayi(taruh(bayi), bayi.pose, t, 'kepala'), c = [a[0] - 0.14, a[1] + 0.60 + Math.sin(t * 1.6) * 0.015, a[2] + 0.05], u = (q) => sm(pk, q, q + 0.45);
      draw(mesh.rtBola, at(lp(a[0], c[0], 0.22), lp(a[1], c[1], 0.32), c[2], { s: 0.030 * u(0) })); draw(mesh.rtBola, at(lp(a[0], c[0], 0.42), lp(a[1], c[1], 0.50), c[2], { s: 0.048 * u(0.15) })); const e = u(0.4) * (1 + 0.12 * Math.sin(Math.PI * u(0.4)));
      if (e > 0.02) { draw(mesh.rtBalon, at(...c, { s: 0.66 * e })); draw(mesh.ay_steik, at(c[0], c[1], c[2] + 0.055 * e, { rx: H * 0.96, ry: Math.sin(t * 2) * 0.12, s: 1.08 * e })); }
    }
  },
  crowd: [],

  lighting: {
    rt_siang: { base: 'vibrant_day', sunDir: [0.42, 0.74, 0.62], sunColor: [1.45, 1.28, 1.0], skyColor: [0.42, 0.62, 0.86], groundColor: [0.30, 0.30, 0.24], fogDensity: 0.006, luma: [70, 205] },
    rt_dalam: { base: 'vibrant_day', sunDir: [0.30, 0.62, 0.72], sunColor: [0.82, 0.70, 0.52], skyColor: [0.44, 0.45, 0.48], groundColor: [0.34, 0.26, 0.20], fogDensity: 0, lampGlow: 0.8, lampColor: [1.0, 0.78, 0.48], emissive: 1, luma: [55, 200] },
    rt_malam: { base: 'room_dark', emissive: 0.35, stars: 0, moonDisc: [0, 0, 0], sunDir: [0.30, 0.7, 0.72], sunColor: [0.20, 0.26, 0.42], skyColor: [0.16, 0.20, 0.34], groundColor: [0.10, 0.10, 0.14], fogDensity: 0, lampGlow: 1.2, lampColor: [0.95, 0.90, 0.78], exposure: 1.15, luma: [18, 140] },
  },

  shots: {
    // zona 0: pekarangan
    rt_pekarangan: { desc: 'jauh; pekarangan: ayam mematuk jagung, bayi T-Rex yang lebih besar menonton', showCharacter: false, sceneProps: { zona: 0, ayamMakan: ramp(0, 1, 0.3, 0.5), bayiMiring: ramp(0, 0.8, 0.3, 0.6), bayiLirik: 0.4 }, camera: cam([0.5, 1.1, 5.2], [0.35, 0.9, 4.2], [0, 0.72, 0.4], [0.05, 0.55, 0.9], 40) },
    rt_ayam_makan: { desc: 'dekat; ayam mematuk jagung, bayi menatap heran di belakangnya', showCharacter: false, sceneProps: { zona: 0, ayamMakan: ramp(0, 1, 0.3, 0.5), bayiMiring: ramp(-0.5, 0.8, 0.4, 0.7), bayiLirik: 0.5 }, camera: cam([-0.55, 0.62, 3.3], [-0.45, 0.55, 3.05], [0.02, 0.36, 1.35], [0.02, 0.34, 1.35], 46) },
    rt_bayi_tiru: { desc: 'dekat; bayi meniru ibunya: menunduk ke tumpukan jagung', showCharacter: false, sceneProps: { zona: 0, bayiMakan: { kunci: [[0.1, 0], [0.4, 1], [0.5, 1], [0.66, 0.45]] }, bayiMulut: ramp(0, 0.6, 0.25, 0.4), bayiKunyah: ramp(0, 1, 0.5, 0.58), ayamToleh: 0.4, ayamMiring: 0.4 }, camera: cam([0.05, 0.60, 3.35], [0.08, 0.52, 3.05], [0.10, 0.36, 1.35], [0.12, 0.30, 1.35], 46) },
    rt_jijik: { desc: 'dekat; muka jijik, lidah keluar, butir jagung terlempar', showCharacter: false, sceneProps: { zona: 0, bayiHadap: -0.35, bayiJijik: ramp(0, 1, 0.12, 0.3) }, camera: cam([0.18, 0.66, 2.95], [0.22, 0.64, 2.75], [0.24, 0.50, 1.3], [0.24, 0.50, 1.3], 56) },
    rt_ayam_datar: { desc: 'dekat; wajah ayam menatap datar, berkedip', showCharacter: false, sceneProps: { zona: 0, ayamHadap: 0.45, ayamX: -0.35, ayamZ: 1.4, ayamToleh: ramp(0.5, -0.35, 0.25, 0.45), ayamMata: { from: 1, to: 0.45, start: 0.55, end: 0.7 }, bayiX: 0.55, bayiZ: 0.7 }, camera: cam([-0.30, 0.50, 2.75], [-0.30, 0.48, 2.6], [-0.33, 0.36, 1.4], [-0.33, 0.36, 1.4], 66) },
    rt_mau_daging: { desc: 'sedang; bayi menatap kamera, balon pikiran berisi steik muncul (pikir 0>1)', showCharacter: false, sceneProps: { zona: 0, bayiHadap: -0.10, bayiX: 0.20, bayiZ: 1.2, jagung: 0, ayamX: -0.42, ayamZ: 0.8, ayamHadap: 0.6, ayamToleh: 0.3, pikir: ramp(0, 1, 0.2, 0.5), bayiLirik: ramp(0, -0.6, 0.45, 0.6), bayiMiring: ramp(0, 0.5, 0.4, 0.6) }, camera: cam([0.0, 0.85, 4.4], [0.0, 0.85, 4.0], [0.02, 0.70, 1.2], [0.02, 0.72, 1.2], 46) },
    rt_ilmuwan_kebun: { desc: 'sedang; ilmuwan berpikir di samping bayi dan ayam', character: 'ilmuwan', heroPosition: [-0.62, 0.056, 0.9], mood: 'think', sceneProps: { zona: 0, jagung: 0, ayamX: 0.05, ayamZ: 1.9, ayamHadap: 0.4, bayiX: 0.55, bayiZ: 1.4, bayiHadap: -0.5, bayiTunduk: -0.5 }, camera: cam([0.1, 1.25, 5.8], [0.1, 1.2, 5.3], [0, 1.0, 1], [0, 1.0, 1], 40) },
    // zona 1: dapur
    rt_dapur: { desc: 'jauh; dapur dan kulkas, bayi menunggu di depan piring steik, ayam di bangku', showCharacter: false, lighting: 'rt_dalam', sceneProps: { zona: 1, steik: 1, bayiMakan: 0.001, bayiHadap: 0.7, bayiSkala: 1, bayiSenang: 0.6 }, camera: cam([-0.65, 1.30, 3.6], [-0.85, 1.15, 3.1], [-1.55, 0.85, -1.2], [-1.6, 0.72, -1.0], 30) },
    rt_satu_steik: { desc: 'dekat; satu steik lenyap dalam satu gigitan', showCharacter: false, lighting: 'rt_dalam', sceneProps: { zona: 1, steik: ramp(1, 0, 0.34, 0.38), gigitan: { kunci: [[0.34, 0], [0.38, 0.62], [0.58, 0.55], [0.62, 0.32], [0.76, 0.28], [0.8, 0]] }, bayiHadap: 0.75, bayiSkala: 1, bayiMakan: { kunci: [[0.08, 0.001], [0.32, 1], [0.38, 1], [0.52, 0.12]] }, bayiMulut: { kunci: [[0.1, 0], [0.28, 1], [0.38, 0.2]] }, bayiKunyah: ramp(0, 1, 0.44, 0.52) }, camera: cam([-1.35, 0.85, 2.35], [-1.45, 0.75, 2.05], [-1.85, 0.36, 0.15], [-1.85, 0.36, 0.15], 40) },
    rt_kunyah: { desc: 'dekat; wajah bayi puas menatap kamera, piring kosong', showCharacter: false, lighting: 'rt_dalam', sceneProps: { zona: 1, steik: 0, bayiMakan: 0.001, bayiHadap: 0.35, bayiSkala: 1, bayiSenang: ramp(0, 1, 0.2, 0.4), bayiMiring: 0.3 }, camera: cam([-1.75, 0.72, 1.95], [-1.75, 0.70, 1.8], [-1.82, 0.48, 0.2], [-1.82, 0.48, 0.2], 52) },
    rt_sepuluh_steik: { desc: 'sedang; esoknya: menara sepuluh steik, bayi sudah lebih besar', showCharacter: false, lighting: 'rt_dalam', sceneProps: { zona: 1, steik: 10, bayiMakan: 0.001, bayiHadap: 0.8, bayiSkala: 1.45, bayiLirik: 0.3, bayiMulut: ramp(0.1, 0.8, 0.4, 0.7) }, camera: cam([-1.2, 1.10, 3.3], [-1.35, 1.05, 2.9], [-1.85, 0.62, 0.1], [-1.85, 0.62, 0.1], 38) },
    rt_steik_habis: { desc: 'sedang; menara steik menyusut dari sepuluh ke nol, tulang bertambah', showCharacter: false, lighting: 'rt_dalam', sceneProps: { zona: 1, steik: ramp(10, 0, 0.05, 0.9, 'linear'), tulang: ramp(0, 9, 0.12, 0.92, 'linear'), bayiHadap: 0.8, bayiSkala: 1.45, bayiMakan: 1, bayiKunyah: 1 }, camera: cam([-1.2, 1.15, 3.1], [-1.3, 1.05, 2.9], [-1.85, 0.52, 0.1], [-1.85, 0.48, 0.1], 38) },
    rt_ayam_bangku: { desc: 'dekat; ayam di bangku menonton, menoleh pelan ke kamera', showCharacter: false, lighting: 'rt_dalam', sceneProps: { zona: 1, bayiAda: 0, ayamHadap: -0.3, ayamToleh: ramp(-0.7, 0.4, 0.3, 0.6) }, camera: cam([-0.25, 1.15, 0.15], [-0.22, 1.12, 0.0], [-0.1, 0.98, -1.35], [-0.1, 0.98, -1.35], 60) },
    rt_kulkas_isi: { desc: 'sedang; pintu kulkas terbuka, isinya lenyap satu per satu, sampah beterbangan ke lantai (kulkas 0>1)', showCharacter: false, lighting: 'rt_dalam', sceneProps: { zona: 1, pintuKulkas: ramp(0, 1, 0.02, 0.2), kulkas: ramp(0, 1, 0.25, 0.92, 'linear'), bayiAda: 0, ayamX: 0.05, ayamHadap: -0.9 }, camera: cam([-0.6, 1.25, 2.6], [-0.7, 1.15, 2.2], [-0.85, 0.85, -1.9], [-0.85, 0.80, -1.8], 38) },
    rt_kulkas_pantat: { desc: 'sedang; malam: kulkas kosong menyala, hanya pantat dan ekor bayi yang menyembul', showCharacter: false, lighting: 'rt_malam', sceneProps: { zona: 1, pintuKulkas: 1, kulkas: 1, lampu: 0, bayiX: -0.90, bayiZ: -1.74, bayiHadap: 2.92, bayiSkala: 1.7, bayiTunduk: 0.35, bayiSenang: 0.5, ayamX: 0.05, ayamHadap: -0.7 }, camera: cam([0.15, 1.15, 1.9], [0.0, 1.05, 1.5], [-0.80, 0.78, -1.8], [-0.80, 0.75, -1.8], 36) },
    rt_ilmuwan_kulkas: { desc: 'sedang; ilmuwan kaget di depan kulkas kosong', character: 'ilmuwan', heroPosition: [-0.25, 0.056, -0.6], mood: 'surprised', lighting: 'rt_dalam', sceneProps: { zona: 1, pintuKulkas: 1, kulkas: 1, ayamAda: 0, bangku: 0, bayiX: -0.90, bayiZ: -1.74, bayiHadap: 2.92, bayiSkala: 1.7, bayiTunduk: 0.35, bayiSenang: 0.5 }, camera: cam([-0.4, 1.35, 3.4], [-0.45, 1.35, 3.0], [-0.55, 1.02, -1], [-0.55, 1.02, -1], 36) },
    rt_tumbuh: { desc: 'jauh; di timbangan dan papan tinggi: bayi tumbuh menjadi remaja yang memenuhi ruangan (tumbuh 0>1)', showCharacter: false, lighting: 'rt_dalam', sceneProps: { zona: 1, tumbuh: ramp(0, 1, 0.05, 0.92, 'linear'), ayamX: -0.75, ayamZ: 0.5, ayamY: 0.65, ayamHadap: 0.8, ayamTunduk: ramp(0, -0.8, 0.2, 0.9) }, camera: cam([0.5, 1.1, 3.2], [0.6, 1.3, 4.6], [0.62, 0.85, -0.8], [0.80, 1.15, -0.8], 31) },
    rt_jarum: { desc: 'dekat; jarum timbangan berputar naik, papan tinggi di belakangnya', showCharacter: false, lighting: 'rt_dalam', sceneProps: { zona: 1, tumbuh: ramp(0.05, 0.5, 0, 0.95, 'linear'), ayamAda: 0 }, camera: cam([1.05, 1.55, 1.7], [1.10, 1.62, 1.35], [1.22, 1.50, -0.9], [1.24, 1.54, -0.9], 42) },
    rt_kandang_sesak: { desc: 'dekat; wajah remaja terjepit di balik jeruji yang menggembung', showCharacter: false, lighting: 'rt_dalam', sceneProps: { zona: 1, ayamAda: 0, kandang: ramp(0, 0.42, 0.1, 0.9), trexLirik: 0.2, trexToleh: ramp(-0.6, -0.9, 0.3, 0.6) }, camera: cam([1.75, 1.15, 2.0], [1.7, 1.12, 1.7], [1.05, 0.92, -0.45], [1.05, 0.95, -0.45], 44) },
    rt_kandang_pecah: { desc: 'sedang; kandang menggembung lalu meledak, jeruji melengkung ke luar (kandang 0>1)', showCharacter: false, lighting: 'rt_dalam', sceneProps: { zona: 1, ayamX: -1.35, ayamZ: 0.1, ayamHadap: 0.9, ayamLompat: { from: 0, to: 0.7, start: 0.55, end: 0.62 }, kandang: ramp(0, 1, 0.1, 0.85, 'linear'), trexToleh: -0.75, trexMulut: ramp(0, 0.6, 0.5, 0.65) }, camera: cam([1.1, 1.30, 4.8], [1.0, 1.20, 4.6], [0.72, 0.88, -0.6], [0.72, 0.88, -0.6], 32) },
    rt_pintu_dalam: { desc: 'sedang; dari dalam: remaja mendorong kepalanya ke pintu depan, dinding retak', showCharacter: false, lighting: 'rt_dalam', sceneProps: { zona: 1, bayiAda: 0, trexAda: 1, pintu: 1, trexX: 2.2, trexHadap: 3.14, trexSkala: 0.34, trexZ: 0.05, keZ: -1.35, jalan: ramp(0.12, 1, 0, 0.88, 'linear'), trexTunduk: 0.2, trexGetar: ramp(0, 0.7, 0.72, 0.82), retakDinding: ramp(0, 1, 0.6, 0.95), ayamX: 1.05, ayamZ: 0.35, ayamHadap: 2.4 }, camera: cam([1.45, 1.40, 3.5], [1.55, 1.30, 3.0], [2.02, 1.05, -1.8], [2.02, 1.08, -1.8], 36) },
    rt_pintu_kepala: { desc: 'sedang; kepala remaja menyembul dari pintu ke ruang tamu, tersangkut, ayam menonton', showCharacter: false, lighting: 'rt_dalam', sceneProps: { zona: 1, bayiAda: 0, trexAda: 1, pintu: 1, trexX: 2.2, trexHadap: 0, trexSkala: 0.41, trexZ: -4.75, keZ: -3.55, jalan: ramp(0.25, 1, 0, 0.8, 'linear'), trexTunduk: 0.32, trexToleh: ramp(0, -0.3, 0.6, 0.85), retakDinding: ramp(0, 1, 0.35, 0.8), ayamX: 1.35, ayamZ: -0.5, ayamY: 0.65, ayamHadap: 2.2, ayamToleh: 0.4 }, camera: cam([1.7, 1.40, 2.6], [1.75, 1.35, 2.2], [2.05, 1.22, -2.2], [2.05, 1.22, -2.2], 36) },
    // zona 2: muka rumah
    rt_rumah: { desc: 'jauh; rumah desa yang masih utuh, pintu bergetar', showCharacter: false, sceneProps: { zona: 2, rusak: ramp(0, 0.12, 0.3, 1) }, camera: cam([1.2, 1.8, 10.4], [0.8, 1.7, 9.2], [0, 1.9, 0], [0, 1.8, 0], 34) },
    rt_pintu_lepas: { desc: 'sedang; daun pintu terlempar ke arah kamera, moncong remaja keluar', showCharacter: false, sceneProps: { zona: 2, rusak: ramp(0.08, 0.43, 0.05, 0.95, 'linear') }, camera: cam([-0.7, 1.35, 6.2], [-0.6, 1.4, 5.6], [0.1, 1.25, 0], [0.05, 1.35, 0], 36, { shake: 0.02 }) },
    rt_muka_rebah: { desc: 'sedang, dari samping; seluruh muka rumah rebah melewati T-Rex yang diam', showCharacter: false, sceneProps: { zona: 2, rusak: ramp(0.42, 0.76, 0.05, 0.9, 'linear') }, camera: cam([5.6, 2.3, 7.4], [5.3, 2.2, 7.0], [0.2, 1.5, -0.3], [0.2, 1.45, -0.3], 34, { shake: 0.02 }) },
    rt_runtuh: { desc: 'jauh; dari pintu lepas sampai rumah ambruk jadi tumpukan, T-Rex berdiri polos (rusak 0.1>1)', showCharacter: false, sceneProps: { zona: 2, rusak: ramp(0.1, 1, 0.02, 0.9, 'linear') }, camera: cam([0.9, 1.9, 10.4], [0.5, 1.7, 8.6], [0, 1.75, 0], [0, 1.55, 0], 33, { shake: 0.02 }) },
    rt_polos: { desc: 'dekat; wajah polos T-Rex dengan kusen pintu di leher, melirik kiri kanan', showCharacter: false, sceneProps: { zona: 2, rusak: 1, trexToleh: ramp(0.35, -0.35, 0.3, 0.6), trexTunduk: 0.1 }, camera: cam([0.6, 1.70, 6.2], [0.5, 1.68, 5.7], [0.02, 1.52, 1], [0.02, 1.55, 1], 46) },
    rt_ayam_keluar: { desc: 'sedang; ayam berjalan tenang keluar dari puing di samping kaki T-Rex', showCharacter: false, sceneProps: { zona: 2, rusak: 1, ayamJalan: ramp(0, 1, 0, 0.95, 'linear'), trexTunduk: 0.25, trexLirik: 0.8, trexToleh: 0.3 }, camera: cam([-0.35, 0.70, 6.2], [-0.2, 0.62, 5.9], [0.25, 1.0, 0.8], [0.25, 0.92, 0.9], 38) },
    rt_ilmuwan_puing: { desc: 'sedang; ilmuwan memegang kepala di depan rumah yang hancur, T-Rex dan ayam di belakangnya', character: 'ilmuwan', heroPosition: [-0.75, 0.056, 2.9], mood: 'scared', sceneProps: { zona: 2, rusak: 1, trexX: 0.35, ayamAda: 1, ayamX: 0.55, ayamZ: 3.0, ayamHadap: -0.2 }, camera: cam([-0.1, 1.45, 8.0], [-0.1, 1.4, 7.5], [-0.05, 1.22, 2], [-0.05, 1.22, 2], 38) },
  },
};
