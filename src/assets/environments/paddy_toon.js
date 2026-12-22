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
import { mergeStaticGroup } from '../../three/optimize.js';
import { fbm, noise1, valueNoise, smoothstep, samples, heightfieldGeometry, paramGridGeometry, drapeDecal } from '../../three/terrain.js';

export const PADDY = {
  dikeZ: 0.8, dikeW: 0.62, dikeTop: 0.14,
  mudY: -0.1, waterY: -0.035,
  plotR: { x0: 0.3, x1: 6.2, z0: -4.6, z1: 0.49 },
  plotL: { x0: -6.2, x1: -0.3, z0: -4.6, z1: 0.49 },
};

// ---------------------------------------------------------------------------------------
// Organic land model (LESSONS_LEARNED: "tanah tidak se flat itu"): ONE height function builds every land mesh AND answers
// groundAt(), so feet, props, tufts and contact shadows sit exactly on the bumpy surface.
//  - land: seeded fbm mounds (5-12 cm near the action) growing into 1-3 m rolling hills far away
//  - dikes (pematang): rounded trapezoid section, wavy top (+-2.5 cm), wobbly line/width
//  - mud under the water: subtle bumps that always stay below PADDY.waterY (water is level)
// ---------------------------------------------------------------------------------------
const DIKE_BOTTOM = -0.17;                // buried base of dikes/pads (below mud + land)
const REGION = { x: 12.25, z0: -10.7, z1: PADDY.dikeZ }; // paddy block = outer dike centre lines
const HOP_SPOTS = [[3.4, PADDY.dikeZ], [-3.4, PADDY.dikeZ]]; // scripted take-off/landing heights

/** rounded slope: 0 at the shoulder, 1 at the buried base (gentle round-over at the top) */
const slopeF = (t) => { const c = 0.25; return (Math.sqrt(t * t + c * c) - c) / (Math.sqrt(1 + c * c) - c); };

// dikes: axis 'x' runs along x at z=c; axis 'z' runs along z at x=c. `reach` = centre -> water edge.
// Ends are extended into the crossing dike (or the bank) and taper away inside it.
const DIKES = [
  { axis: 'x', c: PADDY.dikeZ, s0: -12.7, s1: 12.7, w: PADDY.dikeW, reach: 0.31, seed: 1, main: true },
  { axis: 'x', c: -4.9, s0: -12.7, s1: 12.7, w: 0.5, reach: 0.3, seed: 2 },
  { axis: 'x', c: -10.7, s0: -12.7, s1: 12.7, w: 0.5, reach: 0.3, seed: 3 },
  { axis: 'z', c: -12.25, s0: -11.15, s1: 1.25, w: 0.5, reach: 0.3, seed: 4 },
  { axis: 'z', c: 12.25, s0: -11.15, s1: 1.25, w: 0.5, reach: 0.3, seed: 5 },
  { axis: 'z', c: 0, s0: -5.1, s1: 1.0, w: 0.5, reach: 0.3, seed: 6 },
  { axis: 'z', c: -6.5, s0: -5.1, s1: 1.0, w: 0.5, reach: 0.3, seed: 7 },
  { axis: 'z', c: 6.5, s0: -5.1, s1: 1.0, w: 0.5, reach: 0.3, seed: 8 },
  { axis: 'z', c: 0, s0: -10.9, s1: -4.7, w: 0.5, reach: 0.3, seed: 9 },
].map((d) => {
  const ht = d.w * 0.33;
  // the slope must still be above the water at the plot edge (+5 cm for the wobble): no gap/crack
  const frac = 0.52; // (lowest top - waterY) / (top - bottom), wobble included
  return { ...d, ht, hb: ht + (d.reach + 0.05 - ht) / frac };
});

function dikeFrame(d, s) {
  const end = Math.min(s - d.s0, d.s1 - s);
  let env = smoothstep(0.3, 1.0, end);
  if (d.main) for (const [hx] of HOP_SPOTS) env *= smoothstep(0.15, 0.6, Math.abs(s - hx));
  const top = PADDY.dikeTop + (0.018 * noise1(s * 0.55, d.seed) + 0.008 * noise1(s * 2.1, d.seed + 3)) * env
    - 0.07 * (1 - smoothstep(0, 0.55, end)); // ends sink inside the crossing dike (its ink hull too)
  const e = smoothstep(0, 0.22, end); // taper into the crossing dike / bank
  return {
    T: DIKE_BOTTOM + (top - DIKE_BOTTOM) * e,
    off: 0.028 * noise1(s * 0.35, d.seed + 7) + 0.008 * noise1(s * 1.7, d.seed + 9),
    ws: 1 + 0.07 * noise1(s * 0.5, d.seed + 11),
  };
}
function dikeProfile(d, f, lat) {
  const ht = d.ht * f.ws, hb = d.hb * f.ws, a = Math.abs(lat);
  const shoulder = f.T - 0.01;
  if (a <= ht) return f.T - 0.01 * (a / ht) * (a / ht); // slightly crowned top
  const t = Math.min(1, (a - ht) / (hb - ht));
  return shoulder - (shoulder - DIKE_BOTTOM) * slopeF(t);
}
function dikeHeight(d, x, z) {
  const s = d.axis === 'x' ? x : z, across = d.axis === 'x' ? z : x;
  if (s < d.s0 || s > d.s1 || Math.abs(across - d.c) > d.hb * 1.06 + 0.03) return -Infinity;
  const f = dikeFrame(d, s), lat = across - d.c - f.off;
  if (Math.abs(lat) > d.hb * f.ws) return -Infinity;
  return dikeProfile(d, f, lat);
}

