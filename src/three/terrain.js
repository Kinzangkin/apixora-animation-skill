// Organic terrain helpers: deterministic value-noise fbm + heightfield / profile geometry.
// Used by environments so land is never a flat box: the same height function builds the
// mesh AND answers groundAt(), so feet, props and shadows sit exactly on the surface.
import * as THREE from 'three';

function hash2(ix, iz, seed) {
  let h = (ix * 374761393 + iz * 668265263 + seed * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295; // 0..1
}

/** smooth 2D value noise in [-1, 1] */
export function valueNoise(x, z, seed = 1) {
  const ix = Math.floor(x), iz = Math.floor(z);
  const fx = x - ix, fz = z - iz;
  const ux = fx * fx * fx * (fx * (fx * 6 - 15) + 10), uz = fz * fz * fz * (fz * (fz * 6 - 15) + 10);
  const a = hash2(ix, iz, seed), b = hash2(ix + 1, iz, seed), c = hash2(ix, iz + 1, seed), d = hash2(ix + 1, iz + 1, seed);
  return (a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz) * 2 - 1;
}

/** fractal (fbm) noise, roughly in [-1, 1] */
export function fbm(x, z, { octaves = 4, seed = 1, lacunarity = 2.03, gain = 0.5 } = {}) {
  let amp = 1, f = 1, sum = 0, norm = 0;
  for (let o = 0; o < octaves; o++) {
    sum += valueNoise(x * f + o * 17.31, z * f - o * 9.17, seed + o * 101) * amp;
    norm += amp; amp *= gain; f *= lacunarity;
  }
  return sum / norm;
}

/** 1D noise along a line (for wobbly dike tops/edges) */
export const noise1 = (s, seed = 1) => valueNoise(s, 0.5, seed);

export const smoothstep = (e0, e1, x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };

/** non-uniform 1D sampling: list of [from, to, step] ranges + exact extra lines */
export function samples(ranges, extra = []) {
  const out = [];
  for (const [a, b, st] of ranges) for (let v = a; v < b - 1e-6; v += st) out.push(+v.toFixed(4));
  out.push(ranges[ranges.length - 1][1], ...extra);
  return [...new Set(out)].sort((p, q) => p - q);
}

/**
 * Heightfield grid on arbitrary (sorted) x / z sample lines.
 * height(x, z) -> y. uv in metres / tile. Normals recomputed so cel shading shows the bumps.
 */
export function heightfieldGeometry(xs, zs, height, { tile = 3 } = {}) {
  const nx = xs.length, nz = zs.length;
  const pos = new Float32Array(nx * nz * 3), uv = new Float32Array(nx * nz * 2);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i, x = xs[i], z = zs[j];
    pos[k * 3] = x; pos[k * 3 + 1] = height(x, z); pos[k * 3 + 2] = z;
    uv[k * 2] = x / tile; uv[k * 2 + 1] = -z / tile;
  }
  const idx = [];
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
    idx.push(a, c, b, b, c, d); // CCW from above (+y normal)
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/**
 * Grid geometry over (u, v) parameters mapped to 3D by fn(u, v) -> [x, y, z]; triangles are
 * split into two material groups by groupOf(uMid, vMid) -> 0|1 (shared vertices: no seams).
 * Winding: u across, v along; flip if normals point inwards.
 */
export function paramGridGeometry(us, vs, fn, { groupOf = () => 0, uvOf = null, flip = false } = {}) {
  const nu = us.length, nv = vs.length;
  const pos = new Float32Array(nu * nv * 3), uv = new Float32Array(nu * nv * 2);
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const k = j * nu + i, p = fn(us[i], vs[j]);
    pos.set(p, k * 3);
    const t = uvOf ? uvOf(us[i], vs[j], p) : [us[i], vs[j]];
    uv[k * 2] = t[0]; uv[k * 2 + 1] = t[1];
  }
  const groups = [[], []];
  for (let j = 0; j < nv - 1; j++) for (let i = 0; i < nu - 1; i++) {
    const a = j * nu + i, b = a + 1, c = a + nu, d = c + 1;
    const gi = groupOf((us[i] + us[i + 1]) / 2, (vs[j] + vs[j + 1]) / 2) ? 1 : 0;
    if (flip) groups[gi].push(a, b, c, b, d, c); else groups[gi].push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex([...groups[0], ...groups[1]]);
  g.addGroup(0, groups[0].length, 0);
  g.addGroup(groups[0].length, groups[1].length, 1);
  g.computeVertexNormals();
  return g;
}

/** Re-mesh a flat contact-shadow decal so it drapes over the terrain (no floating/sinking). */
export function drapeDecal(mesh, heightAt, lift = 0.012, seg = 8) {
  const p = mesh.geometry.parameters || {};
  const w = p.width ?? 1, h = p.height ?? 1;
  const g = new THREE.PlaneGeometry(w, h, seg, seg).rotateX(-Math.PI / 2);
  mesh.updateWorldMatrix(true, false);
  const inv = mesh.matrixWorld.clone().invert(), v = new THREE.Vector3(), pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    v.set(pos.getX(i), 0, pos.getZ(i)).applyMatrix4(mesh.matrixWorld);
    v.y = heightAt(v.x, v.z) + lift;
    v.applyMatrix4(inv);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  mesh.geometry.dispose();
  mesh.geometry = g;
}
