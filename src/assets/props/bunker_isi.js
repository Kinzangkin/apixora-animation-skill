// Furniture and machines inside the bunker. Backs stand toward -z, fronts face +z. Lamps and screens scale with `glow`.
import { METAL, mul, mix, rnd, strut } from './parts.js';
import { STEEL, TEAL, KUNING, KARAT, GELAP, ORANYE, CAT, BAJA, KROM, KARET, pelat, bingkai, outline, loft, cap, muka, baut, keling, jarak, belang, noda, sablon, roda, pipa, lengkung, empuk, jarum, kancing, bubut, bubutZ, flensa } from './bunker_kit.js';

const KAIN = [0.96, 0, 0, 'plester'], KREM = [0.58, 0.53, 0.42], KARDUS = [0.36, 0.24, 0.13], LAYAR = [0.22, 0.95, 0.68], MERAH = [0.62, 0.035, 0.025];
const UP = { rx: -Math.PI / 2 }; // plates built in xy, laid flat
/** Cloth sheet through a grid of points P(i, j), i 0..n, j 0..m, coloured per point. */
function kain(b, n, m, P, K, up = [0, 1, 0]) {
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = P(i, j), c = P(i + 1, j), d = P(i + 1, j + 1), e = P(i, j + 1), o = a.map((v, k) => v - up[k] * 5); b.addTri(a, c, d, [K(i, j), K(i + 1, j), K(i + 1, j + 1)], KAIN, o); b.addTri(a, d, e, [K(i, j), K(i + 1, j + 1), K(i, j + 1)], KAIN, o); }
}

export function ranjangSusun(b, { col = [0.13, 0.17, 0.18], cloth = [0.16, 0.24, 0.16], tiers = 2, seed = 1 } = {}) {
  const X = 1.0, Z = 0.44, step = tiers > 2 ? 0.76 : 0.86, y0 = 0.42, H = y0 + step * (tiers - 1) + 0.6, hi = mul(col, 1.3);
  for (const x of [-X, X]) for (const z of [-Z, Z]) b.addLathe(x, z, [[0.034, 0, GELAP, KARET], [0.034, 0.03, GELAP, KARET], [0.024, 0.032, mul(col, 0.7)], [0.024, 0.2, col], [0.024, H - 0.012, hi], [0.029, H - 0.01, GELAP, KARET], [0.026, H + 0.012, GELAP, KARET], [0, H + 0.016, GELAP, KARET]], 12, CAT);
  for (let t = 0; t < tiers; t++) {
    const y = y0 + step * t, k = seed * 5 + t;
    for (const z of [-Z, Z]) { b.addBevelBox(0, y, z, 2 * X - 0.04, 0.065, 0.028, col, CAT, 0.006); for (const x of [-X + 0.05, X - 0.05]) { b.addBevelBox(x, y, z + Math.sign(z) * 0.016, 0.075, 0.1, 0.012, hi, CAT, 0.004); if (z > 0) for (const s of [-1, 1]) baut(b, x, y + s * 0.028, z + 0.022, 0.009); } }
    for (const x of [-X, X]) { b.addBevelBox(x, y, 0, 0.028, 0.055, 2 * Z - 0.04, col, CAT, 0.006); for (const dy of [0.2, 0.42]) strut(b, [x, y + dy, -Z], [x, y + dy, Z], 0.015, hi, CAT, 9); for (const z of [-0.22, 0, 0.22]) strut(b, [x, y + 0.03, z], [x, y + 0.42, z], 0.0095, col, CAT, 7); }
    for (const x of jarak(-X + 0.14, X - 0.14, 0.145)) b.addBox(x, y - 0.012, 0, 0.022, 0.006, 2 * Z - 0.03, STEEL, METAL); for (const z of [-0.3, -0.1, 0.1, 0.3]) b.addBox(0, y - 0.019, z, 2 * X - 0.05, 0.006, 0.02, STEEL, METAL); // sprung slats
    // mattress with ticking stripes and piping
    const my = y - 0.008, mh = 0.125, tick = [0.50, 0.47, 0.40];
    empuk(b, [-X + 0.04, -Z + 0.03, X - 0.04, Z - 0.03], my, mh, tick, { r: 0.05, puff: 0.22, n: 4 });
    for (let i = 0; i < 14; i++) { const x = -X + 0.12 + i * 0.045; b.addBox(x, my + mh * 0.5, Z - 0.0285, i % 3 ? 0.006 : 0.014, mh * 0.56, 0.003, mul(cloth, 1.2), KAIN); }
    // pillow with a dent, sometimes pushed askew
    const py = my + mh - 0.008; b.at([-X + 0.3 + rnd(k, 1) * 0.03, py, (rnd(k, 2) - 0.5) * 0.08], { ry: (rnd(k, 3) - 0.5) * 0.3 }, () => { empuk(b, [-0.18, -0.3, 0.18, 0.3], 0, 0.125, KREM, { r: 0.07, puff: 0.62, n: 5, steps: 8 }); for (const s of [-1, 1]) for (const e of [-1, 1]) b.addTri([s * 0.13, 0.055, e * 0.26], [s * 0.19, 0.05, e * 0.31], [s * 0.16, 0.075, e * 0.22], mul(KREM, 0.85), KAIN, [0, 0, 0]); });
    // blanket: folds over the front edge, turned back near the pillow; every tier lies differently
    const xa = -X + 0.62 + rnd(k, 4) * 0.12, xb = X - 0.07 - rnd(k, 5) * 0.1, n = 20, m = 13, hang = 0.17 + rnd(k, 6) * 0.1, top = py + 0.02;
    const wrinkle = (u, v) => 0.012 * Math.sin(u * 15 + k + v * 3) * Math.sin(v * 4 + k) + 0.008 * Math.sin(u * 31 + v * 8 + k * 2) + 0.022 * Math.exp(-(((u - 0.5 - 0.3 * Math.sin(k)) * 5) ** 2) - ((v - 0.45) * 3) ** 2);
    const P = (i, j) => { const u = i / n, v = j / m, x = xa + (xb - xa) * u + 0.02 * Math.sin(v * 7 + k), L = 2 * Z - 0.05 + hang * (1 + 0.16 * Math.sin(u * 5 + k)), s = v * L, zEdge = Z - 0.012, w = wrinkle(u, v); if (s < 2 * Z - 0.05) { const z = -Z + 0.035 + s, r = Math.max(0, z - (zEdge - 0.05)) / 0.05; return [x, top + Math.max(0.004, w) - r * r * 0.012, z]; } const q = s - (2 * Z - 0.05); return [x, top - 0.012 - q, zEdge + 0.047 + 0.01 * Math.sin(u * 22 + k) * Math.min(1, q * 9) + w * 0.4]; };
    kain(b, n, m, P, (i, j) => mul(cloth, (0.8 + rnd(k, 8) * 0.3) * (1 + 0.22 * Math.sin((i / n) * 31 + (j / m) * 8 + k * 2)) * (j === m || j === m - 1 ? 0.6 : 1)), [0, 0.6, 0.5]);
    b.at([0, 0, 0], {}, () => { const r = 0.02, pts = []; for (let j = 0; j <= m - 1; j++) { const p = P(0, j); pts.push([p[0] + 0.004, p[1] + 0.012, p[2] + (j > 9 ? 0.006 : 0)]); } b.addTube(pts, pts.map((_, j) => r * (1 + 0.18 * Math.sin(j * 2 + k))), mix(cloth, KREM, 0.55), KAIN, 8); });
    if (t) b.addTube([[-X + 0.35, y, Z + 0.004], [-X + 0.35, y + 0.27, Z + 0.004], [-X + 0.39, y + 0.31, Z + 0.004], [X - 0.75, y + 0.31, Z + 0.004], [X - 0.71, y + 0.27, Z + 0.004], [X - 0.71, y, Z + 0.004]], 0.013, hi, CAT, 9); // guard rail
  }
  // ladder hooked on the front rails
  const yt = y0 + step * (tiers - 1) + 0.06, lx = X - 0.32; for (const s of [-1, 1]) b.addTube([[lx + s * 0.15, 0.015, Z + 0.13], [lx + s * 0.15, yt, Z + 0.045], [lx + s * 0.15, yt + 0.03, Z + 0.02], [lx + s * 0.15, yt, Z - 0.015]], 0.0145, hi, CAT, 9);
  for (const f of jarak(0.17, 0.86, 0.23)) { const z = Z + 0.13 - 0.085 * f, y = 0.015 + yt * f; strut(b, [lx - 0.15, y, z], [lx + 0.15, y, z], 0.0125, mix(hi, STEEL, 0.5), CAT, 9); }
  // foot locker and boots under the bed
  b.at([-0.42 + rnd(seed, 9) * 0.1, 0, 0.12], { ry: (rnd(seed, 10) - 0.5) * 0.14 }, () => { b.addBevelBox(0, 0.13, 0, 0.72, 0.24, 0.4, [0.13, 0.15, 0.09], CAT, 0.014); b.addBevelBox(0, 0.268, 0, 0.74, 0.05, 0.42, [0.16, 0.18, 0.11], CAT, 0.014); for (const x of [-0.22, 0.22]) { b.addBevelBox(x, 0.235, 0.208, 0.045, 0.075, 0.014, STEEL, BAJA, 0.004); b.addBox(x, 0.13, 0.202, 0.03, 0.23, 0.006, [0.09, 0.06, 0.035], KAIN); } sablon(b, 'B-01', -0.09, 0.1, 0.2012, 0.055, KREM); for (const x of [-0.35, 0.35]) for (const y of [0.03, 0.225]) keling(b, x, y, 0.2, 0.008); });
  for (const s of [0, 1]) b.at([0.26 + s * 0.15, 0, 0.24 + rnd(seed, 11 + s) * 0.08], { ry: (rnd(seed, 13 + s) - 0.5) * 0.7 }, () => { b.addBevelBox(0, 0.012, 0, 0.1, 0.024, 0.28, GELAP, KARET, 0.008); b.addSphere(0, 0.05, 0.075, 0.048, 0.042, 0.075, [0.08, 0.05, 0.03], CAT, 12, 8); b.at([0, 0, -0.075], { s: [1, 1, 1.25] }, () => b.addLathe(0, 0, [[0.048, 0.02, [0.07, 0.045, 0.028]], [0.045, 0.1, [0.085, 0.055, 0.033]], [0.05, 0.2, [0.1, 0.065, 0.04]], [0.044, 0.205, [0.05, 0.03, 0.02]], [0.036, 0.12, GELAP]], 14, CAT)); for (let i = 0; i < 4; i++) b.addBox(0, 0.075 + i * 0.03, -0.012 - i * 0.005, 0.045, 0.006, 0.008, KREM, KAIN); });
}

