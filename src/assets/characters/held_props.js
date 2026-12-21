// Reusable hand-held story props drawn INSIDE 2D character rigs (same cel-shaded navy-outline style),
// so actions like "picks up the wallet", "reads the note", "shows an old photo" are real on-screen acting
// (LESSON #008) instead of stickers floating over the frame.

import { roundRect } from '../../engine/math.js';

const OUT = '#141624';

export function drawHeldWallet(ctx, x, y, s = 1, rot = 0, withCash = true) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(s, s);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = OUT;
  if (withCash) {
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.rotate(-0.25 + i * 0.22);
      ctx.fillStyle = i % 2 ? '#f87171' : '#fb7185';
      ctx.lineWidth = 4;
      roundRect(ctx, -30, -58, 60, 40, 5, true, true);
      ctx.restore();
    }
  }
  ctx.fillStyle = '#7c4a2d';
  ctx.lineWidth = 6;
  roundRect(ctx, -44, -30, 88, 58, 10, true, true);
  ctx.fillStyle = '#5b3420';
  roundRect(ctx, -44, -30, 88, 22, 10, true, true);
  ctx.strokeStyle = '#d6a77a';
  ctx.setLineDash([7, 6]);
  ctx.lineWidth = 3;
  roundRect(ctx, -36, -22, 72, 42, 6, false, true);
  ctx.setLineDash([]);
  // folded note peeking out
  ctx.fillStyle = '#fef3c7';
  ctx.strokeStyle = OUT;
  ctx.lineWidth = 3.5;
  roundRect(ctx, 14, -40, 22, 16, 3, true, true);
  ctx.restore();
}

export function drawHeldNote(ctx, x, y, s = 1, rot = 0, open = true) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(s, s);
  ctx.fillStyle = '#fef9e7';
  ctx.strokeStyle = OUT;
  ctx.lineWidth = 6;
  const w = open ? 130 : 70;
  const h = open ? 150 : 50;
  roundRect(ctx, -w / 2, -h / 2, w, h, 6, true, true);
  ctx.strokeStyle = 'rgba(30,41,59,0.55)';
  ctx.lineWidth = 4;
  if (open) {
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(-w / 2 + 16, -h / 2 + 24 + i * 20);
      ctx.lineTo(w / 2 - 16 - (i % 3) * 14, -h / 2 + 24 + i * 20);
      ctx.stroke();
    }
  } else {
    ctx.beginPath();
    ctx.moveTo(-w / 2, 0);
    ctx.lineTo(w / 2, 0);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawHeldPhoto(ctx, x, y, s = 1, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(s, s);
  ctx.fillStyle = '#f5f0e1';
  ctx.strokeStyle = OUT;
  ctx.lineWidth = 6;
  roundRect(ctx, -52, -64, 104, 128, 4, true, true);
  ctx.fillStyle = '#a57c55';
  ctx.fillRect(-42, -54, 84, 90);
  ctx.fillStyle = '#4a3020';
  ctx.beginPath();
  ctx.ellipse(0, 36, 34, 22, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#d9b48a';
  ctx.beginPath();
  ctx.ellipse(0, -14, 18, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2b1a10';
  ctx.beginPath();
  ctx.ellipse(0, -30, 19, 10, 0, Math.PI, 0);
  ctx.fill();
  ctx.restore();
}

export function drawHeldParcel(ctx, x, y, s = 1, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(s, s);
  ctx.fillStyle = '#c08a52';
  ctx.strokeStyle = OUT;
  ctx.lineWidth = 6;
  roundRect(ctx, -58, -48, 116, 88, 6, true, true);
  ctx.fillStyle = '#e8d3a8';
  ctx.fillRect(-10, -46, 20, 84);
  ctx.fillStyle = '#ffffff';
  roundRect(ctx, 18, -2, 32, 22, 3, true, true);
  ctx.restore();
}

export function drawHeldItem(ctx, item, x, y, s, rot) {
  if (item === 'parcel') return drawHeldParcel(ctx, x, y, s, rot);
  if (item === 'wallet') drawHeldWallet(ctx, x, y, s, rot, true);
  else if (item === 'wallet_closed') drawHeldWallet(ctx, x, y, s, rot, false);
  else if (item === 'note') drawHeldNote(ctx, x, y, s, rot, true);
  else if (item === 'note_folded') drawHeldNote(ctx, x, y, s, rot, false);
  else if (item === 'photo') drawHeldPhoto(ctx, x, y, s, rot);
}
