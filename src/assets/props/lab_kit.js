// Lab Monster kit: launch platform, scaffold towers, bridge crane and its loads, growth ray, bone hologram, countdown lamps.
import { C, METAL, mix, mul, rnd, strut } from './parts.js';
import { belang } from './bunker_kit.js';

export const TAU = Math.PI * 2, KUNING = [0.78, 0.46, 0.05], HOLO = [0.10, 0.75, 1.0], HIJAU = [0.25, 1.0, 0.35], MERAH = [1.0, 0.07, 0.03], BAJA = [0.30, 0.33, 0.37], GELAP = [0.045, 0.05, 0.06];
const CAT = [0.45, 0.15, 0, 'plester'], M = [0.36, 0.6, 0], FLAT = [0.8, 0, 0], NYALA = (k) => [0.3, 0, k];
const ring = (b, r0, r1, y, col, mat = CAT, segs = 72) => b.addLathe(0, 0, [[r1, y, col], [r0, y, col]], segs, mat);
/** Flat ring sector lying on the floor. */
function sektor(b, r0, r1, a0, a1, y, col, mat, n = 4) {
  for (let i = 0; i < n; i++) { const p = a0 + ((a1 - a0) * i) / n, q = a0 + ((a1 - a0) * (i + 1)) / n, P = (r, a) => [Math.cos(a) * r, y, Math.sin(a) * r]; b.addQuad(P(r1, p), P(r0, p), P(r0, q), P(r1, q), [0, 1, 0], col, mat); }
}

/** Round launch platform, top at y = 0.36, hazard stripes on the rim, steel plates and light strips. */
export function landasan(b, R = 5) {
  b.addLathe(0, 0, [[R + 0.34, 0.02, GELAP], [R + 0.34, 0.12, GELAP], [R + 0.12, 0.16, BAJA], [R + 0.12, 0.30, BAJA], [R + 0.05, 0.36, mul(BAJA, 1.2)], [0, 0.36, BAJA]], 96, M);
  for (let i = 0; i < 48; i++) { const a = (i / 48) * TAU; sektor(b, R - 0.55, R + 0.02, a, a + TAU / 48, 0.365, i % 2 ? KUNING : GELAP, [0.6, 0.05, 0, 'aspal'], 2); }
  for (const [r0, r1, n, off] of [[2.55, R - 0.62, 12, 0], [0.85, 2.5, 8, 0.2]]) for (let i = 0; i < n; i++) { const a = (i / n) * TAU + off; sektor(b, r0, r1, a + 0.012, a + TAU / n - 0.012, 0.366, mul([0.16, 0.18, 0.21], 0.85 + rnd(i, n) * 0.3), [0.5, 0.35, 0, 'logam'], 6); for (const q of [0.12, 0.88]) for (const r of [r0 + 0.12, r1 - 0.12]) { const t = a + (TAU / n) * q; b.addCylinder(Math.cos(t) * r, 0.37, Math.sin(t) * r, 0.045, 0.03, 'y', mul(BAJA, 1.3), M, 10); } }
  ring(b, 0, 0.8, 0.37, [0.12, 0.13, 0.15], M); ring(b, 0.62, 0.70, 0.374, KUNING, CAT);
  for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; b.at([Math.cos(a) * (R + 0.24), 0.15, Math.sin(a) * (R + 0.24)], { ry: -a }, () => b.addBevelBox(0, 0, 0, 0.10, 0.07, 0.34, [1, 0.62, 0.25], NYALA(1.5), 0.02)); }
}

