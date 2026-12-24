// Skeleton and skin tools shared by every four-legged animal (hewan_kit.js). Animals face +x and stand on y = 0.
// Feet are planted by inverse kinematics: during stance a foot moves back exactly as fast as the body moves forward, so it never slides.
import { mat4 } from '../../engine/math.js';
import { xform } from './life.js';

const TAU = Math.PI * 2, fr = (v) => v - Math.floor(v), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const halus = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/** Distance to a list of tapered capsules [ax, ay, az, ra, bx, by, bz, rb] melted into each other over k metres. */
const jarakOtot = (K, k) => (x, y, z) => {
  let d = 9;
  for (const [ax, ay, az, ra, bx, by, bz, rb] of K) {
    const ux = bx - ax, uy = by - ay, uz = bz - az, h = clamp(((x - ax) * ux + (y - ay) * uy + (z - az) * uz) / (ux * ux + uy * uy + uz * uz || 1));
    const e = Math.hypot(x - ax - ux * h, y - ay - uy * h, z - az - uz * h) - ra - (rb - ra) * h, m = Math.max(k - Math.abs(d - e), 0) / k;
    d = Math.min(d, e) - m * m * k * 0.25;
  }
  return d;
};

/**
 * One smooth skin over muscles. c = a point inside, S = rough half sizes, otot = capsules (z may be listed once: use `cermin` for both sides).
 * col(x, y, z) = colour, relief(x, y, z) = metres added for fur or folds.
 */
export function kulit(b, { c = [0, 0, 0], S, otot, k = 0.05, pipih = 1, col, relief = null, segs = 48, rings = 32, mat = [0.72, 0, 0, 'polos'] }) {
  const D = jarakOtot(otot, k), f = (x, y, z) => D(x, y, z / pipih) - (relief ? relief(x, y, z) : 0);
  b.at(c, { s: S }, () => b.addGlobe(0, 0, 0, 1, (la, lo, d) => {
    const P = (t) => [c[0] + d[0] * S[0] * t, c[1] + d[1] * S[1] * t, c[2] + d[2] * S[2] * t];
    let lo1 = 0.02, hi = 2.2;
    for (let t = 2.2; t > 0.02; t -= 0.06) if (f(...P(t)) < 0) { lo1 = t; hi = t + 0.06; break; }
    for (let i = 0; i < 9; i++) { const m = (lo1 + hi) / 2; if (f(...P(m)) < 0) lo1 = m; else hi = m; }
    return { h: lo1 - 1, col: col(...P(lo1)) };
  }, segs, rings, mat));
}
/** Muscles on both sides of the body. */
export const cermin = (...K) => K.flatMap((m) => [m, m.map((v, i) => (i === 2 || i === 6 ? -v : v))]);

/** Lock of fur: a short curved tapering strand from p along d. */
export const jumbai = (b, p, d, r, col, tip = col, turun = 0.25) => { const q = (u) => [p[0] + d[0] * u, p[1] + d[1] * u - turun * Math.hypot(...d) * u * u, p[2] + d[2] * u], mixT = col.map((v, i) => (v + tip[i]) / 2); b.addTube([p, q(0.25), q(0.6), q(1)], [r * 0.25, r, r * 0.72, 0.0005], [col, col, mixT, tip], [0.8, 0, 0, 'polos'], 6); };

/** Two bones from hip to ankle. bend +1 = middle joint toward +x. Returns the rz of both bones (0 = straight down). */
function duaTulang(hx, hy, ax, ay, A, B, bend) {
  const dx = ax - hx, dy = ay - hy, d = clamp(Math.hypot(dx, dy), Math.abs(A - B) + 1e-4, A + B - 1e-4), dir = Math.atan2(dx, -dy);
  const up = dir + bend * Math.acos(clamp((A * A + d * d - B * B) / (2 * A * d), -1, 1));
  return [up, Math.atan2(ax - hx - Math.sin(up) * A, -(ay - hy + Math.cos(up) * A))];
}

// [order around the cycle] back-left, front-left, back-right, front-right
const GAIT = { jalan: { duty: 0.64, fase: [0, 0.22, 0.5, 0.72] }, lari: { duty: 0.25, fase: [0, 0.52, 0.10, 0.62] } };

