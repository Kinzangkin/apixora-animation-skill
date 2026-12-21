// Aggregator for all proven shot packs: environment + light + camera + framing.
// Add new world packs under src/assets/packs/<pack>/shots.js and register them here.
import { GENERIC_SHOTS } from './packs/generic/shots.js';
import { LIGHTHOUSE_SHOTS } from './packs/lighthouse/shots.js';

export const SHOT_PACKS = {
  generic: GENERIC_SHOTS,
  lighthouse: LIGHTHOUSE_SHOTS,
};

export const SHOTS = Object.assign({}, ...Object.values(SHOT_PACKS));
