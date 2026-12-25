// Turns one world file (see _template.js) into an environment for the renderer. You never need to edit this.
import { createMeshBuilder, mat4 } from '../../engine/math.js';
import { place } from '../props/index.js';
import { createLife, xform } from '../props/life.js';

/** Matrix for a moving mesh: rx/ry/rz rotate, s scales. rz spins like a windmill, ry turns around. */
export const at = (x, y, z, o = {}) => xform([x, y, z], o);

export function createWorld(gl, w) {
  const one = (fn) => { const b = createMeshBuilder(gl); fn(b, place); return b.build(); };
  const world = one(w.build), life = createLife(gl), mesh = {};
  for (const [k, fn] of Object.entries(w.meshes || {})) mesh[k] = one(fn);
  const still = Object.fromEntries(Object.keys(life).map((k) => [k, () => {}])); // light and particles cast no shadow
  const noGlow = (d) => (m, model, o = {}) => { if (!o.glow && !o.kaca) d(m, model, o); };
  return {
    meta: { id: w.id, groundY: w.groundY ?? 0.06, freeHeight: Boolean(w.freeHeight), snowFrom: w.snowFrom, far: w.far, safeZone: w.safeZone || { xMin: -3.2, xMax: 3.2, zMin: 1.9, zMax: 4.2 }, lampPositions: fourLamps(w.lamps), crowd: w.crowd || [] },
    ...(w.getLamps && { getLamps: (t, p) => fourLamps(w.getLamps(t, p)) }),
    render(draw, t, speed, isShadowPass, p = {}) {
      draw(world, mat4.identity());
      const d = isShadowPass ? noGlow(draw) : draw;
      w.animate?.({ draw: d, mesh, life: isShadowPass ? still : life, t, speed, p, shadow: isShadowPass, at });
    },
  };
}
/** The shader always reads exactly 4 lamps; unused ones get zero intensity. */
const fourLamps = (l = []) => [...l, ...Array(4).fill([0, -50, 0, 0])].slice(0, 4);
