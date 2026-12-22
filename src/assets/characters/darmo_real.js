// "Pak Darmo" — DETAILED / REALISTIC 3D model (for the 'realistic' render style).
// Sculpted procedural geometry instead of plain primitives: realistic head proportions, a
// sculpted skull and face (eye sockets, brow ridge, cheekbones, jaw, chin), eyeballs with
// iris/pupil and blinking eyelids, nose with nostril wings, lips, moustache, ears, short hair,
// skin colour variation (cheeks, stubble, forehead lines), a shirt with collar, placket,
// buttons, pocket and cloth folds, rolled sleeves, hands with fingers, calves, feet with toes
// and mud, a folded sarung with a waist roll, a draped towel and a woven caping.
//
// SAME RIG CONTRACT as darmo_3d.js / darmo_paper.js (joint names, positions, markers, aliases,
// state, redraw()), so every pose, IK, foot-lock, Mixamo retarget, spring and blur works as-is.
// No ink outlines: this model is meant for render_style 'realistic' (toon look → darmo_3d).
import * as THREE from 'three';
import { toon } from '../../three/toon_kit.js';
import { mergeRigMeshes } from '../../three/optimize.js';
import { makeTexture } from '../../three/texture_lib.js';
import { DARMO_PALETTE as C } from './darmo_paper.js';

const SKIN = '#c4855a', // natural sun-tanned skin (the toon palette's orange looked plastic under PBR)
  LIP = '#a4614c', HAIR = '#3a3330', STACHE = '#5a514b';
const ROUGH = { skin: 0.55, cloth: 0.92, hat: 0.78, eye: 0.12, hair: 0.85, lip: 0.45, mud: 1 };

/* ---------------------------------------------------------------- helpers */
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const gauss = (dx, dy, dz, w) => Math.exp(-(dx * dx + dy * dy + dz * dz) / (w * w));

/** average normals of vertices that share a position (hides UV seams of lathe/sphere) */
function smoothSeams(geo) {
  geo.computeVertexNormals();
  const p = geo.attributes.position, n = geo.attributes.normal, map = new Map();
  for (let i = 0; i < p.count; i++) {
    const k = `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`;
    (map.get(k) || map.set(k, []).get(k)).push(i);
  }
  const v = new THREE.Vector3();
  for (const ids of map.values()) {
    if (ids.length < 2) continue;
    v.set(0, 0, 0);
    for (const i of ids) v.x += n.getX(i), v.y += n.getY(i), v.z += n.getZ(i);
    v.normalize();
    for (const i of ids) n.setXYZ(i, v.x, v.y, v.z);
  }
  return geo;
}
function sculpt(geo, fn) {
  const p = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); fn(v, i); p.setXYZ(i, v.x, v.y, v.z); }
  return smoothSeams(geo);
}
/** lathe around y from [radius, y] pairs, optional per-vertex deform(v, phi, y) */
function lathe(profile, seg = 24, deform) {
  const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), seg);
  return sculpt(g, (v) => { if (deform) deform(v, Math.atan2(v.x, v.z), v.y); });
}
/** cloth folds: radial ripples, stronger where `amt` says */
function folds(v, phi, y, amt, seed = 0) {
  const k = 1 + amt * (Math.sin(phi * 7 + y * 13 + seed) * 0.6 + Math.sin(phi * 13 - y * 21 + seed * 2) * 0.4);
  v.x *= k; v.z *= k;
}
function vcolor(geo, fn) {
  const p = geo.attributes.position, col = new Float32Array(p.count * 3), v = new THREE.Vector3(), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); c.setRGB(1, 1, 1); fn(v, c, i); col.set([c.r, c.g, c.b], i * 3); }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}

const TEXK = { [C.shirt]: ['fabric', [4, 4]], [C.shirtShade]: ['fabric', [2, 2]], [C.pants]: ['fabric', [3, 4]], [C.pantsShade]: ['fabric', [2, 1]],
  [C.sarung]: ['plaid', [4, 1.6]], [C.sarungDark]: ['fabric', [4, 1]], [C.hat]: ['thatch', [8, 2]], [C.towel]: ['fabric', [1, 3]] };

function part(geo, color, { pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1], rough = ROUGH.cloth, vertexColors = false, side, photo, shadow = true } = {}) {
  const t = TEXK[color];
  const extra = { sheen: 0.3, bounce: 0.8 };
  if (t) extra.map = makeTexture(t[0], { repeat: t[1] });
  if (vertexColors) extra.vertexColors = true;
  if (side !== undefined) extra.side = side;
  const m = new THREE.Mesh(geo, toon(color, extra));
  m.material.userData.roughness = rough;
  if (photo) m.material.userData.photo = photo;
  m.position.set(...pos); m.rotation.set(...rot); m.scale.set(...scale);
  m.castShadow = shadow; m.receiveShadow = true;
  return m;
}

