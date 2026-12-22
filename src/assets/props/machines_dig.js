// Crawler excavator, facing +x. Everything on the arm lives in one vertical plane: angles add up around z.
import { mat4 } from '../../engine/math.js';
import { mul, rnd } from './parts.js';
import { KUNING, BAJA, GELAP, KROM, LUMPUR, CAT, BESI, KROM_M, KARET_M, TANAH_M, ORANYE, MERAH, lerp, jepit, mesin, matriks, titik, prisma, lempeng, pita, busur, putar, pin, baut, hadap, selang, rel, kisi, lampu, noda, gumpal, belang, gundukan, tabung, batang, silinder, kabinOperator, kacaOperator } from './machines_kit.js';

// Pins [x, y]. House frame: PB boom foot, QB boom cylinder. Boom frame: SB boom cylinder, DA arm cylinder, tip = arm pin.
// Arm frame: EA arm cylinder, BC bucket cylinder, RK rocker, tip = bucket pin. Bucket frame: EB link ear, GIGI = middle of the teeth tips.
const LB = 2.75, LA = 1.7, PB = [0.5, 1.2], QB = [0.83, 0.824], SB = [1.455, 0.33], DA = [1.05, 0.9], EA = [-0.45, 0.12], BC = [0.15, 0.3], RK = [LA - 0.34, 0.05], EB = [0.02, 0.25], LINK = 0.36, GIGI = [0.92, -0.16];
const CB = [-0.02, 0.93, 0.65]; // cab, rear bottom centre in the house frame
const SIL = { boom: [0.97, 0.92, 0.07], arm: [1.38, 1.15, 0.062], bucket: [1.0, 0.86, 0.052] }; // [barrel, rod, radius]

/** Pose numbers 0..1 to real joint angles (rad): boom up from the horizon, arm down from the boom, bucket in from the arm. */
export const sudutEks = ({ boom = 0.5, arm = 0.4, bucket = 0.6 } = {}) => ({ a: lerp(-0.72, 0.95, boom), t: lerp(0.5, 2.45, arm), f: lerp(-0.6, 2.35, bucket) });
const putar2 = ([x, y], r) => [x * Math.cos(r) - y * Math.sin(r), x * Math.sin(r) + y * Math.cos(r)];

