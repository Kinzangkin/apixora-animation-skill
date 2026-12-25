// A planted Komodo foot must not slide while it walks, runs or turns (from turning to walking it may drag one short step).
import test from 'node:test';
import assert from 'node:assert/strict';
import pulau, { komodoDi } from '../src/assets/worlds/pulau_komodo.js';
import { xform } from '../src/assets/props/life.js';
import { titikKomodo2 } from '../src/assets/props/komodo_kit.js';

const at = (x, y, z, o = {}) => xform([x, y, z], o), nilai = (v, u) => { if (!v || typeof v !== 'object') return v; const a = v.start ?? 0, b = v.end ?? 1; let k = Math.min(1, Math.max(0, (u - a) / (b - a))); if (v.ease !== 'linear') k = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2; return v.from + (v.to - v.from) * k; };
for (const [nama, shot] of Object.entries(pulau.shots)) for (const n of ['bayi', 'besar', 'lawan']) {
  const sp = shot.sceneProps; if (!sp[`${n}Ada`] || sp[`${n}Maju`]?.to === undefined || sp[`${n}Tegak`]) continue;
  test(`${nama} ${n}: planted feet stay planted`, () => {
    let lalu = null, total = [0, 0, 0, 0], maks = 0, s = 1;
    for (let i = 0; i <= 600; i++) {
      const p = Object.fromEntries(Object.entries(sp).map(([k, v]) => [k, nilai(v, i / 600)])), K = komodoDi(p, n, at), kaki = [0, 1, 2, 3].map((j) => titikKomodo2(K.base, K.pose, 1, `kaki${j}`)); s = K.o.Skala;
      kaki.forEach((q, j) => { const tapak = (v) => v[1] - 0.06 < 0.050 * s; if (lalu && tapak(q) && tapak(lalu[j])) { total[j] += Math.hypot(q[0] - lalu[j][0], q[2] - lalu[j][2]); maks = Math.max(maks, total[j]); } else total[j] = 0; });
      lalu = kaki;
    }
    const batas = (sp[`${n}Belok`] ? 0.36 : 0.10) * s; assert.ok(maks < batas, `foot slides ${maks.toFixed(3)} m (limit ${batas.toFixed(3)})`);
  });
}
