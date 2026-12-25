// Core 2.5D WebGL2 Studio Renderer
// Implements all visual standards from knowledge/STYLE_GUIDE.md & knowledge/LESSONS_LEARNED.md:
// - 8-tap Poisson PCF soft shadows (2048 map) + sun-facing 2D silhouette shadow casters
// - Grounded dual-foot Contact AO (zero floating)
// - Dynamic cylindrical 3D directional shading + rim-pop on 2D characters
// - HDR RGBA16F buffer + 4x MSAA, additive glow, 4 local lights that also light the characters
// - GPU Depth of Field (Bokeh) + ACES Filmic + Vibrance/Contrast grading

import { SURFACE_GLSL, WIND_GLSL } from './surfaces.js';
import { mat4 } from './math.js';
import { evaluateCinematicCamera } from './camera.js';
import { getLighting, withoutSun } from '../assets/lighting/presets.js';
import { drawBori, BORI_POSES } from '../assets/characters/bori.js';
import { PEOPLE } from '../assets/characters/people.js';
import { drawPerson, PERSON_DEFAULTS, PERSON_POSES } from '../assets/characters/person_rig.js';
import { drawElderKeeper, ELDER_POSES } from '../assets/characters/elder_keeper.js';
import { drawProperNpc } from '../assets/characters/npc_villagers.js';
import { DEFAULT_URBAN_NPCS, drawUrbanNpcAtlas } from '../assets/characters/npc_pack_urban.js';
import { createCityStreetEnvironment, clampToSafeZone } from '../assets/environments/city_street.js';
import { createLighthouseCoastEnvironment } from '../assets/environments/lighthouse_coast.js';
import { createLanternRoomEnvironment } from '../assets/environments/lantern_room.js';
import { createCoastalVillageEnvironment } from '../assets/environments/coastal_village.js';
import { createSpiralStairsEnvironment } from '../assets/environments/spiral_stairs.js';
import { WORLDS } from '../assets/worlds/index.js';
import { createWorld } from '../assets/worlds/world.js';
import { createRicePaddyEnvironment } from '../assets/environments/rice_paddy.js';
import { drawFarmer } from '../assets/characters/farmer_darmo.js';

// New worlds register themselves through src/assets/worlds/index.js, new characters through people.js. Nothing to add here.
export const ENVIRONMENTS = {
  city_street: createCityStreetEnvironment,
  lighthouse_coast: createLighthouseCoastEnvironment,
  lantern_room: createLanternRoomEnvironment,
  coastal_village: createCoastalVillageEnvironment,
  spiral_stairs: createSpiralStairsEnvironment,
  ...Object.fromEntries(WORLDS.map((w) => [w.id, (gl) => createWorld(gl, w)])),
  rice_paddy: createRicePaddyEnvironment,
};
export const CHARACTERS = {
  elder_keeper: drawElderKeeper,
  ...Object.fromEntries(Object.entries(PEOPLE).map(([id, look]) => [id, (ctx, t, mood, props, talk) => drawPerson(ctx, t, mood, { ...look, ...props }, talk)])),
  farmer_darmo: drawFarmer,
  bori: drawBori,
};
export const CHARACTER_POSES = {
  elder_keeper: ELDER_POSES,
  ...Object.fromEntries(Object.keys(PEOPLE).map((id) => [id, PERSON_POSES])),
  bori: BORI_POSES,
};
/** sceneProps every environment understands, and the extra ones each environment reads. The validator rejects anything else. */
export const GLOBAL_SCENE_PROPS = ['lightScale', 'lampGlowScale', 'lightning', 'strike', 'crowd', 'wind', 'dark', 'snow', 'emissiveScale', 'stars'];
const COAST = ['lampPower', 'rainIntensity', 'fireflyCount', 'fireflyGather', 'fly', 'shards'];
export const ENV_SCENE_PROPS = {
  city_street: [],
  lighthouse_coast: [...COAST, 'postLantern', 'beamSpeed', 'stream', 'glitter'],
  lantern_room: [...COAST, 'matchLight', 'sparkAt'],
  coastal_village: ['villagers', 'fireflyCount'],
  spiral_stairs: ['climb'],
  ...Object.fromEntries(WORLDS.map((w) => [w.id, w.sceneProps || []])),
};
function lookup(table, id, kind) {
  if (!table[id]) throw new Error(`Unknown ${kind} "${id}". Available: ${Object.keys(table).join(', ')}`);
  return table[id];
}

function compileShader(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
  return s;
}

function createProgram(gl, vsSrc, fsSrc) {
  const p = gl.createProgram();
  gl.attachShader(p, compileShader(gl, gl.VERTEX_SHADER, vsSrc));
  gl.attachShader(p, compileShader(gl, gl.FRAGMENT_SHADER, fsSrc));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  return p;
}

function makeQuadVAO(gl, halfW, h) {
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const data = new Float32Array([
    -halfW, 0, 0, 0, 0, 1, 0, 1,
     halfW, 0, 0, 0, 0, 1, 1, 1,
     halfW, h, 0, 0, 0, 1, 1, 0,
    -halfW, h, 0, 0, 0, 1, 0, 0,
  ]);
  const vbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 8 * 4, 0);
  gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 8 * 4, 6 * 4);
  const ebo = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ebo);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array([0, 1, 2, 0, 2, 3]), gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  return vao;
}