function rangka(b, { trim = GELAP, seed = 1 }) {
  const R = 0.31, X = 1.1, Y = 0.37, T = 0.06, per = 4 * X + 2 * Math.PI * R, n = 42;
  const jalur = (d) => { // point and direction on the track loop, upper run sags a little between the rollers
    d = ((d % per) + per) % per; const h = Math.PI * R;
    if (d < 2 * X) return [-X + d, Y - R, 0];
    if (d < 2 * X + h) { const a = (d - 2 * X) / R; return [X + Math.sin(a) * R, Y - Math.cos(a) * R, a]; }
    if (d < 4 * X + h) { const u = d - 2 * X - h; return [X - u, Y + R - 0.018 * Math.abs(Math.sin((u / (2 * X)) * Math.PI * 3)), Math.PI]; }
    const a = (d - 4 * X - h) / R; return [-X - Math.sin(a) * R, Y + Math.cos(a) * R, Math.PI + a];
  };
  for (const s of [-1, 1]) {
    const Z = s * 0.86;
    for (let i = 0; i < n; i++) { // shoe with grouser bars, two chain links and their pin
      const [x, y, a] = jalur(((i + 0.35) / n) * per), k = rnd(i, seed + s), c = k > 0.55 ? mul(LUMPUR, 0.7 + k * 0.5) : mul(BAJA, 0.32 + k * 0.4), m = k > 0.55 ? TANAH_M : BESI, p = per / n;
      b.at([x, y, Z], { rz: a }, () => {
        b.addBevelBox(0, -T * 0.4, 0, p * 0.93, 0.026, 0.46, c, m, 0.008);
        for (const [q, hh] of [[-0.3, 0.032], [0.12, 0.02]]) b.addBox(p * q, -T * 0.4 - 0.013 - hh / 2, 0, 0.02, hh, 0.45, mul(c, 1.25), m);
        for (const z of [-0.075, 0.075]) b.addBox(0, 0.005, z, p * 0.98, 0.055, 0.03, mul(BAJA, 0.45), BESI);
      });
    }
    // sprocket (rear) with teeth, idler (front), lower and upper rollers
    const G = Array.from({ length: 44 }, (_, i) => { const a = (i / 44) * Math.PI * 2, r = i % 4 < 2 ? R - 0.005 : R - 0.055; return [-X + Math.cos(a) * r, Y + Math.sin(a) * r]; });
    prisma(b, G, Z, 0.06, mul(BAJA, 0.8), BESI, 0.008);
    putar(b, -X, Y, Z, [[0.2, 0.0], [0.2, 0.16, KUNING], [0.13, 0.2, KUNING], [0.1, 0.235, GELAP], [0, 0.235, GELAP]], KUNING, CAT, 24, s);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; hadap(b, [-X + Math.cos(a) * 0.165, Y + Math.sin(a) * 0.165, Z + s * 0.185], s > 0 ? 'z+' : 'z-', () => baut(b, 0, 0, 0, 0.014, KROM)); }
    putar(b, X, Y, Z, [[0, -0.1], [0.2, -0.1], [R - 0.05, -0.07], [R - 0.05, -0.035], [R - 0.01, -0.035], [R - 0.01, 0.035], [R - 0.05, 0.035], [R - 0.05, 0.07], [0.22, 0.1], [0.2, 0.07], [0.12, 0.07], [0.1, 0.13], [0, 0.13]], mul(BAJA, 0.75), BESI, 26, s);
    for (let i = 0; i < 6; i++) putar(b, -0.78 + i * 0.31, Y - R + 0.115, Z, [[0, -0.13], [0.05, -0.13], [0.1, -0.1], [0.1, -0.05], [0.075, -0.05], [0.075, 0.05], [0.1, 0.05], [0.1, 0.1], [0.05, 0.13], [0, 0.13]], mul(BAJA, 0.6), BESI, 12, s);
    for (const x of [-0.35, 0.4]) pin(b, x, Y + R - 0.075, Z, 0.055, 0.2, mul(BAJA, 0.6));
    // side frame with a stepped profile, tension cover and mud
    prisma(b, [[-0.95, 0.24], [0.9, 0.24], [0.98, 0.33], [0.98, 0.42], [0.72, 0.52], [-0.72, 0.52], [-0.95, 0.44]], Z - s * 0.015, 0.2, trim === GELAP ? mul(GELAP, 1.5) : trim, CAT, 0.02);
    hadap(b, [0, 0, Z + s * 0.086], s > 0 ? 'z+' : 'z-', () => { b.addBevelBox(s * 0.35, 0.39, 0, 0.36, 0.13, 0.02, KUNING, CAT, 0.008); for (const x of [0.2, 0.5]) baut(b, s * x, 0.39, 0.015); for (let i = 0; i < 5; i++) noda(b, s * (-0.75 + i * 0.36), 0.3 + rnd(i, seed) * 0.12, 0.008, 0.1, seed + i * 3 + s); });
    for (let i = 0; i < 7; i++) gumpal(b, -0.9 + i * 0.3 + rnd(i, seed) * 0.1, 0.51, Z + (rnd(i, 4) - 0.5) * 0.12, 0.035 + rnd(i, 9) * 0.035, seed + i + s);
    // X frame legs from the centre to the side frames
    for (const e of [-1, 1]) lempeng(b, [[e * 0.12, s * 0.2], [e * 0.45, s * 0.25], [e * 0.72, s * 0.78], [e * 0.34, s * 0.78]], 0.34, 0.54, mul(GELAP, 1.4), CAT, 0.02);
    b.addBevelBox(0, 0.52, s * 1.075, 0.42, 0.03, 0.05, GELAP, CAT, 0.008);
  }
  b.addBevelBox(0, 0.45, 0, 0.95, 0.24, 0.72, mul(GELAP, 1.4), CAT, 0.04);
  for (const e of [-1, 1]) hadap(b, [e * 0.475, 0.46, 0], e > 0 ? 'x+' : 'x-', () => { b.addBevelBox(0, 0, 0.01, 0.4, 0.14, 0.02, BAJA, CAT, 0.008); noda(b, 0.12, -0.03, 0.022, 0.09, seed); });
  // slewing ring with bolts and gear teeth
  b.addLathe(0, 0, [[0.56, 0.56, GELAP], [0.56, 0.63, GELAP], [0.52, 0.63, BAJA], [0.52, 0.73, BAJA], [0.6, 0.73, GELAP], [0.6, 0.8, GELAP], [0, 0.8, GELAP]], 36, BESI);
  for (let i = 0; i < 20; i++) { const a = (i / 20) * 6.283; b.addCylinder(Math.cos(a) * 0.54, 0.64, Math.sin(a) * 0.54, 0.014, 0.025, 'y', KROM, BESI, 6); }
}