// props standing inside a paddy get a raised, rounded earth pad (superellipse mound)
const SCENERY = {
  hut: [-4.2, -7.4],
  trees: [[-8, -12, 1.4, 1], [-5.5, -13, 1.1, 2], [5, -12.5, 1.3, 3], [8.5, -11.5, 1.2, 4], [10.6, 2.9, 1.2, 5], [-10.4, 3.0, 1.3, 6], [-9, 4.5, 1.1, 7], [9, 5, 1.2, 8]],
  palms: [[-2.5, -12, 3.6, 1], [2.6, -11.8, 3.2, 2], [7.4, -7.6, 3.4, 3], [-7.4, -7.9, 3.0, 4]],
  egrets: [[-2.6, -1.6, 0.6], [-4.4, -3.1, 2.4]],
};
const inPlot = (x, z) => z > -10.4 && z < 0.49 && Math.abs(x) > 0.3 && Math.abs(x) < 12;
const PAD_TOP = 0.125, PAD_FLAT = 0.7, PAD_EDGE = 1.08;
const PADS = [];
if (inPlot(...SCENERY.hut)) PADS.push({ x: SCENERY.hut[0], z: SCENERY.hut[1], a: 1.3, b: 1.05 });
for (const [x, z, sc] of SCENERY.trees) if (inPlot(x, z)) PADS.push({ x, z, a: 0.9 * sc, b: 0.9 * sc });
for (const [x, z] of SCENERY.palms) if (inPlot(x, z)) PADS.push({ x, z, a: 0.65, b: 0.65 });
const padR = (p, x, z) => Math.pow(Math.pow(Math.abs(x - p.x) / p.a, 4) + Math.pow(Math.abs(z - p.z) / p.b, 4), 0.25);
function padHeight(p, x, z) {
  const r = padR(p, x, z);
  if (r >= PAD_EDGE) return -Infinity;
  const topY = PAD_TOP + 0.006 * fbm(x * 2, z * 2, { octaves: 2, seed: 31 });
  if (r <= PAD_FLAT) return topY;
  return topY - (topY - DIKE_BOTTOM) * slopeF((r - PAD_FLAT) / (PAD_EDGE - PAD_FLAT));
}

/** distance from the paddy block (outer dike centre lines) */
const regionDist = (x, z) => Math.hypot(Math.max(0, Math.abs(x) - REGION.x), Math.max(0, z - REGION.z1, REGION.z0 - z));
const inRegion = (x, z) => Math.abs(x) <= REGION.x && z >= REGION.z0 && z <= REGION.z1;

/** rice-terrace staircase carved into the hill behind the plots (wavy, hand-built lips) */
export function terraceInfo(x, z) {
  if (z > -13) return null;
  const t = (-z - 14.5 - 0.45 * valueNoise(x * 0.12, z * 0.06, 41)) / 2.6; // 0..6 across the six steps
  const k = Math.floor(t), fr = t - k;
  const half = (34 - 3 * Math.min(5, Math.max(0, t))) / 2 + 0.9 * valueNoise(x * 0.05, z * 0.2, 43);
  const m = (1 - smoothstep(half - 1.5, half + 1.0, Math.abs(x))) * smoothstep(-0.6, -0.1, t) * (1 - smoothstep(6.2, 7.0, t));
  return { t, k, fr, m };
}

/** natural land outside the paddy block */
export function landHeight(x, z) {
  const d = regionDist(x, z);
  // small mounds/dips near the action (6-14 cm), wavelength ~1.5 m, plus lumps
  const amp = 0.06 + 0.08 * smoothstep(0.5, 4, d);
  const n = (fbm(x * 0.7, z * 0.7, { octaves: 3, seed: 11 }) + 0.35 * fbm(x * 2.3, z * 2.3, { octaves: 2, seed: 12 })) / 1.1;
  // rolling hills further away (up to ~3 m)
  const far = Math.pow(smoothstep(2, 24, d), 1.3);
  const hills = (fbm(x * 0.045, z * 0.045, { octaves: 3, seed: 7 }) * 0.5 + 0.55) * 3.2 * far;
  let h = amp * n + hills;
  const ti = terraceInfo(x, z);
  if (ti) {
    const { t, k, fr, m } = ti;
    // hillside: keeps climbing behind the terraces, saturating so the far hill/volcano stay visible
    const hs = 5 * Math.tanh((0.6 * Math.max(0, t) + 0.3 * smoothstep(-0.3, 0.3, t)) / 5) + hills;
    // terrace: flat-ish step, rounded riser (~35 cm) at each lip, 0.6 m per step
    const terr = t < 0 ? 0 : t >= 6 ? 3.6 + 0.6 * (t - 6) : 0.6 * (k + smoothstep(0, 0.13, fr)) + 0.02 * fbm(x * 0.8, z * 0.8, { octaves: 2, seed: 44 });
    h = amp * n * (1 - 0.7 * m) + hs + (terr - hs) * m;
  }
  // meet the dikes gently: at the dike line the land sits just below dike-foot level
  const rim = smoothstep(0.15, 0.9, d);
  return h * rim + (Math.min(h, 0.015) - 0.015) * (1 - rim);
}

/** mud bed under the water: subtle bumps, always well below the water surface */
export function mudHeight(x, z) {
  let k = 1;
  for (const [hx, hz] of [[3.4, -0.25]]) k *= smoothstep(0.35, 1.0, Math.hypot(x - hx, z - hz)); // hop landing = PADDY.mudY
  return PADDY.mudY + 0.014 * fbm(x * 1.3, z * 1.3, { octaves: 2, seed: 5 }) * k;
}

