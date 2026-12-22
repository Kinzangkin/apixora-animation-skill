// Travel transitions: the camera sinks (or rises) from one layer into the next instead of cutting.
// Both shots keep moving, slide together, and melt into each other along a wide soft seam.
let mask = null, mctx = null;
const smooth = (x) => x * x * x * (x * (6 * x - 15) + 10);

/**
 * One hero, not two: when both shots show the same character in a shaft, the old one drills down out of sight
 * and the new one drops in from above. Changes the frames in place.
 */
export function carryHero(oldF, newF, p) {
  if (!oldF.showCharacter || !newF.showCharacter || oldF.character !== newF.character) return;
  const s = (x) => smooth(Math.max(0, Math.min(1, x))), lift = (f, d) => { f.heroPosition = [f.heroPosition[0], f.heroPosition[1] + d, f.heroPosition[2]]; };
  lift(oldF, -4 * s(p / 0.62)); lift(newF, 4.5 * (1 - s((p - 0.3) / 0.7)));
}

const TIED = ['gali', 'lampuY']; // scene numbers that belong to the hero's height
/** "kamera" transition inside one place: both shots share one gliding camera and hero position, so only the light and pose melt. */
export function glideCamera(oldF, newF, p) {
  if (oldF.environment !== newF.environment || !Array.isArray(oldF.camera?.from) || !Array.isArray(newF.camera?.from)) return;
  const w = 1 - smooth(p), a = oldF.camera, b = newF.camera, pa = oldF.sceneProgress, pb = newF.sceneProgress;
  newF.cameraMix = { camera: a, progress: pa, w }; oldF.cameraMix = { camera: b, progress: pb, w: 1 - w };
  if (oldF.character === newF.character) oldF.heroPosition = newF.heroPosition = newF.heroPosition.map((v, i) => v + (oldF.heroPosition[i] - v) * w);
  for (const k of TIED) if (Number.isFinite(oldF.sceneProps[k]) && Number.isFinite(newF.sceneProps[k])) oldF.sceneProps[k] = newF.sceneProps[k] = newF.sceneProps[k] + (oldF.sceneProps[k] - newF.sceneProps[k]) * w;
}

/** oldFrame/newFrame: canvases of W x H. p: 0..1 progress. dir: +1 = down into the ground, -1 = up. */
export function drawTravel(ctx, W, H, oldFrame, newFrame, p, dir = 1) {
  if (!mask) { mask = document.createElement('canvas'); mctx = mask.getContext('2d'); }
  if (mask.width !== W || mask.height !== H) { mask.width = W; mask.height = H; }
  const e = smooth(p), overlap = 0.42 * H * Math.sin(Math.min(1, e * 1.4) * Math.PI / 2), top = (1 - e) * H, oldY = -(e * H - overlap);
  const blur = 0.013 * H * Math.sin(Math.PI * p) ** 2, taps = blur > 1 ? 12 : 1; // vertical motion blur
  const smear = (c, img, y) => { for (let i = 0; i < taps; i++) { c.globalAlpha = 1 / (i + 1); c.drawImage(img, 0, y + (taps > 1 ? (i / (taps - 1) - 0.5) * 2 * blur : 0)); } c.globalAlpha = 1; };
  ctx.save();
  if (dir < 0) { ctx.translate(0, H); ctx.scale(1, -1); } // mirror the layout, not the pictures
  const upright = (c, img, y) => { if (dir > 0) smear(c, img, y); else { c.save(); c.translate(0, 2 * y + H); c.scale(1, -1); smear(c, img, y); c.restore(); } };
  upright(ctx, oldFrame, Math.min(0, oldY));
  mctx.setTransform(1, 0, 0, 1, 0, 0); mctx.globalCompositeOperation = 'source-over'; mctx.clearRect(0, 0, W, H);
  upright(mctx, newFrame, top);
  const g = mctx.createLinearGradient(0, top + blur, 0, top + Math.max(blur + 1, overlap));
  for (let i = 0; i <= 8; i++) g.addColorStop(i / 8, `rgba(0,0,0,${smooth(i / 8)})`);
  if (p < 1) { mctx.globalCompositeOperation = 'destination-in'; mctx.fillStyle = g; mctx.fillRect(0, 0, W, H); }
  // The seam climbs out of the picture near the end: fade in what is still masked at the edge
  ctx.drawImage(mask, 0, 0);
  ctx.restore();
}
