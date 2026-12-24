// Overgrown-ruin kit: skeleton towers, hanging vines, rusted truss bridge halves, mossy bronze statue, plastic and glass litter, river water.
// Everything is modelled around the origin on y = 0 and faces +z unless noted. Used by worlds/kota_rimba.js; import from any world.
import { C, METAL, disc, mix, mul, rnd, strut } from './parts.js';
import { sheet } from './bumi_kit.js';
import { noise } from './laut_kit.js';
import { vary } from './plants_kit.js';

const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const BETON = [0.95, 0, 0, 'beton'], KACA = [0.12, 0.3, 0];
export const LUMUT = [0.13, 0.27, 0.06], DAUN = [0.12, 0.33, 0.07], KARAT = [0.30, 0.115, 0.045], PERUNGGU = [0.17, 0.115, 0.05], PATINA = [0.15, 0.36, 0.29];
const BESI = [0.8, 0.12, 0, 'batu'];
const karat = (i, s = 1) => mul(mix(KARAT, [0.13, 0.065, 0.045], rnd(i, s)), 0.8 + rnd(i, s + 4) * 0.5);

/** One vine hanging from p: thin stem with pairs of leaves. */
export function sulur(b, p, len, { seed = 1, col = DAUN, size = 0.2, sway = 0.12, out = 0.1 } = {}) {
  const n = Math.max(3, Math.round(len / 0.5)), pts = [];
  for (let i = 0; i <= n; i++) pts.push([p[0] + Math.sin(i * 0.9 + seed) * sway, p[1] - (len * i) / n, p[2] + out + Math.sin(i * 0.6 + seed * 2) * 0.05]);
  b.addTube(pts, pts.map((_, i) => 0.022 * (1 - (i / n) * 0.7)), mul(C.wood, 0.55), undefined, 5);
  const L = Math.round(len / (size * 0.62));
  for (let i = 0; i < L; i++) {
    const u = (i + rnd(i, seed)) / L * n, k = Math.min(n - 1, Math.floor(u)), f = u - k, q = pts[k].map((v, j) => v + (pts[k + 1][j] - v) * f), s = i % 2 ? 1 : -1, z = size * (0.75 + rnd(i, seed + 2) * 0.6);
    b.addLeaf(q, [s * (0.6 + rnd(i, seed + 3) * 0.5), -0.55, 0.35 + rnd(i, seed + 4) * 0.4], z, z * 0.62, mul(vary(col, i, seed, 0.2), 0.75 + rnd(i, seed + 5) * 0.6), { up: [0, 0.4, 1], flex: 0.03, phase: rnd(i, seed) * 6.28 });
  }
}

/** Leaves lying against a vertical wall (facing +z), dense at the bottom and ragged at the top. */
export function tirai(b, w, h, { seed = 1, n = 260, size = 0.3, col = DAUN, turun = false } = {}) {
  for (let i = 0; i < n; i++) {
    const x = (rnd(i, seed) - 0.5) * w, top = 0.45 + 0.55 * noise(x * 1.1 + seed * 3, seed), v = rnd(i, seed + 1) ** 1.25 * top, y = turun ? h * (1 - v) : h * v, s = size * (0.7 + rnd(i, seed + 2) * 0.7);
    b.addLeaf([x, y, 0.02 + rnd(i, seed + 3) * 0.12], [(rnd(i, seed + 4) - 0.5) * 1.5, -0.8, 0.45], s, s * 0.7, mul(vary(col, i, seed, 0.22), 0.6 + rnd(i, seed + 5) * 0.75), { up: [0, 0.35, 1], flex: 0.022, phase: rnd(i, seed + 6) * 6.28 });
  }
}

/** Leaves lying on a flat patch: floor edges, roofs, rubble. */
export function hampar(b, w, d, { seed = 1, n = 60, size = 0.3, col = DAUN } = {}) {
  for (let i = 0; i < n; i++) { const a = rnd(i, seed) * TAU, s = size * (0.7 + rnd(i, seed + 2) * 0.8); b.addLeaf([(rnd(i, seed + 3) - 0.5) * w, 0.01, (rnd(i, seed + 4) - 0.5) * d], [Math.cos(a), 0.55 + rnd(i, seed + 5), Math.sin(a)], s, s * 0.55, mul(vary(col, i, seed, 0.2), 0.7 + rnd(i, seed + 6) * 0.7), { flex: 0.03, phase: a }); }
}

