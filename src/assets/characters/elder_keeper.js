// Reusable 2D elder lighthouse keeper (512x768), fully jointed. Soles sit at y=768 (LESSON #004).
// Origin of the rig = ground centre, y negative = up.
import { poseAt } from '../../engine/acting.js';
import { OUTLINE, drawLimb, drawHand, drawShoe, mixHex } from './rig.js';

export const DEFAULT_ELDER_PROPS = {
  coatColor: '#e0a51c', scarfColor: '#b9322f', pantsColor: '#27324a', bootColor: '#3a2a22', skinColor: '#e9b48f', capColor: '#24406b',
  hairColor: '#e6e9ee', youngHairColor: '#5a3f2c',
  age: 1,          // 0 = brown hair, upright  ->  1 = white hair, hunched
  look: 0,         // -1..1 head turn: features slide and the far ear hides (cheap 3/4 view)
  facing: 'front', // 'front' | 'side' | 'back' (over-the-shoulder)
  lanternLit: true,
  strike: 0,       // 0..1 match-strike pulse
};

// Numeric poses, so any pose can blend into any other (see src/engine/acting.js).
// lh/rh = left/right hand targets, lb/rb = elbow side, eye 0..1.3, joy 1 = smiling arcs, mouth -1 sad .. 1 smile.
const base = { lean: 0, hunch: 0, crouch: 0, lh: [-96, -226], rh: [98, -222], lb: 1, rb: -1, tilt: 0, headX: 0, headY: 0, look: 0, lookY: 0, brow: -1, browY: 0, eye: 1, joy: 0, mouth: 0.6, tear: 0, match: 0, cane: 0, walk: 0, armOver: 0, seated: false };
export const ELDER_POSES = {
  base,
  calm_smile: { joy: 1, mouth: 1 },
  neutral: {},
  talking: { rh: [122, -318], rb: 1, mouth: 0.8 },
  talk_open: { rh: [150, -300], rb: 1, lean: 6, tilt: -0.05, mouth: 0.8, browY: -4 },
  talk_heart: { rh: [22, -302], tilt: 0.07, joy: 1, mouth: 1, headY: 3 },
  hear_insult: { lean: -8, tilt: -0.06, eye: 1.2, browY: -7, mouth: 0, look: -0.8, lh: [-88, -238], rh: [84, -240] },
  soft_smile: { tilt: 0.09, joy: 1, mouth: 1, headY: 5, lean: 2, look: -0.2 },
  gaze_sea: { look: 0.95, tilt: -0.04, lean: 4, lookY: -0.2, mouth: 0.3 },
  look_up: { look: 0.55, lookY: -1, tilt: -0.15, eye: 1.25, browY: -8, brow: -8, mouth: 0.4, headY: -4 },
  slow_walk: { walk: 1, cane: 1, lean: 16, hunch: 12, rh: [104, -214], lh: [-84, -226], tilt: 0.10, look: 0.9, mouth: 0 },
  aging_walk: { walk: 1, cane: 1, lean: 16, hunch: 12, rh: [104, -214], lh: [-84, -226], tilt: 0.10, look: 0.9, mouth: 0 },
  climb: { walk: 1, lean: 20, hunch: 8, rh: [118, -300], rb: 1, lh: [-60, -250], tilt: 0.02, look: 0.9, lookY: -0.4, mouth: 0 },
  match_prep: { rh: [66, -286], lh: [2, -272], lb: 1, look: 0.35, lookY: 0.8, tilt: 0.10, brow: 2, mouth: 0, lean: 4 },
  ignite_lamp: { rh: [166, -330], rb: 1, lean: 12, look: 0.85, tilt: 0.02, brow: -2, mouth: 0.2, match: 1 },
  lamp_glow: { rh: [116, -236], rb: -1, lean: -4, look: 0.8, lookY: -0.3, tilt: -0.05, joy: 1, mouth: 1, headY: -3 },
  relight_fail: { rh: [150, -312], rb: 1, lh: [-20, -262], lean: 14, look: 0.85, tilt: 0.06, brow: 6, eye: 0.9, mouth: -0.8 },
  relight_push: { rh: [166, -326], rb: 1, lh: [-10, -270], lean: 22, look: 0.9, tilt: 0.10, brow: 8, eye: 0.75, mouth: -1 },
  give_up: { rh: [84, -204], lh: [-80, -206], lean: -2, hunch: 26, look: 0.2, lookY: 1, tilt: 0.20, headY: 14, brow: -9, eye: 0.6, mouth: -1 },
  storm_struggle: { rh: [58, -446], rb: 1, lh: [-116, -238], lean: -18, hunch: 14, look: 0.5, brow: 7, eye: 0.7, mouth: -1, tilt: -0.06, armOver: 1 },
  wonder: { rh: [26, -300], look: 0.6, lookY: -0.6, tilt: -0.10, eye: 1.25, brow: -9, browY: -7, mouth: 0.5, tear: 0.4 },
  wonder_tears: { rh: [26, -300], look: 0.4, lookY: -0.4, tilt: -0.10, eye: 1.25, brow: -9, browY: -7, mouth: 0.8, tear: 1 },
  offer_palm: { rh: [150, -330], rb: 1, look: 0.9, lookY: 0.05, tilt: 0.06, joy: 0, eye: 1.05, brow: -8, browY: -4, mouth: 1, tear: 0.7, lean: 6 },
  grateful: { rh: [16, -304], lh: [-16, -292], tilt: 0.10, joy: 1, mouth: 1, tear: 1, headY: 5, brow: -7 },
  defeated_sit: { seated: true, eye: 0, brow: -9, mouth: -1, tear: 0.5, tilt: 0.16, headY: 12, rh: [46, -112], lh: [-46, -112] },
  sit_whisper: { seated: true, eye: 0, brow: -11, mouth: -0.6, tear: 1, tilt: 0.05, headY: 2, rh: [30, -128], lh: [-34, -120] },
  sit_notice: { seated: true, eye: 1.1, brow: -7, browY: -6, mouth: -0.1, tear: 0.3, tilt: -0.06, headY: -6, look: 0.8, lookY: -0.5, rh: [48, -112], lh: [-46, -112] },
  sit_awe: { seated: true, eye: 1.3, brow: -10, browY: -10, mouth: 0.8, tear: 0.8, tilt: -0.12, headY: -10, look: 0.5, lookY: -0.9, rh: [22, -190], lh: [-46, -112] },
};

