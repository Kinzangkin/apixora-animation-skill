// Math & procedural 3D mesh builder (Box, Sphere, Cylinder, Quad) for WebGL2.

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

export function createMeshBuilder(gl) {
  const verts = [];
  const indices = [];
  let vCount = 0;

  function pushVert(x, y, z, nx, ny, nz, u, v, r, g, b, rough, metal, emis) {
    verts.push(x, y, z, nx, ny, nz, u, v, r, g, b, rough, metal, emis);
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
        pushVert(cx + nx * rx, cy + ny * ry, cz + nz * rz, nx, ny, nz, u, v, r, g, b, rough, metal, emis);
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

  function build() {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
    const stride = 14 * 4;
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, stride, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, stride, 3 * 4);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, stride, 6 * 4);
    gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 3, gl.FLOAT, false, stride, 8 * 4);
    gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 3, gl.FLOAT, false, stride, 11 * 4);
    const ebo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ebo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(indices), gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { vao, count: indices.length };
  }

  // Gable roof / triangular prism (LESSON #014): ridge runs along X, base at cy - sy/2, apex at cy + sy/2
  function addPrism(cx, cy, cz, sx, sy, sz, col, mat = [0.7, 0.0, 0.0]) {
    const x0 = cx - sx / 2, x1 = cx + sx / 2, y0 = cy - sy / 2, y1 = cy + sy / 2, z0 = cz - sz / 2, z1 = cz + sz / 2;
    const slope = Math.hypot(sy, sz / 2);
    const nF = [0, (sz / 2) / slope, sy / slope];
    const nB = [0, (sz / 2) / slope, -sy / slope];
    addQuad([x0, y0, z1], [x1, y0, z1], [x1, y1, cz], [x0, y1, cz], nF, col, mat);
    addQuad([x1, y0, z0], [x0, y0, z0], [x0, y1, cz], [x1, y1, cz], nB, col, mat);
    addQuad([x1, y0, z1], [x1, y0, z0], [x1, y1, cz], [x1, y1, cz], [1, 0, 0], col, mat);
    addQuad([x0, y0, z0], [x0, y0, z1], [x0, y1, cz], [x0, y1, cz], [-1, 0, 0], col, mat);
  }

  return { addBox, addSphere, addCylinder, addQuad, addPrism, build };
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
