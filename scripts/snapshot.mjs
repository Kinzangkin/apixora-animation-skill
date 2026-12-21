#!/usr/bin/env node
/**
 * Look before you ship. Renders one frame per scene into a contact sheet and measures exposure.
 *   node scripts/snapshot.mjs projects/<slug> [--at 3.5,12,60]
 * Exit code 1 when a scene is over- or underexposed for its lighting preset.
 */
import fs from 'node:fs';
import path from 'node:path';
import { startServer, loadProject, openStudio } from './lib.mjs';
import { sceneAt, totalDuration } from '../src/engine/timeline.js';

const { dir, storyboard, timings } = loadProject(process.argv[2] || 'projects/demo-city');
const atIdx = process.argv.indexOf('--at');
const total = totalDuration(storyboard, timings);
let times;
if (atIdx > 0) times = process.argv[atIdx + 1].split(',').map(Number);
else {
  times = []; let t = 0;
  while (t < total) { const s = sceneAt(storyboard, timings, t); if (times.length && s.index === times.last) break;
    times.last = s.index; times.push(s.start + (s.end - s.start) * 0.55); t = s.end + 1e-3; }
}

// Mean luma limits (0-255). Night must look like night.
const LIMITS = { pitch_dark: [3, 60], room_dark: [6, 95], storm_night: [8, 95], coastal_night: [18, 120], room_warm: [18, 135], village_night: [18, 125], firefly_climax: [22, 140], neon_night: [18, 135], golden_hour: [50, 185], vibrant_day: [70, 205], timelapse: [15, 205] };
const w = 360, h = 640;
const { server, port } = await startServer();
let bad = 0, studio;
try {
  studio = await openStudio({ port, w: 720, h: 1280, storyboard, timings });
  const { page } = studio;
  const rows = [];
  await page.evaluate(({ n, w, h }) => {
    const cols = Math.min(4, n), c = document.createElement('canvas');
    c.width = cols * w; c.height = Math.ceil(n / cols) * h; window.__sheet = c; window.__cols = cols;
  }, { n: times.length, w, h });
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
      return { mean: sum / (d.length / 4), white: (100 * white) / (d.length / 4) };
    }, { t: times[i], i, w, h });
    const light = scene.lighting || storyboard.lighting || 'golden_hour';
    const [lo, hi] = LIMITS[light] || [10, 205];
    const problem = m.mean > hi ? 'TOO BRIGHT' : m.mean < lo ? 'TOO DARK' : m.white > 4 ? 'BLOWN WHITES' : '';
    if (problem) bad++;
    rows.push(`${times[i].toFixed(1).padStart(6)}s  ${String(scene.id).padEnd(20)} ${light.padEnd(15)} luma ${m.mean.toFixed(0).padStart(3)} (${lo}-${hi})  white ${m.white.toFixed(1)}%  ${problem || 'ok'}`);
  }
  const url = await page.evaluate(() => window.__sheet.toDataURL('image/jpeg', 0.92));
  const out = path.join(dir, 'output', 'contact_sheet.jpg');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
  console.log(rows.join('\n'));
  console.log(`\nContact sheet: ${out}\nOPEN IT AND LOOK: silhouettes, cropping, floating feet, unreadable captions. Numbers cannot judge those.`);
} finally { await studio?.browser.close(); server.close(); }
process.exit(bad ? 1 : 0);