/** Yellow scaffold tower, inner side towards +x at x = 0, body runs to -x. Two catwalks. */
export function menara(b, { h = 14, d = 5.2, w = 2.0, decks = [4.3, 8.6], reach = 1.0 } = {}) {
  const post = 0.11, zs = [-d / 2, 0, d / 2];
  for (const x of [0, -w]) for (const z of zs) { b.addBox(x, h / 2, z, post * 2, h, post * 2, KUNING, CAT); b.addBox(x, 0.09, z, 0.5, 0.18, 0.5, GELAP, M); }
  for (let y = 1.4; y < h; y += 1.4) { for (const x of [0, -w]) strut(b, [x, y, zs[0]], [x, y, zs[2]], 0.045, mul(KUNING, 0.8), CAT, 6); for (const z of zs) strut(b, [0, y, z], [-w, y, z], 0.045, mul(KUNING, 0.8), CAT, 6); }
  for (let i = 0; i < h / 2.8 - 1; i++) for (const k of [0, 1]) { const y = 1.4 + i * 2.8, z0 = zs[k + (i % 2 ? 1 : 0)], z1 = zs[k + (i % 2 ? 0 : 1)]; strut(b, [0, y, z0], [0, y + 2.8, z1], 0.04, mul(KUNING, 0.7), CAT, 6); strut(b, [0, y, z1 > z0 ? zs[2] : zs[0]], [-w, y + 1.4, z1 > z0 ? zs[2] : zs[0]], 0.04, mul(KUNING, 0.7), CAT, 6); }
  for (const y of decks) {
    b.addBox((reach - w) / 2, y, 0, w + reach, 0.10, d + 0.5, [0.13, 0.14, 0.16], [0.6, 0.3, 0, 'logam']);
    for (let i = 0; i < 26; i++) b.addBox((reach - w) / 2, y + 0.055, -d / 2 - 0.2 + i * ((d + 0.4) / 25), w + reach - 0.1, 0.012, 0.05, mul(BAJA, 0.9), M);
    for (let i = 0; i < 22; i++) { const z = -d / 2 - 0.25 + ((d + 0.5) * i) / 22; b.addBox(reach + 0.008, y, z + 0.12, 0.012, 0.13, (d + 0.5) / 22, i % 2 ? KUNING : GELAP, CAT); }
    for (const hh of [0.55, 1.05]) strut(b, [reach, y + hh, -d / 2 - 0.25], [reach, y + hh, d / 2 + 0.25], 0.03, mul(KUNING, 1.1), CAT, 7);
    for (let i = 0; i < 7; i++) strut(b, [reach, y, -d / 2 - 0.25 + ((d + 0.5) * i) / 6], [reach, y + 1.05, -d / 2 - 0.25 + ((d + 0.5) * i) / 6], 0.026, KUNING, CAT, 6);
    strut(b, [reach - 0.1, y - 0.05, d / 2], [0, y - 1.1, d / 2], 0.05, KUNING, CAT, 6); strut(b, [reach - 0.1, y - 0.05, -d / 2], [0, y - 1.1, -d / 2], 0.05, KUNING, CAT, 6);
    b.addBevelBox(-w * 0.55, y + 0.55, -d * 0.28, 0.7, 1.0, 0.5, [0.14, 0.24, 0.27], CAT, 0.04); b.addBox(-w * 0.55 + 0.36, y + 0.75, -d * 0.28, 0.01, 0.34, 0.36, HOLO, NYALA(1.1));
  }
  // ladder
  for (const z of [d / 2 + 0.16]) { for (const x of [-0.5, -0.95]) strut(b, [x, 0, z], [x, h - 1, z], 0.028, BAJA, M, 6); for (let y = 0.3; y < h - 1; y += 0.32) strut(b, [-0.5, y, z], [-0.95, y, z], 0.018, BAJA, M, 5); }
}

/** Ten countdown lamps in a housing; a world draws the lit bulbs. */
export const LAMPU_HITUNG = 10, tinggiLampu = (i) => 2.3 + i * 0.62;
export function rumahLampu(b) { b.addBevelBox(0, 5.1, 0, 0.46, 6.6, 0.24, GELAP, M, 0.05); for (let i = 0; i < 10; i++) b.at([0, tinggiLampu(i), 0.12], { rx: Math.PI / 2 }, () => b.addLathe(0, 0, [[0.20, -0.02, BAJA], [0.21, 0.05, BAJA], [0.17, 0.06, BAJA], [0.165, 0.0, GELAP], [0, 0.0, [0.12, 0.02, 0.015]]], 24, M)); }
export const bolamLampu = (b) => b.addSphere(0, 0, 0, 0.155, 0.155, 0.06, [1, 0.10, 0.04], NYALA(3.2), 20, 12);