const LABEL = [[0.55, 0.20, 0.045], [0.12, 0.28, 0.26], [0.58, 0.42, 0.10], [0.20, 0.27, 0.11], [0.50, 0.46, 0.36]], KALENG = [0.36, 0.37, 0.38];
/** Tin can: rolled rims, ribs, paper label with a band. */
function kaleng(b, x, y, z, r, h, k, segs = 11) {
  const a = LABEL[Math.floor(rnd(k, 21) * 5)], c = mix(KREM, a, 0.12), M = [0.6, 0, 0], T = KALENG;
  b.addLathe(x, z, [[r, y, T], [r, y + h * 0.05, mul(T, 0.7)], [r * 0.965, y + h * 0.08, a, M], [r * 0.965, y + h * 0.34, c, M], [r * 0.965, y + h * 0.66, a, M], [r * 0.965, y + h * 0.92, mul(T, 1.2)], [r, y + h, T], [r * 0.9, y + h - 0.004, mul(T, 0.8)], [0, y + h - 0.003, T]], segs, METAL);
}
/** 19-litre water bottle with ribs, blue tint and cap. */
function galon(b, x, y, z, s = 1) {
  const c = [0.10, 0.27, 0.42], d = mul(c, 0.7), M = [0.12, 0.25, 0.04], p = [[0.10, 0, d], [0.128, 0.015, c]]; for (let i = 0; i < 4; i++) p.push([0.128, 0.03 + i * 0.075, c], [0.117, 0.075 + i * 0.075, d], [0.128, 0.09 + i * 0.075, c]); p.push([0.122, 0.33, c], [0.085, 0.385, mul(c, 1.3)], [0.034, 0.41, c], [0.032, 0.435, c], [0.037, 0.436, KREM, KARET], [0.036, 0.465, KREM, KARET], [0, 0.468, KREM, KARET]);
  b.at([x, y, z], { s }, () => { b.addLathe(0, 0, p, 18, M); b.at([0, 0.2, 0.127], {}, () => b.addBox(0, 0, 0, 0.085, 0.07, 0.004, KREM, [0.6, 0, 0])); b.addBox(0, 0.212, 0.1295, 0.065, 0.014, 0.001, c, [0.6, 0, 0]); });
}
function kardus(b, x, y, z, w, h, d, k) {
  const c = mul(KARDUS, 0.8 + rnd(k, 31) * 0.45), g = Math.floor(rnd(k, 32) * 5);
  b.at([x, y, z], { ry: (rnd(k, 33) - 0.5) * 0.1 }, () => { b.addBevelBox(0, h / 2, 0, w, h, d, c, KAIN, 0.005); b.addBox(0, h + 0.0005, 0, w * 0.99, 0.002, 0.045, mul(KREM, 0.75), [0.4, 0, 0]); b.addBox(0, h - 0.03, d / 2 + 0.0005, 0.045, 0.06, 0.002, mul(KREM, 0.75), [0.4, 0, 0]); b.addBox(-w * 0.14, h * 0.42, d / 2 + 0.001, w * 0.46, h * 0.36, 0.002, KREM, KAIN); b.addBox(-w * 0.14, h * 0.52, d / 2 + 0.0025, w * 0.46, h * 0.1, 0.001, LABEL[g], KAIN); for (let i = 0; i < 2; i++) b.addBox(-w * 0.18, h * (0.4 - i * 0.07), d / 2 + 0.0025, w * (0.32 - i * 0.08), 0.007, 0.001, GELAP, KAIN); b.addBox(w * 0.3, h * 0.55, d / 2 + 0.001, 0.05, 0.02, 0.001, mul(c, 0.25), KAIN); });
}
function jeriken(b, x, y, z, k, front = true) {
  const c = mul(rnd(k, 41) > 0.5 ? [0.15, 0.19, 0.08] : [0.50, 0.30, 0.05], 0.85 + rnd(k, 42) * 0.3);
  b.at([x, y, z], { ry: (rnd(k, 43) - 0.5) * 0.12 }, () => { pelat(b, [-0.13, 0, 0.13, 0.35], -0.07, 0.07, c, { r: 0.03, n: 3, bv: 0.02 }); if (front) for (const s of [-1, 1]) b.at([0, 0.165, 0.071], { rz: s * 0.86 }, () => b.addBevelBox(0, 0, 0, 0.022, 0.29, 0.012, mul(c, 1.2), CAT, 0.005)); for (const zz of front ? [-0.035, 0, 0.035] : [0]) b.addTube([[-0.06, 0.345, zz], [-0.05, 0.395, zz], [0.02, 0.395, zz], [0.03, 0.345, zz]], 0.008, c, CAT, 6); b.at([0.085, 0.35, 0], { rz: -0.35 }, () => b.addLathe(0, 0, [[0.026, -0.01, c], [0.026, 0.025, STEEL, METAL], [0.03, 0.026, STEEL, METAL], [0.028, 0.045, mul(STEEL, 1.4), METAL], [0, 0.047, STEEL, METAL]], 12, CAT)); });
}
function toples(b, x, y, z, k) { const f = [[0.44, 0.25, 0.07], [0.40, 0.12, 0.05], [0.20, 0.24, 0.07], [0.52, 0.45, 0.30]][Math.floor(rnd(k, 51) * 4)]; b.addLathe(x, z, [[0.044, y, mul(f, 0.7)], [0.05, y + 0.01, f], [0.05, y + 0.09, mul(f, 1.1)], [0.05, y + 0.11, [0.32, 0.38, 0.38]], [0.04, y + 0.13, [0.36, 0.42, 0.42]], [0.043, y + 0.131, KUNING, CAT], [0.043, y + 0.152, mul(KUNING, 1.1), CAT], [0, y + 0.153, KUNING, CAT]], 12, [0.1, 0.1, 0]); }

