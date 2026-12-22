// Reusable three.js cartoon toolkit (Apixora "toon world" style).
// - toonGradient(): stepped light ramp for MeshToonMaterial (cel shading)
// - toon(color): MeshToonMaterial preset
// - addOutline(mesh): inverted-hull ink outline (thickness in world units)
// - createSky(): painted gradient sky dome with sun glow
// - createToonWater(): stylised water (sky fresnel + banded ripples + edge foam)
// - windify(material): vertex wind sway for instanced plants (by height)
// - tick(t): advance shared time uniform (call once per frame)
import * as THREE from 'three';

export const shared = { uTime: { value: 0 } };
export function tick(t) { shared.uTime.value = t; }

let _grad = null;
export function toonGradient() {
  if (_grad) return _grad;
  // 4 tones: deep shadow, shadow, lit, highlight
  const data = new Uint8Array([90, 90, 90, 255, 165, 165, 165, 255, 235, 235, 235, 255, 255, 255, 255, 255]);
  _grad = new THREE.DataTexture(data, 4, 1, THREE.RGBAFormat);
  _grad.minFilter = _grad.magFilter = THREE.NearestFilter;
  _grad.needsUpdate = true;
  return _grad;
}

// Painterly toon shading shared by every toon material (the light kit animates these):
//  - hue-shifted shadows: the dark side is multiplied by a violet tint instead of plain grey
//  - warm/cool split: lit side tinted by the key colour, so light and shadow differ in HUE
//  - soft band edge wobble (hand-painted terminator, not a ruler-straight line)
//  - fresnel rim sheen on silhouettes facing the light (reads round forms on 3D objects)
//  - ground bounce: faces pointing down pick up a little warm green from the ground
export const toonUniforms = {
  uShadeTint: { value: new THREE.Color('#b8aef5') },
  uLitTint: { value: new THREE.Color('#fff6e6') },
  uSheen: { value: new THREE.Color('#fff2d0') },
  uSheenAmt: { value: 0.32 },
  uBounce: { value: new THREE.Color('#9cc46a') },
};
export function stylizeToon(material, { sheen = 1, bounce = 1 } = {}) {
  const prev = material.onBeforeCompile;
  material.onBeforeCompile = (shader, r) => {
    if (prev) prev(shader, r);
    Object.assign(shader.uniforms, toonUniforms);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform vec3 uShadeTint, uLitTint, uSheen, uBounce; uniform float uSheenAmt;
        float tkHash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 45758.5453); }`)
      .replace('#include <opaque_fragment>', `
        {
          float alb = max(dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114)), 1e-3);
          float lum = dot(outgoingLight, vec3(0.299, 0.587, 0.114));
          float shade = clamp(lum / alb, 0.0, 1.5);
          // painterly wobble of the light/shadow terminator
          float wob = (tkHash(floor(gl_FragCoord.xy / 3.0)) - 0.5) * 0.06;
          float litK = smoothstep(0.42, 0.9, shade + wob);
          outgoingLight *= mix(uShadeTint, uLitTint, litK);
          vec3 Vv = normalize(vViewPosition);
          float fres = pow(1.0 - clamp(abs(dot(normal, Vv)), 0.0, 1.0), 3.0);
          outgoingLight += uSheen * fres * litK * uSheenAmt * ${sheen.toFixed(2)} * alb;
          float down = clamp(-dot(normal, (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz), 0.0, 1.0);
          outgoingLight += uBounce * down * 0.12 * ${bounce.toFixed(2)} * diffuseColor.rgb;
        }
        #include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => `stylized-${sheen}-${bounce}`;
  return material;
}

export function toon(color, extra = {}) {
  const { sheen, bounce, ...rest } = extra;
  return stylizeToon(new THREE.MeshToonMaterial({ color, gradientMap: toonGradient(), ...rest }), { sheen: sheen ?? 1, bounce: bounce ?? 1 });
}

export const INK = new THREE.Color('#1d1a24');

// Inverted hull outline: back faces pushed out along normals, flat ink colour.
const hullCache = new Map();
function hullMaterial(thickness, color) {
  const key = thickness + '|' + color;
  if (hullCache.has(key)) return hullCache.get(key);
  const m = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uThick: { value: thickness }, uColor: { value: new THREE.Color(color) } }]),
    vertexShader: /* glsl */`
      uniform float uThick;
      #include <common>
      #include <fog_pars_vertex>
      void main(){
        vec3 p = position + normalize(normal) * uThick;
        vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uColor;
      #include <common>
      #include <fog_pars_fragment>
      void main(){ gl_FragColor = vec4(uColor, 1.0);
        #include <fog_fragment>
      }`,
    side: THREE.BackSide,
    fog: true,
  });
  hullCache.set(key, m);
  return m;
}

export function addOutline(mesh, thickness = 0.03, color = '#1d1a24') {
  const hull = new THREE.Mesh(mesh.geometry, hullMaterial(thickness, color));
  hull.userData.isHull = true;
  hull.castShadow = false; hull.receiveShadow = false;
  hull.raycast = () => {};
  mesh.add(hull);
  return mesh;
}