/**
 * What centuries leave of a high-rise: frame of columns and cracked slabs, bays torn open, a few facade panels with dusty glass, rebar, vines.
 * puncak = how many upper floors are ruined away on one side. utuh = share of bays that still have a wall. detail scales all leaves, rambat only the climbing curtain.
 */
export function rangka(b, { w = 5, d = 5, h = 16, floor = 1.6, col = [0.40, 0.38, 0.34], glass = [0.07, 0.14, 0.17], seed = 1, puncak = 3, utuh = 0.42, detail = 1, rambat = 1, kosong = null } = {}) {
  const n = Math.round(h / floor), nx = Math.max(2, Math.round(w / 1.7)), nz = Math.max(2, Math.round(d / 1.9)), cx = w / nx, cz = d / nz;
  const tone = (y, i) => mix(mul(col, 0.72 + rnd(i, seed) * 0.4), LUMUT, 0.50 * (1 - y / h) + rnd(i, seed + 1) * 0.18);
  const dir = rnd(seed, 3) > 0.5 ? 1 : -1; // the side that collapsed
  const hidup = (i, k) => k < n - puncak || (k - (n - puncak)) / Math.max(1, puncak) < clamp(0.5 + dir * ((i + 0.5) / nx - 0.5) * 1.5 + (rnd(i * 5 + k, seed + 2) - 0.5) * 0.3);
  b.addBox(0, h * 0.32, -d * 0.05, w * 0.34, h * 0.64, d * 0.34, mul(col, 0.24), BETON); // lift core, dark, so the floors read as deep
  for (let k = 0; k <= n; k++) {
    const y = k * floor;
    for (let i = 0; i < nx; i++) {
      if (k && !hidup(i, k - 1)) continue;
      const x = -w / 2 + (i + 0.5) * cx, bolong = k > 1 && rnd(i * 9 + k, seed + 7) < 0.13;
      b.addBevelBox(x, y, bolong ? -d * 0.18 : 0, cx + 0.02, 0.22, bolong ? d * 0.64 : d + 0.16, tone(y, k * 7 + i), BETON, 0.02);
      if (k && rnd(i * 3 + k, seed + 8) < 0.42 * detail) b.at([x, y + 0.11, d / 2 - 0.25], {}, () => hampar(b, cx, 0.6, { seed: seed + k * 3 + i, n: 9, size: 0.42 }));
      if (bolong) for (let r = 0; r < 4; r++) b.addTube([[x - cx * 0.35 + r * cx * 0.22, y, d * 0.12], [x - cx * 0.35 + r * cx * 0.22, y - 0.05, d * 0.32], [x - cx * 0.3 + r * cx * 0.22, y - 0.35 - rnd(r, k) * 0.3, d * 0.42]], 0.022, karat(r, k), BESI, 5);
    }
    if (k === n) break;
    for (let i = 0; i <= nx; i++) {
      if (!hidup(Math.min(nx - 1, i), k)) { if (hidup(Math.min(nx - 1, i), k - 1)) for (let r = 0; r < 3; r++) b.addTube([[-w / 2 + i * cx + (r - 1) * 0.1, y, d / 2 - 0.14], [-w / 2 + i * cx + (r - 1) * 0.16, y + 0.4 + rnd(r, i) * 0.5, d / 2 - 0.1], [-w / 2 + i * cx + (r - 1) * 0.34, y + 0.7 + rnd(r, i) * 0.6, d / 2]], 0.022, karat(r, i), BESI, 5); continue; }
      const sh = i === nx || !hidup(i, k) ? 1 : 1;
      for (let j = 0; j <= nz; j++) if (i === 0 || i === nx || j === 0 || j === nz) b.addBevelBox(-w / 2 + i * cx, y + floor / 2, -d / 2 + j * cz, 0.26, floor * sh, 0.26, tone(y, i * 11 + j + k), BETON, 0.03);
    }
    // leftover facade on the three faces the camera can see
    for (const [len, ry, dist, m] of [[w, 0, d / 2, nx], [d, Math.PI / 2, w / 2, nz], [d, -Math.PI / 2, w / 2, nz]]) b.at([0, 0, 0], { ry }, () => {
      const cw = len / m;
      for (let i = 0; i < m; i++) {
        const ix = ry ? (ry > 0 ? nx - 1 : 0) : i, id = k * 13 + i * 5 + Math.round(ry * 100);
        if (!hidup(ix, k) || (kosong && !ry && kosong[0] === i && kosong[1] === k) || rnd(id, seed + 11) > utuh * (1.15 - (k / n) * 0.5)) continue;
        const x = -len / 2 + (i + 0.5) * cw, z = dist - 0.02, sill = floor * 0.30;
        b.addBevelBox(x, y + sill / 2 + 0.1, z, cw - 0.24, sill, 0.13, tone(y, id), BETON, 0.02);
        const g = rnd(id, seed + 12), y0 = y + sill + 0.1, y1 = y + floor - 0.14, xa = x - cw / 2 + 0.16, xb = x + cw / 2 - 0.16, gc = mix(mul(glass, 0.7 + rnd(id, 5) * 0.8), LUMUT, 0.25);
        b.addBox(x, (y0 + y1) / 2, z, 0.06, y1 - y0, 0.07, karat(id), BESI);
        if (g < 0.45) b.addBox(x - cw / 4 + 0.04, (y0 + y1) / 2, z - 0.03, cw / 2 - 0.24, y1 - y0, 0.02, gc, KACA);
        if (g > 0.25) for (const [a, e, f] of [[[xa, y0], [x, y0], [xa, y0 + (y1 - y0) * (0.4 + g * 0.5)]], [[xb, y1], [xb, y0 + (y1 - y0) * 0.3 * g], [x + 0.1, y1]]]) b.addTri([...a, z], [...e, z], [...f, z], mul(gc, 1.5), KACA, [x, y, z - 9]); // broken shards
      }
    });
  }
  // vines over the edges
  const V = Math.round(13 * detail);
  for (let i = 0; i < V; i++) { const k = 1 + Math.floor(rnd(i, seed + 14) * (n - 1)), side = i % 4, x = (rnd(i, seed + 15) - 0.5) * w, ix = clamp(Math.floor((x / w + 0.5) * nx), 0, nx - 1); if (!hidup(ix, k - 1)) continue; const L = Math.min(k * floor, 1.4 + rnd(i, seed + 16) * 4); if (side < 3) sulur(b, [x, k * floor + 0.1, d / 2], L, { seed: seed + i, size: 0.34 }); else b.at([0, 0, 0], { ry: -Math.PI / 2 * dir }, () => sulur(b, [(rnd(i, 3) - 0.5) * d, k * floor + 0.1, w / 2], L, { seed: seed + i, size: 0.34 })); }
  b.at([0, 0, d / 2], {}, () => tirai(b, w, h * 0.8, { seed, n: Math.round(620 * detail * rambat), size: 0.5 }));
  for (const s of [-1, 1]) b.at([s * w / 2, 0, 0], { ry: s * Math.PI / 2 }, () => tirai(b, d, h * 0.7, { seed: seed + 5 + s, n: Math.round(380 * detail * rambat), size: 0.5 }));
}

