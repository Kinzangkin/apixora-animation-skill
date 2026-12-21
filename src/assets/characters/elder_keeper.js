// Reusable 2D elder lighthouse keeper (512x768), fully jointed. Soles sit at y=768 (LESSON #004).
// Origin of the rig = ground centre, y negative = up.
import { OUTLINE, drawLimb, drawHand, drawShoe, mixHex } from './rig.js';

export const DEFAULT_ELDER_PROPS = {
  coatColor: '#e0a51c', scarfColor: '#b9322f', pantsColor: '#27324a', bootColor: '#3a2a22', skinColor: '#e9b48f', capColor: '#24406b',
  hairColor: '#e6e9ee', youngHairColor: '#5a3f2c',
  age: 1,          // 0 = brown hair, upright  ->  1 = white hair, hunched
  look: 0,         // -1..1 head turn: features slide and the far ear hides (cheap 3/4 view)
  lanternLit: true,
  strike: 0,       // 0..1 match-strike pulse
};

export function drawElderKeeper(ctx, t, mood = 'calm_smile', props = {}, talkAmplitude = null) {
  const c = { ...DEFAULT_ELDER_PROPS, ...props };
  const hair = mixHex(c.youngHairColor, c.hairColor, c.age);
  const breath = Math.sin(t * 1.9) * 2.5;
  const blink = t % 4.2 > 4.04 ? 0.1 : 1;
  const talk = talkAmplitude ?? 0;
  const wind = Math.sin(t * 3.4) * (mood === 'storm_struggle' || mood === 'relight_fail' ? 15 : 6);
  const face = { mood, blink, talk, t, hair };

  ctx.clearRect(0, 0, 512, 768);
  ctx.save();
  ctx.translate(256, 768);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (mood === 'defeated_sit') sit(ctx, c, face, breath, wind); else stand(ctx, c, face, breath, wind);
  ctx.restore();
}

function stand(ctx, c, f, breath, wind) {
  const { mood, t } = f;
  const walking = mood === 'aging_walk' || mood === 'slow_walk';
  const hunch = c.age * 9 + (walking ? 12 : 0) + (mood === 'storm_struggle' ? 10 : 0);
  const lean = walking ? 16 : mood === 'storm_struggle' ? -16 : mood === 'ignite_lamp' || mood === 'relight_fail' ? 10 : 0;
  const hipY = -206 + (walking ? Math.abs(Math.sin(t * 2.6)) * 5 : 0);

  // Legs: feet are targets. Planted feet never move (LESSON #009).
  const limb = { l1: 86, l2: 86, w: 52, w2: 42, color: c.pantsColor };
  const feet = walking
    ? [0, Math.PI].map((ph) => { const p = t * 2.6 + ph; return [Math.cos(p) * 34, -Math.max(0, Math.sin(p)) * 16]; })
    : [[-40, 0], [40, 0]];
  feet.forEach(([fx, fy], i) => {
    const hx = i ? 28 : -28;
    drawLimb(ctx, [hx * (walking ? 0.55 : 1), hipY], [fx + (walking ? hx * 0.2 : 0), fy - 42], { ...limb, bend: walking ? -1 : i ? -1 : 1 });
    drawShoe(ctx, fx + (walking ? hx * 0.2 : 0), fy, walking ? 1 : i ? 0.5 : -0.5, c.bootColor, { cuff: '#6b5140' });
  });

  ctx.save();
  ctx.translate(lean * 0.4, hunch + breath);
  const shY = -352, L = [-68, shY + 14], R = [66 + lean * 0.3, shY + 14];
  const arm = { l1: 70, l2: 66, w: 46, w2: 38, color: c.coatColor };

  // Arm targets per mood
  let left = [-96, -226 + Math.sin(t * 1.5) * 3], right = [98, -222 + Math.sin(t * 1.4) * 4], rb = -1, lb = 1, cane = false, match = 0;
  if (walking) { right = [104, -214]; cane = true; left = [-84 - Math.cos(t * 2.6) * 14, -226]; }
  if (mood === 'talking' || (mood === 'calm_smile' && f.talk > 0)) { right = [122 + Math.sin(t * 2.3) * 12, -318 + Math.sin(t * 3.1) * 12]; rb = 1; }
  if (mood === 'ignite_lamp') { right = [178, -330 + Math.sin(t * 1.8) * 4]; rb = 1; match = 1; }
  if (mood === 'relight_fail') { right = [138 + c.strike * 34, -308 - c.strike * 20]; left = [-20, -262]; rb = 1; match = c.strike; }
  if (mood === 'storm_struggle') { right = [58, -440 + Math.sin(t * 9) * 5]; left = [-112 + Math.sin(t * 7) * 6, -238]; }
  if (mood === 'wonder_tears') { right = [26 + Math.sin(t) * 2, -300]; rb = -1; }

  // Far arm, coat, scarf, near arm, head
  const la = drawLimb(ctx, L, left, { ...arm, bend: lb });
  if (mood !== 'relight_fail') lantern(ctx, la.end[0], la.end[1] + 14, c.lanternLit, t);
  drawHand(ctx, la.end, la.angle, c.skinColor, { grip: true, thumb: -1 });

  coat(ctx, c, wind, lean);
  scarf(ctx, c, wind, shY);

  const drawRight = () => {
    if (cane) { ctx.lineWidth = 17; ctx.strokeStyle = OUTLINE; stroke(ctx, [[104, -222], [118, -hunch - breath - 3]]); ctx.lineWidth = 9; ctx.strokeStyle = '#80502c'; stroke(ctx, [[104, -222], [118, -hunch - breath - 5]]); }
    const a = drawLimb(ctx, R, right, { ...arm, bend: rb });
    if (match > 0.05) flame(ctx, a.end, match, t);
    drawHand(ctx, a.end, a.angle, c.skinColor, { grip: cane || match > 0, thumb: 1 });
  };
  if (mood === 'storm_struggle') { head(ctx, lean, shY - 106, -0.05, c, f); drawRight(); } else {
    drawRight();
    const tilt = { wonder_tears: -0.10, relight_fail: 0.09, ignite_lamp: 0.05, slow_walk: 0.10, aging_walk: 0.10 }[mood] ?? Math.sin(t * 0.9) * 0.03;
    head(ctx, lean, shY - 106, tilt + Math.sin(t * 1.1) * 0.012, c, f);
  }
  ctx.restore();
}