/** Shelf height list and what stands on them change with the seed. */
export function rakLogistik(b, { w = 2, h = 2.1, col = [0.15, 0.20, 0.21], seed = 1 } = {}) {
  const d = 0.54, S = [0.13, 0.67, 1.13, 1.57].map((v) => (v * h) / 2.1), hi = mul(col, 1.3), X = w / 2 - 0.02;
  for (const s of [-1, 1]) for (const e of [-1, 1]) { // slotted angle posts
    b.addBevelBox(s * X, h / 2, e * (d / 2), 0.04, h, 0.006, col, CAT, 0.002); b.addBevelBox(s * (X + 0.017), h / 2, e * (d / 2 - 0.02), 0.006, h, 0.04, hi, CAT, 0.002); b.addBevelBox(s * X, 0.008, e * (d / 2 - 0.015), 0.07, 0.016, 0.06, GELAP, KARET, 0.005);
    if (e > 0) for (const y of jarak(0.07, h - 0.05, 0.075)) b.addBox(s * X, y, d / 2 + 0.0034, 0.009, 0.026, 0.001, GELAP, KARET);
  }
  for (const y of S) { b.addBevelBox(0, y - 0.012, 0, w - 0.045, 0.02, d - 0.01, col, CAT, 0.004); for (const e of [-1, 1]) b.addBevelBox(0, y - 0.016, e * (d / 2 + 0.003), w - 0.03, 0.05, 0.012, hi, CAT, 0.004); for (const s of [-1, 1]) for (const k of [-1, 1]) baut(b, s * (X - 0.002), y - 0.016 + k * 0.012, d / 2 + 0.009, 0.007); b.addBox(-w * 0.2 + rnd(y, seed) * w * 0.3, y - 0.016, d / 2 + 0.01, 0.11, 0.032, 0.002, KREM, KAIN); }
  strut(b, [-X, S[0], -d / 2 - 0.006], [X, S[3], -d / 2 - 0.006], 0.007, STEEL, METAL, 6); strut(b, [X, S[0], -d / 2 - 0.012], [-X, S[3], -d / 2 - 0.012], 0.007, STEEL, METAL, 6);
  S.forEach((y, t) => {
    const room = (t < 3 ? S[t + 1] : h + 0.12) - y - 0.05; let x = -X + 0.05, n = 0;
    while (x < X - 0.12 && n < 14) {
      const k = seed * 97 + t * 23 + n++, q = rnd(k, 1), left = X - 0.04 - x;
      if (t === 0 && (n === 1 || n === 2 + (seed % 3) || q < 0.3) && left > 0.27 && room > 0.44) { galon(b, x + 0.135, y, 0.08 + rnd(k, 2) * 0.05); if (rnd(k, 3) > 0.4) galon(b, x + 0.14, y, -0.14); x += 0.285; }
      else if (t < 2 && q < 0.72 && left > 0.3) { jeriken(b, x + 0.14, y, 0.12, k); jeriken(b, x + 0.145, y, -0.08, k + 5, false); x += 0.29; }
      else if (q < 0.62 || left < 0.26) { // block of cans, stacked, the last ones missing
        const r = 0.043 + rnd(k, 4) * 0.012, ch = 0.105 + rnd(k, 5) * 0.03, nx = Math.max(1, Math.min(4, Math.floor(left / (2.08 * r)), 2 + Math.floor(rnd(k, 6) * 3))), ny = Math.min(Math.floor(room / ch), 2 + (rnd(k, 7) > 0.6 ? 1 : 0));
        for (let i = 0; i < nx; i++) for (let m = 0; m < 2; m++) for (let j = 0, top = m ? 1 : ny - (rnd(k + i * 3, 8) < 0.35 ? 1 : 0); j < Math.max(1, top); j++) { kaleng(b, x + r + i * 2.06 * r + (rnd(k + i, j) - 0.5) * 0.004, y + j * ch, 0.17 - m * 2.2 * r + (rnd(k + i, j + 2) - 0.5) * 0.015, r, ch - 0.001, rnd(k, 10) > 0.35 ? k : k + i, m ? 7 : 11); }
        x += nx * 2.06 * r + 0.025;
      } else if (q < 0.78) { const nx = Math.min(3, Math.floor(left / 0.108)); for (let i = 0; i < nx; i++) { toples(b, x + 0.052 + i * 0.106, y, 0.16 + rnd(k, i) * 0.03, k); toples(b, x + 0.05 + i * 0.106, y, 0.04, k + 1); } x += nx * 0.106 + 0.02; }
      else { const cw = Math.min(left, 0.27 + rnd(k, 11) * 0.12), ch = Math.min(room, 0.18 + rnd(k, 12) * 0.12); kardus(b, x + cw / 2, y, 0.02, cw - 0.015, ch, 0.42, k); if (room - ch > 0.17) kardus(b, x + cw / 2 + 0.01, y + ch, 0.05, cw * 0.8, Math.min(room - ch, 0.16), 0.32, k + 3); x += cw + 0.012; }
    }
  });
}

/** Hand and motor driven air filter: two gas filters, centrifugal fan with crank, ducts, gauge, control box. */
export function filterUdara(b, { col = [0.24, 0.32, 0.28], trim = KUNING, glow = 1 } = {}) {
  const lo = mul(col, 0.6), hi = mul(col, 1.3), fx = -0.44, D = 0.075;
  for (const z of [-0.33, 0.33]) b.addBevelBox(0, 0.04, z, 1.56, 0.08, 0.075, STEEL, BAJA, 0.01); for (const x of [-0.72, -0.12, 0.72]) b.addBevelBox(x, 0.045, 0, 0.075, 0.07, 0.62, STEEL, BAJA, 0.01); for (const x of [-0.72, 0.72]) for (const z of [-0.33, 0.33]) b.at([x, 0.08, z], UP, () => baut(b, 0, 0, 0, 0.018));
  // filter canisters
  for (const [i, y] of [0.09, 0.9].entries()) {
    const H = 0.74, R = 0.265, p = [[R * 0.8, y, lo], [R * 0.95, y + 0.02, col], [R, y + 0.05, col]]; for (let k = 0; k < 5; k++) { const u = y + 0.1 + k * 0.045; p.push([R, u, lo], [R * 1.035, u + 0.012, hi], [R, u + 0.026, col]); } p.push([R, y + 0.36, KREM], [R, y + 0.47, col]); for (let k = 0; k < 3; k++) { const u = y + 0.52 + k * 0.045; p.push([R, u, lo], [R * 1.035, u + 0.012, hi], [R, u + 0.026, col]); } p.push([R, y + H - 0.05, col], [R * 0.95, y + H - 0.02, hi], [R * 0.4, y + H, col], [D * 1.1, y + H + 0.005, lo], [D * 1.1, y + H + 0.03, lo]);
    b.addLathe(fx, 0, p, 32, CAT);
    for (const u of [0.075, 0.665]) { b.addLathe(fx, 0, [[R, y + u - 0.018, STEEL], [R * 1.03, y + u - 0.016, mul(STEEL, 1.4)], [R * 1.03, y + u + 0.016, STEEL], [R, y + u + 0.018, STEEL]], 32, METAL); b.addBevelBox(fx + 0.06, y + u, R * 1.02, 0.09, 0.028, 0.04, STEEL, BAJA, 0.006); strut(b, [fx - 0.01, y + u, R * 1.06], [fx + 0.14, y + u, R * 1.0], 0.006, mul(STEEL, 1.5), METAL, 7); }
    // paper label wrapped on the drum
    for (let k = -3; k < 3; k++) { const a = (q) => [fx + Math.sin(q * 0.13) * (R + 0.002), Math.cos(q * 0.13) * (R + 0.002)], A = a(k), B = a(k + 1), n = [Math.sin((k + 0.5) * 0.13), 0, Math.cos((k + 0.5) * 0.13)]; const q = (u0, u1, c, o) => b.addQuad([A[0], y + u0, A[1] + o], [B[0], y + u0, B[1] + o], [B[0], y + u1, B[1] + o], [A[0], y + u1, A[1] + o], n, c, KAIN); q(0.368, 0.462, KREM, 0); q(0.435, 0.455, i ? trim : [0.12, 0.28, 0.26], 0.0015); if (k < 2) { q(0.408, 0.418, GELAP, 0.0015); q(0.386, 0.394, GELAP, 0.0015); } }
    b.addBevelBox(fx - 0.16, y - 0.01, 0, 0.05, 0.03, 0.5, STEEL, BAJA, 0.006); b.addBevelBox(fx + 0.16, y - 0.01, 0, 0.05, 0.03, 0.5, STEEL, BAJA, 0.006);
  }
  for (const s of [-1, 1]) { b.addBevelBox(fx + s * 0.31, 0.9, -0.2, 0.045, 1.66, 0.045, STEEL, BAJA, 0.008); b.addBevelBox(fx + s * 0.275, 0.87, -0.08, 0.04, 0.045, 0.28, STEEL, BAJA, 0.008); }
  // duct from the filters over to the eye of the fan
  const ty = 1.78; pipa(b, [[fx, 1.64, 0], [fx, ty, 0], ...lengkung([fx + 0.12, ty, 0], 0.12, [1, 0, 0], [0, 1, 0], Math.PI, Math.PI / 2, 7), [0.14, ty + 0.12, 0], ...lengkung([0.14, ty, 0], 0.12, [1, 0, 0], [0, 1, 0], Math.PI / 2, 0, 7), [0.26, 1.36, 0]], D, hi, CAT, 18);
  flensa(b, [fx, 1.69, 0], 'y', D, col); flensa(b, [-0.12, ty + 0.12, 0], 'x', D, col); flensa(b, [0.26, 1.55, 0], 'y', D, col); b.addBevelBox(0.27, 1.26, 0, 0.2, 0.22, 0.2, col, CAT, 0.02); b.addBevelBox(0.26, 1.375, 0, 0.25, 0.025, 0.25, hi, CAT, 0.008);
  // butterfly valve on the duct
  b.at([0.02, ty + 0.12, 0], {}, () => { b.addCylinder(0, 0, D + 0.02, 0.02, 0.07, 'z', STEEL, METAL, 12); b.at([0, 0, D + 0.075], {}, () => roda(b, 0.062, { rim: 0.008, spokes: 4, col: trim, back: 0.02, dish: 0.004 })); });
  // snail housing of the fan
  const cx = 0.3, cy = 0.93, N = 30, sp = (i, k = 1) => { const a = (i / N) * Math.PI * 2, r = (0.25 + 0.1 * (i / N)) * k; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; }, z1 = 0.13;
  for (let i = 0; i < N; i++) { const p = sp(i), q = sp(i + 1), p1 = sp(i, 0.93), q1 = sp(i + 1, 0.93), n = [q[1] - p[1], p[0] - q[0]], l = Math.hypot(...n); b.addQuad([...p, -z1], [...q, -z1], [...q, z1 - 0.02], [...p, z1 - 0.02], [n[0] / l, n[1] / l, 0], i % 2 ? col : mul(col, 1.05), CAT); for (const s of [-1, 1]) { b.addTri([cx, cy, s * z1], [...p1, s * z1], [...q1, s * z1], s > 0 ? mul(col, 1.08) : lo, CAT, [cx, cy, 0]); b.addQuad([...p, s * (z1 - 0.02)], [...q, s * (z1 - 0.02)], [...q1, s * z1], [...p1, s * z1], [(n[0] / l) * 0.7, (n[1] / l) * 0.7, s * 0.714], hi, CAT); } if (i % 3 === 1) keling(b, (p1[0] + cx * 0.06) / 1.06, (p1[1] + cy * 0.06) / 1.06, z1, 0.0095); }
  b.addBevelBox(0.595, 1.1, 0, 0.11, 0.36, 2 * z1, col, CAT, 0.012); flensa(b, [0.595, 1.32, 0], 'y', 0.07, col); pipa(b, [[0.595, 1.28, 0], [0.595, 2.08, 0]], 0.07, hi, CAT, 18); flensa(b, [0.595, 2.05, 0], 'y', 0.07, col);
  // gear case and crank with wooden grip
  bubutZ(b, cx, cy, z1, [[0.16, 0, lo], [0.155, 0.03, hi], [0.12, 0.045, col], [0.1, 0.1, hi], [0.06, 0.11, col], [0.03, 0.112, STEEL, METAL], [0.03, 0.17, mul(STEEL, 1.4), METAL], [0, 0.172, STEEL, METAL]], 26); for (let k = 0; k < 6; k++) baut(b, cx + Math.cos(k * 1.047 + 0.3) * 0.136, cy + Math.sin(k * 1.047 + 0.3) * 0.136, z1 + 0.038, 0.011);
  b.at([cx, cy, z1 + 0.15], { rz: -0.6 }, () => { b.addBevelBox(0, -0.13, 0, 0.042, 0.33, 0.02, trim, CAT, 0.007); bubutZ(b, 0, -0.265, 0.005, [[0.012, 0, STEEL, METAL], [0.017, 0.02, [0.26, 0.13, 0.05]], [0.023, 0.06, [0.30, 0.16, 0.07]], [0.021, 0.11, [0.26, 0.13, 0.05]], [0.012, 0.125, [0.2, 0.1, 0.04]], [0, 0.126, [0.2, 0.1, 0.04]]], 12); });
  // motor below the fan, belt guard, legs
  b.addBevelBox(cx, 0.55, 0, 0.12, 0.16, 0.2, STEEL, BAJA, 0.01); bubut(b, cx - 0.23, 0.31, 0, [[0.09, 0, lo], [0.12, 0.012, col], [0.12, 0.06, hi], [0.108, 0.062, lo], [0.108, 0.36, col], [0.12, 0.362, col], [0.12, 0.42, hi], [0.08, 0.436, lo], [0, 0.438, lo]], 24); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; b.at([cx - 0.02, 0.31, 0], { rx: a }, () => b.addBox(0, 0.114, 0, 0.29, 0.024, 0.007, col, CAT)); }
  b.addBevelBox(cx, 0.45, 0.02, 0.13, 0.08, 0.13, lo, CAT, 0.012); for (const x of [cx - 0.13, cx + 0.13]) b.addBevelBox(x, 0.13, 0, 0.05, 0.12, 0.24, STEEL, BAJA, 0.008); for (const s of [-1, 1]) strut(b, [cx + s * 0.24, 0.08, -0.1], [cx + s * 0.2, 0.76, -0.1], 0.02, STEEL, BAJA, 9);
  // control box: gauge, lamps, hazard tag
  b.addBevelBox(0.64, 0.66, 0.2, 0.25, 0.44, 0.12, mul(col, 0.8), CAT, 0.014); strut(b, [0.66, 0.08, 0.17], [0.66, 0.46, 0.17], 0.022, STEEL, BAJA, 9); jarum(b, 0.64, 0.77, 0.26, 0.068, 0.62, { glow }); for (const [x, c, g] of [[0.575, LAYAR, 1.1], [0.64, ORANYE, 1.3], [0.705, ORANYE, 0.1]]) kancing(b, x, 0.635, 0.26, 0.0135, c, g * glow); b.addBevelBox(0.64, 0.545, 0.262, 0.17, 0.07, 0.008, KREM, KAIN, 0.002); for (const y of [0.562, 0.545, 0.528]) b.addBox(0.635, y, 0.267, 0.13, 0.006, 0.001, GELAP, KARET);
  b.addTube([[0.64, 0.45, 0.2], [0.62, 0.36, 0.22], [0.52, 0.3, 0.2], [0.43, 0.31, 0.12]], 0.012, GELAP, KARET, 8); jarum(b, -0.24, 2.04, 0.02, 0.05, 0.35, { glow }); b.addCylinder(-0.24, 1.985, 0.012, 0.01, 0.06, 'y', [0.4, 0.24, 0.08], METAL, 8); b.addSphere(-0.24, 2.04, 0.006, 0.056, 0.056, 0.018, STEEL, METAL, 14, 8);
  noda(b, cx - 0.1, cy - 0.1, z1 + 0.001, 0.06, 0.13, KARAT, mul(col, 1.08), { seed: 3 });
}

