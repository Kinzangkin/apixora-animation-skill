// Story-driven rice plots for the toon paddy world (paddy_toon.js). Everything is SET from the film's
// state every frame (pure functions of the inputs, no accumulation, no Math.random): a seeking film
// can call set() at any time and always gets the same picture. Instances are only rewritten when the
// values actually change.
//
//   const plot = createRicePlot(scene, PADDY.plotR, { pattern: 'legowo' | 'dense', spacing, seed, keepClear(x,z) })
//   plot.set({ growth, ripe, lodge, planted, cut, visible })
//       growth 0..1  0 = fresh transplant (~0.15 m, few blades) · 0.5 = tillering (~0.45 m) · 1 = mature (~0.75 m);
//                    grain heads (panicles) appear above 0.8
//       ripe   0..1  green -> golden (leaves olive-gold, panicles deep gold)
//       lodge  0..1  plants lean over / collapse (rebah), per-clump direction (over-fertilised plot)
//       planted (x,z) => bool | null   only clumps returning true are shown (planting progress)
//       cut     (x,z) => bool | null   clumps returning true are harvested (short stubble)
//       visible bool
//   plot.positions [Vector3] (collision QA) · plot.clumpCount · plot.corridors [x] (legowo empty rows) · plot.rect
//
//   const water = createWaterControl(world.waters[i], { mudRect })   // mudRect defaults to the water's rect
//   water.set({ level })   1.6 deep · 1 flooded (PADDY.waterY) · 0.35 macak-macak (wet film, mud shows) · 0 dry (cracked mud)
//
//   const guides = legowoCorridorGuides(plot); scene.add(guides); guides.update(t, { amount })   // glowing corridor strips
import * as THREE from 'three';
import { PADDY, rand, riceClumpGeometry, riceMaterial, mudHeight } from './paddy_toon.js';
import { toonGradient, stylizeToon, windify } from '../../three/toon_kit.js';

const MUD_OFF = -0.04;                 // paddy_toon's mud mesh sits at mudHeight() - 0.04
const mudTop = (x, z) => mudHeight(x, z) + MUD_OFF;
const RIPE_LEAF = new THREE.Color(1.36, 1.14, 0.44);   // multiplies the green vertex colours -> olive-gold
const GRAIN_GREEN = new THREE.Color('#9cc95a'), GRAIN_GOLD = new THREE.Color('#f3d066');
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** drooping grain heads: a few arching stems with bead-like grains (white vertex colours, tinted by the material) */
function panicleGeometry(seed) {
  const r = rand(seed * 131 + 17), P = [], C = [], I = [];
  const stems = 5;
  const bead = new THREE.OctahedronGeometry(1, 0), bp = bead.attributes.position, bi = bead.index;
  const addBead = (cx, cy, cz, s, shade) => {
    const base = P.length / 3;
    for (let v = 0; v < bp.count; v++) {
      P.push(cx + bp.getX(v) * s * 0.75, cy + bp.getY(v) * s * 1.25, cz + bp.getZ(v) * s * 0.75);
      const k = shade * (0.85 + 0.15 * (bp.getY(v) > 0 ? 1 : 0));
      C.push(k, k, k);
    }
    if (bi) for (let q = 0; q < bi.count; q++) I.push(base + bi.getX(q));
    else for (let q = 0; q < bp.count; q++) I.push(base + q);
  };
  for (let s = 0; s < stems; s++) {
    const phi = s * 2.39996 + r() * 0.5, lean = 0.25 + r() * 0.3;
    const top = 0.5 + r() * 0.08;            // stem emerges near the clump top (geometry height ~0.6)
    const len = 0.17 + r() * 0.06;
    const dx = Math.cos(phi), dz = Math.sin(phi);
    // arching path: up and out, then hanging down (heavy grain)
    for (let k = 0; k <= 8; k++) {
      const u = k / 8;
      const out = Math.sin(lean + u * 1.25) * len * u * 1.1 + 0.02;
      const y = top + Math.sin(u * Math.PI * 0.55) * len * 0.55 - u * u * len * 0.75;
      if (k >= 2) addBead(dx * out, y, dz * out, 0.0085 * (1.05 - u * 0.35), 0.8 + 0.25 * u);
      if (k >= 4 && k % 3 === 1) addBead(dx * out + dz * 0.012, y - 0.008, dz * out - dx * 0.012, 0.0075, 0.85);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(I); g.computeVertexNormals(); g.computeBoundingSphere();
  return g;
}

function panicleMaterial() {
  const m = stylizeToon(windify(new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGradient(), color: GRAIN_GREEN.clone() }), { strength: 0.09 }), { sheen: 0.7, bounce: 0.7 });
  m.userData.roughness = 0.55;
  return m;
}

