// Toon rice-paddy world for three.js (cartoon style: cel shading + ink outlines).
// Layout (metres): main dike (pematang) along x at z≈0.8, planting plot behind it (x>0),
// a mature plot (x<0), far plots, terraces, trees, gubuk hut, volcano, clouds.
// Everything is instanced/merged so it runs on phones. Collision-free by construction:
// plants keep a clearing around dikes and the work area, and `obstacles` lists solid
// props so the actor/QA can test the puppet against them.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { toon, inked, addOutline, createSky, createToonWater, windify, toonGradient, stylizeToon, contactShadow, shadowCatcher, enableShadows } from '../../three/toon_kit.js';
import { makeTexture } from '../../three/texture_lib.js';

export const PADDY = {
  dikeZ: 0.8, dikeW: 0.62, dikeTop: 0.14,
  mudY: -0.1, waterY: -0.035,
  plotR: { x0: 0.3, x1: 6.2, z0: -4.6, z1: 0.49 },
  plotL: { x0: -6.2, x1: -0.3, z0: -4.6, z1: 0.49 },
};

export function groundAt(x, z) {
  if (Math.abs(z - PADDY.dikeZ) <= PADDY.dikeW / 2) return PADDY.dikeTop;
  if (z > PADDY.dikeZ) return 0.0;
  if (Math.abs(x) < 0.3 && z > -4.6) return PADDY.dikeTop;
  if (z > -4.6 && z < 0.5) return PADDY.mudY;
  return 0.0;
}