/** Diesel generator on a skid: radiator, engine block, alternator, tank, silencer, control panel. */
export function generator(b, { col = [0.60, 0.35, 0.05], glow = 1 } = {}) {
  const lo = mul(col, 0.6), hi = mul(col, 1.25), E = [0.12, 0.15, 0.15], E2 = mul(E, 1.4);
  for (const z of [-0.36, 0.36]) { b.addBevelBox(0, 0.075, z, 1.86, 0.11, 0.07, lo, CAT, 0.01); b.addBevelBox(0, 0.13, z, 1.86, 0.018, 0.11, col, CAT, 0.005); } for (const x of [-0.84, -0.25, 0.35, 0.84]) { b.addBevelBox(x, 0.08, 0, 0.09, 0.09, 0.68, lo, CAT, 0.01); for (const z of [-0.36, 0.36]) b.addLathe(x, z, [[0.05, 0, GELAP, KARET], [0.045, 0.022, GELAP, KARET]], 12); }
  b.at([0, 0, 0.3965], {}, () => belang(b, -0.92, 0.03, 0.92, 0.115, 0, { s: 0.07, col: KUNING, seed: 3 }));
  // radiator with shroud, fins and cap
  b.addBevelBox(-0.83, 0.62, 0, 0.13, 0.82, 0.74, col, CAT, 0.025); b.at([-0.896, 0.62, 0], { ry: -Math.PI / 2 }, () => { bingkai(b, [-0.33, -0.36, 0.33, 0.34], [-0.29, -0.32, 0.29, 0.30], 0, 0.014, hi, { r: 0.03, n: 3 }); b.addBox(0, 0, 0.002, 0.58, 0.62, 0.002, GELAP, KARET); for (const y of jarak(-0.29, 0.27, 0.035)) b.addBox(0, y, 0.007, 0.58, 0.011, 0.009, mul(STEEL, 0.9), BAJA); });
  b.addLathe(-0.83, 0.2, [[0.03, 1.02, STEEL], [0.045, 1.045, mul(STEEL, 1.5)], [0.045, 1.065, STEEL], [0, 1.068, STEEL]], 14, METAL); bubut(b, -0.765, 0.6, 0, [[0.33, 0, lo], [0.29, 0.05, col], [0.285, 0.11, hi], [0.27, 0.11, GELAP], [0.27, 0.02, GELAP], [0, 0.02, GELAP]], 28);
  bubut(b, -0.7, 0.6, 0, [[0.05, 0, STEEL], [0.06, 0.1, STEEL], [0, 0.102, STEEL]], 14, METAL); for (let k = 0; k < 7; k++) b.at([-0.685, 0.6, 0], { rx: (k / 7) * Math.PI * 2 }, () => b.at([0, 0.15, 0], { ry: 0.6 }, () => b.addBevelBox(0, 0, 0, 0.008, 0.2, 0.085, KREM, CAT, 0.003)));
  // engine block: crankcase, sump, cylinders with fins, valve covers, injector lines
  b.addBevelBox(-0.24, 0.5, 0, 0.72, 0.36, 0.38, E, CAT, 0.03); b.addBevelBox(-0.24, 0.27, 0, 0.62, 0.14, 0.3, mul(E, 0.7), CAT, 0.03); for (const x of [-0.5, 0.02]) for (const z of [-0.24, 0.24]) b.addBevelBox(x, 0.22, z, 0.09, 0.18, 0.16, E2, CAT, 0.012);
  for (let k = 0; k < 4; k++) { const x = -0.51 + k * 0.18; for (let f = 0; f < 5; f++) b.addBevelBox(x, 0.7 + f * 0.024, 0, 0.158, 0.012, 0.32, f % 2 ? E2 : E, CAT, 0.003); b.addBevelBox(x, 0.76, 0, 0.13, 0.14, 0.27, mul(E, 0.8), CAT, 0.01); b.addBevelBox(x, 0.86, 0, 0.15, 0.075, 0.25, hi, CAT, 0.022); for (const z of [-0.07, 0.07]) b.at([x, 0.897, z], UP, () => baut(b, 0, 0, 0, 0.0115)); b.addTube([[x + 0.04, 0.54, 0.235], [x + 0.045, 0.66, 0.25], [x + 0.02, 0.79, 0.225], [x + 0.01, 0.84, 0.13]], 0.0065, mul(STEEL, 1.7), KROM, 7); }
  b.addBevelBox(-0.24, 0.51, 0.225, 0.5, 0.1, 0.08, STEEL, BAJA, 0.014); for (let k = 0; k < 4; k++) b.addLathe(-0.42 + k * 0.125 + 0.0, 0.232, [[0.018, 0.555, STEEL], [0.014, 0.585, mul(STEEL, 1.4)], [0, 0.587, STEEL]], 8, METAL);
  bubutZ(b, -0.5, 0.4, 0.19, [[0.055, 0, KREM], [0.055, 0.1, mul(KREM, 1.1)], [0.045, 0.118, KREM], [0, 0.12, KREM]], 18); bubutZ(b, 0.03, 0.42, 0.19, [[0.05, 0, GELAP], [0.05, 0.1, GELAP], [0.03, 0.11, STEEL], [0, 0.112, STEEL]], 16); // oil filter, starter
  // belt and pulleys toward the radiator
  for (const [y, z, r] of [[0.6, 0, 0.09], [0.36, 0.02, 0.075], [0.55, 0.23, 0.045]]) bubut(b, -0.645, y, z, [[r, 0, STEEL], [r * 0.86, 0.014, GELAP], [r, 0.028, mul(STEEL, 1.4)], [0, 0.029, STEEL]], 18, METAL); b.addTube([[-0.632, 0.69, -0.01], [-0.632, 0.6, 0.275], [-0.632, 0.52, 0.27], [-0.632, 0.29, 0.05], [-0.632, 0.3, -0.04], [-0.632, 0.58, -0.09], [-0.632, 0.69, -0.01]], 0.009, GELAP, KARET, 6);
  // bell housing and alternator
  bubut(b, 0.11, 0.55, 0, [[0.2, 0, E], [0.26, 0.02, E2], [0.265, 0.1, E], [0.25, 0.12, col], [0.25, 0.17, lo], [0.265, 0.18, hi], [0.265, 0.25, col], [0.25, 0.26, lo], [0.25, 0.48, col], [0.265, 0.49, hi], [0.265, 0.56, col], [0.2, 0.62, lo], [0.1, 0.64, GELAP], [0, 0.641, GELAP]], 32);
  for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; b.at([0.48, 0.55, 0], { rx: a }, () => b.addBevelBox(0, 0.253, 0, 0.2, 0.016, 0.022, hi, CAT, 0.005)); } b.addBevelBox(0.48, 0.24, 0, 0.34, 0.16, 0.4, lo, CAT, 0.014); for (let k = 0; k < 6; k++) b.at([0.7, 0.55, 0], { rx: (k / 6) * 6.283 + 0.2 }, () => b.addBox(0.035, 0.17, 0, 0.03, 0.05, 0.05, GELAP, KARET));
  // fuel tank above, silencer behind it
  for (const x of [-0.42, 0.28]) b.addBevelBox(x, 1.0, 0.0, 0.03, 0.1, 0.5, STEEL, BAJA, 0.006); for (const x of [0.28]) for (const z of [-0.2, 0.2]) b.addBevelBox(x, 0.9, z, 0.03, 0.24, 0.03, STEEL, BAJA, 0.005);
  b.at([-0.07, 1.13, 0.1], { ry: Math.PI / 2 }, () => pelat(b, [-0.15, -0.09, 0.15, 0.1], -0.44, 0.44, col, { r: 0.06, n: 5, bv: 0.02 })); for (const x of [-0.36, 0.22]) b.at([x, 1.13, 0.1], { ry: Math.PI / 2 }, () => bingkai(b, [-0.157, -0.097, 0.157, 0.107], [-0.148, -0.088, 0.148, 0.098], -0.014, 0.014, STEEL, { r: 0.064, ri: 0.058, n: 5, mat: BAJA, bv: 0.002 }));
  b.addLathe(0.12, 0.1, [[0.032, 1.225, STEEL], [0.032, 1.25, STEEL], [0.045, 1.252, GELAP], [0.045, 1.278, GELAP], [0, 1.28, GELAP]], 14, METAL); b.addTube([[-0.3, 1.04, 0.2], [-0.32, 0.92, 0.27], [-0.3, 0.75, 0.28], [-0.24, 0.56, 0.26]], 0.0095, GELAP, KARET, 7); b.at([0, 1.125, 0.2505], {}, () => { sablon(b, 'B-02', -0.13, -0.025, 0.0005, 0.06, KREM); });
  const R = [0.17, 0.10, 0.07]; bubut(b, -0.4, 1.12, -0.24, [[0.03, -0.05, R], [0.04, -0.01, R], [0.095, 0, mul(R, 1.2)], [0.1, 0.02, R], [0.1, 0.5, mul(R, 1.15)], [0.095, 0.52, R], [0.035, 0.535, R], [0.032, 0.6, R]], 22, [0.6, 0.4, 0]); pipa(b, [[0.18, 1.12, -0.24], [0.28, 1.12, -0.24], ...lengkung([0.28, 1.19, -0.24], 0.07, [1, 0, 0], [0, 1, 0], -Math.PI / 2, 0, 5), [0.35, 1.37, -0.24]], 0.032, R, [0.6, 0.4, 0], 12);
  for (let k = 0; k < 4; k++) b.addTube([[-0.51 + k * 0.18, 0.8, -0.13], [-0.51 + k * 0.18, 0.82, -0.23], [-0.49 + k * 0.15, 0.93, -0.26], [-0.42 + k * 0.1, 1.05, -0.25]], 0.023, mul(R, 0.9), [0.6, 0.4, 0], 9);
  // control panel on the right
  b.addBevelBox(0.7, 1.02, 0.12, 0.38, 0.42, 0.16, mul(E, 1.1), CAT, 0.02); b.addBevelBox(0.7, 0.8, 0.05, 0.1, 0.1, 0.1, STEEL, BAJA, 0.01); b.addBevelBox(0.7, 1.02, 0.202, 0.33, 0.37, 0.008, mul(STEEL, 0.6), BAJA, 0.003);
  for (const [x, v] of [[0.62, 0.55], [0.78, 0.72]]) jarum(b, x, 1.12, 0.206, 0.052, v, { glow }); jarum(b, 0.6, 1.0, 0.206, 0.03, 0.4, { glow }); for (const [i, c, g] of [[0, LAYAR, 1.2], [1, ORANYE, 1.4], [2, ORANYE, 0.08]]) kancing(b, 0.67 + i * 0.05, 1.005, 0.206, 0.0115, c, g * glow); kancing(b, 0.61, 0.91, 0.206, 0.02, KUNING); for (let i = 0; i < 3; i++) { const x = 0.69 + i * 0.05; b.addBevelBox(x, 0.905, 0.21, 0.028, 0.05, 0.01, GELAP, KARET, 0.003); strut(b, [x, 0.905, 0.21], [x, 0.905 + (i % 2 ? -0.018 : 0.018), 0.24], 0.0055, KREM, METAL, 7); }
  b.addTube([[0.7, 0.82, 0.13], [0.72, 0.7, 0.2], [0.68, 0.6, 0.26], [0.55, 0.52, 0.28]], 0.014, GELAP, KARET, 8);
}