export function drawElderKeeper(ctx, t, mood = 'calm_smile', props = {}, talkAmplitude = null) {
  const c = { ...DEFAULT_ELDER_PROPS, ...props };
  const keys = c.acting?.length ? c.acting : [{ t: -99, pose: ELDER_POSES[mood] ? mood : 'neutral' }];
  const p = poseAt(ELDER_POSES, keys, t), was = poseAt(ELDER_POSES, keys, t - 0.12);
  // Follow-through: cloth reacts to how fast the body just moved
  const swing = (was.lean - p.lean) * 1.6 + (was.rh[0] - p.rh[0]) * 0.12;
  const gust = c.wind ?? (mood === 'storm_struggle' ? 1 : 0);
  const f = {
    p, t, gust, hair: mixHex(c.youngHairColor, c.hairColor, c.age), talk: talkAmplitude ?? 0,
    blink: blinkAt(t), breath: Math.sin(t * 1.9) * 2.2,
    wind: Math.sin(t * 3.1) * 5 + Math.sin(t * 5.3 + 1) * 2 + gust * (26 + Math.sin(t * 11) * 14) + swing,
  };
  ctx.clearRect(0, 0, 512, 768);
  ctx.save();
  ctx.translate(256, 768);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  (p.seated ? sit : stand)(ctx, c, f);
  ctx.restore();
}