/** Broken lumps of concrete with rebar and moss. */
export function puing(b, { r = 1.4, n = 9, seed = 1, col = [0.36, 0.34, 0.31] } = {}) {
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + seed, q = r * Math.sqrt((i + 0.3) / n), s = (0.75 - q / r * 0.35) * (0.6 + rnd(i, seed) * 0.8) * r * 0.42;
    b.at([Math.cos(a) * q, s * 0.18, Math.sin(a) * q], { ry: a, rz: (rnd(i, seed + 1) - 0.5) * 1.1, rx: (rnd(i, seed + 2) - 0.5) * 0.9 }, () => { b.addBevelBox(0, 0, 0, s * 1.7, s * 0.55, s * 1.2, mix(mul(col, 0.75 + rnd(i, 3) * 0.5), LUMUT, rnd(i, 4) * 0.55), BETON, 0.05); if (i % 3 === 0) for (const z of [-0.2, 0.15]) b.addTube([[s * 0.8, 0, z * s], [s * 1.2, 0.1, z * s], [s * 1.5, 0.35 * s + 0.1, z * s * 1.6]], 0.018, karat(i), BESI, 5); });
  }
  hampar(b, r * 1.8, r * 1.8, { seed, n: Math.round(n * 7), size: 0.26 });
}