/** Upright water tank: ribbed shell on feet, hatch, level glass with water, tap, overflow pipe. */
export function tangkiAir(b, { r = 0.55, h = 2, col = [0.17, 0.27, 0.33] } = {}) {
  const lo = mul(col, 0.6), hi = mul(col, 1.25), y0 = 0.24, y1 = h - 0.3, p = [[r * 0.3, y0 - 0.04, lo], [r * 0.92, y0 - 0.02, lo], [r, y0 + 0.03, col]], n = 6;
  for (let i = 0; i < n; i++) { const a = y0 + 0.06 + ((y1 - y0 - 0.08) * i) / n, s = (y1 - y0 - 0.08) / n, c = mix(mul(col, 0.95 + rnd(i, 3) * 0.12), KARAT, i ? 0.02 : 0.14); p.push([r, a, lo], [r * 1.028, a + 0.014, hi], [r * 1.028, a + 0.03, col], [r, a + 0.046, c], [r, a + s - 0.005, c]); }
  p.push([r, y1, col], [r * 1.035, y1 + 0.004, hi], [r * 1.035, y1 + 0.022, col], [r * 0.97, y1 + 0.03, hi], [r * 0.75, y1 + 0.1, col], [r * 0.42, y1 + 0.15, hi], [0, y1 + 0.165, hi]); b.addLathe(0, 0, p, 44, CAT);
  b.addLathe(0, 0, [[0.17, y1 + 0.12, lo], [0.17, y1 + 0.19, col], [0.2, y1 + 0.192, lo], [0.2, y1 + 0.215, hi], [0.19, y1 + 0.225, col], [0, y1 + 0.24, col]], 26, CAT); for (let k = 0; k < 8; k++) { const a = k * 0.785 + 0.2; b.at([Math.cos(a) * 0.182, y1 + 0.224, Math.sin(a) * 0.182], UP, () => baut(b, 0, 0, 0, 0.011)); } b.addTube([[-0.06, y1 + 0.235, 0.02], [-0.05, y1 + 0.275, 0.02], [0.05, y1 + 0.275, 0.02], [0.06, y1 + 0.235, 0.02]], 0.0095, STEEL, METAL, 8);
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.785, c = Math.cos(a), s = Math.sin(a); b.at([c * r * 0.86, 0, s * r * 0.86], { ry: -a }, () => { b.addBevelBox(0, 0.015, 0, 0.17, 0.03, 0.15, STEEL, BAJA, 0.006); b.addBevelBox(0, 0.15, 0, 0.022, 0.26, 0.11, lo, CAT, 0.006); b.addBevelBox(0.02, 0.15, 0, 0.09, 0.26, 0.02, col, CAT, 0.006); b.at([0.055, 0.03, 0.048], UP, () => baut(b, 0, 0, 0, 0.012)); }); }
  // welded seam and name plate
  b.at([0, 0, 0], { ry: 0.62 }, () => b.addTube(jarak(y0 + 0.05, y1, 0.05).map((y, i) => [0, y, r + (i % 2 ? 0.002 : 0)]), 0.006, mul(col, 1.15), CAT, 5));
  // level glass on the front left: brass fittings, tube, water, scale
  b.at([0, 0, 0], { ry: -0.42 }, () => { const z = r + 0.055, a = y0 + 0.22, t = y1 - 0.16, lv = a + (t - a) * 0.68, BR = [0.42, 0.26, 0.08]; for (const y of [a, t]) { bubutZ(b, 0, y, r - 0.01, [[0.02, 0, BR], [0.02, 0.03, BR], [0.028, 0.032, BR], [0.028, 0.055, mul(BR, 1.4)], [0.02, 0.09, BR], [0, 0.092, BR]], 12, METAL); b.addCylinder(0, y, z, 0.019, 0.06, 'y', BR, METAL, 12); } b.addCylinder(0, (a + lv) / 2, z, 0.0105, lv - a, 'y', [0.08, 0.36, 0.58], [0.1, 0, 0.25], 12); b.addCylinder(0, (lv + t) / 2, z, 0.0105, t - lv, 'y', [0.42, 0.48, 0.50], [0.08, 0.2, 0], 12); for (const s of [-1, 1]) strut(b, [s * 0.021, a, z], [s * 0.021, t, z], 0.0035, STEEL, METAL, 6); b.addBevelBox(0.07, (a + t) / 2, r + 0.026, 0.05, t - a - 0.06, 0.008, KREM, KAIN, 0.002); for (const [i, y] of jarak(a + 0.05, t - 0.05, 0.05).entries()) b.addBox(0.052 + (i % 4 ? 0.007 : 0.012), y, r + 0.031, i % 4 ? 0.014 : 0.024, 0.0045, 0.001, GELAP, KARET); });
  // outlet: flange, valve wheel, tap and drip stain
  const ty = y0 + 0.16; b.at([0, 0, 0], { ry: 0.16 }, () => { flensa(b, [0, ty, r + 0.03], 'z', 0.03, STEEL); pipa(b, [[0, ty, r - 0.02], [0, ty, r + 0.15], ...lengkung([0, ty - 0.035, r + 0.15], 0.035, [0, 1, 0], [0, 0, 1], 0, Math.PI / 2, 5), [0, ty - 0.1, r + 0.185]], 0.021, [0.42, 0.26, 0.08], METAL, 12); b.addLathe(0, r + 0.105, [[0.028, ty - 0.03, [0.42, 0.26, 0.08]], [0.032, ty, [0.5, 0.32, 0.1]], [0.026, ty + 0.03, [0.42, 0.26, 0.08]], [0.01, ty + 0.034, STEEL], [0.01, ty + 0.075, STEEL]], 14, METAL); b.at([0, ty + 0.08, r + 0.105], UP, () => roda(b, 0.048, { rim: 0.0075, spokes: 4, col: KUNING, back: 0.01, dish: 0.002 })); });
  // galvanised bucket under the tap
  b.addLathe(Math.sin(0.16) * (r + 0.2), Math.cos(0.16) * (r + 0.2) - 0.03, [[0.075, 0, STEEL], [0.082, 0.012, mul(STEEL, 1.4)], [0.098, 0.15, mul(STEEL, 1.7)], [0.104, 0.155, mul(STEEL, 2)], [0.098, 0.158, STEEL], [0.09, 0.11, mul(STEEL, 0.8)], [0, 0.11, [0.06, 0.16, 0.22], [0.05, 0.3, 0]]], 22, METAL);
  // riser pipe on the right with brackets
  const px = r + 0.045; pipa(b, [[r * 0.6, y1 + 0.12, -0.1], [r * 0.62, y1 + 0.2, -0.1], ...lengkung([px - 0.07, y1 + 0.14, -0.1], 0.07, [1, 0, 0], [0, 1, 0], Math.PI / 2, 0, 5), [px, 0.03, -0.1]], 0.024, mul(STEEL, 1.4), METAL, 12); for (const y of [0.4, 1.0, y1 - 0.2]) b.addBevelBox(px - 0.025, y, -0.1, 0.08, 0.025, 0.07, STEEL, BAJA, 0.005);
  b.at([0, 0, 0], { ry: 0.16 }, () => { pelat(b, [-0.085, y1 - 0.36, 0.085, y1 - 0.25], r - 0.02, r + 0.02, KREM, { r: 0.012, n: 2, bv: 0.003, mat: KAIN }); b.addBox(0, y1 - 0.275, r + 0.0205, 0.14, 0.022, 0.001, [0.10, 0.27, 0.42], KAIN); for (const [y, l] of [[0.305, 0.13], [0.325, 0.09], [0.343, 0.11]]) b.addBox(-0.065 + l / 2, y1 - y, r + 0.0205, l, 0.007, 0.001, GELAP, KAIN); });
}

