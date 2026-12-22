import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { expandStoryboard, evaluateFrame, sceneAt, sceneSpans, totalDuration } from '../src/engine/timeline.js';
import { validateStoryboard } from '../src/engine/validate.js';

const read = (p) => JSON.parse(fs.readFileSync(new URL(`../projects/${p}/storyboard.json`, import.meta.url), 'utf-8'));
const S = (scenes, more = {}) => ({ character: 'hero_streetwear', ...more, scenes });
const has = (list, re) => assert.ok(list.some((e) => re.test(e)), `no ${re} in:\n${list.join('\n')}`);
const tts = () => S([{ id: 'a', shot: 'city_hero_ms', text: 'satu dua tiga' }, { id: 'b', shot: 'city_hero_cu', text: 'empat lima', acting: '+0.4 wave; +1 happy .6' }]);
const voice = { totalDuration: 9, scenes: [{ start: 0, end: 5 }, { start: 5, end: 9 }], words: [{ word: 'empat', start: 5, end: 8 }] };

test('shipped projects validate', () => {
  for (const p of ['demo-city', 'penjaga-lampu-terakhir']) { const r = validateStoryboard(read(p)); assert.deepEqual(r.errors, [], p); }
  assert.equal(read('penjaga-lampu-terakhir').scenes.length, 38);
});

test('voice mode: no start needed, but text or duration is, and never a mixture', () => {
  const r = validateStoryboard(tts());
  assert.deepEqual(r.errors, []);
  assert.ok(r.full.scenes.every((s) => Number.isFinite(s.start) && s.end > s.start), 'phone studio needs usable times');
  assert.equal(validateStoryboard(tts(), voice).full.scenes[1].start, 5);
  has(validateStoryboard(S([{ shot: 'city_hero_ms' }])).errors, /"text".*"duration"/);
  assert.equal(validateStoryboard(S([{ shot: 'city_hero_ms', duration: 2 }])).ok, true);
  has(validateStoryboard(S([{ shot: 'city_hero_ms', start: 0 }, { shot: 'city_hero_cu', text: 'x' }])).errors, /Sebagian/);
  has(validateStoryboard({ ...tts(), srtFile: 'a.srt' }).errors, /srtFile/);
  has(validateStoryboard(S([{ shot: 'city_hero_ms', start: 0 }])).errors, /wajib memiliki "end"/);
});

test('relative acting follows the real voice and survives double expansion', () => {
  const once = expandStoryboard(tts()), twice = expandStoryboard(once);
  assert.deepEqual(twice, once);
  assert.deepEqual(evaluateFrame(twice, voice, 6).characterProps.acting.map((k) => k.t), [5.4, 6]);
  const late = S([{ shot: 'city_hero_ms', start: 0, end: 2, acting: '+0 idle; +3 wave' }]);
  has(validateStoryboard(late).errors, /\+3 melewati akhir/);
  assert.equal(validateStoryboard(S([{ shot: 'city_hero_ms', text: 'satu', acting: '+0 idle; +9 wave' }])).ok, true, 'estimates only warn');
  has(validateStoryboard(S([{ shot: 'city_hero_ms', start: 5, end: 8, acting: '1 wave' }])).errors, /lebih awal/);
});

test('unknown names are rejected with a suggestion', () => {
  const one = (s) => validateStoryboard(S([{ shot: 'city_hero_ms', start: 0, end: 3, ...s }]));
  has(one({ acting: '0 pose_ngawur' }).errors, /pose "pose_ngawur" tidak ada untuk hero_streetwear/);
  has(one({ acting: '0 hapy' }).errors, /Mungkin maksudnya "happy"/);
  has(one({ mood: 'ngawur' }).errors, /mood "ngawur"/);
  has(one({ sceneProps: { typoProp: 1 } }).errors, /sceneProps "typoProp" tidak ada di city_street/);
  has(one({ characterProps: { facing: 'kiri' } }).errors, /facing "kiri"/);
  has(one({ character: 'elder_kepeer' }).errors, /Mungkin maksudnya "elder_keeper"/);
  const field = one({ lightning: 'neon_night' });
  assert.equal(field.ok, true); has(field.warnings, /isian "lightning" tidak dikenal.*"lighting"/);
});

