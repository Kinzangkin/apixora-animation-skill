// Lab Monster: hanggar rahasia tempat Gorgara dirakit. Gorgara 10 unit di atas landasan (0, 0.36, -6); orang 1,7 unit.
// Pose Gorgara = sceneProps bernama sama dengan POSE_GORGARA. Yang khusus lab dijelaskan di LAB.
import * as G from '../props/gorgara_kit.js';
import * as K from '../props/lab_kit.js';
import { mat4 } from '../../engine/math.js';
import { rnd } from '../props/parts.js';

const F = 0.06, P = [0, 0.36, -6], REL = 15.2, TX = 6.0; // landasan, tinggi rel derek, sisi dalam menara
const LAB = {
  besar: 1,     // 0 komodo kecil di meja .. 1 seukuran Gorgara (0 dan antaranya: komodo; 1: Gorgara)
  sinar: 0,     // 0..1 sinar pembesar hijau
  rontgen: 0,   // 0..1 pemindai: di atas 0.5 kulit hilang, tampak tulang dan organ
  las: 0,       // 0..1 dua lengan robot mengelas kaki, percikan
  uap: 0,       // 0..1 uap dari badan
  debu: 0,      // 0..1 KEMAJUAN semburan debu saat jatuh (gerakkan 0>1), 0 dan 1 = tidak ada
  alarm: 0,     // 0..1 suar merah berputar
  hitung: 0,    // 0..1 lampu hitung mundur padam satu per satu
  derek: 0,     // 0 kait di atas .. 1 muatan di tempatnya
  muatan: 0,    // 0 kosong, 1 pelat baja, 2 sirip, 3 reaktor
  holo: 0,      // 0..1 hologram perbandingan tulang di depan landasan
  retak: 0,     // 0..1 tulang besar di hologram retak merah
  maju: 0,      // 0..1 Gorgara berjalan dari landasan ke arah kamera (pakai bersama langkah)
  ada: 1,       // 0 = landasan kosong, Gorgara disembunyikan
  ry: 0.35,     // arah badan Gorgara (radian), 0 = menghadap kamera
};
const clamp = (v) => Math.max(0, Math.min(1, v)), smooth = (v) => { const u = clamp(v); return u * u * (3 - 2 * u); }, lerp = (a, b, k) => a + (b - a) * k;
const TUJUAN = { 1: [1.9, 6.4, -3.0], 2: [0, 12.6, -7.6], 3: [0, 6.6, -2.7] }; // posisi kait saat derek = 1
const LASER = [[-1.5, 2.3, -4.3], [1.6, 1.7, -4.2]];
const KOMODO = Boolean(G.KOMODO_MESHES && G.drawKomodo);
const LAMPU = [[-7.5, -2], [7.5, -2], [-7.5, -10], [7.5, -10]];

const cam = (from, to, lookFrom, lookTo, lensMm, o = {}) => ({ from, to, lookFrom, lookTo, lensMm, ...o });
const ramp = (from, to, start, end) => ({ from, to, start, end });
const BAYI = { sirip: 0, crowd: false }; // Gorgara sebelum punya sirip

/** Lengan robot tiga titik: alas -> siku -> ujung. */
function lengan(draw, mesh, at, a, e, u) {
  const arah = (p, q) => { const d = q.map((v, i) => v - p[i]), l = Math.hypot(...d); return { ry: Math.atan2(d[0], d[2]), rx: -Math.asin(d[1] / l), s: [1, 1, l] }; };
  draw(mesh.lenganAlas, at(a[0], P[1], a[2])); const s = [a[0], P[1] + 0.75, a[2]];
  draw(mesh.batang, at(...s, arah(s, e))); draw(mesh.batang, at(...e, { ...arah(e, u), s: [0.7, 0.7, arah(e, u).s[2]] }));
  for (const q of [s, e]) draw(mesh.sendi, at(...q)); draw(mesh.sendi, at(...u, { s: 0.6 }));
}

