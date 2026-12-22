// Blast door of the bunker: frame, leaf, hand wheel and sliding lock bolts. The hero object: built for close-ups.
// Real parts: anchored frame, stepped rebate with rubber seat, two-step leaf (cover plate + plug), ribs, strap hinges, gear housing,
// hand wheel, carrier bar with five lock bolts, guide blocks, armoured peephole, warning stripes, worn paint.
import { mat4 } from '../../engine/math.js';
import { xform } from './life.js';
import { METAL, mul, mix, rnd, strut } from './parts.js';
import { STEEL, TEAL, KUNING, KARAT, GELAP, CAT, BAJA, KROM, KARET, outline, loft, cap, pelat, bingkai, muka, samping, baut, keling, jarak, belang, noda, lecet, sablon, roda } from './bunker_kit.js';

const W0 = 2.4, H0 = 2.7, SIDE = 0.25, SILL = 0.10, FRONT = 0.24, SEAT = 0.045, BACK = -0.35;
const T1 = 0.20, T2 = 0.33, INSET = 0.13, TRAVEL = 0.10; // leaf: depth of the cover plate, total depth, step of the plug, travel of the bolts
/** Frame w, h -> hinge position [x, y, z] in the space of the frame. The leaf measures (w - 0.5) x (h - 0.4). */
export const engselPintu = ({ w = W0, h = H0 } = {}) => [-w / 2 + SIDE, SILL, 0.26];
export const PINTU_ENGSEL = engselPintu();
const rodaDi = (w, h) => [w * 0.5 + 0.06, h * 0.51, 0.2];
/** Centre of the hand wheel in the space of the (standard) leaf. */
export const PINTU_RODA = rodaDi(1.9, 2.3);
const hingeY = (h) => [h * 0.185, h * 0.825], boltY = (h) => [0.13, 0.32, 0.51, 0.69, 0.88].map((f) => h * f);

