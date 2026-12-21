// Reusable 3D Kampung House Porch at night (hadi_house)
// Gable terracotta roof, warm lit windows, swinging front door (sceneProps.doorOpen 0..1) spilling warm
// interior light, porch lamp, potted plants, bamboo fences, neighbour houses, paved yard tiles
// (LESSON #009 readable floor), optional drizzle (sceneProps.rain 0..1).

import { createMeshBuilder, mat4 } from '../../engine/math.js';

export const HADI_HOUSE_META = {
  id: 'hadi_house',
  groundY: 0.06,
  safeZone: { xMin: -3.6, xMax: 3.6, zMin: 1.3, zMax: 5.2 },
  doorPos: [-0.2, 1.05],
  lampPositions: [
    [0.85, 2.45, 1.45],
    [-0.2, 1.4, 0.7],
    [-2.7, 1.7, 1.5],
    [2.7, 1.7, 1.5],
  ],
};

export function createHadiHouseEnvironment(gl) {
  const b = createMeshBuilder(gl);
  const stone = [0.34, 0.33, 0.38];

  // Yard + tile grid
  b.addBox(0, -0.05, 3.0, 34, 0.22, 16, stone, [0.8, 0.0, 0.0]);
  for (let x = -8; x <= 8; x += 0.8) b.addBox(x, 0.062, 3.0, 0.03, 0.006, 8, [0.22, 0.21, 0.26], [0.9, 0, 0]);
  for (let z = 1.0; z <= 7.0; z += 0.8) b.addBox(0, 0.062, z, 16, 0.006, 0.03, [0.22, 0.21, 0.26], [0.9, 0, 0]);
  // stepping-stone path to the door
  for (let i = 0; i < 5; i++) b.addCylinder(-0.2 + Math.sin(i) * 0.15, 0.07, 1.8 + i * 0.75, 0.32, 0.04, 'y', [0.52, 0.5, 0.48], [0.85, 0, 0], 14);

  // House body
  b.addBox(0, 1.6, -1.0, 7.6, 3.2, 4.0, [0.86, 0.74, 0.56], [0.85, 0, 0]);
  b.addBox(0, 0.22, 1.02, 7.8, 0.36, 0.1, [0.46, 0.36, 0.3], [0.8, 0, 0]);
  // wooden wall trim
  b.addBox(0, 3.12, 1.03, 7.7, 0.16, 0.08, [0.42, 0.26, 0.16], [0.7, 0, 0]);
  // Gable roof + overhang + ridge
  b.addPrism(0, 4.15, -1.0, 8.6, 1.9, 5.4, [0.66, 0.24, 0.15], [0.7, 0, 0]);
  b.addBox(0, 3.22, 1.55, 8.6, 0.1, 1.1, [0.5, 0.18, 0.12], [0.7, 0, 0]);
  b.addCylinder(0, 5.1, -1.0, 0.08, 8.7, 'x', [0.45, 0.15, 0.1], [0.6, 0, 0], 10);
  // porch posts
  [-2.0, 1.6].forEach((x) => b.addCylinder(x, 1.6, 2.05, 0.08, 3.2, 'y', [0.42, 0.26, 0.16], [0.7, 0, 0], 12));

  // Door frame + warm interior light behind the doorway
  b.addBox(-0.2, 1.12, 0.99, 1.06, 2.16, 0.04, [1.0, 0.74, 0.4], [0.2, 0, 0.95]);
  b.addBox(-0.78, 1.15, 1.06, 0.12, 2.3, 0.12, [0.36, 0.22, 0.13], [0.7, 0, 0]);
  b.addBox(0.38, 1.15, 1.06, 0.12, 2.3, 0.12, [0.36, 0.22, 0.13], [0.7, 0, 0]);
  b.addBox(-0.2, 2.32, 1.06, 1.3, 0.14, 0.12, [0.36, 0.22, 0.13], [0.7, 0, 0]);
  // house number plate
  b.addBox(0.75, 1.95, 1.06, 0.3, 0.2, 0.04, [0.12, 0.3, 0.55], [0.4, 0.2, 0.1]);

  // Windows with warm panes, frames, shutters
  [-2.7, 2.7].forEach((x) => {
    b.addBox(x, 1.75, 1.0, 1.3, 1.1, 0.05, [1.0, 0.8, 0.46], [0.2, 0, 0.78]);
    b.addBox(x, 1.75, 1.04, 0.06, 1.1, 0.06, [0.36, 0.22, 0.13], [0.7, 0, 0]);
    b.addBox(x, 1.75, 1.04, 1.3, 0.06, 0.06, [0.36, 0.22, 0.13], [0.7, 0, 0]);
    b.addBox(x, 1.17, 1.1, 1.5, 0.08, 0.2, [0.36, 0.22, 0.13], [0.7, 0, 0]);
    b.addBox(x - 0.82, 1.75, 1.06, 0.3, 1.2, 0.05, [0.18, 0.45, 0.38], [0.7, 0, 0]);
    b.addBox(x + 0.82, 1.75, 1.06, 0.3, 1.2, 0.05, [0.18, 0.45, 0.38], [0.7, 0, 0]);
  });

  // Porch lamp
  b.addBox(0.85, 2.62, 1.1, 0.06, 0.3, 0.2, [0.15, 0.15, 0.18], [0.3, 0.8, 0]);
  b.addSphere(0.85, 2.42, 1.22, 0.14, 0.17, 0.14, [1.0, 0.86, 0.55], [0.1, 0, 1.7], 10, 8);

  // Potted plants
  [[-1.45, 1.6], [1.2, 1.6], [-3.6, 1.6], [3.6, 1.6]].forEach(([x, z], i) => {
    b.addCylinder(x, 0.28, z, 0.24, 0.44, 'y', [0.62, 0.3, 0.18], [0.8, 0, 0], 14);
    b.addSphere(x, 0.75, z, 0.38, 0.42, 0.38, i % 2 ? [0.2, 0.55, 0.28] : [0.16, 0.48, 0.3], [0.7, 0, 0], 12, 8);
  });
  // Wooden bench on the porch
  b.addBox(2.2, 0.45, 1.55, 1.3, 0.08, 0.4, [0.5, 0.32, 0.18], [0.7, 0, 0]);
  [1.65, 2.75].forEach((x) => b.addBox(x, 0.25, 1.55, 0.08, 0.4, 0.36, [0.36, 0.22, 0.13], [0.7, 0, 0]));

  // Bamboo fences at the yard sides
  [-5.2, 5.2].forEach((x) => {
    for (let z = -0.6; z <= 6.4; z += 0.32) b.addCylinder(x, 0.55, z, 0.05, 1.1, 'y', [0.72, 0.62, 0.36], [0.7, 0, 0], 8);
    b.addCylinder(x, 0.8, 2.9, 0.035, 7.2, 'z', [0.6, 0.5, 0.3], [0.7, 0, 0], 8);
  });

  // Neighbour houses + trees in the background (silhouette depth)
  [[-10.5, -3.5, [0.62, 0.55, 0.5]], [10.5, -3.0, [0.55, 0.6, 0.66]]].forEach(([x, z, col]) => {
    b.addBox(x, 1.4, z, 5.5, 2.8, 4, col, [0.85, 0, 0]);
    b.addPrism(x, 3.5, z, 6.2, 1.5, 5, [0.45, 0.2, 0.14], [0.7, 0, 0]);
    b.addBox(x + 1.2, 1.5, z + 2.02, 0.9, 0.8, 0.04, [1.0, 0.78, 0.4], [0.2, 0, 0.6]);
  });
  [[-6.5, -5.5], [6.8, -6], [-14, -9], [13, -10]].forEach(([x, z]) => {
    b.addCylinder(x, 1.4, z, 0.16, 2.8, 'y', [0.36, 0.24, 0.16], [0.8, 0, 0], 10);
    b.addSphere(x, 3.4, z, 1.5, 1.4, 1.5, [0.12, 0.36, 0.22], [0.75, 0, 0], 12, 8);
  });
  const mesh = b.build();

  // Door panel (pivots on its hinge at x = -0.72)
  const d = createMeshBuilder(gl);
  d.addBox(0.5, 1.05, 0, 1.0, 2.1, 0.07, [0.48, 0.28, 0.15], [0.6, 0, 0]);
  d.addBox(0.5, 1.55, 0.045, 0.76, 0.7, 0.02, [0.42, 0.24, 0.13], [0.6, 0, 0]);
  d.addBox(0.5, 0.6, 0.045, 0.76, 0.7, 0.02, [0.42, 0.24, 0.13], [0.6, 0, 0]);
  d.addSphere(0.88, 1.05, 0.06, 0.05, 0.05, 0.05, [0.9, 0.75, 0.3], [0.2, 0.9, 0], 8, 6);
  const doorMesh = d.build();

  // Drizzle streaks
  const r = createMeshBuilder(gl);
  r.addBox(0, 0, 0, 0.012, 0.32, 0.012, [0.75, 0.85, 1.0], [0.1, 0, 0.55]);
  const dropMesh = r.build();
  const drops = Array.from({ length: 140 }, (_, i) => ({
    x: Math.sin(i * 12.9898) * 7.5,
    z: -1 + ((Math.cos(i * 4.1414) + 1) / 2) * 8,
    ph: (i * 0.137) % 1,
  }));

  function render(drawMesh, t, _speed, isShadowPass, sceneProps = {}) {
    drawMesh(mesh, mat4.identity());
    const open = Math.max(0, Math.min(1, sceneProps.doorOpen ?? 0));
    drawMesh(doorMesh, mat4.trs(-0.72, 0.06, 1.04, open * 1.55, 1, 1, 1));
    const rain = sceneProps.rain ?? 0;
    if (!isShadowPass && rain > 0) {
      const n = Math.floor(drops.length * rain);
      for (let i = 0; i < n; i++) {
        const dr = drops[i];
        const y = 5.5 - (((t * 0.9 + dr.ph) % 1) * 5.6);
        drawMesh(dropMesh, mat4.trs(dr.x, y, dr.z, 0, 1, 1, 1));
      }
    }
  }

  return { meta: HADI_HOUSE_META, render };
}
