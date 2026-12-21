#!/usr/bin/env node
// Everything a storyboard can use, in one short list. Read THIS instead of registry.json or the source files.
// Usage: npm run -s catalog            (add an id for its full settings: npm run -s catalog -- lampu_cu)
import fs from 'node:fs';
import path from 'node:path';
import { repoRoot } from './lib.mjs';
import { SHOTS } from '../src/assets/shots.js';
import { ELDER_POSES } from '../src/assets/characters/elder_keeper.js';
import { LIGHTING_PRESETS } from '../src/assets/lighting/presets.js';

const reg = JSON.parse(fs.readFileSync(path.join(repoRoot, 'src/assets/registry.json'), 'utf-8'));
const id = process.argv[2];
if (id) {
  const hit = SHOTS[id] || ELDER_POSES[id] || LIGHTING_PRESETS[id] || [...reg.environments, ...reg.characters, ...reg.npcPacks, ...reg.sharedModules].find((x) => x.id === id);
  console.log(hit ? JSON.stringify(hit) : `Unknown id: ${id}`);
  process.exit(hit ? 0 : 1);
}
const py = fs.readFileSync(path.join(repoRoot, 'scripts/make_soundtrack.py'), 'utf-8');
const groups = {};
for (const [k, v] of Object.entries(SHOTS)) (groups[v.environment] ||= []).push(`${k}${v.showCharacter === false ? '' : '*'}`);
console.log('SHOTS (* = with character), by environment:');
for (const [e, l] of Object.entries(groups)) console.log(`  ${e}: ${l.join(', ')}`);
console.log('ENVIRONMENTS + sceneProps:');
for (const e of reg.environments) console.log(`  ${e.id}: ${(e.sceneProps || []).join(', ') || '-'}`);
console.log('CHARACTERS:');
for (const c of reg.characters) console.log(`  ${c.id}: ${c.poses ? `poses ${c.poses.filter((p) => p !== 'base').join(', ')}` : `moods ${c.moods.join(', ')}`}`);
console.log(`LIGHTING: timelapse, ${Object.keys(LIGHTING_PRESETS).join(', ')}`);
console.log(`MUSIC: ${[...py.matchAll(/^ {4}"(\w+)":\s+dict\(prog/gm)].map((m) => m[1]).join(', ')}`);
console.log(`AMBIENCE: ocean, wind, rain\nSFX: ${[...py.matchAll(/if name == "(\w+)"/g)].map((m) => m[1]).join(', ')}`);