function rumah(b, { col = KUNING, trim = GELAP, seed = 1 }) {
  const D = mul(col, 0.82);
  lempeng(b, [[-1.2, -0.92], [0.7, -0.92], [0.88, -0.75], [0.88, 0.9], [0.8, 0.98], [-1.2, 0.98]], 0.79, 0.93, GELAP, CAT, 0.025); // deck
  // counterweight: rounded in plan, chamfered, warning stripes, lifting eyes
  const cw = [[-1.02, -0.97], ...busur(-0.98, -0.55, 0.52, Math.PI * 1.42, Math.PI, 7), ...busur(-0.98, 0.55, 0.52, Math.PI, Math.PI * 0.58, 7), [-1.02, 1.0]];
  lempeng(b, cw, 0.8, 1.44, col, CAT, 0.05); lempeng(b, cw.map(([x, z]) => [x * 0.985 + 0.0, z * 0.97]), 1.44, 1.5, GELAP, CAT, 0.01);
  hadap(b, [-1.5, 1.0, 0], 'x-', () => { belang(b, 0, 0.0, 0.004, 1.0, 0.16, 9, col, GELAP); for (const s of [-1, 1]) { b.addBevelBox(s * 0.36, 0.27, 0.0, 0.2, 0.09, 0.03, GELAP, CAT, 0.01); lampu(b, s * 0.4, 0.27, 0.01, 0.03, MERAH, 0.7); lampu(b, s * 0.31, 0.27, 0.01, 0.03, ORANYE, 0.4); } b.addBevelBox(0, 0.28, 0, 0.24, 0.1, 0.016, mul(col, 0.4), CAT, 0.006); });
  for (const s of [-1, 1]) prisma(b, pita(busur(-1.2, 1.49, 0.07, 0, Math.PI, 8), 0.028), s * 0.5, 0.03, BAJA, BESI, 0.004);
  // engine bay: hood with panel gaps, louvres on both sides, grab handles, exhaust, air filter
  prisma(b, [[-1.02, 0.92], [-0.16, 0.92], [-0.16, 1.5], [-0.24, 1.58], [-1.0, 1.58], [-1.02, 1.55]], 0.0, 1.86, col, CAT, 0.035);
  for (const s of [-1, 1]) hadap(b, [0, 0, s * 0.93], s > 0 ? 'z+' : 'z-', () => {
    for (const x of [-0.6, -0.2]) b.addBox(s * x, 1.24, 0.001, 0.01, 0.56, 0.005, mul(col, 0.2), CAT);
    kisi(b, s * -0.82, 1.26, 0.0, 0.32, 0.38, 8); kisi(b, s * -0.4, 1.38, 0.0, 0.3, 0.16, 4);
    b.addBevelBox(s * -0.3, 1.18, 0.012, 0.09, 0.03, 0.025, GELAP, CAT, 0.006); b.addBox(s * -0.4, 1.05, 0.002, 0.3, 0.07, 0.006, trim, CAT);
    noda(b, s * -0.95, 0.98, 0.005, 0.09, seed + s); noda(b, s * -0.5, 0.97, 0.005, 0.07, seed + 4 + s);
  });
  b.addBevelBox(-0.62, 1.6, 0.0, 0.62, 0.05, 1.1, D, CAT, 0.018); b.addBox(-0.62, 1.628, 0, 0.5, 0.006, 0.9, GELAP, [0.95, 0, 0]);
  for (let i = 0; i < 8; i++) b.addBox(-0.62, 1.634, -0.39 + i * 0.11, 0.48, 0.008, 0.03, BAJA, BESI);
  b.addLathe(-0.78, -0.68, [[0.1, 1.56, GELAP], [0.1, 1.62, GELAP], [0.055, 1.63, BAJA], [0.055, 1.72, BAJA], [0.075, 1.73, BAJA], [0.075, 1.95, BAJA], [0.05, 1.96, GELAP], [0.05, 2.06, GELAP]], 16, BESI); b.addTube([[-0.78, 2.03, -0.68], [-0.79, 2.1, -0.68], [-0.86, 2.16, -0.68]], 0.048, GELAP, BESI, 12);
  b.addLathe(-0.42, -0.72, [[0.05, 1.57, GELAP], [0.05, 1.68, GELAP], [0.11, 1.69, GELAP], [0.12, 1.8, GELAP], [0.06, 1.86, GELAP], [0, 1.87, GELAP]], 16, CAT);
  // handrails on the hood and beside the walkway
  for (const s of [-1, 1]) { rel(b, [[-1.0, 1.52, s * 0.86], [-1.0, 1.82, s * 0.86], [-0.96, 1.86, s * 0.86], [-0.22, 1.86, s * 0.86], [-0.18, 1.82, s * 0.86], [-0.18, 1.5, s * 0.86]], 0.017, GELAP); rel(b, [[-1.0, 1.7, s * 0.86], [-0.18, 1.7, s * 0.86]], 0.013); rel(b, [[-0.6, 1.56, s * 0.86], [-0.6, 1.86, s * 0.86]], 0.013); }
  // tool box, tank and steps on the far side of the boom
  prisma(b, [[-0.12, 0.92], [0.78, 0.92], [0.82, 1.02], [0.72, 1.3], [-0.12, 1.38]], -0.62, 0.56, col, CAT, 0.03);
  hadap(b, [0.3, 1.1, -0.9], 'z-', () => { b.addBox(0, 0.02, 0.001, 0.5, 0.2, 0.005, mul(col, 0.2), CAT); b.addBevelBox(0, 0.02, 0.004, 0.48, 0.18, 0.012, D, CAT, 0.006); b.addBevelBox(0, 0.08, 0.016, 0.1, 0.03, 0.02, GELAP, CAT, 0.006); });
  for (let i = 0; i < 5; i++) b.addBox(0.08 + i * 0.13, 1.362 - i * 0.013, -0.62, 0.07, 0.02, 0.4, GELAP, KARET_M); b.addCylinder(0.0, 1.4, -0.45, 0.05, 0.05, 'y', GELAP, BESI, 12);
  rel(b, [[0.76, 0.96, -0.86], [0.8, 1.6, -0.86], [0.76, 1.66, -0.86], [0.0, 1.72, -0.86], [-0.04, 1.68, -0.86], [-0.04, 1.36, -0.86]]); rel(b, [[0.78, 1.3, -0.86], [0.36, 1.34, -0.86], [0.36, 1.69, -0.86]], 0.013);
  for (const y of [0.62, 0.78]) b.addBevelBox(0.62, y, 0.99 - (0.78 - y) * 0.2, 0.26, 0.025, 0.09, GELAP, CAT, 0.006); // cab steps
  // boom foot brackets, their pins and the lower cylinder ears
  for (const s of [-1, 1]) { prisma(b, [[0.12, 0.92], [0.98, 0.92], [0.93, 0.76], [0.74, 0.74], [0.6, 0.9], [0.62, 1.14], ...busur(PB[0], PB[1], 0.13, 0.2, Math.PI * 0.85, 7), [0.2, 1.1]], s * 0.2, 0.035, D, CAT, 0.008); prisma(b, [[0.7, 0.93], [0.96, 0.93], ...busur(QB[0], QB[1], 0.1, 0, -Math.PI, 7)], s * 0.31, 0.03, D, CAT, 0.006); }
  pin(b, ...PB, 0, 0.055, 0.5, KROM, KROM_M); pin(b, ...QB, 0, 0.035, 0.68, KROM, KROM_M);
  for (const z of [-0.07, 0, 0.07]) selang(b, [[-0.14, 1.12, z], [0.1, 1.32 + z * 0.3, z], [0.36, 1.36, z], [PB[0], PB[1] + 0.1, z]], 0.02); // hoses to the boom foot
  b.addBevelBox(-0.1, 1.08, 0, 0.1, 0.18, 0.34, BAJA, CAT, 0.015);
  b.at(CB, {}, () => kabinOperator(b, { col, trim, seed }));
  b.addLathe(-0.5, 0.45, [[0.05, 1.62, GELAP, CAT], [0.05, 1.66, GELAP, CAT], [0.04, 1.66, ORANYE], [0.036, 1.73, ORANYE], [0, 1.75, ORANYE]], 14, [0.25, 0, 0.7]);
  hadap(b, [0.82, 1.18, -0.62], 'x+', () => lampu(b, 0, 0, 0, 0.05));
}

