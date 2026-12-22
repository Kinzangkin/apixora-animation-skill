// Captions never cover the subject. For every caption the film is simulated once (no rendering), the
// subject's on-screen box is measured over the caption's whole lifetime, and the caption gets the slot
// (bottom / top, both outside the platform UI zones) that covers it least. Deterministic, so the preview
// and the MP4 place every caption the same way. Re-plan when the format (aspect) changes.
import * as THREE from 'three';

// caption slots as fractions of the stage, per orientation; the order is the preference
export const CAPTION_SLOTS = {
  portrait: [{ id: 'bottom', bottom: 0.205 }, { id: 'top', top: 0.095 }],   // TikTok/Reels: tabs top 8%, UI bottom 20%
  landscape: [{ id: 'bottom', bottom: 0.06 }, { id: 'top', top: 0.06 }],    // YouTube subtitles low
  square: [{ id: 'bottom', bottom: 0.08 }, { id: 'top', top: 0.07 }],
};

const _b = new THREE.Box3(), _v = new THREE.Vector3();
const shown = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
/** on-screen box of the VISIBLE meshes of objects (per-mesh projection: tighter than one world box),
 *  fractions of the view (x right, y down), padded */
export function screenRect(objects, camera, pad = 0.015) {
  let x0 = 1, y0 = 1, x1 = 0, y1 = 0, any = false;
  for (const root of [].concat(objects)) {
    root.traverse((m) => {
      if (!m.isMesh || !m.geometry || !shown(m)) return;
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      _b.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld);
      for (let i = 0; i < 8; i++) {
        _v.set(i & 1 ? _b.max.x : _b.min.x, i & 2 ? _b.max.y : _b.min.y, i & 4 ? _b.max.z : _b.min.z).project(camera);
        if (_v.z > 1) continue; any = true;
        const x = (_v.x + 1) / 2, y = (1 - _v.y) / 2;
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      }
    });
  }
  return any ? { x0: x0 - pad, y0: y0 - pad, x1: x1 + pad, y1: y1 + pad } : null;
}

/** caption box for a slot; size = the bubble's measured size as fractions of the stage */
export function slotRect(slot, w, h) {
  const x0 = 0.5 - w / 2, x1 = 0.5 + w / 2;
  return slot.bottom != null ? { x0, x1, y0: 1 - slot.bottom - h, y1: 1 - slot.bottom } : { x0, x1, y0: slot.top, y1: slot.top + h };
}

/** share of the caption box that covers the subject box (0 = clear, 1 = fully on top of it) */
export function coverage(cap, subj) {
  if (!subj) return 0;
  const ix = Math.max(0, Math.min(cap.x1, subj.x1) - Math.max(cap.x0, subj.x0));
  const iy = Math.max(0, Math.min(cap.y1, subj.y1) - Math.max(cap.y0, subj.y0));
  return (ix * iy) / Math.max(1e-6, (cap.x1 - cap.x0) * (cap.y1 - cap.y0));
}

/** put the caption element in a slot */
export function applySlot(el, slot) {
  el.style.top = slot.top != null ? `${slot.top * 100}%` : 'auto';
  el.style.bottom = slot.bottom != null ? `${slot.bottom * 100}%` : 'auto';
  el.dataset.slot = slot.id;
}
