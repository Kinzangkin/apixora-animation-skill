// Lab Telur: genetics lab in a converted barn (zona 0), back room with forty eggs at night (zona 1), dark misty dream of the adult T-Rex (zona 2).
// Metres, floor y = 0.06. Bench at z 0, straw nest at NEST on the floor in front, DNA tube right, incubator left, monitor on the back wall.
// Animal poses = sceneProps `ayam*`, `bayi*`, `telur*`, `trex*` (POSE_* names of the kits, capitalised). Own controls are explained in LAB.
import * as A from '../props/ayam_kit.js';
import * as B from '../props/trex_bayi_kit.js';
import * as T from '../props/trex_kit.js';
import * as K from '../props/labtelur_kit.js';
import * as M from '../props/labtelur_malam.js';
import { mat4 } from '../../engine/math.js';
import { rnd } from '../props/parts.js';

const F = 0.06, NEST = [0, F, 2.0], TUBE = [1.42, F, -1.75], INK = [-1.38, F, -1.9], MEJA = F + K.MEJA_Y - 0.0;
const LAB = {
  zona: 0,          // 0 lab, 1 back room with 40 eggs, 2 dark hook with the adult T-Rex
  // per animal: Ada 0/1, X Y Z, Hadap (radians, 0 = camera, + = towards screen right), Skala
  ayamAda: 1, ayamX: -0.85, ayamY: F, ayamZ: 2.35, ayamHadap: 0.9, ayamSkala: 1,
  bayiAda: 0, bayiX: 0, bayiY: F, bayiZ: 2.0, bayiHadap: 0, bayiSkala: 1,
  trexAda: 1, trexX: 0, trexZ: -4.6, trexHadap: 0, trexSkala: 1,
  telurAda: 0,      // 0 no egg, 1 in the straw nest, 2 inside the incubator (telurNaik lifts it)
  telurHadap: 0,
  telurNaik: 0,     // 0..1 incubator lid opens, egg rises in steam
  naik: 0,          // 0..1 hen hops from ayamX/Z onto the egg in the nest and settles down
  goyangAtas: 0,    // 0..1 egg and hen wobble together after she sits
  peluk: 0,         // 0..1 moves the baby so its snout touches the pocket under the hen's raised left wing (use with bayiSelip, ayamSayapKiri)
  dalam: 0.13,      // metres the snout goes further into her feathers at peluk 1
  dalamZ: -0.05,    // metres added to the baby's z at peluk 1 (minus = further behind the wing); ayamSayapKiri about 0.55 drapes over the head
  meja: 1,          // workbench 0 = hidden
  tengkorak: 1,     // fossil skull on the bench
  bor: 0,           // 0..1 brass drill comes down, drills (0.3-0.6), draws red DNA, lifts
  bulu: 0,          // 0..1 tweezers come down to the hen on the bench, pluck (0.45), lift one feather
  dna: 1,           // 0..1 T-Rex helix in the glass tube
  debu: 0,          // 0..1 the helix crumbles to dust
  rusak: 0,         // 1 = helix with gaps
  isi: 0,           // 0..1 golden chicken pieces fly into the gaps
  hijau: 0,         // 0..1 machine success: everything on the tube and monitor turns green
  uap: 0.25,        // 0..1 steam round the incubator
  panas: 1,         // 0..1 heat lamp over the nest
  menetas: 0,       // 0..1 back room: shake, crack, glow, heads pop out in a wave (40 eggs)
  tatap: 1,         // 0..1 hatchlings look at the hen (0 = look around)
  kabut: 1,         // 0..1 hook: mist
  cahaya: 1,        // 0..1 hook: light on the T-Rex (0 = only silhouette)
};
const KIT = { ayam: A.POSE_AYAM, bayi: B.POSE_BAYI, telur: A.POSE_TELUR, trex: T.POSE_TREX }, besar = (s) => s[0].toUpperCase() + s.slice(1);
const NAMA = Object.entries(KIT).flatMap(([a, P]) => Object.keys(P).map((k) => a + besar(k)));
const pose = (p, a) => Object.fromEntries(Object.entries(KIT[a]).map(([k, v]) => [k, p[a + besar(k)] ?? v]));
const cl = (v) => Math.max(0, Math.min(1, v)), sm = (v) => { const u = cl(v); return u * u * (3 - 2 * u); }, mix = (a, b, k) => a + (b - a) * k, seg = (v, a, b) => sm((v - a) / (b - a));
const cam = (from, to, lookFrom, lookTo, lensMm, o = {}) => ({ from, to, lookFrom, lookTo, lensMm, aperture: 0.05, ...o });
const r = (from, to, start = 0, end = 1, ease) => ({ from, to, start, end, ...(ease && { ease }) });
const KEPALA = /kepala|rahang|mata|kilau|kelopak|alis/;
/** Same shapes with about a quarter of the triangles, for hatchlings in the back rows (addQuad = single down tufts, always in pairs). */
const RINGAN = Object.fromEntries(Object.entries(B.BAYI_MESHES).map(([k, fn]) => [`ringan_${k}`, (b) => { let n = 0; const c = (v, m) => Math.min(v ?? m, m); fn({ ...b, addQuad: (...a) => { if ((n++ >> 1) % 3 === 0) b.addQuad(...a); }, addGlobe: (x, y, z, r0, f, s, g, m) => b.addGlobe(x, y, z, r0, f, c(s, 22), c(g, 18), m), addSphere: (x, y, z, a, d, e, col, m, s, g) => b.addSphere(x, y, z, a, d, e, col, m, c(s, 14), c(g, 9)), addLathe: (x, z, q, s, m) => b.addLathe(x, z, q, c(s, 16), m) }, null); }]));