function boom(b, { col = KUNING, seed = 1 }) {
  // two-part curved box beam: thick at the bend, webs with a raised edge, weld seam at the splice
  const N = 16, mid = (u) => [LB * u, 1.22 * u * (1 - u) * (1.55 - u * 0.95) * 1.22], half = (u) => 0.13 + 0.115 * Math.sin(Math.PI * Math.min(1, u * 1.12)) ** 0.8 * (1 - u * 0.25);
  const up = [], lo = []; for (let i = 0; i <= N; i++) { const u = i / N, p = mid(u), q = mid(u + 0.001), l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [-(q[1] - p[1]) / l, (q[0] - p[0]) / l], h = half(u); up.push([p[0] + n[0] * h, p[1] + n[1] * h]); lo.push([p[0] - n[0] * h, p[1] - n[1] * h]); }
  prisma(b, [...busur(0, 0, 0.15, Math.PI * 1.5, Math.PI * 0.62, 6), ...up.slice(1), ...busur(LB, 0, 0.13, Math.PI * 0.4, -Math.PI * 0.55, 6), ...lo.slice(1).reverse()], 0, 0.25, col, CAT, 0.02);
  for (const t of [up, lo]) prisma(b, pita(t.slice(1, N), t === up ? 0.022 : -0.022), 0, 0.3, mul(col, 0.92), CAT, 0.006); // flanges
  for (const s of [-1, 1]) {
    pin(b, 0, 0, s * 0.135, 0.12, 0.04, GELAP); pin(b, LB, 0, s * 0.135, 0.1, 0.05, GELAP);
    hadap(b, [0, 0, s * 0.126], s > 0 ? 'z+' : 'z-', () => {
      const [mx, my] = mid(0.5); b.at([s * mx, my, 0.002], { rz: s * 0.06 }, () => b.addBox(0, 0, 0, 0.02, half(0.5) * 1.9, 0.012, mul(col, 0.7), BESI));
      b.addBox(s * 2.0, mid(0.73)[1], 0.002, 0.5, 0.09, 0.006, GELAP, CAT); for (let i = 0; i < 4; i++) b.addBox(s * (1.84 + i * 0.1), mid(0.73)[1], 0.006, 0.05, 0.05, 0.004, i % 2 ? col : [0.7, 0.7, 0.68], CAT); // name plate
      noda(b, s * 2.5, mid(0.91)[1], 0.004, 0.07, seed + s);
    });
    // steel pipes along the web, clamps, then a hose loop into the arm pin
    const pipa = (o) => [0.12, 0.3, 0.45, 0.6, 0.75, 0.86].map((u) => { const p = mid(u); return [p[0], p[1] + half(u) * 0.55 - o, s * 0.147]; });
    for (const o of [0, 0.05]) { const p = pipa(o); b.addTube(p, 0.014, BAJA, BESI, 6); selang(b, [[0, 0.02 - o, s * 0.17], [0.12, 0.07 - o, s * 0.19], p[0]], 0.017); selang(b, [p[5], [LB - 0.16, 0.19 - o, s * 0.17], [LB - 0.02, 0.12 - o, s * 0.19], [LB, 0, s * 0.18]], 0.017); }
    for (const u of [0.2, 0.42, 0.66, 0.82]) { const p = mid(u); b.addBevelBox(p[0], p[1] + half(u) * 0.55 - 0.025, s * 0.142, 0.05, 0.11, 0.035, GELAP, CAT, 0.006); }
    pin(b, ...SB, s * 0.15, 0.09, 0.05, mul(col, 0.85), CAT);
    prisma(b, [[DA[0] - 0.24, 0.5], [DA[0] + 0.26, 0.52], ...busur(DA[0], DA[1], 0.09, 0, Math.PI, 7)], s * 0.085, 0.03, mul(col, 0.9), CAT, 0.006);
    hadap(b, [1.02, 0.3, s * 0.18], 'x+', () => { b.addBevelBox(0, 0, -0.03, 0.05, 0.05, 0.05, GELAP, CAT, 0.006); lampu(b, 0, 0, 0.02, 0.045); });
  }
  pin(b, ...SB, 0, 0.036, 0.66, KROM, KROM_M); pin(b, ...DA, 0, 0.034, 0.23, KROM, KROM_M);
  for (const s of [-1, 1]) selang(b, [[1.45, mid(0.53)[1] + half(0.53), s * 0.05], [1.36, 0.82, s * 0.05], [1.24, 0.93, s * 0.04], [1.14, 0.95, s * 0.02]], 0.016);
}