export function createRicePlot(scene, rect, { pattern = 'legowo', spacing = pattern === 'dense' ? 0.19 : 0.25, seed = 7, keepClear = () => false } = {}) {
  const r = rand(seed), r2 = rand(seed * 31 + 7);
  const clumps = [], corridors = new Set();
  for (let x = rect.x0 + spacing * 0.6, row = 0; x < rect.x1 - spacing * 0.4; x += spacing, row++) {
    if (pattern === 'legowo' && row % 3 === 2) { corridors.add(+x.toFixed(3)); continue; } // jajar legowo 2:1
    for (let z = rect.z0 + spacing * 0.6; z < rect.z1 - spacing * 0.4; z += spacing) {
      const jit = pattern === 'dense' ? 0.035 : 0.04;
      const px = x + (r() - 0.5) * jit, pz = z + (r() - 0.5) * jit;
      if (keepClear(px, pz)) continue;
      clumps.push({
        x: px, z: pz, y: mudTop(px, pz) - 0.005, yaw: r() * 6.28, sy: 0.88 + r() * 0.24, sxz: 0.9 + r2() * 0.22,
        leanX: (r2() - 0.5) * 0.14, leanZ: (r2() - 0.5) * 0.14,
        lodgeDir: r2() * 6.28, lodgeK: 0.75 + r2() * 0.5, variant: Math.floor(r2() * 3),
        tint: [r2() - 0.5, 0.88 + r2() * 0.2],
      });
    }
  }
  const N = clumps.length;
  const leafMat = riceMaterial(), youngMat = riceMaterial(), grainMat = panicleMaterial();
  const mature = [0, 1, 2].map((k) => riceClumpGeometry({
    height: 0.6, seed: seed * 10 + k, blades: 13 + k, segments: 6, width: 0.022,
    droop: [1, 0.85, 1.15][k], spread: [1, 0.85, 1.1][k],
    base: ['#2f8f3a', '#2c8640', '#37943a'][k], tip: ['#b6e36a', '#a9dc6c', '#c2e870'][k],
  }));
  const youngGeo = riceClumpGeometry({ height: 0.3, blades: 6, seed: seed * 10 + 7, base: '#3f9e48', tip: '#c5ec7a', width: 0.017, segments: 5, droop: 0.55, spread: 0.7, dry: 0.06 });
  const grainGeo = [0, 1].map((k) => panicleGeometry(seed * 3 + k));

  const group = new THREE.Group(); group.name = 'ricePlot';
  // one InstancedMesh per variant holds ALL clumps (unused ones get a zero matrix): simple, stable indices
  const mk = (geo, mat, cast = true) => {
    const m = new THREE.InstancedMesh(geo, mat, N);
    m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; m.count = N;
    group.add(m); return m;
  };
  const leafMeshes = mature.map((g) => mk(g, leafMat));
  const youngMesh = mk(youngGeo, youngMat);
  const grainMeshes = grainGeo.map((g) => mk(g, grainMat, false));
  const tints = clumps.map(({ tint: [hk, br] }) => new THREE.Color(br * (1 + hk * 0.12), br, br * (1 - hk * 0.18)));
  const tinted = new Set([...leafMeshes, youngMesh]);
  for (const m of tinted) for (let i = 0; i < N; i++) m.setColorAt(i, tints[i]); // allocate instanceColor up front
  scene.add(group);

  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), qL = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
  const axis = new THREE.Vector3(), s2 = new THREE.Vector3();
  let last = null, lastMask = null, lastCut = null;
  const state = { growth: 0.5, ripe: 0, lodge: 0, visible: true };

  function rebuild(plMask, cutMask) {
    const g = state.growth, young = g < 0.32;
    // height above the MUD (water is ~11 cm deep): 0.27 m at g=0 (≈0.15 m showing) -> ~0.55 at 0.5 -> 0.85 at 1
    const H = 0.27 + 0.58 * g;
    const grain = smooth(0.8, 0.95, g);
    // compact: each mesh only draws the clumps it shows (hidden clumps cost nothing)
    const all = [...leafMeshes, youngMesh, ...grainMeshes];
    const cnt = new Map(all.map((m) => [m, 0]));
    const put = (m, i) => { const k = cnt.get(m); m.setMatrixAt(k, M); if (tinted.has(m)) m.setColorAt(k, tints[i]); cnt.set(m, k + 1); };
    for (let i = 0; i < N; i++) {
      const cl = clumps[i];
      const shown = plMask ? plMask[i] : true, cut = cutMask ? cutMask[i] : false;
      if (!shown) continue;
      e.set(cl.leanX, cl.yaw, cl.leanZ, 'YXZ'); q.setFromEuler(e);
      let target, geoH;
      if (cut) { target = leafMeshes[cl.variant]; geoH = 0.6; s.set(cl.sxz * 0.95, 0.19 / geoH, cl.sxz * 0.95); } // stubble ~8 cm over the water
      else if (young) { target = youngMesh; geoH = 0.3; const w = 0.75 + 0.9 * g; s.set(cl.sxz * w, (H * cl.sy) / geoH, cl.sxz * w); }
      else { target = leafMeshes[cl.variant]; geoH = 0.6; const w = 0.55 + 0.55 * g; s.set(cl.sxz * w, (H * cl.sy) / geoH, cl.sxz * w); }
      if (state.lodge > 0 && !cut) {
        // rebah: tilt about a horizontal axis by up to ~75°, slightly squashed
        axis.set(Math.cos(cl.lodgeDir), 0, Math.sin(cl.lodgeDir));
        qL.setFromAxisAngle(axis, Math.min(1.35, state.lodge * 1.15 * cl.lodgeK));
        q.premultiply(qL);
        s.y *= 1 - 0.18 * state.lodge;
      }
      M.compose(v.set(cl.x, cl.y, cl.z), q, s);
      put(target, i);
      if (grain > 0 && !cut && !young) {
        const k = 0.35 + 0.65 * grain; // panicles ride on the clump's transform, spreading out as they fill
        M.compose(v.set(cl.x, cl.y, cl.z), q, s2.set(s.x * k, s.y, s.z * k));
        put(grainMeshes[i % 2], i);
      }
    }
    for (const m of all) { m.count = cnt.get(m); m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }
  const evalMask = (fn) => {
    if (!fn) return null;
    const out = new Uint8Array(N);
    for (let i = 0; i < N; i++) out[i] = fn(clumps[i].x, clumps[i].z) ? 1 : 0;
    return out;
  };
  const same = (a, b) => { if (a === b) return true; if (!a || !b || a.length !== b.length) return false; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; };

  const api = {
    group, rect, clumpCount: N,
    positions: clumps.map((cl) => new THREE.Vector3(cl.x, PADDY.waterY, cl.z)),
    corridors: [...corridors].sort((a, b) => a - b),
    set({ growth = state.growth, ripe = state.ripe, lodge = state.lodge, planted = null, cut = null, visible = state.visible } = {}) {
      group.visible = visible;
      if (!visible) return api;
      const plMask = evalMask(planted), cutMask = evalMask(cut);
      // quantise so tiny float noise never triggers a rewrite
      const key = `${Math.round(growth * 1000)}|${Math.round(lodge * 1000)}`;
      Object.assign(state, { growth: Math.round(growth * 1000) / 1000, lodge: Math.round(lodge * 1000) / 1000, visible });
      if (key !== last || !same(plMask, lastMask) || !same(cutMask, lastCut)) { rebuild(plMask, cutMask); last = key; lastMask = plMask; lastCut = cutMask; }
      if (Math.abs(ripe - state.ripe) > 1e-4 || !api._colored) {
        state.ripe = ripe; api._colored = true;
        const k = smooth(0, 1, ripe);
        leafMat.color.setRGB(1, 1, 1).lerp(RIPE_LEAF, k * 0.92);
        youngMat.color.copy(leafMat.color);
        grainMat.color.copy(GRAIN_GREEN).lerp(GRAIN_GOLD, smooth(0.15, 0.9, ripe));
      }
      return api;
    },
  };
  api.set({});
  return api;
}

