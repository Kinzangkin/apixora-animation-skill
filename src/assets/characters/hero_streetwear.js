// Reusable 2D Illustrated Hero Character Rig (512x768)
// LESSON #4 ENFORCED: Sneaker soles touch y=768 (0px empty bottom gap) so feet never float!

import { roundRect } from '../../engine/math.js';

export const DEFAULT_HERO_PROPS = {
  jacketColor: '#ff5733',
  scarfColor: '#ffca28',
  pantsColor: '#1e2942',
  hairColor: '#1f2542',
  skinColor: '#ffd6ba',
  shoeAccent: '#0ea5e9',
  eyeColor: '#38bdf8',
};

export function drawHeroStreetwear(ctx, t, mood = 'talking', props = {}, talkAmplitude = null) {
  const cfg = { ...DEFAULT_HERO_PROPS, ...props };
  ctx.clearRect(0, 0, 512, 768);
  ctx.save();

  const breath = Math.sin(t * 2.8) * 4.5;
  const sway = Math.sin(t * 1.4) * 3.0;
  const talkWave =
    talkAmplitude !== null
      ? Math.max(0, Math.min(1, talkAmplitude))
      : mood === 'talking'
        ? Math.abs(Math.sin(t * 11.5) * Math.cos(t * 4.3))
        : 0;
  const blinkCycle = t % 3.8;
  const blink = blinkCycle > 3.62 && blinkCycle < 3.76 ? 0.1 : 1.0;

  // Grounded root at y=784 -> sneaker bottom lands flush at 767.75px (0px gap!)
  ctx.translate(256 + sway * 0.4, 784);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const outline = '#141624';

  // Legs
  ctx.fillStyle = cfg.pantsColor;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 8.5;
  roundRect(ctx, -64, -220, 48, 185, 18, true, true);
  roundRect(ctx, 16, -220, 48, 185, 18, true, true);
  ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
  roundRect(ctx, 48, -210, 10, 165, 5, true, false);

  drawSneaker(ctx, -46, -34, cfg.shoeAccent);
  drawSneaker(ctx, 46, -34, cfg.shoeAccent);

  // Upper Body
  ctx.save();
  ctx.translate(0, -210 + breath);

  // Back Hair
  ctx.fillStyle = cfg.hairColor;
  ctx.beginPath();
  ctx.ellipse(0, -280, 96, 98, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Left Arm
  ctx.save();
  ctx.translate(-74, -160);
  const leftArmRot = mood === 'happy' ? -0.45 + Math.sin(t * 6) * 0.15 : 0.15 + Math.sin(t * 2.2) * 0.05;
  ctx.rotate(leftArmRot);
  ctx.fillStyle = cfg.jacketColor;
  roundRect(ctx, -26, -12, 42, 138, 20, true, true);
  ctx.fillStyle = cfg.skinColor;
  ctx.beginPath(); ctx.arc(-5, 132, 20, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();

  // Right Arm
  ctx.save();
  ctx.translate(74, -160);
  const rightArmRot =
    mood === 'talking'
      ? -0.75 + Math.sin(t * 5.2) * 0.24
      : mood === 'surprised'
        ? -1.15
        : -0.18 - Math.sin(t * 2.2) * 0.05;
  ctx.rotate(rightArmRot);
  ctx.fillStyle = cfg.jacketColor;
  roundRect(ctx, -16, -12, 42, 138, 20, true, true);
  ctx.fillStyle = 'rgba(255,235,195,0.40)';
  roundRect(ctx, 12, -4, 10, 118, 5, true, false);
  ctx.fillStyle = cfg.skinColor;
  ctx.beginPath(); ctx.arc(5, 132, 20, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();

  // Jacket Torso
  ctx.fillStyle = cfg.jacketColor;
  roundRect(ctx, -78, -182, 156, 194, 34, true, true);
  ctx.fillStyle = 'rgba(130, 18, 35, 0.28)';
  roundRect(ctx, -74, -176, 46, 182, 24, true, false);
  ctx.fillStyle = 'rgba(255, 240, 195, 0.36)';
  roundRect(ctx, 42, -172, 26, 174, 14, true, false);

  // Inner White Tee
  ctx.fillStyle = '#ffffff';
  roundRect(ctx, -28, -178, 56, 186, 10, true, false);
  ctx.strokeStyle = outline;
  ctx.lineWidth = 6.5;
  ctx.beginPath();
  ctx.moveTo(-28, -178); ctx.lineTo(-28, 8);
  ctx.moveTo(28, -178); ctx.lineTo(28, 8);
  ctx.stroke();

  // Scarf
  const scarfSway = Math.sin(t * 3.1) * 8;
  ctx.fillStyle = cfg.scarfColor;
  roundRect(ctx, -56, -192, 112, 34, 16, true, true);
  ctx.beginPath();
  ctx.moveTo(26, -168);
  ctx.quadraticCurveTo(44 + scarfSway, -120, 32 + scarfSway * 1.4, -76);
  ctx.lineTo(8 + scarfSway * 1.2, -82);
  ctx.quadraticCurveTo(18 + scarfSway * 0.6, -122, 6, -168);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Head
  ctx.save();
  ctx.translate(0, -285);
  const headTilt = Math.sin(t * 1.9) * 0.045 + (mood === 'talking' ? Math.sin(t * 6.5) * 0.025 : 0);
  ctx.rotate(headTilt);

  ctx.fillStyle = '#f2be9c';
  roundRect(ctx, -18, 62, 36, 42, 12, true, true);
  ctx.fillStyle = cfg.skinColor;
  ctx.beginPath(); ctx.arc(-84, 6, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(84, 6, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  ctx.fillStyle = cfg.skinColor;
  ctx.beginPath(); ctx.ellipse(0, 2, 84, 86, 0, 0, Math.PI * 2); ctx.fill();

  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(190, 95, 90, 0.16)';
  ctx.beginPath(); ctx.ellipse(-52, 18, 52, 82, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255, 250, 232, 0.46)';
  ctx.beginPath(); ctx.ellipse(54, -18, 36, 52, -0.2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  ctx.strokeStyle = outline;
  ctx.lineWidth = 8.5;
  ctx.beginPath(); ctx.ellipse(0, 2, 84, 86, 0, 0, Math.PI * 2); ctx.stroke();

  ctx.fillStyle = 'rgba(255, 95, 115, 0.36)';
  ctx.beginPath(); ctx.ellipse(-44, 24, 16, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(44, 24, 16, 9, 0, 0, Math.PI * 2); ctx.fill();

  const eyeH = mood === 'surprised' ? 25 : 21 * blink;
  drawEye(ctx, -34, 0, 15, eyeH, mood, cfg.eyeColor);
  drawEye(ctx, 34, 0, 15, eyeH, mood, cfg.eyeColor);

  ctx.strokeStyle = '#181c30';
  ctx.lineWidth = 7;
  const browY = mood === 'surprised' ? -36 : mood === 'happy' ? -31 : -27;
  ctx.beginPath();
  ctx.moveTo(-52, browY + 3); ctx.quadraticCurveTo(-34, browY - 6, -18, browY + 1);
  ctx.moveTo(18, browY + 1); ctx.quadraticCurveTo(34, browY - 6, 52, browY + 3);
  ctx.stroke();

  ctx.strokeStyle = outline;
  ctx.lineWidth = 6.5;
  if (mood === 'talking') {
    const openH = 6 + talkWave * 22;
    ctx.fillStyle = '#a82038';
    ctx.beginPath(); ctx.ellipse(0, 42, 18 + talkWave * 5, openH, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (openH > 12) {
      ctx.fillStyle = '#ff7b98';
      ctx.beginPath(); ctx.ellipse(0, 42 + openH * 0.45, 11, openH * 0.35, 0, 0, Math.PI * 2); ctx.fill();
    }
  } else if (mood === 'happy') {
    ctx.fillStyle = '#a82038';
    ctx.beginPath(); ctx.arc(0, 34, 22, 0.1 * Math.PI, 0.9 * Math.PI); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (mood === 'surprised') {
    ctx.fillStyle = '#a82038';
    ctx.beginPath(); ctx.ellipse(0, 44, 13, 17, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.arc(0, 34, 16, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke();
  }

  const hairSway = Math.sin(t * 2.5) * 4;
  ctx.fillStyle = cfg.hairColor;
  ctx.strokeStyle = outline;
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
  ctx.restore();
}

function drawEye(ctx, x, y, rx, ry, mood, eyeColor) {
  if (mood === 'happy') {
    ctx.strokeStyle = '#141624';
    ctx.lineWidth = 7.5;
    ctx.beginPath(); ctx.arc(x, y + 6, 15, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    return;
  }
  ctx.fillStyle = '#141624';
  ctx.beginPath(); ctx.ellipse(x, y, rx, Math.max(2.5, ry), 0, 0, Math.PI * 2); ctx.fill();
  if (ry > 6) {
    ctx.fillStyle = eyeColor;
    ctx.beginPath(); ctx.ellipse(x, y + 3, rx * 0.6, ry * 0.58, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(x + 5, y - 5, 5.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x - 4, y + 5, 2.5, 0, Math.PI * 2); ctx.fill();
  }
}

function drawSneaker(ctx, x, y, accent) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#141624';
  ctx.lineWidth = 7.5;
  roundRect(ctx, -32, -10, 64, 24, 11, true, true);
  ctx.fillStyle = accent;
  roundRect(ctx, -28, -28, 56, 22, 10, true, true);
  ctx.restore();
}
