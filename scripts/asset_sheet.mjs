#!/usr/bin/env node
/**
 * SEE the library before choosing or building assets. One labelled image per call, in output/assets/.
 *   npm run -s assets -- tokoh                 every character: front, side, back, two poses
 *   npm run -s assets -- tokoh petani_muda     one character in every pose
 *   npm run -s assets -- properti [group|id]   every prop from src/assets/props
 *   npm run -s assets -- <world id>            every shot of that world
 *   npm run -s assets -- <world id> shot1,shot2 --di .1,.5,.9   movement: the same shots at several moments (0..1)
 */
import fs from 'node:fs';
import path from 'node:path';
import { repoRoot, startServer, openStudio } from './lib.mjs';
import { SHOT_PACKS } from '../src/assets/shots.js';
import { PEOPLE } from '../src/assets/characters/people.js';
import { PERSON_POSES } from '../src/assets/characters/person_rig.js';
import { PROPS } from '../src/assets/props/index.js';

const args = process.argv.slice(2), di = args.includes('--di') ? args.splice(args.indexOf('--di'), 2)[1].split(',').map(Number) : null, [mode, pick] = args;
const usage = `Pemakaian: npm run -s assets -- tokoh [id] | properti [grup/id] | <${Object.keys(SHOT_PACKS).join(' | ')}>`;
let jobs;
if (mode === 'tokoh') {
  if (pick && !PEOPLE[pick]) fail(`Tokoh "${pick}" tidak ada: ${Object.keys(PEOPLE).join(', ')}`);
  jobs = pick
    ? Object.keys(PERSON_POSES).filter((p) => p !== 'base').map((pose) => ({ label: pose, id: pick, pose }))
    : Object.keys(PEOPLE).flatMap((id) => [['idle', 'front'], ['walk', 'side'], ['idle', 'back'], ['talk_open', 'front'], ['cheer', 'front']].map(([pose, facing]) => ({ label: `${id} ${pose === 'idle' ? facing : pose}`, id, pose, facing })));
} else if (mode === 'properti') {
  jobs = Object.entries(PROPS).filter(([id, p]) => !pick || id === pick || p.group === pick).map(([id, p]) => ({ label: id, id, size: p.size }));
  if (!jobs.length) fail(`Properti/grup "${pick}" tidak ada. Grup: ${[...new Set(Object.values(PROPS).map((p) => p.group))].join(', ')}. Id: ${Object.keys(PROPS).join(', ')}`);
} else if (SHOT_PACKS[mode]) {
  jobs = Object.entries(SHOT_PACKS[mode]).filter(([k]) => !pick || pick.split(',').includes(k)).flatMap(([k, s]) => (di || [null]).map((u) => ({ label: u === null ? k : `${k} ${u}`, shot: k, acting: s.acting, u })));
} else fail(usage);
function fail(m) { console.error(m); process.exit(1); }

const cols = di && SHOT_PACKS[mode] ? di.length : Math.min(jobs.length, mode === 'tokoh' ? (pick ? 10 : 10) : mode === 'properti' ? 7 : 5);
const [w, h] = mode === 'tokoh' ? [180, 285] : mode === 'properti' ? [250, 270] : [300, 533];
const storyboard = { captions: false, scenes: jobs.map((j, i) => ({ id: j.label, start: i * 3, end: i * 3 + 3, ...(j.shot && { shot: j.shot }) })) };
const { server, port } = await startServer();
let studio;
try {
  studio = await openStudio({ port, w: mode === 'properti' ? 500 : 540, h: mode === 'properti' ? 540 : 960, storyboard: j0(), timings: null });
  function j0() { return mode === 'tokoh' || mode === 'properti' ? { scenes: [{ start: 0, end: 1 }] } : storyboard; }
  const url = await studio.page.evaluate(async ({ jobs, mode, cols, w, h }) => {
    const sheet = document.createElement('canvas'), x = sheet.getContext('2d');
    sheet.width = cols * w; sheet.height = Math.ceil(jobs.length / cols) * h;
    x.fillStyle = '#8fb3d9'; x.fillRect(0, 0, sheet.width, sheet.height);
    const label = (t, ox, oy) => { x.font = '600 14px sans-serif'; x.fillStyle = 'rgba(10,14,30,.78)'; x.fillRect(ox, oy + h - 22, w, 22); x.fillStyle = '#fff'; x.fillText(t, ox + 6, oy + h - 7, w - 10); };
    let draw;
    if (mode === 'tokoh') {
      const { CHARACTERS } = await import('/src/engine/renderer.js');
      const c = Object.assign(document.createElement('canvas'), { width: 1024, height: 1536 }), g = c.getContext('2d'); g.scale(2, 2);
      draw = (j, ox, oy) => { CHARACTERS[j.id](g, 1.32, j.pose, { facing: j.facing || 'front', travel: 0.31 }, j.pose.startsWith('talk') ? 0.7 : 0); x.drawImage(c, ox, oy, w, (w * 1536) / 1024); };
    } else if (mode === 'properti') {
      const { ENVIRONMENTS, createStudioRenderer } = await import('/src/engine/renderer.js');
      const { createWorld } = await import('/src/assets/worlds/world.js');
      const c = Object.assign(document.createElement('canvas'), { width: w * 2, height: h * 2 });
      jobs.forEach((j) => { ENVIRONMENTS[`_${j.id}`] = (gl) => createWorld(gl, { id: j.id, build(b, place) { b.addBox(0, -0.44, 0, 80, 1, 80, [0.30, 0.36, 0.30], [0.95, 0, 0]); place(b, j.id, [0, 0], {}); } }); });
      const r = createStudioRenderer(c);
      draw = (j, ox, oy) => {
        const [sx, sy, sz] = j.size, R = Math.max(0.5, Math.hypot(sx, sy, sz) / 2), d = R * 3.6;
        r.renderFrame({ time: 1, environment: `_${j.id}`, lighting: 'vibrant_day', showCharacter: false, aperture: 0, camera: { from: [d * 0.5, sy * 0.5 + d * 0.32, d * 0.82], to: [d * 0.5, sy * 0.5 + d * 0.32, d * 0.82], lookFrom: [0, sy * 0.48, 0], lookTo: [0, sy * 0.48, 0], lensMm: 50, shake: 0 } });
        x.drawImage(c, ox, oy, w, h);
      };
    } else {
      draw = (j, ox, oy, i) => { window.__renderAtTime(i * 3 + (j.u == null ? 1.6 : Math.min(2.99, j.u * 3))); x.drawImage(document.getElementById('gl'), ox, oy, w, h); };
    }
    jobs.forEach((j, i) => { const ox = (i % cols) * w, oy = Math.floor(i / cols) * h; draw(j, ox, oy, i); label(j.label, ox, oy); });
    return sheet.toDataURL('image/jpeg', 0.9);
  }, { jobs, mode, cols, w, h });
  const out = path.join(repoRoot, 'output', 'assets', `${mode}${pick ? `_${pick.replaceAll(',', '_').slice(0, 60)}` : ''}.jpg`);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
  console.log(`${jobs.length} gambar. LIHAT: ${path.relative(repoRoot, out)}`);
} finally { await studio?.browser.close(); server.close(); }