/** Cathode-ray screen facing +z: hooded bezel, grid and a drawn trace. kind 0 wave, 1 bars, 2 radar. */
function layar(b, x, y, z, w, h, kind, glow, col = LAYAR, k = 1) {
  const g = (v) => [0.3, 0, v * glow], q = (x0, y0, x1, y1, c, e, o = 0.002) => b.addQuad([x + x0, y + y0, z + o], [x + x1, y + y0, z + o], [x + x1, y + y1, z + o], [x + x0, y + y1, z + o], [0, 0, 1], c, g(e)), W = w / 2, H = h / 2;
  bingkai(b, [x - W - 0.045, y - H - 0.045, x + W + 0.045, y + H + 0.045], [x - W, y - H, x + W, y + H], z - 0.03, z + 0.032, mul(STEEL, 0.7), { r: 0.035, ri: 0.03, n: 4, bv: 0.012 }); cap(b, outline(x - W, y - H, x + W, y + H, 0.03, 4), z, 1, mul(col, 0.045), [0.12, 0.2, 0.22 * glow]);
  const line = (P, t, c, e, o) => { for (let i = 0; i < P.length - 1; i++) { const [a, d] = [P[i], P[i + 1]], n = [a[1] - d[1], d[0] - a[0]], l = Math.hypot(...n) || 1, u = [(n[0] / l) * t, (n[1] / l) * t], v = (p, s) => [x + p[0] + u[0] * s, y + p[1] + u[1] * s, z + o]; b.addQuad(v(a, -1), v(d, -1), v(d, 1), v(a, 1), [0, 0, 1], c, g(e)); } };
  if (kind !== 2) { for (const i of [-2, -1, 0, 1, 2]) q((i * w) / 6 - 0.0009, -H * 0.86, (i * w) / 6 + 0.0009, H * 0.86, mul(col, 0.25), 0.25); for (const i of [-1, 0, 1]) q(-W * 0.92, (i * h) / 4 - 0.0009, W * 0.92, (i * h) / 4 + 0.0009, mul(col, 0.25), 0.25); }
  if (kind === 0) { for (const [amp, off, c, e] of [[0.42, 0.12, col, 1.5], [0.2, -0.45, ORANYE, 1.3]]) line(Array.from({ length: 34 }, (_, i) => { const f = i / 33; return [(-0.9 + 1.8 * f) * W, (off + amp * (Math.sin(f * 13 + k) * 0.5 + (i % 11 === 5 ? 0.9 : i % 11 === 6 ? -0.6 : 0) + (rnd(i, k) - 0.5) * 0.25)) * H]; }), 0.0024, c, e, 0.003); }
  if (kind === 1) { for (let i = 0; i < 9; i++) { const v = 0.25 + rnd(i, k) * 1.15, x0 = (-0.86 + i * 0.193) * W; for (let j = 0; j < v * 7; j++) q(x0, (-0.8 + j * 0.2) * H, x0 + W * 0.14, (-0.8 + j * 0.2 + 0.15) * H, j > 5 ? ORANYE : col, 1.1, 0.003); } }
  if (kind === 2) { const R = Math.min(W, H) * 0.88, C = (r) => Array.from({ length: 29 }, (_, i) => [Math.cos((i / 28) * 6.2832) * r, Math.sin((i / 28) * 6.2832) * r]); for (const f of [1, 0.66, 0.33]) line(C(R * f), 0.0013, col, 0.6, 0.002); line([[-R, 0], [R, 0]], 0.0009, col, 0.4, 0.002); line([[0, -R], [0, R]], 0.0009, col, 0.4, 0.002); for (let i = 0; i < 7; i++) { const a = (s) => [Math.cos(0.9 - (i + s) * 0.09) * R, Math.sin(0.9 - (i + s) * 0.09) * R], [p, r] = [a(0), a(1)]; b.addTri([x, y, z + 0.0025], [x + p[0], y + p[1], z + 0.0025], [x + r[0], y + r[1], z + 0.0025], mul(col, 0.7 - i * 0.08), g(0.75 * (1 - i / 7)), [x, y, z - 5]); } for (const [px, py] of [[0.3, 0.42], [-0.5, 0.2], [0.15, -0.55]]) b.addSphere(x + px * R, y + py * R, z + 0.003, 0.006, 0.006, 0.002, ORANYE, g(2), 8, 5); }
}

