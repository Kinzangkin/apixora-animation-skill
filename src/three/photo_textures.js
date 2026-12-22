// Photo-scanned PBR textures from Poly Haven (CC0, https://polyhaven.com) for the REALISTIC
// render style. Each set = albedo (sRGB) + OpenGL normal map + roughness, resized to 512/256 px
// and embedded (≈1.4 MB total). Keys match texture_lib kinds, so a painterly toon texture can be
// swapped for its photo counterpart automatically (render_style.js).
import * as THREE from 'three';
import leafy_grass_diff from '../assets/textures/polyhaven/leafy_grass_diff_512.jpg';
import leafy_grass_nor from '../assets/textures/polyhaven/leafy_grass_nor_512.jpg';
import leafy_grass_rough from '../assets/textures/polyhaven/leafy_grass_rough_256.jpg';
import farm_soil_diff from '../assets/textures/polyhaven/farm_soil_diff_512.jpg';
import farm_soil_nor from '../assets/textures/polyhaven/farm_soil_nor_512.jpg';
import farm_soil_rough from '../assets/textures/polyhaven/farm_soil_rough_256.jpg';
import brown_mud_02_diff from '../assets/textures/polyhaven/brown_mud_02_diff_512.jpg';
import brown_mud_02_nor from '../assets/textures/polyhaven/brown_mud_02_nor_512.jpg';
import brown_mud_02_rough from '../assets/textures/polyhaven/brown_mud_02_rough_256.jpg';
import bamboo_wall_diff from '../assets/textures/polyhaven/bamboo_wall_diff_512.jpg';
import bamboo_wall_nor from '../assets/textures/polyhaven/bamboo_wall_nor_512.jpg';
import bamboo_wall_rough from '../assets/textures/polyhaven/bamboo_wall_rough_256.jpg';
import thatch_roof_angled_diff from '../assets/textures/polyhaven/thatch_roof_angled_diff_512.jpg';
import thatch_roof_angled_nor from '../assets/textures/polyhaven/thatch_roof_angled_nor_512.jpg';
import thatch_roof_angled_rough from '../assets/textures/polyhaven/thatch_roof_angled_rough_256.jpg';
import bark_brown_02_diff from '../assets/textures/polyhaven/bark_brown_02_diff_512.jpg';
import bark_brown_02_nor from '../assets/textures/polyhaven/bark_brown_02_nor_512.jpg';
import bark_brown_02_rough from '../assets/textures/polyhaven/bark_brown_02_rough_256.jpg';
import cotton_jersey_diff from '../assets/textures/polyhaven/cotton_jersey_diff_512.jpg';
import cotton_jersey_nor from '../assets/textures/polyhaven/cotton_jersey_nor_512.jpg';
import cotton_jersey_rough from '../assets/textures/polyhaven/cotton_jersey_rough_256.jpg';
import palm_tree_bark_diff from '../assets/textures/polyhaven/palm_tree_bark_diff_512.jpg';
import palm_tree_bark_nor from '../assets/textures/polyhaven/palm_tree_bark_nor_512.jpg';
import palm_tree_bark_rough from '../assets/textures/polyhaven/palm_tree_bark_rough_256.jpg';
import raw_plank_wall_diff from '../assets/textures/polyhaven/raw_plank_wall_diff_512.jpg';
import raw_plank_wall_nor from '../assets/textures/polyhaven/raw_plank_wall_nor_512.jpg';
import raw_plank_wall_rough from '../assets/textures/polyhaven/raw_plank_wall_rough_256.jpg';
import bamboo_veneer_diff from '../assets/textures/polyhaven/bamboo_veneer_diff_512.jpg';
import bamboo_veneer_nor from '../assets/textures/polyhaven/bamboo_veneer_nor_512.jpg';
import bamboo_veneer_rough from '../assets/textures/polyhaven/bamboo_veneer_rough_256.jpg';

export const PHOTO_SETS = {
  grass: { id: 'leafy_grass', diff: leafy_grass_diff, nor: leafy_grass_nor, rough: leafy_grass_rough },
  soil: { id: 'farm_soil', diff: farm_soil_diff, nor: farm_soil_nor, rough: farm_soil_rough },
  mud: { id: 'brown_mud_02', diff: brown_mud_02_diff, nor: brown_mud_02_nor, rough: brown_mud_02_rough },
  wood: { id: 'bamboo_wall', diff: bamboo_wall_diff, nor: bamboo_wall_nor, rough: bamboo_wall_rough },
  thatch: { id: 'thatch_roof_angled', diff: thatch_roof_angled_diff, nor: thatch_roof_angled_nor, rough: thatch_roof_angled_rough },
  bark: { id: 'bark_brown_02', diff: bark_brown_02_diff, nor: bark_brown_02_nor, rough: bark_brown_02_rough },
  fabric: { id: 'cotton_jersey', diff: cotton_jersey_diff, nor: cotton_jersey_nor, rough: cotton_jersey_rough },
  palm_bark: { id: 'palm_tree_bark', diff: palm_tree_bark_diff, nor: palm_tree_bark_nor, rough: palm_tree_bark_rough },
  planks: { id: 'raw_plank_wall', diff: raw_plank_wall_diff, nor: raw_plank_wall_nor, rough: raw_plank_wall_rough },
  bamboo: { id: 'bamboo_veneer', diff: bamboo_veneer_diff, nor: bamboo_veneer_nor, rough: bamboo_veneer_rough },
};

const loader = new THREE.TextureLoader();
const cache = new Map();
function tex(url, srgb, repeat) {
  const key = url.slice(-40) + repeat.join('x') + srgb;
  if (cache.has(key)) return cache.get(key);
  const t = loader.load(url);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  t.repeat.set(repeat[0], repeat[1]);
  cache.set(key, t);
  return t;
}

/** { map, normalMap, roughnessMap } for a kind (or null if there is no photo set) */
export function photoMaps(kind, repeat = [1, 1]) {
  const s = PHOTO_SETS[kind];
  if (!s) return null;
  return { map: tex(s.diff, true, repeat), normalMap: tex(s.nor, false, repeat), roughnessMap: tex(s.rough, false, repeat), id: s.id };
}
