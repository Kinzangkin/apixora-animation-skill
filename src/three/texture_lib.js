// Hand-painted procedural texture library for the toon rice-paddy world.
// Canvas 2D only — no image files, no network. Every pattern is painted with soft
// brush strokes + a few flecks, and every stroke is drawn with wrap-around so the
// result tiles seamlessly (RepeatWrapping).
//
// Textures are kept LIGHT (avg luminance ~0.85, 'paper' >= 0.93) because the toon
// materials multiply them with their own colour: the material colour keeps the hue,
// the texture only adds painterly value/hue variation.
//
//   import { makeTexture, paintCanvas } from './texture_lib.js';
//   mat.map = makeTexture('grass', { repeat: [8, 8] });
//   // paper grain over a puppet drawing:
//   ctx.globalCompositeOperation = 'multiply';
//   paintCanvas('paper', ctx, w, h, { seed: 3, noBase: false });
//   ctx.globalCompositeOperation = 'source-over';
//
// Kinds: grass, soil, mud, wood, thatch, bark, leaf, fabric, plaid, paper.
import * as THREE from 'three';

export const TEXTURE_KINDS = ['grass', 'soil', 'mud', 'wood', 'thatch', 'bark', 'leaf', 'fabric', 'plaid', 'paper'];

// ---------------------------------------------------------------- utilities
function mulberry32(a) {
  a = a >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hsl = (h, s, l, a = 1) => `hsla(${h.toFixed(1)},${s.toFixed(1)}%,${l.toFixed(1)}%,${a.toFixed(3)})`;

function createCanvas(w, h) {
  if (typeof document !== 'undefined' && document.createElement) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  throw new Error('texture_lib: no canvas available');
}

// Painter: wraps a context with seeded RNG + wrap-around drawing helpers.
function painter(ctx, w, h, seed) {
  const r = mulberry32(seed * 9973 + 17);
  const P = {
    ctx, w, h, r,
    rand: (a = 0, b = 1) => a + (b - a) * r(),
    pick: (arr) => arr[Math.floor(r() * arr.length) % arr.length],
    // Calls fn(x, y) for every tile copy whose bounding box (radius rad) touches the canvas.
    wrap(x, y, rad, fn) {
      for (let dx = -w; dx <= w; dx += w) {
        if (x + dx + rad < 0 || x + dx - rad > w) continue;
        for (let dy = -h; dy <= h; dy += h) {
          if (y + dy + rad < 0 || y + dy - rad > h) continue;
          fn(x + dx, y + dy);
        }
      }
    },
    // Soft round dab (radial gradient), optionally squashed + rotated.
    dab(x, y, rx, ry, rot, color, alpha) {
      P.wrap(x, y, Math.max(rx, ry), (px, py) => {
        ctx.save();
        ctx.translate(px, py); ctx.rotate(rot); ctx.scale(1, ry / rx);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
        g.addColorStop(0, color(alpha));
        g.addColorStop(0.6, color(alpha * 0.55));
        g.addColorStop(1, color(0));
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(0, 0, rx, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      });
    },
    // Brush stroke along a quadratic curve: soft wide pass + firmer core pass.
    stroke(x0, y0, cx, cy, x1, y1, width, style, alpha) {
      const rad = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(cx - x0), Math.abs(cy - y0)) + width * 2;
      P.wrap(x0, y0, rad, (px, py) => {
        const ox = px - x0, oy = py - y0;
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(px, py); ctx.quadraticCurveTo(cx + ox, cy + oy, x1 + ox, y1 + oy);
        ctx.strokeStyle = style(alpha * 0.35); ctx.lineWidth = width * 1.9; ctx.stroke();
        ctx.strokeStyle = style(alpha); ctx.lineWidth = width; ctx.stroke();
      });
    },
    // Hard-ish ellipse fill (flecks, pebbles, leaves).
    ellipse(x, y, rx, ry, rot, fill) {
      P.wrap(x, y, Math.max(rx, ry) + 2, (px, py) => {
        ctx.beginPath(); ctx.ellipse(px, py, rx, ry, rot, 0, Math.PI * 2);
        ctx.fillStyle = fill; ctx.fill();
      });
    },
    // Large soft value/hue variation over the whole tile (painterly underpaint).
    underpaint(n, hue, hueJit, sat, light, lightJit, alpha, rmin, rmax) {
      for (let i = 0; i < n; i++) {
        const H = hue + P.rand(-hueJit, hueJit), L = light + P.rand(-lightJit, lightJit);
        const rx = P.rand(rmin, rmax) * w;
        P.dab(P.rand(0, w), P.rand(0, h), rx, rx * P.rand(0.5, 1), P.rand(0, Math.PI), (a) => hsl(H, sat, L, a), alpha);
      }
    },
    flecks(n, colorFn, rmin, rmax) {
      for (let i = 0; i < n; i++) {
        const rr = P.rand(rmin, rmax);
        P.ellipse(P.rand(0, w), P.rand(0, h), rr, rr * P.rand(0.6, 1), P.rand(0, Math.PI), colorFn());
      }
    },
  };
  return P;
}

// Wavy line that is periodic in its own axis (period = full tile) so it tiles vertically.
function periodicWave(len, amp, phase, harmonics = [1, 2]) {
  const ph = harmonics.map((k, i) => phase * (i + 1.7) + k);
  return (t) => harmonics.reduce((s, k, i) => s + amp / (i + 1) * Math.sin((t / len) * Math.PI * 2 * k + ph[i]), 0);
}

// ---------------------------------------------------------------- painters
const PAINTERS = {
  grass(P, o) {
    const { ctx, w, h } = P, k = w / 256;
    ctx.fillStyle = o.base || hsl(85, 38, 85); ctx.fillRect(0, 0, w, h);
    P.underpaint(26, 100, 30, 35, 84, 8, 0.45, 0.08, 0.22);
    const cols = [
      () => hsl(P.rand(70, 88), 50, P.rand(80, 88)),   // yellow-green
      () => hsl(P.rand(130, 150), 32, P.rand(74, 82)), // blue-green
      () => hsl(P.rand(95, 115), 38, P.rand(68, 76)),  // mid green, darker
      () => hsl(P.rand(65, 80), 60, P.rand(92, 96)),   // sunlit tips
    ];
    const n = Math.round(1300 * (w * h) / (256 * 256));
    for (let i = 0; i < n; i++) {
      const x = P.rand(0, w), y = P.rand(0, h);
      const len = P.rand(6, 13) * k, lean = P.rand(-0.45, 0.25) * len;
      const c = P.r() < 0.08 ? cols[2] : P.r() < 0.12 ? cols[3] : P.r() < 0.5 ? cols[0] : cols[1];
      const col = c();
      P.stroke(x, y, x + lean * 0.3, y - len * 0.6, x + lean, y - len, P.rand(1.1, 2.0) * k,
        (a) => col.replace(/,1\.000\)$/, `,${a.toFixed(3)})`), P.rand(0.45, 0.8));
    }
    // rare tiny flowers (white / yellow)
    for (let i = 0; i < Math.round(10 * k * k); i++) {
      const x = P.rand(0, w), y = P.rand(0, h), yel = P.r() < 0.5;
      P.ellipse(x, y, 1.8 * k, 1.8 * k, 0, yel ? hsl(50, 90, 82) : hsl(60, 40, 98));
      P.ellipse(x, y, 0.7 * k, 0.7 * k, 0, yel ? hsl(35, 90, 60) : hsl(50, 90, 70));
    }
  },

  soil(P, o) {
    const { ctx, w, h } = P, k = w / 256;
    ctx.fillStyle = o.base || hsl(32, 32, 86); ctx.fillRect(0, 0, w, h);
    P.underpaint(22, 30, 10, 30, 84, 7, 0.5, 0.1, 0.25);
    // horizontal soft streaks
    for (let i = 0; i < 70; i++) {
      const L = P.rand(76, 94), x = P.rand(0, w), y = P.rand(0, h), len = P.rand(20, 70) * k;
      P.stroke(x, y, x + len * 0.5, y + P.rand(-2, 2) * k, x + len, y + P.rand(-1.5, 1.5) * k, P.rand(2, 6) * k,
        (a) => hsl(P.rand(26, 38), 30, L, a), 0.25);
    }
    // pebbles with highlight + tiny shadow
    for (let i = 0; i < Math.round(38 * k * k); i++) {
      const x = P.rand(0, w), y = P.rand(0, h), rr = P.rand(1.5, 4) * k, rot = P.rand(0, Math.PI);
      P.ellipse(x + 0.8 * k, y + 1 * k, rr, rr * 0.7, rot, hsl(28, 25, 62, 0.35));
      P.ellipse(x, y, rr, rr * 0.7, rot, hsl(P.rand(20, 40), 18, P.rand(72, 82)));
      P.ellipse(x - rr * 0.3, y - rr * 0.25, rr * 0.35, rr * 0.22, rot, hsl(40, 40, 96, 0.85));
    }
    P.flecks(Math.round(140 * k * k), () => hsl(28, 25, P.r() < 0.6 ? 66 : 95, 0.5), 0.5 * k, 1.2 * k);
  },

  mud(P, o) {
    const { ctx, w, h } = P, k = w / 256;
    ctx.fillStyle = o.base || hsl(28, 24, 85); ctx.fillRect(0, 0, w, h);
    // darker smooth blotches
    for (let i = 0; i < 26; i++) {
      const rx = P.rand(0.08, 0.2) * w;
      P.dab(P.rand(0, w), P.rand(0, h), rx, rx * P.rand(0.45, 0.8), P.rand(-0.3, 0.3), (a) => hsl(P.rand(22, 32), 22, P.rand(64, 72), a), 0.45);
    }
    P.underpaint(14, 30, 8, 20, 86, 5, 0.35, 0.08, 0.2);
    // glossy light streaks (wet sheen)
    for (let i = 0; i < 22; i++) {
      const x = P.rand(0, w), y = P.rand(0, h), len = P.rand(18, 50) * k;
      P.stroke(x, y, x + len * 0.5, y - P.rand(0, 3) * k, x + len, y + P.rand(-2, 2) * k, P.rand(2, 4.5) * k,
        (a) => hsl(200, 30, 96, a), P.rand(0.18, 0.32));
    }
    P.flecks(Math.round(60 * k * k), () => hsl(25, 25, 60, 0.4), 0.6 * k, 1.6 * k);
  },

  wood(P, o) {
    const { ctx, w, h } = P, k = w / 256;
    ctx.fillStyle = o.base || hsl(34, 36, 85); ctx.fillRect(0, 0, w, h);
    const planks = 4, pw = w / planks;
    for (let p = 0; p < planks; p++) {
      const x0 = p * pw, L = P.rand(-4, 4);
      // plank tint
      ctx.fillStyle = hsl(P.rand(28, 38), 34, 85 + L, 0.6); ctx.fillRect(x0, 0, pw, h);
      // grain lines (vertical, periodic wobble so they tile vertically)
      const lines = Math.round(P.rand(7, 11));
      for (let g = 0; g < lines; g++) {
        const gx = x0 + P.rand(0.08, 0.92) * pw, wave = periodicWave(h, P.rand(1, 3.5) * k, P.rand(0, 6));
        const dark = P.r() < 0.75, lw = P.rand(0.6, 1.6) * k;
        ctx.beginPath();
        for (let y = 0; y <= h; y += 4) { const x = gx + wave(y); y ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
        ctx.strokeStyle = dark ? hsl(28, 35, P.rand(60, 70), P.rand(0.25, 0.5)) : hsl(40, 45, 95, 0.5);
        ctx.lineWidth = lw; ctx.stroke();
      }
      // soft long streaks
      for (let s = 0; s < 6; s++) {
        const sx = x0 + P.rand(0.1, 0.9) * pw, sy = P.rand(0, h), len = P.rand(30, 90) * k;
        P.stroke(sx, sy, sx + P.rand(-1, 1) * k, sy + len / 2, sx, sy + len, P.rand(2, 5) * k, (a) => hsl(30, 30, P.rand(72, 92), a), 0.25);
      }
      // knot
      if (P.r() < 0.8) {
        const kx = x0 + P.rand(0.3, 0.7) * pw, ky = P.rand(0, h), kr = P.rand(3, 6) * k;
        for (let ring = 3; ring >= 1; ring--) {
          P.wrap(kx, ky, kr * 3, (px, py) => {
            ctx.beginPath(); ctx.ellipse(px, py, kr * 0.55 * ring, kr * ring * 1.1, 0, 0, Math.PI * 2);
            ctx.strokeStyle = hsl(26, 35, 62, 0.4); ctx.lineWidth = 0.9 * k; ctx.stroke();
          });
        }
        P.ellipse(kx, ky, kr * 0.5, kr * 0.8, 0, hsl(24, 35, 58, 0.75));
      }
      // plank seam: dark gap + light bevel
      ctx.fillStyle = hsl(26, 30, 52, 0.7); ctx.fillRect(x0, 0, 1.5 * k, h);
      ctx.fillStyle = hsl(40, 45, 96, 0.6); ctx.fillRect(x0 + 1.5 * k, 0, 1.2 * k, h);
    }
  },

  thatch(P, o) {
    const { ctx, w, h } = P, k = w / 256;
    ctx.fillStyle = o.base || hsl(44, 46, 84); ctx.fillRect(0, 0, w, h);
    const rows = 6, rh = h / rows;
    for (let row = 0; row < rows; row++) {
      const y0 = row * rh, shift = (row % 2) * 9 * k;
      // straws: dense diagonal strokes hanging from the row's top edge
      const n = Math.round(260 * w / 256);
      for (let i = 0; i < n; i++) {
        const x = P.rand(0, w) + shift, y = y0 + P.rand(-0.15, 0.35) * rh;
        const len = rh * P.rand(0.8, 1.25), dx = len * P.rand(0.18, 0.4);
        const L = P.r() < 0.12 ? P.rand(62, 70) : P.r() < 0.2 ? P.rand(93, 97) : P.rand(78, 90);
        const H = P.rand(36, 50);
        P.stroke(x, y, x + dx * 0.5, y + len * 0.5, x + dx, y + len, P.rand(0.9, 1.7) * k, (a) => hsl(H, 45, L, a), P.rand(0.45, 0.8));
      }
      // shadow band under the next row's overlap
      const yb = y0 + rh;
      const g = ctx.createLinearGradient(0, yb - rh * 0.28, 0, yb);
      g.addColorStop(0, hsl(30, 35, 55, 0)); g.addColorStop(1, hsl(30, 35, 55, 0.42));
      for (const dy of [0, -h]) { ctx.save(); ctx.translate(0, dy); ctx.fillStyle = g; ctx.fillRect(0, yb - rh * 0.28, w, rh * 0.28); ctx.restore(); }
      // light lip on top of each row
      ctx.fillStyle = hsl(48, 55, 96, 0.35); ctx.fillRect(0, y0, w, 1.5 * k);
    }
  },

  bark(P, o) {
    const { ctx, w, h } = P, k = w / 256;
    ctx.fillStyle = o.base || hsl(28, 22, 85); ctx.fillRect(0, 0, w, h);
    P.underpaint(22, 28, 10, 20, 85, 7, 0.5, 0.06, 0.18);
    // plates: vertical soft streaks
    for (let i = 0; i < 70; i++) {
      const x = P.rand(0, w), y = P.rand(0, h), len = P.rand(20, 60) * k;
      P.stroke(x, y, x + P.rand(-2, 2) * k, y + len / 2, x + P.rand(-1, 1) * k, y + len, P.rand(3, 7) * k,
        (a) => hsl(P.rand(22, 34), 22, P.rand(76, 92), a), 0.3);
    }
    // vertical cracks with light edge on one side (periodic in y)
    const cracks = 9;
    for (let c = 0; c < cracks; c++) {
      const cx = (c + P.rand(0.2, 0.8)) * (w / cracks), wave = periodicWave(h, P.rand(2, 5) * k, P.rand(0, 6), [1, 3]);
      const lw = P.rand(1.4, 3) * k;
      for (const dx of [-w, 0, w]) {
        const path = (off) => { ctx.beginPath(); for (let y = 0; y <= h; y += 3) { const x = cx + dx + off + wave(y); y ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } };
        path(lw * 0.9); ctx.strokeStyle = hsl(36, 30, 95, 0.55); ctx.lineWidth = lw * 0.6; ctx.lineCap = 'round'; ctx.stroke();
        path(0); ctx.strokeStyle = hsl(24, 26, 48, 0.55); ctx.lineWidth = lw; ctx.stroke();
      }
      // short branching cracks
      for (let b = 0; b < 3; b++) {
        const by = P.rand(0, h), bx = cx + wave(by), len = P.rand(6, 14) * k, dir = P.r() < 0.5 ? -1 : 1;
        P.stroke(bx, by, bx + dir * len * 0.4, by + len * 0.5, bx + dir * len * 0.6, by + len, 1 * k, (a) => hsl(24, 26, 52, a), 0.45);
      }
    }
    P.flecks(Math.round(80 * k * k), () => hsl(30, 20, P.r() < 0.5 ? 62 : 95, 0.45), 0.5 * k, 1.3 * k);
  },

  leaf(P, o) {
    const { ctx, w, h } = P, k = w / 256;
    ctx.fillStyle = o.base || hsl(105, 30, 76); ctx.fillRect(0, 0, w, h);
    P.underpaint(16, 105, 20, 30, 78, 6, 0.5, 0.1, 0.25);
    // clumps: round leaf shapes, each with darker underside edge
    const clumps = Math.round(70 * k * k);
    for (let c = 0; c < clumps; c++) {
      const cx = P.rand(0, w), cy = P.rand(0, h), cr = P.rand(12, 22) * k, nLeaves = Math.round(P.rand(8, 13));
      // clump shadow
      P.dab(cx, cy + cr * 0.35, cr * 1.15, cr * 0.85, 0, (a) => hsl(130, 25, 58, a), 0.35);
      for (let i = 0; i < nLeaves; i++) {
        const ang = P.rand(0, Math.PI * 2), d = Math.sqrt(P.r()) * cr * 0.8;
        const lx = cx + Math.cos(ang) * d, ly = cy + Math.sin(ang) * d * 0.8;
        const lr = P.rand(5, 9) * k, rot = P.rand(-0.8, 0.8), up = (cy - ly) / cr; // higher in clump = lighter
        const L = 85 + up * 6 + P.rand(-3, 3), H = P.rand(80, 125);
        P.ellipse(lx + 0.6 * k, ly + lr * 0.35, lr, lr * 0.78, rot, hsl(H + 15, 28, 60, 0.7));    // underside edge
        P.ellipse(lx, ly, lr, lr * 0.75, rot, hsl(H, 38, L));
        P.ellipse(lx - lr * 0.25, ly - lr * 0.3, lr * 0.45, lr * 0.25, rot, hsl(H - 15, 55, Math.min(97, L + 9), 0.75)); // highlight
      }
    }
  },

  fabric(P, o) {
    const { ctx, w, h } = P, k = w / 256;
    ctx.fillStyle = o.base || hsl(40, 20, 93); ctx.fillRect(0, 0, w, h);
    P.underpaint(10, 40, 10, 15, 90, 4, 0.3, 0.12, 0.3);
    // fine crosshatch weave: threads every 2px (size divisible -> seamless)
    const step = 2 * Math.max(1, Math.round(k));
    for (let y = 0; y < h; y += step) {
      ctx.fillStyle = hsl(35, 15, P.rand(70, 82), P.rand(0.12, 0.25)); ctx.fillRect(0, y, w, step * 0.5);
    }
    for (let x = 0; x < w; x += step) {
      ctx.fillStyle = hsl(35, 15, P.rand(70, 82), P.rand(0.1, 0.22)); ctx.fillRect(x, 0, step * 0.5, h);
    }
    // slubs (thicker thread bits)
    for (let i = 0; i < Math.round(70 * k * k); i++) {
      const x = P.rand(0, w), y = Math.floor(P.rand(0, h / step)) * step, len = P.rand(4, 12) * k;
      P.stroke(x, y, x + len / 2, y, x + len, y, 1 * k, (a) => hsl(35, 15, P.r() < 0.5 ? 70 : 98, a), 0.35);
    }
  },

  plaid(P, o) {
    const { ctx, w, h } = P, k = w / 256;
    ctx.fillStyle = o.base || hsl(40, 18, 94); ctx.fillRect(0, 0, w, h);
    // stripe set (fractions of tile; two widths) repeated twice per tile
    const bands = [
      { at: 0.0, wd: 0.16, l: 58, a: 0.42 },   // wide dark band
      { at: 0.22, wd: 0.03, l: 52, a: 0.5 },   // narrow line
      { at: 0.27, wd: 0.03, l: 52, a: 0.5 },
      { at: 0.36, wd: 0.05, l: 97, a: 0.6 },   // light line
    ];
    const reps = 2;
    for (const dir of ['v', 'h']) {
      for (let r = 0; r < reps; r++) {
        for (const b of bands) {
          const p0 = (r + b.at) / reps, wd = b.wd / reps;
          ctx.fillStyle = hsl(30, 15, b.l, b.a * (dir === 'h' ? 0.85 : 1));
          if (dir === 'v') ctx.fillRect(p0 * w, 0, wd * w, h); else ctx.fillRect(0, p0 * h, w, wd * h);
        }
      }
    }
    // twill: fine diagonal lines (period divides tile size)
    const step = 4 * Math.max(1, Math.round(k));
    ctx.strokeStyle = hsl(30, 10, 40, 0.07); ctx.lineWidth = 1 * k;
    for (let x = -h; x < w + h; x += step) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + h, h); ctx.stroke(); }
    // painterly unevenness
    P.underpaint(12, 40, 10, 10, 90, 6, 0.18, 0.1, 0.3);
    P.flecks(Math.round(50 * k * k), () => hsl(35, 10, P.r() < 0.5 ? 70 : 99, 0.35), 0.5 * k, 1.2 * k);
  },

  paper(P, o) {
    const { ctx, w, h } = P, k = Math.max(w, h) / 256;
    if (!o.noBase) { ctx.fillStyle = o.base || hsl(42, 35, 97); ctx.fillRect(0, 0, w, h); }
    P.underpaint(Math.round(14 * (w * h) / (256 * 256)) + 4, 40, 10, 25, 93, 3, 0.18, 0.08, 0.22);
    // fibres: short curved hairlines
    const n = Math.round(220 * (w * h) / (256 * 256));
    for (let i = 0; i < n; i++) {
      const x = P.rand(0, w), y = P.rand(0, h), len = P.rand(4, 14) * k, a = P.rand(0, Math.PI * 2);
      const ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len;
      const dark = P.r() < 0.6;
      P.stroke(x, y, (x + ex) / 2 + P.rand(-3, 3) * k, (y + ey) / 2 + P.rand(-3, 3) * k, ex, ey, 0.6 * k,
        (al) => dark ? hsl(35, 20, 70, al) : hsl(45, 40, 100, al), dark ? 0.12 : 0.4);
    }
    P.flecks(Math.round(40 * (w * h) / (256 * 256)), () => hsl(30, 20, 72, 0.18), 0.4 * k, 0.9 * k);
  },
};

