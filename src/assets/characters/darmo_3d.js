// "Pak Darmo" as a FULL 3D toon character (cel-shaded primitives + ink outline).
// Same rig contract as the paper puppet (darmo_paper.js), so EVERY pose, IK, grounding,
// foot-lock, PoseBlender, spring lag and motion blur works unchanged:
//   joints  : hips, torso, head, hat, towel, armN/foreN/handN, armF/foreF/handF,
//             thighN/shinN/footN, thighF/shinF/footF, bundle, pinch  (rotate on local z)
//   aliases : front-view names (armR=armN, armL=armF, thighR=thighN, ...) are non-enumerable
//   markers : 'footN.sole', 'footN.toe', 'footF.sole', 'footF.toe', 'handN.tip'
//   API     : { root, joints, meshes, markers, state, redraw(), setThickness(), markerLocal(), worldOf() }
// The character faces +x (like the side view). 'front' view = turned towards the camera.
import * as THREE from 'three';
import { toon, addOutline } from '../../three/toon_kit.js';
import { makeTexture } from '../../three/texture_lib.js';
import { mergeRigMeshes } from '../../three/optimize.js';
import { DARMO_PALETTE as C, createDarmoPaper } from './darmo_paper.js';
import { createDarmoReal } from './darmo_real.js';

const OUT = 0.011;
const TEX = { [C.sarung]: ['plaid', [3, 2]], [C.shirt]: ['fabric', [3, 3]], [C.shirtShade]: ['fabric', [2, 2]], [C.pants]: ['fabric', [2, 3]],
  [C.pantsShade]: ['fabric', [2, 1]], [C.hat]: ['thatch', [6, 1]], [C.towel]: ['fabric', [1, 2]], [C.mud]: ['mud', [1, 1]] };
function part(geo, color, { outline = OUT, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1] } = {}) {
  const t = TEX[color];
  const m = new THREE.Mesh(geo, toon(color, t ? { map: makeTexture(t[0], { repeat: t[1] }) } : {}));
  const PHOTO = { [C.hat]: 'bamboo', [C.sarung]: null };
  if (color in PHOTO) m.material.userData.photo = PHOTO[color] || undefined;
  if (color === C.sarung) m.material.userData.photo = 'none'; // keep the painted plaid pattern
  m.position.set(...pos); m.rotation.set(...rot); m.scale.set(...scale);
  m.castShadow = true; m.receiveShadow = true;
  if (outline) addOutline(m, outline);
  return m;
}
const capsule = (r, len, seg = 10) => new THREE.CapsuleGeometry(r, len, 4, seg);
const sphere = (r, w = 16, h = 12) => new THREE.SphereGeometry(r, w, h);

function bundleMesh(small = false) {
  const g = new THREE.Group();
  const n = small ? 3 : 7;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, r = small ? 0.008 : 0.018;
    const blade = part(new THREE.CylinderGeometry(0.004, 0.007, small ? 0.14 : 0.24, 5), i % 2 ? C.leafLight : C.leaf, { outline: 0.004 });
    blade.position.set(Math.cos(a) * r, small ? 0.07 : 0.12, Math.sin(a) * r);
    blade.rotation.set(Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25);
    g.add(blade);
  }
  g.add(part(sphere(small ? 0.02 : 0.038, 10, 8), C.root, { outline: 0.006, pos: [0, -0.01, 0], scale: [1, 0.8, 1] }));
  return g;
}

