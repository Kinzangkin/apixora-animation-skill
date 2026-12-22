// Leaves, branches and plant props: broken numbers, lost wind or runaway vertex counts fail here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createMeshBuilder } from '../src/engine/math.js';
import { LEAF_ID } from '../src/engine/surfaces.js';
import { place, PROPS } from '../src/assets/props/index.js';

const STRIDE = 18;
/** Runs fn(b) and returns the uploaded vertices and indices. */
function mesh(fn) {
  const out = {};
  const gl = new Proxy({ ARRAY_BUFFER: 1, ELEMENT_ARRAY_BUFFER: 2, bufferData: (kind, data) => { out[kind === 1 ? 'v' : 'i'] = data; } }, { get: (o, k) => o[k] ?? (() => ({})) });
  const b = createMeshBuilder(gl); fn(b); b.build();
  return { ...out, n: out.v.length / STRIDE, at: (k) => out.v.subarray(k * STRIDE, (k + 1) * STRIDE) };
}
function sound(m, name) {
  assert.ok(m.n > 0 && Number.isInteger(m.n), name);
  assert.ok(m.v.every(Number.isFinite), `${name}: NaN`);
  assert.ok(m.i.length % 3 === 0 && m.i.every((k) => k < m.n), `${name}: index`);
  for (let k = 0; k < m.n; k++) { const [, , , x, y, z] = m.at(k); assert.ok(Math.abs(Math.hypot(x, y, z) - 1) < 1e-3, `${name}: normal ${k}`); }
}
const prop = (id, o) => mesh((b) => place(b, id, [0, 0], o));
const styles = [.../style ((?:'\w+'\|?)+)/.exec(PROPS.pohon.options)[1].matchAll(/'(\w+)'/g)].map((x) => x[1]);

test('plant builders give sound meshes', () => {
  const up = [[0, 0, 0], [0, 0.5, 0.1], [0.2, 1, 0.3]];
  sound(mesh((b) => b.addTube(up, [0.1, 0.08, 0.03], [0.3, 0.2, 0.1])), 'addTube');
  const leaf = mesh((b) => { b.addLeaf([0, 1, 0], [1, 0.2, 0], 0.2, 0.1, [0.2, 0.4, 0.1], { center: [0, 0.5, 0] }); b.addLeaf([0, 1, 0], [0, 1, 0], 0.2, 0.1, [0.2, 0.4, 0.1]); });
  const core = mesh((b) => b.addLeafCore([0, 1, 0], [0.4, 0.3, 0.4], [0.05, 0.1, 0.03]));
  const ribbon = mesh((b) => b.addRibbon(up, [0.05, 0.04, 0], [0.2, 0.4, 0.1], { fold: 0.4, flex: 0.06 }));
  for (const [name, m] of Object.entries({ leaf, core, ribbon })) { sound(m, name); for (let k = 0; k < m.n; k++) assert.equal(m.at(k)[17], LEAF_ID, name); }
  assert.equal(ribbon.at(0)[14], 0, 'the foot stays planted');
  assert.ok(ribbon.at(ribbon.n - 1)[14] > 0.05, 'the tip moves');
});

const LIMIT = { pohon: 30000, semak: 6000, rumput: 1500, bunga: 5000, petak_tanaman: 50000 };
const cases = [...styles.map((style) => ['pohon', { style }]), ['semak'], ['semak', { bloom: [0.8, 0.3, 0.4] }], ['rumput'], ['bunga'], ...['padi', 'sayur', 'jagung', 'wortel'].map((crop) => ['petak_tanaman', { crop }])];
for (const [id, o = {}] of cases) test(`${id} ${Object.values(o).filter((v) => typeof v === 'string')}`, () => {
  const full = prop(id, o);
  sound(full, id);
  assert.ok(full.n <= LIMIT[id], `${full.n} vertex, batas ${LIMIT[id]}`);
  if (/\bdetail\b/.test(PROPS[id].options)) assert.ok(prop(id, { ...o, detail: 0.45 }).n < full.n, 'detail 0.45 harus lebih ringan');
  if (/\bseed\b/.test(PROPS[id].options)) assert.notDeepEqual(prop(id, { ...o, seed: 5 }).v.slice(0, 40000), full.v.slice(0, 40000), 'seed harus mengubah bentuk');
});
