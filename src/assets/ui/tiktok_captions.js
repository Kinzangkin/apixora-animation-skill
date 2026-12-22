// Reusable TikTok / IG Reels Dynamic Word-Highlighted Captions Overlay
// Renders cleanly inside the 9:16 safe zone (above TikTok bottom UI bar).

export function drawTikTokCaption(ctx, width, height, words, currentSec, style = {}) {
  ctx.clearRect(0, 0, width, height);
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

  const groupIdx = Math.floor(activeIdx / wordsPerGroup);
  const groupStart = groupIdx * wordsPerGroup;
  const group = words.slice(groupStart, groupStart + wordsPerGroup);

  ctx.save();
  ctx.font = `900 ${fontSize}px "Inter", "Segoe UI", system-ui, sans-serif`;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(8, Math.round(fontSize * 0.22));

  // Auto-fit: shrink font so the whole caption group always stays inside 88% of the frame width
  const measure = () => {
    // Heavy fonts have a narrow space glyph and the thick outline + 1.12x pop of the
    // active word eat it entirely ("BIBITNYASAMA"). Enforce a gap that survives both.
    const sw = Math.max(ctx.measureText(' ').width, fontSize * 0.2) + ctx.lineWidth * 0.5 + fontSize * 0.12;
    const ws = group.map((w) => ctx.measureText(w.word.toUpperCase()).width);
    // the active word is drawn 1.12x larger: reserve that extra width so it never overlaps neighbours
    const ws2 = ws.map((w, i) => (groupStart + i === activeIdx ? w * 1.12 : w));
    return { sw, ws: ws2, tw: ws2.reduce((a, b) => a + b, 0) + sw * (group.length - 1) };
  };
  let m = measure();
  const maxW = width * 0.88;
  if (m.tw > maxW) {
    fontSize = Math.floor(fontSize * (maxW / m.tw));
    ctx.font = `900 ${fontSize}px "Inter", "Segoe UI", system-ui, sans-serif`;
    ctx.lineWidth = Math.max(6, Math.round(fontSize * 0.22));
    m = measure();
  }
  const spaceW = m.sw;
  const widths = m.ws;
  const totalW = m.tw;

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
    const base = widths[idx] / scale; // unscaled glyph width
    ctx.translate(x + widths[idx] / 2, y);
    ctx.scale(scale, scale);
    ctx.strokeStyle = strokeColor;
    ctx.strokeText(label, -base / 2, 0);
    ctx.fillStyle = isCurrent ? accentColor : textColor;
    ctx.fillText(label, -base / 2, 0);
    ctx.restore();

    x += widths[idx] + spaceW;
  });

  ctx.restore();
}
