// One configurable, jointed 2D rig for every new character (512x768, soles at y=768).
// Do NOT copy this file to make a character: add an entry to people.js (hair, outfit, hat, item, colours).
// Rig origin = ground centre, y negative = up. Poses are numeric, so any pose blends into any other.
import { poseAt } from '../../engine/acting.js';
import { OUTLINE, drawLimb, drawHand, drawShoe, mixHex } from './rig.js';

export const PERSON_DEFAULTS = {
  body: 'human',          // 'human' | 'robot'
  height: 1, build: 1, headScale: 1, // child: height .74, headScale 1.18
  skin: '#f0bf98', eyeColor: '#6b452c', eyeSize: 1,
  hair: 'short', hairColor: '#2a2030',       // see HAIR_STYLES
  outfit: 'shirt',                           // see OUTFITS
  topColor: '#f2efe6', outfitColor: '#3f7fc4', pantsColor: '#2b3550', shoeColor: '#4a3324', soleAccent: null,
  scarfColor: null, hat: 'none', hatColor: '#d9b46a',
  glasses: 'none',                           // 'none' | 'round' | 'visor'
  backpack: null, beard: false, held: 'none', accent: '#4fe3e0', // accent = glowing trims, screens, robot eyes
  age: 0, facing: 'front', dir: null, look: 0,
};
export const HAIR_STYLES = ['short', 'messy', 'spiky', 'parted', 'curly', 'long', 'bob', 'bun', 'ponytail', 'hijab', 'bald'];
export const OUTFITS = ['shirt', 'jacket', 'vest', 'overalls', 'dress', 'uniform', 'suit', 'robe', 'safety', 'labcoat'];
export const HATS = ['none', 'cap', 'straw', 'beanie', 'helmet', 'peci', 'headband', 'hardhat', 'goggles'];
export const HELD = ['none', 'tablet', 'phone', 'book', 'basket', 'hoe', 'staff', 'flower', 'lantern', 'sandal'];

// lh/rh = left/right hand targets, lb/rb = elbow side, eye 0..1.3, joy 1 = smiling arcs, mouth -1 sad .. 1 smile, gape = open mouth.
const base = { lean: 0, crouch: 0, lh: [-88, -205], rh: [88, -205], lb: 1, rb: -1, tilt: 0, headX: 0, headY: 0, look: 0, lookY: 0, brow: 0, browY: 0, eye: 1, joy: 0, mouth: 0.6, gape: 0, tear: 0, walk: 0, bounce: 0, armOver: 0, gigil: 0, seated: false };
export const PERSON_POSES = {
  base,
  idle: {}, neutral: { mouth: 0.2 },
  talking: { rh: [118, -300], rb: 1, mouth: 0.8, tilt: 0.03 },
  talk_open: { rh: [146, -300], lh: [-138, -290], rb: 1, lb: -1, lean: 4, browY: -4, mouth: 0.8 },
  explain: { rh: [128, -352], rb: 1, lh: [-60, -250], look: 0.3, tilt: 0.05, browY: -3, mouth: 0.7 },
  point_side: { rh: [186, -350], rb: 1, look: 0.8, lean: 6, mouth: 0.7 },
  point_up: { rh: [120, -470], rb: 1, look: 0.4, lookY: -0.9, tilt: -0.08, eye: 1.2, browY: -6, mouth: 0.9 },
  wave: { rh: [132, -440], rb: 1, joy: 1, mouth: 1, tilt: 0.08, bounce: 0.3 },
  happy: { joy: 1, mouth: 1, gape: 0.5, tilt: 0.05, lh: [-104, -262], rh: [104, -262], lb: -1, rb: 1, headY: -3 },
  cheer: { lh: [-118, -474], rh: [118, -474], lb: -1, rb: 1, joy: 1, mouth: 1, gape: 0.9, bounce: 1, headY: -6 },
  laugh: { joy: 1, mouth: 1, gape: 1, tilt: -0.1, headY: -5, rh: [22, -262], lh: [-90, -226], lean: -4, bounce: 0.5 },
  proud: { lh: [-82, -232], rh: [82, -232], lb: 1, rb: -1, lean: -3, tilt: -0.05, joy: 1, mouth: 1, headY: -4 },
  hands_hips: { lh: [-66, -224], rh: [66, -224], lb: 1, rb: -1, mouth: 0.4, brow: 2 },
  think: { rh: [34, -372], rb: -1, lh: [18, -272], lb: 1, look: 0.5, lookY: -0.6, tilt: 0.1, brow: 3, mouth: -0.1, armOver: 1 },
  shrug: { lh: [-140, -308], rh: [140, -308], lb: -1, rb: 1, tilt: 0.12, browY: -7, mouth: -0.3 },
  surprised: { lh: [-112, -318], rh: [112, -318], lb: -1, rb: 1, lean: -7, eye: 1.3, brow: -6, browY: -10, gape: 0.8, mouth: 0, headY: -5 },
  scared: { lh: [-40, -330], rh: [40, -330], lean: -9, crouch: 14, eye: 1.3, brow: -10, browY: -6, gape: 0.4, mouth: -0.8, headY: 8 },
  sad: { lean: 3, tilt: 0.14, headY: 12, lookY: 0.8, eye: 0.7, brow: -10, mouth: -1, lh: [-78, -204], rh: [78, -204] },
  cry: { rh: [36, -404], rb: 1, tilt: 0.12, headY: 10, eye: 0, brow: -12, mouth: -1, gape: 0.3, tear: 1, armOver: 1, lh: [-70, -210] },
  angry: { lh: [-88, -230], rh: [88, -230], lean: 7, brow: 10, eye: 0.8, mouth: -1, headY: 3 },
  determined: { rh: [58, -300], rb: -1, lean: 5, brow: 8, eye: 0.9, mouth: 0.1 },
  heart: { rh: [20, -296], tilt: 0.08, joy: 1, mouth: 1, headY: 3 },
  shy: { lh: [-14, -240], rh: [14, -240], tilt: 0.14, look: -0.4, lookY: 0.6, mouth: 0.6, headY: 5, brow: -4 },
  hold_item: { lh: [-36, -270], rh: [40, -270], lookY: 0.5, mouth: 0.4, headY: 3 },
  show_item: { rh: [120, -340], rb: 1, look: 0.6, joy: 0, eye: 1.1, mouth: 1, browY: -4 },
  look_up: { look: 0.4, lookY: -1, tilt: -0.13, eye: 1.2, brow: -4, browY: -7, mouth: 0.6, headY: -4 },
  look_down: { lookY: 1, tilt: 0.06, headY: 9, eye: 0.8, mouth: 0.1 },
  look_away: { look: -0.9, tilt: -0.05, mouth: 0.1 },
  wonder: { look: 0.4, lookY: -0.7, tilt: -0.08, eye: 1.3, brow: -6, browY: -9, gape: 0.35, mouth: 0.8, rh: [24, -296] },
  work: { rh: [96, -262], lh: [40, -236], lb: 1, rb: 1, lean: 22, crouch: 22, lookY: 0.9, look: 0.5, headY: 6, mouth: 0.1 },
  walk: { walk: 1, lean: 5, look: 0.9, mouth: 0.5 },
  walk_happy: { walk: 1, lean: 3, look: 0.8, joy: 1, mouth: 1, bounce: 0.35 },
  walk_sad: { walk: 1, lean: 12, look: 0.7, lookY: 0.9, headY: 12, tilt: 0.1, brow: -9, mouth: -0.8, eye: 0.7 },
  run: { walk: 1.35, lean: 22, look: 0.95, brow: 4, mouth: 0.2, gape: 0.25 },
  panjat: { lh: [-70, -470], rh: [108, -330], lb: -1, rb: 1, crouch: 4, lean: 5, tilt: 0.06, lookY: -0.8, headY: -4, brow: 5, mouth: 0.1 },
  panjat2: { lh: [-108, -330], rh: [70, -470], lb: -1, rb: 1, crouch: 20, lean: -5, tilt: -0.06, lookY: -0.8, headY: -4, brow: 5, mouth: 0.1 },
  angkat_berat: { lh: [-112, -456], rh: [112, -456], lb: -1, rb: 1, crouch: 12, brow: 7, eye: 0.9, mouth: 0.7, gape: 0.25, headY: 6, lookY: -0.7, gigil: 0.25 },
  jatuh: { lh: [-150, -400], rh: [150, -410], lb: -1, rb: 1, walk: 0.5, eye: 1.3, brow: -9, browY: -10, gape: 1, mouth: -0.4, headY: -6, gigil: 0.5 },
  jatuh2: { lh: [-104, -462], rh: [168, -300], lb: -1, rb: 1, walk: 0.45, lean: 10, tilt: 0.1, eye: 1.3, brow: -9, browY: -10, gape: 1, mouth: -0.4, headY: -6, gigil: 0.5 },
  mendarat: { lh: [-150, -262], rh: [150, -262], lb: -1, rb: 1, crouch: 96, headY: 16, eye: 0.15, brow: 7, gape: 0.25, mouth: -0.7 },
  jongkok: { lh: [-104, -214], rh: [104, -214], lb: -1, rb: 1, crouch: 84, headY: 6, lookY: -0.4, brow: 5, mouth: 0.5 },
  duduk_pusing: { seated: true, crouch: 100, lh: [-112, -122], rh: [112, -122], lb: -1, rb: 1, tilt: 0.16, headY: 8, eye: 0.45, brow: -6, browY: -4, gape: 0.3, mouth: -0.2 },
  terpeleset: { lh: [-150, -372], rh: [136, -430], lb: -1, rb: 1, lean: -20, eye: 1.3, brow: -8, browY: -10, gape: 0.8, mouth: -0.2, headY: -4 },
  sesak: { lh: [-44, -372], rh: [44, -372], lb: 1, rb: -1, armOver: 1, crouch: 12, eye: 1.3, brow: -11, browY: -8, mouth: -1, headY: 2, gigil: 0.6 },
  menggigil: { lh: [44, -286], rh: [-44, -276], lb: 1, rb: -1, armOver: 1, crouch: 10, headY: 14, eye: 0.7, brow: -9, mouth: -0.8, gape: 0.12, gigil: 1 },
  terkapar: { lh: [-128, -300], rh: [128, -292], lb: -1, rb: 1, eye: 0.35, brow: -5, gape: 0.6, mouth: 0.2 },
  incar: { rh: [136, -452], rb: 1, lh: [-66, -224], lb: 1, lean: 16, headY: 16, headX: 8, tilt: 0.08, lookY: 0.9, eye: 0.42, brow: 8, browY: 2, mouth: -0.5 },
  selidik: { rh: [92, -214], lh: [-66, -224], lb: 1, lean: 16, headY: 20, headX: 8, tilt: 0.1, lookY: 0.95, eye: 0.40, brow: 5, browY: 3, mouth: -0.2 },
  sit: { seated: true, lh: [-52, -118], rh: [52, -118], mouth: 0.5 },
  sit_happy: { seated: true, lh: [-52, -118], rh: [52, -118], joy: 1, mouth: 1, tilt: 0.06 },
  sit_sad: { seated: true, lh: [-40, -122], rh: [40, -122], headY: 14, tilt: 0.1, eye: 0.5, brow: -10, mouth: -1, tear: 0.5 },
  sit_look_up: { seated: true, lh: [-60, -110], rh: [60, -110], look: 0.4, lookY: -1, tilt: -0.12, eye: 1.2, browY: -7, mouth: 0.8 },
};

