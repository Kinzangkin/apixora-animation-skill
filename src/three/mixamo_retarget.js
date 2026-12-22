// Retarget Mixamo motion clips onto Apixora rigs (paper puppet 2.5D or full 3D toon).
// Source: a clips JSON (bones rest pose + 30 fps quaternion tracks, see src/assets/motions).
// Target: any rig following the paper/3D contract (joints hips, torso, head, arm/fore/hand N|F,
// thigh/shin/foot N|F). The rig faces +x; Mixamo faces +z. N (near, +z) = character's RIGHT.
//
// Method (robust to different proportions and bind poses, e.g. Mixamo T-pose vs our hanging arms):
//  - limbs: DIRECTION retarget — each target segment is aimed along the source bone direction
//    (shortest-arc from its rest direction), so stride and arm swing follow Mixamo while our
//    own limb lengths are kept.
//  - hips / torso / head: ROTATION delta from the source bind pose (pelvis twist, lean, nod).
//  - planar mode (paper puppet): directions are projected into the puppet plane (z-only joints).
import * as THREE from 'three';

const MAP = [
  // target joint, source bone, source child, rest direction of the target segment (joint-local)
  ['thighN', 'RightUpLeg', 'RightLeg', [0, -1, 0]],
  ['shinN', 'RightLeg', 'RightFoot', [0, -1, 0]],
  ['footN', 'RightFoot', 'RightToe_End', [0.9, -0.42, 0]],
  ['thighF', 'LeftUpLeg', 'LeftLeg', [0, -1, 0]],
  ['shinF', 'LeftLeg', 'LeftFoot', [0, -1, 0]],
  ['footF', 'LeftFoot', 'LeftToe_End', [0.9, -0.42, 0]],
  ['armN', 'RightArm', 'RightForeArm', [0, -1, 0]],
  ['foreN', 'RightForeArm', 'RightHand', [0, -1, 0]],
  ['handN', 'RightHand', 'RightHandMiddle1', [0, -1, 0]],
  ['armF', 'LeftArm', 'LeftForeArm', [0, -1, 0]],
  ['foreF', 'LeftForeArm', 'LeftHand', [0, -1, 0]],
  ['handF', 'LeftHand', 'LeftHandMiddle1', [0, -1, 0]],
];
const DELTA = [['hips', 'Hips', 'Spine'], ['torso', 'Spine2', 'Neck'], ['head', 'Head', 'HeadTop_End']];
const ORDER = ['hips', 'torso', 'head', 'thighN', 'shinN', 'footN', 'thighF', 'shinF', 'footF', 'armN', 'foreN', 'handN', 'armF', 'foreF', 'handF'];

const R = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2); // Mixamo +z -> rig +x
const Ri = R.clone().invert();

/** build a bone-only source skeleton from the clips JSON */
export function createMixamoSource(data) {
  const root = new THREE.Object3D();
  let top = root;
  for (const c of data.root || []) {
    const o = new THREE.Object3D();
    if (c.translation) o.position.fromArray(c.translation);
    if (c.rotation) o.quaternion.fromArray(c.rotation);
    if (c.scale) o.scale.fromArray(c.scale);
    top.add(o); top = o;
  }
  const bones = {};
  for (const b of data.bones) {
    const o = new THREE.Object3D(); o.name = b.name;
    o.position.fromArray(b.t); o.quaternion.fromArray(b.r);
    o.userData.restQ = o.quaternion.clone(); o.userData.restP = o.position.clone();
    (b.parent ? bones[b.parent] : top).add(o); bones[b.name] = o;
  }
  root.updateMatrixWorld(true);
  // bind-pose world rotations / hips height (metres)
  const bindQ = {}, wp = new THREE.Vector3();
  for (const [n, o] of Object.entries(bones)) bindQ[n] = o.getWorldQuaternion(new THREE.Quaternion());
  const hipsBindY = bones.Hips.getWorldPosition(wp).y;
  const toeY = Math.min(bones.LeftToe_End.getWorldPosition(new THREE.Vector3()).y, bones.RightToe_End.getWorldPosition(new THREE.Vector3()).y);
  const clips = {};
  for (const [name, c] of Object.entries(data.clips)) clips[name] = { ...c, duration: (c.frames - 1) / c.fps };
  const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), va = new THREE.Vector3(), vb = new THREE.Vector3();
  return {
    root, bones, bindQ, hipsBindY, legLen: hipsBindY - toeY, clips,
    /** pose the source skeleton at time t (seconds, looped) of clip `name` */
    sample(name, t) {
      const c = clips[name];
      const f = ((t % c.duration) + c.duration) % c.duration * c.fps;
      const i0 = Math.floor(f), i1 = Math.min(c.frames - 1, i0 + 1), u = f - i0;
      for (const [key, v] of Object.entries(c.tracks)) {
        const [bn, path] = key.split('.'); const o = bones[bn]; if (!o) continue;
        if (path === 'rotation') { qa.fromArray(v, i0 * 4); qb.fromArray(v, i1 * 4); o.quaternion.slerpQuaternions(qa, qb, u); }
        else { va.fromArray(v, i0 * 3); vb.fromArray(v, i1 * 3); o.position.lerpVectors(va, vb, u); }
      }
      root.updateMatrixWorld(true);
    },
    duration(name) { return clips[name].duration; },
  };
}

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _d = new THREE.Vector3(), _r = new THREE.Vector3();
const _pq = new THREE.Quaternion(), _qd = new THREE.Quaternion(), _q = new THREE.Quaternion(), _inv = new THREE.Quaternion();

