#!/usr/bin/env node
// YouTube channel banner from the studio's own world and cast -> branding/youtube_banner.png (2560x1440).
// Everything that matters sits in the 1546x423 centre (phones); computers show the full 2560x423 strip; TVs show it all.
//   node scripts/make_banner.mjs            edit CAST / texts below, then run again
import fs from 'node:fs';
import path from 'node:path';
import { repoRoot, startServer, openStudio } from './lib.mjs';
import { expandStoryboard } from '../src/engine/timeline.js';

const TAGLINE = 'Cerita & sains dalam animasi';
// character, pose, x of the feet, y of the feet, height, turned left
const CAST = [
  ['petani_muda', 'proud', 128, 1225, 900], ['robot_ladang', 'wave', 385, 1190, 960], ['bocah_sekolah', 'cheer', 645, 1240, 1080],
  ['penjelajah', 'wave', 1922, 1245, 920, 1], ['ibu_hijab', 'happy', 2178, 1190, 925, 1], ['bori', 'happy', 2430, 1235, 800, 1],
];
const out = path.join(repoRoot, 'branding'); fs.mkdirSync(out, { recursive: true });
const { server, port } = await startServer();
const shoot = async (w, h, scene) => {
  const { browser, page } = await openStudio({ port, w, h, timings: null, storyboard: expandStoryboard({ title: 'banner', character: 'bocah_sekolah', resolution: [w, h], scenes: [{ id: 'a', start: 0, end: 6, ...scene }] }) });
  try { await page.evaluate(() => window.__renderAtTime(3)); return `data:image/png;base64,${(await page.locator('#stage').screenshot({ type: 'png' })).toString('base64')}`; } finally { await browser.close(); }
};
try {
  const [bg, sun] = await Promise.all([
    shoot(2560, 1440, { shot: 'dt_jam12', camera: { from: [-0.5, 1.7, 13.5], to: [-0.5, 1.7, 13.5], lookFrom: [-0.5, 4.5, -3], lookTo: [-0.5, 4.5, -3], lensMm: 27 } }),
    shoot(1000, 1000, { shot: 'as_matahari' }),
  ]);
  const { browser, page } = await openStudio({ port, w: 2560, h: 1440, timings: null, storyboard: expandStoryboard({ title: 'b', character: 'bocah_sekolah', scenes: [{ id: 'a', start: 0, end: 1, shot: 'dt_wide' }] }) });
  try {
    const cast = await page.evaluate(async (CAST) => {
      const { CHARACTERS } = await import('/src/engine/renderer.js');
      return CAST.map(([id, pose, , , h]) => {
        const k = (h * 1.5) / 768, c = document.createElement('canvas'); c.width = 512 * k; c.height = 768 * k;
        const x = c.getContext('2d'); x.scale(k, k); CHARACTERS[id](x, 1.2, pose, {}, 0); return c.toDataURL();
      });
    }, CAST);
    const font = fs.readFileSync(path.join(repoRoot, 'src/assets/fonts/baloo2-800-latin.woff2')).toString('base64');
    await page.setContent(`<style>
@font-face{font-family:B;src:url(data:font/woff2;base64,${font})}
*{margin:0;box-sizing:border-box}body{width:2560px;height:1440px;overflow:hidden;position:relative;background:#040a2a;font-family:B}
.bg,.bg{height:1452px}.veil{position:absolute;inset:0;width:2560px;height:1440px}
.bg{height:1452px}.veil{background:radial-gradient(ellipse 900px 420px at 1410px 690px,rgba(255,150,40,.30),rgba(255,120,30,.10) 50%,transparent 75%),radial-gradient(ellipse 430px 60px at 1262px 874px,rgba(3,8,30,.7),transparent),linear-gradient(transparent 62%,rgba(3,8,30,.35))}
.c{position:absolute;filter:drop-shadow(0 0 3px rgba(255,205,140,.95)) drop-shadow(0 0 14px rgba(255,170,90,.35)) drop-shadow(0 6px 18px rgba(2,6,28,.55))}.sh{position:absolute;height:46px;border-radius:50%;background:radial-gradient(closest-side,rgba(0,4,18,.7),transparent)}
.t{position:absolute;left:-20px;width:2560px;text-align:center;line-height:1;white-space:nowrap}
#n{top:548px;font-size:226px;color:#fff3d6;text-shadow:0 5px 0 #e8892b,0 10px 0 #b85a17,0 16px 30px rgba(2,6,28,.75);letter-spacing:2px;display:flex;justify-content:center;align-items:flex-start}
#o{width:178px;height:178px;margin:14px 5px 0 7px;border-radius:50%;background:url(${sun}) 50% 47.5%/296px;box-shadow:0 0 34px 8px #ffb53c,0 0 110px 34px rgba(255,132,30,.65)}
#a{top:752px;font-size:86px;letter-spacing:24px;text-indent:24px;color:#ffc845;text-shadow:0 5px 0 #7c3a10,0 10px 22px rgba(2,6,28,.8)}
#g{top:850px;font-size:46px;color:#fff;letter-spacing:.5px;text-shadow:0 3px 14px #040a2a,0 0 6px #040a2a}
</style><img class=bg src="${bg}"><div class=veil></div>
${CAST.map(([, , x, y, h, l], i) => `<div class=sh style="left:${x - h * 0.24}px;width:${h * 0.48}px;top:${y - 30}px"></div><img class=c src="${cast[i]}" style="height:${h}px;left:${x - h / 3}px;top:${y - h}px;${l ? 'transform:scaleX(-1)' : ''}">`).join('')}
<div class=t id=n>APIX<i id=o></i>RA</div><div class=t id=a>ANIMATION</div><div class=t id=g>${TAGLINE.replace('&', '&amp;')}</div>`);
    await page.evaluate(() => document.fonts.ready.then(() => Promise.all([...document.images].map((i) => i.decode()))));
    await page.screenshot({ path: path.join(out, 'youtube_banner.png') });
  } finally { await browser.close(); }
} finally { server.close(); }
console.log('branding/youtube_banner.png');
