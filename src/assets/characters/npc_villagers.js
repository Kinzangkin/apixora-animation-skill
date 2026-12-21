// Reusable High-Detail 2D Illustrated Villager / Townsperson NPC Rig (512x768 per character)
// LESSON #004 & #020 ENFORCED: Full hero-grade proportions, layered outfits, expressive faces,
// natural breathing/head/hand gestures, and 0px grounded shoes (never stiff or blocky!).

import { roundRect } from '../../engine/math.js';

export const VILLAGER_PRESETS = [
  {
    id: 'fisherman_vest',
    shirt: '#e2e8f0',
    vest: '#1d4ed8',
    scarf: '#f59e0b',
    pants: '#1e293b',
    hair: '#2a1f18',
    skin: '#f0bfa0',
    hairStyle: 'messy',
    hat: 'cap',
    mood: 'laugh_point',
  },
  {
    id: 'villager_woman_shawl',
    shirt: '#fef3c7',
    vest: '#be185d',
    scarf: '#fda4af',
    pants: '#334155',
    hair: '#3b2218',
    skin: '#f7ccb0',
    hairStyle: 'bun',
    hat: 'none',
    mood: 'laugh_chat',
  },
  {
    id: 'harbor_merchant',
    shirt: '#d1fae5',
    vest: '#047857',
    scarf: '#fbbf24',
    pants: '#1f2937',
    hair: '#1f2430',
    skin: '#e6b08a',
    hairStyle: 'parted',
    hat: 'none',
    mood: 'laugh_chat',
  },
];