const TAU = Math.PI * 2;
const line = (ctx, pts) => { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p))); ctx.stroke(); };
const blob = (ctx, x, y, rx, ry = rx, rot = 0) => { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, TAU); };
const box = (ctx, x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };
const paint = (ctx, fill, w = 7.5) => { ctx.fillStyle = fill; ctx.fill(); if (w) { ctx.strokeStyle = OUTLINE; ctx.lineWidth = w; ctx.stroke(); } };
const dark = (c, k = 0.25) => mixHex(c, '#1a1440', k);

function blinkAt(t, seed) {
  const n = Math.floor(t / 2.9 + seed), h = Math.abs(Math.sin(n * 12.9898 + seed) * 43758.5453) % 1;
  const d = Math.abs(t - ((n - seed) * 2.9 + 0.4 + h * 1.9));
  return d < 0.09 ? d / 0.09 : 1;
}

export function drawPerson(ctx, t, mood = 'idle', props = {}, talkAmplitude = null) {
  const c = { ...PERSON_DEFAULTS, ...props };
  const keys = c.acting?.length ? c.acting : [{ t: -99, pose: PERSON_POSES[mood] ? mood : 'idle' }];
  const p = poseAt(PERSON_POSES, keys, t), was = poseAt(PERSON_POSES, keys, t - 0.12);
  const seed = (c.height * 7.3 + c.build * 3.1) % 1;
  const side = c.facing === 'side', back = c.facing === 'back';
  const dir = side ? (c.dir ?? ((p.look + c.look) < -0.05 ? -1 : 1)) : 1;
  const f = {
    p, t, seed, side, back, talk: talkAmplitude ?? 0, blink: blinkAt(t, seed), breath: Math.sin(t * 2 + seed * 6) * 2.2,
    lk: side ? 1 : Math.max(-1, Math.min(1, p.look + c.look)),
    wind: Math.sin(t * 2.7 + seed * 6) * 5 + (was.lean - p.lean) * 1.6 + (was.rh[0] - p.rh[0]) * 0.1,
    hairCol: mixHex(c.hairColor, '#e6e9ee', c.age),
  };
  ctx.clearRect(0, 0, 512, 768);
  ctx.save();
  ctx.translate(256, 768); ctx.scale(c.height * dir, c.height);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const hop = p.bounce * Math.abs(Math.sin(t * 7)) * 9;
  ctx.translate(p.gigil * Math.sin(t * 58) * 3.2, -hop + p.gigil * Math.sin(t * 47 + 1) * 1.4);
  (p.seated ? seated : standing)(ctx, c, f);
  ctx.restore();
}

function legs(ctx, c, f, cyc) {
  const { p, side } = f, STRIDE = 42 * Math.max(1, p.walk), w = Math.min(1, p.walk), robot = c.body === 'robot';
  const hipY = -204 + p.crouch + w * (4 - Math.abs(Math.sin(cyc * TAU)) * 7);
  const color = c.outfit === 'overalls' || c.outfit === 'suit' ? c.outfitColor : c.pantsColor;
  const skirt = c.outfit === 'dress' || c.outfit === 'robe';
  for (const i of [0, 1]) {
    const s = i ? 1 : -1, u = (((cyc + i * 0.5) % 1) + 1) % 1, sw = u < 0.5 ? 0 : (u - 0.5) * 2, se = sw * sw * (3 - 2 * sw);
    const wx = u < 0.5 ? STRIDE - u * 4 * STRIDE : -STRIDE + se * 2 * STRIDE, wy = -Math.sin(sw * Math.PI) * 17 * Math.max(1, p.walk * 1.3);
    const spread = side ? 13 : skirt ? 25 : 36;
    const fx = spread * s * (1 - w) + (wx + s * 5) * w, fy = wy * w, hx = (side ? 10 : 27 * c.build) * s * (1 - w * 0.5);
    const roll = w * (u < 0.1 ? -0.25 * (1 - u * 10) : u > 0.42 && u < 0.7 ? 0.3 : 0);
    const far = (side || w > 0.5) && i === 0; // the far leg sits in shade
    drawLimb(ctx, [hx, hipY], [fx, fy - 40], { l1: 83, l2: 82.5, w: (robot ? 34 : 50) * c.build ** 0.5, w2: robot ? 30 : 40, color: far ? dark(color, 0.28) : color, bend: side || w > 0.5 ? -1 : -s });
    if (robot) { blob(ctx, (hx + fx) / 2 + (w > 0.5 ? 8 : s * 4), (hipY + fy - 40) / 2, 13); paint(ctx, dark(c.outfitColor, 0.4), 5); }
    drawShoe(ctx, fx, fy, side || w > 0.5 ? 1 : f.back ? s * 0.3 : s * 0.5, c.shoeColor, { cuff: c.soleAccent, tilt: roll });
  }
}

function sleeve(c) { return c.body === 'robot' ? c.outfitColor : { jacket: c.outfitColor, suit: c.outfitColor, robe: c.outfitColor, dress: c.outfitColor, labcoat: c.outfitColor }[c.outfit] || c.topColor; }