function lengan(b, { col = KUNING, seed = 1 }) {
  prisma(b, [[-0.52, 0.08], [-0.5, 0.17], [-0.42, 0.2], [-0.05, 0.3], [0.12, 0.27], [0.55, 0.16], [LA - 0.5, 0.115], [LA - 0.3, 0.12], [LA - 0.1, 0.085], ...busur(LA, 0, 0.085, Math.PI * 0.45, -Math.PI * 0.45, 6), [LA - 0.3, -0.1], [0.5, -0.14], [0.12, -0.16], [-0.1, -0.13]], 0, 0.2, col, CAT, 0.018);
  prisma(b, pita([[0.22, 0.232], [0.55, 0.158], [LA - 0.55, 0.113]], 0.018), 0, 0.25, mul(col, 0.92), CAT, 0.005); prisma(b, pita([[-0.02, -0.147], [0.12, -0.16], [0.5, -0.14], [LA - 0.3, -0.1]], -0.018), 0, 0.25, mul(col, 0.92), CAT, 0.005);
  for (const s of [-1, 1]) { // fork that holds the boom tip is outside the boom: cheeks around the pin
    prisma(b, [[-0.2, 0.02], ...busur(0, 0, 0.17, Math.PI, 0, 10), [0.3, -0.1], [0.2, -0.13], [-0.1, -0.13]], s * 0.182, 0.035, mul(col, 0.95), CAT, 0.008);
    b.addBevelBox(0.18, 0.0, s * 0.13, 0.16, 0.2, 0.08, mul(col, 0.9), CAT, 0.012);
    prisma(b, [[BC[0] - 0.14, 0.2], [BC[0] + 0.16, 0.2], ...busur(BC[0], BC[1], 0.075, 0, Math.PI, 7)], s * 0.075, 0.028, mul(col, 0.9), CAT, 0.006);
    const y = 0.02; for (const o of [0, 0.045]) { const p = [[0.42, y + 0.02 - o, s * 0.118], [LA - 0.7, y - 0.01 - o, s * 0.118]]; b.addTube(p, 0.012, BAJA, BESI, 6); selang(b, [[0, 0, s * 0.215], [0.14, 0.09 - o, s * 0.235], [0.3, 0.06 - o, s * 0.18], p[0]], 0.016); }
    b.addBevelBox(0.62, y - 0.015, s * 0.112, 0.05, 0.1, 0.03, GELAP, CAT, 0.006);
    hadap(b, [0, 0, s * 0.101], s > 0 ? 'z+' : 'z-', () => { noda(b, s * (LA - 0.35), 0.0, 0.004, 0.09, seed + s, LUMPUR); noda(b, s * (LA - 0.12), 0.01, 0.004, 0.06, seed + 7 + s); });
    pin(b, LA, 0, s * 0.13, 0.075, 0.05, GELAP); pin(b, ...RK, s * 0.115, 0.05, 0.03, GELAP);
  }
  pin(b, 0, 0, 0, 0.05, 0.46, KROM, KROM_M); pin(b, ...EA, 0, 0.034, 0.24, KROM, KROM_M); pin(b, ...BC, 0, 0.03, 0.21, KROM, KROM_M); pin(b, LA, 0, 0, 0.04, 0.42, KROM, KROM_M); pin(b, ...RK, 0, 0.03, 0.36, KROM, KROM_M);
}

