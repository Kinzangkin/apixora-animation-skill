// Reusable 2D Illustrated Indonesian Rice Farmer Rig (512x768) — "Pak Darmo" + "Tetangga" variant
// LESSON #004 ENFORCED: bare feet soles sit flush on y=768 (0px transparent bottom gap).
// LESSON #022 ENFORCED: Multi-angle views -> 'front', 'side' (profile, faces +x; flip quad for -x), 'back' (OTS).
// LESSON #023 ENFORCED: action moods (plant / sow / harvest) use Pose-to-Pose keyframes (anticipation + overshoot).
//
// Moods:
//   front : calm_smile, proud, point, wink, worried, amazed, wise, wave, scoop, spraying, skeptic
//   side  : walk, walk_sack, plant, sow, harvest, inspect
//   back  : back_idle, back_walk
//
// Props: variant ('darmo' | 'neighbor'), shirtColor, pantsColor, skinColor, hatColor, towelColor, sarungColor

import { roundRect } from '../../engine/math.js';
// Pose-to-pose keyframe helpers (src/engine/animation.js was removed from the engine; kept local here)
function clamp01(x) {
  return Math.max(0, Math.min(1, x));
}

function easeInOutCubic(t) {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function easeOutBack(t, overshoot = 1.7) {
  const x = clamp01(t);
  const c3 = overshoot + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + overshoot * Math.pow(x - 1, 2);
}

function easeInBack(t, pull = 1.4) {
  const x = clamp01(t);
  const c3 = pull + 1;
  return c3 * x * x * x - pull * x * x;
}

/**
 * Evaluate a Pose-to-Pose keyframe track:
 * keys = [{ t: 0.0, v: 0, ease: 'cubic' | 'overshoot' | 'anticipation' | 'hold' }, ...]
 */
function evalKeyframes(keys, time) {
  if (!keys || keys.length === 0) return 0;
  if (time <= keys[0].t) return keys[0].v;
  if (time >= keys[keys.length - 1].t) return keys[keys.length - 1].v;

  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    if (time >= a.t && time <= b.t) {
      if (a.ease === 'hold') return a.v;
      const raw = (time - a.t) / Math.max(0.0001, b.t - a.t);
      let k = raw;
      if (a.ease === 'overshoot') k = easeOutBack(raw);
      else if (a.ease === 'anticipation') k = easeInBack(raw);
      else k = easeInOutCubic(raw);
      return a.v + (b.v - a.v) * k;
    }
  }
  return keys[keys.length - 1].v;
}

export const FARMER_VARIANTS = {
  darmo: {
    shirtColor: '#2f5d8c',
    shirtShade: '#1f3f63',
    pantsColor: '#5b3a29',
    skinColor: '#c98a55',
    hatColor: '#e7c27a',
    towelColor: '#f8fafc',
    sarungColor: '#2f7a4f',
    hairColor: '#2b2420',
    mustache: true,
    hatStyle: 'caping',
  },
  neighbor: {
    shirtColor: '#c2541b',
    shirtShade: '#8a3a12',
    pantsColor: '#334155',
    skinColor: '#b97a4a',
    hatColor: '#b91c1c',
    towelColor: '#fde68a',
    sarungColor: null,
    hairColor: '#111827',
    mustache: false,
    hatStyle: 'cap',
  },
};

const OUT = '#141822';
const SIDE_MOODS = new Set(['walk', 'walk_sack', 'plant', 'sow', 'harvest', 'inspect']);
const BACK_MOODS = new Set(['back_idle', 'back_walk']);

export function farmerViewForMood(mood) {
  if (SIDE_MOODS.has(mood)) return 'side';
  if (BACK_MOODS.has(mood)) return 'back';
  return 'front';
}

export function drawFarmer(ctx, t, mood = 'calm_smile', props = {}, talkAmplitude = null) {
  const base = FARMER_VARIANTS[props.variant || 'darmo'] || FARMER_VARIANTS.darmo;
  const cfg = { ...base, ...props };
  const CW = ctx.canvas.width, CH = ctx.canvas.height;
  ctx.clearRect(0, 0, CW, CH);
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = OUT;

  const blinkCycle = (t + (cfg.variant === 'neighbor' ? 1.7 : 0)) % 3.9;
  const blink = blinkCycle > 3.74 && blinkCycle < 3.86 ? 0.1 : 1.0;
  const talk = talkAmplitude !== null ? Math.max(0, Math.min(1, talkAmplitude)) : 0;

  ctx.translate(CW / 2, CH);
  const view = farmerViewForMood(mood);
  if (view === 'side') drawSide(ctx, t, mood, cfg, blink);
  else if (view === 'back') drawBack(ctx, t, mood, cfg);
  else drawFront(ctx, t, mood, cfg, blink, talk);
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* Shared helpers                                                      */
/* ------------------------------------------------------------------ */

function lw(ctx, w) { ctx.lineWidth = w; }

function ellipse(ctx, x, y, rx, ry, rot, fill, stroke = true) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) ctx.stroke();
}

// Two-segment limb. Angles in radians, 0 = pointing straight down, positive = swing toward -x.
// Returns the hand/foot world position.
function limb(ctx, x, y, a1, l1, a2, l2, w, upperCol, lowerCol, endFn) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a1);
  lw(ctx, 7);
  ctx.fillStyle = upperCol;
  roundRect(ctx, -w / 2, -w * 0.3, w, l1 + w * 0.55, w / 2, true, true);
  ctx.translate(0, l1);
  ctx.rotate(a2);
  ctx.fillStyle = lowerCol;
  roundRect(ctx, -w * 0.43, -w * 0.3, w * 0.86, l2 + w * 0.3, w * 0.43, true, true);
  ctx.translate(0, l2);
  if (endFn) endFn(ctx);
  ctx.restore();
  const ex = x - Math.sin(a1) * l1 - Math.sin(a1 + a2) * l2;
  const ey = y + Math.cos(a1) * l1 + Math.cos(a1 + a2) * l2;
  return [ex, ey];
}