// ---------------------------------------------------------------- public API
/** Paint `kind` into an existing 2D context (w×h). opts: { seed, base, noBase (paper only) }. */
export function paintCanvas(kind, ctx, w, h, opts = {}) {
  const fn = PAINTERS[kind];
  if (!fn) throw new Error(`texture_lib: unknown kind "${kind}"`);
  ctx.save();
  fn(painter(ctx, w, h, opts.seed ?? 1), opts);
  ctx.restore();
  return ctx;
}

const CACHE = new Map();
/** Cached seamless CanvasTexture. opts: { size=256, seed=1, base?, repeat?: [x,y] }. */
const DEFAULT_CONTRAST = { grass: 2.4, soil: 2.2, mud: 1.9, wood: 1.9, thatch: 1.7, bark: 2.0, leaf: 1.7, fabric: 1.6, plaid: 1.4, paper: 1 };
export function makeTexture(kind, opts = {}) {
  const key = kind + JSON.stringify(opts);
  if (CACHE.has(key)) return CACHE.get(key);
  const size = opts.size ?? 256;
  const canvas = createCanvas(size, size);
  const ctx2 = canvas.getContext('2d');
  paintCanvas(kind, ctx2, size, size, { ...opts, noBase: false });
  // readability at gameplay distance: mipmaps average fine strokes away, so stretch the
  // value range around the mean (keeps the average, so material colours stay in control)
  const contrast = opts.contrast ?? DEFAULT_CONTRAST[kind] ?? 1;
  if (contrast !== 1) {
    const img = ctx2.getImageData(0, 0, size, size), d = img.data;
    let m = [0, 0, 0];
    for (let i = 0; i < d.length; i += 4) { m[0] += d[i]; m[1] += d[i + 1]; m[2] += d[i + 2]; }
    m = m.map((v) => v / (d.length / 4));
    for (let i = 0; i < d.length; i += 4) for (let c = 0; c < 3; c++) d[i + c] = Math.max(0, Math.min(255, m[c] + (d[i + c] - m[c]) * contrast));
    ctx2.putImageData(img, 0, 0);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  if (opts.repeat) tex.repeat.set(opts.repeat[0], opts.repeat[1]);
  tex.name = `tex_${kind}`;
  tex.needsUpdate = true;
  CACHE.set(key, tex);
  return tex;
}
