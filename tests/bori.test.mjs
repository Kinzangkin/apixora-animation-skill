import test from 'node:test';
import assert from 'node:assert/strict';
import { drawBori, BORI_POSES } from '../src/assets/characters/bori.js';

const NEEDED = ['idle', 'neutral', 'talking', 'happy', 'cheer', 'wave', 'surprised', 'scared', 'sad', 'think', 'determined', 'look_up', 'look_down', 'proud', 'drill', 'stuck', 'float', 'hot', 'tired', 'cool', 'listen', 'wonder', 'shy'];

/** A 2D context that records every call and refuses NaN and negative radii, as a browser canvas would show nothing or throw. */
function fakeCtx() {
  const calls = [], own = {};
  return new Proxy(own, {
    get: (o, k) => k === 'calls' ? calls : k in o ? o[k] : (...a) => {
      for (const v of a) if (typeof v === 'number') assert.ok(Number.isFinite(v), `${String(k)}(${a})`);
      if (k === 'ellipse') assert.ok(a[2] >= 0 && a[3] >= 0, `ellipse radius ${a}`);
      calls.push(`${String(k)}(${a.map((v) => (typeof v === 'number' ? v.toFixed(3) : v))})`);
      return { addColorStop(p, c) { assert.ok(p >= 0 && p <= 1 && !/NaN|e-/.test(c), c); } };
    },
    set: (o, k, v) => { assert.ok(!/NaN|undefined/.test(String(v)), `${String(k)} = ${v}`); o[k] = v; calls.push(`${String(k)}=${v}`); return true; },
  });
}
const draw = (...a) => { const c = fakeCtx(); drawBori(c, ...a); return c.calls.join('\n'); };

test('bori: every pose exists, numeric, with known channels only', () => {
  for (const id of NEEDED) assert.ok(BORI_POSES[id], id);
  for (const [id, pose] of Object.entries(BORI_POSES)) for (const [ch, v] of Object.entries(pose)) {
    assert.ok(ch in BORI_POSES.base, `${id}.${ch} has no base value`);
    assert.equal(Array.isArray(v), Array.isArray(BORI_POSES.base[ch]), `${id}.${ch}`);
    assert.ok([v].flat().every(Number.isFinite), `${id}.${ch}`);
  }
});

test('bori: draws every pose, facing and prop level, also in the middle of a movement', () => {
  for (const id of NEEDED) for (const facing of ['front', 'side', 'back']) for (const k of [0, 0.5, 1]) for (const t of [0, 1.37, 58.2]) draw(t, id, { facing, panas: k, basah: k, es: k, putar: k, lampu: k, penyok: k, potong: k, isi: k }, k);
  for (const id of NEEDED) for (const facing of ['front', 'side', 'back']) for (const kayuh of [0, 0.5, 1]) for (const t of [0, 1.37]) draw(t, id, { facing, bentuk: 'selam', kayuh, penyok: kayuh, potong: kayuh }, 0);
  for (const id of NEEDED) for (let t = 5; t < 6; t += 0.09) draw(t, 'idle', { acting: [{ t: 2, pose: 'cheer' }, { t: 5, pose: id, dur: 0.4 }] }, 0.4);
});

test('bori: unknown mood falls back to idle, and a frame depends on t only', () => {
  assert.equal(draw(2, 'tidak_ada'), draw(2, 'idle'));
  assert.equal(draw(7.3, 'drill', { panas: 0.4 }), draw(7.3, 'drill', { panas: 0.4 }));
  assert.notEqual(draw(2, 'idle'), draw(2.1, 'idle'));
});

test('transisi turun dan kamera: satu Bori, akhir tepat di posisi adegan baru', async () => {
  const { carryHero, glideCamera } = await import('../src/engine/travel.js');
  const cam = (z) => ({ from: [0, 1, z], to: [0, 1, z] });
  const mk = (y, z) => ({ environment: 'bor_lubang', character: 'bori', showCharacter: true, heroPosition: [0, y, 0], sceneProps: {}, sceneProgress: 0, camera: cam(z) });
  let a = mk(0, 5), b = mk(0, 5); carryHero(a, b, 1); assert.equal(b.heroPosition[1], 0);
  a = mk(0, 5); b = mk(0, 5); carryHero(a, b, 0.5); assert.ok(a.heroPosition[1] < -2 && b.heroPosition[1] > 1);
  a = mk(-4, 6); b = mk(-6, 4); glideCamera(a, b, 0); assert.equal(b.heroPosition[1], -4); assert.equal(b.cameraMix.w, 1);
  a = mk(-4, 6); b = mk(-6, 4); glideCamera(a, b, 1); assert.equal(b.heroPosition[1], -6); assert.equal(b.cameraMix.w, 0);
});
