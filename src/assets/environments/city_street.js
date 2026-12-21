// Reusable Living 3D Urban Street Environment (city_street)
// Includes safeZone bounds to mathematically prevent characters from clipping through walls/curbs.

import { createMeshBuilder, mat4 } from '../../engine/math.js';

export const CITY_STREET_META = {
  id: 'city_street',
  groundY: 0.06,
  safeZone: { xMin: -3.2, xMax: 3.2, zMin: 2.25, zMax: 4.4 },
  lampPositions: [
    [-4.8, 4.3, 2.1],
    [4.8, 4.3, 2.1],
    [-2.6, 4.3, -6.0],
    [6.6, 4.3, -6.0],
  ],
};

export function clampToSafeZone(pos, safeZone = CITY_STREET_META.safeZone) {
  return [
    Math.max(safeZone.xMin, Math.min(safeZone.xMax, pos[0])),
    pos[1],
    Math.max(safeZone.zMin, Math.min(safeZone.zMax, pos[2])),
  ];
}

export function createCityStreetEnvironment(gl) {
  const city = createMeshBuilder(gl);

  // Sidewalks & Glossy Asphalt Road
  city.addBox(0, -0.05, 4.2, 46, 0.22, 4.8, [0.42, 0.44, 0.52], [0.72, 0.0, 0.0]);
  city.addBox(0, 0.07, 1.85, 46, 0.08, 0.24, [0.60, 0.62, 0.68], [0.58, 0.0, 0.0]);
  city.addBox(0, -0.10, -2.0, 46, 0.16, 7.6, [0.11, 0.13, 0.19], [0.22, 0.22, 0.0]);
  city.addBox(0, -0.05, -7.6, 46, 0.22, 3.8, [0.40, 0.42, 0.50], [0.72, 0.0, 0.0]);
  city.addBox(0, 0.07, -5.75, 46, 0.08, 0.24, [0.60, 0.62, 0.68], [0.58, 0.0, 0.0]);

  for (let x = -20; x <= 20; x += 2.6) {
    city.addBox(x, -0.014, -2.0, 1.3, 0.015, 0.15, [1.0, 0.80, 0.18], [0.45, 0.0, 0.08]);
  }
  for (let z = -5.0; z <= 1.0; z += 0.95) {
    city.addBox(3.4, -0.011, z, 2.2, 0.015, 0.46, [0.92, 0.94, 0.98], [0.55, 0.0, 0.03]);
  }

  const buildingSpecs = [
    { x: -12.0, w: 4.6, h: 11.5, d: 5.0, col: [0.26, 0.34, 0.52], win: [1.0, 0.80, 0.36], awning: [0.96, 0.22, 0.30], neon: [1.0, 0.26, 0.56] },
    { x: -7.1,  w: 4.8, h: 8.8,  d: 4.8, col: [0.72, 0.42, 0.34], win: [1.0, 0.88, 0.50], awning: [0.08, 0.72, 0.64], neon: [0.10, 0.98, 0.92] },
    { x: -2.0,  w: 5.0, h: 13.8, d: 5.4, col: [0.22, 0.29, 0.46], win: [1.0, 0.82, 0.40], awning: [1.0, 0.56, 0.12],  neon: [1.0, 0.66, 0.14] },
    { x: 3.3,   w: 4.8, h: 9.8,  d: 4.8, col: [0.54, 0.38, 0.56], win: [0.80, 0.92, 1.0], awning: [0.18, 0.48, 0.96], neon: [0.38, 0.66, 1.0] },
    { x: 8.4,   w: 5.0, h: 12.2, d: 5.2, col: [0.28, 0.38, 0.48], win: [1.0, 0.78, 0.36], awning: [0.92, 0.20, 0.44], neon: [1.0, 0.28, 0.70] },
    { x: 13.5,  w: 4.6, h: 8.4,  d: 4.6, col: [0.64, 0.48, 0.36], win: [1.0, 0.86, 0.48], awning: [0.14, 0.74, 0.42], neon: [0.22, 1.0, 0.58] },
  ];

  buildingSpecs.forEach((b, idx) => {
    const zCenter = -11.8 - (idx % 2) * 0.5;
    const frontZ = zCenter + b.d / 2;
    city.addBox(b.x, b.h / 2, zCenter, b.w, b.h, b.d, b.col, [0.72, 0.05, 0.0]);
    city.addBox(b.x, b.h + 0.15, zCenter, b.w + 0.28, 0.32, b.d + 0.28, [0.18, 0.22, 0.30], [0.55, 0.15, 0.0]);
    city.addBox(b.x, 1.25, frontZ + 0.03, b.w * 0.80, 2.15, 0.1, [1.0, 0.84, 0.48], [0.10, 0.3, 0.65]);
    city.addBox(b.x, 2.58, frontZ + 0.58, b.w * 0.88, 0.26, 1.15, b.awning, [0.55, 0.0, 0.05]);
    city.addBox(b.x + (idx % 2 ? 1.1 : -1.1), 3.38, frontZ + 0.18, 1.9, 0.56, 0.16, b.neon, [0.15, 0.1, 1.15]);
    const rows = Math.floor((b.h - 4.2) / 1.45);
    for (let r = 0; r < rows; r++) {
      for (let c = -1; c <= 1; c++) {
        const lit = ((idx * 7 + r * 3 + c * 5) & 3) !== 0;
        const wCol = lit ? b.win : [0.14, 0.20, 0.32];
        city.addBox(b.x + c * (b.w * 0.27), 4.4 + r * 1.45, frontZ + 0.03, 0.82, 0.92, 0.08, wCol, [0.08, 0.45, lit ? 0.78 : 0.0]);
      }
    }
  });

  for (let i = -3; i <= 3; i++) {
    const h = 15 + ((Math.abs(i * 13) + 5) % 10);
    city.addBox(i * 6.2 + 2.0, h / 2, -22.5, 4.8, h, 4.5, [0.14, 0.18, 0.32], [0.8, 0.0, 0.0]);
  }

  CITY_STREET_META.lampPositions.forEach(([lx, , lz]) => {
    const dir = lz > 0 ? -1 : 1;
    city.addCylinder(lx, 2.2, lz, 0.075, 4.4, 'y', [0.16, 0.19, 0.26], [0.22, 0.85, 0.0], 12);
    city.addCylinder(lx, 0.22, lz, 0.16, 0.44, 'y', [0.20, 0.24, 0.32], [0.28, 0.75, 0.0], 12);
    city.addBox(lx, 4.35, lz + dir * 0.46, 0.10, 0.10, 0.96, [0.16, 0.19, 0.26], [0.22, 0.85, 0.0]);
    city.addSphere(lx, 4.18, lz + dir * 0.88, 0.24, 0.24, 0.24, [1.0, 0.90, 0.62], [0.1, 0.0, 1.55], 12, 8);
  });

  city.addBox(-2.2, 0.38, 3.6, 1.5, 0.10, 0.55, [0.64, 0.36, 0.18], [0.55, 0.0, 0.0]);
  city.addBox(-2.2, 0.68, 3.85, 1.5, 0.42, 0.08, [0.64, 0.36, 0.18], [0.55, 0.0, 0.0]);
  city.addBox(-2.8, 0.22, 3.6, 0.10, 0.36, 0.45, [0.18, 0.20, 0.28], [0.25, 0.75, 0.0]);
  city.addBox(-1.6, 0.22, 3.6, 0.10, 0.36, 0.45, [0.18, 0.20, 0.28], [0.25, 0.75, 0.0]);

  for (let bx = -3.4; bx <= 3.6; bx += 2.3) {
    city.addCylinder(bx, 0.38, 2.1, 0.07, 0.64, 'y', [0.20, 0.23, 0.30], [0.22, 0.8, 0.0], 12);
    city.addSphere(bx, 0.70, 2.1, 0.075, 0.06, 0.075, [1.0, 0.82, 0.24], [0.18, 0.2, 0.45], 10, 6);
  }

  const cityMesh = city.build();

  // Smooth Stylized Cars
  function createCarMesh(paintCol) {
    const b = createMeshBuilder(gl);
    b.addBox(0, 0.52, 0, 2.55, 0.50, 1.24, paintCol, [0.12, 0.52, 0.0]);
    b.addSphere(-0.10, 0.82, 0, 1.15, 0.42, 0.58, [0.10, 0.16, 0.26], [0.06, 0.75, 0.0], 12, 8);
    b.addSphere(-0.10, 1.04, 0, 0.78, 0.22, 0.52, paintCol, [0.12, 0.52, 0.0], 12, 6);
    const wPos = [[0.78, 0.25, 0.62], [0.78, 0.25, -0.62], [-0.78, 0.25, 0.62], [-0.78, 0.25, -0.62]];
    wPos.forEach(([wx, wy, wz]) => {
      b.addCylinder(wx, wy, wz, 0.25, 0.18, 'z', [0.09, 0.09, 0.12], [0.72, 0.0, 0.0], 14);
      b.addCylinder(wx, wy, wz + (wz > 0 ? 0.02 : -0.02), 0.13, 0.17, 'z', [0.82, 0.86, 0.92], [0.15, 0.9, 0.0], 12);
    });
    b.addSphere(1.27, 0.54, 0.40, 0.08, 0.09, 0.14, [1.0, 0.96, 0.78], [0.1, 0.0, 1.7], 8, 6);
    b.addSphere(1.27, 0.54, -0.40, 0.08, 0.09, 0.14, [1.0, 0.96, 0.78], [0.1, 0.0, 1.7], 8, 6);
    b.addBox(-1.28, 0.56, 0.40, 0.08, 0.14, 0.28, [1.0, 0.14, 0.14], [0.1, 0.0, 1.65]);
    b.addBox(-1.28, 0.56, -0.40, 0.08, 0.14, 0.28, [1.0, 0.14, 0.14], [0.1, 0.0, 1.65]);
    return b.build();
  }

  const carPalette = [
    [0.95, 0.18, 0.24],
    [1.00, 0.78, 0.12],
    [0.14, 0.52, 0.96],
    [0.94, 0.96, 1.00],
    [0.10, 0.76, 0.58],
    [0.62, 0.26, 0.88],
  ];
  const carMeshes = carPalette.map(createCarMesh);
  const cars = [
    { mesh: carMeshes[0], startX: -12, speed: 5.2, z: -0.2, dir: 1,  phase: 0.2 },
    { mesh: carMeshes[1], startX: 4,   speed: 5.2, z: -0.2, dir: 1,  phase: 1.7 },
    { mesh: carMeshes[2], startX: 18,  speed: 5.2, z: -0.2, dir: 1,  phase: 3.1 },
    { mesh: carMeshes[3], startX: 14,  speed: 6.1, z: -3.8, dir: -1, phase: 0.8 },
    { mesh: carMeshes[4], startX: -2,  speed: 6.1, z: -3.8, dir: -1, phase: 2.3 },
    { mesh: carMeshes[5], startX: -17, speed: 6.1, z: -3.8, dir: -1, phase: 4.0 },
  ];

  // Lush Rounded Trees
  const trunkBuilder = createMeshBuilder(gl);
  trunkBuilder.addCylinder(0, 1.1, 0, 0.14, 2.2, 'y', [0.42, 0.24, 0.14], [0.82, 0.0, 0.0], 12);
  const trunkMesh = trunkBuilder.build();

  const canopyBuilder = createMeshBuilder(gl);
  canopyBuilder.addSphere(0, 0.65, 0, 0.92, 0.82, 0.92, [0.16, 0.62, 0.30], [0.68, 0.0, 0.0], 12, 8);
  canopyBuilder.addSphere(0.55, 1.05, 0.28, 0.66, 0.60, 0.66, [0.24, 0.74, 0.34], [0.62, 0.0, 0.0], 12, 8);
  canopyBuilder.addSphere(-0.50, 0.95, -0.24, 0.62, 0.58, 0.62, [0.12, 0.52, 0.28], [0.72, 0.0, 0.0], 12, 8);
  canopyBuilder.addSphere(0.05, 1.42, -0.05, 0.55, 0.50, 0.55, [0.34, 0.80, 0.36], [0.58, 0.0, 0.0], 10, 7);
  const canopyMesh = canopyBuilder.build();

  const treeCoords = [[-6.6, -6.9], [1.4, -6.9], [9.4, -6.9], [-3.8, 3.8], [3.8, 3.8]];

  const moteBuilder = createMeshBuilder(gl);
  moteBuilder.addSphere(0, 0, 0, 0.038, 0.038, 0.038, [1.0, 0.92, 0.65], [0.1, 0.0, 1.8], 6, 4);
  const moteMesh = moteBuilder.build();
  const motes = Array.from({ length: 24 }, (_, i) => ({
    x: Math.sin(i * 12.7) * 5.5,
    y: 0.7 + (i % 7) * 0.62,
    z: -3.5 + Math.cos(i * 7.3) * 4.5,
    sp: 0.35 + (i % 5) * 0.14,
    ph: i * 1.1,
  }));

  // Story prop: leather wallet with cash lying on the sidewalk (sceneProps.groundWallet = [x, z])
  const wb = createMeshBuilder(gl);
  wb.addBox(0, 0.025, 0, 0.2, 0.05, 0.13, [0.45, 0.25, 0.14], [0.55, 0.0, 0.0]);
  wb.addBox(0, 0.052, -0.03, 0.2, 0.006, 0.07, [0.34, 0.18, 0.1], [0.55, 0.0, 0.0]);
  wb.addBox(0.02, 0.06, 0.035, 0.17, 0.008, 0.09, [0.95, 0.36, 0.42], [0.6, 0.0, 0.0]);
  wb.addBox(-0.03, 0.068, 0.05, 0.17, 0.008, 0.09, [0.98, 0.45, 0.5], [0.6, 0.0, 0.0]);
  wb.addBox(0.05, 0.064, -0.02, 0.05, 0.006, 0.04, [1.0, 0.95, 0.78], [0.6, 0.0, 0.0]);
  const walletMesh = wb.build();

  // Drizzle streaks (sceneProps.rain 0..1)
  const rb = createMeshBuilder(gl);
  rb.addBox(0, 0, 0, 0.012, 0.34, 0.012, [0.75, 0.85, 1.0], [0.1, 0.0, 0.6]);
  const dropMesh = rb.build();
  const drops = Array.from({ length: 160 }, (_, i) => ({
    x: Math.sin(i * 12.9898) * 9,
    z: -6 + ((Math.cos(i * 4.1414) + 1) / 2) * 12,
    ph: (i * 0.137) % 1,
  }));

  function wrap(val, min, max) {
    const span = max - min;
    return ((((val - min) % span) + span) % span) + min;
  }

  function render(drawMesh, t, speed, isShadowPass, sceneProps = {}) {
    drawMesh(cityMesh, mat4.identity());
    if (sceneProps.groundWallet) {
      const [wx, wz] = sceneProps.groundWallet;
      drawMesh(walletMesh, mat4.trs(wx, CITY_STREET_META.groundY, wz, 0.35, 1, 1, 1));
    }
    const rain = sceneProps.rain ?? 0;
    if (!isShadowPass && rain > 0) {
      const n = Math.floor(drops.length * rain);
      for (let i = 0; i < n; i++) {
        const d = drops[i];
        drawMesh(dropMesh, mat4.trs(d.x, 6 - (((t * 0.9 + d.ph) % 1) * 6.1), d.z, 0, 1, 1, 1));
      }
    }

    if (!sceneProps.noTraffic) cars.forEach((c) => {
      const x = wrap(c.startX + c.speed * c.dir * t * speed, -24, 24);
      const bounce = Math.sin(t * 14.0 + c.phase) * 0.015;
      const ry = c.dir > 0 ? 0 : Math.PI;
      drawMesh(c.mesh, mat4.trs(x, bounce, c.z, ry, 1, 1, 1));
    });

    treeCoords.forEach(([tx, tz], i) => {
      drawMesh(trunkMesh, mat4.trs(tx, 0, tz, 0, 1, 1, 1));
      const swayX = Math.sin(t * 1.6 + i * 1.4) * 0.07;
      drawMesh(canopyMesh, mat4.trs(tx + swayX, 1.85, tz, swayX * 0.6, 1, 1, 1));
    });

    if (!isShadowPass) {
      motes.forEach((m) => {
        const my = m.y + Math.sin(t * m.sp + m.ph) * 0.25;
        const mx = m.x + Math.cos(t * m.sp * 0.7 + m.ph) * 0.35;
        drawMesh(moteMesh, mat4.trs(mx, my, m.z, t, 1, 1, 1));
      });
    }
  }

  return {
    meta: CITY_STREET_META,
    render,
  };
}
