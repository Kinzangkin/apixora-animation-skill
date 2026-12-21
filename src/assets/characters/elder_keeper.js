// Reusable 2D Illustrated Elder Lighthouse Keeper Character Rig (512x768)
// LESSON #4 ENFORCED: Boots sit flush at y=768 (0px transparent bottom gap) so feet never float!
// Supports emotional story moods: calm_smile, talking, aging_walk, storm_struggle, defeated_sit, wonder_tears.
// props.pose: 'give_photo' | 'receive_wallet' | 'wipe_tear' | 'stand'; props.view: 'front' | 'back' (OTS); props.noLantern hides the lantern.

import { roundRect } from '../../engine/math.js';
import { drawHeldItem } from './held_props.js';

export const DEFAULT_ELDER_PROPS = {
  coatColor: '#eab308',   // Iconic warm coastal yellow raincoat
  scarfColor: '#dc2626',  // Warm crimson knit scarf
  pantsColor: '#1e293b',  // Dark navy trousers
  hairColor: '#e2e8f0',   // Silver-white hair & beard
  skinColor: '#f3c5a2',
  lanternLit: true,
};

export function drawElderKeeper(ctx, t, mood = 'calm_smile', props = {}, talkAmplitude = null) {
  const cfg = { ...DEFAULT_ELDER_PROPS, ...props };
  ctx.clearRect(0, 0, 512, 768);
  ctx.save();

  const outline = '#131726';
  const breath = Math.sin(t * 2.2) * 3.5;
  const wind = Math.sin(t * 3.8) * (mood === 'storm_struggle' ? 14 : 6);
  const blinkCycle = t % 4.2;
  const blink = blinkCycle > 4.02 && blinkCycle < 4.16 ? 0.12 : 1.0;
  const talkWave =
    talkAmplitude !== null
      ? Math.max(0, Math.min(1, talkAmplitude))
      : mood === 'talking'
        ? Math.abs(Math.sin(t * 10.0) * Math.cos(t * 4.1))
        : 0;

  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (cfg.view === 'back') {
    drawElderBack(ctx, t, cfg, outline, breath, wind);
    ctx.restore();
    return;
  }

  // Special Sitting Pose for the emotional storm climax ("ia duduk di lantai, dan berbisik pelan")
  if (mood === 'defeated_sit') {
    ctx.translate(256, 782);
    // Seated Legs bent on the stone ground (flush at bottom!)
    ctx.fillStyle = cfg.pantsColor;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 8.5;
    roundRect(ctx, -98, -96, 130, 52, 22, true, true);
    roundRect(ctx, -22, -88, 128, 52, 22, true, true);
    // Grounded Boots flush at y=768!
    drawBoot(ctx, -96, -34);
    drawBoot(ctx, 98, -34);

    // Hunched Torso
    ctx.save();
    ctx.translate(0, -104 + breath * 0.6);
    ctx.fillStyle = cfg.coatColor;
    roundRect(ctx, -84, -172, 168, 178, 42, true, true);
    ctx.fillStyle = 'rgba(120, 60, 10, 0.24)';
    roundRect(ctx, -78, -166, 52, 166, 26, true, false);
    // Scarf
    ctx.fillStyle = cfg.scarfColor;
    roundRect(ctx, -60, -178, 120, 34, 16, true, true);

    // Arms resting on knees
    ctx.fillStyle = cfg.coatColor;
    roundRect(ctx, -96, -138, 40, 118, 18, true, true);
    roundRect(ctx, 56, -138, 40, 118, 18, true, true);
    ctx.fillStyle = cfg.skinColor;
    ctx.beginPath(); ctx.arc(-74, -16, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(74, -16, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Lowered Head (sad & quiet)
    drawElderHead(ctx, 0, -242, 0.12, mood, blink, talkWave, cfg, outline);
    ctx.restore();

    // Unlit brass lantern resting on the floor beside him
    drawHandLantern(ctx, 146, -54, false, t);
    ctx.restore();
    return;
  }

  // Standing Root at y=784 -> boot soles land flush at 767.75px (0px gap!)
  ctx.translate(256, 784);

  // Legs
  ctx.fillStyle = cfg.pantsColor;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 8.5;
  roundRect(ctx, -60, -210, 46, 175, 18, true, true);
  roundRect(ctx, 14, -210, 46, 175, 18, true, true);

  drawBoot(ctx, -40, -34);
  drawBoot(ctx, 40, -34);

  // Upper Body
  ctx.save();
  const hunch = mood === 'aging_walk' || mood === 'storm_struggle' ? 12 : 0;
  ctx.translate(0, -198 + breath + hunch);

  // Left Arm (holding warm brass lantern!)
  ctx.save();
  ctx.translate(-78, -155);
  const leftRot = mood === 'storm_struggle' ? 0.35 + Math.sin(t * 9) * 0.12 : 0.18 + Math.sin(t * 2.0) * 0.04;
  ctx.rotate(leftRot);
  ctx.fillStyle = cfg.coatColor;
  roundRect(ctx, -24, -10, 42, 134, 20, true, true);
  ctx.fillStyle = cfg.skinColor;
  ctx.beginPath(); ctx.arc(-3, 128, 19, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  if (!cfg.noLantern) drawHandLantern(ctx, -3, 168, cfg.lanternLit !== false, t);
  ctx.restore();

  // Right Arm (drawn in front of the torso for reaching/holding poses)
  const drawRightArm = () => {
  ctx.save();
  ctx.translate(78, -155);
  const poseRot = { give_photo: -1.12 + Math.sin(t * 2.0) * 0.03, receive_wallet: 0.62, wipe_tear: 2.55 + Math.sin(t * 3) * 0.06 }[cfg.pose];
  const rightRot = poseRot !== undefined ? poseRot :
    mood === 'wonder_tears'
      ? -0.62 + Math.sin(t * 2.5) * 0.06
      : mood === 'storm_struggle'
        ? -0.95 + Math.sin(t * 10) * 0.16
        : mood === 'talking'
          ? -0.55 + Math.sin(t * 4.5) * 0.18
          : -0.15 - Math.sin(t * 2.0) * 0.04;
  ctx.rotate(rightRot);
  ctx.fillStyle = cfg.coatColor;
  roundRect(ctx, -18, -10, 42, 134, 20, true, true);
  ctx.fillStyle = 'rgba(255, 248, 210, 0.38)';
  roundRect(ctx, 10, -4, 10, 112, 5, true, false);
  ctx.fillStyle = cfg.skinColor;
  ctx.beginPath(); ctx.arc(3, 128, 19, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  const handItem = cfg.pose === 'give_photo' ? 'photo' : cfg.pose === 'receive_wallet' ? 'wallet_closed' : null;
  if (handItem) {
    ctx.save();
    ctx.translate(3, 150);
    ctx.rotate(-rightRot);
    drawHeldItem(ctx, handItem, handItem === 'photo' ? -18 : 0, -10, handItem === 'photo' ? 0.85 : 1.0, 0);
    ctx.restore();
  }
  ctx.restore();

  };
  const armInFront = cfg.pose === 'receive_wallet' || cfg.pose === 'wipe_tear';
  if (!armInFront) drawRightArm();

  // Coastal Yellow Raincoat Torso
  ctx.fillStyle = cfg.coatColor;
  roundRect(ctx, -84, -186, 168, 210, 38, true, true);
  // Cel-shade shadow & highlight
  ctx.fillStyle = 'rgba(130, 72, 12, 0.24)';
  roundRect(ctx, -78, -180, 50, 198, 24, true, false);
  ctx.fillStyle = 'rgba(255, 250, 215, 0.38)';
  roundRect(ctx, 44, -176, 28, 188, 14, true, false);
  // Raincoat buttons & center seam
  ctx.strokeStyle = outline;
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(0, -166); ctx.lineTo(0, 20); ctx.stroke();
  for (let by = -126; by <= -16; by += 36) {
    ctx.fillStyle = '#334155';
    ctx.beginPath(); ctx.arc(14, by, 6.5, 0, Math.PI * 2); ctx.fill();
  }

  // Flowing Crimson Scarf
  ctx.fillStyle = cfg.scarfColor;
  roundRect(ctx, -60, -196, 120, 34, 16, true, true);
  ctx.beginPath();
  ctx.moveTo(28, -172);
  ctx.quadraticCurveTo(52 + wind, -124, 38 + wind * 1.5, -72);
  ctx.lineTo(12 + wind * 1.2, -78);
  ctx.quadraticCurveTo(22 + wind * 0.6, -124, 8, -172);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Head
  const headTilt =
    mood === 'wonder_tears'
      ? -0.09 + Math.sin(t * 1.4) * 0.02
      : Math.sin(t * 1.6) * 0.035;
  drawElderHead(ctx, 0, -284, headTilt, mood, blink, talkWave, cfg, outline);
  if (armInFront) drawRightArm();

  ctx.restore();
  ctx.restore();
}

function drawElderHead(ctx, x, y, tilt, mood, blink, talkWave, cfg, outline) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);

  // Back White Hair
  ctx.fillStyle = cfg.hairColor;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 8.5;
  ctx.beginPath(); ctx.ellipse(0, -4, 92, 88, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // Ears
  ctx.fillStyle = cfg.skinColor;
  ctx.beginPath(); ctx.arc(-80, 6, 17, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(80, 6, 17, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // Face
  ctx.fillStyle = cfg.skinColor;
  ctx.beginPath(); ctx.ellipse(0, 4, 80, 82, 0, 0, Math.PI * 2); ctx.fill();
  ctx.stroke();

  // Kind White Beard & Mustache
  ctx.fillStyle = cfg.hairColor;
  ctx.beginPath();
  ctx.moveTo(-72, 22);
  ctx.quadraticCurveTo(-68, 96, 0, 102);
  ctx.quadraticCurveTo(68, 96, 72, 22);
  ctx.quadraticCurveTo(36, 48, 0, 44);
  ctx.quadraticCurveTo(-36, 48, -72, 22);
  ctx.closePath();
  ctx.fill(); ctx.stroke();

  // Warm Cheek Blush
  ctx.fillStyle = 'rgba(235, 110, 100, 0.28)';
  ctx.beginPath(); ctx.ellipse(-42, 18, 15, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(42, 18, 15, 8, 0, 0, Math.PI * 2); ctx.fill();

  // Eyes (kind, sad, or shimmering with wonder!)
  if (mood === 'calm_smile') {
    ctx.strokeStyle = outline;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(-30, 0, 14, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(30, 0, 14, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  } else if (mood === 'defeated_sit') {
    ctx.strokeStyle = outline;
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.arc(-30, -4, 13, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(30, -4, 13, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  } else {
    const eh = Math.max(2.5, (mood === 'wonder_tears' ? 19 : 16) * blink);
    [-30, 30].forEach((ex) => {
      ctx.fillStyle = outline;
      ctx.beginPath(); ctx.ellipse(ex, -2, 12, eh, 0, 0, Math.PI * 2); ctx.fill();
      if (eh > 5) {
        ctx.fillStyle = mood === 'wonder_tears' ? '#fde047' : '#ffffff';
        ctx.beginPath(); ctx.arc(ex + 4, -6, mood === 'wonder_tears' ? 5.2 : 4.0, 0, Math.PI * 2); ctx.fill();
        if (mood === 'wonder_tears') {
          ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.arc(ex - 3, 3, 2.5, 0, Math.PI * 2); ctx.fill();
        }
      }
    });
  }

  // Thick White Eyebrows
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 10;
  const browY = mood === 'wonder_tears' ? -30 : mood === 'defeated_sit' ? -20 : -24;
  ctx.beginPath();
  ctx.moveTo(-48, browY + (mood === 'defeated_sit' ? 6 : 2));
  ctx.quadraticCurveTo(-30, browY - 6, -14, browY + 1);
  ctx.moveTo(14, browY + 1);
  ctx.quadraticCurveTo(30, browY - 6, 48, browY + (mood === 'defeated_sit' ? 6 : 2));
  ctx.stroke();

  // Mouth (inside beard)
  ctx.strokeStyle = outline;
  ctx.lineWidth = 5.5;
  if (mood === 'talking' || talkWave > 0.15) {
    const openH = 4 + talkWave * 14;
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath(); ctx.ellipse(0, 52, 14, openH, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (mood === 'defeated_sit' || mood === 'storm_struggle') {
    ctx.beginPath(); ctx.arc(0, 60, 12, Math.PI * 1.2, Math.PI * 1.8); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.arc(0, 48, 14, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  }

  // Mariner Wool Cap (Navy Beanie)
  ctx.fillStyle = '#1e3a5f';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 8.5;
  ctx.beginPath();
  ctx.arc(0, -34, 82, Math.PI * 1.02, Math.PI * 1.98);
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  roundRect(ctx, -84, -46, 168, 24, 12, true, true);

  ctx.restore();
}

function drawBoot(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#1e293b';
  ctx.strokeStyle = '#131726';
  ctx.lineWidth = 7.5;
  roundRect(ctx, -30, -10, 60, 24, 10, true, true);
  ctx.fillStyle = '#475569';
  roundRect(ctx, -26, -28, 52, 22, 8, true, true);
  ctx.restore();
}

function drawHandLantern(ctx, x, y, lit, t) {
  ctx.save();
  ctx.translate(x, y);
  const pulse = 0.85 + Math.sin(t * 6.0) * 0.15;
  if (lit) {
    const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, 56);
    grad.addColorStop(0, `rgba(255, 225, 110, ${0.75 * pulse})`);
    grad.addColorStop(1, 'rgba(255, 180, 40, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(0, 0, 56, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = '#131726';
  ctx.lineWidth = 6;
  ctx.fillStyle = '#475569';
  roundRect(ctx, -20, -30, 40, 12, 4, true, true);
  roundRect(ctx, -22, 22, 44, 12, 4, true, true);
  ctx.fillStyle = lit ? '#fde047' : '#334155';
  roundRect(ctx, -16, -18, 32, 40, 6, true, true);
  ctx.restore();
}

// Back view for Over-The-Shoulder shots (LESSON #022)
function drawElderBack(ctx, t, cfg, outline, breath, wind) {
  ctx.translate(256, 784);
  ctx.strokeStyle = outline;
  ctx.lineWidth = 8.5;
  ctx.fillStyle = cfg.pantsColor;
  roundRect(ctx, -60, -210, 46, 175, 18, true, true);
  roundRect(ctx, 14, -210, 46, 175, 18, true, true);
  drawBoot(ctx, -40, -34);
  drawBoot(ctx, 40, -34);
  ctx.save();
  ctx.translate(0, -198 + breath);
  [-1, 1].forEach((side) => {
    ctx.save();
    ctx.translate(78 * side, -155);
    ctx.rotate(0.16 * side + Math.sin(t * 2) * 0.03);
    ctx.fillStyle = cfg.coatColor;
    roundRect(ctx, -21, -10, 42, 134, 20, true, true);
    ctx.fillStyle = cfg.skinColor;
    ctx.beginPath(); ctx.arc(0, 128, 19, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
  });
  ctx.fillStyle = cfg.coatColor;
  roundRect(ctx, -84, -186, 168, 210, 38, true, true);
  ctx.fillStyle = 'rgba(130, 72, 12, 0.24)';
  roundRect(ctx, -78, -180, 50, 198, 24, true, false);
  ctx.fillStyle = cfg.scarfColor;
  roundRect(ctx, -60, -196, 120, 34, 16, true, true);
  ctx.beginPath();
  ctx.moveTo(-20, -172);
  ctx.quadraticCurveTo(-30 + wind, -120, -22 + wind * 1.4, -80);
  ctx.lineTo(0 + wind * 1.2, -84);
  ctx.quadraticCurveTo(-4 + wind * 0.6, -124, 4, -172);
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.translate(0, -284);
  ctx.fillStyle = cfg.skinColor;
  ctx.beginPath(); ctx.arc(-80, 6, 17, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(80, 6, 17, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = cfg.hairColor;
  ctx.beginPath(); ctx.ellipse(0, -2, 90, 90, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // navy mariner beanie (matches the front view)
  ctx.fillStyle = '#1e3a5f';
  ctx.beginPath(); ctx.ellipse(0, -38, 92, 62, 0, Math.PI, 0); ctx.fill(); ctx.stroke();
  roundRect(ctx, -94, -46, 188, 30, 14, true, true);
  ctx.restore();
}
