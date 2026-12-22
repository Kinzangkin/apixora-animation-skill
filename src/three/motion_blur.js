// Per-object motion blur that behaves like a real camera shutter.
// Every part keeps a short history of its world transform. Each frame the part is "exposed"
// over the shutter interval [now - shutter, now]: transparent copies are drawn at the poses it
// actually had during that interval. The streak length therefore equals velocity × shutter:
//   slow part  -> streak of a few mm -> 0–1 faint copy (invisible)
//   fast part  -> long streak, more copies (up to `samples`), evenly spaced so it reads smooth
// No thresholds that switch the blur on/off; the number of copies follows the streak length.
import * as THREE from 'three';

const _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3();
const _c = new THREE.Vector3();

/**
 * createMotionBlur(scene, puppets, opts)
 *  shutter : exposure time in seconds (real film: 180° @ 24 fps = 1/48 ≈ 0.021 s)
 *  samples : max copies per part (very fast motion)
 *  spacing : world distance between copies (smaller = smoother, more draw calls)
 *  opacity : opacity of the copy closest to the part (fades to 0 at the streak end)
 *  maxSpeed: m/s above which a move is treated as a teleport / cut (no streak)
 */
export function createMotionBlur(scene, puppets, { shutter = 0.024, samples = 10, spacing = 0.007, opacity = 0.5, maxSpeed = 14, minLength = 0.004 } = {}) {
  const group = new THREE.Group(); group.name = 'motionBlur';
  scene.add(group);
  const entries = [];
  for (const pup of puppets) {
    for (const mesh of Object.values(pup.meshes)) {
      const multi = Array.isArray(mesh.material);
      const mats = multi ? mesh.material : [mesh.material];
      const ghosts = [];
      for (let i = 0; i < samples; i++) {
        const gm = mats.map((m) => {
          const c = m.clone();
          c.transparent = true; c.depthWrite = false; c.opacity = 0;
          if (m.map) c.map = m.map; // share (live) canvas textures
          return c;
        });
        const g = new THREE.Mesh(mesh.geometry, multi ? gm : gm[0]);
        g.matrixAutoUpdate = false; g.visible = false; g.renderOrder = 1; g.userData.noShadow = true;
        g.castShadow = false; g.receiveShadow = false; g.frustumCulled = false;
        group.add(g); ghosts.push(g);
      }
      entries.push({ pup, mesh, ghosts, hist: [], radius: 0 });
    }
  }
  let now = 0, enabled = true, lastStats = { parts: 0, copies: 0, maxLen: 0 };

  // pose of an entry at time t (interpolated inside the history; clamped at its ends)
  function poseAt(e, t) {
    const h = e.hist;
    if (t >= h[0].t) { const a = h[0]; _p.copy(a.p); _q.copy(a.q); _s.copy(a.s); return; }
    for (let i = 1; i < h.length; i++) {
      if (t >= h[i].t) {
        const a = h[i], b = h[i - 1], f = (t - a.t) / Math.max(1e-6, b.t - a.t);
        _p.copy(a.p).lerp(b.p, f); _q.copy(a.q).slerp(b.q, f); _s.copy(a.s).lerp(b.s, f); return;
      }
    }
    const z = h[h.length - 1]; _p.copy(z.p); _q.copy(z.q); _s.copy(z.s);
  }

  return {
    group,
    get stats() { return lastStats; },
    set enabled(v) { enabled = !!v; },
    /** forget the transform history (film seek / timeline reset) */
    reset() { now = 0; for (const e of entries) { e.hist.length = 0; e.ghosts.forEach((g) => { g.visible = false; }); } lastStats = { parts: 0, copies: 0, maxLen: 0 }; },
    /** call once per frame after every pose/position is final, before rendering */
    update(dt) {
      if (dt <= 0) return;
      now += dt;
      const stats = { parts: 0, copies: 0, maxLen: 0 };
      for (const e of entries) {
        const { mesh, ghosts } = e;
        const hide = () => { for (const g of ghosts) g.visible = false; };
        if (!e.pup.root.visible || !mesh.visible || !enabled) { hide(); e.hist.length = 0; continue; }
        mesh.updateWorldMatrix(true, false);
        if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
        const rec = e.hist.length > 8 ? e.hist.pop() : { p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3(), t: 0 };
        mesh.matrixWorld.decompose(rec.p, rec.q, rec.s); rec.t = now;
        // a teleport / timeline reset is not motion
        const prev = e.hist[0];
        if (prev && rec.p.distanceTo(prev.p) / dt > maxSpeed) e.hist.length = 0;
        e.hist.unshift(rec);
        e.radius = mesh.geometry.boundingSphere.radius * Math.max(rec.s.x, rec.s.y, rec.s.z);
        if (e.hist.length < 2) { hide(); continue; }
        // streak length = distance travelled during the shutter (translation + rotation at the rim)
        _c.copy(mesh.geometry.boundingSphere.center).applyMatrix4(mesh.matrixWorld);
        poseAt(e, now - shutter);
        const ang = 2 * Math.acos(Math.min(1, Math.abs(_q.dot(rec.q))));
        const centerOld = mesh.geometry.boundingSphere.center.clone().applyMatrix4(new THREE.Matrix4().compose(_p, _q, _s));
        const len = Math.max(_c.distanceTo(centerOld), ang * e.radius);
        const n = len < minLength ? 0 : Math.min(ghosts.length, Math.ceil(len / spacing));
        stats.maxLen = Math.max(stats.maxLen, len);
        for (let i = 0; i < ghosts.length; i++) {
          const g = ghosts[i];
          if (g.geometry !== mesh.geometry) g.geometry = mesh.geometry; // thickness slider swaps geometry
          if (i >= n) { g.visible = false; continue; }
          const f = (i + 1) / n;                 // 0 = now … 1 = shutter opening
          poseAt(e, now - shutter * f);
          g.matrix.compose(_p, _q, _s); g.matrixWorld.copy(g.matrix);
          // even exposure along the streak, fading at its far end; short streaks are fainter
          const a = opacity * (1 - (i + 0.5) / n) * Math.min(1, len / (spacing * 3));
          const mats = Array.isArray(g.material) ? g.material : [g.material];
          for (const m of mats) m.opacity = a;
          g.visible = a > 0.01;
        }
        if (n) { stats.parts++; stats.copies += n; }
      }
      lastStats = stats;
    },
    /** debug: number of ghost meshes drawn this frame */
    activeCount() { return lastStats.copies; },
  };
}