export function createStudioRenderer(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: true });
  if (!gl) throw new Error('WebGL2 is required');

  const hdr = !!gl.getExtension('EXT_color_buffer_float');
  let W = canvas.width, H = canvas.height; // setSize() may shrink them in the preview; the shape (W / H) never changes

  const shadowProg = createProgram(gl,
    `#version 300 es
    layout(location = 0) in vec3 aPos;
    layout(location = 2) in vec2 aUv;
    layout(location = 5) in vec4 aSurf;
    uniform mat4 uLightVP;
    uniform mat4 uModel;
    uniform vec4 uUvRect;
    out vec2 vUv;
    ${WIND_GLSL}
    void main() {
      vUv = aUv * uUvRect.zw + uUvRect.xy;
      gl_Position = uLightVP * vec4(windAt((uModel * vec4(aPos, 1.0)).xyz, aSurf), 1.0);
    }`,
    `#version 300 es
    precision highp float;
    in vec2 vUv;
    uniform int uUseAlphaTex;
    uniform sampler2D uTex;
    void main() {
      if (uUseAlphaTex == 1 && texture(uTex, vUv).a < 0.35) discard;
    }`
  );

  const sceneProg = createProgram(gl,
    `#version 300 es
    layout(location = 0) in vec3 aPos;
    layout(location = 1) in vec3 aNorm;
    layout(location = 2) in vec2 aUv;
    layout(location = 3) in vec3 aColor;
    layout(location = 4) in vec3 aMat;
    layout(location = 5) in vec4 aSurf;
    uniform mat4 uVP;
    uniform mat4 uModel;
    uniform mat4 uLightVP;
    out vec3 vWorldPos;
    out vec3 vNormal;
    out vec3 vColor;
    out vec3 vMat;
    out vec4 vLightSpacePos;
    out vec3 vSurfPos;
    flat out int vSurf;
    ${WIND_GLSL}
    void main() {
      vSurfPos = aSurf.xyz; vSurf = int(aSurf.w + 0.5);
      vec4 wp = vec4(windAt((uModel * vec4(aPos, 1.0)).xyz, aSurf), 1.0);
      vWorldPos = wp.xyz;
      vNormal = normalize(mat3(uModel) * aNorm);
      vColor = aColor;
      vMat = aMat;
      vLightSpacePos = uLightVP * wp;
      gl_Position = uVP * wp;
    }`,
    `#version 300 es
    precision highp float;
    in vec3 vWorldPos;
    in vec3 vNormal;
    in vec3 vColor;
    in vec3 vMat;
    in vec4 vLightSpacePos;
    in vec3 vSurfPos;
    flat in int vSurf;
    uniform float uDetail;
    uniform float uSnowFrom; // snow only settles above this height (rooms under the ground stay dry)
    uniform float uSnow; // 0 none .. 1 everything facing up is white, water is ice
    uniform vec3 uCamPos;
    uniform vec3 uSunDir;
    uniform vec3 uSunColor;
    uniform vec3 uSkyColor;
    uniform vec3 uGroundColor;
    uniform vec3 uFogColor;
    uniform float uFogDensity;
    uniform float uLampGlow;
    uniform sampler2D uShadowMap;
    uniform vec4 uLampPos[4]; // xyz + intensity
    uniform float uGlow;
    uniform float uKaca; // > 0: clear water or glass, bright at the rim, see-through in the middle
    uniform float uEmissive;
    uniform float uHeroVisible;
    uniform vec3 uLampColor;
    uniform vec3 uHeroPos;
    uniform vec4 uTint; // per-draw material tint (rgb, amount) e.g. rice ripening green -> gold
    uniform float uTime;
    uniform vec3 uSkyTopRef;
    uniform vec3 uSkyHorizonRef;
    out vec4 fragColor;

    ${SURFACE_GLSL}

    float calcShadow(vec4 lightSpacePos, vec3 N, vec3 L) {
      vec3 proj = lightSpacePos.xyz / lightSpacePos.w;
      proj = proj * 0.5 + 0.5;
      if (proj.z > 1.0 || proj.x < 0.0 || proj.x > 1.0 || proj.y < 0.0 || proj.y > 1.0) return 0.0;
      float nl = clamp(dot(N, L), 0.1, 1.0), bias = 0.0003 + 0.0007 * min(sqrt(1.0 - nl * nl) / nl, 6.0); // follows the slope: a fixed bias prints a woven pattern on tilted faces
      vec2 texel = 1.0 / vec2(textureSize(uShadowMap, 0));
      const vec2 poisson[8] = vec2[](
        vec2(-0.942, -0.399), vec2(0.945, -0.768), vec2(-0.094, 0.929), vec2(0.544, 0.493),
        vec2(-0.815, 0.457), vec2(0.176, -0.483), vec2(0.963, 0.114), vec2(-0.264, -0.107)
      );
      float shadow = 0.0;
      for (int i = 0; i < 8; i++) {
        float pcfDepth = texture(uShadowMap, proj.xy + poisson[i] * texel * 1.8).r;
        shadow += (proj.z - bias > pcfDepth) ? 1.0 : 0.0;
      }
      return shadow * 0.125;
    }

    void main() {
      // At grazing edges the interpolated values can overshoot and flash for one frame: keep them in range
      vec3 albedo = clamp(vColor, 0.0, 1.0), matl = clamp(vMat, 0.0, 8.0);
      vec3 N = normalize(vNormal);
      vec3 V = normalize(uCamPos - vWorldPos);
      if (uGlow > 0.0) { // additive light volumes: beams and halos, soft at the silhouette
        fragColor = vec4(albedo * matl.z * uGlow * pow(abs(dot(N, V)), mix(2.2, 5.0, matl.y)), 1.0);
        return;
      }
      vec3 L = normalize(uSunDir);
      if (uKaca > 0.0) {
        float nv = abs(dot(N, V)), fr = pow(1.0 - nv, 2.4);
        vec3 Nf = dot(N, V) < 0.0 ? -N : N, R = reflect(-V, Nf);
        vec3 env = mix(uGroundColor, uSkyColor, smoothstep(-0.3, 0.6, R.y)) * 0.9;
        float win = smoothstep(0.90, 0.94, dot(R, normalize(L + vec3(-0.25, 0.1, 0.0)))), glint = pow(max(dot(Nf, normalize(L + V)), 0.0), 260.0);
        float belly = pow(max(dot(-Nf, L) * 0.5 + 0.5, 0.0), 3.0) * (1.0 - fr); // light gathers on the side away from the sun
        vec3 c = albedo * (uSkyColor * 0.55 + uSunColor * (0.25 + 0.9 * belly)) + env * fr * 0.9 + (uSunColor + 0.15) * (win * 0.42 + glint * 1.3);
        float a = clamp(uKaca * (0.20 + 0.62 * fr + 0.22 * belly) + win * 0.36 + glint, 0.0, 0.96);
        fragColor = vec4(c, a);
        return;
      }
      float rough = clamp(matl.x, 0.06, 1.0);
      float metal = clamp(matl.y, 0.0, 1.0);
      float emissive = matl.z;

      vec3 baseCol = mix(albedo, uTint.rgb, clamp(uTint.a, 0.0, 1.0));
      // Surface texture: small colour variation plus a height that bends the normal, so light catches it
      vec3 spx = dFdx(vSurfPos), spy = dFdy(vSurfPos), wpx = dFdx(vWorldPos), wpy = dFdy(vWorldPos);
      bool leaf = vSurf == 20;
      vec2 tex = uDetail > 0.5 && vSurf > 0 && !leaf ? surfaceAt(vSurf, vSurfPos, normalize(cross(spx, spy) + 1e-9), max(length(spx), length(spy))) : vec2(0.0);
      float hx = dFdx(tex.x) * 0.01, hy = dFdy(tex.x) * 0.01;
      if (vSurf > 0 && !leaf && uDetail > 0.5) {
        baseCol *= clamp(1.0 + tex.y, 0.35, 1.7);
        vec3 r1 = cross(wpy, N), r2 = cross(N, wpx);
        float det = dot(wpx, r1);
        vec3 bent = abs(det) * N - sign(det) * (hx * r1 + hy * r2);
        if (dot(bent, bent) > 1e-20) N = normalize(mix(N, normalize(bent), 0.85));
      }
      // Water material (very smooth + reflective, facing up): animated ripples + Fresnel sky reflection
      bool isWater = matl.x < 0.1 && matl.y > 0.45 && vNormal.y > 0.9;
      if (isWater) {
        vec2 q = vWorldPos.xz;
        float tt = uTime;
        vec2 w = vec2(
          sin(q.x * 3.1 + tt * 1.3) + 0.5 * sin(q.x * 7.3 - q.y * 4.1 + tt * 2.1),
          cos(q.y * 2.7 - tt * 1.1) + 0.5 * sin(q.y * 6.1 + q.x * 3.3 + tt * 1.7));
        N = normalize(vec3(w.x * 0.03, 1.0, w.y * 0.03));
        vec3 R = reflect(-V, N);
        vec3 skyRef = mix(uSkyHorizonRef, uSkyTopRef, pow(clamp(R.y, 0.0, 1.0), 0.55));
        float fres = 0.1 + 0.9 * pow(1.0 - max(dot(N, V), 0.0), 4.0);
        baseCol = mix(baseCol, skyRef * 1.1, clamp(fres + 0.2, 0.0, 0.88) * (1.0 - uTint.a * 0.8));
        if (uSnow > 0.0) { // ice grows in patches, with pale cracks and snow drifts
          float patch1 = sNoise(vec3(q * 0.8, 3.0)) * 0.65 + sNoise(vec3(q * 3.1, 9.0)) * 0.35, ice = smoothstep(patch1 - 0.10, patch1 + 0.04, uSnow * 1.25 - 0.1);
          float ridge = abs(sNoise(vec3(q * 1.7 + sNoise(vec3(q * 3.0, 1.0)) * 0.5, 5.0)) - 0.5), crack = 1.0 - smoothstep(0.006, 0.03, ridge);
          vec3 iceCol = mix(vec3(0.20, 0.36, 0.50), vec3(0.62, 0.74, 0.86), clamp(crack * 0.8 + smoothstep(0.5, 0.8, sNoise(vec3(q * 1.3, 7.0))) * 0.8, 0.0, 1.0));
          baseCol = mix(baseCol, mix(iceCol, skyRef, fres * 0.3), ice); N = normalize(mix(N, vec3(0.0, 1.0, 0.0), ice)); rough = mix(rough, 0.22, ice); metal *= 1.0 - ice;
        }
      }
      if (!isWater && vWorldPos.y < 0.04 && abs(vWorldPos.z + 1.5) < 4.5) {
        float grain = fract(sin(dot(floor(vWorldPos.xz * 28.0), vec2(12.9898, 78.233))) * 43758.5453);
        baseCol *= (0.93 + grain * 0.14);
      }

      if (uSnow > 0.0 && !isWater && emissive < 0.3 && vWorldPos.y > uSnowFrom) { // frost first, then snow that settles on whatever faces up
        float nz = sNoise(vWorldPos * 2.3) * 0.6 + sNoise(vWorldPos * 9.0) * 0.4, edge = 1.25 - uSnow * 0.95;
        float cover = smoothstep(edge - 0.10, edge + 0.16, normalize(vNormal).y + (nz - 0.5) * 0.55);
        baseCol = mix(baseCol, vec3(dot(baseCol, vec3(0.33))) * vec3(0.85, 0.98, 1.15) + vec3(0.05, 0.065, 0.085), uSnow * 0.55);
        baseCol = mix(baseCol, vec3(0.70, 0.77, 0.86) * (0.90 + nz * 0.2), cover);
        rough = mix(rough, 0.85, cover); metal *= 1.0 - cover;
        N = normalize(mix(N, normalize(vNormal + vec3(0.0, 0.35, 0.0)), cover * 0.7));
      }

      float hemi = N.y * 0.5 + 0.5;
      vec3 ambient = mix(uGroundColor, uSkyColor, hemi) * baseCol * 0.44;
      float NdotL = max(dot(N, L), 0.0);
      float shadow = calcShadow(vLightSpacePos, N, L);
      if (leaf) { // light wraps around a leaf mass and shines through thin leaves
        NdotL = max(dot(N, L) * 0.7 + 0.3, 0.0) + pow(max(dot(-V, L), 0.0), 3.0) * 0.45;
        shadow *= 0.8;
        rough = 0.95;
        baseCol *= mix(vec3(1.0), vec3(1.10, 1.06, 0.72), clamp(NdotL - 0.35, 0.0, 1.0) * (1.0 - shadow));
      }

      // Grounded Contact AO under Hero feet
      float contactAO = 1.0;
      if (uHeroVisible > 0.5 && vWorldPos.y > 0.02 && vWorldPos.y < 0.12 && N.y > 0.7) {
        vec2 dL = (vWorldPos.xz - (uHeroPos.xz + vec2(-0.14, 0.0))) / vec2(0.24, 0.18);
        vec2 dR = (vWorldPos.xz - (uHeroPos.xz + vec2( 0.14, 0.0))) / vec2(0.24, 0.18);
        vec2 dC = (vWorldPos.xz - uHeroPos.xz) / vec2(0.52, 0.34);
        float aoL = exp(-dot(dL, dL) * 2.4) * 0.58;
        float aoR = exp(-dot(dR, dR) * 2.4) * 0.58;
        float aoC = exp(-dot(dC, dC) * 1.8) * 0.34;
        contactAO = clamp(1.0 - max(max(aoL, aoR), aoC), 0.32, 1.0);
      }

      vec3 H = normalize(L + V);
      float shininess = mix(140.0, 12.0, rough);
      float specStrength = mix(1.05, 0.08, rough) + metal * 0.45;
      float spec = pow(max(dot(N, H), 0.0), shininess) * specStrength;
      float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.2);
      vec3 rim = uSkyColor * fresnel * (0.22 + (1.0 - rough) * 0.40) * (leaf ? 0.35 : 1.0);
      vec3 direct = (baseCol * NdotL + vec3(1.0) * spec * (0.55 + 0.45 * metal)) * uSunColor * (1.0 - shadow * 0.84);

      vec3 pointLight = vec3(0.0);
      for (int i = 0; i < 4; i++) {
        vec3 toL = uLampPos[i].xyz - vWorldPos;
        float dist = length(toL);
        vec3 pl = toL / max(dist, 0.001);
        float att = uLampPos[i].w / (1.0 + 0.55 * dist * dist); // local pool of light, not a second sun
        float diff = max(dot(N, pl), 0.0);
        vec3 pH = normalize(pl + V);
        float pSpec = pow(max(dot(N, pH), 0.0), shininess) * specStrength * 1.5;
        pointLight += uLampColor * (baseCol * diff + pSpec) * att * uLampGlow;
      }

      float distFromCam = length(uCamPos - vWorldPos);
      float bgDepthDim = mix(1.0, 0.82, smoothstep(5.5, 16.0, distFromCam));
      vec3 col = (ambient * contactAO + direct * contactAO + pointLight * contactAO + rim) * bgDepthDim + baseCol * emissive * 2.4 * (emissive > 2.5 ? 1.0 : uEmissive);
      float fogStart = max(0.0, distFromCam - 6.0);
      float fogFactor = 1.0 - exp(-pow(fogStart * uFogDensity, 1.35));
      col = mix(col, uFogColor, clamp(fogFactor, 0.0, 0.72));
      fragColor = vec4(col, 1.0);
    }`
  );

  const spriteProg = createProgram(gl,
    `#version 300 es
    layout(location = 0) in vec3 aPos;
    layout(location = 2) in vec2 aUv;
    uniform mat4 uVP;
    uniform mat4 uModel;
    uniform vec4 uUvRect;
    out vec2 vUv;
    out vec2 vLocalUv;
    out vec3 vWorldPos;
    void main() {
      vLocalUv = aUv;
      vUv = aUv * uUvRect.zw + uUvRect.xy;
      vec4 wp = uModel * vec4(aPos, 1.0);
      vWorldPos = wp.xyz;
      gl_Position = uVP * wp;
    }`,
    `#version 300 es
    precision highp float;
    in vec2 vUv;
    in vec2 vLocalUv;
    in vec3 vWorldPos;
    uniform sampler2D uTex;
    uniform vec3 uCamPos;
    uniform vec3 uSunDir;
    uniform vec3 uSunColor;
    uniform vec3 uSkyColor;
    uniform vec3 uFogColor;
    uniform float uFogDensity;
    uniform float uIsHero;
    uniform float uRimStrength;
    uniform float uAmbientBoost;
    uniform vec2 uTexelStep;
    uniform vec4 uLampPos[4];
    uniform vec3 uLampColor;
    uniform float uLampGlow;
    out vec4 fragColor;

    void main() {
      vec4 tex = texture(uTex, vUv);
      if (tex.a < 0.08) discard;
      vec3 baseCol = pow(tex.rgb, vec3(2.15));

      float nx = clamp((vLocalUv.x - 0.5) * 2.4, -0.92, 0.92);
      float ny = clamp((0.45 - vLocalUv.y) * 0.7, -0.45, 0.55);
      float nz = sqrt(max(0.08, 1.0 - nx * nx * 0.85));
      vec3 fakeN = normalize(vec3(nx, ny, nz));
      float ndl = dot(fakeN, normalize(uSunDir)) * 0.5 + 0.5;
      float litBand = smoothstep(0.28, 0.72, ndl);

      vec3 col;
      if (uIsHero > 0.5) {
        vec3 shadowTint = mix(vec3(0.72, 0.76, 0.90), uSkyColor * 0.85 + 0.25, 0.45);
        vec3 lightTint  = mix(vec3(1.06), uSunColor * 0.42 + 0.72, 0.42);
        col = baseCol * mix(shadowTint, lightTint, litBand) * uAmbientBoost * 1.16;

        float sunSide = (uSunDir.x >= 0.0) ? 1.0 : -1.0;
        float aSun = texture(uTex, vUv + vec2(uTexelStep.x * 3.8 * sunSide, 0.0)).a;
        float aOpp = texture(uTex, vUv - vec2(uTexelStep.x * 2.4 * sunSide, 0.0)).a;
        float aTop = texture(uTex, vUv - vec2(0.0, uTexelStep.y * 3.2)).a;
        float sunRim = clamp((1.0 - aSun) + (1.0 - aTop) * 0.8, 0.0, 1.0);
        float coolRim = clamp(1.0 - aOpp, 0.0, 1.0);
        col += uSunColor * sunRim * uRimStrength * 0.78;
        col += uSkyColor * coolRim * uRimStrength * 0.28;
      } else {
        vec3 shadowTint = mix(vec3(0.68, 0.72, 0.86), uSkyColor * 0.8 + 0.2, 0.5);
        vec3 lightTint  = mix(vec3(1.0), uSunColor * 0.4 + 0.68, 0.45);
        col = baseCol * mix(shadowTint, lightTint, litBand) * uAmbientBoost * 0.92;
        float dist = length(uCamPos - vWorldPos);
        float fogStart = max(0.0, dist - 5.5);
        float fogFactor = 1.0 - exp(-pow(fogStart * uFogDensity, 1.35));
        col = mix(col, uFogColor, clamp(fogFactor, 0.0, 0.68));
      }

      // Local lights shade the character too: side facing the lamp is brighter
      for (int i = 0; i < 4; i++) {
        vec3 toL = uLampPos[i].xyz - vWorldPos;
        float d = length(toL);
        float side = clamp(dot(fakeN, vec3(toL.x, toL.y, max(toL.z, 0.35)) / max(d, 0.001)) * 0.6 + 0.4, 0.0, 1.0);
        col += baseCol * uLampColor * side * uLampGlow * 0.42 * uLampPos[i].w / (1.0 + 0.55 * d * d);
      }

      float footAO = smoothstep(0.0, 0.09, 1.0 - vLocalUv.y);
      col *= mix(0.66, 1.0, footAO);
      fragColor = vec4(col, tex.a);
    }`
  );

  const skyProg = createProgram(gl,
    `#version 300 es
    const vec2 pos[3] = vec2[](vec2(-1.0,-1.0), vec2(3.0,-1.0), vec2(-1.0,3.0));
    out vec2 vUv;
    void main() {
      vUv = pos[gl_VertexID] * 0.5 + 0.5;
      gl_Position = vec4(pos[gl_VertexID], 0.9999, 1.0);
    }`,
    `#version 300 es
    precision highp float;
    in vec2 vUv;
    uniform vec3 uSkyTop;
    uniform vec3 uSkyHorizon;
    uniform vec3 uSunGlowColor;
    uniform vec2 uSunScreenPos;
    uniform float uStars;
    uniform vec3 uSunDisc;  // x, y, strength
    uniform vec3 uMoonDisc; // x, y, strength
    out vec4 fragColor;
    void main() {
      float t = clamp(pow(vUv.y, 0.62), 0.0, 1.0);
      vec3 col = mix(uSkyHorizon, uSkyTop, t);
      float sd = length((vUv - uSunScreenPos) * vec2(0.56, 1.0));
      col += uSunGlowColor * exp(-sd * 4.8) * 0.95;
      col += uSunGlowColor * exp(-sd * 22.0) * 1.25;
      if (uStars > 0.01 && vUv.y > 0.30) {
        // Round stars with random position, size and brightness (not a grid of squares)
        vec2 p = vUv * vec2(54.0, 96.0), cell = floor(p);
        float h = fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
        if (h > 0.86) {
          vec2 c = vec2(fract(h * 917.3), fract(h * 3571.9)) * 0.7 + 0.15;
          float size = mix(0.035, 0.10, pow(fract(h * 7919.0), 3.0));
          col += vec3(0.85, 0.92, 1.0) * smoothstep(size, 0.0, length(fract(p) - c)) * mix(0.4, 1.4, fract(h * 131.0)) * uStars * smoothstep(0.30, 0.7, vUv.y);
        }
      }
      float dS = length((vUv - uSunDisc.xy) * vec2(${(W / H).toFixed(4)}, 1.0));
      col += vec3(3.2, 2.1, 0.9) * smoothstep(0.050, 0.046, dS) * uSunDisc.z;
      vec2 mp = (vUv - uMoonDisc.xy) * vec2(${(W / H).toFixed(4)}, 1.0);
      float disc = smoothstep(0.042, 0.039, length(mp));
      float crater = 1.0 - 0.22 * smoothstep(0.013, 0.009, length(mp - vec2(0.012, 0.008))) - 0.16 * smoothstep(0.009, 0.005, length(mp + vec2(0.014, 0.010)));
      col = mix(col, vec3(0.95, 0.97, 1.05) * crater, disc * uMoonDisc.z);
      col += vec3(0.32, 0.42, 0.62) * exp(-length(mp) * 15.0) * 0.55 * uMoonDisc.z;
      fragColor = vec4(col, 1.0);
    }`
  );

  const postProg = createProgram(gl,
    `#version 300 es
    const vec2 pos[3] = vec2[](vec2(-1.0,-1.0), vec2(3.0,-1.0), vec2(-1.0,3.0));
    out vec2 vUv;
    void main() {
      vUv = pos[gl_VertexID] * 0.5 + 0.5;
      gl_Position = vec4(pos[gl_VertexID], 0.0, 1.0);
    }`,
    `#version 300 es
    precision highp float;
    in vec2 vUv;
    uniform sampler2D uColorTex;
    uniform sampler2D uDepthTex;
    uniform vec2 uTexelSize;
    uniform float uNear;
    uniform float uFar;
    uniform float uFocusDist;
    uniform float uAperture;
    uniform float uExposure;
    uniform float uSaturation;
    uniform float uContrast;
    uniform float uFade;
    uniform float uTime;
    uniform float uBloom;
    uniform sampler2D uAoTex;
    uniform vec2 uAoTexel;
    uniform float uAo;
    out vec4 fragColor;

    float linearizeDepth(float d) {
      float z = d * 2.0 - 1.0;
      return (2.0 * uNear * uFar) / (uFar + uNear - z * (uFar - uNear));
    }
    vec3 acesFilm(vec3 x) {
      float a = 2.51, b = 0.03, c = 2.43, d = 0.59, e = 0.14;
      return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
    }

    // Depth-aware 4x4 blur: removes the sampling noise without leaking shadow across edges
    float cornerShadow(float z) {
      float sum = 0.0, w = 0.0;
      for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) {
        vec4 s = texture(uAoTex, vUv + (vec2(float(x), float(y)) - 1.5) * uAoTexel);
        float k = 1.0 / (0.02 + abs(s.g * 65.0 - z) / z);
        sum += s.r * k; w += k;
      }
      return sum / w;
    }

    void main() {
      float centerDepth = linearizeDepth(texture(uDepthTex, vUv).r);
      float coc = clamp(abs(centerDepth - uFocusDist) / (uFocusDist * 0.58 + 1.6), 0.0, 1.0);
      float blurRadius = pow(coc, 1.15) * uAperture * 9.5;
      vec3 acc = textureLod(uColorTex, vUv, 0.0).rgb;
      float totalW = 1.0;

      if (blurRadius > 0.25) {
        const int SAMPLES = 16;
        const float GOLDEN_ANGLE = 2.39996323;
        for (int i = 1; i <= SAMPLES; i++) {
          float fi = float(i);
          float r = sqrt(fi / float(SAMPLES)) * blurRadius;
          float a = fi * GOLDEN_ANGLE;
          vec2 suv = clamp(vUv + vec2(cos(a), sin(a)) * r * uTexelSize, vec2(0.001), vec2(0.999));
          float sDepth = linearizeDepth(texture(uDepthTex, suv).r);
          float fgGuard = (sDepth < centerDepth - 0.55 && centerDepth > uFocusDist + 0.7) ? 0.12 : 1.0;
          if (centerDepth < uFocusDist + 0.65 && sDepth > centerDepth + 0.7) fgGuard = 0.03;
          vec3 sCol = textureLod(uColorTex, suv, 0.0).rgb;
          float lum = dot(sCol, vec3(0.299, 0.587, 0.114));
          float w = fgGuard * (1.0 + smoothstep(0.7, 1.5, lum) * 2.4);
          acc += sCol * w;
          totalW += w;
        }
      }

      vec3 col = acc / totalW;
      if (uAo > 0.0) {
        float bright = max(col.r, max(col.g, col.b)); // lamps and glowing windows stay clean
        float k = (1.0 - cornerShadow(centerDepth)) * uAo * texture(uColorTex, vUv).a * (1.0 - smoothstep(0.9, 1.8, bright)) * (1.0 - coc * 0.4);
        col *= mix(vec3(1.0), vec3(0.20, 0.22, 0.32), clamp(k, 0.0, 1.0)); // cool shadow, never plain grey
      }
      // Bloom: light spills around bright things, like through a real lens
      vec3 bloom = vec3(0.0);
      for (int l = 2; l <= 6; l++) {
        vec2 o = uTexelSize * exp2(float(l)) * 0.75;
        vec3 b = textureLod(uColorTex, vUv + o * vec2(1.0, 0.4), float(l)).rgb + textureLod(uColorTex, vUv + o * vec2(-0.4, 1.0), float(l)).rgb
               + textureLod(uColorTex, vUv - o * vec2(1.0, 0.4), float(l)).rgb + textureLod(uColorTex, vUv - o * vec2(-0.4, 1.0), float(l)).rgb;
        bloom += min(max(b * 0.25 - 0.62, 0.0), 2.5);
      }
      col += bloom * uBloom;
      vec2 q = vUv - 0.5;
      col *= (1.0 - dot(q, q) * 0.36);
      col = pow(acesFilm(col * uExposure), vec3(1.0 / 2.2));
      col = clamp((col - 0.5) * uContrast + 0.5, 0.0, 1.0);
      float luma = dot(col, vec3(0.299, 0.587, 0.114));
      col = clamp(mix(vec3(luma), col, uSaturation), 0.0, 1.0);
      float g = fract(sin(dot(gl_FragCoord.xy + fract(uTime * 7.13) * 91.0, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
      col += g * 0.028 * (1.0 - luma * 0.6); // fine film grain also hides banding in dark skies
      fragColor = vec4(col * uFade, 1.0); // uFade: scene fade to black
    }`
  );

  // Corner shadows (ambient occlusion): where surfaces meet, less sky light arrives. Half resolution, from depth only.
  const aoProg = createProgram(gl,
    `#version 300 es
    const vec2 pos[3] = vec2[](vec2(-1.0,-1.0), vec2(3.0,-1.0), vec2(-1.0,3.0));
    out vec2 vUv;
    void main() { vUv = pos[gl_VertexID] * 0.5 + 0.5; gl_Position = vec4(pos[gl_VertexID], 0.0, 1.0); }`,
    `#version 300 es
    precision highp float;
    in vec2 vUv;
    uniform sampler2D uDepthTex;
    uniform vec2 uTexelSize, uTan;
    uniform float uNear, uFar;
    out vec4 fragColor;
    vec3 viewPos(vec2 uv) {
      float z = texture(uDepthTex, uv).r * 2.0 - 1.0;
      z = (2.0 * uNear * uFar) / (uFar + uNear - z * (uFar - uNear));
      return vec3((uv * 2.0 - 1.0) * uTan * z, -z);
    }
    void main() {
      vec3 P = viewPos(vUv);
      float z = -P.z;
      if (z > 39.0) { fragColor = vec4(1.0, 1.0, 0.0, 1.0); return; }
      vec2 e = uTexelSize;
      vec3 r = viewPos(vUv + vec2(e.x, 0.0)) - P, l = P - viewPos(vUv - vec2(e.x, 0.0));
      vec3 u = viewPos(vUv + vec2(0.0, e.y)) - P, d = P - viewPos(vUv - vec2(0.0, e.y));
      vec3 N = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(d.z) ? u : d));
      const float R = 0.6; // metres
      vec2 rad = min(R / (uTan * z) * 0.5, vec2(0.14));
      float a0 = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))) * 6.2831853, sum = 0.0;
      const int S = 12;
      for (int i = 0; i < S; i++) {
        float k = (float(i) + 0.5) / float(S), a = a0 + float(i) * 2.39996323;
        vec3 v = viewPos(vUv + vec2(cos(a), sin(a)) * k * rad) - P;
        float dd = dot(v, v), f = max(1.0 - dd / (R * R), 0.0);
        sum += f * f * max(dot(v, N) - 0.012 - z * 0.0025, 0.0) / (sqrt(dd) + 0.02);
      }
      float ao = clamp(1.0 - sum * 3.6 / float(S), 0.0, 1.0);
      fragColor = vec4(mix(ao, 1.0, smoothstep(16.0, 34.0, z)), min(z / 65.0, 1.0), 0.0, 1.0);
    }`
  );

  // Framebuffers
  const SHADOW_SIZE = 2048;
  const shadowTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, shadowTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, SHADOW_SIZE, SHADOW_SIZE, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const shadowFBO = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFBO);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadowTex, 0);
  gl.drawBuffers([gl.NONE]);
  gl.readBuffer(gl.NONE);

  const sceneColorTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, sceneColorTex);
  // HDR: light brighter than 1.0 must survive until ACES, otherwise lamps clip to flat white
  const COLOR_FMT = hdr ? gl.RGBA16F : gl.RGBA8;
  gl.texImage2D(gl.TEXTURE_2D, 0, COLOR_FMT, W, H, 0, gl.RGBA, hdr ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const sceneDepthTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, sceneDepthTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, W, H, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const sceneFBO = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, sceneFBO);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sceneColorTex, 0);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, sceneDepthTex, 0);

  let AW = Math.ceil(W / 2), AH = Math.ceil(H / 2), aoTex = gl.createTexture(), aoFBO = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, aoTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, COLOR_FMT, AW, AH, 0, gl.RGBA, hdr ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindFramebuffer(gl.FRAMEBUFFER, aoFBO);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, aoTex, 0);

  // 4x MSAA target, resolved into sceneFBO before post-processing
  const msaaFBO = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, msaaFBO);
  const maxSamples = Math.min(4, gl.getInternalformatParameter(gl.RENDERBUFFER, COLOR_FMT, gl.SAMPLES)[0] || 0);
  const msaaRB = [];
  for (const [fmt, attach] of [[COLOR_FMT, gl.COLOR_ATTACHMENT0], [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]]) {
    const rb = gl.createRenderbuffer();
    msaaRB.push([rb, fmt]);
    gl.bindRenderbuffer(gl.RENDERBUFFER, rb);
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, maxSamples, fmt, W, H);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, attach, gl.RENDERBUFFER, rb);
  }
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('MSAA framebuffer incomplete');
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  /** Preview only: draw at another pixel size and with fewer edge samples. MP4 frames never call this. */
  function setSize(w, h, samples = 4) {
    W = canvas.width = w; H = canvas.height = h; AW = Math.ceil(W / 2); AH = Math.ceil(H / 2);
    const type = hdr ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, sceneColorTex); gl.texImage2D(gl.TEXTURE_2D, 0, COLOR_FMT, W, H, 0, gl.RGBA, type, null);
    gl.bindTexture(gl.TEXTURE_2D, sceneDepthTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, W, H, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    gl.bindTexture(gl.TEXTURE_2D, aoTex); gl.texImage2D(gl.TEXTURE_2D, 0, COLOR_FMT, AW, AH, 0, gl.RGBA, type, null);
    for (const [rb, fmt] of msaaRB) { gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, Math.min(maxSamples, samples), fmt, W, H); }
  }

  // Reusable Assets (lazy-initialized on demand)
  const envCache = {};
  function getEnvironment(id) {
    const key = id || 'city_street';
    if (!envCache[key]) {
      envCache[key] = lookup(ENVIRONMENTS, key, 'environment')(gl);
    }
    return envCache[key];
  }

  const heroQuadVAO = makeQuadVAO(gl, 0.76, 2.28);
  // Per-character sprite canvas sizes. Wide poses (bending, planting, sickle swing)
  // need extra horizontal room or the 2D rig is clipped at the canvas edge.
  // World scale stays 2.28/768 units per pixel so the character size is unchanged.
  const SPRITE_SIZES = { farmer_darmo: [768, 896] };
  const quadCache = {};
  function spriteSize(id) { return SPRITE_SIZES[id] || [512, 768]; }
  function quadFor(id) {
    const [w, h] = spriteSize(id);
    const k = w + 'x' + h;
    if (!quadCache[k]) quadCache[k] = (w === 512 && h === 768) ? heroQuadVAO : makeQuadVAO(gl, 0.76 * w / 512, 2.28 * h / 768);
    return quadCache[k];
  }
  // Normal characters are drawn at CHAR_RES; wide rigs size themselves from the canvas, so they stay at 1x.
  function fitCanvas(ctx2d, id) {
    const res = SPRITE_SIZES[id] ? 1 : CHAR_RES, [w, h] = spriteSize(id).map((v) => v * res), canvas = ctx2d.canvas;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; ctx2d.scale(res, res); }
  }
  const npcQuadVAO = makeQuadVAO(gl, 0.55, 1.85);
  const emptyVAO = gl.createVertexArray();

  const CHAR_RES = 2; // characters are drawn at 1024x1536 so close-ups stay sharp
  const heroCanvas = document.createElement('canvas');
  heroCanvas.width = 512 * CHAR_RES; heroCanvas.height = 768 * CHAR_RES;
  const heroCtx = heroCanvas.getContext('2d');
  heroCtx.scale(CHAR_RES, CHAR_RES);
  const heroTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, heroTex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  // Optional supporting character (second 2D rig, e.g. neighbour farmer)
  const compCanvas = document.createElement('canvas');
  compCanvas.width = 1; compCanvas.height = 1; // sized by fitCanvas
  const compCtx = compCanvas.getContext('2d');
  const compTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, compTex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  function drawCharacter(ctx2d, id, t, mood, props, talk) {
    lookup(CHARACTERS, id, 'character')(ctx2d, t, mood, props, talk);
  }
  function groundYAt(env, x, z) {
    return env.meta.groundAt ? env.meta.groundAt(x, z) : env.meta.groundY;
  }

  const npcCanvas = document.createElement('canvas');
  npcCanvas.width = 1024; npcCanvas.height = 384;
  const npcCtx = npcCanvas.getContext('2d');
  const npcTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, npcTex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  // Villager NPCs: 3 full-resolution rigs side by side in one texture
  const VILLAGERS = 3;
  const vilCanvas = document.createElement('canvas');
  vilCanvas.width = 512 * CHAR_RES * VILLAGERS; vilCanvas.height = 768 * CHAR_RES;
  const vilCtx = vilCanvas.getContext('2d');
  const vilCell = document.createElement('canvas');
  vilCell.width = 512 * CHAR_RES; vilCell.height = 768 * CHAR_RES;
  const vilCellCtx = vilCell.getContext('2d');
  vilCellCtx.scale(CHAR_RES, CHAR_RES);
  const vilTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, vilTex);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);

  // Crowd: extra characters in the frame (storyboard `extras`) and the world's own walkers (`meta.crowd`).
  // Up to 3 are drawn at full resolution, more share smaller cells of the same texture.
  const crowdCanvas = document.createElement('canvas');
  crowdCanvas.width = 3072; crowdCanvas.height = 1536;
  const crowdCtx = crowdCanvas.getContext('2d');
  const crowdCell = document.createElement('canvas');
  crowdCell.width = 1024; crowdCell.height = 1536;
  const crowdCellCtx = crowdCell.getContext('2d');
  crowdCellCtx.scale(CHAR_RES, CHAR_RES);
  const crowdTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, crowdTex);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const MAX_CROWD = 12;

  function crowdAt(meta, extras, sceneProps, t, heroId) {
    const cast = new Set([heroId, ...(extras || []).map((e) => e.character)]); // no twins of the people acting in this scene
    const walkers = (sceneProps.crowd === false ? [] : meta.crowd || []).filter((w) => !cast.has(w.character)).map((w, i) => {
      let [x0, x1] = w.range || [-9, 9];
      if (w.speed && !w.turn && W / H > 0.7) { const k = Math.min(2, (W / H) * 1.3); x0 *= k; x1 *= k; } // wide formats see further: enter and leave outside the frame
      let speed = w.speed || 0, x = speed ? wrap(w.x + speed * t, x0, x1) : w.x;
      if (speed && w.turn) { // walk back and forth inside the range instead of leaving the frame
        const L = x1 - x0, u = wrap((speed > 0 ? w.x - x0 : 2 * L - (w.x - x0)) + Math.abs(speed) * t, 0, 2 * L);
        x = x0 + (u < L ? u : 2 * L - u); speed = u < L ? Math.abs(speed) : -Math.abs(speed);
      }
      const facing = w.facing || (speed ? 'side' : 'front');
      return { character: w.character, x, z: w.z, far: w.z < 0.5, mood: speed ? w.pose || 'walk' : w.pose || 'idle', time: t + i * 1.7,
        props: { travel: Math.abs(speed) * t + i * 0.31, facing, dir: speed < 0 ? -1 : w.dir ?? 1, ...w.props } };
    });
    const list = [...(extras || []).map((e) => { const [x, , z] = clampToSafeZone([e.position[0], 0, e.position[1]], meta.safeZone); return { ...e, x, z, time: t }; }), ...walkers].slice(0, MAX_CROWD);
    return list;
  }

  function drawCrowd(...a) {
    const list = crowdAt(...a);
    if (!list.length) return list;
    const cols = list.length <= 3 ? 3 : 6, rows = cols === 3 ? 1 : 2, cw = 3072 / cols, ch = 1536 / rows;
    crowdCtx.clearRect(0, 0, 3072, 1536);
    list.forEach((c, i) => {
      lookup(CHARACTERS, c.character, 'character')(crowdCellCtx, c.time, c.mood || 'idle', c.props || {}, c.talk ?? 0);
      const col = i % cols, row = Math.floor(i / cols);
      crowdCtx.drawImage(crowdCell, col * cw, row * ch, cw, ch);
      c.uv = [col / cols, row / rows, 1 / cols, 1 / rows];
      c.step = [1 / (512 * cols), 1 / (768 * rows)];
    });
    gl.bindTexture(gl.TEXTURE_2D, crowdTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, crowdCanvas);
    return list;
  }

  function wrap(val, min, max) {
    const span = max - min;
    return ((((val - min) % span) + span) % span) + min;
  }

  let detail = true; // surface textures + corner shadows; off = light mode for slow phones

  // Coarse outline of each acting character on screen: cells { x, y, w, h, face } in 0..1, origin top left. No GPU work.
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = 24; maskCanvas.height = 36;
  const maskCtx = maskCanvas.getContext('2d', { willReadFrequently: true });
  function outline(canvas, id, pos, view, tanV, facing = 1, skala = 1) {
    const mw = maskCanvas.width, mh = maskCanvas.height, [sw, sh] = spriteSize(id), qw = (1.52 * sw * skala) / 512, qh = (2.28 * sh * skala) / 768;
    const v = [0, 1, 2].map((r) => view[r] * pos[0] + view[4 + r] * pos[1] + view[8 + r] * pos[2] + view[12 + r]);
    const z = -v[2];
    if (z < 0.3) return [];
    maskCtx.clearRect(0, 0, mw, mh);
    maskCtx.drawImage(canvas, 0, 0, mw, mh);
    const d = maskCtx.getImageData(0, 0, mw, mh).data, cells = [], on = (x, y) => d[(y * mw + x) * 4 + 3] > 90;
    let top = mh, bottom = 0;
    for (let y = 0; y < mh; y++) for (let x = 0; x < mw; x++) if (on(x, y)) { top = Math.min(top, y); bottom = Math.max(bottom, y + 1); }
    const px = 0.5 / (tanV * z), ax = px / (W / H), up = view[5]; // up: camera tilt shortens the figure slightly
    for (let y = top; y < bottom; y++) for (let x = 0; x < mw; x++) if (on(x, y)) {
      const cx = facing < 0 ? mw - 1 - x : x;
      cells.push({ x: 0.5 + (v[0] + (cx / mw - 0.5) * qw) * ax, y: 0.5 - (v[1] + (1 - y / mh) * qh * up) * px, w: (qw / mw) * ax, h: (qh / mh) * up * px, face: y < top + (bottom - top) * 0.45 });
    }
    return cells;
  }
  /** Billboard matrix. skala = size (1 = normal), putar = roll in radians around the middle of the body (falling, lying down).
   * pipih = squash (0.3 = 30% lower and a bit wider, feet stay put) or, when negative, stretch. */
  function spriteModel(x, y, z, yaw, { skala = 1, putar = 0, pipih = 0 } = {}, facing = 1) {
    if (pipih) { const m = spriteModel(x, y, z, yaw, { skala, putar }, facing), kx = 1 + pipih * 0.7, ky = 1 - pipih; for (const c of [0, 4]) { m[c] *= kx; m[c + 1] *= ky; m[c + 2] *= kx; } m[12] = x + (m[12] - x) * kx; m[13] = y + (m[13] - y) * ky; m[14] = z + (m[14] - z) * kx; return m; }
    if (!putar) return mat4.trs(x, y, z, yaw, facing * skala, skala, skala);
    const c = Math.cos(putar), s = Math.sin(putar), h = 0.8, cy = Math.cos(yaw), sy = Math.sin(yaw), k = skala, m = new Float32Array(16);
    m.set([cy * c * facing * k, s * facing * k, -sy * c * facing * k, 0, -cy * s * k, c * k, sy * s * k, 0, sy * k, 0, cy * k, 0]);
    m[12] = x + cy * s * h * k; m[13] = y + (h - c * h) * k; m[14] = z - sy * s * h * k; m[15] = 1;
    return m;
  }
  /** Screen outline of the hero, companion and extras for this frame (caption placement). Draws nothing. */
  const measure = (opts) => renderFrame({ ...opts, measureOnly: true });

  function renderFrame(opts) {
    const t = opts.time || 0;
    const envId = opts.environment || 'city_street';
    const charId = opts.character || 'hero_streetwear';
    const activeEnv = getEnvironment(envId);
    const showNpcs = Boolean(activeEnv.meta.urbanNpcs) && opts.sceneProps?.crowd !== false;
    const showHero = opts.showCharacter !== false && opts.showHero !== false;
    const sceneProps = { ...(opts.sceneProps || {}) };
    const npcSpots = sceneProps.villagers === false ? [] : activeEnv.meta.villagerSpots || [];

    const preset = withoutSun(getLighting(opts.lighting || 'golden_hour', opts.sceneProgress ?? 0), opts.sceneProps?.dark ?? 0);
    // Time-lapse: the beacon only burns at night
    if (preset.night !== undefined) sceneProps.lampPower = (sceneProps.lampPower ?? 1) * Math.min(1, preset.night * 3);
    const mood = opts.mood || 'talking';
    const trafficSpeed = opts.trafficSpeed ?? 1.0;
    const aperture = opts.aperture ?? 0.15;
    const saturation = opts.saturation ?? 1.12;
    const contrast = opts.contrast ?? 1.06;
    const cameraPreset = opts.camera || 'cinematic_dolly';
    const sceneProgress = opts.sceneProgress ?? 0;

    // Optional deterministic storm lightning flash
    let flash = 0.0;
    if (sceneProps.lightning) {
      const cycle = t % 4.3;
      if ((cycle > 1.2 && cycle < 1.32) || (cycle > 1.42 && cycle < 1.50)) flash = 1.0;
    }

    const rawHero = opts.heroPosition || [-0.25, activeEnv.meta.groundY - 0.004, 2.75];
    // Environments with a path (stairs) place the character themselves; the rest clamp to the safe zone
    // and stand on the terrain height (groundAt) when the environment has one (rice dikes, slopes)
    const onPath = activeEnv.path && sceneProps.climb !== undefined ? activeEnv.path(sceneProps.climb) : null;
    const heroXZ = clampToSafeZone([rawHero[0], 0, rawHero[2]], activeEnv.meta.safeZone);
    const heroPos = onPath ? onPath.pos : [heroXZ[0], activeEnv.meta.freeHeight ? rawHero[1] : groundYAt(activeEnv, heroXZ[0], heroXZ[2]) - 0.004, heroXZ[2]]; // freeHeight worlds (shafts, water, space) let the storyboard set y
    const heroFacing = opts.heroFacing ?? 1; // side-view profile direction (+1 = screen right)

    // Update 2D Character texture
    if (showHero) {
      fitCanvas(heroCtx, charId);
      drawCharacter(heroCtx, charId, t, mood, opts.characterProps || {}, opts.talkAmplitude ?? null);
    }
    if (!opts.measureOnly) {
      gl.bindTexture(gl.TEXTURE_2D, heroTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, heroCanvas);
    }

    // Supporting character (second 2D rig, e.g. a neighbour farmer)
    const comp = opts.companion || null;
    let compPos = null;
    if (comp) {
      const cxz = clampToSafeZone([comp.position[0], 0, comp.position[1]], activeEnv.meta.safeZone);
      compPos = [cxz[0], groundYAt(activeEnv, cxz[0], cxz[2]) - 0.004, cxz[2]];
      fitCanvas(compCtx, comp.character || charId);
      drawCharacter(compCtx, comp.character || charId, t + 0.9, comp.mood || 'calm_smile', comp.props || {}, null);
      gl.bindTexture(gl.TEXTURE_2D, compTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, compCanvas);
    }

    if (showNpcs && !opts.measureOnly) {
      drawUrbanNpcAtlas(npcCtx, t * Math.max(0.25, trafficSpeed));
      gl.bindTexture(gl.TEXTURE_2D, npcTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, npcCanvas);
    }

    if (npcSpots.length && !opts.measureOnly) {
      vilCtx.clearRect(0, 0, vilCanvas.width, vilCanvas.height);
      for (let i = 0; i < VILLAGERS; i++) {
        drawProperNpc(vilCellCtx, t, i, {}, opts.sceneTime ?? 9);
        vilCtx.drawImage(vilCell, i * vilCell.width, 0);
      }
      gl.bindTexture(gl.TEXTURE_2D, vilTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, vilCanvas);
    }

    const crowd = opts.measureOnly ? [] : drawCrowd(activeEnv.meta, opts.extras, sceneProps, t, showHero ? charId : null);

    // Camera: object = cinematic camera engine (camera.js), string = simple preset
    let fovRad = (42 * Math.PI) / 180;
    let cineAperture = null;
    let camPos, camTarget;
    if (opts.cameraRig) {
      // Cinematography rig from knowledge/CAMERA_SKILL.md (eased moves, lens mm, shake, thirds)
      const subj = opts.cameraRig.subject || [heroPos[0], 1.25, heroPos[2]];
      const pose = evaluateCinematicCamera(opts.cameraRig, t, sceneProgress, subj);
      camPos = pose.camPos;
      camTarget = pose.camTarget;
      fovRad = pose.fovRad;
      if (pose.aperture != null) cineAperture = pose.aperture;
    } else if (typeof cameraPreset === 'object') {
      const cine = evaluateCinematicCamera(cameraPreset, t, sceneProgress, [heroPos[0], 1.4, heroPos[2]]);
      ({ camPos, camTarget, fovRad } = cine);
      if (cameraPreset.follow) { // coordinates are relative to the character (and turn with the path)
        const a = onPath?.angle ?? 0, cs = Math.cos(a), sn = Math.sin(a);
        const rel = (v) => [heroPos[0] + v[0] * cs + v[2] * sn, heroPos[1] + v[1], heroPos[2] - v[0] * sn + v[2] * cs];
        camPos = rel(camPos); camTarget = rel(camTarget);
      }
      // Close-ups are framed for an adult; follow the face of shorter or taller people (cameraPreset.fitFace: false to keep the numbers)
      if (showHero && PEOPLE[charId] && cameraPreset.lensMm >= 60 && !cameraPreset.follow && cameraPreset.fitFace !== false) {
        const { height, headScale } = { ...PERSON_DEFAULTS, ...PEOPLE[charId], ...opts.characterProps };
        const dy = (((340 + 104 * headScale) * height - 444) * 2.28) / 768;
        camPos[1] += dy; camTarget[1] += dy;
      }
      cineAperture = cine.aperture;
      if (opts.cameraMix) { // "kamera" transition: glide from the previous shot's camera
        const { camera, progress, w } = opts.cameraMix, o = evaluateCinematicCamera(camera, t, progress, [heroPos[0], 1.4, heroPos[2]]), mix = (a, b) => a + (b - a) * w;
        camPos = camPos.map((v, i) => mix(v, o.camPos[i])); camTarget = camTarget.map((v, i) => mix(v, o.camTarget[i])); fovRad = mix(fovRad, o.fovRad);
        if (o.aperture != null && cineAperture != null) cineAperture = mix(cineAperture, o.aperture);
      }
    } else if (cameraPreset === 'beacon_reveal') {
      camPos = [
        -0.45 + Math.sin(t * 0.35) * 0.35,
        1.15 + sceneProgress * 0.28,
        7.65 - sceneProgress * 0.45,
      ];
      camTarget = [0.0, 2.25 + sceneProgress * 0.45, -1.2];
    } else if (cameraPreset === 'push_in') {
      const z = 7.4 - sceneProgress * 1.45;
      camPos = [-0.15 + Math.sin(t * 0.5) * 0.12, 1.48, z];
      camTarget = [heroPos[0], 1.42, heroPos[2]];
    } else if (cameraPreset === 'side_parallax') {
      const x = -0.9 + sceneProgress * 1.6;
      camPos = [x, 1.48 + Math.sin(t * 0.8) * 0.04, 6.9];
      camTarget = [heroPos[0], 1.38, heroPos[2] - 0.5];
    } else {
      camPos = [
        -0.1 + Math.sin(t * 0.55) * 0.42,
        1.52 + Math.sin(t * 0.9) * 0.05,
        7.15 + Math.cos(t * 0.45) * 0.25,
      ];
      camTarget = [-0.20, 1.38, 1.8];
    }

    sceneProps.camPos = camPos; // worlds may place glows relative to the viewer
    // Focus on the character when visible, otherwise on whatever the camera looks at
    const focusPoint = showHero && !opts.focusTarget ? [heroPos[0], heroPos[1] + 1.35, heroPos[2]] : camTarget;
    const focusDist = opts.focusDist ?? Math.hypot(...camPos.map((v, i) => v - focusPoint[i]));
    const near = 0.2, far = activeEnv.meta.far ?? 65.0; // giant worlds see further
    const proj = mat4.perspective(fovRad, W / H, near, far);
    const view = mat4.lookAt(camPos, camTarget, [0, 1, 0]);
    const vp = mat4.multiply(proj, view);
    if (opts.measureOnly) {
      const tanV = Math.tan(fovRad / 2), cells = [];
      if (showHero) cells.push(...outline(heroCanvas, charId, heroPos, view, tanV, heroFacing, opts.characterProps?.skala));
      if (compPos) cells.push(...outline(compCanvas, comp.character || charId, compPos, view, tanV, comp.facing ?? 1));
      const close = (x, z, k = 1) => (Math.hypot(camPos[0] - x, camPos[2] - z) * tanV) / k < 5; // people too small to matter are skipped
      for (const c of crowdAt(activeEnv.meta, opts.extras, sceneProps, t, showHero ? charId : null)) if (close(c.x, c.z, c.props?.skala)) {
        lookup(CHARACTERS, c.character, 'character')(crowdCellCtx, c.time, c.mood || 'idle', c.props || {}, c.talk ?? 0);
        cells.push(...outline(crowdCell, 'crowd', [c.x, activeEnv.meta.groundY, c.z], view, tanV, 1, c.props?.skala));
      }
      npcSpots.forEach(([x, z], i) => { if (close(x, z)) { drawProperNpc(vilCellCtx, t, i % VILLAGERS, {}, opts.sceneTime ?? 9); cells.push(...outline(vilCell, 'villager', [x, activeEnv.meta.groundY, z], view, tanV)); } });
      return cells;
    }

    const sunLen = Math.hypot(...preset.sunDir);
    const sDir = preset.sunDir.map((v) => v / sunLen);
    const lightEye = [sDir[0] * 24, sDir[1] * 24, sDir[2] * 24 - 2.0];
    const lightVP = mat4.multiply(
      mat4.ortho(W > H ? -18 : -13, W > H ? 18 : 13, -11, 13, 2.0, 58.0),
      mat4.lookAt(lightEye, [0, 1.0, -2.0], [0, 1, 0])
    );

    const heroYaw = Math.atan2(camPos[0] - heroPos[0], camPos[2] - heroPos[2]);
    const heroModel = spriteModel(...heroPos, heroYaw, opts.characterProps, heroFacing);
    const compModel = compPos
      ? mat4.trs(compPos[0], compPos[1], compPos[2], Math.atan2(camPos[0] - compPos[0], camPos[2] - compPos[2]), comp.facing ?? 1, 1, 1)
      : null;
    const sunYaw = Math.atan2(sDir[0], sDir[2]);
    const heroShadowModel = spriteModel(...heroPos, sunYaw, opts.characterProps);

    const activeNpcs = showNpcs
      ? DEFAULT_URBAN_NPCS.map((n) => ({
          ...n,
          x: wrap(n.startX + n.speed * n.dir * t * trafficSpeed, -17, 17),
        }))
      : [];

    // PASS 1: Shadow Map
    gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFBO);
    gl.viewport(0, 0, SHADOW_SIZE, SHADOW_SIZE);
    gl.enable(gl.DEPTH_TEST);
    gl.clear(gl.DEPTH_BUFFER_BIT);

    gl.useProgram(shadowProg);
    gl.uniform1f(gl.getUniformLocation(shadowProg, 'uTime'), t);
    gl.uniform1f(gl.getUniformLocation(shadowProg, 'uWind'), sceneProps.wind ?? 1);
    gl.uniformMatrix4fv(gl.getUniformLocation(shadowProg, 'uLightVP'), false, lightVP);
    const shModelLoc = gl.getUniformLocation(shadowProg, 'uModel');
    const shUvRectLoc = gl.getUniformLocation(shadowProg, 'uUvRect');
    const shAlphaLoc = gl.getUniformLocation(shadowProg, 'uUseAlphaTex');
    gl.uniform4f(shUvRectLoc, 0, 0, 1, 1);
    gl.uniform1i(shAlphaLoc, 0);
    activeEnv.render((mesh, model, o = {}) => {
      if (o && o.glow) return;
      gl.uniformMatrix4fv(shModelLoc, false, model);
      gl.bindVertexArray(mesh.vao);
      gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_INT, 0);
    }, t, trafficSpeed, true, sceneProps);

    gl.uniform1i(shAlphaLoc, 1);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, heroTex);
    gl.uniform1i(gl.getUniformLocation(shadowProg, 'uTex'), 0);
    if (showHero) {
      gl.uniformMatrix4fv(shModelLoc, false, heroShadowModel);
      gl.bindVertexArray(quadFor(charId));
      gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
    }
    if (compPos) {
      gl.bindTexture(gl.TEXTURE_2D, compTex);
      gl.uniformMatrix4fv(shModelLoc, false, mat4.trs(compPos[0], compPos[1], compPos[2], sunYaw, 1, 1, 1));
      gl.bindVertexArray(quadFor(comp.character || charId));
      gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
    }
    if (npcSpots.length) {
      gl.bindTexture(gl.TEXTURE_2D, vilTex);
      gl.bindVertexArray(heroQuadVAO);
      npcSpots.forEach(([nx, nz], i) => {
        gl.uniform4f(shUvRectLoc, (i % VILLAGERS) / VILLAGERS, 0, 1 / VILLAGERS, 1);
        gl.uniformMatrix4fv(shModelLoc, false, mat4.trs(nx, activeEnv.meta.groundY - 0.004, nz, sunYaw, 1, 1, 1));
        gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
      });
    }

    if (crowd.length) {
      gl.bindTexture(gl.TEXTURE_2D, crowdTex);
      gl.bindVertexArray(heroQuadVAO);
      crowd.forEach((c) => {
        gl.uniform4f(shUvRectLoc, ...c.uv);
        gl.uniformMatrix4fv(shModelLoc, false, spriteModel(c.x, activeEnv.meta.groundY - 0.004, c.z, sunYaw, c.props));
        gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
      });
    }

    if (showNpcs) {
      gl.bindTexture(gl.TEXTURE_2D, npcTex);
      gl.bindVertexArray(npcQuadVAO);
      activeNpcs.forEach((n) => {
        gl.uniform4f(shUvRectLoc, n.styleIdx * 0.25, 0, 0.25, 1);
        gl.uniformMatrix4fv(shModelLoc, false, mat4.trs(n.x, activeEnv.meta.groundY - 0.004, n.z, sunYaw, n.dir > 0 ? 1 : -1, 1, 1));
        gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
      });
    }

    // PASS 2: Main Scene
    gl.bindFramebuffer(gl.FRAMEBUFFER, msaaFBO);
    gl.viewport(0, 0, W, H);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    const strike = sceneProps.strike ?? 0; // match-strike flash, 0..1
    const lightScale = sceneProps.lightScale ?? 1; // dim or raise ambient light during a scene
    const sunColor = preset.sunColor.map((c) => c * lightScale + flash * 1.6);
    const lampGlow = preset.lampGlow * (sceneProps.lampGlowScale ?? 1);
    const lamps = new Float32Array((activeEnv.getLamps ? activeEnv.getLamps(t, sceneProps) : activeEnv.meta.lampPositions).flatMap((l) => [l[0], l[1], l[2], l[3] ?? 1]));
    const skyTop = preset.skyTop.map((c) => c + flash * 0.45);
    const skyHorizon = preset.skyHorizon.map((c) => c + flash * 0.55);

    gl.depthMask(false);
    gl.disable(gl.DEPTH_TEST);
    gl.useProgram(skyProg);
    gl.uniform3fv(gl.getUniformLocation(skyProg, 'uSkyTop'), skyTop);
    gl.uniform3fv(gl.getUniformLocation(skyProg, 'uSkyHorizon'), skyHorizon);
    gl.uniform3fv(gl.getUniformLocation(skyProg, 'uSunGlowColor'), preset.sunGlow);
    gl.uniform2fv(gl.getUniformLocation(skyProg, 'uSunScreenPos'), preset.sunScreen);
    gl.uniform1f(gl.getUniformLocation(skyProg, 'uStars'), preset.stars * (opts.sceneProps?.stars ?? 1));
    gl.uniform3fv(gl.getUniformLocation(skyProg, 'uSunDisc'), preset.sunDisc || [0, 0, 0]);
    gl.uniform3fv(gl.getUniformLocation(skyProg, 'uMoonDisc'), preset.moonDisc || [0, 0, 0]);
    gl.bindVertexArray(emptyVAO);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.depthMask(true);
    gl.enable(gl.DEPTH_TEST);

    gl.useProgram(sceneProg);
    gl.uniformMatrix4fv(gl.getUniformLocation(sceneProg, 'uVP'), false, vp);
    gl.uniformMatrix4fv(gl.getUniformLocation(sceneProg, 'uLightVP'), false, lightVP);
    gl.uniform3fv(gl.getUniformLocation(sceneProg, 'uCamPos'), camPos);
    gl.uniform3fv(gl.getUniformLocation(sceneProg, 'uSunDir'), sDir);
    gl.uniform3fv(gl.getUniformLocation(sceneProg, 'uSunColor'), sunColor);
    gl.uniform3fv(gl.getUniformLocation(sceneProg, 'uSkyColor'), preset.skyColor);
    gl.uniform1f(gl.getUniformLocation(sceneProg, 'uTime'), t);
    gl.uniform1f(gl.getUniformLocation(sceneProg, 'uWind'), sceneProps.wind ?? 1);
    gl.uniform1f(gl.getUniformLocation(sceneProg, 'uDetail'), detail ? 1 : 0);
    gl.uniform3fv(gl.getUniformLocation(sceneProg, 'uSkyTopRef'), skyTop);
    gl.uniform3fv(gl.getUniformLocation(sceneProg, 'uSkyHorizonRef'), skyHorizon);
    gl.uniform3fv(gl.getUniformLocation(sceneProg, 'uGroundColor'), preset.groundColor);
    gl.uniform3fv(gl.getUniformLocation(sceneProg, 'uFogColor'), preset.fogColor);
    gl.uniform1f(gl.getUniformLocation(sceneProg, 'uFogDensity'), preset.fogDensity);
    gl.uniform1f(gl.getUniformLocation(sceneProg, 'uLampGlow'), lampGlow);
    gl.uniform1f(gl.getUniformLocation(sceneProg, 'uEmissive'), (preset.emissive ?? 1) * (sceneProps.emissiveScale ?? 1));
    gl.uniform1f(gl.getUniformLocation(sceneProg, 'uSnow'), sceneProps.snow ?? 0);
    gl.uniform1f(gl.getUniformLocation(sceneProg, 'uSnowFrom'), activeEnv.meta.snowFrom ?? -1000);
    gl.uniform1f(gl.getUniformLocation(sceneProg, 'uHeroVisible'), showHero ? 1 : 0);
    const glowLoc = gl.getUniformLocation(sceneProg, 'uGlow');
    gl.uniform1f(glowLoc, 0);
    gl.uniform3fv(gl.getUniformLocation(sceneProg, 'uLampColor'), preset.lampColor);
    gl.uniform4fv(gl.getUniformLocation(sceneProg, 'uLampPos'), lamps);
    gl.uniform3fv(gl.getUniformLocation(sceneProg, 'uHeroPos'), heroPos);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, shadowTex);
    gl.uniform1i(gl.getUniformLocation(sceneProg, 'uShadowMap'), 0);

    const scModelLoc = gl.getUniformLocation(sceneProg, 'uModel');
    const scTintLoc = gl.getUniformLocation(sceneProg, 'uTint');
    const glowQueue = [], glassQueue = [], glassLoc = gl.getUniformLocation(sceneProg, 'uKaca');
    gl.uniform1f(glassLoc, 0);
    const drawSceneMesh = (mesh, model, tint) => {
      gl.uniformMatrix4fv(scModelLoc, false, model);
      if (tint) gl.uniform4fv(scTintLoc, tint);
      else gl.uniform4f(scTintLoc, 0, 0, 0, 0);
      gl.bindVertexArray(mesh.vao);
      gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_INT, 0);
    };
    activeEnv.render((mesh, model, o = {}) => {
      const opt = Array.isArray(o) || ArrayBuffer.isView(o) ? { tint: o } : (o || {}); // rice_paddy passes a tint array
      if (opt.glow) glowQueue.push([mesh, model, opt.glow === true ? 1 : opt.glow]);
      else if (opt.kaca) glassQueue.push([mesh, model, opt.kaca === true ? 1 : opt.kaca]);
      else drawSceneMesh(mesh, model, opt.tint);
    }, t, trafficSpeed, false, sceneProps);

    // 2D Sprites (NPCs + Hero)
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE_MINUS_SRC_ALPHA); // alpha 0 = 2D character: no corner shadow on it
    gl.useProgram(spriteProg);
    gl.uniformMatrix4fv(gl.getUniformLocation(spriteProg, 'uVP'), false, vp);
    gl.uniform3fv(gl.getUniformLocation(spriteProg, 'uCamPos'), camPos);
    gl.uniform3fv(gl.getUniformLocation(spriteProg, 'uSunDir'), sDir);
    gl.uniform3fv(gl.getUniformLocation(spriteProg, 'uSunColor'), sunColor);
    gl.uniform3fv(gl.getUniformLocation(spriteProg, 'uSkyColor'), preset.skyColor);
    gl.uniform3fv(gl.getUniformLocation(spriteProg, 'uFogColor'), preset.fogColor);
    gl.uniform1f(gl.getUniformLocation(spriteProg, 'uFogDensity'), preset.fogDensity);
    gl.uniform1f(gl.getUniformLocation(spriteProg, 'uAmbientBoost'), preset.charBoost);
    gl.uniform1f(gl.getUniformLocation(spriteProg, 'uRimStrength'), preset.charRim);
    gl.uniform1i(gl.getUniformLocation(spriteProg, 'uTex'), 0);

    gl.uniform4fv(gl.getUniformLocation(spriteProg, 'uLampPos'), lamps);
    gl.uniform3fv(gl.getUniformLocation(spriteProg, 'uLampColor'), preset.lampColor);
    gl.uniform1f(gl.getUniformLocation(spriteProg, 'uLampGlow'), lampGlow);

    const spModelLoc = gl.getUniformLocation(spriteProg, 'uModel');
    const spUvRectLoc = gl.getUniformLocation(spriteProg, 'uUvRect');
    const spHeroLoc = gl.getUniformLocation(spriteProg, 'uIsHero');
    const spTexelLoc = gl.getUniformLocation(spriteProg, 'uTexelStep');

    if (showNpcs) {
      const sortedNpcs = [...activeNpcs].sort(
        (a, b) => Math.hypot(camPos[0] - b.x, camPos[2] - b.z) - Math.hypot(camPos[0] - a.x, camPos[2] - a.z)
      );
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, npcTex);
      gl.uniform1f(spHeroLoc, 0.0);
      gl.uniform2f(spTexelLoc, 1.0 / 1024, 1.0 / 384);
      gl.bindVertexArray(npcQuadVAO);
      sortedNpcs.forEach((n) => {
        const nyaw = Math.atan2(camPos[0] - n.x, camPos[2] - n.z);
        gl.uniform4f(spUvRectLoc, n.styleIdx * 0.25, 0, 0.25, 1);
        gl.uniformMatrix4fv(spModelLoc, false, mat4.trs(n.x, activeEnv.meta.groundY - 0.004, n.z, nyaw, n.dir > 0 ? 1 : -1, 1, 1));
        gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
      });
    }

    // Characters far -> near so overlaps blend correctly
    const cast = npcSpots.map(([x, z], i) => ({ x, z, tex: vilTex, uv: [(i % VILLAGERS) / VILLAGERS, 0, 1 / VILLAGERS, 1], step: [1 / (512 * VILLAGERS), 1 / 768] }));
    crowd.forEach((c) => cast.push({ x: c.x, z: c.z, tex: crowdTex, uv: c.uv, step: c.step, far: c.far, props: c.props }));
    if (showHero) cast.push({ x: heroPos[0], y: heroPos[1], z: heroPos[2], tex: heroTex, uv: [0, 0, 1, 1], step: [1 / 512, 1 / 768] });
    cast.sort((a, b) => Math.hypot(camPos[0] - b.x, camPos[2] - b.z) - Math.hypot(camPos[0] - a.x, camPos[2] - a.z));
    gl.activeTexture(gl.TEXTURE0);
    // hero + companion use their own sprite canvas size (wide poses) and facing
    const heroLike = [];
    if (showHero) heroLike.push({ tex: heroTex, model: heroModel, x: heroPos[0], z: heroPos[2], id: charId });
    if (compPos) heroLike.push({ tex: compTex, model: compModel, x: compPos[0], z: compPos[2], id: comp.character || charId });
    const all = [...cast.filter((c) => c.tex !== heroTex), ...heroLike];
    all.sort((a, b) => Math.hypot(camPos[0] - b.x, camPos[2] - b.z) - Math.hypot(camPos[0] - a.x, camPos[2] - a.z));
    all.forEach((c) => {
      gl.bindTexture(gl.TEXTURE_2D, c.tex);
      gl.uniform1f(spHeroLoc, c.far ? 0.0 : 1.0); // far walkers get fog, near characters get the rim light
      if (c.id) {
        const [sw, shh] = spriteSize(c.id);
        gl.bindVertexArray(quadFor(c.id));
        gl.uniform4f(spUvRectLoc, 0, 0, 1, 1);
        gl.uniform2f(spTexelLoc, 1.0 / sw, 1.0 / shh);
        gl.uniformMatrix4fv(spModelLoc, false, c.model);
      } else {
        gl.bindVertexArray(heroQuadVAO);
        gl.uniform4f(spUvRectLoc, ...c.uv);
        gl.uniform2f(spTexelLoc, ...c.step);
        gl.uniformMatrix4fv(spModelLoc, false, spriteModel(c.x, c.y ?? activeEnv.meta.groundY - 0.004, c.z, Math.atan2(camPos[0] - c.x, camPos[2] - c.z), c.props));
      }
      gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
    });

    // Additive light volumes last, tested against depth but never writing it
    gl.useProgram(sceneProg);
    gl.depthMask(false);
    if (glassQueue.length) { // clear water and glass: blended over the characters, far to near
      const away = ([, m]) => Math.hypot(m[12] - camPos[0], m[13] - camPos[1], m[14] - camPos[2]);
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
      glassQueue.sort((a, b) => away(b) - away(a)).forEach(([mesh, model, k]) => { gl.uniform1f(glassLoc, k); drawSceneMesh(mesh, model); });
      gl.uniform1f(glassLoc, 0);
    }
    gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE);
    glowQueue.forEach(([mesh, model, k]) => { gl.uniform1f(glowLoc, k); drawSceneMesh(mesh, model); });
    gl.uniform1f(glowLoc, 0);
    gl.depthMask(true);
    gl.disable(gl.BLEND);

    // PASS 3: GPU Depth of Field + Filmic Vibrance/Contrast
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, msaaFBO);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, sceneFBO);
    gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, W, H);
    gl.disable(gl.DEPTH_TEST);
    const ao = detail ? (opts.cornerShadow ?? 0.8) : 0;
    if (ao > 0) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, aoFBO);
      gl.viewport(0, 0, AW, AH);
      gl.useProgram(aoProg);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, sceneDepthTex);
      gl.uniform1i(gl.getUniformLocation(aoProg, 'uDepthTex'), 0);
      gl.uniform2f(gl.getUniformLocation(aoProg, 'uTexelSize'), 1 / W, 1 / H);
      gl.uniform2f(gl.getUniformLocation(aoProg, 'uTan'), (Math.tan(fovRad / 2) * W) / H, Math.tan(fovRad / 2));
      gl.uniform1f(gl.getUniformLocation(aoProg, 'uNear'), near);
      gl.uniform1f(gl.getUniformLocation(aoProg, 'uFar'), far);
      gl.bindVertexArray(emptyVAO);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, W, H);
    }
    gl.useProgram(postProg);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, aoTex);
    gl.uniform1i(gl.getUniformLocation(postProg, 'uAoTex'), 2);
    gl.uniform2f(gl.getUniformLocation(postProg, 'uAoTexel'), 1 / AW, 1 / AH);
    gl.uniform1f(gl.getUniformLocation(postProg, 'uAo'), ao);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, sceneColorTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.uniform1f(gl.getUniformLocation(postProg, 'uTime'), t);
    gl.uniform1f(gl.getUniformLocation(postProg, 'uBloom'), opts.bloom ?? 0.16);
    gl.uniform1i(gl.getUniformLocation(postProg, 'uColorTex'), 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, sceneDepthTex);
    gl.uniform1i(gl.getUniformLocation(postProg, 'uDepthTex'), 1);
    gl.uniform2f(gl.getUniformLocation(postProg, 'uTexelSize'), 1.0 / W, 1.0 / H);
    gl.uniform1f(gl.getUniformLocation(postProg, 'uNear'), near);
    gl.uniform1f(gl.getUniformLocation(postProg, 'uFar'), far);
    gl.uniform1f(gl.getUniformLocation(postProg, 'uFocusDist'), focusDist);
    gl.uniform1f(gl.getUniformLocation(postProg, 'uAperture'), opts.aperture ?? cineAperture ?? aperture);
    gl.uniform1f(gl.getUniformLocation(postProg, 'uExposure'), preset.exposure);
    gl.uniform1f(gl.getUniformLocation(postProg, 'uSaturation'), saturation);
    gl.uniform1f(gl.getUniformLocation(postProg, 'uContrast'), contrast);
    gl.uniform1f(gl.getUniformLocation(postProg, 'uFade'), opts.fade ?? 1.0);
    gl.bindVertexArray(emptyVAO);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  return { renderFrame, measure, setSize, setDetail(on) { detail = on; } };
}