export function lantai(b, F, x1 = 13, z0 = -18, z1 = 9) {
  b.addBox(0, F - 0.1, (z0 + z1) / 2, x1 * 2, 0.1, z1 - z0, GELAP, FLAT);
  for (let i = -6; i < 6; i++) for (let k = 0; k < 13; k++) { const z = z0 + 1.05 + k * 2.1, x = i * 2.1 + 1.05; b.addBevelBox(x, F - 0.05, z, 2.085, 0.1, 2.085, mul([0.135, 0.15, 0.17], 0.88 + rnd(i * 17 + k, 3) * 0.22), [0.34, 0.12, 0, 'beton'], 0.012); }
  for (const s of [-1, 1]) { b.addBox(s * 1.75, F + 0.003, 4.2, 0.10, 0.006, 9.5, mul(KUNING, 0.9), [0.6, 0, 0, 'aspal']); for (let i = 0; i < 9; i++) b.at([s * 1.75 + (i - 4) * 0.0, F + 0.003, 0], {}, () => {}); }
  for (let i = 0; i < 14; i++) b.at([-1.62 + i * 0.25, F + 0.004, -0.15], { ry: 0.55 }, () => b.addBox(0, 0, 0, 0.12, 0.006, 0.5, i % 2 ? GELAP : KUNING, [0.6, 0, 0, 'aspal']));
  // cables running to the platform
  for (const [x, c, s] of [[-3.1, [0.02, 0.02, 0.025], 1], [-2.85, [0.40, 0.05, 0.03], 2], [3.0, [0.02, 0.02, 0.025], 3], [2.6, [0.03, 0.10, 0.30], 4]]) b.addTube(Array.from({ length: 14 }, (_, i) => [x + Math.sin(i * 0.9 + s) * 0.16, F + 0.05, 5.2 - i * 0.46]), 0.055, c, [0.7, 0, 0], 9);
}

/** Hangar shell: ribbed back wall with the big screen frame, side walls, arched trusses. */
export function hanggar(b, F, { X = 12, Z = -17, H = 18 } = {}) {
  const wall = [0.115, 0.15, 0.18];
  b.addBox(0, H / 2, Z - 0.2, X * 2, H, 0.4, wall, [0.8, 0.05, 0, 'beton']);
  for (let i = -7; i <= 7; i++) { b.addBevelBox(i * 1.65, H / 2, Z + 0.12, 0.34, H, 0.34, mul(wall, 0.8), CAT, 0.05); }
  for (const y of [0.5, 4.4, 14.4]) b.addBevelBox(0, y, Z + 0.22, X * 2, 0.5, 0.5, mul(wall, 0.65), M, 0.06);
  for (const s of [-1, 1]) {
    b.addBox(s * (X + 0.2), H / 2, -4, 0.4, H, 27, wall, [0.8, 0.05, 0, 'beton']);
    for (let k = 0; k < 6; k++) { const z = -15 + k * 4.2; b.addBevelBox(s * (X - 0.3), H / 2, z, 0.6, H, 0.7, mul(wall, 0.7), M, 0.08); for (const y of [3, 7, 11]) b.addBevelBox(s * (X - 0.68), y, z, 0.12, 1.1, 0.24, [1, 0.72, 0.40], NYALA(1.7), 0.03); }
  }
  for (let k = 0; k < 6; k++) { const z = -15 + k * 4.2; b.addBox(0, H - 0.2, z, X * 2, 0.35, 0.4, GELAP, M); b.addBox(0, H - 1.6, z, X * 2, 0.18, 0.3, GELAP, M); for (let i = -11; i < 11; i++) strut(b, [i * 1.09, H - (i % 2 ? 0.3 : 1.6), z], [(i + 1) * 1.09, H - (i % 2 ? 1.6 : 0.3), z], 0.07, GELAP, M, 6); }
  b.addBox(0, H + 0.2, -4, X * 2, 0.3, 27, [0.05, 0.055, 0.065], FLAT);
  // screen frame, y 5..14
  b.addBevelBox(0, 9.4, Z + 0.5, 15.0, 9.4, 0.3, GELAP, M, 0.12);
  for (const x of [-7.3, 7.3]) b.addBevelBox(x, 9.4, Z + 0.7, 0.35, 9.6, 0.3, BAJA, M, 0.06);
  b.at([0, 0, Z + 0.5], {}, () => belang(b, -7.6, 4.62, 7.6, 4.95, 0.3, { s: 0.24, seed: 4 }));
}