/** Half of an arched truss bridge: pivot at the pier (origin, deck level), reaching L metres toward +x. Broken end at x = L. */
export function jembatanSetengah(b, { L = 4.8, lebar = 2.2, seed = 1 } = {}) {
  const N = 5, s = L / N, top = (x) => 0.75 + 1.55 * sm(0, 1, x / L), Z = lebar / 2;
  for (const z of [-Z, Z]) {
    b.addBevelBox(L / 2, 0, z, L, 0.26, 0.2, karat(1, seed), BESI, 0.03);
    for (let i = 0; i < N; i++) {
      const x0 = i * s, x1 = x0 + s;
      strut(b, [x0, top(x0), z], [x1, top(x1), z], 0.105, karat(i, seed + 1), BESI, 6);
      strut(b, [x0, 0, z], [x0, top(x0), z], 0.07, karat(i + 9, seed), BESI, 6);
      strut(b, i % 2 ? [x0, 0, z] : [x0, top(x0), z], i % 2 ? [x1, top(x1), z] : [x1, 0, z], 0.055, karat(i + 20, seed), BESI, 6);
      for (const y of [0.02, top(x0)]) { b.addBevelBox(x0, y, z + Math.sign(z) * 0.09, 0.36, 0.34, 0.05, karat(i + 30, seed), BESI, 0.02); for (const [q, r] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) b.addSphere(x0 + q * 0.11, y + r * 0.1, z + Math.sign(z) * 0.125, 0.025, 0.025, 0.015, karat(i + 50, seed), BESI, 6, 4); }
    }
    b.addTube([[L, 0, z], [L + 0.22, -0.05, z], [L + 0.38, -0.22, z * 0.9]], [0.1, 0.08, 0.03], karat(4, seed), BESI, 6); // bent, torn end
  }
  for (let i = 0; i <= N; i++) { b.addBox(i * s, -0.08, 0, 0.16, 0.2, lebar, karat(i + 60, seed), BESI); if (i) strut(b, [i * s, top(i * s), -Z], [i * s, top(i * s), Z], 0.06, karat(i + 70, seed), BESI, 6); }
  const P = Math.round(L / 0.42);
  for (let i = 0; i < P; i++) { if (rnd(i, seed + 5) < 0.14) continue; b.at([(i + 0.5) * 0.42, 0.12, 0], { rz: (rnd(i, 7) - 0.5) * 0.07 }, () => b.addBevelBox(0, 0, 0, 0.38, 0.09, lebar - 0.24, mix(mul(C.wood, 0.7 + rnd(i, seed) * 0.6), LUMUT, rnd(i, 8) * 0.7), [0.95, 0, 0, 'kayu'], 0.015)); }
  b.at([L * 0.42, 0.18, 0], {}, () => hampar(b, L * 0.8, lebar * 0.8, { seed, n: 75, size: 0.3 }));
  for (let i = 0; i < 9; i++) sulur(b, [0.3 + rnd(i, seed + 3) * (L - 0.7), i % 3 ? 0 : 0.9, Z], 0.7 + rnd(i, seed + 4) * 1.5, { seed: seed + i, size: 0.24, out: 0.13 });
}

