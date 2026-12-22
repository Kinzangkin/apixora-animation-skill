// Reusable interior: the lantern room at the top of the lighthouse, brass Fresnel lamp included.
import { createMeshBuilder, mat4 } from '../../engine/math.js';
import { createCoastFx } from './coast_fx.js';

const RX = 0.95, RZ = 2.05, LAMP_Y = 1.86;

export const LANTERN_ROOM_META = {
  id: 'lantern_room',
  groundY: 0.06,
  safeZone: { xMin: -2.2, xMax: 0.35, zMin: 1.4, zMax: 3.6 },
  lampPositions: [[RX, LAMP_Y, RZ + 0.5]],
};
const mul = (c, f) => c.map((v) => v * f);

export function createLanternRoomEnvironment(gl) {
  const fx = createCoastFx(gl);
  const b = createMeshBuilder(gl, 'auto'); // wood grain on brown parts
  const WOOD = [0.27, 0.155, 0.085], IRON = [0.06, 0.075, 0.10], BRASS = [0.62, 0.40, 0.13], WALL = [0.30, 0.29, 0.30], STONE = [0.24, 0.25, 0.29];
  const IRON_M = [0.4, 0.5, 0], BRASS_M = [0.28, 0.75, 0];

  // Plank floor: staggered boards, each with its own tone
  b.addBox(0, -0.52, 2, 11, 1.0, 9, mul(WOOD, 0.2), [0.95, 0, 0]);
  for (let i = -14; i <= 14; i++) for (let k = -1; k <= 4; k++) {
    const v = Math.sin(i * 12.9 + k * 78.2) * 43758.5, tone = 0.72 + 0.5 * (v - Math.floor(v));
    b.addBevelBox(i * 0.34, 0.01, k * 2.2 + (i % 2) * 0.9, 0.325, 0.10, 2.18, mul(WOOD, tone), [0.72, 0, 0], 0.012);
  }
  // Curved wall, window sill, iron mullions, cornice
  const C = [0, 1.6], R = 3.9;
  const arc = (r, y0, y1, col, mat, seg = 40) => {
    for (let i = 0; i < seg; i++) {
      const a0 = Math.PI + (i / seg) * Math.PI, a1 = Math.PI + ((i + 1) / seg) * Math.PI, m = (a0 + a1) / 2;
      const q = (a, y) => [C[0] + Math.cos(a) * r, y, C[1] + Math.sin(a) * r];
      b.addQuad(q(a0, y0), q(a1, y0), q(a1, y1), q(a0, y1), [-Math.cos(m), 0, -Math.sin(m)], col, mat);
    }
  };
  const ledge = (r0, r1, y, col, mat, seg = 40) => {
    for (let i = 0; i < seg; i++) {
      const a0 = Math.PI + (i / seg) * Math.PI, a1 = Math.PI + ((i + 1) / seg) * Math.PI;
      const q = (a, r) => [C[0] + Math.cos(a) * r, y, C[1] + Math.sin(a) * r];
      b.addQuad(q(a0, r0), q(a1, r0), q(a1, r1), q(a0, r1), [0, 1, 0], col, mat);
    }
  };
  arc(R, 0.0, 0.18, mul(WOOD, 0.8), [0.8, 0, 0]);
  arc(R + 0.04, 0.18, 0.94, WALL, [0.85, 0, 0]);
  arc(R - 0.10, 0.94, 1.06, mul(WOOD, 1.3), [0.65, 0, 0]);
  ledge(R - 0.10, R + 0.2, 1.06, mul(WOOD, 1.5), [0.6, 0, 0]);
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI + (i / 10) * Math.PI, x = C[0] + Math.cos(a) * R, z = C[1] + Math.sin(a) * R;
    b.addCylinder(x, 2.75, z, 0.055, 3.4, 'y', IRON, IRON_M, 12);
    b.addCylinder(x, 0.56, z + 0.02, 0.035, 0.76, 'y', mul(WALL, 0.7), [0.8, 0, 0], 8);
  }
  arc(R, 2.62, 2.68, IRON, IRON_M);
  arc(R - 0.05, 4.10, 4.45, IRON, IRON_M);

  // Lamp: turned pedestal + brass frame + glass Fresnel rings
  b.addLathe(RX, RZ, [[0.52, 0.06, STONE], [0.52, 0.16, STONE], [0.44, 0.20, mul(STONE, 1.2)], [0.27, 0.34, IRON], [0.22, 0.62, IRON], [0.24, 0.86, IRON], [0.38, 1.00, IRON], [0.46, 1.06, BRASS], [0.48, 1.12, BRASS], [0.46, 1.17, mul(BRASS, 1.2)], [0.30, 1.19, BRASS], [0.24, 1.30, BRASS], [0.36, 1.40, BRASS], [0.40, 1.43, BRASS], [0.40, 1.48, mul(BRASS, 1.2)], [0.0, 1.49, BRASS]], 48, BRASS_M);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.26; b.addCylinder(RX + Math.cos(a) * 0.36, 1.86, RZ + Math.sin(a) * 0.36, 0.014, 0.76, 'y', BRASS, BRASS_M, 8); }
  for (const y of [1.58, 1.68, 2.04, 2.14]) b.addLathe(RX, RZ, [[0.345, y - 0.012, BRASS], [0.375, y - 0.012, BRASS], [0.375, y + 0.012, mul(BRASS, 1.3)], [0.345, y + 0.012, BRASS]], 40, BRASS_M);
  b.addLathe(RX, RZ, [[0.40, 2.24, BRASS], [0.43, 2.27, BRASS], [0.43, 2.31, mul(BRASS, 1.2)], [0.34, 2.40, BRASS], [0.20, 2.50, BRASS], [0.09, 2.55, BRASS], [0.07, 2.64, BRASS], [0.11, 2.68, BRASS], [0.09, 2.74, BRASS], [0, 2.76, BRASS]], 48, BRASS_M);

  // Lived-in corner: table, oil can, crate, coiled rope
  b.addBevelBox(-2.35, 0.72, 0.55, 1.05, 0.07, 0.60, mul(WOOD, 1.5), [0.7, 0, 0], 0.02);
  for (const [x, z] of [[-2.8, 0.32], [-1.9, 0.32], [-2.8, 0.78], [-1.9, 0.78]]) b.addBevelBox(x, 0.38, z, 0.07, 0.64, 0.07, WOOD, [0.8, 0, 0], 0.012);
  b.addLathe(-2.15, 0.55, [[0.10, 0.76, BRASS], [0.11, 0.92, BRASS], [0.03, 1.02, BRASS], [0.02, 1.12, BRASS]], 20, BRASS_M);
  b.addBevelBox(-2.55, 0.79, 0.52, 0.26, 0.05, 0.20, [0.42, 0.08, 0.07], [0.8, 0, 0], 0.01);
  b.addBevelBox(-2.52, 0.84, 0.53, 0.24, 0.05, 0.18, [0.10, 0.17, 0.26], [0.8, 0, 0], 0.01);
  for (let k = 0; k < 4; k++) b.addLathe(-1.35, -0.55, [[0.20, 0.07 + k * 0.055, [0.42, 0.32, 0.19]], [0.30, 0.095 + k * 0.055, [0.48, 0.37, 0.22]], [0.20, 0.12 + k * 0.055, [0.36, 0.27, 0.16]]], 24, [0.95, 0, 0]);
  const world = b.build();

  const mk = (r, c, m) => { const q = createMeshBuilder(gl); q.addSphere(0, 0, 0, r, r * 1.35, r, c, m, 20, 14); return q.build(); };
  const lit = mk(0.15, [1.0, 0.70, 0.30], [0.08, 0, 3.6]);
  const off = mk(0.15, [0.12, 0.15, 0.20], [0.10, 0.3, 0]);
  const spark = mk(0.012, [1.0, 0.62, 0.20], [0.1, 0, 4]);

  return {
    meta: LANTERN_ROOM_META,
    getLamps(t, p) {
      const flick = 1 + Math.sin(t * 13) * 0.03 + Math.sin(t * 7.3) * 0.03, k = (p.lampPower ?? 1) * flick;
      const s = p.strike ?? 0;
      return [[RX, LAMP_Y, RZ + 0.55, k], [RX - 0.2, LAMP_Y + 1.2, RZ - 1.6, k * 0.8], p.fly ? [p.fly[0], p.fly[1], p.fly[2] + 0.25, 0.5] : [0.24, 1.22, 3.0, Math.max(s * 0.75, p.matchLight ?? 0)], [-1.5, 1.9, 3.8, Math.max(k * 0.35, Math.min(1, (p.fireflyCount ?? 0) / 200) * 0.7)]];
    },
    render(draw, t, speed, isShadowPass, p = {}) {
      draw(world, mat4.identity());
      const power = p.lampPower ?? 1;
      draw(power > 0.08 ? lit : off, mat4.trs(RX, LAMP_Y, RZ, 0, 1, 1, 1));
      if (isShadowPass) return;
      fx.ocean(draw, t, -5.5);
      if (power > 0.08) { fx.halo(draw, RX, LAMP_Y, RZ, 0.55, 0.65 * power); fx.halo(draw, RX, LAMP_Y, RZ, 1.35, 0.20 * power); }
      if ((p.strike ?? 0) > 0.1) for (let i = 0; i < 9; i++) {
        const a = i * 2.4, s = ((1 - p.strike) * 0.35 + 0.04) * (0.35 + ((i * 5) % 7) * 0.2);
        draw(spark, mat4.trs((p.sparkAt?.[0] ?? 0.18) + Math.cos(a) * s, (p.sparkAt?.[1] ?? 1.20) + Math.sin(a) * s * 0.7 - s * s, 2.45, 0, 1, 1, 1));
      }
      if (p.shards) { fx.shards(draw, t, p.shards, -1.2, 2.3, -1.6); fx.shards(draw, t + 3, p.shards * 0.9, 0.6, 2.6, -1.8); }
      fx.fireflies(draw, t, p.fireflyCount ?? 0, p.fireflyGather ?? 0, [RX, LAMP_Y, RZ], { scale: 0.42, maxZ: 3.0, lead: p.fly, size: 0.75 });
      if ((p.rainIntensity ?? 0) > 0.05) fx.rain((m, tr, o) => { if (tr[14] < -2.4) draw(m, tr, o); }, t, p.rainIntensity);
    },
  };
}