const BAK = [[0.06, -0.12], [0.04, 0.12], [0.05, 0.29], [0.12, 0.4], [0.26, 0.45], [0.42, 0.41], [0.58, 0.3], [0.72, 0.13], [0.82, -0.02]];
function ember(b, { seed = 1 }) {
  const w = 0.66, K = [0.16, 0.165, 0.175], M = [0.55, 0.4, 0, 'logam'];
  prisma(b, pita(BAK, -0.03), 0, w, K, M, 0.006); // bent shell, open toward the machine
  for (const s of [-1, 1]) {
    prisma(b, [...BAK, [0.44, -0.1]], s * (w / 2 + 0.002), 0.032, mul(K, 1.15), M, 0.008);
    prisma(b, [[0.06, -0.12], [0.44, -0.1], [0.83, -0.03], [0.8, 0.05], [0.44, -0.03], [0.09, -0.04]], s * (w / 2 + 0.02), 0.02, mul(BAJA, 0.8), M, 0.005); // side cutter
    prisma(b, [[0.12, -0.02], [0.1, 0.33], [0.02, EB[1] + 0.075], ...busur(EB[0], EB[1], 0.07, Math.PI * 0.6, Math.PI, 4), [-0.07, 0.03], ...busur(0, 0, 0.085, Math.PI * 0.95, Math.PI * 1.7, 6)], s * 0.18, 0.04, mul(K, 1.3), M, 0.008); // ears
    hadap(b, [0, 0, s * (w / 2 + 0.02)], s > 0 ? 'z+' : 'z-', () => { noda(b, s * 0.4, 0.2, 0.004, 0.13, seed + s); noda(b, s * 0.2, 0.1, 0.004, 0.08, seed + 3 + s); });
  }
  pin(b, 0, 0, 0, 0.042, 0.46, KROM, KROM_M); pin(b, ...EB, 0, 0.032, 0.44, KROM, KROM_M);
  for (const z of [-0.2, 0, 0.2]) prisma(b, pita(BAK.slice(3, 8), 0.02), z, 0.05, mul(BAJA, 0.8), M, 0.005); // wear strips on the back
  const d = [0.58, -0.814], n = [0.814, 0.58], at = (a, c) => [0.8 + d[0] * a + n[0] * c, 0.01 + d[1] * a + n[1] * c];
  prisma(b, [at(-0.12, 0.028), at(0.05, 0.028), at(0.05, -0.022), at(-0.12, -0.022)], 0, w + 0.05, mul(BAJA, 0.8), M, 0.008); // lip
  for (let i = 0; i < 5; i++) { const z = (i - 2) * 0.155; prisma(b, [at(-0.06, 0.05), at(0.07, 0.048), at(0.07, -0.042), at(-0.06, -0.042)], z, 0.085, mul(BAJA, 0.6), BESI, 0.01); prisma(b, [at(0.06, 0.038), at(0.2, 0.008), at(0.205, -0.004), at(0.06, -0.034)], z, 0.066, mul(KROM, 0.7), [0.3, 0.7, 0], 0.008); }
  for (let i = 0; i < 5; i++) gumpal(b, 0.25 + rnd(i, seed) * 0.35, 0.3 - rnd(i, 3) * 0.1, (rnd(i, 5) - 0.5) * 0.45, 0.05, seed + i);
}