function lab(c, q) {
  const { draw, mesh, life, t, p, at, shadow } = c;
  if (!shadow) draw(mesh.lumbung, mat4.identity());
  draw(mesh.isiLab, mat4.identity());
  if (q.meja > 0.5) draw(mesh.meja, at(0, F, 0));
  // --- hen, egg and baby (contact comes from the kits)
  const ay = pose(p, 'ayam'), te = pose(p, 'telur'), ba = pose(p, 'bayi'), hop = sm(q.naik / 0.72), duduk = seg(q.naik, 0.7, 1), ayun = q.goyangAtas * Math.sin(t * 5.2) * 0.07 * (0.6 + 0.4 * Math.sin(t * 1.7));
  const sarang = q.telurAda < 1.5, eggBase = sarang ? at(NEST[0], F + 0.05, NEST[2], { ry: q.telurHadap, rz: ayun }) : at(INK[0], F + mix(0.66, K.INK_Y + 0.05, seg(q.telurNaik, 0.28, 0.95)), INK[2], { ry: q.telurHadap + 1.6 * sm(q.telurNaik) });
  if (q.telurAda > 0.5) A.drawTelur(c, eggBase, te, t);
  ay.duduk = Math.max(ay.duduk, duduk); ay.lompat = Math.max(ay.lompat, q.naik > 0 && q.naik < 0.72 ? Math.sin(Math.PI * cl(q.naik / 0.72)) * 0.9 : 0);
  const kaki = [q.ayamX, q.ayamY, q.ayamZ]; let ayBase = at(...kaki, { ry: q.ayamHadap, s: q.ayamSkala });
  if (q.naik > 0) { const o = A.titikAyam(at(0, 0, 0, { ry: q.ayamHadap, s: q.ayamSkala }), { ...ay, lompat: 0 }, t, 'perut'), top = A.puncakTelur(eggBase, te, t); ayBase = at(mix(kaki[0], top[0] - o[0], hop), mix(kaki[1], top[1] - o[1], hop) + 0.12 * Math.sin(Math.PI * hop), mix(kaki[2], top[2] - o[2], hop), { ry: q.ayamHadap, rz: ayun * 1.5 * hop, s: q.ayamSkala }); }
  if (q.ayamAda > 0.5) A.drawAyam(c, ayBase, ay, t);
  if (q.bayiAda > 0.5) { let bb = at(q.bayiX, q.bayiY, q.bayiZ, { ry: q.bayiHadap, s: q.bayiSkala }); if (q.peluk > 0) { const g = [Math.sin(q.bayiHadap) * q.dalam, Math.cos(q.bayiHadap) * q.dalam], n = B.titikBayi(bb, ba, t, 'hidung'), w = A.titikAyam(ayBase, ay, t, 'bawahSayap'), k = sm(q.peluk); bb = at(q.bayiX + (w[0] - n[0] + g[0]) * k, q.bayiY, q.bayiZ + (w[2] - n[2] + g[1] + q.dalamZ) * k, { ry: q.bayiHadap, s: q.bayiSkala }); } B.drawBayi(c, bb, ba, t); }

  // --- fossil skull and drill
  if (q.tengkorak > 0.5) draw(mesh.tengkorak, at(-0.05, MEJA, -0.02, { ry: 1.32 }));
  if (q.bor > 0 && q.bor < 1) { const turun = seg(q.bor, 0, 0.3) - seg(q.bor, 0.72, 1), kerja = seg(q.bor, 0.3, 0.36) - seg(q.bor, 0.56, 0.62), y = MEJA + 0.525 + (1 - turun) * 0.55 - 0.03 * kerja, x = 0.03, z = 0.02; draw(mesh.lengan, at(x, y, z)); draw(mesh.suntik, at(x + kerja * Math.sin(t * 90) * 0.002, y, z, { ry: t * 40 * kerja })); draw(mesh.isiSuntik, at(x, y + 0.155, z, { s: [0.92, 0.135 * Math.max(0.02, seg(q.bor, 0.4, 0.7)), 0.92] }));
    if (kerja > 0.05) for (let i = 0; i < 16; i++) { const u = (t * 2.2 + rnd(i, 1)) % 1, a = rnd(i, 2) * 6.28; draw(mesh.keping, at(x + Math.cos(a) * u * 0.2, y + 0.02 + u * 0.22 - u * u * 0.42, z + 0.05 + Math.abs(Math.sin(a)) * u * 0.2, { rx: t * 9 + i, s: 0.009 * (1 - u * 0.5) })); if (i < 5) life.halo(draw, x + Math.cos(a) * u * 0.14, y + 0.03 + u * 0.12, z + 0.05, 0.05 + u * 0.09, 0.35 * (1 - u) * kerja, [0.75, 0.6, 0.42]); } }
  // --- tweezers and feather
  if (q.bulu > 0 && q.bulu < 1) { const s = A.titikAyam(ayBase, ay, t, 'punggung'), d = seg(q.bulu, 0, 0.35) - seg(q.bulu, 0.45, 0.62), jepit = 1 - seg(q.bulu, 0.34, 0.4), tarik = seg(q.bulu, 0.45, 0.62), y = s[1] + 0.05 + (1 - d) * 0.30, z = s[2]; draw(mesh.lengan, at(s[0], y, z)); for (const k of [-1, 1]) draw(mesh.pinset, at(s[0], y, z, { rz: -k * 0.13 * jepit, s: [k, 1, 1] })); if (q.bulu > 0.38) draw(mesh.bulu, at(s[0], y - 0.22 + 0.03 * tarik, z, { rz: Math.sin(t * 3) * 0.15 * tarik, ry: t * 0.8 * tarik, s: 1.5 })); }

  // --- DNA tube
  const lampu = q.hijau > 0.5 ? 'lampuHijau' : 'lampuMerah'; draw(mesh[lampu], at(...TUBE)); K.drawDNA(c, TUBE, q, t);
  // --- incubator lid, platform, egg steam
  const buka = seg(q.telurNaik, 0, 0.32); for (const s of [0, 1]) draw(mesh.tutup, at(INK[0] + (s ? -0.6 : 0.6), F + K.INK_Y, INK[2], { ry: s ? Math.PI : 0, rz: (s ? -1 : -1) * 2.0 * buka })); draw(mesh.alasTelur, at(INK[0], F + mix(0.66, K.INK_Y + 0.05, seg(q.telurNaik, 0.28, 0.95)), INK[2]));
  if (shadow) return;
  draw(mesh.kaca, at(...TUBE), { glow: 0.5 });
  if (q.telurNaik > 0.01) { const k = q.telurNaik; life.halo(draw, INK[0], F + K.INK_Y + 0.1, INK[2], 0.62, 0.32 * Math.sin(Math.PI * Math.min(1, k * 1.1)), K.AMBER); }
  const st = Math.max(q.uap, q.telurNaik > 0.02 ? 0.95 : 0); if (st > 0.02) for (let i = 0; i < 16; i++) { const u = (t * 0.28 + i / 16) % 1, a = i * 2.4, open = q.telurNaik > 0.02; life.halo(draw, INK[0] + Math.cos(a) * (0.35 + u * 0.75), F + K.INK_Y + 0.02 + u * (open ? 0.9 : 0.6), INK[2] + Math.sin(a) * (0.35 + u * 0.5), (0.14 + u * 0.30) * (open ? 1 : 0.6), 0.30 * st * Math.sin(Math.PI * u), [0.80, 0.76, 0.68]); }
  // --- monitor: T-Rex helix score, chicken score
  const X = 1.12, Y = F, Z = -4.55; for (const [i, k, m] of [[0, 1 - 0.45 * q.rusak - 0.4 * q.debu, 'merah'], [1, q.isi, 'emas']]) { draw(mesh[i ? 'ikonAyam' : 'ikonTrex'], at(X - 0.52, Y + 2.22 - i * 0.52, Z + 0.09)); for (let j = 0; j < 10; j++) if (j < Math.round(k * 10)) draw(mesh[q.hijau > 0.5 ? 'kotakHijau' : `kotak_${m}`], at(X - 0.16 + j * 0.093, Y + 2.2 - i * 0.52, Z + 0.09, { s: [0.075, 0.2, 1] })); }
  if (q.hijau > 0.02) { life.halo(draw, X, Y + 1.98, Z + 0.3, 1.0, 0.10 * q.hijau, K.HIJAU); for (let i = 0; i < 3; i++) { const u = (t * 0.8 + i / 3) % 1; draw(mesh.cincinHijau, at(TUBE[0], F + 0.65 + u * 1.55, TUBE[2], { s: [0.46, 1, 0.46] }), { glow: 1.6 * q.hijau * Math.sin(Math.PI * u) }); } }
  // --- lamps, dust, sun shafts
  for (let i = 1; i < K.TALI.length - 1; i++) { draw(mesh.bohlam, at(...K.TALI[i])); life.halo(draw, K.TALI[i][0], K.TALI[i][1] - 0.05, K.TALI[i][2], 0.13, 0.55, K.AMBER); }
  if (q.panas > 0.01) draw(mesh.lampuPanas, at(0.05, 2.05, NEST[2] - 0.55, { rz: Math.sin(t * 0.9) * 0.015 })); if (q.panas > 0.01) { life.halo(draw, 0.05, 2.03, NEST[2] - 0.55, 0.22, 0.8 * q.panas, K.AMBER); draw(mesh.kerucut, at(0.05, 2.0, NEST[2] - 0.5, { rz: -Math.PI / 2 }), { glow: 0.28 * q.panas }); }
  if (p.siang !== 0) for (const x of [-0.5, 0.45]) draw(mesh.sinar, at(x, 4.4, -5.0, { ry: -Math.PI / 2 + (x > 0 ? 0.13 : -0.16), rz: -0.62 }), { glow: 0.17 });
  life.motes(draw, t, { count: 38, area: [-2.6, 2.6, 0.3, 3.2, -3.5, 3.2], size: 0.010, color: [1, 0.86, 0.58] });
}

