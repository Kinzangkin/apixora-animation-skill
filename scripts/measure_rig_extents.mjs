#!/usr/bin/env node
// Measures the real drawn extents of every pose of a 2D JS character rig
// (alpha bounding box over a few animation phases) and writes them as world
// units so scripts/qa_framing.mjs can check framing exactly.
// Usage: node scripts/measure_rig_extents.mjs  (writes src/assets/characters/rig_extents.json)
import { build } from 'esbuild';
import { chromium } from 'playwright';
import fs from 'node:fs';

const RIGS = [{ id: 'farmer_darmo', module: './src/assets/characters/farmer_darmo.js', fn: 'drawFarmer',
  canvas: [768, 896], moods: ['calm_smile', 'proud', 'point', 'wink', 'worried', 'amazed', 'wise', 'wave', 'scoop', 'spraying', 'skeptic',
    'walk', 'walk_sack', 'plant', 'sow', 'harvest', 'inspect', 'back_idle', 'back_walk'] }];
const UNITS_PER_PX = 2.28 / 768; // engine scale: 768px sprite height = 2.28 world units

const out = {};
const browser = await chromium.launch().catch(() => chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium' }));
const page = await browser.newPage();
for (const rig of RIGS) {
  const res = await build({ entryPoints: [rig.module], bundle: true, write: false, format: 'iife', globalName: 'RIG' });
  await page.setContent('<html><body></body></html>');
  await page.addScriptTag({ content: res.outputFiles[0].text });
  const ext = await page.evaluate(({ fn, canvas, moods }) => {
    const c = document.createElement('canvas'); c.width = canvas[0]; c.height = canvas[1];
    const ctx = c.getContext('2d', { willReadFrequently: true });
    const r = {};
    for (const mood of moods) {
      let minX = 1e9, maxX = -1e9, minY = 1e9;
      for (let t = 0; t < 4; t += 0.25) {
        window.RIG[fn](ctx, t, mood, {}, 0.5);
        const d = ctx.getImageData(0, 0, c.width, c.height).data;
        for (let y = 0; y < c.height; y += 2) for (let x = 0; x < c.width; x += 2) {
          if (d[(y * c.width + x) * 4 + 3] > 20) { if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; }
        }
      }
      r[mood] = { left: minX - c.width / 2, right: maxX - c.width / 2, top: c.height - minY, clipped: minX <= 1 || maxX >= c.width - 2 || minY <= 1 };
    }
    return r;
  }, rig);
  out[rig.id] = Object.fromEntries(Object.entries(ext).map(([m, e]) => [m, {
    left: +(e.left * UNITS_PER_PX).toFixed(3), right: +(e.right * UNITS_PER_PX).toFixed(3), top: +(e.top * UNITS_PER_PX).toFixed(3), clipped: e.clipped,
  }]));
  for (const [m, e] of Object.entries(ext)) if (e.clipped) console.log(`WARNING ${rig.id}/${m} touches the sprite canvas edge -> widen canvas`);
}
await browser.close();
fs.writeFileSync('src/assets/characters/rig_extents.json', JSON.stringify(out, null, 1) + '\n');
console.log(JSON.stringify(out));
