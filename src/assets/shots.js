// Aggregator for all proven shot packs: environment + light + camera + framing.
// Shots of a new world live inside its own file (src/assets/worlds/<id>.js) and arrive through WORLD_SHOTS.
import { GENERIC_SHOTS } from './packs/generic/shots.js';
import { LIGHTHOUSE_SHOTS } from './packs/lighthouse/shots.js';
import { WORLD_SHOTS } from './worlds/index.js';

export const SHOT_PACKS = {
  generic: GENERIC_SHOTS,
  lighthouse: LIGHTHOUSE_SHOTS,
  ...WORLD_SHOTS,
};

export const SHOTS = Object.assign({}, ...Object.values(SHOT_PACKS));
