// Reusable 2D Illustrated Hero Character Rig (512x768)
// LESSON #4 ENFORCED: Sneaker soles touch y=768 (0px empty bottom gap) so feet never float!
// LESSON #022 ENFORCED: Multi-angle rig -> props.view = 'front' | 'side' | 'back' (side faces +x; renderer flips for -x)
// LESSON #023 ENFORCED: Pose-to-Pose acting -> props.pose =
//   'stand' | 'walk' | 'crouch_pickup' (props.actionT 0..1) | 'hold_wallet' | 'read_note' | 'look_down' | 'shock'
// props.holding = 'wallet' | 'wallet_closed' | 'note' | 'note_folded' | 'none' overrides the held item.

import { roundRect } from '../../engine/math.js';
import { evalKeyframes } from '../../engine/animation.js';
import { drawHeldItem } from './held_props.js';

export const DEFAULT_HERO_PROPS = {
  jacketColor: '#ff5733',
  scarfColor: '#ffca28',
  pantsColor: '#1e2942',
  hairColor: '#1f2542',
  skinColor: '#ffd6ba',
  shoeAccent: '#0ea5e9',
  eyeColor: '#38bdf8',
  view: 'front',
  pose: 'stand',
  actionT: 0,
};

const OUT = '#141624';
const GROUND = -18; // local y of the sneaker soles (canvas y = 766)

export function drawHeroStreetwear(ctx, t, mood = 'talking', props = {}, talkAmplitude = null) {
  const cfg = { ...DEFAULT_HERO_PROPS, ...props };
  ctx.clearRect(0, 0, 512, 768);
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const talkWave =
    talkAmplitude !== null
      ? Math.max(0, Math.min(1, talkAmplitude))
      : mood === 'talking'
        ? Math.abs(Math.sin(t * 11.5) * Math.cos(t * 4.3))
        : 0;
  const blinkCycle = t % 3.8;
  const blink = blinkCycle > 3.62 && blinkCycle < 3.76 ? 0.1 : 1.0;
  const st = { t, mood, cfg, talkWave, blink };

  ctx.translate(256, 784);
  if (cfg.view === 'side') drawSide(ctx, st);
  else drawFrontOrBack(ctx, st, cfg.view === 'back');
  ctx.restore();
}

// ---------------------------------------------------------------- pose helpers
function pickupCurve(a) {
  // Anticipation (small rise) -> crouch -> grab hold -> rise with the wallet
  return evalKeyframes(
    [
      { t: 0.0, v: 0.0 },
      { t: 0.12, v: -0.06, ease: 'cubic' },
      { t: 0.42, v: 1.0, ease: 'cubic' },
      { t: 0.62, v: 1.0, ease: 'hold' },
      { t: 0.66, v: 1.0 },
      { t: 0.95, v: 0.0, ease: 'cubic' },
      { t: 1.0, v: 0.0 },
    ],
    a
  );
}

function heldItemFor(cfg) {
  if (cfg.holding) return cfg.holding === 'none' ? null : cfg.holding;
  if (cfg.pose === 'hold_wallet') return 'wallet';
  if (cfg.pose === 'read_note') return 'note';
  if (cfg.pose === 'crouch_pickup') return cfg.actionT > 0.5 ? 'wallet_closed' : null;
  return null;
}

// two-bone IK: knee/elbow bends toward +x (forward)
function ik(hx, hy, fx, fy, l1, l2, bendForward = true) {
  const dx = fx - hx;
  const dy = fy - hy;
  const d = Math.min(Math.hypot(dx, dy), l1 + l2 - 0.5);
  const base = Math.atan2(dy, dx);
  const off = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  const a1 = base - off;
  const a2 = base + off;
  const k1 = [hx + Math.cos(a1) * l1, hy + Math.sin(a1) * l1];
  const k2 = [hx + Math.cos(a2) * l1, hy + Math.sin(a2) * l1];
  return bendForward ? (k1[0] > k2[0] ? k1 : k2) : k1[0] < k2[0] ? k1 : k2;
}

function limb(ctx, pts, width, color) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.strokeStyle = OUT;
  ctx.lineWidth = width + 17;
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * k);
  const g = Math.round(((n >> 8) & 255) * k);
  const b = Math.round((n & 255) * k);
  return `rgb(${Math.min(255, r)},${Math.min(255, g)},${Math.min(255, b)})`;
}