/* ------------------------------------------------------------------------------------------- */
/* water level + mud overlays                                                                    */
/* ------------------------------------------------------------------------------------------- */
let _crackTex = null, _wetTex = null;
function crackTexture() {
  if (_crackTex) return _crackTex;
  const S = 512, cv = document.createElement('canvas'); cv.width = cv.height = S;
  const g = cv.getContext('2d'), r = rand(4242);
  g.fillStyle = '#c9a77a'; g.fillRect(0, 0, S, S);
  // toon plates: voronoi-ish cells by jittered seeds, each a slightly different dry tone
  const pts = []; const n = 9;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) pts.push([(i + 0.15 + r() * 0.7) * S / n, (j + 0.15 + r() * 0.7) * S / n, 0.92 + r() * 0.14]);
  const img = g.getImageData(0, 0, S, S), d = img.data;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    let a = 1e9, b = 1e9, kA = 1;
    for (const [px, py, k] of pts) {
      // tiling distance
      let dx = Math.abs(x - px), dy = Math.abs(y - py); dx = Math.min(dx, S - dx); dy = Math.min(dy, S - dy);
      const dd = dx * dx + dy * dy;
      if (dd < a) { b = a; a = dd; kA = k; } else if (dd < b) b = dd;
    }
    const edge = Math.sqrt(b) - Math.sqrt(a);              // distance to the cell border
    const o = (y * S + x) * 4;
    let rr = 201 * kA, gg = 167 * kA, bb = 122 * kA;
    if (edge < 6) { const t = edge / 6; rr *= 0.92 + 0.08 * t; gg *= 0.9 + 0.1 * t; bb *= 0.88 + 0.12 * t; }  // plate rim darkens
    if (edge < 2.2) { rr = 74; gg = 52; bb = 38; }        // the crack (ink-dark)
    d[o] = rr; d[o + 1] = gg; d[o + 2] = bb; d[o + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  _crackTex = new THREE.CanvasTexture(cv); _crackTex.colorSpace = THREE.SRGBColorSpace;
  _crackTex.wrapS = _crackTex.wrapT = THREE.RepeatWrapping; _crackTex.anisotropy = 4;
  return _crackTex;
}
function wetTexture() {
  if (_wetTex) return _wetTex;
  const S = 256, cv = document.createElement('canvas'); cv.width = cv.height = S;
  const g = cv.getContext('2d'), r = rand(99);
  g.fillStyle = '#5e4630'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 260; i++) { // puddle glints and darker hollows
    const x = r() * S, y = r() * S, rad = 3 + r() * 14;
    g.fillStyle = r() < 0.5 ? 'rgba(120,150,165,0.35)' : 'rgba(40,28,18,0.35)';
    g.beginPath(); g.ellipse(x, y, rad * 1.6, rad, 0, 0, 6.29); g.fill();
  }
  _wetTex = new THREE.CanvasTexture(cv); _wetTex.colorSpace = THREE.SRGBColorSpace;
  _wetTex.wrapS = _wetTex.wrapT = THREE.RepeatWrapping;
  return _wetTex;
}

