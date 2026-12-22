#!/usr/bin/env node
// Everything a storyboard can use, in one short list. Read THIS instead of registry.json or the source files.
// Usage: npm run -s catalog            (add an id or pack name for details: npm run -s catalog -- lampu_cu)
import fs from 'node:fs';
import path from 'node:path';
import { repoRoot } from './lib.mjs';
import { SHOTS, SHOT_PACKS } from '../src/assets/shots.js';
import { CHARACTER_POSES, ENV_SCENE_PROPS, GLOBAL_SCENE_PROPS } from '../src/engine/renderer.js';
import { PEOPLE } from '../src/assets/characters/people.js';
import { PERSON_POSES, PERSON_DEFAULTS, HAIR_STYLES, OUTFITS, HATS, HELD } from '../src/assets/characters/person_rig.js';
import { WORLDS } from '../src/assets/worlds/index.js';
import { PROPS } from '../src/assets/props/index.js';
import { LIGHTING_PRESETS } from '../src/assets/lighting/presets.js';

const reg = JSON.parse(fs.readFileSync(path.join(repoRoot, 'src/assets/registry.json'), 'utf-8'));
const allPoses = Object.assign({}, ...Object.values(CHARACTER_POSES));
const id = process.argv[2];
if (id) {
  const hit =
    (PROPS[id] && { id, ...PROPS[id], build: undefined }) ||
    (PEOPLE[id] && { ...PERSON_DEFAULTS, ...PEOPLE[id] }) ||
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
console.log(`ENVIRONMENTS + sceneProps (semua: ${GLOBAL_SCENE_PROPS.join(', ')}):`);
for (const [e, p] of Object.entries(ENV_SCENE_PROPS)) { const w = WORLDS.find((x) => x.id === e); console.log(`  ${e}${w ? ` (${w.title}: ${w.desc})` : ''}: ${p.join(', ') || '-'}`); }
console.log('CHARACTERS:');
for (const [k, c] of Object.entries(PEOPLE)) console.log(`  ${k}: ${c.desc}`);
console.log(`    semua tokoh di atas, pose: ${Object.keys(PERSON_POSES).filter((p) => p !== 'base').join(', ')}`);
console.log(`    ubah lewat characterProps: hair (${HAIR_STYLES.join('|')}), outfit (${OUTFITS.join('|')}), hat (${HATS.join('|')}), held (${HELD.join('|')}), warna, height, build, age, facing (front|side|back), dir (1|-1)`);
for (const c of reg.characters.filter((c) => CHARACTER_POSES[c.id] || (c.moods && c.engine !== 'three'))) console.log(CHARACTER_POSES[c.id] ? `  ${c.id}: pose ${Object.keys(CHARACTER_POSES[c.id]).filter((p) => p !== 'base').join(', ')}` : `  ${c.id}: mood (bukan acting) ${c.moods.join(', ')}`);
const three = [...reg.environments, ...reg.characters].filter((x) => x.engine === 'three' || /3d/.test(x.type || '')).map((x) => x.id);
if (three.length) console.log(`  Khusus dunia three.js (SKILL.md Workflow 4, tidak bisa dipakai di storyboard): ${three.join(', ')}`);
console.log('PROPS untuk membangun dunia baru (lihat gambarnya: npm run -s assets -- properti):');
for (const g of new Set(Object.values(PROPS).map((p) => p.group))) console.log(`  ${g}: ${Object.entries(PROPS).filter(([, p]) => p.group === g).map(([k]) => k).join(', ')}`);
console.log(`LIGHTING: timelapse, ${Object.keys(LIGHTING_PRESETS).join(', ')}`);
console.log(`MUSIC: ${[...py.matchAll(/^ {4}"(\w+)":\s+dict\(prog/gm)].map((m) => m[1]).join(', ')}`);
console.log(`AMBIENCE: ${[...py.matchAll(/^if "(\w+)" in A:/gm)].map((m) => m[1]).join(', ')}\nSFX: ${[...py.matchAll(/if name == "(\w+)"/g)].map((m) => m[1]).join(', ')}`);
