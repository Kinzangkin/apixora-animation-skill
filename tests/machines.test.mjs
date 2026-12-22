// Construction machines: broken meshes, runaway vertex counts, cylinders that leave their pins, or a digger that cannot dig fail here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createMeshBuilder, mat4 } from '../src/engine/math.js';
import { MESIN, ekskavatorSiklus, ekskavatorUjung, molenCorong } from '../src/assets/props/machines.js';
import { silinderEks } from '../src/assets/props/machines_dig.js';
import { silinderDump } from '../src/assets/props/machines_truck.js';
import { matriks, titik } from '../src/assets/props/machines_kit.js';
import { place, PROPS } from '../src/assets/props/index.js';
import { xform } from '../src/assets/props/life.js';

const STRIDE = 18, I = mat4.identity(), near = (a, b, e, m) => assert.ok(Math.hypot(...a.map((v, i) => v - b[i])) < e, `${m}: ${a} vs ${b}`);
function mesh(fn) {
  const out = {}, gl = new Proxy({ ARRAY_BUFFER: 1, ELEMENT_ARRAY_BUFFER: 2, bufferData: (k, d) => { out[k === 1 ? 'v' : 'i'] = d; } }, { get: (o, k) => o[k] ?? (() => ({})) });
  const b = createMeshBuilder(gl); fn(b); b.build(); return { ...out, n: out.v.length / STRIDE };
}
function sound(m, name) {
  assert.ok(m.n > 0 && m.v.every(Number.isFinite), `${name}: NaN`);
  assert.ok(m.i.length % 3 === 0 && m.i.every((k) => k < m.n), `${name}: index`);
  const P = (k, o = 0) => m.v.subarray(k * STRIDE + o, k * STRIDE + o + 3);
  for (let t = 0; t < m.i.length; t += 3) { // the tip triangles of addRock have no area and no normal: invisible, so skipped
    const [a, b, c] = [P(m.i[t]), P(m.i[t + 1]), P(m.i[t + 2])], u = [0, 1, 2].map((j) => b[j] - a[j]), w = [0, 1, 2].map((j) => c[j] - a[j]);
    if (Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) < 1e-7) continue;
    for (let j = 0; j < 3; j++) assert.ok(Math.abs(Math.hypot(...P(m.i[t + j], 3)) - 1) < 1e-3, `${name}: normal ${m.i[t + j]}`);
  }
}
const poses = []; for (let i = 0; i <= 10; i++) for (let j = 0; j <= 10; j++) for (let k = 0; k <= 10; k++) poses.push({ boom: i / 10, arm: j / 10, bucket: k / 10, swing: i - 5 });

for (const [id, prop] of [['ekskavator', 'ekskavator'], ['dump_truck', 'dump_truck'], ['truk_molen', 'truk_molen'], ['crane', 'crane']]) test(`${id}: sound meshes within budget and size`, () => {
  let sum = 0; for (const [n, fn] of Object.entries(MESIN[id].meshes)) { const m = mesh(fn); sound(m, n); sum += m.n; }
  assert.ok(sum < 62000, `moving ${sum}`);
  const s = mesh((b) => place(b, prop, [0, 0, 0], { seed: 3 })); sound(s, prop); assert.ok(s.n < 62000, `static ${s.n}`);
  const lo = [9, 9, 9], hi = [-9, -9, -9]; for (let k = 0; k < s.n; k++) for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], s.v[k * STRIDE + a]); hi[a] = Math.max(hi[a], s.v[k * STRIDE + a]); }
  PROPS[prop].size.forEach((v, a) => assert.ok(Math.abs(hi[a] - lo[a] - v) <= v * 0.13, `axis ${a}: ${hi[a] - lo[a]} vs ${v}`));
  assert.ok(Math.abs(lo[1]) < 0.03, `stands on the ground: ${lo[1]}`);
});

test('every mesh that a pose asks for exists', () => {
  for (const [id, pose] of [['ekskavator', { load: 1 }], ['dump_truck', { load: 1, tip: 0.5, roll: 2 }], ['truk_molen', { tuang: 1, spin: 1 }], ['crane', { sling: [1, 1, 1] }]]) {
    const names = new Set(Object.keys(MESIN[id].meshes)); let n = 0;
    MESIN[id].draw((m, model) => { n++; assert.ok(m && model.every(Number.isFinite), id); }, Object.fromEntries([...names].map((k) => [k, k])), I, pose);
    assert.ok(n > 3 && n <= 24, `${id}: ${n} draws`);
  }
});