/** Contents of the wall screen (emissive): grid, body outline, side read-outs. */
export function layar(b) {
  const A = mul(HOLO, 0.35), bar = (x, y, w, h, c, k) => b.addBox(x, y, 0, w, h, 0.01, c, NYALA(k));
  b.addBox(0, 0, -0.03, 14.2, 8.7, 0.02, [0.004, 0.018, 0.034], NYALA(0.6));
  for (let i = -8; i <= 8; i++) bar(i * 0.85, 0, 0.02, 8.6, [0.010, 0.075, 0.12], 0.5); for (let i = -5; i <= 5; i++) bar(0, i * 0.85, 14.1, 0.02, [0.010, 0.075, 0.12], 0.5);
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const w = 0.5 + rnd(i, s + 2) * 1.2; bar(s * 6.6 - s * w / 2, 3.4 - i * 0.42, w, 0.14, i % 3 ? A : [0.9, 0.42, 0.08], 1.0); }
  for (const [x, y, r] of [[-5.3, -2.3, 1.15], [5.3, -2.3, 1.15]]) b.at([x, y, 0], { rx: Math.PI / 2 }, () => { for (const [q, k] of [[1, 0.6], [0.72, 0.4], [0.4, 0.4]]) b.addLathe(0, 0, [[r * q, 0.01, HOLO], [r * q - 0.05, 0.01, HOLO]], 48, NYALA(k)); });
}

