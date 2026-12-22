// Video formats. One storyboard, any format: write "format": "16:9" in the storyboard, or pass --format 16:9 to snapshot / build-preview / render.
// w x h = what the engine draws, outW x outH = the MP4. The camera keeps its height, so wider formats show more of the set at the sides.
export const FORMATS = {
  '9:16': { w: 720, h: 1280, outW: 1080, outH: 1920 },
  '16:9': { w: 1280, h: 720, outW: 1920, outH: 1080 },
  '1:1': { w: 960, h: 960, outW: 1080, outH: 1080 },
  '4:5': { w: 864, h: 1080, outW: 1080, outH: 1350 },
};

/** { id, w, h, outW, outH }. "resolution" / "exportResolution" still win when no other format is asked for. */
export function formatOf(sb = {}, override = null) {
  const id = String(override || sb.format || '9:16').replace(/x/i, ':'), f = FORMATS[id];
  if (!f) throw new Error(`Format "${id}" tidak ada. Pilihan: ${Object.keys(FORMATS).join(', ')}`);
  const own = !override || id === String(sb.format || '9:16').replace(/x/i, ':');
  const [w, h] = (own && sb.resolution) || [f.w, f.h], [outW, outH] = (own && sb.exportResolution) || [f.outW, f.outH];
  return { id, w, h, outW, outH };
}
