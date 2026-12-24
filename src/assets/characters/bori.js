// Bori, the small stubborn robot (512x768). bentuk 'bor' = drill (tip at the bottom centre), 'selam' = diver: legs with flippers and a propeller (soles at the bottom centre).
// Rig origin = drill tip, y negative = up. Hands (lh/rh) are measured from the body pivot (the collar above the drill).
// characterProps: panas, basah, es, putar, lampu, penyok (dents), potong (cutaway: hollow body), isi (oil level inside the cutaway), kayuh (diver: 0 standing .. 1 swimming) (0..1), bentuk bor|selam, warna, facing front|side|back, dir 1|-1, look -1..1.
// To change the drill speed WITHIN a scene use acting ("+0 drill; +2 stuck" or "+1 idle spin=0.8"), not a putar ramp:
// the turning angle is integrated over the acting keys, so the thread never jumps.
import { poseAt } from '../../engine/acting.js';
import { OUTLINE, drawLimb, drawHand, mixHex } from './rig.js';

// tilt = body on the collar, roll = whole robot, sx/sy = squash, hy = body up/down, ant 1 up .. -1 hanging, antX = antenna reach,
// lid = tired eyelid, strain = eyes squeezed (> <), spin/shake = drill, rings = antenna waves, tongue, sweat, flush, spark.
const base = {
  tilt: 0, roll: 0, sx: 1, sy: 1, hy: 0, lift: 0, lh: [-174, -10], rh: [174, -10], lb: 1, rb: -1, grip: 0,
  look: 0, lookY: 0, eye: 1, lid: 0, joy: 0, strain: 0, spark: 0, brow: 0, browY: 0, mouth: 0.6, gape: 0, tongue: 0, tear: 0, flush: 0.35,
  ant: 1, antX: 0, rings: 0, spin: 0.1, shake: 0, quiver: 0, bounce: 0, float: 0, wave: 0, fan: 0, sweat: 0, heat: 0,
};
export const BORI_POSES = {
  base,
  idle: {}, neutral: { mouth: 0.15, lh: [-150, 12], rh: [150, 12] },
  talking: { rh: [200, -118], rb: 1, tilt: 0.04, mouth: 0.8, browY: -3 },
  happy: { lh: [-196, -138], rh: [196, -138], lb: -1, rb: 1, joy: 1, mouth: 1, gape: 0.55, tilt: 0.07, hy: -4, flush: 0.8, bounce: 0.3 },
  cheer: { lh: [-192, -188], rh: [192, -188], lb: -1, rb: 1, joy: 1, mouth: 1, gape: 1, sy: 1.05, hy: -8, flush: 0.8, bounce: 1, spin: 0.5 },
  wave: { rh: [180, -190], rb: 1, lh: [-150, -28], eye: 1.1, mouth: 1, gape: 0.4, tilt: -0.1, wave: 1, flush: 0.6 },
  surprised: { lh: [-200, -120], rh: [200, -120], lb: -1, rb: 1, sx: 0.94, sy: 1.1, hy: -12, eye: 1.32, browY: -4, brow: -3, gape: 0.75, mouth: 0, antX: 8 },
  scared: { lh: [-50, -52], rh: [50, -52], lb: 1, rb: -1, sx: 1.03, sy: 0.88, hy: 8, eye: 1.22, brow: -10, browY: -4, mouth: -0.8, gape: 0.25, ant: -0.3, antX: -12, quiver: 1, sweat: 0.5, tilt: -0.05 },
  sad: { tilt: 0.12, hy: 10, sy: 0.93, lh: [-142, 6], rh: [146, 8], lookY: 0.8, look: 0.3, eye: 0.86, lid: 0.25, brow: -10, mouth: -1, tear: 1, ant: -0.8, flush: 0.1, spin: 0 },
  think: { rh: [58, -54], rb: 1, lh: [18, -20], lb: 1, look: -0.6, lookY: -0.8, tilt: 0.12, brow: 3, browY: -3, mouth: -0.1, antX: 20 },
  determined: { lh: [-148, -46], rh: [172, -158], lb: 1, rb: 1, grip: 1, sy: 0.95, sx: 1.03, hy: 3, brow: 10, eye: 0.95, mouth: 0.25, spin: 0.5, antX: -8 },
  look_up: { lookY: -1, look: 0.25, tilt: -0.13, sy: 1.05, eye: 1.15, browY: -6, brow: -2, mouth: 0.5, lh: [-152, -14], rh: [168, -20], antX: -14 },
  look_down: { lookY: 1, look: 0.15, tilt: 0.1, sy: 0.95, hy: 8, eye: 0.95, mouth: 0.1, lh: [-186, -62], rh: [186, -54], lb: -1, rb: 1, ant: 0.5, antX: 22 },
  proud: { lh: [-150, -60], rh: [150, -60], lb: 1, rb: -1, sx: 1.05, sy: 1.05, hy: -4, tilt: -0.07, joy: 1, mouth: 1, flush: 0.7 },
  drill: { lh: [-112, 6], rh: [112, 6], lb: 1, rb: -1, grip: 1, sy: 0.93, sx: 1.04, hy: 6, brow: 10, eye: 0.85, lookY: 0.7, mouth: -0.2, spin: 1, shake: 1, antX: -18 },
  stuck: { lh: [-150, -150], rh: [150, -150], lb: -1, rb: 1, sx: 0.8, sy: 1.1, hy: -2, strain: 1, brow: 9, mouth: -0.9, gape: 0.3, spin: 0.05, shake: 0.35, quiver: 0.6, sweat: 0.8, ant: 0.7, antX: -16, flush: 0.9 },
  float: { lh: [-188, -128], rh: [186, -70], lb: -1, rb: 1, roll: 0.06, lift: 30, eye: 1.25, brow: -5, browY: -5, mouth: -0.3, float: 1, flush: 0.7, spin: 0.2 },
  hot: { rh: [160, -168], rb: 1, lh: [-150, 0], fan: 1, tilt: -0.06, sy: 0.95, hy: 5, lid: 0.42, brow: -7, mouth: 0.5, gape: 0.5, tongue: 1, sweat: 1, ant: -0.1, antX: 10, flush: 1, heat: 0.4 },
  tired: { lh: [-138, 16], rh: [146, 18], tilt: 0.19, hy: 18, sx: 1.06, sy: 0.86, lid: 0.58, brow: -6, mouth: -0.4, gape: 0.25, ant: -1, lookY: 0.7, sweat: 0.4, flush: 0.2, spin: 0 },
  cool: { rh: [74, -214], rb: 1, lh: [-160, -16], tilt: 0.1, joy: 1, mouth: 1, gape: 0.3, sx: 1.03, sy: 0.98, flush: 0.8 },
  listen: { rh: [186, -150], rb: 1, lh: [-34, -30], lb: 1, tilt: 0.16, lid: 1, brow: -4, browY: -3, mouth: 0.45, antX: 26, rings: 1, spin: 0, look: 0.4 },
  wonder: { lh: [-26, -34], rh: [26, -34], tilt: -0.08, sy: 1.07, hy: -6, eye: 1.32, spark: 1, look: 0.2, lookY: -0.6, browY: -3, brow: -3, mouth: 0.9, gape: 0.4, flush: 0.7 },
  shy: { lh: [-16, -14], rh: [18, -18], tilt: 0.15, sx: 0.96, sy: 0.96, hy: 4, look: -0.7, lookY: 0.6, lid: 0.15, brow: -4, mouth: 0.55, flush: 1, ant: 0.1, antX: 6 },
};

