// Reusable TikTok / IG Reels Dynamic Word-Highlighted Captions Overlay
// style.y = centre of the line (0..1 of the height), chosen per scene by src/engine/caption_place.js.

export function drawTikTokCaption(ctx, width, height, words, currentSec, style = {}) {
  if (!words || words.length === 0) return;

  let fontSize = style.fontSize || Math.round(Math.min(width, height) * 0.066);
  const accentColor = style.accentColor || '#ffca28';
  const textColor = style.textColor || '#ffffff';
  const strokeColor = style.strokeColor || '#0f172a';
  const wordsPerGroup = style.wordsPerGroup || (width > height ? 6 : 4);

  // Find active word index
  let activeIdx = -1;
  for (let i = 0; i < words.length; i++) {
    if (currentSec >= words[i].start && currentSec <= words[i].end + 0.15) {
      activeIdx = i;
      break;
    }
  }
  if (activeIdx === -1) return;

  // Group by meaning and width: new group after a sentence end, or when the line would get too long
  const maxChars = style.maxChars || (width > height ? 34 : 20);
  let groupStart = 0, chars = 0;
  for (let i = 0; i <= activeIdx; i++) {
    const len = words[i].word.length;
    const sentenceEnd = i > 0 && /[.!?]["”']?$/.test(words[i - 1].word);
    if (i > 0 && (sentenceEnd || i - groupStart >= wordsPerGroup || chars + len + 1 > maxChars)) { groupStart = i; chars = 0; }
    chars += len + 1;
  }
  let groupEnd = groupStart + 1;
  chars = words[groupStart].word.length + 1;
  while (groupEnd < words.length && groupEnd - groupStart < wordsPerGroup && !/[.!?]["”']?$/.test(words[groupEnd - 1].word) && chars + words[groupEnd].word.length + 1 <= maxChars) chars += words[groupEnd++].word.length + 1;
  const group = words.slice(groupStart, groupEnd);

  ctx.save();
  ctx.font = `900 ${fontSize}px "Inter", "Segoe UI", system-ui, sans-serif`;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(4, Math.round(fontSize * 0.26));

  const measure = () => {
    // The active word is drawn 1.12x with a thick outline, so the gap must be wider than a normal space
    const gap = Math.max(ctx.measureText(' ').width, fontSize * 0.55);
    const w = group.map((g) => ctx.measureText(g.word.toUpperCase()).width);
    return { gap, w, total: w.reduce((a, b) => a + b, 0) + gap * (group.length - 1) };
  };
  let m = measure();
  // Long Indonesian words ("MENERTAWAKANNYA") must shrink to fit, never run off the screen
  const maxW = width * 0.84;
  if (m.total > maxW) {
    fontSize = Math.floor(fontSize * (maxW / m.total));
    ctx.font = `900 ${fontSize}px "Inter", "Segoe UI", system-ui, sans-serif`;
    ctx.lineWidth = Math.max(4, Math.round(fontSize * 0.26));
    m = measure();
  }
  const { gap: spaceW, w: widths, total: totalW } = m;

  const y = Math.round(height * (style.y ?? 0.77));
  let x = (width - totalW) / 2;

  // No backdrop box (the user's choice): a thick outline plus a soft drop shadow keeps the text readable on bright and dark scenes
  const shadow = (on) => { ctx.shadowColor = on ? 'rgba(4, 8, 20, 0.75)' : 'transparent'; ctx.shadowBlur = on ? fontSize * 0.30 : 0; ctx.shadowOffsetY = on ? fontSize * 0.08 : 0; };

  group.forEach((w, idx) => {
    const label = w.word.toUpperCase();
    const isCurrent = groupStart + idx === activeIdx;
    // Long words grow less, so they never touch their neighbours
    const scale = isCurrent ? 1 + Math.min(0.12, (spaceW * 0.5) / widths[idx]) : 1.0;

    ctx.save();
    ctx.translate(x + widths[idx] / 2, y);
    ctx.scale(scale, scale);
    ctx.strokeStyle = strokeColor;
    shadow(true);
    ctx.strokeText(label, -widths[idx] / 2, 0);
    shadow(false);
    ctx.fillStyle = isCurrent ? accentColor : textColor;
    ctx.fillText(label, -widths[idx] / 2, 0);
    ctx.restore();

    x += widths[idx] + spaceW;
  });

  ctx.restore();
}
