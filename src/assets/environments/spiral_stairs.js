// Reusable interior: spiral staircase inside the tower. The character walks a helix: sceneProps.climb = step number (0..36).
// Pair with "camera": { "follow": true, ... }: +z points from the character toward the centre of the well.
import { createMeshBuilder, mat4 } from '../../engine/math.js';
import { createCoastFx } from './coast_fx.js';

const R_IN = 1.75, R_OUT = 3.05, R_WALL = 3.15, DA = 0.15, DY = 0.17, STEPS = 44;
export const SPIRAL_STAIRS_META = { id: 'spiral_stairs', groundY: 0.06, safeZone: { xMin: -3, xMax: 3, zMin: -3, zMax: 3 }, lampPositions: [[0, 2, 0]] };
const mul = (c, f) => c.map((v) => v * f);
const at = (a, r, y) => [Math.sin(a) * r, y, Math.cos(a) * r];

function path(climb) {
  const a = -climb * DA, i = Math.floor(climb), f = climb - i;
  const y = (i + Math.min(1, Math.max(0, (f - 0.25) / 0.5)) ** 2 * (3 - 2 * Math.min(1, Math.max(0, (f - 0.25) / 0.5)))) * DY; // rise during the step, rest on the tread
  return { pos: at(a, 2.25, y + 0.02), angle: a + Math.PI };
}

export function createSpiralStairsEnvironment(gl) {
  const fx = createCoastFx(gl);
  const b = createMeshBuilder(gl);
  const BRICK = [0.30, 0.25, 0.23], STONE = [0.33, 0.32, 0.34], IRON = [0.06, 0.07, 0.09], WOOD = [0.34, 0.19, 0.10];
  // Brick wall: every brick has its own tone, dark mortar behind
  const SEG = 52, ROW = 0.24, ROWS = 48;
  for (let i = 0; i < SEG; i++) { const a0 = (i / SEG) * Math.PI * 2, a1 = ((i + 1) / SEG) * Math.PI * 2, m = (a0 + a1) / 2; b.addQuad(at(a0, R_WALL + 0.03, -1), at(a1, R_WALL + 0.03, -1), at(a1, R_WALL + 0.03, 11), at(a0, R_WALL + 0.03, 11), [-Math.sin(m), 0, -Math.cos(m)], mul(BRICK, 0.35), [0.95, 0, 0]); }
  for (let r = 0; r < ROWS; r++) for (let i = 0; i < SEG; i++) {
    const v = Math.sin(i * 12.9 + r * 78.2) * 43758.5, h = v - Math.floor(v), off = r % 2 ? 0.5 : 0;
    const a0 = ((i + off + 0.03) / SEG) * Math.PI * 2, a1 = ((i + off + 0.97) / SEG) * Math.PI * 2, m = (a0 + a1) / 2, y = -1 + r * ROW, rr = R_WALL - h * 0.025;
    b.addQuad(at(a0, rr, y + 0.015), at(a1, rr, y + 0.015), at(a1, rr, y + ROW - 0.01), at(a0, rr, y + ROW - 0.01), [-Math.sin(m), 0.12 * (h - 0.5), -Math.cos(m)], mul(BRICK, 0.72 + h * 0.55), [0.92, 0, 0]);
  }
  for (let i = -4; i < STEPS; i++) {
    const v = Math.sin(i * 45.1) * 43758.5, tone = 0.85 + 0.3 * (v - Math.floor(v)), c = mul(STONE, tone);
    const a0 = -(i - 0.5) * DA + 0.012, a1 = -(i + 0.5) * DA - 0.012, y = i * DY + 0.02, m = (a0 + a1) / 2, th = 0.13;
    const T = [at(a0, R_IN, y), at(a0, R_OUT + 0.1, y), at(a1, R_OUT + 0.1, y), at(a1, R_IN, y)], B = T.map((p) => [p[0], p[1] - th, p[2]]);
    b.addQuad(...T, [0, 1, 0], c, [0.8, 0, 0]);
    b.addQuad(...B, [0, -1, 0], mul(c, 0.5), [0.9, 0, 0]);
    b.addQuad(T[0], T[3], B[3], B[0], [-Math.sin(m), 0, -Math.cos(m)], mul(c, 0.9), [0.85, 0, 0]);
    b.addQuad(T[0], T[1], B[1], B[0], [Math.cos(a0), 0, -Math.sin(a0)], mul(c, 0.8), [0.85, 0, 0]);
    // worn nosing catches the lantern light
    const n = 0.03; b.addQuad(at(a0, R_IN - 0.02, y + 0.004), at(a0, R_OUT, y + 0.004), at(a0 - n, R_OUT, y + 0.004), at(a0 - n, R_IN - 0.02, y + 0.004), [0, 1, 0], mul(c, 1.35), [0.6, 0, 0]);
    // baluster + rope-thin iron rail on the open side
    const p = at(m, R_IN + 0.04, y + 0.42);
    b.addCylinder(p[0], p[1], p[2], 0.013, 0.84, 'y', IRON, [0.4, 0.5, 0], 6);
    const r0 = at(-(i - 0.5) * DA, R_IN + 0.04, y + 0.76), r1 = at(-(i + 0.5) * DA, R_IN + 0.04, y + 0.76 + DY), up = (q) => [q[0], q[1] + 0.05, q[2]];
    b.addQuad(r0, r1, up(r1), up(r0), [-Math.sin(m), 0, -Math.cos(m)], WOOD, [0.6, 0, 0]);
  }
  // Slit windows with moonlight
  for (const k of [6, 17, 28, 39]) {
    const a = -k * DA, y = k * DY + 1.75, fr = (w, h, r, col, mat) => { const d = w / 2 / r; b.addQuad(at(a - d, r, y - h / 2), at(a + d, r, y - h / 2), at(a + d, r, y + h / 2), at(a - d, r, y + h / 2), [-Math.sin(a), 0, -Math.cos(a)], col, mat); };
    fr(0.62, 1.12, R_WALL - 0.05, mul(STONE, 1.2), [0.8, 0, 0]); fr(0.40, 0.90, R_WALL - 0.06, [0.20, 0.34, 0.62], [0.3, 0, 0.9]); fr(0.03, 0.9, R_WALL - 0.07, IRON, [0.5, 0, 0]); fr(0.4, 0.03, R_WALL - 0.07, IRON, [0.5, 0, 0]);
  }
  const world = b.build();
  return {
    meta: SPIRAL_STAIRS_META, path,
    getLamps(t, p) {
      const h = path(p.climb ?? 0), a = h.angle - Math.PI, fl = 1 + Math.sin(t * 12) * 0.04 + Math.sin(t * 7.7) * 0.04, k = (p.climb ?? 0);
      const l = at(a + 0.10, 1.75, h.pos[1] + 0.85);
      return [[...l, 1.0 * fl], [...at(a, 1.2, h.pos[1] + 1.9), 0.45 * fl], [...at(-(k + 6) * DA, 2.4, h.pos[1] + 2.6), 0.18], [0, -5, 0, 0]];
    },
    render(draw, t, speed, isShadowPass, p = {}) {
      draw(world, mat4.identity());
      if (isShadowPass) return;
      const h = path(p.climb ?? 0), a = h.angle - Math.PI, l = at(a + 0.115, 2.2, h.pos[1] + 0.58);
      fx.halo(draw, ...l, 0.42, 0.42);
    },
  };
}