/** Overhead bridge crane. Bridge spans x at y = 0; the trolley and hook hang below. */
export function jembatan(b, w = 12) { for (const z of [-0.55, 0.55]) { b.addBevelBox(0, 0, z, w, 0.7, 0.28, KUNING, CAT, 0.04); for (let i = 0; i < 16; i++) b.addBox(-w / 2 + (i + 0.5) * (w / 16), 0, z + Math.sign(z) * 0.15, 0.06, 0.62, 0.03, mul(KUNING, 0.7), CAT); } for (const s of [-1, 1]) b.addBevelBox(s * w / 2, -0.1, 0, 0.7, 0.8, 2.0, GELAP, M, 0.06); }
export const rel = (b) => { b.addBox(0, 0, 0, 0.35, 0.5, 26, GELAP, M); for (let i = 0; i < 7; i++) b.addBox(0, -0.4, -12 + i * 4, 0.6, 0.4, 0.5, mul(KUNING, 0.8), CAT); };
export function troli(b) { b.addBevelBox(0, -0.05, 0, 1.3, 0.5, 1.5, [0.55, 0.12, 0.05], CAT, 0.06); b.addCylinder(0, -0.2, 0, 0.3, 1.1, 'x', BAJA, M, 24); for (const x of [-0.5, 0.5]) b.addBox(x, -0.35, 0, 0.12, 0.5, 0.9, GELAP, M); }
export const kabel = (b) => { for (const [x, z] of [[-0.12, -0.12], [0.12, -0.12], [-0.12, 0.12], [0.12, 0.12]]) b.addCylinder(x, -0.5, z, 0.022, 1, 'y', [0.03, 0.03, 0.035], M, 6); };
export function kait(b) {
  b.addBevelBox(0, 0.32, 0, 0.62, 0.62, 0.5, KUNING, CAT, 0.08); for (const x of [-0.2, 0.2]) b.addCylinder(x, 0.42, 0, 0.24, 0.09, 'x', BAJA, M, 20);
  for (let i = 0; i < 5; i++) b.at([-0.24 + i * 0.12, 0.30, 0.252], { rz: 0.5 }, () => b.addBox(0, 0, 0, 0.055, 0.34, 0.008, GELAP, CAT));
  b.addTube([[0, 0.05, 0], [0, -0.14, 0], [0.16, -0.28, 0], [0.14, -0.48, 0], [-0.04, -0.54, 0], [-0.19, -0.44, 0], [-0.21, -0.32, 0]], [0.07, 0.07, 0.085, 0.09, 0.08, 0.06, 0.02], BAJA, M, 12);
}
const sling = (b, pts) => { for (const p of pts) strut(b, [0, -0.45, 0], p, 0.022, [0.03, 0.03, 0.035], M, 6); };
/** Crane loads; origin = the hook. 1 steel leg plate, 2 dorsal fins, 3 reactor core. */
export const MUATAN = {
  plat(b) {
    sling(b, [[-0.75, -1.35, 0], [0.75, -1.35, 0]]);
    b.at([0, -2.3, 0], {}, () => { const n = 9, R = 1.5, L = []; for (let i = 0; i <= n; i++) { const a = -0.62 + (1.24 * i) / n; L.push([Math.sin(a) * R, Math.cos(a) * R - R + 0.2]); }
      for (let i = 0; i < n; i++) { const [x0, z0] = L[i], [x1, z1] = L[i + 1], nx = z0 - z1, nz = x1 - x0, l = Math.hypot(nx, nz), N = [nx / l, 0, nz / l]; for (const [o, s] of [[0.06, 1], [-0.06, -1]]) b.addQuad(...(s > 0 ? [[x0, -1, z0 + o], [x1, -1, z1 + o], [x1, 1, z1 + o], [x0, 1, z0 + o]] : [[x1, -1, z1 + o], [x0, -1, z0 + o], [x0, 1, z0 + o], [x1, 1, z1 + o]]), N.map((v) => v * s), [0.42, 0.46, 0.50], [0.28, 0.8, 0]); for (const y of [-1, 1]) b.addQuad([x0, y, z0 + 0.06], [x1, y, z1 + 0.06], [x1, y, z1 - 0.06], [x0, y, z0 - 0.06], [0, y, 0], BAJA, M); }
      for (let i = 0; i <= n; i += 1) for (const y of [-0.85, 0.85]) b.addSphere(L[i][0] * 0.94, y, L[i][1] + 0.07, 0.055, 0.055, 0.04, mul(BAJA, 0.7), M, 10, 6); });
  },
  sirip(b) {
    b.addBox(0, -0.62, 0, 0.18, 0.16, 4.4, KUNING, CAT); sling(b, [[0, -0.6, -1.4], [0, -0.6, 1.4]]);
    [[1.7, 0.85], [0.6, 1.25], [-0.65, 1.1], [-1.75, 0.75]].forEach(([z, s], i) => { strut(b, [0, -0.7, z], [0, -1.0, z], 0.03, GELAP, M, 6);
      const tip = [0, -0.95, z - 0.25 * s], pts = [[-0.95, -2.3], [-0.72, -1.55], [-0.45, -1.75], [-0.25, -0.2], [0.1, -0.95], [0.3, -0.75], [0.62, -1.7], [0.95, -2.3]].map(([a, y]) => [0, tip[1] + (y + 0.2) * s * 0.85, tip[2] - a * s]), c = [0, tip[1] - 1.35 * s, tip[2]];
      for (let k = 0; k < pts.length; k++) for (const x of [-1, 1]) { const p = pts[k], q = pts[(k + 1) % pts.length], m = [x * 0.13 * s, c[1], c[2]]; b.addTri(p, q, m, mix([0.10, 0.36, 0.30], [0.62, 0.58, 0.36], k === 3 || k === 2 ? 0.7 : 0.25), [0.4, 0.2, 0], [-x * 2, c[1], c[2]]); } });
  },
  reaktor(b) {
    sling(b, [[-0.45, -1.0, 0], [0.45, -1.0, 0]]);
    b.at([0, -2.05, 0], {}, () => {
      for (const s of [-1, 1]) b.addLathe(0, 0, (s > 0 ? [[0.62, 0.62, KUNING], [0.72, 0.68, KUNING], [0.72, 0.88, KUNING], [0.55, 1.02, BAJA], [0, 1.06, BAJA]] : [[0, -1.06, BAJA], [0.55, -1.02, BAJA], [0.72, -0.88, KUNING], [0.72, -0.68, KUNING], [0.62, -0.62, KUNING]]), 40, M);
      b.addLathe(0, 0, [[0.50, -0.65, [0.05, 0.35, 0.55]], [0.52, -0.3, HOLO], [0.52, 0.3, HOLO], [0.50, 0.65, [0.05, 0.35, 0.55]]], 40, NYALA(2.6));
      for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; strut(b, [Math.cos(a) * 0.63, -0.7, Math.sin(a) * 0.63], [Math.cos(a) * 0.63, 0.7, Math.sin(a) * 0.63], 0.05, BAJA, M, 8); }
      for (const y of [-0.25, 0.25]) b.addLathe(0, 0, [[0.60, y - 0.04, BAJA], [0.67, y, BAJA], [0.60, y + 0.04, BAJA]], 40, M);
      for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + Math.PI / 2; b.at([0, 0.78, 0.725], {}, () => { const P = (r, q) => [Math.cos(q) * r, Math.sin(q) * r, 0]; b.addTri(P(0.09, a - 0.5), P(0.09, a + 0.5), [0, 0, 0.001], GELAP, FLAT, [0, 0, -9]); }); }
    });
  },
};