/* ---------------------------------------------------------------- head */
// unit-sphere direction d (x = forward/face, y = up, z = side) -> sculpted head-space point
const HR = { x: 0.098, y: 0.113, z: 0.08 };
const HC = new THREE.Vector3(-0.004, 0.152, 0); // skull centre in the head joint
function headShape(d, out = new THREE.Vector3()) {
  const { x, y, z } = d, az = Math.abs(z);
  let r = 1;
  r -= 0.075 * gauss(x - 0.82, y - 0.12, az - 0.36, 0.2);   // eye sockets
  r += 0.035 * gauss(x - 0.9, y - 0.3, z, 0.34);            // brow ridge
  r += 0.05 * gauss(x - 0.62, y + 0.05, az - 0.62, 0.25);   // cheekbones
  r -= 0.03 * gauss(x - 0.35, y - 0.3, az - 0.85, 0.25);    // temples
  r += 0.03 * gauss(x - 0.85, y + 0.42, z, 0.3);            // muzzle (mouth area)
  r -= 0.025 * gauss(x - 0.6, y + 0.4, az - 0.6, 0.2);      // cheek hollows
  r += 0.06 * gauss(x - 0.7, y + 0.78, z, 0.3);             // chin
  let X = x, Y = y, Z = z;
  const low = smooth(0, -1, y);
  Z *= 1 - 0.3 * low;                                       // jaw narrows to the chin
  if (X < 0) X *= y < 0 ? 1 - 0.5 * low : 1.06;              // big back of skull, pulled in at the nape
  if (X > 0.75) X = 0.75 + (X - 0.75) * 0.55;                // flat face
  return out.set(X * HR.x * r, Y * HR.y * r, Z * HR.z * r).add(HC);
}
const _d = new THREE.Vector3();
const headPoint = (x, y, z) => headShape(_d.set(x, y, z).normalize(), new THREE.Vector3());

function headGeometry() {
  const g = new THREE.SphereGeometry(1, 72, 54);
  const dirs = [];
  sculpt(g, (v) => { dirs.push(v.clone()); headShape(v, v); });
  // skin colour variation (multiplies the skin colour)
  return vcolor(g, (v, c, i) => {
    const { x, y, z } = dirs[i], az = Math.abs(z);
    const cheek = gauss(x - 0.6, y + 0.12, az - 0.58, 0.28), nose = gauss(x - 1, y + 0.1, z, 0.25);
    const stub = smooth(-0.25, -0.5, y) * smooth(0.0, 0.4, x) * (1 - 0.6 * gauss(x - 0.9, y + 0.42, z, 0.12));
    const under = gauss(x - 0.82, y - 0.02, az - 0.36, 0.12), lines = smooth(0.4, 0.55, y) * smooth(0.65, 0.9, x) * (0.5 + 0.5 * Math.sin(y * 70));
    c.setRGB(1, 1, 1)
      .lerp(new THREE.Color(1.04, 0.86, 0.82), Math.min(1, cheek * 0.55 + nose * 0.45))
      .lerp(new THREE.Color(0.78, 0.78, 0.8), stub * 0.45)
      .lerp(new THREE.Color(0.85, 0.78, 0.82), under * 0.4)
      .multiplyScalar(1 - lines * 0.07);
  });
}
function hairGeometry() {
  const g = new THREE.SphereGeometry(1, 56, 42);
  const p = g.attributes.position, keep = new Uint8Array(p.count), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const ear = Math.abs(v.z) > 0.66 && v.y > -0.3 && v.y < 0.18 && v.x > -0.4;
    keep[i] = !ear && (v.y > 0.38 + 0.12 * Math.max(0, v.x) || (v.x < 0.12 && v.y > -0.42)) ? 1 : 0;
    const s = headShape(v.clone(), new THREE.Vector3()).sub(HC).multiplyScalar(1.045).add(HC);
    p.setXYZ(i, s.x, s.y, s.z);
  }
  const idx = g.index.array, out = [];
  for (let t = 0; t < idx.length; t += 3) if (keep[idx[t]] && keep[idx[t + 1]] && keep[idx[t + 2]]) out.push(idx[t], idx[t + 1], idx[t + 2]);
  g.setIndex(out);
  smoothSeams(g);
  return vcolor(g, (v, c) => { const n = Math.sin(v.x * 900) * Math.sin(v.y * 1100) * Math.sin(v.z * 1300); c.setScalar(0.9 + 0.25 * n); });
}
function noseGeometry() {
  const g = new THREE.SphereGeometry(1, 24, 18);
  return sculpt(g, (v) => {
    const low = smooth(0.6, -0.8, v.y);
    const tip = gauss(v.x - 1, v.y + 0.55, v.z, 0.6);
    v.set(v.x * (0.011 + 0.012 * low) + 0.006 * tip, v.y * 0.026, v.z * (0.0075 + 0.008 * low));
  });
}