/** Steel frame with stepped opening, facing +z. leaf: true = the closed leaf is part of it. */
export function pintuBaja(b, { w = W0, h = H0, col = TEAL, trim = KUNING, leaf = true } = {}) {
  const st = mix(mul(col, 0.7), STEEL, 0.55), [hx, hy, hz] = engselPintu({ w, h }), lw = w - 0.5, lh = h - 0.4, N = 6;
  const O = outline(-w / 2, 0, w / 2, h, 0.015, N), O1 = outline(-w / 2 + 0.018, 0.018, w / 2 - 0.018, h - 0.018, 0.01, N);
  const g = 0.02, R = outline(hx - g + 0.01, hy - g, hx + lw + g, hy + lh + g, 0.15, N), R1 = outline(hx - g - 0.002, hy - g - 0.012, hx + lw + g + 0.012, hy + lh + g + 0.012, 0.162, N);
  const In = outline(hx + 0.115, hy + 0.07, hx + lw - 0.1, hy + lh - 0.1, 0.1, N), In1 = outline(hx + 0.1, hy + 0.055, hx + lw - 0.085, hy + lh - 0.085, 0.11, N);
  loft(b, O, BACK, O, FRONT - 0.018, 1, 0, mul(st, 0.8)); loft(b, O, FRONT - 0.018, O1, FRONT, 1, 1, mul(st, 1.3)); loft(b, O1, FRONT, R1, FRONT, 0, 1, st);
  loft(b, R1, FRONT, R, FRONT - 0.012, -1, 1, mul(st, 1.5), BAJA); loft(b, R, FRONT - 0.012, R, SEAT, -1, 0, mul(STEEL, 0.75), BAJA); loft(b, R, SEAT, In1, SEAT, 0, 1, mul(STEEL, 0.6), BAJA);
  loft(b, In1, SEAT, In, SEAT - 0.015, -1, 1, mul(STEEL, 1.2), BAJA); loft(b, In, SEAT - 0.015, In, BACK, -1, 0, mul(st, 0.7)); loft(b, O, BACK, In, BACK, 0, -1, mul(st, 0.8));
  // rubber seat, just in front of the step
  bingkai(b, [hx + 0.03, hy + 0.015, hx + lw - 0.02, hy + lh - 0.02], [hx + 0.06, hy + 0.04, hx + lw - 0.05, hy + lh - 0.05], SEAT, SEAT + 0.012, GELAP, { r: 0.13, ri: 0.11, n: N, mat: KARET, bv: 0.004 });
  // warning stripes along the opening, then the anchor bolts outside them
  const xl = hx - g - 0.02, xr = hx + lw + g + 0.02, yt = hy + lh + g + 0.02, z = FRONT + 0.0015;
  belang(b, xl - 0.075, 0.03, xl, yt + 0.075, z, { seed: 1, col: trim }); belang(b, xr, 0.03, xr + 0.075, yt + 0.075, z, { seed: 2, col: trim }); belang(b, xl, yt, xr, yt + 0.075, z, { seed: 3, col: trim });
  for (const y of jarak(0.14, h - 0.09, 0.31)) for (const x of [-w / 2 + 0.065, w / 2 - 0.065]) { baut(b, x, y, FRONT, 0.024); if (rnd(y * 9, x) > 0.35) noda(b, x, y - 0.03, FRONT + 0.001, 0.045, Math.min(y - 0.05, 0.12 + rnd(y * 7, 2) * 0.12), KARAT, st, { seed: y * 10 }); }
  for (const x of jarak(-w / 2 + 0.36, w / 2 - 0.36, 0.42)) if (Math.abs(x) > 0.28) baut(b, x, h - 0.09, FRONT, 0.024);
  pelat(b, [-0.24, h - 0.175, 0.24, h - 0.045], FRONT, FRONT + 0.012, mul(GELAP, 1.6), { r: 0.012, n: 2, bv: 0.004 }); sablon(b, 'B-01', -0.125, h - 0.148, FRONT + 0.0135, 0.075, [0.72, 0.70, 0.60]); for (const x of [-0.215, 0.215]) keling(b, x, h - 0.11, FRONT + 0.012, 0.009);
  // keeper pockets that take the lock bolts
  for (const y of boltY(lh)) samping(b, hx + lw + g, hy + y, hz - 0.1, -1, () => b.addLathe(0, 0, [[0.068, 0, STEEL], [0.068, 0.006, mul(STEEL, 1.4)], [0.05, 0.007, GELAP], [0, 0.0072, [0.006, 0.006, 0.007]]], 18, METAL));
  // hinge: fixed knuckles above and below the leaf knuckle, bolted straps on the jamb
  for (const y of hingeY(lh)) {
    for (const s of [-1, 1]) { b.addLathe(hx, hz, [[0.058, hy + y + s * 0.175 - 0.065, mul(st, 0.6)], [0.072, hy + y + s * 0.175 - 0.055, st], [0.072, hy + y + s * 0.175 + 0.055, mul(st, 1.3)], [0.058, hy + y + s * 0.175 + 0.065, st], [0, hy + y + s * 0.175 + 0.066, st]], 20, CAT); b.addBevelBox(hx - 0.105, hy + y + s * 0.175, FRONT + 0.022, 0.2, 0.11, 0.055, st, CAT, 0.01); baut(b, hx - 0.155, hy + y + s * 0.175, FRONT + 0.05, 0.018); }
    b.addLathe(hx, hz, [[0.034, hy + y + 0.235, STEEL], [0.05, hy + y + 0.245, mul(STEEL, 1.2)], [0.05, hy + y + 0.265, STEEL], [0.02, hy + y + 0.285, STEEL], [0, hy + y + 0.287, STEEL]], 16, METAL);
  }
  // door sill with tread bars; tidy welds on the back
  for (const x of jarak(hx + 0.24, hx + lw - 0.22, 0.09)) b.addBevelBox(x, hy + 0.074, (SEAT + BACK) / 2, 0.035, 0.01, 0.3, mul(STEEL, 0.9), BAJA, 0.004);
  for (const y of jarak(0.2, h - 0.2, 0.46)) for (const x of [-w / 2 + 0.09, w / 2 - 0.09]) b.at([x, y, BACK], { ry: Math.PI }, () => baut(b, 0, 0, 0, 0.02));
  if (leaf) b.at([hx, hy, hz], {}, () => pintuBajaDaun(b, { w: lw, h: lh, col, trim }));
}

