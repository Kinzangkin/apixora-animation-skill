// Generic reusable framing templates (world-agnostic archetypes + city_street defaults).
// Override `environment`, `lighting`, or `character` in any storyboard scene to reuse these framings anywhere.
export const GENERIC_SHOTS = {
  city_establish: {
    desc: 'jauh; jalanan kota hidup dengan mobil & NPC, kamera dorong masuk',
    environment: 'city_street',
    lighting: 'golden_hour',
    camera: { from: [-2.8, 2.2, 10.5], to: [-0.8, 1.8, 7.6], lookFrom: [0, 1.8, 0], lookTo: [0, 1.5, 1.5], lensMm: 32 },
    showCharacter: false,
  },
  city_hero_ms: {
    desc: 'sedang; tokoh di trotoar kota, cocok untuk dialog atau narasi pembuka',
    environment: 'city_street',
    lighting: 'golden_hour',
    camera: { from: [-0.55, 1.5, 6.8], to: [-0.25, 1.5, 6.1], lookFrom: [-0.15, 1.38, 2.6], lookTo: [-0.15, 1.38, 2.6], lensMm: 50 },
    heroPosition: [-0.25, 0.056, 2.6],
    mood: 'talking',
  },
  city_hero_cu: {
    desc: 'dekat; close-up emosi tokoh di kota dengan bokeh lembut',
    environment: 'city_street',
    lighting: 'golden_hour',
    camera: { from: [-0.35, 1.46, 5.1], to: [-0.2, 1.46, 4.7], lookFrom: [-0.22, 1.38, 2.6], lookTo: [-0.22, 1.38, 2.6], lensMm: 68 },
    heroPosition: [-0.25, 0.056, 2.6],
    mood: 'idle',
  },
  city_ots_back: {
    desc: 'sedang; over-the-shoulder dari belakang tokoh menghadap pemandangan',
    environment: 'city_street',
    lighting: 'neon_night',
    camera: { from: [0.55, 1.55, 5.4], to: [0.35, 1.62, 4.8], lookFrom: [-0.15, 1.45, 0.8], lookTo: [-0.1, 1.55, 0.4], lensMm: 44 },
    heroPosition: [-0.35, 0.056, 2.6],
    characterProps: { facing: 'back' },
    mood: 'idle',
  },
};
