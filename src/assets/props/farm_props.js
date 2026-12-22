// Farm props for the three.js toon world (rice-paddy films). Every factory returns { group, update(...) }
// and adds nothing to the scene; the caller places group and calls update every rendered frame.
// Animation is a PURE function of the update arguments (film seek): no Math.random, no clocks, no
// accumulated state. rand(seed) is used for layout only.
//
//   createSeedBasin()                       update(t, { sort = 0, glowSunk = 0 })
//   createSeedbed()                         update(t, { growth = 1 })
//   createHandTractor()                     update(t, { speed = 1, progress = 0 })   faces +x, origin on ground
//   createClodField(rect, { seed })         update(t, { smoothX = -Infinity, dir = 1 })   world coords (group at origin)
//   createSickle()                          static, origin at the grip, blade towards +y/+x
//   createSprayerTank()                     static, origin at the tank base
//   createDragonflies(count, area, { seed }) update(t)   area = { x0, x1, y0, y1, z0, z1 } world coords
//   createSpiderWebs(points, { seed })      update(t, { visible = 1 })   points = [[x,y,z], ...] webs face +z
//   createRiceSheaves(n, { seed })          update(t, { count = n })   sheaves in a row along +x, pop in
//   createRain(area)                        update(t, { amount = 1 })
//   createPelletThrow()                     update(t, { origin, dir, bursts = [], color })
//   createMist()                            update(t, { origin, dir, amount = 1 })
//   createSwarm(area, { count, seed, color }) update(t, { amount = 1 })
//   createSparkle(area)                     update(t, { amount = 1 })
import * as THREE from 'three';
import { inked, toon, contactShadow } from '../../three/toon_kit.js';
import { riceClumpGeometry, riceMaterial, rand, mudHeight, PADDY } from '../environments/paddy_toon.js';
import { mergeStaticGroup } from '../../three/optimize.js';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
const HIDE = new THREE.Matrix4().makeScale(0, 0, 0);
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const fract = (x) => x - Math.floor(x);

