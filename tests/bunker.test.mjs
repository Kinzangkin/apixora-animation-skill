// Bunker props: broken numbers, runaway vertex counts, identical seeds or a door that does not fit fail here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createMeshBuilder, mat4 } from '../src/engine/math.js';
import { xform } from '../src/assets/props/life.js';
import { place, PROPS } from '../src/assets/props/index.js';
import { PINTU, PINTU_ENGSEL, pintuBajaDaun, pintuBajaKunci } from '../src/assets/props/bunker.js';

const STRIDE = 18;
function mesh(fn) {
  const out = {};
  const gl = new Proxy({ ARRAY_BUFFER: 1, ELEMENT_ARRAY_BUFFER: 2, bufferData: (kind, data) => { out[kind === 1 ? 'v' : 'i'] = data; } }, { get: (o, k) => o[k] ?? (() => ({})) });
  const b = createMeshBuilder(gl); fn(b); b.build();
  return { ...out, n: out.v.length / STRIDE };
}
const prop = (id, o) => mesh((b) => place(b, id, [0, 0, 0], o));
const points = (m) => Array.from({ length: m.n }, (_, k) => [m.v[k * STRIDE], m.v[k * STRIDE + 1], m.v[k * STRIDE + 2]]);
const bunker = Object.keys(PROPS).filter((id) => PROPS[id].group === 'bunker');
const LIMIT = { pintu_baja: 30000, pintu_baja_daun: 21000, besi_beton: 30000, dinding_beton: 24000, rak_logistik: 32000, lampu_bunker: 4000 };

for (const id of bunker) test(id, () => {
  const m = prop(id), limit = LIMIT[id] || 20000, size = PROPS[id].size;
  assert.ok(m.v.every(Number.isFinite), 'NaN');
  assert.ok(m.i.every((k) => k < m.n), 'index');
  for (let k = 0; k < m.n; k++) assert.ok(Math.abs(Math.hypot(...m.v.subarray(k * STRIDE + 3, k * STRIDE + 6)) - 1) < 1e-3, `normal ${k}`);
  assert.ok(m.n > 1000 && m.n <= limit, `${m.n} vertex, batas ${limit}`);
  const P = points(m);
  assert.ok(P.every((p) => p[1] > -0.01), 'di bawah lantai');
  [0, 1, 2].forEach((a) => { const v = P.map((p) => p[a]), s = Math.max(...v) - Math.min(...v); assert.ok(s < size[a] * 1.15 + 0.05 && s > size[a] * 0.8 - 0.05, `ukuran sumbu ${a}: ${s.toFixed(2)}, katalog ${size[a]}`); });
  if (/\bseed\b/.test(PROPS[id].options)) assert.notDeepEqual(prop(id, { seed: 5 }).v.slice(0, 200000), m.v.slice(0, 200000), 'seed harus mengubah bentuk');
  if (/\bdetail\b/.test(PROPS[id].options)) assert.ok(prop(id, { detail: 0.45 }).n < m.n * 0.8, 'detail 0.45 harus lebih ringan');
  if (/\bglow\b/.test(PROPS[id].options)) { const lit = (x) => { let s = 0; for (let k = 0; k < x.n; k++) s += x.v[k * STRIDE + 13]; return s; }; assert.ok(lit(m) > 1 && lit(prop(id, { glow: 0 })) === 0, 'glow 0 harus padam'); }
});

test('walls tile: flat ends exactly at +-w/2', () => {
  for (const w of [2, 4]) { const x = points(prop('dinding_beton', { w })).map((p) => p[0]); assert.ok(Math.abs(Math.max(...x) - w / 2) < 1e-4 && Math.abs(Math.min(...x) + w / 2) < 1e-4); }
});

/** The frame as solid boxes around the stepped opening; true = this point is inside steel. */
function inFrame([x, y, z], w, h) {
  const [hx, hy] = [-w / 2 + 0.25, 0.10], lw = w - 0.5, lh = h - 0.4;
  if (Math.abs(x) > w / 2 || y < 0 || y > h || z > 0.24 || z < -0.35) return false;
  const [x0, x1, y0, y1] = z > 0.045 ? [hx - 0.022, hx + lw + 0.032, hy - 0.032, hy + lh + 0.032] : [hx + 0.10, hx + lw - 0.085, hy + 0.055, hy + lh - 0.085];
  return x < x0 || x > x1 || y < y0 || y > y1;
}
test('door leaf fits the opening and swings free with the bolts pulled in', () => {
  const plate = points(mesh((b) => pintuBajaDaun(b, { wheel: false, bolts: false }))).filter((p) => p[0] > 0.12), bolts = points(mesh((b) => pintuBajaKunci(b)));
  for (const buka of [0, 0.02, 0.05, 0.1, 0.2, 0.4, 0.8, 1.22, 1.7]) {
    const M = mat4.multiply(mat4.identity(), xform(PINTU_ENGSEL, { ry: -buka })), at = ([x, y, z]) => [0, 1, 2].map((k) => M[k] * x + M[4 + k] * y + M[8 + k] * z + M[12 + k]);
    const hit = plate.map(at).filter((p) => inFrame(p, 2.4, 2.7));
    assert.equal(hit.length, 0, `daun menabrak kusen pada ${buka} rad di ${hit[0]?.map((v) => v.toFixed(3))}`);
    const pulled = bolts.map(([x, y, z]) => at([x - 0.104, y, z])).filter((p) => inFrame(p, 2.4, 2.7));
    assert.equal(pulled.length, 0, `batang kunci menabrak kusen pada ${buka} rad`);
  }
  assert.ok(bolts.some((p) => inFrame([p[0] + PINTU_ENGSEL[0], p[1] + PINTU_ENGSEL[1], p[2] + PINTU_ENGSEL[2]], 2.4, 2.7)), 'batang kunci harus masuk ke kusen saat terkunci');
});

test('moving door draws its three meshes', () => {
  const seen = [], names = Object.fromEntries(Object.keys(PINTU.meshes).map((k) => [k, k]));
  PINTU.draw((m, model) => { seen.push(m); assert.ok(model.every(Number.isFinite)); }, names, mat4.identity(), { buka: 1, putar: 4, kunci: 0 });
  assert.deepEqual(seen.sort(), Object.keys(PINTU.meshes).sort());
});