/** Stone pier with portal frame that the bridge half hangs on. h = deck height. */
export function pilar(b, { h = 3.4, seed = 1 } = {}) {
  for (let k = 0; k < 6; k++) { const y = (k + 0.5) * (h / 6), q = 1 - k * 0.025; b.addBevelBox(0, y, 0, 1.25 * q, h / 6 - 0.03, 2.9 * q, mix([0.31, 0.30, 0.28], LUMUT, 0.65 - k * 0.09 + rnd(k, seed) * 0.12), [0.95, 0, 0, 'batu'], 0.06); }
  b.addBevelBox(0, h - 0.18, 0, 1.45, 0.22, 3.1, [0.30, 0.30, 0.27], BETON, 0.04);
  for (const z of [-1.28, 1.28]) { b.addBevelBox(0, h + 1.5, z, 0.3, 3.2, 0.24, karat(z + 3, seed), BESI, 0.03); b.addLathe(0, z, [[0.2, h + 3.1, KARAT], [0.2, h + 3.2, KARAT], [0.09, h + 3.35, KARAT], [0, h + 3.55, KARAT]], 10, BESI); }
  for (const y of [1.55, 2.95]) b.addBevelBox(0, h + y, 0, 0.2, 0.22, 2.6, karat(y * 9, seed), BESI, 0.02);
  strut(b, [0, h + 1.55, -1.28], [0, h + 2.95, 1.28], 0.05, karat(3, seed), BESI, 6); strut(b, [0, h + 1.55, 1.28], [0, h + 2.95, -1.28], 0.05, karat(5, seed), BESI, 6);
  b.at([0, 0, 1.45], {}, () => tirai(b, 1.3, h, { seed, n: 95, size: 0.28 }));
  for (let i = 0; i < 4; i++) sulur(b, [(i - 1.5) * 0.3, h + (i % 2 ? 0 : 1.6), 1.4], 1.3 + rnd(i, seed) * 1.2, { seed: seed + i * 3, size: 0.24, out: 0.08 });
}