const duo = (more = {}) => S([{ shot: 'city_hero_ms', start: 2, end: 6, extras: [{ character: 'sari', position: [0.6, 2.6], facing: 'side', acting: '+1 wave', props: { height: 0.8 } }], ...more }], { cast: { sari: 'gadis_desa' } });

test('extras resolve cast, acting, position and facing', () => {
  assert.deepEqual(validateStoryboard(duo()).errors, []);
  const [e] = evaluateFrame(expandStoryboard(duo()), null, 3).extras;
  assert.equal(e.character, 'gadis_desa'); assert.deepEqual(e.position, [0.6, 2.6]);
  assert.equal(e.props.facing, 'side'); assert.equal(e.props.travel, 0.6); assert.equal(e.props.height, 0.8); assert.equal(e.props.acting[0].t, 3);
  const bad = (x) => validateStoryboard(duo({ extras: x })).errors;
  has(bad([{ character: 'siapa', position: [0, 2] }]), /character "siapa"/);
  has(bad([{ character: 'sari' }]), /"position" harus/);
  has(bad([{ character: 'sari', position: [0, 2], acting: '+0 ngawur' }]), /extras\[0\]: pose "ngawur"/);
  has(bad(Array(4).fill({ character: 'sari', position: [0, 2] })), /maksimal 3/);
  const walk = expandStoryboard(duo({ extras: [{ character: 'sari', position: { from: [0, 2], to: [2, 2] }, mood: 'walk' }] }));
  assert.equal(evaluateFrame(walk, null, 6).extras[0].position[0], 2);
});

test('only the speaker moves their mouth', () => {
  const talk = (sb, tm, sec) => { const f = evaluateFrame(expandStoryboard(sb), tm, sec); return [f.talkAmplitude > 0, f.extras[0].talk > 0]; };
  const dlg = { ...duo(), dialogue: [[2, 3, 'sari'], [3.5, 4, 'hero_streetwear'], [5, 6]] };
  assert.deepEqual(talk(dlg, null, 2.5), [false, true]);
  assert.deepEqual(talk(dlg, null, 3.7), [true, false]);
  assert.deepEqual(talk(dlg, null, 5.5), [true, false], 'untagged span = main character');
  const words = { words: [{ word: 'a', start: 2, end: 5 }] };
  assert.deepEqual(talk(duo({ speaker: 'sari' }), words, 3), [false, true]);
  assert.deepEqual(talk(duo({ speaker: 'narator' }), words, 3), [false, false]);
  assert.deepEqual(talk(duo(), words, 3), [true, false]);
  has(validateStoryboard(duo({ speaker: 'budi' })).errors, /speaker "budi"/);
});

test('sceneSpans is the one clock', () => {
  const sb = expandStoryboard(tts());
  assert.deepEqual(sceneSpans(sb, voice), voice.scenes);
  assert.equal(sceneAt(sb, voice, 6).index, 1);
  const est = sceneSpans(sb, null); assert.equal(est[1].start, est[0].end); assert.equal(totalDuration(sb, null), est[1].end);
  // An edited SRT storyboard must not be overridden by scene times cached in timings.json
  const srt = expandStoryboard(S([{ start: 0 }, { start: 4, end: 7 }])), cached = { source: 'srt', totalDuration: 8, scenes: [{ start: 0, end: 2 }, { start: 2, end: 8 }] };
  assert.deepEqual(sceneSpans(srt, cached), [{ start: 0, end: 4 }, { start: 4, end: 8 }]);
});

test('snapshot --shots explains an unknown id in one line', () => {
  const r = spawnSync('node', ['scripts/snapshot.mjs', 'projects/demo-city', '--shots', 'ngawur'], { cwd: new URL('..', import.meta.url), encoding: 'utf-8' });
  assert.equal(r.status, 1); assert.match(r.stderr, /"ngawur".*Tersedia: hook, kota/); assert.equal(r.stderr.trim().split('\n').length, 1);
});
