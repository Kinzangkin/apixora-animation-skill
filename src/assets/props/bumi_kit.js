// Alat untuk bola dunia: noise, kisi, garis pantai halus (marching squares), awan, pola aliran, dan perambatan gelombang gempa.
// Dipakai worlds/bumi_belah.js. Semua deterministik.
import { pantai } from './bumi_peta.js';

export const TAU = Math.PI * 2, RAD = Math.PI / 180;
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const smooth = (v) => { const u = clamp(v); return u * u * (3 - 2 * u); };
export const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** Beberapa warna berurutan: ramp([[0, c0], [0.4, c1], [1, c2]], t) */
export const ramp = (stops, t) => { for (let i = 1; i < stops.length; i++) if (t <= stops[i][0]) return mix3(stops[i - 1][1], stops[i][1], clamp((t - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0]))); return stops[stops.length - 1][1]; };
const h3 = (x, y, z) => { const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return v - Math.floor(v); };
export function noise(x, y, z = 0) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = (v) => v * v * (3 - 2 * v), u = f(x - X), v = f(y - Y), w = f(z - Z), l = (a, b, t) => a + (b - a) * t;
  return l(l(l(h3(X, Y, Z), h3(X + 1, Y, Z), u), l(h3(X, Y + 1, Z), h3(X + 1, Y + 1, Z), u), v), l(l(h3(X, Y, Z + 1), h3(X + 1, Y, Z + 1), u), l(h3(X, Y + 1, Z + 1), h3(X + 1, Y + 1, Z + 1), u), v), w);
}
export const fbm = (x, y, z = 0, n = 4) => { let s = 0, a = 0.5, m = 0; for (let i = 0; i < n; i++) { s += a * noise(x, y, z); m += a; a *= 0.5; x = x * 2.03 + 7.1; y = y * 2.03 + 3.7; z = z * 2.03 + 1.3; } return s / m; };

/** Bahan pendar yang sama terang dari semua sudut (dipakai dengan { glow }). */
export const GLOW = [1, -0.7857, 1];
/** Kisi nu x nv: pos(u, v) -> titik, col(u, v) -> warna; warna halus antar titik. from = titik di belakang permukaan. */
export function sheet(b, nu, nv, pos, col, mat, from) {
  const P = [], K = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { P.push(pos(i / nu, j / nv)); K.push(col(i / nu, j / nv)); }
  const w = nv + 1;
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const a = i * w + j, q = [a, a + w, a + w + 1, a + 1], F = typeof from === 'function' ? from(P[a]) : from;
    b.addTri(P[q[0]], P[q[1]], P[q[2]], [K[q[0]], K[q[1]], K[q[2]]], mat, F); b.addTri(P[q[0]], P[q[2]], P[q[3]], [K[q[0]], K[q[2]], K[q[3]]], mat, F);
  }
}
/** Titik di bola: bujur dan lintang dalam derajat; bujur 0 menghadap +z. */
export const onSphere = (lon, lat, r) => [r * Math.cos(lat * RAD) * Math.sin(lon * RAD), r * Math.sin(lat * RAD), r * Math.cos(lat * RAD) * Math.cos(lon * RAD)];
/** Isi daerah f(lon, lat) > 0 di bola, dengan tepi halus. */
export function region(b, [x0, x1, y0, y1], step, f, pos, col, mat) {
  const nx = Math.round((x1 - x0) / step), ny = Math.round((y1 - y0) / step), V = [];
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) V.push(f(x0 + i * step, y0 + j * step));
  const C = [0, 0, 0];
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const n = (a, c) => ({ x: x0 + (i + a) * step, y: y0 + (j + c) * step, v: V[(i + a) * (ny + 1) + j + c] }), q = [n(0, 0), n(1, 0), n(1, 1), n(0, 1)];
    if (q.every((p) => p.v <= 0)) continue;
    const out = []; q.forEach((p, k) => { const m = q[(k + 1) % 4]; if (p.v > 0) out.push(p); if ((p.v > 0) !== (m.v > 0)) { const u = p.v / (p.v - m.v); out.push({ x: p.x + (m.x - p.x) * u, y: p.y + (m.y - p.y) * u, v: 0 }); } });
    const P = out.map((p) => pos(p.x, p.y, p.v)), K = out.map((p) => col(p.x, p.y, p.v));
    for (let k = 1; k < out.length - 1; k++) b.addTri(P[0], P[k], P[k + 1], [K[0], K[k], K[k + 1]], mat, C);
  }
}

