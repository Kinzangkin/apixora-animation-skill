// Per-object motion blur for paper puppets (rule: fast motion MUST be blurred).
// Multi-sample "shutter" blur: every slab keeps last frame's world matrix. When a part moves
// faster than a threshold, N transparent copies are drawn between where it is now and where
// it was a short moment ago (interpolated position / rotation). Slow parts stay crisp, so the
// cartoon stays readable — only the fast hand, the flip, the hop or the plunge smears.
import * as THREE from 'three';

const _p0 = new THREE.Vector3(), _p1 = new THREE.Vector3(), _q0 = new THREE.Quaternion(), _q1 = new THREE.Quaternion();
const _s0 = new THREE.Vector3(), _s1 = new THREE.Vector3(), _c = new THREE.Vector3(), _cPrev = new THREE.Vector3();
const _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3();

/**
 * createMotionBlur(scene, puppets, opts)
 *  puppets : paper puppets ({ meshes }) — only visible ones are processed
 *  shutter : seconds of motion smeared behind the part (cartoon look: 0.04–0.07)
 *  minSpeed: m/s of the part's centre where the blur starts; fullSpeed: where it is full
 */
export function createMotionBlur(scene, puppets, { samples = 4, shutter = 0.055, minSpeed = 0.9, fullSpeed = 2.6, minSpin = 5, fullSpin = 14, opacity = 0.42, maxSpeed = 12 } = {}) {
  const group = new THREE.Group(); group.name = 'motionBlur';
  scene.add(group);
  const entries = [];
  for (const pup of puppets) {
    for (const mesh of Object.values(pup.meshes)) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const ghosts = [];
      for (let i = 0; i < samples; i++) {
        const gm = mats.map((m) => {
          const c = m.clone();
          c.transparent = true; c.depthWrite = false; c.opacity = 0; c.userData.base = opacity * (1 - i / samples) ** 1.2;
          if (m.map) c.map = m.map; // share (live) canvas textures
          return c;
        });
        const g = new THREE.Mesh(mesh.geometry, Array.isArray(mesh.material) ? gm : gm[0]);
        g.matrixAutoUpdate = false; g.visible = false; g.renderOrder = 1; g.userData.noShadow = true;
        g.castShadow = false; g.receiveShadow = false; g.frustumCulled = false;
        group.add(g); ghosts.push(g);
      }
      entries.push({ pup, mesh, ghosts, prev: null, prevCenter: new THREE.Vector3() });
    }
  }
  let amountMul = 1;

  return {
    group,
    set enabled(v) { amountMul = v ? 1 : 0; },
    /** call after all poses/positions are final for the frame, before rendering */
    update(dt) {
      if (dt <= 0) return;
      for (const e of entries) {
        const { mesh, ghosts } = e;
        const visible = e.pup.root.visible && mesh.visible && amountMul > 0;
        mesh.updateWorldMatrix(true, false);
        const cur = mesh.matrixWorld;
        if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
        _c.copy(mesh.geometry.boundingSphere.center).applyMatrix4(cur);
        if (!visible || !e.prev) {
          ghosts.forEach((g) => { g.visible = false; });
          e.prev = (e.prev || new THREE.Matrix4()).copy(cur); e.prevCenter.copy(_c);
          continue;
        }
        cur.decompose(_p1, _q1, _s1);
        e.prev.decompose(_p0, _q0, _s0);
        const speed = _c.distanceTo(e.prevCenter) / dt;
        const spin = (2 * Math.acos(Math.min(1, Math.abs(_q0.dot(_q1))))) / dt;
        // a teleport / camera cut is not motion: no smear
        if (speed > maxSpeed) { ghosts.forEach((g) => { g.visible = false; }); e.prev.copy(cur); e.prevCenter.copy(_c); continue; }
        const k = Math.max(
          THREE.MathUtils.smoothstep(speed, minSpeed, fullSpeed),
          THREE.MathUtils.smoothstep(spin, minSpin, fullSpin),
        ) * amountMul;
        // geometry swaps (thickness slider) change the shared geometry: keep in sync
        const span = Math.min(3, shutter / dt); // fraction of the last frame's motion to smear back
        ghosts.forEach((g, i) => {
          if (g.geometry !== mesh.geometry) g.geometry = mesh.geometry;
          if (k < 0.02) { g.visible = false; return; }
          const f = ((i + 1) / ghosts.length) * span;
          _p.copy(_p1).lerp(_p0, f);
          _q.copy(_q1).slerp(_q0, Math.min(1, f));
          if (f > 1) _q.copy(_q0).slerp(_q1, 1 - f); // extrapolate rotation beyond last frame
          _s.copy(_s1).lerp(_s0, Math.min(1, f));
          g.matrix.compose(_p, _q, _s); g.matrixWorld.copy(g.matrix);
          const mats = Array.isArray(g.material) ? g.material : [g.material];
          mats.forEach((m) => { m.opacity = m.userData.base * k; });
          g.visible = true;
        });
        e.prev.copy(cur); e.prevCenter.copy(_c);
      }
    },
    /** debug: number of ghost meshes drawn this frame */
    activeCount() { return group.children.filter((g) => g.visible).length; },
  };
}