/* -------------------------------- points material (per-point alpha + size) -------------------------------- */
function pointsMaterial({ color = '#ffffff', size = 0.05, additive = false, square = false } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uSize: { value: size }, uOpacity: { value: 1 } },
    vertexShader: /* glsl */`
      attribute float alpha; attribute float psize; varying float vA;
      uniform float uSize;
      void main(){ vA = alpha; vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = uSize * psize * 600.0 / max(0.2, -mv.z); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */`
      uniform vec3 uColor; uniform float uOpacity; varying float vA;
      void main(){ vec2 c = gl_PointCoord - 0.5; float d = length(c);
        ${square ? 'float a = 1.0;' : 'float a = smoothstep(0.5, 0.15, d);'}
        if (a * vA * uOpacity < 0.01) discard;
        gl_FragColor = vec4(uColor, a * vA * uOpacity); }`,
    transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
}
function makePoints(n, mat) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('alpha', new THREE.BufferAttribute(new Float32Array(n), 1));
  g.setAttribute('psize', new THREE.BufferAttribute(new Float32Array(n).fill(1), 1));
  const p = new THREE.Points(g, mat);
  p.frustumCulled = false; p.userData.noShadow = true; p.userData.dynamic = true; p.renderOrder = 3;
  return p;
}
function flag(o) { o.userData.dynamic = true; return o; }

/* -------------------------------- 1. seed basin -------------------------------- */
export function createSeedBasin() {
  const group = new THREE.Group(); group.name = 'seedBasin';
  const R = 0.25, H = 0.17;
  const prof = [[0.17, 0], [0.19, 0.005], [0.225, H * 0.8], [R, H], [R + 0.012, H + 0.006], [R + 0.016, H - 0.01]].map(([x, y]) => new THREE.Vector2(x, y));
  const shell = inked(new THREE.LatheGeometry(prof, 28), '#2f7fd0', { outline: 0.008 });
  const st = new THREE.Group(); st.add(shell);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(0.17, 24).rotateX(-Math.PI / 2), toon('#2a6fb8'));
  floor.position.y = 0.006; st.add(floor);
  const cs = contactShadow(0.34, 0.34, 0.5); cs.position.y = 0.004; st.add(cs);
  group.add(mergeStaticGroup(st));
  const waterY = H * 0.78;
  const water = new THREE.Mesh(new THREE.CircleGeometry(0.217, 28).rotateX(-Math.PI / 2),
    new THREE.MeshToonMaterial({ color: '#9fd8ff', transparent: true, opacity: 0.55, depthWrite: false }));
  water.position.y = waterY; water.renderOrder = 2; water.userData.noShadow = true; group.add(water);
  const N = 60, r = rand(311);
  const seedGeo = new THREE.SphereGeometry(0.0075, 6, 4).scale(1, 1, 2.4);
  const seedMat = toon('#b9781f', { sheen: 0.4, bounce: 0.5 });
  const seeds = flag(new THREE.InstancedMesh(seedGeo, seedMat, N));
  seeds.castShadow = false; group.add(seeds);
  const glowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.9, 0.42, 0.0), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const glow = flag(new THREE.InstancedMesh(new THREE.SphereGeometry(0.011, 6, 4).scale(1, 1, 1.9), glowMat, N));
  glow.userData.noShadow = true; glow.renderOrder = 3; group.add(glow);
  const data = [];
  for (let i = 0; i < N; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r());
    data.push({ float: r() < 0.35, a, d, yaw: r() * 6.28, tilt: r() * 0.6, ph: r() * 6.28, out: 0.15 + r() * 0.75 });
  }
  return {
    group,
    update(t, { sort = 0, glowSunk = 0 } = {}) {
      data.forEach((s, i) => {
        if (s.float) {
          const gone = smooth(s.out - 0.15, s.out, sort);           // each floater is scooped out at its own moment
          if (gone >= 1) { seeds.setMatrixAt(i, HIDE); glow.setMatrixAt(i, HIDE); return; }
          const rr = 0.2 * s.d;
          _p.set(Math.cos(s.a + t * 0.05) * rr, waterY + 0.004 + 0.003 * Math.sin(t * 2.1 + s.ph) + gone * 0.05, Math.sin(s.a + t * 0.05) * rr);
          _e.set(0.1 * Math.sin(t * 1.7 + s.ph), s.yaw + 0.2 * Math.sin(t * 0.6 + s.ph), 0); _s.setScalar(1 - gone);
          seeds.setMatrixAt(i, _m.compose(_p, _q.setFromEuler(_e), _s)); glow.setMatrixAt(i, HIDE);
        } else {
          const rr = 0.155 * s.d;
          _p.set(Math.cos(s.a) * rr, 0.013, Math.sin(s.a) * rr);
          _e.set(s.tilt * 0.3, s.yaw, 0); _s.setScalar(1);
          seeds.setMatrixAt(i, _m.compose(_p, _q.setFromEuler(_e), _s));
          const tw = 0.6 + 0.4 * Math.sin(t * 3 + s.ph * 3);
          glow.setMatrixAt(i, glowSunk > 0 ? _m.compose(_p, _q, _s.setScalar(tw)) : HIDE);
        }
      });
      glowMat.opacity = 0.6 * clamp01(glowSunk);
      seeds.instanceMatrix.needsUpdate = true; glow.instanceMatrix.needsUpdate = true;
    },
  };
}

/* -------------------------------- 2. seedbed (persemaian) -------------------------------- */
export function createSeedbed() {
  const group = new THREE.Group(); group.name = 'seedbed';
  const W = 1.2, D = 0.6, H = 0.09;
  const st = new THREE.Group();
  const bed = inked(new THREE.BoxGeometry(W, H, D, 1, 1, 1), '#7a5636', { outline: 0.012 }); bed.position.y = H / 2; st.add(bed);
  const top = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.04, D - 0.04).rotateX(-Math.PI / 2), toon('#5a3f28', { sheen: 1.6 }));
  top.position.y = H + 0.002; top.receiveShadow = true; st.add(top);
  const cs = contactShadow(W * 0.62, D * 0.7, 0.45); cs.position.y = 0.004; st.add(cs);
  group.add(mergeStaticGroup(st));
  const r = rand(77), pos = [];
  for (let x = -W / 2 + 0.05; x < W / 2 - 0.04; x += 0.06) for (let z = -D / 2 + 0.05; z < D / 2 - 0.04; z += 0.06)
    pos.push([x + (r() - 0.5) * 0.02, z + (r() - 0.5) * 0.02, r() * 6.28, 0.8 + r() * 0.4]);
  const geo = riceClumpGeometry({ height: 0.22, blades: 4, seed: 9, base: '#3fa04a', tip: '#c9f07c', width: 0.008, segments: 3, droop: 0.35, spread: 0.5, dry: 0 });
  const inst = flag(new THREE.InstancedMesh(geo, riceMaterial(), pos.length));
  inst.castShadow = false; inst.receiveShadow = true; group.add(inst);
  return {
    group,
    update(t, { growth = 1 } = {}) {
      const g = clamp01(growth);
      pos.forEach(([x, z, yaw, s], i) => {
        const k = g * s; if (k < 0.01) { inst.setMatrixAt(i, HIDE); return; }
        _p.set(x, H, z); _s.set(0.45 + 0.35 * k, k * 0.9, 0.45 + 0.35 * k);
        inst.setMatrixAt(i, _m.compose(_p, _q.setFromEuler(_e.set(0, yaw, 0)), _s));
      });
      inst.instanceMatrix.needsUpdate = true;
    },
  };
}

/* -------------------------------- 3. hand tractor -------------------------------- */
export function createHandTractor() {
  const group = new THREE.Group(); group.name = 'handTractor';
  const body = new THREE.Group(); body.userData.dynamic = true; group.add(body);
  const WR = 0.28; // wheel radius
  const frame = new THREE.Group();
  const chassis = inked(new THREE.BoxGeometry(0.5, 0.16, 0.34), '#c8352d', { outline: 0.012 }); chassis.position.set(0.02, WR + 0.06, 0); frame.add(chassis);
  const engine = inked(new THREE.BoxGeometry(0.3, 0.24, 0.26), '#3a3a42', { outline: 0.012 }); engine.position.set(0.1, WR + 0.26, 0); frame.add(engine);
  const tank = inked(new THREE.CylinderGeometry(0.08, 0.08, 0.22, 12).rotateX(Math.PI / 2), '#d8402f', { outline: 0.01 }); tank.position.set(0.12, WR + 0.45, 0); frame.add(tank);
  const muffler = inked(new THREE.CylinderGeometry(0.025, 0.025, 0.22, 8), '#777', { outline: 0.006 }); muffler.position.set(0.2, WR + 0.48, 0.12); frame.add(muffler);
  const gear = inked(new THREE.BoxGeometry(0.12, 0.3, 0.12), '#c8352d', { outline: 0.01 }); gear.position.set(0, WR, 0); frame.add(gear);
  // handlebars to the rear (-x), rising to waist height
  for (const z of [-0.2, 0.2]) {
    const bar = inked(new THREE.CylinderGeometry(0.016, 0.016, 1.05, 8), '#2b2b30', { outline: 0.006 });
    bar.position.set(-0.42, WR + 0.42, z * 0.85); bar.rotation.z = Math.PI / 2 - 0.42; frame.add(bar);
    const grip = inked(new THREE.CylinderGeometry(0.022, 0.022, 0.12, 8).rotateX(Math.PI / 2), '#111', { outline: 0.006 });
    grip.position.set(-0.9, WR + 0.64, z * 1.05); frame.add(grip);
  }
  // plough / garu behind the wheels
  const beam = inked(new THREE.BoxGeometry(0.5, 0.04, 0.04), '#55555c', { outline: 0.008 }); beam.position.set(-0.4, WR - 0.02, 0); beam.rotation.z = -0.35; frame.add(beam);
  const share = inked(new THREE.BoxGeometry(0.06, 0.18, 0.4), '#8a8a92', { outline: 0.008 }); share.position.set(-0.62, 0.07, 0); share.rotation.z = 0.3; frame.add(share);
  for (let k = -2; k <= 2; k++) { const tine = inked(new THREE.ConeGeometry(0.015, 0.09, 5).rotateX(Math.PI), '#8a8a92', { outline: 0 }); tine.position.set(-0.64, 0.0, k * 0.08); frame.add(tine); }
  body.add(mergeStaticGroup(frame));
  const wheels = [];
  for (const z of [-0.27, 0.27]) {
    const w = new THREE.Group(); w.position.set(0, WR, z); w.userData.dynamic = true;
    const tyre = inked(new THREE.CylinderGeometry(WR, WR, 0.1, 18).rotateX(Math.PI / 2), '#26262b', { outline: 0.01 }); w.add(tyre);
    const hub = inked(new THREE.CylinderGeometry(0.08, 0.08, 0.12, 10).rotateX(Math.PI / 2), '#c8352d', { outline: 0.006 }); w.add(hub);
    for (let k = 0; k < 10; k++) { // paddy-wheel lugs
      const a = (k / 10) * Math.PI * 2, lug = inked(new THREE.BoxGeometry(0.06, 0.05, 0.12), '#3a3a40', { outline: 0 });
      lug.position.set(Math.cos(a) * (WR + 0.015), Math.sin(a) * (WR + 0.015), 0); lug.rotation.z = a; w.add(lug);
    }
    group.add(w); wheels.push(w);
  }
  const cs = contactShadow(0.75, 0.45, 0.5); cs.position.set(-0.15, 0.006, 0); group.add(cs);
  return {
    group, wheelRadius: WR,
    update(t, { speed = 1, progress = 0 } = {}) {
      // rolling angle from distance travelled (progress in metres if given, else speed * t)
      const dist = progress || speed * t;
      wheels.forEach((w) => { w.rotation.z = -dist / WR; });
      const vib = speed > 0.01 ? 1 : 0.4;
      body.position.y = 0.006 * vib * Math.sin(t * 47) + 0.003 * Math.sin(t * 31);
      body.rotation.x = 0.01 * vib * Math.sin(t * 23);
    },
  };
}

/* -------------------------------- 4. clod field -------------------------------- */
export function createClodField(rect, { seed = 5, spacing = 0.2 } = {}) {
  const group = new THREE.Group(); group.name = 'clodField';
  const r = rand(seed), data = [];
  for (let x = rect.x0 + spacing * 0.5; x < rect.x1; x += spacing) for (let z = rect.z0 + spacing * 0.5; z < rect.z1; z += spacing) {
    const px = x + (r() - 0.5) * spacing * 0.8, pz = z + (r() - 0.5) * spacing * 0.8;
    data.push({ x: px, z: pz, y: mudHeight(px, pz), s: 0.06 + r() * 0.07, yaw: r() * 6.28, tilt: (r() - 0.5) * 0.8, h: 0.55 + r() * 0.5 });
  }
  const geo = new THREE.IcosahedronGeometry(1, 0);
  const inst = flag(new THREE.InstancedMesh(geo, toon('#6e5034', { sheen: 1.3 }), data.length));
  const c = new THREE.Color();
  data.forEach((d, i) => inst.setColorAt(i, c.setRGB(0.85 + r() * 0.3, 0.85 + r() * 0.25, 0.85 + r() * 0.2)));
  inst.castShadow = true; inst.receiveShadow = true; group.add(inst);
  return {
    group,
    update(t, { smoothX = -Infinity, dir = 1 } = {}) {
      data.forEach((d, i) => {
        const worked = dir >= 0 ? smooth(0.25, -0.05, d.x - smoothX) : smooth(0.25, -0.05, smoothX - d.x); // 1 behind the plough
        const k = 1 - worked;
        if (k < 0.02) { inst.setMatrixAt(i, HIDE); return; }
        _p.set(d.x, d.y + d.s * 0.25 * k, d.z); _s.set(d.s, d.s * d.h * k, d.s * 0.9);
        inst.setMatrixAt(i, _m.compose(_p, _q.setFromEuler(_e.set(d.tilt, d.yaw, 0)), _s));
      });
      inst.instanceMatrix.needsUpdate = true;
    },
  };
}

/* -------------------------------- 5. sickle -------------------------------- */
export function createSickle() {
  const group = new THREE.Group(); group.name = 'sickle';
  const handle = inked(new THREE.CylinderGeometry(0.016, 0.019, 0.14, 8), '#8b5a2b', { outline: 0.006 }); handle.position.y = 0.03; group.add(handle);
  const ferrule = inked(new THREE.CylinderGeometry(0.02, 0.02, 0.02, 8), '#6b6b72', { outline: 0.004 }); ferrule.position.y = 0.105; group.add(ferrule);
  // crescent blade (outer arc minus inner arc), extruded thin
  const s = new THREE.Shape();
  const R1 = 0.13, R2 = 0.105, cx = 0.1, cy = 0.11;
  s.absarc(cx, cy, R1, Math.PI, Math.PI * 0.08, true);
  s.absarc(cx + 0.012, cy - 0.006, R2, Math.PI * 0.12, Math.PI * 0.98, false);
  const blade = inked(new THREE.ExtrudeGeometry(s, { depth: 0.004, bevelEnabled: false, curveSegments: 14 }).translate(-0.03, 0, -0.002), '#c9ced6', { outline: 0.004 });
  blade.material.userData.roughness = 0.3;
  group.add(blade);
  return { group: mergeStaticGroup(group), update() {} };
}

/* -------------------------------- 6. knapsack sprayer -------------------------------- */
export function createSprayerTank() {
  const group = new THREE.Group(); group.name = 'sprayerTank';
  const tank = inked(new THREE.CylinderGeometry(0.15, 0.13, 0.42, 14), '#e8e8e2', { outline: 0.01 }); tank.scale.z = 0.6; tank.position.y = 0.21; group.add(tank);
  const cap = inked(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 10), '#d33b2c', { outline: 0.006 }); cap.position.y = 0.44; group.add(cap);
  const band = inked(new THREE.CylinderGeometry(0.153, 0.153, 0.03, 14), '#d33b2c', { outline: 0 }); band.scale.z = 0.6; band.position.y = 0.3; group.add(band);
  const pump = inked(new THREE.CylinderGeometry(0.012, 0.012, 0.45, 6), '#333', { outline: 0.004 }); pump.position.set(0.16, 0.25, 0); pump.rotation.z = 0.15; group.add(pump);
  const hose = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0.1, 0.05, 0.06), new THREE.Vector3(0.25, 0.02, 0.15), new THREE.Vector3(0.38, 0.12, 0.2)]), 12, 0.008, 5), toon('#222'));
  group.add(hose);
  const wand = inked(new THREE.CylinderGeometry(0.008, 0.008, 0.55, 6), '#9a9aa2', { outline: 0.004 });
  wand.position.set(0.55, 0.24, 0.2); wand.rotation.z = -1.1; group.add(wand);
  const nozzle = inked(new THREE.ConeGeometry(0.018, 0.04, 8), '#333', { outline: 0.004 }); nozzle.position.set(0.79, 0.37, 0.2); nozzle.rotation.z = -1.1; group.add(nozzle);
  const cs = contactShadow(0.22, 0.16, 0.5); cs.position.y = 0.004; group.add(cs);
  return { group: mergeStaticGroup(group), nozzleLocal: new THREE.Vector3(0.81, 0.38, 0.2), update() {} };
}

/* -------------------------------- 7. dragonflies -------------------------------- */
export function createDragonflies(count = 5, area = { x0: 0, x1: 4, y0: 0.5, y1: 1.4, z0: -2, z1: 0.5 }, { seed = 21, size = 1.5 } = {}) {
  const group = new THREE.Group(); group.name = 'dragonflies';
  const r = rand(seed), flies = [];
  const wingMat = new THREE.MeshBasicMaterial({ color: '#dff4ff', transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false });
  const wingGeo = new THREE.PlaneGeometry(0.11, 0.026).translate(0.055, 0, 0).rotateX(-Math.PI / 2);
  const cols = ['#e2492f', '#2c7fd6', '#3bb36a', '#e8a21c'];
  for (let i = 0; i < count; i++) {
    const f = new THREE.Group(); f.userData.dynamic = true;
    const col = cols[i % cols.length];
    const body = inked(new THREE.CylinderGeometry(0.007, 0.004, 0.13, 6).rotateZ(Math.PI / 2), col, { outline: 0.003 }); body.position.x = -0.04; f.add(body);
    const thorax = inked(new THREE.SphereGeometry(0.014, 8, 6), col, { outline: 0.003 }); thorax.position.x = 0.03; f.add(thorax);
    const head = inked(new THREE.SphereGeometry(0.012, 8, 6), '#2a2a30', { outline: 0.003 }); head.position.x = 0.05; f.add(head);
    const wings = [];
    for (const [dx, side] of [[0.035, 1], [0.035, -1], [0.015, 1], [0.015, -1]]) {
      const w = new THREE.Mesh(wingGeo, wingMat); w.position.set(dx, 0.008, 0); w.rotation.y = side > 0 ? -Math.PI / 2 - (dx > 0.02 ? 0.25 : -0.15) : Math.PI / 2 + (dx > 0.02 ? 0.25 : -0.15);
      w.userData.side = side; w.userData.noShadow = true; w.renderOrder = 2; f.add(w); wings.push(w);
    }
    f.traverse((o) => { if (o.isMesh) o.castShadow = false; });
    f.scale.setScalar(size); // a bit larger than life: reads on a phone screen
    group.add(f);
    flies.push({ f, wings, ax: 0.3 + r() * 0.7, az: 0.3 + r() * 0.7, ph: r() * 6.28, sp: 0.35 + r() * 0.35, hover: r() * 6.28 });
  }
  const cx = (area.x0 + area.x1) / 2, cy = (area.y0 + area.y1) / 2, cz = (area.z0 + area.z1) / 2;
  const hx = (area.x1 - area.x0) / 2, hy = (area.y1 - area.y0) / 2, hz = (area.z1 - area.z0) / 2;
  const posAt = (d, t, out) => {
    const u = t * d.sp + d.ph;
    // darting flight: smooth Lissajous with a hover/pause rhythm
    const dart = u + 0.6 * Math.sin(u * 2.3 + d.hover);
    return out.set(cx + hx * Math.sin(dart * d.ax * 1.3) * 0.9, cy + hy * 0.8 * Math.sin(dart * 1.7 + d.ph), cz + hz * Math.sin(dart * d.az + 1.1) * 0.9);
  };
  const a = new THREE.Vector3(), b = new THREE.Vector3();
  return {
    group,
    update(t) {
      flies.forEach((d) => {
        posAt(d, t, a); posAt(d, t + 0.05, b);
        d.f.position.copy(a);
        d.f.rotation.set(0, Math.atan2(-(b.z - a.z), b.x - a.x), 0.15 * Math.sin(t * 3 + d.ph));
        d.wings.forEach((w, k) => { w.rotation.x = d.wings[k].userData.side * 0.6 * Math.sin(t * 60 + k * 1.3); });
      });
    },
  };
}

/* -------------------------------- 8. spider webs -------------------------------- */
export function createSpiderWebs(points = [], { seed = 31 } = {}) {
  const group = new THREE.Group(); group.name = 'spiderWebs';
  const r = rand(seed);
  const verts = [], dewPos = [];
  const webMat = new THREE.LineBasicMaterial({ color: '#f4f8ff', transparent: true, opacity: 0.7, depthWrite: false });
  const spiders = [];
  points.forEach(([x, y, z]) => {
    const R = 0.1 + r() * 0.05, spokes = 10;
    for (let k = 0; k < spokes; k++) { const a = (k / spokes) * Math.PI * 2; verts.push(x, y, z, x + Math.cos(a) * R, y + Math.sin(a) * R, z); }
    for (let ring = 1; ring <= 5; ring++) {
      const rr = (ring / 5.5) * R;
      for (let k = 0; k < spokes; k++) {
        const a0 = (k / spokes) * Math.PI * 2, a1 = ((k + 1) / spokes) * Math.PI * 2;
        verts.push(x + Math.cos(a0) * rr, y + Math.sin(a0) * rr, z, x + Math.cos(a1) * rr, y + Math.sin(a1) * rr, z);
        if (ring % 2 === 0 && k % 3 === 0) dewPos.push(x + Math.cos(a0) * rr, y + Math.sin(a0) * rr, z + 0.002);
      }
    }
    const sp = new THREE.Group(); sp.position.set(x, y, z + 0.004);
    const abd = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6).scale(1, 1.3, 0.8), toon('#1b1a20')); abd.position.y = -0.008; sp.add(abd);
    const stripe = new THREE.Mesh(new THREE.SphereGeometry(0.0145, 8, 6, 0, Math.PI * 2, 0.9, 0.5).scale(1, 1.3, 0.8), toon('#e8c53a')); stripe.position.y = -0.008; sp.add(stripe);
    const ceph = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 5), toon('#1b1a20')); ceph.position.y = 0.01; sp.add(ceph);
    for (let k = 0; k < 8; k++) {
      const side = k < 4 ? 1 : -1, a = -0.9 + (k % 4) * 0.6;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.0015, 0.0015, 0.035, 3), toon('#1b1a20'));
      leg.position.set(side * 0.017 * Math.cos(a), 0.008 + 0.017 * Math.sin(a), 0); leg.rotation.z = side * (Math.PI / 2 - a); sp.add(leg);
    }
    sp.traverse((o) => { if (o.isMesh) { o.castShadow = false; } });
    group.add(sp); spiders.push(sp);
  });
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  const lines = new THREE.LineSegments(lg, webMat); lines.userData.noShadow = true; lines.renderOrder = 2; lines.frustumCulled = false; group.add(lines);
  const nD = dewPos.length / 3;
  const dew = makePoints(nD, pointsMaterial({ color: new THREE.Color(2, 2.1, 2.3), size: 0.012, additive: true }));
  dew.geometry.attributes.position.array.set(dewPos); dew.geometry.attributes.position.needsUpdate = true; group.add(dew);
  return {
    group,
    update(t, { visible = 1 } = {}) {
      const v = clamp01(visible);
      group.visible = v > 0.01; webMat.opacity = 0.7 * v;
      const al = dew.geometry.attributes.alpha.array;
      for (let i = 0; i < nD; i++) al[i] = v * Math.pow(0.5 + 0.5 * Math.sin(t * 2.3 + i * 1.7), 3);
      dew.geometry.attributes.alpha.needsUpdate = true;
      spiders.forEach((s, i) => { s.rotation.z = 0.15 * Math.sin(t * 0.7 + i); });
    },
  };
}

/* -------------------------------- 9. rice sheaves -------------------------------- */
export function createRiceSheaves(n = 6, { seed = 41 } = {}) {
  const group = new THREE.Group(); group.name = 'riceSheaves';
  const r = rand(seed);
  const stalkGeo = riceClumpGeometry({ height: 0.55, blades: 18, seed: 61, base: '#b88a2c', tip: '#f2cf5b', width: 0.018, segments: 4, droop: 0.25, spread: 0.18, dry: 0.4 });
  const panicleGeo = riceClumpGeometry({ height: 0.24, blades: 14, seed: 63, base: '#d6a53a', tip: '#f7d870', width: 0.016, segments: 4, droop: 1.6, spread: 1.4, dry: 0.3 });
  const mat = riceMaterial();
  const sheaves = [];
  for (let i = 0; i < n; i++) {
    const s = new THREE.Group(); s.userData.dynamic = true;
    const stalks = new THREE.Mesh(stalkGeo, mat); stalks.castShadow = true; s.add(stalks);
    const band = inked(new THREE.TorusGeometry(0.036, 0.008, 6, 14).rotateX(Math.PI / 2), '#7a5a2a', { outline: 0.004 }); band.position.y = 0.2; s.add(band);
    const heads = new THREE.Mesh(panicleGeo, mat); heads.position.y = 0.42; heads.castShadow = true; s.add(heads);
    const cs = contactShadow(0.12, 0.12, 0.5); cs.position.y = 0.004; s.add(cs);
    s.position.set(i * 0.22 + (r() - 0.5) * 0.04, 0, (r() - 0.5) * 0.08); s.rotation.set((r() - 0.5) * 0.2, r() * 6.28, (r() - 0.5) * 0.2);
    group.add(s); sheaves.push(s);
  }
  return {
    group,
    update(t, { count = n } = {}) {
      sheaves.forEach((s, i) => {
        const k = clamp01(count - i);
        const pop = k <= 0 ? 0 : k < 1 ? k * (1 + 0.35 * Math.sin(k * Math.PI)) : 1;
        s.visible = pop > 0.01; s.scale.setScalar(Math.max(0.001, pop));
      });
    },
  };
}

/* -------------------------------- 10. particles -------------------------------- */
export function createRain(area = { x0: -6, x1: 6, y0: 0, y1: 5, z0: -6, z1: 3 }) {
  const N = 900, r = rand(51);
  const pos = new Float32Array(N * 6), seeds = [];
  for (let i = 0; i < N; i++) seeds.push([area.x0 + r() * (area.x1 - area.x0), area.z0 + r() * (area.z1 - area.z0), r(), 0.8 + r() * 0.4]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.LineBasicMaterial({ color: '#dbeaff', transparent: true, opacity: 0.55, depthWrite: false });
  const lines = new THREE.LineSegments(g, mat); lines.frustumCulled = false; lines.userData.noShadow = true; lines.userData.dynamic = true; lines.renderOrder = 3;
  const H = area.y1 - area.y0, len = 0.22, wind = 0.06;
  return {
    group: lines,
    update(t, { amount = 1 } = {}) {
      const a = clamp01(amount), n = Math.floor(N * a);
      lines.visible = n > 0; mat.opacity = 0.55 * Math.min(1, a * 2);
      for (let i = 0; i < n; i++) {
        const [x, z, ph, sp] = seeds[i];
        const y = area.y1 - fract(ph + t * 1.6 * sp) * H;
        pos.set([x + wind * (area.y1 - y), y, z, x + wind * (area.y1 - y - len), y - len, z], i * 6);
      }
      g.setDrawRange(0, n * 2); g.attributes.position.needsUpdate = true;
    },
  };
}

export function createPelletThrow({ perBurst = 40, maxBursts = 6, size = 0.022 } = {}) {
  const N = perBurst * maxBursts, r = rand(61), seeds = [];
  for (let i = 0; i < N; i++) seeds.push([r() * 0.3 - 0.15, 0.55 + r() * 0.9, r() * 0.25, (r() - 0.5) * 0.9, 0.7 + r() * 0.6]);
  const mat = pointsMaterial({ color: '#f4f1e6', size, square: false });
  const pts = makePoints(N, mat);
  const P = pts.geometry.attributes.position.array, A = pts.geometry.attributes.alpha.array;
  const side = new THREE.Vector3(), dd = new THREE.Vector3();
  return {
    group: pts,
    update(t, { origin = new THREE.Vector3(), dir = new THREE.Vector3(1, 0, 0), bursts = [], color } = {}) {
      if (color) mat.uniforms.uColor.value.set(color);
      dd.set(dir.x, 0, dir.z).normalize(); side.set(-dd.z, 0, dd.x);
      const ground = PADDY.waterY + 0.01;
      for (let b = 0; b < maxBursts; b++) {
        const t0 = bursts[b];
        for (let j = 0; j < perBurst; j++) {
          const i = b * perBurst + j, [lat, up, delay, spread, spd] = seeds[i];
          const tau = t0 === undefined ? -1 : t - t0 - delay * 0.35;
          if (tau < 0 || tau > 1.4) { A[i] = 0; continue; }
          const vh = 2.2 * spd, vy = 1.6 * up;
          let y = origin.y + vy * tau - 4.9 * tau * tau;
          const landed = y < ground;
          const tl = landed ? (vy + Math.sqrt(vy * vy + 19.6 * (origin.y - ground))) / 9.8 : tau;
          if (landed) y = ground;
          const h = vh * tl;
          P[i * 3] = origin.x + dd.x * h + side.x * (lat + spread * h * 0.35);
          P[i * 3 + 1] = y;
          P[i * 3 + 2] = origin.z + dd.z * h + side.z * (lat + spread * h * 0.35);
          A[i] = landed ? Math.max(0, 1 - (tau - tl) * 3) : 1;
        }
      }
      pts.geometry.attributes.position.needsUpdate = true; pts.geometry.attributes.alpha.needsUpdate = true;
    },
  };
}

export function createMist({ count = 260 } = {}) {
  const r = rand(71), seeds = [];
  for (let i = 0; i < count; i++) seeds.push([r(), r() * 6.28, r(), 0.6 + r() * 0.8]);
  const mat = pointsMaterial({ color: '#eef6f2', size: 0.035 });
  const pts = makePoints(count, mat);
  const P = pts.geometry.attributes.position.array, A = pts.geometry.attributes.alpha.array, S = pts.geometry.attributes.psize.array;
  const dd = new THREE.Vector3(), u = new THREE.Vector3(), v = new THREE.Vector3();
  return {
    group: pts,
    update(t, { origin = new THREE.Vector3(), dir = new THREE.Vector3(1, -0.3, 0), amount = 1 } = {}) {
      const a = clamp01(amount);
      dd.copy(dir).normalize(); u.set(-dd.z, 0, dd.x).normalize(); if (u.lengthSq() < 0.01) u.set(1, 0, 0); v.crossVectors(dd, u);
      for (let i = 0; i < count; i++) {
        const [ph, ang, rad, sp] = seeds[i];
        const age = fract(ph + t * 1.4 * sp);
        const L = age * 1.3, cone = 0.06 + age * 0.45 * rad;
        P[i * 3] = origin.x + dd.x * L + (u.x * Math.cos(ang) + v.x * Math.sin(ang)) * cone;
        P[i * 3 + 1] = origin.y + dd.y * L + (u.y * Math.cos(ang) + v.y * Math.sin(ang)) * cone - age * age * 0.25;
        P[i * 3 + 2] = origin.z + dd.z * L + (u.z * Math.cos(ang) + v.z * Math.sin(ang)) * cone;
        A[i] = a * 0.32 * Math.sin(Math.PI * age); S[i] = 0.4 + age * 1.6;
      }
      pts.geometry.attributes.position.needsUpdate = true; pts.geometry.attributes.alpha.needsUpdate = true; pts.geometry.attributes.psize.needsUpdate = true;
    },
  };
}

export function createSwarm(area = { x0: -6, x1: -0.5, y0: 0.05, y1: 0.8, z0: -4, z1: 0.4 }, { count = 400, seed = 81, color = '#5a3a1c' } = {}) {
  const r = rand(seed), seeds = [];
  for (let i = 0; i < count; i++) seeds.push([area.x0 + r() * (area.x1 - area.x0), area.y0 + r() * (area.y1 - area.y0), area.z0 + r() * (area.z1 - area.z0), r() * 6.28, r()]);
  const mat = pointsMaterial({ color, size: 0.03 });
  const pts = makePoints(count, mat);
  const P = pts.geometry.attributes.position.array, A = pts.geometry.attributes.alpha.array;
  return {
    group: pts,
    update(t, { amount = 1 } = {}) {
      const a = clamp01(amount);
      for (let i = 0; i < count; i++) {
        const [x, y, z, ph, k] = seeds[i];
        // short hops: mostly sitting, sudden jumps (planthoppers)
        const hop = Math.pow(Math.max(0, Math.sin(t * (2 + k * 3) + ph)), 12);
        P[i * 3] = x + 0.06 * Math.sin(t * 0.7 + ph) + 0.05 * hop * Math.cos(ph * 3);
        P[i * 3 + 1] = y + 0.12 * hop + 0.01 * Math.sin(t * 9 + ph);
        P[i * 3 + 2] = z + 0.06 * Math.cos(t * 0.6 + ph * 2);
        A[i] = k < a ? 1 : 0;
      }
      pts.geometry.attributes.position.needsUpdate = true; pts.geometry.attributes.alpha.needsUpdate = true;
    },
  };
}

export function createSparkle(area = { x0: -6, x1: 6, y0: 0.3, y1: 2.2, z0: -5, z1: 1 }, { count = 160, seed = 91 } = {}) {
  const r = rand(seed), seeds = [];
  for (let i = 0; i < count; i++) seeds.push([area.x0 + r() * (area.x1 - area.x0), area.y0 + r() * (area.y1 - area.y0), area.z0 + r() * (area.z1 - area.z0), r(), 0.6 + r() * 0.8]);
  const mat = pointsMaterial({ color: new THREE.Color(2.4, 1.9, 0.7), size: 0.05, additive: true });
  const pts = makePoints(count, mat);
  const P = pts.geometry.attributes.position.array, A = pts.geometry.attributes.alpha.array, S = pts.geometry.attributes.psize.array;
  return {
    group: pts,
    update(t, { amount = 1 } = {}) {
      const a = clamp01(amount);
      for (let i = 0; i < count; i++) {
        const [x, y, z, ph, sp] = seeds[i];
        const life = fract(ph + t * 0.45 * sp);
        P[i * 3] = x; P[i * 3 + 1] = y + life * 0.35; P[i * 3 + 2] = z;
        const tw = Math.sin(Math.PI * life);
        A[i] = a * tw * tw; S[i] = 0.4 + 1.2 * tw;
      }
      pts.geometry.attributes.position.needsUpdate = true; pts.geometry.attributes.alpha.needsUpdate = true; pts.geometry.attributes.psize.needsUpdate = true;
    },
  };
}
