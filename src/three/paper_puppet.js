// Paper Puppet rig for three.js — "2D character that lives in a 3D world".
//
// Every body part is DRAWN in 2D (Canvas, JS — no PNG). At build time the part's
// silhouette is traced from its alpha mask and extruded into a thin slab, so:
//   - the front face shows the exact 2D drawing (bold ink, flat colours)
//   - the slab has a real thickness (paper/cardboard edge, coloured like ink)
//   - parts occlude, cast shadows and collide like real 3D objects
// Parts hang in a joint hierarchy and rotate in the puppet plane (rotation.z),
// like a wayang / cut-out puppet. A 2-bone IK helper lets hands and feet reach targets.
//
// Part definition (units: metres, y up, origin = the part's pivot/joint):
//   { parent, at:[x,y], z, rect:[x0,y0,x1,y1], draw(ctx, state), live, marker:{name:[x,y]} }
import * as THREE from 'three';
import { stylizeToon } from './toon_kit.js';

const DEFAULT_PX_PER_M = 640;

let _puppetGrad = null;
function puppetGradient() {
  if (_puppetGrad) return _puppetGrad;
  const d = new Uint8Array([175, 175, 175, 255, 228, 228, 228, 255, 255, 255, 255, 255]);
  _puppetGrad = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat);
  _puppetGrad.minFilter = _puppetGrad.magFilter = THREE.NearestFilter;
  _puppetGrad.needsUpdate = true;
  return _puppetGrad;
}

/* --------------------------- rim light (light kit) --------------------------- */
// "Light on the whole character, rim OUTSIDE the ink": every part gets a thin band just
// outside its silhouette. The band glows on the side facing the key light, stronger when
// the light is behind the character (backlight). HDR colour -> the bloom keeps its hue.
export const rimUniforms = {
  uKeyDir: { value: new THREE.Vector3(0.7, 0.6, 0.4).normalize() },   // direction TO the light
  uCamDir: { value: new THREE.Vector3(0, 0, 1) },                    // direction TO the camera
  uRimColor: { value: new THREE.Color(2.2, 1.4, 0.6) },
  uRimBase: { value: 0.5 }, uRimBack: { value: 0.8 },
};
let _rimMat = null;
export function rimMaterial() {
  if (_rimMat) return _rimMat;
  _rimMat = new THREE.ShaderMaterial({
    uniforms: rimUniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `
      attribute vec2 outward; attribute float band;
      varying vec3 vN; varying float vBand;
      void main(){
        vN = normalize(mat3(modelMatrix) * vec3(outward, 0.0));
        vBand = band;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 uKeyDir, uCamDir, uRimColor; uniform float uRimBase, uRimBack;
      varying vec3 vN; varying float vBand;
      void main(){
        vec3 L = normalize(uKeyDir);
        // project the light into the screen-ish plane so a light behind still lights the edges
        vec3 Lp = normalize(L - dot(L, uCamDir) * uCamDir + vec3(0.0, 1e-4, 0.0));
        float facing = smoothstep(-0.15, 0.6, dot(normalize(vN), Lp));
        float back = clamp(-dot(L, uCamDir), 0.0, 1.0);                 // light behind the subject
        float k = facing * (uRimBase + uRimBack * back) + back * uRimBack * 0.35;
        float a = k * (1.0 - smoothstep(0.5, 1.0, vBand));
        if (a < 0.01) discard;
        gl_FragColor = vec4(uRimColor * (0.6 + 0.4 * min(k, 1.0)), clamp(a, 0.0, 1.0));
      }`,
  });
  return _rimMat;
}

function buildRing(pts, inset, width, z) {
  // pts: THREE.Vector2[] closed contour (metres). Outward normals from the polygon winding.
  let area = 0;
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; area += a.x * b.y - b.x * a.y; }
  const sgn = area > 0 ? 1 : -1; // CCW -> outward normal = (dy, -dx)
  const n = pts.length, pos = [], out = [], band = [], idx = [];
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n];
    let nx = (p2.y - p0.y) * sgn, ny = -(p2.x - p0.x) * sgn;
    const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
    pos.push(p1.x - nx * inset, p1.y - ny * inset, z, p1.x + nx * width, p1.y + ny * width, z);
    out.push(nx, ny, nx, ny); band.push(0, 1);
    const a = i * 2, b = ((i + 1) % n) * 2;
    idx.push(a, a + 1, b + 1, a, b + 1, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('outward', new THREE.Float32BufferAttribute(out, 2));
  g.setAttribute('band', new THREE.Float32BufferAttribute(band, 1));
  g.setIndex(idx);
  return g;
}

/* ------------------------- silhouette tracing ------------------------- */