/** Growth ray: dish, coils and nozzle; muzzle at the origin, points down. */
export function penyinar(b) {
  b.addLathe(0, 0, [[0.10, 0.0, HIJAU, NYALA(2.4)], [0.16, 0.02, BAJA], [0.24, 0.35, BAJA], [0.17, 0.42, BAJA], [0.17, 0.5, BAJA]], 32, M);
  for (let i = 0; i < 4; i++) b.addLathe(0, 0, [[0.20, 0.5 + i * 0.15, KUNING], [0.31, 0.55 + i * 0.15, KUNING], [0.31, 0.59 + i * 0.15, KUNING], [0.20, 0.64 + i * 0.15, KUNING]], 32, CAT);
  b.addLathe(0, 0, [[0.18, 1.1, BAJA], [0.52, 1.2, [0.70, 0.72, 0.74]], [0.58, 1.7, [0.70, 0.72, 0.74]], [0.35, 1.95, [0.62, 0.64, 0.66]], [0.16, 2.0, BAJA], [0.16, 12, BAJA]], 36, CAT);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; b.addSphere(Math.cos(a) * 0.55, 1.45, Math.sin(a) * 0.55, 0.06, 0.06, 0.06, HIJAU, NYALA(2.0), 12, 8); b.addTube([[Math.cos(a) * 0.5, 1.75, Math.sin(a) * 0.5], [Math.cos(a) * 0.8, 1.2, Math.sin(a) * 0.8], [Math.cos(a) * 0.3, 0.62, Math.sin(a) * 0.3]], 0.028, i % 2 ? [0.40, 0.04, 0.03] : [0.03, 0.03, 0.04], [0.6, 0, 0], 7); }
}

/** Steel lab table, top at y = 0.95. */
export function mejaUji(b, w = 2.0, d = 1.15) {
  b.addBevelBox(0, 0.90, 0, w, 0.10, d, [0.56, 0.59, 0.62], [0.24, 0.7, 0], 0.03); b.addBevelBox(0, 0.72, 0, w - 0.2, 0.26, d - 0.2, [0.13, 0.24, 0.27], CAT, 0.03);
  for (const x of [-1, 1]) { b.addBevelBox(x * (w / 2 - 0.25), 0.32, 0, 0.18, 0.64, d - 0.3, BAJA, M, 0.03); b.addBevelBox(x * (w / 2 - 0.25), 0.04, 0, 0.34, 0.08, d - 0.1, GELAP, M, 0.02); for (const z of [-1, 1]) b.addSphere(x * (w / 2 - 0.1), 0.965, z * (d / 2 - 0.1), 0.035, 0.03, 0.035, HIJAU, NYALA(1.8), 12, 8); }
  for (let i = 0; i < 6; i++) b.addSphere(-0.5 + i * 0.2, 0.72, d / 2 - 0.09, 0.03, 0.03, 0.02, [HIJAU, KUNING, MERAH][i % 3], NYALA(1.2), 10, 6);
}

