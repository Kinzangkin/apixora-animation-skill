// Reusable Living 3D Coastal Lighthouse Environment (lighthouse_coast)
// Features: Stone cliff terrace, striped 3D lighthouse tower with dynamic beacon,
// animated glossy ocean waves, storm rain streaks, lightning flashes, and swirling glowing fireflies!

import { createMeshBuilder, mat4 } from '../../engine/math.js';

export const LIGHTHOUSE_COAST_META = {
  id: 'lighthouse_coast',
  groundY: 0.06,
  safeZone: { xMin: -2.4, xMax: 2.4, zMin: 1.85, zMax: 3.9 },
  lampPositions: [
    [0.2, 6.4, -3.2],   // Lighthouse beacon room!
    [-2.4, 2.2, 2.3],   // Foreground pier lantern
    [2.4, 2.2, 2.3],    // Right cliff lantern
    [0.0, 2.5, -1.5],   // Firefly / ocean bounce light
  ],
};

export function createLighthouseCoastEnvironment(gl) {
  const staticB = createMeshBuilder(gl);

  // Foreground Stone Cliff Terrace (top surface y = 0.06!)
  staticB.addBox(0, -1.44, 3.2, 11.0, 3.0, 5.4, [0.24, 0.27, 0.34], [0.80, 0.0, 0.0]);
  // Stone edge coping slabs along cliff edge
  for (let x = -4.8; x <= 4.8; x += 1.2) {
    staticB.addBox(x, 0.07, 0.62, 1.12, 0.14, 0.42, [0.34, 0.37, 0.44], [0.72, 0.0, 0.0]);
  }
  // Wooden safety posts & rope rail along cliff edge
  for (let x = -4.2; x <= 4.2; x += 2.1) {
    staticB.addCylinder(x, 0.48, 0.65, 0.065, 0.85, 'y', [0.36, 0.24, 0.16], [0.80, 0.0, 0.0], 10);
  }
  staticB.addBox(0, 0.78, 0.65, 8.6, 0.05, 0.05, [0.58, 0.46, 0.30], [0.85, 0.0, 0.0]);

  // Rocky headland under the lighthouse
  staticB.addSphere(0.2, -1.2, -3.2, 3.6, 2.2, 3.2, [0.18, 0.21, 0.28], [0.85, 0.0, 0.0], 14, 10);
  staticB.addSphere(-2.6, -1.5, -2.5, 2.2, 1.6, 2.0, [0.16, 0.19, 0.26], [0.88, 0.0, 0.0], 12, 8);
  staticB.addSphere(2.9, -1.6, -3.8, 2.4, 1.5, 2.2, [0.17, 0.20, 0.27], [0.88, 0.0, 0.0], 12, 8);

  // Iconic Striped 3D Lighthouse Tower (at x=0.2, z=-3.2)
  const lx = 0.2, lz = -3.2;
  // Base stone plinth
  staticB.addCylinder(lx, 0.8, lz, 1.35, 1.6, 'y', [0.30, 0.33, 0.40], [0.78, 0.0, 0.0], 18);
  // Alternating White & Coastal Red bands
  staticB.addCylinder(lx, 2.2, lz, 1.18, 1.3, 'y', [0.90, 0.90, 0.92], [0.60, 0.0, 0.0], 18);
  staticB.addCylinder(lx, 3.4, lz, 1.06, 1.2, 'y', [0.82, 0.20, 0.22], [0.58, 0.0, 0.0], 18);
  staticB.addCylinder(lx, 4.5, lz, 0.96, 1.1, 'y', [0.90, 0.90, 0.92], [0.60, 0.0, 0.0], 18);
  staticB.addCylinder(lx, 5.4, lz, 0.88, 0.8, 'y', [0.82, 0.20, 0.22], [0.58, 0.0, 0.0], 18);
  // Iron Gallery Balcony Ring
  staticB.addCylinder(lx, 5.88, lz, 1.18, 0.18, 'y', [0.15, 0.18, 0.24], [0.30, 0.80, 0.0], 18);
  // Lantern Room Dark Iron Pillars
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    staticB.addCylinder(lx + Math.cos(a) * 0.78, 6.45, lz + Math.sin(a) * 0.78, 0.04, 1.05, 'y', [0.14, 0.16, 0.22], [0.25, 0.85, 0.0], 8);
  }
  // Lighthouse Roof Dome & Spire
  staticB.addSphere(lx, 7.02, lz, 0.92, 0.52, 0.92, [0.16, 0.20, 0.28], [0.25, 0.75, 0.0], 16, 8);
  staticB.addCylinder(lx, 7.65, lz, 0.04, 0.75, 'y', [0.20, 0.24, 0.30], [0.20, 0.90, 0.0], 8);

  // Small warm keeper's door + tiny stairway window on lighthouse
  staticB.addBox(lx, 1.15, lz + 1.24, 0.56, 0.95, 0.12, [0.42, 0.26, 0.16], [0.70, 0.0, 0.0]);
  staticB.addBox(lx - 0.1, 3.4, lz + 1.04, 0.26, 0.38, 0.08, [1.0, 0.82, 0.42], [0.15, 0.1, 0.75]);
  staticB.addBox(lx + 0.15, 4.6, lz + 0.94, 0.24, 0.34, 0.08, [1.0, 0.82, 0.42], [0.15, 0.1, 0.75]);

  // Foreground Wooden Pier Lantern Post (left side)
  staticB.addCylinder(-2.4, 1.1, 2.3, 0.07, 2.2, 'y', [0.30, 0.20, 0.14], [0.78, 0.0, 0.0], 10);
  staticB.addBox(-2.15, 2.12, 2.3, 0.55, 0.08, 0.08, [0.24, 0.18, 0.14], [0.75, 0.0, 0.0]);
  staticB.addSphere(-1.95, 1.92, 2.3, 0.15, 0.18, 0.15, [1.0, 0.82, 0.42], [0.12, 0.0, 1.2], 10, 8);

  // Distant Village Headland on the far left (with warm glowing village windows!)
  staticB.addSphere(-11.5, -1.8, -14.0, 6.5, 2.6, 5.0, [0.12, 0.15, 0.22], [0.85, 0.0, 0.0], 12, 8);
  const huts = [[-9.2, -12.8], [-11.0, -13.4], [-12.8, -13.1], [-10.0, -14.6]];
  huts.forEach(([hx, hz]) => {
    staticB.addBox(hx, 0.9, hz, 1.2, 0.9, 1.0, [0.22, 0.24, 0.32], [0.75, 0.0, 0.0]);
    staticB.addBox(hx, 0.92, hz + 0.52, 0.32, 0.26, 0.06, [1.0, 0.78, 0.36], [0.1, 0.0, 0.95]);
  });

  const staticMesh = staticB.build();

  // Dynamic Lighthouse Beacon Core (scales/glows based on lampPower!)
  const beaconLitB = createMeshBuilder(gl);
  beaconLitB.addSphere(0, 0, 0, 0.62, 0.52, 0.62, [1.0, 0.88, 0.48], [0.08, 0.0, 2.6], 14, 10);
  const beaconLitMesh = beaconLitB.build();

  const beaconDarkB = createMeshBuilder(gl);
  beaconDarkB.addSphere(0, 0, 0, 0.56, 0.46, 0.56, [0.12, 0.16, 0.24], [0.15, 0.4, 0.0], 12, 8);
  const beaconDarkMesh = beaconDarkB.build();

  // Rotating Lighthouse Light Beam
  const beamB = createMeshBuilder(gl);
  beamB.addBox(5.5, 0, 0, 11.0, 0.48, 0.48, [1.0, 0.90, 0.52], [0.1, 0.0, 1.35]);
  beamB.addBox(-5.5, 0, 0, 11.0, 0.48, 0.48, [1.0, 0.90, 0.52], [0.1, 0.0, 1.35]);
  const beamMesh = beamB.build();

  // Animated Glossy Ocean Wave Strips
  const waveB = createMeshBuilder(gl);
  waveB.addBox(0, 0, 0, 54.0, 0.18, 2.8, [0.06, 0.14, 0.28], [0.14, 0.55, 0.0]);
  const waveMesh = waveB.build();
  const waveRows = Array.from({ length: 12 }, (_, i) => ({
    z: -1.8 - i * 2.5,
    phase: i * 0.75,
  }));

  // Storm Rain Streak Mesh
  const rainB = createMeshBuilder(gl);
  rainB.addBox(0, 0, 0, 0.018, 0.55, 0.018, [0.72, 0.84, 1.0], [0.1, 0.0, 0.95]);
  const rainMesh = rainB.build();
  const raindrops = Array.from({ length: 70 }, (_, i) => ({
    x: ((i * 37) % 100) / 10 - 5.0,
    yOff: ((i * 53) % 100) / 10,
    z: ((i * 29) % 100) / 10 - 4.5,
    sp: 9.0 + (i % 4) * 2.2,
  }));

  // Glowing Golden Fireflies (up to 110 swirling into the lighthouse!)
  const fireflyB = createMeshBuilder(gl);
  fireflyB.addSphere(0, 0, 0, 0.055, 0.055, 0.055, [1.0, 0.90, 0.34], [0.05, 0.0, 3.2], 8, 6);
  const fireflyMesh = fireflyB.build();
  const fireflies = Array.from({ length: 110 }, (_, i) => ({
    angle0: i * 2.39996,
    radius: 0.35 + (i % 15) * 0.42,
    height: 0.4 + ((i * 17) % 66) * 0.10,
    speed: 0.55 + (i % 7) * 0.16,
    zBias: -1.5 + Math.sin(i * 3.1) * 3.8,
  }));

  function render(drawMesh, t, speed, isShadowPass, sceneOpts = {}) {
    drawMesh(staticMesh, mat4.identity());

    // Ocean Waves
    waveRows.forEach((w) => {
      const y = -1.65 + Math.sin(t * 2.1 + w.phase) * 0.16;
      drawMesh(waveMesh, mat4.trs(0, y, w.z, 0, 1, 1, 1));
    });

    // Lighthouse Beacon (lit vs dead)
    const lampPower = sceneOpts.lampPower ?? 1.0;
    if (lampPower > 0.08) {
      const pulse = 1.0 + Math.sin(t * 4.5) * 0.04;
      const scale = Math.min(1.45, 0.85 + lampPower * 0.25) * pulse;
      drawMesh(beaconLitMesh, mat4.trs(lx, 6.45, lz, 0, scale, scale, scale));
      if (!isShadowPass) {
        const beamAngle = t * 0.85;
        drawMesh(beamMesh, mat4.trs(lx, 6.45, lz, beamAngle, 1.0, 0.7 + lampPower * 0.3, 0.7 + lampPower * 0.3));
      }
    } else {
      drawMesh(beaconDarkMesh, mat4.trs(lx, 6.45, lz, 0, 1, 1, 1));
    }

    if (isShadowPass) return;

    // Storm Rain
    const rain = sceneOpts.rainIntensity ?? 0.0;
    if (rain > 0.05) {
      const count = Math.floor(raindrops.length * Math.min(1, rain));
      for (let i = 0; i < count; i++) {
        const r = raindrops[i];
        const y = 8.5 - ((t * r.sp + r.yOff) % 10.0);
        const x = r.x - (8.5 - y) * 0.18; // wind-slanted rain
        drawMesh(rainMesh, mat4.trs(x, y, r.z, 0, 1, 1, 1));
      }
    }

    // Magical Fireflies (1 -> 2 -> 100+ swirling into the lighthouse!)
    const ffCount = Math.min(fireflies.length, Math.max(0, Math.floor(sceneOpts.fireflyCount ?? 0)));
    const gather = sceneOpts.fireflyGather ?? 0.0; // 0 = drifting near hero/ocean, 1 = spiraling into lighthouse beacon!
    for (let i = 0; i < ffCount; i++) {
      const f = fireflies[i];
      if (i === 0 && ffCount <= 3) {
        // First single firefly gently floating near the elder!
        const fx = 0.45 + Math.sin(t * 1.8 + i) * 0.45;
        const fy = 1.35 + Math.cos(t * 2.2 + i * 2) * 0.28 + i * 0.22;
        const fz = 2.15 + Math.sin(t * 1.4 + i) * 0.35;
        drawMesh(fireflyMesh, mat4.trs(fx, fy, fz, t, 1.25, 1.25, 1.25));
      } else {
        const ang = f.angle0 + t * f.speed;
        const rad = f.radius * (1.0 - gather * 0.76);
        const targetX = lx + Math.cos(ang) * rad;
        const targetZ = lz + Math.sin(ang) * rad;
        const targetY = 6.45 + Math.sin(ang * 2.0 + t * 2.0) * (0.45 + (1 - gather) * 1.8);

        const spreadX = Math.cos(ang) * (2.5 + f.radius * 0.9);
        const spreadZ = f.zBias + Math.sin(ang) * 2.2;
        const spreadY = f.height + Math.sin(t * 2.4 + f.angle0) * 0.35;

        const fx = spreadX + (targetX - spreadX) * gather;
        const fy = spreadY + (targetY - spreadY) * gather;
        const fz = spreadZ + (targetZ - spreadZ) * gather;
        const s = 0.8 + 0.45 * Math.sin(t * 5.0 + i);
        drawMesh(fireflyMesh, mat4.trs(fx, fy, fz, t, s, s, s));
      }
    }
  }

  return {
    meta: LIGHTHOUSE_COAST_META,
    render,
  };
}