/* ---------------------------------------------------------------- body pieces */
function torsoGeometry() {
  const prof = [[0.126, -0.04], [0.13, 0.05], [0.128, 0.15], [0.132, 0.25], [0.136, 0.33], [0.131, 0.39], [0.118, 0.43], [0.098, 0.46], [0.076, 0.485], [0.056, 0.5]];
  return lathe(prof, 40, (v, phi, y) => {
    const wf = 1.22 + 0.36 * smooth(0.1, 0.38, y) - 0.3 * smooth(0.4, 0.5, y); // shoulders wider than the waist, sloping to the neck
    v.z *= wf;
    if (v.x > 0) v.x *= 1 + 0.06 * gauss(0, y - 0.32, 0, 0.08);                // chest
    else v.x *= 1 + 0.05 * gauss(0, y - 0.36, 0, 0.08) * smooth(0, 0.5, Math.abs(v.z) / 0.2); // shoulder blades
    folds(v, phi, y, 0.012 + 0.02 * smooth(0.15, -0.04, y), 1.3);
  });
}
/** x of the shirt's front surface at height y and side offset z (for placing details) */
function torsoFrontX(y, z = 0) {
  const prof = [[0.126, -0.04], [0.13, 0.05], [0.128, 0.15], [0.132, 0.25], [0.136, 0.33], [0.128, 0.4], [0.104, 0.45]];
  let r = prof[0][0];
  for (let i = 1; i < prof.length; i++) if (y <= prof[i][1]) { const [r0, y0] = prof[i - 1], [r1, y1] = prof[i]; r = r0 + (r1 - r0) * (y - y0) / (y1 - y0); break; }
  const wf = 1.22 + 0.36 * smooth(0.1, 0.4, y);
  const rx = r * (1 + 0.06 * gauss(0, y - 0.32, 0, 0.08));
  return rx * Math.sqrt(Math.max(0, 1 - (z / (r * wf)) ** 2));
}
function sarungGeometry() {
  const prof = [[0.148, 0.2], [0.152, 0.14], [0.168, 0.04], [0.188, -0.06], [0.205, -0.14], [0.207, -0.15]];
  return lathe(prof, 48, (v, phi, y) => {
    v.z *= 1.15;
    const k = smooth(0.15, -0.15, y);
    folds(v, phi, y, 0.008 + 0.05 * k, 0.7);
    v.y += k * 0.012 * Math.sin(phi * 3 + 1);                                    // uneven hem
  });
}
function footGeometry() {
  const g = new THREE.SphereGeometry(1, 32, 20);
  const geo = sculpt(g, (v) => {
    const u = (v.x + 1) / 2, X = -0.065 + u * 0.225;
    const top = 0.012 - 0.06 * smooth(-0.01, 0.13, X), bot = -0.072;
    const mid = (top + bot) / 2, half = (top - bot) / 2;
    const W = 0.028 + 0.02 * smooth(-0.05, 0.1, X);
    v.set(X, Math.max(bot, mid + v.y * half), v.z * W);
  });
  return vcolor(geo, (v, c) => {
    const mud = smooth(-0.045, -0.068, v.y) + 0.5 * smooth(0.02, -0.04, v.y) * (0.5 + 0.5 * Math.sin(v.x * 160 + v.z * 90));
    c.setRGB(1, 1, 1).lerp(new THREE.Color(0.55, 0.58, 0.6), Math.min(1, mud));
  });
}

function bundleMesh(small = false) {
  const g = new THREE.Group();
  const n = small ? 4 : 9;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, r = small ? 0.006 : 0.014, h = (small ? 0.14 : 0.24) * (0.85 + 0.3 * ((i * 7) % 5) / 5);
    const blade = part(new THREE.CylinderGeometry(0.0015, 0.005, h, 5), i % 2 ? C.leafLight : C.leaf, { rough: 0.7 });
    blade.position.set(Math.cos(a) * r, h / 2, Math.sin(a) * r);
    blade.rotation.set(Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3);
    g.add(blade);
  }
  g.add(part(new THREE.SphereGeometry(small ? 0.018 : 0.034, 12, 10), C.mud, { pos: [0, -0.01, 0], scale: [1, 0.75, 1], rough: 1 }));
  return g;
}

