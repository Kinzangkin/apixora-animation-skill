// City kit: towers, cars, a bus, billboards, traffic light, a monument with a golden flame, a fire barrel and snow pieces.
// Every builder models around the origin on y = 0. Cars face +x. Towers face +z and also have windows on both sides.
import { C, METAL, PAINT, disc, mix, mul, rnd, strut } from './parts.js';

const BETON = [0.9, 0, 0, 'beton'], KACA = [0.14, 0.25, 0], CAT = [0.24, 0.12, 0], KARET = [0.9, 0, 0];
const HANGAT = [[1.0, 0.72, 0.36], [1.0, 0.82, 0.52], [0.72, 0.86, 1.0], [1.0, 0.62, 0.28]];
export const SALJU = [0.70, 0.77, 0.87];

/** One pane: lit at random, otherwise dark sky-coloured glass. */
function kaca(b, p, n, col, i, seed, lit) {
  const on = rnd(i, seed + 3) < lit, c = on ? mul(HANGAT[Math.floor(rnd(i, seed + 5) * 4)], 0.75 + rnd(i, seed + 6) * 0.35) : mul(col, 0.7 + rnd(i, seed + 4) * 0.7);
  b.addQuad(...p, n, c, on ? [0.2, 0, 0.42 + rnd(i, seed + 7) * 0.4] : KACA);
}

/**
 * High-rise with real facade depth. style 'kaca' = curtain wall with fins, 'beton' = framed windows with ledges, 'pita' = ribbon windows with balconies.
 * step = [fraction of height, fraction of width] for a setback on top.
 */