function rand(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

/** a clump of curved rice blades (vertex colours: dark base -> light tip) */
export function riceClumpGeometry({ height = 0.55, blades = 7, seed = 1, base = '#2f8f3a', tip = '#b6e36a', width = 0.022 } = {}) {
  const r = rand(seed), parts = [];
  const cb = new THREE.Color(base), ct = new THREE.Color(tip), tmp = new THREE.Color();
  for (let i = 0; i < blades; i++) {
    const h = height * (0.7 + r() * 0.45), seg = 5;
    const g = new THREE.PlaneGeometry(width, h, 1, seg);
    g.translate(0, h / 2, 0);
    const pos = g.attributes.position, col = [];
    const bend = (0.12 + r() * 0.22) * h, lean = (r() - 0.5) * 0.25;
    for (let v = 0; v < pos.count; v++) {
      const y = pos.getY(v), f = y / h;
      pos.setX(v, pos.getX(v) * (1 - f * 0.85) + bend * f * f + lean * f);
      tmp.copy(cb).lerp(ct, Math.pow(f, 1.3)); col.push(tmp.r, tmp.g, tmp.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.rotateY(r() * Math.PI * 2);
    g.rotateX((r() - 0.5) * 0.12);
    parts.push(g);
  }
  const m = mergeGeometries(parts);
  m.computeVertexNormals();
  return m;
}

function riceMaterial() {
  return stylizeToon(windify(new THREE.MeshToonMaterial({ vertexColors: true, side: THREE.DoubleSide, gradientMap: toonGradient() }), { strength: 0.09 }), { sheen: 0.4, bounce: 0.6 });
}

function scatterRice(scene, rect, { spacing = 0.26, jitter = 0.05, height = 0.55, seed = 3, legowo = false, avoid = () => false } = {}) {
  const r = rand(seed), mats = [];
  const geo = riceClumpGeometry({ height, seed });
  for (let x = rect.x0 + spacing * 0.6; x < rect.x1 - spacing * 0.4; x += spacing) {
    for (let z = rect.z0 + spacing * 0.6; z < rect.z1 - spacing * 0.4; z += spacing) {
      const row = Math.round((x - rect.x0) / spacing);
      if (legowo && row % 3 === 2) continue; // jajar legowo 2:1
      const px = x + (r() - 0.5) * jitter, pz = z + (r() - 0.5) * jitter;
      if (avoid(px, pz)) continue;
      mats.push(new THREE.Matrix4().compose(new THREE.Vector3(px, PADDY.waterY - 0.03, pz),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(0, r() * 6.28, 0)), new THREE.Vector3(1, 0.85 + r() * 0.35, 1)));
    }
  }
  const inst = new THREE.InstancedMesh(geo, riceMaterial(), mats.length);
  const c = new THREE.Color();
  mats.forEach((m, i) => { inst.setMatrixAt(i, m); inst.setColorAt(i, c.setHSL(0.27 + (r() - 0.5) * 0.04, 0.55, 0.85 + r() * 0.2)); });
  inst.castShadow = true; inst.receiveShadow = true;
  scene.add(inst);
  return { inst, positions: mats.map((m) => new THREE.Vector3().setFromMatrixPosition(m)) };
}

function tree(x, z, s = 1, seed = 1) {
  const r = rand(seed), g = new THREE.Group();
  const cs = contactShadow(0.9 * s, 0.75 * s, 0.5); cs.position.y = 0.01; g.add(cs);
  const trunk = inked(new THREE.CylinderGeometry(0.09 * s, 0.14 * s, 1.1 * s, 7), '#a0704c', { outline: 0.02, map: makeTexture('bark', { repeat: [2, 1] }) });
  trunk.position.y = 0.55 * s; g.add(trunk);
  const greens = ['#4caf50', '#5cbf5a', '#3f9e48'];
  for (let i = 0; i < 5; i++) {
    const b = inked(new THREE.IcosahedronGeometry((0.42 + r() * 0.22) * s, 2), greens[i % 3], { outline: 0.035, map: makeTexture('leaf', { repeat: [2, 1] }) });
    b.position.set((r() - 0.5) * 0.7 * s, (1.25 + r() * 0.55) * s, (r() - 0.5) * 0.5 * s);
    b.scale.y = 0.85; g.add(b);
  }
  g.position.set(x, 0, z);
  return g;
}

function palm(x, z, h = 3.2, seed = 2) {
  const r = rand(seed), g = new THREE.Group();
  const cs = contactShadow(0.9, 0.9, 0.4); cs.position.set(0.1, 0.01, 0.05); g.add(cs);
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.15, h * 0.5, 0), new THREE.Vector3(0.05, h, 0.05)]);
  const trunk = inked(new THREE.TubeGeometry(curve, 10, 0.08, 6), '#b08a62', { outline: 0.02, map: makeTexture('bark', { repeat: [1, 4] }) });
  g.add(trunk);
  for (let i = 0; i < 7; i++) {
    const leaf = new THREE.Shape();
    leaf.moveTo(0, 0); leaf.quadraticCurveTo(0.6, 0.18, 1.3, 0); leaf.quadraticCurveTo(0.6, -0.12, 0, 0);
    const geo = new THREE.ShapeGeometry(leaf, 6);
    const m = new THREE.Mesh(geo, toon('#56b04e', { side: THREE.DoubleSide }));
    m.castShadow = true;
    m.position.set(0.05, h, 0.05);
    m.rotation.set(-Math.PI / 2 + 0.5 + r() * 0.3, 0, (i / 7) * Math.PI * 2);
    m.rotation.order = 'ZXY';
    g.add(m);
  }
  g.position.set(x, 0, z);
  return g;
}

function gubuk(x, z) {
  const g = new THREE.Group();
  for (const [px, pz] of [[-0.7, -0.5], [0.7, -0.5], [-0.7, 0.5], [0.7, 0.5]]) {
    const post = inked(new THREE.CylinderGeometry(0.05, 0.06, 1.4, 6), '#a0704c', { outline: 0.018, map: makeTexture('wood', { repeat: [1, 1] }) });
    post.position.set(px, 0.7, pz); g.add(post);
  }
  const floor = inked(new RoundedBoxGeometry(1.7, 0.08, 1.3, 2, 0.03), '#d2a872', { outline: 0.02, map: makeTexture('wood', { repeat: [2, 2] }) });
  floor.position.y = 0.55; g.add(floor);
  const roof = inked(new THREE.ConeGeometry(1.35, 0.9, 4, 1), '#e6c47a', { outline: 0.03, map: makeTexture('thatch', { repeat: [4, 2] }) });
  roof.position.y = 1.78; roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, 0.82); g.add(roof);
  const cs = contactShadow(1.25, 1.0, 0.5); cs.position.y = 0.01; g.add(cs);
  g.position.set(x, 0, z); g.rotation.y = 0.3;
  return g;
}

