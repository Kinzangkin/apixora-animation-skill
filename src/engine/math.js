// Math & procedural 3D mesh builder (Box, Sphere, Cylinder, Quad) for WebGL2.

import { surfaceId } from './surfaces.js';

export const mat4 = {
  identity() {
    const m = new Float32Array(16);
    m[0] = m[5] = m[10] = m[15] = 1;
    return m;
  },
  multiply(a, b) {
    const out = new Float32Array(16);
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 4; r++) {
        out[c * 4 + r] =
          a[0 * 4 + r] * b[c * 4 + 0] +
          a[1 * 4 + r] * b[c * 4 + 1] +
          a[2 * 4 + r] * b[c * 4 + 2] +
          a[3 * 4 + r] * b[c * 4 + 3];
      }
    }
    return out;
  },
  perspective(fovyRad, aspect, near, far) {
    const f = 1.0 / Math.tan(fovyRad / 2);
    const nf = 1 / (near - far);
    const out = new Float32Array(16);
    out[0] = f / aspect;
    out[5] = f;
    out[10] = (far + near) * nf;
    out[11] = -1;
    out[14] = 2 * far * near * nf;
    return out;
  },
  ortho(left, right, bottom, top, near, far) {
    const lr = 1 / (left - right);
    const bt = 1 / (bottom - top);
    const nf = 1 / (near - far);
    const out = new Float32Array(16);
    out[0] = -2 * lr;
    out[5] = -2 * bt;
    out[10] = 2 * nf;
    out[12] = (left + right) * lr;
    out[13] = (top + bottom) * bt;
    out[14] = (far + near) * nf;
    out[15] = 1;
    return out;
  },
  lookAt(eye, target, up) {
    let zx = eye[0] - target[0], zy = eye[1] - target[1], zz = eye[2] - target[2];
    let len = Math.hypot(zx, zy, zz) || 1;
    zx /= len; zy /= len; zz /= len;
    let xx = up[1] * zz - up[2] * zy;
    let xy = up[2] * zx - up[0] * zz;
    let xz = up[0] * zy - up[1] * zx;
    len = Math.hypot(xx, xy, xz) || 1;
    xx /= len; xy /= len; xz /= len;
    let yx = zy * xz - zz * xy;
    let yy = zz * xx - zx * xz;
    let yz = zx * xy - zy * xx;
    const out = new Float32Array(16);
    out[0] = xx; out[1] = yx; out[2] = zx; out[3] = 0;
    out[4] = xy; out[5] = yy; out[6] = zy; out[7] = 0;
    out[8] = xz; out[9] = yz; out[10] = zz; out[11] = 0;
    out[12] = -(xx * eye[0] + xy * eye[1] + xz * eye[2]);
    out[13] = -(yx * eye[0] + yy * eye[1] + yz * eye[2]);
    out[14] = -(zx * eye[0] + zy * eye[1] + zz * eye[2]);
    out[15] = 1;
    return out;
  },
  trs(tx, ty, tz, ry, sx, sy, sz) {
    const c = Math.cos(ry), s = Math.sin(ry);
    const out = new Float32Array(16);
    out[0] = c * sx;  out[1] = 0;  out[2] = -s * sx; out[3] = 0;
    out[4] = 0;       out[5] = sy; out[6] = 0;       out[7] = 0;
    out[8] = s * sz;  out[9] = 0;  out[10] = c * sz; out[11] = 0;
    out[12] = tx;     out[13] = ty; out[14] = tz;    out[15] = 1;
    return out;
  }
};

// position 3, normal 3, uv 2, colour 3, material 3, surface coordinates 3 + surface id 1
const STRIDE = 18;