export function menara(b, { w = 5, d = 5, h = 18, style = 'kaca', col = [0.5, 0.52, 0.56], glass = [0.07, 0.15, 0.24], trim = [0.3, 0.32, 0.36], lit = 0.4, seed = 1, floor = 1.25, toko = [0.7, 0.2, 0.1], step = null, mahkota = 'antena' } = {}) {
  const body = (bw, bd, y0, y1, s) => {
    b.addBox(0, (y0 + y1) / 2, 0, bw - 0.24, y1 - y0, bd - 0.24, mul(col, 0.55), BETON);
    const n = Math.round((y1 - y0) / floor), fh = (y1 - y0) / n;
    const faces = [[bw, 0, bd / 2], [bd, Math.PI / 2, bw / 2], [bd, -Math.PI / 2, bw / 2]];
    faces.forEach(([len, ry, dist], f) => b.at([0, 0, 0], { ry }, () => {
      const cols = Math.max(2, Math.round(len / (style === 'pita' ? 1.7 : style === 'kaca' ? 0.95 : 1.15))), cw = len / cols;
      for (let k = 0; k < n; k++) {
        const y = y0 + k * fh, sill = style === 'kaca' ? 0.10 : style === 'pita' ? 0.42 : 0.34, top = style === 'kaca' ? 0.04 : 0.18, gap = style === 'beton' ? 0.17 : style === 'pita' ? 0.05 : 0.02;
        for (let i = 0; i < cols; i++) {
          const x0 = -len / 2 + i * cw + gap, x1 = x0 + cw - gap * 2, z = dist - 0.11;
          kaca(b, [[x0, y + sill, z], [x1, y + sill, z], [x1, y + fh - top, z], [x0, y + fh - top, z]], [0, 0, 1], glass, k * 31 + i * 7 + f * 400, seed + s, lit);
        }
        // the wall between windows stands in front of the glass, so every pane sits in a real reveal
        const tone = mul(col, 0.92 + rnd(k, seed) * 0.12);
        b.addBevelBox(0, y + sill / 2, dist - 0.05, len, sill, 0.16, style === 'kaca' ? trim : tone, style === 'kaca' ? METAL : BETON, 0.02);
        if (style !== 'kaca') b.addBox(0, y + fh - top / 2, dist - 0.07, len, top, 0.12, tone, BETON);
        if (style === 'pita' && k % 2 === seed % 2) { b.addBevelBox(0, y + 0.05, dist + 0.24, len * 0.86, 0.1, 0.5, mul(col, 1.1), BETON, 0.02); b.addBox(0, y + 0.34, dist + 0.46, len * 0.84, 0.44, 0.03, mul(glass, 1.6), KACA); }
      }
      if (style !== 'pita') for (let i = 0; i <= cols; i++) b.addBevelBox(-len / 2 + i * cw, (y0 + y1) / 2, dist - (style === 'kaca' ? 0.02 : 0.05), style === 'kaca' ? 0.07 : 0.3, y1 - y0, style === 'kaca' ? 0.22 : 0.18, style === 'kaca' ? trim : col, style === 'kaca' ? METAL : BETON, 0.015);
      for (const s2 of [-1, 1]) b.addBevelBox(s2 * (len / 2 - 0.12), (y0 + y1) / 2, dist - 0.08, 0.3, y1 - y0, 0.3, mul(col, 1.04), BETON, 0.03);
    }));
    b.addBevelBox(0, y1 + 0.14, 0, bw + 0.22, 0.32, bd + 0.22, mul(col, 1.08), BETON, 0.05);
    b.addBox(0, y1 + 0.32, 0, bw - 0.3, 0.05, bd - 0.3, mul(col, 0.4), BETON);
  };
  // podium: shop fronts, awning, light strip
  const P = 2.5;
  b.addBox(0, P / 2, 0, w + 0.1, P, d + 0.1, mul(col, 0.7), BETON);
  for (const [len, ry, dist] of [[w, 0, d / 2], [d, Math.PI / 2, w / 2], [d, -Math.PI / 2, w / 2]]) b.at([0, 0, 0], { ry }, () => {
    const n = Math.max(2, Math.round(len / 1.7)), cw = len / n;
    for (let i = 0; i < n; i++) {
      const x = -len / 2 + (i + 0.5) * cw, warm = mul(HANGAT[(i + seed) % 4], 0.9);
      b.addBevelBox(x, 1.12, dist + 0.07, cw - 0.22, 1.86, 0.1, C.iron, METAL, 0.02);
      b.addBox(x, 1.12, dist + 0.12, cw - 0.4, 1.66, 0.02, warm, [0.15, 0, 0.5]);
      b.addBox(x, 1.12, dist + 0.14, 0.04, 1.66, 0.02, C.iron, METAL); b.addBox(x, 0.5, dist + 0.135, cw - 0.5, 0.4, 0.02, mul(toko, 0.5), PAINT); // a door line and goods in the window
      for (let k = 0; k < 6; k++) { const aw = (cw - 0.16) / 6; b.at([x - (cw - 0.16) / 2 + (k + 0.5) * aw, 2.12, dist + 0.42], { rx: 0.42 }, () => b.addBox(0, 0, 0, aw, 0.05, 0.78, k % 2 ? [0.72, 0.70, 0.64] : toko, [0.85, 0, 0])); }
      b.addBevelBox(x, 2.44, dist + 0.13, cw * 0.62, 0.3, 0.08, mul(toko, 0.35), PAINT, 0.02); b.addBox(x, 2.44, dist + 0.18, cw * (0.3 + rnd(i, seed) * 0.2), 0.09, 0.02, warm, [0.2, 0, 1.0]);
    }
    b.addBevelBox(0, P + 0.24, dist + 0.06, len + 0.2, 0.2, 0.3, mul(col, 1.1), BETON, 0.03);
  });
  const hs = step ? P + 0.3 + (h - P) * step[0] : h;
  body(w, d, P + 0.3, hs, 0);
  let tw = w, td = d;
  if (step) { tw = w * step[1]; td = d * step[1]; b.at([0, 0, 0], {}, () => body(tw, td, hs + 0.3, h, 11)); }
  // roof: plant room, air units, mast or sign
  b.addBevelBox(-tw * 0.12, h + 0.85, -td * 0.1, tw * 0.45, 1.1, td * 0.45, mul(col, 0.8), BETON, 0.05);
  for (let i = 0; i < 3; i++) { const x = tw * (0.12 + i * 0.12), z = td * 0.28; b.addBevelBox(x, h + 0.6, z, 0.42, 0.5, 0.5, C.steel, METAL, 0.03); b.addCylinder(x, h + 0.87, z, 0.15, 0.05, 'y', C.iron, METAL, 12); }
  if (mahkota === 'antena') {
    b.addLathe(-tw * 0.12, -td * 0.1, [[0.14, h + 1.4, C.steel], [0.09, h + 2.8, C.steel], [0.05, h + 4.2, [0.6, 0.12, 0.08]], [0.02, h + 5.2, C.white]], 10, METAL);
    for (let i = 0; i < 3; i++) strut(b, [-tw * 0.12 - 0.35, h + 2.1 + i * 0.6, -td * 0.1], [-tw * 0.12 + 0.35, h + 2.1 + i * 0.6, -td * 0.1], 0.02, C.steel);
    b.addSphere(-tw * 0.12, h + 5.25, -td * 0.1, 0.08, 0.08, 0.08, [1, 0.12, 0.06], [0.2, 0, 2.0], 10, 8);
  } else if (mahkota === 'garis') for (const y of [0.45, 0.62]) b.addBox(0, h + y, td / 2 + 0.05, tw * 0.94, 0.06, 0.04, [0.35, 0.85, 1], [0.2, 0, 1.3]);
  else b.addLathe(tw * 0.1, -td * 0.05, [[0.55, h + 0.4, C.steel], [0.6, h + 0.5, C.steel], [0.6, h + 1.6, C.steel], [0.45, h + 1.85, C.white], [0, h + 1.95, C.white]], 20, METAL);
}