/** real walkable surface height everywhere (dike tops incl. wobble, banks, pads, mud) */
export function groundAt(x, z) {
  let h = inRegion(x, z) ? mudHeight(x, z) : landHeight(x, z);
  for (const d of DIKES) { const y = dikeHeight(d, x, z); if (y > h) h = y; }
  for (const p of PADS) { const y = padHeight(p, x, z); if (y > h) h = y; }
  return h;
}

export function rand(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

/** smooth 0..1 ramp (local helper for the rice leaf profile) */
const ramp = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/**
 * One rice leaf (LESSONS_LEARNED #055): long, narrow, tapered blade with a V-folded midrib
 * (3 vertices per row: edge, midrib, edge; the edges are lifted so the fold catches light),
 * a gentle twist, and an arching centre line that bends over in the upper third (gravity).
 * The tip is ONE vertex fed by two non-degenerate triangles (no zero-width quads -> no NaN normals).
 * Base sits at y=0 so windify (bends by y^2) keeps the stem anchored.
 */
function riceLeaf(out, { L, w, phi, theta0, bend, twist, curl, seg, offset, colFn }) {
  const { P, C, I } = out;
  const first = P.length / 3;
  const dir = new THREE.Vector3(Math.cos(phi), 0, Math.sin(phi));       // outward, horizontal
  const side0 = new THREE.Vector3(-dir.z, 0, dir.x);                      // across the leaf
  const p = new THREE.Vector3(dir.x * offset, 0, dir.z * offset);
  const T = new THREE.Vector3(), S = new THREE.Vector3(), N = new THREE.Vector3(), q = new THREE.Quaternion();
  const ds = 1 / seg;
  for (let k = 0; k <= seg; k++) {
    const s = k / seg;
    // tilt from vertical grows faster near the top: inner leaves stay upright, outer ones arch over
    const th = theta0 + bend * Math.pow(s, 1.8);
    const az = curl * s;                                                    // the arch plane drifts a little
    const d = dir.clone().applyAxisAngle(THREE.Object3D.DEFAULT_UP, az);
    T.set(d.x * Math.sin(th), Math.cos(th), d.z * Math.sin(th)).normalize();
    if (k === seg) {                                                        // single pointed tip vertex
      P.push(p.x, p.y, p.z); C.push(...colFn(1, 0));
      break;
    }
    S.copy(side0).applyAxisAngle(THREE.Object3D.DEFAULT_UP, az);
    S.addScaledVector(T, -S.dot(T)).normalize();
    q.setFromAxisAngle(T, twist * s); S.applyQuaternion(q);                 // gentle twist along the length
    N.crossVectors(S, T).normalize();                                       // leaf face normal (upper side)
    // width profile: narrow sheath at the base, widest ~35-55 %, tapering to the tip
    const ww = w * (0.38 + 0.62 * ramp(0.0, 0.3, s)) * Math.pow(1 - s, 0.55) * 0.5 + 0.0012;
    const fold = ww * 0.55;                                                 // V cross-section (edges up)
    P.push(p.x - S.x * ww + N.x * fold, p.y - S.y * ww + N.y * fold, p.z - S.z * ww + N.z * fold);
    P.push(p.x, p.y, p.z);
    P.push(p.x + S.x * ww + N.x * fold, p.y + S.y * ww + N.y * fold, p.z + S.z * ww + N.z * fold);
    C.push(...colFn(s, -1), ...colFn(s, 0), ...colFn(s, 1));
    // step along the centre line (keep it above the water: never let a drooping tip dive under y=0.02)
    p.addScaledVector(T, L * ds);
    if (p.y < 0.02) p.y = 0.02;
  }
  for (let k = 0; k < seg - 1; k++) {
    const a = first + k * 3, b = a + 3;
    I.push(a, b, a + 1, a + 1, b, b + 1, a + 1, b + 1, a + 2, a + 2, b + 1, b + 2);
  }
  const last = first + (seg - 1) * 3, tipI = first + seg * 3;
  I.push(last, tipI, last + 1, last + 1, tipI, last + 2);
}

/**
 * A rice tiller clump (padi 3-6 minggu setelah tandur): tight 2-3 cm base that fans out,
 * `blades` leaves of varied length; inner leaves upright, outer leaves arch and droop.
 * Vertex colours: per-leaf hue variation (blue-green .. fresh yellow-green), dark clump interior
 * (fake AO), pale sheath near the water, lighter tips, a few dry yellow-brown tips.
 * Options (all optional, backward compatible): height, blades, seed, base, tip, width,
 *   segments (rows per leaf), droop (0 upright grass .. 1 arching rice), spread (fan-out), dry (share of dry tips)
 */
export function riceClumpGeometry({ height = 0.55, blades = 14, seed = 1, base = '#2f8f3a', tip = '#b6e36a', width = 0.022,
  segments = 7, droop = 1, spread = 1, dry = 0.15 } = {}) {
  const r = rand(seed * 7919 + 13);
  const cb = new THREE.Color(base), ct = new THREE.Color(tip);
  const sheath = new THREE.Color('#c8d79a'), dryC = new THREE.Color('#c9a65c'), blue = new THREE.Color('#2a6f4a');
  const out = { P: [], C: [], I: [] };
  const GOLD = 2.39996;
  const seg = Math.max(3, segments | 0);
  for (let i = 0; i < blades; i++) {
    // outer-ness: 0 = young central leaf (upright, long), 1 = old outer leaf (leans, droops)
    const o = Math.min(1, Math.max(0, (i + 0.5) / blades + (r() - 0.5) * 0.25));
    const L = height * (0.82 + r() * 0.28 - o * 0.12) * (1 + droop * o * 0.12);
    const phi = i * GOLD + (r() - 0.5) * 0.6;
    const theta0 = (0.04 + o * 0.34 + r() * 0.07) * spread;
    const bend = droop * (0.12 + o * o * 1.05 + r() * 0.25) + (1 - droop) * (0.05 + r() * 0.2);
    // per-leaf colour: mix of base/tip, pushed towards blue-green or yellow-green
    const leaf = cb.clone().lerp(ct, 0.25 + r() * 0.35);
    const hueK = r();
    if (hueK < 0.3) leaf.lerp(blue, 0.35 + r() * 0.2); else if (hueK > 0.75) leaf.lerp(ct, 0.35);
    const hsl = {}; leaf.getHSL(hsl); leaf.setHSL(hsl.h + (r() - 0.5) * 0.03, Math.min(1, hsl.s * (0.95 + r() * 0.25)), hsl.l * (0.88 + r() * 0.2));
    const tipC = leaf.clone().lerp(ct, 0.55).offsetHSL(0.0, 0.02, 0.05);
    const isDry = r() < dry * (0.4 + o);
    const dryFrom = 0.78 + r() * 0.12;
    const tmp = new THREE.Color();
    const colFn = (s, edge) => {
      tmp.copy(leaf).lerp(tipC, ramp(0.45, 1.0, s));
      tmp.lerp(sheath, (1 - ramp(0.04, 0.2, s)) * 0.55);                    // pale sheath at the water line
      if (isDry) tmp.lerp(dryC, ramp(dryFrom, dryFrom + 0.1, s) * 0.9);
      const ao = (0.42 + 0.58 * ramp(0.0, 0.55, s)) * (0.82 + 0.18 * o);    // dark clump interior
      const rib = edge === 0 ? 1.08 : 0.94;                                  // lighter midrib, darker edges
      const k = ao * rib;
      return [tmp.r * k, tmp.g * k, tmp.b * k];
    };
    riceLeaf(out, { L, w: width * (0.85 + r() * 0.35) * (0.8 + o * 0.35), phi, theta0, bend, twist: (r() - 0.5) * 1.6,
      curl: (r() - 0.5) * 0.5, seg, offset: 0.004 + r() * 0.008, colFn });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(out.P, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(out.C, 3));
  g.setIndex(out.I);
  g.computeVertexNormals();
  // safety: any zero-length normal (should not happen) gets a sane up vector instead of NaN
  const n = g.attributes.normal;
  for (let v = 0; v < n.count; v++) {
    const x = n.getX(v), y = n.getY(v), z = n.getZ(v), l = Math.hypot(x, y, z);
    if (!(l > 1e-6)) n.setXYZ(v, 0, 1, 0);
  }
  g.computeBoundingSphere();
  return g;
}

export function riceMaterial() {
  const m = stylizeToon(windify(new THREE.MeshToonMaterial({ vertexColors: true, side: THREE.DoubleSide, gradientMap: toonGradient() }), { strength: 0.09 }), { sheen: 0.55, bounce: 0.7 });
  m.userData.roughness = 0.62;   // realistic mode: waxy leaf surface, a soft specular glint
  return m;
}

/**
 * Plant rice clumps in rows (tandur / jajar legowo). Positions stay on the jittered grid (the
 * collision QA uses them); the mechanical look is broken by 3 clump variants (separate
 * InstancedMeshes), random yaw, lean, height/width scale and a per-clump tint.
 * Far plots (z < -5) get a lighter, slightly taller and denser variant set.
 */
function scatterRice(scene, rect, { spacing = 0.26, jitter = 0.05, height = 0.55, seed = 3, legowo = false, avoid = () => false } = {}) {
  const r = rand(seed), r2 = rand(seed * 31 + 7), mats = [];
  const far = rect.z1 < -5;
  const variants = [0, 1, 2].map((k) => riceClumpGeometry({
    height, seed: seed * 10 + k, blades: far ? 14 : 13 + k, segments: far ? 4 : 6,
    width: far ? 0.026 : 0.022, droop: [1, 0.8, 1.15][k], spread: [1, 0.85, 1.1][k],
    base: ['#2f8f3a', '#2c8640', '#37943a'][k], tip: ['#b6e36a', '#a9dc6c', '#c2e870'][k],
  }));
  const pick = [];
  const e = new THREE.Euler(), q = new THREE.Quaternion();
  for (let x = rect.x0 + spacing * 0.6; x < rect.x1 - spacing * 0.4; x += spacing) {
    for (let z = rect.z0 + spacing * 0.6; z < rect.z1 - spacing * 0.4; z += spacing) {
      const row = Math.round((x - rect.x0) / spacing);
      if (legowo && row % 3 === 2) continue; // jajar legowo 2:1
      const px = x + (r() - 0.5) * jitter, pz = z + (r() - 0.5) * jitter;
      if (avoid(px, pz)) continue;
      const yaw = r() * 6.28, sy = 0.85 + r() * 0.35;
      const sxz = 0.88 + r2() * 0.28;
      e.set((r2() - 0.5) * 0.16, yaw, (r2() - 0.5) * 0.16, 'YXZ');            // lean a few degrees
      mats.push(new THREE.Matrix4().compose(new THREE.Vector3(px, PADDY.waterY - 0.03, pz),
        q.setFromEuler(e).clone(), new THREE.Vector3(sxz, sy * (far ? 1.06 : 1), sxz)));
      pick.push(Math.floor(r2() * variants.length));
    }
  }
  const c = new THREE.Color(), insts = [];
  variants.forEach((geo, k) => {
    const idx = pick.map((v, i) => (v === k ? i : -1)).filter((i) => i >= 0);
    if (!idx.length) return;
    const inst = new THREE.InstancedMesh(geo, riceMaterial(), idx.length);
    idx.forEach((mi, j) => {
      inst.setMatrixAt(j, mats[mi]);
      // per-clump tint: brightness 0.88-1.08, hue nudged towards blue-green or yellow-green
      const hk = r2() - 0.5, br = 0.88 + r2() * 0.2;
      inst.setColorAt(j, c.setRGB(br * (1 + hk * 0.12), br, br * (1 - hk * 0.18)));
    });
    // far plots: no shadow casting (sub-pixel there, but ~45% of all rice triangles drawn twice)
    inst.castShadow = !far; inst.receiveShadow = true;
    inst.computeBoundingSphere();
    scene.add(inst); insts.push(inst);
  });
  return { inst: insts[0], insts, positions: mats.map((m) => new THREE.Vector3().setFromMatrixPosition(m)) };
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
  g.position.set(x, 0, z); g.userData.cs = cs;
  return mergeStaticGroup(g); // static prop: one draw call per material
}

function palm(x, z, h = 3.2, seed = 2) {
  const r = rand(seed), g = new THREE.Group();
  const cs = contactShadow(0.9, 0.9, 0.4); cs.position.set(0.1, 0.01, 0.05); g.add(cs);
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.15, h * 0.5, 0), new THREE.Vector3(0.05, h, 0.05)]);
  const trunk = inked(new THREE.TubeGeometry(curve, 10, 0.08, 6), '#b08a62', { outline: 0.02, map: makeTexture('bark', { repeat: [1, 4] }) });
  trunk.material.userData.photo = 'palm_bark';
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
  g.position.set(x, 0, z); g.userData.cs = cs;
  return mergeStaticGroup(g); // static prop: one draw call per material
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
  g.position.set(x, 0, z); g.rotation.y = 0.3; g.userData.cs = cs;
  return mergeStaticGroup(g); // static prop: one draw call per material
}