/** Welding robot arm between three points. */
export const sendi = (b) => { b.addSphere(0, 0, 0, 0.26, 0.26, 0.26, GELAP, M, 18, 12); b.addCylinder(0, 0, 0, 0.16, 0.62, 'x', BAJA, M, 18); };
export const lenganAlas = (b) => { b.addLathe(0, 0, [[0.62, 0, GELAP], [0.62, 0.12, GELAP], [0.42, 0.22, KUNING], [0.32, 0.6, KUNING], [0, 0.62, KUNING]], 28, CAT); };
export const batang = (b) => { b.addBevelBox(0, 0, 0.5, 0.34, 0.34, 1, [0.80, 0.42, 0.06], CAT, 0.06); };
export const obor = (b) => { b.addLathe(0, 0, [[0.05, -0.5, BAJA], [0.09, -0.3, BAJA], [0.13, 0, GELAP]], 16, M); };

/** Control desk with angled glowing panel. */
export function konsol(b, w = 1.9) {
  b.addBevelBox(0, 0.42, 0, w, 0.84, 0.62, [0.15, 0.22, 0.25], CAT, 0.05); b.at([0, 0.92, 0.02], { rx: 0.5 }, () => { b.addBevelBox(0, 0, 0, w + 0.06, 0.08, 0.72, GELAP, M, 0.02); for (let i = 0; i < 14; i++) b.addBox(-w / 2 + 0.16 + (i % 7) * (w - 0.3) / 6, 0.05, i < 7 ? -0.12 : 0.14, 0.13, 0.03, 0.12, [HOLO, HIJAU, KUNING, MERAH][Math.floor(rnd(i, 5) * 4)], NYALA(0.4 + rnd(i, 6) * 1.1)); });
  for (const s of [-1, 1]) b.at([s * w * 0.24, 1.42, -0.2], { rx: -0.08 }, () => { b.addBevelBox(0, 0, 0, w * 0.44, 0.5, 0.06, GELAP, M, 0.02); b.addBox(0, 0, 0.034, w * 0.40, 0.44, 0.006, [0.012, 0.07, 0.11], NYALA(1)); for (let i = 0; i < 8; i++) b.addBox(-w * 0.16 + i * w * 0.045, -0.16 + rnd(i, s + 8) * 0.12, 0.04, 0.05, 0.06 + rnd(i, s + 3) * 0.24, 0.004, s > 0 ? HOLO : HIJAU, NYALA(1.1)); strut(b, [0, -0.25, -0.02], [0, -0.5, 0], 0.03, BAJA, M); });
}

/** Little worker for the catwalks (scale only, never a speaking character). */
export function pekerja(b, seed = 0) {
  const shirt = [[0.80, 0.30, 0.05], [0.72, 0.74, 0.76], [0.10, 0.28, 0.42]][seed % 3];
  for (const s of [-1, 1]) { b.addTube([[s * 0.10, 0, 0], [s * 0.11, 0.42, 0.01], [s * 0.09, 0.82, 0]], 0.085, [0.05, 0.07, 0.12], FLAT, 9); b.addSphere(s * 0.10, 0.05, 0.05, 0.09, 0.06, 0.14, GELAP, FLAT, 10, 6); b.addTube(seed % 2 ? [[s * 0.22, 1.36, 0], [s * 0.36, 1.12, 0.08], [s * 0.26, 0.98, 0.30]] : [[s * 0.22, 1.36, 0], [s * 0.33, 1.1, 0], [s * 0.30, 0.84, 0.05]], 0.065, shirt, FLAT, 9); }
  b.addLathe(0, 0, [[0.17, 0.78, shirt], [0.24, 1.0, shirt], [0.27, 1.32, shirt], [0.12, 1.46, shirt], [0.07, 1.5, [0.62, 0.38, 0.24]]], 18, FLAT);
  b.addLathe(0, 0, [[0.245, 1.05, [0.85, 0.80, 0.2]], [0.265, 1.08, [0.85, 0.80, 0.2]], [0.265, 1.14, [0.85, 0.80, 0.2]], [0.25, 1.17, [0.85, 0.80, 0.2]]], 18, FLAT);
  b.addSphere(0, 1.64, 0, 0.17, 0.18, 0.17, [0.66, 0.42, 0.28], FLAT, 16, 12); b.addLathe(0, 0, [[0.24, 1.68, KUNING], [0.20, 1.71, KUNING], [0.19, 1.80, KUNING], [0.11, 1.89, KUNING], [0, 1.91, KUNING]], 20, CAT);
}