// --- vehicles ---------------------------------------------------------------------------------------------------------------
const pw = (v, e) => Math.sign(v) * Math.abs(v) ** e;
/** Skin through cross sections along x: [x, yBottom, yTop, halfWidth, taper]. Rounded boxes with a real curve, not cubes. */
function kulit(b, secs, col, mat, sq = 0.32, n = 24) {
  const ring = ([x, y0, y1, hw, tp = 0]) => Array.from({ length: n }, (_, i) => { const a = ((i + 0.5) / n) * Math.PI * 2, s = pw(Math.sin(a), sq), c = pw(Math.cos(a), sq); return [x, (y0 + y1) / 2 + ((y1 - y0) / 2) * s, hw * c * (1 - (tp * (s + 1)) / 2)]; });
  const R = secs.map(ring);
  const nrm = (p, q, r, cen) => { const u = q.map((v, i) => v - p[i]), w = r.map((v, i) => v - p[i]); let m = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = Math.hypot(...m) || 1; m = m.map((v) => v / l); return m[0] * (p[0] - cen[0]) + m[1] * (p[1] - cen[1]) + m[2] * (p[2] - cen[2]) < 0 ? m.map((v) => -v) : m; };
  for (let k = 0; k < R.length - 1; k++) {
    const cen = [(secs[k][0] + secs[k + 1][0]) / 2, (secs[k][1] + secs[k][2]) / 2, 0];
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, q = [R[k][i], R[k + 1][i], R[k + 1][j], R[k][j]]; b.addQuad(...q, nrm(q[0], q[2], q[3], cen), col, mat); }
  }
  for (const [r, s, d] of [[R[0], secs[0], -1], [R.at(-1), secs.at(-1), 1]]) { const c = [s[0] + d * 0.02, (s[1] + s[2]) / 2, 0]; for (let i = 0; i < n; i++) b.addTri(r[i], r[(i + 1) % n], c, col, mat, [c[0] - d, c[1], 0]); }
}

