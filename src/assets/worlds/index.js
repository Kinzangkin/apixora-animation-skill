// Every self-contained world. One import + one name in the list = shots, lighting, catalog, validator and PROMPT_AI all know it.
// Create a new one with:  npm run -s new-world -- <id> "Judul"
import future_village from './future_village.js';

export const WORLDS = [
  future_village,
];

/** Shots inherit the world's id as environment, so a world file never repeats it. */
export const WORLD_SHOTS = Object.fromEntries(WORLDS.map((w) => [w.id, Object.fromEntries(Object.entries(w.shots || {}).map(([k, s]) => [k, { environment: w.id, lighting: Object.keys(w.lighting || {})[0] || 'golden_hour', ...s }]))]));
