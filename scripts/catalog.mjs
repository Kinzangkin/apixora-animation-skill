#!/usr/bin/env node
// Everything a storyboard can use, in one short list. Read THIS instead of registry.json or the source files.
// Usage: npm run -s catalog            (add an id or pack name for details: npm run -s catalog -- lampu_cu)
import fs from 'node:fs';
import path from 'node:path';
import { repoRoot } from './lib.mjs';
import { SHOTS, SHOT_PACKS } from '../src/assets/shots.js';
import { CHARACTER_POSES } from '../src/engine/renderer.js';
import { LIGHTING_PRESETS } from '../src/assets/lighting/presets.js';

const reg = JSON.parse(fs.readFileSync(path.join(repoRoot, 'src/assets/registry.json'), 'utf-8'));
const allPoses = Object.assign({}, ...Object.values(CHARACTER_POSES));
const id = process.argv[2];
if (id) {
  const hit =
    SHOT_PACKS[id] ||
    SHOTS[id] ||
    allPoses[id] ||
    LIGHTING_PRESETS[id] ||
    [...reg.environments, ...reg.characters, ...reg.npcPacks, ...reg.sharedModules].find((x) => x.id === id);
  console.log(hit ? JSON.stringify(hit) : `Unknown id: ${id}`);
  process.exit(hit ? 0 : 1);
}

const py = fs.readFileSync(path.join(repoRoot, 'scripts/make_soundtrack.py'), 'utf-8');
console.log('SHOTS (* = with character), by pack & environment:');
for (const [pack, shots] of Object.entries(SHOT_PACKS)) {
  const groups = {};
  for (const [k, v] of Object.entries(shots)) (groups[v.environment] ||= []).push(`${k}${v.showCharacter === false ? '' : '*'}`);
  console.log(`  [${pack}]`);
  for (const [e, l] of Object.entries(groups)) console.log(`    ${e}: ${l.join(', ')}`);
}
console.log('ENVIRONMENTS + sceneProps:');
for (const e of reg.environments) console.log(`  ${e.id}: ${(e.sceneProps || []).join(', ') || '-'}`);
console.log('CHARACTERS (dynamic poses/moods):');
for (const c of reg.characters) {
  const dynPoses = CHARACTER_POSES[c.id] ? Object.keys(CHARACTER_POSES[c.id]).filter((p) => p !== 'base') : null;
  console.log(`  ${c.id}: ${dynPoses ? `poses ${dynPoses.join(', ')}` : c.poses ? `poses ${c.poses.filter((p) => p !== 'base').join(', ')}` : `moods ${(c.moods || []).join(', ')}`}`);
}
console.log(`LIGHTING: timelapse, ${Object.keys(LIGHTING_PRESETS).join(', ')}`);
console.log(`MUSIC: ${[...py.matchAll(/^ {4}"(\w+)":\s+dict\(prog/gm)].map((m) => m[1]).join(', ')}`);
console.log(`AMBIENCE: ocean, wind, rain\nSFX: ${[...py.matchAll(/if name == "(\w+)"/g)].map((m) => m[1]).join(', ')}`);