/**
 * cfg: { H pivot height, bahu/pinggul [x, y, z] joints from the pivot, depan/belakang bone lengths [3] , kaki sole height, tapak [front x, back x],
 *   leher [x, y] base, Ln neck length, miring neck lean, kepalaMiring, ekor [x, y], Le tail part, ekorSudut, telinga [x, y, z],
 *   langkah { jalan, lari } metres per cycle, angkat { jalan, lari }, laju { jalan, lari }, duduk, makan }
 * Returns [[part, chain]], every chain relative to the ground point under the animal.
 */
export function susun(cfg, pose = {}) {
  const { aksi = 'diam', t = 0, tunduk = 0, toleh = 0, telinga = 0 } = pose, gait = GAIT[aksi], duduk = aksi === 'duduk', makan = aksi === 'makan', lari = aksi === 'lari';
  const v = pose.laju ?? cfg.laju[aksi] ?? 0, L = cfg.langkah[aksi] || 1, fase = gait ? (pose.jarak ?? t * v) / L / (pose.skala ?? 1) + (pose.mula ?? 0) : 0, w = fase * TAU, h = cfg.H, napas = Math.sin(t * (duduk ? 2.0 : 1.7)) * 0.0035 * h;
  // body: height, pitch
  let y = h + napas, pitch = 0, x = 0;
  if (aksi === 'jalan') { y = h * (0.968 + 0.008 * Math.cos(2 * w + 0.6)); pitch = 0.018 * Math.sin(2 * w); }
  if (lari) { y = h * (0.945 + 0.045 * Math.sin(w - 0.6)); pitch = 0.13 * Math.sin(w + 0.9); }
  if (makan) { pitch = -cfg.makan.pitch; y = h * cfg.makan.y; }
  if (duduk) { pitch = cfg.duduk.pitch; y = cfg.duduk.y + napas; x = cfg.duduk.x; }
  const c = Math.cos(pitch), s = Math.sin(pitch), W = (p) => [x + p[0] * c - p[1] * s, y + p[0] * s + p[1] * c], root = [[x, y, 0], { rz: pitch }], out = [['badan', [root]]];
  // legs
  [['belakang', 1, 0], ['depan', 1, 1], ['belakang', -1, 2], ['depan', -1, 3]].forEach(([jenis, sisi, i]) => {
    const dp = jenis === 'depan', B = cfg[jenis], J = dp ? cfg.bahu : cfg.pinggul, [jx, hy] = W(J), diamX = dp ? cfg.tapak[0] : cfg.tapak[1];
    let fx = diamX + (gait ? 0 : sisi * (dp ? 0.02 : -0.05) * h), fy = 0, cAng = dp ? 0.02 : 0.10, toe = 0;
    if (gait) {
      const u = fr(fase + gait.fase[i]), S = L * gait.duty, n = u / gait.duty;
      if (u < gait.duty) { fx = diamX + S * (0.5 - n) + (dp ? 0.0 : -0.02) * h; cAng += Math.atan2(diamX - fx, h) * (dp ? 1.0 : 0.95); toe = 0; } else {
        const q = (u - gait.duty) / (1 - gait.duty), e = q * q * (3 - 2 * q), up = Math.sin(Math.PI * Math.min(1, q * 1.02)) ** 0.9;
        fx = diamX + S * (e - 0.5) + (dp ? 0.0 : -0.02) * h; fy = cfg.angkat[aksi] * up * (dp ? 1 : 0.85); cAng += Math.atan2(diamX - fx, h) + up * (dp ? 1.05 : 0.55) * (lari ? 1.2 : 0.8); toe = -up * 0.9 * (1 - q * 0.7);
      }
    }
    const hx = jx + (gait ? (fx - diamX) * (dp ? 0.36 : 0.16) : 0); // the shoulder blade glides along the ribs, which lengthens the reach
    if (makan) fx += (dp ? sisi * 0.10 + 0.05 : -0.02) * h;
    if (duduk) { if (dp) { fx = jx + cfg.duduk.depan; cAng = 0.03; } else { fx = jx + cfg.duduk.belakang; cAng = -1.46; } }
    const ay = fy + cfg.kaki, jauh = (B[0] + B[1]) * 0.992, lebih = (a) => Math.hypot(fx + Math.sin(a) * B[2] - hx, ay + Math.cos(a) * B[2] - hy) > jauh;
    if (lebih(cAng)) { const lurus = Math.atan2(hx - fx, hy - ay); let a = 0, z = 1; for (let i = 0; i < 12; i++) { const m = (a + z) / 2; if (lebih(cAng + (lurus - cAng) * m)) a = m; else z = m; } cAng += (lurus - cAng) * z; } // stretch the leg instead of dragging the foot
    const bx = fx + Math.sin(cAng) * B[2], by = ay + Math.cos(cAng) * B[2], [a1, a2] = duaTulang(hx, hy, bx, by, B[0], B[1], dp ? -1 : 1);
    const z = J[2] * sisi * (duduk ? 1.25 : 1), k = { s: [1, 1, sisi] }, joint = (px, py, rz) => [[px, py, z], { rz, ...k }];
    const kx = hx + Math.sin(a1) * B[0], ky = hy - Math.cos(a1) * B[0], ex = kx + Math.sin(a2) * B[1], ey = ky - Math.cos(a2) * B[1];
    out.push([`${jenis}1`, [joint(hx, hy, a1)]], [`${jenis}2`, [joint(kx, ky, a2)]], [`${jenis}3`, [joint(ex, ey, -cAng)]], [dp ? 'kaki' : 'kaki_b', [joint(ex - Math.sin(cAng) * B[2], ey - Math.cos(cAng) * B[2], toe)]]);
  });
  // neck and head: the head keeps its own angle to the horizon, whatever the neck does
  const Mk = cfg.makan || {}, ayun = aksi === 'jalan' ? 0.05 * Math.sin(2 * w + 1) : lari ? 0.10 * Math.sin(w + 2.4) : 0.012 * Math.sin(t * 0.9);
  const kunyah = makan ? Math.sin(t * 7) * 0.022 + Math.sin(t * 1.3) * 0.05 : 0;
  const n = (makan ? Mk.leher : duduk ? cfg.duduk.leher : cfg.miring + (lari ? 0.32 : 0) + tunduk * 0.75) + ayun + (duduk ? tunduk * 0.35 : 0) + kunyah * 0.4;
  const hp = (makan ? Mk.kepala : cfg.kepalaMiring - tunduk * (duduk ? 0.5 : 0.55) + (lari ? 0.12 : 0)) - ayun * 0.4 + kunyah, yaw = -toleh * 0.95;
  const leher = [root, [[...cfg.leher, 0], { rz: -pitch }], [[0, 0, 0], { ry: yaw * 0.45, rz: -n }]], kepala = [...leher, [[0, cfg.Ln, 0], { rz: n }], [[0, 0, 0], { ry: yaw * 0.6, rz: hp, rx: (pose.miring ?? 0) * 0.35 }]];
  out.push(['leher', leher], ['kepala', kepala]);
  const kedut = (o) => { const q = fr(t * 0.23 + o); return q < 0.05 ? Math.sin((q / 0.05) * Math.PI) * 0.45 : 0; };
  for (const sisi of [-1, 1]) out.push(['telinga', [...kepala, [[cfg.telinga[0], cfg.telinga[1], cfg.telinga[2] * sisi], { s: [1, 1, sisi], rz: (lari ? 0.45 : 0) - telinga * 0.35 + kedut(sisi * 0.31 + 0.5), rx: telinga * 0.25 * sisi }]]]);
  // tail: ekor 0 = hanging, 1 = up and wagging
  const ek = pose.ekor ?? (lari ? 0.55 : 0.12), kibas = Math.sin(t * (4 + ek * 7)) * (0.08 + ek * 0.5) * (cfg.kibas ?? 1), e0 = [[...cfg.ekor, 0], { rz: -pitch }], turun = duduk ? cfg.duduk.ekor : cfg.ekorSudut - ek * cfg.ekorNaik;
  out.push(['ekor1', [root, e0, [[0, 0, 0], { rz: turun, ry: kibas }]]], ['ekor2', [root, e0, [[0, 0, 0], { rz: turun, ry: kibas }], [[-cfg.Le, 0, 0], { rz: duduk ? -0.05 : -0.25 - ek * 0.3, ry: kibas * 0.8 }]]]);
  return { out, kepala };
}

export const rantai = (base, chain) => chain.reduce((m, [p, o]) => mat4.multiply(m, xform(p, o || {})), base);
export const tanam = (b, chain, fn, i = 0) => (i === chain.length ? fn() : b.at(chain[i][0], chain[i][1] || {}, () => tanam(b, chain, fn, i + 1)));