const TAU = Math.PI * 2, PIVOT = -196, EYE = '#4ff0e0', STEEL = '#7d8ba3', DARK = '#2b3247';
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const hash = (n) => Math.abs(Math.sin(n * 12.9898 + 4.1) * 43758.5453) % 1;
const blob = (ctx, x, y, rx, ry = rx, rot = 0) => { ctx.beginPath(); ctx.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), rot, 0, TAU); };
const box = (ctx, x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };
const paint = (ctx, fill, w = 7.5) => { ctx.fillStyle = fill; ctx.fill(); if (w) { ctx.strokeStyle = OUTLINE; ctx.lineWidth = w; ctx.stroke(); } };
const drop = (ctx, x, y, r) => { ctx.beginPath(); ctx.moveTo(x, y - r * 1.9); ctx.quadraticCurveTo(x + r * 1.1, y - r * 0.4, x + r, y + r * 0.15); ctx.arc(x, y + r * 0.15, r, 0, Math.PI); ctx.quadraticCurveTo(x - r * 1.1, y - r * 0.4, x, y - r * 1.9); ctx.closePath(); };
const wet = (ctx, x, y, r, a = 1) => { ctx.globalAlpha = a; drop(ctx, x, y, r); paint(ctx, '#9fe4ff', 3); ctx.fillStyle = '#fff'; blob(ctx, x - r * 0.3, y, r * 0.28); ctx.fill(); ctx.globalAlpha = 1; };
/** Glow that fades to nothing at r. Keep it small: the billboard shader cuts alpha below 0.08, so a wide glow gets a hard edge. */
const glow = (ctx, x, y, r, rgb, a) => { const g = ctx.createRadialGradient(x, y, 2, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(0.45, `rgba(${rgb},${a * 0.4})`); g.addColorStop(1, `rgba(${rgb},0)`); ctx.fillStyle = g; blob(ctx, x, y, r); ctx.fill(); };

function blinkAt(t) {
  const n = Math.floor(t / 2.7), a = (n + 0.15 + hash(n) * 0.6) * 2.7, twice = hash(n + 50) > 0.65 ? 0.26 : 0;
  const d = Math.min(Math.abs(t - a), Math.abs(t - a - twice));
  return d < 0.085 ? d / 0.085 : 1;
}

/** Drill angle in turns: the speed (pose channel `spin`) integrated over the acting keys, exact at any t. */
function turns(keys, t, fixed) {
  if (fixed !== undefined) return fixed * t;
  const of = (k) => k.spin ?? BORI_POSES[k.pose]?.spin ?? base.spin;
  let sum = keys[0].t > 0 ? 0 : of(keys[0]) * -keys[0].t; // any start value does, it only has to be constant
  for (let i = 0; i < keys.length && keys[i].t <= t; i++) {
    const end = Math.min(t, keys[i + 1]?.t ?? Infinity), len = end - keys[i].t, dur = keys[i].dur ?? 0.55, x = Math.min(1, len / dur);
    sum += of(keys[i]) * len;
    if (i) sum += (of(keys[i - 1]) - of(keys[i])) * dur * (x - x ** 3 + x ** 4 / 2); // fade over from the previous speed
  }
  return sum;
}

export function drawBori(ctx, t, mood = 'idle', props = {}, talkAmplitude = null) {
  const c = { facing: 'front', look: 0, lampu: 0.55, warna: '#f2b632', aksen: EYE, ...props };
  const keys = c.acting?.length ? c.acting : [{ t: -99, pose: BORI_POSES[mood] ? mood : 'idle' }];
  const p = poseAt(BORI_POSES, keys, t), was = poseAt(BORI_POSES, keys, t - 0.13);
  const side = c.facing === 'side', back = c.facing === 'back', dir = c.dir ?? (side && p.look + c.look < -0.05 ? -1 : 1);
  const spin = clamp(c.putar ?? p.spin), talk = clamp(talkAmplitude ?? 0), calm = 1 - clamp(p.shake + p.bounce);
  const n = Math.floor(t / 1.9), u = clamp((t / 1.9 - n) * 9), dart = (k) => (hash(n - 1 + k) + (hash(n + k) - hash(n - 1 + k)) * u - 0.5) * 0.3; // small eye movements
  const quake = p.shake * (0.35 + spin * 0.65), hopAt = (s) => Math.abs(Math.sin(s * 6.2)) * 15 * p.bounce;
  const f = {
    p, t, side, back, spin, talk, quake, hop: hopAt(t),
    dive: c.bentuk === 'selam', pivot: c.bentuk === 'selam' ? -112 : PIVOT, kick: clamp(c.kayuh ?? 0),
    turn: turns(keys, t, c.putar) * 2.3, blink: blinkAt(t), lamp: clamp(c.lampu, 0, 1),
    lk: clamp(p.look + c.look + dart(0) * calm, -1, 1), ly: clamp(p.lookY + dart(9) * calm, -1, 1),
    heat: clamp(Math.max(c.panas ?? 0, p.heat)), wet: clamp(c.basah ?? 0), ice: clamp(c.es ?? 0),
    jx: Math.sin(t * 71) * 3.2 * quake + Math.sin(t * 58) * 2 * p.quiver, jy: Math.sin(t * 83 + 1) * 2.6 * quake,
    bob: Math.sin(t * 2.3) * 5 * (1 - p.shake * 0.8) - talk * 4, breath: Math.sin(t * 2.3 + 0.9) * 0.011,
  };
  // The antenna follows late: it is pulled by what the body did a moment ago.
  f.lag = clamp((was.tilt - p.tilt) * 210 + (was.roll - p.roll) * 260 + (was.look - p.look) * 14, -44 + p.rings * 20, 44 - p.rings * 20) + Math.sin(t * 2.3 - 0.8) * 4 + Math.sin(t * 64) * 7 * quake + Math.sin(t * 9) * 5 * p.quiver;
  f.lagY = clamp((was.hy - p.hy) * 0.8 + (hopAt(t - 0.09) - f.hop) * 1.1, -20, 20);
  crush = clamp(c.penyok ?? 0); f.cut = clamp(c.potong ?? 0);
  f.color = mixHex(mixHex(c.warna, '#f0502a', f.heat * 0.62), '#e2f1fa', f.ice * 0.5);

  ctx.clearRect(0, 0, 512, 768);
  ctx.save();
  ctx.translate(256, 766); ctx.scale(dir * (f.dive ? 1.08 : 1), f.dive ? 1.08 : 1);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const sway = p.float * Math.sin(t * 1.5) * 0.09, mid = -260;
  ctx.translate(0, -p.lift - f.hop + p.float * Math.sin(t * 1.9 + 1) * 12);
  ctx.translate(0, mid * p.float); ctx.rotate(p.roll + sway); ctx.translate(0, -mid * p.float);
  if (f.heat > 0.02) glow(ctx, 0, -300, 150, '255,92,36', 0.34 * f.heat * (0.9 + Math.sin(t * 5) * 0.1));
  if (f.dive) legs(ctx, c, f); else drill(ctx, c, f);
  ctx.translate(f.jx, f.pivot + p.hy + f.bob + f.jy);
  ctx.save();
  ctx.rotate((back ? -0.7 * p.tilt : p.tilt) + Math.sin(t * 1.15) * 0.014 + talk * Math.sin(t * 6) * 0.025);
  const squash = p.bounce * (1 - f.hop / 15) * 0.05 + Math.sin(t * 3.1) * 0.012 * p.strain;
  const S = [p.sx * (1 - f.breath * 0.6 + squash), p.sy * (1 + f.breath - squash)];
  const scaled = (fn) => { ctx.save(); ctx.scale(...S); fn(); ctx.restore(); };
  const live = (k) => [Math.sin(t * 1.6 + k) * 3 * calm, Math.sin(t * 2.3 + k * 2 - 0.5) * 4 * calm + talk * Math.sin(t * 7 + k * 2) * 9];
  const hands = [p.lh, p.rh].map((h, i) => { const l = live(i); return [clamp(h[0] + l[0], -202, 202), h[1] + l[1]]; }); // the clamp keeps an overshooting hand inside the canvas
  hands[1][0] += p.wave * Math.sin(t * 9) * 17 + p.fan * Math.sin(t * 13) * 13; hands[1][1] += p.wave * (Math.abs(Math.sin(t * 9)) * -4);
  if (p.float) { hands[0][1] += p.float * Math.sin(t * 4) * 26; hands[1][1] += p.float * Math.sin(t * 4 + 1.4) * 26; }
  const armAt = (i) => arm(ctx, c, f, i, hands[i], S[0], S[1]);
  scaled(() => antenna(ctx, c, f));
  if (back) { armAt(0); armAt(1); }
  if (side) armAt(1);
  scaled(() => {
    body(ctx, c, f); if (crush > 0.01) dents(ctx, f); if (f.cut > 0.01) cutaway(ctx, c, f, f.cut);
    if (!back) { ctx.save(); if (f.cut > 0.01) { const z = 1 - f.cut * 0.36; ctx.translate(0, -(1 - z) * 205); ctx.scale(z, z); } face(ctx, c, f); if (crush > 0.55 && !side) cracks(ctx, clamp((crush - 0.55) * 3)); ctx.restore(); }
    lamp(ctx, c, f); weather(ctx, c, f);
  });
  if (!back) { armAt(0); if (!side) armAt(1); }
  scaled(() => air(ctx, c, f));
  ctx.restore();
  ctx.restore();
}

/** Diver form: propeller in a ring under the body, two short legs, big flippers. Standing soles stay exactly on y 0. */
function legs(ctx, c, f) {
  const { t, kick: k, side, back } = f, by = f.pivot + f.p.hy + f.bob + f.jy, mixn = (a, b) => a + (b - a) * k, fin = mixHex(c.aksen, '#17606e', 0.45);
  ctx.save(); ctx.translate(f.jx * 0.8, 0);
  if (k > 0.05) for (let i = 0; i < 7; i++) { const q = (t * 1.3 + i / 7) % 1; ctx.globalAlpha = Math.sin(q * Math.PI) * 0.8 * k; blob(ctx, Math.sin(i * 2.6) * (10 + q * 22), by + 34 + q * (Math.abs(by) - 44), 3 + hash(i) * 5); ctx.strokeStyle = '#d9f6ff'; ctx.lineWidth = 3; ctx.stroke(); ctx.globalAlpha = 1; }
  const w = Math.cos(t * (5 + 22 * k)) * 31; // blade seen edge-on while it spins
  box(ctx, -40, by - 8, 80, 34, 12); paint(ctx, '#39425a', 7); ctx.beginPath(); ctx.ellipse(w / 2, by + 27, Math.abs(w / 2) + 3, 7, 0.12, 0, TAU); paint(ctx, '#e9eef5', 5); ctx.beginPath(); ctx.ellipse(-w / 2, by + 27, Math.abs(w / 2) + 3, 7, -0.12, 0, TAU); paint(ctx, '#c4cddb', 5); blob(ctx, 0, by + 27, 8); paint(ctx, STEEL, 5);
  for (const s of [-1, 1]) {
    const q = Math.sin(t * 5.2 + (s > 0 ? Math.PI : 0)) * k, hx = s * (side ? 30 : 50), ax = side ? mixn(s * 34, s * 20 + q * 26) : mixn(s * 58, s * (60 + q * 5)), ay = mixn(-30, -62 + q * 9), kx = (hx + ax) / 2 + s * mixn(5, 9), ky = (by + ay) / 2 + 4;
    const L = 1 - (side ? 0 : 0.30 * Math.abs(q)), out = side ? 1 : s; // flipper: flat on the ground when standing, trailing down when swimming
    const S = [[-18, -4], [-26, 30], [4, 31], [40, 31], [76, 30], [70, 12], [22, -10]], W = [[-17, -6], [-25, 24 * L], [-34, 60 * L], [-3, 53 * L], [31, 60 * L], [23, 22 * L], [17, -6]];
    const pt = (i) => [ax + out * mixn(S[i][0], W[i][0]) + q * 10 * (W[i][1] / 60) * k, Math.min(0, ay + mixn(S[i][1], W[i][1]))];
    ctx.beginPath(); ctx.moveTo(...pt(0)); ctx.quadraticCurveTo(...pt(1), ...pt(2)); ctx.quadraticCurveTo(...pt(3), ...pt(4)); ctx.quadraticCurveTo(...pt(5), ...pt(6)); ctx.closePath(); paint(ctx, fin, 7);
    ctx.strokeStyle = 'rgba(10,50,66,0.75)'; ctx.lineWidth = 4; for (const u of [0.32, 0.68]) { const a = pt(0), b = pt(6), e = pt(2), g = pt(4); ctx.beginPath(); ctx.moveTo(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u + 6); ctx.lineTo(e[0] + (g[0] - e[0]) * u, e[1] + (g[1] - e[1]) * u - 7); ctx.stroke(); }
    const leg = () => { ctx.beginPath(); ctx.moveTo(hx, by + 2); ctx.quadraticCurveTo(kx, ky, ax, ay); ctx.stroke(); };
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 45; leg(); ctx.strokeStyle = '#46526e'; ctx.lineWidth = 31; leg(); ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 8; leg();
    ctx.save(); ctx.translate(ax, ay); ctx.rotate(-q * 0.15); box(ctx, -26, -14, 52, 21, 9); paint(ctx, f.color, 6.5); ctx.restore(); // ankle cuff
  }
  if (back) { box(ctx, -30, by - 12, 60, 16, 7); paint(ctx, STEEL, 5); }
  box(ctx, -88, by - 13, 176, 25, 12); paint(ctx, STEEL, 7); ctx.fillStyle = 'rgba(255,255,255,0.32)'; ctx.fillRect(-78, by - 7, 156, 5); // hip ring
  ctx.restore();
}

/** Spiral drill: a dark core with an auger ribbon that climbs while it turns. */
function drill(ctx, c, f) {
  const { t, turn, spin, quake, heat, ice } = f, H = 158, TOP = -H - 6, half = (u) => 70 * (1 - u) ** 0.82 + 3 * (1 - u);
  const y = (u) => TOP + u * H, metal = mixHex(mixHex('#a9b6ca', '#ff6a2a', heat * 0.6), '#dcf3ff', ice * 0.6);
  ctx.save(); ctx.translate(f.jx * 0.7, 0);
  const cone = (g) => { ctx.beginPath(); ctx.moveTo(-half(0) * g, TOP); for (let i = 1; i <= 8; i++) ctx.lineTo(-half(i / 8) * g, y(i / 8)); for (let i = 8; i >= 0; i--) ctx.lineTo(half(i / 8) * g, y(i / 8)); ctx.closePath(); };
  cone(0.84); paint(ctx, mixHex('#4a566f', '#a02a18', heat * 0.7), 8);
  const pitch = 0.27, ph = ((turn % 1) + 1) % 1;
  for (let k = 5; k >= -1; k--) { // from the tip up, so each turn overlaps the one below it
    const a = (k - ph) * pitch, b = a + pitch * 0.5; // left end, right end (half a turn lower)
    if (b < -0.02 || a > 0.93) continue;
    const A = clamp(a, 0, 1), B = clamp(b, 0, 1), xl = -half(A) - 7 * (1 - A), xr = half(B) + 7 * (1 - B), th = 21 * (1 - (A + B) * 0.33), bulge = 13 * (1 - A);
    ctx.beginPath(); ctx.moveTo(xl, y(A) - th * 0.35); ctx.quadraticCurveTo(0, (y(A) + y(B)) / 2 + bulge - th * 0.4, xr, y(B) - th * 0.35);
    ctx.quadraticCurveTo(xr + 5, y(B) + th * 0.3, xr - 5, y(B) + th * 0.7); ctx.quadraticCurveTo(0, (y(A) + y(B)) / 2 + bulge + th * 0.9, xl + 5, y(A) + th * 0.7); ctx.quadraticCurveTo(xl - 5, y(A) + th * 0.3, xl, y(A) - th * 0.35);
    ctx.closePath(); paint(ctx, metal, 6);
    ctx.save(); ctx.clip(); ctx.fillStyle = 'rgba(18,16,54,0.30)'; ctx.fillRect(-100, -200, 100 - half(A) * 0.35, 200); ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.beginPath(); ctx.moveTo(half(A) * 0.2, y(A) - 30); ctx.lineTo(half(A) * 0.62, y(A) - 30); ctx.lineTo(half(A) * 0.4, y(A) + 70); ctx.lineTo(half(A) * -0.02, y(A) + 70); ctx.fill(); ctx.restore();
  }
  if (heat > 0.05) { ctx.save(); cone(1.02); ctx.clip(); ctx.globalCompositeOperation = 'screen'; const g = ctx.createLinearGradient(0, TOP, 0, 0); g.addColorStop(0, 'rgba(255,60,20,0)'); g.addColorStop(1, `rgba(255,150,40,${heat})`); ctx.fillStyle = g; ctx.fillRect(-100, TOP, 200, H); ctx.restore(); }
  if (spin > 0.5) { ctx.strokeStyle = `rgba(255,255,255,${(spin - 0.5) * 0.7})`; ctx.lineWidth = 3.5; for (const i of [0, 1, 2]) { const u = 0.12 + i * 0.25, w = half(u) + 18 + 5 * Math.sin(t * 31 + i * 2); ctx.beginPath(); ctx.ellipse(0, y(u) + 6, w, 9, 0, i % 2 ? 0.1 : 2.4, i % 2 ? 0.75 : 3.05); ctx.stroke(); } }
  ctx.restore();
  if (quake > 0.5) for (let i = 0; i < 8; i++) { // crumbs thrown up by the tip
    const q = (t * 1.9 + i * 0.37) % 1, s = i % 2 ? 1 : -1, r = 4 + hash(i) * 5; ctx.globalAlpha = Math.min(1, (1 - q) * 3);
    ctx.save(); ctx.translate(s * (16 + q * (60 + hash(i + 3) * 80)), -8 - Math.sin(q * Math.PI) * (38 + hash(i + 7) * 46)); ctx.rotate(q * 7 * s); box(ctx, -r, -r * 0.8, r * 2, r * 1.6, 2); paint(ctx, i % 3 ? '#8a6546' : '#b9a48c', 3.5); ctx.restore(); ctx.globalAlpha = 1;
  }
  // Collar and rubber bellows between drill and body
  const by = PIVOT + f.p.hy + f.bob + f.jy; ctx.save(); ctx.translate(f.jx * 0.8, 0);
  box(ctx, -58, by - 14, 116, -168 - by + 26, 10); paint(ctx, '#39425a', 7);
  ctx.strokeStyle = 'rgba(10,12,30,0.7)'; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(-50, (by - 168) / 2); ctx.lineTo(50, (by - 168) / 2); ctx.stroke();
  box(ctx, -84, -184, 168, 30, 13); paint(ctx, mixHex(STEEL, '#e8562c', heat * 0.6), 7.5);
  ctx.save(); ctx.clip(); ctx.fillStyle = 'rgba(18,16,54,0.28)'; ctx.fillRect(-90, -190, 48, 40); ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(-90, -181, 180, 6); ctx.restore();
  for (let i = 0; i < 4; i++) { const a = (i / 4 + turn * 0.25) % 1, x = -Math.cos(a * Math.PI) * 74; blob(ctx, x, -169, 6 * Math.sin(a * Math.PI) + 1, 6); ctx.fillStyle = DARK; ctx.fill(); }
  ctx.restore();
}

// Dents: x, y, depth, width. The deep sea squeezes the body here; `penyok` 0..1 pushes them in one after the other.
const DENTS = [[122, -192, 48, 42], [-120, -208, 42, 38], [-138, -58, 30, 27], [38, -268, 26, 30], [134, -34, 28, 25]];
const dentAt = (k, i) => { const u = Math.max(0, Math.min(1, k * 2.2 - i * 0.3)); return u * u * (3 - 2 * u); };
let crush = 0; // set by drawBori for the frame that is being drawn
const BEZ = [[-92, 0], [-132, -2, -140, -56, -138, -112], [-136, -214, -88, -270, 0, -270], [88, -270, 136, -214, 138, -112], [140, -56, 132, -2, 92, 0]];
const shell = (ctx, side) => { // gumdrop body; the profile is a little slimmer, its nose points right
  const k = side ? 0.9 : 1; ctx.beginPath(); ctx.moveTo(-92 * k, 0);
  if (crush < 0.01) { for (const c of BEZ.slice(1)) ctx.bezierCurveTo(c[0] * k, c[1], c[2] * k, c[3], c[4] * k, c[5]); ctx.closePath(); return; }
  let q = BEZ[0];
  for (const c of BEZ.slice(1)) {
    for (let i = 1; i <= 22; i++) {
      const u = i / 22, v = 1 - u, at = (n) => v ** 3 * q[n] + 3 * v * v * u * c[n] + 3 * v * u * u * c[2 + n] + u ** 3 * c[4 + n]; let x = at(0), y = at(1), push = 0;
      DENTS.forEach(([dx, dy, d, w], n) => { push += d * dentAt(crush, n) * Math.exp(-(((x - dx) ** 2 + (y - dy) ** 2) / (w * w))); });
      const l = Math.hypot(x, y + 128) || 1; x -= (x / l) * push; y -= ((y + 128) / l) * push; ctx.lineTo(x * k, y);
    }
    q = [c[4], c[5]];
  }
  ctx.closePath();
};

/** Creases and shade inside each dent, cracks on the glass when it gets serious. */
function dents(ctx, f) {
  const k = f.side ? 0.9 : 1; ctx.save(); shell(ctx, f.side); ctx.clip();
  DENTS.forEach(([x, y, d, w], n) => {
    const a = dentAt(crush, n); if (a < 0.02) return;
    const l = Math.hypot(x, y + 128), ux = -x / l, uy = -(y + 128) / l, X = (x + ux * d * 0.8 * a) * k, Y = y + uy * d * 0.8 * a, r = w * 0.95 * a;
    ctx.fillStyle = `rgba(60,18,50,${0.34 * a})`; blob(ctx, X, Y, r, r * 0.92); ctx.fill();
    ctx.strokeStyle = `rgba(255,244,205,${0.75 * a})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(X, Y, r * 1.02, Math.atan2(uy, ux) - 0.9, Math.atan2(uy, ux) + 0.9); ctx.stroke();
    ctx.strokeStyle = `rgba(46,14,44,${0.85 * a})`; ctx.lineWidth = 4.5;
    for (const g of [-0.62, 0.05, 0.7]) { const t = Math.atan2(uy, ux) + g, L = r * (g === 0.05 ? 1.25 : 0.95); ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(X + Math.cos(t + 0.18) * L * 0.55, Y + Math.sin(t + 0.18) * L * 0.55); ctx.lineTo(X + Math.cos(t) * L, Y + Math.sin(t) * L); ctx.stroke(); }
  });
  ctx.restore();
}

/** Cutaway: a thick shell with a dark, empty room inside; `isi` fills it with golden oil. */
function cutaway(ctx, c, f, k) {
  const { t, side } = f, lvl = clamp(c.isi ?? 0), y = 4 - lvl * 276; ctx.save(); ctx.globalAlpha = k;
  shell(ctx, side); ctx.save(); ctx.clip(); ctx.fillStyle = f.color; ctx.fillRect(-160, -290, 320, 300);
  ctx.translate(0, -132); ctx.scale(0.845, 0.86); ctx.translate(0, 132); shell(ctx, side); paint(ctx, '#0b1530', 8); ctx.save(); ctx.clip();
  for (let i = 0; i < 7; i++) { // slow swirls: nothing but air
    const q = (t * 0.16 + i / 7) % 1, x = -96 + hash(i) * 192, yy = -20 - q * 230; ctx.strokeStyle = `rgba(170,215,255,${0.75 * Math.sin(q * Math.PI)})`; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x, yy, 13 + hash(i + 5) * 7, t + i, t + i + 4.2); ctx.stroke();
  }
  if (lvl > 0.005) {
    const g = ctx.createLinearGradient(0, y, 0, 0); g.addColorStop(0, '#ffd257'); g.addColorStop(1, '#c97410'); ctx.fillStyle = g; const amp = 6 * (1 - lvl) + 1;
    ctx.beginPath(); ctx.moveTo(-160, 12); for (let i = 0; i <= 16; i++) ctx.lineTo(-160 + i * 20, y + Math.sin(i * 0.8 + t * 5) * amp); ctx.lineTo(160, 12); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,248,205,0.95)'; ctx.lineWidth = 5; ctx.beginPath(); for (let i = 0; i <= 16; i++) ctx.lineTo(-160 + i * 20, y + Math.sin(i * 0.8 + t * 5) * amp); ctx.stroke();
    for (let i = 0; i < 9; i++) { const q = (t * 0.35 + hash(i)) % 1, yy = -q * lvl * 262; ctx.fillStyle = `rgba(255,250,215,${0.8 * Math.sin(q * Math.PI)})`; blob(ctx, -100 + hash(i + 3) * 200 + Math.sin(t * 3 + i) * 5, yy, 4 + hash(i + 7) * 5); ctx.fill(); }
  }
  ctx.restore(); ctx.restore(); shell(ctx, side); ctx.strokeStyle = OUTLINE; ctx.lineWidth = 9; ctx.stroke(); ctx.restore();
}

function body(ctx, c, f) {
  const { side, back, heat } = f, col = f.color, d = (k) => mixHex(col, '#5a1c3c', k), ox = side ? 30 : 0;
  shell(ctx, side); ctx.fillStyle = col; ctx.fill();
  ctx.save(); shell(ctx, side); ctx.clip();
  ctx.fillStyle = d(0.2); ctx.fillRect(-150, -34, 300, 40); // lower skirt
  ctx.fillStyle = '#ffe9a8'; ctx.fillRect(-150, -62, 300, 28); ctx.fillStyle = DARK; // hazard stripe
  if (f.dive) { ctx.fillStyle = '#eef4f7'; ctx.fillRect(-150, -62, 300, 28); ctx.strokeStyle = '#1aa6b4'; ctx.lineWidth = 9; ctx.beginPath(); for (let i = 0; i <= 60; i++) ctx.lineTo(-150 + i * 5, -48 + Math.sin(i * 0.72 + f.t * 1.6) * 6); ctx.stroke(); } // a wave instead of the site stripes
  else for (let i = -5; i < 6; i++) { const x = i * 34 + ox * 0.4; ctx.beginPath(); ctx.moveTo(x, -62); ctx.lineTo(x + 17, -62); ctx.lineTo(x + 3, -34); ctx.lineTo(x - 14, -34); ctx.closePath(); ctx.fill(); }
  if (heat > 0.02) { const g = ctx.createLinearGradient(0, 0, 0, -250); g.addColorStop(0, `rgba(255,60,20,${0.75 * heat})`); g.addColorStop(1, 'rgba(255,80,30,0)'); ctx.fillStyle = g; ctx.fillRect(-150, -280, 300, 290); }
  ctx.fillStyle = 'rgba(46,16,70,0.22)'; ctx.beginPath(); ctx.moveTo(-160, -290); ctx.lineTo(-40, -290); ctx.bezierCurveTo(-150, -210, -122, -60, -74, 10); ctx.lineTo(-160, 10); ctx.fill(); // cel shade
  ctx.fillStyle = 'rgba(255,250,225,0.5)'; ctx.beginPath(); ctx.moveTo(62, -252); ctx.bezierCurveTo(112, -226, 126, -180, 126, -120); ctx.lineTo(115, -120); ctx.bezierCurveTo(114, -176, 100, -214, 56, -240); ctx.fill();
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-150, -62); ctx.lineTo(150, -62); ctx.moveTo(-150, -34); ctx.lineTo(150, -34); ctx.stroke();
  // panel seam, bolts and scratches: he has worked before
  ctx.strokeStyle = d(0.55); ctx.lineWidth = 4;
  if (side) { ctx.beginPath(); ctx.moveTo(-54, -262); ctx.quadraticCurveTo(-76, -160, -66, -62); ctx.stroke(); }
  ctx.fillStyle = d(0.5); for (const x of [-96, -32, 32, 96]) { blob(ctx, x + ox * 0.4, -18, 5.5); ctx.fill(); }
  ctx.strokeStyle = 'rgba(255,246,214,0.85)'; ctx.lineWidth = 4; const sc = (a, b, e, g) => { ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(e, g); ctx.stroke(); };
  if (!back) { sc(-94, -222, -78, -236); sc(-86, -214, -76, -223); sc(70, -12, 84, -24); } else { sc(70, -120, 92, -140); sc(76, -108, 88, -119); }
  ctx.restore();
  if (back) { // service hatch with vents, exhaust, power light
    box(ctx, -66, -204, 132, 118, 20); paint(ctx, d(0.13), 6.5);
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 7; for (const y of [-172, -150, -128]) { ctx.beginPath(); ctx.moveTo(-36, y); ctx.lineTo(36, y); ctx.stroke(); }
    for (const [x, y] of [[-52, -190], [52, -190], [-52, -100], [52, -100]]) { blob(ctx, x, y, 5); ctx.fillStyle = OUTLINE; ctx.fill(); }
    blob(ctx, 0, -104, 8); paint(ctx, mixHex('#1c6b68', c.aksen, 0.5 + 0.5 * Math.sin(f.t * 3)), 4);
  }
  shell(ctx, side); ctx.strokeStyle = OUTLINE; ctx.lineWidth = 9; ctx.stroke();
}

function face(ctx, c, f) {
  const { p, t, side, lk, ly, talk, blink } = f, A = c.aksen, bx = side ? 46 : lk * 9, by = -146 + ly * 4;
  ctx.save();
  if (side) { shell(ctx, true); ctx.clip(); }
  const w = side ? 172 : 214, screen = (g) => box(ctx, bx - w / 2 - g, by - 66 - g, w + g * 2, 132 + g * 2, 54 + g);
  screen(f.dive ? 13 : 9); paint(ctx, f.dive ? '#c98a35' : mixHex(f.color, '#6a2440', 0.32), 6);
  if (f.dive) { ctx.fillStyle = '#6d4413'; for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + 0.26, m = (v, e) => Math.sign(v) * Math.abs(v) ** e; blob(ctx, bx + m(Math.cos(a), 0.62) * (w / 2 + 5), by + m(Math.sin(a), 0.62) * 71, 4.2); ctx.fill(); } } // brass porthole with bolts
  screen(0); paint(ctx, '#0c1730', 5);
  screen(-2); ctx.clip();
  const g = ctx.createRadialGradient(bx, by + 8, 10, bx, by, 130); g.addColorStop(0, 'rgba(40,130,150,0.55)'); g.addColorStop(1, 'rgba(12,23,48,0)'); ctx.fillStyle = g; ctx.fillRect(-150, -240, 320, 200);
  const cx = bx + lk * (side ? 5 : 11), cy = by + ly * 9, on = 0.72 + f.lamp * 0.28;
  for (const s of [-1, 1]) {
    const far = side && s > 0 ? 0.72 : 1, ex = cx + s * (side ? 36 : 50) - (side ? 4 : 0), ey = cy - 8;
    ctx.fillStyle = `rgba(255,112,140,${0.6 * p.flush})`; blob(ctx, ex + s * 20, ey + 46, 15 * far, 8); ctx.fill();
    const open = clamp(p.eye, 0, 1.4) * blink * (1 - clamp(p.joy)), arc = p.strain < 0.5 && open < 0.24;
    glow(ctx, ex, ey, 58, '79,240,224', 0.42 * on);
    ctx.strokeStyle = A; ctx.lineWidth = 10;
    if (p.strain > 0.5 && Math.sin(t * 1.7) < 0.8) { ctx.lineWidth = 9; const j = Math.sin(t * 37) * 1.2; ctx.beginPath(); ctx.moveTo(ex + s * 17 * far, ey - 17 + j); ctx.lineTo(ex - s * 14 * far, ey + j); ctx.lineTo(ex + s * 17 * far, ey + 17 + j); ctx.stroke(); }
    else if (arc || p.lid > 0.85) { ctx.beginPath(); if (p.joy > 0.12) ctx.ellipse(ex, ey + 13, 22 * far, 25, 0, 1.1 * Math.PI, 1.9 * Math.PI); else ctx.ellipse(ex, ey - 4, 21 * far, 15, 0, 0.12 * Math.PI, 0.88 * Math.PI); ctx.stroke(); }
    else {
      const h = 33 * open, rx = 26 * far * (1 + (1 - blink) * 0.15), lidY = ey - h + p.lid * h * 1.9, sl = clamp(p.brow, -12, 12) * 1.15, press = Math.abs(p.brow) * 0.7;
      ctx.save(); blob(ctx, ex, ey, rx, h); ctx.clip();
      ctx.beginPath(); ctx.moveTo(ex + s * 40, lidY + press - sl * 1.1 - (p.lid || p.brow ? 0 : 40)); ctx.lineTo(ex - s * 40, lidY + press + sl * 1.4 - (p.lid || p.brow ? 0 : 40)); ctx.lineTo(ex - s * 40, ey + 60); ctx.lineTo(ex + s * 40, ey + 60); ctx.closePath(); ctx.clip();
      const e = ctx.createLinearGradient(0, ey - 33, 0, ey + 33); e.addColorStop(0, '#22b9c4'); e.addColorStop(0.55, A); e.addColorStop(1, '#c9fff4'); ctx.fillStyle = e; ctx.fillRect(ex - 40, ey - 60, 80, 120);
      const px = ex + lk * 7 * far, py = ey + ly * 8 + p.lid * 9; // dark pupil: he really looks at things
      blob(ctx, px, py, 14.5 * far, 18.5 * Math.min(1, open)); ctx.fillStyle = '#0b3550'; ctx.fill();
      const tw = 1 + p.spark * (0.35 + 0.15 * Math.sin(t * 6)); ctx.fillStyle = '#fff'; blob(ctx, px + 6 * far, py - 8, 7 * tw * far, 7.5 * tw); ctx.fill(); blob(ctx, px - 6 * far, py + 9, 3.4 * tw); ctx.fill();
      if (p.spark > 0.4) { ctx.save(); ctx.translate(px - 4, py + 7); ctx.rotate(t); ctx.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 2.5 : 8 * p.spark; ctx.lineTo(Math.cos(i * TAU / 8) * r, Math.sin(i * TAU / 8) * r); } ctx.closePath(); ctx.fill(); ctx.restore(); }
      ctx.restore();
    }
    const y0 = ey - 43 + p.browY + (p.lid > 0.4 ? 8 : 0) - talk * 3; // brows
    ctx.strokeStyle = '#bffcf2'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(ex + s * 18 * far, y0 + 4 - p.brow * 0.45); ctx.quadraticCurveTo(ex + s * 2, y0 - 5, ex - s * 15 * far, y0 + p.brow * 0.8); ctx.stroke();
    if (p.tear > 0.2) { // a pool under the eye, then a drop that rolls down
      const q = (t * 0.45 + (s > 0 ? 0.5 : 0)) % 1; ctx.fillStyle = `rgba(190,238,255,${0.9 * p.tear})`; blob(ctx, ex, ey + 27, 19 * far, 6 + Math.sin(t * 4)); ctx.fill(); wet(ctx, ex + s * 12, ey + 30 + q * q * 44, 6.5, clamp((1 - q) * 4) * p.tear);
    }
  }
  const m = Math.max(talk, p.gape * 0.75), mx = cx + (side ? 2 : lk * 3), my = cy + 34; // mouth
  ctx.strokeStyle = A; ctx.lineWidth = 7;
  if (m > 0.12) {
    const mw = 20 + p.mouth * 8, h = 8 + m * 25, lips = () => { ctx.beginPath(); if (p.mouth > 0.35) { ctx.moveTo(mx - mw, my - 6); ctx.quadraticCurveTo(mx, my - 2, mx + mw, my - 6); ctx.quadraticCurveTo(mx + mw * 0.9, my - 4 + h, mx, my - 4 + h); ctx.quadraticCurveTo(mx - mw * 0.9, my - 4 + h, mx - mw, my - 6); } else if (p.mouth < -0.3) { ctx.moveTo(mx - mw * 1.2, my + h * 0.5); ctx.quadraticCurveTo(mx, my - h * 0.9, mx + mw * 1.2, my + h * 0.5); ctx.quadraticCurveTo(mx, my + h * 0.35, mx - mw * 1.2, my + h * 0.5); } else ctx.ellipse(mx, my + 2, mw * 0.62, h * 0.58, 0, 0, TAU); ctx.closePath(); };
    lips(); ctx.fillStyle = '#7a1f46'; ctx.fill(); ctx.save(); ctx.clip(); ctx.fillStyle = '#ff7f9a'; blob(ctx, mx, my + h * 0.85, mw * 0.7, h * 0.4); ctx.fill(); ctx.restore(); ctx.lineWidth = 5; lips(); ctx.stroke();
    if (p.tongue > 0.3) { box(ctx, mx - 10, my + 2, 20, 12 + p.tongue * (12 + 3 * Math.sin(t * 9)), 10); ctx.fillStyle = '#ff7f9a'; ctx.fill(); ctx.strokeStyle = '#b8365c'; ctx.lineWidth = 3; ctx.stroke(); }
  } else { const q = p.mouth * 11; ctx.beginPath(); ctx.moveTo(mx - 17, my - q * 0.4); if (p.strain > 0.3) { for (let i = 1; i < 5; i++) ctx.lineTo(mx - 17 + i * 8.5, my + (i % 2 ? 5 : -5)); } else ctx.quadraticCurveTo(mx, my + q, mx + 17, my - q * 0.4); ctx.stroke(); }
  // glass: scan lines and one slanted reflection
  ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.beginPath(); ctx.moveTo(bx + w * 0.22, by - 70); ctx.lineTo(bx + w * 0.38, by - 70); ctx.lineTo(bx + w * 0.16, by + 70); ctx.lineTo(bx, by + 70); ctx.fill();
  ctx.restore();
  if (side) { shell(ctx, true); ctx.strokeStyle = OUTLINE; ctx.lineWidth = 9; ctx.stroke(); }
}

/** Hairline cracks from the corner of the screen. */
function cracks(ctx, a) {
  ctx.strokeStyle = `rgba(225,248,255,${0.9 * a})`; ctx.lineWidth = 3.5;
  for (const L of [[[98, -196], [76, -184], [66, -168], [46, -162]], [[76, -184], [58, -190], [50, -204]], [[66, -168], [72, -148], [64, -134]], [[-100, -96], [-80, -100], [-68, -92]]]) { ctx.beginPath(); L.forEach((q, i) => (i ? ctx.lineTo(...q) : ctx.moveTo(...q))); ctx.stroke(); }
}

function lamp(ctx, c, f) {
  const { side, back, lamp: L, t } = f, x = side ? 46 : back ? 0 : f.lk * 5, y = -246;
  if (back) { box(ctx, -40, -262, 80, 20, 9); paint(ctx, DARK, 6); return; }
  if (L > 0.03) glow(ctx, x + (side ? 8 : 0), y, 34 + L * 10, '255,236,160', 0.9 * L * (0.95 + 0.05 * Math.sin(t * 17)));
  box(ctx, x - 44, y - 5, 88, 18, 9); paint(ctx, DARK, 6);
  blob(ctx, x, y, side ? 21 : 27, 27); paint(ctx, STEEL, 7); blob(ctx, x + (side ? 5 : 0), y, side ? 13 : 17, 17); paint(ctx, mixHex('#66705f', '#fff6c8', clamp(L * 1.6)), 5);
  ctx.fillStyle = 'rgba(255,255,255,0.9)'; blob(ctx, x + 6, y - 6, 4.5); ctx.fill();
}

function antenna(ctx, c, f) {
  const { p, t, side, back } = f, x0 = side ? -34 : back ? -58 : 58, y0 = -252, up = clamp((p.ant + 1) / 2), s = back ? -1 : 1;
  const out = side ? -1 : s, tx = x0 + (out * (56 * (1 - up) + 12 * up)) + p.antX * (back ? -0.4 : 1) + f.lag, ty = y0 + 14 - up * 84 + f.lagY;
  const kx = x0 + out * 12 * (1 - up) + p.antX * 0.1, ky = y0 - 44 * (0.65 + up * 0.35);
  const path = () => { ctx.beginPath(); ctx.moveTo(x0, y0 + 8); ctx.quadraticCurveTo(kx, ky, tx, ty); ctx.stroke(); };
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 14; path(); ctx.strokeStyle = STEEL; ctx.lineWidth = 5; path();
  if (p.rings > 0.05) for (let i = 0; i < 3; i++) { const q = (t * 0.75 + i / 3) % 1; ctx.strokeStyle = `rgba(79,240,224,${Math.sin(q * Math.PI) * 0.95 * p.rings})`; ctx.lineWidth = 6 - q * 2.5; blob(ctx, tx, ty, 16 + q * 42); ctx.stroke(); }
  glow(ctx, tx, ty, 21, '79,240,224', 0.6 + 0.2 * Math.sin(t * 4));
  blob(ctx, tx, ty, 13 + Math.sin(t * 4) + p.rings * 2); paint(ctx, mixHex(c.aksen, '#ffffff', 0.25 + 0.25 * Math.sin(t * 4)), 6); ctx.fillStyle = '#fff'; blob(ctx, tx + 4, ty - 4, 3.6); ctx.fill();
}

/** Short arm with a mitten gripper. Pose targets are for the front view; the profile swings the same reach forward. */
function arm(ctx, c, f, i, target, kx, ky) {
  const { p, side, back } = f, s = i ? 1 : -1, home = [s * 130, -96];
  let root = [home[0] * kx, home[1] * ky], to = [target[0], target[1]], bend = i ? p.rb : p.lb, thumb = s;
  if (side) { // far arm (right hand of the pose) reaches out in front; the near one stays off the face: low, or up along his back
    const up = clamp((-90 - target[1]) / 60); root = i ? [98, -92] : [-52, -84]; thumb = 1; bend = target[1] < -90 ? -1 : 1;
    to = [root[0] + (i ? Math.abs(target[0] - home[0]) + 8 : (Math.abs(target[0] - home[0]) * 0.8 + 12) * (1 - up) - 34 * up), root[1] + target[1] - home[1]];
  }
  if (back) { root[0] *= -1; to[0] *= -1; bend = -bend; thumb = -s; }
  const shade = side && i ? 0.28 : 0, cloth = mixHex(mixHex('#46526e', '#c2412a', f.heat * 0.45), '#1a1440', shade), glove = mixHex(mixHex(mixHex('#e9eef5', '#ff9a6a', f.heat * 0.5), '#c9efff', f.ice * 0.5), '#1a1440', shade);
  const a = drawLimb(ctx, root, to, { l1: 62, l2: 58, w: 31, w2: 28, color: cloth, bend, line: 7 });
  ctx.save(); ctx.translate(...a.end); ctx.rotate(a.angle); drawHand(ctx, [3, 0], 0, glove, { size: 25, thumb: thumb * (back ? -1 : 1), grip: p.grip > 0.5 });
  box(ctx, -21, -20, 17, 40, 7); paint(ctx, mixHex(c.aksen, '#1a1440', 0.18 + shade), 6); ctx.restore();
  blob(ctx, ...root, 22); paint(ctx, mixHex(STEEL, '#1a1440', shade), 7); blob(ctx, ...root, 8); ctx.fillStyle = DARK; ctx.fill();
}

/** Frost, snow cap, icicles and water that sit ON the body. */
function weather(ctx, c, f) {
  const { t, wet: W, ice: I, side } = f, k = side ? 0.9 : 1;
  if (I > 0.03) {
    ctx.save(); shell(ctx, side); ctx.clip(); ctx.globalAlpha = clamp(I * 3);
    ctx.fillStyle = 'rgba(232,249,255,0.92)'; ctx.beginPath(); ctx.moveTo(-160, -300); ctx.lineTo(160, -300); ctx.lineTo(160, -200 + (I - 1) * 60); // snow over the shoulders, thin at the lamp
    for (const [x, y] of [[118, -186], [92, -222], [70, -208], [42, -240], [0, -262], [-40, -238], [-66, -206], [-92, -222], [-120, -178]]) ctx.lineTo(x * k, y + (I - 1) * 58); ctx.lineTo(-160, -200 + (I - 1) * 60); ctx.fill(); ctx.globalAlpha = I;
    ctx.strokeStyle = 'rgba(240,252,255,0.95)'; ctx.lineWidth = 4; // frost stars
    for (const [x, y, r] of [[-116, -98, 13], [118, -76, 12], [-60, -20, 10], [46, -20, 9]]) for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3 + 0.3; ctx.beginPath(); ctx.moveTo(x * k - Math.cos(a) * r, y - Math.sin(a) * r); ctx.lineTo(x * k + Math.cos(a) * r, y + Math.sin(a) * r); ctx.stroke(); }
    ctx.restore(); ctx.globalAlpha = clamp(I * 1.5);
    for (const [x, h] of [[-84, 24], [-62, 38], [-40, 20], [44, 28], [66, 42], [86, 22]]) { ctx.beginPath(); ctx.moveTo(x * k - 9, -4); ctx.lineTo(x * k + 9, -4); ctx.lineTo(x * k, -4 + h * I); ctx.closePath(); paint(ctx, '#d6f3ff', 4); }
    ctx.globalAlpha = 1;
  }
  if (W > 0.03) {
    ctx.save(); shell(ctx, side); ctx.clip(); ctx.strokeStyle = `rgba(255,255,255,${0.8 * W})`; ctx.lineWidth = 7; ctx.beginPath(); ctx.ellipse(-20, -130, 96 * k, 122, 0, 1.12 * Math.PI, 1.36 * Math.PI); ctx.stroke(); ctx.restore();
    const n = Math.round(4 + W * 6);
    for (let i = 0; i < n; i++) { const a = [-116, 112, -92, 96, -30, 34, -122, 122, -70, 72][i] * k, top = [-150, -170, -214, -206, -30, -26, -90, -84, -22, -40][i], q = (t * (0.22 + hash(i) * 0.2) + hash(i + 20)) % 1; wet(ctx, a, top + q * q * 60, 6 + hash(i + 4) * 3.5, W * clamp((1 - q) * 5) * clamp(q * 8)); }
  }
}

/** Sweat, steam, cold breath and drips in the air around him. */
function air(ctx, c, f) {
  const { p, t, heat, wet: W, ice } = f;
  if (p.sweat > 0.1) for (let i = 0; i < 4; i++) { const q = (t * 0.9 + i * 0.27) % 1, s = i % 2 ? 1 : -1; wet(ctx, s * (104 + q * 34), -226 - Math.sin(q * 2.4) * 26 + q * q * 60, 7.5, clamp((1 - q) * 3) * clamp(q * 8) * clamp(p.sweat)); }
  if (heat > 0.15) for (let i = 0; i < 5; i++) { const q = (t * 0.55 + i * 0.2) % 1, x = [-86, 30, 96, -30, -112][i]; ctx.globalAlpha = Math.sin(q * Math.PI) * 0.9 * heat; blob(ctx, x + Math.sin(t * 2 + i * 2) * 8, -232 - q * 74 + Math.abs(x) * 0.25, 9 + q * 15); ctx.fillStyle = '#fff3ea'; ctx.fill(); ctx.globalAlpha = 1; }
  if (ice > 0.3 && !f.back) for (let i = 0; i < 3; i++) { const q = (t * 0.45 + i / 3) % 1, x0 = f.side ? 118 : 46; ctx.globalAlpha = Math.sin(q * Math.PI) * 0.6 * ice; blob(ctx, x0 + q * 62, -100 - q * 34, 7 + q * 14); ctx.fillStyle = '#eefaff'; ctx.fill(); ctx.globalAlpha = 1; }
  if (W > 0.3) for (let i = 0; i < 4; i++) { const q = (t * 0.8 + i * 0.29) % 1; wet(ctx, [-104, 98, -60, 128][i], 4 + q * q * 110, 7, W * clamp((1 - q) * 4)); }
}
