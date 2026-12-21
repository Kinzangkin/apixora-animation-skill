// Reusable villagers (512x768 each). Different heights, builds and poses so a crowd never looks cloned.
import { spring } from '../../engine/acting.js';
import { OUTLINE, drawLimb, drawHand, drawShoe, mixHex } from './rig.js';

export const VILLAGER_PRESETS = [
  { id: 'fisherman_vest', shirt: '#d9dde3', vest: '#2d4f86', scarf: '#d08a2c', pants: '#2b3550', shoe: '#4a3324', hair: '#3a261a', skin: '#dba27c', hairStyle: 'short', hat: 'cap', height: 1.04, build: 1.08, pose: 'point', look: -0.7 },
  { id: 'villager_woman_shawl', shirt: '#e8dcc0', vest: '#9c3a56', scarf: '#d99a9a', pants: '#54415f', shoe: '#5a3a2c', hair: '#4a2a1c', skin: '#efc1a0', hairStyle: 'bun', hat: 'none', skirt: true, height: 0.90, build: 0.86, pose: 'giggle', look: 0.5 },
  { id: 'harbor_merchant', shirt: '#cfd9c8', vest: '#2f6650', scarf: '#c79a3a', pants: '#3a3a44', shoe: '#33261e', hair: '#25222a', skin: '#c98d62', hairStyle: 'parted', hat: 'none', beard: true, height: 0.97, build: 1.24, pose: 'belly', look: -0.4 },
];