function arm(ctx, c, f, s, target, far) {
  const { p, side } = f, B = c.build, robot = c.body === 'robot';
  const root = side ? [s * 6 + p.lean * 0.3, -330] : [s * 64 * B + p.lean * 0.3, -334];
  const col = far ? dark(sleeve(c), 0.25) : sleeve(c);
  const a = drawLimb(ctx, root, target, { l1: 70, l2: 66, w: robot ? 30 : 43, w2: robot ? 27 : 36, color: col, bend: side ? -1 : s < 0 ? p.lb : p.rb });
  if (robot) { blob(ctx, ...a.joint, 13); paint(ctx, dark(c.outfitColor, 0.4), 5); }
  if (c.outfit === 'suit' && !far) { ctx.strokeStyle = c.accent; ctx.lineWidth = 5; line(ctx, [a.joint, a.end]); }
  if (s > 0 && !f.back) heldItem(ctx, c, f, a.end, a.angle);
  const holding = s > 0 && c.held !== 'none';
  drawHand(ctx, a.end, a.angle, robot ? '#c9d2de' : c.skin, { size: 18, thumb: s, grip: holding || p.walk > 0.5 });
  return a;
}

function standing(ctx, c, f) {
  const { p, t, side, back } = f;
  const cyc = (c.travel ?? t * 0.45) / (42 * Math.max(1, p.walk) * 4 * 0.00297 * c.height), swing = Math.sin(cyc * TAU), w = Math.min(1, p.walk);
  const live = (k) => Math.sin(t * 1.3 + k + f.seed * 6) * 2.5 + f.talk * Math.sin(t * 7 + k) * 6;
  const wave = p.rh[1] < -420 && p.lh[1] > -400 && p.bounce > 0 ? Math.sin(t * 9) * 22 : 0;
  let lh = [p.lh[0] * Math.max(1, c.build * 0.96) + live(0) * 0.6, p.lh[1] + live(1)], rh = [p.rh[0] * Math.max(1, c.build * 0.96) + live(2) * 0.6 + wave, p.rh[1] + live(3)];
  if (side) { lh = [Math.abs(p.lh[0]) * 0.25 + 4, p.lh[1]]; rh = [p.rh[1] < -240 ? Math.abs(p.rh[0]) : 14, p.rh[1]]; }
  if (w > 0.5) { const A = 46 * p.walk; if (c.held === 'none' || side) rh = [(side ? 8 : 78) - swing * A * (side ? 1 : 0.35), -214 - Math.abs(swing) * 12]; lh = [(side ? 8 : -78) + swing * A * (side ? 1 : 0.35), -214 - Math.abs(swing) * 12]; }
  if (c.held === 'basket') { lh = [side ? 60 : -52, -262]; rh = [side ? 66 : 52, -262]; }

  const upper = (fn) => { ctx.save(); ctx.translate(p.lean * 0.4, f.breath + p.crouch + w * Math.sin(cyc * TAU * 2) * 2.5); fn(); ctx.restore(); };
  const hd = () => head(ctx, p.lean + p.headX, -340 + p.headY, p.tilt + Math.sin(t * 1.1 + f.seed * 6) * 0.012 + f.talk * Math.sin(t * 5) * 0.02, c, f);
  if (back) {
    upper(() => { arm(ctx, c, f, -1, lh, false); arm(ctx, c, f, 1, rh, false); });
    legs(ctx, c, f, cyc);
    upper(() => { torso(ctx, c, f); if (c.scarfColor) scarf(ctx, c, f); if (c.backpack) backpack(ctx, c, f); hd(); });
    return;
  }
  upper(() => { if (!side) hairBack(ctx, c, f, p); if (c.backpack) backpack(ctx, c, f); arm(ctx, c, f, -1, lh, side); });
  legs(ctx, c, f, cyc);
  upper(() => {
    torso(ctx, c, f);
    if (c.scarfColor) scarf(ctx, c, f);
    if (p.armOver > 0.5) { hd(); arm(ctx, c, f, 1, rh, false); } else if (side) { hd(); arm(ctx, c, f, 1, rh, false); } else { arm(ctx, c, f, 1, rh, false); hd(); }
  });
}

function seated(ctx, c, f) {
  const { p, t } = f, col = c.outfit === 'overalls' || c.outfit === 'suit' ? c.outfitColor : c.pantsColor, drop = 104;
  ctx.save(); ctx.translate(0, drop + f.breath); hairBack(ctx, c, f, p); torso(ctx, c, f, true); if (c.scarfColor) scarf(ctx, c, f); ctx.restore();
  for (const s of [-1, 1]) {
    drawLimb(ctx, [s * 40, -44], [s * 72, -42], { l1: 98, l2: 94, w: 52, w2: 42, color: col, bend: -s });
    drawShoe(ctx, s * 74, 0, s * 0.6, c.shoeColor, { cuff: c.soleAccent });
  }
  if (c.outfit === 'dress' || c.outfit === 'robe') { // skirt spread over the knees, down to the shoes
    ctx.beginPath(); ctx.moveTo(-58, -132); ctx.bezierCurveTo(-100, -150, -124, -110, -116, -36); ctx.quadraticCurveTo(0, -14, 116, -36); ctx.bezierCurveTo(124, -110, 100, -150, 58, -132); ctx.closePath(); paint(ctx, c.outfitColor, 8);
    ctx.strokeStyle = 'rgba(20,12,50,0.28)'; ctx.lineWidth = 4; for (const k of [-62, 0, 62]) line(ctx, [[k * 0.6, -112], [k, -34]]);
    ctx.strokeStyle = c.accent; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-108, -47); ctx.quadraticCurveTo(0, -26, 108, -47); ctx.stroke();
  }
  ctx.save(); ctx.translate(0, drop + f.breath);
  head(ctx, p.headX, -340 + p.headY, p.tilt + Math.sin(t) * 0.014, c, f);
  for (const [s, h] of [[-1, p.lh], [1, p.rh]]) arm(ctx, c, f, s, [h[0], h[1] - drop + Math.sin(t * 1.3) * 2], false);
  ctx.restore();
}

