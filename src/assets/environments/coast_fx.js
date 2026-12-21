// Shared coastal effects: ocean, rain, fireflies, glass shards, soft halos.
import { createMeshBuilder, mat4 } from '../../engine/math.js';

export function createCoastFx(gl) {
  const one = (fn) => { const b = createMeshBuilder(gl); fn(b); return b.build(); };

  // One continuous rippled surface (not overlapping slabs), coloured by wave height
  const ocean = [0, 1].map((k) => one((b) => {
    const NX = 60, NZ = 46, x0 = -34, z0 = 1.5, dx = 68 / NX, dz = 52 / NZ;
    const h = (i, j) => { const x = x0 + i * dx, z = z0 - j * dz; return 0.13 * Math.sin(x * 0.7 + z * 0.9 + k * 1.6) + 0.09 * Math.sin(x * 1.7 - z * 0.6 + k * 2.4) + 0.06 * Math.sin(z * 2.3 + x * 0.3 + k); };
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const p = (a, c) => [x0 + a * dx, h(a, c), z0 - c * dz];
      const q = [p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)];
      const n = [h(i, j) - h(i + 1, j), dx, h(i, j + 1) - h(i, j)], l = Math.hypot(...n);
      const m = (h(i, j) + h(i + 1, j + 1)) * 0.5, t = Math.max(0, Math.min(1, m * 2 + 0.45));
      b.addQuad(...q, n.map((v) => v / l), [0.012 + t * 0.035, 0.05 + t * 0.09, 0.10 + t * 0.12], [0.16, 0.35, 0]);
    }
  }));
  const rain = one((b) => b.addBox(0, 0, 0, 0.010, 0.55, 0.010, [0.55, 0.68, 0.86], [0.1, 0, 0.35]));
  const fly = one((b) => b.addSphere(0, 0, 0, 0.026, 0.026, 0.026, [1.0, 0.80, 0.30], [0.05, 0, 4.2], 8, 6));
  const halo = one((b) => b.addSphere(0, 0, 0, 1, 1, 1, [1.0, 0.66, 0.24], [1, 1, 1], 24, 16));
  const moonlight = one((b) => b.addSphere(0, 0, 0, 1, 1, 1, [0.62, 0.78, 1.0], [1, 0, 1], 10, 6));
  const shard = one((b) => b.addTri([-0.10, -0.08, 0], [0.12, -0.05, 0.02], [0.0, 0.14, 0], [0.55, 0.72, 0.85], [0.08, 0.5, 0.5]));

  const drops = Array.from({ length: 170 }, (_, i) => ({ x: ((i * 37) % 100) / 8 - 6, y: ((i * 53) % 100) / 10, z: ((i * 29) % 100) / 10 - 4.5, sp: 11 + (i % 4) * 2.2 }));
  const flies = Array.from({ length: 260 }, (_, i) => ({ a: i * 2.39996, r: 0.35 + (i % 15) * 0.42, h: 0.4 + ((i * 17) % 66) * 0.1, sp: 0.35 + (i % 7) * 0.11, zb: -1.5 + Math.sin(i * 3.1) * 3.8 }));

  const firstFly = (t) => [0.52 + Math.sin(t * 1.1) * 0.16, 1.55 + Math.cos(t * 1.4) * 0.12, 2.95];

  return {
    firstFly,
    ocean(draw, t, y = -1.6) {
      draw(ocean[0], mat4.trs(Math.sin(t * 0.35) * 0.9, y + Math.sin(t * 1.1) * 0.05, Math.sin(t * 0.5) * 0.4, 0, 1, 1, 1));
      draw(ocean[1], mat4.trs(-Math.sin(t * 0.30) * 1.0, y - 0.03 + Math.cos(t * 0.9) * 0.05, Math.cos(t * 0.4) * 0.5, 0, 1, 1, 1));
    },
    rain(draw, t, amount) {
      for (let i = 0; i < drops.length * Math.min(1, amount); i++) {
        const r = drops[i], y = 8.5 - ((t * r.sp + r.y) % 10);
        draw(rain, mat4.trs(r.x - (8.5 - y) * 0.18, y, r.z, 0, 1, 1, 1));
      }
    },
    /** Moonlight broken up on the water, in a line from (x0,z0) near the camera to (x1,z1) at the horizon. */
    glitter(draw, t, [x0, z0, x1, z1], y = -1.5) {
      for (let i = 0; i < 150; i++) {
        const u = Math.pow((i * 0.618) % 1, 0.8), h = Math.abs(Math.sin(i * 91.7) * 4375.5) % 1, k = Math.max(0, Math.sin(t * (1.6 + h * 2) + i * 2.1)) ** 2;
        const w = 0.5 + u * 2.0, sx = 0.10 + h * 0.26 + u * 0.35;
        if (k > 0.05) draw(moonlight, mat4.trs(x0 + (x1 - x0) * u + (h - 0.5) * 2 * w, y + 0.06, z0 + (z1 - z0) * u, 0, sx, 0.035 + u * 0.03, 0.05), { glow: k * 0.9 });
      }
    },
    halo(draw, x, y, z, r, k) { if (k > 0.01) draw(halo, mat4.trs(x, y, z, 0, r, r, r), { glow: k }); },
    /** count 1..3 = the lone firefly near the character; more = a swarm spiralling to `target`. */
    fireflies(draw, t, count, gather, target, { scale = 1, maxZ = 1.7, lead = null, size = 1 } = {}) {
      count = Math.min(flies.length, Math.floor(count));
      for (let i = 0; i < count; i++) {
        const f = flies[i], tw = 0.8 + 0.4 * Math.sin(t * 5 + i);
        let p;
        if (count <= 3) { const o = lead ? [lead[0] + Math.sin(t * 2.3) * 0.05, lead[1] + Math.sin(t * 3.1) * 0.05, lead[2]] : firstFly(t + i * 2.1); p = [o[0] + i * 0.2, o[1] + i * 0.15, o[2]]; } else {
          const a = f.a + t * f.sp, rad = (0.5 + f.r * (1 - gather * 0.7)) * scale;
          const near = [target[0] + Math.cos(a) * rad, target[1] + Math.sin(a * 2 + t) * (0.4 + (1 - gather) * 1.8) * scale, target[2] + Math.sin(a) * rad];
          const far = [Math.cos(a) * (2.5 + f.r * 0.9), f.h + Math.sin(t * 1.8 + f.a) * 0.35, f.zb + Math.sin(a) * 2.2];
          const g = Math.max(0, Math.min(1, gather * 1.25 - (i % 9) * 0.05)); // stragglers keep the swarm organic
          p = far.map((v, k) => v + (near[k] - v) * g);
          p[2] = Math.min(p[2], maxZ - (i % 5) * 0.2); // never drift in front of the character's face
        }
        draw(fly, mat4.trs(...p, 0, tw * size, tw * size, tw * size));
        this.halo(draw, ...p, (count <= 3 ? 0.17 : 0.15) * size, (count <= 3 ? 0.9 : 0.7) * tw);
      }
    },
    /** A river of fireflies crossing the open sea from `from` to `to`. */
    stream(draw, t, amount, from, to) {
      for (let i = 0; i < flies.length * Math.min(1, amount); i++) {
        const f = flies[i], u = (i * 0.618 + t * (0.035 + (i % 5) * 0.006)) % 1, w = Math.sin(u * Math.PI) * 1.3 + 0.35, tw = 0.8 + 0.4 * Math.sin(t * 5 + i);
        const x = from[0] + (to[0] - from[0]) * u + Math.sin(f.a + t * 0.6) * w, z = from[2] + (to[2] - from[2]) * u + Math.cos(f.a * 1.7 + t * 0.5) * w;
        const y = from[1] + (to[1] - from[1]) * u * u + Math.sin(f.a * 2.3 + t) * 0.5 * w + Math.sin(u * 9 + t * 0.7) * 0.35;
        draw(fly, mat4.trs(x, y, z, 0, tw, tw, tw));
        this.halo(draw, x, y, z, 0.16, 0.75 * tw * Math.min(1, u * 8));
      }
    },
    shards(draw, t, progress, x, y, z) {
      if (progress <= 0 || progress >= 1) return;
      for (let i = 0; i < 26; i++) {
        const a = i * 2.4, v = 1.4 + (i % 5) * 0.5;
        draw(shard, mat4.trs(x + Math.cos(a) * (0.6 + progress * v), y + progress * (i % 3) * 0.5 - progress * progress * 5.5, z + Math.sin(a) * (0.6 + progress * v), t * 5 + i, 1, 1, 1));
      }
    },
  };
}