function largestComponent(alpha, w, h, thr) {
  const lab = new Int32Array(w * h).fill(-1);
  let best = -1, bestN = 0, id = 0;
  const stack = [];
  for (let i = 0; i < w * h; i++) {
    if (alpha[i] <= thr || lab[i] >= 0) continue;
    let n = 0; lab[i] = id; stack.push(i);
    while (stack.length) {
      const j = stack.pop(); n++;
      const x = j % w, y = (j / w) | 0;
      const nb = [x > 0 ? j - 1 : -1, x < w - 1 ? j + 1 : -1, y > 0 ? j - w : -1, y < h - 1 ? j + w : -1];
      for (const k of nb) if (k >= 0 && lab[k] < 0 && alpha[k] > thr) { lab[k] = id; stack.push(k); }
    }
    if (n > bestN) { bestN = n; best = id; }
    id++;
  }
  return { lab, best };
}

// Moore-neighbour boundary following (clockwise in image space)
const DIRS = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
export function traceSilhouette(alpha, w, h, thr = 24) {
  const { lab, best } = largestComponent(alpha, w, h, thr);
  if (best < 0) return [];
  const inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h && lab[y * w + x] === best;
  let start = -1;
  for (let i = 0; i < w * h; i++) if (lab[i] === best) { start = i; break; }
  const sx = start % w, sy = (start / w) | 0;
  const pts = [[sx, sy]];
  let cx = sx, cy = sy, dir = 0, firstDir = -1;
  for (let guard = 0; guard < w * h * 4; guard++) {
    let found = false;
    for (let k = 0; k < 8; k++) {
      const d = (dir + 6 + k) % 8;
      const nx = cx + DIRS[d][0], ny = cy + DIRS[d][1];
      if (inside(nx, ny)) {
        if (cx === sx && cy === sy) {
          if (firstDir === -1) firstDir = d;
          else if (d === firstDir) return pts.slice(0, -1); // drop the repeated start point
        }
        cx = nx; cy = ny; dir = d; found = true;
        pts.push([cx, cy]);
        break;
      }
    }
    if (!found) break; // single pixel
  }
  return pts;
}

function rdp(pts, eps) {
  if (pts.length < 3) return pts;
  const [a, b] = [pts[0], pts[pts.length - 1]];
  let idx = -1, maxD = 0;
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = Math.abs(dy * pts[i][0] - dx * pts[i][1] + b[0] * a[1] - b[1] * a[0]) / L;
    if (d > maxD) { maxD = d; idx = i; }
  }
  if (maxD <= eps) return [a, b];
  return rdp(pts.slice(0, idx + 1), eps).slice(0, -1).concat(rdp(pts.slice(idx), eps));
}

// RDP on a closed loop: split at the point farthest from the start, simplify both halves.
// (Plain RDP on a loop whose first == last point collapses everything to one point.)
function rdpClosed(pts, eps) {
  if (pts.length < 4) return pts;
  let far = 0, best = -1;
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i][0] - pts[0][0], pts[i][1] - pts[0][1]);
    if (d > best) { best = d; far = i; }
  }
  const a = rdp(pts.slice(0, far + 1), eps);
  const b = rdp(pts.slice(far).concat([pts[0]]), eps);
  return a.slice(0, -1).concat(b.slice(0, -1));
}

function chaikin(pts, iters = 1) {
  let p = pts;
  for (let it = 0; it < iters; it++) {
    const q = [];
    for (let i = 0; i < p.length; i++) {
      const a = p[i], b = p[(i + 1) % p.length];
      q.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
    }
    p = q;
  }
  return p;
}

/* ------------------------------ parts ------------------------------ */

function makeCanvas(rect, s) {
  const c = document.createElement('canvas');
  c.width = Math.max(4, Math.ceil((rect[2] - rect[0]) * s));
  c.height = Math.max(4, Math.ceil((rect[3] - rect[1]) * s));
  return c;
}

