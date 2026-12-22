// Ambient motion for any world: a set without movement looks like a photo. All positions are functions of t (deterministic).
// const life = createLife(gl); then inside render(), NOT in the shadow pass: life.birds(draw, t, { count: 5 })
import { createMeshBuilder, mat4 } from '../../engine/math.js';

const TAU = Math.PI * 2, fr = (x) => x - Math.floor(x), h = (i, k = 0) => fr(Math.sin(i * 127.1 + k * 311.7 + 0.7) * 43758.5453);

/** mat4 with full rotation (z, then x, then y) and per-axis scale. Use it to spin blades: xform([x, y, z], { rz: t }) */
export function xform([x, y, z], { rx = 0, ry = 0, rz = 0, s = 1 } = {}) {
  const S = Array.isArray(s) ? s : [s, s, s], [a, b, c, d, e, f] = [Math.cos(ry), Math.sin(ry), Math.cos(rx), Math.sin(rx), Math.cos(rz), Math.sin(rz)], m = new Float32Array(16);
  const col = (o, v, k) => { const x1 = v[0] * e - v[1] * f, y1 = v[0] * f + v[1] * e, y2 = y1 * c - v[2] * d, z2 = y1 * d + v[2] * c; m[o] = (x1 * a + z2 * b) * k; m[o + 1] = y2 * k; m[o + 2] = (-x1 * b + z2 * a) * k; };
  col(0, [1, 0, 0], S[0]); col(4, [0, 1, 0], S[1]); col(8, [0, 0, 1], S[2]); m[12] = x; m[13] = y; m[14] = z; m[15] = 1;
  return m;
}