// Convenience: toon mesh + outline + shadows
export function inked(geometry, color, { outline = 0.03, cast = true, receive = true, map = null } = {}) {
  const m = new THREE.Mesh(geometry, toon(color, map ? { map } : {}));
  m.castShadow = cast; m.receiveShadow = receive;
  if (outline) addOutline(m, outline);
  return m;
}

// Shared sky uniforms (the light kit changes them per time of day)
export const skyUniforms = {
  uTop: { value: new THREE.Color('#4fa3e8') }, uHor: { value: new THREE.Color('#d4efff') }, uGround: { value: new THREE.Color('#bfe3c0') },
  uSun: { value: new THREE.Vector3(0.7, 0.6, 0.4).normalize() }, uSunColor: { value: new THREE.Color(1.8, 1.6, 1.1) },
  uSunSize: { value: 0.997 }, uStars: { value: 0.0 }, uTime: shared.uTime,
};
export function createSky({ sunDir } = {}) {
  if (sunDir) skyUniforms.uSun.value.copy(sunDir).normalize();
  const geo = new THREE.SphereGeometry(400, 32, 16);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyUniforms,
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      uniform vec3 uTop,uHor,uGround,uSun,uSunColor; uniform float uSunSize,uStars,uTime; varying vec3 vDir;
      float hash(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7))) * 43758.5453); }
      void main(){
        float h = vDir.y;
        vec3 c = h > 0.0 ? mix(uHor, uTop, smoothstep(0.0, 0.55, h)) : mix(uHor, uGround, smoothstep(0.0, 0.08, -h));
        float s = max(dot(vDir, uSun), 0.0);
        // toon sun/moon disc (HDR so the bloom keeps its colour) + soft halo
        c += uSunColor * (smoothstep(uSunSize - 0.002, uSunSize, s) + pow(s, 30.0) * 0.18);
        if (uStars > 0.0 && h > 0.05) {
          vec3 q = floor(vDir * 220.0);
          float st = step(0.9965, hash(q)) * (0.6 + 0.4 * sin(uTime * 3.0 + hash(q + 1.0) * 30.0));
          c += vec3(1.0, 0.95, 0.85) * st * uStars * smoothstep(0.05, 0.3, h);
        }
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const sky = new THREE.Mesh(geo, mat);
  sky.renderOrder = -10;
  return sky;
}

// Stylised toon water. Opaque (no sorting issues), reads sky colour by fresnel,
// draws banded ripple highlights and soft foam near plot edges.
export const waterUniforms = {
  uDeep: { value: new THREE.Color('#3d8fb8') }, uShallow: { value: new THREE.Color('#7cc9dd') }, uSky: { value: new THREE.Color('#d6f1ff') },
  uSunDir: { value: new THREE.Vector3(0.7, 0.6, 0.4).normalize() }, uSunColor: { value: new THREE.Color(2.2, 1.9, 1.3) },
  uLampPos: { value: new THREE.Vector3(0, -100, 0) }, uLampColor: { value: new THREE.Color(0, 0, 0) },
  uFoamColor: { value: new THREE.Color(0.95, 0.98, 1.0) },
  uRealism: { value: 0 }, // 0 = toon bands/foam, 1 = realistic (fresnel reflection, no bands)
};
export function createToonWater(width, depth, { foamEdge = 0.35 } = {}) {
  const geo = new THREE.PlaneGeometry(width, depth, 1, 1);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.ShaderMaterial({
    fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
      uTime: shared.uTime, uSize: { value: new THREE.Vector2(width, depth) }, uFoam: { value: foamEdge },
    }]),
    vertexShader: `
      varying vec3 vWorld; varying vec2 vUv;
      #include <common>
      #include <fog_pars_vertex>
      void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position,1.0); vWorld = w.xyz;
        vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      uniform float uTime, uFoam; uniform vec3 uDeep,uShallow,uSky,uSunDir,uSunColor,uLampPos,uLampColor,uFoamColor; uniform vec2 uSize; uniform float uRealism;
      varying vec3 vWorld; varying vec2 vUv;
      #include <common>
      #include <fog_pars_fragment>
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
      void main(){
        vec3 V = normalize(cameraPosition - vWorld);
        float fres = pow(1.0 - max(V.y, 0.0), 3.0);
        vec3 c = mix(uShallow, uDeep, 0.35 + 0.3 * noise(vWorld.xz * 0.35));
        // realistic: Schlick-like fresnel (dark, see-through water up close, sky mirror at grazing)
        float fresR = 0.04 + 0.96 * pow(1.0 - max(V.y, 0.0), 5.0);
        c = mix(c, uSky, mix(clamp(fres * 0.9, 0.0, 0.85), clamp(fresR * 1.1, 0.0, 0.95), uRealism));
        c *= mix(1.0, 0.5, uRealism * (1.0 - fresR));
        // banded (toon) ripple highlights — large scale so they never alias into stripes
        float n = noise(vWorld.xz * 1.3 + vec2(uTime * 0.25, uTime * 0.18)) + 0.5 * noise(vWorld.xz * 2.6 - uTime * 0.3);
        float band = smoothstep(1.02, 1.08, n) * (1.0 - smoothstep(1.14, 1.2, n));
        c = mix(c, uFoamColor, band * 0.55 * (1.0 - 0.9 * uRealism));
        // the surface mirrors the lights: rippled normal -> broken glint streaks (HDR -> coloured bloom)
        vec2 eps = vec2(0.08, 0.0);
        float n0 = noise(vWorld.xz * 3.0 + uTime * 0.4);
        vec3 N = normalize(vec3((noise(vWorld.xz * 3.0 + eps.xy + uTime * 0.4) - n0) * 2.2, 1.0, (noise(vWorld.xz * 3.0 + eps.yx + uTime * 0.4) - n0) * 2.2));
        vec3 R = reflect(-V, N);
        c += uSunColor * pow(max(dot(R, normalize(uSunDir)), 0.0), mix(90.0, 260.0, uRealism)) * mix(1.6, 3.0, uRealism);
        vec3 Lp = uLampPos - vWorld;
        float ld = length(Lp);
        c += uLampColor * pow(max(dot(R, Lp / ld), 0.0), 60.0) * 2.0 / (1.0 + ld * ld * 0.08);
        // edge foam
        vec2 d = min(vUv, 1.0 - vUv) * uSize;
        float e = min(d.x, d.y);
        float foam = 1.0 - smoothstep(0.0, uFoam, e + 0.08 * sin(vWorld.x * 6.0 + uTime * 2.0));
        c = mix(c, uFoamColor, foam * mix(0.6, 0.18, uRealism));
        gl_FragColor = vec4(c, 1.0);
        #include <fog_fragment>
      }`,
  });
  mat.uniforms.uTime = shared.uTime; // merge() clones uniforms: re-link the shared clock
  Object.assign(mat.uniforms, waterUniforms); // shared colours/lights for every water plot
  const m = new THREE.Mesh(geo, mat);
  m.receiveShadow = false;
  return m;
}