/** Irregular blinks, sometimes double: a metronome blink reads as a robot. */
function blinkAt(t) {
  const n = Math.floor(t / 2.7), h = Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1;
  const at = n * 2.7 + 0.4 + h * 1.7, one = (a) => { const d = Math.abs(t - a); return d < 0.09 ? d / 0.09 : 1; };
  return Math.min(one(at), h > 0.72 ? one(at + 0.24) : 1);
}

function stand(ctx, c, f) {
  const { p, t } = f;
  const hunch = c.age * 9 + p.hunch;
  // Walk phase comes from distance travelled, so planted feet never slide
  const STRIDE = 42, cyc = (c.travel ?? t * 0.45) / (STRIDE * 4 * 0.00297);
  const hipY = -206 + p.crouch + p.walk * (4 - Math.abs(Math.sin(cyc * Math.PI * 2)) * 7);
  const limb = { l1: 86, l2: 86, w: 52, w2: 42, color: c.pantsColor };
  [0, 1].forEach((i) => {
    const sgn = i ? 1 : -1, u = (((cyc + i * 0.5) % 1) + 1) % 1;
    const sw = u < 0.5 ? 0 : (u - 0.5) * 2, se = sw * sw * (3 - 2 * sw);
    const wx = u < 0.5 ? STRIDE - u * 4 * STRIDE : -STRIDE + se * 2 * STRIDE, wy = -Math.sin(sw * Math.PI) * (p.lookY < -0.3 ? 34 : 17);
    const fx = 40 * sgn * (1 - p.walk) + (wx + sgn * 6) * p.walk, fy = wy * p.walk, hx = 28 * sgn * (1 - p.walk * 0.5);
    const roll = p.walk * (u < 0.1 ? -0.25 * (1 - u * 10) : u > 0.42 && u < 0.7 ? 0.3 : 0);
    drawLimb(ctx, [hx, hipY], [fx, fy - 42], { ...limb, bend: p.walk > 0.5 ? -1 : -sgn });
    drawShoe(ctx, fx, fy, p.walk > 0.5 ? 1 : sgn * 0.5, c.bootColor, { cuff: '#6b5140', tilt: roll });
  });

  ctx.save();
  const bob = p.walk * Math.sin(cyc * Math.PI * 4) * 2.5;
  ctx.translate(p.lean * 0.4, hunch + f.breath + p.crouch + bob);
  const shY = -352, L = [-68, shY + 14], R = [66 + p.lean * 0.3, shY + 14];
  const arm = { l1: 70, l2: 66, w: 46, w2: 38, color: c.coatColor };
  const live = (k) => Math.sin(t * 1.3 + k) * 2.5 + Math.sin(t * 2.9 + k * 2) * 1.2 + f.talk * Math.sin(t * 7 + k) * 5;
  const lh = [p.lh[0] + live(0) * 0.6 - p.walk * Math.sin(cyc * Math.PI * 2) * 12, p.lh[1] + live(1)];
  const rh = [p.rh[0] + live(2) * 0.6 + c.strike * 10, p.rh[1] + live(3) - c.strike * 18];

  const la = drawLimb(ctx, L, lh, { ...arm, bend: p.lb });
  if (c.lantern !== false) lantern(ctx, la.end[0], la.end[1] + 14, c.lanternLit, t, f.wind * 0.006);
  drawHand(ctx, la.end, la.angle, c.skinColor, { grip: true, thumb: -1 });
  coat(ctx, c, f.wind, p.lean);
  scarf(ctx, c, f.wind, shY);

  const right = () => {
    if (p.cane > 0.5) { ctx.lineWidth = 17; ctx.strokeStyle = OUTLINE; const foot = [118 + Math.sin(cyc * Math.PI * 2) * 10, -hunch - f.breath - bob - 3]; stroke(ctx, [[rh[0], rh[1] - 8], foot]); ctx.lineWidth = 9; ctx.strokeStyle = '#80502c'; stroke(ctx, [[rh[0], rh[1] - 8], [foot[0], foot[1] - 2]]); }
    const a = drawLimb(ctx, R, rh, { ...arm, bend: p.rb });
    const m = Math.max(p.match, c.strike);
    if (m > 0.04) flame(ctx, a.end, m, t);
    drawHand(ctx, a.end, a.angle, c.skinColor, { grip: p.cane > 0.5 || m > 0.04, thumb: 1 });
  };
  const hd = () => head(ctx, p.lean + p.headX, shY - 106 + p.headY, p.tilt + Math.sin(t * 1.1) * 0.012 + f.talk * Math.sin(t * 5) * 0.02, c, f);
  if (p.armOver > 0.5) { hd(); right(); } else { right(); hd(); }
  ctx.restore();
}

