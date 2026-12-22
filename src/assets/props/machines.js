// Construction machines, all facing +x, standing on y = 0. Static props for props/index.js, moving versions in MESIN.
// Parts and joints: machines_dig.js (excavator), machines_truck.js (dump truck, mixer), machines_crane.js; shared shapes: machines_kit.js.
import { EKSKAVATOR } from './machines_dig.js';
import { DUMP, MOLEN } from './machines_truck.js';
import { CRANE } from './machines_crane.js';

export { ekskavatorSiklus, ekskavatorUjung } from './machines_dig.js';
export { molenCorong, RODA_R } from './machines_truck.js';
export const ekskavator = EKSKAVATOR.prop, dumpTruck = DUMP.prop, trukMolen = MOLEN.prop, craneProyek = CRANE.prop;

/**
 * Moving machines for world.animate(): spread `meshes` into the world, then draw(d, mesh, base, pose). base = mat4 from at().
 *   ekskavator { swing rad (+ = counter-clockwise from above, +x toward -z), boom 0 down..1 up, arm 0 stretched..1 tucked, bucket 0 open..1 curled, load 0..1 }  returns [x, y, z] of the teeth
 *   dump_truck { roll rad (distance / RODA_R), tip 0..1, load 0..1 (default 1) }
 *   truk_molen { roll, spin rad, tuang 0..1 (wet concrete in the chute) }  returns the chute mouth
 *   crane      { swing, hook 0 top..1 ground (>1 goes below, into a pit), jib 0 low..1 steep, ayun rad (rope sway), sling [w, d, h] (four ropes to a load), roll }  returns the hook
 */
export const MESIN = { ekskavator: EKSKAVATOR, dump_truck: DUMP, truk_molen: MOLEN, crane: CRANE };
