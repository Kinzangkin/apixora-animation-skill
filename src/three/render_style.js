// Render style switch for the toon world: 'toon' (cel shading + ink) or 'realistic'
// (physically based MeshStandardMaterial, ACES tone mapping, sky environment light, AO, no ink).
// The same scene/assets are used: materials are swapped in place (and swapped back), keeping
// colour, textures, vertex colours, transparency and shader patches (wind, sanitizer, bounce).
import * as THREE from 'three';
import { photoMaps } from './photo_textures.js';

const ROUGH = { default: 0.88 };
// how much of the toon colour tints the photo albedo: white/grey photos (cotton) take the full
// colour, green/brown photos only a hint (otherwise they go muddy/dark)
const KIND_TINT = { grass: 0.62, fabric: 1, denim: 1, thatch: 0.5, bamboo: 0.35, soil: 0.35, mud: 0.3, wood: 0.3, bark: 0.3, palm_bark: 0.3, planks: 0.3 };

function toStandard(m) {
  if (m.userData.std) return m.userData.std;
  const s = new THREE.MeshStandardMaterial({
    color: m.color.clone(), map: m.map, vertexColors: m.vertexColors, side: m.side,
    transparent: m.transparent, opacity: m.opacity, depthWrite: m.depthWrite, alphaTest: m.alphaTest,
    emissive: m.emissive ? m.emissive.clone() : undefined, emissiveMap: m.emissiveMap,
    roughness: m.userData.roughness ?? ROUGH.default, metalness: 0,
    polygonOffset: m.polygonOffset, polygonOffsetFactor: m.polygonOffsetFactor, polygonOffsetUnits: m.polygonOffsetUnits,
  });
  s.name = m.name;
  // photo-scanned PBR maps (Poly Haven) replace the painterly toon texture of the same kind
  const kind = m.userData.photo || (m.map && m.map.name && m.map.name.startsWith('tex_') ? m.map.name.slice(4) : null);
  const ph = kind ? photoMaps(kind, m.map ? [m.map.repeat.x, m.map.repeat.y] : [1, 1]) : null;
  if (ph) {
    s.map = ph.map; s.normalMap = ph.normalMap; s.roughnessMap = ph.roughnessMap; s.roughness = 1;
    s.normalScale.set(0.9, 0.9);
    // the photo already carries the colour: keep only a hint of the toon hue
    s.color.set(1, 1, 1).lerp(m.color, m.userData.photoTint ?? KIND_TINT[kind] ?? 0.3);
    s.userData.photoId = ph.id;
  }
  if (m.onBeforeCompile) s.onBeforeCompile = m.onBeforeCompile;           // wind sway, NaN sanitizer, bounce
  if (m.customProgramCacheKey) s.customProgramCacheKey = () => 'std-' + m.customProgramCacheKey();
  s.userData.toon = m;
  m.userData.std = s;
  return s;
}

function swapMaterial(mesh, toReal) {
  const conv = (m) => {
    if (!m) return m;
    if (toReal && m.isMeshToonMaterial) {
      const s = toStandard(m);
      s.opacity = m.opacity; s.transparent = m.transparent; if (!s.userData.photoId) s.color.copy(m.color); // keep live values (blur ghosts, tints)
      return s;
    }
    if (!toReal && m.isMeshStandardMaterial && m.userData.toon) {
      const t = m.userData.toon; t.opacity = m.opacity; return t;
    }
    return m;
  };
  mesh.material = Array.isArray(mesh.material) ? mesh.material.map(conv) : conv(mesh.material);
}

/**
 * createRenderStyle({ renderer, scene, kit })
 *   set('toon' | 'realistic')  — swap materials, ink, tone mapping; kit lerps the lighting
 *   refresh()                  — call after adding new objects (e.g. a character swap)
 */
export function createRenderStyle({ renderer, scene, kit }) {
  let mode = 'toon';
  function apply() {
    const real = mode === 'realistic';
    scene.traverse((o) => {
      if (o.userData.isHull) o.visible = !real;                 // ink outlines
      if (o.name && o.name.endsWith('_rim')) o.visible = !real; // paper-puppet rim light band
      if (o.isMesh || o.isInstancedMesh) swapMaterial(o, real);
    });
  }
  return {
    get mode() { return mode; },
    set(next, instant = false) {
      mode = next;
      const real = mode === 'realistic';
      // Khronos PBR Neutral keeps hue/saturation (ACES washed the greens out to pastel)
      renderer.toneMapping = real ? THREE.NeutralToneMapping : THREE.NoToneMapping;
      renderer.toneMappingExposure = real ? 0.82 : 1;
      kit.setRealism(real ? 1 : 0, instant);
      apply();
    },
    refresh() { apply(); },
  };
}
