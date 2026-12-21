// Reusable Short-Video RETENTION Overlays (TikTok / IG Reels / YouTube Shorts)
// Drawn on the 2D UI canvas AFTER captions. Driven 100% from storyboard.json:
//
//   scene.overlay = {
//     hookText:  "AMBIL ATAU BALIKIN?",   // big punchy headline (top safe zone, 15–27% height)
//     hookColor: "#fde047",
//     tag:       "JAWABANNYA DI AKHIR",    // small re-hook chip (open loop / chapter marker)
//     insert:    "wallet_cash" | "note_folded" | "note_open" | "hospital_bill" |
//                "old_photo" | "old_photo_reveal" | "receipt_paid",   // ECU insert prop card
//     insertText: ["line 1", "line 2"],    // optional handwriting lines for note/receipt
//     flashIn:   true,                     // 0.14s white punch-cut flash on scene start
//     fadeIn:    0.4, fadeOut: 0.6,        // fade from/to black (seconds)
//     instant:   true                      // no pop-in animation (use on the very FIRST scene so frame 0 is already the hook)
//   }
//   storyboard.retention = { progressBar: true, accentColor: "#fde047" }
//
// Safe zones (see knowledge/STYLE_GUIDE.md): nothing in the top 9% (platform UI), nothing in the right 14%
// rail below 55% (like/comment buttons), captions stay at 77%.

const NAVY = '#0f172a';

function clamp01(x) {
  return Math.max(0, Math.min(1, x));
}

function easeOutBack(t, k = 1.9) {
  const x = clamp01(t);
  const c3 = k + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + k * Math.pow(x - 1, 2);
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function outlinedText(ctx, text, x, y, fill, stroke, lw) {
  ctx.lineJoin = 'round';
  ctx.lineWidth = lw;
  ctx.strokeStyle = stroke;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

function wrapLines(ctx, text, maxW) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(test).width > maxW && cur) {
      lines.push(cur);
      cur = w;
    } else cur = test;
  }
  if (cur) lines.push(cur);
  return lines;
}

// ---------- Hook headline ----------
function drawHookText(ctx, W, H, text, color, age, instant) {
  const pop = instant ? 1 : easeOutBack(age / 0.32);
  const wobble = Math.sin(age * 14) * Math.exp(-age * 5) * 0.06;
  const fontSize = Math.round(W * 0.088);
  ctx.save();
  ctx.font = `900 ${fontSize}px "Inter", "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const lines = wrapLines(ctx, text.toUpperCase(), W * 0.8);
  const cy = H * 0.19;
  ctx.translate(W * 0.47, cy);
  ctx.rotate(-0.035 + wobble);
  ctx.scale(pop, pop);
  lines.forEach((ln, i) => {
    const y = (i - (lines.length - 1) / 2) * fontSize * 1.08;
    outlinedText(ctx, ln, 0, y, i === lines.length - 1 ? color : '#ffffff', NAVY, Math.round(fontSize * 0.26));
  });
  ctx.restore();
}

// ---------- Re-hook tag chip ----------
function drawTag(ctx, W, H, text, accent, age, instant) {
  const slide = instant ? 1 : clamp01(age / 0.25);
  const blink = 0.75 + 0.25 * Math.sin(age * 7);
  const fs = Math.round(W * 0.038);
  ctx.save();
  ctx.font = `800 ${fs}px "Inter", "Segoe UI", system-ui, sans-serif`;
  ctx.textBaseline = 'middle';
  const label = text.toUpperCase();
  const tw = ctx.measureText(label).width;
  const padX = fs * 0.8;
  const w = tw + padX * 2 + fs * 0.9;
  const h = fs * 1.9;
  const x = W * 0.06 - (1 - slide) * (w + W * 0.1);
  const y = H * 0.1;
  ctx.globalAlpha = slide;
  ctx.fillStyle = 'rgba(10,14,28,0.78)';
  rr(ctx, x, y, w, h, h / 2);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = accent;
  ctx.stroke();
  ctx.fillStyle = `rgba(239,68,68,${blink})`;
  ctx.beginPath();
  ctx.arc(x + padX * 0.9, y + h / 2, fs * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillText(label, x + padX + fs * 0.7, y + h / 2 + 1);
  ctx.restore();
}

// ---------- Insert prop cards (ECU cutaways for Lesson #008: every key noun/action is visible) ----------
function drawBill(ctx, x, y, w, h, rot, tone = '#4ade80') {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = tone;
  rr(ctx, -w / 2, -h / 2, w, h, 10);
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = NAVY;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(15,23,42,0.35)';
  ctx.lineWidth = 3;
  rr(ctx, -w / 2 + 12, -h / 2 + 12, w - 24, h - 24, 6);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath();
  ctx.ellipse(0, 0, h * 0.28, h * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = NAVY;
  ctx.font = `900 ${Math.round(h * 0.22)}px "Inter", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('100.000', 0, 0);
  ctx.restore();
}

