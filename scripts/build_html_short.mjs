#!/usr/bin/env node
/**
 * Build a single-file, offline HTML video player for a project (no MP4 render needed).
 * Bundles projects/<slug>/app.js (+ engine/assets) with esbuild, inlines it into index.html,
 * and embeds output/narasi.mp3 + output/timings.json when present.
 *
 * Usage: node scripts/build_html_short.mjs projects/padi-subur
 * Output: projects/<slug>/dist/<slug>.html
 */
import fs from 'node:fs';
import path from 'node:path';
import { build } from 'esbuild';

const repoRoot = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const projDir = path.resolve(repoRoot, process.argv[2] || 'projects/padi-subur');
const slug = path.basename(projDir);

const res = await build({
  entryPoints: [path.join(projDir, 'app.js')],
  bundle: true,
  format: 'iife',
  minify: true,
  write: false,
  target: ['chrome100', 'safari16', 'firefox110'],
  loader: { '.json': 'json', '.woff2': 'dataurl', '.jpg': 'dataurl', '.png': 'dataurl', '.mp3': 'dataurl' },
});
let js = res.outputFiles[0].text;

let embed = '';
const audio = path.join(projDir, 'output', 'narasi.mp3');
const timings = path.join(projDir, 'output', 'timings.json');
if (fs.existsSync(audio) && fs.existsSync(timings)) {
  const b64 = fs.readFileSync(audio).toString('base64');
  embed =
    `<script>window.__EMBED_TIMINGS=${fs.readFileSync(timings, 'utf-8').trim()};` +
    `window.__EMBED_AUDIO="data:audio/mpeg;base64,${b64}";</script>\n`;
}

const html = fs
  .readFileSync(path.join(projDir, 'index.html'), 'utf-8')
  .replace('<script type="module" src="./app.js"></script>', () => `${embed}<script>${js.replace(/<\/script/g, '<\\/script')}</script>`);

const outDir = path.join(projDir, 'dist');
fs.mkdirSync(outDir, { recursive: true });
const out = path.join(outDir, `${slug}.html`);
fs.writeFileSync(out, html);
console.log(`[HTML] ${path.relative(repoRoot, out)} (${(html.length / 1024 / 1024).toFixed(2)} MB, audio ${embed ? 'embedded' : 'not embedded'})`);