function cloud(x, y, z, s, seed) {
  const r = rand(seed), g = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const p = new THREE.Mesh(new THREE.IcosahedronGeometry((0.9 + r() * 0.7) * s, 2), new THREE.MeshToonMaterial({ color: '#ffffff', gradientMap: toonGradient(), emissive: '#dfefff', emissiveIntensity: 0.35 }));
    p.position.set((i - 2.5) * 0.9 * s, (r() - 0.3) * 0.6 * s, (r() - 0.5) * 0.8 * s);
    p.scale.y = 0.7; addOutline(p, 0.06 * s, '#7a93b5'); g.add(p);
  }
  g.position.set(x, y, z);
  return g;
}

function egret(x, z, yaw = 0) {
  const g = new THREE.Group(), white = '#fbfbf7';
  const body = inked(new THREE.SphereGeometry(0.12, 12, 8), white, { outline: 0.012 }); body.scale.set(1.5, 0.9, 0.8); body.position.y = 0.42; g.add(body);
  const neckCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(0.12, 0.45, 0), new THREE.Vector3(0.2, 0.6, 0), new THREE.Vector3(0.16, 0.72, 0)]);
  g.add(inked(new THREE.TubeGeometry(neckCurve, 8, 0.028, 6), white, { outline: 0.01 }));
  const head = inked(new THREE.SphereGeometry(0.045, 10, 8), white, { outline: 0.01 }); head.position.set(0.17, 0.74, 0); g.add(head);
  const beak = inked(new THREE.ConeGeometry(0.016, 0.13, 6), '#f2b632', { outline: 0.006 }); beak.rotation.z = -Math.PI / 2; beak.position.set(0.26, 0.73, 0); g.add(beak);
  for (const dz of [-0.03, 0.03]) { const leg = inked(new THREE.CylinderGeometry(0.008, 0.008, 0.36, 4), '#2b2b2b', { outline: 0 }); leg.position.set(0, 0.18, dz); g.add(leg); }
  const cs = contactShadow(0.2, 0.14, 0.45); cs.position.y = 0.004; g.add(cs);
  g.position.set(x, PADDY.waterY, z); g.rotation.y = yaw;
  return g;
}

/**
 * buildPaddyToon(scene) -> { update(t), obstacles:[{box, name}], rice:[positions], seedlings, plantSeedling(pos), clearSeedlings() }
 */