// ---------------------------------------------------------------- SIDE VIEW (faces +x)
function drawSide(ctx, { t, mood, cfg, talkWave, blink }) {
  const pose = cfg.pose;
  let c = 0; // crouch 0..1
  let footF = [26, GROUND];
  let footB = [-22, GROUND];
  let bob = Math.sin(t * 2.8) * 3;
  let lean = 0.03;
  let armF = { sh: 0.12 + Math.sin(t * 2.2) * 0.05, el: 0.25 };
  let armB = { sh: -0.08, el: 0.2 };
  let headPitch = 0;

  if (pose === 'walk') {
    const ph = t * 7.2;
    const sw = Math.sin(ph);
    footF = [sw * 52, GROUND - Math.max(0, Math.cos(ph)) * 22];
    footB = [-sw * 52, GROUND - Math.max(0, -Math.cos(ph)) * 22];
    bob = -Math.abs(Math.cos(ph)) * 8;
    lean = 0.08;
    armF = { sh: -sw * 0.55, el: 0.35 };
    armB = { sh: sw * 0.55, el: 0.35 };
  } else if (pose === 'crouch_pickup') {
    c = pickupCurve(cfg.actionT);
    const cc = Math.max(0, c);
    footF = [44, GROUND];
    footB = [-30, GROUND];
    lean = 0.05 + cc * 0.8;
    // reaching arm hangs toward the ground in world space while the torso folds forward
    armF = { sh: 0.12 - cc * (lean - 0.25), el: 0.05 };
    armB = { sh: -0.08 - cc * (lean - 0.1), el: 0.2 };
    headPitch = -cc * 0.25;
  } else if (pose === 'hold_wallet' || pose === 'read_note') {
    armF = { sh: 0.55, el: 1.25 };
    armB = { sh: 0.45, el: 1.2 };
    headPitch = 0.22;
  } else if (pose === 'look_down') {
    headPitch = 0.35;
  } else if (pose === 'shock') {
    lean = -0.12;
    armF = { sh: -0.6, el: -1.2 };
  }

  const hipY = -226 + bob + Math.max(0, c) * 150 + Math.min(0, c) * 14;
  const hipX = -Math.max(0, c) * 72; // sit back into the squat so the head stays inside the 512px canvas
  const hip = [hipX, hipY];
  const L = 98;

  const pants = cfg.pantsColor;
  // back leg + back arm (darker, behind body)
  const kB = ik(hip[0], hip[1], footB[0], footB[1] - 22, L, L);
  limb(ctx, [hip, kB, [footB[0], footB[1] - 22]], 44, shade(pants, 0.72));
  drawSideSneaker(ctx, footB[0], footB[1], cfg.shoeAccent, 0.8);

  const sinL = Math.sin(lean);
  const cosL = Math.cos(lean);
  const up = (d) => [hip[0] + sinL * d, hip[1] - cosL * d];
  const shoulder = up(168);
  drawSideArm(ctx, shoulder, armB, lean, cfg, 0.75, null);

  // torso
  ctx.save();
  ctx.translate(hip[0], hip[1]);
  ctx.rotate(lean);
  ctx.fillStyle = cfg.jacketColor;
  ctx.strokeStyle = OUT;
  ctx.lineWidth = 8.5;
  roundRect(ctx, -50, -192, 100, 204, 34, true, true);
  ctx.fillStyle = '#ffffff';
  roundRect(ctx, 30, -176, 18, 182, 8, true, false);
  ctx.fillStyle = 'rgba(130, 18, 35, 0.25)';
  roundRect(ctx, -46, -186, 30, 190, 18, true, false);
  // scarf band + tail flowing back
  const sway = Math.sin(t * 3.1) * 8 + (pose === 'walk' ? -12 : 0);
  ctx.fillStyle = cfg.scarfColor;
  roundRect(ctx, -46, -200, 94, 32, 15, true, true);
  ctx.beginPath();
  ctx.moveTo(-38, -186);
  ctx.quadraticCurveTo(-74 + sway, -150, -92 + sway * 1.4, -110);
  ctx.lineTo(-70 + sway, -104);
  ctx.quadraticCurveTo(-52 + sway * 0.5, -146, -22, -184);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // object lying on the ground in front of the feet until it is grabbed
  if (cfg.groundItem && !(pose === 'crouch_pickup' && cfg.actionT > 0.5)) {
    drawHeldItem(ctx, cfg.groundItem, 128, GROUND - 14, 0.75, 0);
  }

  // front leg
  const kF = ik(hip[0], hip[1], footF[0], footF[1] - 22, L, L);
  limb(ctx, [hip, kF, [footF[0], footF[1] - 22]], 46, pants);
  drawSideSneaker(ctx, footF[0], footF[1], cfg.shoeAccent, 1);

  // head
  const neck = up(196);
  const headC = [neck[0] + Math.sin(lean) * 92, neck[1] - Math.cos(lean) * 92];
  drawSideHead(ctx, headC, lean + headPitch, mood, cfg, talkWave, blink, t);

  // front arm (+ held item)
  drawSideArm(ctx, shoulder, armF, lean, cfg, 1, heldItemFor(cfg));
}

