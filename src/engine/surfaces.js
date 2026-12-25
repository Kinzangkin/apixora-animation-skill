// Surface textures, computed in the shader (no image files). Use one as the 4th value of a material:
//   b.addBevelBox(0, 1, 0, 4, 2, 0.4, [0.5, 0.5, 0.5], [0.9, 0, 0, 'beton'])
// or for everything inside a block:  b.surface('batu', () => { b.addRock(...); });
// 'auto' = wood for brown colours, plain for the rest. Patterns stay subtle on purpose: the shape tells the story, not the texture.
export const SURFACES = ['polos', 'kayu', 'beton', 'batu', 'bata', 'tanah', 'rumput', 'logam', 'plester', 'aspal', 'kulit_kayu', 'sisik'];
/** Marks leaves and grass (b.addLeaf / b.addRibbon): soft leaf light plus wind. Not a texture you can pick by name. */
export const LEAF_ID = 20;
export const WIND_GLSL = `
    uniform float uTime, uWind;
    // s = [how far it may move in metres, phase, -, 20]
    vec3 windAt(vec3 p, vec4 s) {
      if (s.w < 19.5) return p;
      float gust = 0.6 + 0.4 * sin(uTime * 0.7 + p.x * 0.35);
      float a = 0.6 * sin(uTime * 1.7 + p.x * 0.6 + p.z * 0.4 + s.y * 0.3) + 0.4 * sin(uTime * 4.1 + s.y * 6.0);
      return p + vec3(a, -abs(a) * 0.25, a * 0.5) * s.x * gust * uWind;
    }`;

export function surfaceId(name, col) {
  if (!name || name === 'polos') return 0;
  if (name === 'auto') {
    const [r, g, b] = col || [0, 0, 0];
    return r > g * 1.3 && r < g * 2.7 && g > b * 1.3 && r < 0.66 ? 1 : 0;
  }
  const i = SURFACES.indexOf(name);
  if (i < 0) throw new Error(`Permukaan "${name}" tidak ada. Pilihan: ${SURFACES.join(', ')}, auto`);
  return i;
}

