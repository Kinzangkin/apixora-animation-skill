// A planted T-Rex foot must not slide: walking, turning, stepping back. Checked on every city shot.
import test from 'node:test';
import assert from 'node:assert/strict';
import kota, { trexDi } from '../src/assets/worlds/kota_trex.js';
import rumah from '../src/assets/worlds/rumah_trex.js';
import { xform } from '../src/assets/props/life.js';
import { titikTrex } from '../src/assets/props/trex_kit.js';

const seg = (a, b, u) => Math.min(1, Math.max(0, (u - a) / (b - a)));
const nilai = (v, u) => { if (!v || typeof v !== 'object' || v.from === undefined) return v; let k = seg(v.start ?? 0, v.end ?? 1, u); if (v.ease !== 'linear') k = k * k * (3 - 2 * k); return v.from + (v.to - v.from) * k; };

export function geserTapak(props, n = 240) {
  let lalu = null, total = [0, 0], maks = 0;
  for (let i = 0; i <= n; i++) {
    const p = Object.fromEntries(Object.entries(props).map(([k, v]) => [k, nilai(v, i / n)])), T = trexDi(p, 1), k = ['kakiKanan', 'kakiKiri'].map((a) => titikTrex(T.base, T.pose, 1, a));
    if (lalu) k.forEach((q, j) => { const d = Math.hypot(q[0] - lalu[j][0], q[2] - lalu[j][2]); if (q[1] < 0.03 && lalu[j][1] < 0.03) { total[j] += d; maks = Math.max(maks, total[j]); } else total[j] = 0; });
    lalu = k;
  }
  return maks;
}

for (const [nama, shot] of Object.entries(kota.shots)) {
  const sp = shot.sceneProps ?? {}; if (sp.trexAda === 0 || sp.trexDuduk) continue;
  test(`${nama}: planted feet stay planted`, () => { const g = geserTapak(sp); assert.ok(g < 0.25, `foot slides ${g.toFixed(2)} m`); });
}

test('lying down, the feet push and stay planted', () => {
  const kaki = (geser) => { const T = trexDi({ ...kota.shots.kx_rebah.sceneProps, trexRebah: 1, geser }, 1); return titikTrex(T.base, T.pose, 1, 'kakiKiri'); }, a = kaki(0), b = kaki(0.86);
  assert.ok(Math.hypot(a[0] - b[0], a[2] - b[2]) < 0.25);
});

/** Runs the world itself and reads where the feet are drawn, so sliding cannot hide in animate(). */
function geserGambar(dunia, sp, n = 160) {
  const nama = new Proxy({}, { get: (_, k) => k }), life = new Proxy({}, { get: () => () => {} }), at = (x, y, z, o) => xform([x, y, z], o); let lalu = null, total = [0, 0], maks = 0;
  for (let i = 0; i <= n; i++) {
    const kaki = [], p = Object.fromEntries(Object.entries(sp).map(([k, v]) => [k, nilai(v, i / n)]));
    dunia.animate({ draw: (m, M) => { if (m === 'tx_telapak') kaki.push([M[12], M[13], M[14]]); }, mesh: nama, life, t: 1, p, at, shadow: true });
    const dasar = Math.min(...kaki.map((k) => k[1])); if (lalu) kaki.forEach((q, j) => { if (q[1] < dasar + 0.01 && lalu[j][1] < dasar + 0.01) { total[j] += Math.hypot(q[0] - lalu[j][0], q[2] - lalu[j][2]); maks = Math.max(maks, total[j]); } else total[j] = 0; }); lalu = kaki;
  }
  return maks;
}
for (const nama of ['rt_pintu_dalam', 'rt_pintu_kepala', 'rt_pintu_lepas', 'rt_runtuh']) test(`${nama}: planted feet stay planted`, () => { const g = geserGambar(rumah, rumah.shots[nama].sceneProps); assert.ok(g < 0.12, `foot slides ${g.toFixed(2)} m`); });