export function createMeshBuilder(gl, defaultSurface = null) {
  const verts = [];
  const indices = [];
  let vCount = 0;
  let surf = defaultSurface, grain = 0, shift = 0, parts = 0; // current surface texture, axis the grain follows (0 x, 1 y, 2 z), offset so planks differ

  function pushVert(x, y, z, nx, ny, nz, u, v, r, g, b, rough, metal, emis) {
    const id = emis > 0.3 || (surf === 'auto' && metal > 0.15) ? 0 : surfaceId(surf, [r, g, b]), k = id === 1 ? shift : 0;
    const t = id === 4 || grain === 0 ? [x, y, z] : grain === 1 ? [y, x, z] : [z, x, y];
    verts.push(x, y, z, nx, ny, nz, u, v, r, g, b, rough, metal, emis, t[0] + k, t[1] + k * 0.37, t[2], id);
    return vCount++;
  }

  function addQuad(p0, p1, p2, p3, n, col, mat) {
    const [r, g, b] = col;
    const [rough, metal, emis] = mat;
    const i0 = pushVert(p0[0], p0[1], p0[2], n[0], n[1], n[2], 0, 0, r, g, b, rough, metal, emis);
    const i1 = pushVert(p1[0], p1[1], p1[2], n[0], n[1], n[2], 1, 0, r, g, b, rough, metal, emis);
    const i2 = pushVert(p2[0], p2[1], p2[2], n[0], n[1], n[2], 1, 1, r, g, b, rough, metal, emis);
    const i3 = pushVert(p3[0], p3[1], p3[2], n[0], n[1], n[2], 0, 1, r, g, b, rough, metal, emis);
    indices.push(i0, i1, i2, i0, i2, i3);
  }

  function addBox(cx, cy, cz, sx, sy, sz, col, mat = [0.72, 0.0, 0.0]) {
    const hx = sx / 2, hy = sy / 2, hz = sz / 2;
    const x0 = cx - hx, x1 = cx + hx, y0 = cy - hy, y1 = cy + hy, z0 = cz - hz, z1 = cz + hz;
    addQuad([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],[0,0,1], col, mat);
    addQuad([x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],[0,0,-1], col, mat);
    addQuad([x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[1,0,0], col, mat);
    addQuad([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],[-1,0,0], col, mat);
    addQuad([x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],[0,1,0], col, mat);
    addQuad([x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],[0,-1,0], col, mat);
  }

  function addSphere(cx, cy, cz, rx, ry, rz, col, mat = [0.65, 0.0, 0.0], segs = 12, rings = 8) {
    const [r, g, b] = col;
    const [rough, metal, emis] = mat;
    const start = vCount;
    for (let iy = 0; iy <= rings; iy++) {
      const v = iy / rings;
      const phi = v * Math.PI;
      for (let ix = 0; ix <= segs; ix++) {
        const u = ix / segs;
        const theta = u * Math.PI * 2;
        const nx = Math.sin(phi) * Math.cos(theta);
        const ny = Math.cos(phi);
        const nz = Math.sin(phi) * Math.sin(theta);
        // Ellipsoid normal = position / radius^2 (a squashed sphere is NOT lit like a round one)
        const ex = nx / rx, ey = ny / ry, ez = nz / rz, el = Math.hypot(ex, ey, ez) || 1;
        pushVert(cx + nx * rx, cy + ny * ry, cz + nz * rz, ex / el, ey / el, ez / el, u, v, r, g, b, rough, metal, emis);
      }
    }
    for (let iy = 0; iy < rings; iy++) {
      for (let ix = 0; ix < segs; ix++) {
        const a = start + iy * (segs + 1) + ix;
        const b2 = a + segs + 1;
        indices.push(a, a + 1, b2, a + 1, b2 + 1, b2);
      }
    }
  }

  function addCylinder(cx, cy, cz, rad, len, axis, col, mat = [0.5, 0.2, 0.0], segs = 14) {
    const [r, g, b] = col;
    const [rough, metal, emis] = mat;
    const hl = len / 2;
    const start = vCount;
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      if (axis === 'y') {
        pushVert(cx + ca * rad, cy - hl, cz + sa * rad, ca, 0, sa, i / segs, 0, r, g, b, rough, metal, emis);
        pushVert(cx + ca * rad, cy + hl, cz + sa * rad, ca, 0, sa, i / segs, 1, r, g, b, rough, metal, emis);
      } else {
        pushVert(cx + ca * rad, cy + sa * rad, cz - hl, ca, sa, 0, i / segs, 0, r, g, b, rough, metal, emis);
        pushVert(cx + ca * rad, cy + sa * rad, cz + hl, ca, sa, 0, i / segs, 1, r, g, b, rough, metal, emis);
      }
    }
    for (let i = 0; i < segs; i++) {
      const p = start + i * 2;
      indices.push(p, p + 1, p + 2, p + 1, p + 3, p + 2);
    }
    if (axis === 'y') {
      // Closed caps: without them balconies, barrels and pedestals look like hollow rings
      for (const side of [-1, 1]) {
        const c0 = pushVert(cx, cy + side * hl, cz, 0, side, 0, 0.5, 0.5, r, g, b, rough, metal, emis);
        const ring = vCount;
        for (let i = 0; i <= segs; i++) {
          const a = (i / segs) * Math.PI * 2;
          pushVert(cx + Math.cos(a) * rad, cy + side * hl, cz + Math.sin(a) * rad, 0, side, 0, 0, 0, r, g, b, rough, metal, emis);
        }
        for (let i = 0; i < segs; i++) indices.push(c0, ring + i, ring + i + 1);
      }
    }
    if (axis === 'z') {
      for (const side of [-1, 1]) {
        const centerIdx = pushVert(cx, cy, cz + side * hl, 0, 0, side, 0.5, 0.5, r, g, b, rough, metal, emis);
        const ringStart = vCount;
        for (let i = 0; i <= segs; i++) {
          const a = (i / segs) * Math.PI * 2;
          pushVert(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, cz + side * hl, 0, 0, side, 0, 0, r, g, b, rough, metal, emis);
        }
        for (let i = 0; i < segs; i++) {
          if (side > 0) indices.push(centerIdx, ringStart + i, ringStart + i + 1);
          else indices.push(centerIdx, ringStart + i + 1, ringStart + i);
        }
      }
    }
  }

  // ---- Modeling tools (see knowledge/MODELING_SKILL.md) ----

  /**
   * Revolve a profile around the Y axis: towers, lamps, bottles, barrels, roofs, columns.
   * profile = [[radius, y, color, mat?], ...] listed bottom -> top. Two points at the same y make a ledge.
   */
  function addLathe(cx, cz, profile, segs = 40, mat = [0.7, 0, 0]) {
    for (let k = 0; k < profile.length - 1; k++) {
      const [r0, y0, c0, m0] = profile[k];
      const [r1, y1] = profile[k + 1];
      const dy = y1 - y0, dr = r1 - r0, len = Math.hypot(dy, dr);
      if (len < 1e-5) continue;
      const m = m0 || mat;
      const start = vCount;
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
        pushVert(cx + ca * r0, y0, cz + sa * r0, (ca * dy) / len, -dr / len, (sa * dy) / len, 0, 0, ...c0, ...m);
        pushVert(cx + ca * r1, y1, cz + sa * r1, (ca * dy) / len, -dr / len, (sa * dy) / len, 0, 1, ...c0, ...m);
      }
      for (let i = 0; i < segs; i++) {
        const p = start + i * 2;
        indices.push(p, p + 1, p + 2, p + 1, p + 3, p + 2);
      }
    }
  }

  /** Box with 45-degree chamfered edges. Real objects always have an edge that catches light. */
  function addBevelBox(cx, cy, cz, sx, sy, sz, col, mat = [0.72, 0, 0], bevel = null) {
    const h = [sx / 2, sy / 2, sz / 2];
    const b = Math.min(bevel ?? 0.035, Math.min(...h) * 0.6);
    const at = (v) => [cx + v[0], cy + v[1], cz + v[2]];
    const S = Math.SQRT1_2;
    for (let ax = 0; ax < 3; ax++) {
      const u = (ax + 1) % 3, w = (ax + 2) % 3;
      for (const s1 of [-1, 1]) {
        const face = (i, j) => { const v = [0, 0, 0]; v[ax] = s1 * h[ax]; v[u] = i * (h[u] - b); v[w] = j * (h[w] - b); return at(v); };
        const n = [0, 0, 0]; n[ax] = s1;
        addQuad(face(-1, -1), face(1, -1), face(1, 1), face(-1, 1), n, col, mat);
        for (const s2 of [-1, 1]) {
          const edge = (o, j) => { const v = [0, 0, 0]; v[ax] = s1 * (h[ax] - (o ? b : 0)); v[u] = s2 * (h[u] - (o ? 0 : b)); v[w] = j * (h[w] - b); return at(v); };
          const n2 = [0, 0, 0]; n2[ax] = s1 * S; n2[u] = s2 * S;
          addQuad(edge(0, -1), edge(1, -1), edge(1, 1), edge(0, 1), n2, col.map((c) => Math.min(1, c * 1.12)), mat);
        }
      }
    }
  }

  function addTri(a, b, c, col, mat = [0.8, 0, 0], outwardFrom = null) {
    const e1 = b.map((v, i) => v - a[i]), e2 = c.map((v, i) => v - a[i]);
    let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    const len = Math.hypot(...n) || 1;
    n = n.map((v) => v / len);
    if (outwardFrom) {
      const d = [0, 1, 2].reduce((acc, i) => acc + n[i] * ((a[i] + b[i] + c[i]) / 3 - outwardFrom[i]), 0);
      if (d < 0) n = n.map((v) => -v);
    }
    const cols = Array.isArray(col[0]) ? col : [col, col, col];
    [a, b, c].forEach((p, i) => indices.push(pushVert(...p, ...n, 0, 0, ...cols[i], ...mat)));
  }

  /** Faceted rock with an irregular silhouette and baked occlusion toward its base. */
  function addRock(cx, cy, cz, rx, ry, rz, col, seed = 1, segs = 16, rings = 10) {
    const hash = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453; return v - Math.floor(v); };
    const pt = (i, j) => {
      const ph = (j / rings) * Math.PI, ii = i % segs, th = (ii / segs) * Math.PI * 2;
      const k = 0.80 + 0.34 * hash(j === 0 || j === rings ? 0 : ii, j);
      return [cx + Math.sin(ph) * Math.cos(th) * rx * k, cy + Math.cos(ph) * ry * k, cz + Math.sin(ph) * Math.sin(th) * rz * k];
    };
    const tri = (a, b, c) => {
      const tone = 0.75 + 0.5 * hash(a[0], b[2]);
      const shade = (p) => { const ao = 0.35 + 0.65 * Math.min(1, Math.max(0, (p[1] - cy + ry * 0.4) / (ry * 1.2))); return col.map((v) => v * tone * ao); };
      addTri(a, b, c, [shade(a), shade(b), shade(c)], [0.92, 0, 0], [cx, cy, cz]);
    };
    for (let j = 0; j < rings; j++) {
      for (let i = 0; i < segs; i++) {
        const a = pt(i, j), b = pt(i + 1, j), c = pt(i, j + 1), d = pt(i + 1, j + 1);
        tri(a, b, c); tri(b, d, c);
      }
    }
  }

  /** Gable roof, ridge along X, built from overlapping shingle rows with visible lips. y = eave height. */
  function addGableRoof(cx, y, cz, w, h, d, col, mat = [0.8, 0, 0], rows = 6) {
    const x0 = cx - w / 2, x1 = cx + w / 2, t = 0.055;
    for (const s of [-1, 1]) {
      const nl = Math.hypot(h, d / 2), n = [0, d / 2 / nl, (s * h) / nl];
      for (let i = 0; i < rows; i++) {
        const f0 = i / rows, f1 = (i + 1) / rows;
        const zA = cz + s * (d / 2) * (1 - f0), zB = cz + s * (d / 2) * (1 - f1), yA = y + h * f0, yB = y + h * f1;
        const tiles = Math.max(3, Math.round(w / 0.34));
        for (let k = 0; k < tiles; k++) {
          const off = i % 2 ? 0.5 : 0;
          const a = Math.max(x0, x0 + ((k - off) / tiles) * w), b = Math.min(x1, x0 + ((k + 1 - off) / tiles) * w);
          const v = Math.sin((k + 1) * 12.9 + (i + 1) * 78.2 + s) * 43758.5, tone = 0.86 + 0.26 * (v - Math.floor(v));
          const c = col.map((q) => q * tone);
          addQuad([a, yA + t, zA + s * 0.03], [b, yA + t, zA + s * 0.03], [b, yB, zB], [a, yB, zB], n, c, mat);
          addQuad([a, yA - 0.02, zA + s * 0.03], [b, yA - 0.02, zA + s * 0.03], [b, yA + t, zA + s * 0.03], [a, yA + t, zA + s * 0.03], [0, 0, s], c.map((q) => q * 0.55), mat);
        }
        if (i === rows - 1) {
          const a = x1 - 0.5 * (w / tiles);
          if (i % 2) addQuad([a, yA + t, zA + s * 0.03], [x1, yA + t, zA + s * 0.03], [x1, yB, zB], [a, yB, zB], n, col, mat);
        } else if (i % 2) {
          const a = x1 - 0.5 * (w / tiles);
          addQuad([a, yA + t, zA + s * 0.03], [x1, yA + t, zA + s * 0.03], [x1, yB, zB], [a, yB, zB], n, col, mat);
        }
      }
    }
    addBevelBox(cx, y + h + 0.03, cz, w + 0.06, 0.12, 0.16, col.map((q) => q * 0.7), mat, 0.03);
  }

  /** Soft light cone along X for beams. Draw with { glow: true } so it is additive, never solid. */
  function addLightCone(len, r0, r1, col, strength = 0.35, dir = 1, segs = 28, steps = 10) {
    const pos = (g, i) => { const f = g / steps, a = (i / segs) * Math.PI * 2, r = r0 + (r1 - r0) * f; return [dir * len * f, Math.sin(a) * r, Math.cos(a) * r]; };
    const start = vCount;
    for (let g = 0; g <= steps; g++) {
      const k = strength * Math.pow(1 - g / steps, 1.6);
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        pushVert(...pos(g, i), 0, Math.sin(a), Math.cos(a), 0, 0, ...col, 1, 0, k);
      }
    }
    for (let g = 0; g < steps; g++) for (let i = 0; i < segs; i++) {
      const a = start + g * (segs + 1) + i, b = a + segs + 1;
      indices.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }

  /**
   * Place anything: every vertex pushed inside fn() is scaled, rotated (z, then x, then y) and moved to `pos`. Nestable.
   * s = number, or [sx, sy, sz].   b.at([2, 0.06, -3], { ry: 0.4, s: 1.2 }, () => PROPS.pohon.build(b))
   */
  function at(pos, { ry = 0, rx = 0, rz = 0, s = 1 } = {}, fn) {
    const first = verts.length, S = Array.isArray(s) ? s : [s, s, s];
    fn();
    const [cy, sy, cx, sx, cz, sz] = [Math.cos(ry), Math.sin(ry), Math.cos(rx), Math.sin(rx), Math.cos(rz), Math.sin(rz)];
    const rot = (x, y, z) => {
      const x1 = x * cz - y * sz, y1 = x * sz + y * cz;
      const y2 = y1 * cx - z * sx, z2 = y1 * sx + z * cx;
      return [x1 * cy + z2 * sy, y2, -x1 * sy + z2 * cy];
    };
    for (let i = first; i < verts.length; i++) if (!Number.isFinite(verts[i])) throw new Error('bentuk menghasilkan angka rusak (NaN); biasanya warna diisi di opsi angka atau sebaliknya');
    for (let i = first; i < verts.length; i += STRIDE) {
      const p = rot(verts[i] * S[0], verts[i + 1] * S[1], verts[i + 2] * S[2]);
      const n = rot(verts[i + 3] / S[0], verts[i + 4] / S[1], verts[i + 5] / S[2]), l = Math.hypot(...n) || 1;
      for (let k = 0; k < 3; k++) { verts[i + k] = p[k] + pos[k]; verts[i + 3 + k] = n[k] / l; }
    }
  }

  function build() {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
    const stride = STRIDE * 4;
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, stride, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, stride, 3 * 4);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, stride, 6 * 4);
    gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 3, gl.FLOAT, false, stride, 8 * 4);
    gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 3, gl.FLOAT, false, stride, 11 * 4);
    gl.enableVertexAttribArray(5); gl.vertexAttribPointer(5, 4, gl.FLOAT, false, stride, 14 * 4);
    const ebo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ebo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(indices), gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { vao, count: indices.length };
  }

  /** Everything built inside fn() gets this surface texture (see surfaces.js), unless its own material names one. */
  function surface(name, fn) {
    surfaceId(name);
    const before = surf; surf = name;
    try { fn(); } finally { surf = before; }
  }
  const longest = (sx, sy, sz) => (sx >= sy && sx >= sz ? 0 : sy >= sz ? 1 : 2);
  /** A material may carry a surface name as 4th value: [rough, metal, emissive, 'beton'] */
  const textured = (fn, axisOf = () => 0) => (...a) => {
    const m = a.find((v) => Array.isArray(v) && typeof v[3] === 'string'), before = surf, g = grain;
    if (m) surf = m[3];
    grain = axisOf(...a); shift = (parts++ * 1.618) % 7;
    try { return fn(...a); } finally { surf = before; grain = g; }
  };
  const boxAxis = (x, y, z, sx, sy, sz) => longest(sx, sy, sz);
  return {
    addBox: textured(addBox, boxAxis), addBevelBox: textured(addBevelBox, boxAxis), addSphere: textured(addSphere), addQuad: textured(addQuad), addTri: textured(addTri), addRock: textured((...a) => { const before = surf; if (!surf || surf === 'auto') surf = 'batu'; try { addRock(...a); } finally { surf = before; } }),
    addCylinder: textured(addCylinder, (x, y, z, r, l, axis) => (axis === 'y' ? 1 : 2)), addLathe: textured(addLathe, () => 1), addGableRoof: textured(addGableRoof), addLightCone,
    surface, at, build,
  };
}

export function roundRect(ctx, x, y, w, h, r, fill, stroke) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  if (fill) ctx.fill();
  if (stroke) ctx.stroke();
}