export function buildPaddyToon(scene) {
  scene.background = new THREE.Color('#cfeeff');
  scene.fog = new THREE.Fog('#d4efff', 24, 95);
  // lower, side-on sun: long shadows that fall sideways/back where the camera can see them
  const sunDir = new THREE.Vector3(0.7, 0.6, 0.4).normalize();
  const sky = createSky({ sunDir });
  sky.userData.noShadow = true;
  scene.add(sky);

  // lights: soft sky/ground fill + warm key with soft shadows
  // ambient kept low enough that cast shadows read clearly (lesson: bright fill = flat image)
  const hemi = new THREE.HemisphereLight('#d6ecff', '#6f9f52', 0.7);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff1d6', 2.9);
  sun.position.copy(sunDir).multiplyScalar(14);
  sun.castShadow = true;
  // one fixed shadow map covering the whole playable set: every object casts a real shadow
  const SHADOW_CENTER = new THREE.Vector3(0, 0, -3);
  sun.shadow.mapSize.set(3072, 3072);
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 80 });
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.035;
  sun.target.position.copy(SHADOW_CENTER);
  sun.position.copy(SHADOW_CENTER).addScaledVector(sunDir, 35);
  scene.add(sun, sun.target);
  // cool rim light from behind: separates silhouettes from the background (no shadow)
  const rim = new THREE.DirectionalLight('#bfe0ff', 0.7);
  rim.position.set(-6, 5, -10); scene.add(rim);
  const sunDirRef = sunDir;

  // ground: bank in front, mud bed under the plots, land behind
  const bank = new THREE.Mesh(new THREE.BoxGeometry(60, 1, 30), toon('#a9e07e', { map: makeTexture('grass', { repeat: [20, 10] }) }));
  bank.position.set(0, -0.5, PADDY.dikeZ + PADDY.dikeW / 2 + 15); bank.receiveShadow = true; scene.add(bank);
  const back = new THREE.Mesh(new THREE.BoxGeometry(60, 1, 60), toon('#a0d878', { map: makeTexture('grass', { repeat: [20, 20] }) }));
  back.position.set(0, -0.5, -41); // starts behind the far plots (z < -11) so it never covers their water back.receiveShadow = true; scene.add(back);
  const mud = new THREE.Mesh(new THREE.PlaneGeometry(60, 30).rotateX(-Math.PI / 2), toon('#8f7150', { map: makeTexture('mud', { repeat: [16, 8] }) }));
  mud.position.set(0, PADDY.mudY - 0.04, -4); mud.receiveShadow = true; scene.add(mud);

  // water plots
  const plots = [PADDY.plotR, PADDY.plotL, { x0: -12, x1: -6.8, z0: -4.6, z1: 0.49 }, { x0: 6.8, x1: 12, z0: -4.6, z1: 0.49 },
    { x0: -12, x1: -0.3, z0: -10.4, z1: -5.2 }, { x0: 0.3, x1: 12, z0: -10.4, z1: -5.2 }];
  for (const p of plots) {
    const w = createToonWater(p.x1 - p.x0, p.z1 - p.z0);
    w.position.set((p.x0 + p.x1) / 2, PADDY.waterY, (p.z0 + p.z1) / 2);
    w.userData.noShadow = true;
    const sc = shadowCatcher(p.x1 - p.x0, p.z1 - p.z0); // water shader can't receive shadows itself
    sc.position.set(w.position.x, PADDY.waterY + 0.003, w.position.z);
    scene.add(w, sc);
  }

  // dikes (pematang): earthy rounded boxes with a grassy top strip
  const dikeMat = toon('#b98b5e', { map: makeTexture('soil', { repeat: [14, 1] }) });
  const addDike = (x, z, w, d) => {
    const m = new THREE.Mesh(new RoundedBoxGeometry(w, 0.32, d, 3, 0.08), dikeMat);
    m.position.set(x, PADDY.dikeTop - 0.16, z); m.receiveShadow = true; m.castShadow = true; addOutline(m, 0.02);
    const top = new THREE.Mesh(new RoundedBoxGeometry(w * 0.98, 0.05, d * 0.7, 2, 0.02), toon('#93d56c', { map: makeTexture('grass', { repeat: [9, 1] }) }));
    top.position.set(x, PADDY.dikeTop - 0.022, z); top.receiveShadow = true; // top surface == dikeTop (feet + contact shadow sit on it)
    scene.add(m, top);
  };
  addDike(0, PADDY.dikeZ, 25, PADDY.dikeW);
  addDike(0, -4.9, 25, 0.5);
  addDike(0, -10.7, 25, 0.5);
  for (const x of [0, -6.5, 6.5]) addDike(x, -2.05, 0.5, 5.3);
  for (const x of [0]) addDike(x, -7.8, 0.5, 5.3);

  // Props that stand inside a paddy get a raised earth pad, and every prop registers a
  // footprint so plants are never scattered through it (no rice growing through the hut).
  const footprints = [];
  const inPlot = (x, z) => z > -10.4 && z < 0.49 && Math.abs(x) > 0.3 && Math.abs(x) < 12;
  const addPad = (x, z, w, d) => {
    const pad = new THREE.Mesh(new RoundedBoxGeometry(w, 0.3, d, 3, 0.1), toon('#b98b5e', { map: makeTexture('soil', { repeat: [2, 1] }) }));
    pad.position.set(x, -0.03, z); addOutline(pad, 0.02);
    const grass = new THREE.Mesh(new RoundedBoxGeometry(w * 0.94, 0.05, d * 0.94, 2, 0.02), toon('#93d56c', { map: makeTexture('grass', { repeat: [3, 3] }) }));
    grass.position.set(x, 0.1, z);
    scene.add(pad, grass);
  };
  const SCENERY = {
    hut: [-4.2, -7.4],
    trees: [[-8, -12, 1.4, 1], [-5.5, -13, 1.1, 2], [5, -12.5, 1.3, 3], [8.5, -11.5, 1.2, 4], [10.6, 2.9, 1.2, 5], [-10.4, 3.0, 1.3, 6], [-9, 4.5, 1.1, 7], [9, 5, 1.2, 8]],
    palms: [[-2.5, -12, 3.6, 1], [2.6, -11.8, 3.2, 2], [7.4, -7.6, 3.4, 3], [-7.4, -7.9, 3.0, 4]],
    egrets: [[-2.6, -1.6, 0.6], [-4.4, -3.1, 2.4]],
  };
  footprints.push({ x: SCENERY.hut[0], z: SCENERY.hut[1], r: 1.35 });
  if (inPlot(...SCENERY.hut)) addPad(SCENERY.hut[0], SCENERY.hut[1], 2.6, 2.1);
  for (const [x, z, sc] of SCENERY.trees) { footprints.push({ x, z, r: 0.8 * sc }); if (inPlot(x, z)) addPad(x, z, 1.8 * sc, 1.8 * sc); }
  for (const [x, z] of SCENERY.palms) { footprints.push({ x, z, r: 0.6 }); if (inPlot(x, z)) addPad(x, z, 1.3, 1.3); }
  for (const [x, z] of SCENERY.egrets) footprints.push({ x, z, r: 0.3 }); // egrets wade: water, but no rice through the body
  const blocked = (x, z) => footprints.some((f) => Math.hypot(x - f.x, z - f.z) < f.r);

  // rice: mature legowo plot on the left, far plots; the right plot is where Darmo plants
  const rice = [];
  const keepClear = (x, z) => Math.abs(x) < 0.45 || z > 0.35 || blocked(x, z);
  rice.push(...scatterRice(scene, PADDY.plotL, { height: 0.62, legowo: true, seed: 11, avoid: keepClear }).positions);
  rice.push(...scatterRice(scene, { x0: -12, x1: -0.3, z0: -10.4, z1: -5.2 }, { spacing: 0.32, height: 0.7, seed: 12, avoid: blocked }).positions);
  rice.push(...scatterRice(scene, { x0: 0.3, x1: 12, z0: -10.4, z1: -5.2 }, { spacing: 0.32, height: 0.66, seed: 13, avoid: blocked }).positions);
  rice.push(...scatterRice(scene, { x0: -12, x1: -6.8, z0: -4.6, z1: 0.49 }, { spacing: 0.3, height: 0.6, seed: 14, avoid: blocked }).positions);

  // planted seedlings (grow in when planted)
  const seedGeo = riceClumpGeometry({ height: 0.3, blades: 5, seed: 21, base: '#3f9e48', tip: '#c5ec7a', width: 0.018 });
  const seedlings = new THREE.InstancedMesh(seedGeo, riceMaterial(), 256);
  seedlings.count = 0; seedlings.castShadow = true; scene.add(seedlings);
  seedlings.frustumCulled = false; // bounds were computed while count was 0 -> would be culled forever
  const seedBorn = [];

  // grass tufts + flowers on the bank (keep the walking line clear)
  const tuftGeo = riceClumpGeometry({ height: 0.18, blades: 6, seed: 5, base: '#4f9e3c', tip: '#a8de6a', width: 0.02 });
  const tufts = new THREE.InstancedMesh(tuftGeo, riceMaterial(), 260);
  const r = rand(77), M = new THREE.Matrix4();
  for (let i = 0; i < 260; i++) {
    const x = (r() - 0.5) * 22, z = PADDY.dikeZ + 0.45 + r() * 7;
    M.compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion(), new THREE.Vector3(1, 0.7 + r(), 1));
    tufts.setMatrixAt(i, M);
  }
  tufts.receiveShadow = true; scene.add(tufts);
  const flowerColors = ['#ffd84d', '#ff8fb1', '#ffffff'];
  for (let i = 0; i < 40; i++) {
    const f = new THREE.Mesh(new THREE.IcosahedronGeometry(0.035, 0), toon(flowerColors[i % 3]));
    f.position.set((r() - 0.5) * 20, 0.12, PADDY.dikeZ + 0.6 + r() * 6); scene.add(f);
  }

  // seedling bundles waiting on the dike
  const obstacles = [];
  for (let i = 0; i < 3; i++) {
    const b = new THREE.Group();
    const roots = inked(new THREE.CylinderGeometry(0.06, 0.07, 0.07, 8), '#c9a97a', { outline: 0.01 }); roots.position.y = 0.035; b.add(roots);
    const blades = new THREE.Mesh(riceClumpGeometry({ height: 0.28, blades: 9, seed: 40 + i, base: '#3f9e48', tip: '#c5ec7a' }), riceMaterial()); blades.position.y = 0.05; b.add(blades);
    b.position.set(4.3 + i * 0.28, PADDY.dikeTop, PADDY.dikeZ + 0.12 - i * 0.05);
    const cs = contactShadow(0.13); cs.position.y = 0.004; b.add(cs);
    scene.add(b);
    obstacles.push({ name: 'ikatan bibit', box: new THREE.Box3().setFromCenterAndSize(b.position.clone().add(new THREE.Vector3(0, 0.15, 0)), new THREE.Vector3(0.18, 0.3, 0.18)) });
  }

  // scenery
  const hut = gubuk(...SCENERY.hut); scene.add(hut);
  // hanging lantern (emissive HDR colour -> glow keeps its colour) + warm point light
  const lanternGlass = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.25, 0.15, 0.05) });
  const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 10), lanternGlass);
  lantern.position.set(0.55, 1.05, 0.45); lantern.userData.noShadow = true; hut.add(lantern);
  const lanternCap = inked(new THREE.CylinderGeometry(0.05, 0.08, 0.05, 8), '#3b2a1a', { outline: 0.01 }); lanternCap.position.set(0.55, 1.15, 0.45); hut.add(lanternCap);
  const lanternLight = new THREE.PointLight('#ffad4d', 0, 9, 1.6);
  lanternLight.position.set(0.55, 1.0, 0.6); hut.add(lanternLight);
  // fireflies (dusk/night)
  const ffN = 60, ffPos = new Float32Array(ffN * 3), ffSeed = [];
  for (let i = 0; i < ffN; i++) { const rr = rand(900 + i); ffSeed.push([(rr() - 0.5) * 16, 0.3 + rr() * 1.4, -6 + rr() * 9, rr() * 6.28]); }
  const ffGeo = new THREE.BufferGeometry(); ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
  const ffMat = new THREE.PointsMaterial({ color: new THREE.Color(2.2, 2.0, 0.6), size: 0.09, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const fireflies = new THREE.Points(ffGeo, ffMat); fireflies.userData.noShadow = true; fireflies.frustumCulled = false; scene.add(fireflies);
  const onPad = (o, x, z) => { if (inPlot(x, z)) o.position.y = 0.125; return o; };
  onPad(hut, ...SCENERY.hut);
  for (const [x, z, s, sd] of SCENERY.trees) scene.add(onPad(tree(x, z, s, sd), x, z));
  for (const [x, z, h, sd] of SCENERY.palms) scene.add(onPad(palm(x, z, h, sd), x, z));
  // terraces climbing the hill behind
  for (let i = 0; i < 6; i++) {
    const t = new THREE.Mesh(new RoundedBoxGeometry(34 - i * 3, 0.6, 3, 2, 0.15), toon(i % 2 ? '#93d56c' : '#a6e07a', { map: makeTexture('grass', { repeat: [16, 1] }) }));
    t.position.set(0, 0.3 + i * 0.6, -16 - i * 2.6); t.receiveShadow = true; addOutline(t, 0.04); scene.add(t);
  }
  const hill = new THREE.Mesh(new THREE.SphereGeometry(30, 24, 12), toon('#82c066', { map: makeTexture('grass', { repeat: [10, 5] }) }));
  hill.position.set(-14, -18, -48); hill.scale.set(1.4, 1, 0.6); scene.add(hill);
  const volcano = new THREE.Mesh(new THREE.ConeGeometry(26, 22, 32, 1, true), toon('#7d9cc4'));
  volcano.position.set(18, 9, -85); scene.add(volcano);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(6.5, 5.5, 32, 1, true), toon('#e9f2ff'));
  cap.position.set(18, 17.4, -85); scene.add(cap);
  const clouds = [cloud(-12, 11, -40, 1.6, 1), cloud(6, 13, -50, 2, 2), cloud(20, 9, -35, 1.4, 3), cloud(-25, 14, -60, 2.2, 4)];
  clouds.forEach((c) => scene.add(c));
  const birds = SCENERY.egrets.map(([x, z, yaw]) => egret(x, z, yaw));
  birds.forEach((b) => scene.add(b));
  obstacles.push({ name: 'gubuk', box: new THREE.Box3().setFromObject(hut) });
  for (const b of birds) obstacles.push({ name: 'kuntul', box: new THREE.Box3().setFromObject(b) });

  // rule: everything solid casts + receives shadows
  enableShadows(scene);
  clouds.forEach((c) => c.traverse((o) => { o.castShadow = false; }));
  const tmpM = new THREE.Matrix4(), q = new THREE.Quaternion();
  return {
    sun, hemi, rim, sunDir: sunDirRef, lantern: { mesh: lantern, glass: lanternGlass, light: lanternLight }, fireflies: ffMat,
    obstacles, rice,
    seedlingPositions: () => seedBorn.map((s) => s.pos),
    plantSeedling(pos, t) {
      if (seedlings.count >= 256) return;
      seedBorn.push({ pos: pos.clone(), t, yaw: Math.random() * 6.28 });
      seedlings.count = seedBorn.length;
    },
    clearSeedlings() { seedBorn.length = 0; seedlings.count = 0; },
    /** keep the sun's tight shadow frustum centred on the action */
    followSun() { /* fixed whole-set shadow map: nothing to follow */ },
    footprints,
    update(t) {
      if (ffMat.opacity > 0) {
        ffSeed.forEach(([x, y, z, ph], i) => { ffPos[i * 3] = x + Math.sin(t * 0.4 + ph) * 0.6; ffPos[i * 3 + 1] = y + Math.sin(t * 0.9 + ph * 2) * 0.25; ffPos[i * 3 + 2] = z + Math.cos(t * 0.35 + ph) * 0.6; });
        ffGeo.attributes.position.needsUpdate = true;
        ffMat.size = 0.07 + 0.03 * Math.sin(t * 4);
      }
      clouds.forEach((c, i) => { c.position.x += 0.004 * (1 + i * 0.3); if (c.position.x > 40) c.position.x = -40; });
      birds.forEach((b, i) => { b.rotation.y += Math.sin(t * 0.7 + i) * 0.002; });
      seedBorn.forEach((s, i) => {
        const g = Math.min(1, (t - s.t) / 0.35);
        const pop = g < 1 ? g * (1 + 0.25 * Math.sin(g * Math.PI)) : 1; // grow-in with a little overshoot
        tmpM.compose(new THREE.Vector3(s.pos.x, PADDY.waterY - 0.03, s.pos.z), q.setFromEuler(new THREE.Euler(0, s.yaw, 0)), new THREE.Vector3(pop, pop, pop));
        seedlings.setMatrixAt(i, tmpM);
      });
      seedlings.instanceMatrix.needsUpdate = true;
    },
  };
}