let paperGrain = null;
/** optional: a canvas/image multiplied over every drawing (paper fibres). Call before creating puppets. */
export function setPaperGrain(img) { paperGrain = img; }
/** turn a light grain canvas (avg ~0.95) into dark fibres with alpha, for source-atop overlay */
export function grainFromCanvas(src, strength = 2.2) {
  const c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
  const x = c.getContext('2d'); x.drawImage(src, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height), a = d.data;
  for (let i = 0; i < a.length; i += 4) {
    const l = (a[i] * 0.299 + a[i + 1] * 0.587 + a[i + 2] * 0.114) / 255;
    a[i + 3] = Math.min(255, Math.max(0, (1 - l) * 255 * strength)); a[i] = 70; a[i + 1] = 50; a[i + 2] = 40;
  }
  x.putImageData(d, 0, 0);
  return c;
}
function paint(canvas, rect, s, def, state) {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  // metres, y up, origin at pivot
  ctx.setTransform(s, 0, 0, -s, -rect[0] * s, rect[3] * s);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  def.draw(ctx, state);
  // painted volume on top of the flat drawing (only where ink/paint exists: source-atop):
  // soft key light from the upper front, cool core shadow toward the back edge, plus paper grain
  const [x0, y0, x1, y1] = rect, w = x1 - x0, h = y1 - y0;
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  const g = ctx.createLinearGradient(x0 + w * 0.75, y1, x0 + w * 0.1, y0);
  g.addColorStop(0, 'rgba(255,246,225,0.16)'); g.addColorStop(0.45, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(70,40,120,0.18)');
  ctx.fillStyle = g; ctx.fillRect(x0, y0, w, h);
  // grain = dark fibres with alpha (see grainFromTexture); source-atop keeps the silhouette exact
  if (paperGrain) {
    if (!paperGrain._pat || paperGrain._ctx !== ctx) { paperGrain._pat = ctx.createPattern(paperGrain, 'repeat'); paperGrain._ctx = ctx; paperGrain._pat.setTransform(new DOMMatrix().scale(1 / 900)); }
    ctx.fillStyle = paperGrain._pat; ctx.fillRect(x0, y0, w, h); // tiled in metres: same fibre size on every part
  }
  ctx.restore();
  return ctx;
}

function buildSlab(def, canvas, s, thickness) {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const alpha = new Uint8Array(canvas.width * canvas.height);
  for (let i = 0; i < alpha.length; i++) alpha[i] = img[i * 4 + 3];
  let px = traceSilhouette(alpha, canvas.width, canvas.height);
  const dbgTrace = px.length; let dbgAlpha = 0; for (let i = 0; i < alpha.length; i++) if (alpha[i] > 24) dbgAlpha++;
  px = chaikin(rdpClosed(px, 0.9), 1);
  // drop (near-)duplicate neighbours: zero-length edges make the bevel normals NaN
  const clean = [];
  for (const q of px) {
    const prev = clean[clean.length - 1];
    if (!prev || Math.hypot(q[0] - prev[0], q[1] - prev[1]) > 0.35) clean.push(q);
  }
  while (clean.length > 3 && Math.hypot(clean[0][0] - clean.at(-1)[0], clean[0][1] - clean.at(-1)[1]) <= 0.35) clean.pop();
  const r = def.rect;
  const pts = clean.map(([x, y]) => new THREE.Vector2(r[0] + (x + 0.5) / s, r[3] - (y + 0.5) / s));
  const shape = new THREE.Shape(pts);
  let bevel = Math.min(0.004, thickness * 0.2);
  const make = (bv) => new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.001, thickness - bv * 2), bevelEnabled: bv > 0,
    bevelThickness: bv, bevelSize: bv * 0.8, bevelSegments: 2, curveSegments: 2,
  });
  let geo = make(bevel);
  if (geo.attributes.position.array.some(Number.isNaN)) { geo.dispose(); bevel = 0; geo = make(0); } // safety net
  geo.translate(0, 0, -thickness / 2 + bevel);
  // UVs: map x/y back onto the part canvas (caps), sides use a flat edge material
  const pos = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) - r[0]) / (r[2] - r[0]), (pos.getY(i) - r[1]) / (r[3] - r[1]));
  }
  uv.needsUpdate = true;
  // split lid group into back (z<0) and front (z>0) so each can have its own material
  const g0 = geo.groups[0], g1 = geo.groups[1];
  const half = g0.count / 2;
  const firstIsBack = pos.getZ(g0.start) < 0;
  geo.clearGroups();
  geo.addGroup(g0.start, half, firstIsBack ? 1 : 0);
  geo.addGroup(g0.start + half, half, firstIsBack ? 0 : 1);
  geo.addGroup(g1.start, g1.count, 2);
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  geo.userData.dbg = { w: canvas.width, h: canvas.height, alpha: dbgAlpha, trace: dbgTrace, clean: clean.length };
  geo.userData.contour = pts;
  return geo;
}

/**
 * createPaperPuppet({ parts, pxPerM, thickness, edgeColor, state })
 * returns { root, joints, meshes, redraw(), setThickness(t), markerLocal(name) }
 */