export function drawProperNpc(ctx, t, presetIndex = 0, overrides = {}, sceneT = 9) {
  const c = { ...VILLAGER_PRESETS[presetIndex % VILLAGER_PRESETS.length], ...overrides };
  const ph = presetIndex * 1.7, on = spring((sceneT - 0.25 - presetIndex * 0.35) / 0.5);
  // Laughter comes in bursts with a breath between, and each villager starts at a different moment
  const burst = Math.max(0, Math.sin(t * 1.7 + ph)) ** 0.5, laugh = Math.abs(Math.sin(t * 8.5 + ph)) * 9 * burst * on;
  ctx.clearRect(0, 0, 512, 768);
  ctx.save();
  ctx.translate(256, 768); ctx.scale(c.height, c.height);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const B = c.build, sh = -362;

  if (!c.skirt) for (const s of [-1, 1]) drawLimb(ctx, [s * 28 * B, -214], [s * 40, -42], { l1: 90, l2: 86, w: 50 * B, w2: 40, color: c.pants, bend: -s });
  for (const s of [-1, 1]) drawShoe(ctx, s * (c.skirt ? 26 : 40), 0, s * 0.5, c.shoe);
  if (c.skirt) {
    const sway = Math.sin(t * 1.6 + ph) * 4;
    ctx.fillStyle = c.pants; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(-58, -236); ctx.bezierCurveTo(-74, -160, -96, -90, -104 + sway, -38); ctx.quadraticCurveTo(0, -20, 104 + sway, -38); ctx.bezierCurveTo(96, -90, 74, -160, 58, -236); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(16,10,40,0.35)'; ctx.lineWidth = 5; for (const k of [-46, -8, 36]) { ctx.beginPath(); ctx.moveTo(k * 0.6, -214); ctx.quadraticCurveTo(k, -120, k * 1.3 + sway, -44); ctx.stroke(); }
    ctx.fillStyle = '#e6dcc8'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-34, -232); ctx.lineTo(-46 + sway, -96); ctx.quadraticCurveTo(0, -84, 46 + sway, -96); ctx.lineTo(34, -232); ctx.closePath(); ctx.fill(); ctx.stroke();
  }

  ctx.save(); ctx.translate(0, Math.sin(t * 2 + ph) * 2 - laugh * 0.7);
  ctx.translate(0, -206); ctx.rotate({ point: -0.05, giggle: 0.06, belly: -0.07 }[c.pose] * on * (0.6 + burst * 0.7)); ctx.translate(0, 206);
  const arm = { l1: 70, l2: 66, w: 42 * Math.min(1.1, B), w2: 34, color: c.shirt };
  const L = [-62 * B, sh + 18], R = [62 * B, sh + 18];
  let lt = [-92 * B, -236], rt = [92 * B, -236], lb = 1, rb = -1;
  if (c.pose === 'point') { lt = [-196, -398 + Math.sin(t * 3) * 5]; rt = [70, -246]; rb = -1; }
  if (c.pose === 'giggle') { rt = [22, -392 + laugh * 0.6]; rb = -1; lt = [-22, -270]; lb = 1; }
  if (c.pose === 'belly') { rt = [34, -262 + laugh]; lt = [-34, -258 + laugh]; }
  const rest = (h, s) => [s * 92 * B + (h[0] - s * 92 * B) * on, -236 + (h[1] + 236) * on];
  lt = rest(lt, -1); rt = rest(rt, 1);
  const limb = (from, to, bend, thumb, open) => { const a = drawLimb(ctx, from, to, { ...arm, bend }); drawHand(ctx, a.end, a.angle, c.skin, { size: 17, thumb, grip: !open }); };
  if (c.pose === 'point') limb(L, lt, lb, 1, true);

  // Torso: shirt, open vest, belt
  const torso = () => { ctx.beginPath(); ctx.moveTo(-44, sh - 12); ctx.quadraticCurveTo(-80 * B, sh - 6, -80 * B, sh + 36); ctx.bezierCurveTo(-84 * B, sh + 90, -70 * B, -240, -66 * B, -208); ctx.quadraticCurveTo(0, -194, 66 * B, -208); ctx.bezierCurveTo(70 * B, -240, 84 * B, sh + 90, 80 * B, sh + 36); ctx.quadraticCurveTo(80 * B, sh - 6, 44, sh - 12); ctx.closePath(); };
  torso(); ctx.fillStyle = c.shirt; ctx.fill();
  ctx.save(); torso(); ctx.clip();
  ctx.fillStyle = c.vest; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 6;
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 30, sh - 20); ctx.quadraticCurveTo(s * 14, sh + 70, s * 26 * B, -190); ctx.lineTo(s * 130, -190); ctx.lineTo(s * 130, sh - 20); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  ctx.fillStyle = 'rgba(14,12,44,0.22)'; ctx.fillRect(-130, sh - 20, 130 - 42 * B, 200);
  ctx.fillStyle = 'rgba(255,240,210,0.16)'; ctx.fillRect(56 * B, sh - 20, 14, 200);
  ctx.fillStyle = '#4a3020'; ctx.fillRect(-120, -226, 240, 20); ctx.restore();
  torso(); ctx.strokeStyle = OUTLINE; ctx.lineWidth = 8; ctx.stroke();
  ctx.fillStyle = '#c79a3a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(-13, -228, 26, 22, 4); ctx.fill(); ctx.stroke();

  // Head
  ctx.save(); ctx.translate(0, sh - 98); ctx.rotate(Math.sin(t * 3.2 + ph) * 0.03 - burst * on * 0.09 * Math.sign(c.look) + (c.pose === 'giggle' ? 0.08 : 0));
  const fx = c.look * 18, W = 68 * (0.94 + 0.08 * B);
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 8;
  ctx.fillStyle = mixHex(c.skin, '#7a3a2c', 0.25); ctx.beginPath(); ctx.roundRect(-18, 58, 36, 38, 8); ctx.fill(); ctx.stroke();
  if (c.hairStyle === 'bun') { ctx.fillStyle = c.hair; ctx.beginPath(); ctx.arc(-fx * 1.6, -88, 30, 0, 7); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.ellipse(0, 4, W + 12, 78, 0, 0, 7); ctx.fill(); ctx.stroke(); }
  ctx.fillStyle = c.skin; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * W - c.look * 11, 8, 12, 16, 0, 0, 7); ctx.fill(); ctx.stroke(); }
  const skull = () => { ctx.beginPath(); ctx.moveTo(-W, -12); ctx.bezierCurveTo(-W - 2, -90, W + 2, -90, W, -12); ctx.bezierCurveTo(W, 40, 40 * B, 78, fx * 0.6, 80); ctx.bezierCurveTo(-40 * B, 78, -W, 40, -W, -12); ctx.closePath(); };
  skull(); ctx.fill(); ctx.save(); skull(); ctx.clip(); ctx.fillStyle = 'rgba(110,40,44,0.20)'; ctx.beginPath(); ctx.ellipse(-W, 10, 32, 90, 0, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(220,84,84,0.30)'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 40 + fx, 22, 15, 9, 0, 0, 7); ctx.fill(); } ctx.restore(); skull(); ctx.stroke();
  if (c.beard) { ctx.fillStyle = c.hair; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-W, 6); ctx.bezierCurveTo(-W, 70, -30, 98, fx * 0.5, 98); ctx.bezierCurveTo(30, 98, W, 70, W, 6); ctx.bezierCurveTo(54, 30, 34 + fx, 24, fx, 26); ctx.bezierCurveTo(-34 + fx, 24, -54, 30, -W, 6); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  for (const s of [-1, 1]) { ctx.lineWidth = 6; ctx.strokeStyle = OUTLINE; ctx.beginPath(); ctx.arc(s * 27 + fx, 2, 12, 1.12 * Math.PI, 1.88 * Math.PI); ctx.stroke(); ctx.strokeStyle = c.hair; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(s * 42 + fx, -22); ctx.quadraticCurveTo(s * 27 + fx, -33 - laugh * 0.5, s * 14 + fx, -24); ctx.stroke(); }
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 5; ctx.fillStyle = '#6d1a24'; ctx.beginPath(); ctx.moveTo(fx - 21, 36); ctx.quadraticCurveTo(fx, 40, fx + 21, 36); ctx.quadraticCurveTo(fx + 14, 58 + laugh, fx, 58 + laugh); ctx.quadraticCurveTo(fx - 14, 58 + laugh, fx - 21, 36); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fdf8ee'; ctx.beginPath(); ctx.moveTo(fx - 15, 39.5); ctx.quadraticCurveTo(fx, 42, fx + 15, 39.5); ctx.lineTo(fx + 12, 46); ctx.quadraticCurveTo(fx, 48, fx - 12, 46); ctx.closePath(); ctx.fill();
  ctx.lineWidth = 4.5; ctx.beginPath(); ctx.moveTo(fx * 1.3 - 4, 10); ctx.quadraticCurveTo(fx * 1.3 + (c.look < 0 ? -10 : 10), 20, fx * 1.3 - 2, 24); ctx.stroke();
  // Hair front / hat
  ctx.fillStyle = c.hair; ctx.lineWidth = 7.5; ctx.beginPath(); ctx.moveTo(-W - 4, 2); ctx.bezierCurveTo(-W - 12, -104, W + 12, -104, W + 4, 2);
  if (c.hairStyle === 'parted') { ctx.quadraticCurveTo(W - 8, -40, 26, -46); ctx.quadraticCurveTo(-30, -30, -W - 4, 2); }
  else if (c.hairStyle === 'bun') { ctx.quadraticCurveTo(W - 10, -44, 0, -56); ctx.quadraticCurveTo(-W + 10, -44, -W - 4, 2); }
  else { ctx.quadraticCurveTo(W - 12, -34, 34, -36); ctx.lineTo(16, -26); ctx.lineTo(-2, -40); ctx.lineTo(-24, -26); ctx.quadraticCurveTo(-W + 10, -30, -W - 4, 2); }
  ctx.closePath(); ctx.fill(); ctx.stroke();
  if (c.hat === 'cap') { ctx.fillStyle = '#3b4252'; ctx.beginPath(); ctx.moveTo(-W - 8, -44); ctx.bezierCurveTo(-W - 6, -112, W + 6, -112, W + 8, -44); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#262c3a'; ctx.beginPath(); ctx.ellipse(fx * 2.2, -42, 62, 13, c.look * 0.05, 0, 7); ctx.fill(); ctx.stroke(); }
  ctx.restore();

  ctx.fillStyle = c.scarf; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(-46, sh - 22); ctx.quadraticCurveTo(0, sh + 4, 46, sh - 22); ctx.quadraticCurveTo(56, sh - 2, 40, sh + 8); ctx.quadraticCurveTo(0, sh + 26, -40, sh + 8); ctx.quadraticCurveTo(-56, sh - 2, -46, sh - 22); ctx.closePath(); ctx.fill(); ctx.stroke();
  if (c.pose !== 'point') limb(L, lt, lb, -1, c.pose === 'belly');
  limb(R, rt, rb, 1, true);
  ctx.restore();
  ctx.restore();
}
