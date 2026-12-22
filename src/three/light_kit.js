// Light kit for the three.js toon world (reference: "Three Wishes" light kit).
// Four rules, applied together by one preset:
//   1. light on the WHOLE character + coloured rim OUTSIDE the ink  (rimUniforms)
//   2. violet shadows instead of grey                                (hemi fill + shadowTint)
//   3. glow that keeps its colour                                    (HDR emissive + UnrealBloom)
//   4. surfaces mirror the lights                                    (water sun/lantern glints)
// Presets: 'day', 'dusk', 'night'. Switching lerps every value (no hard pop).
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { skyUniforms, waterUniforms, shadowTint, shadowMaterials, toonUniforms } from './toon_kit.js';
import { rimUniforms } from './paper_puppet.js';

const C = (hex, k = 1) => new THREE.Color(hex).multiplyScalar(k);
const V = (x, y, z) => new THREE.Vector3(x, y, z).normalize();

export const LIGHT_PRESETS = {
  day: {
    keyColor: C('#fff0d2'), keyIntensity: 2.9, keyDir: V(0.7, 0.6, 0.4),
    fillSky: C('#b7adff'), fillGround: C('#86ad6e'), fillIntensity: 0.75,      // violet-ish sky fill
    backColor: C('#bfe0ff'), backIntensity: 0.6,
    shadow: C('#4b38a0'), shadowOpacity: 0.36,
    rimColor: C('#ffd890', 1.6), rimBase: 0.5, rimBack: 0.6, rimDir: V(0.75, 0.55, -0.2),
    skyTop: C('#4f9fe8'), skyHor: C('#d4efff'), skyGround: C('#bfe3c0'), sunColor: C('#fff1c9', 1.8), sunSize: 0.997, stars: 0,
    fog: C('#d4efff'), fogNear: 24, fogFar: 95,
    waterDeep: C('#3d8fb8'), waterShallow: C('#7cc9dd'), waterSky: C('#d6f1ff'), waterSun: C('#fff1c9', 2.2), foam: C('#f4fbff'),
    shadeTint: C('#b4a6f2'), litTint: C('#fff4e2'), sheen: C('#fff0cc'), sheenAmt: 0.32, bounce: C('#9cc46a'),
    lantern: 0, fireflies: 0,
    bloom: 0.32, bloomRadius: 0.45, bloomThreshold: 0.95,
  },
  dusk: {
    keyColor: C('#ff9a66'), keyIntensity: 2.6, keyDir: V(0.85, 0.22, -0.48),     // low sun from the side/back
    fillSky: C('#a48cf5'), fillGround: C('#7b5a86'), fillIntensity: 0.95,
    backColor: C('#ff7fb0'), backIntensity: 0.55,
    shadow: C('#3b2275'), shadowOpacity: 0.42,
    rimColor: C('#ffa24d', 1.7), rimBase: 0.8, rimBack: 0.8, rimDir: V(0.85, 0.22, -0.48),
    skyTop: C('#4d3f93'), skyHor: C('#ffb08a'), skyGround: C('#a97a8a'), sunColor: C('#ffb36b', 2.4), sunSize: 0.996, stars: 0,
    fog: C('#e6a48f'), fogNear: 18, fogFar: 85,
    waterDeep: C('#4b4a92'), waterShallow: C('#b57aa6'), waterSky: C('#ffbf9c'), waterSun: C('#ffb36b', 2.8), foam: C('#ffe3d6'),
    shadeTint: C('#a888d8'), litTint: C('#ffe0c4'), sheen: C('#ffae6a'), sheenAmt: 0.5, bounce: C('#b07a8a'),
    lantern: 0.6, fireflies: 0.5,
    bloom: 0.45, bloomRadius: 0.5, bloomThreshold: 0.92,
  },
  night: {
    keyColor: C('#9fb0ff'), keyIntensity: 0.9, keyDir: V(-0.45, 0.55, -0.7),    // moon from behind
    fillSky: C('#5a50c8'), fillGround: C('#221c44'), fillIntensity: 0.6,
    backColor: C('#ffad5a'), backIntensity: 0.45,                                    // warm lamp side
    shadow: C('#1d1550'), shadowOpacity: 0.5,
    rimColor: C('#ff9a3c', 1.7), rimBase: 0.8, rimBack: 0.8, rimDir: V(-0.6, 0.35, -0.7), // lamp behind -> strong orange rim
    skyTop: C('#090d2b'), skyHor: C('#2b3574'), skyGround: C('#1c2040'), sunColor: C('#e9eeff', 1.7), sunSize: 0.9985, stars: 1,
    fog: C('#1e2552'), fogNear: 14, fogFar: 70,
    waterDeep: C('#141a4a'), waterShallow: C('#2b3a7a'), waterSky: C('#3a4a92'), waterSun: C('#cfd8ff', 1.6), foam: C('#8fa0e0'),
    shadeTint: C('#7f80d8'), litTint: C('#dfe6ff'), sheen: C('#ffad5a'), sheenAmt: 0.55, bounce: C('#40406e'),
    lantern: 1.0, fireflies: 1,
    bloom: 0.55, bloomRadius: 0.5, bloomThreshold: 0.9,
  },
};