function rootLocalQ(j, rigRoot, out) {
  out.identity();
  for (let o = j.parent; o && o !== rigRoot; o = o.parent) out.premultiply(o.quaternion);
  return out;
}

/**
 * Apply the source's current pose to `rig` (after src.sample()).
 * opts.planar: paper puppet (keep joints in the xy plane)
 * opts.weight: 0..1 blend with the rig's current pose (layering)
 * opts.skip: joint names to leave alone (e.g. an arm that carries something)
 */
export function retargetPose(src, rig, { planar = false, weight = 1, skip = [], hipsScale = 0.87 } = {}) {
  const J = rig.joints, B = src.bones;
  for (const name of ORDER) {
    if (skip.includes(name)) continue;
    const j = J[name]; if (!j) continue;
    const before = _q.copy(j.quaternion).clone();
    const m = MAP.find((x) => x[0] === name);
    rootLocalQ(j, rig.root, _pq);
    if (m) {
      B[m[1]].getWorldPosition(_a); B[m[2]].getWorldPosition(_b);
      _d.subVectors(_b, _a).applyQuaternion(R);                 // direction in rig space
      if (planar) _d.z = 0;
      if (_d.lengthSq() < 1e-10) continue;
      _d.normalize();
      _r.fromArray(m[3]).normalize().applyQuaternion(_pq);       // rest direction given the parent
      if (planar) { _r.z = 0; _r.normalize(); }
      _qd.setFromUnitVectors(_r, _d);
      j.quaternion.copy(_inv.copy(_pq).invert().multiply(_qd).multiply(_pq));
    } else {
      const dl = DELTA.find((x) => x[0] === name);
      if (planar) {
        // in-plane lean only: aim the segment like the source (hips->spine, spine2->neck, head->top)
        B[dl[1]].getWorldPosition(_a); B[dl[2]].getWorldPosition(_b);
        _d.subVectors(_b, _a).applyQuaternion(R); _d.z = 0; _d.normalize();
        _r.set(0, 1, 0).applyQuaternion(_pq); _r.z = 0; _r.normalize();
        _qd.setFromUnitVectors(_r, _d);
        j.quaternion.copy(_inv.copy(_pq).invert().multiply(_qd).multiply(_pq));
      } else {
        // world delta from bind, converted to rig space, expressed relative to the parent
        const src_q = B[dl[1]].getWorldQuaternion(new THREE.Quaternion());
        const delta = src_q.multiply(src.bindQ[dl[1]].clone().invert());     // source world delta
        const rigDelta = R.clone().multiply(delta).multiply(Ri);              // in rig space
        j.quaternion.copy(_inv.copy(_pq).invert().multiply(rigDelta));        // target world = delta (rest = identity)
      }
    }
    if (weight < 1) j.quaternion.copy(before.slerp(j.quaternion, weight));
  }
  // vertical bob of the pelvis (grounding by the feet still runs afterwards)
  const hy = B.Hips.getWorldPosition(_a).y;
  J.hips.position.y += (hy - src.hipsBindY) * (hipsScale / src.legLen) * weight;
}

/** stance foot ('N' | 'F') = the lower sole, after the pose is applied */
export function stanceFoot(rig) {
  return rig.markerLocal('footN.sole').y <= rig.markerLocal('footF.sole').y ? 'N' : 'F';
}