function roda(b, x, z, r, side) {
  disc2(b, x, r + 0.02, z - side * 0.015, r * 1.2, [0.012, 0.012, 0.015], KARET, side); // dark wheel arch
  b.at([x, r, z], { rx: (side * Math.PI) / 2 }, () => {
    b.addLathe(0, 0, [[r * 0.62, -0.16, C.rubber], [r * 0.95, -0.16, C.rubber], [r, -0.11, C.rubber], [r, 0.03, mul(C.rubber, 1.4)], [r * 0.93, 0.075, C.rubber], [r * 0.66, 0.08, C.rubber], [r * 0.64, 0.05, C.steel], [r * 0.56, 0.02, mul(C.steel, 0.5)], [0, 0.02, mul(C.steel, 0.35)]], 28, KARET);
    for (let i = 0; i < 5; i++) b.at([0, 0, 0], { ry: (i / 5) * Math.PI * 2 }, () => b.addBevelBox(r * 0.34, 0.045, 0, r * 0.6, 0.035, r * 0.17, C.steel, [0.25, 0.7, 0], 0.01));
    b.addLathe(0, 0, [[r * 0.17, 0.05, C.steel], [r * 0.13, 0.085, C.steel], [0, 0.09, C.white]], 14, METAL);
  });
}
const disc2 = (b, x, y, z, r, col, mat, side) => b.at([x, y, z], { rx: (side * Math.PI) / 2 }, () => b.addLathe(0, 0, [[r, -0.04, col], [r, 0.012, col], [0, 0.013, col]], 26, mat));

/** Car facing +x, 3.7 m long. type 'sedan' | 'mpv' | 'taksi'. */
export function mobil(b, { col = [0.5, 0.06, 0.04], type = 'sedan' } = {}) {
  const mpv = type === 'mpv', W = 0.78, dark = [0.02, 0.022, 0.028], top = mpv ? 1.62 : 1.38;
  kulit(b, [[-1.84, 0.42, 0.74, 0.62], [-1.80, 0.30, 0.86, 0.72], [-1.6, 0.24, 0.94, W], [-0.9, 0.22, 0.95, W + 0.02], [0.5, 0.22, 0.93, W + 0.02], [1.1, 0.22, 0.88, W], [1.55, 0.25, 0.80, W - 0.02], [1.78, 0.30, 0.70, 0.70], [1.86, 0.38, 0.60, 0.58]], col, CAT);
  b.addBevelBox(0, 0.25, 0, 3.0, 0.14, 1.5, dark, KARET, 0.04);
  const g = mpv ? [[-1.72, 0.86, 1.16, 0.68, 0.1], [-1.58, 0.86, 1.54, 0.70, 0.18], [0.35, 0.86, 1.57, 0.71, 0.18], [0.62, 0.86, 1.36, 0.71, 0.16], [1.12, 0.84, 0.92, 0.68, 0.05]]
    : [[-1.42, 0.86, 0.96, 0.66, 0.05], [-0.95, 0.86, 1.30, 0.70, 0.22], [-0.6, 0.86, 1.35, 0.71, 0.24], [0.2, 0.86, 1.35, 0.71, 0.24], [0.45, 0.86, 1.24, 0.71, 0.2], [0.98, 0.84, 0.92, 0.68, 0.05]];
  kulit(b, g, [0.035, 0.06, 0.09], [0.1, 0.3, 0], 0.4);
  // roof skin and pillars in body colour
  const [r0, r1] = mpv ? [-1.6, 0.36] : [-0.92, 0.22], yR = top;
  kulit(b, [[r0 - 0.04, yR - 0.10, yR - 0.02, 0.53], [r0 + 0.1, yR - 0.09, yR + 0.015, 0.585], [r1 - 0.1, yR - 0.09, yR + 0.015, 0.585], [r1 + 0.05, yR - 0.11, yR - 0.03, 0.53]], col, CAT, 0.5);
  for (const s of [-1, 1]) {
    const z0 = s * 0.725, z1 = s * 0.575, bar = (xa, xb, r = 0.032) => b.addTube([[xa, 0.9, z0], [(xa + xb) / 2, (0.9 + yR) / 2, (z0 + z1) / 2 + s * 0.02], [xb, yR - 0.06, z1]], r, col, CAT, 8);
    bar(1.0, r1, 0.035); bar(mpv ? -1.68 : -1.4, r0, 0.045); bar(-0.32, -0.32); if (mpv) bar(-1.05, -1.05);
    for (const x of [1.0, -0.32, mpv ? -1.05 : -1.12]) b.addBox(x * 0.98 + (x > 0 ? -0.2 : 0), 0.62, s * (W + 0.022), 0.012, 0.52, 0.008, mul(col, 0.25), KARET);
    for (const x of [0.02, -0.86]) b.addBevelBox(x, 0.78, s * (W + 0.03), 0.16, 0.03, 0.03, C.steel, METAL, 0.008);
    b.addBevelBox(-0.05, 0.40, s * (W + 0.02), 1.9, 0.05, 0.03, dark, KARET, 0.01);
    b.at([0.72, 0.98, s * 0.86], {}, () => { b.addSphere(0, 0, 0, 0.07, 0.065, 0.10, col, CAT, 12, 8); b.addBox(-0.066, 0, 0, 0.01, 0.07, 0.12, [0.3, 0.4, 0.5], [0.1, 0.5, 0]); });
    for (const x of [-1.14, 1.14]) roda(b, x, s * 0.72, 0.31, s);
    // lamps
    b.at([1.72, 0.61, s * 0.52], { ry: s * -0.35 }, () => { b.addBevelBox(0.03, 0, 0, 0.12, 0.15, 0.32, dark, KARET, 0.03); b.addSphere(0.08, 0, 0.05, 0.035, 0.055, 0.075, [1, 0.94, 0.8], [0.1, 0, 1.6], 12, 8); b.addSphere(0.08, 0, -0.08, 0.03, 0.045, 0.045, [1, 0.94, 0.8], [0.1, 0, 1.2], 10, 8); });
    b.addBevelBox(-1.79, 0.74, s * 0.53, 0.08, 0.14, 0.30, [0.75, 0.03, 0.02], [0.2, 0, 0.9], 0.02);
  }
  b.addBevelBox(1.84, 0.50, 0, 0.06, 0.15, 0.66, dark, KARET, 0.02); for (let i = 0; i < 3; i++) b.addBox(1.875, 0.455 + i * 0.045, 0, 0.012, 0.014, 0.6, C.steel, METAL);
  b.addBevelBox(1.84, 0.34, 0, 0.1, 0.1, 1.24, mul(col, 0.8), CAT, 0.03); b.addBevelBox(-1.84, 0.40, 0, 0.1, 0.16, 1.3, mul(col, 0.8), CAT, 0.03);
  b.addBox(1.90, 0.35, 0, 0.012, 0.09, 0.32, [0.04, 0.04, 0.045], PAINT); b.addBox(-1.90, 0.52, 0, 0.012, 0.09, 0.32, [0.7, 0.7, 0.68], PAINT);
  for (const s of [-1, 1]) strut(b, [0.93, 0.93, s * 0.3 + 0.12], [0.72, 1.06, s * 0.3 - 0.18], 0.009, dark, KARET, 6);
  if (type === 'taksi') { b.addBevelBox(-0.3, yR + 0.09, 0, 0.18, 0.14, 0.42, [1, 0.85, 0.5], [0.3, 0, 0.9], 0.03); for (const s of [-1, 1]) b.addBox(-0.1, 0.70, s * (W + 0.028), 2.3, 0.07, 0.008, C.white, PAINT); }
}