// Wind sway for instanced plants. Bends proportional to height^2, phase from instance position.
export function windify(material, { strength = 0.08 } = {}) {
  material.userData.wind = true; // optimize.js must not bake these into merged meshes
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = shared.uTime;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        {
          vec3 ip = vec3(0.0);
          #ifdef USE_INSTANCING
            ip = instanceMatrix[3].xyz;
          #endif
          float h = max(position.y, 0.0);
          float w = sin(uTime * 1.6 + ip.x * 0.7 + ip.z * 0.45) + 0.4 * sin(uTime * 3.1 + ip.z * 1.3);
          transformed.x += w * ${strength.toFixed(3)} * h * h;
          transformed.z += w * ${(strength * 0.4).toFixed(3)} * h * h;
        }`);
    // Thin, tapered blades produce a few NaN pixels (degenerate normals). Invisible in a plain
    // 8-bit render, but UnrealBloom blurs them across the whole screen -> black frame. Sanitize.
    shader.fragmentShader = shader.fragmentShader.replace('#include <dithering_fragment>',
      '#include <dithering_fragment>\n  if (any(isnan(gl_FragColor)) || any(isinf(gl_FragColor))) gl_FragColor = vec4(0.2, 0.45, 0.15, 1.0);');
  };
  return material;
}

// Soft contact ("blob") shadow: grounds objects even outside the sun's shadow map.
let _blobTex = null;
function blobTexture() {
  if (_blobTex) return _blobTex;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), grd = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  grd.addColorStop(0, 'rgba(255,255,255,0.8)'); grd.addColorStop(0.55, 'rgba(255,255,255,0.38)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  _blobTex = new THREE.CanvasTexture(c);
  return _blobTex;
}
// one shared colour for every painted shadow (contact blobs + shadow catchers): violet, not grey
export const shadowTint = new THREE.Color('#3a2a78');
export const shadowMaterials = new Set();
export function contactShadow(rx = 0.4, rz = rx, opacity = 0.55) {
  const mat = new THREE.MeshBasicMaterial({ map: blobTexture(), color: shadowTint, transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, fog: true });
  shadowMaterials.add(mat);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(rx * 2, rz * 2).rotateX(-Math.PI / 2), mat);
  m.renderOrder = 1; m.castShadow = false; m.receiveShadow = false;
  m.userData.noShadow = true;
  return m;
}

// Transparent plane that only shows received shadows (for custom-shader surfaces like water)
export function shadowCatcher(width, depth, opacity = 0.34) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(width, depth).rotateX(-Math.PI / 2),
    (() => { const sm = new THREE.ShadowMaterial({ color: shadowTint, opacity, depthWrite: false }); shadowMaterials.add(sm); return sm; })());
  m.receiveShadow = true; m.userData.noShadow = true; m.renderOrder = 1;
  return m;
}

/** Rule: every solid object casts AND receives shadows (outline hulls, sky, decals excluded). */
export function enableShadows(root) {
  root.traverse((o) => {
    if (!o.isMesh) return;
    const hull = o.material && o.material.isShaderMaterial && o.material.side === THREE.BackSide;
    if (hull || o.userData.noShadow) { o.castShadow = false; return; }
    o.castShadow = true; o.receiveShadow = true;
  });
}