/** Control desk: three screens, dials, rows of buttons, throttle levers, red telephone. */
export function panelKontrol(b, { col = [0.19, 0.25, 0.24], trim = KUNING, glow = 1 } = {}) {
  const lo = mul(col, 0.55), hi = mul(col, 1.3), W = 2.12, DK = mul(STEEL, 0.55);
  b.addBevelBox(0, 0.05, -0.1, W - 0.1, 0.1, 0.56, GELAP, KARET, 0.01); b.addBevelBox(0, 0.4, -0.12, W, 0.62, 0.6, col, CAT, 0.02); // plinth, body with doors
  for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.52; pelat(b, [x - 0.24, 0.14, x + 0.24, 0.62], 0.17, 0.192, mul(col, 1.08 + rnd(i, 4) * 0.1), { r: 0.02, n: 3, bv: 0.007 }); if (i % 2) for (const y of jarak(0.22, 0.34, 0.03)) b.addBevelBox(x, y, 0.193, 0.3, 0.013, 0.008, lo, CAT, 0.003); else { b.addBevelBox(x + 0.18, 0.4, 0.2, 0.02, 0.11, 0.02, STEEL, BAJA, 0.006); } for (const s of [-1, 1]) for (const y of [0.17, 0.59]) keling(b, x + s * 0.215, y, 0.192, 0.0085); }
  // desk top, sloping toward the operator
  const T = 0.2, deskAt = (fn) => b.at([0, 0.79, 0.17], { rx: T }, fn); // local: x, z along the slope, y up
  for (const s of [-1, 1]) { const x = s * (W / 2 - 0.02), P = [[0.7, -0.42], [0.7, 0.44], [0.76, 0.45], [0.88, -0.12], [1.62, -0.24], [1.66, -0.42]].map(([y, z]) => [y, z]); for (const o of [-1, 1]) for (let i = 1; i < P.length - 1; i++) b.addTri([x + o * 0.02, ...P[0]], [x + o * 0.02, ...P[i]], [x + o * 0.02, ...P[i + 1]], hi, CAT, [x - o, 0.9, 0]); P.forEach((p, i) => { const q = P[(i + 1) % P.length], n = [q[1] - p[1], p[0] - q[0]], l = Math.hypot(...n), f = (p[0] - 1.0) * n[0] + (p[1] + 0.1) * n[1] < 0 ? -1 : 1; b.addQuad([x - 0.02, ...p], [x + 0.02, ...p], [x + 0.02, ...q], [x - 0.02, ...q], [0, (f * n[0]) / l, (f * n[1]) / l], trim, CAT); }); }
  b.addBevelBox(0, 0.71, 0.0, W - 0.06, 0.05, 0.84, lo, CAT, 0.01);
  deskAt(() => {
    b.addBevelBox(0, 0, -0.01, W - 0.07, 0.05, 0.6, col, CAT, 0.012); b.addBevelBox(0, 0.002, 0.292, W - 0.07, 0.06, 0.03, trim, CAT, 0.012);
    const top = 0.026; b.at([0, top, 0], UP, () => { // now x = right, y = away from the operator, z = up from the desk
      for (const [x, w] of [[-0.68, 0.56], [0.02, 0.72]]) pelat(b, [x - w / 2, -0.2, x + w / 2, 0.24], 0, 0.006, DK, { r: 0.015, n: 2, bv: 0.003, mat: BAJA });
      const cols = [KREM, KREM, LAYAR, KREM, ORANYE, KUNING]; for (let r = 0; r < 4; r++) for (let i = 0; i < 8; i++) { const c = cols[Math.floor(rnd(i * 5 + r, 6) * 6)], on = (c === LAYAR || c === ORANYE) && rnd(i, r + 8) > 0.3; const x = -0.905 + i * 0.064, y = -0.155 + r * 0.06; b.addBevelBox(x, y, 0.008, 0.046, 0.04, 0.008, GELAP, KARET, 0.002); b.addBevelBox(x, y, 0.015, 0.036, 0.031, 0.013, c, on ? [0.3, 0, 0.9 * glow] : [0.5, 0, 0], 0.004); }
      for (let i = 0; i < 4; i++) { kancing(b, -0.86 + i * 0.12, 0.165, 0.006, 0.02, [GELAP, KREM, GELAP, KUNING][i]); b.at([-0.86 + i * 0.12, 0.165, 0.027], { rz: rnd(i, 9) * 3 }, () => b.addBox(0, 0.008, 0, 0.004, 0.018, 0.003, KREM, KARET)); }
      for (let i = 0; i < 3; i++) jarum(b, -0.22 + i * 0.145, 0.15, 0.006, 0.05, 0.25 + rnd(i, 12) * 0.5, { glow }); for (let i = 0; i < 6; i++) kancing(b, 0.185 + (i % 3) * 0.055, 0.12 + (i > 2 ? 0.06 : 0), 0.006, 0.0105, i % 2 ? ORANYE : LAYAR, (rnd(i, 13) > 0.4 ? 1.3 : 0.05) * glow);
      // throttle levers in slotted gates
      for (let i = 0; i < 4; i++) { const x = -0.2 + i * 0.105, f = rnd(i, 14) * 0.13 - 0.1; pelat(b, [x - 0.035, -0.18, x + 0.035, 0.06], 0.005, 0.012, STEEL, { r: 0.012, n: 2, bv: 0.003, mat: BAJA }); b.addBox(x, -0.06, 0.0125, 0.013, 0.2, 0.001, GELAP, KARET); for (let j = 0; j < 5; j++) b.addBox(x + 0.024, -0.14 + j * 0.04, 0.0125, 0.011, 0.003, 0.001, KREM, KARET); strut(b, [x, f, 0.005], [x, f + 0.025, 0.09], 0.0065, mul(STEEL, 1.7), KROM, 9); b.at([x, f + 0.026, 0.096], {}, () => { b.addBevelBox(0, 0, 0, 0.042, 0.024, 0.028, i === 1 ? trim : GELAP, CAT, 0.009); }); }
      for (let i = 0; i < 4; i++) { const x = 0.24 + (i % 2) * 0.075, y = -0.03 - Math.floor(i / 2) * 0.09; muka(b, x, y, 0.006, () => b.addLathe(0, 0, [[0.017, 0, STEEL], [0.015, 0.008, mul(STEEL, 1.5)], [0, 0.009, STEEL]], 6, METAL)); strut(b, [x, y, 0.01], [x, y + (i % 3 ? 0.012 : -0.012), 0.042], 0.0045, mul(STEEL, 1.8), KROM, 8); }
    });
    // red telephone on the right: body, dial, cradle, handset, coiled cord
    b.at([0.7, top, 0.02], { ry: -0.12 }, () => {
      const PH = [0.22, 0.05, 0]; for (let i = 0; i < 4; i++) { const k = i / 4, y = i * 0.02; b.addBevelBox(0, y + 0.012, -0.012 * i, 0.23 - k * 0.05, 0.026, 0.21 - k * 0.09, mul(MERAH, 0.85 + k * 0.25), PH, 0.009); }
      b.at([0, 0.052, 0.045], { rx: -0.95 }, () => { bubutZ(b, 0, 0, 0, [[0.062, 0, mul(MERAH, 0.6)], [0.06, 0.012, GELAP], [0.03, 0.014, KREM], [0, 0.015, KREM]], 22, PH); for (let i = 0; i < 9; i++) { const a = 0.9 + i * 0.56; kancing(b, Math.cos(a) * 0.045, Math.sin(a) * 0.045, 0.0125, 0.0062, KREM); } });
      for (const s of [-1, 1]) b.addBevelBox(s * 0.062, 0.095, -0.045, 0.02, 0.04, 0.05, MERAH, PH, 0.006); b.addTube([[-0.1, 0.112, -0.045], [-0.075, 0.13, -0.045], [0, 0.137, -0.045], [0.075, 0.13, -0.045], [0.1, 0.112, -0.045]], [0.015, 0.0165, 0.0145, 0.0165, 0.015], MERAH, PH, 12); for (const s of [-1, 1]) b.at([s * 0.105, 0.1, -0.045], { rz: s * 0.25 }, () => b.addLathe(0, 0, [[0.02, -0.018, mul(MERAH, 0.5)], [0.031, -0.016, MERAH], [0.029, 0.006, mul(MERAH, 1.2)], [0.012, 0.018, MERAH], [0, 0.019, MERAH]], 16, PH));
      const cord = []; for (let i = 0; i <= 90; i++) { const f = i / 90, a = f * 15 * Math.PI * 2; cord.push([-0.105 - 0.05 * Math.sin(f * Math.PI) + Math.cos(a) * 0.006, 0.085 * (1 - f) ** 2 + 0.008 + Math.sin(a) * 0.006, -0.045 + 0.13 * f]); } b.addTube(cord, 0.0026, mul(MERAH, 0.6), PH, 4);
    });
    b.at([0.93, top, 0.17], {}, () => { b.addLathe(0, 0, [[0.03, 0, KREM], [0.036, 0.004, KREM], [0.036, 0.085, mul(KREM, 1.1)], [0.032, 0.086, KREM], [0.031, 0.065, [0.09, 0.045, 0.02]], [0, 0.065, [0.09, 0.045, 0.02]]], 18, [0.3, 0, 0]); b.addTube(lengkung([0.036, 0.045, 0], 0.024, [0, 1, 0], [1, 0, 0], 0.1, 3.04, 8), 0.0055, KREM, [0.3, 0, 0], 7); });
  });
  // upright screen bank leaning back
  b.at([0, 1.23, -0.27], { rx: -0.14 }, () => {
    b.addBevelBox(0, 0, -0.06, W - 0.06, 0.8, 0.22, col, CAT, 0.025); const z = 0.052; pelat(b, [-W / 2 + 0.07, -0.33, W / 2 - 0.07, 0.35], z - 0.01, z, lo, { r: 0.03, n: 3, bv: 0.004 });
    layar(b, -0.66, 0.05, z + 0.012, 0.5, 0.36, 0, glow, LAYAR, 1); layar(b, 0, 0.05, z + 0.012, 0.52, 0.42, 2, glow, LAYAR, 2); layar(b, 0.66, 0.05, z + 0.012, 0.5, 0.36, 1, glow, LAYAR, 3);
    for (const x of [-0.66, 0.66]) for (let i = 0; i < 6; i++) kancing(b, x - 0.2 + i * 0.08, -0.245, z, 0.0115, i % 3 === 1 ? ORANYE : i % 3 ? KREM : LAYAR, (i % 3 === 2 ? 0 : rnd(i, x) > 0.35 ? 1.2 : 0.06) * glow); for (const s of [-1, 1]) for (const y of [-0.3, 0.32]) baut(b, s * (W / 2 - 0.1), y, z, 0.0105);
    sablon(b, 'B-01', -0.07, -0.29, z + 0.001, 0.045, KREM); b.addBevelBox(0, 0.405, -0.03, W - 0.02, 0.03, 0.26, trim, CAT, 0.01);
    for (const x of jarak(-0.8, 0.8, 0.2)) b.addBevelBox(x, 0.1, -0.172, 0.13, 0.4, 0.008, GELAP, KARET, 0.003);
  });
}