/** Bronze statue of a nameless teacher: long coat, book under one arm, open hand stretched out. About 3.4 m with the plinth. Verdigris on top, moss in the folds. */
export function patung(b, { seed = 1 } = {}) {
  const M = [0.42, 0.55, 0], pat = (y, i = 0) => mix(mul(PERUNGGU, 1.2), PATINA, clamp(0.02 + y * 0.30 + (rnd(i, seed) - 0.5) * 0.5)), S = [0.33, 0.32, 0.30], ST = [0.95, 0, 0, 'batu'];
  b.addBevelBox(0, 0.12, 0, 1.7, 0.24, 1.7, mix(S, LUMUT, 0.6), ST, 0.05); b.addBevelBox(0, 0.34, 0, 1.36, 0.22, 1.36, mix(S, LUMUT, 0.35), ST, 0.05);
  b.addBevelBox(0, 0.92, 0, 1.06, 0.96, 1.06, S, ST, 0.04); b.addBevelBox(0, 1.45, 0, 1.26, 0.16, 1.26, mix(S, LUMUT, 0.3), ST, 0.04);
  b.addBevelBox(0, 0.95, 0.54, 0.7, 0.42, 0.05, pat(0.4), M, 0.02); for (let i = 0; i < 4; i++) b.addBox((rnd(i, 3) - 0.5) * 0.08, 1.07 - i * 0.08, 0.57, 0.52 - rnd(i, 2) * 0.16, 0.025, 0.012, PATINA, M);
  b.at([0, 1.53, 0], {}, () => {
    b.addBevelBox(0, 0.04, 0, 0.72, 0.08, 0.62, pat(0), M, 0.02);
    for (const s of [-1, 1]) { b.addTube([[s * 0.12, 0.08, s * 0.05], [s * 0.125, 0.4, s * 0.04], [s * 0.1, 0.78, 0]], [0.075, 0.085, 0.11], [pat(0, 1), pat(0.4, 2), pat(0.8, 3)], M, 14); b.addBevelBox(s * 0.125, 0.12, s * 0.05 + 0.07, 0.14, 0.1, 0.32, pat(0.1, s + 4), M, 0.04); }
    // open coat with folds, then torso
    sheet(b, 56, 14, (u, v) => { const a = 0.35 + u * (TAU - 0.7), r = (0.33 - v * 0.15) * (1 + 0.10 * Math.sin(a * 11) * (1 - v)), y = 0.36 + v * 0.62; return [Math.sin(a) * r * 1.15, y, Math.cos(a) * r * 0.82]; }, (u, v) => pat(v * 0.9 + 0.55 * Math.max(0, Math.sin(u * 62)), Math.round(v * 6)), M, [0, 0.6, 0]);
    b.at([0, 0, 0], { s: [1.18, 1, 0.78] }, () => b.addLathe(0, 0, [[0.17, 0.74, pat(0.5)], [0.19, 0.95, pat(0.7)], [0.235, 1.2, pat(1)], [0.24, 1.32, pat(1.4)], [0.17, 1.42, pat(2)], [0.075, 1.47, pat(1.2)], [0.07, 1.56, pat(1)]], 28, M));
    for (const s of [-1, 1]) b.addBevelBox(s * 0.075, 1.2, 0.185, 0.1, 0.34, 0.03, pat(1.2, s + 9), M, 0.012); // lapels
    // head: skull, jaw, nose, brow, ears, hair cap
    b.at([0, 1.7, 0.015], {}, () => { b.addSphere(0, 0.02, 0, 0.13, 0.155, 0.145, pat(1, 21), M, 22, 16); b.addSphere(0, -0.075, 0.035, 0.09, 0.085, 0.10, pat(0.8, 22), M, 16, 12); b.addBevelBox(0, -0.005, 0.15, 0.032, 0.085, 0.045, pat(1.1, 23), M, 0.012); b.addBevelBox(0, 0.045, 0.128, 0.17, 0.022, 0.035, pat(1.3, 24), M, 0.01); for (const s of [-1, 1]) { b.addSphere(s * 0.05, 0.018, 0.128, 0.021, 0.014, 0.012, mul(PERUNGGU, 0.4), M, 10, 8); b.addSphere(s * 0.13, 0, 0, 0.018, 0.04, 0.028, pat(0.8, 25), M, 10, 8); } b.addBevelBox(0, -0.075, 0.128, 0.065, 0.012, 0.02, mul(PERUNGGU, 0.5), M, 0.004); b.addSphere(0, 0.07, -0.022, 0.146, 0.125, 0.145, pat(2.2, 26), M, 22, 14); b.addBevelBox(0.03, 0.135, 0.075, 0.2, 0.035, 0.1, pat(1.6, 27), M, 0.016); });
    // free arm stretched forward and out, open palm; the other arm carries a book
    b.addTube([[0.25, 1.33, 0], [0.40, 1.20, 0.06], [0.50, 1.13, 0.26], [0.53, 1.16, 0.42]], [0.095, 0.08, 0.064, 0.045], [pat(1.5, 1), pat(1.1, 2), pat(1.1, 3), pat(0.9, 4)], M, 14);
    b.at([0.54, 1.175, 0.47], { rx: -0.25, ry: 0.15 }, () => { b.addBevelBox(0, 0, 0, 0.085, 0.032, 0.10, pat(1.8, 5), M, 0.012); for (let i = 0; i < 4; i++) b.addTube([[-0.032 + i * 0.021, 0, 0.045], [-0.034 + i * 0.023, 0.008, 0.09], [-0.036 + i * 0.024, 0.022, 0.125 - Math.abs(i - 1.5) * 0.012]], [0.017, 0.015, 0.011], pat(1.9, i), M, 7); b.addTube([[-0.04, 0.0, -0.01], [-0.07, 0.012, 0.03], [-0.075, 0.03, 0.055]], [0.013, 0.011, 0.007], pat(1, 6), M, 7); });
    b.addTube([[-0.25, 1.33, 0], [-0.37, 1.1, 0.0], [-0.33, 0.92, 0.12], [-0.18, 0.95, 0.24]], [0.095, 0.08, 0.065, 0.045], [pat(1.5, 7), pat(1, 8), pat(0.7, 9), pat(0.6, 10)], M, 14);
    b.at([-0.13, 1.02, 0.27], { rx: -0.5, rz: 0.12 }, () => { b.addBevelBox(0, 0, 0, 0.27, 0.36, 0.035, pat(0.4, 11), M, 0.01); b.addBevelBox(0.01, 0, 0.03, 0.25, 0.33, 0.04, pat(0.9, 12), M, 0.008); });
    // moss cushions: shoulders, head, arm, globe, book, boots
    const moss = (x, y, z, rx, ry, rz, k) => { b.addLeafCore([x, y, z], [rx, ry, rz], mul(LUMUT, 0.9 + rnd(k, 5) * 0.4), { seed: k, segs: 16, flex: 0 }); for (let i = 0; i < 26; i++) { const a = i * 2.4, q = Math.sqrt(rnd(i, k)); b.addLeaf([x + Math.cos(a) * rx * q, y + ry * Math.sqrt(1 - q * q) * 0.95, z + Math.sin(a) * rz * q], [Math.cos(a) * q, 0.9, Math.sin(a) * q], 0.045, 0.022, mul(LUMUT, 1 + rnd(i, k + 1) * 0.9), { flex: 0.002 }); } };
    moss(-0.21, 1.39, 0, 0.13, 0.05, 0.1, 1); moss(0.2, 1.4, 0, 0.12, 0.05, 0.1, 2); moss(0.02, 1.85, -0.04, 0.12, 0.05, 0.11, 3); moss(0.42, 1.27, 0.12, 0.07, 0.03, 0.1, 4); moss(-0.13, 1.17, 0.21, 0.12, 0.03, 0.05, 5); moss(0.1, 0.09, 0.22, 0.24, 0.05, 0.1, 6); moss(-0.24, 0.08, 0.05, 0.12, 0.05, 0.22, 7);
    sulur(b, [0.3, 1.38, 0.04], 1.15, { seed: 4, size: 0.12, sway: 0.05, out: 0.14 }); sulur(b, [-0.28, 0.06, 0.28], 1.1, { seed: 9, size: 0.14, out: 0.24 });
  });
  for (const [x, s] of [[0.42, 3], [0.1, 5], [-0.4, 7]]) sulur(b, [x, 1.5, 0.55], 0.6 + rnd(s, 1) * 0.6, { seed: s, size: 0.15, sway: 0.05 });
  b.at([0, 0, 0.72], {}, () => tirai(b, 1.5, 0.7, { seed: 3, n: 50, size: 0.17 }));
}