export function createLife(gl) {
  const cache = {};
  const mesh = (key, fn) => (cache[key] ||= (() => { const b = createMeshBuilder(gl); fn(b); return b.build(); })());
  const ball = (col, mat, key) => mesh(`${key}${col}`, (b) => b.addSphere(0, 0, 0, 1, 1, 1, col, mat, 16, 10));
  const inArea = (i, [x0, x1, y0, y1, z0, z1]) => [x0 + h(i) * (x1 - x0), y0 + h(i, 1) * (y1 - y0), z0 + h(i, 2) * (z1 - z0)];
  const AIR = [-5, 5, 0.4, 4.5, -5, 3.5];

  const life = {
    /** Soft additive glow ball. r = radius, k = strength 0..1.5 */
    halo(draw, x, y, z, r, k, color = [1, 0.66, 0.24]) { if (k > 0.01) draw(mesh(`halo${color}`, (b) => b.addSphere(0, 0, 0, 1, 1, 1, color, [1, 1, 1], 24, 16)), mat4.trs(x, y, z, 0, r, r, r), { glow: k }); },
    /** Slow floating dust or pollen. */
    motes(draw, t, { count = 26, color = [1, 0.92, 0.65], area = AIR, size = 0.022 } = {}) {
      const m = ball(color, [0.1, 0, 1.6], 'mote');
      for (let i = 0; i < count; i++) { const p = inArea(i, area), s = size * (0.6 + h(i, 5) * 0.8); draw(m, mat4.trs(p[0] + Math.sin(t * (0.2 + h(i, 3) * 0.3) + i) * 0.5, p[1] + Math.sin(t * 0.4 + i * 1.7) * 0.3, p[2], 0, s, s, s)); }
    },
    /** Flapping flock crossing the sky. */
    birds(draw, t, { count = 5, y = 6, z = -12, speed = 1.1, size = 1, color = [0.05, 0.06, 0.09] } = {}) {
      const body = ball(color, [0.8, 0, 0], 'bird');
      const wing = mesh(`wing${color}`, (b) => { b.addTri([0, 0, -0.09], [0, 0, 0.10], [0.26, 0.02, 0.03], color, [0.8, 0, 0], [0, -1, 0]); b.addTri([0.26, 0.02, 0.05], [0.18, 0.01, -0.07], [0.52, -0.03, -0.07], color, [0.8, 0, 0], [0, -1, 0]); });
      for (let i = 0; i < count; i++) {
        const x = fr((t * speed + i * 0.85 + h(i) * 0.4) / 30 + 0.35) * 30 - 15, yy = y + (i % 2 ? 1 : -1) * i * 0.16 + Math.sin(t * 0.7 + i) * 0.16, zz = z - (i % 3) * 0.5, glide = Math.max(0.15, Math.sin(t * 0.8 + i * 1.3)), flap = Math.sin(t * 9 + i * 2) * 0.65 * glide + 0.18;
        draw(body, xform([x, yy, zz], { s: [0.17 * size, 0.05 * size, 0.055 * size] }));
        for (const s of [-1, 1]) draw(wing, xform([x, yy + 0.02, zz], { ry: (-s * Math.PI) / 2, rz: flap, s: [size, size, s * size] }));
      }
    },
    /** Falling petals or leaves; they tumble and drift sideways. */
    petals(draw, t, { count = 60, color = [0.80, 0.36, 0.48], area = AIR, speed = 0.5, size = 1.4 } = {}) {
      const m = mesh(`petal${color}`, (b) => { b.addTri([-0.035, 0, 0], [0.035, 0, 0], [0, 0.012, 0.07], color, [0.7, 0, 0.12], [0, -1, 0]); b.addTri([-0.035, 0, 0], [0.035, 0, 0], [0, 0.012, -0.05], color.map((v) => v * 0.85), [0.7, 0, 0.12], [0, -1, 0]); }), [x0, x1, y0, y1] = area;
      for (let i = 0; i < count; i++) { const p = inArea(i, area), y = y1 - fr(h(i, 1) + (t * speed * (0.7 + h(i, 4) * 0.6)) / (y1 - y0)) * (y1 - y0), x = x0 + fr(h(i) + (t * 0.25) / (x1 - x0)) * (x1 - x0) + Math.sin(t * 1.3 + i) * 0.25; draw(m, xform([x, y, p[2]], { rx: t * (1 + h(i, 6)) + i, ry: i, rz: Math.sin(t * 1.7 + i) * 0.9, s: size })); }
    },
    /** Chimney smoke or steam from a point. k = amount. */
    smoke(draw, t, [x, y, z], { k = 1, color = [0.55, 0.57, 0.62], rise = 1.8, n = 9 } = {}) {
      for (let i = 0; i < n; i++) { const u = fr(t * 0.16 + i / n), r = (0.10 + u * 0.34) * k; life.halo(draw, x + u * u * 0.7 + Math.sin(t * 0.8 + i * 2) * 0.10 * u, y + u * rise, z, r, 0.34 * Math.sin(Math.PI * Math.min(1, u * 1.1)) * (1 - u * 0.4), color); }
    },
    /** Puffy solid clouds drifting along x. Flat, dark base. */
    clouds(draw, t, { count = 5, y = 8, z = -20, color = [0.80, 0.82, 0.86], speed = 0.12, size = 1, spread = 30 } = {}) {
      for (let v = 0; v < 3; v++) mesh(`cloud${v}${color}`, (b) => { const n = 6 + v; for (let i = 0; i < n; i++) { const u = i / (n - 1) - 0.5, r = (0.62 - Math.abs(u) * 0.62) * (0.85 + h(i, v) * 0.45); b.addSphere(u * 3.4, r * 0.62, (h(i, v + 4) - 0.5) * 0.6, r * 1.25, r * 0.85, r, color, [1, 0, 0.16], 18, 12); } });
      for (let i = 0; i < count; i++) { const x = (fr(i / count + h(i) * 0.12 + (t * speed) / spread) - 0.5) * spread, s = size * (0.8 + h(i, 1) * 0.8); draw(cache[`cloud${i % 3}${color}`], mat4.trs(x, y + (h(i, 2) - 0.5) * 2.4, z - h(i, 3) * 4, 0, s, s, s)); }
    },
    fireflies(draw, t, { count = 40, area = [-5, 5, 0.3, 3.2, -4, 1.8], color = [1, 0.80, 0.30], size = 1 } = {}) {
      const m = ball(color, [0.05, 0, 4.2], 'fly');
      for (let i = 0; i < count; i++) { const p = inArea(i, area), tw = 0.35 + 0.65 * Math.max(0, Math.sin(t * (1.2 + h(i, 3)) + i * 2.1)), x = p[0] + Math.sin(t * 0.5 + i) * 0.6, y = p[1] + Math.sin(t * 0.8 + i * 1.9) * 0.35, z = p[2] + Math.cos(t * 0.4 + i) * 0.4, s = 0.022 * size; draw(m, mat4.trs(x, y, z, 0, s, s, s)); life.halo(draw, x, y, z, 0.15 * size, 0.7 * tw, color); }
    },
    snow(draw, t, { count = 130, area = [-5, 5, 0, 6, -6, 4], speed = 0.7 } = {}) {
      const m = ball([0.84, 0.88, 0.95], [0.9, 0, 0.25], 'snow'), [, , y0, y1] = area;
      for (let i = 0; i < count; i++) { const p = inArea(i, area), s = 0.016 + h(i, 5) * 0.022; draw(m, mat4.trs(p[0] + Math.sin(t * 0.7 + i) * 0.3, y1 - fr(h(i, 1) + (t * speed * (0.6 + h(i, 4) * 0.8)) / (y1 - y0)) * (y1 - y0), p[2], 0, s, s, s)); }
    },
    bubbles(draw, t, { count = 36, area = [-4, 4, 0, 5, -4, 3], color = [0.45, 0.80, 1.0], speed = 0.6 } = {}) {
      const [, , y0, y1] = area;
      for (let i = 0; i < count; i++) { const p = inArea(i, area), y = y0 + fr(h(i, 1) + (t * speed * (0.6 + h(i, 4) * 0.8)) / (y1 - y0)) * (y1 - y0), r = 0.03 + h(i, 5) * 0.07, x = p[0] + Math.sin(t * 1.6 + i) * 0.12; draw(mesh(`bub${color}`, (b) => b.at([0, 0, 0], { rx: Math.PI / 2 }, () => b.addLathe(0, 0, [[0.86, 0, color], [1, 0.05, color]], 20, [1, 0, 0.9]))), mat4.trs(x, y, p[2], 0, r, r, r), { glow: 0.7 }); life.halo(draw, x - r * 0.35, y + r * 0.35, p[2] + r * 0.3, r * 0.4, 0.9, [1, 1, 1]); }
    },
    rain(draw, t, { amount = 1, area = [-6, 6, 0, 8.5, -5, 5] } = {}) {
      const m = mesh('rain', (b) => b.addBox(0, 0, 0, 0.010, 0.55, 0.010, [0.55, 0.68, 0.86], [0.1, 0, 0.35])), [, , y0, y1] = area;
      for (let i = 0; i < 170 * Math.min(1, amount); i++) { const p = inArea(i, area), y = y1 - fr(h(i, 1) + (t * (11 + (i % 4) * 2.2)) / (y1 - y0)) * (y1 - y0); draw(m, mat4.trs(p[0] - (y1 - y) * 0.18, y, p[2], 0, 1, 1, 1)); }
    },
    /** Projected plant icon with scan rings and orbiting data dots. Put it 0.6 m above papan_holo. */
    hologram(draw, t, [x, y, z], { color = [0.16, 0.85, 0.95], s = 1, k = 1 } = {}) {
      const G = [1, 0, 0.9], fl = k * (0.85 + 0.1 * Math.sin(t * 13) * Math.sin(t * 3.1));
      const cone = mesh(`hcone${color}`, (b) => b.addLathe(0, 0, [[0.22, -0.62, color, [1, 0.4, 0.35]], [0.36, -0.2, color, [1, 0.4, 0.16]], [0.5, 0.35, color, [1, 0.4, 0.05]]], 32));
      const hoop = mesh(`hring${color}`, (b) => b.addLathe(0, 0, [[0.96, -0.02, color], [1, -0.02, color], [1, 0.02, color], [0.96, 0.02, color]], 40, G));
      const plant = mesh(`hplant${color}`, (b) => { b.addBox(0, -0.05, 0, 0.03, 0.5, 0.012, color, G); for (const [yy, d, L] of [[-0.12, 1, 0.26], [0.0, -1, 0.27], [0.12, 1, 0.2], [0.2, -1, 0.15]]) { const a = [0, yy, 0], q = [d * L * 0.5, yy + 0.02 + L * 0.12, 0], u = [d * L * 0.45, yy + 0.02 + L * 0.62, 0], e = [d * L, yy + L * 0.62, 0]; b.addTri(a, q, u, color, G); b.addTri(q, e, u, color.map((v) => v * 0.6), G); } b.addTri([-0.05, 0.2, 0], [0.05, 0.2, 0], [0, 0.36, 0], color, G); });
      const bob = Math.sin(t * 1.4) * 0.03, at = (yy, r, ry = 0) => mat4.trs(x, y + yy * s, z, ry, r * s, s, r * s);
      draw(cone, at(0, 1), { glow: 0.6 * fl });
      draw(plant, mat4.trs(x, y + bob, z, Math.sin(t * 0.6) * 0.7, s, s, s), { glow: 1.3 * fl });
      draw(hoop, at(-0.32 + bob, 0.34), { glow: fl }); draw(hoop, at(0.42 + bob, 0.26), { glow: 0.7 * fl }); draw(hoop, at(-0.3 + fr(t * 0.35) * 0.7, 0.3), { glow: 0.5 * fl * Math.sin(Math.PI * fr(t * 0.35)) });
      for (let i = 0; i < 6; i++) { const a = t * 0.9 + (i / 6) * TAU; life.halo(draw, x + Math.cos(a) * 0.44 * s, y + (Math.sin(a * 2 + i) * 0.12) * s, z + Math.sin(a) * 0.44 * s, 0.045 * s, 1.2 * fl, color); }
    },
  };
  return life;
}