function malam(c, q) {
  const { draw, mesh, life, t, p, at, shadow } = c;
  draw(mesh.gudang, mat4.identity());
  const ay = pose(p, 'ayam'), H = M.INDUK, m = q.menetas; if (q.ayamAda > 0.5) A.drawAyam(c, at(H[0], H[1], H[2], { ry: q.ayamHadap, s: q.ayamSkala }), ay, t);
  const mata = A.titikAyam(at(H[0], H[1], H[2]), ay, t, 'kepala');
  for (const s of M.SLOT) {
    const u = M.maju(s.i, m), idle = Math.max(0, Math.sin(t * 1.3 + s.i * 2.7) - 0.85) * 3, getar = (idle * 0.3 + (u > 0.02 ? 1 : 0)) * (1 - seg(u, 0.55, 0.65)), rz = getar * Math.sin(t * 34 + s.i) * 0.07, muncul = seg(u, 0.58, 0.9), pecah = seg(u, 0.55, 0.66), base = at(s.x, s.y, s.z, { ry: s.ry + (rnd(s.i, 3) - 0.5) * 0.5, rz, rx: getar * Math.cos(t * 29 + s.i) * 0.04, s: s.s });
    if (u < 0.56) { draw(mesh.ay_telurRingan, base); }
    else if (!s.penuh || muncul < 0.6) draw(mesh.ay_telurMangkuk, base);
    else { draw(mesh.ay_telurMangkuk, at(s.x + Math.sin(s.ry + 2.4) * 0.30 * s.s, s.y, s.z + Math.cos(s.ry + 2.4) * 0.30, { rz: 0.5 * (muncul - 0.6) * 2.5, ry: s.ry, s: s.s * 0.9 })); }
    if (u > 0.22 && u < 0.58) { const k = seg(u, 0.22, 0.5); draw(mesh.garisRetak, mat4.multiply(base, at(0, 0, 0))); if (!shadow) life.halo(draw, s.x, s.y + 0.26, s.z, 0.36, 0.42 * k, K.AMBER); }
    if (!shadow && u >= 0.55 && u < 1) life.halo(draw, s.x, s.y + 0.3, s.z, 0.38, 0.45 * (1 - seg(u, 0.7, 1)), K.AMBER);
    if (pecah > 0 && u < 0.95) { const v = seg(u, 0.55, 0.95), a = s.ry + Math.PI + (rnd(s.i, 9) - 0.5) * 2; draw(mesh.cangkangAtas, at(s.x + Math.sin(a) * v * 0.22, s.y + Math.sin(Math.PI * Math.min(1, v * 1.05)) * 0.45 - (s.penuh ? 0.28 : 0.34) * v, s.z + Math.cos(a) * v * 0.22, { rx: v * 2.6, rz: v * 1.2, s: s.s * (1 - 0.35 * v) })); }
    if (muncul <= 0) continue;
    const dx = mata[0] - s.x, dz = mata[2] - s.z, lihat = Math.atan2(dx, dz), lain = Math.sin(t * 1.1 + s.i * 3) * 0.6 * (1 - q.tatap), kecil = (rnd(s.i, 12) - 0.5), bp = { miring: Math.round(rnd(s.i, 6) * 2 - 1) * 0.55 * seg(Math.sin(t * 0.7 + s.i * 1.9), 0.2, 0.7), mulut: rnd(s.i, 8) > 0.7 ? 0.28 + 0.2 * Math.sin(t * 5 + s.i) : 0.06, toleh: lain };
    if (s.penuh) B.drawBayi(s.i < 6 ? c : { ...c, draw: (me, mm, o) => draw(c.ringan.get(me)?.[0] || me, mm, o) }, at(s.x, s.y + 0.02 * (1 - muncul), s.z, { ry: lihat + kecil * 0.24, s: s.s }), { ...bp, ringkuk: 1 - muncul, tunduk: -0.25, senang: rnd(s.i, 15) > 0.8 ? 0.5 * muncul : 0 }, t);
    else { // far eggs: only the head of the kit, peeking over the rim
      const hb = at(0, 0, 0, { ry: 0 }), k0 = B.titikBayi(hb, bp, t, 'kepala'), sk = s.s * 1.0, turun = Math.max(-0.35, Math.min(0.5, (s.y + 0.4 - mata[1]) / Math.max(0.5, Math.hypot(dx, dz)))), hm = at(s.x, s.y + 0.26 + 0.10 * muncul + 0.012 * Math.sin(t * 2.4 + s.i), s.z, { ry: lihat * 0.75 + kecil * 0.3, rx: turun * 0.7, s: sk }); B.drawBayi({ ...c, draw: (me, mm, o) => { const l = c.ringan.get(me); if (l?.[1]) draw(l[0], mm, o); } }, mat4.multiply(hm, at(-k0[0], -k0[1], -k0[2] + 0.05)), bp, t);
    }
  }
  if (shadow) return;
  draw(mesh.lampuPanas, at(0, 2.75, H[2] - 0.1)); life.halo(draw, 0, 2.73, H[2] - 0.1, 0.24, 0.9, K.AMBER); draw(mesh.kerucut, at(0, 2.7, H[2] - 0.05, { rz: -Math.PI / 2, s: [1.25, 1, 1] }), { glow: 0.22 });
  life.motes(draw, t, { count: 26, area: [-2, 2, 0.3, 2.8, -1.5, 2.2], size: 0.009, color: [1, 0.80, 0.5] });
}