export function createPaperPuppet({ parts, pxPerM = DEFAULT_PX_PER_M, thickness = 0.03, edgeColor = '#2a1f1a', backTint = '#c9c2b8', state = {} }) {
  const root = new THREE.Group();
  const joints = {}, meshes = {}, canvases = {}, textures = {}, markers = {};
  const edgeMat = new THREE.MeshToonMaterial({ color: edgeColor, gradientMap: puppetGradient() });
  const pState = state;

  // create joints first (so parents exist regardless of declaration order)
  for (const [name, def] of Object.entries(parts)) {
    const j = new THREE.Group();
    j.name = name;
    joints[name] = j;
  }
  for (const [name, def] of Object.entries(parts)) {
    const j = joints[name];
    j.position.set(def.at?.[0] || 0, def.at?.[1] || 0, def.z || 0);
    j.userData.rest = j.position.clone();
    (def.parent ? joints[def.parent] : root).add(j);
    const c = makeCanvas(def.rect, pxPerM);
    paint(c, def.rect, pxPerM, def, pState);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const front = stylizeToon(new THREE.MeshToonMaterial({ map: tex, gradientMap: puppetGradient() }), { sheen: 0, bounce: 0.5 });
    const back = stylizeToon(new THREE.MeshToonMaterial({ map: tex, gradientMap: puppetGradient(), color: backTint }), { sheen: 0, bounce: 0.5 });
    const mesh = new THREE.Mesh(buildSlab(def, c, pxPerM, def.thickness ?? thickness), [front, back, edgeMat]);
    mesh.castShadow = true; mesh.receiveShadow = true; // hat shades the face, arms shade the body
    mesh.name = name + '_slab';
    j.add(mesh);
    const t0 = def.thickness ?? thickness;
    const ring = new THREE.Mesh(buildRing(mesh.geometry.userData.contour, 0.003, 0.009, -t0 / 2 - 0.0015), rimMaterial());
    ring.renderOrder = 2; ring.userData.noShadow = true; ring.name = name + '_rim';
    j.add(ring); mesh.userData.ring = ring;
    for (const [mName, p] of Object.entries(def.markers || {})) {
      const m = new THREE.Object3D(); m.position.set(p[0], p[1], 0); j.add(m); markers[`${name}.${mName}`] = m; // e.g. 'footN.sole'
    }
    canvases[name] = c; textures[name] = tex; meshes[name] = mesh;
  }

  const tmp = new THREE.Vector3();
  return {
    root, joints, meshes, markers, state: pState,
    /** repaint live parts (faces, mouths) — silhouette stays the one traced at build */
    redraw() {
      for (const [name, def] of Object.entries(parts)) {
        if (!def.live) continue;
        paint(canvases[name], def.rect, pxPerM, def, pState);
        textures[name].needsUpdate = true;
      }
    },
    setThickness(t) {
      for (const [name, def] of Object.entries(parts)) {
        const m = meshes[name];
        m.geometry.dispose();
        const tt = def.thickness ? def.thickness * t / thickness : t;
        m.geometry = buildSlab(def, canvases[name], pxPerM, tt);
        m.userData.ring.geometry.dispose();
        m.userData.ring.geometry = buildRing(m.geometry.userData.contour, 0.003, 0.009, -tt / 2 - 0.0015);
      }
      thickness = t;
    },
    /** marker position in the puppet root's local frame (x along the plane, y up) */
    markerLocal(name) {
      root.updateMatrixWorld(true);
      markers[name].getWorldPosition(tmp);
      return root.worldToLocal(tmp.clone());
    },
    worldOf(name) { root.updateMatrixWorld(true); return markers[name].getWorldPosition(new THREE.Vector3()); },
  };
}

/** sum of in-plane rotations from root to (and including) joint */
export function planeAngle(joint, root) {
  let a = 0, o = joint;
  while (o && o !== root) { a += o.rotation.z; o = o.parent; }
  return a;
}

/**
 * 2-bone IK in the puppet plane. Bones hang along -y at rest.
 * shoulder/target: Vector2-like {x,y} in root-local; returns {upper, lower} rotations
 * relative to parentAngle. bend = +1 / -1 picks elbow/knee side.
 */
export function solveIK2(shoulder, target, L1, L2, parentAngle, bend = 1) {
  const dx = target.x - shoulder.x, dy = target.y - shoulder.y;
  const d = Math.min(Math.max(Math.hypot(dx, dy), 1e-4), (L1 + L2) * 0.999);
  const a = Math.atan2(dy, dx);
  const cosB = (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d);
  const b = Math.acos(Math.max(-1, Math.min(1, cosB)));
  const upperDir = a + bend * b;
  const ex = shoulder.x + Math.cos(upperDir) * L1, ey = shoulder.y + Math.sin(upperDir) * L1;
  const lowerDir = Math.atan2(target.y - ey, target.x - ex);
  // a bone with rotation r (world) points at angle r - PI/2
  const upperWorld = upperDir + Math.PI / 2;
  const lowerWorld = lowerDir + Math.PI / 2;
  return { upper: upperWorld - parentAngle, lower: lowerWorld - upperWorld };
}