function torso(ctx, c, f, sitting = false) {
  const { p, side, back } = f, B = c.build * (side ? 0.68 : 1), x = p.lean * 0.3, robot = c.body === 'robot';
  if (robot) {
    box(ctx, -66 * B + x, -368, 132 * B, 172, 38); paint(ctx, c.outfitColor, 8);
    ctx.save(); box(ctx, -62 * B + x, -364, 124 * B, 164, 34); ctx.clip();
    ctx.fillStyle = 'rgba(14,12,44,0.20)'; ctx.fillRect(-90 + x, -380, 58, 200); ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.fillRect(40 * B + x, -380, 11, 200); ctx.restore();
    box(ctx, -66 * B + x, -226, 132 * B, 22, 8); paint(ctx, dark(c.outfitColor, 0.35), 6);
    if (!back) { box(ctx, -34 * B + x + (side ? 14 : 0), -326, 68 * B, 56, 14); paint(ctx, '#10203a', 6); ctx.fillStyle = c.accent; for (let i = 0; i < 4; i++) { const h = 10 + 22 * Math.abs(Math.sin(f.t * 2.4 + i * 1.3)); ctx.fillRect((-22 + i * 13) * B + x + (side ? 14 : 0), -280 - h, 7, h); } }
    return;
  }
  const skirt = c.outfit === 'dress' || c.outfit === 'robe', hem = sitting ? -190 : c.outfit === 'robe' ? -62 : -128;
  const shape = () => {
    ctx.beginPath(); ctx.moveTo(-42 * B + x, -368); ctx.quadraticCurveTo(-82 * B + x, -362, -82 * B + x, -322);
    ctx.bezierCurveTo(-82 * B + x, -270, -68 * B, -240, -70 * B, -194);
    ctx.quadraticCurveTo(0, -180, 70 * B, -194);
    ctx.bezierCurveTo(68 * B, -240, 82 * B + x, -270, 82 * B + x, -322); ctx.quadraticCurveTo(82 * B + x, -362, 42 * B + x, -368); ctx.closePath();
  };
  if (skirt) {
    const flare = (c.outfit === 'robe' ? 88 : 108) * B, sway = f.wind * 0.8;
    ctx.beginPath(); ctx.moveTo(-60 * B, -246); ctx.bezierCurveTo(-76 * B, -200, -flare + sway, hem - 30, -flare + sway, hem);
    ctx.quadraticCurveTo(sway, hem + 20, flare + sway, hem); ctx.bezierCurveTo(flare + sway, hem - 30, 76 * B, -200, 60 * B, -246); ctx.closePath(); paint(ctx, c.outfitColor, 8);
    ctx.save(); ctx.clip(); ctx.fillStyle = 'rgba(14,12,44,0.18)'; ctx.fillRect(-150, -260, 100, 220);
    ctx.strokeStyle = 'rgba(20,12,50,0.28)'; ctx.lineWidth = 4; for (const k of [-0.4, 0.1, 0.55]) line(ctx, [[k * 60, -220], [k * flare + sway, hem + 8]]);
    ctx.fillStyle = c.accent; ctx.globalAlpha = 0.8; ctx.fillRect(-150, hem - 16, 300, 7); ctx.globalAlpha = 1; ctx.restore();
  }
  if (c.outfit === 'labcoat' && !sitting) { // knee-length open coat: two tails that swing
    const sway = f.wind * 0.7;
    for (const s of back ? [0] : [-1, 1]) { ctx.beginPath(); if (back) { ctx.moveTo(-68 * B, -206); ctx.lineTo(-82 * B + sway, -92); ctx.quadraticCurveTo(sway, -80, 82 * B + sway, -92); ctx.lineTo(68 * B, -206); } else { ctx.moveTo(s * 70 * B, -206); ctx.lineTo(s * 86 * B + sway, -92); ctx.quadraticCurveTo(s * 62 * B + sway, -82, s * 36 * B + sway, -90); ctx.lineTo(s * 20 * B, -206); } ctx.closePath(); paint(ctx, c.outfitColor, 8); }
    if (back) { ctx.strokeStyle = OUTLINE; ctx.lineWidth = 5; line(ctx, [[0, -170], [sway, -86]]); }
  }
  const main = { shirt: c.topColor, overalls: c.topColor, safety: back ? c.outfitColor : c.topColor, vest: back ? c.outfitColor : c.topColor, uniform: c.topColor }[c.outfit] || c.outfitColor;
  shape(); ctx.fillStyle = main; ctx.fill();
  ctx.save(); shape(); ctx.clip(); ctx.strokeStyle = OUTLINE; ctx.lineWidth = 6;
  const mid = side ? 26 : 0;
  if (!back) {
    if (c.outfit === 'labcoat') { // shirt and tie in the opening, lapels, pen pocket
      ctx.fillStyle = c.topColor; ctx.beginPath(); ctx.moveTo(-34 * B + mid, -384); ctx.lineTo(-20 * B + mid, -178); ctx.lineTo(20 * B + mid, -178); ctx.lineTo(34 * B + mid, -384); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = c.accent; ctx.lineWidth = 4.5; ctx.beginPath(); ctx.moveTo(mid - 8, -352); ctx.lineTo(mid + 8, -352); ctx.lineTo(mid + 12, -262); ctx.lineTo(mid, -246); ctx.lineTo(mid - 12, -262); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = dark(c.outfitColor, 0.1); for (const s of side ? [1] : [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 30 * B + mid, -380); ctx.lineTo(s * 54 * B + mid, -330); ctx.lineTo(s * 40 * B + mid, -318); ctx.lineTo(s * 25 * B + mid, -276); ctx.closePath(); ctx.fill(); ctx.stroke(); }
      if (!side) { box(ctx, 38 * B, -300, 27 * B, 26, 4); ctx.stroke(); ctx.lineWidth = 5; ctx.strokeStyle = c.accent; line(ctx, [[46 * B, -300], [46 * B, -314]]); ctx.strokeStyle = '#2f8fd0'; line(ctx, [[55 * B, -300], [55 * B, -311]]); }
    } else if (c.outfit === 'jacket') { // open jacket over a tee, zip edges, pockets
      ctx.fillStyle = c.topColor; ctx.beginPath(); ctx.moveTo(-26 * B + mid, -380); ctx.lineTo(-20 * B + mid, -180); ctx.lineTo(20 * B + mid, -180); ctx.lineTo(26 * B + mid, -380); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.lineWidth = 4.5; for (const s of side ? [1] : [-1, 1]) line(ctx, [[s * 60 * B, -236], [s * 38 * B, -222]]);
    } else if (c.outfit === 'vest' || c.outfit === 'safety') {
      ctx.fillStyle = c.outfitColor; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 30 * B + mid, -384); ctx.quadraticCurveTo(s * 14 * B + mid, -290, s * 24 * B + mid, -176); ctx.lineTo(s * 140, -176); ctx.lineTo(s * 140, -384); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    } else if (c.outfit === 'uniform') {
      ctx.fillStyle = c.outfitColor; ctx.lineWidth = 4.5; ctx.beginPath(); ctx.moveTo(mid - 9, -352); ctx.lineTo(mid + 9, -352); ctx.lineTo(mid + 14, -272); ctx.lineTo(mid, -256); ctx.lineTo(mid - 14, -272); ctx.closePath(); ctx.fill(); ctx.stroke();
      box(ctx, 30 * B, -314, 28 * B, 28, 5); ctx.stroke(); ctx.fillStyle = c.pantsColor; ctx.fillRect(-120, -214, 240, 20);
    } else if (c.outfit === 'suit') { // glowing seams
      ctx.strokeStyle = c.accent; ctx.lineWidth = 5.5; line(ctx, [[mid - 44 * B, -372], [mid - 18 * B, -306], [mid + 18 * B, -306], [mid + 44 * B, -372]]); line(ctx, [[mid, -306], [mid, -190]]);
      blob(ctx, mid, -306, 11); paint(ctx, c.accent, 5);
    } else if (c.outfit === 'robe') {
      ctx.fillStyle = c.topColor; ctx.beginPath(); ctx.moveTo(-34 * B + mid, -384); ctx.lineTo(8 + mid, -290); ctx.lineTo(34 * B + mid, -384); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = c.accent; ctx.fillRect(-120, -250, 240, 24); ctx.lineWidth = 4; ctx.strokeRect(-120, -250, 240, 24);
    } else if (c.outfit === 'shirt') { ctx.strokeStyle = 'rgba(20,12,50,0.45)'; ctx.lineWidth = 4; line(ctx, [[mid, -350], [mid, -186]]); ctx.fillStyle = OUTLINE; for (const y of [-326, -290, -254]) { blob(ctx, mid + 8, y, 3.5); ctx.fill(); } }
  }
  if (c.outfit === 'safety') { // hi-vis vest: reflective band around the belly, two bands over the shoulders
    const bands = () => { ctx.beginPath(); if (back) ctx.rect(-140, -250, 280, 24); else for (const s of [-1, 1]) ctx.rect(s > 0 ? 25 * B + mid : -160, -250, 160 - 25 * B - s * mid, 24); };
    bands(); ctx.fillStyle = '#f3e35a'; ctx.fill(); ctx.lineWidth = 4; ctx.stroke(); ctx.fillStyle = '#eef3f6'; for (const s of back ? [0] : [-1, 1]) ctx.fillRect(s ? (s > 0 ? 27 * B + mid : -160) : -140, -243, s ? 158 - 27 * B - s * mid : 280, 10);
    for (const s of side && !back ? [1] : [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 44 * B, -386); ctx.lineTo(s * 62 * B, -386); ctx.lineTo(s * 58 * B, -250); ctx.lineTo(s * 40 * B, -250); ctx.closePath(); ctx.fillStyle = '#f3e35a'; ctx.fill(); ctx.lineWidth = 4; ctx.stroke(); }
    if (!back) { box(ctx, (side ? 34 : 30) * B, -316, 22 * B, 26, 4); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.stroke(); ctx.fillStyle = c.accent; ctx.fillRect((side ? 34 : 30) * B + 4, -311, 22 * B - 8, 6); }
  }
  if (c.outfit === 'overalls') {
    ctx.fillStyle = c.outfitColor; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 6;
    for (const s of side ? [1] : [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 50 * B, -380); ctx.lineTo(s * 30 * B, -380); ctx.lineTo(s * 30 * B, -290); ctx.lineTo(s * 50 * B, -290); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    ctx.fillRect(-130, -246, 260, 80); box(ctx, -50 * B, -302, 100 * B, 130, 10); ctx.fill(); ctx.stroke(); ctx.fillRect(-46 * B, -246, 92 * B, 70);
    if (!back) { box(ctx, -22 * B, -272, 44 * B, 34, 7); ctx.fillStyle = dark(c.outfitColor, 0.18); ctx.fill(); ctx.lineWidth = 4; ctx.stroke(); ctx.fillStyle = c.accent; for (const s of [-1, 1]) { blob(ctx, s * 40 * B, -290, 6.5); ctx.fill(); ctx.stroke(); } }
  }
  ctx.fillStyle = 'rgba(14,12,44,0.20)'; ctx.beginPath(); ctx.moveTo(-140, -390); ctx.lineTo(-36 * B, -390); ctx.quadraticCurveTo(-56 * B, -270, -34 * B, -170); ctx.lineTo(-140, -170); ctx.fill();
  ctx.fillStyle = 'rgba(255,244,214,0.22)'; ctx.beginPath(); ctx.moveTo(58 * B, -380); ctx.quadraticCurveTo(62 * B, -270, 54 * B, -180); ctx.lineTo(66 * B, -180); ctx.lineTo(74 * B, -380); ctx.fill();
  ctx.restore();
  shape(); ctx.strokeStyle = OUTLINE; ctx.lineWidth = 8; ctx.stroke();
}

