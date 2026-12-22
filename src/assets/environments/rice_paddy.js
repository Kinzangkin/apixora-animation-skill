// Reusable Living 3D Indonesian Rice Paddy Environment (rice_paddy)
// Features: grassy foreground bank + irrigation canal, raised pematang dikes, two neighbouring plots
// (Darmo = jajar legowo 2:1, Neighbor = dense/messy "rapat"), growth + ripeness (green -> gold) controls,
// reflective paddy water level (flooded / macak-macak / dry), tilled furrows, water buffalo plowing,
// white egrets, flying bird flock, dragonflies, spider web, brown planthopper (wereng) swarm,
// salt-water seed basin (floating vs sinking seeds), seedbed nursery, rice sheaves, gubuk hut,
// coconut palms, terraced hills and volcano backdrop.
//
// sceneProps (all optional):
//   growth (0..1), ripeness (0..1), neighborGrowth, neighborRipeness, neighborSickly (0..1), neighborLodged (bool)
//   plantedRows (0..1 fraction of Darmo plot planted), harvestCut (0..1), sheaves (count)
//   waterLevel (0 dry .. 1 flooded), tilled (0..1), buffalo (bool), egrets (bool), birds (bool)
//   seedBasin (bool), seedSort (0..1), seedbed (0..1 growth), dragonflies (count), spiderWeb (bool)
//   wereng (count), lanternLit (bool), mist (0..1)

import { createMeshBuilder, mat4 } from '../../engine/math.js';

export const FIELD_Y = -0.10;
export const BANK_Y = 0.06;

export const RICE_PADDY_META = {
  id: 'rice_paddy',
  groundY: BANK_Y,
  // Hero may walk on the bank AND step into the near paddy plot (planting / harvesting / inspecting)
  safeZone: { xMin: -8.5, xMax: 8.5, zMin: -3.0, zMax: 4.6 },
  lampPositions: [
    [6.1, 1.55, 3.0],   // gubuk lantern
    [-6.0, 2.2, -2.0],
    [6.0, 2.2, -6.0],
    [0.0, 3.0, 1.0],
  ],
  groundAt(x, z) {
    if (z >= 1.9) return BANK_Y;                 // foreground bank / main dike
    if (Math.abs(x) < 0.22 && z > -14) return 0.04; // middle dike between the two plots
    return FIELD_Y;
  },
};