export function createDarmo3DRig({ state = { blink: 1, talk: 0, brow: 0 } } = {}) {
  const root = new THREE.Group();
  const joints = {}, meshes = {}, markers = {};
  const J = (name, parent, at, z = 0) => {
    const j = new THREE.Group(); j.name = name;
    j.position.set(at[0], at[1], z); j.userData.rest = j.position.clone();
    (parent ? joints[parent] : root).add(j); joints[name] = j; return j;
  };
  const add = (name, mesh) => { joints[name].add(mesh); meshes[name + '_' + Object.keys(meshes).length] = mesh; return mesh; };
  const marker = (jn, m, p) => { const o = new THREE.Object3D(); o.position.set(p[0], p[1], p[2] || 0); joints[jn].add(o); markers[`${jn}.${m}`] = o; };

  // ---- body
  J('hips', null, [0, 0.87]);
  add('hips', part(new THREE.CylinderGeometry(0.15, 0.2, 0.34, 18), C.sarung, { pos: [0, 0.03, 0] }));
  add('hips', part(new THREE.CylinderGeometry(0.152, 0.152, 0.05, 18), C.sarungDark, { outline: 0, pos: [0, 0.17, 0] }));
  for (let i = 0; i < 3; i++) add('hips', part(new THREE.CylinderGeometry(0.17 + i * 0.01, 0.175 + i * 0.01, 0.015, 18), C.sarungLight, { outline: 0, pos: [0, 0.08 - i * 0.08, 0] }));
  J('torso', 'hips', [0, 0.12]);
  add('torso', part(capsule(0.155, 0.3, 14), C.shirt, { pos: [0, 0.27, 0], scale: [0.95, 1, 1.15] }));
  add('torso', part(new THREE.BoxGeometry(0.02, 0.07, 0.07), C.shirtShade, { outline: 0.005, pos: [0.15, 0.32, -0.07] })); // pocket
  for (let i = 0; i < 4; i++) add('torso', part(sphere(0.011, 8, 6), '#f3efe6', { outline: 0, pos: [0.152, 0.1 + i * 0.09, 0.0] }));
  add('torso', part(new THREE.TorusGeometry(0.1, 0.03, 8, 16), C.towel, { outline: 0.006, pos: [0.0, 0.5, 0], rot: [Math.PI / 2, 0, 0] })); // towel round the neck
  // ---- head
  J('head', 'torso', [0.02, 0.49]);
  add('head', part(capsule(0.045, 0.06, 8), C.skin, { outline: 0.006, pos: [0, 0.03, 0] })); // neck
  const skull = add('head', part(sphere(0.175, 24, 18), C.skin, { pos: [0, 0.2, 0], scale: [1, 1.02, 0.95] }));
  add('head', part(sphere(0.17, 20, 14, ), C.hair, { outline: 0, pos: [-0.03, 0.22, 0], scale: [0.95, 0.95, 0.96] })); // hair at the back
  add('head', part(sphere(0.038, 12, 10), C.skin, { outline: 0.006, pos: [0.175, 0.19, 0] })); // nose
  for (const s of [-1, 1]) add('head', part(sphere(0.04, 10, 8), C.skin, { outline: 0.006, pos: [-0.01, 0.19, s * 0.165], scale: [0.7, 1, 0.5] })); // ears
  const eyes = [], brows = [];
  for (const s of [-1, 1]) {
    const eye = new THREE.Group(); eye.position.set(0.14, 0.235, s * 0.065); eye.userData.dynamic = true; joints.head.add(eye);
    eye.add(part(sphere(0.036, 12, 10), '#ffffff', { outline: 0.006, scale: [0.6, 1, 1] }));
    eye.add(part(sphere(0.019, 10, 8), C.ink, { outline: 0, pos: [0.018, -0.002, 0] }));
    eyes.push(eye);
    const brow = part(new THREE.BoxGeometry(0.02, 0.014, 0.06), C.hair, { outline: 0, pos: [0.155, 0.29, s * 0.065], rot: [s * 0.15, 0, 0] });
    brow.userData.dynamic = true; joints.head.add(brow); brows.push(brow);
  }
  const mouth = part(capsule(0.012, 0.05, 6), '#7a2a2a', { outline: 0.004, pos: [0.165, 0.115, 0], rot: [Math.PI / 2, 0, 0] });
  mouth.userData.dynamic = true; joints.head.add(mouth);
  add('head', part(new THREE.CylinderGeometry(0.003, 0.003, 0.36, 4), C.hatLine, { outline: 0, pos: [0.06, 0.13, 0], rot: [0, 0, -0.35] })); // chin strap
  J('hat', 'head', [0, 0.3]);
  add('hat', part(new THREE.ConeGeometry(0.4, 0.2, 28, 1, true), C.hat, { outline: 0.012, pos: [0, 0.07, 0] }));
  add('hat', part(new THREE.ConeGeometry(0.385, 0.19, 28, 1, true), C.hatShade, { outline: 0, pos: [0, 0.062, 0], rot: [Math.PI, 0, 0], scale: [1, 0.12, 1] }));
  for (let i = 1; i < 4; i++) add('hat', part(new THREE.TorusGeometry(0.4 * (1 - i * 0.24), 0.004, 4, 28), C.hatLine, { outline: 0, pos: [0, 0.07 - 0.1 + 0.2 * i * 0.24, 0], rot: [Math.PI / 2, 0, 0] }));
  J('towel', 'torso', [0.075, 0.48], 0.05);
  add('towel', part(new THREE.BoxGeometry(0.03, 0.3, 0.075), C.towel, { outline: 0.006, pos: [0.06, -0.13, 0] }));
  add('towel', part(new THREE.BoxGeometry(0.032, 0.014, 0.077), C.towelStripe, { outline: 0, pos: [0.06, -0.22, 0] }));

  // ---- limbs: N = near (+z, towards the default camera), F = far
  for (const [s, side] of [[1, 'N'], [-1, 'F']]) {
    J('arm' + side, 'torso', [0, 0.45], s * 0.19);
    add('arm' + side, part(capsule(0.055, 0.2), C.shirt, { pos: [0, -0.13, 0] }));
    add('arm' + side, part(new THREE.CylinderGeometry(0.064, 0.064, 0.05, 12), C.shirtShade, { outline: 0.005, pos: [0, -0.26, 0] }));
    J('fore' + side, 'arm' + side, [0, -0.28]);
    add('fore' + side, part(capsule(0.042, 0.19), C.skin, { pos: [0, -0.12, 0] }));
    J('hand' + side, 'fore' + side, [0, -0.245]);
    add('hand' + side, part(sphere(0.052, 12, 10), C.skin, { pos: [0, -0.055, 0], scale: [1, 1.15, 0.8] }));
    add('hand' + side, part(capsule(0.017, 0.03, 6), C.skin, { outline: 0.005, pos: [0.045, -0.035, 0], rot: [0, 0, -0.6] })); // thumb
    J('thigh' + side, 'hips', [0, -0.02], s * 0.09);
    add('thigh' + side, part(capsule(0.075, 0.3), C.pants, { pos: [0, -0.2, 0] }));
    J('shin' + side, 'thigh' + side, [0, -0.4]);
    add('shin' + side, part(new THREE.CylinderGeometry(0.075, 0.07, 0.09, 12), C.pantsShade, { outline: 0.006, pos: [0, -0.02, 0] })); // rolled-up pants
    add('shin' + side, part(capsule(0.05, 0.27), C.skin, { pos: [0, -0.2, 0] }));
    add('shin' + side, part(capsule(0.053, 0.08), C.mud, { outline: 0, pos: [0, -0.31, 0] })); // muddy ankles
    J('foot' + side, 'shin' + side, [0, -0.385]);
    add('foot' + side, part(capsule(0.04, 0.12, 8), C.skin, { pos: [0.05, -0.035, 0], rot: [0, 0, Math.PI / 2], scale: [0.9, 1, 1.15] }));
    marker('foot' + side, 'sole', [0.03, -0.072]); marker('foot' + side, 'toe', [0.14, -0.065]);
  }
  marker('handN', 'tip', [0, -0.115]);
  J('bundle', 'handF', [0, -0.08], -0.02); joints.bundle.add(bundleMesh(false));
  J('pinch', 'handN', [0, -0.09], 0.02); joints.pinch.add(bundleMesh(true));
  joints.bundle.visible = false; joints.pinch.visible = false;

  // front-view pose names -> same joints (non-enumerable, so loops see each joint once)
  const alias = { armR: 'armN', foreR: 'foreN', handR: 'handN', armL: 'armF', foreL: 'foreF', handL: 'handF',
    thighR: 'thighN', shinR: 'shinN', footR: 'footN', thighL: 'thighF', shinL: 'shinF', footL: 'footF' };
  for (const [a, b] of Object.entries(alias)) Object.defineProperty(joints, a, { get: () => joints[b], enumerable: false });

  const tmp = new THREE.Vector3();
  const ARM = [['armN', -1], ['foreN', -1], ['handN', -1], ['armF', 1], ['foreF', 1], ['handF', 1]];
  const rig = {
    root, joints, meshes, markers, state, is3D: true,
    frontView: false,
    redraw() {
      // front-view poses are drawn for a body seen from the front: arms move sideways (frontal
      // plane), so a raised/waving arm goes up beside the head instead of in front of the face.
      if (this.frontView) for (const [n, s] of ARM) { const j = joints[n]; j.rotation.x = s * j.rotation.z * (n.startsWith('arm') ? 1 : 0.6); j.rotation.z *= n.startsWith('arm') ? 0.15 : 0.4; }
      const bl = state.blink ?? 1;
      eyes.forEach((e) => { e.scale.y = Math.max(0.08, bl); });
      mouth.scale.set(1, 1 + (state.talk || 0) * 0.3, 1 + (state.talk || 0) * 2.2);
      brows.forEach((b) => { b.position.y = 0.29 + (state.brow || 0) * 2; });
    },
    setThickness() {},
    markerLocal(name) { root.updateMatrixWorld(true); markers[name].getWorldPosition(tmp); return root.worldToLocal(tmp.clone()); },
    worldOf(name) { root.updateMatrixWorld(true); return markers[name].getWorldPosition(new THREE.Vector3()); },
    skull,
  };
  mergeRigMeshes(rig); // ~110 parts + ink hulls -> one mesh per joint & material
  return rig;
}

/**
 * Darmo in 3D with the same wrapper API as createDarmoPaper():
 * { root, flipper, front, side, state, view, setView, active, setThickness, is3D, turnTo }
 * 'front' and 'side' are the SAME rig; the view only changes where he faces.
 */
export function createDarmo3D() {
  const state = { blink: 1, talk: 0, brow: 0 };
  const rig = createDarmo3DRig({ state });
  const root = new THREE.Group(), flipper = new THREE.Group();
  root.add(flipper); flipper.add(rig.root);
  let view = 'side';
  return {
    root, flipper, front: rig, side: rig, state, is3D: true,
    get view() { return view; },
    setView(v) { view = v; rig.frontView = v === 'front'; },
    active() { return rig; },
    setThickness() {},
  };
}

/** one entry point for the skill: style 'paper' (2.5D puppet), '3d' (full 3D toon) or 'real' (detailed, for the realistic render style) */
export function createDarmo({ style = 'paper', thickness } = {}) {
  if (style === 'real') return createDarmoReal();
  return style === '3d' ? createDarmo3D() : createDarmoPaper({ thickness });
}