function backpack(ctx, c, f) {
  if (f.side) { box(ctx, -96 * c.build, -362, 58, 136, 22); paint(ctx, c.backpack, 7.5); return; }
  if (f.back) { box(ctx, -56, -358, 112, 142, 28); paint(ctx, c.backpack, 8); box(ctx, -38, -286, 76, 52, 12); paint(ctx, dark(c.backpack, 0.18), 6); return; }
  for (const s of [-1, 1]) { box(ctx, s * 76 * c.build - 20, -352, 40, 118, 18); paint(ctx, c.backpack, 7); }
}

function scarf(ctx, c, f) {
  const y = -352, w = f.wind, x = f.p.lean * 0.4, k = f.side ? 0.78 : 1;
  if (!f.back) { ctx.beginPath(); ctx.moveTo(20 + x, y + 6); ctx.bezierCurveTo(46 + w, y + 36, 28 + w, y + 66, 44 + w * 1.6, y + 100); ctx.lineTo(14 + w * 1.4, y + 106); ctx.bezierCurveTo(4 + w, y + 66, 14, y + 36, -6 + x, y + 10); ctx.closePath(); paint(ctx, c.scarfColor, 7); }
  ctx.beginPath(); ctx.moveTo(-54 * k + x, y - 20); ctx.quadraticCurveTo(x, y + 4, 54 * k + x, y - 20); ctx.quadraticCurveTo(66 * k + x, y + 4, 48 * k + x, y + 14); ctx.quadraticCurveTo(x, y + 32, -48 * k + x, y + 14); ctx.quadraticCurveTo(-66 * k + x, y + 4, -54 * k + x, y - 20); ctx.closePath(); paint(ctx, c.scarfColor, 7.5);
}

/** Long hair, ponytails and hijab drape sit behind the torso. */
function hairBack(ctx, c, f, p) {
  if (c.body === 'robot') return;
  const x = p.lean + p.headX, y = -340 + p.headY, w = f.wind;
  ctx.save(); ctx.translate(x, y); ctx.scale(c.headScale, c.headScale);
  if (c.hair === 'long') { ctx.beginPath(); ctx.moveTo(-84, -120); ctx.bezierCurveTo(-112, -20, -100 + w, 40, -82 + w, 84); ctx.quadraticCurveTo(w, 104, 82 + w, 84); ctx.bezierCurveTo(100 + w, 40, 112, -20, 84, -120); ctx.closePath(); paint(ctx, f.hairCol, 8); }
  if (c.hair === 'ponytail') { ctx.beginPath(); ctx.moveTo(48, -150); ctx.bezierCurveTo(130, -170, 136 + w * 2, -60, 104 + w * 2.4, 6); ctx.bezierCurveTo(92 + w, -40, 84, -80, 44, -104); ctx.closePath(); paint(ctx, f.hairCol, 7.5); }
  ctx.restore();
}