function sit(ctx, c, f) {
  // Knees up, forearms on them, head down: the silhouette reads "defeated" without the face
  const { p, t } = f, slow = Math.sin(t * 1.5) * 3.5, shY = -250 + slow;
  ctx.save(); ctx.translate(0, 108 + slow); coat(ctx, c, f.wind * 0.3, 0, 0.8); ctx.restore();
  scarf(ctx, c, f.wind * 0.4, shY + 8);
  for (const s of [-1, 1]) {
    drawLimb(ctx, [s * 46, -48], [s * 74, -44], { l1: 104, l2: 100, w: 54, w2: 44, color: c.pantsColor, bend: -s });
    drawShoe(ctx, s * 76, 0, s * 0.6, c.bootColor, { cuff: '#6b5140' });
  }
  lantern(ctx, 176, -58, false, 0, 0);
  const sob = p.tear > 0.8 && f.talk < 0.1 ? Math.max(0, Math.sin(t * 9)) * Math.max(0, Math.sin(t * 1.3)) * 3 : 0;
  head(ctx, p.headX, shY - 88 + p.headY - sob, p.tilt + Math.sin(t * 0.8) * 0.015, c, f);
  for (const [s, h] of [[-1, p.lh], [1, p.rh]]) {
    const a = drawLimb(ctx, [s * 72, shY + 22], [h[0], h[1] + slow * 0.3], { l1: 72, l2: 76, w: 46, w2: 38, color: c.coatColor, bend: -s });
    drawHand(ctx, a.end, a.angle, c.skinColor, { thumb: s });
  }
}

const stroke = (ctx, pts) => { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p))); ctx.stroke(); };