function drawSideArm(ctx, shoulder, arm, lean, cfg, k, item) {
  const a1 = lean + arm.sh; // 0 = hanging straight down, + = forward
  const elbow = [shoulder[0] + Math.sin(a1) * 70, shoulder[1] + Math.cos(a1) * 70];
  const a2 = a1 + arm.el;
  const hand = [elbow[0] + Math.sin(a2) * 66, elbow[1] + Math.cos(a2) * 66];
  limb(ctx, [shoulder, elbow, hand], 38, k < 1 ? shade(cfg.jacketColor, k) : cfg.jacketColor);
  if (item) drawHeldItem(ctx, item, hand[0] + 16, hand[1] - 4, item.startsWith('note') ? 0.85 : 0.9, -0.15);
  ctx.fillStyle = cfg.skinColor;
  ctx.strokeStyle = OUT;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(hand[0], hand[1], 19, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function drawSideSneaker(ctx, x, y, accent, k) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = k < 1 ? '#d9dde6' : '#ffffff';
  ctx.strokeStyle = OUT;
  ctx.lineWidth = 7.5;
  roundRect(ctx, -26, -14, 74, 16, 8, true, true);
  ctx.fillStyle = accent;
  roundRect(ctx, -24, -34, 60, 24, 11, true, true);
  ctx.restore();
}

function drawSideHead(ctx, c, pitch, mood, cfg, talkWave, blink, t) {
  ctx.save();
  ctx.translate(c[0], c[1]);
  ctx.rotate(pitch * 0.8);
  ctx.strokeStyle = OUT;
  ctx.lineWidth = 8.5;
  // neck
  ctx.fillStyle = '#f2be9c';
  roundRect(ctx, -16, 58, 34, 44, 12, true, true);
  // face mass
  ctx.fillStyle = cfg.skinColor;
  ctx.beginPath();
  ctx.ellipse(4, 2, 80, 84, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // nose bump
  ctx.beginPath();
  ctx.moveTo(80, -6);
  ctx.quadraticCurveTo(98, 12, 80, 22);
  ctx.fill();
  ctx.stroke();
  // ear (C-shape, not a circle, so it never reads as a second eye)
  ctx.beginPath();
  ctx.ellipse(-8, 12, 12, 18, 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(-6, 12, 7, -1.2, 1.4);
  ctx.stroke();
  ctx.lineWidth = 8.5;
  // blush
  ctx.fillStyle = 'rgba(255, 95, 115, 0.36)';
  ctx.beginPath();
  ctx.ellipse(44, 26, 15, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  // eye
  const eyeH = mood === 'surprised' ? 24 : 20 * blink;
  if (mood === 'happy') {
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(44, 4, 13, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  } else {
    ctx.fillStyle = OUT;
    ctx.beginPath();
    ctx.ellipse(46, 0, 11, Math.max(2.5, eyeH), 0, 0, Math.PI * 2);
    ctx.fill();
    if (eyeH > 6) {
      ctx.fillStyle = cfg.eyeColor;
      ctx.beginPath();
      ctx.ellipse(49, 4, 6, eyeH * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(51, -5, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // brow
  ctx.strokeStyle = '#181c30';
  ctx.lineWidth = 7;
  const by = mood === 'surprised' ? -38 : -28;
  ctx.beginPath();
  ctx.moveTo(30, by + 2);
  ctx.quadraticCurveTo(46, by - 6, 62, by + 2);
  ctx.stroke();
  // mouth
  ctx.strokeStyle = OUT;
  ctx.lineWidth = 6;
  if (mood === 'talking' || talkWave > 0.1) {
    ctx.fillStyle = '#a82038';
    ctx.beginPath();
    ctx.ellipse(62, 44, 10, 5 + talkWave * 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (mood === 'surprised') {
    ctx.fillStyle = '#a82038';
    ctx.beginPath();
    ctx.ellipse(64, 46, 8, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(60, 36, 12, 0.25 * Math.PI, 0.7 * Math.PI);
    ctx.stroke();
  }
  // hair cap covering back & top
  const hs = Math.sin(t * 2.5) * 3;
  ctx.fillStyle = cfg.hairColor;
  ctx.lineWidth = 8.5;
  ctx.beginPath();
  ctx.moveTo(78, -30);
  ctx.quadraticCurveTo(70, -98, 0, -100);
  ctx.quadraticCurveTo(-82, -96, -84, -4);
  ctx.quadraticCurveTo(-78, 46, -40 + hs, 56);
  ctx.quadraticCurveTo(-36, 10, -26, -14);
  ctx.quadraticCurveTo(10, -20, 30 + hs, -44);
  ctx.quadraticCurveTo(52, -26, 78, -30);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------- FRONT / BACK VIEW
function drawFrontOrBack(ctx, st, back) {
  const { t, mood, cfg, talkWave, blink } = st;
  const pose = cfg.pose;
  const breath = Math.sin(t * 2.8) * 4.5;
  const sway = pose === 'walk' ? 0 : Math.sin(t * 1.4) * 3.0;
  const item = heldItemFor(cfg);

  // walk: alternating leg lift (feet still grounded on contact frames)
  let liftL = 0;
  let liftR = 0;
  let bob = 0;
  if (pose === 'walk') {
    const ph = t * 7.2;
    liftL = Math.max(0, Math.sin(ph)) * 20;
    liftR = Math.max(0, -Math.sin(ph)) * 20;
    bob = -Math.abs(Math.sin(ph)) * 7;
  }
  // crouch in front view = knees spread & body drops (used rarely; prefer side view)
  const c = pose === 'crouch_pickup' ? Math.max(0, pickupCurve(cfg.actionT)) : 0;
  const drop = c * 90;

  ctx.translate(sway * 0.4, 0);
  ctx.strokeStyle = OUT;
  ctx.lineWidth = 8.5;
  ctx.fillStyle = cfg.pantsColor;
  const legTop = -220 + drop;
  roundRect(ctx, -64 - c * 16, legTop, 48, 185 - drop - liftL, 18, true, true);
  roundRect(ctx, 16 + c * 16, legTop, 48, 185 - drop - liftR, 18, true, true);
  drawSneaker(ctx, -46 - c * 16, -34 - liftL, cfg.shoeAccent, back);
  drawSneaker(ctx, 46 + c * 16, -34 - liftR, cfg.shoeAccent, back);

  ctx.save();
  ctx.translate(0, -210 + breath + bob + drop);

  // arm angles (rotation around shoulder, 0 = hanging down, + = toward body centre for right arm)
  let lRot = mood === 'happy' ? -0.45 + Math.sin(t * 6) * 0.15 : 0.15 + Math.sin(t * 2.2) * 0.05;
  let rRot =
    mood === 'talking' ? -0.75 + Math.sin(t * 5.2) * 0.24 : mood === 'surprised' ? -1.15 : -0.18 - Math.sin(t * 2.2) * 0.05;
  let armsInFront = false;
  if (pose === 'walk') {
    const ph = t * 7.2;
    lRot = 0.1 + Math.sin(ph) * 0.35;
    rRot = -0.1 + Math.sin(ph) * 0.35;
  } else if (pose === 'hold_wallet') {
    rRot = 0.36;
    lRot = -0.36;
    armsInFront = true;
  } else if (pose === 'read_note') {
    rRot = 0.32;
    lRot = -0.32;
    armsInFront = true;
  } else if (pose === 'shock') {
    rRot = -2.3 + Math.sin(t * 20) * 0.04;
    lRot = 2.3 - Math.sin(t * 20) * 0.04;
  } else if (pose === 'crouch_pickup') {
    rRot = 0.25 - c * 0.2;
    lRot = -0.25 + c * 0.2;
  }
  if (back) {
    const tmp = lRot;
    lRot = -rRot;
    rRot = -tmp;
  }

  // back hair mass
  ctx.fillStyle = cfg.hairColor;
  ctx.beginPath();
  ctx.ellipse(0, -280, 96, 98, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const drawArm = (side, rot) => {
    ctx.save();
    ctx.translate(74 * side, -160);
    ctx.rotate(rot);
    ctx.fillStyle = cfg.jacketColor;
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 8.5;
    roundRect(ctx, -21, -12, 42, 138, 20, true, true);
    ctx.fillStyle = cfg.skinColor;
    ctx.beginPath();
    ctx.arc(0, 132, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };
  if (!armsInFront) {
    drawArm(-1, lRot);
    drawArm(1, rRot);
  }

  // torso
  ctx.fillStyle = cfg.jacketColor;
  ctx.strokeStyle = OUT;
  ctx.lineWidth = 8.5;
  roundRect(ctx, -78, -182, 156, 194, 34, true, true);
  ctx.fillStyle = 'rgba(130, 18, 35, 0.28)';
  roundRect(ctx, -74, -176, 46, 182, 24, true, false);
  if (!back) {
    ctx.fillStyle = 'rgba(255, 240, 195, 0.36)';
    roundRect(ctx, 42, -172, 26, 174, 14, true, false);
    ctx.fillStyle = '#ffffff';
    roundRect(ctx, -28, -178, 56, 186, 10, true, false);
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(-28, -178);
    ctx.lineTo(-28, 8);
    ctx.moveTo(28, -178);
    ctx.lineTo(28, 8);
    ctx.stroke();
  } else {
    ctx.strokeStyle = 'rgba(20,22,36,0.45)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, -170);
    ctx.lineTo(0, 6);
    ctx.stroke();
  }

  // scarf
  const scarfSway = Math.sin(t * 3.1) * 8;
  ctx.fillStyle = cfg.scarfColor;
  ctx.strokeStyle = OUT;
  ctx.lineWidth = 8.5;
  roundRect(ctx, -56, -192, 112, 34, 16, true, true);
  if (!back) {
    ctx.beginPath();
    ctx.moveTo(26, -168);
    ctx.quadraticCurveTo(44 + scarfSway, -120, 32 + scarfSway * 1.4, -76);
    ctx.lineTo(8 + scarfSway * 1.2, -82);
    ctx.quadraticCurveTo(18 + scarfSway * 0.6, -122, 6, -168);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  if (armsInFront) {
    // hands meet in front of the chest holding the prop
    drawArm(-1, lRot);
    drawArm(1, rRot);
    // prop rests on top of both hands (hands at about y=-36)
    if (item) {
      const note = item.startsWith('note');
      drawHeldItem(ctx, item, 0, note ? -98 : -56, note ? 1.0 : 1.2, Math.sin(t * 1.3) * 0.03);
    }
  } else if (item) {
    // item in the dangling right hand
    const hx = 74 - Math.sin(rRot) * 132;
    const hy = -160 + Math.cos(rRot) * 132;
    drawHeldItem(ctx, item, hx, hy + 18, 0.9, 0);
  }

  // head
  ctx.save();
  ctx.translate(0, -285);
  const lookDown = pose === 'read_note' || pose === 'hold_wallet' || pose === 'look_down';
  const headTilt = Math.sin(t * 1.9) * 0.045 + (mood === 'talking' ? Math.sin(t * 6.5) * 0.025 : 0);
  ctx.rotate(headTilt);
  if (lookDown) ctx.scale(1, 0.96);
  ctx.strokeStyle = OUT;
  ctx.lineWidth = 8.5;
  ctx.fillStyle = '#f2be9c';
  roundRect(ctx, -18, 62, 36, 42, 12, true, true);
  ctx.fillStyle = cfg.skinColor;
  ctx.beginPath();
  ctx.arc(-84, 6, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(84, 6, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (back) {
    ctx.fillStyle = cfg.hairColor;
    ctx.beginPath();
    ctx.ellipse(0, -4, 88, 96, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(140, 210, 255, 0.45)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(-10, -40, 50, -Math.PI * 0.85, -Math.PI * 0.35);
    ctx.stroke();
    ctx.restore();
    ctx.restore();
    return;
  }

  ctx.fillStyle = cfg.skinColor;
  ctx.beginPath();
  ctx.ellipse(0, 2, 84, 86, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(190, 95, 90, 0.16)';
  ctx.beginPath();
  ctx.ellipse(-52, 18, 52, 82, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 250, 232, 0.46)';
  ctx.beginPath();
  ctx.ellipse(54, -18, 36, 52, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = OUT;
  ctx.lineWidth = 8.5;
  ctx.beginPath();
  ctx.ellipse(0, 2, 84, 86, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 95, 115, 0.36)';
  ctx.beginPath();
  ctx.ellipse(-44, 24, 16, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(44, 24, 16, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  const eyeH = mood === 'surprised' ? 25 : lookDown ? 13 * blink : 21 * blink;
  const eyeY = lookDown ? 8 : 0;
  drawEye(ctx, -34, eyeY, 15, eyeH, mood, cfg.eyeColor, lookDown);
  drawEye(ctx, 34, eyeY, 15, eyeH, mood, cfg.eyeColor, lookDown);

  ctx.strokeStyle = '#181c30';
  ctx.lineWidth = 7;
  const browY = mood === 'surprised' ? -36 : mood === 'happy' ? -31 : lookDown ? -22 : -27;
  ctx.beginPath();
  ctx.moveTo(-52, browY + 3);
  ctx.quadraticCurveTo(-34, browY - 6, -18, browY + 1);
  ctx.moveTo(18, browY + 1);
  ctx.quadraticCurveTo(34, browY - 6, 52, browY + 3);
  ctx.stroke();

  ctx.strokeStyle = OUT;
  ctx.lineWidth = 6.5;
  if (mood === 'talking' || talkWave > 0.1) {
    const openH = 6 + talkWave * 22;
    ctx.fillStyle = '#a82038';
    ctx.beginPath();
    ctx.ellipse(0, 42, 18 + talkWave * 5, openH, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (mood === 'happy') {
    ctx.fillStyle = '#a82038';
    ctx.beginPath();
    ctx.arc(0, 34, 22, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (mood === 'surprised') {
    ctx.fillStyle = '#a82038';
    ctx.beginPath();
    ctx.ellipse(0, 44, 13, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(0, 34, 16, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();
  }

  const hairSway = Math.sin(t * 2.5) * 4;
  ctx.fillStyle = cfg.hairColor;
  ctx.strokeStyle = OUT;
  ctx.lineWidth = 8.5;
  ctx.beginPath();
  ctx.moveTo(-90, -14);
  ctx.quadraticCurveTo(-88, -98, 0, -104);
  ctx.quadraticCurveTo(92, -98, 90, -12);
  ctx.quadraticCurveTo(64, -46, 46 + hairSway * 0.5, -26);
  ctx.quadraticCurveTo(22, -62, 4 + hairSway, -24);
  ctx.quadraticCurveTo(-18, -60, -44 + hairSway * 0.4, -22);
  ctx.quadraticCurveTo(-66, -48, -90, -14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(140, 210, 255, 0.62)';
  ctx.lineWidth = 8.5;
  ctx.beginPath();
  ctx.arc(6, -54, 48, -Math.PI * 0.78, -Math.PI * 0.22);
  ctx.stroke();

  ctx.restore();
  ctx.restore();
}

function drawEye(ctx, x, y, rx, ry, mood, eyeColor, lookDown) {
  if (mood === 'happy') {
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 7.5;
    ctx.beginPath();
    ctx.arc(x, y + 6, 15, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    return;
  }
  ctx.fillStyle = OUT;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, Math.max(2.5, ry), 0, 0, Math.PI * 2);
  ctx.fill();
  if (ry > 6) {
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.ellipse(x, y + (lookDown ? 5 : 3), rx * 0.6, ry * 0.58, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x + 5, y - 5, 5.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x - 4, y + 5, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSneaker(ctx, x, y, accent, back) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = OUT;
  ctx.lineWidth = 7.5;
  roundRect(ctx, -32, -10, 64, 24, 11, true, true);
  ctx.fillStyle = accent;
  roundRect(ctx, -28, back ? -24 : -28, 56, back ? 16 : 22, 10, true, true);
  ctx.restore();
}