/** Litter that outlives us. Each piece stands on y = 0, about real size x 1.6 so it reads on a phone. */
export const SISA = {
  botolPlastik: (b, col = [0.42, 0.62, 0.70]) => { const G = [0.15, 0.1, 0], r = 0.105; b.addLathe(0, 0, [[0.07, 0, mul(col, 0.7)], [r, 0.02, col], ...Array.from({ length: 9 }, (_, i) => [r - (i % 2) * 0.009, 0.05 + i * 0.026, mul(col, i % 2 ? 0.8 : 1.05)]), [r, 0.29, col], [r + 0.002, 0.30, [0.62, 0.07, 0.05]], [r + 0.002, 0.40, [0.62, 0.07, 0.05]], [r, 0.41, col], [0.085, 0.47, col], [0.042, 0.53, mul(col, 1.1)], [0.04, 0.56, col], [0.05, 0.565, [0.05, 0.22, 0.52]], [0.05, 0.605, [0.05, 0.22, 0.52]], [0, 0.61, [0.06, 0.26, 0.6]]], 28, G); for (let i = 0; i < 5; i++) b.at([0, 0.35, 0], { ry: i * 0.25 - 0.5 }, () => b.addBox(0, Math.sin(i * 1.4) * 0.012, r + 0.004, 0.022, 0.035, 0.004, [0.75, 0.74, 0.7], [0.4, 0, 0])); },
  botolKaca: (b, col = [0.03, 0.17, 0.07]) => { b.addLathe(0, 0, [[0.07, 0, mul(col, 0.5)], [0.088, 0.015, col], [0.088, 0.33, mul(col, 1.3)], [0.07, 0.40, mul(col, 1.7)], [0.036, 0.47, mul(col, 1.4)], [0.033, 0.60, mul(col, 1.6)], [0.042, 0.605, col], [0.042, 0.635, mul(col, 1.6)], [0.028, 0.636, mul(col, 0.4)], [0.026, 0.56, mul(col, 0.2)]], 30, [0.06, 0.25, 0]); b.at([0, 0.19, 0], { ry: 0.2 }, () => b.addLathe(0, 0, [[0.0895, -0.07, [0.46, 0.40, 0.28]], [0.0895, 0.07, [0.52, 0.46, 0.33]]], 30, [0.95, 0, 0])); },
  toples: (b) => { const c = [0.30, 0.42, 0.42]; b.addLathe(0, 0, [[0.10, 0, c], [0.125, 0.02, c], [0.125, 0.22, mul(c, 1.3)], [0.10, 0.26, c], [0.10, 0.27, KARAT], [0.115, 0.275, KARAT], [0.115, 0.32, KARAT], [0, 0.325, mul(KARAT, 0.8)]], 28, [0.08, 0.2, 0]); },
  gelas: (b) => { const c = [0.60, 0.60, 0.56]; b.addLathe(0, 0, [[0.065, 0, c], [0.095, 0.21, c], [0.105, 0.215, c], [0.10, 0.225, mul(c, 1.1)], [0.085, 0.215, mul(c, 0.4)], [0.06, 0.03, mul(c, 0.25)]], 26, [0.45, 0, 0]); strut(b, [0.02, 0.05, 0], [0.09, 0.40, 0.02], 0.011, [0.60, 0.10, 0.08], [0.4, 0, 0]); },
  kantong: (b) => { // crumpled shopping bag: folded sides, slumped belly, two flat handles
    const c = [0.66, 0.66, 0.63], M = [0.35, 0, 0], bag = (u, v) => { const a = u * TAU, f = 1 + 0.10 * Math.sin(a * 7 + v * 4) * v + 0.05 * Math.sin(a * 13 - v * 9), r = (0.13 + 0.06 * Math.sin(v * 2.6) - 0.05 * v * v) * f; return [Math.sin(a) * r * 1.2 + v * v * 0.03, v * (0.31 + 0.022 * Math.sin(a * 5)), Math.cos(a) * r * (0.82 - v * 0.42)]; };
    sheet(b, 72, 16, bag, (u, v) => { const n = 0.72 + 0.35 * (0.5 + 0.5 * Math.sin(u * TAU * 7 + v * 4)); return v > 0.34 && v < 0.62 && (u < 0.10 || u > 0.90) ? mul([0.62, 0.08, 0.06], n) : mul(c, n); }, M, [0, 0.15, 0]);
    b.addBox(0.02, 0.27, 0, 0.2, 0.004, 0.06, mul(c, 0.25), M);
    for (const s of [-1, 1]) b.addRibbon([[-0.075, 0.27, s * 0.045], [-0.07, 0.36, s * 0.05], [-0.01, 0.41, s * 0.075], [0.07, 0.38, s * 0.07], [0.10, 0.27, s * 0.045]], [0.05, 0.035, 0.03, 0.035, 0.05], c, { side: [0.5, 0.6, 0.6], flex: 0.008, rough: 0.4 });
  },
  ban: (b) => { b.addLathe(0, 0, [[0.20, 0, C.rubber], [0.36, 0.0, C.rubber], [0.40, 0.05, mul(C.rubber, 1.5)], [0.40, 0.17, mul(C.rubber, 1.5)], [0.36, 0.22, C.rubber], [0.22, 0.22, C.rubber], [0.20, 0.18, mul(C.rubber, 0.6)], [0.28, 0.11, mul(C.rubber, 0.4)], [0.20, 0.03, mul(C.rubber, 0.6)]], 36, [0.95, 0, 0]); for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU; b.at([Math.cos(a) * 0.4, 0.11, Math.sin(a) * 0.4], { ry: -a }, () => b.addBox(0, 0, 0, 0.02, 0.11, 0.045, mul(C.rubber, 1.2), [0.95, 0, 0])); } },
};

/** River tile, period P along z, so it can slide toward the camera forever. Width w. */
export const sungai = (P, z0, z1, w, amp = 0.035) => (b) => {
  const k = TAU / P, H = (x, z) => Math.sin(k * 2 * z + x * 1.3) * 0.5 + Math.sin(k * 5 * z - x * 2.1 + 2) * 0.3 + Math.sin(k * 11 * z + x * 3.7) * 0.2;
  sheet(b, 40, 420, (u, v) => { const x = (u - 0.5) * w, z = z0 + (z1 - z0) * v; return [x, amp * H(x, z), z]; }, (u, v) => { const x = (u - 0.5) * w, z = z0 + (z1 - z0) * v, h = H(x, z), f = sm(0.80, 1.0, 0.5 + 0.5 * Math.sin(k * 3 * z + Math.sin(x * 2.2) * 1.6 + x)); return mix(mix([0.018, 0.075, 0.06], [0.05, 0.17, 0.13], clamp(h * 0.5 + 0.5)), [0.36, 0.52, 0.50], f * 0.30); }, [0.10, 0.25, 0], [0, -99, 0]);
};