function coat(ctx, c, wind, lean, hem = 1) {
  const isSide = c.facing === 'side', isBack = c.facing === 'back';
  const sx = isSide ? 0.78 : 1;
  const x = lean * 0.3, w = wind * 0.35;
  const shape = () => {
    ctx.beginPath(); ctx.moveTo(-50 * sx + x, -372);
    ctx.quadraticCurveTo(-92 * sx + x, -366, -92 * sx + x, -322);
    ctx.bezierCurveTo(-88 * sx, -262, -92 * sx, -220, -106 * sx * hem + w, -158);
    ctx.quadraticCurveTo(0, -140, 106 * sx * hem + w, -158);
    ctx.bezierCurveTo(92 * sx, -220, 88 * sx, -262, 92 * sx + x, -322);
    ctx.quadraticCurveTo(92 * sx + x, -366, 50 * sx + x, -372); ctx.closePath();
  };
  shape(); ctx.fillStyle = c.coatColor; ctx.fill();
  ctx.save(); shape(); ctx.clip();
  ctx.fillStyle = 'rgba(92, 44, 16, 0.26)'; ctx.beginPath(); ctx.moveTo(-120, -380); ctx.lineTo(-44 * sx, -380); ctx.quadraticCurveTo(-66 * sx, -260, -34 * sx, -130); ctx.lineTo(-130, -130); ctx.fill();
  ctx.fillStyle = 'rgba(255, 240, 190, 0.26)'; ctx.beginPath(); ctx.moveTo(56 * sx, -360); ctx.quadraticCurveTo(66 * sx, -260, 80 * sx, -150); ctx.lineTo(98 * sx, -150); ctx.quadraticCurveTo(78 * sx, -260, 80 * sx, -350); ctx.fill();
  ctx.strokeStyle = 'rgba(70, 34, 12, 0.45)'; ctx.lineWidth = 4;
  stroke(ctx, [[-62 * sx, -196], [-70 * sx, -150]]); stroke(ctx, [[52 * sx, -200], [62 * sx, -150]]); // hem folds
  ctx.restore();
  shape(); ctx.strokeStyle = OUTLINE; ctx.lineWidth = 8; ctx.stroke();
  if (isBack) {
    // Back seam + shoulder yoke (no front buttons)
    ctx.strokeStyle = 'rgba(70, 34, 12, 0.45)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x, -352); ctx.quadraticCurveTo(x + w * 0.3, -250, w * 0.7, -152); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-78, -322); ctx.quadraticCurveTo(0, -304, 78, -322); ctx.stroke();
    return;
  }
  ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x + (isSide ? 18 : 0), -352); ctx.quadraticCurveTo(6 + (isSide ? 18 : 0), -250, 4 + (isSide ? 18 : 0) + w, -150); ctx.stroke();
  for (const y of [-312, -270, -228]) { ctx.fillStyle = '#4a2f1c'; ctx.beginPath(); ctx.roundRect(12 + (isSide ? 18 : 0), y, 20, 9, 4); ctx.fill(); ctx.lineWidth = 3; ctx.stroke(); }
  for (const s of isSide ? [1] : [-1, 1]) { // pocket flaps
    ctx.fillStyle = mixHex(c.coatColor, '#5c2c10', 0.18); ctx.lineWidth = 5; ctx.beginPath(); ctx.roundRect(s * 56 * sx - 24, -226, 48, 18, 6); ctx.fill(); ctx.stroke();
  }
}

function scarf(ctx, c, wind, y) {
  ctx.fillStyle = c.scarfColor; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 7.5;
  ctx.beginPath(); ctx.moveTo(20, y + 6); ctx.bezierCurveTo(50 + wind, y + 40, 28 + wind, y + 74, 48 + wind * 1.6, y + 116);
  ctx.lineTo(14 + wind * 1.4, y + 122); ctx.bezierCurveTo(4 + wind, y + 74, 14, y + 40, -8, y + 10); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.lineWidth = 4; stroke(ctx, [[24 + wind * 1.4, y + 120], [22 + wind * 1.6, y + 134]]); stroke(ctx, [[38 + wind * 1.5, y + 118], [38 + wind * 1.7, y + 132]]);
  ctx.lineWidth = 7.5; ctx.beginPath(); ctx.moveTo(-60, y - 22); ctx.quadraticCurveTo(0, y + 6, 60, y - 22); ctx.quadraticCurveTo(70, y + 4, 52, y + 14); ctx.quadraticCurveTo(0, y + 36, -52, y + 14); ctx.quadraticCurveTo(-70, y + 4, -60, y - 22); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(60,8,20,0.45)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-44, y + 2); ctx.quadraticCurveTo(0, y + 20, 40, y + 4); ctx.stroke();
}