export default {
  id: 'lab_monster',
  title: 'Lab Monster',
  desc: 'hanggar rahasia tempat monster Gorgara dirakit: landasan bundar bergaris bahaya, menara perancah, derek jembatan, layar hologram raksasa, lengan las, sinar pembesar',
  safeZone: { xMin: -3, xMax: 3, zMin: 0.4, zMax: 4.6 },
  sceneProps: [...new Set([...Object.keys(G.POSE_GORGARA), ...Object.keys(LAB)])],
  getLamps(t, p) {
    const al = p.alarm ?? 0, a = al * (0.4 + 0.6 * Math.sin(t * 6)), s = p.sinar ?? 0, L = p.las ?? 0;
    const L3 = L > 0.02 ? [...LASER[0].map((v, i) => v + [0, 0, 0.6][i]), 1.3 * L * (0.6 + 0.4 * Math.sin(t * 47) * Math.sin(t * 31))] : [0, 6, 1.5, 0.9 + a];
    return [[-4.2, 4.6, -1.5, 1 + a], [4.2, 4.6, -1.5, 1 + a], L3, s > 0.02 ? [0, 2.6, -4.8, 1.0 * s] : [0, 9.5, -1.2, 0.8]];
  },

  build(b, place) {
    K.lantai(b, F); K.hanggar(b, F);
    b.at([P[0], 0, P[2]], {}, () => K.landasan(b));
    b.at([-TX, F, -6], {}, () => K.menara(b)); b.at([TX, F, -6], { ry: Math.PI }, () => K.menara(b));
    for (const s of [-1, 1]) { b.at([s * 6.1, REL - 0.6, -5], {}, () => K.rel(b)); b.at([s * (TX - 0.35), F, -3.15], { ry: -s * 0.25 }, () => K.rumahLampu(b)); }
    for (const [x, z, s, r] of [[-3.9, 1.5, 0, 0.5], [3.9, 1.7, 1, -0.5]]) b.at([x, F, z], { ry: r + Math.PI * 0 }, () => K.konsol(b));
    for (const [x, z] of LAMPU) b.at([x, 13, z], {}, () => K.lampuGantung(b));
    place(b, 'generator', [-8.6, -1.2], { ry: 0.9, s: 1.3 }); place(b, 'tangki_air', [8.9, -1.6], { s: 1.6 }); place(b, 'tangki_air', [8.6, -3.6], { s: 1.6 });
    for (const [x, z, r, s] of [[-5.4, 3.0, 0.2, 1.1], [-6.0, 2.0, 0.9, 1.2], [5.5, 3.2, -0.3, 1.15], [6.1, 2.2, 0.5, 1.3]]) place(b, 'peti', [x, z], { ry: r, s });
    for (const [x, z] of [[4.7, 4.2], [-4.6, 4.1]]) place(b, 'tong', [x, z], {});
  },

  meshes: {
    ...G.GORGARA_MESHES, ...(KOMODO ? G.KOMODO_MESHES : {}),
    layar: K.layar, jembatan: (b) => K.jembatan(b), troli: K.troli, kabel: K.kabel, kait: K.kait, plat: K.MUATAN.plat, muatSirip: K.MUATAN.sirip, muatReaktor: K.MUATAN.reaktor,
    penyinar: K.penyinar, meja: (b) => K.mejaUji(b), lenganAlas: K.lenganAlas, batang: K.batang, sendi: K.sendi,
    tulangHolo: (b) => K.tulang(b, [0.06, 0.50, 0.75], 0.7), retakHolo: K.retak, beban: K.beban, alasHolo: K.alasHolo, bolam: K.bolamLampu, suar: K.suar,
    cincin: K.cincin(K.HOLO), cincinHijau: K.cincin(K.HIJAU), tiang: (b) => b.addBox(0, 0, 0, 1, 1, 1, K.HOLO, [0.3, 0, 1.3]),
    kerucut: (b) => b.addLightCone(1, 0.09, 0.62, K.HIJAU, 0.5, 1, 32, 10), kerucutHolo: (b) => b.addLightCone(1, 0.62, 1.0, K.HOLO, 0.35, 1, 32, 10), sorot: (b) => b.addLightCone(6, 0.2, 1.7, K.MERAH, 0.4, 1, 24, 10),
    bunga: (b) => b.addSphere(0, 0, 0, 1, 1, 1, [1, 0.72, 0.28], [0.2, 0, 4], 8, 6), kotakData: (b) => b.addBox(0, 0, 0, 1, 1, 0.01, K.HOLO, [0.3, 0, 0.9]),
    pekerja0: (b) => K.pekerja(b, 0), pekerja1: (b) => K.pekerja(b, 1), pekerja2: (b) => K.pekerja(b, 2),
  },

  animate({ draw, mesh, life, t, p, at, shadow }) {
    const q = Object.fromEntries(Object.entries(LAB).map(([k, v]) => [k, p[k] ?? v]));
    const pose = Object.fromEntries(Object.entries(G.POSE_GORGARA).map(([k, v]) => [k, p[k] ?? v])), ctx = { draw, mesh, life, shadow };
    const besar = clamp(q.besar), base = at(P[0], P[1], P[2] + q.maju * 5, { ry: q.ry });

    // --- Komodo di meja, lalu membesar 100x; mejanya remuk
    if (besar < 0.995) {
      const s = 0.6 * Math.pow(6.2 / 0.6, besar), hancur = smooth(besar / 0.18), y = P[1] + 0.95 * (1 - hancur), r = lerp(1.05, 0.5, smooth(besar)) + Math.sin(t * 0.4) * 0.02, m = at(P[0], y, P[2], { ry: r, s });
      draw(mesh.meja, at(P[0], P[1], P[2], { s: [1 + hancur * 0.25, Math.max(0.02, 1 - hancur), 1 + hancur * 0.25] }));
      if (KOMODO) G.drawKomodo(ctx, m, { ...pose, tegak: 0 }, t); else G.drawGorgara(ctx, m, { ...pose, tegak: 0, sirip: 0, baja: 0, nyala: 0, perut: 0 }, t);
      if (besar > 0.02) for (let i = 0; i < 4; i++) { const u = (t * 0.9 + i / 4) % 1, R = (0.4 + 0.75 * s) * (0.5 + u * 0.7); draw(mesh.cincinHijau, at(P[0], P[1] + 0.05 + u * 0.5 * s, P[2], { s: [R, 1, R] }), { glow: 1.1 * (1 - u) }); }
    } else if (q.ada < 0.5) { /* kosong */ } else if (q.rontgen > 0.5) G.drawIsiGorgara(ctx, base, pose, t); else G.drawGorgara(ctx, base, pose, t);

    // --- Penyinar: turun di atas meja, naik saat komodo membesar
    const up = smooth(besar / 0.5) * 10 + (besar > 0.99 ? 8 : 0), my = P[1] + 2.35 + up;
    if (besar < 0.995) {
      draw(mesh.penyinar, at(P[0], my, P[2]));
      if (q.sinar > 0.02) { const L = my - P[1] - 0.95 * (1 - smooth(besar / 0.18)), w = 1 + besar * 5, fl = q.sinar * (0.85 + 0.15 * Math.sin(t * 38)); draw(mesh.kerucut, at(P[0], my, P[2], { rz: -Math.PI / 2, s: [L, w, w] }), { glow: 1.1 * fl }); life.halo(draw, P[0], my - 0.05, P[2], 0.34, 1.6 * fl, K.HIJAU); life.halo(draw, P[0], my - L + 0.15, P[2], 0.9 + besar * 4, 0.35 * fl, K.HIJAU); }
    }

    // --- Derek jembatan
    const jenis = Math.round(q.muatan), d = smooth(q.derek), pg = jenis === 2 ? G.titikGorgara(base, pose, t, 'punggung') : 0, T = pg ? [pg[0], pg[1] + 3.4, pg[2]] : TUJUAN[jenis] || [2.4, 9, -4], masuk = jenis === 3 ? smooth((q.derek - 0.88) / 0.12) : jenis === 2 ? clamp(pose.sirip * 1.4) : 0, hy = lerp(12.8, T[1], d), sway = Math.sin(t * 1.3) * 0.02 * (1 - d * 0.6);
    draw(mesh.jembatan, at(0, REL, T[2])); draw(mesh.troli, at(T[0], REL - 0.4, T[2])); draw(mesh.kabel, at(T[0], REL - 0.8, T[2], { s: [1, REL - 0.8 - hy - 0.6, 1] }));
    const hook = at(T[0], hy, T[2], { ry: jenis === 2 ? q.ry : jenis === 1 ? 0.15 : Math.sin(t * 0.5) * 0.12, rz: sway });
    draw(mesh.kait, hook); if (jenis && masuk < 0.97) draw([null, mesh.plat, mesh.muatSirip, mesh.muatReaktor][jenis], jenis === 3 ? at(T[0], hy - 2.0 * masuk, T[2] - 1.5 * masuk, { s: 1 - masuk * 0.9 }) : masuk ? mat4.multiply(hook, at(0, 0, 0, { s: 1 - masuk })) : hook);
    if (jenis === 3) life.halo(draw, T[0], hy - 2.05, T[2], 1.5 * (1 - masuk * 0.5), 0.55 + 0.15 * Math.sin(t * 5), K.HOLO);

    // --- Lengan las
    const L = clamp(q.las * 3);
    for (const s of [0, 1]) { const k = s ? 1 : -1, tip = LASER[s], a = [k * 3.7, 0, -3.3], idle = [k * 3.5, 4.6, -3.0]; const jig = [Math.sin(t * 2.1 + s) * 0.10, Math.sin(t * 1.4 + s * 2) * 0.35, 0.35]; if (besar > 0.99) lengan(draw, mesh, at, a, [k * 3.6, lerp(3.4, 3.3, L), lerp(-3.4, -3.5, L)], idle.map((v, i) => lerp(v, tip[i] + jig[i], L)));
      if (q.las > 0.02) { const h = tip.map((v, i) => v + jig[i] * (i < 2 ? 1 : 0) + (i === 0 ? -k * 0.15 : 0)), fl = q.las * (0.6 + 0.4 * Math.sin(t * 53 + s) * Math.sin(t * 29)); life.halo(draw, ...h, 0.55, 1.5 * fl, [0.75, 0.88, 1]); life.halo(draw, ...h, 0.16, 3 * fl, [1, 1, 1]);
        for (let i = 0; i < 34; i++) { const u = (t * (1.3 + rnd(i, 1) * 0.9) + rnd(i, 2 + s)) % 1, g = Math.floor(t * (1.3 + rnd(i, 1) * 0.9) + rnd(i, 2 + s)), an = rnd(i + g * 7, 3) * K.TAU, v = 0.7 + rnd(i + g, 4) * 1.5; draw(mesh.bunga, at(h[0] + Math.cos(an) * v * u, Math.max(P[1] + 0.03, h[1] + (0.9 + rnd(i, 5)) * u - 3.6 * u * u), h[2] + 0.15 + Math.abs(Math.sin(an)) * v * u, { s: 0.028 * (1 - u) * q.las })); } } }
    if (shadow) return;

    // --- Layar raksasa: garis jantung mengikuti `jantung`
    const SZ = -16.3; draw(mesh.layar, at(0, 9.4, SZ));
    const n = 60, kuat = clamp(pose.jantung / 3) * 0.7 + 0.3, lemah = pose.tegak < 0.4 ? 0.25 : 1;
    for (let i = 0; i < n; i++) { const x = -5.8 + (i / (n - 1)) * 11.6, u = ((i / n) * 3 - t * 0.7 * (0.6 + kuat)) % 1, w = u < 0 ? u + 1 : u, y = (w > 0.44 && w < 0.48 ? -0.5 : w >= 0.48 && w < 0.54 ? 2.2 : w >= 0.54 && w < 0.58 ? -0.9 : Math.sin(w * 6) * 0.08) * kuat * lemah; draw(mesh.kotakData, at(x, 12.5 + y * 0.5, SZ + 0.05, { s: [0.16, 0.10 + Math.abs(y) * 0.45, 1] })); }

    // --- Pemindai rontgen
    if (q.rontgen > 0.01) { const k = q.rontgen, f = Math.exp(-(((k - 0.5) * 7) ** 2)); for (let i = 0; i < 3; i++) { const u = (t * 0.22 + i / 3) % 1; draw(mesh.cincin, at(P[0], P[1] + 0.2 + u * 10.4, P[2] + q.maju * 5, { s: [3.9, 1.6, 3.9] }), { glow: 1.3 * k * Math.sin(Math.PI * u) }); } life.halo(draw, P[0], P[1] + 5, P[2], 5.5, 0.10 * k + 1.1 * f, K.HOLO); for (const s of [-1, 1]) draw(mesh.tiang, at(s * 4.35, P[1] + 5.2, P[2], { s: [0.10, 10.4 * smooth(k), 0.10] })); }

    // --- Hologram tulang: kecil dengan beban kecil, besar dengan beban raksasa
    if (q.holo > 0.01) {
      const k = smooth(q.holo), X = 0, Z = 1.0, fl = 0.9 + 0.1 * Math.sin(t * 21) * Math.sin(t * 7);
      draw(mesh.alasHolo, at(X, F, Z)); draw(mesh.kerucutHolo, at(X, F + 0.22, Z, { rz: Math.PI / 2, s: [3.6 * k, 1.9, 1.9] }), { glow: 0.5 * k * fl });
      const kc = at(X - 0.92, F + 0.95 * k, Z, { ry: t * 0.6, s: 0.34 * k }), rr = clamp(q.retak), sg = 0.06 * rr;
      draw(mesh.tulangHolo, kc); draw(mesh.beban, at(X - 0.92, F + 1.33 * k + 0.02, Z, { s: 0.20 * k }));
      draw(mesh.tulangHolo, at(X + 0.42, F + 1.30 * k - sg, Z, { s: [1.05 * k, 0.92 * k * (1 - 0.06 * rr), 1.05 * k], rz: 0.05 * rr * Math.sin(t * 30) }));
      if (rr > 0.02) { for (let i = 0; i < 3; i++) if (rr > i * 0.3) draw(mesh.retakHolo, at(X + 0.42, F + (1.15 + i * 0.22) * k - sg, Z + 0.02, { s: [1.15 * k, k * clamp(rr * 3 - i) * 1.1, 1.15 * k], rz: i * 0.5 - 0.4 })); life.halo(draw, X + 0.42, F + 1.35, Z + 0.1, 0.8, 0.35 * rr * (0.6 + 0.4 * Math.sin(t * 12)), K.MERAH); }
      draw(mesh.beban, at(X + 0.42, F + 2.27 * k - sg * 3, Z, { s: 1.42 * k }));
      for (const y of [0.35, 3.9]) draw(mesh.cincin, at(X, F + y * k, Z, { ry: t, s: [1.5, 1, 1.5] }), { glow: 0.8 * k });
    }

    // --- Uap: dari punggung, kepala, dan kaki
    if (q.uap > 0.01) for (const [i, nm] of ['punggung', 'kepala', 'punggung', 'kaki', 'perut'].entries()) { const c = G.titikGorgara(base, pose, t, nm), o = [0, 0, 1.1, -1.4, -1.6][i]; for (let j = 0; j < 9; j++) { const u = (t * 0.30 + j / 9 + i * 0.13) % 1, r = (0.35 + u * 1.25) * (0.5 + 0.5 * q.uap); life.halo(draw, c[0] + o + Math.sin(j * 2.4 + t * 0.6) * (0.3 + u * 0.9), c[1] + u * 3.8, c[2] + 1.2 + (j % 3) * 0.4, r, 0.30 * q.uap * Math.sin(Math.PI * Math.min(1, u * 1.15)), [0.78, 0.82, 0.86]); } }

    // --- Debu jatuh: cincin yang melebar di lantai
    if (q.debu > 0.01 && q.debu < 0.99) { const u = q.debu, e = 1 - (1 - u) ** 2; for (let i = 0; i < 34; i++) { const a = (i / 34) * K.TAU + rnd(i, 1) * 0.3, R = 1.6 + e * (3.6 + rnd(i, 2) * 2.6), r = 0.45 + e * (0.9 + rnd(i, 3)); life.halo(draw, P[0] + Math.cos(a) * R, P[1] + 0.25 + r * 0.45 + e * rnd(i, 4) * 1.4, P[2] + Math.sin(a) * R, r, 0.42 * (1 - u) * Math.min(1, u * 9), [0.62, 0.56, 0.48]); } }

    // --- Alarm dan lampu hitung mundur
    const al = clamp(q.alarm), sisa = K.LAMPU_HITUNG * (1 - clamp(q.hitung));
    for (const [x, y, z] of [[-4.9, 8.72, -3.2], [4.9, 8.72, -3.2], [-4.9, 4.42, -3.2], [4.9, 4.42, -3.2]]) { draw(mesh.suar, at(x, y, z)); if (al > 0.02) { life.halo(draw, x, y + 0.25, z, 0.7, 1.5 * al, K.MERAH); for (const h of [0, Math.PI]) draw(mesh.sorot, at(x, y + 0.25, z, { ry: t * 4.2 + x + h }), { glow: 0.55 * al }); } }
    if (al > 0.02) for (const s of [-1, 1]) for (let i = 0; i < sisa; i++) { const k = clamp(sisa - i), x = s * (TX - 0.35) - s * 0.045, y = F + K.tinggiLampu(i); if (k < 0.5) continue; draw(mesh.bolam, at(x, y, -2.98, { ry: -s * 0.25 })); life.halo(draw, x, y, -2.9, 0.34, 0.8 * al, K.MERAH); }

    // --- Pekerja di titian, lampu, debu udara
    if (besar > 0.6 || besar < 0.3) [[-4.75, 4.41, -4.6, 1.2], [4.8, 4.41, -7.0, -1.3], [4.7, 8.71, -5.0, -1.0], [-4.8, 8.71, -7.4, 1.5]].forEach(([x, y, z, r], i) => draw(mesh[`pekerja${i % 3}`], at(x, y + 0.01 + (al > 0.3 ? Math.abs(Math.sin(t * 8 + i)) * 0.08 : 0), z + Math.sin(t * 0.4 + i) * 0.5, { ry: r + Math.sin(t * 0.7 + i) * 0.35 })));
    for (const [x, z] of LAMPU) life.halo(draw, x, 12.9, z, 0.9, 0.5 * (1 - al * 0.85), [1, 0.86, 0.62]);
    life.motes(draw, t, { count: 34, area: [-5, 5, 0.5, 9, -7, 3], size: 0.018, color: [1, 0.9, 0.72] });
  },

  crowd: [
    { character: 'pekerja_proyek', x: -2.0, z: -0.2, speed: 0.55, range: [-4.4, -0.6], turn: true },
    { character: 'mandor', x: 2.5, z: -0.4, pose: 'explain' },
    { character: 'insinyur', x: -3.4, z: 0.4, pose: 'look_up' },
  ],

  lighting: {
    lm_kerja: { base: 'room_warm', emissive: 1, stars: 0, moonDisc: [0, 0, 0], sunDir: [0.45, 0.85, 0.75], sunColor: [1.30, 1.16, 0.98], skyColor: [0.40, 0.48, 0.58], groundColor: [0.18, 0.17, 0.17], fogColor: [0.16, 0.20, 0.24], fogDensity: 0.011, lampColor: [1.0, 0.80, 0.55], lampGlow: 1.6, exposure: 1.05, charBoost: 0.62, charRim: 0.5, luma: [40, 170] },
    lm_gelap: { base: 'room_dark', emissive: 1, stars: 0, moonDisc: [0, 0, 0], sunDir: [-0.35, 0.8, 0.7], sunColor: [0.22, 0.34, 0.50], skyColor: [0.13, 0.20, 0.30], groundColor: [0.05, 0.07, 0.10], fogColor: [0.02, 0.05, 0.08], fogDensity: 0.012, lampColor: [0.25, 0.72, 1.0], lampGlow: 1.5, exposure: 1.15, charBoost: 0.42, charRim: 0.7, luma: [12, 130] },
    lm_alarm: { base: 'room_dark', emissive: 1, stars: 0, moonDisc: [0, 0, 0], sunDir: [0.4, 0.8, 0.8], sunColor: [0.50, 0.16, 0.12], skyColor: [0.24, 0.11, 0.13], groundColor: [0.10, 0.03, 0.03], fogColor: [0.09, 0.015, 0.015], fogDensity: 0.012, lampColor: [1.0, 0.16, 0.08], lampGlow: 2.0, exposure: 1.15, charBoost: 0.44, charRim: 0.6, luma: [14, 130] },
  },

  shots: {
    lm_komodo: { desc: 'dekat; komodo kecil di meja uji, di bawah penyinar', showCharacter: false, sceneProps: { besar: 0, crowd: false }, camera: cam([1.5, 2.35, -2.2], [0.9, 2.15, -2.8], [0, 1.65, -6], [0, 1.6, -6], 38) },
    lm_membesar: { desc: 'jauh; komodo disinari lalu membesar seratus kali', showCharacter: false, sceneProps: { sinar: ramp(1, 0.6, 0.6, 1), besar: ramp(0, 0.97, 0.12, 0.9), crowd: false }, camera: cam([1.0, 2.2, -0.6], [0.8, 3.2, 11.5], [0, 1.5, -6], [0.5, 4.2, -6], 30) },
    lm_berdiri: { desc: 'rendah; Gorgara bangkit dari lantai, menjulang (tanpa sirip)', showCharacter: false, sceneProps: { ...BAYI, tegak: ramp(0, 1, 0.1, 0.75) }, camera: cam([1.8, 0.7, 7.0], [1.4, 0.75, 6.4], [0, 3.4, -6], [0, 5.6, -6], 24) },
    lm_kaki: { desc: 'dekat rendah; kakinya menekuk lalu patah', showCharacter: false, sceneProps: { ...BAYI, patah: ramp(0, 1, 0.35, 0.6), getar: ramp(0, 0.6, 0.1, 0.4) }, camera: cam([2.6, 1.3, 5.2], [2.1, 1.2, 4.2], [0, 2.7, -6], [0, 2.3, -6], 32, { shake: 0.02 }) },
    lm_holo_tulang: { desc: 'sedang; hologram: tulang kecil kuat, tulang besar retak di bawah beban raksasa', lighting: 'lm_gelap', showCharacter: false, sceneProps: { ...BAYI, ada: 0, holo: ramp(0, 1, 0.02, 0.25), retak: ramp(0, 1, 0.5, 0.8) }, camera: cam([-0.5, 1.9, 8.4], [-0.1, 1.9, 7.6], [0, 1.95, 1], [0, 1.95, 1], 36) },
    lm_las: { desc: 'sedang; pelat baja diturunkan derek, lengan robot mengelas kaki, percikan', showCharacter: false, sceneProps: { ...BAYI, las: ramp(0, 1, 0.3, 0.42), baja: ramp(0, 1, 0.3, 0.9), muatan: 1, derek: ramp(0.45, 1, 0, 0.6) }, camera: cam([-1.6, 1.7, 4.0], [-1.0, 1.6, 3.2], [0.1, 3.0, -5], [0.1, 2.7, -5], 28) },
    lm_bangga: { desc: 'jauh; Gorgara berlapis baja berdiri tegak, seluruh hanggar terlihat. Pembuka lab', showCharacter: false, sceneProps: { sirip: 0, baja: 1, tunduk: -0.2 }, camera: cam([-1.6, 2.4, 13.0], [-1.0, 2.2, 11.4], [0, 5.9, -6], [0, 5.9, -6], 25) },
    lm_pingsan: { desc: 'jauh; Gorgara pingsan, roboh berdebam, debu menyembur', showCharacter: false, sceneProps: { ...BAYI, baja: 1, mata: ramp(1, 0, 0.05, 0.25), ry: 0.2, tegak: ramp(1, 0, 0.2, 0.5), debu: ramp(0, 1, 0.47, 1) }, camera: cam([1.2, 2.2, 10.5], [1.0, 2.2, 10.0], [0, 5.4, -6], [0, 3.0, -6], 25, { shake: 0.015 }) },
    lm_jantung: { desc: 'sedang; rontgen: satu jantung kewalahan', lighting: 'lm_gelap', showCharacter: false, sceneProps: { ...BAYI, baja: 1, rontgen: ramp(0, 1, 0, 0.22), jantung: 1 }, camera: cam([0.6, 4.4, 7.4], [0.3, 4.9, 5.4], [0, 5.6, -6], [0, 5.9, -6], 28) },
    lm_tiga_jantung: { desc: 'dekat; rontgen: jantung kedua dan ketiga tumbuh dan berdetak', lighting: 'lm_gelap', showCharacter: false, sceneProps: { ...BAYI, baja: 1, rontgen: 1, jantung: ramp(1, 3, 0.15, 0.7) }, camera: cam([-0.6, 5.0, 3.8], [-0.2, 5.2, 2.6], [0, 5.8, -6], [0, 5.8, -6], 34) },
    lm_jalan: { desc: 'jauh rendah; Gorgara bangun dan berjalan ke arah kamera', showCharacter: false, sceneProps: { ...BAYI, ry: 0.12, baja: 1, langkah: { from: 0, to: 2, start: 0, end: 1, ease: 'linear' }, maju: { from: 0, to: 0.8, start: 0, end: 1, ease: 'linear' } }, camera: cam([1.5, 1.0, 10.5], [1.3, 1.0, 10.5], [0, 5.0, -5], [0, 5.2, -4], 24, { shake: 0.03 }) },
    lm_uap: { desc: 'sedang; badannya memerah dan berasap', showCharacter: false, sceneProps: { ...BAYI, baja: 1, panas: ramp(0.2, 1, 0, 0.8), uap: ramp(0.1, 1, 0, 0.5), mulut: ramp(0, 0.6, 0.4, 0.8) }, camera: cam([-1.8, 3.4, 7.6], [-1.4, 4.0, 6.4], [0, 6.2, -6], [0, 6.8, -6], 28) },
    lm_sirip: { desc: 'sedang; sirip raksasa diturunkan ke punggung (dilihat dari samping belakang)', showCharacter: false, sceneProps: { crowd: false, baja: 1, ry: 1.75, muatan: ramp(2, 2, 0, 1), derek: ramp(0.1, 1, 0, 0.62), sirip: ramp(0, 1, 0.6, 0.9), uap: ramp(0.45, 0, 0.6, 1) }, camera: cam([1.0, 4.6, 9.2], [0.6, 4.9, 8.4], [0, 7.4, -6], [0, 6.6, -6], 26) },
    lm_reaktor: { desc: 'sedang; reaktor menyala diturunkan derek ke perut', showCharacter: false, sceneProps: { crowd: false, baja: 1, ry: 0.1, muatan: 3, derek: ramp(0.1, 1, 0, 0.7), perut: ramp(0, 1, 0.65, 0.95) }, camera: cam([1.6, 2.6, 7.8], [1.1, 3.0, 6.4], [0, 6.6, -5], [0, 5.4, -5], 28) },
    lm_alarm: { desc: 'jauh; alarm merah, hitung mundur, sirip dan perut menyala, badan bergetar', lighting: 'lm_alarm', showCharacter: false, sceneProps: { baja: 1, alarm: 1, hitung: { from: 0, to: 1, start: 0, end: 1, ease: 'linear' }, nyala: ramp(0.3, 1, 0, 0.6), perut: ramp(0.4, 1, 0, 0.6), getar: ramp(0.2, 1, 0, 1), marah: 0.5 }, camera: cam([0.8, 1.7, 12.6], [0.4, 1.7, 10.6], [0, 5.6, -6], [0, 5.6, -6], 25, { shake: 0.03 }) },
    lm_ms: { desc: 'sedang; ilmuwan bicara, kaki Gorgara di belakangnya', character: 'ilmuwan', heroPosition: [-0.25, 0.056, 2.6], mood: 'talking', sceneProps: { ...BAYI, baja: 1 }, camera: cam([-0.6, 1.4, 7.4], [-0.4, 1.4, 6.8], [-0.1, 1.55, 2.6], [-0.1, 1.55, 2.6], 38) },
    lm_cu: { desc: 'dekat; wajah ilmuwan', character: 'ilmuwan', heroPosition: [-0.25, 0.056, 2.6], mood: 'think', sceneProps: { ...BAYI, baja: 1 }, camera: cam([-0.4, 1.4, 5.3], [-0.3, 1.4, 4.9], [-0.25, 1.38, 2.6], [-0.25, 1.38, 2.6], 62) },
    lm_sorak: { desc: 'sedang rendah; ilmuwan bersorak di depan Gorgara yang menjulang', character: 'ilmuwan', heroPosition: [-0.7, 0.056, 2.4], mood: 'cheer', sceneProps: { ...BAYI, baja: 1 }, camera: cam([-0.2, 0.75, 7.6], [-0.1, 0.75, 7.1], [0, 2.9, -1], [0, 3.1, -1], 25) },
    lm_panik: { desc: 'sedang; ilmuwan panik dalam alarm merah', lighting: 'lm_alarm', character: 'ilmuwan', heroPosition: [-0.25, 0.056, 2.6], mood: 'scared', sceneProps: { crowd: false, baja: 1, alarm: 1, hitung: ramp(0.4, 0.9, 0, 1), nyala: 1, perut: 1, getar: 0.8 }, camera: cam([-0.5, 1.35, 6.8], [-0.35, 1.35, 6.2], [-0.15, 1.5, 2.6], [-0.15, 1.5, 2.6], 40, { shake: 0.03 }) },
    lm_belakang: { desc: 'sedang rendah; dari balik punggung ilmuwan menatap Gorgara', character: 'ilmuwan', heroPosition: [-0.75, 0.056, 3.4], characterProps: { facing: 'back' }, mood: 'hands_hips', sceneProps: { ...BAYI, baja: 1, tunduk: 0.35 }, camera: cam([-0.1, 1.2, 8.8], [0, 1.2, 8.3], [0, 3.9, -4], [0, 4.0, -4], 26) },
  },
};