/* ---------------------------------------------------------------- rig */
export function createDarmoRealRig({ state = { blink: 1, talk: 0, brow: 0 } } = {}) {
  const root = new THREE.Group();
  const joints = {}, meshes = {}, markers = {};
  const J = (name, parent, at, z = 0) => {
    const j = new THREE.Group(); j.name = name;
    j.position.set(at[0], at[1], z); j.userData.rest = j.position.clone();
    (parent ? joints[parent] : root).add(j); joints[name] = j; return j;
  };
  const add = (name, mesh) => { joints[name].add(mesh); meshes[name + '_' + Object.keys(meshes).length] = mesh; return mesh; };
  const marker = (jn, m, p) => { const o = new THREE.Object3D(); o.position.set(p[0], p[1], p[2] || 0); joints[jn].add(o); markers[`${jn}.${m}`] = o; };
  const skinPart = (geo, o = {}) => part(geo, SKIN, { rough: ROUGH.skin, ...o });

  // ---- hips: folded sarung + waist roll and knot
  J('hips', null, [0, 0.87]);
  add('hips', part(sarungGeometry(), C.sarung, { photo: 'none', side: THREE.DoubleSide }));
  add('hips', part(new THREE.TorusGeometry(0.152, 0.02, 10, 40), C.sarungDark, { pos: [0, 0.19, 0], rot: [Math.PI / 2, 0, 0], scale: [1, 1.15, 1] }));
  add('hips', part(new THREE.SphereGeometry(0.03, 14, 10), C.sarungDark, { pos: [0.15, 0.175, 0.03], scale: [0.8, 1, 1.2] }));
  add('hips', part(lathe([[0.012, 0.0], [0.03, -0.06], [0.026, -0.11]], 12, (v, phi, y) => folds(v, phi, y, 0.15)), C.sarung, { pos: [0.16, 0.17, 0.03], rot: [0, 0, 0.12], photo: 'none' })); // knot tail

  // ---- torso: shirt with collar, placket, buttons, pocket
  J('torso', 'hips', [0, 0.12]);
  add('torso', part(torsoGeometry(), C.shirt));
  for (const s of [-1, 1]) add('torso', part(new THREE.SphereGeometry(0.056, 18, 14), C.shirt, { pos: [-0.005, 0.425, s * 0.172], scale: [1, 0.8, 0.9] })); // shoulders (deltoid caps)
  const collar = new THREE.TorusGeometry(0.062, 0.011, 8, 32, Math.PI * 2 * 0.8);
  collar.rotateZ(Math.PI * 0.2 + Math.PI); collar.rotateX(Math.PI / 2);
  add('torso', part(collar, C.shirt, { pos: [-0.005, 0.475, 0], scale: [1, 1, 1.25] }));
  for (const s of [-1, 1]) { // collar flaps lying on the chest
    const flap = new THREE.BoxGeometry(0.004, 0.05, 0.034);
    flap.translate(0, -0.025, 0);
    add('torso', part(flap, C.shirt, { pos: [torsoFrontX(0.46, s * 0.03) + 0.003, 0.475, s * 0.03], rot: [s * 0.55, 0, 0.35] }));
  }
  add('torso', skinPart(new THREE.SphereGeometry(1, 16, 12), { pos: [torsoFrontX(0.44) - 0.012, 0.44, 0], scale: [0.016, 0.035, 0.028] })); // open neckline
  const placketH = 0.36;
  const placket = new THREE.BoxGeometry(0.004, placketH, 0.022, 1, 12, 1);
  sculpt(placket, (v) => { v.x += torsoFrontX(v.y + 0.25) - torsoFrontX(0.25); });
  add('torso', part(placket, C.shirt, { pos: [torsoFrontX(0.25) + 0.001, 0.25, 0] }));
  for (let i = 0; i < 4; i++) {
    const y = 0.1 + i * 0.085;
    add('torso', part(new THREE.CylinderGeometry(0.0055, 0.0055, 0.003, 12), '#efe9dc', { pos: [torsoFrontX(y) + 0.004, y, 0], rot: [0, 0, Math.PI / 2], rough: 0.4 }));
  }
  const px = torsoFrontX(0.3, 0.07);
  add('torso', part(new THREE.BoxGeometry(0.004, 0.07, 0.06), C.shirt, { pos: [px + 0.002, 0.3, 0.07], rot: [0.0, 0.35, 0] }));         // pocket
  add('torso', part(new THREE.BoxGeometry(0.005, 0.018, 0.064), C.shirtShade, { pos: [px + 0.005, 0.338, 0.07], rot: [0.0, 0.35, 0] })); // pocket flap

  // ---- head: neck, sculpted skull, face, hair
  J('head', 'torso', [0.02, 0.49]);
  add('head', skinPart(lathe([[0.08, -0.03], [0.06, 0.01], [0.053, 0.05], [0.052, 0.1]], 20), { pos: [-0.008, 0, 0] }));
  const skull = add('head', part(headGeometry(), SKIN, { rough: ROUGH.skin, vertexColors: true }));
  add('head', part(hairGeometry(), HAIR, { rough: ROUGH.hair, vertexColors: true }));
  // nose
  const nb = headPoint(1, -0.02, 0);
  add('head', skinPart(noseGeometry(), { pos: [nb.x - 0.005, nb.y - 0.004, 0] }));
  for (const s of [-1, 1]) {
    add('head', skinPart(new THREE.SphereGeometry(0.0085, 12, 10), { pos: [nb.x + 0.002, nb.y - 0.022, s * 0.011], scale: [1, 0.8, 1] })); // nostril wings
    add('head', part(new THREE.SphereGeometry(0.0035, 8, 6), '#3a2118', { pos: [nb.x + 0.006, nb.y - 0.029, s * 0.0055], rough: 1 }));    // nostrils
  }
  // mouth: lips, inner mouth (talk), moustache
  const mp = headPoint(0.92, -0.5, 0);
  const lipU = part(new THREE.CapsuleGeometry(0.0052, 0.03, 4, 10), LIP, { pos: [mp.x + 0.001, mp.y + 0.004, 0], rot: [Math.PI / 2, 0, 0], scale: [1, 1, 0.75], rough: ROUGH.lip });
  const lipL = part(new THREE.CapsuleGeometry(0.0062, 0.024, 4, 10), LIP, { pos: [mp.x, mp.y - 0.006, 0], rot: [Math.PI / 2, 0, 0], scale: [1, 1, 0.8], rough: ROUGH.lip });
  const mouthIn = part(new THREE.SphereGeometry(1, 12, 8), '#3b1612', { pos: [mp.x - 0.003, mp.y - 0.001, 0], scale: [0.006, 0.002, 0.016], rough: 1 });
  joints.head.add(lipU, lipL, mouthIn);
  lipL.userData.dynamic = mouthIn.userData.dynamic = true; // animated in redraw(): not merged
  const stache = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.004, -0.01, -0.026), new THREE.Vector3(0.002, 0.0, -0.012), new THREE.Vector3(0.004, 0.003, 0),
    new THREE.Vector3(0.002, 0.0, 0.012), new THREE.Vector3(-0.004, -0.01, 0.026)]), 20, 0.0042, 8);
  add('head', part(stache, STACHE, { pos: [mp.x + 0.003, mp.y + 0.014, 0], scale: [1, 0.8, 1], rough: ROUGH.hair }));
  // ears
  for (const s of [-1, 1]) {
    const ep = headPoint(-0.08, 0.02, s);
    add('head', skinPart(new THREE.TorusGeometry(0.019, 0.0065, 10, 20), { pos: [ep.x, ep.y, ep.z + s * 0.004], rot: [0, 0, -0.2], scale: [0.62, 1.2, 0.55] }));
    add('head', skinPart(new THREE.SphereGeometry(1, 12, 10), { pos: [ep.x - 0.002, ep.y - 0.002, ep.z + s * 0.001], rot: [0, 0, -0.2], scale: [0.011, 0.02, 0.005] }));
  }
  // eyes: eyeball, iris, pupil, blinking upper lid, lower lid, brows
  const eyes = [], lids = [], brows = new THREE.Group();
  brows.userData.dynamic = true;
  joints.head.add(brows);
  for (const s of [-1, 1]) {
    const c = headPoint(0.82, 0.12, s * 0.38); c.x -= 0.009;
    const eye = new THREE.Group(); eye.position.copy(c); eye.userData.dynamic = true; joints.head.add(eye);
    eye.add(part(new THREE.SphereGeometry(0.0125, 20, 16), '#f1ebe1', { rough: ROUGH.eye }));
    eye.add(part(new THREE.SphereGeometry(0.0062, 16, 12), '#4b2d1b', { pos: [0.0105, 0, 0], scale: [0.4, 1, 1], rough: ROUGH.eye }));
    eye.add(part(new THREE.SphereGeometry(0.003, 10, 8), '#0d0a08', { pos: [0.0125, 0, 0], scale: [0.4, 1, 1], rough: ROUGH.eye }));
    const lid = skinPart(new THREE.SphereGeometry(0.0138, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), { side: THREE.DoubleSide });
    eye.add(lid); lids.push(lid);
    eye.add(skinPart(new THREE.SphereGeometry(0.0134, 20, 8, 0, Math.PI * 2, Math.PI * 0.72, Math.PI * 0.28), { side: THREE.DoubleSide, rot: [0, 0, 0.25] }));
    eyes.push(eye);
    const brow = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.012, 0.016, -s * 0.011), new THREE.Vector3(0.011, 0.021, s * 0.004), new THREE.Vector3(0.005, 0.018, s * 0.017)]), 12, 0.0028, 6);
    const bm = part(brow, STACHE, { rough: ROUGH.hair }); bm.position.copy(c); brows.add(bm);
  }
  // ---- caping (woven bamboo hat): cone, rim binding, ribs, apex knob, headband, chin strap
  J('hat', 'head', [0, 0.2]);
  const coneG = new THREE.ConeGeometry(0.3, 0.17, 64, 6, true);
  sculpt(coneG, (v) => { const a = Math.atan2(v.z, v.x); const k = 1 + 0.008 * Math.sin(a * 5) * smooth(0, -0.085, v.y); v.x *= k; v.z *= k; });
  add('hat', part(coneG, C.hat, { pos: [0, 0.085, 0], side: THREE.DoubleSide, rough: ROUGH.hat, photo: 'bamboo' }));
  add('hat', part(new THREE.TorusGeometry(0.3, 0.0065, 8, 64), C.hatLine, { pos: [0, 0.0, 0], rot: [Math.PI / 2, 0, 0], rough: ROUGH.hat }));
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2, L = Math.hypot(0.3, 0.17);
    const rib = part(new THREE.CylinderGeometry(0.0022, 0.0022, L, 4), C.hatLine, { rough: ROUGH.hat });
    rib.position.set(Math.cos(a) * 0.151, 0.086, Math.sin(a) * 0.151);
    rib.lookAt(new THREE.Vector3(0, 0.17, 0)); rib.rotateX(Math.PI / 2);
    rib.position.addScaledVector(new THREE.Vector3(Math.cos(a), 0.3 / 0.17 * 0.0, Math.sin(a)), 0.0016);
    add('hat', rib);
  }
  add('hat', part(new THREE.ConeGeometry(0.018, 0.035, 16), C.hatLine, { pos: [0, 0.18, 0], rough: ROUGH.hat }));
  add('hat', part(new THREE.TorusGeometry(0.085, 0.006, 8, 32), C.hatShade, { pos: [-0.004, 0.03, 0], rot: [Math.PI / 2, 0, 0], scale: [1.15, 1, 1], rough: ROUGH.hat }));
  for (const s of [-1, 1]) {
    const strap = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.004, 0.03, s * 0.08), new THREE.Vector3(0.0, -0.08, s * 0.078), new THREE.Vector3(0.04, -0.17, s * 0.045), new THREE.Vector3(0.055, -0.19, 0)]), 16, 0.0018, 5);
    add('hat', part(strap, C.hatLine, { rough: ROUGH.hat }));
  }
  // ---- towel: round the neck, one end hanging on the chest (spring joint)
  const towelRing = new THREE.TorusGeometry(0.075, 0.016, 10, 36);
  towelRing.rotateX(Math.PI / 2);
  sculpt(towelRing, (v) => { v.y += 0.012 * Math.cos(Math.atan2(v.z, v.x)) - 0.004 * Math.sin(Math.atan2(v.z, v.x) * 6); });
  add('torso', part(towelRing, C.towel, { pos: [-0.005, 0.48, 0], scale: [1.05, 0.8, 1.3], photo: 'fabric' }));
  J('towel', 'torso', [0.075, 0.48], 0.05);
  const tw = new THREE.BoxGeometry(0.01, 0.3, 0.075, 1, 16, 4);
  tw.translate(0, -0.15, 0);
  sculpt(tw, (v) => { v.x += 0.045 + 0.012 * smooth(0, -0.08, v.y) + 0.004 * Math.sin(v.y * 40 + v.z * 30); v.z += 0.006 * Math.sin(v.y * 18); });
  add('towel', part(tw, C.towel, { photo: 'fabric' }));
  add('towel', part(new THREE.BoxGeometry(0.012, 0.016, 0.077), C.towelStripe, { pos: [0.047 + 0.012, -0.24, 0.0] }));
  for (let i = 0; i < 9; i++) add('towel', part(new THREE.CylinderGeometry(0.0012, 0.0012, 0.022, 3), C.towel, { pos: [0.058, -0.31, -0.034 + i * 0.0085], rot: [0, 0, 0.05 * Math.sin(i)] }));

  // ---- limbs: N = near (+z), F = far
  for (const [s, side] of [[1, 'N'], [-1, 'F']]) {
    // upper arm: sleeve with folds + rolled cuff at the elbow
    J('arm' + side, 'torso', [0, 0.45], s * 0.19);
    add('arm' + side, part(lathe([[0.001, 0.058], [0.03, 0.05], [0.05, 0.03], [0.06, 0.0], [0.062, -0.03], [0.058, -0.12], [0.054, -0.22], [0.056, -0.27]], 22,
      (v, phi, y) => folds(v, phi, y, 0.02 + 0.05 * smooth(-0.15, -0.27, y), s)), C.shirt));
    add('arm' + side, part(new THREE.TorusGeometry(0.054, 0.009, 8, 24), C.shirt, { pos: [0, -0.268, 0], rot: [Math.PI / 2, 0, 0] }));
    // forearm (muscle bulge near the elbow) + elbow
    J('fore' + side, 'arm' + side, [0, -0.28]);
    add('fore' + side, skinPart(new THREE.SphereGeometry(0.041, 16, 12)));
    add('fore' + side, skinPart(lathe([[0.041, 0.0], [0.044, -0.05], [0.04, -0.12], [0.032, -0.2], [0.027, -0.245]], 20,
      (v, phi, y) => { if (v.x > 0) v.x *= 1 + 0.12 * gauss(0, y + 0.05, 0, 0.05); })));
    // hand: palm, four curled fingers (2 segments), thumb
    J('hand' + side, 'fore' + side, [0, -0.245]);
    add('hand' + side, skinPart(new THREE.SphereGeometry(1, 18, 14), { pos: [0, -0.048, 0], scale: [0.038, 0.048, 0.016] }));
    for (let f = 0; f < 4; f++) {
      const fx = 0.027 - f * 0.018, len = [0.044, 0.05, 0.047, 0.037][f];
      const k1 = new THREE.Group(); k1.position.set(fx, -0.088, 0); k1.rotation.x = s * 0.35; joints['hand' + side].add(k1);
      k1.add(skinPart(new THREE.CapsuleGeometry(0.0074, len * 0.5, 4, 8), { pos: [0, -len * 0.3, 0] }));
      const k2 = new THREE.Group(); k2.position.set(0, -len * 0.62, 0); k2.rotation.x = s * 0.4; k1.add(k2);
      k2.add(skinPart(new THREE.CapsuleGeometry(0.0066, len * 0.42, 4, 8), { pos: [0, -len * 0.26, 0] }));
    }
    const th = new THREE.Group(); th.position.set(0.034, -0.03, s * 0.006); th.rotation.set(s * 0.3, 0, -0.75); joints['hand' + side].add(th);
    th.add(skinPart(new THREE.CapsuleGeometry(0.0095, 0.035, 4, 8), { pos: [0, -0.026, 0] }));
    // thigh: trouser with folds
    J('thigh' + side, 'hips', [0, -0.02], s * 0.09);
    add('thigh' + side, part(lathe([[0.085, 0.03], [0.082, -0.08], [0.072, -0.25], [0.063, -0.38], [0.061, -0.42]], 22,
      (v, phi, y) => folds(v, phi, y, 0.018 + 0.03 * smooth(-0.25, -0.4, y), s * 2)), C.pants));
    // shin: rolled-up trouser cuff, calf, ankle, mud
    J('shin' + side, 'thigh' + side, [0, -0.4]);
    add('shin' + side, part(lathe([[0.066, 0.03], [0.068, -0.03], [0.064, -0.075]], 20, (v, phi, y) => folds(v, phi, y, 0.02, s)), C.pantsShade));
    add('shin' + side, part(new THREE.TorusGeometry(0.063, 0.011, 8, 24), C.pantsShade, { pos: [0, -0.075, 0], rot: [Math.PI / 2, 0, 0] }));
    add('shin' + side, skinPart(lathe([[0.05, 0.0], [0.052, -0.06], [0.053, -0.13], [0.044, -0.24], [0.033, -0.33], [0.03, -0.39]], 22,
      (v, phi, y) => { if (v.x < 0) v.x *= 1 + 0.28 * gauss(0, y + 0.13, 0, 0.07); })));
    add('shin' + side, part(lathe([[0.0335, -0.27], [0.034, -0.33], [0.033, -0.39]], 22, (v, phi, y) => { if (y > -0.28) v.y -= 0.025 * (0.5 + 0.5 * Math.sin(phi * 5 + s)); }), C.mud, { rough: ROUGH.mud, pos: [0, 0, 0], scale: [1.08, 1, 1.08] }));
    // foot: sculpted foot + toes, mud on the sole
    J('foot' + side, 'shin' + side, [0, -0.385]);
    add('foot' + side, skinPart(new THREE.SphereGeometry(0.032, 14, 10), { pos: [0, -0.008, 0] }));
    add('foot' + side, skinPart(footGeometry(), { vertexColors: true }));
    for (let t = 0; t < 5; t++) {
      const tz = (t - 1.2) * 0.0105 * -s, r = t === 0 ? 0.0105 : 0.0078 - t * 0.0006;
      add('foot' + side, skinPart(new THREE.SphereGeometry(r, 10, 8), { pos: [0.148 - t * t * 0.0018, -0.062, tz], scale: [1.3, 0.85, 1] }));
    }
    marker('foot' + side, 'sole', [0.03, -0.072]); marker('foot' + side, 'toe', [0.14, -0.065]);
  }
  marker('handN', 'tip', [0, -0.115]);
  J('bundle', 'handF', [0, -0.08], -0.02); joints.bundle.add(bundleMesh(false));
  J('pinch', 'handN', [0, -0.09], 0.02); joints.pinch.add(bundleMesh(true));
  joints.bundle.visible = false; joints.pinch.visible = false;

  const alias = { armR: 'armN', foreR: 'foreN', handR: 'handN', armL: 'armF', foreL: 'foreF', handL: 'handF',
    thighR: 'thighN', shinR: 'shinN', footR: 'footN', thighL: 'thighF', shinL: 'shinF', footL: 'footF' };
  for (const [a, b] of Object.entries(alias)) Object.defineProperty(joints, a, { get: () => joints[b], enumerable: false });

  const tmp = new THREE.Vector3();
  const ARM = [['armN', -1], ['foreN', -1], ['handN', -1], ['armF', 1], ['foreF', 1], ['handF', 1]];
  const lipLY = lipL.position.y, inY = mouthIn.position.y;
  const rig = {
    root, joints, meshes, markers, state, is3D: true, realistic: true,
    frontView: false,
    redraw() {
      if (this.frontView) for (const [n, s] of ARM) { const j = joints[n]; j.rotation.x = s * j.rotation.z * (n.startsWith('arm') ? 1 : 0.6); j.rotation.z *= n.startsWith('arm') ? 0.15 : 0.4; }
      const bl = Math.max(0, Math.min(1, state.blink ?? 1));
      lids.forEach((l) => { l.rotation.z = -1.35 + 1.95 * bl; }); // lid closes over the eyeball
      const t = Math.max(0, state.talk || 0);
      lipL.position.y = lipLY - t * 0.007; mouthIn.position.y = inY - t * 0.0035; mouthIn.scale.y = 0.002 + t * 0.006;
      brows.position.y = (state.brow || 0) * 1.2;
    },
    setThickness() {},
    markerLocal(name) { root.updateMatrixWorld(true); markers[name].getWorldPosition(tmp); return root.worldToLocal(tmp.clone()); },
    worldOf(name) { root.updateMatrixWorld(true); return markers[name].getWorldPosition(new THREE.Vector3()); },
    skull,
  };
  mergeRigMeshes(rig); // ~150 parts -> one mesh per joint & material (draw calls, shadow + blur passes)
  return rig;
}

/** wrapper with the same API as createDarmo3D() */
export function createDarmoReal() {
  const state = { blink: 1, talk: 0, brow: 0 };
  const rig = createDarmoRealRig({ state });
  const root = new THREE.Group(), flipper = new THREE.Group();
  root.add(flipper); flipper.add(rig.root);
  let view = 'side';
  return {
    root, flipper, front: rig, side: rig, state, is3D: true, realistic: true,
    get view() { return view; },
    setView(v) { view = v; rig.frontView = v === 'front'; },
    active() { return rig; },
    setThickness() {},
  };
}