const ICE = [0.74, 0.80, 0.86], SAND = [0.52, 0.38, 0.19], GREEN = [0.085, 0.24, 0.055], JUNGLE = [0.045, 0.19, 0.045], BROWN = [0.29, 0.21, 0.10];
const GURUN = [[15, 23, 26, 10], [46, 24, 12, 9], [62, 40, 14, 7], [102, 42, 13, 6], [133, -25, 15, 8], [20, -24, 7, 6], [-108, 32, 9, 7], [-69, -24, 4, 10]];
/** Permukaan bumi antara bujur-bola l0..l1 (derajat). L0 = bujur sebenarnya yang ada di bujur-bola 0. */
export function permukaan(b, l0, l1, R, L0) {
  const wrap = (l) => ((l + L0 + 540) % 360) - 180, cache = new Map(), P = (lon, lat, r) => onSphere(lon, clamp(lat, -90, 90), r);
  const coast = (l, lat) => { const k = `${l.toFixed(2)},${lat}`; if (!cache.has(k)) { const g = wrap(l), j = 0.55; cache.set(k, pantai(g + (noise(g * 0.7, lat * 0.7, 1) - 0.5) * j * 2, lat + (noise(g * 0.7, lat * 0.7, 5) - 0.5) * j * 2)); } return cache.get(k); };
  // laut: biru tua di tengah samudra, toska di perairan dangkal
  const deep = (l, la) => mix3([0.018, 0.105, 0.235], [0.007, 0.030, 0.108], clamp(clamp(-coast(l, la) / 6) * 1.2 + (fbm(onSphere(l, la, 1)[0] * 3, onSphere(l, la, 1)[1] * 3, onSphere(l, la, 1)[2] * 3) - 0.5) * 0.6));
  sheet(b, Math.round((l1 - l0) / 2), 90, (u, v) => P(l0 + u * (l1 - l0), -90 + v * 180, R), (u, v) => deep(+(l0 + u * (l1 - l0)).toFixed(3), +(-90 + v * 180).toFixed(3)), [0.86, 0, 0], [0, 0, 0]);
  const teliti = (l) => { const g = wrap(l); return g > 88 && g < 158; };
  const shelf = (l, la) => coast(l, la) + 1.15 + (noise(l * 0.3, la * 0.3, 9) - 0.5) * 1.2;
  const land = (l, la) => {
    const g = wrap(l), v = coast(l, la), n = fbm(g * 0.13, la * 0.13, 2), a = Math.abs(la);
    let c = mix3(JUNGLE, GREEN, clamp((a - 8) / 20)); c = mix3(c, BROWN, clamp((n - 0.5) * 3.2)); c = mix3(c, [0.16, 0.22, 0.10], clamp((a - 48) / 14));
    for (const [x, y, w, h] of GURUN) c = mix3(c, SAND, 0.92 * smooth(1.5 - Math.hypot((g - x) / w, (la - y) / h) + (n - 0.5) * 0.9));
    c = mix3(c, ICE, smooth((a - 63 - (n - 0.5) * 16) / 5)); if (la > 59 && g > -58 && g < -20) c = ICE;
    const tone = 0.82 + 0.36 * noise(g * 0.9, la * 0.9, 4); return c.map((q) => q * tone * (v < 0.25 ? 1.12 : 1));
  };
  const up = (l, la, v) => R * (1.0035 + clamp(v / 3) * 0.006 * (0.3 + noise(l * 0.55, la * 0.55, 6) * 1.4));
  for (let l = l0; l < l1; l += 6) { // pita 6 derajat: Indonesia memakai kisi rapat
    const st = teliti(l + 3) ? 0.5 : 1.5, box = [l, l + 6, -90, 90];
    region(b, box, 1.5, shelf, (x, y) => P(x, y, R * 1.0014), (x, y, v) => mix3([0.018, 0.12, 0.25], [0.045, 0.30, 0.36], clamp(v / 1.5)), [0.86, 0, 0]);
    if (st === 0.5) { region(b, [l, l + 6, -48, 30], 0.5, coast, (x, y, v) => P(x, y, up(x, y, v)), land, [0.85, 0, 0]); region(b, [l, l + 6, -90, -48], 1.5, coast, (x, y, v) => P(x, y, up(x, y, v)), land, [0.85, 0, 0]); region(b, [l, l + 6, 30, 90], 1.5, coast, (x, y, v) => P(x, y, up(x, y, v)), land, [0.85, 0, 0]); }
    else region(b, box, 1.5, coast, (x, y, v) => P(x, y, up(x, y, v)), land, [0.85, 0, 0]);
  }
}
/** Awan tipis: gumpalan bertepi halus yang melayang di atas permukaan. */
export function awan(b, l0, l1, R) {
  const f = (cut) => (l, la) => { const p = onSphere(l, la, 1), w = fbm(p[0] * 2.6 + 5, p[1] * 2.6, p[2] * 2.6, 3) * 2.4, band = 0.035 * Math.cos(la * RAD * 7), ina = 0.10 * Math.exp(-(((l + 82) / 22) ** 2) - ((la + 1) / 11) ** 2); return fbm(p[0] * 5.0 + w, p[1] * 11 + w * 0.8, p[2] * 5.0 + w, 4) - cut + band - ina; }; // Indonesia dibiarkan cerah
  for (const [cut, r, k] of [[0.585, 1.012, 0.34], [0.625, 1.0145, 0.60], [0.67, 1.017, 0.80]]) region(b, [l0, l1, -70, 70], 1, f(cut), (l, la, v) => onSphere(l, la, R * (r + clamp(v * 8) * 0.003)), () => [k, k * 1.03, k * 1.08], [1, 0, 0]);
}

