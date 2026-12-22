#!/usr/bin/env node
// QA: detect characters cut off by the frame edge — no rendering needed.
// Projects each on-screen character's bounding box through the scene camera
// (same math as src/engine/camera.js) at several progress points per shot and
// reports any that leave the safe area of the 9:16 frame.
//
// Usage: node scripts/qa_framing.mjs projects/<slug> [--margin 0.06]
// A scene/shot can opt out with "framing": "closeup" (intentional crop at the
// bottom, e.g. a medium close-up); side crops are still reported.
import fs from 'node:fs';
import path from 'node:path';
import { evaluateCinematicCamera } from '../src/engine/camera.js';

const dir = process.argv[2];
if (!dir) { console.error('usage: node scripts/qa_framing.mjs projects/<slug>'); process.exit(2); }
const mArg = process.argv.indexOf('--margin');
const margin = mArg > 0 ? Number(process.argv[mArg + 1]) : 0.06;
const sb = JSON.parse(fs.readFileSync(path.join(dir, 'storyboard.json'), 'utf8'));
const ASPECT = 9 / 16;

// Real drawn extents per pose, measured by scripts/measure_rig_extents.mjs.
const EXT = JSON.parse(fs.readFileSync(new URL('../src/assets/characters/rig_extents.json', import.meta.url), 'utf8'));
const rigId = sb.character || 'farmer_darmo';
function extents(mood, facing = 1) {
  const e = (EXT[rigId] || {})[mood] || { left: -0.6, right: 0.6, top: 2.05 };
  return facing < 0 ? { left: -e.right, right: -e.left, top: e.top } : e;
}

const sub = (a, b) => a.map((v, i) => v - b[i]);
const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);

function project(p, cam) {
  const f = norm(sub(cam.camTarget, cam.camPos));
  const r = norm(cross(f, [0, 1, 0]));
  const u = cross(r, f);
  const d = sub(p, cam.camPos);
  const z = dot(d, f);
  const ty = Math.tan(cam.fovRad / 2), tx = ty * ASPECT;
  return [dot(d, r) / z / tx, dot(d, u) / z / ty, r];
}

const lerp = (a, b, t) => a + (b - a) * t;
let problems = 0;
sb.scenes.forEach((sc, i) => {
  const shots = [sc, ...(sc.shots || []).map((s) => ({ ...sc, ...s }))];
  shots.forEach((shot, si) => {
    const chars = [];
    if (shot.hero) chars.push({ name: 'hero', ...shot.hero });
    if (shot.companion) chars.push({ name: 'companion', ...shot.companion });
    for (const prog of [0, 0.5, 1]) {
      for (const c of chars) {
        const to = c.to || c.pos;
        const x = lerp(c.pos[0], to[0], prog), z = lerp(c.pos[1], to[1], prog);
        const heroXZ = shot.hero ? [lerp(shot.hero.pos[0], (shot.hero.to || shot.hero.pos)[0], prog), lerp(shot.hero.pos[1], (shot.hero.to || shot.hero.pos)[1], prog)] : [1.7, 2.6];
        const subj = shot.camera.subject || [heroXZ[0], 1.25, heroXZ[1]];
        const cam = evaluateCinematicCamera(shot.camera, 0, prog, subj);
        const [, , right] = project([x, 0, z], cam);
        const e = extents(c.mood, c.facing ?? 1);
        const pts = [[e.left, 0], [e.right, 0], [e.left, e.top], [e.right, e.top]].map(([o, y]) =>
          project([x + right[0] * o, y, z + right[2] * o], cam));
        const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
        const lim = 1 - margin * 2;
        const issues = [];
        const minX = Math.min(...xs), maxX = Math.max(...xs);
        // only a partial crop is a problem; fully off-screen means "not in this shot"
        if (process.env.QA_DEBUG) console.log(i + 1, prog, c.name, minX.toFixed(2), maxX.toFixed(2), Math.min(...ys).toFixed(2), Math.max(...ys).toFixed(2));
        if (maxX < -1 || minX > 1) continue;
        if (minX < -lim) issues.push(`left ${minX.toFixed(2)}`);
        if (maxX > lim) issues.push(`right ${maxX.toFixed(2)}`);
        if (Math.max(...ys) > lim) issues.push(`top ${Math.max(...ys).toFixed(2)}`);
        if (Math.min(...ys) < -1 && shot.framing !== 'closeup') issues.push(`feet ${Math.min(...ys).toFixed(2)}`);
        if (issues.length) {
          problems++;
          console.log(`scene ${String(i + 1).padStart(2)} ${sc.id}${si ? ` shot${si}` : ''} @${prog} ${c.name}(${c.mood}): ${issues.join(', ')}`);
        }
      }
    }
  });
});
console.log(problems ? `\n${problems} framing issue(s)` : 'framing OK');
process.exit(problems ? 1 : 0);
