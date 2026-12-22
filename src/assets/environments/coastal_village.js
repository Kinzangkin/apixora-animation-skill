// Reusable timber-framed harbour village at night. Villager NPCs stand on `villagerSpots`.
import { createMeshBuilder, mat4 } from '../../engine/math.js';
import { createCoastFx } from './coast_fx.js';

export const COASTAL_VILLAGE_META = {
  id: 'coastal_village',
  groundY: 0.06,
  safeZone: { xMin: -3.2, xMax: 3.2, zMin: 1.9, zMax: 4.2 },
  villagerSpots: [[-0.82, 2.35], [0.22, 2.75], [1.22, 2.30]],
  lampPositions: [[-1.95, 2.75, 1.75], [2.35, 2.75, 1.75], [-3.7, 1.4, 2.2], [0.1, 1.5, 2.0, 0.6]],
};
const mul = (c, f) => c.map((v) => v * f);

export function createCoastalVillageEnvironment(gl) {
  const fx = createCoastFx(gl);
  const b = createMeshBuilder(gl, 'auto'); // wood grain on brown parts
  const TIMBER = [0.16, 0.09, 0.05], STONE = [0.25, 0.25, 0.28], IRON = [0.06, 0.07, 0.09], GLASS = [1.0, 0.62, 0.24];
  const W = [0.8, 0, 0];

  // Cobbles: rows of rounded stones with varied tone
  b.addBox(0, -1.02, 2.6, 20, 2.0, 7.4, mul(STONE, 0.35), [0.95, 0, 0]);
  for (let r = 0; r < 17; r++) for (let c = -17; c <= 17; c++) {
    const v = Math.sin(c * 12.9 + r * 78.2) * 43758.5, h = v - Math.floor(v);
    b.addBevelBox(c * 0.42 + (r % 2 ? 0.21 : 0), 0.0, -0.85 + r * 0.40, 0.39, 0.10 + h * 0.02, 0.37, mul(STONE, 0.75 + h * 0.6), [0.78, 0, 0], 0.05);
  }

  const house = (x, z, w, h, d, wall, roof) => {
    const f = z + d / 2;
    b.addBevelBox(x, 0.24, z, w + 0.14, 0.48, d + 0.14, mul(STONE, 1.1), [0.9, 0, 0], 0.04);
    b.addBox(x, h / 2 + 0.2, z, w, h, d, wall, [0.92, 0, 0]);
    // gable ends
    for (const s of [-1, 1]) b.addTri([x + s * w / 2, h + 0.2, z - d / 2], [x + s * w / 2, h + 0.2, z + d / 2], [x + s * w / 2, h + 1.45, z], wall, [0.92, 0, 0], [x, h, z]);
    // timber frame: posts, rails, one diagonal feel from short braces
    for (const bx of [-w / 2 + 0.07, w / 2 - 0.07]) b.addBevelBox(x + bx, h / 2 + 0.34, f + 0.02, 0.15, h - 0.28, 0.10, TIMBER, W, 0.02);
    for (const by of [2.02, h + 0.14]) b.addBevelBox(x, by, f + 0.03, w + 0.10, 0.14, 0.11, TIMBER, W, 0.02);
    for (let i = -2; i <= 2; i++) b.addBevelBox(x + (i * w) / 5, (2.02 + h + 0.14) / 2, f + 0.02, 0.09, h - 1.9, 0.08, TIMBER, W, 0.015);
    b.addGableRoof(x, h + 0.16, z, w + 0.55, 1.42, d + 0.75, roof, [0.85, 0, 0], 7);
    // chimney with cap
    b.addBevelBox(x + w * 0.28, h + 1.35, z - 0.25, 0.42, 1.1, 0.42, [0.24, 0.13, 0.11], [0.9, 0, 0], 0.03);
    b.addBevelBox(x + w * 0.28, h + 1.92, z - 0.25, 0.54, 0.10, 0.54, STONE, [0.9, 0, 0], 0.03);
    // door: step, frame, planks, hinges, handle
    b.addBevelBox(x, 0.14, f + 0.34, 1.05, 0.16, 0.50, mul(STONE, 1.3), [0.9, 0, 0], 0.03);
    b.addBevelBox(x, 0.98, f + 0.04, 0.90, 1.62, 0.12, TIMBER, W, 0.03);
    for (let i = -1; i <= 1; i++) b.addBevelBox(x + i * 0.225, 0.95, f + 0.10, 0.215, 1.46, 0.05, mul(roof, 0.8), W, 0.012);
    for (const y of [0.55, 1.35]) b.addBox(x - 0.10, y, f + 0.132, 0.46, 0.04, 0.012, IRON, [0.4, 0.6, 0]);
    b.addSphere(x + 0.24, 0.95, f + 0.15, 0.032, 0.032, 0.032, [0.6, 0.42, 0.15], [0.25, 0.8, 0], 8, 6);
    // windows: frame, glass, mullions, sill, shutters, flower box
    for (const s of [-1, 1]) {
      const wx = x + s * (w * 0.31);
      b.addBevelBox(wx, 1.38, f + 0.03, 0.62, 0.78, 0.10, TIMBER, W, 0.02);
      b.addBox(wx, 1.38, f + 0.085, 0.48, 0.64, 0.01, GLASS, [0.2, 0, 0.62]);
      b.addBox(wx, 1.38, f + 0.095, 0.03, 0.64, 0.02, TIMBER, W); b.addBox(wx, 1.44, f + 0.095, 0.48, 0.03, 0.02, TIMBER, W);
      b.addBevelBox(wx, 0.95, f + 0.13, 0.70, 0.13, 0.20, mul(TIMBER, 1.8), W, 0.02);
      for (let k = 0; k < 6; k++) b.addSphere(wx - 0.27 + k * 0.108, 1.04 + (k % 2) * 0.025, f + 0.14, 0.065, 0.055, 0.065, k % 3 === 1 ? [0.62, 0.12, 0.16] : [0.09, 0.22, 0.09], [0.9, 0, 0], 8, 6);
    }
  };
  house(-3.75, 0.0, 2.9, 2.5, 2.4, [0.52, 0.42, 0.31], [0.34, 0.11, 0.08]);
  house(0.1, -0.35, 3.5, 3.0, 2.5, [0.58, 0.52, 0.43], [0.10, 0.19, 0.28]);
  house(4.0, 0.05, 2.9, 2.4, 2.4, [0.46, 0.40, 0.32], [0.30, 0.14, 0.08]);

  // Barrels with hoops (lathe), crate with slats
  for (const [x, z, k] of [[-2.0, 1.45, 1], [-1.62, 1.72, 0.86]]) {
    const wood = [0.27, 0.15, 0.07], c = (y) => 0.06 + y * k;
    b.addLathe(x, z, [[0.20 * k, c(0), wood], [0.245 * k, c(0.14), wood], [0.262 * k, c(0.32), wood], [0.245 * k, c(0.50), wood], [0.20 * k, c(0.64), wood], [0.17 * k, c(0.64), mul(wood, 0.6)], [0.0, c(0.62), mul(wood, 0.8)]], 24, [0.8, 0, 0]);
    for (const [y, r] of [[0.12, 0.248], [0.50, 0.252]]) b.addLathe(x, z, [[r * k, c(y - 0.02), IRON], [(r + 0.008) * k, c(y), mul(IRON, 2)], [r * k, c(y + 0.04), IRON]], 24, [0.4, 0.6, 0]);
  }
  b.addBevelBox(2.55, 0.33, 1.6, 0.52, 0.52, 0.52, [0.22, 0.13, 0.07], W, 0.02);
  for (const y of [0.13, 0.33, 0.53]) b.addBevelBox(2.55, y, 1.87, 0.54, 0.13, 0.03, [0.33, 0.20, 0.10], W, 0.01);

  // Street lamps
  for (const x of [-1.95, 2.35]) {
    b.addLathe(x, 1.6, [[0.14, 0.05, IRON], [0.13, 0.14, IRON], [0.06, 0.24, IRON], [0.04, 0.34, IRON], [0.035, 2.45, IRON], [0.07, 2.50, IRON], [0.12, 2.56, IRON], [0.12, 2.59, mul(IRON, 2)], [0.0, 2.60, IRON]], 20, [0.4, 0.6, 0]);
    b.addLathe(x, 1.6, [[0.17, 2.92, IRON], [0.18, 2.95, IRON], [0.06, 3.07, IRON], [0.02, 3.16, IRON]], 20, [0.4, 0.6, 0]);
    for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.78; b.addCylinder(x + Math.cos(a) * 0.14, 2.75, 1.6 + Math.sin(a) * 0.14, 0.010, 0.36, 'y', IRON, [0.4, 0.6, 0], 6); }
    b.addSphere(x, 2.74, 1.6, 0.075, 0.11, 0.075, [1.0, 0.70, 0.32], [0.1, 0, 2.0], 12, 8);
  }
  // Bunting lights, hung in a catenary
  for (let i = 1; i < 12; i++) { const f = i / 12; b.addSphere(-1.95 + f * 4.3, 2.62 - Math.sin(f * Math.PI) * 0.34, 1.6, 0.028, 0.034, 0.028, [1.0, 0.70, 0.32], [0.1, 0, 2.2], 8, 6); }
  const world = b.build();

  return {
    meta: COASTAL_VILLAGE_META,
    render(draw, t, speed, isShadowPass, p = {}) {
      draw(world, mat4.identity());
      if (isShadowPass) return;
      fx.ocean(draw, t, -1.4);
      for (const x of [-1.95, 2.35]) fx.halo(draw, x, 2.74, 1.6, 0.55, 0.42);
      fx.fireflies(draw, t, p.fireflyCount ?? 0, 0, [0, 3, 0], { maxZ: 3.4 });
    },
  };
}
