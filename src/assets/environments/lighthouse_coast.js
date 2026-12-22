// Reusable 3D coastal lighthouse (exterior). Modeled per knowledge/MODELING_SKILL.md:
// one lathe silhouette, bands painted on it, then medium forms, then small details.
import { createMeshBuilder, mat4 } from '../../engine/math.js';
import { createCoastFx } from './coast_fx.js';

const LX = 0.2, LZ = -3.2, LAMP_Y = 6.45;

export const LIGHTHOUSE_COAST_META = {
  id: 'lighthouse_coast',
  groundY: 0.06,
  safeZone: { xMin: -2.4, xMax: 2.4, zMin: 1.85, zMax: 3.9 },
  lampPositions: [[LX, LAMP_Y, LZ], [-1.95, 1.92, 2.3], [LX, 1.9, LZ + 1.9], [0, 2.5, -1.5]],
};

const mul = (c, f) => c.map((v) => v * f);

export function createLighthouseCoastEnvironment(gl) {
  const fx = createCoastFx(gl);
  const b = createMeshBuilder(gl, 'auto'); // wood grain on brown parts
  const WHITE = [0.80, 0.78, 0.74], RED = [0.62, 0.10, 0.11], STONE = [0.27, 0.29, 0.34], IRON = [0.05, 0.065, 0.09], WOOD = [0.30, 0.17, 0.09];
  const ROCK = [0.20, 0.23, 0.29], GLASS = [1.0, 0.62, 0.22];
  const IRON_M = [0.35, 0.6, 0];

  // --- Terrace: individual paving slabs with gaps, on a rocky cliff
  b.addBox(0, -1.50, 3.2, 11.0, 3.0, 5.0, mul(STONE, 0.45), [0.9, 0, 0]);
  for (let r = 0; r < 7; r++) {
    for (let c = -5; c <= 5; c++) {
      const v = Math.sin(c * 12.9 + r * 78.2) * 43758.5, tone = 0.80 + 0.36 * (v - Math.floor(v));
      b.addBevelBox(c * 1.0 + (r % 2 ? 0.5 : 0), 0.01, 1.05 + r * 0.72, 0.965, 0.10, 0.685, mul(STONE, tone), [0.82, 0, 0], 0.02);
    }
  }
  for (let x = -5; x <= 5; x += 1.55) b.addRock(x, -0.75, 0.72, 0.95, 0.72, 0.55, ROCK, x + 9, 10, 7);
  for (let x = -4.4; x <= 4.4; x += 2.2) {
    b.addBevelBox(x, 0.46, 0.86, 0.13, 0.86, 0.13, WOOD, [0.85, 0, 0], 0.02);
    b.addBevelBox(x, 0.91, 0.86, 0.18, 0.05, 0.18, mul(WOOD, 1.3), [0.85, 0, 0], 0.015);
  }
  for (const y of [0.42, 0.74]) b.addBevelBox(0, y, 0.86, 9.2, 0.06, 0.05, mul(WOOD, 1.25), [0.85, 0, 0], 0.012);

  // --- Headland
  b.addRock(LX, -1.2, LZ, 3.9, 2.35, 3.3, ROCK, 1, 24, 14);
  b.addRock(-2.6, -1.4, -2.3, 2.2, 1.8, 1.9, ROCK, 2);
  b.addRock(2.9, -1.5, -3.2, 2.4, 1.8, 2.1, ROCK, 3);
  b.addRock(1.95, 0.0, -1.9, 0.7, 0.55, 0.6, ROCK, 4, 9, 6);
  b.addRock(-1.6, 0.1, -1.8, 0.55, 0.5, 0.5, ROCK, 5, 9, 6);

  // --- Tower: big form
  b.addLathe(LX, LZ, [[1.62, 0.2, STONE], [1.62, 0.55, STONE], [1.50, 0.62, mul(STONE, 1.25)], [1.42, 0.62, mul(STONE, 0.6)], [1.36, 1.35, STONE], [1.44, 1.42, mul(STONE, 1.3)], [1.44, 1.54, mul(STONE, 1.3)], [1.20, 1.58, STONE]], 48, [0.85, 0, 0]);
  const Y0 = 1.58, Y1 = 5.55;
  const radius = (y) => 0.70 + 0.48 * Math.pow(1 - (y - Y0) / (Y1 - Y0), 1.7);
  const body = [], N = 40;
  for (let i = 0; i <= N; i++) {
    const y = Y0 + ((Y1 - Y0) * i) / N;
    const band = Math.floor(Math.min(0.999, i / N) * 5) % 2 ? RED : WHITE;
    const ao = Math.min(1, 0.55 + (0.45 * i) / 4) * Math.min(1, 0.5 + (0.5 * (N - i)) / 5); // darker where it meets base and gallery
    body.push([radius(y), y, mul(band, ao)]);
  }
  b.addLathe(LX, LZ, body, 56, [0.6, 0, 0]);
  // --- Medium forms: corbel, gallery, lantern room, roof
  b.addLathe(LX, LZ, [[0.70, 5.50, mul(WHITE, 0.6)], [0.78, 5.62, mul(WHITE, 0.8)], [0.95, 5.74, WHITE], [1.16, 5.80, IRON], [1.20, 5.84, IRON], [1.20, 5.93, mul(IRON, 2)], [0.60, 5.94, mul(IRON, 1.6)]], 48, IRON_M);
  for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; b.addCylinder(LX + Math.cos(a) * 1.13, 6.12, LZ + Math.sin(a) * 1.13, 0.014, 0.38, 'y', IRON, IRON_M, 6); }
  for (const y of [6.13, 6.31]) b.addLathe(LX, LZ, [[1.115, y - 0.016, IRON], [1.147, y - 0.016, IRON], [1.147, y + 0.016, mul(IRON, 2)], [1.115, y + 0.016, IRON], [1.115, y - 0.016, IRON]], 48, IRON_M);
  b.addLathe(LX, LZ, [[0.66, 5.93, IRON], [0.66, 6.10, IRON], [0.60, 6.13, mul(IRON, 2)]], 32, IRON_M);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; b.addCylinder(LX + Math.cos(a) * 0.61, 6.50, LZ + Math.sin(a) * 0.61, 0.018, 0.80, 'y', IRON, IRON_M, 6); }
  b.addLathe(LX, LZ, [[0.60, 6.86, IRON], [0.78, 6.88, IRON], [0.78, 6.94, mul(IRON, 2.2)], [0.62, 7.02, RED], [0.46, 7.18, RED], [0.26, 7.32, RED], [0.10, 7.44, RED], [0.07, 7.52, IRON], [0.10, 7.57, IRON], [0.10, 7.64, IRON], [0.02, 7.70, IRON], [0.012, 8.1, IRON]], 40, [0.45, 0.2, 0]);
  // --- Small details: windows (frame + recessed pane + mullions + sill) and door
  for (const [y, a] of [[2.75, 0.32], [3.75, -0.25], [4.70, 0.18]]) {
    const r = radius(y), x = LX + Math.sin(a) * r, z = LZ + Math.cos(a) * r + 0.05;
    b.addBevelBox(x, y, z, 0.34, 0.50, 0.12, mul(WHITE, 0.85), [0.7, 0, 0], 0.025);
    b.addBox(x, y + 0.01, z + 0.062, 0.22, 0.37, 0.01, GLASS, [0.3, 0, 0.7]);
    b.addBox(x, y, z + 0.072, 0.022, 0.37, 0.012, WOOD);
    b.addBox(x, y + 0.02, z + 0.072, 0.22, 0.022, 0.012, WOOD);
    b.addBevelBox(x, y - 0.28, z + 0.05, 0.42, 0.06, 0.16, mul(STONE, 1.4), [0.8, 0, 0], 0.015);
  }
  b.addBevelBox(LX, 1.18, LZ + 1.42, 0.86, 1.30, 0.22, mul(STONE, 1.5), [0.85, 0, 0], 0.04);
  b.addBox(LX, 1.12, LZ + 1.54, 0.58, 1.08, 0.02, WOOD);
  for (const dx of [-0.145, 0, 0.145]) b.addBox(LX + dx, 1.12, LZ + 1.552, 0.014, 1.08, 0.01, mul(WOOD, 0.35));
  b.addSphere(LX + 0.21, 1.10, LZ + 1.57, 0.025, 0.025, 0.025, [0.8, 0.6, 0.25], [0.2, 0.9, 0], 8, 6);

  // --- Terrace lantern post: bracket, cage, glass
  b.addBevelBox(-2.4, 1.15, 2.3, 0.12, 2.3, 0.12, WOOD, [0.85, 0, 0], 0.02);
  b.addBevelBox(-2.17, 2.22, 2.3, 0.60, 0.08, 0.08, WOOD, [0.85, 0, 0], 0.015);
  b.addLathe(-1.95, 2.3, [[0.13, 1.74, IRON], [0.14, 1.78, IRON], [0.10, 1.80, IRON]], 20, IRON_M);
  b.addLathe(-1.95, 2.3, [[0.15, 2.05, IRON], [0.16, 2.08, IRON], [0.05, 2.17, IRON], [0.02, 2.20, IRON]], 20, IRON_M);
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.78; b.addCylinder(-1.95 + Math.cos(a) * 0.125, 1.92, 2.3 + Math.sin(a) * 0.125, 0.010, 0.28, 'y', IRON, IRON_M, 6); }
  b.addSphere(-1.95, 1.90, 2.3, 0.075, 0.10, 0.075, [1.0, 0.70, 0.30], [0.12, 0, 1.6], 12, 8);

  // --- Distant village across the bay
  b.addRock(-11.5, -1.9, -14.0, 6.5, 2.6, 5.0, mul(ROCK, 0.7), 6, 18, 9);
  [[-9.2, -11.6], [-10.7, -12.2], [-12.4, -11.9], [-10.0, -13.4], [-11.8, -13.6]].forEach(([x, z], i) => {
    const y = 0.35 + (i % 3) * 0.22;
    b.addBox(x, y, z, 1.0, 0.8, 0.9, [0.20, 0.19, 0.22], [0.8, 0, 0]);
    b.addGableRoof(x, y + 0.40, z, 1.2, 0.5, 1.1, [0.24, 0.10, 0.09], [0.8, 0, 0], 3);
    b.addBox(x - 0.2, y + 0.02, z + 0.46, 0.18, 0.22, 0.03, GLASS, [0.2, 0, 1.0]);
    b.addBox(x + 0.22, y + 0.02, z + 0.46, 0.18, 0.22, 0.03, GLASS, [0.2, 0, 1.0]);
  });
  const world = b.build();

  const litB = createMeshBuilder(gl); litB.addSphere(0, 0, 0, 0.24, 0.30, 0.24, [1.0, 0.72, 0.32], [0.08, 0, 3.4], 18, 12);
  const lit = litB.build();
  const offB = createMeshBuilder(gl); offB.addSphere(0, 0, 0, 0.24, 0.30, 0.24, [0.10, 0.13, 0.18], [0.12, 0.3, 0], 18, 12);
  const off = offB.build();
  const beamB = createMeshBuilder(gl);
  for (const d of [1, -1]) beamB.addLightCone(15, 0.10, 1.25, [1.0, 0.76, 0.40], 0.42, d);
  const beam = beamB.build();

  /** Lamps follow the story: a dead beacon stops lighting the tower; a lone firefly lights the scene. */
  function getLamps(t, p) {
    const power = p.lampPower ?? 1, few = (p.fireflyCount ?? 0) >= 1 && (p.fireflyCount ?? 0) < 4;
    const post = p.postLantern ?? 1;
    return [[LX, LAMP_Y, LZ + 0.9, power * 1.3], [-1.95, 1.90, 2.45, post], [LX, 1.9, LZ + 2.6, 0.35 * post],
      few ? [...(p.fly || fx.firstFly(t)), 0.42] : [0, 2.6, 4.6, Math.min(1, (p.fireflyCount ?? 0) / 130) * 0.9]];
  }

  function render(draw, t, speed, isShadowPass, p = {}) {
    draw(world, mat4.identity());
    if (!isShadowPass) fx.ocean(draw, t);
    const power = p.lampPower ?? 1;
    draw(power > 0.08 ? lit : off, mat4.trs(LX, LAMP_Y, LZ, 0, 1, 1, 1));
    if (isShadowPass) return;
    if (power > 0.08) {
      const k = Math.min(1.6, power);
      draw(beam, mat4.trs(LX, LAMP_Y, LZ, t * (p.beamSpeed ?? 0.55) + 0.5, 1, 1, 1), { glow: k });
      fx.halo(draw, LX, LAMP_Y, LZ, 0.95, 0.55 * k);
      fx.halo(draw, LX, LAMP_Y, LZ, 2.1, 0.16 * k);
    }
    if ((p.postLantern ?? 1) > 0.1) fx.halo(draw, -1.95, 1.90, 2.3, 0.42, 0.40);
    if ((p.rainIntensity ?? 0) > 0.05) fx.rain(draw, t, p.rainIntensity);
    if (p.glitter) fx.glitter(draw, t, p.glitter);
    if (p.stream) fx.stream(draw, t, p.stream, [19, 0.9, -21], [LX, LAMP_Y, LZ]);
    fx.shards(draw, t, p.shards ?? 0, LX, LAMP_Y, LZ);
    fx.fireflies(draw, t, p.fireflyCount ?? 0, p.fireflyGather ?? 0, [LX, LAMP_Y, LZ], { lead: p.fly });
  }

  return { meta: LIGHTHOUSE_COAST_META, render, getLamps };
}
