// Planets, moon, sun, ice shell and the cut-open Earth. All meshes are centred on the origin with radius 1: scale and spin them in animate().
import { landAt } from './world_map.js';
import { mix, rnd } from './parts.js';

const fr = (x) => x - Math.floor(x), S = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hash = (x, y, z) => fr(Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453);
/** Smooth 3D noise 0..1, and several octaves of it. */
export function noise3(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), e = (t) => t * t * (3 - 2 * t), u = e(x - i), v = e(y - j), w = e(z - k), L = (a, b, t) => a + (b - a) * t;
  const c = (a, b, d) => hash(i + a, j + b, k + d);
  return L(L(L(c(0, 0, 0), c(1, 0, 0), u), L(c(0, 1, 0), c(1, 1, 0), u), v), L(L(c(0, 0, 1), c(1, 0, 1), u), L(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
export const fbm = (d, f, o = 4, k = 0) => { let s = 0, a = 0.5, n = 0; for (let i = 0; i < o; i++) { s += a * noise3(d[0] * f + k, d[1] * f + k * 1.7, d[2] * f - k); n += a; a *= 0.5; f *= 2.03; } return s / n; };

const DEEP = [0.010, 0.050, 0.17], SHALLOW = [0.03, 0.20, 0.34], FOREST = [0.055, 0.17, 0.045], GRASS = [0.17, 0.27, 0.075], SAND = [0.46, 0.33, 0.16], ROCK = [0.24, 0.18, 0.12], ICE = [0.70, 0.78, 0.86];
/** Real continents. cut = [lon0, lon1]: that slice is left out (see earthCut). */
export function earth(b, { cut = null, segs = 360 } = {}) {
  b.addGlobe(0, 0, 0, 1, (lat, lon, d) => {
    if (cut && lon > cut[0] && lon < cut[1]) return null;
    const wob = (fbm(d, 9, 3) - 0.5) * 0.35, land = S(0.42, 0.58, landAt(lat, lon) + wob), al = Math.abs(lat), n = fbm(d, 6, 4, 3), relief = fbm(d, 14, 4, 8);
    const dry = S(12, 21, al) * (1 - S(30, 40, al)) * S(0.36, 0.56, n + (lon > -20 && lon < 60 && lat > 0 ? 0.25 : 0)); // deserts sit around 25 degrees
    let g = mix(mix(FOREST, GRASS, S(0.35, 0.65, n)), SAND, dry); g = mix(g, ROCK, S(0.58, 0.75, relief) * 0.6); g = mix(g, ICE, S(62, 74, al + wob * 22 + (lat < 0 ? 4 : 0)));
    const sea = mix(mix(DEEP, SHALLOW, S(0.02, 0.45, landAt(lat, lon) + wob * 0.6)), ICE, S(76, 82, al + wob * 20));
    return { col: mix(sea, g, land), h: land * (0.004 + S(0.45, 0.8, relief) * 0.012), mat: [land > 0.5 ? 0.92 : 0.36, 0, 0] };
  }, segs, segs / 2);
}
/** Cloud layer: draw a little larger than the Earth (scale 1.015) and spin it slightly faster. */
export function clouds(b, { cut = null } = {}) {
  b.addGlobe(0, 0, 0, 1, (lat, lon, d) => {
    if (cut && lon > cut[0] - 3 && lon < cut[1] + 3) return null;
    const q = [d[0] + fbm(d, 3, 2, 5) * 0.5, d[1] * 2.1, d[2] + fbm(d, 3, 2, 9) * 0.5], n = fbm(q, 4.2, 5, 2), band = 0.06 * Math.cos((lat * Math.PI) / 30);
    return n + band < 0.49 ? null : { col: mix([0.60, 0.67, 0.76], [0.82, 0.84, 0.87], S(0.54, 0.66, n)), h: S(0.50, 0.60, n + band) * 0.034 - 0.030 + S(0.60, 0.75, n) * 0.012, mat: [1, 0, 0] }; // the rim dives under the surface: a smooth edge
  }, 400, 200);
}
/**
 * Ice that grows from the poles. Scale it 0.972 (hidden inside the Earth) .. 1.016 (everything covered): iceScale(k).
 * It is thicker at the poles, so growing the ball makes a ragged front travel to the equator.
 */
export function iceShell(b, { cut = null } = {}) {
  b.addGlobe(0, 0, 0, 1, (lat, lon, d) => {
    if (cut && lon > cut[0] && lon < cut[1]) return null;
    const land = landAt(lat, lon), n = fbm(d, 7, 5, 4), crack = 1 - S(0.004, 0.028, Math.abs(fbm(d, 5, 4, 12) - 0.5));
    return { col: mix(mix([0.52, 0.68, 0.82], [0.80, 0.84, 0.88], S(0.3, 0.7, n + land * 0.3)), [0.14, 0.34, 0.52], crack * (1 - land) * 0.75), h: 0.020 * (Math.abs(lat) / 90) ** 1.3 + (n - 0.5) * 0.016 + land * 0.010, mat: [land > 0.5 ? 0.85 : 0.4, 0, 0] };
  }, 360, 180);
}
export const iceScale = (k) => (k <= 0 ? 0 : 0.972 + 0.044 * Math.min(1, k));

/** City lights for the night side: tiny glowing points where people live. */
const CITIES = [[-6.2, 106.8, 3], [-7.3, 112.7, 2], [3.1, 101.7, 2], [1.3, 103.8, 2], [13.7, 100.5, 2], [14.6, 121, 2], [10.8, 106.7, 2], [31, 121, 3], [23, 113.5, 3], [39.9, 116.4, 3], [35.7, 139.7, 3], [34.7, 135.5, 2], [37.5, 127, 2], [28.6, 77.2, 3], [19, 72.8, 3], [22.6, 88.4, 2], [13, 80, 2], [24.9, 67, 2], [25.2, 55.3, 2], [30, 31.2, 3], [41, 29, 2], [55.7, 37.6, 2], [48.9, 2.3, 3], [51.5, -0.1, 3], [52.5, 13.4, 2], [40.4, -3.7, 2], [41.9, 12.5, 2], [6.5, 3.4, 2], [-1.3, 36.8, 1], [-26.2, 28, 2], [-33.9, 151.2, 2], [-37.8, 145, 2], [40.7, -74, 3], [41.9, -87.6, 2], [34, -118.2, 3], [29.8, -95.4, 2], [19.4, -99.1, 3], [-23.5, -46.6, 3], [-34.6, -58.4, 2], [4.7, -74, 1], [-12, -77, 1], [-5.1, 119.4, 1], [3.6, 98.7, 1], [-0.9, 100.4, 1]];
export function cityLights(b, col = [1, 0.66, 0.26]) {
  CITIES.forEach(([lat, lon, n], c) => { for (let i = 0; i < n * 26; i++) {
    const r = (rnd(i, c) ** 1.6) * (2 + n * 2.4), a = rnd(i, c + 50) * 6.283, la = lat + Math.sin(a) * r, lo = lon + (Math.cos(a) * r) / Math.cos((lat * Math.PI) / 180);
    if (landAt(la, lo) < 0.45) continue;
    const p = (la * Math.PI) / 180, q = (lo * Math.PI) / 180, s = 0.0030 + rnd(i, c + 9) * 0.0042;
    b.addSphere(Math.cos(p) * Math.sin(q) * 1.012, Math.sin(p) * 1.012, Math.cos(p) * Math.cos(q) * 1.012, s, s, s, col, [1, 0, 1.6], 5, 4);
  } });
}

/** The two flat walls of a cut slice, painted as crust, mantle, outer and inner core. Same `cut` as earth(). */
export const LAYERS = [[0, [1.0, 0.80, 0.36], 0.75], [0.20, [1.0, 0.66, 0.16], 0.66], [0.215, [1.0, 0.38, 0.03], 0.50], [0.53, [0.95, 0.24, 0.015], 0.36], [0.55, [0.60, 0.085, 0.012], 0.22], [0.80, [0.38, 0.045, 0.012], 0.13], [0.95, [0.22, 0.032, 0.014], 0.07], [0.965, [0.20, 0.13, 0.09], 0], [1, [0.26, 0.19, 0.12], 0]];
const layerAt = (r) => { const i = Math.max(0, LAYERS.findIndex((l) => l[0] >= r)), [r1, c1, e1] = LAYERS[i], [r0, c0, e0] = LAYERS[Math.max(0, i - 1)], k = r1 > r0 ? (r - r0) / (r1 - r0) : 1; return [mix(c0, c1, k), e0 + (e1 - e0) * k]; };
export function earthCut(b, cut) {
  for (const [lon, side] of [[cut[0], 1], [cut[1], -1]]) {
    const q = (lon * Math.PI) / 180, out = [Math.sin(q), 0, Math.cos(q)], N = 90, R = 60;
    const pt = (i, j) => { const la = Math.PI * (i / N - 0.5), r = j / R; return [Math.cos(la) * out[0] * r, Math.sin(la) * r, Math.cos(la) * out[2] * r]; };
    const n = [side * Math.cos(q), 0, -side * Math.sin(q)];
    for (let j = 0; j < R; j++) for (let i = 0; i < N; i++) {
      const P = [pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1)], c = [(P[0][0] + P[2][0]) / 2, (P[0][1] + P[2][1]) / 2, (P[0][2] + P[2][2]) / 2];
      const [col, e] = layerAt((j + 0.5) / R), v = 0.80 + fbm(c, 7, 3, 6) * 0.9 - 0.25; // slow convection cells
      b.addQuad(...P, n, col.map((x) => Math.min(1, x * v * (e ? 0.16 : 1))), [1, 0, e * v * 6.2]);  // dark colour + strong own light: starlight cannot tint it
    }
  }
  b.addGlobe(0, 0, 0, 0.205, (la, lo, d) => { const v = fbm(d, 4, 3, 2); return { col: mix([1, 0.70, 0.24], [1, 0.93, 0.68], v), mat: [1, 0, 0.55 + v * 0.35] }; }, 60, 30);
}

const CRATERS = Array.from({ length: 70 }, (_, i) => { const y = rnd(i, 1) * 2 - 1, a = rnd(i, 2) * 6.283, q = Math.sqrt(1 - y * y); return [[Math.cos(a) * q, y, Math.sin(a) * q], 0.035 + rnd(i, 3) ** 3 * 0.24]; });
export function moon(b) {
  b.addGlobe(0, 0, 0, 1, (lat, lon, d) => {
    let h = (fbm(d, 12, 3) - 0.5) * 0.012, tone = 0.30 + fbm(d, 5, 4, 4) * 0.22 - S(0.50, 0.62, fbm(d, 1.7, 3, 7)) * 0.17; // dark seas
    for (const [c, r] of CRATERS) { const x = Math.hypot(d[0] - c[0], d[1] - c[1], d[2] - c[2]) / r; if (x < 1.35) { h += r * 0.13 * (x < 1 ? x * x * 1.3 - 0.95 : (1.35 - x)); tone *= x < 0.9 ? 0.86 : 1.18; } }
    return { col: [tone, tone * 0.98, tone * 0.94], h, mat: [0.95, 0, 0] };
  }, 260, 130);
}
/** Boiling surface: bright grains, darker spots. Emissive, so tint it dark to switch the sun off. */
export function sun(b) {
  b.addGlobe(0, 0, 0, 1, (lat, lon, d) => {
    const g = fbm(d, 22, 3, 3), big = fbm([d[0] + g * 0.12, d[1], d[2]], 5, 4, 6), spot = S(0.70, 0.76, fbm(d, 6, 3, 21)) * (Math.abs(lat) < 40 ? 1 : 0), v = Math.max(0, Math.min(1, (big - 0.30) * 1.7 + (g - 0.5) * 0.9));
    return { col: mix(mix([0.92, 0.20, 0.015], [1, 0.72, 0.20], v), [0.25, 0.03, 0.01], spot * 0.8), h: (g - 0.5) * 0.008, mat: [1, 0, 0.55 + v * 0.75] };
  }, 300, 150);
}
/** Arch of plasma, foot points on the surface; base = +y. */
export function prominence(b, seed = 1) {
  for (let k = 0; k < 4; k++) { const w = 0.07 + rnd(k, seed) * 0.12, H = 0.05 + rnd(k, seed + 2) * 0.13, off = (rnd(k, seed + 3) - 0.5) * 0.10, lean = (rnd(k, seed + 4) - 0.5) * 0.16, pts = [], rad = []; for (let i = 0; i <= 22; i++) { const a = (i / 22) * Math.PI, n = Math.sin(a); pts.push([Math.cos(a) * w + off + lean * n, 0.985 + n * H * (1 + 0.12 * Math.sin(a * 5 + k)), (k - 2) * 0.03 + Math.sin(a * 3 + k) * 0.012]); rad.push(0.0025 + 0.0065 * n * rnd(k, seed + 5)); } b.addTube(pts, rad, [1, 0.30 + k * 0.04, 0.04], [1, 0, 0.9], 6); }
}
/** Far stars on a shell, in clusters and a milky band. Static, very light. */
export function starfield(b, { r = 56, n = 1500, centre = [0, 3, -4] } = {}) {
  for (let i = 0; i < n; i++) {
    const band = i % 3 === 0, a = rnd(i, 1) * 6.283, y = band ? (rnd(i, 2) + rnd(i, 3) - 1) * 0.28 : rnd(i, 2) * 2 - 1, q = Math.sqrt(1 - y * y); let d = [Math.cos(a) * q, y, Math.sin(a) * q];
    if (band) d = [d[0] * 0.82 - d[1] * 0.57, d[0] * 0.57 + d[1] * 0.82, d[2]];
    const s = (band ? 0.020 : 0.028) + rnd(i, 4) ** 7 * 0.10, w = rnd(i, 5), p = d.map((v, j) => centre[j] + v * r), t = rnd(i, 6);
    b.addSphere(...p, s, s, s, t > 0.8 ? [1, 0.74, 0.5] : t > 0.5 ? [0.62, 0.78, 1] : [0.9, 0.94, 1], [1, 0, (0.31 + w * w * 1.7)], 5, 4);
  }
}