const LG = [0.21, 0.12, 0.065];
const parts = {
  eks_rangka: rangka, eks_rumah: rumah, eks_boom: boom, eks_lengan: lengan, eks_ember: ember,
  eks_tanah: (b, { seed = 1 }) => b.at([0, 0, 0], { rx: Math.PI }, () => gundukan(b, 0.72, 0.6, 0.3, seed, LG, 16, 13)),
  eks_ayun: (b) => { for (const s of [-1, 1]) { prisma(b, [[0, -0.025], [LINK, -0.022], [LINK, 0.022], [0, 0.025]], s * 0.15, 0.03, mul(BAJA, 0.75), BESI, 0.006); pin(b, 0, 0, s * 0.15, 0.052, 0.035, mul(BAJA, 0.75)); pin(b, LINK, 0, s * 0.15, 0.05, 0.035, mul(BAJA, 0.75)); } pin(b, LINK, 0, 0, 0.03, 0.36, KROM, KROM_M); },
  eks_link: (b) => { b.addBevelBox(LINK / 2, 0, 0, LINK - 0.05, 0.075, 0.2, mul(KUNING, 0.8), CAT, 0.015); for (const x of [0, LINK]) pin(b, x, 0, 0, 0.052, 0.22, mul(BAJA, 0.75)); },
  ...Object.fromEntries(Object.entries(SIL).flatMap(([k, [t, r, d]]) => [[`eks_tab_${k}`, (b, { col = KUNING }) => tabung(b, t, d, k === 'boom' ? mul(col, 0.95) : col, 0.1)], [`eks_bat_${k}`, (b) => batang(b, r, d * 0.56, 0.1)]])),
  eks_kaca: (b) => kacaOperator(b),
};

/** Pins of the bucket linkage in the arm frame. */
function tuas(f) {
  const e = putar2(EB, -f), E = [LA + e[0], e[1]], dx = E[0] - RK[0], dy = E[1] - RK[1], d = Math.hypot(dx, dy), a = Math.atan2(dy, dx) + Math.acos(jepit(d / (2 * LINK), -1, 1));
  return { E, J: [RK[0] + Math.cos(a) * LINK, RK[1] + Math.sin(a) * LINK], a };
}
function rantai(pose) {
  const { a, t, f } = sudutEks(pose), H = [[[0, 0, 0], { ry: pose.swing || 0 }]], B = [...H, [[...PB, 0], { rz: a }]], A = [...B, [[LB, 0, 0], { rz: -t }]], E = [...A, [[LA, 0, 0], { rz: -f }]];
  return { a, t, f, H, B, A, E };
}
/** Every cylinder as [chain, pin A, pin B, barrel length, rod length] (used by the tests too). */
export function silinderEks(pose = {}) {
  const { a, t, f, H, B, A } = rantai(pose), S = putar2(SB, a), T = putar2(EA, -t);
  return { boom: [H, QB, [PB[0] + S[0], PB[1] + S[1]], SIL.boom], arm: [B, DA, [LB + T[0], T[1]], SIL.arm], bucket: [A, BC, tuas(f).J, SIL.bucket] };
}
function susun(pose) {
  const { f, H, B, A, E } = rantai(pose), S = silinderEks(pose), k = jepit(pose.load || 0), L = tuas(f), al = Math.atan2(L.E[1] - L.J[1], L.E[0] - L.J[0]);
  return [
    ['eks_rangka', []], ['eks_rumah', H], ['eks_boom', B], ['eks_lengan', A], ['eks_ember', E],
    ...(k > 0.02 ? [['eks_tanah', [...E, [[0.43, lerp(0.3, -0.03, k ** 0.6), 0], { rz: 0.1, s: [lerp(0.55, 1, k), lerp(0.4, 1, k), lerp(0.9, 1, k)] }]]]] : []),
    ['eks_ayun', [...A, [[...RK, 0], { rz: L.a }]]], ['eks_link', [...A, [[...L.J, 0], { rz: al }]]],
    ...[-0.25, 0.25].flatMap((z) => silinder(S.boom[0], 'eks_tab_boom', 'eks_bat_boom', S.boom[1], S.boom[2], z)),
    ...silinder(S.arm[0], 'eks_tab_arm', 'eks_bat_arm', S.arm[1], S.arm[2]), ...silinder(S.bucket[0], 'eks_tab_bucket', 'eks_bat_bucket', S.bucket[1], S.bucket[2]),
    ['eks_kaca', [...H, [CB]], { glow: 0.16 }],
  ];
}
/** World position of the bucket teeth. */
export const ekskavatorUjung = (base, pose = {}) => titik(matriks(base || mat4.identity(), rantai(pose).E), [...GIGI, 0]);
export const EKSKAVATOR = mesin(parts, susun, { boom: 0.712, arm: 0.684, bucket: 0.421 }, ekskavatorUjung);