function hand(ctx, skin, r = 17) {
  ellipse(ctx, 0, 4, r, r * 1.05, 0, skin);
}

function footFront(ctx, x, skin, dir) {
  // Bare foot, sole flush at y=0
  ctx.save();
  ctx.translate(x, 0);
  ctx.fillStyle = skin;
  lw(ctx, 6.5);
  ctx.beginPath();
  ctx.moveTo(-20 * dir - 4, -30);
  ctx.quadraticCurveTo(-26 * dir, -2, -14 * dir, 0);
  ctx.lineTo(30 * dir, 0);
  ctx.quadraticCurveTo(40 * dir, -10, 18 * dir, -26);
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  // Mud on the feet (farmer realism)
  ctx.fillStyle = 'rgba(92, 64, 40, 0.55)';
  ctx.beginPath();
  ctx.moveTo(-22 * dir, -6); ctx.lineTo(34 * dir, -6); ctx.lineTo(30 * dir, -1); ctx.lineTo(-16 * dir, -1);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

function footSide(ctx, x, y, skin) {
  // Profile bare foot pointing +x, sole flush at local y=0
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = skin;
  lw(ctx, 6.5);
  ctx.beginPath();
  ctx.moveTo(-18, -34);
  ctx.quadraticCurveTo(-26, -4, -16, 0);
  ctx.lineTo(46, 0);
  ctx.quadraticCurveTo(54, -10, 30, -18);
  ctx.lineTo(14, -30);
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(92, 64, 40, 0.55)';
  roundRect(ctx, -20, -8, 66, 7, 3, true, false);
  ctx.restore();
}

function drawCaping(ctx, cfg, tilt = 0, side = false) {
  // Iconic Javanese conical bamboo hat
  ctx.save();
  ctx.rotate(tilt);
  const top = -128, brimY = -34, half = 152;
  const grad = ctx.createLinearGradient(-half, 0, half, 0);
  grad.addColorStop(0, shade(cfg.hatColor, -0.22));
  grad.addColorStop(0.55, cfg.hatColor);
  grad.addColorStop(1, shade(cfg.hatColor, 0.12));
  ctx.fillStyle = grad;
  lw(ctx, 7.5);
  ctx.beginPath();
  ctx.moveTo(0, top);
  ctx.quadraticCurveTo(half * 0.55, brimY - 44, half, brimY);
  ctx.quadraticCurveTo(0, brimY + 22, -half, brimY);
  ctx.quadraticCurveTo(-half * 0.55, brimY - 44, 0, top);
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  // Woven bamboo rings & spokes
  ctx.strokeStyle = 'rgba(120, 82, 30, 0.55)';
  lw(ctx, 3);
  for (let k = 1; k <= 4; k++) {
    const f = k / 5;
    const yy = top + (brimY - top) * f;
    const hw = half * f * 0.98;
    ctx.beginPath();
    ctx.moveTo(-hw, yy + 4 * f);
    ctx.quadraticCurveTo(0, yy + 16 * f, hw, yy + 4 * f);
    ctx.stroke();
  }
  for (let s = -3; s <= 3; s++) {
    ctx.beginPath();
    ctx.moveTo(0, top + 6);
    ctx.lineTo(s * half * 0.3, brimY + 9 - Math.abs(s) * 2);
    ctx.stroke();
  }
  // Top knob
  ctx.strokeStyle = OUT;
  lw(ctx, 6);
  ellipse(ctx, 0, top + 2, 9, 7, 0, shade(cfg.hatColor, -0.3));
  if (!side) {
    // Chin strap
    ctx.strokeStyle = 'rgba(60, 40, 20, 0.8)';
    lw(ctx, 3);
    ctx.beginPath();
    ctx.moveTo(-58, brimY + 8); ctx.quadraticCurveTo(-50, 70, 0, 84);
    ctx.quadraticCurveTo(50, 70, 58, brimY + 8);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCap(ctx, cfg, side = false) {
  ctx.save();
  ctx.fillStyle = cfg.hatColor;
  lw(ctx, 7.5);
  ctx.beginPath();
  ctx.arc(0, -30, 66, Math.PI, Math.PI * 2);
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = shade(cfg.hatColor, -0.25);
  if (side) {
    roundRect(ctx, 30, -40, 70, 16, 8, true, true);
  } else {
    ctx.beginPath();
    ctx.ellipse(0, -30, 74, 16, 0, 0, Math.PI);
    ctx.fill(); ctx.stroke();
  }
  ctx.fillStyle = '#fef3c7';
  ellipse(ctx, 0, -66, 14, 10, 0, '#fef3c7', false);
  ctx.restore();
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const f = (c) => Math.max(0, Math.min(255, Math.round(amt >= 0 ? c + (255 - c) * amt : c * (1 + amt))));
  r = f(r); g = f(g); b = f(b);
  return `rgb(${r},${g},${b})`;
}

/* ------------------------------------------------------------------ */
/* FRONT VIEW                                                          */
/* ------------------------------------------------------------------ */

function drawFront(ctx, t, mood, cfg, blink, talk) {
  const breath = Math.sin(t * 2.1) * 2.6;
  const hipY = -262;
  const shoulderY = -452 + breath;

  // Legs (rolled trousers + bare calves)
  ctx.fillStyle = cfg.pantsColor;
  lw(ctx, 7);
  roundRect(ctx, -62, hipY - 10, 54, 168, 22, true, true);
  roundRect(ctx, 8, hipY - 10, 54, 168, 22, true, true);
  // rolled cuffs
  ctx.fillStyle = shade(cfg.pantsColor, 0.18);
  roundRect(ctx, -66, hipY + 142, 62, 20, 9, true, true);
  roundRect(ctx, 4, hipY + 142, 62, 20, 9, true, true);
  // calves
  ctx.fillStyle = cfg.skinColor;
  roundRect(ctx, -54, hipY + 160, 38, 76, 16, true, true);
  roundRect(ctx, 16, hipY + 160, 38, 76, 16, true, true);
  footFront(ctx, -36, cfg.skinColor, -1);
  footFront(ctx, 36, cfg.skinColor, 1);

  // Sprayer tank behind body (neighbor spraying)
  if (mood === 'spraying') {
    ctx.fillStyle = '#facc15';
    lw(ctx, 7);
    roundRect(ctx, -104, shoulderY - 20, 208, 240, 36, true, true);
    ctx.fillStyle = '#ca8a04';
    roundRect(ctx, -96, shoulderY + 180, 192, 26, 12, true, false);
  }

  // Arms behind torso for some poses are drawn after torso; compute angles
  const sway = Math.sin(t * 1.8) * 0.04;
  let L = [0.16 + sway, -0.05], R = [-0.16 - sway, 0.05]; // [upper, fore] (L = screen-left arm)
  let lEnd = null, rEnd = null;
  let headTilt = Math.sin(t * 1.3) * 0.03;
  let headDy = 0;

  if (mood === 'proud') {
    L = [0.62, -1.75]; R = [-0.62, 1.75];
    headTilt = -0.04 + Math.sin(t * 1.1) * 0.02;
  } else if (mood === 'point') {
    L = [0.14 + sway, -0.04];
    R = [-1.55 + Math.sin(t * 2.2) * 0.05, -0.35];
    rEnd = pointingHand;
    headTilt = -0.07;
  } else if (mood === 'wink' || mood === 'calm_smile') {
    if (mood === 'wink') { R = [-0.4, 2.55 + Math.sin(t * 6) * 0.04]; rEnd = thumbUp; }
  } else if (mood === 'worried') {
    R = [-2.5, -0.55 + Math.sin(t * 9) * 0.22]; // scratching head
    headTilt = 0.1;
  } else if (mood === 'amazed') {
    L = [0.7 + Math.sin(t * 3) * 0.05, 1.2]; R = [-0.7 - Math.sin(t * 3) * 0.05, -1.2];
    headDy = -6;
  } else if (mood === 'wise') {
    R = [-0.35, 2.75]; rEnd = fingerUp;
    headTilt = -0.05 + Math.sin(t * 1.5) * 0.03;
  } else if (mood === 'wave') {
    R = [-2.35, -0.35 + Math.sin(t * 7) * 0.35];
    L = [0.5, -2.0];
  } else if (mood === 'scoop') {
    const k = (t % 2.6) / 2.6;
    const dip = evalKeyframes([
      { t: 0.0, v: 0.0, ease: 'anticipation' },
      { t: 0.35, v: 1.0, ease: 'cubic' },
      { t: 0.6, v: 1.0, ease: 'cubic' },
      { t: 1.0, v: 0.0 },
    ], k);
    L = [0.55 - dip * 0.15, -0.9 + dip * 0.4]; R = [-0.55 + dip * 0.15, 0.9 - dip * 0.4];
    headTilt = 0.04; headDy = 8;
  } else if (mood === 'spraying') {
    R = [-0.9, -0.55]; rEnd = sprayWand(t);
    L = [0.35, -0.3];
    headTilt = -0.06 + Math.sin(t * 8) * 0.02;
  } else if (mood === 'skeptic') {
    L = [0.5, -2.1]; R = [-0.5, 2.1];
    headTilt = 0.08;
  }

  const sleeve = cfg.shirtColor;
  const skin = cfg.skinColor;
  const armsInFront = mood === 'skeptic' || mood === 'scoop';

  const drawArms = () => {
    limb(ctx, -84, shoulderY + 18, L[0], 104, L[1], 100, 40, sleeve, skin, lEnd || ((c) => hand(c, skin)));
    limb(ctx, 84, shoulderY + 18, R[0], 104, R[1], 100, 40, sleeve, skin, rEnd || ((c) => hand(c, skin)));
  };
  if (!armsInFront) drawArms();

  // Torso (shirt)
  ctx.fillStyle = cfg.shirtColor;
  lw(ctx, 7.5);
  ctx.beginPath();
  ctx.moveTo(-90, shoulderY + 8);
  ctx.quadraticCurveTo(-98, hipY - 60, -76, hipY + 6);
  ctx.lineTo(76, hipY + 6);
  ctx.quadraticCurveTo(98, hipY - 60, 90, shoulderY + 8);
  ctx.quadraticCurveTo(0, shoulderY - 16, -90, shoulderY + 8);
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  // cel shade + highlight
  ctx.fillStyle = 'rgba(10, 20, 40, 0.22)';
  roundRect(ctx, -84, shoulderY + 14, 40, hipY - shoulderY - 14, 18, true, false);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  roundRect(ctx, 46, shoulderY + 20, 22, hipY - shoulderY - 40, 10, true, false);
  // Shirt placket & buttons
  ctx.strokeStyle = 'rgba(15, 25, 45, 0.7)';
  lw(ctx, 4);
  ctx.beginPath(); ctx.moveTo(0, shoulderY + 6); ctx.lineTo(0, hipY); ctx.stroke();
  ctx.fillStyle = '#e2e8f0';
  for (let by = shoulderY + 40; by < hipY - 10; by += 44) ellipse(ctx, 9, by, 4.5, 4.5, 0, '#e2e8f0', false);
  ctx.strokeStyle = OUT;
  // Pocket
  lw(ctx, 4);
  ctx.strokeRect(26, shoulderY + 44, 34, 36);

  // Sarung tied at the waist (Darmo)
  if (cfg.sarungColor) {
    ctx.fillStyle = cfg.sarungColor;
    lw(ctx, 6.5);
    roundRect(ctx, -82, hipY - 34, 164, 44, 16, true, true);
    ctx.strokeStyle = 'rgba(255, 240, 200, 0.45)';
    lw(ctx, 3);
    for (let x = -70; x < 80; x += 22) { ctx.beginPath(); ctx.moveTo(x, hipY - 30); ctx.lineTo(x, hipY + 6); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(-78, hipY - 14); ctx.lineTo(78, hipY - 14); ctx.stroke();
    ctx.strokeStyle = OUT;
  } else {
    ctx.fillStyle = '#3f2a1d';
    lw(ctx, 6);
    roundRect(ctx, -80, hipY - 16, 160, 22, 8, true, true);
  }

  // Neck
  ctx.fillStyle = skin;
  lw(ctx, 6.5);
  roundRect(ctx, -22, shoulderY - 40, 44, 50, 14, true, true);

  // Towel around neck
  ctx.fillStyle = cfg.towelColor;
  lw(ctx, 6.5);
  ctx.beginPath();
  ctx.moveTo(-58, shoulderY - 2);
  ctx.quadraticCurveTo(0, shoulderY + 30, 58, shoulderY - 2);
  ctx.lineTo(50, shoulderY - 22);
  ctx.quadraticCurveTo(0, shoulderY + 2, -50, shoulderY - 22);
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  roundRect(ctx, -54, shoulderY - 6, 26, 92 + Math.sin(t * 2.4) * 3, 10, true, true);
  ctx.fillStyle = '#dc2626';
  roundRect(ctx, -50, shoulderY + 62, 18, 6, 2, true, false);
  roundRect(ctx, -50, shoulderY + 72, 18, 6, 2, true, false);

  if (armsInFront) drawArms();

  // Head
  ctx.save();
  ctx.translate(0, shoulderY - 92 + headDy + breath * 0.3);
  ctx.rotate(headTilt);
  drawHeadFront(ctx, t, mood, cfg, blink, talk);
  ctx.restore();

  // Spray mist cloud in front (neighbor panic-spraying)
  if (mood === 'spraying') {
    for (let i = 0; i < 9; i++) {
      const ph = (t * 1.6 + i / 9) % 1;
      const mx = -150 - ph * 120 + Math.sin(i * 3.1) * 20;
      const my = shoulderY + 160 + Math.sin(i * 1.7 + t) * 40 + ph * 40;
      ctx.fillStyle = `rgba(226, 240, 236, ${0.42 * (1 - ph)})`;
      ctx.beginPath(); ctx.arc(mx, my, 16 + ph * 42, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawHeadFront(ctx, t, mood, cfg, blink, talk) {
  const skin = cfg.skinColor;
  lw(ctx, 7.5);
  ctx.strokeStyle = OUT;
  // Hair (sides)
  ellipse(ctx, 0, -14, 66, 62, 0, cfg.hairColor);
  // Ears
  ellipse(ctx, -64, 8, 14, 19, 0, skin);
  ellipse(ctx, 64, 8, 14, 19, 0, skin);
  // Face
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.moveTo(-60, -22);
  ctx.quadraticCurveTo(-64, 56, 0, 74);
  ctx.quadraticCurveTo(64, 56, 60, -22);
  ctx.quadraticCurveTo(0, -44, -60, -22);
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  // Face cel shadow
  ctx.fillStyle = 'rgba(90, 40, 20, 0.16)';
  ctx.beginPath(); ctx.ellipse(-36, 20, 20, 42, 0.1, 0, Math.PI * 2); ctx.fill();
  // Cheeks
  ctx.fillStyle = 'rgba(220, 90, 70, 0.26)';
  ellipse(ctx, -36, 26, 13, 7, 0, 'rgba(220, 90, 70, 0.26)', false);
  ellipse(ctx, 36, 26, 13, 7, 0, 'rgba(220, 90, 70, 0.26)', false);

  // Eyes
  const happy = mood === 'calm_smile' || mood === 'proud' || mood === 'wave';
  ctx.strokeStyle = OUT;
  const eye = (ex, kind) => {
    if (kind === 'arc') {
      lw(ctx, 6);
      ctx.beginPath(); ctx.arc(ex, 6, 12, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
      return;
    }
    const big = kind === 'wide';
    const h = Math.max(2.5, (big ? 15 : 11.5) * blink);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(ex, 0, big ? 13 : 11, h + 1.5, 0, 0, Math.PI * 2); ctx.fill();
    lw(ctx, 4); ctx.stroke();
    if (h > 5) {
      const look = mood === 'point' ? -4 : mood === 'spraying' ? -5 : 0;
      ctx.fillStyle = '#2a1a10';
      ctx.beginPath(); ctx.arc(ex + look, 1, big ? 6.5 : 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(ex + look + 3, -3, 2.6, 0, Math.PI * 2); ctx.fill();
    }
  };
  if (happy) { eye(-26, 'arc'); eye(26, 'arc'); }
  else if (mood === 'wink') { eye(-26, 'open'); eye(26, 'arc'); }
  else if (mood === 'amazed') { eye(-26, 'wide'); eye(26, 'wide'); }
  else { eye(-26, 'open'); eye(26, 'open'); }

  // Brows
  ctx.strokeStyle = cfg.hairColor;
  lw(ctx, 7);
  const worriedBrow = mood === 'worried' || mood === 'spraying';
  const browY = mood === 'amazed' ? -30 : -22;
  ctx.beginPath();
  if (worriedBrow) {
    ctx.moveTo(-40, browY - 2); ctx.lineTo(-14, browY - 10);
    ctx.moveTo(14, browY - 10); ctx.lineTo(40, browY - 2);
  } else if (mood === 'wise' || mood === 'skeptic') {
    ctx.moveTo(-40, browY - 4); ctx.lineTo(-14, browY);
    ctx.moveTo(14, browY - 8); ctx.quadraticCurveTo(28, browY - 14, 40, browY - 8);
  } else {
    ctx.moveTo(-40, browY); ctx.quadraticCurveTo(-27, browY - 8, -14, browY - 2);
    ctx.moveTo(14, browY - 2); ctx.quadraticCurveTo(27, browY - 8, 40, browY);
  }
  ctx.stroke();

  // Nose
  ctx.strokeStyle = 'rgba(80, 40, 20, 0.75)';
  lw(ctx, 4);
  ctx.beginPath(); ctx.moveTo(-4, 14); ctx.quadraticCurveTo(-12, 30, 0, 32); ctx.stroke();

  // Mouth
  ctx.strokeStyle = OUT;
  lw(ctx, 5);
  const mouthY = 48;
  if (talk > 0.12) {
    ctx.fillStyle = '#7f1d1d';
    ellipse(ctx, 0, mouthY, 14, 3 + talk * 11, 0, '#7f1d1d');
  } else if (mood === 'amazed') {
    ellipse(ctx, 0, mouthY + 2, 10, 13, 0, '#7f1d1d');
  } else if (mood === 'proud' || mood === 'wave' || mood === 'wink') {
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath(); ctx.moveTo(-20, mouthY - 4); ctx.quadraticCurveTo(0, mouthY + 22, 20, mouthY - 4); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.fillRect(-12, mouthY - 3, 24, 5);
  } else if (mood === 'worried' || mood === 'spraying') {
    ctx.beginPath(); ctx.moveTo(-16, mouthY + 4);
    ctx.quadraticCurveTo(-8, mouthY - 4, 0, mouthY + 2); ctx.quadraticCurveTo(8, mouthY + 8, 16, mouthY);
    ctx.stroke();
  } else if (mood === 'skeptic') {
    ctx.beginPath(); ctx.moveTo(-14, mouthY + 2); ctx.lineTo(16, mouthY - 3); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.arc(0, mouthY - 10, 16, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke();
  }

  // Mustache (Darmo)
  if (cfg.mustache) {
    ctx.fillStyle = cfg.hairColor;
    ctx.beginPath();
    ctx.moveTo(-26, mouthY - 10);
    ctx.quadraticCurveTo(-10, mouthY - 22, 0, mouthY - 14);
    ctx.quadraticCurveTo(10, mouthY - 22, 26, mouthY - 10);
    ctx.quadraticCurveTo(10, mouthY - 10, 0, mouthY - 10);
    ctx.quadraticCurveTo(-10, mouthY - 10, -26, mouthY - 10);
    ctx.fill();
  }

  // Hat
  ctx.strokeStyle = OUT;
  if (cfg.hatStyle === 'cap') drawCap(ctx, cfg);
  else drawCaping(ctx, cfg, Math.sin(t * 1.2) * 0.015);
}

function pointingHand(ctx) {
  ellipse(ctx, 0, 4, 17, 15, 0, '#c98a55');
  roundRect(ctx, -5, 10, 10, 30, 5, true, true);
}
function thumbUp(ctx) {
  ellipse(ctx, 0, 4, 18, 16, 0, '#c98a55');
  ctx.fillStyle = '#c98a55';
  roundRect(ctx, -6, -30, 12, 30, 6, true, true);
}
function fingerUp(ctx) {
  ellipse(ctx, 0, 4, 17, 15, 0, '#c98a55');
  ctx.fillStyle = '#c98a55';
  roundRect(ctx, -5, -34, 10, 34, 5, true, true);
}
function sprayWand(t) {
  return (ctx) => {
    hand(ctx, '#b97a4a');
    ctx.save();
    ctx.rotate(-0.6);
    ctx.strokeStyle = '#334155';
    lw(ctx, 8);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 110); ctx.stroke();
    ctx.restore();
  };
}

/* ------------------------------------------------------------------ */
/* SIDE VIEW (profile facing +x)                                       */
/* ------------------------------------------------------------------ */

function drawSide(ctx, t, mood, cfg, blink) {
  const skin = cfg.skinColor;
  const legL1 = 132, legL2 = 128; // thigh, shin
  let hipX = 0;
  let hipY = -(legL1 + legL2 + 26);
  let torsoAng = 0;       // forward lean (radians, positive = lean toward +x)
  let legF = [0, 0], legB = [0, 0]; // [thighAngle, kneeAngle]; positive = swing toward +x
  let armF = [0, 0], armB = [0, 0]; // positive = toward +x
  let headAng = 0;
  let prop = null;
  let frontItem = null;

  if (mood === 'walk' || mood === 'walk_sack') {
    const ph = t * 4.4;
    const a = Math.sin(ph) * 0.38;
    legF = [a, Math.max(0, -Math.sin(ph + 0.6)) * -0.5];
    legB = [-a, Math.max(0, Math.sin(ph + 0.6)) * -0.5];
    const reach = Math.max(Math.cos(a) * legL1 + Math.cos(a + legF[1]) * legL2, Math.cos(-a) * legL1 + Math.cos(-a + legB[1]) * legL2);
    hipY = -(reach + 26);
    armF = [-a * 0.9, 0.25]; armB = [a * 0.9, 0.25];
    torsoAng = 0.05;
    if (mood === 'walk_sack') { armB = [0.15, -0.35]; prop = 'sack'; }
  } else if (mood === 'plant') {
    const k = (t % 1.7) / 1.7;
    const push = evalKeyframes([
      { t: 0.0, v: 0.0, ease: 'anticipation' },
      { t: 0.32, v: 1.0, ease: 'overshoot' },
      { t: 0.5, v: 0.92, ease: 'hold' },
      { t: 0.62, v: 0.92, ease: 'cubic' },
      { t: 1.0, v: 0.0 },
    ], k);
    hipX = -95;
    legF = [0.55, -0.7]; legB = [-0.35, -0.25];
    hipY = -(Math.cos(0.55) * legL1 + Math.cos(-0.15) * legL2 + 26);
    torsoAng = 1.05 + push * 0.1;
    armF = [0.35 + push * 0.55, 0.15]; // reaching down to plant
    armB = [0.75, 0.9];                // holding seedling bundle
    headAng = -0.55;
    prop = 'seedlings';
  } else if (mood === 'sow') {
    const k = (t % 2.2) / 2.2;
    const swing = evalKeyframes([
      { t: 0.0, v: 0.0, ease: 'anticipation' },
      { t: 0.3, v: -0.75, ease: 'cubic' },   // anticipation: arm back
      { t: 0.42, v: 1.45, ease: 'overshoot' }, // fast throw forward
      { t: 0.62, v: 1.2, ease: 'cubic' },
      { t: 1.0, v: 0.0 },
    ], k);
    legF = [0.2, 0]; legB = [-0.2, 0];
    hipY = -(Math.cos(0.2) * (legL1 + legL2) + 26);
    torsoAng = 0.12 + Math.max(0, swing) * 0.06;
    armF = [swing, -0.2];
    armB = [0.45, 1.25];
    prop = 'bucket';
    const throwT = k - 0.42;
    if (throwT > 0 && throwT < 0.45) frontItem = { kind: 'granules', p: throwT / 0.45 };
  } else if (mood === 'harvest') {
    const k = (t % 1.5) / 1.5;
    const cut = evalKeyframes([
      { t: 0.0, v: 0.0, ease: 'anticipation' },
      { t: 0.35, v: -0.5, ease: 'cubic' },
      { t: 0.5, v: 1.0, ease: 'overshoot' },
      { t: 0.7, v: 0.85, ease: 'cubic' },
      { t: 1.0, v: 0.0 },
    ], k);
    hipX = -70;
    legF = [0.5, -0.55]; legB = [-0.3, -0.2];
    hipY = -(Math.cos(0.5) * legL1 + Math.cos(-0.05) * legL2 + 26);
    torsoAng = 0.72;
    armB = [1.0, 0.3];             // grabbing golden stalks
    armF = [0.4 + cut * 0.7, 0.4 - cut * 0.3];
    headAng = -0.3;
    prop = 'sickle';
  } else if (mood === 'inspect') {
    legF = [1.45, -2.45]; legB = [1.2, -2.55];
    hipY = -(Math.cos(1.45) * legL1 + Math.cos(1.45 - 2.45) * legL2 + 26);
    hipX = -24;
    torsoAng = 0.32 + Math.sin(t * 1.2) * 0.03;
    armF = [1.15 + Math.sin(t * 2.4) * 0.08, 0.35];
    armB = [0.9, 0.9];
    headAng = -0.35;
    prop = 'leaf';
  }

  const drawLeg = (ang, knee, col, back) => {
    // thigh
    ctx.save();
    ctx.translate(hipX, hipY);
    ctx.rotate(-ang);
    ctx.fillStyle = back ? shade(cfg.pantsColor, -0.2) : cfg.pantsColor;
    lw(ctx, 7);
    roundRect(ctx, -25, -10, 50, legL1 + 18, 22, true, true);
    ctx.translate(0, legL1);
    ctx.rotate(-knee);
    // shin: rolled pants then skin
    ctx.fillStyle = back ? shade(cfg.pantsColor, -0.2) : cfg.pantsColor;
    roundRect(ctx, -23, -14, 46, 46, 18, true, true);
    ctx.fillStyle = shade(cfg.pantsColor, back ? -0.05 : 0.18);
    roundRect(ctx, -26, 24, 52, 16, 8, true, true);
    ctx.fillStyle = back ? shade(skin, -0.15) : skin;
    roundRect(ctx, -17, 38, 34, legL2 - 52, 15, true, true);
    ctx.restore();
    // foot drawn flat on the ground at ankle x
    const ax = hipX + Math.sin(ang) * legL1 + Math.sin(ang + knee) * legL2;
    const ay = hipY + Math.cos(ang) * legL1 + Math.cos(ang + knee) * legL2;
    footSide(ctx, ax - 4, Math.min(0, ay + 26), back ? shade(skin, -0.15) : skin);
  };

  // Back leg, back arm
  drawLeg(legB[0], legB[1], cfg.pantsColor, true);

  const shoulderLen = 196;
  const sx = hipX + Math.sin(torsoAng) * shoulderLen;
  const sy = hipY - Math.cos(torsoAng) * shoulderLen + Math.sin(t * 2.1) * 1.5;

  const sideArm = (a, b, back, endFn) =>
    limb(ctx, sx, sy + 10, -(a + torsoAng * 0.0), 100, -b, 96, 38,
      back ? shade(cfg.shirtColor, -0.25) : cfg.shirtColor,
      back ? shade(skin, -0.15) : skin, endFn);

  sideArm(armB[0], armB[1], true, (c) => {
    hand(c, shade(skin, -0.15));
    if (prop === 'seedlings') drawSeedlingBundle(c, t);
    if (prop === 'bucket') drawBucket(c);
    if (prop === 'sickle') drawGoldenStalks(c, t);
    if (prop === 'sack') drawSeedSack(c);
  });

  drawLeg(legF[0], legF[1], cfg.pantsColor, false);

  // Torso
  ctx.save();
  ctx.translate(hipX, hipY);
  ctx.rotate(torsoAng);
  ctx.fillStyle = cfg.shirtColor;
  lw(ctx, 7.5);
  ctx.beginPath();
  ctx.moveTo(-44, 10);
  ctx.quadraticCurveTo(-56, -110, -40, -206);
  ctx.quadraticCurveTo(10, -222, 44, -200);
  ctx.quadraticCurveTo(58, -110, 46, 10);
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(10, 20, 40, 0.24)';
  roundRect(ctx, -40, -196, 22, 196, 10, true, false);
  // sarung / belt
  ctx.fillStyle = cfg.sarungColor || '#3f2a1d';
  lw(ctx, 6.5);
  roundRect(ctx, -50, -26, 100, 38, 14, true, true);
  // towel on neck
  ctx.fillStyle = cfg.towelColor;
  roundRect(ctx, -26, -220, 58, 30, 12, true, true);
  ctx.restore();

  // Head
  ctx.save();
  ctx.translate(sx + Math.sin(torsoAng) * 64, sy - Math.cos(torsoAng) * 64);
  ctx.rotate(torsoAng * 0.55 + headAng + Math.sin(t * 1.4) * 0.02);
  drawHeadSide(ctx, t, mood, cfg, blink);
  ctx.restore();

  // Front arm
  sideArm(armF[0], armF[1], false, (c) => {
    hand(c, skin);
    if (prop === 'seedlings') drawSingleSeedling(c);
    if (prop === 'sickle') drawSickle(c);
    if (prop === 'leaf') drawWeed(c, t);
  });

  if (frontItem && frontItem.kind === 'granules') {
    const p = frontItem.p;
    for (let i = 0; i < 16; i++) {
      const spread = (i / 15 - 0.5) * 0.9;
      const gx = sx + 120 + p * (180 + spread * 120);
      const gy = sy - 20 + p * p * 420 - p * 140 + spread * 30;
      if (gy > -6) continue;
      ctx.fillStyle = i % 3 === 0 ? '#f1f5f9' : '#e2e8f0';
      ctx.beginPath(); ctx.arc(gx, gy, 5, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawHeadSide(ctx, t, mood, cfg, blink) {
  const skin = cfg.skinColor;
  lw(ctx, 7.5);
  ctx.strokeStyle = OUT;
  // Hair back
  ellipse(ctx, -14, -16, 58, 58, 0, cfg.hairColor);
  // Face profile (facing +x)
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.moveTo(-44, -30);
  ctx.quadraticCurveTo(10, -52, 50, -22);
  ctx.quadraticCurveTo(56, -4, 52, 6);
  ctx.lineTo(66, 22);          // nose tip
  ctx.lineTo(52, 30);
  ctx.quadraticCurveTo(56, 44, 48, 52);
  ctx.quadraticCurveTo(40, 72, 10, 72);
  ctx.quadraticCurveTo(-30, 66, -46, 36);
  ctx.quadraticCurveTo(-56, 0, -44, -30);
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  // ear
  ellipse(ctx, -16, 10, 13, 18, 0, shade(skin, -0.08));
  // eye
  const h = Math.max(2, 10 * blink);
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.ellipse(32, 2, 7, h, 0, 0, Math.PI * 2); ctx.fill();
  lw(ctx, 3.5); ctx.stroke();
  if (h > 4) { ctx.fillStyle = '#2a1a10'; ctx.beginPath(); ctx.arc(36, 3, 5, 0, Math.PI * 2); ctx.fill(); }
  // brow
  ctx.strokeStyle = cfg.hairColor; lw(ctx, 6);
  ctx.beginPath(); ctx.moveTo(20, -16); ctx.quadraticCurveTo(34, -22, 46, -15); ctx.stroke();
  // mouth
  ctx.strokeStyle = OUT; lw(ctx, 4.5);
  ctx.beginPath();
  if (mood === 'harvest' || mood === 'walk' || mood === 'walk_sack' || mood === 'sow') {
    ctx.moveTo(34, 44); ctx.quadraticCurveTo(44, 50, 52, 42);
  } else {
    ctx.moveTo(36, 46); ctx.lineTo(50, 44);
  }
  ctx.stroke();
  if (cfg.mustache) {
    ctx.fillStyle = cfg.hairColor;
    ctx.beginPath(); ctx.moveTo(30, 34); ctx.quadraticCurveTo(48, 30, 58, 38); ctx.quadraticCurveTo(44, 40, 30, 40); ctx.fill();
  }
  ctx.strokeStyle = OUT;
  if (cfg.hatStyle === 'cap') drawCap(ctx, cfg, true);
  else drawCaping(ctx, cfg, 0.04, true);
}

function drawSeedlingBundle(ctx, t) {
  ctx.save();
  ctx.translate(6, 4);
  ctx.strokeStyle = '#3f8f2f';
  lw(ctx, 4);
  for (let i = -4; i <= 4; i++) {
    ctx.beginPath(); ctx.moveTo(i * 2, 0);
    ctx.quadraticCurveTo(i * 6 + Math.sin(t * 3 + i) * 3, -40, i * 9, -72);
    ctx.stroke();
  }
  ctx.strokeStyle = '#6b4a2b';
  lw(ctx, 6);
  ctx.beginPath(); ctx.moveTo(-8, 10); ctx.lineTo(10, 14); ctx.stroke();
  ctx.restore();
}
function drawSingleSeedling(ctx) {
  ctx.save();
  ctx.strokeStyle = '#4ea83a';
  lw(ctx, 4);
  for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(0, 8); ctx.quadraticCurveTo(i * 8, 30, i * 12, 50); ctx.stroke(); }
  ctx.restore();
}
function drawSeedSack(ctx) {
  ctx.save();
  ctx.translate(0, 40);
  ctx.fillStyle = '#d6c08f';
  lw(ctx, 6.5);
  ctx.beginPath();
  ctx.moveTo(-18, -34); ctx.quadraticCurveTo(-58, 10, -46, 60); ctx.quadraticCurveTo(0, 76, 46, 60);
  ctx.quadraticCurveTo(58, 10, 18, -34); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#92400e';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('BENIH', -34, 30);
  ctx.restore();
}
function drawBucket(ctx) {
  ctx.save();
  ctx.translate(0, 18);
  ctx.fillStyle = '#64748b';
  lw(ctx, 6);
  ctx.beginPath(); ctx.moveTo(-34, -12); ctx.lineTo(34, -12); ctx.lineTo(26, 46); ctx.lineTo(-26, 46); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#f1f5f9';
  ctx.beginPath(); ctx.ellipse(0, -12, 34, 8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();
}
function drawSickle(ctx) {
  ctx.save();
  ctx.fillStyle = '#7c4a24';
  lw(ctx, 5);
  roundRect(ctx, -7, -6, 14, 46, 6, true, true);
  ctx.fillStyle = '#cbd5e1';
  ctx.beginPath();
  ctx.moveTo(-4, 40);
  ctx.quadraticCurveTo(70, 70, 64, 4);
  ctx.quadraticCurveTo(54, 50, 4, 44);
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.restore();
}
function drawGoldenStalks(ctx, t) {
  ctx.save();
  ctx.strokeStyle = '#d4a017';
  lw(ctx, 4);
  for (let i = -5; i <= 5; i++) {
    ctx.beginPath(); ctx.moveTo(i * 2, 30);
    ctx.quadraticCurveTo(i * 4, -30, i * 7 + 14, -66 + Math.sin(t * 2 + i) * 3);
    ctx.stroke();
  }
  ctx.fillStyle = '#eab308';
  for (let i = -5; i <= 5; i += 2) { ctx.beginPath(); ctx.ellipse(i * 7 + 18, -60, 5, 12, 0.6, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}
function drawWeed(ctx, t) {
  ctx.save();
  ctx.strokeStyle = '#65a30d';
  lw(ctx, 5);
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(i * 12, -26, i * 18 + Math.sin(t * 3 + i) * 3, -50); ctx.stroke();
  }
  ctx.strokeStyle = '#6b4a2b'; lw(ctx, 4);
  for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(0, 14); ctx.lineTo(i * 6, 34); ctx.stroke(); }
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* BACK VIEW (Over-the-shoulder, looking at the field)                 */
/* ------------------------------------------------------------------ */

function drawBack(ctx, t, mood, cfg) {
  const skin = cfg.skinColor;
  const walking = mood === 'back_walk';
  const ph = t * 4.0;
  const stepL = walking ? Math.max(0, Math.sin(ph)) * 16 : 0;
  const stepR = walking ? Math.max(0, -Math.sin(ph)) * 16 : 0;
  const hipY = -262;
  const shoulderY = -452 + Math.sin(t * 2.1) * 2.4;

  // Legs (back)
  ctx.fillStyle = cfg.pantsColor;
  lw(ctx, 7);
  roundRect(ctx, -62, hipY - 10 - stepL, 54, 168, 22, true, true);
  roundRect(ctx, 8, hipY - 10 - stepR, 54, 168, 22, true, true);
  ctx.fillStyle = shade(cfg.pantsColor, 0.18);
  roundRect(ctx, -66, hipY + 142 - stepL, 62, 20, 9, true, true);
  roundRect(ctx, 4, hipY + 142 - stepR, 62, 20, 9, true, true);
  ctx.fillStyle = skin;
  roundRect(ctx, -54, hipY + 160 - stepL, 38, 76, 16, true, true);
  roundRect(ctx, 16, hipY + 160 - stepR, 38, 76, 16, true, true);
  // heels (soles flush at y=0 when planted)
  ellipse(ctx, -35, -14 - stepL, 22, 15, 0, skin);
  ellipse(ctx, 35, -14 - stepR, 22, 15, 0, skin);

  // Arms: hands clasped behind back when idle
  const armA = walking ? Math.sin(ph) * 0.3 : 0.32;
  limb(ctx, -84, shoulderY + 18, walking ? armA : 0.12, 104, walking ? 0.1 : -0.85, 96, 40, cfg.shirtColor, skin, (c) => hand(c, skin));
  limb(ctx, 84, shoulderY + 18, walking ? -armA : -0.12, 104, walking ? -0.1 : 0.85, 96, 40, cfg.shirtColor, skin, (c) => hand(c, skin));

  // Torso back
  ctx.fillStyle = cfg.shirtColor;
  lw(ctx, 7.5);
  ctx.beginPath();
  ctx.moveTo(-90, shoulderY + 8);
  ctx.quadraticCurveTo(-98, hipY - 60, -76, hipY + 6);
  ctx.lineTo(76, hipY + 6);
  ctx.quadraticCurveTo(98, hipY - 60, 90, shoulderY + 8);
  ctx.quadraticCurveTo(0, shoulderY - 16, -90, shoulderY + 8);
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(10, 20, 40, 0.2)';
  roundRect(ctx, 30, shoulderY + 14, 50, hipY - shoulderY - 14, 18, true, false);
  // sweat patch & seam (back realism)
  ctx.strokeStyle = 'rgba(15, 25, 45, 0.45)'; lw(ctx, 3.5);
  ctx.beginPath(); ctx.moveTo(-70, shoulderY + 40); ctx.quadraticCurveTo(0, shoulderY + 56, 70, shoulderY + 40); ctx.stroke();
  ctx.strokeStyle = OUT;
  if (!walking) {
    // clasped hands over the lower back
    ellipse(ctx, 0, hipY - 40, 30, 18, 0, skin);
  }
  // sarung
  ctx.fillStyle = cfg.sarungColor || '#3f2a1d';
  lw(ctx, 6.5);
  roundRect(ctx, -82, hipY - 34, 164, 44, 16, true, true);
  // towel hanging on back
  ctx.fillStyle = cfg.towelColor;
  roundRect(ctx, -40, shoulderY - 14, 80, 30, 12, true, true);
  roundRect(ctx, -22, shoulderY + 4, 44, 70 + Math.sin(t * 2.2) * 4, 12, true, true);
  ctx.fillStyle = '#dc2626';
  roundRect(ctx, -18, shoulderY + 56, 36, 6, 2, true, false);

  // Neck & back of head
  ctx.fillStyle = skin;
  roundRect(ctx, -22, shoulderY - 40, 44, 46, 14, true, true);
  ctx.save();
  ctx.translate(0, shoulderY - 92);
  ctx.rotate(Math.sin(t * 0.9) * 0.06);
  ellipse(ctx, -62, 8, 13, 18, 0, skin);
  ellipse(ctx, 62, 8, 13, 18, 0, skin);
  ellipse(ctx, 0, 0, 62, 66, 0, cfg.hairColor);
  if (cfg.hatStyle === 'cap') drawCap(ctx, cfg);
  else drawCaping(ctx, cfg, 0, true);
  ctx.restore();
}