/** Folding table with two benches, a pot, plates, mugs and a lantern. */
export function mejaMakan(b, { col = [0.36, 0.23, 0.12], glow = 1 } = {}) {
  const WOOD = [0.7, 0, 0, 'kayu'], leg = [0.13, 0.17, 0.18], H = 0.74;
  const top = (y, d, z, n, th) => { for (let i = 0; i < n; i++) b.addBevelBox((rnd(i, n) - 0.5) * 0.006, y - th / 2, z + ((i + 0.5) / n - 0.5) * d, 1.62, th, d / n - 0.005, mul(col, 0.8 + rnd(i, n + 2) * 0.4), WOOD, 0.006); for (const s of [-1, 1]) { b.addBevelBox(s * 0.815, y - th / 2, z, 0.022, th + 0.008, d + 0.01, STEEL, BAJA, 0.005); b.addBevelBox(s * 0.6, y - th - 0.014, z, 0.045, 0.026, d - 0.05, leg, CAT, 0.005); } };
  top(H, 0.68, 0, 6, 0.032); for (const s of [-1, 1]) { for (const e of [-1, 1]) { b.addTube([[s * 0.6 + e * 0.013, H - 0.045, -e * 0.27], [s * 0.6 + e * 0.013, 0.02, e * 0.27]], 0.0145, leg, CAT, 10); b.at([s * 0.6, 0.014, e * 0.27], {}, () => b.addBevelBox(0, 0, 0, 0.055, 0.028, 0.045, GELAP, KARET, 0.008)); } b.at([s * 0.6, 0.375, 0], { ry: Math.PI / 2 }, () => b.addCylinder(0, 0, 0, 0.012, 0.075, 'z', STEEL, METAL, 10)); strut(b, [s * 0.6, 0.55, 0.13], [s * 0.18, H - 0.045, 0.13], 0.0095, STEEL, BAJA, 7); } strut(b, [-0.6, 0.2, -0.13], [0.6, 0.2, -0.13], 0.011, leg, CAT, 8);
  for (const z of [-0.6, 0.6]) { top(0.44, 0.27, z, 3, 0.028); for (const s of [-1, 1]) { b.addTube([[s * 0.6, 0.4, z - 0.1], [s * 0.6, 0.06, z - 0.12], [s * 0.6, 0.025, z - 0.1], [s * 0.6, 0.02, z + 0.1], [s * 0.6, 0.06, z + 0.12], [s * 0.6, 0.4, z + 0.1]], 0.013, leg, CAT, 9); strut(b, [s * 0.6, 0.22, z], [s * 0.25, 0.4, z], 0.0085, STEEL, BAJA, 7); } }
  // pot with lid, on a woven mat
  const P = [0.12, 0.24, 0.24], E = [0.22, 0.12, 0]; b.addLathe(0.05, -0.02, [[0.15, H, [0.40, 0.27, 0.12]], [0.15, H + 0.008, [0.46, 0.32, 0.15]], [0, H + 0.009, [0.42, 0.28, 0.13]]], 24, KAIN);
  b.addLathe(0.05, -0.02, [[0.11, H + 0.008, GELAP], [0.128, H + 0.02, mul(P, 0.7)], [0.13, H + 0.05, P], [0.13, H + 0.145, mul(P, 1.15)], [0.137, H + 0.15, STEEL], [0.137, H + 0.158, mul(STEEL, 1.6)], [0.128, H + 0.162, P], [0.09, H + 0.184, mul(P, 1.2)], [0.02, H + 0.194, P], [0.012, H + 0.205, GELAP], [0.024, H + 0.215, GELAP], [0.022, H + 0.23, GELAP], [0, H + 0.233, GELAP]], 30, E); for (const s of [-1, 1]) b.addTube([[0.05 + s * 0.126, H + 0.12, -0.05], [0.05 + s * 0.17, H + 0.125, -0.045], [0.05 + s * 0.17, H + 0.125, 0.005], [0.05 + s * 0.126, H + 0.12, 0.01]], 0.0075, GELAP, KARET, 8);
  // places: enamel plate with food, spoon, mug
  for (const [i, [x, z]] of [[-0.42, 0.2], [0.42, 0.2], [-0.34, -0.21], [0.45, -0.2]].entries()) {
    b.at([x + (rnd(i, 2) - 0.5) * 0.05, H, z], { ry: rnd(i, 3) * 0.8 - 0.4 + (z < 0 ? Math.PI : 0) }, () => {
      b.addLathe(0, 0, [[0.055, 0, KREM], [0.075, 0.004, KREM], [0.105, 0.018, mul(KREM, 1.15)], [0.108, 0.021, [0.05, 0.12, 0.2]], [0.103, 0.021, KREM], [0.072, 0.008, mul(KREM, 1.1)], [0, 0.007, KREM]], 26, E);
      if (i < 3) { b.addSphere(-0.015, 0.012, -0.01, 0.045, 0.026, 0.04, [0.66, 0.62, 0.52], [0.9, 0, 0, 'plester'], 12, 7); b.addSphere(0.038, 0.012, 0.012, 0.024, 0.014, 0.028, [0.38, 0.15, 0.04], CAT, 9, 6); for (let k = 0; k < 3; k++) b.addSphere(0.02 - k * 0.012, 0.014, 0.042, 0.012, 0.009, 0.009, [0.13, 0.27, 0.05], CAT, 7, 5); }
      b.addTube([[0.135, 0.005, 0.07], [0.137, 0.01, 0.0], [0.135, 0.006, -0.035]], [0.0045, 0.003, 0.003], mul(STEEL, 2), KROM, 6); b.addSphere(0.135, 0.007, -0.055, 0.015, 0.005, 0.022, mul(STEEL, 2), KROM, 10, 6);
    });
    b.at([x + (x < 0 ? -0.15 : 0.17), H, z - Math.sign(z) * 0.06], { ry: rnd(i, 5) * 6 }, () => { const c = [TEAL, KUNING, KREM, TEAL][i]; b.addLathe(0, 0, [[0.032, 0, c], [0.036, 0.004, c], [0.036, 0.074, mul(c, 1.2)], [0.0365, 0.077, GELAP], [0.033, 0.077, c], [0.032, 0.05, [0.08, 0.04, 0.02]], [0, 0.05, [0.08, 0.04, 0.02]]], 18, E); b.addTube(lengkung([0.036, 0.04, 0], 0.02, [0, 1, 0], [1, 0, 0], 0.1, 3.04, 7), 0.0045, c, E, 6); });
  }
  kaleng(b, -0.1, H, 0.2, 0.04, 0.1, 3);
  // storm lantern
  b.at([-0.13, H, -0.13], { ry: 0.4 }, () => { const c = mul(KUNING, 0.8); b.addLathe(0, 0, [[0.06, 0, mul(c, 0.6)], [0.07, 0.006, c], [0.07, 0.045, mul(c, 1.2)], [0.05, 0.062, c], [0.034, 0.07, STEEL], [0.034, 0.085, STEEL]], 22, CAT); b.addLathe(0, 0, [[0.034, 0.085, ORANYE], [0.05, 0.115, mix(ORANYE, [1, 0.9, 0.7], 0.5)], [0.05, 0.145, ORANYE], [0.032, 0.18, mul(ORANYE, 0.8)]], 20, [0.15, 0, 1.6 * glow]); b.addLathe(0, 0, [[0.036, 0.178, STEEL], [0.04, 0.2, c], [0.062, 0.206, c], [0.03, 0.232, mul(c, 1.2)], [0.03, 0.25, c], [0.036, 0.252, c], [0, 0.264, c]], 20, CAT); for (const s of [-1, 1]) b.addTube([[s * 0.062, 0.03, 0], [s * 0.078, 0.06, 0], [s * 0.074, 0.17, 0], [s * 0.05, 0.215, 0]], 0.0065, c, CAT, 8); for (const y of [0.115, 0.148]) b.addLathe(0, 0, [[0.053, y - 0.0018, STEEL], [0.056, y, STEEL], [0.053, y + 0.0018, STEEL]], 20, METAL); b.addTube(lengkung([0, 0.2, 0], 0.078, [1, 0, 0], [0, 1, 0.25], 0.05, Math.PI - 0.05, 12), 0.0032, mul(STEEL, 1.5), METAL, 6); });
}