/** City bus facing +x, 7 m. */
export function bus(b, { col = [0.05, 0.22, 0.5], trim = [0.8, 0.8, 0.8] } = {}) {
  kulit(b, [[-3.5, 0.5, 2.5, 0.92], [-3.42, 0.36, 2.62, 1.0], [3.3, 0.34, 2.62, 1.0], [3.46, 0.36, 2.55, 0.96], [3.55, 0.5, 2.3, 0.88]], col, CAT, 0.2, 28);
  b.addBevelBox(0, 2.68, 0, 5.8, 0.16, 1.5, trim, PAINT, 0.05); b.addBevelBox(-1, 2.82, 0, 1.7, 0.2, 1.2, C.steel, METAL, 0.05);
  for (const s of [-1, 1]) {
    b.addBox(0, 0.74, s * 1.008, 6.7, 0.2, 0.012, trim, PAINT);
    for (let i = 0; i < 6; i++) { const x = -2.8 + i * 1.12; b.addBevelBox(x, 1.72, s * 1.0, 1.02, 0.94, 0.04, C.iron, METAL, 0.02); b.addBox(x, 1.72, s * 1.024, 0.92, 0.84, 0.01, [1, 0.85, 0.6], [0.15, 0, 0.42]); b.addSphere(x + 0.1, 1.44, s * 1.0, 0.13, 0.17, 0.035, [0.06, 0.05, 0.06], KARET, 12, 8); }
    for (const x of [-2.1, 2.3]) roda(b, x, s * 0.95, 0.42, s);
    b.addBevelBox(3.5, 0.72, s * 0.62, 0.12, 0.2, 0.36, [1, 0.94, 0.8], [0.1, 0, 1.4], 0.03); b.addBevelBox(-3.5, 0.9, s * 0.7, 0.08, 0.34, 0.2, [0.75, 0.03, 0.02], [0.2, 0, 0.9], 0.02);
    strut(b, [3.4, 2.2, s * 0.95], [3.75, 1.95, s * 1.12], 0.025, C.iron); b.addBevelBox(3.75, 1.78, s * 1.12, 0.06, 0.34, 0.2, C.iron, METAL, 0.02);
  }
  b.at([3.545, 1.6, 0], { rz: 0.05 }, () => { b.addBevelBox(0, 0, 0, 0.05, 1.1, 1.62, C.iron, METAL, 0.02); b.addBox(0.03, 0, 0, 0.01, 1.0, 1.52, [0.05, 0.09, 0.13], [0.1, 0.3, 0]); });
  b.addBox(3.5, 2.36, 0, 0.1, 0.22, 1.1, [1, 0.6, 0.12], [0.2, 0, 0.9]);
}