test('hydraulic cylinders stay on both pins and never come apart', () => {
  for (const p of poses) {
    const parts = MESIN.ekskavator.susun(p);
    for (const [k, [chain, A, B, [barrel, rod]]] of Object.entries(silinderEks(p))) {
      const d = Math.hypot(B[0] - A[0], B[1] - A[1]);
      assert.ok(d >= Math.max(barrel, rod) && d <= barrel + rod - 0.03, `${k} ${JSON.stringify(p)}: ${d}`);
      const base = matriks(I, chain), at = (m) => { const v = titik(matriks(I, parts.find(([n]) => n === m)[1])); return v; }, z = k === 'boom' ? -0.25 : 0;
      near(at(`eks_tab_${k}`), titik(base, [...A, z]), 1e-4, `${k} barrel`); near(at(`eks_bat_${k}`), titik(base, [...B, z]), 1e-4, `${k} rod`);
    }
    // the moving pins must also be the pins of the parts they push
    const M = (n) => matriks(I, parts.find(([q]) => q === n)[1]);
    near(titik(M('eks_bat_boom')), titik(M('eks_boom'), [1.455, 0.33, -0.25]), 1e-4, 'boom pin'); near(titik(M('eks_bat_arm')), titik(M('eks_lengan'), [-0.45, 0.12, 0]), 1e-4, 'arm pin');
    near(titik(M('eks_bat_bucket')), titik(M('eks_ayun'), [0.36, 0, 0]), 1e-4, 'rocker pin'); near(titik(M('eks_link'), [0.36, 0, 0]), titik(M('eks_ember'), [0.02, 0.25, 0]), 1e-4, 'bucket ear');
  }
  for (let t = 0; t <= 1.001; t += 0.05) { const [A, B, L] = silinderDump(t), d = Math.hypot(B[0] - A[0], B[1] - A[1]); assert.ok(d >= L * 0.98 && (d - L) / 3 < L - 0.03, `dump ram ${t}: ${d}`); }
});

test('the excavator reaches the pit floor and dumps above a truck', () => {
  assert.ok(Math.min(...poses.map((p) => ekskavatorUjung(I, p)[1])) <= -2.8);
  let low = 0, prev = null;
  for (let i = 0; i <= 400; i++) {
    const p = ekskavatorSiklus(i / 400, { swingDump: 1.6 }), v = ekskavatorUjung(I, { ...p, swing: 0 });
    for (const k of ['boom', 'arm', 'bucket', 'load']) assert.ok(p[k] >= 0 && p[k] <= 1, k);
    if (v[1] < 0.1) assert.ok(v[0] > 1.95, `cuts the pit edge at u ${i / 400}: ${v}`);
    if (p.load < 0.9 && p.load > 0.02 && p.swing > 1) assert.ok(v[1] > 2.1, `teeth hit the truck: ${v}`);
    if (prev) for (const k in p) assert.ok(Math.abs(p[k] - prev[k]) < 0.06, `${k} jumps at ${i / 400}`);
    prev = p; low = Math.min(low, v[1]);
  }
  assert.ok(low <= -2.7, `digs to ${low}`);
  const a = ekskavatorSiklus(0), z = ekskavatorSiklus(1); for (const k in a) assert.ok(Math.abs(a[k] - z[k]) < 1e-6, `${k} loops`);
});

test('hook and chute report their world position', () => {
  const m = MESIN.crane.meshes, base = xform([3, 1, -2], { ry: 0.7 }), h = (hook) => MESIN.crane.draw(() => {}, m, base, { hook, swing: 0.4, jib: 0.6 }), a = h(0), b = h(1);
  assert.ok(a.every(Number.isFinite) && a[1] > b[1] + 3 && Math.abs(b[1] - 1) < 0.3, `${a} ${b}`); assert.ok(Math.hypot(a[0] - b[0], a[2] - b[2]) < 1e-4, 'the rope hangs straight down');
  near(molenCorong(xform([1, 0, 0])), [-2, 0.98, 0], 0.01, 'chute');
});
