// Reusable TikTok / IG Reels Dynamic Word-Highlighted Captions Overlay
// Renders cleanly inside the 9:16 safe zone (above TikTok bottom UI bar).

export function drawTikTokCaption(ctx, width, height, words, currentSec, style = {}) {
  if (!style.noClear) ctx.clearRect(0, 0, width, height);
  if (!words || words.length === 0) return;

  let fontSize = style.fontSize || Math.round(width * 0.058);
  const accentColor = style.accentColor || '#ffca28';
  const textColor = style.textColor || '#ffffff';
  const strokeColor = style.strokeColor || '#0f172a';
  const wordsPerGroup = style.wordsPerGroup || 4;

  // Find active word index
  let activeIdx = -1;
  for (let i = 0; i < words.length; i++) {
    if (currentSec >= words[i].start && currentSec <= words[i].end + 0.15) {
      activeIdx = i;
      break;
    }
  }
  if (activeIdx === -1) return;

  // Groups never cross a scene boundary (otherwise the previous sentence's tail leaks into a new shot)
  const sceneOf = (i) => words[i].sceneIndex ?? 0;
  let sceneStart = activeIdx;
  while (sceneStart > 0 && sceneOf(sceneStart - 1) === sceneOf(activeIdx)) sceneStart--;
  const groupStart = sceneStart + Math.floor((activeIdx - sceneStart) / wordsPerGroup) * wordsPerGroup;
  const group = words
    .slice(groupStart, groupStart + wordsPerGroup)
    .filter((w) => (w.sceneIndex ?? 0) === sceneOf(activeIdx));

  ctx.save();
  ctx.font = `900 ${fontSize}px "Inter", "Segoe UI", system-ui, sans-serif`;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(8, Math.round(fontSize * 0.22));

  // gap must exceed the thick outline stroke + 1.12x active-word scale, or words visually merge
  let spaceW = ctx.measureText(' ').width + fontSize * 0.22;
  const ACTIVE_SCALE = 1.12;
  // Layout slots reserve room for the scaled-up active word so it never overlaps its neighbours
  const slotOf = (ws) => ws.map((wd, i) => wd * (groupStart + i === activeIdx ? ACTIVE_SCALE : 1));
  let widths = group.map((w) => ctx.measureText(w.word.toUpperCase()).width);
  let slots = slotOf(widths);
  let totalW = slots.reduce((a, b) => a + b, 0) + spaceW * (group.length - 1);

  // Auto-fit: long words (e.g. "MENGEMBALIKANNYA") must never be cut off at the frame edge
  const maxW = width * 0.84;
  if (totalW > maxW) {
    const k = maxW / totalW;
    fontSize = Math.floor(fontSize * k);
    ctx.font = `900 ${fontSize}px "Inter", "Segoe UI", system-ui, sans-serif`;
    ctx.lineWidth = Math.max(6, Math.round(fontSize * 0.22));
    spaceW = ctx.measureText(' ').width + fontSize * 0.22;
    widths = group.map((w) => ctx.measureText(w.word.toUpperCase()).width);
    slots = slotOf(widths);
    totalW = slots.reduce((a, b) => a + b, 0) + spaceW * (group.length - 1);
  }

  // Position safely at 77% height (inside TikTok/Reels safe zone)
  const y = Math.round(height * 0.77);
  let x = (width - totalW) / 2;

  // Soft dark pill backdrop for maximum readability
  const padX = Math.round(fontSize * 0.38);
  const padY = Math.round(fontSize * 0.25);
  ctx.fillStyle = 'rgba(10, 14, 28, 0.56)';
  ctx.beginPath();
  ctx.roundRect(x - padX, y - fontSize * 0.65 - padY * 0.5, totalW + padX * 2, fontSize * 1.3 + padY, 20);
  ctx.fill();

  group.forEach((w, idx) => {
    const label = w.word.toUpperCase();
    const isCurrent = groupStart + idx === activeIdx;
    const scale = isCurrent ? ACTIVE_SCALE : 1.0;

    ctx.save();
    ctx.translate(x + slots[idx] / 2, y);
    ctx.scale(scale, scale);
    ctx.strokeStyle = strokeColor;
    ctx.strokeText(label, -widths[idx] / 2, 0);
    ctx.fillStyle = isCurrent ? accentColor : textColor;
    ctx.fillText(label, -widths[idx] / 2, 0);
    ctx.restore();

    x += slots[idx] + spaceW;
  });

  ctx.restore();
}