function drawWalletCash(ctx, s, t) {
  // fanned red 100k bills
  for (let i = 0; i < 5; i++) {
    const a = -0.42 + i * 0.2 + Math.sin(t * 2 + i) * 0.015;
    drawBill(ctx, -10 + i * 14, -150 - Math.cos(a) * 40, 360 * s, 170 * s, a, i % 2 ? '#f87171' : '#fb7185');
  }
  // leather wallet
  ctx.fillStyle = '#7c4a2d';
  rr(ctx, -230 * s, -70 * s, 460 * s, 280 * s, 34 * s);
  ctx.fill();
  ctx.lineWidth = 7;
  ctx.strokeStyle = NAVY;
  ctx.stroke();
  ctx.fillStyle = '#5b3420';
  rr(ctx, -230 * s, -70 * s, 460 * s, 110 * s, 34 * s);
  ctx.fill();
  ctx.stroke();
  ctx.setLineDash([14, 10]);
  ctx.strokeStyle = '#d6a77a';
  ctx.lineWidth = 4;
  rr(ctx, -206 * s, -46 * s, 412 * s, 232 * s, 24 * s);
  ctx.stroke();
  ctx.setLineDash([]);
  // folded note peeking out (the open loop)
  ctx.fillStyle = '#fef3c7';
  ctx.save();
  ctx.rotate(0.12);
  rr(ctx, 70 * s, -120 * s, 120 * s, 90 * s, 6);
  ctx.fill();
  ctx.strokeStyle = NAVY;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();
  // glint
  const g = (t * 0.7) % 1;
  ctx.fillStyle = `rgba(255,255,255,${0.35 * Math.sin(g * Math.PI)})`;
  ctx.beginPath();
  ctx.ellipse(-120 * s + g * 300 * s, 60 * s, 18 * s, 90 * s, 0.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawPaper(ctx, w, h, lines, opts = {}) {
  ctx.fillStyle = opts.paper || '#fef9e7';
  rr(ctx, -w / 2, -h / 2, w, h, 14);
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = NAVY;
  ctx.stroke();
  // ruled lines
  ctx.strokeStyle = 'rgba(59,130,246,0.25)';
  ctx.lineWidth = 2;
  const lh = Math.round((opts.fs || 34) * 1.3);
  for (let y = -h / 2 + 70; y < h / 2 - 20; y += lh) {
    ctx.beginPath();
    ctx.moveTo(-w / 2 + 24, y);
    ctx.lineTo(w / 2 - 24, y);
    ctx.stroke();
  }
  ctx.fillStyle = '#1e293b';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `italic 600 ${opts.fs || 34}px "Segoe Print", "Comic Sans MS", "Bradley Hand", cursive`;
  let y = -h / 2 + 62;
  (lines || []).forEach((ln) => {
    wrapLines(ctx, ln, w - 70).forEach((sub) => {
      ctx.fillText(sub, -w / 2 + 36, y);
      y += lh;
    });
  });
}

function drawHospitalBill(ctx, lines, stamp, age) {
  drawPaper(ctx, 520, 560, [], { paper: '#ffffff' });
  ctx.fillStyle = '#0ea5e9';
  rr(ctx, -260, -280, 520, 86, [14, 14, 0, 0]);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 34px "Inter", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('+ RUMAH SAKIT', 0, -226);
  ctx.fillStyle = NAVY;
  ctx.textAlign = 'left';
  ctx.font = '700 28px "Inter", system-ui, sans-serif';
  const rows = lines && lines.length ? lines : ['Tindakan: Operasi', 'Pasien: Ibu Sari'];
  rows.forEach((r, i) => ctx.fillText(r, -220, -140 + i * 44));
  ctx.font = '900 54px "Inter", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#dc2626';
  ctx.fillText('Rp 22.000.000', 0, 120);
  if (stamp) {
    const k = easeOutBack(clamp01((age - 0.35) / 0.3), 2.6);
    if (k > 0) {
      ctx.save();
      ctx.translate(40, 40);
      ctx.rotate(-0.28);
      ctx.scale(2.2 - 1.2 * k, 2.2 - 1.2 * k);
      ctx.globalAlpha = clamp01(k);
      ctx.strokeStyle = '#16a34a';
      ctx.lineWidth = 10;
      rr(ctx, -170, -62, 340, 124, 16);
      ctx.stroke();
      ctx.fillStyle = '#16a34a';
      ctx.font = '900 92px "Inter", system-ui, sans-serif';
      ctx.textBaseline = 'middle';
      ctx.fillText('LUNAS', 0, 6);
      ctx.restore();
    }
  }
}

function drawOldPhoto(ctx, reveal, t) {
  ctx.fillStyle = '#f5f0e1';
  rr(ctx, -250, -300, 500, 600, 10);
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = NAVY;
  ctx.stroke();
  // sepia print
  const grd = ctx.createLinearGradient(0, -260, 0, 160);
  grd.addColorStop(0, '#c8a27a');
  grd.addColorStop(1, '#7a5636');
  ctx.fillStyle = grd;
  ctx.fillRect(-220, -270, 440, 440);
  // young man portrait (sepia) — same jaw/eyes motif as hero_streetwear (father resemblance)
  ctx.fillStyle = '#4a3020';
  ctx.beginPath();
  ctx.ellipse(0, 150, 170, 110, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#d9b48a';
  ctx.beginPath();
  ctx.ellipse(0, -60, 92, 112, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#3b2515';
  ctx.stroke();
  ctx.fillStyle = '#2b1a10';
  ctx.beginPath();
  ctx.ellipse(0, -138, 98, 52, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#2b1a10';
  ctx.beginPath();
  ctx.ellipse(-34, -66, 10, 13, 0, 0, Math.PI * 2);
  ctx.ellipse(34, -66, 10, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, -10, 26, 0.2, Math.PI - 0.2);
  ctx.stroke();
  // scratches / film grain
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(-200 + i * 70, -260);
    ctx.lineTo(-170 + i * 64, 150);
    ctx.stroke();
  }
  if (!reveal) {
    // face hidden behind a thumb + "?" (open loop)
    ctx.fillStyle = 'rgba(30,20,12,0.92)';
    ctx.beginPath();
    ctx.ellipse(0, -60, 120, 140, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.font = '900 170px "Inter", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', 0, -50 + Math.sin(t * 5) * 6);
  }
  ctx.fillStyle = '#334155';
  ctx.font = 'italic 600 34px "Segoe Print", "Comic Sans MS", cursive';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(reveal ? 'Bima, 2006' : '2006', 0, 250);
}

// Full-frame INSERT SHOT (film cutaway): the prop fills the frame, held by two hands, over a darkened
// defocused backdrop. Used instead of stickers pasted over the character's face.
const HALF_W = { wallet_cash: 240, note_folded: 175, note_open: 325, hospital_bill: 265, receipt_paid: 265, old_photo: 255, old_photo_reveal: 255 };
function drawHand(ctx, x, y, side, skin, sleeve = '#f97316') {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(side, 1);
  ctx.strokeStyle = NAVY;
  ctx.lineWidth = 7;
  ctx.lineJoin = 'round';
  // forearm + sleeve coming in from the bottom corner of the frame
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.moveTo(-34, 10);
  ctx.lineTo(60, 300);
  ctx.lineTo(150, 270);
  ctx.lineTo(40, -6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = sleeve;
  ctx.beginPath();
  ctx.moveTo(10, 150);
  ctx.lineTo(70, 520);
  ctx.lineTo(260, 470);
  ctx.lineTo(118, 120);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // palm behind the edge, fingers wrapping over the front of the prop
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.ellipse(18, -10, 44, 58, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(-22, -52 + i * 30, 24, 13, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}
function drawCutaway(ctx, W, H, ov, age, t, instant, s) {
  const k = instant ? 1 : clamp01(age / 0.18);
  const bg = ctx.createRadialGradient(W / 2, H * 0.46, W * 0.15, W / 2, H * 0.46, H * 0.7);
  bg.addColorStop(0, `rgba(44,40,58,${0.97 * k})`);
  bg.addColorStop(1, `rgba(6,6,14,${k})`);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  const shake = ov.shake ? Math.sin(t * 31) * ov.shake * 6 : 0;
  const push = 1 + clamp01(age / 4) * 0.06; // slow push-in on the insert
  const sc = (ov.insertScale ?? 1.12) * s * push * (instant ? 1 : 0.92 + 0.08 * easeOutBack(age / 0.3));
  ctx.translate(W * 0.5 + shake * s, H * 0.45);
  ctx.scale(sc, sc);
  ctx.rotate(-0.025 + Math.sin(t * 0.9) * 0.01);
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 50;
  ctx.shadowOffsetY = 22;
  drawInsertProp(ctx, ov, age, t, true);
  ctx.shadowColor = 'transparent';
  if (ov.hands !== false) {
    const hw = HALF_W[ov.insert] || 260;
    const skin = ov.handSkin || '#ffd6ba';
    const hy = ov.handY ?? 120;
    drawHand(ctx, -hw, hy, -1, skin, ov.sleeve);
    drawHand(ctx, hw, hy, 1, skin, ov.sleeve);
  }
}

function drawInsert(ctx, W, H, ov, age, t, instant) {
  const pop = instant ? 1 : easeOutBack(age / 0.38, 1.5);
  const float = Math.sin(t * 1.6) * 6;
  const s = W / 1080;
  ctx.save();
  if (ov.insertMode === 'cutaway') {
    drawCutaway(ctx, W, H, ov, age, t, instant, s);
    ctx.restore();
    return;
  }
  // soft vignette behind card to separate it from the 3D scene
  const [vx, vy] = ov.insertPos || [0.68, 0.58];
  const vg = ctx.createRadialGradient(W * vx, H * vy, W * 0.1, W * vx, H * vy, W * 0.7);
  vg.addColorStop(0, `rgba(0,0,0,${0.35 * clamp01(pop)})`);
  vg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);
  // Default placement: lower-right "held in hand" zone so the character's face stays readable.
  const [px, py] = ov.insertPos || [0.68, 0.58];
  const sc = (ov.insertScale ?? 0.74) * s;
  ctx.translate(W * px, H * py + float * s);
  ctx.scale(pop * sc, pop * sc);
  ctx.rotate(-0.04 + Math.sin(t * 0.9) * 0.012);
  // drop shadow
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 18;
  drawInsertProp(ctx, ov, age, t, instant);
  ctx.restore();
}

function drawInsertProp(ctx, ov, age, t, instant) {
  switch (ov.insert) {
    case 'wallet_cash':
      drawWalletCash(ctx, 1.0, t);
      break;
    case 'note_folded':
      ctx.fillStyle = '#fef3c7';
      rr(ctx, -170, -120, 340, 240, 10);
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.lineWidth = 6;
      ctx.strokeStyle = NAVY;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-170, 0);
      ctx.lineTo(170, 0);
      ctx.stroke();
      ctx.fillStyle = '#dc2626';
      ctx.font = '900 120px "Inter", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('?', 0, -4 + Math.sin(t * 5) * 5);
      break;
    case 'note_open': {
      const lines = ov.insertText || [];
      // typewriter reveal synced to scene age
      const total = lines.join(' ').length;
      let budget = instant ? total : Math.floor(clamp01((age - 0.2) / Math.max(1, ov.typeDuration || 4)) * total);
      const shown = lines.map((ln) => {
        const take = Math.max(0, Math.min(ln.length, budget));
        budget -= ln.length + 1;
        return ln.slice(0, take);
      });
      drawPaper(ctx, 640, 640, shown, { fs: 44 });
      break;
    }
    case 'hospital_bill':
      drawHospitalBill(ctx, ov.insertText, false, age);
      break;
    case 'receipt_paid':
      drawHospitalBill(ctx, ov.insertText, true, age);
      break;
    case 'old_photo':
      drawOldPhoto(ctx, false, t);
      break;
    case 'old_photo_reveal':
      drawOldPhoto(ctx, true, t);
      break;
    default:
      break;
  }
}

/**
 * Draw all retention overlays for the current frame.
 * @param ctx  2D context of the UI canvas (captions already drawn)
 * @param sceneStart absolute start time (s) of the active scene
 * @param sceneEnd   absolute end time (s) of the active scene
 */
export function drawRetentionOverlays(ctx, W, H, sec, scene, sceneStart, sceneEnd, storyboard = {}, totalDuration = 0) {
  const ov = (scene && scene.overlay) || {};
  const ret = storyboard.retention || {};
  const accent = ret.accentColor || '#fde047';
  const age = Math.max(0, sec - sceneStart);
  const left = Math.max(0, sceneEnd - sec);
  const instant = !!ov.instant;

  // Insert card sits *under* captions visually, so redraw captions region is not needed (different heights).
  if (ov.insert) drawInsert(ctx, W, H, ov, age, sec, instant);
  if (ov.hookText) drawHookText(ctx, W, H, ov.hookText, ov.hookColor || accent, age, instant);
  if (ov.tag) drawTag(ctx, W, H, ov.tag, accent, age, instant);

  // Punch-cut white flash
  if (ov.flashIn && age < 0.14 && !instant) {
    ctx.fillStyle = `rgba(255,255,255,${0.85 * (1 - age / 0.14)})`;
    ctx.fillRect(0, 0, W, H);
  }
  // Fades
  let black = 0;
  if (ov.fadeIn && age < ov.fadeIn) black = Math.max(black, 1 - age / ov.fadeIn);
  if (ov.fadeOut && left < ov.fadeOut) black = Math.max(black, 1 - left / ov.fadeOut);
  if (black > 0) {
    ctx.fillStyle = `rgba(0,0,0,${black})`;
    ctx.fillRect(0, 0, W, H);
  }

  // Retention progress bar (top edge) — viewers see "how much is left" and stay for the payoff.
  if (ret.progressBar && totalDuration > 0) {
    const p = clamp01(sec / totalDuration);
    const bh = Math.max(6, Math.round(H * 0.005));
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(0, 0, W, bh);
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, W * p, bh);
  }
}
