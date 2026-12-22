import test from 'node:test';
import assert from 'node:assert/strict';
import { formatOf, FORMATS } from '../src/engine/format.js';
import { SURFACES, surfaceId } from '../src/engine/surfaces.js';
import { captionSlots, chooseSlot, coverage } from '../src/engine/caption_place.js';
import { validateStoryboard } from '../src/engine/validate.js';

const sb = (more = {}, scene = {}) => ({ character: 'hero_streetwear', ...more, scenes: [{ id: 'a', shot: 'city_hero_ms', start: 0, end: 3, ...scene }] });

test('format: default 9:16, storyboard choice, --format override, own resolution kept', () => {
  assert.equal(formatOf({}).id, '9:16');
  assert.deepEqual([formatOf({ format: '16:9' }).w, formatOf({ format: '16:9' }).outH], [1280, 1080]);
  assert.equal(formatOf({}, '16x9').id, '16:9');
  assert.equal(formatOf({ resolution: [1080, 1920] }).w, 1080);
  assert.equal(formatOf({ resolution: [1080, 1920] }, '1:1').w, 960, 'a portrait resolution must not squash another format');
  assert.throws(() => formatOf({ format: '3:2' }), /Pilihan/);
  for (const [id, f] of Object.entries(FORMATS)) { const [a, b] = id.split(':'); assert.ok(Math.abs(f.w / f.h - a / b) < 0.002 && Math.abs(f.outW / f.outH - a / b) < 0.002, id); assert.ok([f.w, f.h, f.outW, f.outH].every((v) => v % 2 === 0)); }
});

test('validator knows format, detail and caption', () => {
  assert.deepEqual(validateStoryboard(sb({ format: '16:9', detail: 'ringan' }, { caption: 'atas' })).errors, []);
  assert.match(validateStoryboard(sb({ format: '9:15' })).errors.join(), /format/);
  assert.match(validateStoryboard(sb({ detail: 'low' })).errors.join(), /detail/);
  assert.match(validateStoryboard(sb({}, { caption: 'kiri' })).errors.join(), /caption/);
});

test('captions avoid faces, and stay in the favourite place when nothing is in the way', () => {
  const slots = captionSlots(720, 1280), face = { x: 0.3, y: 0.7, w: 0.4, h: 0.2, face: true };
  assert.equal(chooseSlot([[]], slots).index, 0);
  assert.equal(chooseSlot([[face]], slots).index, 2);
  assert.ok(coverage([face], slots[0]).face > 0.4);
  assert.equal(chooseSlot([[{ x: 0, y: 0, w: 1, h: 0.95, face: true }]], slots).index, 0, 'covered everywhere: favourite');
});

test('surfaces: unknown names are refused, auto only touches wood colours', () => {
  assert.throws(() => surfaceId('marmer'), /Pilihan/);
  assert.equal(SURFACES[surfaceId('auto', [0.42, 0.27, 0.14])], 'kayu');
  for (const c of [[0.7, 0.62, 0.5], [0.13, 0.36, 0.11], [0.42, 0.46, 0.52], [0.8, 0.1, 0.1]]) assert.equal(surfaceId('auto', c), 0);
});