/** Door leaf, separate mesh: hinge axis at the origin, leaf toward +x, front +z. wheel/bolts false = drawn as their own meshes (see PINTU). */
export function pintuBajaDaun(b, { w = 1.9, h = 2.3, col = TEAL, trim = KUNING, wheel = true, bolts = true } = {}) {
  const [cx, cy, cz] = rodaDi(w, h), lo = mul(col, 0.62), hi = mul(col, 1.25), N = 6, x0 = 0.02;
  // cover plate, machined step, plug
  pelat(b, [x0, 0, w, h], -T1, 0, col, { r: 0.13, n: N, bv: 0.016, edge: mul(STEEL, 0.9), edgeMat: BAJA });
  const P = outline(INSET, INSET, w - INSET, h - INSET, 0.09, N), Q = outline(INSET + 0.03, INSET + 0.03, w - INSET - 0.04, h - INSET - 0.03, 0.07, N);
  loft(b, P, -T1, P, -T2 + 0.05, 1, 0, mul(STEEL, 1.15), BAJA); loft(b, P, -T2 + 0.05, Q, -T2, 1, -1, mul(STEEL, 1.4), BAJA); cap(b, Q, -T2, -1, lo);
  b.at([0, 0, -T1], { ry: Math.PI }, () => bingkai(b, [-w + 0.03, 0.03, -x0 - 0.03, h - 0.03], [-w + 0.075, 0.075, -x0 - 0.075, h - 0.075], 0, 0.013, GELAP, { r: 0.1, ri: 0.07, n: N, mat: KARET, bv: 0.004 }));
  // open edge: warning stripes between two machined lips, bolt collars
  b.at([w, 0, -T1 / 2], { ry: Math.PI / 2 }, () => { belang(b, -0.062, 0.15, 0.062, h - 0.15, 0.0015, { s: 0.06, seed: 4, col: trim }); for (const x of [-0.071, 0.071]) b.addBox(x, h / 2, 0.002, 0.012, h - 0.29, 0.005, mul(STEEL, 1.5), BAJA); });
  for (const y of boltY(h)) samping(b, w, y, -0.1, 1, () => b.addLathe(0, 0, [[0.066, -0.002, STEEL], [0.066, 0.009, mul(STEEL, 1.4)], [0.05, 0.012, mul(STEEL, 0.8)], [0.046, 0.004, GELAP]], 22, METAL));
  // raised rim with bolts
  bingkai(b, [x0 + 0.025, 0.025, w - 0.025, h - 0.025], [0.13, 0.115, w - 0.115, h - 0.115], -0.002, 0.022, mul(col, 1.05), { r: 0.11, ri: 0.05, n: N });
  for (const y of jarak(0.16, h - 0.16, 0.2)) { baut(b, w - 0.07, y, 0.022, 0.0165); if (hingeY(h).every((v) => Math.abs(v - y) > 0.12)) baut(b, 0.085, y, 0.022, 0.0165); }
  for (const x of jarak(0.2, w - 0.19, 0.215)) for (const y of [0.07, h - 0.07]) baut(b, x, y, 0.022, 0.0165);
  // ribs: two girders in line with the hinges, uprights beside the gear housing
  for (const y of hingeY(h)) {
    b.addBevelBox(w / 2 + 0.02, y, 0.012, w - 0.27, 0.17, 0.028, col, CAT, 0.006); b.addBevelBox(w / 2 + 0.02, y, 0.05, w - 0.29, 0.085, 0.07, hi, CAT, 0.014);
    for (const x of jarak(0.75, w - 0.25, 0.17)) for (const s of [-1, 1]) keling(b, x, y + s * 0.064, 0.026, 0.0125, col);
    // strap hinge: tapering forged strap running into the knuckle
    const s0 = 0.105, s1 = 0.06, xe = 0.66, zt = 0.1; const A = [[0, y - s0], [xe, y - s1], [xe, y + s1], [0, y + s0]];
    b.addQuad(...A.map((p) => [...p, zt]), [0, 0, 1], mul(col, 1.12), CAT);
    A.forEach((p, i) => { const q = A[(i + 1) % 4], n = [q[1] - p[1], p[0] - q[0]], l = Math.hypot(...n); b.addQuad([...p, 0], [...q, 0], [...q, zt], [...p, zt], [n[0] / l, n[1] / l, 0], lo, CAT); });
    for (const [x, dy] of [[0.15, 0.055], [0.15, -0.055], [0.33, 0.043], [0.33, -0.043], [0.55, 0]]) baut(b, x, y + dy, zt, 0.022);
    b.addLathe(0, 0, [[0.06, y - 0.105, lo], [0.076, y - 0.095, col], [0.076, y + 0.095, hi], [0.06, y + 0.105, col], [0, y + 0.106, col]], 20, CAT);
    b.addSphere(0.0, y + 0.03, 0.078, 0.01, 0.01, 0.014, [0.5, 0.36, 0.12], METAL, 8, 5); // grease nipple
  }
  const yA = hingeY(h)[0] + 0.085, yB = hingeY(h)[1] - 0.085;
  for (const x of [w * 0.235, w * 0.70]) { b.addBevelBox(x, (yA + yB) / 2, 0.018, 0.075, yB - yA, 0.04, col, CAT, 0.01); for (const y of jarak(yA + 0.07, yB - 0.07, 0.155)) keling(b, x, y, 0.038, 0.0125, col); }
  // gear housing behind the wheel
  muka(b, cx, cy, 0, () => { b.addLathe(0, 0, [[0.235, 0, lo], [0.235, 0.028, hi], [0.225, 0.036, col], [0.17, 0.038, lo], [0.155, 0.085, hi], [0.14, 0.094, col], [0.075, 0.096, lo], [0.07, 0.12, STEEL, BAJA], [0.05, 0.122, STEEL, BAJA], [0.05, cz - 0.02, mul(STEEL, 1.2), BAJA]], 32, CAT); });
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2 + 0.2; baut(b, cx + Math.cos(a) * 0.2, cy + Math.sin(a) * 0.2, 0.036, 0.0145); }
  if (wheel) b.at([cx, cy, cz], {}, () => pintuBajaRoda(b, { col: trim }));
  // guide blocks that hold the drive rods of the bolts
  for (const y of boltY(h)) { const inRib = hingeY(h).some((v) => Math.abs(v - y) < 0.1); b.addBevelBox(w - 0.19, y, inRib ? 0.07 : 0.05, 0.1, 0.115, inRib ? 0.09 : 0.1, lo, CAT, 0.012); for (const s of [-1, 1]) baut(b, w - 0.19, y + s * 0.036, inRib ? 0.115 : 0.1, 0.0115); }
  if (bolts) pintuBajaKunci(b, { w, h });
  // armoured peephole with sliding cover
  muka(b, cx, h * 0.72, 0, () => b.addLathe(0, 0, [[0.085, 0, lo], [0.085, 0.032, hi], [0.074, 0.042, STEEL, METAL], [0.05, 0.044, mul(STEEL, 0.5), METAL], [0.046, 0.018, [0.02, 0.05, 0.05], [0.08, 0.5, 0]], [0, 0.026, [0.03, 0.08, 0.08], [0.06, 0.5, 0]]], 24, CAT));
  for (let k = 0; k < 6; k++) keling(b, cx + Math.cos(k * 1.047) * 0.063, h * 0.72 + Math.sin(k * 1.047) * 0.063, 0.042, 0.007);
  // paint: stencil, kick-plate stripes, chips where hands and boots touch, rust under the iron parts
  sablon(b, '01', w * 0.285, h * 0.236, 0.0016, 0.16, [0.62, 0.60, 0.50]);
  belang(b, 0.16, 0.135, w - 0.145, 0.27, 0.0016, { s: 0.085, seed: 5, col: trim });
  for (let i = 0; i < 9; i++) { const a = rnd(i, 3) * 6.28, d = 0.27 + rnd(i, 4) * 0.12; lecet(b, cx + Math.cos(a) * d * 0.95, cy + Math.sin(a) * d, 0.0022, 0.008 + rnd(i, 5) * 0.012, i + 1); }
  for (let i = 0; i < 12; i++) lecet(b, w - 0.036 - rnd(i, 6) * 0.02, 0.16 + (i / 12) * (h - 0.32) + rnd(i, 7) * 0.09, 0.0235, 0.007 + rnd(i, 8) * 0.011, i + 20);
  for (let i = 0; i < 9; i++) lecet(b, 0.2 + rnd(i, 9) * (w - 0.4), 0.15 + rnd(i, 10) * 0.11, 0.0034, 0.01 + rnd(i, 11) * 0.014, i + 40);
  for (const [x, y, ww, l] of [[0.33, hingeY(h)[1] - 0.09, 0.07, 0.34], [0.6, hingeY(h)[1] - 0.09, 0.05, 0.24], [cx - 0.12, cy - 0.23, 0.05, 0.26], [cx + 0.09, cy - 0.24, 0.07, 0.36], [cx - 0.02, h * 0.72 - 0.086, 0.045, 0.13], [w - 0.17, h * 0.69 - 0.06, 0.05, 0.22], [w - 0.21, h * 0.51 - 0.06, 0.04, 0.17], [0.22, hingeY(h)[1] - 0.09, 0.05, 0.42]]) noda(b, x, y, 0.0012, ww, l, KARAT, col, { seed: x * 10, k: 0.6 });
  // inside face: cross ribs, bolts and a small emergency wheel
  b.at([0, 0, -T2], { ry: Math.PI }, () => {
    for (const y of [h * 0.2, h * 0.8]) b.addBevelBox(-w / 2, y, 0.02, w - 0.4, 0.09, 0.05, col, CAT, 0.012);
    for (const x of [0.36, w - 0.36]) b.addBevelBox(-x, h / 2, 0.016, 0.08, h * 0.6 - 0.1, 0.04, col, CAT, 0.012);
    for (const y of jarak(0.22, h - 0.22, 0.31)) for (const x of [0.215, w - 0.225]) baut(b, -x, y, 0, 0.018); for (const x of jarak(0.36, w - 0.36, 0.3)) for (const y of [0.2, h - 0.2]) baut(b, -x, y, 0, 0.018);
    muka(b, -cx, cy, 0, () => b.addLathe(0, 0, [[0.15, 0, lo], [0.15, 0.03, hi], [0.1, 0.036, col], [0.06, 0.06, lo], [0.035, 0.06, STEEL, BAJA], [0.035, 0.1, STEEL, BAJA]], 26, CAT)); b.at([-cx, cy, 0.11], {}, () => roda(b, 0.19, { rim: 0.014, spokes: 4, col: STEEL, back: 0.05 }));
  });
}
/** Hand wheel alone: centre at the origin, spin about z. */
export const pintuBajaRoda = (b, { col = KUNING } = {}) => roda(b, 0.34, { rim: 0.024, spokes: 5, col, back: 0.09, dish: 0.04 });
/** Lock bolts and their drive, in the space of the leaf, fully out. Slide by -x to pull them in. */
export function pintuBajaKunci(b, { w = 1.9, h = 2.3 } = {}) {
  const ys = boltY(h), xc = w - 0.36, z = 0.06, [cx, cy] = rodaDi(w, h), r = 0.044;
  for (const y of ys) {
    samping(b, w, y, -0.1, 1, () => b.addLathe(0, 0, [[r, -0.12, mul(STEEL, 1.5)], [r, TRAVEL - 0.014, mul(STEEL, 1.8)], [r * 0.72, TRAVEL, mul(STEEL, 1.4)], [r * 0.3, TRAVEL + 0.0005, mul(STEEL, 0.6)], [0, TRAVEL - 0.006, mul(STEEL, 0.4)]], 24, KROM));
    strut(b, [xc, y, z], [w - 0.12, y, z], 0.017, mul(STEEL, 1.5), KROM, 12);
  }
  b.addBevelBox(xc, (ys[0] + ys[4]) / 2, z, 0.05, ys[4] - ys[0] + 0.09, 0.028, STEEL, BAJA, 0.007);
  for (const y of ys) { b.addBevelBox(xc, y, z + 0.012, 0.075, 0.07, 0.03, mul(STEEL, 0.8), BAJA, 0.008); baut(b, xc, y, z + 0.027, 0.0135, mul(STEEL, 1.3)); }
  for (const s of [-1, 1]) { strut(b, [cx + 0.1, cy + s * 0.075, z + 0.006], [xc, cy + s * 0.3, z + 0.006], 0.0135, mul(STEEL, 1.3), METAL, 10); baut(b, xc, cy + s * 0.3, z + 0.014, 0.015); }
}

const p3 = mat4.multiply;
/**
 * Moving door for world.animate(). Spread PINTU.meshes into the world's `meshes`, place the frame with { leaf: false } and call
 *   PINTU.draw(draw, mesh, at(x, y, z, { ry }), { buka: 0..1.9, putar: radians, kunci: 0..1 })     base = matrix of the frame prop
 * Story order: putar 0 -> 9 while kunci 1 -> 0, then buka 0 -> 1.3.
 */
export const PINTU = {
  meshes: { pintu_daun: (b) => pintuBajaDaun(b, { wheel: false, bolts: false }), pintu_roda: (b) => pintuBajaRoda(b), pintu_kunci: (b) => pintuBajaKunci(b) },
  draw(d, mesh, base, { buka = 0, putar = 0, kunci = 1 } = {}) {
    const leaf = p3(base, xform(PINTU_ENGSEL, { ry: -buka }));
    d(mesh.pintu_daun, leaf);
    d(mesh.pintu_roda, p3(leaf, xform(PINTU_RODA, { rz: -putar })));
    d(mesh.pintu_kunci, p3(leaf, xform([-(TRAVEL + 0.004) * (1 - kunci), 0, 0])));
    return leaf;
  },
};