export function drawProperNpc(ctx, t, presetIndex = 0, overrides = {}) {
  const cfg = { ...VILLAGER_PRESETS[presetIndex % VILLAGER_PRESETS.length], ...overrides };
  ctx.clearRect(0, 0, 512, 768);
  ctx.save();

  const out = '#141726';
  const phase = presetIndex * 1.7;
  const breath = Math.sin(t * 2.4 + phase) * 3.5;
  const laughBob = cfg.mood.startsWith('laugh') ? Math.abs(Math.sin(t * 7.5 + phase)) * 5.0 : 0;
  const blink = (t + phase) % 4.3 > 4.14 ? 0.12 : 1.0;

  // Grounded root at y=784 -> shoe soles flush at y=768 (0px gap!)
  ctx.translate(256, 784);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Legs & Trousers (stationary planted on stone!)
  ctx.fillStyle = cfg.pants;
  ctx.strokeStyle = out;
  ctx.lineWidth = 8;
  roundRect(ctx, -58, -218, 44, 184, 18, true, true);
  roundRect(ctx, 14, -218, 44, 184, 18, true, true);
  // Subtle trousers highlight
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  roundRect(ctx, 42, -206, 9, 155, 4, true, false);

  // Grounded Leather Shoes
  drawShoe(ctx, -40, -34);
  drawShoe(ctx, 40, -34);

  // Upper Body
  ctx.save();
  ctx.translate(0, -206 + breath - laughBob * 0.5);

  // Back Hair (for bun/longer hair)
  ctx.fillStyle = cfg.hair;
  if (cfg.hairStyle === 'bun') {
    ctx.beginPath(); ctx.arc(0, -338, 34, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  ctx.beginPath(); ctx.ellipse(0, -276, 86, 86, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // Left Arm (pointing toward lighthouse if laugh_point, else expressive chat!)
  ctx.save();
  ctx.translate(-74, -152);
  const lRot =
    cfg.mood === 'laugh_point'
      ? 1.15 + Math.sin(t * 4.2 + phase) * 0.14
      : 0.24 + Math.sin(t * 2.8 + phase) * 0.10;
  ctx.rotate(lRot);
  ctx.fillStyle = cfg.shirt;
  roundRect(ctx, -22, -10, 38, 130, 18, true, true);
  ctx.fillStyle = cfg.skin;
  ctx.beginPath(); ctx.arc(-3, 124, 17, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();

  // Right Arm
  ctx.save();
  ctx.translate(74, -152);
  const rRot =
    cfg.mood === 'laugh_chat'
      ? -0.68 + Math.sin(t * 5.0 + phase) * 0.22
      : -0.26 - Math.sin(t * 3.0 + phase) * 0.10;
  ctx.rotate(rRot);
  ctx.fillStyle = cfg.shirt;
  roundRect(ctx, -16, -10, 38, 130, 18, true, true);
  ctx.fillStyle = cfg.skin;
  ctx.beginPath(); ctx.arc(3, 124, 17, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();

  // Layered Shirt + Vest Torso (cel-shaded!)
  ctx.fillStyle = cfg.shirt;
  roundRect(ctx, -74, -178, 148, 190, 32, true, true);
  // Vest panels
  ctx.fillStyle = cfg.vest;
  roundRect(ctx, -74, -178, 56, 186, 24, true, true);
  roundRect(ctx, 18, -178, 56, 186, 24, true, true);
  // Cel-shade shadow & rim highlight
  ctx.fillStyle = 'rgba(15,23,42,0.22)';
  roundRect(ctx, -70, -172, 34, 174, 16, true, false);
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  roundRect(ctx, 46, -170, 20, 168, 10, true, false);
  // Collar / Scarf
  ctx.fillStyle = cfg.scarf;
  roundRect(ctx, -50, -186, 100, 28, 14, true, true);

  // Expressive Head
  ctx.save();
  ctx.translate(0, -276);
  const headTilt = Math.sin(t * 3.6 + phase) * (cfg.mood.startsWith('laugh') ? 0.09 : 0.04);
  ctx.rotate(headTilt);

  // Neck & Ears
  ctx.fillStyle = '#dfa987';
  roundRect(ctx, -16, 56, 32, 36, 10, true, true);
  ctx.fillStyle = cfg.skin;
  ctx.beginPath(); ctx.arc(-76, 4, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(76, 4, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // Face with cel-shaded cheek lighting
  ctx.fillStyle = cfg.skin;
  ctx.beginPath(); ctx.ellipse(0, 2, 76, 78, 0, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(180,95,85,0.16)';
  ctx.beginPath(); ctx.ellipse(-48, 16, 46, 74, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,248,230,0.40)';
  ctx.beginPath(); ctx.ellipse(48, -16, 32, 46, -0.2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = out; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.ellipse(0, 2, 76, 78, 0, 0, Math.PI * 2); ctx.stroke();

  // Blush
  ctx.fillStyle = 'rgba(244, 114, 130, 0.32)';
  ctx.beginPath(); ctx.ellipse(-40, 22, 14, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(40, 22, 14, 8, 0, 0, Math.PI * 2); ctx.fill();

  // Eyes (laughing arcs or bright detailed eyes)
  if (cfg.mood.startsWith('laugh')) {
    ctx.strokeStyle = out; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(-28, 0, 14, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
    ctx.beginPath(); ctx.arc(28, 0, 14, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
  } else {
    const eh = Math.max(2.5, 18 * blink);
    [-28, 28].forEach((ex) => {
      ctx.fillStyle = out;
      ctx.beginPath(); ctx.ellipse(ex, 0, 12, eh, 0, 0, Math.PI * 2); ctx.fill();
      if (eh > 5) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(ex + 4, -5, 4.5, 0, Math.PI * 2); ctx.fill();
      }
    });
  }

  // Eyebrows
  ctx.strokeStyle = cfg.hair; ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-46, -22); ctx.quadraticCurveTo(-28, -32, -14, -22);
  ctx.moveTo(14, -22); ctx.quadraticCurveTo(28, -32, 46, -22);
  ctx.stroke();

  // Mouth (open laugh or warm smile)
  ctx.strokeStyle = out; ctx.lineWidth = 6;
  if (cfg.mood.startsWith('laugh')) {
    ctx.fillStyle = '#9f1239';
    ctx.beginPath(); ctx.arc(0, 32, 20, 0.08 * Math.PI, 0.92 * Math.PI); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    roundRect(ctx, -14, 34, 28, 7, 3, true, false);
  } else {
    ctx.beginPath(); ctx.arc(0, 30, 14, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  }

  // Front Hair Bangs + Highlight
  ctx.fillStyle = cfg.hair; ctx.strokeStyle = out; ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(-80, -10);
  ctx.quadraticCurveTo(-78, -88, 0, -92);
  ctx.quadraticCurveTo(80, -88, 80, -10);
  ctx.quadraticCurveTo(46, -42, 18, -22);
  ctx.quadraticCurveTo(-10, -52, -38, -20);
  ctx.quadraticCurveTo(-60, -40, -80, -10);
  ctx.closePath();
  ctx.fill(); ctx.stroke();

  if (cfg.hat === 'cap') {
    ctx.fillStyle = '#334155';
    ctx.beginPath(); ctx.arc(0, -34, 78, Math.PI * 1.04, Math.PI * 1.96); ctx.closePath(); ctx.fill(); ctx.stroke();
    roundRect(ctx, -84, -46, 174, 20, 10, true, true);
  }

  ctx.restore();
  ctx.restore();
  ctx.restore();
}

function drawShoe(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#3f2e22';
  ctx.strokeStyle = '#141726';
  ctx.lineWidth = 7.5;
  roundRect(ctx, -28, -10, 56, 24, 10, true, true);
  ctx.fillStyle = '#6b4f3a';
  roundRect(ctx, -24, -26, 48, 20, 8, true, true);
  ctx.restore();
}
