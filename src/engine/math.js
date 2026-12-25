// Math & procedural 3D mesh builder (Box, Sphere, Cylinder, Quad) for WebGL2.

import { surfaceId, LEAF_ID } from './surfaces.js';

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

  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

  /**
   * Smooth tapered tube through points [[x,y,z], ...]: trunks, branches, roots, stems, cables, pipes.
   * radii = one number or one per point. col = one colour or one per point. Texture grain follows the tube.
   */
  function addTube(pts, radii, col, mat = [0.9, 0, 0, 'kulit_kayu'], segs = 9) {
    const id = surfaceId(mat[3] || surf, Array.isArray(col[0]) ? col[0] : col), R = (i) => (Array.isArray(radii) ? radii[i] : radii), K = (i) => (Array.isArray(col[0]) ? col[i] : col);
    let side = null, along = (parts++ * 1.618) % 7;
    const first = vCount;
    pts.forEach((p, i) => {
      const dir = unit(sub(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(i - 1, 0)]));
      side = unit(side ? cross(dir, cross(side, dir)) : cross(dir, Math.abs(dir[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
      const up = cross(dir, side), r = R(i), c = K(i);
      if (i) along += Math.hypot(...sub(p, pts[i - 1]));
      for (let k = 0; k <= segs; k++) {
        const a = (k / segs) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), n = [0, 1, 2].map((j) => side[j] * ca + up[j] * sa);
        verts.push(p[0] + n[0] * r, p[1] + n[1] * r, p[2] + n[2] * r, ...n, 0, 0, ...c, mat[0], mat[1], mat[2], along, ca * r, sa * r, mat[2] > 0.3 ? 0 : id);
        vCount++;
      }
    });
    for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < segs; k++) { const a = first + i * (segs + 1) + k, b2 = a + segs + 1; indices.push(a, a + 1, b2, a + 1, b2 + 1, b2); }
    [0, pts.length - 1].forEach((i) => { const s = first + i * (segs + 1); for (let k = 1; k < segs - 1; k++) indices.push(s, s + k, s + k + 1); });
  }

  const pushLeaf = (p, n, c, rough, flex, phase) => { verts.push(p[0], p[1], p[2], n[0], n[1], n[2], 0, 0, c[0], c[1], c[2], rough, 0, 0, flex, phase, 0, LEAF_ID); return vCount++; };

  /**
   * One folded leaf or petal. p = where it is attached, dir = where it points, len / wid in metres, col = tip colour (the base is darker).
   * center = middle of the leaf mass: the light then falls on the whole crown as one soft volume instead of on every leaf separately.
   * flex = how far the wind may move it (metres).
   */
  function addLeaf(p, dir, len, wid, col, { center = null, up = [0, 1, 0], fold = 0.25, droop = 0.15, base = 0.55, flex = 0.035, phase = 0, rough = 0.7 } = {}) {
    const d = unit(dir), s = unit(cross(d, Math.abs(d[0] * up[0] + d[1] * up[1] + d[2] * up[2]) > 0.95 ? [1, 0, 0.3] : up)), u = cross(s, d);
    const at3 = (f, w, h) => [0, 1, 2].map((j) => p[j] + d[j] * len * f + s[j] * wid * w + u[j] * len * h - (j === 1 ? droop * len * f * f : 0));
    const h = fold * 0.3, P = [p, at3(0.28, 0.42, h), at3(0.62, 0.40, h * 0.8), at3(1, 0, 0), at3(0.62, -0.40, h * 0.8), at3(0.28, -0.42, h)], face = u[1] < 0 ? u.map((v) => -v) : u;
    const N = (q) => { if (!center) return face; const o = unit(sub(q, center)); return unit([0, 1, 2].map((j) => o[j] * 0.8 + face[j] * 0.35)); };
    const T = (f, side) => col.map((v) => v * (base + (1 - base) * f) * side); // one half is a touch darker: reads as a midrib
    const tone = [T(0, 1), T(0.4, 1), T(0.8, 1), T(1, 1), T(0.8, 0.84), T(0.4, 0.84)];
    const i = P.map((q, k) => pushLeaf(q, N(q), tone[k], rough, flex * (k ? 1 : 0.7), phase)), m = pushLeaf(p, N(p), T(0, 0.84), rough, flex * 0.7, phase), e = pushLeaf(P[3], N(P[3]), T(1, 0.84), rough, flex, phase);
    indices.push(i[0], i[1], i[2], i[0], i[2], i[3], m, e, i[4], m, i[4], i[5]);
  }

  /** Dark, softly lit, slightly lumpy ball inside a leaf mass. Never use it as the visible foliage itself. */
  function addLeafCore(c, r, col, { center = c, seed = 1, segs = 12, rings = 8, flex = 0.012 } = {}) {
    const first = vCount;
    for (let i = 0; i <= rings; i++) for (let k = 0; k <= segs; k++) {
      const f = (i / rings) * Math.PI, a = ((k % segs) / segs) * Math.PI * 2, d = [Math.sin(f) * Math.cos(a), Math.cos(f), Math.sin(f) * Math.sin(a)];
      const w = 1 + 0.09 * Math.sin(d[0] * 5 + seed) * Math.sin(d[1] * 4 + seed * 2) + 0.06 * Math.sin(d[2] * 7 + seed), p = [0, 1, 2].map((j) => c[j] + d[j] * r[j] * w);
      pushLeaf(p, unit([0, 1, 2].map((j) => d[j] * 0.5 + (p[j] - center[j]))), col.map((v) => v * (0.75 + 0.5 * (d[1] * 0.5 + 0.5))), 0.95, flex, seed);
    }
    for (let i = 0; i < rings; i++) for (let k = 0; k < segs; k++) { const a = first + i * (segs + 1) + k, b2 = a + segs + 1; indices.push(a, a + 1, b2, a + 1, b2 + 1, b2); }
  }

  /**
   * Long curved leaf through points: grass, rice, palm and banana leaves. widths = one per point (0 at the tip), col = one colour or one per point.
   * fold > 0 makes a V along the middle. flex grows toward the tip, so the foot stays planted.
   */
  function addRibbon(pts, widths, col, { side = null, fold = 0, flex = 0.06, phase = 0, rough = 0.7, center = null } = {}) {
    const n = pts.length - 1, K = (i) => (Array.isArray(col[0]) ? col[i] : col), mid = fold > 0, w = mid ? 3 : 2;
    const first = vCount;
    pts.forEach((p, i) => {
      const d = unit(sub(pts[Math.min(i + 1, n)], pts[Math.max(i - 1, 0)])), s = side ? unit(side) : unit(cross(d, Math.abs(d[1]) > 0.98 ? [0, 0, 1] : [0, 1, 0]));
      let u = cross(s, d); if (u[1] < 0) u = u.map((v) => -v);
      const nn = center ? unit(sub(p, center)) : unit([u[0], u[1] + 0.35, u[2]]), f = flex * (i / n) ** 1.5;
      for (const k of mid ? [-1, 0, 1] : [-1, 1]) pushLeaf([0, 1, 2].map((j) => p[j] + s[j] * k * widths[i] * 0.5 + (k ? u[j] * fold * widths[i] * 0.5 : 0)), unit([0, 1, 2].map((j) => nn[j] + s[j] * k * -fold * 0.7)), k || !mid ? K(i) : K(i).map((v) => v * 0.8), rough, f, phase);
    });
    for (let i = 0; i < n; i++) for (let k = 0; k < w - 1; k++) { const a = first + i * w + k, c = a + w; indices.push(a, a + 1, c, a + 1, c + 1, c); }
  }

  /** Everything built inside fn() gets this surface texture (see surfaces.js), unless its own material names one. */
  function surface(name, fn) {
    surfaceId(name);
    const before = surf; surf = name;
    try { fn(); } finally { surf = before; }
  }
  /**
   * Ball whose colour, height and material depend on the place: planets, moon, sun, ice shells, cloud layers, terrain domes.
   * fn(lat, lon, dir) in degrees -> { col, h = 0 (fraction of r), mat } or null for a hole. Smooth between points.
   */
  /** Smooth cloth or terrain from a grid G[i][j] = [x, y, z, colour]; normals follow the relief and point up. */
  function addSheet(G, mat = [0.95, 0, 0]) {
    const nx = G.length, nz = G[0].length, start = vCount;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const a = G[Math.min(nx - 1, i + 1)][j], b = G[Math.max(0, i - 1)][j], c = G[i][Math.min(nz - 1, j + 1)], d = G[i][Math.max(0, j - 1)], u = sub(a, b), v = sub(c, d); let n = [v[1] * u[2] - v[2] * u[1], v[2] * u[0] - v[0] * u[2], v[0] * u[1] - v[1] * u[0]]; const l = (Math.hypot(...n) || 1) * (n[1] < 0 ? -1 : 1);
      n = n.map((q) => q / l); pushVert(G[i][j][0], G[i][j][1], G[i][j][2], ...n, 0, 0, ...G[i][j][3], ...mat);
    }
    for (let i = 0; i < nx - 1; i++) for (let j = 0; j < nz - 1; j++) { const p = start + i * nz + j, q = p + nz; indices.push(p, p + 1, q, q, p + 1, q + 1); }
  }
  function addGlobe(cx, cy, cz, r, fn, segs = 180, rings = 90, mat = [0.8, 0, 0]) {
    const grid = [];
    for (let j = 0; j <= rings; j++) for (let i = 0; i <= segs; i++) {
      const la = Math.PI / 2 - (j / rings) * Math.PI, lo = (i / segs) * Math.PI * 2 - Math.PI, d = [Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo)];
      const o = fn((la * 180) / Math.PI, (lo * 180) / Math.PI, d);
      grid.push(o && { o, d, p: d.map((v) => v * r * (1 + (o.h || 0))) });
    }
    const at2 = (i, j) => grid[j * (segs + 1) + ((i % segs) + segs) % segs], ids = grid.map((g, k) => {
      if (!g) return -1;
      const j = Math.floor(k / (segs + 1)), i = k % (segs + 1); let n = g.d;
      if (j > 0 && j < rings) { // relief bends the light
        const [e, w, u, l] = [at2(i + 1, j) || g, at2(i - 1, j) || g, at2(i, j - 1) || g, at2(i, j + 1) || g], q = cross(sub(e.p, w.p), sub(u.p, l.p)), len = Math.hypot(...q);
        if (len > 1e-9) n = q.map((v) => v / len);
      }
      const m = g.o.mat || mat, before = surf; if (typeof m[3] === 'string') surf = m[3]; // a patch may have its own surface (mouth inside scaly skin)
      const id = pushVert(cx + g.p[0], cy + g.p[1], cz + g.p[2], ...n, 0, 0, ...g.o.col, m[0], m[1], m[2]); surf = before; return id;
    });
    for (let j = 0; j < rings; j++) for (let i = 0; i < segs; i++) {
      const a = ids[j * (segs + 1) + i], b = ids[j * (segs + 1) + i + 1], c = ids[(j + 1) * (segs + 1) + i], d = ids[(j + 1) * (segs + 1) + i + 1];
      if (a >= 0 && b >= 0 && c >= 0 && j) indices.push(a, c, b);
      if (b >= 0 && c >= 0 && d >= 0 && j < rings - 1) indices.push(b, c, d);
    }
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
    addCylinder: textured(addCylinder, (x, y, z, r, l, axis) => (axis === 'y' ? 1 : 2)), addLathe: textured(addLathe, () => 1), addGableRoof: textured(addGableRoof), addLightCone, addTube, addLeaf, addLeafCore, addRibbon,
    addGlobe: textured(addGlobe), addSheet: textured(addSheet), surface, at, build,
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