// --- street furniture --------------------------------------------------------------------------------------------------------
/** Billboard on one pole; the picture is only shapes. gambar 0..2 */
export function reklame(b, { w = 3.4, h = 2.1, y = 4.2, gambar = 0 } = {}) {
  b.addLathe(0, 0, [[0.34, 0, C.stone], [0.34, 0.14, C.stone], [0.15, 0.2, C.steel], [0.12, y, C.steel]], 18, METAL);
  for (const x of [-w * 0.3, w * 0.3]) strut(b, [0, y - 0.9, 0], [x, y, 0], 0.045, C.steel);
  b.addBevelBox(0, y + h / 2, 0, w + 0.22, h + 0.22, 0.26, C.iron, METAL, 0.04);
  const z = 0.137, E = (k) => [0.3, 0, k], bg = [[0.05, 0.22, 0.42], [0.45, 0.08, 0.12], [0.06, 0.30, 0.22]][gambar];
  for (let i = 0; i < 8; i++) b.addBox(0, y + (i + 0.5) * (h / 8), z, w, h / 8, 0.01, mix(bg, [1, 0.62, 0.3], (1 - i / 8) ** 2 * 0.7), E(0.5));
  if (gambar === 0) { disc(b, w * 0.2, y + h * 0.56, z + 0.01, h * 0.24, [1, 0.86, 0.45], E(0.9)); for (let i = 0; i < 3; i++) b.addTri([-w / 2 + i * w * 0.22, y, z + 0.035], [-w / 2 + i * w * 0.22 + w * 0.5, y, z + 0.035], [-w / 2 + i * w * 0.22 + w * 0.26, y + h * (0.34 + i * 0.08), z + 0.035], [0.04, 0.12 + i * 0.05, 0.2], E(0.35)); }
  if (gambar === 1) { b.at([w * 0.12, y + h * 0.18, z - 0.02], { s: [1, 1, 0.12] }, () => b.addLathe(0, 0, [[h * 0.17, 0, C.white], [h * 0.25, h * 0.55, C.white], [h * 0.27, h * 0.57, [0.8, 0.5, 0.2]], [0, h * 0.62, [0.8, 0.5, 0.2]]], 24, E(0.45))); for (let i = 0; i < 3; i++) b.addBevelBox(-w * 0.26, y + h * (0.7 - i * 0.17), z + 0.01, w * (0.3 - i * 0.06), 0.1, 0.02, [1, 0.85, 0.6], E(0.7), 0.01); }
  if (gambar === 2) for (let i = 0; i < 5; i++) b.at([-w * 0.32 + i * w * 0.16, y + h * 0.4, z + 0.01], { rz: 0.35 }, () => b.addBevelBox(0, 0, 0, w * 0.08, h * (0.4 + rnd(i, 4) * 0.4), 0.02, HANGAT[i % 4], E(0.7), 0.01));
  for (const x of [-w * 0.3, 0, w * 0.3]) { strut(b, [x, y - 0.06, 0.1], [x, y - 0.2, 0.55], 0.02, C.iron); b.addSphere(x, y - 0.19, 0.57, 0.09, 0.05, 0.07, [1, 0.9, 0.7], [0.2, 0, 1.2], 10, 6); }
}

