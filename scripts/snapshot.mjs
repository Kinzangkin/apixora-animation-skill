#!/usr/bin/env node
/**
 * Look before you ship. Renders one frame per scene into a contact sheet and measures exposure.
 *   node scripts/snapshot.mjs projects/<slug> [--at 3.5,12,60] [--shots id1,id2] [--format 16:9] [--all] [--cepat] [--bagian 2/4]
 * Long films: run the parts at the same time, e.g. --cepat --bagian 1/4 & ... & wait. Each part writes contact_sheet_bagianN.jpg.
 * Prints only the problems (use --all for every line). --shots checks just the scenes you edited.
 * Also reports scenes where the caption still covers a face.
 * Exit code 1 when a scene is over- or underexposed for its lighting preset.
 */
import fs from 'node:fs';
import path from 'node:path';
import { startServer, loadProject, openStudio } from './lib.mjs';
import { formatOf } from '../src/engine/format.js';
import { sceneAt, sceneSpans, totalDuration } from '../src/engine/timeline.js';
import { LIGHTING_PRESETS } from '../src/assets/lighting/presets.js';

const { dir, storyboard, timings } = loadProject(process.argv[2] || 'projects/demo-city');
const part = process.argv.includes('--bagian') ? process.argv[process.argv.indexOf('--bagian') + 1].split('/').map(Number) : null; // 2/4 = second quarter of the frames
if (process.argv.includes('--cepat')) delete storyboard.resolution; // default render size is plenty for thumbnails
const asked = process.argv.includes('--format') ? process.argv[process.argv.indexOf('--format') + 1] : null, size = formatOf(storyboard, asked);
const atIdx = process.argv.indexOf('--at');
const total = totalDuration(storyboard, timings), spans = sceneSpans(storyboard, timings);
const middle = ({ start, end }) => start + (end - start) * 0.55;
let times;
if (atIdx > 0) times = process.argv[atIdx + 1].split(',').map(Number);
else if (process.argv.includes('--shots')) {
  const ids = (process.argv[process.argv.indexOf('--shots') + 1] || '').split(',').filter(Boolean), all = storyboard.scenes.map((x) => x.id);
  const missing = ids.filter((id) => !all.includes(id));
  if (!ids.length || missing.length) { console.error(`${missing.length ? `Tidak ada adegan dengan id "${missing.join('", "')}"` : '--shots butuh id adegan'}. Pakai "id" adegan, bukan nama shot. Tersedia: ${all.join(', ')}`); process.exit(1); }
  times = ids.map((id) => middle(spans[all.indexOf(id)]));
} else times = spans.filter((s) => s.start < total && s.end > s.start).map(middle);

if (part) times = times.slice(Math.floor(((part[0] - 1) * times.length) / part[1]), Math.floor((part[0] * times.length) / part[1]));

// Mean luma limits (0-255). Night must look like night.
const LIMITS = { pitch_dark: [3, 60], room_dark: [6, 95], storm_night: [8, 95], coastal_night: [12, 135], room_warm: [18, 145], room_storm: [14, 140], village_night: [18, 132], firefly_climax: [22, 150], neon_night: [18, 135], golden_hour: [50, 185], vibrant_day: [70, 205], timelapse: [15, 205] };
const w = Math.round((times.length > 12 ? 225 : 360) * Math.max(1, (size.w / size.h) * 1.2)), h = Math.round((w * size.h) / size.w), perRow = size.w > size.h ? (times.length > 12 ? 5 : 3) : times.length > 12 ? 8 : 4;
const { server, port } = await startServer();
let bad = 0, studio;
try {
  studio = await openStudio({ port, w: size.w, h: size.h, storyboard, timings });
  const { page } = studio;
  const rows = [];
  await page.evaluate(({ n, w, h, perRow }) => {
    const cols = Math.min(perRow, n), c = document.createElement('canvas');
    c.width = cols * w; c.height = Math.ceil(n / cols) * h; window.__sheet = c; window.__cols = cols;
  }, { n: times.length, w, h, perRow });
  for (let i = 0; i < times.length; i++) {
    const { scene } = sceneAt(storyboard, timings, times[i]);
    const m = await page.evaluate(({ t, i, w, h }) => {
      window.__renderAtTime(t);
      const x = window.__sheet.getContext('2d'), ox = (i % window.__cols) * w, oy = Math.floor(i / window.__cols) * h;
      x.drawImage(document.getElementById('gl'), ox, oy, w, h);
      const d = x.getImageData(ox, oy, w, h).data;
      let sum = 0, white = 0;
      for (let k = 0; k < d.length; k += 4) { sum += 0.299 * d[k] + 0.587 * d[k + 1] + 0.114 * d[k + 2]; if (Math.min(d[k], d[k + 1], d[k + 2]) > 248) white++; }
      x.drawImage(document.getElementById('ui'), ox, oy, w, h);
      return { cap: window.__captionAt(t), mean: sum / (d.length / 4), white: (100 * white) / (d.length / 4) };
    }, { t: times[i], i, w, h });
    const light = scene.lighting || storyboard.lighting || 'golden_hour';
    let [lo, hi] = LIMITS[light] || LIGHTING_PRESETS[light]?.luma || [10, 205];
    if (scene.sceneProps?.dark) lo = Math.min(lo, 5); // the sun is switched off in this scene
    const problem = m.mean > hi ? 'TOO BRIGHT' : m.mean < lo ? 'TOO DARK' : m.white > 6 ? 'BLOWN WHITES' : '';
    const covered = m.cap && m.cap.face > 0.12 ? `teks menutupi wajah ${Math.round(m.cap.face * 100)}% (pindahkan tokoh/kamera, atau "caption": "atas")` : '';
    if (problem) bad++;
    rows.push(`${times[i].toFixed(1).padStart(6)}s  ${String(scene.id).padEnd(20)} ${light.padEnd(15)} luma ${m.mean.toFixed(0).padStart(3)} (${lo}-${hi})  white ${m.white.toFixed(1)}%  ${problem || covered || 'ok'}`);
  }
  const url = await page.evaluate(() => window.__sheet.toDataURL('image/jpeg', 0.92));
  const out = path.join(dir, 'output', `contact_sheet${asked ? `_${size.id.replace(':', 'x')}` : ''}${part ? `_bagian${part[0]}` : ''}.jpg`);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
  const show = process.argv.includes('--all') ? rows : rows.filter((r) => !r.endsWith(' ok'));
  if (show.length) console.log(show.join('\n'));
  console.log(`${rows.length - bad}/${rows.length} exposure ok. LOOK AT: ${path.relative(process.cwd(), out)} (cropping, poses, captions, similar neighbours)`);
} finally { await studio?.browser.close(); server.close(); }
process.exit(bad ? 1 : 0);
