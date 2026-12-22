// Kept as an import path only. The hero is now an entry in people.js, drawn by the jointed person_rig.js
// (poses, acting, side and back views). LESSON #069.
import { PEOPLE } from './people.js';
import { drawPerson } from './person_rig.js';
export const drawHeroStreetwear = (ctx, t, mood, props, talk) => drawPerson(ctx, t, mood, { ...PEOPLE.hero_streetwear, ...props }, talk);
