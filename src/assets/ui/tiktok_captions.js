// Reusable TikTok / IG Reels Dynamic Word-Highlighted Captions Overlay
// Renders cleanly inside the 9:16 safe zone (above TikTok bottom UI bar).

export function drawTikTokCaption(ctx, width, height, words, currentSec, style = {}) {
  ctx.clearRect(0, 0, width, height);
  if (!words || words.length === 0) return;

  const fontSize = style.fontSize || Math.round(width * 0.058);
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

  const groupIdx = Math.floor(activeIdx / wordsPerGroup);
  const groupStart = groupIdx * wordsPerGroup;
  const group = words.slice(groupStart, groupStart + wordsPerGroup);

  ctx.save();
  ctx.font = `900 ${fontSize}px "Inter", "Segoe UI", system-ui, sans-serif`;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(8, Math.round(fontSize * 0.22));

  const spaceW = ctx.measureText(' ').width;
  const widths = group.map((w) => ctx.measureText(w.word.toUpperCase()).width);
  const totalW = widths.reduce((a, b) => a + b, 0) + spaceW * (group.length - 1);

  // Position safely at 77% height (inside TikTok/Reels safe zone)
  const y = Math.round(height * 0.77);
  let x = (width - totalW) / 2;

  // Soft dark pill backdrop for maximum readability
  const padX = 24;
  const padY = 16;
  ctx.fillStyle = 'rgba(10, 14, 28, 0.56)';
  ctx.beginPath();
  ctx.roundRect(x - padX, y - fontSize * 0.65 - padY * 0.5, totalW + padX * 2, fontSize * 1.3 + padY, 20);
  ctx.fill();

  group.forEach((w, idx) => {
    const label = w.word.toUpperCase();
    const isCurrent = groupStart + idx === activeIdx;
    const scale = isCurrent ? 1.12 : 1.0;

    ctx.save();
    ctx.translate(x + widths[idx] / 2, y);
    ctx.scale(scale, scale);
    ctx.strokeStyle = strokeColor;
    ctx.strokeText(label, -widths[idx] / 2, 0);
    ctx.fillStyle = isCurrent ? accentColor : textColor;
    ctx.fillText(label, -widths[idx] / 2, 0);
    ctx.restore();

    x += widths[idx] + spaceW;
  });

  ctx.restore();
}
