// Core 2.5D WebGL2 Studio Renderer
// Implements all visual standards from knowledge/STYLE_GUIDE.md & knowledge/LESSONS_LEARNED.md:
// - 16-tap Poisson PCF soft shadows + sun-facing 2D silhouette shadow casters
// - Grounded dual-foot Contact AO (zero floating)
// - Dynamic cylindrical 3D directional shading + rim-pop on 2D characters
// - GPU Depth of Field (Bokeh) + ACES Filmic + Vibrance/Contrast grading

import { mat4 } from './math.js';
import { LIGHTING_PRESETS } from '../assets/lighting/presets.js';
import { drawHeroStreetwear } from '../assets/characters/hero_streetwear.js';
import { drawElderKeeper } from '../assets/characters/elder_keeper.js';
import { DEFAULT_URBAN_NPCS, drawUrbanNpcAtlas } from '../assets/characters/npc_pack_urban.js';
import { createCityStreetEnvironment, clampToSafeZone } from '../assets/environments/city_street.js';
import { createLighthouseCoastEnvironment } from '../assets/environments/lighthouse_coast.js';
import { createRicePaddyEnvironment } from '../assets/environments/rice_paddy.js';
import { drawFarmer, farmerViewForMood } from '../assets/characters/farmer_darmo.js';
import { evaluateCinematicCamera } from './camera.js';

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

  const W = canvas.width;
  const H = canvas.height;

  const shadowProg = createProgram(gl,
    `#version 300 es
    layout(location = 0) in vec3 aPos;
    layout(location = 2) in vec2 aUv;
    uniform mat4 uLightVP;
    uniform mat4 uModel;
    uniform vec4 uUvRect;
    out vec2 vUv;
    void main() {
      vUv = aUv * uUvRect.zw + uUvRect.xy;
      gl_Position = uLightVP * uModel * vec4(aPos, 1.0);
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
    uniform mat4 uVP;
    uniform mat4 uModel;
    uniform mat4 uLightVP;
    out vec3 vWorldPos;
    out vec3 vNormal;
    out vec3 vColor;
    out vec3 vMat;
    out vec4 vLightSpacePos;
    void main() {
      vec4 wp = uModel * vec4(aPos, 1.0);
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
    uniform vec3 uCamPos;
    uniform vec3 uSunDir;
    uniform vec3 uSunColor;
    uniform vec3 uSkyColor;
    uniform vec3 uGroundColor;
    uniform vec3 uFogColor;
    uniform float uFogDensity;
    uniform float uLampGlow;
    uniform sampler2D uShadowMap;
    uniform vec3 uLampPos[4];
    uniform vec3 uLampColor;
    uniform vec3 uHeroPos;
    uniform vec4 uTint; // per-draw material tint (rgb, amount) e.g. rice ripening green -> gold
    uniform float uTime;
    uniform vec3 uSkyTopRef;
    uniform vec3 uSkyHorizonRef;
    out vec4 fragColor;

    float calcShadow(vec4 lightSpacePos, vec3 N, vec3 L) {
      vec3 proj = lightSpacePos.xyz / lightSpacePos.w;
      proj = proj * 0.5 + 0.5;
      if (proj.z > 1.0 || proj.x < 0.0 || proj.x > 1.0 || proj.y < 0.0 || proj.y > 1.0) return 0.0;
      float bias = max(0.0020 * (1.0 - dot(N, L)), 0.0006);
      vec2 texel = 1.0 / vec2(textureSize(uShadowMap, 0));
      const vec2 poisson[4] = vec2[](
        vec2(-0.942, -0.399), vec2(0.945, -0.768), vec2(-0.094, 0.929), vec2(0.544, 0.493)
      );
      float shadow = 0.0;
      for (int i = 0; i < 4; i++) {
        float pcfDepth = texture(uShadowMap, proj.xy + poisson[i] * texel * 1.8).r;
        shadow += (proj.z - bias > pcfDepth) ? 1.0 : 0.0;
      }
      return shadow * 0.25;
    }

    void main() {
      vec3 N = normalize(vNormal);
      vec3 V = normalize(uCamPos - vWorldPos);
      vec3 L = normalize(uSunDir);
      float rough = clamp(vMat.x, 0.06, 1.0);
      float metal = clamp(vMat.y, 0.0, 1.0);
      float emissive = vMat.z;

      vec3 baseCol = mix(vColor, uTint.rgb, clamp(uTint.a, 0.0, 1.0));
      // Water material (very smooth + reflective, facing up): animated ripples + Fresnel sky reflection
      bool isWater = vMat.x < 0.1 && vMat.y > 0.45 && vNormal.y > 0.9;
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
      }
      if (!isWater && vWorldPos.y < 0.04 && abs(vWorldPos.z + 1.5) < 4.5) {
        float grain = fract(sin(dot(floor(vWorldPos.xz * 28.0), vec2(12.9898, 78.233))) * 43758.5453);
        baseCol *= (0.93 + grain * 0.14);
      }

      float hemi = N.y * 0.5 + 0.5;
      vec3 ambient = mix(uGroundColor, uSkyColor, hemi) * baseCol * 0.44;
      float NdotL = max(dot(N, L), 0.0);
      float shadow = calcShadow(vLightSpacePos, N, L);

      // Grounded Contact AO under Hero feet
      float contactAO = 1.0;
      if (vWorldPos.y > 0.02 && vWorldPos.y < 0.12 && N.y > 0.7) {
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
      vec3 rim = uSkyColor * fresnel * (0.22 + (1.0 - rough) * 0.40);
      vec3 direct = (baseCol * NdotL + vec3(1.0) * spec * (0.55 + 0.45 * metal)) * uSunColor * (1.0 - shadow * 0.84);

      vec3 pointLight = vec3(0.0);
      for (int i = 0; i < 4; i++) {
        vec3 toL = uLampPos[i] - vWorldPos;
        float dist = length(toL);
        vec3 pl = toL / max(dist, 0.001);
        float att = 1.0 / (1.0 + 0.14 * dist + 0.065 * dist * dist);
        float diff = max(dot(N, pl), 0.0);
        vec3 pH = normalize(pl + V);
        float pSpec = pow(max(dot(N, pH), 0.0), shininess) * specStrength * 1.5;
        pointLight += uLampColor * (baseCol * diff + pSpec) * att * uLampGlow;
      }

      float distFromCam = length(uCamPos - vWorldPos);
      float bgDepthDim = mix(1.0, 0.82, smoothstep(5.5, 16.0, distFromCam));
      vec3 col = (ambient * contactAO + direct * contactAO + pointLight * contactAO + rim) * bgDepthDim + baseCol * emissive * 2.4;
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
    out vec4 fragColor;
    void main() {
      float t = clamp(pow(vUv.y, 0.62), 0.0, 1.0);
      vec3 col = mix(uSkyHorizon, uSkyTop, t);
      float sd = length((vUv - uSunScreenPos) * vec2(0.56, 1.0));
      col += uSunGlowColor * exp(-sd * 4.8) * 0.95;
      col += uSunGlowColor * exp(-sd * 22.0) * 1.25;
      if (uStars > 0.01 && vUv.y > 0.35) {
        vec2 grid = floor(vUv * vec2(120.0, 210.0));
        float h = fract(sin(dot(grid, vec2(127.1, 311.7))) * 43758.5453);
        if (h > 0.993) col += vec3(0.95, 0.97, 1.0) * uStars * smoothstep(0.35, 0.8, vUv.y);
      }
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
    out vec4 fragColor;

    float linearizeDepth(float d) {
      float z = d * 2.0 - 1.0;
      return (2.0 * uNear * uFar) / (uFar + uNear - z * (uFar - uNear));
    }
    vec3 acesFilm(vec3 x) {
      float a = 2.51, b = 0.03, c = 2.43, d = 0.59, e = 0.14;
      return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
    }

    void main() {
      float centerDepth = linearizeDepth(texture(uDepthTex, vUv).r);
      float coc = clamp(abs(centerDepth - uFocusDist) / (uFocusDist * 0.58 + 1.6), 0.0, 1.0);
      float blurRadius = pow(coc, 1.15) * uAperture * 9.5;
      vec3 acc = texture(uColorTex, vUv).rgb;
      float totalW = 1.0;

      if (blurRadius > 0.25) {
        const int SAMPLES = 8;
        const float GOLDEN_ANGLE = 2.39996323;
        for (int i = 1; i <= SAMPLES; i++) {
          float fi = float(i);
          float r = sqrt(fi / float(SAMPLES)) * blurRadius;
          float a = fi * GOLDEN_ANGLE;
          vec2 suv = clamp(vUv + vec2(cos(a), sin(a)) * r * uTexelSize, vec2(0.001), vec2(0.999));
          float sDepth = linearizeDepth(texture(uDepthTex, suv).r);
          float fgGuard = (sDepth < centerDepth - 0.55 && centerDepth > uFocusDist + 0.7) ? 0.12 : 1.0;
          if (centerDepth < uFocusDist + 0.65 && sDepth > centerDepth + 0.7) fgGuard = 0.03;
          vec3 sCol = texture(uColorTex, suv).rgb;
          float lum = dot(sCol, vec3(0.299, 0.587, 0.114));
          float w = fgGuard * (1.0 + smoothstep(0.7, 1.5, lum) * 2.4);
          acc += sCol * w;
          totalW += w;
        }
      }

      vec3 col = acc / totalW;
      vec2 q = vUv - 0.5;
      col *= (1.0 - dot(q, q) * 0.36);
      col = pow(acesFilm(col * uExposure), vec3(1.0 / 2.2));
      col = clamp((col - 0.5) * uContrast + 0.5, 0.0, 1.0);
      float luma = dot(col, vec3(0.299, 0.587, 0.114));
      col = clamp(mix(vec3(luma), col, uSaturation), 0.0, 1.0);
      fragColor = vec4(col * uFade, 1.0);
    }`
  );

  // Framebuffers
  const SHADOW_SIZE = 1024;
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
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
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
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  // Reusable Assets (lazy-initialized on demand)
  const envCache = {};
  function getEnvironment(id) {
    const key = id || 'city_street';
    if (!envCache[key]) {
      envCache[key] =
        key === 'lighthouse_coast'
          ? createLighthouseCoastEnvironment(gl)
          : key === 'rice_paddy'
            ? createRicePaddyEnvironment(gl)
            : createCityStreetEnvironment(gl);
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
  function fitCanvas(canvas, id) {
    const [w, h] = spriteSize(id);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  }
  const npcQuadVAO = makeQuadVAO(gl, 0.55, 1.85);
  const emptyVAO = gl.createVertexArray();

  const heroCanvas = document.createElement('canvas');
  heroCanvas.width = 512; heroCanvas.height = 768;
  const heroCtx = heroCanvas.getContext('2d');
  const heroTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, heroTex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  // Optional supporting character (second 2D rig, e.g. neighbour farmer)
  const compCanvas = document.createElement('canvas');
  compCanvas.width = 512; compCanvas.height = 768;
  const compCtx = compCanvas.getContext('2d');
  const compTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, compTex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  function drawCharacter(ctx2d, id, t, mood, props, talk) {
    if (id === 'elder_keeper') drawElderKeeper(ctx2d, t, mood, props, talk);
    else if (id === 'farmer_darmo') drawFarmer(ctx2d, t, mood, props, talk);
    else drawHeroStreetwear(ctx2d, t, mood, props, talk);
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

  function wrap(val, min, max) {
    const span = max - min;
    return ((((val - min) % span) + span) % span) + min;
  }

  function renderFrame(opts) {
    const t = opts.time || 0;
    const envId = opts.environment || 'city_street';
    const charId = opts.character || 'hero_streetwear';
    const activeEnv = getEnvironment(envId);
    const showNpcs = envId === 'city_street';
    const sceneProps = opts.sceneProps || {};

    const preset = LIGHTING_PRESETS[opts.lighting || 'golden_hour'] || LIGHTING_PRESETS.golden_hour;
    const mood = opts.mood || 'talking';
    const trafficSpeed = opts.trafficSpeed ?? 1.0;
    const aperture = opts.aperture ?? 1.20;
    const focusDist = opts.focusDist ?? 4.4;
    const saturation = opts.saturation ?? 1.28;
    const contrast = opts.contrast ?? 1.16;
    const cameraPreset = opts.camera || 'cinematic_dolly';
    const sceneProgress = opts.sceneProgress ?? 0;

    // Optional deterministic storm lightning flash
    let flash = 0.0;
    if (sceneProps.lightning) {
      const cycle = t % 4.3;
      if ((cycle > 1.2 && cycle < 1.32) || (cycle > 1.42 && cycle < 1.50)) flash = 1.0;
    }

    const rawHero = opts.heroPosition || [-0.25, activeEnv.meta.groundY - 0.004, 2.75];
    const heroXZ = clampToSafeZone([rawHero[0], 0, rawHero[2]], activeEnv.meta.safeZone);
    const heroPos = [heroXZ[0], groundYAt(activeEnv, heroXZ[0], heroXZ[2]) - 0.004, heroXZ[2]];
    const showHero = opts.showHero !== false;
    const heroFacing = opts.heroFacing ?? 1; // side-view profile direction (+1 = screen right)

    // Update 2D Character texture
    if (showHero) {
      fitCanvas(heroCanvas, charId);
      drawCharacter(heroCtx, charId, t, mood, opts.characterProps || {}, opts.talkAmplitude ?? null);
      gl.bindTexture(gl.TEXTURE_2D, heroTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, heroCanvas);
    }

    // Supporting character
    const comp = opts.companion || null;
    let compPos = null;
    if (comp) {
      const cxz = clampToSafeZone([comp.position[0], 0, comp.position[1]], activeEnv.meta.safeZone);
      compPos = [cxz[0], groundYAt(activeEnv, cxz[0], cxz[2]) - 0.004, cxz[2]];
      fitCanvas(compCanvas, comp.character || charId);
      drawCharacter(compCtx, comp.character || charId, t + 0.9, comp.mood || 'calm_smile', comp.props || {}, null);
      gl.bindTexture(gl.TEXTURE_2D, compTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, compCanvas);
    }

    if (showNpcs) {
      drawUrbanNpcAtlas(npcCtx, t * Math.max(0.25, trafficSpeed));
      gl.bindTexture(gl.TEXTURE_2D, npcTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, npcCanvas);
    }

    // Camera presets
    let camPos, camTarget;
    let fovRad = (42 * Math.PI) / 180;
    if (opts.cameraRig) {
      // Cinematography rig from knowledge/CAMERA_SKILL.md (eased moves, lens mm, shake, thirds)
      const subj = opts.cameraRig.subject || [heroPos[0], 1.25, heroPos[2]];
      const pose = evaluateCinematicCamera(opts.cameraRig, t, sceneProgress, subj);
      camPos = pose.camPos;
      camTarget = pose.camTarget;
      fovRad = pose.fovRad;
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

    const near = 0.2, far = 65.0;
    const proj = mat4.perspective(fovRad, W / H, near, far);
    const view = mat4.lookAt(camPos, camTarget, [0, 1, 0]);
    const vp = mat4.multiply(proj, view);

    const sunLen = Math.hypot(...preset.sunDir);
    const sDir = preset.sunDir.map((v) => v / sunLen);
    const lightEye = [sDir[0] * 24, sDir[1] * 24, sDir[2] * 24 - 2.0];
    const lightVP = mat4.multiply(
      mat4.ortho(-16, 16, -12, 16, 2.0, 58.0),
      mat4.lookAt(lightEye, [0, 1.0, -2.0], [0, 1, 0])
    );

    const heroYaw = Math.atan2(camPos[0] - heroPos[0], camPos[2] - heroPos[2]);
    const heroModel = mat4.trs(heroPos[0], heroPos[1], heroPos[2], heroYaw, heroFacing, 1, 1);
    const compModel = compPos
      ? mat4.trs(compPos[0], compPos[1], compPos[2], Math.atan2(camPos[0] - compPos[0], camPos[2] - compPos[2]), comp.facing ?? 1, 1, 1)
      : null;
    const sunYaw = Math.atan2(sDir[0], sDir[2]);
    const heroShadowModel = mat4.trs(heroPos[0], heroPos[1], heroPos[2], sunYaw, 1, 1, 1);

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
    gl.uniformMatrix4fv(gl.getUniformLocation(shadowProg, 'uLightVP'), false, lightVP);
    const shModelLoc = gl.getUniformLocation(shadowProg, 'uModel');
    const shUvRectLoc = gl.getUniformLocation(shadowProg, 'uUvRect');
    const shAlphaLoc = gl.getUniformLocation(shadowProg, 'uUseAlphaTex');
    gl.uniform4f(shUvRectLoc, 0, 0, 1, 1);
    gl.uniform1i(shAlphaLoc, 0);
    activeEnv.render((mesh, model) => {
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
    gl.bindFramebuffer(gl.FRAMEBUFFER, sceneFBO);
    gl.viewport(0, 0, W, H);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    const sunColor = preset.sunColor.map((c) => c + flash * 1.6);
    const skyTop = preset.skyTop.map((c) => c + flash * 0.45);
    const skyHorizon = preset.skyHorizon.map((c) => c + flash * 0.55);

    gl.depthMask(false);
    gl.disable(gl.DEPTH_TEST);
    gl.useProgram(skyProg);
    gl.uniform3fv(gl.getUniformLocation(skyProg, 'uSkyTop'), skyTop);
    gl.uniform3fv(gl.getUniformLocation(skyProg, 'uSkyHorizon'), skyHorizon);
    gl.uniform3fv(gl.getUniformLocation(skyProg, 'uSunGlowColor'), preset.sunGlow);
    gl.uniform2fv(gl.getUniformLocation(skyProg, 'uSunScreenPos'), preset.sunScreen);
    gl.uniform1f(gl.getUniformLocation(skyProg, 'uStars'), preset.stars);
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
    gl.uniform3fv(gl.getUniformLocation(sceneProg, 'uSkyTopRef'), skyTop);
    gl.uniform3fv(gl.getUniformLocation(sceneProg, 'uSkyHorizonRef'), skyHorizon);
    gl.uniform3fv(gl.getUniformLocation(sceneProg, 'uGroundColor'), preset.groundColor);
    gl.uniform3fv(gl.getUniformLocation(sceneProg, 'uFogColor'), preset.fogColor);
    gl.uniform1f(gl.getUniformLocation(sceneProg, 'uFogDensity'), preset.fogDensity);
    gl.uniform1f(gl.getUniformLocation(sceneProg, 'uLampGlow'), preset.lampGlow);
    gl.uniform3fv(gl.getUniformLocation(sceneProg, 'uLampColor'), preset.lampColor);
    gl.uniform3fv(gl.getUniformLocation(sceneProg, 'uLampPos'), new Float32Array(activeEnv.meta.lampPositions.flat()));
    gl.uniform3fv(gl.getUniformLocation(sceneProg, 'uHeroPos'), heroPos);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, shadowTex);
    gl.uniform1i(gl.getUniformLocation(sceneProg, 'uShadowMap'), 0);

    const scModelLoc = gl.getUniformLocation(sceneProg, 'uModel');
    const scTintLoc = gl.getUniformLocation(sceneProg, 'uTint');
    activeEnv.render((mesh, model, tint) => {
      gl.uniformMatrix4fv(scModelLoc, false, model);
      if (tint) gl.uniform4fv(scTintLoc, tint);
      else gl.uniform4f(scTintLoc, 0, 0, 0, 0);
      gl.bindVertexArray(mesh.vao);
      gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_INT, 0);
    }, t, trafficSpeed, false, sceneProps);

    // 2D Sprites (NPCs + Hero)
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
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

    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1f(spHeroLoc, 1.0);
    gl.uniform4f(spUvRectLoc, 0, 0, 1, 1);
    // Draw back-to-front so the nearer character blends correctly
    const sprites = [];
    if (showHero) sprites.push({ tex: heroTex, model: heroModel, pos: heroPos, id: charId });
    if (compPos) sprites.push({ tex: compTex, model: compModel, pos: compPos, id: comp.character || charId });
    sprites
      .sort((a, b) => Math.hypot(camPos[0] - b.pos[0], camPos[2] - b.pos[2]) - Math.hypot(camPos[0] - a.pos[0], camPos[2] - a.pos[2]))
      .forEach((sp) => {
        const [sw, shh] = spriteSize(sp.id);
        gl.uniform2f(spTexelLoc, 1.0 / sw, 1.0 / shh);
        gl.bindVertexArray(quadFor(sp.id));
        gl.bindTexture(gl.TEXTURE_2D, sp.tex);
        gl.uniformMatrix4fv(spModelLoc, false, sp.model);
        gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
      });
    gl.disable(gl.BLEND);

    // PASS 3: GPU Depth of Field + Filmic Vibrance/Contrast
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, W, H);
    gl.disable(gl.DEPTH_TEST);
    gl.useProgram(postProg);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, sceneColorTex);
    gl.uniform1i(gl.getUniformLocation(postProg, 'uColorTex'), 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, sceneDepthTex);
    gl.uniform1i(gl.getUniformLocation(postProg, 'uDepthTex'), 1);
    gl.uniform2f(gl.getUniformLocation(postProg, 'uTexelSize'), 1.0 / W, 1.0 / H);
    gl.uniform1f(gl.getUniformLocation(postProg, 'uNear'), near);
    gl.uniform1f(gl.getUniformLocation(postProg, 'uFar'), far);
    gl.uniform1f(gl.getUniformLocation(postProg, 'uFocusDist'), focusDist);
    gl.uniform1f(gl.getUniformLocation(postProg, 'uAperture'), aperture);
    gl.uniform1f(gl.getUniformLocation(postProg, 'uExposure'), preset.exposure);
    gl.uniform1f(gl.getUniformLocation(postProg, 'uSaturation'), saturation);
    gl.uniform1f(gl.getUniformLocation(postProg, 'uContrast'), contrast);
    gl.uniform1f(gl.getUniformLocation(postProg, 'uFade'), opts.fade ?? 1.0);
    gl.bindVertexArray(emptyVAO);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  return { renderFrame };
}