/** Origin = top of the neck, so big child heads grow upward. */
function head(ctx, x, y, tilt, c, f) {
  const { p, lk, side, back, t } = f;
  ctx.save(); ctx.translate(x, y); ctx.scale(c.headScale, c.headScale); ctx.rotate(tilt);
  if (c.body === 'robot') { robotHead(ctx, c, f); ctx.restore(); return; }
  if (c.hair !== 'hijab') { box(ctx, -17, -46, 34, 40, 9); paint(ctx, mixHex(c.skin, '#7a3a2c', 0.25), 7); }
  ctx.translate(0, -104);
  const hair = f.hairCol, W = 75, fx = lk * (side ? 30 : 18), fy = p.lookY * 6, hijab = c.hair === 'hijab';
  const capShape = () => { ctx.beginPath(); ctx.moveTo(-W - 6, 6); ctx.bezierCurveTo(-W - 16, -112, W + 16, -112, W + 6, 6); };
  if (c.hair === 'bun') { blob(ctx, back ? 0 : -fx * 1.4, -96, 31); paint(ctx, hair); }
  if (c.hair === 'bob' || c.hair === 'long') { ctx.beginPath(); ctx.moveTo(-W - 8, -30); ctx.bezierCurveTo(-W - 22, 30, -W - 14, 66, -W + 10, 74); ctx.lineTo(W - 10, 74); ctx.bezierCurveTo(W + 14, 66, W + 22, 30, W + 8, -30); ctx.closePath(); paint(ctx, hair, 8); }
  if (hijab) { ctx.beginPath(); ctx.moveTo(0, -98); ctx.bezierCurveTo(104, -98, 104, 20, 84, 70); ctx.quadraticCurveTo(96, 128, 60, 142); ctx.quadraticCurveTo(0, 160, -60, 142); ctx.quadraticCurveTo(-96, 128, -84, 70); ctx.bezierCurveTo(-104, 20, -104, -98, 0, -98); ctx.closePath(); paint(ctx, c.hatColor, 8); }

  if (back) {
    if (!hijab) {
      for (const s of [-1, 1]) { blob(ctx, s * W, 10, 12, 16); paint(ctx, c.skin); }
      ctx.beginPath(); ctx.moveTo(-W - 4, -14); ctx.bezierCurveTo(-W - 14, -112, W + 14, -112, W + 4, -14); ctx.bezierCurveTo(W, 44, 44, 78, 0, 80); ctx.bezierCurveTo(-44, 78, -W, 44, -W - 4, -14); ctx.closePath(); paint(ctx, c.hair === 'bald' ? c.skin : hair, 8);
      if (c.hair === 'long') { box(ctx, -W, 10, W * 2, 150, 44); paint(ctx, hair, 8); }
      if (c.hair === 'ponytail') { ctx.beginPath(); ctx.moveTo(-18, -40); ctx.quadraticCurveTo(-34 + f.wind, 70, f.wind * 2, 132); ctx.quadraticCurveTo(34 + f.wind, 70, 18, -40); ctx.closePath(); paint(ctx, dark(hair, 0.12), 7); }
      if (c.hair !== 'bald') { ctx.strokeStyle = 'rgba(120,130,190,0.25)'; ctx.lineWidth = 4; for (const k of [-34, 0, 34]) { ctx.beginPath(); ctx.moveTo(k, -50); ctx.quadraticCurveTo(k * 1.1, 10, k * 0.7, 56); ctx.stroke(); } }
    }
    hat(ctx, c, f, W, 0, true); ctx.restore(); return;
  }

  if (!hijab) for (const s of side ? [-1] : [-1, 1]) { blob(ctx, side ? -14 : s * W - lk * 11, 10, 13, 17); if (!side) paint(ctx, c.skin); }
  const skull = () => { ctx.beginPath(); ctx.moveTo(-W, -12); ctx.bezierCurveTo(-W - 2, -96, W + 2, -96, W, -12); if (side) { ctx.quadraticCurveTo(W + 2, 4, W + 12, 14); ctx.quadraticCurveTo(W + 8, 24, W, 25); } ctx.bezierCurveTo(W, 46, 44, 80, fx * 0.6, 81); ctx.bezierCurveTo(-44, 80, -W, 46, -W, -12); ctx.closePath(); };
  skull(); ctx.fillStyle = c.skin; ctx.fill();
  ctx.save(); skull(); ctx.clip();
  ctx.fillStyle = 'rgba(120,44,60,0.17)'; blob(ctx, -W + 6, 14, 34, 92); ctx.fill();
  ctx.fillStyle = 'rgba(232,84,84,0.30)'; for (const s of [-1, 1]) { blob(ctx, s * 44 + fx, 26, 15, 9); ctx.fill(); }
  ctx.restore(); skull(); ctx.strokeStyle = OUTLINE; ctx.lineWidth = 8; ctx.stroke();
  if (side && !hijab) { blob(ctx, -16, 12, 13, 17); paint(ctx, c.skin, 6.5); }

  face(ctx, c, f, fx, fy, hair);
  if (c.beard) { ctx.beginPath(); ctx.moveTo(-W, 8); ctx.bezierCurveTo(-W, 72, -30, 100, fx * 0.5, 100); ctx.bezierCurveTo(30, 100, W, 72, W, 8); ctx.bezierCurveTo(56, 60, 34 + fx, 66, fx, 66); ctx.bezierCurveTo(-34 + fx, 66, -56, 60, -W, 8); ctx.closePath(); paint(ctx, hair, 7); }

  // Hair front
  if (!hijab && c.hair !== 'bald') {
    capShape();
    const fr = fx * 0.7;
    if (side) { ctx.quadraticCurveTo(W - 2, -30, W - 22, -38); ctx.quadraticCurveTo(20, -30, 14, -6); ctx.quadraticCurveTo(-34, -16, -30, 34); ctx.quadraticCurveTo(-60, 44, -W - 6, 6); }
    else if (c.hair === 'parted' || c.hair === 'bun' || c.hair === 'ponytail') { ctx.quadraticCurveTo(W - 8, -44, 22 + fr, -54); ctx.quadraticCurveTo(-34 + fr, -30, -W - 6, 6); }
    else if (c.hair === 'bob' || c.hair === 'long') { ctx.quadraticCurveTo(W - 2, -26, W - 12, -30); ctx.quadraticCurveTo(fr, -44, -W + 12, -30); ctx.quadraticCurveTo(-W + 2, -26, -W - 6, 6); }
    else if (c.hair === 'curly') { for (let i = 0; i < 6; i++) { const a = W + 6 - (i + 1) * ((W + 6) / 3); ctx.quadraticCurveTo(a + (W + 6) / 6, -8 - (i % 2) * 6, a, i === 5 ? 6 : -34); } }
    else { const sw = Math.sin(t * 2.5) * 3; ctx.quadraticCurveTo(W - 14, -40, 44 + sw + fr, -26); ctx.quadraticCurveTo(26 + fr, -56, 6 + sw + fr, -24); ctx.quadraticCurveTo(-16 + fr, -54, -40 + sw + fr, -22); ctx.quadraticCurveTo(-60, -42, -W - 6, 6); }
    ctx.closePath(); paint(ctx, hair, 8);
    if (c.hair === 'spiky') { ctx.beginPath(); ctx.moveTo(-70, -60); for (const [a, b] of [[-78, -108], [-44, -88], [-30, -134], [-4, -98], [22, -138], [38, -92], [76, -112], [70, -60]]) ctx.lineTo(a, b); ctx.closePath(); ctx.fillStyle = hair; ctx.fill(); ctx.strokeStyle = OUTLINE; ctx.lineWidth = 7.5; line(ctx, [[-72, -62], [-78, -108], [-44, -88], [-30, -134], [-4, -98], [22, -138], [38, -92], [76, -112], [72, -62]]); }
    if (c.hair === 'curly') { for (let i = 0; i < 7; i++) { const a = Math.PI * (1.08 + (i / 6) * 0.84); blob(ctx, Math.cos(a) * 78, -10 + Math.sin(a) * 82, 24); paint(ctx, hair, 7); } blob(ctx, 0, -46, 66, 36); ctx.fillStyle = hair; ctx.fill(); }
    ctx.strokeStyle = 'rgba(160,200,255,0.42)'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(10, -34, 48, -Math.PI * 0.72, -Math.PI * 0.3); ctx.stroke();
  }
  if (hijab) { // face opening: cloth rim drawn over the forehead and cheeks
    ctx.beginPath(); ctx.ellipse(0, -8, 98, 96, 0, 0, TAU); ctx.ellipse(fx * 0.5, 4, 63, 70, 0, 0, TAU, true); ctx.fillStyle = c.hatColor; ctx.fill('evenodd');
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 6.5; blob(ctx, fx * 0.5, 4, 63, 70); ctx.stroke();
    ctx.strokeStyle = 'rgba(20,12,50,0.3)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-44, 92); ctx.quadraticCurveTo(10, 118, 58, 86); ctx.stroke();
    ctx.lineWidth = 8; ctx.strokeStyle = OUTLINE; ctx.beginPath(); ctx.moveTo(-86, 62); ctx.bezierCurveTo(-106, 16, -104, -98, 0, -98); ctx.bezierCurveTo(104, -98, 106, 16, 86, 62); ctx.stroke();
  }
  if (c.glasses === 'round') { ctx.strokeStyle = '#23283c'; ctx.lineWidth = 5.5; for (const s of side ? [1] : [-1, 1]) { blob(ctx, s * 30 + (side ? fx - 4 : fx), fy, 23); ctx.fillStyle = 'rgba(200,230,255,0.18)'; ctx.fill(); ctx.stroke(); } if (!side) line(ctx, [[fx - 7, fy - 2], [fx + 7, fy - 2]]); }
  if (c.glasses === 'visor') { box(ctx, (side ? -6 : -62) + fx, -22 + fy, side ? 62 : 124, 38, 17); ctx.globalAlpha = 0.5; ctx.fillStyle = c.accent; ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 6; ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 5; line(ctx, [[fx + 14, -14 + fy], [fx + 38, -14 + fy]]); }
  hat(ctx, c, f, W, fx, false);
  ctx.restore();
}