function rand(seed) {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

// One rice clump (rumpun): several leaf blades fanning out from the base (+ optional panicles)
function addClump(b, x, z, h, blades, seed, col, leafDroop = 0.0) {
  for (let i = 0; i < blades; i++) {
    const a = (i / blades) * Math.PI * 2 + rand(seed + i) * 0.8;
    const lean = 0.10 + rand(seed + i * 3.1) * 0.18 + leafDroop;
    const hh = h * (0.72 + rand(seed + i * 7.7) * 0.4);
    const dx = Math.cos(a), dz = Math.sin(a);
    const w = 0.014;
    const px = -dz * w, pz = dx * w;
    const midX = x + dx * lean * hh * 0.45, midZ = z + dz * lean * hh * 0.45, midY = FIELD_Y + hh * 0.55;
    const tipX = x + dx * lean * hh * (1.3 + leafDroop * 2.2), tipZ = z + dz * lean * hh * (1.3 + leafDroop * 2.2);
    const tipY = FIELD_Y + hh * (1.0 - leafDroop * 0.9);
    const shadeK = 0.82 + rand(seed + i * 1.3) * 0.3;
    const c = [col[0] * shadeK, col[1] * shadeK, col[2] * shadeK];
    const n = [dx * 0.35, 0.9, dz * 0.35];
    b.addQuad([x + px, FIELD_Y, z + pz], [x - px, FIELD_Y, z - pz], [midX - px * 0.9, midY, midZ - pz * 0.9], [midX + px * 0.9, midY, midZ + pz * 0.9], n, c, [0.62, 0.0, 0.0]);
    b.addQuad([midX + px * 0.9, midY, midZ + pz * 0.9], [midX - px * 0.9, midY, midZ - pz * 0.9], [tipX, tipY, tipZ], [tipX, tipY, tipZ], n, [c[0] * 1.08, c[1] * 1.08, c[2] * 1.05], [0.58, 0.0, 0.0]);
  }
}

// Drooping grain panicle (malai) — a curved strip of 3 quads hanging from the clump top
function addPanicle(b, x, z, h, seed) {
  const a = rand(seed) * Math.PI * 2;
  const dx = Math.cos(a), dz = Math.sin(a);
  const w = 0.022;
  const px = -dz * w, pz = dx * w;
  const pts = [
    [x, FIELD_Y + h * 0.92, z],
    [x + dx * 0.06, FIELD_Y + h * 1.02, z + dz * 0.06],
    [x + dx * 0.13, FIELD_Y + h * 0.98, z + dz * 0.13],
    [x + dx * 0.18, FIELD_Y + h * 0.84, z + dz * 0.18],
  ];
  const col = [0.80, 0.86, 0.40];
  for (let i = 0; i < 3; i++) {
    const p0 = pts[i], p1 = pts[i + 1];
    const ww = i === 0 ? 0.6 : 1.0;
    b.addQuad([p0[0] + px * ww, p0[1], p0[2] + pz * ww], [p0[0] - px * ww, p0[1], p0[2] - pz * ww], [p1[0] - px, p1[1], p1[2] - pz], [p1[0] + px, p1[1], p1[2] + pz], [0, 1, 0], col, [0.45, 0.0, 0.0]);
    b.addQuad([p0[0], p0[1] + 0.012, p0[2]], [p0[0], p0[1] - 0.012, p0[2]], [p1[0], p1[1] - 0.016, p1[2]], [p1[0], p1[1] + 0.016, p1[2]], [px * 30, 0.5, pz * 30], col, [0.45, 0.0, 0.0]);
  }
}

function addPrismRoof(b, cx, baseY, cz, w, d, h, col, mat) {
  const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2, ry = baseY + h;
  // Two sloped thatch planes (ridge along x)
  b.addQuad([x0, baseY, z1], [x1, baseY, z1], [x1, ry, cz], [x0, ry, cz], [0, 0.7, 0.7], col, mat);
  b.addQuad([x1, baseY, z0], [x0, baseY, z0], [x0, ry, cz], [x1, ry, cz], [0, 0.7, -0.7], col, mat);
  // Gable triangles
  b.addQuad([x0, baseY, z0], [x0, baseY, z1], [x0, ry, cz], [x0, ry, cz], [-1, 0, 0], col.map((c) => c * 0.8), mat);
  b.addQuad([x1, baseY, z1], [x1, baseY, z0], [x1, ry, cz], [x1, ry, cz], [1, 0, 0], col.map((c) => c * 0.8), mat);
}

function addPalm(b, x, z, h, seed) {
  // Curved segmented trunk
  const lean = (rand(seed) - 0.5) * 0.5;
  const segs = 7;
  let tx = x, ty = 0, tz = z;
  for (let i = 0; i < segs; i++) {
    const nx = x + lean * Math.pow((i + 1) / segs, 2) * h * 0.4;
    b.addCylinder((tx + nx) / 2, ty + h / segs / 2, tz, 0.13 - i * 0.008, h / segs + 0.02, 'y', [0.42, 0.33, 0.24], [0.9, 0.0, 0.0], 8);
    tx = nx; ty += h / segs;
  }
  // Crown: drooping fronds
  for (let f = 0; f < 9; f++) {
    const a = (f / 9) * Math.PI * 2 + rand(seed + f) * 0.3;
    const dx = Math.cos(a), dz = Math.sin(a);
    const L = 1.7 + rand(seed + f * 2) * 0.5;
    const w = 0.32;
    const px = -dz * w, pz = dx * w;
    const mid = [tx + dx * L * 0.5, ty + 0.35, tz + dz * L * 0.5];
    const tip = [tx + dx * L, ty - 0.55, tz + dz * L];
    const col = [0.16 + rand(seed + f) * 0.05, 0.45, 0.16];
    b.addQuad([tx, ty, tz], [tx, ty + 0.02, tz], [mid[0] - px, mid[1], mid[2] - pz], [mid[0] + px, mid[1], mid[2] + pz], [0, 1, 0], col, [0.7, 0, 0]);
    b.addQuad([mid[0] + px, mid[1], mid[2] + pz], [mid[0] - px, mid[1], mid[2] - pz], tip, tip, [0, 1, 0], col.map((c) => c * 0.9), [0.7, 0, 0]);
  }
  b.addSphere(tx, ty - 0.12, tz, 0.2, 0.18, 0.2, [0.36, 0.30, 0.12], [0.8, 0, 0], 8, 6); // coconuts
}

export function createRicePaddyEnvironment(gl) {
  const S = createMeshBuilder(gl);

  /* ---------------- Ground: bank, dikes, field bed ---------------- */
  // Foreground grassy bank (top y = 0.06)
  S.addBox(0, -0.6, 8.2, 60, 1.32, 12.6, [0.33, 0.52, 0.20], [0.92, 0, 0]);
  // Earthy dike edge strip where the bank meets the paddy
  S.addBox(0, -0.02, 1.98, 60, 0.16, 0.22, [0.45, 0.34, 0.22], [0.95, 0, 0]);
  // Field bed (mud), top at FIELD_Y - 0.002
  S.addBox(0, FIELD_Y - 0.5, -12.0, 60, 0.996, 27.8, [0.30, 0.21, 0.13], [0.95, 0, 0]);
  // Middle pematang (between neighbour plot and Darmo plot)
  S.addBox(0, -0.03, -6.05, 0.42, 0.14, 15.9, [0.38, 0.46, 0.20], [0.92, 0, 0]);
  // Far cross dike
  S.addBox(0, -0.03, -14.1, 60, 0.14, 0.4, [0.38, 0.46, 0.20], [0.92, 0, 0]);
  // Outer side dikes
  [-10.2, 10.2].forEach((x) => S.addBox(x, -0.03, -6.05, 0.42, 0.14, 15.9, [0.38, 0.46, 0.20], [0.92, 0, 0]));

  // Irrigation canal (saluran irigasi) in the foreground bank
  S.addBox(0, -0.04, 5.2, 60, 0.22, 0.7, [0.40, 0.36, 0.30], [0.9, 0, 0]);
  S.addBox(0, 0.0, 5.2, 60, 0.02, 0.58, [0.20, 0.36, 0.42], [0.08, 0.55, 0.0]);

  // Grass tufts along the bank & dike edges
  for (let i = 0; i < 180; i++) {
    const x = -13 + rand(i) * 26;
    const z = 2.15 + rand(i + 99) * 7.5;
    if (Math.abs(z - 5.2) < 0.5) continue;
    if (Math.abs(x - 1.6) < 1.4 && z < 4.2) continue; // keep the hero's standing area clean
    const h = 0.12 + rand(i + 7) * 0.16;
    for (let k = 0; k < 4; k++) {
      const a = k * 1.6 + rand(i * 3 + k) * 1.0;
      const dx = Math.cos(a) * 0.05, dz = Math.sin(a) * 0.05;
      S.addQuad([x - dz * 0.3, BANK_Y, z + dx * 0.3], [x + dz * 0.3, BANK_Y, z - dx * 0.3], [x + dx, BANK_Y + h, z + dz], [x + dx, BANK_Y + h, z + dz], [0, 1, 0], [0.30 + rand(i + k) * 0.1, 0.56, 0.18], [0.7, 0, 0]);
    }
  }

  /* ---------------- Background: terraces, tree line, palms, volcano ---------------- */
  // Far paddy terraces stepping up toward the hills
  for (let r = 0; r < 6; r++) {
    const z = -16.5 - r * 3.2;
    const y = -0.05 + r * 0.35;
    S.addBox(0, y - 1.0, z, 70, 2.0, 3.2, [0.28 + r * 0.01, 0.55 - r * 0.02, 0.18], [0.85, 0, 0]);
    S.addBox(0, y + 0.03, z + 1.55, 70, 0.08, 0.12, [0.40, 0.44, 0.22], [0.9, 0, 0]);
  }
  // Tree line
  for (let i = 0; i < 26; i++) {
    const x = -32 + i * 2.5 + rand(i) * 1.2;
    const s = 1.4 + rand(i + 3) * 1.2;
    S.addSphere(x, 2.3 + s * 0.6, -35 - rand(i + 5) * 3, s * 1.1, s * 1.3, s, [0.12, 0.32, 0.14], [0.9, 0, 0], 10, 7);
  }
  // Volcano & hills (Indonesian landscape icon)
  S.addSphere(-14, -6, -70, 34, 26, 14, [0.22, 0.34, 0.42], [0.95, 0, 0], 18, 10);
  S.addSphere(16, -4, -66, 26, 18, 12, [0.24, 0.38, 0.44], [0.95, 0, 0], 18, 10);
  S.addSphere(-14, 19.2, -70, 6, 1.4, 4, [0.62, 0.70, 0.76], [0.95, 0, 0], 12, 6);
  // Palms
  [[-9, -16.0, 6.5], [-6.5, -17.5, 7.5], [7.5, -16.5, 7.0], [11, -15.5, 6.2], [-12.5, -9, 6.8], [13, -6, 7.2], [-13, 3.6, 6.0]].forEach(([x, z, h], i) => addPalm(S, x, z, h, i * 11 + 3));

  /* ---------------- Gubuk (farm hut) on the bank ---------------- */
  const gx = 6.1, gz = 3.0;
  [[-0.9, -0.7], [0.9, -0.7], [-0.9, 0.7], [0.9, 0.7]].forEach(([dx, dz]) => S.addCylinder(gx + dx, 0.95, gz + dz, 0.06, 1.8, 'y', [0.48, 0.34, 0.20], [0.85, 0, 0], 8));
  S.addBox(gx, 0.62, gz, 2.0, 0.1, 1.6, [0.62, 0.48, 0.30], [0.85, 0, 0]);       // bamboo platform
  for (let k = -0.8; k <= 0.8; k += 0.2) S.addCylinder(gx, 0.69, gz + k, 0.035, 2.0, 'x', [0.70, 0.56, 0.34], [0.8, 0, 0], 6);
  addPrismRoof(S, gx, 1.82, gz, 2.5, 2.1, 0.85, [0.58, 0.44, 0.22], [0.95, 0, 0]);
  S.addBox(gx - 0.55, 0.96, gz + 0.2, 0.18, 0.34, 0.18, [0.82, 0.70, 0.46], [0.8, 0, 0]); // basket
  S.addBox(gx + 0.6, 0.72, gz - 0.3, 0.6, 0.12, 0.4, [0.36, 0.25, 0.16], [0.8, 0, 0]);   // hoe/tools crate

  const staticMesh = S.build();

  /* ---------------- Water (reflective paddy water) ---------------- */
  const WB = createMeshBuilder(gl);
  WB.addQuad([-30, 0, 1.9], [30, 0, 1.9], [30, 0, -25.9], [-30, 0, -25.9], [0, 1, 0], [0.30, 0.44, 0.54], [0.05, 0.62, 0.0]);
  const waterMesh = WB.build();

  /* ---------------- Tilled furrows ---------------- */
  const FB = createMeshBuilder(gl);
  for (let z = 1.7; z > -14; z -= 0.42) {
    FB.addBox(-5.2, FIELD_Y + 0.02, z, 9.8, 0.06, 0.16, [0.36, 0.25, 0.15], [0.95, 0, 0]);
    FB.addBox(5.2, FIELD_Y + 0.02, z, 9.8, 0.06, 0.16, [0.36, 0.25, 0.15], [0.95, 0, 0]);
  }
  const furrowMesh = FB.build();

  /* ---------------- Rice plots (chunked for LOD / planting / harvest) ---------------- */
  // Darmo plot: jajar legowo 2:1 (rows along z). Row spacing 0.25, in-row 0.125, empty lane 0.5
  const darmoChunks = []; // each: { xMin, near:{leaf, pan}, far:{leaf, pan} }
  const legowoRows = [];
  for (let gxStart = 0.45, g = 0; gxStart < 10.0; gxStart += 0.75, g++) legowoRows.push([gxStart, gxStart + 0.25, g]);
  legowoRows.forEach(([xa, xb, g]) => {
    const mk = (zFrom, zTo, step, blades) => {
      const L = createMeshBuilder(gl), P = createMeshBuilder(gl);
      [xa, xb].forEach((x, ri) => {
        for (let z = zFrom; z > zTo; z -= step) {
          const seed = x * 13.1 + z * 7.3;
          const jx = (rand(seed) - 0.5) * 0.02;
          addClump(L, x + jx, z, 0.95, blades, seed, [0.20, 0.56, 0.16]);
          addPanicle(P, x + jx, z, 0.95, seed + 5);
        }
      });
      return { leaf: L.build(), pan: P.build() };
    };
    darmoChunks.push({ x: xa, g, near: mk(1.75, -3.5, 0.125, 6), far: mk(-3.5, -13.9, 0.25, 4) });
  });

  // Neighbour plot: dense irregular tegel spacing, messy rows
  const nbChunks = [];
  for (let xc = -0.45; xc > -10.0; xc -= 1.2) {
    const mk = (zFrom, zTo, step, blades, lodged) => {
      const L = createMeshBuilder(gl), P = createMeshBuilder(gl);
      for (let x = xc; x > xc - 1.2 && x > -10.0; x -= 0.17) {
        for (let z = zFrom; z > zTo; z -= step) {
          const seed = x * 9.7 + z * 5.1 + 3;
          const jx = (rand(seed) - 0.5) * 0.09, jz = (rand(seed + 1) - 0.5) * 0.09;
          const droop = lodged ? 0.35 + rand(seed + 2) * 0.35 : 0;
          addClump(L, x + jx, z + jz, 0.82, blades, seed, [0.22, 0.54, 0.16], droop);
          if (rand(seed + 9) > 0.35) addPanicle(P, x + jx, z + jz, lodged ? 0.55 : 0.82, seed + 4);
        }
      }
      return { leaf: L.build(), pan: P.build() };
    };
    nbChunks.push({
      near: mk(1.75, -3.5, 0.17, 5, false), far: mk(-3.5, -13.9, 0.3, 3, false),
      nearLodged: mk(1.75, -3.5, 0.17, 5, true),
    });
  }

  // Far field carpet beyond the dike (cheap)
  const CB = createMeshBuilder(gl);
  CB.addBox(0, 0, 0, 60, 1.0, 9.0, [0.22, 0.54, 0.17], [0.8, 0, 0]);
  const carpetMesh = CB.build();

  /* ---------------- Seedbed (persemaian) ---------------- */
  const SB = createMeshBuilder(gl);
  for (let x = 3.0; x < 5.2; x += 0.07) for (let z = 1.55; z > 0.35; z -= 0.07) addClump(SB, x + (rand(x * z) - 0.5) * 0.03, z, 0.32, 3, x * 31 + z * 17, [0.36, 0.74, 0.22]);
  const seedbedMesh = SB.build();
  const SBF = createMeshBuilder(gl);
  SBF.addBox(4.1, FIELD_Y + 0.03, 0.95, 2.4, 0.06, 1.4, [0.36, 0.26, 0.16], [0.95, 0, 0]);
  const seedbedBedMesh = SBF.build();

  /* ---------------- Seed basin (salt water test) ---------------- */
  const BB = createMeshBuilder(gl);
  BB.addBox(1.55, 0.36, 3.55, 1.0, 0.06, 0.6, [0.55, 0.38, 0.22], [0.8, 0, 0]);   // bench top
  [[-0.42, -0.22], [0.42, -0.22], [-0.42, 0.22], [0.42, 0.22]].forEach(([dx, dz]) => BB.addBox(1.55 + dx, 0.2, 3.55 + dz, 0.06, 0.32, 0.06, [0.45, 0.30, 0.18], [0.8, 0, 0]));
  BB.addCylinder(1.55, 0.53, 3.55, 0.26, 0.28, 'y', [0.20, 0.42, 0.66], [0.35, 0.1, 0.0], 20); // plastic basin
  BB.addCylinder(1.55, 0.655, 3.55, 0.235, 0.02, 'y', [0.46, 0.70, 0.82], [0.05, 0.5, 0.05], 20); // water surface
  BB.addBox(2.0, 0.43, 3.42, 0.16, 0.1, 0.12, [0.95, 0.95, 0.95], [0.6, 0, 0]);  // salt packet
  BB.addSphere(2.3, BANK_Y + 0.1, 3.5, 0.16, 0.12, 0.14, [0.84, 0.74, 0.50], [0.9, 0, 0], 10, 6); // seed sack
  const basinMesh = BB.build();
  const seedB = createMeshBuilder(gl);
  seedB.addSphere(0, 0, 0, 0.016, 0.009, 0.009, [0.86, 0.68, 0.30], [0.6, 0, 0.05], 6, 4);
  const seedMesh = seedB.build();
  const emptySeedB = createMeshBuilder(gl);
  emptySeedB.addSphere(0, 0, 0, 0.016, 0.008, 0.009, [0.70, 0.62, 0.48], [0.8, 0, 0], 6, 4);
  const emptySeedMesh = emptySeedB.build();
  const seeds = Array.from({ length: 46 }, (_, i) => ({
    a: rand(i * 3) * Math.PI * 2,
    r: Math.sqrt(rand(i * 5)) * 0.2,
    floats: rand(i * 7) < 0.28,
    delay: rand(i * 11) * 0.3,
  }));

  /* ---------------- Sheaves (ikatan padi) ---------------- */
  const SHB = createMeshBuilder(gl);
  // Bundle of straw tapering to the tie, then a fountain of drooping golden panicles
  for (let k = 0; k < 14; k++) {
    const a = (k / 14) * Math.PI * 2;
    const r0 = 0.12, r1 = 0.05;
    const x0 = Math.cos(a) * r0, z0 = Math.sin(a) * r0, x1 = Math.cos(a) * r1, z1 = Math.sin(a) * r1;
    SHB.addQuad([x0 - z0 * 0.25, 0.0, z0 + x0 * 0.25], [x0 + z0 * 0.25, 0.0, z0 - x0 * 0.25], [x1 + z1 * 0.3, 0.42, z1 - x1 * 0.3], [x1 - z1 * 0.3, 0.42, z1 + x1 * 0.3], [Math.cos(a), 0.2, Math.sin(a)], [0.80, 0.66, 0.30], [0.8, 0, 0]);
    // drooping panicle
    const tipX = Math.cos(a) * 0.3, tipZ = Math.sin(a) * 0.3;
    const midX = Math.cos(a) * 0.16, midZ = Math.sin(a) * 0.16;
    const px = -Math.sin(a) * 0.03, pz = Math.cos(a) * 0.03;
    SHB.addQuad([x1 + px, 0.42, z1 + pz], [x1 - px, 0.42, z1 - pz], [midX - px, 0.66, midZ - pz], [midX + px, 0.66, midZ + pz], [0, 1, 0], [0.93, 0.74, 0.24], [0.6, 0, 0.03]);
    SHB.addQuad([midX + px, 0.66, midZ + pz], [midX - px, 0.66, midZ - pz], [tipX - px * 0.5, 0.48, tipZ - pz * 0.5], [tipX + px * 0.5, 0.48, tipZ + pz * 0.5], [0, 1, 0], [0.95, 0.76, 0.22], [0.6, 0, 0.03]);
  }
  SHB.addCylinder(0, 0.3, 0, 0.085, 0.05, 'y', [0.45, 0.30, 0.15], [0.8, 0, 0], 10); // tie
  const sheafMesh = SHB.build();

  /* ---------------- Fauna ---------------- */
  // Water buffalo (kerbau) + wooden plow (bajak) — facing +x
  const BFB = createMeshBuilder(gl);
  const buf = [0.23, 0.23, 0.26], bufDark = [0.17, 0.17, 0.2], horn = [0.86, 0.83, 0.74];
  BFB.addSphere(0.0, 0.86, 0, 0.82, 0.38, 0.36, buf, [0.7, 0, 0], 16, 10);        // barrel body
  BFB.addSphere(-0.62, 0.9, 0, 0.36, 0.34, 0.33, buf, [0.7, 0, 0], 12, 8);        // rump
  BFB.addSphere(0.55, 0.98, 0, 0.4, 0.36, 0.34, buf, [0.7, 0, 0], 12, 8);         // shoulder hump
  BFB.addSphere(0.0, 0.66, 0, 0.6, 0.16, 0.26, [0.30, 0.28, 0.30], [0.8, 0, 0], 12, 6); // belly
  BFB.addSphere(0.95, 0.86, 0, 0.2, 0.17, 0.17, buf, [0.7, 0, 0], 10, 8);         // neck
  BFB.addSphere(1.2, 0.74, 0, 0.27, 0.16, 0.15, buf, [0.7, 0, 0], 12, 8);         // long head (lowered)
  BFB.addSphere(1.43, 0.69, 0, 0.11, 0.1, 0.12, [0.42, 0.38, 0.38], [0.6, 0, 0], 10, 6); // muzzle
  BFB.addSphere(1.24, 0.8, 0.13, 0.03, 0.03, 0.03, [0.05, 0.05, 0.05], [0.2, 0, 0], 6, 4); // eyes
  BFB.addSphere(1.24, 0.8, -0.13, 0.03, 0.03, 0.03, [0.05, 0.05, 0.05], [0.2, 0, 0], 6, 4);
  [1, -1].forEach((sd) => {
    BFB.addSphere(1.08, 0.84, sd * 0.2, 0.05, 0.03, 0.1, bufDark, [0.8, 0, 0], 8, 5); // ear
    // Crescent horns: chain of spheres sweeping sideways, back and up
    for (let k = 0; k <= 7; k++) {
      const u = k / 7;
      const ang = u * 2.3;
      const hx = 1.12 - Math.sin(ang) * 0.18 - u * 0.12;
      const hy = 0.9 + (1 - Math.cos(ang)) * 0.12 + u * 0.05;
      const hz = sd * (0.12 + u * 0.38 - Math.max(0, u - 0.7) * 0.25);
      const r = 0.05 * (1 - u * 0.65);
      BFB.addSphere(hx, hy, hz, r, r, r, horn, [0.4, 0, 0], 8, 5);
    }
  });
  // Upper legs (static) + hooves are animated separately
  [[0.55, 0.2], [0.55, -0.2], [-0.6, 0.2], [-0.6, -0.2]].forEach(([x, z]) => BFB.addCylinder(x, 0.52, z, 0.1, 0.34, 'y', buf, [0.7, 0, 0], 8));
  // Wooden yoke on the neck, rope traces and plow
  BFB.addBox(0.78, 1.28, 0, 0.09, 0.08, 0.95, [0.55, 0.38, 0.2], [0.8, 0, 0]);
  [0.35, -0.35].forEach((z) => BFB.addCylinder(0.8, 1.12, z, 0.025, 0.32, 'y', [0.55, 0.38, 0.2], [0.8, 0, 0], 6));
  for (let k = 0; k < 10; k++) {
    // plow beam sloping down from the yoke to the share
    const u = k / 9;
    BFB.addBox(0.7 - u * 2.0, 1.22 - u * 0.95, 0, 0.24, 0.07, 0.07, [0.5, 0.34, 0.18], [0.8, 0, 0]);
  }
  BFB.addBox(-1.38, 0.32, 0, 0.42, 0.08, 0.2, [0.6, 0.62, 0.66], [0.3, 0.7, 0]); // iron share
  for (let k = 0; k < 6; k++) BFB.addBox(-1.45 - k * 0.07, 0.4 + k * 0.12, 0, 0.07, 0.14, 0.06, [0.5, 0.34, 0.18], [0.8, 0, 0]); // handle
  BFB.addBox(-1.84, 1.1, 0, 0.06, 0.06, 0.34, [0.5, 0.34, 0.18], [0.8, 0, 0]); // hand grip
  const buffaloMesh = BFB.build();
  const LGB = createMeshBuilder(gl);
  LGB.addCylinder(0, 0.2, 0, 0.075, 0.36, 'y', buf, [0.7, 0, 0], 8);
  LGB.addCylinder(0, 0.03, 0, 0.085, 0.06, 'y', [0.12, 0.11, 0.12], [0.6, 0, 0], 8); // hoof
  const legMesh = LGB.build();
  const TLB = createMeshBuilder(gl);
  TLB.addCylinder(0, 0.0, 0, 0.02, 0.5, 'y', buf, [0.75, 0, 0], 6);
  TLB.addSphere(0, -0.28, 0, 0.04, 0.08, 0.04, bufDark, [0.8, 0, 0], 6, 4);
  const tailMesh = TLB.build();
  const MUD = createMeshBuilder(gl);
  MUD.addSphere(0, 0, 0, 0.05, 0.04, 0.05, [0.42, 0.30, 0.18], [0.6, 0.2, 0], 6, 4);
  const mudMesh = MUD.build();

  // White egret (kuntul)
  const EGB = createMeshBuilder(gl);
  EGB.addSphere(0, 0.42, 0, 0.16, 0.1, 0.09, [0.96, 0.96, 0.94], [0.6, 0, 0.05], 10, 6);
  EGB.addCylinder(0.12, 0.56, 0, 0.022, 0.26, 'y', [0.96, 0.96, 0.94], [0.6, 0, 0.05], 6);
  EGB.addSphere(0.14, 0.7, 0, 0.045, 0.04, 0.04, [0.96, 0.96, 0.94], [0.6, 0, 0.05], 8, 6);
  EGB.addBox(0.23, 0.7, 0, 0.11, 0.015, 0.015, [0.95, 0.78, 0.2], [0.5, 0, 0]);
  EGB.addCylinder(0.0, 0.17, 0.03, 0.008, 0.34, 'y', [0.15, 0.15, 0.15], [0.5, 0, 0], 4);
  EGB.addCylinder(0.03, 0.17, -0.03, 0.008, 0.34, 'y', [0.15, 0.15, 0.15], [0.5, 0, 0], 4);
  const egretMesh = EGB.build();
  const egrets = [[-3.2, -1.5], [-1.4, -4.0], [3.6, -2.2], [5.4, -5.5], [-6.0, -6.8], [2.2, -9.0]];

  // Flying bird (white, flapping by y-scale)
  const BDB = createMeshBuilder(gl);
  BDB.addSphere(0, 0, 0, 0.12, 0.05, 0.05, [0.96, 0.96, 0.96], [0.6, 0, 0.1], 8, 5);
  BDB.addQuad([-0.05, 0, 0.02], [0.08, 0, 0.02], [0.02, 0.14, 0.42], [-0.08, 0.12, 0.38], [0, 1, 0], [0.95, 0.95, 0.95], [0.6, 0, 0.1]);
  BDB.addQuad([0.08, 0, -0.02], [-0.05, 0, -0.02], [-0.08, 0.12, -0.38], [0.02, 0.14, -0.42], [0, 1, 0], [0.95, 0.95, 0.95], [0.6, 0, 0.1]);
  const birdMesh = BDB.build();

  // Dragonfly (capung)
  const DFB = createMeshBuilder(gl);
  DFB.addCylinder(0, 0, 0, 0.012, 0.16, 'x', [0.15, 0.55, 0.85], [0.3, 0.3, 0.35], 6);
  DFB.addSphere(0.085, 0, 0, 0.022, 0.02, 0.022, [0.12, 0.42, 0.7], [0.3, 0.3, 0.3], 8, 6);
  [[0.035, 1], [0.035, -1], [-0.005, 1], [-0.005, -1]].forEach(([x, s]) => DFB.addQuad([x - 0.012, 0.004, 0], [x + 0.012, 0.004, 0], [x + 0.01, 0.012, 0.12 * s], [x - 0.016, 0.01, 0.11 * s], [0, 1, 0], [0.86, 0.94, 1.0], [0.1, 0.2, 0.25]));
  const dragonflyMesh = DFB.build();

  // Spider web (between two rice clumps near the dike) + spider
  const WEB = createMeshBuilder(gl);
  const wc = [1.05, 0.42, 1.55];
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2;
    const ex = wc[0] + Math.cos(a) * 0.26, ey = wc[1] + Math.sin(a) * 0.26;
    WEB.addQuad([wc[0], wc[1] - 0.002, wc[2]], [wc[0], wc[1] + 0.002, wc[2]], [ex, ey + 0.002, wc[2]], [ex, ey - 0.002, wc[2]], [0, 0, 1], [0.95, 0.97, 1.0], [0.1, 0.0, 0.55]);
  }
  for (let ring = 1; ring <= 5; ring++) {
    const rr = ring * 0.05;
    for (let k = 0; k < 10; k++) {
      const a0 = (k / 10) * Math.PI * 2, a1 = ((k + 1) / 10) * Math.PI * 2;
      const p0 = [wc[0] + Math.cos(a0) * rr, wc[1] + Math.sin(a0) * rr], p1 = [wc[0] + Math.cos(a1) * rr, wc[1] + Math.sin(a1) * rr];
      WEB.addQuad([p0[0], p0[1] - 0.0018, wc[2]], [p1[0], p1[1] - 0.0018, wc[2]], [p1[0], p1[1] + 0.0018, wc[2]], [p0[0], p0[1] + 0.0018, wc[2]], [0, 0, 1], [0.95, 0.97, 1.0], [0.1, 0.0, 0.5]);
    }
  }
  // dew drops
  for (let k = 0; k < 14; k++) {
    const a = rand(k * 3) * Math.PI * 2, r = 0.05 + rand(k * 5) * 0.2;
    WEB.addSphere(wc[0] + Math.cos(a) * r, wc[1] + Math.sin(a) * r, wc[2] + 0.002, 0.007, 0.007, 0.007, [0.9, 0.96, 1.0], [0.05, 0.4, 0.9], 6, 4);
  }
  WEB.addSphere(wc[0], wc[1] + 0.01, wc[2] + 0.01, 0.028, 0.034, 0.02, [0.95, 0.78, 0.12], [0.4, 0, 0.1], 8, 6);
  WEB.addSphere(wc[0], wc[1] + 0.05, wc[2] + 0.01, 0.016, 0.016, 0.014, [0.1, 0.1, 0.1], [0.4, 0, 0], 8, 6);
  for (let k = 0; k < 4; k++) {
    const yy = wc[1] + 0.035 - k * 0.012;
    WEB.addBox(wc[0], yy, wc[2] + 0.01, 0.12 - Math.abs(k - 1.5) * 0.02, 0.004, 0.004, [0.1, 0.1, 0.1], [0.5, 0, 0]);
  }
  const webMesh = WEB.build();

  // Brown planthopper (wereng)
  const WRB = createMeshBuilder(gl);
  WRB.addSphere(0, 0, 0, 0.03, 0.016, 0.016, [0.62, 0.44, 0.18], [0.5, 0, 0.6], 6, 4);
  WRB.addQuad([-0.01, 0.012, 0], [0.03, 0.012, 0], [0.01, 0.014, 0.035], [-0.02, 0.013, 0.03], [0, 1, 0], [0.85, 0.80, 0.62], [0.3, 0, 0.5]);
  WRB.addQuad([0.03, 0.012, 0], [-0.01, 0.012, 0], [-0.02, 0.013, -0.03], [0.01, 0.014, -0.035], [0, 1, 0], [0.85, 0.80, 0.62], [0.3, 0, 0.5]);
  const werengMesh = WRB.build();

  // Clouds
  const CLB = createMeshBuilder(gl);
  [[0, 0, 0, 3.2], [2.4, -0.4, 0.4, 2.4], [-2.6, -0.5, -0.2, 2.2], [1.0, 0.9, -0.3, 2.0]].forEach(([x, y, z, r]) => CLB.addSphere(x, y, z, r, r * 0.62, r * 0.7, [0.98, 0.98, 1.0], [0.9, 0, 0.32], 12, 8));
  const cloudMesh = CLB.build();
  const clouds = [[-14, 15, -48], [6, 17, -52], [20, 14, -46], [-28, 16, -55]];

  // Lantern glow (gubuk at night)
  const LTB = createMeshBuilder(gl);
  LTB.addSphere(0, 0, 0, 0.09, 0.12, 0.09, [1.0, 0.82, 0.42], [0.1, 0, 2.6], 10, 8);
  const lanternMesh = LTB.build();

  const GOLD = [0.86, 0.62, 0.16];
  const SICKLY = [0.70, 0.66, 0.26];

  function riceTint(ripe, sick) {
    // Ripening: green -> straw-gold ; nutrient-poor neighbour: pale yellow-green
    if (ripe > 0.01) return [GOLD[0], GOLD[1], GOLD[2], Math.min(0.92, ripe * 0.92)];
    if (sick > 0.01) return [SICKLY[0], SICKLY[1], SICKLY[2], sick * 0.55];
    return null;
  }
  function panTint(ripe) {
    return [0.95, 0.72, 0.18, Math.min(1, 0.25 + ripe * 0.75)];
  }
  // scale only y about the field bed so clumps grow in place
  function growM(s) {
    return mat4.trs(0, FIELD_Y * (1 - s), 0, 0, 1, s, 1);
  }

  function render(drawMesh, t, speed, isShadowPass, sp = {}) {
    drawMesh(staticMesh, mat4.identity());

    const growth = sp.growth ?? 0.75;
    const ripe = sp.ripeness ?? 0.0;
    const nGrowth = sp.neighborGrowth ?? growth * 0.78;
    const nRipe = sp.neighborRipeness ?? ripe * 0.85;
    const nSick = sp.neighborSickly ?? 0.6;
    const planted = sp.plantedRows ?? 1.0;
    const cut = sp.harvestCut ?? 0.0;
    const water = sp.waterLevel ?? 0.6;
    const wind = Math.sin(t * 1.3) * 0.015;

    // Tilled furrows (only meaningful before planting)
    const tilled = sp.tilled ?? 0;
    if (tilled > 0.02) drawMesh(furrowMesh, mat4.trs(0, FIELD_Y * (1 - tilled), 0, 0, 1, tilled, 1));

    // Darmo plot (legowo)
    if (growth > 0.01) {
      const visibleRows = Math.ceil(planted * darmoChunks.length - 1e-6);
      const cutRows = Math.floor(cut * darmoChunks.length + 1e-6);
      darmoChunks.forEach((ch, i) => {
        if (i >= visibleRows) return;
        const g = i < cutRows ? 0.12 : Math.max(0.06, growth * (1 + wind * Math.sin(i)));
        const m = growM(g);
        const tint = riceTint(i < cutRows ? 1.0 : ripe, 0);
        if (!isShadowPass || true) drawMesh(ch.near.leaf, m, tint);
        if (!isShadowPass) drawMesh(ch.far.leaf, m, tint);
        if (growth > 0.86 && i >= cutRows) {
          const pm = growM(g);
          drawMesh(ch.near.pan, pm, panTint(ripe));
          if (!isShadowPass) drawMesh(ch.far.pan, pm, panTint(ripe));
        }
      });
    }

    // Neighbour plot (dense)
    if (nGrowth > 0.01) {
      const tint = riceTint(nRipe, nSick);
      nbChunks.forEach((ch) => {
        const m = growM(nGrowth);
        const near = sp.neighborLodged ? ch.nearLodged : ch.near;
        drawMesh(near.leaf, m, tint);
        if (!isShadowPass) drawMesh(ch.far.leaf, m, tint);
        if (nGrowth > 0.8) {
          drawMesh(near.pan, m, panTint(nRipe * 0.8));
          if (!isShadowPass) drawMesh(ch.far.pan, m, panTint(nRipe * 0.8));
        }
      });
    }

    // Far terrace carpet of rice (follows overall growth/ripeness)
    if (!isShadowPass) {
      const cg = Math.max(0.02, Math.max(growth, nGrowth) * 0.55);
      drawMesh(carpetMesh, mat4.trs(0, -0.5 * cg + 0.0, -20.2, 0, 1, cg, 1), riceTint(Math.max(ripe, nRipe) * 0.9, 0) || [0.22, 0.54, 0.17, 0.0]);
    }

    // Seedbed
    const sbg = sp.seedbed ?? 0;
    if (sbg > 0.001) {
      drawMesh(seedbedBedMesh, mat4.identity());
      drawMesh(seedbedMesh, growM(Math.max(0.05, sbg)));
    }

    // Seed basin + floating vs sinking seeds
    if (sp.seedBasin) {
      drawMesh(basinMesh, mat4.identity());
      if (!isShadowPass) {
        const sort = sp.seedSort ?? 0;
        seeds.forEach((s, i) => {
          const k = Math.max(0, Math.min(1, (sort - s.delay) / 0.6));
          const x = 1.55 + Math.cos(s.a + t * 0.15) * s.r;
          const z = 3.55 + Math.sin(s.a + t * 0.15) * s.r;
          const surf = 0.672;
          const y = s.floats ? surf + Math.sin(t * 2 + i) * 0.003 : surf - k * (0.24 - (i % 5) * 0.01);
          drawMesh(s.floats ? emptySeedMesh : seedMesh, mat4.trs(x, y, z, s.a, 1.0, 1.0, 1.0), s.floats ? null : [1.0, 0.78, 0.30, k * 0.3]);
        });
      }
    }

    // Sheaves of harvested rice
    const nSheaves = Math.floor(sp.sheaves ?? 0);
    for (let i = 0; i < nSheaves; i++) {
      drawMesh(sheafMesh, mat4.trs(-0.4 - (i % 4) * 0.42, BANK_Y, 2.35 + Math.floor(i / 4) * 0.4, i * 0.7, 1, 1, 1));
    }

    // Buffalo plowing
    if (sp.buffalo) {
      const span = 16;
      const bx = sp.buffaloX ?? -8 + ((t * 0.75) % span);
      const bz = -1.2;
      const step = Math.sin(t * 5.2);
      drawMesh(buffaloMesh, mat4.trs(bx, FIELD_Y + Math.abs(step) * 0.02, bz, 0, 1, 1, 1));
      [[0.55, 0.2, 1], [0.55, -0.2, -1], [-0.6, 0.2, -1], [-0.6, -0.2, 1]].forEach(([dx, dz, ph]) => {
        drawMesh(legMesh, mat4.trs(bx + dx + step * ph * 0.1, FIELD_Y + Math.max(0, step * ph) * 0.09, bz + dz, 0, 1, 1, 1));
      });
      drawMesh(tailMesh, mat4.trs(bx - 0.95, FIELD_Y + 0.98, bz + Math.sin(t * 3) * 0.06, 0, 1, 1, 1));
      if (!isShadowPass) {
        for (let k = 0; k < 6; k++) {
          const ph = (t * 1.5 + k / 6) % 1;
          drawMesh(mudMesh, mat4.trs(bx - 1.35 - ph * 0.3, FIELD_Y + 0.05 + Math.sin(ph * Math.PI) * 0.22, bz + (k - 2.5) * 0.06, 0, 1, 1, 1));
        }
      }
    }

    // Water surface
    if (water > 0.01) {
      const y = FIELD_Y + 0.008 + water * 0.07;
      const shallow = 1 - Math.min(1, water / 0.5);
      drawMesh(waterMesh, mat4.trs(0, y + Math.sin(t * 0.8) * 0.001, 0, 0, 1, 1, 1), shallow > 0.01 ? [0.40, 0.30, 0.20, shallow * 0.55] : null);
    }

    if (isShadowPass) return;

    // Egrets
    if (sp.egrets) {
      egrets.forEach(([x, z], i) => {
        const peck = Math.max(0, Math.sin(t * 1.3 + i * 2.1)) > 0.92 ? -0.05 : 0;
        drawMesh(egretMesh, mat4.trs(x + Math.sin(t * 0.2 + i) * 0.2, FIELD_Y + peck, z, i * 1.1 + Math.sin(t * 0.3 + i) * 0.4, 1.1, 1.1, 1.1));
      });
    }

    // Flock of birds crossing the sky
    if (sp.birds) {
      for (let i = 0; i < 7; i++) {
        const bx = -18 + ((t * 2.2 + i * 0.9) % 36);
        const by = 6.5 + (i % 3) * 0.6 + Math.sin(t * 0.7 + i) * 0.2;
        const bz = -12 - (i % 4) * 1.4;
        const flap = 0.35 + Math.abs(Math.sin(t * 7 + i)) * 0.9;
        drawMesh(birdMesh, mat4.trs(bx + (i % 3) * -0.8, by, bz, 0, 1.6, 1.6 * flap, 1.6));
      }
    }

    // Dragonflies
    const nDf = Math.floor(sp.dragonflies ?? 0);
    for (let i = 0; i < nDf; i++) {
      const ph = t * (0.6 + i * 0.13) + i * 1.7;
      const dart = Math.floor(ph) + Math.pow(ph - Math.floor(ph), 4);
      const x = 1.4 + Math.sin(dart * 1.9 + i) * 1.4;
      const z = 1.0 + Math.cos(dart * 1.3 + i * 2) * 1.1;
      const y = 0.85 + Math.sin(dart * 2.7 + i) * 0.25;
      const yaw = Math.atan2(Math.cos(dart * 1.9 + i), -Math.sin(dart * 1.3 + i * 2));
      drawMesh(dragonflyMesh, mat4.trs(x, y, z, yaw, 1.4, 1.4 + Math.sin(t * 60 + i) * 0.4, 1.4));
    }

    // Spider web
    if (sp.spiderWeb) drawMesh(webMesh, mat4.identity());

    // Wereng swarm over neighbour plot
    const nW = Math.floor(sp.wereng ?? 0);
    for (let i = 0; i < nW; i++) {
      const a = i * 2.39996 + t * (1.2 + (i % 5) * 0.3);
      const r = 0.3 + (i % 9) * 0.32;
      const x = -1.6 + Math.cos(a) * r * 1.2 + Math.sin(t * 9 + i) * 0.05;
      const z = 1.0 + Math.sin(a) * r * 0.7;
      const y = 0.3 + ((i * 37) % 70) / 100 + Math.sin(t * 11 + i) * 0.08;
      drawMesh(werengMesh, mat4.trs(x, y, z, a + t * 3, 2.4, 2.4, 2.4));
    }

    // Clouds drifting
    clouds.forEach(([x, y, z], i) => drawMesh(cloudMesh, mat4.trs(x + ((t * 0.25 + i * 7) % 20) - 10, y, z, 0, 1, 1, 1)));

    // Gubuk lantern
    if (sp.lanternLit) drawMesh(lanternMesh, mat4.trs(6.1, 1.55, 3.0, 0, 1 + Math.sin(t * 6) * 0.05, 1, 1));
  }

  return { meta: RICE_PADDY_META, render };
}