function mudDrape(rect, step = 0.2) {
  const w = rect.x1 - rect.x0, d = rect.z1 - rect.z0;
  const geo = new THREE.PlaneGeometry(w, d, Math.ceil(w / step), Math.ceil(d / step)).rotateX(-Math.PI / 2);
  const p = geo.attributes.position, uv = geo.attributes.uv;
  const cx = (rect.x0 + rect.x1) / 2, cz = (rect.z0 + rect.z1) / 2;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + cx, z = p.getZ(i) + cz;
    p.setY(i, mudTop(x, z) + 0.006);
    uv.setXY(i, x / 1.6, -z / 1.6);
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo); m.position.set(cx, 0, cz);
  return m;
}

export function createWaterControl(water, { mudRect = water.rect } = {}) {
  const { mesh, catcher } = water;
  const mat = mesh.material;
  if (!mat.uniforms.uAlpha) {
    mat.uniforms.uAlpha = { value: 1 };
    mat.fragmentShader = mat.fragmentShader
      .replace('uniform float uRealism;', 'uniform float uRealism; uniform float uAlpha;')
      .replace('gl_FragColor = vec4(c, 1.0);', 'gl_FragColor = vec4(c, uAlpha);');
    mat.transparent = true; mat.needsUpdate = true;
  }
  const wet = mudDrape(mudRect);
  wet.material = new THREE.MeshToonMaterial({ map: wetTexture(), gradientMap: toonGradient(), transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
  const dry = mudDrape(mudRect);
  dry.material = new THREE.MeshToonMaterial({ map: crackTexture(), gradientMap: toonGradient(), transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  for (const o of [wet, dry]) { o.receiveShadow = true; o.castShadow = false; o.userData.noShadow = true; o.renderOrder = 0; o.visible = false; mesh.parent.add(o); }
  const baseY = mesh.position.y, catcherOff = catcher ? catcher.position.y - baseY : 0.003;
  const LOW = PADDY.mudY + MUD_OFF - 0.001;   // water film at the mud: about half of the bumps poke through
  let lastLevel = null;
  const api = {
    wet, dry,
    set({ level = 1 } = {}) {
      level = Math.max(0, Math.min(2, level));
      if (level === lastLevel) return api;
      lastLevel = level;
      let y, alpha;
      if (level >= 1) { y = baseY + (level - 1) * 0.06; alpha = 1; }
      else if (level >= 0.35) { const t = (level - 0.35) / 0.65; y = LOW + (baseY - LOW) * t; alpha = 0.45 + 0.55 * t; }
      else { y = LOW - 0.004 * (1 - level / 0.35); alpha = 0.45 * smooth(0.04, 0.35, level); }
      mesh.position.y = y; mesh.visible = alpha > 0.01;
      mat.uniforms.uAlpha.value = alpha;
      if (catcher) { catcher.position.y = y + catcherOff; catcher.visible = level >= 0.6; }
      // wet sheen peaks at macak-macak, cracks fade in as it dries out
      const wetK = smooth(0.05, 0.3, level) * (1 - smooth(0.55, 0.9, level));
      const dryK = 1 - smooth(0.02, 0.25, level);
      wet.material.opacity = 0.75 * wetK; wet.visible = wetK > 0.01;
      dry.material.opacity = dryK; dry.visible = dryK > 0.01;
      return api;
    },
  };
  api.set({ level: 1 });
  return api;
}

/* ------------------------------------------------------------------------------------------- */
/* explanatory guides for the legowo corridors                                                   */
/* ------------------------------------------------------------------------------------------- */
let _stripTex = null;
function stripTexture() {
  if (_stripTex) return _stripTex;
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 256;
  const g = cv.getContext('2d');
  const gx = g.createLinearGradient(0, 0, 64, 0);
  gx.addColorStop(0, 'rgba(255,255,255,0)'); gx.addColorStop(0.5, 'rgba(255,255,255,1)'); gx.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gx; g.fillRect(0, 0, 64, 256);
  // chevrons running along the strip (move with the texture offset)
  g.globalCompositeOperation = 'destination-out';
  for (let y = 0; y < 256; y += 64) { g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(0, y + 40, 64, 24); }
  _stripTex = new THREE.CanvasTexture(cv); _stripTex.wrapS = _stripTex.wrapT = THREE.RepeatWrapping;
  return _stripTex;
}

export function legowoCorridorGuides(plot, { color = '#fff3a0', width = 0.16 } = {}) {
  const group = new THREE.Group(); group.name = 'legowoGuides';
  const { rect } = plot, len = rect.z1 - rect.z0 - 0.25, cz = (rect.z0 + rect.z1) / 2;
  const tex = stripTexture().clone(); tex.needsUpdate = true; tex.repeat.set(1, len / 0.9);
  const mat = new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(color).multiplyScalar(1.15), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  for (const x of plot.corridors) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(width, len).rotateX(-Math.PI / 2), mat);
    m.position.set(x, PADDY.waterY + 0.012, cz); m.renderOrder = 3; m.userData.noShadow = true;
    group.add(m);
  }
  group.visible = false;
  group.update = (t, { amount = 1 } = {}) => {
    group.visible = amount > 0.01;
    mat.opacity = 0.7 * amount * (0.75 + 0.25 * Math.sin(t * 3.2));
    tex.offset.y = -t * 0.6;
  };
  return group;
}
