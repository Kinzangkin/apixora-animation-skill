// Shared 2D rig helpers: jointed limbs (shoulder-elbow-hand, hip-knee-foot) solved from a hand/foot TARGET.
// Animate by moving the target; the elbow and knee follow. Never rotate a single rigid tube.

export const OUTLINE = '#131726';

/** Two-bone IK. bend = +1 / -1 picks which way the joint folds. Returns { joint, end }. */
export function solve2(root, target, l1, l2, bend = 1) {
  let dx = target[0] - root[0], dy = target[1] - root[1];
  const d = Math.max(Math.abs(l1 - l2) + 0.5, Math.min(l1 + l2 - 0.5, Math.hypot(dx, dy) || 1));
  const base = Math.atan2(dy, dx);
  const a = Math.acos((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)) * bend;
  return {
    joint: [root[0] + Math.cos(base + a) * l1, root[1] + Math.sin(base + a) * l1],
    end: [root[0] + Math.cos(base) * d, root[1] + Math.sin(base) * d],
  };
}

/** Tapered, outlined limb through root -> joint -> end, with one cel-shade strip. */
export function drawLimb(ctx, root, target, { l1, l2, bend = 1, w = 44, w2 = w * 0.86, color, shade = 'rgba(20,16,50,0.20)', line = 8 }) {
  const { joint, end } = solve2(root, target, l1, l2, bend);
  const path = () => { ctx.beginPath(); ctx.moveTo(...root); ctx.quadraticCurveTo(joint[0], joint[1], (joint[0] + end[0]) / 2, (joint[1] + end[1]) / 2); ctx.lineTo(...end); };
  const seg = (a, b, r0, r1) => {
    const t = Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2, c = Math.cos(t), s = Math.sin(t);
    ctx.beginPath(); ctx.moveTo(a[0] + c * r0, a[1] + s * r0); ctx.lineTo(b[0] + c * r1, b[1] + s * r1);
    ctx.arc(b[0], b[1], r1, t, t - Math.PI, true); ctx.lineTo(a[0] - c * r0, a[1] - s * r0);
    ctx.arc(a[0], a[1], r0, t - Math.PI, t - Math.PI * 2, true); ctx.closePath();
  };
  const mid = (w + w2) / 2;
  ctx.save();
  ctx.lineJoin = 'round';
  // outline first for both bones, then fills, so no line crosses the joint
  for (const [grow, col] of [[line / 2 + 1, OUTLINE], [-line / 2 + 1, color]]) {
    ctx.fillStyle = col;
    seg(root, joint, w / 2 + grow, mid / 2 + grow); ctx.fill();
    seg(joint, end, mid / 2 + grow, w2 / 2 + grow); ctx.fill();
  }
  ctx.save();
  seg(root, joint, w / 2 - line / 2, mid / 2 - line / 2); ctx.clip();
  ctx.restore();
  ctx.translate(-w * 0.22, 0); ctx.strokeStyle = shade; ctx.lineWidth = w * 0.24; ctx.lineCap = 'round'; path(); ctx.stroke();
  ctx.restore();
  return { joint, end, angle: Math.atan2(end[1] - joint[1], end[0] - joint[0]) };
}

/** Mitten hand with a thumb, oriented along the forearm. grip = closed fist. */
export function drawHand(ctx, [x, y], angle, color, { size = 19, thumb = 1, grip = false } = {}) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(angle);
  ctx.fillStyle = color; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 6.5;
  ctx.beginPath(); ctx.ellipse(size * 0.2, -thumb * size * 0.72, size * 0.52, size * 0.32, -thumb * 0.7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(size * 0.35, 0, size * (grip ? 0.95 : 1.15), size * 0.88, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  if (grip) { ctx.lineWidth = 3; for (const k of [-0.3, 0.12]) { ctx.beginPath(); ctx.moveTo(size * 0.75, size * k); ctx.lineTo(size * 1.15, size * k); ctx.stroke(); } }
  ctx.restore();
}

/** Boot/shoe whose sole sits exactly on `y`. dir -1..1 turns the toe. */
export function drawShoe(ctx, x, y, dir, color, { cuff = null, scale = 1, tilt = 0 } = {}) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(tilt); ctx.scale(scale, scale);
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 7; ctx.lineJoin = 'round';
  const toe = 24 + 14 * Math.abs(dir), s = dir < 0 ? -1 : 1;
  ctx.scale(s, 1);
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(-24, -4); ctx.lineTo(-23, -42); ctx.lineTo(19, -42);
  ctx.quadraticCurveTo(20, -27, toe, -24); ctx.quadraticCurveTo(toe + 12, -18, toe + 9, -4); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#0b0f1c'; ctx.fillRect(-28, -8, toe + 41, 8);
  if (cuff) { ctx.fillStyle = cuff; ctx.beginPath(); ctx.roundRect(-27, -52, 50, 16, 6); ctx.fill(); ctx.stroke(); }
  ctx.restore();
}

export function mixHex(a, b, t) {
  const p = (h, i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  return '#' + [0, 1, 2].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * t).toString(16).padStart(2, '0')).join('');
}