function sit(ctx, c, f, breath, wind) {
  // Knees up, forearms resting on them, head down: a silhouette that reads "defeated" without the face
  const shY = -250 + breath;
  ctx.save(); ctx.translate(0, 108 + breath); coat(ctx, c, wind * 0.3, 0, 0.8); ctx.restore();
  scarf(ctx, c, wind * 0.4, shY + 8);
  for (const s of [-1, 1]) {
    drawLimb(ctx, [s * 46, -48], [s * 74, -44], { l1: 104, l2: 100, w: 54, w2: 44, color: c.pantsColor, bend: -s * 1 });
    drawShoe(ctx, s * 76, 0, s * 0.6, c.bootColor, { cuff: '#6b5140' });
  }
  lantern(ctx, 176, -36, false, f.t);
  head(ctx, 0, shY - 88, 0.10 + Math.sin(f.t * 0.8) * 0.015, c, f);
  for (const s of [-1, 1]) {
    const a = drawLimb(ctx, [s * 72, shY + 22], [s * 46, -112], { l1: 72, l2: 76, w: 46, w2: 38, color: c.coatColor, bend: -s });
    drawHand(ctx, a.end, a.angle, c.skinColor, { thumb: s });
  }
}

const stroke = (ctx, pts) => { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p))); ctx.stroke(); };