function mimpi(c, q) {
  const { draw, mesh, life, t, p, at, shadow } = c, tp = pose(p, 'trex'), base = at(q.trexX, F, q.trexZ, { ry: q.trexHadap, s: q.trexSkala });
  if (q.trexAda > 0.5) T.drawTrex(c, base, tp, t);
  for (const [x, z, s, i] of [[-1.75, 1.9, 1.5, 0], [-2.35, 0.7, 1.9, 3], [1.95, 1.2, 1.7, 1], [2.6, 0.0, 2.0, 0], [-3.0, -1.6, 2.0, 1], [3.4, -2.4, 2.1, 3]]) draw(mesh[`toples${i}`], at(x, F, z, { s }));
  if (shadow) return;
  for (const [x, z, s, col] of [[-1.75, 1.9, 0.5, [0.1, 0.75, 0.55]], [1.95, 1.2, 0.55, [1, 0.55, 0.14]], [-2.35, 0.7, 0.6, [0.95, 0.28, 0.16]]]) life.halo(draw, x, F + s, z, s, 0.4, col);
  life.halo(draw, q.trexX, 4.0, q.trexZ - 15, 9, 0.42, [0.18, 0.62, 0.66]); life.halo(draw, q.trexX, 3.4, q.trexZ - 13, 5, 0.26 * q.cahaya, [0.9, 0.5, 0.2]);
  if (q.kabut > 0.01) for (let i = 0; i < 34; i++) { const z = -6 + rnd(i, 1) * 7.6, x = ((rnd(i, 2) * 10 + t * (0.12 + rnd(i, 3) * 0.16)) % 10) - 5, R = 0.7 + rnd(i, 4) * 0.9; life.halo(draw, x, F + 0.15 + rnd(i, 5) * 0.5, z, R, (Math.abs(x - q.trexX) < 1.7 && z < 1.2 ? 0.07 : 0.17) * q.kabut, [0.36, 0.58, 0.60]); }
  if (tp.mulut > 0.3) { const n = T.titikTrex(base, tp, t, 'mulut'), k = T.titikTrex(base, tp, t, 'kepala'), v = n.map((a, i) => a - k[i]), L = Math.hypot(...v) || 1; for (let i = 0; i < 16; i++) { const u = (t * 0.9 + i / 16) % 1, w = 0.4 + u * 2.6; life.halo(draw, n[0] + v[0] / L * w + Math.sin(i * 2.4) * u * 0.5, n[1] + v[1] / L * w - 0.25 + Math.cos(i * 1.7) * u * 0.4, n[2] + v[2] / L * w, 0.22 + u * 0.6, 0.045 * (1 - u) * (tp.mulut - 0.3), [0.75, 0.80, 0.78]); } }
  life.motes(draw, t, { count: 40, area: [-3, 3, 0.3, 5, -4, 3.5], size: 0.014, color: [0.7, 0.9, 0.85] });
}

const N0 = { zona: 0, dna: 0 }, NID = { ...N0, tengkorak: 0, telurAda: 1 }, SETELAH = { ...N0, tengkorak: 0, telurAda: 0, bayiAda: 1 }, MLM = { zona: 1, ayamHadap: 0 }, HOOK = { zona: 2 };
const ORANG = { character: 'ilmuwan' }, SENDIRI = { showCharacter: false }, REDUP = { lighting: 'lt_redup' }, GELAP = { lighting: 'lt_gelap' }, MALAM = { lighting: 'lt_malam', showCharacter: false };
const BERI = { panas: 0, dna: 1, rusak: 1, tengkorak: 0, ayamX: -0.12, ayamY: MEJA, ayamZ: 0.02, ayamHadap: 0.35 };