/** Gempa: jejak sinar dari titik di permukaan. Mengembalikan posisi tiap sinar pada tiap waktu (satuan jari-jari bumi, menit). */
export function gempa(jenis, { rays = 97, frames = 60, tMax = 24, ro = 0.546, ri = 0.192, from = 0 } = {}) {
  const S = jenis === 'S', V = (r) => (r > ro ? (S ? 4.6 + (7.3 - 4.6) * Math.min(1, (1 - r) / 0.40) : 8.2 + (13.7 - 8.2) * Math.min(1, (1 - r) / 0.42)) : S ? 0 : r > ri ? 8.1 + (ro - r) * 6.2 : 11.1) * 60 / 6371; // jari-jari per menit
  const out = [], [qx, qy] = [Math.cos(from), Math.sin(from)];
  for (let i = 0; i < rays; i++) {
    const e0 = -1 + (2 * i) / (rays - 1), th = Math.sign(e0) * Math.abs(e0) ** 1.45 * 1.36, c = Math.cos(th), s = Math.sin(th);
    let x = qx * 0.9995, y = qy * 0.9995, dx = -(qx * c - qy * s), dy = -(qx * s + qy * c), t = 0, alive = true; const path = [[x, y]]; let next = tMax / frames;
    while (path.length <= frames && alive) {
      const r = Math.hypot(x, y), v = V(r), h = 0.003, e = 0.002, g = ((V(r + e) || v) - (V(r - e) || v)) / (2 * e), same = (r - ro + e * 2) * (r - ro - e * 2) > 0 && (r - ri + e * 2) * (r - ri - e * 2) > 0;
      if (same) { const gx = (-g / v) * (x / r), gy = (-g / v) * (y / r), k = gx * dx + gy * dy; dx += (gx - k * dx) * h; dy += (gy - k * dy) * h; const l = Math.hypot(dx, dy); dx /= l; dy /= l; }
      let nx = x + dx * h, ny = y + dy * h; const r2 = Math.hypot(nx, ny);
      for (const b of [ro, ri]) if ((r > b) !== (r2 > b)) { // pembiasan Snell di batas lapisan
        const v2 = V(r2); if (!v2) { alive = false; break; }
        const ux = nx / r2, uy = ny / r2, cs = dx * ux + dy * uy, tx = dx - cs * ux, ty = dy - cs * uy, q = v2 / V(r), t2 = (tx * tx + ty * ty) * q * q;
        if (t2 >= 1) { dx -= 2 * cs * ux; dy -= 2 * cs * uy; nx = x + dx * h; ny = y + dy * h; } else { const n = Math.sign(cs) * Math.sqrt(1 - t2); dx = tx * q + ux * n; dy = ty * q + uy * n; }
      }
      x = nx; y = ny; t += h / v; if (Math.hypot(x, y) > 1) alive = false;
      while (t >= next && path.length <= frames && alive) { path.push([x, y]); next += tMax / frames; }
    }
    out.push(path);
  }
  return out;
}
/** Pita pendar lembut di bidang xy lewat titik-titik; tepi memudar. */
export function pita(b, A, B, w, col, z, kA = 1, kB = 1) {
  const dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1, nx = (-dy / l) * w, ny = (dx / l) * w, O = [0, 0, 0], F = [A[0], A[1], z - 9], a = col.map((v) => v * kA), c = col.map((v) => v * kB);
  for (const s of [-1, 1]) { const A2 = [A[0] + nx * s, A[1] + ny * s, z], B2 = [B[0] + nx * s, B[1] + ny * s, z], A1 = [A[0], A[1], z], B1 = [B[0], B[1], z]; b.addTri(A1, B1, B2, [a, c, O], GLOW, F); b.addTri(A1, B2, A2, [a, O, O], GLOW, F); }
}