function coat(ctx, c, wind, lean, hem = 1) {
  const x = lean * 0.3, w = wind * 0.35;
  const shape = () => {
    ctx.beginPath(); ctx.moveTo(-50 + x, -372);
    ctx.quadraticCurveTo(-92 + x, -366, -92 + x, -322);
    ctx.bezierCurveTo(-88, -262, -92, -220, -106 * hem + w, -158);
    ctx.quadraticCurveTo(0, -140, 106 * hem + w, -158);
    ctx.bezierCurveTo(92, -220, 88, -262, 92 + x, -322);
    ctx.quadraticCurveTo(92 + x, -366, 50 + x, -372); ctx.closePath();
  };
  shape(); ctx.fillStyle = c.coatColor; ctx.fill();
  ctx.save(); shape(); ctx.clip();
  ctx.fillStyle = 'rgba(92, 44, 16, 0.26)'; ctx.beginPath(); ctx.moveTo(-120, -380); ctx.lineTo(-44, -380); ctx.quadraticCurveTo(-66, -260, -34, -130); ctx.lineTo(-130, -130); ctx.fill();
  ctx.fillStyle = 'rgba(255, 240, 190, 0.26)'; ctx.beginPath(); ctx.moveTo(56, -360); ctx.quadraticCurveTo(66, -260, 80, -150); ctx.lineTo(98, -150); ctx.quadraticCurveTo(78, -260, 80, -350); ctx.fill();
  ctx.strokeStyle = 'rgba(70, 34, 12, 0.45)'; ctx.lineWidth = 4;
  stroke(ctx, [[-62, -196], [-70, -150]]); stroke(ctx, [[52, -200], [62, -150]]); // hem folds
  ctx.restore();
  shape(); ctx.strokeStyle = OUTLINE; ctx.lineWidth = 8; ctx.stroke();
  ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x, -352); ctx.quadraticCurveTo(6, -250, 4 + w, -150); ctx.stroke();
  for (const y of [-312, -270, -228]) { ctx.fillStyle = '#4a2f1c'; ctx.beginPath(); ctx.roundRect(12, y, 20, 9, 4); ctx.fill(); ctx.lineWidth = 3; ctx.stroke(); }
  for (const s of [-1, 1]) { // pocket flaps
    ctx.fillStyle = mixHex(c.coatColor, '#5c2c10', 0.18); ctx.lineWidth = 5; ctx.beginPath(); ctx.roundRect(s * 56 - 24, -226, 48, 18, 6); ctx.fill(); ctx.stroke();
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
  const { mood, blink, talk, t, hair } = f;
  const lk = Math.max(-1, Math.min(1, c.look)), fx = lk * 18; // feature shift
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt);
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 8;
  // ears (the far one slides behind the head)
  for (const s of [-1, 1]) { const ex = s * 74 - lk * 12; ctx.fillStyle = c.skinColor; ctx.beginPath(); ctx.ellipse(ex, 10, 13, 17, 0, 0, 7); ctx.fill(); ctx.stroke(); }
  // skull: wide cranium, narrower jaw
  const skull = () => { ctx.beginPath(); ctx.moveTo(-74, -14); ctx.bezierCurveTo(-76, -96, 76, -96, 74, -14); ctx.bezierCurveTo(76, 40, 46, 84, fx * 0.6, 86); ctx.bezierCurveTo(-46, 84, -76, 40, -74, -14); ctx.closePath(); };
  skull(); ctx.fillStyle = c.skinColor; ctx.fill();
  ctx.save(); skull(); ctx.clip(); ctx.fillStyle = 'rgba(120, 44, 40, 0.20)'; ctx.beginPath(); ctx.ellipse(-64, 10, 34, 90, 0, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(214, 84, 70, 0.26)'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 42 + fx, 22, 16, 10, 0, 0, 7); ctx.fill(); }
  ctx.restore(); skull(); ctx.stroke();

  // Eyes
  const closed = mood === 'defeated_sit', smile = mood === 'calm_smile', wide = mood === 'wonder_tears';
  for (const s of [-1, 1]) {
    const ex = s * 29 + fx, ey = -2;
    ctx.strokeStyle = OUTLINE;
    if (closed || smile) {
      ctx.lineWidth = 6; ctx.beginPath(); if (closed) ctx.arc(ex, ey - 4, 12, 0.15 * Math.PI, 0.85 * Math.PI); else ctx.arc(ex, ey + 6, 13, 1.15 * Math.PI, 1.85 * Math.PI); ctx.stroke();
    } else {
      const h = (wide ? 17 : 13) * blink;
      ctx.fillStyle = '#fbf6ec'; ctx.lineWidth = 4.5; ctx.beginPath(); ctx.ellipse(ex, ey, 14, Math.max(2, h), 0, 0, 7); ctx.fill(); ctx.stroke();
      if (h > 5) {
        const px = ex + lk * 5, py = ey + (wide ? -3 : mood === 'relight_fail' ? 3 : 0);
        ctx.fillStyle = '#3b2a20'; ctx.beginPath(); ctx.arc(px, py, wide ? 9.5 : 8.5, 0, 7); ctx.fill();
        ctx.fillStyle = wide ? '#ffd873' : '#ffffff'; ctx.beginPath(); ctx.arc(px + 3, py - 4, wide ? 4 : 3, 0, 7); ctx.fill();
      }
    }
    // crow's feet + eye bags appear with age
    ctx.strokeStyle = `rgba(110, 56, 44, ${0.5 * c.age})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(ex, ey + 5, 17, 0.25 * Math.PI, 0.72 * Math.PI); ctx.stroke();
    if (closed || wide) { // tears track down the cheek
      const p = (t * 0.45 + (s > 0 ? 0.5 : 0)) % 1;
      ctx.fillStyle = `rgba(190, 226, 255, ${0.9 * Math.sin(p * Math.PI)})`; ctx.beginPath(); ctx.ellipse(ex + s * 8, ey + 14 + p * 26, 4, 6.5, 0, 0, 7); ctx.fill();
    }
    // Brows carry the emotion
    const inner = { wonder_tears: -9, defeated_sit: -9, relight_fail: 5, storm_struggle: 6, ignite_lamp: 2 }[mood] ?? -1;
    const by = -28 - (wide ? 7 : 0);
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 15; const brow = () => { ctx.beginPath(); ctx.moveTo(ex + s * 19, by + 4); ctx.quadraticCurveTo(ex + s * 4, by - 6, ex - s * 13, by + inner); ctx.stroke(); };
    brow(); ctx.strokeStyle = hair; ctx.lineWidth = 9; brow();
  }

  // Beard: one shape with a lobed hem
  ctx.fillStyle = hair; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 7.5;
  ctx.beginPath(); ctx.moveTo(-75, 8); ctx.bezierCurveTo(-80, 60, -62, 92, -40, 98); ctx.quadraticCurveTo(-28, 116, -10, 110); ctx.quadraticCurveTo(2 + fx * 0.4, 128, 16, 110); ctx.quadraticCurveTo(32, 114, 42, 96); ctx.bezierCurveTo(62, 90, 80, 60, 75, 8);
  ctx.bezierCurveTo(62, 34, 40 + fx, 40, fx, 36); ctx.bezierCurveTo(-40 + fx, 40, -62, 34, -75, 8); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(40, 50, 90, 0.28)'; ctx.lineWidth = 4; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 48, 52); ctx.quadraticCurveTo(s * 40, 74, s * 26, 90); ctx.stroke(); }
  // Mouth only opens when he actually speaks (LESSON #013)
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 5;
  if (talk > 0.12) { ctx.fillStyle = '#6d1a1d'; ctx.beginPath(); ctx.ellipse(fx, 62, 13, 3 + talk * 11, 0, 0, 7); ctx.fill(); ctx.stroke(); }
  else { ctx.beginPath(); if (closed || mood === 'relight_fail' || mood === 'storm_struggle') ctx.arc(fx, 72, 11, 1.2 * Math.PI, 1.8 * Math.PI); else ctx.arc(fx, 54, 13, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke(); }
  // Moustache + nose on top
  ctx.fillStyle = hair; ctx.lineWidth = 5.5; ctx.beginPath(); ctx.moveTo(fx, 34); ctx.bezierCurveTo(fx + 16, 28, fx + 38, 36, fx + 46, 52); ctx.bezierCurveTo(fx + 28, 52, fx + 12, 52, fx, 45); ctx.bezierCurveTo(fx - 12, 52, fx - 28, 52, fx - 46, 52); ctx.bezierCurveTo(fx - 38, 36, fx - 16, 28, fx, 34); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = mixHex(c.skinColor, '#c8604a', 0.30); ctx.beginPath(); ctx.ellipse(fx * 1.35, 22, 13, 11, 0, 0, 7); ctx.fill(); ctx.stroke();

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

function lantern(ctx, x, y, lit, t) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 1.7) * 0.05);
  if (lit) { const g = ctx.createRadialGradient(0, 36, 4, 0, 36, 62); g.addColorStop(0, 'rgba(255,205,96,0.55)'); g.addColorStop(1, 'rgba(255,160,40,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 36, 62, 0, 7); ctx.fill(); }
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 8, 15, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = lit ? '#ffd76a' : '#3a4a60'; ctx.beginPath(); ctx.roundRect(-15, 18, 30, 34, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#8a6426'; for (const [w, yy, h] of [[34, 10, 10], [42, 50, 11]]) { ctx.beginPath(); ctx.roundRect(-w / 2, yy, w, h, 4); ctx.fill(); ctx.stroke(); }
  if (lit) { ctx.fillStyle = '#fff4c8'; ctx.beginPath(); ctx.ellipse(0, 36, 5, 9 + Math.sin(t * 15), 0, 0, 7); ctx.fill(); }
  ctx.restore();
}