function face(ctx, c, f, fx, fy, hair) {
  const { p, side } = f, E = c.eyeSize;
  for (const s of side ? [1] : [-1, 1]) {
    const ex = s * (side ? 20 : 31) + fx, ey = fy, open = Math.max(0, p.eye * f.blink * (1 - p.joy));
    ctx.strokeStyle = OUTLINE;
    if (open < 0.22) { ctx.lineWidth = 6.5; ctx.beginPath(); if (p.joy > 0.12) ctx.arc(ex, ey + 6, 14, 1.13 * Math.PI, 1.87 * Math.PI); else ctx.arc(ex, ey - 4, 13, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); }
    else {
      const h = 18 * open * E, w = 13.5 * E * (side ? 0.8 : 1), px = ex + f.lk * 3, py = ey + p.lookY * 4;
      blob(ctx, ex, ey, w, h); ctx.fillStyle = '#fdfaf2'; ctx.fill(); ctx.save(); ctx.clip();
      blob(ctx, px, py + 1, w * 0.86, 15 * E); ctx.fillStyle = c.eyeColor; ctx.fill();
      blob(ctx, px, py, w * 0.52, 9.5 * E); ctx.fillStyle = '#15111f'; ctx.fill();
      ctx.fillStyle = '#fff'; blob(ctx, px + 4.5, py - 6, 4.6 * E); ctx.fill(); blob(ctx, px - 4, py + 6, 2.2); ctx.fill();
      ctx.restore(); blob(ctx, ex, ey, w, h); ctx.lineWidth = 5; ctx.stroke();
      ctx.lineWidth = 7; ctx.beginPath(); ctx.ellipse(ex, ey, w + 1, h, 0, 1.12 * Math.PI, 1.88 * Math.PI); ctx.stroke(); // upper lash
    }
    if (p.tear > 0.25) { const q = (f.t * 0.4 + (s > 0 ? 0.5 : 0)) % 1; ctx.fillStyle = `rgba(170,220,255,${0.95 * Math.min(1, (1 - q) * 5) * p.tear})`; blob(ctx, ex + s * 6, ey + 20 + q * q * 34, 5, 7); ctx.fill(); }
    const by = -31 + p.browY + fy * 0.6 - f.talk * 2;
    ctx.strokeStyle = c.hair === 'bald' || c.hair === 'hijab' ? '#3a2a2a' : dark(hair, 0.2); ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(ex + s * 17, by + 4 - p.brow * 0.3); ctx.quadraticCurveTo(ex + s * 3, by - 5, ex - s * 13, by + p.brow); ctx.stroke();
  }
  ctx.strokeStyle = mixHex(c.skin, '#7a2c2c', 0.5); ctx.lineWidth = 4.5; if (!side) { ctx.beginPath(); ctx.arc(fx * 1.25, 19 + fy, 6, 0.1 * Math.PI, 0.85 * Math.PI); ctx.stroke(); }
  const gape = Math.max(p.gape * 0.8, f.talk), mx = fx * (side ? 1.15 : 1.05), my = 42 + fy * 0.5;
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 5.5;
  if (gape > 0.12) {
    const w = 15 + p.mouth * 5 - (p.mouth < 0.1 ? 4 : 0), h = 5 + gape * 19;
    const lips = () => { ctx.beginPath(); if (p.mouth > 0.45) { ctx.moveTo(mx - w, my - 4); ctx.quadraticCurveTo(mx, my, mx + w, my - 4); ctx.quadraticCurveTo(mx + w * 0.8, my + h, mx, my + h); ctx.quadraticCurveTo(mx - w * 0.8, my + h, mx - w, my - 4); } else ctx.ellipse(mx, my + 5, w * 0.8, h * 0.62, 0, 0, TAU); ctx.closePath(); };
    lips(); ctx.fillStyle = '#8c1f33'; ctx.fill(); ctx.save(); ctx.clip(); ctx.fillStyle = '#ff7f93'; blob(ctx, mx, my + h, w * 0.66, h * 0.42); ctx.fill(); ctx.restore(); lips(); ctx.stroke();
  } else { const m = p.mouth * 10; ctx.beginPath(); ctx.moveTo(mx - 14, my - m * 0.4); ctx.quadraticCurveTo(mx, my + m, mx + 14, my - m * 0.4); ctx.stroke(); }
}

function hat(ctx, c, f, W, fx, back) {
  const H = c.hatColor, side = f.side;
  if (c.hat === 'cap') { ctx.beginPath(); ctx.moveTo(-W - 8, -34); ctx.bezierCurveTo(-W - 8, -118, W + 8, -118, W + 8, -34); ctx.closePath(); paint(ctx, H, 8); if (!back) { blob(ctx, fx * 2 + (side ? 40 : 0), -34, 62, 13); paint(ctx, dark(H, 0.25), 7); } }
  if (c.hat === 'straw') { blob(ctx, fx * 0.3, -44, 134, 26); paint(ctx, H, 8); ctx.beginPath(); ctx.moveTo(-62, -48); ctx.bezierCurveTo(-60, -128, 60, -128, 62, -48); ctx.quadraticCurveTo(0, -34, -62, -48); ctx.closePath(); paint(ctx, mixHex(H, '#ffffff', 0.12), 8); ctx.strokeStyle = c.accent; ctx.lineWidth = 11; ctx.beginPath(); ctx.moveTo(-58, -58); ctx.quadraticCurveTo(0, -44, 58, -58); ctx.stroke(); ctx.strokeStyle = 'rgba(90,50,10,0.35)'; ctx.lineWidth = 3; for (const r of [100, 118]) { ctx.beginPath(); ctx.ellipse(fx * 0.3, -44, r, r * 0.17, 0, 0.1, Math.PI - 0.1); ctx.stroke(); } }
  if (c.hat === 'beanie') { ctx.beginPath(); ctx.moveTo(-W - 6, -36); ctx.bezierCurveTo(-W - 4, -126, W + 4, -126, W + 6, -36); ctx.closePath(); paint(ctx, H, 8); box(ctx, -W - 11, -58, (W + 11) * 2, 28, 13); paint(ctx, mixHex(H, '#ffffff', 0.2), 7.5); }
  if (c.hat === 'peci') { ctx.beginPath(); ctx.moveTo(-W + 2, -38); ctx.lineTo(-W + 14, -106); ctx.quadraticCurveTo(0, -122, W - 14, -106); ctx.lineTo(W - 2, -38); ctx.quadraticCurveTo(0, -50, -W + 2, -38); ctx.closePath(); paint(ctx, H, 8); }
  if (c.hat === 'headband') { ctx.strokeStyle = OUTLINE; ctx.lineWidth = 24; ctx.beginPath(); ctx.moveTo(-W, -34); ctx.quadraticCurveTo(0, -52, W, -34); ctx.stroke(); ctx.strokeStyle = c.accent; ctx.lineWidth = 13; ctx.stroke(); }
  if (c.hat === 'goggles') { // pushed up on the hair
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 21; ctx.beginPath(); ctx.moveTo(-W - 2, -40); ctx.quadraticCurveTo(0, -74, W + 2, -40); ctx.stroke(); ctx.strokeStyle = H; ctx.lineWidth = 11; ctx.stroke();
    if (!back) for (const s of side ? [1] : [-1, 1]) { const x = fx * 0.8 + s * 27; blob(ctx, x, -62, 25, 22); paint(ctx, H, 7); blob(ctx, x, -62, 16, 14); paint(ctx, c.accent, 4.5); ctx.fillStyle = 'rgba(255,255,255,0.8)'; blob(ctx, x + 5, -67, 4.5); ctx.fill(); }
  }
  if (c.hat === 'hardhat') { // site helmet: shell, three ribs, brim, headlamp-free front badge
    const w = W + 9; ctx.beginPath(); ctx.moveTo(-w, -40); ctx.bezierCurveTo(-w - 2, -136, w + 2, -136, w, -40); ctx.quadraticCurveTo(0, -56, -w, -40); ctx.closePath(); paint(ctx, H, 8);
    ctx.save(); ctx.clip(); ctx.fillStyle = 'rgba(14,12,44,0.16)'; ctx.fillRect(-w - 4, -140, w * 0.62, 110); ctx.fillStyle = 'rgba(255,255,255,0.55)'; blob(ctx, w * 0.45, -92, 9, 17, -0.5); ctx.fill(); ctx.restore();
    const r = back ? 0 : fx * 0.8; ctx.beginPath(); ctx.moveTo(r - 15, -50); ctx.quadraticCurveTo(r * 0.7 - 15, -112, r * 0.3 - 11, -118); ctx.lineTo(r * 0.3 + 11, -118); ctx.quadraticCurveTo(r * 0.7 + 15, -112, r + 15, -50); ctx.closePath(); paint(ctx, mixHex(H, '#ffffff', 0.25), 5.5);
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 5; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * w * 0.62 + r * 0.4, -54); ctx.quadraticCurveTo(s * w * 0.58 + r * 0.3, -88, s * w * 0.40 + r * 0.2, -104); ctx.stroke(); }
    if (!back) { ctx.beginPath(); const b = side ? 34 : 0; ctx.moveTo(-w - 6 + b * 0.6, -44); ctx.quadraticCurveTo(r + b, -72, w + 6 + b, -44); ctx.quadraticCurveTo(w + 14 + b, -34, w + 2 + b, -31); ctx.quadraticCurveTo(r + b, -56, -w - 2 + b * 0.6, -31); ctx.quadraticCurveTo(-w - 14 + b * 0.6, -34, -w - 6 + b * 0.6, -44); ctx.closePath(); paint(ctx, dark(H, 0.12), 7); if (!side) { blob(ctx, r, -78, 11); paint(ctx, c.accent, 5); } }
    else { box(ctx, -w - 4, -50, w * 2 + 8, 14, 7); paint(ctx, dark(H, 0.12), 6); }
  }
  if (c.hat === 'helmet') { blob(ctx, 0, -8, 106, 108); ctx.fillStyle = 'rgba(170,225,255,0.20)'; ctx.fill(); ctx.strokeStyle = H; ctx.lineWidth = 13; ctx.stroke(); ctx.strokeStyle = OUTLINE; ctx.lineWidth = 5; blob(ctx, 0, -8, 114, 116); ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(0, -8, 84, -0.42 * Math.PI, -0.18 * Math.PI); ctx.stroke(); }
}