// ---------- dig cycle ----------
/** Smooth curve through keys [[u, v], ...]: no overshoot, zero speed at every turning point (monotone cubic). Keys at 0 and 1 must match. */
export function kurva(keys, u) {
  const n = keys.length - 1; u = u - Math.floor(u); let i = 0; while (i < n - 1 && u > keys[i + 1][0]) i++;
  const D = (k) => { const m = ((k % n) + n) % n; return (keys[m + 1][1] - keys[m][1]) / (keys[m + 1][0] - keys[m][0]); }, H = (k) => { const m = ((k % n) + n) % n; return keys[m + 1][0] - keys[m][0]; };
  const T = (k) => { const a = D(k - 1), c = D(k); if (a * c <= 0) return 0; const h0 = H(k - 1), h1 = H(k), w1 = 2 * h1 + h0, w2 = h1 + 2 * h0; return (w1 + w2) / (w1 / a + w2 / c); };
  const [u0, v0] = keys[i], [u1, v1] = keys[i + 1], h = u1 - u0, s = (u - u0) / h;
  return v0 * (1 + 2 * s) * (1 - s) ** 2 + h * T(i) * s * (1 - s) ** 2 + v1 * s * s * (3 - 2 * s) + h * T(i + 1) * s * s * (s - 1);
}
/** Pose that puts the bucket pin at [x, y] (swing 0, machine frame) with the teeth pointing along angle b (rad: -PI/2 down, -PI curled level, 0 dumping). */
export function ekskavatorKe([x, y], b = -Math.PI / 2) {
  const dx = x - PB[0], dy = y - PB[1], d = jepit(Math.hypot(dx, dy), 1.6, 4.3), t = Math.acos(jepit((d * d - LB * LB - LA * LA) / (2 * LB * LA), -1, 1)), a = Math.atan2(dy, dx) + Math.atan2(LA * Math.sin(t), LB + LA * Math.cos(t));
  return { boom: jepit((a + 0.72) / 1.67), arm: jepit((t - 0.5) / 1.95), bucket: jepit((a - t - b + 0.6) / 2.95) };
}
/**
 * Natural pose for one dig cycle, u 0..1 (loops; 9-12 s feels right). Contact .15, dig to .40, lift, swing .49-.67, dump .70-.78, return.
 * swingDump = angle of the truck (rad). The bucket stays at x >= 2 in front of the machine, so a pit edge up to x = 1.9 is never cut.
 */
export function ekskavatorSiklus(u, { swingDump = 1.75 } = {}) {
  const r = Math.PI / 180, K = {
    x: [[0, 3.95], [0.04, 4.02], [0.15, 3.55], [0.2, 3.45], [0.34, 3.02], [0.42, 2.98], [0.5, 3.2], [0.63, 3.72], [0.7, 3.86], [0.77, 3.98], [0.9, 4.1], [1, 3.95]],
    y: [[0, -0.3], [0.04, -0.18], [0.15, -1.76], [0.21, -1.95], [0.32, -2.08], [0.42, -1.5], [0.63, 2.74], [0.7, 3.02], [0.735, 3.04], [0.8, 3.12], [0.85, 2.85], [0.915, 1.4], [1, -0.3]],
    b: [[0, -58], [0.05, -55], [0.15, -78], [0.21, -92], [0.34, -140], [0.42, -184], [0.63, -188], [0.695, -192], [0.765, -8], [0.777, -18], [0.79, -4], [0.9, -35], [1, -58]],
    swing: [[0, 0], [0.46, 0], [0.49, -0.025], [0.665, 1.02], [0.7, 1], [0.79, 1], [0.815, 1.02], [0.965, -0.015], [1, 0]],
    load: [[0, 0], [0.18, 0], [0.4, 1], [0.45, 0.96], [0.705, 0.96], [0.765, 0], [1, 0]],
  }, k = Object.fromEntries(Object.entries(K).map(([n, v]) => [n, kurva(v, u)])), p = ekskavatorKe([k.x, k.y], k.b * r);
  // the engine labours while the bucket is in the ground
  const w = u - Math.floor(u), gali = Math.max(0, Math.sin(Math.PI * jepit((w - 0.16) / 0.24)));
  return { ...p, boom: jepit(p.boom + Math.sin(w * 190) * 0.0022 * gali), bucket: jepit(p.bucket + Math.sin(w * 230) * 0.004 * gali), swing: k.swing * swingDump, load: jepit(k.load) };
}
