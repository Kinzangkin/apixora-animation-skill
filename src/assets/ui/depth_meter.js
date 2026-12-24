// Small counter at the top left: how deep are we now? Storyboard: "kedalaman": "10>30" (metres, animated inside the scene).
export const depthText = (m) => (m < 1000 ? `${Math.round(m).toLocaleString('id-ID')} m` : `${(m / 1000).toLocaleString('id-ID', { minimumFractionDigits: m < 100000 ? 1 : 0, maximumFractionDigits: m < 100000 ? 1 : 0 })} km`);

export function drawDepthMeter(ctx, W, H, metres, spin = 0, water = false) {
  const u = Math.min(W, H) / 720, h = 58 * u, x = 34 * u, y = H * (H > W ? 0.175 : 0.06), r = h / 2;
  ctx.save();
  ctx.font = `800 ${Math.round(31 * u)}px "Inter", "Segoe UI", system-ui, sans-serif`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  const text = depthText(metres), w = h + 14 * u + ctx.measureText(text.replace(/\d/g, '0')).width + 26 * u; // fixed digit width: the pill does not jitter
  ctx.fillStyle = 'rgba(12,16,34,0.74)'; ctx.beginPath(); ctx.roundRect(x, y - r, w, h, r); ctx.fill();
  // Drill tip whose thread slides while the number changes
  ctx.translate(x + r, y); ctx.fillStyle = '#f2b632'; ctx.beginPath(); ctx.arc(0, 0, r - 5 * u, 0, Math.PI * 2); ctx.fill();
  if (water) { // under water: a drop with a sinking wave instead of a drill
    ctx.beginPath(); ctx.moveTo(0, -18 * u); ctx.bezierCurveTo(5 * u, -9 * u, 13 * u, -2 * u, 13 * u, 5 * u); ctx.arc(0, 5 * u, 13 * u, 0, Math.PI); ctx.bezierCurveTo(-13 * u, -2 * u, -5 * u, -9 * u, 0, -18 * u); ctx.closePath(); ctx.save(); ctx.fillStyle = '#123a5c'; ctx.fill(); ctx.clip(); ctx.strokeStyle = '#7fe3f2'; ctx.lineWidth = 3.4 * u; ctx.beginPath(); for (let i = -7; i <= 7; i++) ctx.lineTo(i * 2.2 * u, (6 + Math.sin(i * 0.8 + spin * 3) * 2.6) * u); ctx.stroke(); ctx.restore();
  } else { ctx.beginPath(); ctx.moveTo(-13 * u, -13 * u); ctx.lineTo(13 * u, -13 * u); ctx.lineTo(0, 18 * u); ctx.closePath(); ctx.save(); ctx.fillStyle = '#1a2036'; ctx.fill(); ctx.clip();
  ctx.strokeStyle = '#f2b632'; ctx.lineWidth = 3.4 * u; for (let i = -2; i < 5; i++) { const k = (i + (((spin % 1) + 1) % 1)) * 9 * u - 13 * u; ctx.beginPath(); ctx.moveTo(-15 * u, k + 5 * u); ctx.lineTo(15 * u, k - 4 * u); ctx.stroke(); }
  ctx.restore(); }
  ctx.restore();
  ctx.save(); ctx.font = `800 ${Math.round(31 * u)}px "Inter", "Segoe UI", system-ui, sans-serif`; ctx.textBaseline = 'middle'; ctx.fillStyle = '#ffffff'; ctx.fillText(text, x + h + 14 * u, y + 2 * u); ctx.restore();
}
