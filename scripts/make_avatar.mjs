#!/usr/bin/env node
// Channel profile picture, matches scripts/make_banner.mjs -> branding/foto_profil.png (1024x1024, safe for a round crop).
import fs from 'node:fs';
import path from 'node:path';
import { repoRoot, startServer, openStudio } from './lib.mjs';
import { expandStoryboard } from '../src/engine/timeline.js';

const out = path.join(repoRoot, 'branding'); fs.mkdirSync(out, { recursive: true });
const { server, port } = await startServer();
try {
  const { browser, page } = await openStudio({ port, w: 1300, h: 1300, timings: null, storyboard: expandStoryboard({ title: 'a', character: 'bocah_sekolah', resolution: [1300, 1300], scenes: [{ id: 'a', start: 0, end: 6, shot: 'as_matahari' }] }) });
  try {
    await page.evaluate(() => window.__renderAtTime(3));
    const sun = (await page.locator('#stage').screenshot({ type: 'png' })).toString('base64');
    const font = fs.readFileSync(path.join(repoRoot, 'src/assets/fonts/baloo2-800-latin.woff2')).toString('base64');
    const stars = Array.from({ length: 46 }, (_, i) => { const a = i * 2.39996, r = 425 + ((i * 53) % 270); return `<circle cx="${512 + Math.cos(a) * r}" cy="${512 + Math.sin(a) * r}" r="${2 + (i % 4)}" fill="#fff" opacity="${0.55 + (i % 3) * 0.2}"/>`; }).join('');
    await page.setViewportSize({ width: 1024, height: 1024 });
    await page.setContent(`<style>@font-face{font-family:B;src:url(data:font/woff2;base64,${font})}*{margin:0}svg{display:block}</style>
<svg width="1024" height="1024" viewBox="0 0 1024 1024"><defs>
<radialGradient id="g"><stop offset=".80" stop-color="#ffb02e"/><stop offset=".87" stop-color="#ff7a1c" stop-opacity=".55"/><stop offset="1" stop-color="#ff5a1c" stop-opacity="0"/></radialGradient>
<clipPath id="c"><circle cx="512" cy="512" r="405"/></clipPath></defs>
<rect width="1024" height="1024" fill="#071038"/>${stars}<circle cx="512" cy="512" r="505" fill="url(#g)"/>
<image id="s" href="data:image/png;base64,${sun}" x="${512 - 650 * 1.08}" y="${512 - 630 * 1.08}" width="1404" height="1404" clip-path="url(#c)"/>
<circle cx="512" cy="512" r="405" fill="none" stroke="#fff3d6" stroke-width="16"/>
<g font-family="B" font-size="760" text-anchor="middle" stroke-linejoin="round"><text x="512" y="757" fill="#b8480f" stroke="#b8480f" stroke-width="8" transform="translate(0 16)">A</text><text x="512" y="757" fill="#0b1445" stroke="#0b1445" stroke-width="8">A</text></g></svg>`);
    await page.evaluate(async () => { await document.fonts.load('100px B', 'A'); await document.fonts.ready; await document.querySelector('#s').decode?.(); });
    await page.screenshot({ path: path.join(out, 'foto_profil.png') });
  } finally { await browser.close(); }
} finally { server.close(); }
console.log('branding/foto_profil.png');