/** Traffic light with an arm toward +x. */
export function lampuLalin(b) {
  b.addLathe(0, 0, [[0.2, 0, C.stone], [0.2, 0.12, C.stone], [0.08, 0.2, C.iron], [0.065, 3.9, C.iron], [0, 3.95, C.iron]], 16, METAL);
  strut(b, [0, 3.7, 0], [2.3, 3.95, 0], 0.045, C.iron); strut(b, [0, 3.2, 0], [0.9, 3.78, 0], 0.025, C.iron);
  for (const [x, y] of [[2.1, 3.45], [0.02, 2.3]]) {
    b.addBevelBox(x, y, 0.08, 0.34, 0.98, 0.22, [0.03, 0.03, 0.035], METAL, 0.05);
    [[0.95, 0.06, 0.03], [0.30, 0.19, 0.03], [0.03, 0.22, 0.09]].forEach((c, i) => { disc(b, x, y + 0.3 - i * 0.3, 0.19, 0.105, c, [0.2, 0, i ? 0.2 : 1.9], 18); b.at([x, y + 0.3 - i * 0.3, 0.24], { rx: Math.PI / 2 }, () => b.addLathe(0, 0, [[0.125, -0.05, C.iron], [0.13, 0.07, C.iron], [0.115, 0.07, C.iron]], 18, METAL)); });
  }
}

/** Slim national-style monument: stepped plaza, goblet terrace, fluted obelisk, golden flame. 21 m. */
export function monumen(b) {
  const M = [0.74, 0.73, 0.70], E = [0.85, 0.48, 0.10], EM = [0.25, 0.6, 0.5], sq = (r, y, c) => [r * Math.SQRT2, y, c];
  for (let i = 0; i < 4; i++) b.addBevelBox(0, 0.15 + i * 0.3, 0, 9 - i * 1.2, 0.3, 9 - i * 1.2, mul(M, 0.8 + i * 0.06), BETON, 0.04);
  b.at([0, 1.2, 0], { ry: Math.PI / 4 }, () => {
    b.addLathe(0, 0, [sq(1.0, 0, M), sq(0.95, 0.4, M), sq(1.15, 1.0, M), sq(1.9, 1.8, M), sq(2.7, 2.3, M), sq(2.75, 2.35, mul(M, 0.8)), sq(2.75, 2.75, M), sq(2.6, 2.75, M), sq(2.55, 2.45, M), sq(0.85, 2.45, mul(M, 0.7))], 4, BETON);
    b.addLathe(0, 0, [sq(0.86, 2.4, M), sq(0.62, 5.2, M), sq(0.44, 9.5, M), sq(0.33, 14.2, M)], 4, BETON);
    b.addLathe(0, 0, [sq(0.34, 14.2, M), sq(0.75, 14.6, M), sq(0.8, 14.65, mul(M, 0.8)), sq(0.8, 15.0, M), sq(0.4, 15.0, M)], 4, BETON);
  });
  for (const a of [0, 1, 2, 3]) b.at([0, 0, 0], { ry: (a * Math.PI) / 2 }, () => { b.at([0, 8.6, 0.66], { rx: -0.036 }, () => { for (const x of [-0.13, 0.13]) b.addBox(x, 0, 0, 0.05, 10.4, 0.05, mul(M, 0.65), BETON); b.addBox(0, 0, 0.0, 0.1, 9.8, 0.03, [1, 0.8, 0.45], [0.3, 0, 0.35]); }); for (let i = 0; i < 5; i++) b.addBox(-1.8 + i * 0.9, 3.72, 2.76, 0.5, 0.16, 0.03, [1, 0.8, 0.45], [0.2, 0, 0.8]); });
  // flame: a big tongue wrapped by smaller leaning ones, each a curved teardrop
  const lidah = (x, z, H, r, lean, rot, k) => { const pts = [], R = []; for (let i = 0; i <= 10; i++) { const u = i / 10, s = Math.sin(u * 2.6) * lean; pts.push([x * (1 - u * 0.75) + Math.cos(rot) * s, 16.15 + u * H, z * (1 - u * 0.75) + Math.sin(rot) * s]); R.push(r * (Math.sin(Math.PI * Math.min(1, u * 0.86 + 0.14)) ** 0.8) * (1 - u * 0.35) + 0.012); } b.addTube(pts, R, pts.map((_, i) => mul(E, k * (0.75 + i * 0.05))), EM, 16); };
  lidah(0, 0, 3.4, 0.72, 0.25, 0.4, 1.05);
  for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283; lidah(Math.cos(a) * 0.55, Math.sin(a) * 0.55, 1.5 + rnd(i, 5) * 1.1, 0.36, 0.3, a + 1.2, 0.8 + rnd(i, 6) * 0.35); }
}

