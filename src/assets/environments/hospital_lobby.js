// Reusable 3D Hospital Lobby / Cashier interior (hospital_lobby)
// Glossy tiled floor, cashier counter with glass divider, glowing red-cross sign, waiting chairs, plants,
// ceiling light panels and a daylight window wall. Actors behind the counter use `clamp: false`.

import { createMeshBuilder, mat4 } from '../../engine/math.js';

export const HOSPITAL_LOBBY_META = {
  id: 'hospital_lobby',
  groundY: 0.06,
  safeZone: { xMin: -5.0, xMax: 5.0, zMin: -0.4, zMax: 4.6 },
  counterZ: -1.6,
  lampPositions: [
    [-2.5, 5.6, -0.5],
    [2.5, 5.6, -0.5],
    [-2.5, 5.6, 3.0],
    [2.5, 5.6, 3.0],
  ],
};

export function createHospitalLobbyEnvironment(gl) {
  const b = createMeshBuilder(gl);
  // Floor + tile grid (readable ground plane)
  b.addBox(0, -0.05, 1.5, 24, 0.22, 16, [0.62, 0.66, 0.68], [0.25, 0.1, 0.0]);
  for (let x = -10; x <= 10; x += 1.0) b.addBox(x, 0.062, 1.5, 0.025, 0.006, 14, [0.62, 0.66, 0.7], [0.4, 0, 0]);
  for (let z = -4; z <= 8; z += 1.0) b.addBox(0, 0.062, z, 22, 0.006, 0.025, [0.62, 0.66, 0.7], [0.4, 0, 0]);

  // Walls
  b.addBox(0, 3.2, -4.3, 24, 6.4, 0.3, [0.66, 0.8, 0.78], [0.8, 0, 0]);
  b.addBox(0, 0.6, -4.12, 24, 1.1, 0.06, [0.2, 0.62, 0.6], [0.6, 0, 0]);
  b.addBox(-8.2, 3.2, 0, 0.3, 6.4, 9, [0.72, 0.78, 0.82], [0.8, 0, 0]);
  b.addBox(8.2, 3.2, 0, 0.3, 6.4, 9, [0.72, 0.78, 0.82], [0.8, 0, 0]);
  // daylight window wall (left)
  for (let z = -3; z <= 3; z += 1.6) b.addBox(-8.02, 3.0, z, 0.05, 3.2, 1.35, [0.78, 0.92, 1.0], [0.1, 0, 0.9]);
  // Red cross sign + hospital colour band
  b.addBox(2.6, 4.1, -4.1, 1.6, 0.48, 0.08, [1.0, 0.16, 0.2], [0.2, 0, 1.4]);
  b.addBox(2.6, 4.1, -4.1, 0.48, 1.6, 0.08, [1.0, 0.16, 0.2], [0.2, 0, 1.4]);
  b.addBox(-1.4, 3.15, -4.1, 2.4, 0.55, 0.08, [0.12, 0.55, 0.5], [0.3, 0, 0.6]); // cashier sign board

  // Cashier counter
  b.addBox(-1.4, 0.58, -1.6, 3.8, 1.04, 0.8, [0.18, 0.5, 0.55], [0.5, 0.1, 0]);
  b.addBox(-1.4, 1.14, -1.55, 4.0, 0.08, 1.0, [0.95, 0.95, 0.93], [0.2, 0.1, 0]);
  // open cashier window (frame only, so the cashier behind it stays visible)
  [-3.3, 0.5].forEach((x) => b.addBox(x, 1.65, -1.75, 0.06, 0.95, 0.06, [0.85, 0.88, 0.9], [0.3, 0.6, 0]));
  b.addBox(-1.4, 2.12, -1.75, 3.86, 0.06, 0.06, [0.85, 0.88, 0.9], [0.3, 0.6, 0]);
  b.addBox(-2.6, 1.25, -1.5, 0.5, 0.16, 0.36, [0.2, 0.22, 0.28], [0.4, 0.5, 0]); // card terminal / monitor base
  b.addBox(-2.6, 1.55, -1.62, 0.6, 0.42, 0.05, [0.3, 0.6, 0.95], [0.2, 0, 0.7]);
  // Waiting chairs
  for (let i = 0; i < 4; i++) {
    const x = 2.4 + i * 0.75;
    b.addBox(x, 0.46, 0.2, 0.62, 0.08, 0.55, [0.2, 0.45, 0.85], [0.5, 0, 0]);
    b.addBox(x, 0.8, -0.05, 0.62, 0.6, 0.08, [0.2, 0.45, 0.85], [0.5, 0, 0]);
  }
  b.addBox(3.5, 0.22, 0.2, 3.1, 0.06, 0.3, [0.4, 0.42, 0.46], [0.3, 0.8, 0]);
  // Plants
  [[-6.6, -3.2], [6.6, -3.2], [5.6, 2.6]].forEach(([x, z]) => {
    b.addCylinder(x, 0.32, z, 0.3, 0.52, 'y', [0.9, 0.9, 0.9], [0.4, 0, 0], 14);
    b.addSphere(x, 1.05, z, 0.5, 0.62, 0.5, [0.18, 0.58, 0.32], [0.7, 0, 0], 12, 8);
  });
  // Ceiling light panels
  [[-2.5, -0.5], [2.5, -0.5], [-2.5, 3], [2.5, 3]].forEach(([x, z]) => b.addBox(x, 6.0, z, 1.6, 0.06, 0.8, [1.0, 1.0, 0.96], [0.1, 0, 1.5]));
  const mesh = b.build();

  function render(drawMesh) {
    drawMesh(mesh, mat4.identity());
  }
  return { meta: HOSPITAL_LOBBY_META, render };
}