function robotHead(ctx, c, f) {
  const { p, t, lk, side, back } = f, fx = lk * (side ? 30 : 18), fy = p.lookY * 7;
  box(ctx, -13, -40, 26, 34, 6); paint(ctx, dark(c.outfitColor, 0.4), 6);
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 9; line(ctx, [[0, -176], [f.wind * 0.6, -206]]); blob(ctx, f.wind * 0.6, -212, 11 + Math.sin(t * 4) * 1.5); paint(ctx, c.accent, 5.5);
  for (const s of side ? [] : [-1, 1]) { box(ctx, s * 88 - 12, -126, 24, 46, 9); paint(ctx, dark(c.outfitColor, 0.3), 6.5); }
  box(ctx, -84, -178, 168, 144, 50); paint(ctx, c.outfitColor, 8);
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; box(ctx, 30, -168, 32, 9, 5); ctx.fill();
  if (back) { ctx.strokeStyle = 'rgba(14,12,44,0.4)'; ctx.lineWidth = 5; for (const y of [-124, -106, -88]) line(ctx, [[-30, y], [30, y]]); return; }
  box(ctx, -62 + fx, -152, side ? 104 : 124, 94, 34); paint(ctx, '#0f1c33', 7);
  ctx.fillStyle = c.accent; ctx.strokeStyle = c.accent; ctx.lineWidth = 8;
  for (const s of side ? [1] : [-1, 1]) {
    const ex = s * (side ? 10 : 28) + fx * 1.25, ey = -110 + fy, open = p.eye * f.blink * (1 - p.joy);
    if (open < 0.22) { ctx.beginPath(); if (p.joy > 0.12) ctx.arc(ex, ey + 6, 13, 1.12 * Math.PI, 1.88 * Math.PI); else ctx.arc(ex, ey - 6, 12, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); }
    else { ctx.save(); ctx.translate(ex, ey); ctx.rotate(s * p.brow * -0.03); blob(ctx, 0, 0, 11, 16 * open); ctx.fill(); ctx.restore(); }
  }
  const g = Math.max(f.talk, p.gape * 0.7), mx = fx * 1.25, my = -78 + fy * 0.6;
  if (g > 0.12) { blob(ctx, mx, my, 12, 2 + g * 9); ctx.fill(); } else { ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(mx - 12, my - p.mouth * 3); ctx.quadraticCurveTo(mx, my + p.mouth * 8, mx + 12, my - p.mouth * 3); ctx.stroke(); }
  if (c.hat !== 'none') { ctx.translate(0, -112); hat(ctx, c, f, 78, fx, back); }
}

function heldItem(ctx, c, f, [x, y], angle) {
  if (c.held === 'none') return;
  ctx.save(); ctx.translate(x, y); ctx.lineJoin = 'round';
  const A = c.accent;
  if (c.held === 'tablet' || c.held === 'phone') {
    const w = c.held === 'phone' ? 34 : 88, h = c.held === 'phone' ? 58 : 64; ctx.rotate(-0.1); ctx.translate(c.held === 'phone' ? 4 : -10, -26);
    box(ctx, -w / 2, -h / 2, w, h, 9); paint(ctx, '#e8edf4', 6.5); box(ctx, -w / 2 + 7, -h / 2 + 7, w - 14, h - 14, 4); ctx.fillStyle = A; ctx.fill();
    ctx.strokeStyle = 'rgba(10,30,60,0.55)'; ctx.lineWidth = 4; line(ctx, [[-w * 0.3, h * 0.18], [-w * 0.08, -h * 0.05], [w * 0.1, h * 0.08], [w * 0.3, -h * 0.2]]);
  } else if (c.held === 'book') { ctx.translate(-8, -24); ctx.beginPath(); ctx.moveTo(-46, -26); ctx.quadraticCurveTo(-22, -36, 0, -24); ctx.quadraticCurveTo(22, -36, 46, -26); ctx.lineTo(46, 26); ctx.quadraticCurveTo(22, 16, 0, 28); ctx.quadraticCurveTo(-22, 16, -46, 26); ctx.closePath(); paint(ctx, '#c8503c', 7); ctx.lineWidth = 4; line(ctx, [[0, -22], [0, 26]]); }
  else if (c.held === 'basket') {
    ctx.translate(f.side ? 0 : -52, 0); const col = ['#e5533d', '#f0a52e', '#5fae4a', '#e5533d', '#f3cf4a']; col.forEach((k, i) => { blob(ctx, -40 + i * 20, -12 - (i % 2) * 10, 17); paint(ctx, k, 5); });
    ctx.beginPath(); ctx.moveTo(-68, -8); ctx.lineTo(68, -8); ctx.lineTo(54, 48); ctx.quadraticCurveTo(0, 60, -54, 48); ctx.closePath(); paint(ctx, '#b98045', 7.5); ctx.strokeStyle = 'rgba(70,34,12,0.5)'; ctx.lineWidth = 4; for (const k of [10, 28]) line(ctx, [[-62, k], [62, k]]); for (const k of [-36, -12, 12, 36]) line(ctx, [[k, -4], [k * 0.85, 48]]);
  } else if (c.held === 'hoe' || c.held === 'staff') {
    const top = -190, bot = Math.min(-y, 240); ctx.strokeStyle = OUTLINE; ctx.lineWidth = 17; line(ctx, [[0, top], [0, bot]]); ctx.strokeStyle = '#a06a3a'; ctx.lineWidth = 8; line(ctx, [[0, top], [0, bot]]);
    if (c.held === 'hoe') { ctx.beginPath(); ctx.moveTo(-6, top - 6); ctx.lineTo(46, top + 4); ctx.lineTo(50, top + 34); ctx.lineTo(24, top + 26); ctx.lineTo(-6, top + 14); ctx.closePath(); paint(ctx, '#9fb0c2', 7); } else { blob(ctx, 0, top - 12, 19); paint(ctx, A, 7); }
  } else if (c.held === 'flower') { ctx.strokeStyle = '#3f8a3c'; ctx.lineWidth = 7; line(ctx, [[0, 14], [4, -58]]); for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + 0.3; blob(ctx, 4 + Math.cos(a) * 15, -68 + Math.sin(a) * 15, 11); paint(ctx, '#ff8fb0', 4.5); } blob(ctx, 4, -68, 9); paint(ctx, '#ffd24a', 4.5); }
  else if (c.held === 'sandal') { // rubber flip-flop held by the heel, tread toward the viewer
    ctx.rotate(0.22); ctx.beginPath(); ctx.moveTo(-20, 18); ctx.bezierCurveTo(-30, -40, -50, -92, -38, -138); ctx.bezierCurveTo(-26, -172, 34, -174, 42, -134); ctx.bezierCurveTo(50, -92, 26, -46, 22, 18); ctx.quadraticCurveTo(0, 36, -20, 18); ctx.closePath(); paint(ctx, '#2f7fd0', 7.5);
    ctx.save(); ctx.clip(); ctx.strokeStyle = 'rgba(12,30,80,0.42)'; ctx.lineWidth = 5; for (let y = -160; y < 30; y += 17) line(ctx, [[-52, y + 9], [-26, y], [0, y + 9], [26, y], [52, y + 9]]); ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(-46, -170, 18, 200); ctx.restore();
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 17; ctx.beginPath(); ctx.moveTo(-36, -62); ctx.quadraticCurveTo(-66, -96, -40, -122); ctx.stroke(); ctx.strokeStyle = '#1f4fae'; ctx.lineWidth = 8; ctx.stroke();
  }
  else if (c.held === 'lantern') { const g = ctx.createRadialGradient(0, 42, 4, 0, 42, 64); g.addColorStop(0, 'rgba(255,220,130,0.6)'); g.addColorStop(1, 'rgba(255,190,70,0)'); ctx.fillStyle = g; blob(ctx, 0, 42, 64); ctx.fill(); ctx.strokeStyle = OUTLINE; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 14, 14, Math.PI, 0); ctx.stroke(); box(ctx, -16, 20, 32, 40, 8); paint(ctx, '#ffe08a', 6); box(ctx, -20, 54, 40, 11, 4); paint(ctx, A, 5); }
  ctx.restore();
}
