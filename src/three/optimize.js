// Performance helpers for the three.js engine.
//
// mergeRigMeshes(rig): a character rig is built from many small parts (the detailed Pak Darmo
// has ~150 meshes). Every mesh is a draw call in EVERY pass (main, shadow, AO normals) and is
// cloned again per motion-blur sample. Parts that never move relative to their joint are baked
// into ONE mesh per (joint, material) — same look, ~6-10x fewer draw calls.
//   - joints stay (poses/IK/springs keep working); meshes are re-parented as merged children
//   - subtrees flagged `userData.dynamic = true` (blinking lids, talking mouth, brows) are kept
//   - ink hulls (toon outlines) are merged too, separately, still flagged isHull
//   - rig.meshes is replaced with the new list (motion blur clones from it)
//
// createPerfGovernor(): adaptive quality. Watches the real frame time and steps quality down
// (pixel ratio, AO, shadow resolution, blur samples) when the device can't hold the target fps,
// and back up when there is headroom. Hysteresis + cool-down so it never flickers.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

function materialKey(m) {
  if (!m.isMeshToonMaterial && !m.isMeshStandardMaterial) return 'u:' + m.uuid; // shader materials (hulls) are cached/shared
  const u = m.userData || {};
  return [m.type, m.color.getHexString(), m.map ? m.map.uuid : '-', m.vertexColors ? 1 : 0, m.side, m.transparent ? m.opacity : 1,
    m.emissive ? m.emissive.getHexString() : '-', u.photo ?? '-', u.roughness ?? '-', u.photoTint ?? '-'].join('|');
}
const ATTRS = ['position', 'normal', 'uv', 'color'];
function geoKey(g) { return ATTRS.filter((a) => g.attributes[a]).join(',') + (g.index ? '|i' : '|n'); }

export function mergeRigMeshes(rig) {
  const jointSet = new Set(Object.values(rig.joints));
  rig.root.updateMatrixWorld(true);
  const before = countMeshes(rig.root);
  const inv = new THREE.Matrix4(), rel = new THREE.Matrix4();
  for (const J of jointSet) {
    inv.copy(J.matrixWorld).invert();
    const groups = new Map(), remove = [];
    const collect = (mesh, isHull) => {
      if (Array.isArray(mesh.material)) return;
      const key = (isHull ? 'H' : 'M') + materialKey(mesh.material) + '#' + geoKey(mesh.geometry);
      if (!groups.has(key)) groups.set(key, { material: mesh.material, isHull, cast: false, receive: false, list: [] });
      const g = groups.get(key);
      rel.multiplyMatrices(inv, mesh.matrixWorld);
      g.list.push(mesh.geometry.clone().applyMatrix4(rel));
      g.cast ||= mesh.castShadow; g.receive ||= mesh.receiveShadow;
    };
    const visit = (o) => {
      for (const c of o.children) {
        if (jointSet.has(c) || c.userData.dynamic) continue;
        if (c.isMesh && (c.material?.userData?.wind || c.isInstancedMesh || c.isPoints)) continue; // wind sway reads local y; instances stay instanced
        if (c.isMesh && !c.userData.isHull) {
          collect(c, false);
          for (const h of c.children) if (h.isMesh && h.userData.isHull) collect(h, true);
          remove.push(c);
        } else if (!c.isMesh) visit(c);
      }
    };
    visit(J);
    for (const m of remove) m.parent.remove(m);
    for (const g of groups.values()) {
      const geos = g.list;
      const merged = geos.length === 1 ? geos[0] : mergeGeometries(geos.every((x) => x.index) ? geos : geos.map((x) => (x.index ? x.toNonIndexed() : x)));
      if (!merged) continue;
      merged.computeBoundingSphere(); merged.computeBoundingBox();
      const mesh = new THREE.Mesh(merged, g.material);
      mesh.name = J.name + (g.isHull ? '_ink' : '_part');
      mesh.castShadow = !g.isHull && g.cast; mesh.receiveShadow = !g.isHull && g.receive;
      if (g.isHull) { mesh.userData.isHull = true; mesh.raycast = () => {}; }
      J.add(mesh);
    }
  }
  // new mesh list for motion blur etc. (every non-hull mesh still in the rig)
  const meshes = {};
  let i = 0;
  rig.root.traverse((o) => { if (o.isMesh && !o.userData.isHull) meshes[(o.parent?.name || 'm') + '_' + i++] = o; });
  rig.meshes = meshes;
  const after = countMeshes(rig.root);
  rig.mergeStats = { before, after };
  return rig.mergeStats;
}
/** bake a STATIC prop group (tree, hut, cloud...) into one mesh per material; the group keeps its transform */
export function mergeStaticGroup(group) {
  mergeRigMeshes({ root: group, joints: { group } });
  return group;
}
function countMeshes(root) { let n = 0; root.traverse((o) => { if (o.isMesh) n++; }); return n; }

/**
 * createPerfGovernor({ renderer, kit, levels, targetFps, onChange })
 *  levels: array of quality settings, best first, e.g.
 *    { dpr: 1.75, ao: true, shadow: 2048, blur: 6 }
 *  call governor.frame(dtSeconds) every frame; apply(level) is called on change.
 */
export function createPerfGovernor({ apply, levels, targetFps = 50, start = 0 }) {
  let level = start, acc = 0, n = 0, cool = 0, good = 0;
  apply(levels[level], level);
  return {
    get level() { return level; },
    get fps() { return n ? Math.round(n / acc) : 0; },
    frame(dt) {
      if (dt <= 0 || dt > 0.5) return; // tab switch / breakpoint
      acc += dt; n++; cool -= dt;
      if (acc < 1.5) return; // judge over 1.5 s windows
      const fps = n / acc; acc = 0; n = 0;
      if (cool > 0) return;
      if (fps < targetFps - 6 && level < levels.length - 1) { level++; good = 0; cool = 2; apply(levels[level], level); }
      else if (fps > targetFps + 8 && level > 0) { if (++good >= 3) { level--; good = 0; cool = 4; apply(levels[level], level); } }
      else good = 0;
    },
    force(l) { level = Math.max(0, Math.min(levels.length - 1, l)); apply(levels[level], level); },
  };
}