// p = position inside the prop in metres (x runs along the grain), n = face normal in the same space.
// Every octave fades out before it gets smaller than a pixel, so distant surfaces never shimmer.
export const SURFACE_GLSL = `
    float sHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
    float sNoise(vec3 x) {
      vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(mix(sHash(i), sHash(i + vec3(1,0,0)), f.x), mix(sHash(i + vec3(0,1,0)), sHash(i + vec3(1,1,0)), f.x), f.y),
                 mix(mix(sHash(i + vec3(0,0,1)), sHash(i + vec3(1,0,1)), f.x), mix(sHash(i + vec3(0,1,1)), sHash(i + vec3(1,1,1)), f.x), f.y), f.z);
    }
    float sOct(vec3 p, float f, float fw) { float k = 1.0 - smoothstep(0.25, 0.8, fw * f); return k <= 0.0 ? 0.0 : (sNoise(p * f + 31.7) - 0.5) * k; }
    // returns (height in metres * 100, albedo variation)
    vec2 surfaceAt(int id, vec3 p, vec3 n, float fw) {
      if (id == 1) { vec3 q = abs(n.x) > 0.8 ? vec3(p.z * 0.07, p.y, p.x) : vec3(p.x * 0.07, p.yz); float g = sOct(q, 26.0, fw) * 0.9 + sOct(q, 9.0, fw) * 0.8; return vec2(g * 0.35, g * 0.55); }
      if (id == 2) { float a = sOct(p, 1.3, fw), b = sOct(p, 7.0, fw), c = sOct(p, 34.0, fw); float pore = smoothstep(0.30, 0.46, sOct(p, 38.0, fw));
        return vec2(b * 0.35 + c * 0.25 - pore * 0.35, a * 0.34 + b * 0.16 + c * 0.12 - pore * 0.16); }
      if (id == 3) { float a = sOct(p, 3.0, fw), b = sOct(p, 11.0, fw), c = sOct(p, 32.0, fw); return vec2(a * 1.2 + b * 0.8 + c * 0.35, a * 0.34 + b * 0.26 + c * 0.18); }
      if (id == 4) { vec3 an = abs(n); vec2 u = an.y > 0.7 ? p.xz : an.x > an.z ? p.zy : p.xy;
        u /= vec2(0.30, 0.105); float row = floor(u.y); u.x += mod(row, 2.0) * 0.5; vec2 f = abs(fract(u) - 0.5);
        float aa = fw / 0.105, m = smoothstep(0.42 - aa, 0.46 + aa, max(f.y, f.x * 1.0 + 0.03)), k = 1.0 - smoothstep(0.3, 0.9, aa);
        return vec2((-m * 1.0 + sOct(p, 30.0, fw) * 0.3) * k, ((sHash(vec3(floor(u), 3.0)) - 0.5) * 0.45 * (1.0 - m) + m * 0.38) * k + sOct(p, 12.0, fw) * 0.2); }
      if (id == 5) { float a = sOct(p, 1.7, fw), b = sOct(p, 8.0, fw), c = sOct(p, 27.0, fw); return vec2(a * 1.5 + b * 1.6 + c * 0.7, a * 0.40 + b * 0.42 + c * 0.34); }
      if (id == 6) { float a = sOct(p, 0.55, fw), b = sOct(p, 2.6, fw), c = sOct(vec3(p.x, p.y, p.z * 0.4), 30.0, fw); return vec2(b * 0.8 + c * 0.9, a * 0.42 + b * 0.24 + c * 0.42); }
      if (id == 7) { float a = sOct(p, 2.0, fw), g = sOct(vec3(p.x * 0.04, p.yz), 60.0, fw); return vec2(g * 0.05, a * 0.16 + g * 0.18); }
      if (id == 8) { float a = sOct(p, 1.1, fw), b = sOct(p, 13.0, fw); return vec2(b * 0.4, a * 0.20 + b * 0.09); }
      if (id == 9) { float a = sOct(p, 0.9, fw), c = sOct(p, 42.0, fw); return vec2(c * 0.5, a * 0.26 + c * 0.40); }
      if (id == 10) { // bark: long broken ridges along the branch
        vec3 q = vec3(p.x * 0.16, p.yz); float w = sOct(p, 5.0, fw) * 0.05; float g = sOct(q + w, 24.0, fw), h = sOct(q + w, 55.0, fw), a = sOct(p, 2.2, fw);
        float crack = smoothstep(0.05, 0.32, -g); return vec2(g * 2.2 + h * 0.7 - crack * 0.8, a * 0.30 + g * 0.55 + h * 0.25 - crack * 0.30); }
      if (id == 11) { // reptile skin: round beads with dark seams
        float f = 88.0, k = 1.0 - smoothstep(0.22, 0.75, fw * f), a = sOct(p, 9.0, fw); if (k <= 0.0) return vec2(0.0, a * 0.3);
        vec3 q = p * f, c = floor(q); float d1 = 9.0, d2 = 9.0, id2 = 0.0;
        for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) { vec3 g = c + vec3(x, y, z); float h = sHash(g); vec3 o = g + 0.5 + 0.34 * (vec3(h, sHash(g + 3.1), sHash(g + 7.7)) * 2.0 - 1.0) - q; float d = dot(o, o); if (d < d1) { d2 = d1; d1 = d; id2 = h; } else if (d < d2) d2 = d; }
        float tepi = smoothstep(0.02, 0.30, sqrt(d2) - sqrt(d1)); return vec2(tepi * 0.5 * k, a * 0.3 + ((tepi - 0.8) * 0.52 + (id2 - 0.5) * 0.30) * k); }
      return vec2(0.0);
    }`;