/** Oil drum used as a stove: ribs, rust, punched holes with fire behind them, sticking-out planks. */
export function tongApi(b) {
  const A = [0.16, 0.07, 0.035], B2 = [0.10, 0.045, 0.03], k = [0.75, 0.35, 0];
  b.addLathe(0, 0, [[0.27, 0, B2, k], [0.30, 0.03, A, k], [0.285, 0.06, A, k], [0.285, 0.28, B2, k], [0.31, 0.31, A, k], [0.285, 0.34, A, k], [0.285, 0.56, B2, k], [0.31, 0.59, A, k], [0.285, 0.62, A, k], [0.29, 0.84, B2, k], [0.315, 0.87, A, k], [0.285, 0.88, A, k], [0.26, 0.80, [0.5, 0.16, 0.03], [0.9, 0, 0.6]], [0, 0.74, [1, 0.42, 0.08], [0.9, 0, 1.6]]], 36);
  for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283 + (i % 2) * 0.2; b.at([Math.sin(a) * 0.288, i % 2 ? 0.17 : 0.46, Math.cos(a) * 0.288], { ry: a }, () => disc(b, 0, 0, 0, 0.02, [1, 0.40, 0.08], [0.5, 0, 1.6], 12)); }
  for (let i = 0; i < 5; i++) { const a = i * 1.35, r = 0.16; b.at([Math.cos(a) * r, 0.86, Math.sin(a) * r], { rz: -Math.cos(a) * 0.4, rx: Math.sin(a) * 0.4 }, () => b.addBevelBox(0, 0.0, 0, 0.06, 0.30, 0.035, mul(C.wood, 0.12 + rnd(i) * 0.15), [0.9, 0, 0, 'kayu'], 0.01)); }
}
/** One flame tongue, 1 m tall, drawn additively and stretched every frame. */
export function lidahApi(b, col) { b.addLathe(0, 0, [[0.02, 0, col], [0.15, 0.12, col], [0.19, 0.28, col], [0.14, 0.52, col], [0.06, 0.8, col], [0, 1, col]], 18, [1, 0, 1]); }

/** Smooth pile of snow: footprint 1 x 1, height 1, lumpy. Scale it to cap a car or bank a kerb. */
export function gundukan(b, seed = 1, kasar = 0.12) {
  const P = 3.4;
  b.at([0, 0, 0], { s: [1, 2, 1] }, () => b.addGlobe(0, 0, 0, 0.5, (lat, lon, d) => {
    if (lat < -6) return null;
    const k = (Math.abs(d[0]) ** P + Math.abs(d[1]) ** 2.4 + Math.abs(d[2]) ** P) ** (-1 / 3), n = Math.sin(d[0] * 5 + seed) * Math.cos(d[2] * 6 + seed * 2) + 0.4 * Math.sin(d[0] * 13 + seed * 3) * Math.sin(d[2] * 11 + d[1] * 5);
    return { col: mul(SALJU, 0.9 + 0.12 * Math.max(0, d[1])), h: Math.min(k, 1.45) - 1 + n * kasar };
  }, 40, 24, [0.9, 0, 0]));
}
