// Every world file must build without WebGL: bad prop ids/options, unknown crowd characters and broken shots fail here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLDS } from '../src/assets/worlds/index.js';
import { place, PROPS } from '../src/assets/props/index.js';
import { createMeshBuilder } from '../src/engine/math.js';
import { CHARACTERS, CHARACTER_POSES } from '../src/engine/renderer.js';
import { validateStoryboard } from '../src/engine/validate.js';
import { SHOT_PACKS } from '../src/assets/shots.js';

test('every prop builds with defaults and in every style', () => {
  for (const [id, p] of Object.entries(PROPS)) {
    place(createMeshBuilder(null), id, [0, 0]);
    for (const [, style] of (/style ((?:'\w+'\|?)+)/.exec(p.options)?.[1] || '').matchAll(/'(\w+)'/g)) place(createMeshBuilder(null), id, [0, 0], { style });
  }
});
test('place() refuses unknown ids, options, styles and wrong value types', () => {
  const b = createMeshBuilder(null);
  assert.throws(() => place(b, 'rumah_kue', [0, 0]), /tidak ada/);
  assert.throws(() => place(b, 'pohon', [0, 0], { warna: 1 }), /tidak dikenal/);
  assert.throws(() => place(b, 'pohon', [0, 0], { style: 'beringin' }), /style/);
  assert.throws(() => place(b, 'rumah_kubah', [0, 0], { glow: [1, 0, 0] }), /gagal dibuat/);
});
for (const w of WORLDS) test(`world ${w.id}`, () => {
  w.build(createMeshBuilder(null), place);
  for (const fn of Object.values(w.meshes || {})) fn(createMeshBuilder(null), place);
  for (const c of w.crowd || []) { assert.ok(CHARACTERS[c.character], c.character); assert.ok(!c.pose || CHARACTER_POSES[c.character][c.pose], c.pose); }
  assert.ok(Object.keys(w.shots).length >= 8, 'minimal 8 shot');
  const scenes = Object.keys(SHOT_PACKS[w.id]).map((shot, i) => ({ shot, start: i * 3, end: i * 3 + 3 }));
  assert.deepEqual(validateStoryboard({ scenes }).errors, []);
});
test('world shot and lighting names never collide', () => {
  const names = Object.values(SHOT_PACKS).flatMap(Object.keys);
  assert.equal(new Set(names).size, names.length);
});
test('catalog lists everything without crashing', async () => {
  const { execFileSync } = await import('node:child_process');
  const out = execFileSync(process.execPath, ['scripts/catalog.mjs'], { cwd: new URL('..', import.meta.url), encoding: 'utf8' });
  assert.match(out, /SFX:/);
});