/** Holographic bone: two-knob femur along y, centred, length 2. */
export function tulang(b, col = HOLO, k = 1) {
  const m = [0.3, 0, k]; b.addLathe(0, 0, [[0.20, -0.86, col], [0.13, -0.6, col], [0.105, -0.1, col], [0.115, 0.25, col], [0.15, 0.62, col], [0.22, 0.88, col]], 28, m);
  for (const s of [-1, 1]) { b.addSphere(s * 0.13, -0.92, 0, 0.16, 0.14, 0.15, col, m, 18, 12); b.addSphere(s * 0.14, 0.94, 0, 0.17, 0.15, 0.16, col, m, 18, 12); }
}
export const retak = (b) => { const P = [[-0.12, 0.10], [-0.04, 0.02], [-0.02, 0.12], [0.05, -0.02], [0.07, 0.08], [0.13, -0.04]]; for (let i = 0; i < 5; i++) for (const z of [0.115, 0.05]) strut(b, [P[i][0], P[i][1], z], [P[i + 1][0], P[i + 1][1], z], 0.022, MERAH, NYALA(3), 6); };
/** Weight block for the bone comparison. */
export const beban = (b) => { b.addBevelBox(0, 0.5, 0, 1, 1, 0.7, [0.60, 0.17, 0.02], NYALA(0.32), 0.06); for (const [x, y, w, h] of [[0, 0.93, 0.86, 0.03], [0, 0.07, 0.86, 0.03], [-0.43, 0.5, 0.03, 0.86], [0.43, 0.5, 0.03, 0.86]]) b.addBox(x, y, 0.36, w, h, 0.01, [1, 0.50, 0.12], NYALA(1.3)); b.at([0, 1, 0], { rx: 0 }, () => b.addTube([[-0.16, 0, 0], [-0.15, 0.16, 0], [0.15, 0.16, 0], [0.16, 0, 0]], 0.035, [1, 0.5, 0.1], NYALA(0.8), 8)); };
export function alasHolo(b) { b.addLathe(0, 0, [[1.55, 0, GELAP], [1.55, 0.14, GELAP], [1.42, 0.22, BAJA], [1.30, 0.22, HOLO, NYALA(1.8)], [1.22, 0.22, HOLO, NYALA(1.8)], [1.18, 0.20, GELAP], [0, 0.20, GELAP]], 64, M); }
export const cincin = (col) => (b) => b.addLathe(0, 0, [[0.985, -0.02, col], [1, 0, col], [0.985, 0.02, col], [0.97, 0, col]], 72, [1, 0, 1]);
export const suar = (b) => { b.addLathe(0, 0, [[0.24, 0, GELAP], [0.24, 0.08, GELAP], [0.18, 0.10, MERAH, NYALA(1.2)], [0.18, 0.34, MERAH, NYALA(1.2)], [0.10, 0.42, MERAH, NYALA(1.2)], [0, 0.44, MERAH, NYALA(1.2)]], 24, M); };
export const lampuGantung = (b) => { b.addLathe(0, 0, [[0.62, 0, [1, 0.93, 0.8], NYALA(2.4)], [0.0, 0.01, [1, 0.93, 0.8], NYALA(2.4)]].reverse(), 32, M); b.addLathe(0, 0, [[0.66, -0.02, GELAP], [0.66, 0.08, GELAP], [0.30, 0.42, GELAP], [0.10, 0.5, GELAP], [0.03, 0.52, GELAP], [0.03, 3, GELAP]], 32, M); };