function head(ctx, x, y, tilt, c, f) {
  const { p, blink, talk, t, hair } = f;
  if (c.facing === 'back') {
    // Over-the-shoulder back view: ears + hair nape + knit cap back
    ctx.save(); ctx.translate(x, y); ctx.rotate(tilt);
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 8;
    for (const s of [-1, 1]) { ctx.fillStyle = c.skinColor; ctx.beginPath(); ctx.ellipse(s * 74, 10, 12, 16, 0, 0, 7); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = hair;
    ctx.beginPath(); ctx.moveTo(-76, -34); ctx.bezierCurveTo(-80, 40, -56, 86, 0, 92); ctx.bezierCurveTo(56, 86, 80, 40, 76, -34); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(40, 50, 90, 0.28)'; ctx.lineWidth = 4;
    for (const k of [-36, -12, 12, 36]) { ctx.beginPath(); ctx.moveTo(k, -14); ctx.quadraticCurveTo(k * 0.9, 36, k * 0.65, 76); ctx.stroke(); }
    ctx.fillStyle = c.capColor; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(-80, -40); ctx.bezierCurveTo(-78, -128, 78, -128, 80, -40); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = mixHex(c.capColor, '#5b7fb5', 0.25); ctx.lineWidth = 7.5; ctx.beginPath(); ctx.roundRect(-86, -60, 172, 28, 13); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(8, 14, 40, 0.35)'; ctx.lineWidth = 3; for (let k = -72; k <= 72; k += 16) stroke(ctx, [[k, -54], [k, -38]]);
    ctx.restore();
    return;
  }
  const rawLk = p.look + (c.look || 0);
  const lk = c.facing === 'side' ? (rawLk < 0 ? -1 : 1) : Math.max(-1, Math.min(1, rawLk));
  const fx = lk * (c.facing === 'side' ? 28 : 18), fy = p.lookY * 5; // feature shift
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt);
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 8;
  // ears (the far one hides in side profile)
  for (const s of c.facing === 'side' ? [-Math.sign(lk)] : [-1, 1]) { const ex = s * 74 - lk * 12; ctx.fillStyle = c.skinColor; ctx.beginPath(); ctx.ellipse(ex, 10, 13, 17, 0, 0, 7); ctx.fill(); ctx.stroke(); }
  // skull: wide cranium, narrower jaw
  const skull = () => { ctx.beginPath(); ctx.moveTo(-74, -14); ctx.bezierCurveTo(-76, -96, 76, -96, 74, -14); ctx.bezierCurveTo(76, 40, 46, 84, fx * 0.6, 86); ctx.bezierCurveTo(-46, 84, -76, 40, -74, -14); ctx.closePath(); };
  skull(); ctx.fillStyle = c.skinColor; ctx.fill();
  ctx.save(); skull(); ctx.clip(); ctx.fillStyle = 'rgba(120, 44, 40, 0.20)'; ctx.beginPath(); ctx.ellipse(-64, 10, 34, 90, 0, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(214, 84, 70, 0.26)'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 42 + fx, 22, 16, 10, 0, 0, 7); ctx.fill(); }
  ctx.restore(); skull(); ctx.stroke();

  // Eyes (only near eye in full side profile)
  const drift = Math.sin(t * 0.7) > 0.85 ? 1.5 : 0; // tiny saccade
  const eyeSides = c.facing === 'side' ? [Math.sign(lk)] : [-1, 1];
  for (const s of eyeSides) {
    const ex = s * 29 + fx, ey = -2 + fy, open = p.eye * blink * (1 - p.joy);
    ctx.strokeStyle = OUTLINE;
    if (open < 0.22) {
      ctx.lineWidth = 6; ctx.beginPath();
      if (p.joy > 0.12) ctx.arc(ex, ey + 6, 13, 1.15 * Math.PI, 1.85 * Math.PI); else ctx.arc(ex, ey - 4, 12, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    } else {
      const h = 14 * open;
      ctx.fillStyle = '#fbf6ec'; ctx.lineWidth = 4.5; ctx.beginPath(); ctx.ellipse(ex, ey, 14, h, 0, 0, 7); ctx.fill();
      ctx.save(); ctx.clip();
      const px = ex + lk * 5.5 + drift, py = ey + p.lookY * 6, wide = p.eye > 1.1;
      ctx.fillStyle = '#6b452c'; ctx.beginPath(); ctx.arc(px, py, wide ? 10 : 9, 0, 7); ctx.fill();
      ctx.fillStyle = '#23160f'; ctx.beginPath(); ctx.arc(px, py, wide ? 6 : 5, 0, 7); ctx.fill();
      ctx.fillStyle = c.eyeLight || '#ffffff'; ctx.beginPath(); ctx.arc(px + 3.5, py - 4, wide ? 4 : 3, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.arc(px - 3.5, py + 3.5, 1.7, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(60,30,40,0.22)'; ctx.fillRect(ex - 16, ey - h - 2, 32, 6); // lid shadow
      ctx.restore();
      ctx.beginPath(); ctx.ellipse(ex, ey, 14, h, 0, 0, 7); ctx.stroke();
      if (p.tear > 0.2) { ctx.strokeStyle = `rgba(200,232,255,${p.tear})`; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.arc(ex, ey, h - 2, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke(); }
    }
    ctx.strokeStyle = `rgba(110, 56, 44, ${0.5 * c.age})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(ex, ey + 5, 17, 0.25 * Math.PI, 0.72 * Math.PI); ctx.stroke();
    if (p.tear > 0.25) { // a tear wells, hangs, then runs
      const q = (t * 0.33 + (s > 0 ? 0.55 : 0)) % 1, run = Math.max(0, q - 0.35) / 0.65;
      ctx.fillStyle = `rgba(196, 230, 255, ${0.95 * p.tear * Math.min(1, q * 5) * Math.min(1, (1 - q) * 5)})`;
      ctx.beginPath(); ctx.ellipse(ex + s * 9, ey + 15 + run * run * 30, 4, 5 + run * 3, 0, 0, 7); ctx.fill();
    }
    const by = -28 + p.browY + fy * 0.6 - f.talk * 2;
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 15; const brow = () => { ctx.beginPath(); ctx.moveTo(ex + s * 19, by + 4); ctx.quadraticCurveTo(ex + s * 4, by - 6, ex - s * 13, by + p.brow); ctx.stroke(); };
    brow(); ctx.strokeStyle = hair; ctx.lineWidth = 9; brow();
  }

  // Beard: one shape with a lobed hem
  ctx.fillStyle = hair; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 7.5;
  ctx.beginPath(); ctx.moveTo(-75, 8); ctx.bezierCurveTo(-80, 60, -62, 92, -40, 98); ctx.quadraticCurveTo(-28, 116, -10, 110); ctx.quadraticCurveTo(2 + fx * 0.4, 128, 16, 110); ctx.quadraticCurveTo(32, 114, 42, 96); ctx.bezierCurveTo(62, 90, 80, 60, 75, 8);
  ctx.bezierCurveTo(62, 34, 40 + fx, 40, fx, 36); ctx.bezierCurveTo(-40 + fx, 40, -62, 34, -75, 8); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(40, 50, 90, 0.28)'; ctx.lineWidth = 4; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 48, 52); ctx.quadraticCurveTo(s * 40, 74, s * 26, 90); ctx.stroke(); }
  // Mouth only opens when he actually speaks (LESSON #013)
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 5;
  const jaw = talk * 7;
  if (talk > 0.12) { ctx.fillStyle = '#6d1a1d'; ctx.beginPath(); ctx.ellipse(fx, 60 + jaw * 0.6, 12 + p.mouth * 2 - talk * 2, 3 + talk * 10, 0, 0, 7); ctx.fill(); ctx.stroke(); }
  else { const m = p.mouth * 9; ctx.beginPath(); ctx.moveTo(fx - 13, 62 - m * 0.5); ctx.quadraticCurveTo(fx, 62 + m, fx + 13, 62 - m * 0.5); ctx.stroke(); }
  // Moustache + nose on top
  ctx.fillStyle = hair; ctx.lineWidth = 5.5; ctx.beginPath(); ctx.moveTo(fx, 34); ctx.bezierCurveTo(fx + 16, 28, fx + 38, 36, fx + 46, 52); ctx.bezierCurveTo(fx + 28, 52, fx + 12, 52, fx, 45); ctx.bezierCurveTo(fx - 12, 52, fx - 28, 52, fx - 46, 52); ctx.bezierCurveTo(fx - 38, 36, fx - 16, 28, fx, 34); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = mixHex(c.skinColor, '#c8604a', 0.30); ctx.beginPath(); ctx.ellipse(fx * 1.35 + (c.facing === 'side' ? lk * 12 : 0), 22 + fy, 13, 11, 0, 0, 7); ctx.fill(); ctx.stroke();

  // Knit cap: ribbed brim + fold lines + pompom-less crown
  ctx.fillStyle = c.capColor; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(-80, -40); ctx.bezierCurveTo(-78, -128, 78, -128, 80, -40); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(8, 14, 40, 0.40)'; ctx.lineWidth = 4; for (const k of [-44, -16, 14, 42]) { ctx.beginPath(); ctx.moveTo(k * 1.2, -58); ctx.quadraticCurveTo(k * 1.05, -90, k * 0.5, -104); ctx.stroke(); }
  ctx.fillStyle = mixHex(c.capColor, '#5b7fb5', 0.25); ctx.strokeStyle = OUTLINE; ctx.lineWidth = 7.5; ctx.beginPath(); ctx.roundRect(-86, -60, 172, 28, 13); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(8, 14, 40, 0.35)'; ctx.lineWidth = 3; for (let k = -72; k <= 72; k += 16) stroke(ctx, [[k, -54], [k, -38]]);
  ctx.restore();
}

function flame(ctx, [x, y], k, t) {
  ctx.save(); ctx.translate(x + 10, y - 18);
  ctx.strokeStyle = '#8a5a30'; ctx.lineWidth = 6; stroke(ctx, [[-6, 12], [18, -14]]);
  const s = (0.8 + Math.sin(t * 19) * 0.12) * k;
  const g = ctx.createRadialGradient(20, -26, 2, 20, -26, 46 * s + 1); g.addColorStop(0, 'rgba(255,205,96,0.65)'); g.addColorStop(1, 'rgba(255,150,40,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(20, -26, 46 * s + 1, 0, 7); ctx.fill();
  for (const [col, r] of [['#f08a24', 1], ['#ffe08a', 0.55]]) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(20, -26 - 26 * s * r); ctx.bezierCurveTo(20 + 14 * s * r, -26, 20 + 9 * s * r, -14, 20, -14); ctx.bezierCurveTo(20 - 9 * s * r, -14, 20 - 14 * s * r, -26, 20, -26 - 26 * s * r); ctx.fill(); }
  ctx.restore();
}

function lantern(ctx, x, y, lit, t, swing = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 1.7) * 0.05 - swing);
  if (lit) { const g = ctx.createRadialGradient(0, 36, 4, 0, 36, 62); g.addColorStop(0, 'rgba(255,205,96,0.55)'); g.addColorStop(1, 'rgba(255,160,40,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 36, 62, 0, 7); ctx.fill(); }
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 8, 15, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = lit ? '#ffd76a' : '#3a4a60'; ctx.beginPath(); ctx.roundRect(-15, 18, 30, 34, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#8a6426'; for (const [w, yy, h] of [[34, 10, 10], [42, 50, 11]]) { ctx.beginPath(); ctx.roundRect(-w / 2, yy, w, h, 4); ctx.fill(); ctx.stroke(); }
  if (lit) { ctx.fillStyle = '#fff4c8'; ctx.beginPath(); ctx.ellipse(0, 36, 5, 9 + Math.sin(t * 15), 0, 0, 7); ctx.fill(); }
  ctx.restore();
}
