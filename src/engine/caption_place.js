// Where do the captions go? One position per scene (so they never hop around), chosen where they cover the characters least.
// Used by the player, so preview, snapshot, phone studio and MP4 always agree.
import { evaluateFrame, sceneSpans } from './timeline.js';

// Centre of the caption line as a fraction of the height. First = favourite. Portrait keeps clear of the app buttons and tabs.
export const CAPTION_SLOTS = { portrait: [0.77, 0.81, 0.118], tall: [0.84, 0.89, 0.10], square: [0.86, 0.91, 0.09], landscape: [0.88, 0.92, 0.09] };
const NAMED = { bawah: 0, atas: 2 };

export function captionSlots(w, h) {
  const a = w / h;
  return CAPTION_SLOTS[a < 0.7 ? 'portrait' : a < 0.9 ? 'tall' : a < 1.2 ? 'square' : 'landscape'];
}

/** Share of the caption box covered by characters (0..1), and the same for faces. subjects = renderer.measure(...) cells in 0..1 screen space. */
export function coverage(subjects, y, { halfW = 0.40, halfH = 0.032 } = {}) {
  const area = 4 * halfW * halfH;
  let body = 0, face = 0;
  for (const c of subjects) {
    const ox = Math.min(c.x + c.w, 0.5 + halfW) - Math.max(c.x, 0.5 - halfW), oy = Math.min(c.y + c.h, y + halfH) - Math.max(c.y, y - halfH);
    if (ox > 0 && oy > 0) { body += ox * oy; if (c.face) face += ox * oy; }
  }
  return { body: Math.min(1, body / area), face: Math.min(1, face / area) };
}

/** Cheapest slot over a few moments of the scene. A face costs far more than a leg; a small gain is not worth leaving the favourite spot. */
export function chooseSlot(samples, slots, box) {
  let best = null;
  slots.forEach((y, i) => {
    const c = samples.map((s) => coverage(s, y, box)), avg = (k) => c.reduce((a, v) => a + v[k], 0) / Math.max(1, c.length);
    const cost = avg('body') + avg('face') * 6 + [0, 0.02, 0.05][i];
    if (!best || cost < best.cost - 1e-6) best = { y, index: i, cost, body: avg('body'), face: avg('face') };
  });
  return best;
}

export function createCaptionPlacer(renderer, w, h) {
  const cache = new Map(), slots = captionSlots(w, h), halfH = (Math.min(w, h) * 0.058 * 0.65 + 8) / h;
  const box = { halfW: Math.min(0.42, (0.36 * Math.min(w, h)) / w + 0.04), halfH };
  /** { y, body, face }: body/face = share of the caption box that lies over a character, for QA */
  return (sb, tm, index) => {
    if (cache.has(index)) return cache.get(index);
    const { start, end } = sceneSpans(sb, tm)[index], scene = sb.scenes[index];
    const samples = [0.08, 0.3, 0.55, 0.8, 0.95].map((p) => renderer.measure(evaluateFrame(sb, tm, start + (end - start) * p, index)));
    const want = scene.caption ?? sb.captionStyle?.position;
    const list = typeof want === 'number' ? [want] : want in NAMED ? [slots[NAMED[want]]] : slots;
    const slot = chooseSlot(samples, list, box);
    cache.set(index, slot);
    return slot;
  };
}