export default {
  id: 'lab_telur',
  title: 'Lab Telur',
  desc: 'lab genetika di lumbung kayu tua yang hangat dan berantakan: tabung kaca DNA, mesin inkubator krem-tembaga, monitor kayu, tengkorak fosil, sarang jerami; `zona` 1 gudang malam berisi tepat 40 telur menetas, 2 bayangan T-Rex dewasa dalam kabut',
  safeZone: { xMin: -3, xMax: 3, zMin: -3.6, zMax: 4.6 },
  sceneProps: [...new Set([...Object.keys(LAB), ...NAMA])],
  getLamps(t, p) {
    const z = Math.round(p.zona ?? 0), h = p.hijau ?? 0, k = p.panas ?? 1;
    if (z === 1) { const m = p.menetas ?? 0; return [[0.25, 1.45, 2.15, 1.25], [-1.4, 1.5, 0.3, 0.05 + 0.35 * Math.sin(Math.PI * cl(m))], [1.4, 1.5, 0.3, 0.05 + 0.35 * Math.sin(Math.PI * cl(m))], [0, 2.4, 0.4, 0.58]]; }
    if (z === 2) { const c = p.cahaya ?? 1, x = p.trexX ?? 0, zz = p.trexZ ?? -4.6; return [[x - 2.2, 1.4, zz + 7.4, 5.5 * c], [x + 2.8, 5.8, zz + 3.0, 6 * c], [-0.5, 2.3, 5.0, 0.7], [x - 3, 6, zz - 2, 6]]; }
    return [k > 0.01 ? [0.05, 1.75, 1.75, 0.6 * k] : [-0.3, 1.9, 1.3, 0.55], [TUBE[0] - 0.55, 1.9, TUBE[2] + 0.9, 0.55 + 0.7 * h], [INK[0] + 0.3, 2.3, INK[2] + 1.0, 0.75], [0, 2.7, -3.0, 1.0]];
  },
  build(b) { K.lantaiPapan(b); },
  meshes: {
    ...A.AYAM_MESHES, ...B.BAYI_MESHES, ...T.TREX_MESHES, ...RINGAN,
    lumbung: K.lumbung(1), gudang: M.gudang, cangkangAtas: M.cangkangAtas, garisRetak: M.garisRetak,
    meja: (b) => { K.meja(b); K.isiMeja(b); },
    isiLab(b) {
      K.kabel(b); K.tali(b); b.at(TUBE, {}, () => K.tabungDNA(b)); b.at(INK, {}, () => K.inkubator(b)); b.at([1.12, F, -4.55], {}, () => K.monitor(b)); b.at([-0.55, F, -4.85], {}, () => K.rakLab(b, 1)); b.at([-2.45, F, -4.85], {}, () => K.rakLab(b, 2)); b.at([3.45, F, -0.6], { ry: -Math.PI / 2 }, () => K.rakLab(b, 3)); b.at([-3.5, F, 0.9], { ry: Math.PI / 2 }, () => K.rakLab(b, 4));
      b.at([3.0, F, -4.2], { ry: -0.5 }, () => K.tanggaKayu(b)); b.at([-3.55, F, -2.6], { ry: 1.2, rx: -0.16 }, () => K.garpu(b)); b.at([-0.5, 3.05, -4.55], { rx: 0.08 }, () => K.papanTulis(b));
      for (const [x, y, z, a, s] of [[2.55, 0, 0.9, -0.25, 1], [2.75, 0, 1.45, 0.15, 2], [2.62, 0.47, 1.15, -0.5, 3], [-2.65, 0, 2.3, 0.5, 4], [-2.75, 0.47, 2.25, 0.2, 5], [2.9, 0, -2.9, 0.4, 6]]) b.at([x, F + y, z], { ry: a }, () => K.balJerami(b, s));
      b.at(NEST, {}, () => K.sarang(b)); for (const [x, z, R, n, s] of [[-2.3, 1.2, 1.0, 260, 81], [2.2, 2.3, 1.1, 280, 82], [0.4, -2.9, 1.3, 260, 83], [-1.6, 3.3, 0.9, 170, 84]]) b.at([x, F, z], {}, () => K.serak(b, R, 0.02, n, { seed: s }));
    },
    toples0: (b) => K.tabung(b, 0.24, 1, 0), toples1: (b) => K.tabung(b, 0.24, 1, 1), toples3: (b) => K.tabung(b, 0.24, 1, 3),
    tengkorak: K.tengkorak, lengan: K.lengan, suntik: K.suntik, isiSuntik: K.isiSuntik, pinset: K.pinset, bulu: K.bulu, keping: K.keping, kaca: K.kaca, tutup: K.tutup, alasTelur: K.alasTelur, lampuPanas: K.lampuPanas, bohlam: K.bohlam, ikonTrex: K.ikonTrex, ikonAyam: K.ikonAyam,
    untai_merah: K.untai([1, 0.10, 0.05]), untai_emas: K.untai([1, 0.58, 0.08]), butir_merah: K.butir(K.MERAH), butir_emas: K.butir(K.EMAS, 1.5), batang_merah: K.batangDNA([1, 0.30, 0.10], 0.8), batang_merahB: K.batangDNA([0.85, 0.05, 0.10], 0.9), batang_emas: K.batangDNA(K.EMAS, 1.1), batang_emasB: K.batangDNA([1, 0.82, 0.35], 1.1),
    lampuMerah: (b) => lampuWarna(b, K.MERAH), lampuHijau: (b) => lampuWarna(b, K.HIJAU), kotak_merah: (b) => b.addBox(0, 0, 0, 1, 1, 0.01, K.MERAH, [0.3, 0, 1]), kotak_emas: (b) => b.addBox(0, 0, 0, 1, 1, 0.01, K.EMAS, [0.3, 0, 1]), kotakHijau: (b) => b.addBox(0, 0, 0, 1, 1, 0.01, K.HIJAU, [0.3, 0, 1]),
    cincinHijau: (b) => b.addLathe(0, 0, [[0.96, -0.02, K.HIJAU], [1, 0, K.HIJAU], [0.96, 0.02, K.HIJAU]], 48, [1, 0, 1]), kerucut: (b) => b.addLightCone(1.9, 0.12, 0.75, K.AMBER, 0.5, 1, 32, 10), sinar: (b) => b.addLightCone(6.5, 0.45, 0.8, [1, 0.80, 0.46], 0.5, 1, 32, 12),
  },
  animate(ctx) {
    const q = Object.fromEntries(Object.entries(LAB).map(([k, v]) => [k, ctx.p[k] ?? v])), z = Math.round(q.zona), c = { ...ctx, ringan: (ctx.mesh.__ringan ||= new Map(Object.keys(B.BAYI_MESHES).map((k) => [ctx.mesh[k], [ctx.mesh[`ringan_${k}`], KEPALA.test(k)]]))) };
    (z === 1 ? malam : z === 2 ? mimpi : lab)(c, q);
  },
  lighting: {
    lt_hangat: { base: 'room_warm', emissive: 1, stars: 0, moonDisc: [0, 0, 0], sunDir: [0.55, 0.85, 0.80], sunColor: [0.88, 0.76, 0.60], skyColor: [0.33, 0.37, 0.43], groundColor: [0.18, 0.13, 0.10], fogColor: [0.20, 0.14, 0.09], fogDensity: 0.011, skyTop: [0.05, 0.03, 0.02], skyHorizon: [0.08, 0.05, 0.03], lampColor: [1.0, 0.72, 0.44], lampGlow: 1.35, exposure: 0.98, charBoost: 0.62, charRim: 0.45, luma: [45, 170] },
    lt_redup: { base: 'room_dark', emissive: 0.62, stars: 0, moonDisc: [0, 0, 0], sunDir: [-0.5, 0.8, 0.85], sunColor: [0.22, 0.24, 0.32], skyColor: [0.15, 0.17, 0.25], groundColor: [0.07, 0.05, 0.05], fogColor: [0.07, 0.05, 0.06], fogDensity: 0.016, skyTop: [0.01, 0.01, 0.02], skyHorizon: [0.03, 0.02, 0.02], lampColor: [1.0, 0.58, 0.34], lampGlow: 0.95, exposure: 1.12, charBoost: 0.46, charRim: 0.6, luma: [16, 140] },
    lt_gelap: { base: 'room_dark', emissive: 1, stars: 0, moonDisc: [0, 0, 0], sunDir: [-0.7, 0.8, -0.55], sunColor: [0.30, 0.55, 0.62], skyColor: [0.10, 0.20, 0.24], groundColor: [0.04, 0.05, 0.05], fogColor: [0.015, 0.045, 0.055], fogDensity: 0.020, skyTop: [0.003, 0.010, 0.014], skyHorizon: [0.012, 0.040, 0.050], lampColor: [1.0, 0.70, 0.42], lampGlow: 1.7, exposure: 1.15, charBoost: 0.42, charRim: 0.8, luma: [10, 130] },
    lt_malam: { base: 'room_dark', emissive: 1, stars: 0, moonDisc: [0, 0, 0], sunDir: [-0.45, 0.8, 0.85], sunColor: [0.26, 0.38, 0.72], skyColor: [0.15, 0.22, 0.42], groundColor: [0.06, 0.05, 0.07], fogColor: [0.03, 0.04, 0.08], fogDensity: 0.012, skyTop: [0.005, 0.008, 0.02], skyHorizon: [0.02, 0.03, 0.06], lampColor: [1.0, 0.60, 0.28], lampGlow: 1.9, exposure: 1.15, charBoost: 0.4, charRim: 0.5, luma: [14, 130] },
  },
  shots: {
    lt_hook: { desc: 'jauh rendah; T-Rex dewasa muncul dari gelap dan kabut di belakang ilmuwan kecil lalu mengaum (auman mulai 45% adegan)', ...ORANG, ...GELAP, heroPosition: [0, 0.056, 3.1], mood: 'scared', sceneProps: { ...HOOK, cahaya: r(0.1, 1, 0.05, 0.4), trexZ: r(-5.4, -2.6, 0, 0.44), trexLangkah: r(0, 0.5, 0, 0.44, 'linear'), trexMulut: r(0.05, 1, 0.42, 0.52), trexMarah: 1, trexTunduk: r(0.6, 0.16, 0.25, 0.5), trexGetar: r(0, 0.5, 0.46, 0.54) }, camera: cam([0.5, 0.7, 7.6], [0.3, 0.6, 6.9], [0, 2.3, 0], [0, 2.75, 0], 24, { shake: 0.03, aperture: 0.02 }) },
    lt_hook_muka: { desc: 'dekat; wajah T-Rex memenuhi layar dan mengaum, ilmuwan kecil dari belakang di bawahnya', ...ORANG, ...GELAP, heroPosition: [0.0, 0.056, 3.3], characterProps: { facing: 'back' }, mood: 'scared', sceneProps: { ...HOOK, trexZ: -3.6, trexMulut: r(0.1, 1, 0.25, 0.45), trexMarah: 1, trexTunduk: r(0.5, 0.35, 0.2, 0.5), trexGetar: r(0, 0.5, 0.35, 0.5) }, camera: cam([0.7, 1.5, 7.2], [0.5, 1.5, 6.5], [0, 2.7, 1], [0, 2.75, 1], 28, { shake: 0.035, aperture: 0.02 }) },
    lt_wide: { desc: 'jauh; seluruh lab lumbung, ilmuwan di belakang meja', ...ORANG, heroPosition: [-0.74, 0.056, -0.75], mood: 'explain', sceneProps: { ...N0, dna: 1, ayamAda: 0 }, camera: cam([-0.6, 1.9, 5.8], [-0.35, 1.8, 4.6], [0, 1.45, -1.5], [0, 1.35, -1.5], 28) },
    lt_ms: { desc: 'sedang; ilmuwan bicara di depan rak dan mesin', ...ORANG, heroPosition: [-0.1, 0.056, 1.2], mood: 'talking', sceneProps: { ...N0, meja: 0, tengkorak: 0, dna: 1, ayamAda: 0 }, camera: cam([-0.3, 1.45, 5.3], [-0.2, 1.45, 4.7], [0, 1.25, 1.2], [0, 1.25, 1.2], 40) },
    lt_cu: { desc: 'dekat; wajah ilmuwan', ...ORANG, heroPosition: [-0.1, 0.056, 1.2], mood: 'think', sceneProps: { ...N0, panas: 0, meja: 0, tengkorak: 0, dna: 1, ayamAda: 0 }, camera: cam([-0.2, 1.4, 3.8], [-0.15, 1.4, 3.4], [-0.08, 1.30, 1.2], [-0.08, 1.30, 1.2], 58) },
    lt_tengkorak: { desc: 'dekat; bor kuningan mengambil contoh dari tengkorak fosil di meja (bor 0>1)', ...SENDIRI, sceneProps: { ...N0, panas: 0, ayamAda: 0, bor: r(0, 0.98, 0, 1, 'linear') }, camera: cam([-0.45, 1.85, 2.4], [-0.1, 1.72, 1.95], [0, 1.45, 0], [0, 1.42, 0], 40) },
    lt_dna_hancur: { desc: 'dekat; heliks DNA merah di tabung kaca bergetar lalu runtuh menjadi debu', ...SENDIRI, ...REDUP, sceneProps: { meja: 0, tengkorak: 0, ...N0, panas: 0, dna: 1, ayamAda: 0, debu: r(0, 1, 0.15, 0.95, 'linear') }, camera: cam([0.9, 1.7, 1.5], [1.15, 1.6, 0.9], [1.42, 1.45, -1.75], [1.42, 1.38, -1.75], 40) },
    lt_dna_kosong: { desc: 'sedang; ilmuwan sedih di samping tabung yang tinggal debu', ...ORANG, ...REDUP, heroPosition: [0.42, 0.056, -1.35], mood: 'sad', characterProps: { look: 0.7 }, sceneProps: { ...N0, panas: 0, meja: 0, tengkorak: 0, ayamAda: 0, dna: 1, debu: 1 }, camera: cam([0.6, 1.5, 3.0], [0.7, 1.5, 2.5], [0.88, 1.32, -1.5], [0.88, 1.32, -1.5], 38) },
    lt_ayam_meja: { desc: 'sedang; ayam tersinggung berdiri di meja, ilmuwan di belakangnya', ...ORANG, heroPosition: [0.42, 0.056, -0.8], mood: 'happy', characterProps: { look: -0.6, lookY: 0.6 }, sceneProps: { ...BERI, ayamMarah: r(0.2, 0.8, 0.3, 0.6), ayamToleh: r(0.6, -0.3, 0.3, 0.6) }, camera: cam([-0.3, 1.6, 3.1], [-0.2, 1.55, 2.7], [0.1, 1.38, 0], [0.1, 1.38, 0], 42) },
    lt_bulu: { desc: 'dekat; pinset mencabut satu bulu, ayam melotot ke kamera (bulu 0>1, cabut di 45%)', ...SENDIRI, sceneProps: { ...BERI, bulu: r(0.02, 0.98, 0, 1, 'linear'), ayamHadap: 0.5, ayamToleh: r(0.4, -0.5, 0.48, 0.6), ayamMarah: r(0, 1, 0.48, 0.58), ayamLompat: r(0, 0.12, 0.45, 0.5), ayamParuh: r(0, 0.6, 0.46, 0.52) }, camera: cam([-0.15, 1.45, 1.75], [-0.1, 1.42, 1.5], [-0.1, 1.32, 0], [-0.1, 1.34, 0], 46) },
    lt_dna_isi: { desc: 'dekat; keping emas dari ayam terbang mengisi lubang heliks merah, lampu berubah hijau (isi 0>1, hijau 0>1)', ...SENDIRI, ...REDUP, sceneProps: { meja: 0, tengkorak: 0, ...BERI, ayamAda: 0, isi: r(0, 1, 0.08, 0.75, 'linear'), hijau: r(0, 1, 0.8, 0.86) }, camera: cam([1.75, 1.45, 1.5], [1.55, 1.5, 0.8], [1.42, 1.45, -1.75], [1.42, 1.45, -1.75], 40) },
    lt_monitor: { desc: 'dekat; monitor kayu: skor DNA T-Rex dan ayam penuh lalu hijau', ...SENDIRI, sceneProps: { ...BERI, ayamAda: 0, isi: r(0, 1, 0, 0.7, 'linear'), hijau: r(0, 1, 0.76, 0.82) }, camera: cam([0.5, 1.9, -1.3], [0.75, 1.95, -1.7], [1.08, 1.98, -4.5], [1.1, 1.98, -4.5], 30) },
    lt_berhasil: { desc: 'sedang; tabung menyala hijau, ilmuwan bersorak, ayam di meja tidak peduli', ...ORANG, ...REDUP, heroPosition: [0.48, 0.056, -1.0], mood: 'cheer', sceneProps: { ...BERI, ayamX: -0.12, isi: 1, hijau: 1, ayamHadap: 0.1, ayamMarah: 0.5, ayamToleh: 0 }, camera: cam([0.2, 1.7, 3.6], [0.25, 1.7, 3.1], [0.55, 1.45, -0.8], [0.55, 1.45, -0.8], 34) },
    lt_telur_naik: { desc: 'sedang; tutup inkubator terbuka, telur T-Rex raksasa naik dalam uap (telurNaik 0>1)', ...SENDIRI, sceneProps: { ...N0, telurAda: 2, ayamAda: 0, meja: 0, tengkorak: 0, telurNaik: r(0, 1, 0.05, 0.85, 'linear'), telurCahaya: r(0.7, 0.15, 0.4, 1) }, camera: cam([-1.0, 1.15, 1.9], [-1.15, 1.35, 1.2], [-1.38, 1.1, -1.9], [-1.38, 1.35, -1.9], 36) },
    lt_telur_ilmuwan: { desc: 'sedang; ilmuwan kagum di samping telur di atas inkubator', ...ORANG, heroPosition: [-0.28, 0.056, -1.15], mood: 'wonder', characterProps: { look: -0.8 }, sceneProps: { ...N0, telurAda: 2, ayamAda: 0, meja: 0, tengkorak: 0, telurNaik: 1 }, camera: cam([-0.7, 1.5, 2.4], [-0.8, 1.5, 2.0], [-0.92, 1.28, -1.8], [-0.92, 1.28, -1.8], 38) },
    lt_ukuran: { desc: 'sedang, samping; ayam kecil di sebelah telur yang lebih tinggi darinya, ayam mendongak', ...SENDIRI, sceneProps: { ...NID, ayamX: -0.80, ayamZ: 2.55, ayamHadap: 1.15, ayamTunduk: r(0, -0.8, 0.35, 0.65), ayamToleh: r(-0.5, 0, 0.2, 0.4) }, camera: cam([-0.44, 0.72, 5.0], [-0.44, 0.66, 4.8], [-0.40, 0.40, 2.2], [-0.40, 0.40, 2.2], 40) },
    lt_ayam_dongak: { desc: 'dekat rendah; dari balik telur, wajah ayam mendongak tidak percaya', ...SENDIRI, sceneProps: { ...NID, ayamX: -0.62, ayamZ: 2.72, ayamHadap: 0.55, ayamTunduk: r(-0.1, -0.7, 0.2, 0.5), ayamMiring: r(0, 0.7, 0.55, 0.75), ayamToleh: 0.35 }, camera: cam([-0.62, 0.42, 4.35], [-0.58, 0.40, 4.1], [-0.38, 0.45, 2.3], [-0.38, 0.45, 2.3], 50) },
    lt_naik: { desc: 'sedang; ayam melompat dari lantai dan duduk di puncak telur (naik 0>1)', ...SENDIRI, sceneProps: { ...NID, ayamX: -0.62, ayamZ: 2.76, ayamHadap: 0.7, naik: r(0, 1, 0.15, 0.8, 'linear'), goyangAtas: r(0, 1, 0.62, 0.75) }, camera: cam([-0.35, 0.95, 5.3], [-0.2, 0.95, 4.9], [-0.32, 0.62, 2.1], [-0.12, 0.72, 2.1], 41) },
    lt_duduk: { desc: 'dekat; ayam mengerami di puncak telur, goyang pelan, wajah datar', ...SENDIRI, sceneProps: { ...NID, naik: 1, ayamHadap: 0.15, goyangAtas: 1, ayamToleh: r(0.5, -0.05, 0.3, 0.55) }, camera: cam([0.25, 0.85, 4.7], [0.15, 0.85, 4.2], [0, 0.66, 2.0], [0, 0.68, 2.0], 46) },
    lt_retak: { desc: 'dekat; telur di sarang bergetar, retak menjalar, cahaya dari dalam; ayam di belakangnya kaget', ...SENDIRI, sceneProps: { ...NID, ayamX: -0.42, ayamZ: 1.15, ayamHadap: 0.35, telurRetak: r(0, 1, 0.15, 0.85, 'linear'), telurGoyang: r(0.2, 1, 0.1, 0.7), telurCahaya: r(0, 1, 0.3, 0.9), ayamGetar: 0.4, ayamParuh: r(0, 0.5, 0.5, 0.7) }, camera: cam([0.3, 0.75, 4.1], [0.2, 0.70, 3.7], [-0.08, 0.45, 2.0], [-0.08, 0.43, 2.0], 46) },
    lt_menetas: { desc: 'sedang; cangkang terbuka, bayi T-Rex bangkit dari telur, ayam terpaku di samping (telurBuka 0>1, bayiRingkuk 1>0)', ...SENDIRI, sceneProps: { ...NID, ayamX: -0.88, ayamZ: 2.3, ayamHadap: 1.1, telurRetak: 1, telurCahaya: r(1, 0.2, 0.3, 0.8), telurGoyang: r(1, 0, 0, 0.3), telurBuka: r(0, 1, 0.12, 0.6), bayiAda: 1, bayiX: NEST[0], bayiZ: NEST[2], bayiY: r(F + 0.05, F + 0.10, 0.3, 0.8), bayiHadap: 0, bayiRingkuk: r(1, 0, 0.35, 0.8), bayiMata: r(0, 1, 0.6, 0.8), bayiToleh: r(0, -0.9, 0.82, 0.95), ayamTunduk: r(0, -0.4, 0.5, 0.8) }, camera: cam([-0.36, 0.85, 5.3], [-0.38, 0.78, 5.0], [-0.42, 0.42, 2.1], [-0.42, 0.40, 2.1], 38) },
    lt_tatap: { desc: 'sedang, samping; bayi (jelas lebih besar) dan ayam saling menatap', ...SENDIRI, sceneProps: { ...SETELAH, ayamX: -0.46, ayamZ: 3.0, ayamHadap: 1.35, ayamTunduk: r(0, -0.35, 0.2, 0.5), bayiX: 0.42, bayiZ: 3.0, bayiHadap: -1.5, bayiTunduk: r(-0.1, 0.12, 0.3, 0.6), bayiMiring: r(0, 0.7, 0.55, 0.75) }, camera: cam([0.22, 0.70, 6.3], [0.22, 0.62, 6.0], [0.22, 0.36, 3.0], [0.22, 0.36, 3.0], 38) },
    lt_bahu: { desc: 'dekat; dari balik kepala bayi, ayam bingung menatap balik', ...SENDIRI, sceneProps: { ...SETELAH, ayamX: -0.22, ayamZ: 2.95, ayamHadap: 0.25, ayamMiring: r(0, 0.6, 0.4, 0.6), ayamTunduk: -0.25, bayiX: 0.40, bayiZ: 3.75, bayiHadap: 3.75 }, camera: cam([0.36, 0.92, 5.05], [0.30, 0.88, 4.9], [-0.02, 0.36, 3.0], [-0.02, 0.36, 3.0], 36) },
    lt_mata_bayi: { desc: 'dekat rendah; sudut pandang bayi: ayam menatap ke bawah kamera, cahaya emas di belakangnya, cinta pertama', ...SENDIRI, sceneProps: { ...SETELAH, bayiAda: 0, ayamX: 0, ayamZ: 3.05, ayamHadap: 0.12, ayamMiring: r(-0.4, 0.5, 0.3, 0.7), ayamToleh: r(0.3, 0, 0.1, 0.4) }, camera: cam([0.1, 0.60, 4.45], [0.05, 0.52, 4.05], [0, 0.29, 3.05], [0, 0.30, 3.05], 42) },
    lt_selip: { desc: 'sedang; gambar kunci: bayi menyelipkan kepala di bawah sayap kiri ayam, tidak muat, badannya menjulur keluar (peluk 0>1, bayiSelip, ayamSayapKiri)', ...SENDIRI, sceneProps: { ...SETELAH, ayamX: -0.42, ayamZ: 2.9, ayamHadap: 0.25, ayamSayapKiri: r(0, 0.55, 0.1, 0.4), ayamToleh: r(0.9, 0, 0.6, 0.8), bayiX: 0.75, bayiZ: 2.95, bayiHadap: -1.5, bayiSelip: r(0, 1, 0.25, 0.55), peluk: r(0, 1, 0.3, 0.65), bayiMata: r(1, 0, 0.65, 0.75), bayiLangkah: r(0, 0.8, 0.2, 0.6, 'linear') }, camera: cam([0.15, 0.70, 5.8], [0.12, 0.62, 5.4], [0.12, 0.28, 2.9], [0.12, 0.28, 2.9], 38) },
    lt_selip_cu: { desc: 'dekat; wajah ayam bengong ke kamera, kepala bayi terjepit di bawah sayapnya', ...SENDIRI, sceneProps: { ...SETELAH, ayamX: -0.30, ayamZ: 2.9, ayamHadap: 0.25, ayamSayapKiri: 0.55, ayamToleh: r(0.7, 0, 0.25, 0.45), ayamMiring: r(0, 0.4, 0.55, 0.7), bayiX: 0.6, bayiZ: 2.95, bayiHadap: -1.5, bayiSelip: 1, peluk: 1, bayiMata: 0 }, camera: cam([0.0, 0.50, 4.55], [-0.02, 0.48, 4.3], [-0.05, 0.28, 2.9], [-0.07, 0.29, 2.9], 48) },
    lt_gudang: { desc: 'jauh, malam; ruang belakang: tepat 40 telur di rak dan jerami, satu ayam di tengah, telur mulai bergetar', ...MALAM, sceneProps: { ...MLM, menetas: r(0, 0.18, 0.4, 1), ayamToleh: r(-0.9, 0.9, 0.2, 0.9) }, camera: cam([0.35, 1.9, 6.4], [0.2, 1.75, 5.7], [0, 1.25, -0.6], [0, 1.2, -0.6], 30) },
    lt_gudang_retak: { desc: 'dekat, malam; deretan telur di rak bergetar, retak dan menyala', ...MALAM, sceneProps: { ...MLM, menetas: r(0.1, 0.42, 0, 1, 'linear') }, camera: cam([-1.2, 1.7, 0.7], [-0.7, 1.75, 0.6], [-0.75, 1.55, -2.2], [-0.35, 1.55, -2.2], 36) },
    lt_gudang_ayam: { desc: 'dekat, malam; ayam di peti, retakan menyala di sekelilingnya, ia menoleh kiri kanan', ...MALAM, sceneProps: { ...MLM, menetas: r(0.35, 0.68, 0, 1, 'linear'), ayamToleh: r(-1.1, 1.1, 0.25, 0.75), ayamMata: 1 }, camera: cam([0.2, 1.0, 3.7], [0.1, 0.96, 3.4], [0, 0.72, 0.9], [0, 0.72, 0.9], 42) },
    lt_akhir: { desc: 'sedang, malam; GAMBAR PENUTUP: kepala bermunculan bergelombang sampai puluhan bayi menatap satu ayam, ayam pelan menoleh ke kamera', ...MALAM, sceneProps: { ...MLM, menetas: r(0.45, 1, 0, 0.6, 'linear'), ayamToleh: r(1.1, 0, 0.68, 0.86), ayamTunduk: r(-0.2, 0, 0.6, 0.8) }, camera: cam([0.10, 1.60, 5.0], [0, 1.25, 3.65], [0, 1.0, 0], [0, 0.93, 0], 32) },
  },
};
function lampuWarna(b, col) { for (const y of [K.DNA.y0 + 0.005, K.DNA.y1 - 0.025]) b.addLathe(0, 0, [[0.30, y + 0.012, col], [0.35, y + 0.008, col], [0.35, y, col], [0.30, y, col]], 40, [0.3, 0, 1.2]); for (let i = 0; i < 9; i++) { const a = i / 9 * K.TAU; b.addSphere(Math.cos(a) * 0.565, 0.495, Math.sin(a) * 0.565, 0.02, 0.02, 0.02, col, [0.3, 0, 1.4], 10, 8); } }