function lerpValue(cur, tgt, k) {
  if (cur.isColor || cur.isVector3) return cur.lerp(tgt, k);
  return cur + (tgt - cur) * k;
}
function clonePreset(p) {
  const o = {};
  for (const [k, v] of Object.entries(p)) o[k] = v && v.clone ? v.clone() : v;
  return o;
}

/**
 * createLightKit({ renderer, scene, camera, world, shadowCenter })
 * world: handles from buildPaddyToon (sun, hemi, rim, lantern, fireflies)
 */
export function createLightKit({ renderer, scene, camera, world, shadowCenter = new THREE.Vector3(0, 0, -3), quality = 'high' }) {
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const size = renderer.getSize(new THREE.Vector2());
  // ambient occlusion (realistic mode only): contact darkening in creases, under the hat, at feet
  const gtao = new GTAOPass(scene, camera, size.x, size.y);
  gtao.enabled = false; gtao.blendIntensity = 0.9;
  gtao.updateGtaoMaterial({ radius: 0.35, distanceExponent: 1.5, thickness: 1.2, scale: 1.0 });
  composer.addPass(gtao);
  const bloom = new UnrealBloomPass(new THREE.Vector2(size.x / 2, size.y / 2), 0.3, 0.45, 0.95);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  let cur = clonePreset(LIGHT_PRESETS.day), target = LIGHT_PRESETS.day, name = 'day';
  const lanternWorld = new THREE.Vector3();
  // realism 0 = toon look, 1 = realistic (lerped like the presets)
  let realism = 0, realismTarget = 0, envDirty = true, envTimer = 0;
  const WHITE = new THREE.Color(1, 1, 1), REAL_SHADOW = new THREE.Color('#1c1f2a');
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  const skyMesh = scene.children.find((o) => o.material && o.material.uniforms === skyUniforms);
  if (skyMesh) envScene.add(new THREE.Mesh(skyMesh.geometry, skyMesh.material));
  let envRT = null;
  function rebuildEnv() {
    if (!skyMesh) return;
    if (envRT) envRT.dispose();
    envRT = pmrem.fromScene(envScene, 0, 0.1, 1000);
    envDirty = false;
  }
  const _t = new THREE.Color();

  function push() {
    const { sun, hemi, rim, lantern, fireflies } = world;
    const r = realism;
    sun.color.copy(cur.keyColor); sun.intensity = cur.keyIntensity * (1 + 0.35 * r);
    sun.target.position.copy(shadowCenter);
    sun.position.copy(shadowCenter).addScaledVector(cur.keyDir, 35);
    hemi.color.copy(cur.fillSky); hemi.groundColor.copy(cur.fillGround); hemi.intensity = cur.fillIntensity * (1 - 0.85 * r);
    scene.environment = r > 0.01 && envRT ? envRT.texture : null;
    scene.environmentIntensity = 0.45 * r;
    rim.color.copy(cur.backColor); rim.intensity = cur.backIntensity;
    rim.position.copy(cur.rimDir).multiplyScalar(-10).setY(6); // back light opposite the rim side
    shadowTint.copy(cur.shadow).lerp(REAL_SHADOW, r);
    // realistic: no hue-shifted painted shading (neutral tints), no sheen; bounce stays (acts like GI)
    toonUniforms.uShadeTint.value.copy(cur.shadeTint).lerp(WHITE, r); toonUniforms.uLitTint.value.copy(cur.litTint).lerp(WHITE, r);
    toonUniforms.uSheen.value.copy(cur.sheen); toonUniforms.uSheenAmt.value = cur.sheenAmt * (1 - r); toonUniforms.uBounce.value.copy(cur.bounce);
    shadowMaterials.forEach((m) => { m.color.copy(shadowTint); if (m.isShadowMaterial) m.opacity = Math.min(0.85, cur.shadowOpacity * (1 + 0.7 * r)); });
    rimUniforms.uRimColor.value.copy(cur.rimColor); rimUniforms.uRimBase.value = cur.rimBase * (1 - r); rimUniforms.uRimBack.value = cur.rimBack * (1 - r);
    waterUniforms.uRealism.value = r;
    rimUniforms.uKeyDir.value.copy(cur.rimDir);
    skyUniforms.uTop.value.copy(cur.skyTop); skyUniforms.uHor.value.copy(cur.skyHor); skyUniforms.uGround.value.copy(cur.skyGround);
    skyUniforms.uSun.value.copy(cur.keyDir); skyUniforms.uSunColor.value.copy(cur.sunColor); skyUniforms.uSunSize.value = cur.sunSize; skyUniforms.uStars.value = cur.stars;
    scene.fog.color.copy(cur.fog); scene.fog.near = cur.fogNear; scene.fog.far = cur.fogFar; scene.background.copy(cur.fog);
    waterUniforms.uDeep.value.copy(cur.waterDeep); waterUniforms.uShallow.value.copy(cur.waterShallow); waterUniforms.uSky.value.copy(cur.waterSky);
    waterUniforms.uSunDir.value.copy(cur.keyDir); waterUniforms.uSunColor.value.copy(cur.waterSun); waterUniforms.uFoamColor.value.copy(cur.foam);
    // lantern: HDR glass (bloom keeps it orange, not white), warm point light, glint on the water
    lantern.glass.color.setRGB(0.25 + 1.5 * cur.lantern, 0.15 + 0.7 * cur.lantern, 0.05 + 0.15 * cur.lantern);
    lantern.light.intensity = cur.lantern * 2.2;
    lantern.mesh.getWorldPosition(lanternWorld);
    waterUniforms.uLampPos.value.copy(lanternWorld);
    waterUniforms.uLampColor.value.setRGB(2.4, 1.2, 0.35).multiplyScalar(cur.lantern);
    fireflies.opacity = cur.fireflies;
    bloom.strength = cur.bloom * (1 - 0.45 * r); bloom.radius = cur.bloomRadius; bloom.threshold = cur.bloomThreshold + 0.3 * r;
    gtao.enabled = r > 0.5 && aoAllowed;
  }
  push();
  // the full lerp + uniform push only runs while a preset/realism change is settling
  let busy = 0, aoAllowed = true;
  const camDir = new THREE.Vector3();

  return {
    composer, bloom,
    get preset() { return name; },
    apply(presetName, instant = false) {
      name = presetName; target = LIGHT_PRESETS[presetName]; envDirty = true; envTimer = 0; busy = 5;
      if (instant) { cur = clonePreset(target); if (realismTarget > 0) rebuildEnv(); push(); }
    },
    /** 0..1: toon -> realistic (PBR + env light + AO, neutral shadows) */
    setRealism(v, instant = false) { realismTarget = v; envDirty = true; busy = 5; if (instant) { realism = v; if (v > 0) rebuildEnv(); push(); } },
    get realism() { return realismTarget; },
    /** quality governor: allow/forbid ambient occlusion */
    setAO(on) { aoAllowed = on; gtao.enabled = realism > 0.5 && aoAllowed; },
    update(dt) {
      rimUniforms.uCamDir.value.copy(camera.getWorldDirection(camDir).negate());
      if (busy <= 0) { // settled: only the per-frame bits (swinging lantern glint)
        world.lantern.mesh.getWorldPosition(lanternWorld); waterUniforms.uLampPos.value.copy(lanternWorld);
        return;
      }
      busy -= dt;
      const k = Math.min(1, dt * 2.2);
      for (const key of Object.keys(cur)) cur[key] = lerpValue(cur[key], target[key], k);
      realism += (realismTarget - realism) * Math.min(1, dt * 3);
      if (Math.abs(realismTarget - realism) < 0.002) realism = realismTarget;
      // the sky changes while a preset lerps: re-bake the environment light now and then
      envTimer += dt;
      if (realismTarget > 0 && envDirty && envTimer > 0.4) { rebuildEnv(); envTimer = 0; envDirty = cur.keyIntensity !== target.keyIntensity && Math.abs(cur.keyIntensity - target.keyIntensity) > 0.01; }
      push();
    },
    setSize(w, h) { composer.setSize(w, h); bloom.setSize(w / 2, h / 2); gtao.setSize(w, h); },
    gtao,
    render() { composer.render(); },
  };
}