function cloud(x, y, z, s, seed) {
  const r = rand(seed), g = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const p = new THREE.Mesh(new THREE.IcosahedronGeometry((0.9 + r() * 0.7) * s, 2), new THREE.MeshToonMaterial({ color: '#ffffff', gradientMap: toonGradient(), emissive: '#dfefff', emissiveIntensity: 0.35 }));
    p.position.set((i - 2.5) * 0.9 * s, (r() - 0.3) * 0.6 * s, (r() - 0.5) * 0.8 * s);
    p.scale.y = 0.7; addOutline(p, 0.06 * s, '#7a93b5'); g.add(p);
  }
  g.position.set(x, y, z);
  return mergeStaticGroup(g); // static prop: one draw call per material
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
  return mergeStaticGroup(g); // static prop: one draw call per material
}

/**
 * buildPaddyToon(scene, opts) -> { update(t), obstacles:[{box, name}], rice:[positions], seedlings, plantSeedling(pos), clearSeedlings(), waters }
 *   opts.riceL = false: leave the left front plot empty (a film grows its own rice there)
 *   opts.bundles = false: no seedling bundles on the dike
 */
export function buildPaddyToon(scene, { riceL = true, bundles = true } = {}) {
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
  sun.shadow.mapSize.set(2048, 2048); // 3072 cost 2.25x the fill for no visible gain with PCF soft
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 80 });
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.035;
  sun.target.position.copy(SHADOW_CENTER);
  sun.position.copy(SHADOW_CENTER).addScaledVector(sunDir, 35);
  scene.add(sun, sun.target);
  // cool rim light from behind: separates silhouettes from the background (no shadow)
  const rim = new THREE.DirectionalLight('#bfe0ff', 0.7);
  rim.position.set(-6, 5, -10); scene.add(rim);
  const sunDirRef = sunDir;
  // surface helpers: decals drape on land/dikes or lie on the water; props sit on the lowest
  // point under their base so they never float on a bump
  const surfaceAt = (x, z) => Math.max(groundAt(x, z), PADDY.waterY);
  const seat = (x, z, rr = 0) => { let h = groundAt(x, z); for (let k = 0; k < 8 && rr > 0; k++) { const a = k * Math.PI / 4; h = Math.min(h, groundAt(x + Math.cos(a) * rr, z + Math.sin(a) * rr)); } return h; };

  // ground: ONE organic terrain mesh (land everywhere outside the paddy block; inside the
  // block it drops out of sight under the mud, the switch happens hidden inside the dikes)
  // grid density tuned for perf: ~0.18 m where the camera is close, coarser outside (was 162k tris)
  const xs = samples([[-60, -30, 3], [-30, -13, 0.6], [-13, -7, 0.32], [-7, 7, 0.18], [7, 13, 0.32], [13, 30, 0.6], [30, 60, 3]], [-12.35, -12.45, 12.35, 12.45]);
  const zs = samples([[-110, -45, 3], [-45, -32, 0.7], [-32, -13, 0.17], [-13, -10.9, 0.25], [-10.8, 0.9, 0.9], [1.0, 8, 0.18], [8, 14, 0.45], [14, 40, 2]], [-10.8, -10.9, 0.9, 1.0]);
  const terrainH = (x, z) => (Math.abs(x) < 12.35 && z > -10.8 && z < 0.9 ? -0.4 : landHeight(x, z));
  const terrainGeo = heightfieldGeometry(xs, zs, terrainH, { tile: 3 });
  { // vertex tint: dips a bit darker/greener, crests sun-bleached -> bumps read even in flat light
    const pos = terrainGeo.attributes.position, col = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const n = fbm(x * 0.7, z * 0.7, { octaves: 3, seed: 11 }), m = fbm(x * 0.18, z * 0.18, { octaves: 2, seed: 21 });
      let k = 0.94 + 0.09 * n + 0.04 * m, warm = 1 + 0.04 * m;
      const ti = terraceInfo(x, z);
      if (ti && ti.t >= 0 && ti.t < 6) { // alternate terrace greens, darker earthy risers
        const riser = 1 - smoothstep(0.1, 0.16, ti.fr);
        k *= 1 + ti.m * ((ti.k % 2 ? -0.05 : 0.04) - 0.12 * riser); warm += ti.m * 0.12 * riser;
      }
      col[i * 3] = k * warm; col[i * 3 + 1] = k; col[i * 3 + 2] = k * (0.96 - 0.03 * n);
    }
    terrainGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  }
  const terrain = new THREE.Mesh(terrainGeo, toon('#a6dc7a', { map: makeTexture('grass', { repeat: [1, 1] }), vertexColors: true }));
  terrain.receiveShadow = true; terrain.castShadow = true; scene.add(terrain);
  // mud bed under the plots (bumps stay below the water; edges end inside the dikes)
  const mudGeo = heightfieldGeometry(samples([[-REGION.x, REGION.x, 0.25]]), samples([[REGION.z0, REGION.z1, 0.25]]), (x, z) => mudHeight(x, z) - 0.04, { tile: 3.75 });
  const mud = new THREE.Mesh(mudGeo, toon('#8f7150', { map: makeTexture('mud', { repeat: [1, 1] }) }));
  mud.receiveShadow = true; scene.add(mud);

  // water plots
  const plots = [PADDY.plotR, PADDY.plotL, { x0: -12, x1: -6.8, z0: -4.6, z1: 0.49 }, { x0: 6.8, x1: 12, z0: -4.6, z1: 0.49 },
    { x0: -12, x1: -0.3, z0: -10.4, z1: -5.2 }, { x0: 0.3, x1: 12, z0: -10.4, z1: -5.2 }];
  const waters = [];
  for (const p of plots) {
    const w = createToonWater(p.x1 - p.x0, p.z1 - p.z0);
    w.position.set((p.x0 + p.x1) / 2, PADDY.waterY, (p.z0 + p.z1) / 2);
    w.userData.noShadow = true;
    const sc = shadowCatcher(p.x1 - p.x0, p.z1 - p.z0); // water shader can't receive shadows itself
    sc.position.set(w.position.x, PADDY.waterY + 0.003, w.position.z);
    scene.add(w, sc);
    waters.push({ rect: p, mesh: w, catcher: sc });
  }

  // dikes (pematang): rounded trapezoid section, wavy top, wobbly line; grass on the top
  // strip shares the same vertices as the earthen sides (one mesh, two material groups -> no
  // seam, no z-fighting). The section is exactly dikeProfile(), i.e. what groundAt() returns.
  const soilMat = toon('#b98b5e', { map: makeTexture('soil', { repeat: [1, 1] }) });
  const dikeGrassMat = toon('#93d56c', { map: makeTexture('grass', { repeat: [1, 1] }) });
  const US = [-2, -1.8, -1.6, -1.42, -1.27, -1.15, -1.06, -1, -0.66, -0.33, 0, 0.33, 0.66, 1, 1.06, 1.15, 1.27, 1.42, 1.6, 1.8, 2];
  for (const d of DIKES) {
    const n = Math.ceil((d.s1 - d.s0) / 0.12), vs = [];
    for (let k = 0; k <= n; k++) vs.push(d.s0 + (d.s1 - d.s0) * k / n);
    const latOf = (u, f) => { const a = Math.abs(u), ht = d.ht * f.ws, hb = d.hb * f.ws; return Math.sign(u) * (a <= 1 ? a * ht : ht + (a - 1) * (hb - ht)); };
    const geo = paramGridGeometry(US, vs, (u, sv) => {
      const f = dikeFrame(d, sv), lat = latOf(u, f), y = dikeProfile(d, f, lat), across = d.c + f.off + lat;
      return d.axis === 'x' ? [sv, y, across] : [across, y, sv];
    }, {
      groupOf: (u, sv) => (Math.abs(u) < 1.12 + 0.1 * noise1(sv * 2.3, d.seed + (u > 0 ? 50 : 70)) ? 1 : 0), // ragged grass edge
      uvOf: (u, sv, p) => { const f = dikeFrame(d, sv), lat = latOf(u, f); return [sv / 1.5, Math.sign(lat) * (Math.abs(lat) + (f.T - p[1])) / 1.5]; },
      flip: d.axis === 'x',
    });
    const m = new THREE.Mesh(geo, [soilMat, dikeGrassMat]);
    m.receiveShadow = true; m.castShadow = true; addOutline(m, 0.02);
    scene.add(m);
  }

  // Props that stand inside a paddy get a raised earth pad (same rounded profile as groundAt),
  // and every prop registers a footprint so plants are never scattered through it.
  const footprints = [];
  const padGrassMat = toon('#93d56c', { map: makeTexture('grass', { repeat: [1, 1] }) });
  for (const p of PADS) {
    const us = [], vs = [];
    for (let k = 0; k <= 26; k++) { us.push(p.x + (k / 26 * 2 - 1) * p.a * PAD_EDGE); vs.push(p.z + (k / 26 * 2 - 1) * p.b * PAD_EDGE); }
    const geo = paramGridGeometry(us, vs, (x, z) => [x, Math.max(DIKE_BOTTOM - 0.03, padHeight(p, x, z)), z], {
      groupOf: (x, z) => (padR(p, x, z) < PAD_FLAT + 0.12 ? 1 : 0),
      uvOf: (x, z) => [x / 1.5, -z / 1.5],
    });
    const m = new THREE.Mesh(geo, [soilMat, padGrassMat]);
    m.receiveShadow = true; m.castShadow = true; addOutline(m, 0.02);
    scene.add(m);
  }
  // footprint radius covers the pad wherever it is above the water (rice never pokes through)
  const padFoot = (x, z) => { const p = PADS.find((q) => q.x === x && q.z === z); return p ? 0.93 * 0.841 * Math.hypot(p.a, p.b) : 0; };
  footprints.push({ x: SCENERY.hut[0], z: SCENERY.hut[1], r: Math.max(1.35, padFoot(...SCENERY.hut)) });
  for (const [x, z, sc] of SCENERY.trees) footprints.push({ x, z, r: Math.max(0.8 * sc, padFoot(x, z)) });
  for (const [x, z] of SCENERY.palms) footprints.push({ x, z, r: Math.max(0.6, padFoot(x, z)) });
  for (const [x, z] of SCENERY.egrets) footprints.push({ x, z, r: 0.3 }); // egrets wade: water, but no rice through the body
  const blocked = (x, z) => footprints.some((f) => Math.hypot(x - f.x, z - f.z) < f.r);

  // rice: mature legowo plot on the left, far plots; the right plot is where Darmo plants
  const rice = [];
  const keepClear = (x, z) => Math.abs(x) < 0.45 || z > 0.35 || blocked(x, z);
  if (riceL) rice.push(...scatterRice(scene, PADDY.plotL, { height: 0.62, legowo: true, seed: 11, avoid: keepClear }).positions);
  rice.push(...scatterRice(scene, { x0: -12, x1: -0.3, z0: -10.4, z1: -5.2 }, { spacing: 0.32, height: 0.7, seed: 12, avoid: blocked }).positions);
  rice.push(...scatterRice(scene, { x0: 0.3, x1: 12, z0: -10.4, z1: -5.2 }, { spacing: 0.32, height: 0.66, seed: 13, avoid: blocked }).positions);
  rice.push(...scatterRice(scene, { x0: -12, x1: -6.8, z0: -4.6, z1: 0.49 }, { spacing: 0.3, height: 0.6, seed: 14, avoid: blocked }).positions);

  // planted seedlings (grow in when planted)
  const seedGeo = riceClumpGeometry({ height: 0.3, blades: 7, seed: 21, base: '#3f9e48', tip: '#c5ec7a', width: 0.018, segments: 5, droop: 0.55, dry: 0.08 });
  const seedlings = new THREE.InstancedMesh(seedGeo, riceMaterial(), 256);
  seedlings.count = 0; seedlings.castShadow = true; scene.add(seedlings);
  seedlings.frustumCulled = false; // bounds were computed while count was 0 -> would be culled forever
  const seedBorn = [];

  // grass tufts + flowers on the bank (keep the walking line clear)
  const tuftGeo = riceClumpGeometry({ height: 0.18, blades: 8, seed: 5, base: '#4f9e3c', tip: '#a8de6a', width: 0.02, segments: 4, droop: 0.35, spread: 1.3, dry: 0.1 });
  const tufts = new THREE.InstancedMesh(tuftGeo, riceMaterial(), 260);
  const r = rand(77), M = new THREE.Matrix4();
  for (let i = 0; i < 260; i++) {
    const x = (r() - 0.5) * 22, z = PADDY.dikeZ + 0.45 + r() * 7;
    M.compose(new THREE.Vector3(x, groundAt(x, z) - 0.01, z), new THREE.Quaternion(), new THREE.Vector3(1, 0.7 + r(), 1));
    tufts.setMatrixAt(i, M);
  }
  tufts.receiveShadow = true; scene.add(tufts);
  const flowerColors = ['#ffd84d', '#ff8fb1', '#ffffff'];
  for (let i = 0; i < 40; i++) {
    const f = new THREE.Mesh(new THREE.IcosahedronGeometry(0.035, 0), toon(flowerColors[i % 3]));
    const fx = (r() - 0.5) * 20, fz = PADDY.dikeZ + 0.6 + r() * 6;
    f.position.set(fx, groundAt(fx, fz) + 0.06, fz); scene.add(f);
  }

  // seedling bundles waiting on the dike
  const obstacles = [];
  for (let i = 0; i < (bundles ? 3 : 0); i++) {
    const b = new THREE.Group();
    const roots = inked(new THREE.CylinderGeometry(0.06, 0.07, 0.07, 8), '#c9a97a', { outline: 0.01 }); roots.position.y = 0.035; b.add(roots);
    const blades = new THREE.Mesh(riceClumpGeometry({ height: 0.28, blades: 12, seed: 40 + i, base: '#3f9e48', tip: '#c5ec7a', segments: 5, droop: 0.45, spread: 0.6, dry: 0.05 }), riceMaterial()); blades.position.y = 0.05; b.add(blades);
    const bx = 4.3 + i * 0.28, bz = PADDY.dikeZ + 0.12 - i * 0.05;
    b.position.set(bx, seat(bx, bz, 0.07), bz);
    const cs = contactShadow(0.13); cs.position.y = 0.004; b.add(cs);
    scene.add(b); drapeDecal(cs, surfaceAt, 0.006);
    obstacles.push({ name: 'ikatan bibit', box: new THREE.Box3().setFromCenterAndSize(b.position.clone().add(new THREE.Vector3(0, 0.15, 0)), new THREE.Vector3(0.18, 0.3, 0.18)) });
  }

  // scenery
  const hut = gubuk(...SCENERY.hut);
  // hanging lantern (emissive HDR colour -> glow keeps its colour) + warm point light
  const lanternGlass = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.25, 0.15, 0.05) });
  const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 10), lanternGlass);
  lantern.position.set(0.55, 1.05, 0.45); lantern.userData.noShadow = true; lantern.userData.dynamic = true; hut.add(lantern);
  const lanternCap = inked(new THREE.CylinderGeometry(0.05, 0.08, 0.05, 8), '#3b2a1a', { outline: 0.01 }); lanternCap.position.set(0.55, 1.15, 0.45); hut.add(lanternCap);
  const lanternLight = new THREE.PointLight('#ffad4d', 0, 9, 1.6);
  lanternLight.position.set(0.55, 1.0, 0.6); hut.add(lanternLight);
  // fireflies (dusk/night)
  const ffN = 60, ffPos = new Float32Array(ffN * 3), ffSeed = [];
  for (let i = 0; i < ffN; i++) { const rr = rand(900 + i); ffSeed.push([(rr() - 0.5) * 16, 0.3 + rr() * 1.4, -6 + rr() * 9, rr() * 6.28]); }
  const ffGeo = new THREE.BufferGeometry(); ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
  const ffMat = new THREE.PointsMaterial({ color: new THREE.Color(2.2, 2.0, 0.6), size: 0.09, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const fireflies = new THREE.Points(ffGeo, ffMat); fireflies.userData.noShadow = true; fireflies.frustumCulled = false; scene.add(fireflies);
  // seat every prop on the real surface (lowest point under its base: never floats)
  const place = (o, x, z, rr) => { o.position.y = seat(x, z, rr); scene.add(o); if (o.userData.cs) drapeDecal(o.userData.cs, surfaceAt); return o; };
  place(hut, ...SCENERY.hut, 0.9);
  for (const [x, z, s, sd] of SCENERY.trees) place(tree(x, z, s, sd), x, z, 0.14 * s);
  for (const [x, z, h, sd] of SCENERY.palms) place(palm(x, z, h, sd), x, z, 0.09);
  // (the rice terraces are carved into the terrain itself: see terraceInfo / landHeight)
  const hill = new THREE.Mesh(new THREE.SphereGeometry(30, 24, 12), toon('#82c066', { map: makeTexture('grass', { repeat: [10, 5] }) }));
  hill.position.set(-14, -18, -48); hill.scale.set(1.4, 1, 0.6); scene.add(hill);
  const volcano = new THREE.Mesh(new THREE.ConeGeometry(26, 22, 32, 1, true), toon('#7d9cc4'));
  volcano.position.set(18, 9, -85); scene.add(volcano);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(6.5, 5.5, 32, 1, true), toon('#e9f2ff'));
  cap.position.set(18, 17.4, -85); scene.add(cap);
  const clouds = [cloud(-12, 11, -40, 1.6, 1), cloud(6, 13, -50, 2, 2), cloud(20, 9, -35, 1.4, 3), cloud(-25, 14, -60, 2.2, 4)];
  clouds.forEach((c) => { c.userData.x0 = c.position.x; scene.add(c); });
  const birds = SCENERY.egrets.map(([x, z, yaw]) => egret(x, z, yaw));
  birds.forEach((b) => { b.userData.yaw0 = b.rotation.y; scene.add(b); });
  obstacles.push({ name: 'gubuk', box: new THREE.Box3().setFromObject(hut) });
  for (const b of birds) obstacles.push({ name: 'kuntul', box: new THREE.Box3().setFromObject(b) });

  // rule: everything solid casts + receives shadows
  enableShadows(scene);
  clouds.forEach((c) => c.traverse((o) => { o.castShadow = false; }));
  const tmpM = new THREE.Matrix4(), q = new THREE.Quaternion();
  return {
    sun, hemi, rim, sunDir: sunDirRef, lantern: { mesh: lantern, glass: lanternGlass, light: lanternLight }, fireflies: ffMat,
    obstacles, rice, waters,
    seedlingPositions: () => seedBorn.map((s) => s.pos),
    plantSeedling(pos, t) {
      if (seedlings.count >= 256) return;
      seedBorn.push({ pos: pos.clone(), t, yaw: ((Math.sin(pos.x * 127.1 + pos.z * 311.7) * 43758.5453) % 1 + 1) * 3.14 }); // deterministic yaw (film seek)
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
      // pure functions of t (film seek must give the same sky): drift and wrap
      clouds.forEach((c, i) => { c.position.x = ((c.userData.x0 + 40 + t * 0.24 * (1 + i * 0.3)) % 80 + 80) % 80 - 40; });
      birds.forEach((b, i) => { b.rotation.y = b.userData.yaw0 + Math.sin(t * 0.25 + i) * 0.3; });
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
