// HTML Live Player — "Rahasia Sawah Pak Darmo"
// Plays the whole short in real time in the browser (WebGL2 2.5D engine) — no offline MP4 render needed.
// - Narration MP3 (1 or 2 files from ElevenLabs) is loaded by the user; scene cuts + word captions are
//   auto-synced by detecting the pauses between paragraphs (1 paragraph = 1 scene).
// - Procedural ambience/SFX via Web Audio, chapter/info overlays, and Record & Download (MediaRecorder).

import storyboard from './storyboard.json' with { type: 'json' };
import { createStudioRenderer } from '../../src/engine/renderer.js';
import { drawTikTokCaption } from '../../src/assets/ui/tiktok_captions.js';

const W = 720, H = 1280;
const scenes = storyboard.scenes;
const $ = (id) => document.getElementById(id);

/* ------------------------------------------------------------------ */
/* Timing: default estimate, or auto-sync from the narration audio    */
/* ------------------------------------------------------------------ */

function tokenize(text) {
  return text.replace(/\.\.\./g, '…').split(/\s+/).filter(Boolean);
}
function wordWeight(w) {
  let k = Math.max(2, w.replace(/[^\p{L}\p{N}]/gu, '').length) + 2;
  if (/[.!?…]$/.test(w)) k += 7;
  else if (/[,:]$/.test(w)) k += 4;
  return k;
}
function layoutWords(scene, s0, s1) {
  const toks = tokenize(scene.text);
  const weights = toks.map(wordWeight);
  const total = weights.reduce((a, b) => a + b, 0);
  let cur = s0;
  return toks.map((tok, i) => {
    const d = ((s1 - s0) * weights[i]) / total;
    const w = { word: tok.replace(/…/g, '...'), start: cur, end: cur + d * 0.86 };
    cur += d;
    return w;
  });
}

function estimateTimings() {
  const out = [];
  let t = 0.4;
  scenes.forEach((sc) => {
    const n = tokenize(sc.text).length;
    const speech = Math.max(1.8, n * 0.43 + (sc.text.match(/[.!?…]/g) || []).length * 0.3);
    out.push({ start: Math.max(0, t - 0.4), speechStart: t, speechEnd: t + speech, end: t + speech + 0.55 });
    t += speech + 0.95;
  });
  out[out.length - 1].end += 1.2;
  return finalize(out, out[out.length - 1].end);
}

function finalize(spans, total) {
  for (let i = 0; i < spans.length; i++) {
    if (i > 0) spans[i].start = spans[i - 1].end;
    spans[i].words = layoutWords(scenes[i], spans[i].speechStart, spans[i].speechEnd);
  }
  spans[spans.length - 1].end = total;
  return { spans, total };
}

// Same algorithm as scripts/tighten_narration.py: pause detection + DP that rewards long pauses at
// cuts AND a consistent speaking rate per scene, then phrase-level word alignment.
function syncFromAudio(buffer) {
  const ch = buffer.getChannelData(0);
  const sr = buffer.sampleRate;
  const hop = Math.round(sr * 0.02);
  const n = Math.floor(ch.length / hop);
  const rms = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let acc = 0;
    for (let k = i * hop; k < (i + 1) * hop; k++) acc += ch[k] * ch[k];
    rms[i] = Math.sqrt(acc / hop + 1e-12);
  }
  const sorted = Array.from(rms).sort((a, b) => a - b);
  const floor = sorted[Math.floor(n * 0.1)], loud = sorted[Math.floor(n * 0.9)];
  const thr = floor + (loud - floor) * 0.08;
  const silent = (i) => rms[i] < thr;
  let first = 0; while (first < n && silent(first)) first++;
  let last = n - 1; while (last > 0 && silent(last)) last--;
  const gaps = [];
  for (let i = first; i <= last;) {
    if (silent(i)) {
      let j = i; while (j <= last && silent(j)) j++;
      if ((j - i) * 0.02 >= 0.16) gaps.push({ s: i * 0.02, e: j * 0.02, len: (j - i) * 0.02 });
      i = j;
    } else i++;
  }
  const sStart = first * 0.02, sEnd = (last + 1) * 0.02;
  const N = scenes.length, K = N - 1, G = gaps.length;
  if (G < K) return null;

  const chars = scenes.map((s) => s.text.replace(/[^\p{L}\p{N}]/gu, '').length + 3 * (s.text.match(/\.\.\.|[.,?!:…]/g) || []).length);
  const seg = [gaps[0].s - sStart];
  for (let j = 1; j < G; j++) seg.push(gaps[j].s - gaps[j - 1].e);
  seg.push(sEnd - gaps[G - 1].e);
  const pre = [0]; seg.forEach((v) => pre.push(pre[pre.length - 1] + v));
  const rate = pre[pre.length - 1] / chars.reduce((a, b) => a + b, 0);
  const voiced = (i, j) => pre[j + 1] - pre[i];
  const bonus = (j) => 1.6 * Math.log(gaps[j].len / 0.16 + 1);
  const cost = (k, i, j) => 7 * Math.pow(Math.log(Math.max(0.05, voiced(i, j)) / (rate * chars[k])), 2);
  const NEG = -1e18;
  const dp = Array.from({ length: K }, () => new Float64Array(G).fill(NEG));
  const bt = Array.from({ length: K }, () => new Int32Array(G).fill(-1));
  for (let j = 0; j < G; j++) dp[0][j] = bonus(j) - cost(0, 0, j);
  for (let k = 1; k < K; k++) {
    for (let j = k; j < G; j++) {
      let best = NEG, bi = -1;
      for (let i = k - 1; i < j; i++) {
        if (dp[k - 1][i] <= NEG / 2) continue;
        const v = dp[k - 1][i] - cost(k, i + 1, j);
        if (v > best) { best = v; bi = i; }
      }
      if (bi >= 0) { dp[k][j] = best + bonus(j); bt[k][j] = bi; }
    }
  }
  let j = 0, bestV = NEG;
  for (let q = 0; q < G; q++) {
    if (dp[K - 1][q] <= NEG / 2) continue;
    const v = dp[K - 1][q] - cost(K, q + 1, G);
    if (v > bestV) { bestV = v; j = q; }
  }
  const chosen = [];
  for (let k = K - 1; k >= 0; k--) { chosen.unshift(j); j = bt[k][j]; }

  // voiced chunks (timeline) between consecutive pauses
  const chunks = [];
  let cur = sStart;
  gaps.forEach((g) => { chunks.push([cur, g.s]); cur = g.e; });
  chunks.push([cur, sEnd]);

  const spans = [];
  let segStart = 0;
  for (let k = 0; k < N; k++) {
    const segEnd = k < K ? chosen[k] : G; // inclusive chunk index
    const iv = chunks.slice(segStart, segEnd + 1);
    const speechStart = iv[0][0], speechEnd = iv[iv.length - 1][1];
    const end = k < K ? Math.max(speechEnd + 0.05, gaps[chosen[k]].e - 0.15) : Math.max(buffer.duration, sEnd + 1.0);
    spans.push({ start: k ? spans[k - 1].end : 0, speechStart, speechEnd, end, words: alignWords(scenes[k].text, iv) });
    segStart = segEnd + 1;
  }
  return { spans, total: spans[N - 1].end };
}

function alignWords(text, iv) {
  const toks = tokenize(text);
  const phrases = []; let cur = [];
  toks.forEach((t) => { cur.push(t); if (/[.,?!:…]$/.test(t)) { phrases.push(cur); cur = []; } });
  if (cur.length) phrases.push(cur);
  const groups = phrases.length === iv.length ? phrases.map((p, i) => [p, [iv[i]]]) : [[toks, iv]];
  const out = [];
  groups.forEach(([ph, sub]) => {
    const vt = sub.reduce((a, [x0, x1]) => a + (x1 - x0), 0);
    const ws = ph.map(wordWeight);
    const tw = ws.reduce((a, b) => a + b, 0);
    const at = (v) => { let rem = v; for (const [x0, x1] of sub) { if (rem <= x1 - x0) return x0 + rem; rem -= x1 - x0; } return sub[sub.length - 1][1]; };
    let acc = 0;
    ph.forEach((t, i) => {
      const st = at((vt * acc) / tw); acc += ws[i]; const en = at((vt * acc) / tw);
      out.push({ word: t.replace(/…/g, '...'), start: st, end: st + (en - st) * 0.92 });
    });
  });
  return out;
}

// Merge spoken forms into readable caption forms (e.g. "S P tiga puluh enam," -> "SP-36,")
function captionWords(words) {
  const rules = (storyboard.captionReplace || []).map(([from, to]) => [from.split(/\s+/), to]);
  const out = [];
  for (let i = 0; i < words.length; i++) {
    let hit = null;
    for (const [seq, to] of rules) {
      if (seq.every((w, k) => words[i + k] && words[i + k].word.toLowerCase() === w.toLowerCase())) { hit = [seq.length, to]; break; }
    }
    if (hit) {
      out.push({ word: hit[1], start: words[i].start, end: words[i + hit[0] - 1].end });
      i += hit[0] - 1;
    } else out.push(words[i]);
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Scene evaluation                                                    */
/* ------------------------------------------------------------------ */

const ease = (x) => { const t = Math.max(0, Math.min(1, x)); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const lerp = (a, b, t) => a + (b - a) * t;

function evalProps(props, p, linear = false) {
  const out = {};
  const e = linear ? p : ease(p);
  for (const [k, v] of Object.entries(props || {})) {
    out[k] = Array.isArray(v) && v.length === 2 && typeof v[0] === 'number' ? lerp(v[0], v[1], e) : v;
  }
  return out;
}

function sceneAt(sec) {
  const spans = timing.spans;
  for (let i = 0; i < spans.length; i++) if (sec < spans[i].end || i === spans.length - 1) return i;
  return spans.length - 1;
}

// Sub-shots: a scene may list `shots: [{at, camera, hero, companion, focusDist, aperture}]`
// where `at` is the fraction of the scene where the cut happens. Camera / hero
// animate over the shot's own local progress; props keep the scene progress.
function activeShot(sc, sp, sec) {
  const prog = Math.max(0, Math.min(1, (sec - sp.start) / Math.max(0.01, sp.end - sp.start)));
  if (!sc.shots || !sc.shots.length) return { shot: sc, local: prog, cutAt: sp.start, prog };
  const bounds = [0, ...sc.shots.map((s) => s.at), 1];
  let k = 0;
  for (let i = 0; i < sc.shots.length; i++) if (prog >= sc.shots[i].at) k = i + 1;
  const a = bounds[k], b = bounds[k + 1];
  const local = Math.max(0, Math.min(1, (prog - a) / Math.max(0.001, b - a)));
  const shot = k === 0 ? sc : { ...sc, ...sc.shots[k - 1] };
  return { shot, local, cutAt: sp.start + a * (sp.end - sp.start), prog };
}

function frameOptions(sec) {
  const idx = sceneAt(sec);
  const sc0 = scenes[idx];
  const sp = timing.spans[idx];
  const { shot: sc, local, cutAt, prog } = activeShot(sc0, sp, sec);
  const props = evalProps(sc0.props, prog, sc0.propsEase === 'linear');

  let heroPos = [1.7, 0, 2.6], showHero = false, mood = 'calm_smile', facing = 1;
  if (sc.hero) {
    showHero = true;
    const a = sc.hero.pos, b = sc.hero.to || sc.hero.pos;
    heroPos = [lerp(a[0], b[0], local), 0, lerp(a[1], b[1], local)];
    mood = sc.hero.mood;
    facing = sc.hero.facing ?? 1;
  }
  const companion = sc.companion
    ? { character: 'farmer_darmo', mood: sc.companion.mood, position: sc.companion.pos, props: sc.companion.props, facing: sc.companion.facing ?? 1 }
    : null;

  let focusDist = sc.focusDist;
  if (focusDist == null) {
    const cam = sc.camera;
    const cp = cam.from ? cam.from.pos.map((v, i) => lerp(v, (cam.to || cam.from).pos[i], ease(local))) : null;
    const subj = sc.hero ? [heroPos[0], 1.2, heroPos[2]] : cam.from ? cam.from.target : [0, 1, 0];
    focusDist = cp ? Math.hypot(cp[0] - subj[0], cp[1] - subj[1], cp[2] - subj[2]) : cam.radius || 6;
  }

  let fade = 1;
  if (sc.fadeIn) fade *= Math.min(1, (sec - sp.start) / sc.fadeIn);
  if (sc.fadeOut) fade *= Math.min(1, Math.max(0, (sp.end - sec) / sc.fadeOut));
  // gentle dip at every hard cut keeps transitions soft
  const sinceCut = sec - cutAt;
  if ((idx > 0 || cutAt > sp.start) && sinceCut < 0.12) fade *= 0.55 + sinceCut * 3.75;

  return {
    idx, sc, sp, prog,
    opts: {
      time: sec,
      environment: storyboard.environment,
      character: storyboard.character,
      lighting: sc.lighting,
      mood,
      showHero,
      heroFacing: facing,
      heroPosition: heroPos,
      companion,
      cameraRig: sc.camera,
      sceneProgress: local,
      sceneProps: props,
      aperture: sc.aperture ?? 0.08,
      focusDist,
      saturation: storyboard.saturation,
      contrast: storyboard.contrast,
      characterProps: { variant: 'darmo' },
      talkAmplitude: null,
      fade: Math.max(0, fade),
    },
  };
}

/* ------------------------------------------------------------------ */
/* UI overlays                                                         */
/* ------------------------------------------------------------------ */

function pill(ctx, x, y, text, { font = 34, bg = 'rgba(12,16,30,0.72)', fg = '#fff', pad = 22, align = 'center', alpha = 1 } = {}) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `800 ${font}px "Inter","Segoe UI",system-ui,sans-serif`;
  const w = ctx.measureText(text).width + pad * 2, h = font * 1.55;
  const x0 = align === 'center' ? x - w / 2 : x;
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.roundRect(x0, y - h / 2, w, h, h / 2); ctx.fill();
  ctx.fillStyle = fg;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x0 + pad, y + 1);
  ctx.restore();
  return w;
}

function wordTime(sp, prefix) {
  const w = sp.words.find((x) => x.word.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '').startsWith(prefix.toLowerCase()));
  return w ? w.start : sp.speechEnd;
}

function drawOverlay(ctx, sec, f) {
  const { sc, sp, idx } = f;
  // Captions (only words of the current scene so groups never mix scenes)
  drawTikTokCaption(ctx, W, H, sp.capWords || (sp.capWords = captionWords(sp.words)), sec, { ...storyboard.captionStyle, fontSize: 46 });
  const local = sec - sp.start;
  const appear = (t0, d = 0.35) => Math.max(0, Math.min(1, (sec - t0) / d));

  // Progress bar
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(0, 0, W, 6);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, W * Math.min(1, sec / timing.total), 6);

  if (sc.title) {
    const a = Math.min(1, local / 0.6);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    ctx.font = '900 30px "Inter",system-ui,sans-serif';
    ctx.fillStyle = '#fef9c3';
    ctx.strokeStyle = 'rgba(15,23,42,0.85)';
    ctx.lineWidth = 8;
    ctx.strokeText('🌾 EDUKASI TANI 🌾', W / 2, 150 - (1 - a) * 20);
    ctx.fillText('🌾 EDUKASI TANI 🌾', W / 2, 150 - (1 - a) * 20);
    ctx.font = '900 64px "Inter",system-ui,sans-serif';
    ctx.lineWidth = 14;
    ['RAHASIA SAWAH', 'PAK DARMO'].forEach((line, k) => {
      const y = 228 + k * 74 - (1 - a) * 20;
      ctx.strokeText(line, W / 2, y);
      ctx.fillStyle = k === 0 ? '#ffffff' : '#facc15';
      ctx.fillText(line, W / 2, y);
    });
    ctx.restore();
  }

  if (sc.chapter) {
    const a = appear(sp.start + 0.1, 0.45);
    const slide = (1 - ease(a)) * -60;
    pill(ctx, W / 2, 132 + slide, sc.chapter, { font: 36, bg: 'rgba(202,138,4,0.92)', fg: '#1c1917', alpha: a });
  }

  if (sc.info) {
    const a = appear(sp.speechStart + 0.3, 0.4);
    pill(ctx, W / 2, sc.chapter ? 205 : 150, sc.info, { font: 32, bg: 'rgba(12,16,30,0.75)', fg: sc.infoColor || '#ffffff', alpha: a });
  }

  (sc.labels || []).forEach((lb, k) => {
    const a = appear(sp.speechStart + 0.2 + k * 0.5, 0.35);
    pill(ctx, lb.x * W, lb.y * H, lb.text, { font: 28, fg: lb.color || '#fde68a', alpha: a });
  });

  if (sc.steps) {
    sc.steps.forEach((label, k) => {
      const t0 = wordTime(sp, sc.stepWords[k]);
      const a = appear(t0 - 0.1, 0.25);
      if (a <= 0) return;
      const y = 300 + k * 62;
      const s = 1 + (1 - a) * 0.4;
      ctx.save();
      ctx.translate(70, y); ctx.scale(s, s); ctx.translate(-70, -y);
      pill(ctx, 40, y, `${k + 1}. ${label}`, { font: 30, align: 'left', bg: 'rgba(21,128,61,0.88)', alpha: a });
      ctx.restore();
    });
  }

  if (sc.checklist) {
    sc.checklist.forEach((label, k) => {
      const t0 = wordTime(sp, sc.checkWords[k]);
      const a = appear(t0 - 0.05, 0.25);
      if (a <= 0) return;
      const y = 170 + k * 74;
      pill(ctx, 46, y, `✅ ${label}`, { font: 36, align: 'left', bg: 'rgba(12,16,30,0.78)', fg: '#fef08a', alpha: a });
    });
  }

  if (sc.legowoGuide) {
    const a = appear(sp.start + 0.4, 0.5);
    ctx.save();
    ctx.globalAlpha = a;
    const x0 = W / 2 - 170, y0 = 230;
    ctx.fillStyle = 'rgba(12,16,30,0.75)';
    ctx.beginPath(); ctx.roundRect(x0 - 20, y0 - 20, 380, 200, 22); ctx.fill();
    for (let g = 0; g < 3; g++) {
      for (let r = 0; r < 2; r++) {
        const x = x0 + 20 + g * 120 + r * 34;
        for (let k = 0; k < 6; k++) { ctx.fillStyle = '#4ade80'; ctx.beginPath(); ctx.arc(x, y0 + 14 + k * 22, 7, 0, Math.PI * 2); ctx.fill(); }
      }
      if (g < 2) {
        ctx.fillStyle = 'rgba(96,165,250,0.35)';
        ctx.fillRect(x0 + 74 + g * 120, y0, 46, 140);
      }
    }
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 22px "Inter",system-ui,sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('2 baris tanam  +  1 lorong kosong', W / 2 + 10, y0 + 168);
    ctx.restore();
  }

  if (sc.seedDiagram) {
    // Cut-away glass: empty seeds float, full seeds sink (seedSort follows scene progress)
    const p = Math.max(0, Math.min(1, (sec - sp.start) / Math.max(0.1, sp.end - sp.start)));
    const a = appear(sp.start + 0.15, 0.4);
    const gx = W / 2, gy = 300, gw = 260, gh = 300;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(12,16,30,0.74)';
    ctx.beginPath(); ctx.roundRect(gx - 230, gy - 40, 460, gh + 150, 26); ctx.fill();
    ctx.fillStyle = 'rgba(125, 211, 252, 0.35)';
    ctx.fillRect(gx - gw / 2, gy + 30, gw, gh - 30);
    ctx.strokeStyle = '#e0f2fe'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(gx - gw / 2, gy); ctx.lineTo(gx - gw / 2, gy + gh); ctx.lineTo(gx + gw / 2, gy + gh); ctx.lineTo(gx + gw / 2, gy); ctx.stroke();
    for (let i = 0; i < 18; i++) {
      const floats = i % 4 === 0;
      const x = gx - gw / 2 + 24 + ((i * 53) % (gw - 48));
      const k = Math.max(0, Math.min(1, p * 1.6 - (i % 5) * 0.08));
      const y = floats ? gy + 30 + Math.sin(sec * 2 + i) * 3 : gy + 36 + k * (gh - 52 - (i % 3) * 14);
      ctx.fillStyle = floats ? '#d6d3d1' : '#eab308';
      ctx.beginPath(); ctx.ellipse(x, y, 13, 7, 0.3 + i, 0, Math.PI * 2); ctx.fill();
    }
    ctx.font = '800 28px "Inter",system-ui,sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fca5a5'; ctx.fillText('Mengapung (kosong) → BUANG', gx, gy + gh + 46);
    ctx.fillStyle = '#86efac'; ctx.fillText('Tenggelam (bernas) → BENIH JUARA', gx, gy + gh + 88);
    ctx.restore();
  }

  if (sc.cta) {
    const t0 = wordTime(sp, 'Simpan');
    const a = appear(t0, 0.4);
    const pulse = 1 + Math.sin(sec * 6) * 0.04;
    ctx.save();
    ctx.translate(W / 2, 260); ctx.scale(pulse, pulse); ctx.translate(-W / 2, -260);
    pill(ctx, W / 2, 260, '🔖 SIMPAN VIDEO INI', { font: 46, bg: 'rgba(234,179,8,0.95)', fg: '#1c1917', alpha: a });
    ctx.restore();
    pill(ctx, W / 2, 345, 'Bagikan ke teman petani 🌾', { font: 28, alpha: appear(t0 + 0.8, 0.4) });
  }
  return idx;
}

/* ------------------------------------------------------------------ */
/* Audio: narration + procedural ambience                              */
/* ------------------------------------------------------------------ */

let actx = null, master = null, narrGain = null, sfxGain = null, recDest = null;
let narration = null; // AudioBuffer
let srcNode = null;
let sfxOn = true;
const amb = {};

function ensureAudio() {
  if (actx) return;
  actx = new (window.AudioContext || window.webkitAudioContext)();
  master = actx.createGain(); master.gain.value = 1; master.connect(actx.destination);
  recDest = actx.createMediaStreamDestination(); master.connect(recDest);
  narrGain = actx.createGain(); narrGain.connect(master);
  sfxGain = actx.createGain(); sfxGain.gain.value = sfxOn ? 1 : 0; sfxGain.connect(master);

  // Noise buffer
  const nb = actx.createBuffer(1, actx.sampleRate * 2, actx.sampleRate);
  const d = nb.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const noise = () => { const s = actx.createBufferSource(); s.buffer = nb; s.loop = true; s.start(); return s; };

  // Water / breeze bed
  const wsrc = noise();
  const wf = actx.createBiquadFilter(); wf.type = 'lowpass'; wf.frequency.value = 700;
  amb.water = actx.createGain(); amb.water.gain.value = 0;
  wsrc.connect(wf).connect(amb.water).connect(sfxGain);

  // Night crickets
  const cr = actx.createOscillator(); cr.frequency.value = 4400;
  const crAm = actx.createOscillator(); crAm.frequency.value = 28; const crAmG = actx.createGain(); crAmG.gain.value = 0.5;
  amb.night = actx.createGain(); amb.night.gain.value = 0;
  const crV = actx.createGain(); crV.gain.value = 0.5; crAm.connect(crAmG).connect(crV.gain);
  cr.connect(crV).connect(amb.night).connect(sfxGain); cr.start(); crAm.start();

  // Warm music pad (soft gamelan-ish pentatonic drone)
  amb.music = actx.createGain(); amb.music.gain.value = 0.0;
  const lp = actx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400;
  lp.connect(amb.music).connect(sfxGain);
  [196.0, 293.66, 392.0, 440.0].forEach((f, k) => {
    const o = actx.createOscillator(); o.type = k % 2 ? 'triangle' : 'sine'; o.frequency.value = f; o.detune.value = (k - 1.5) * 4;
    const g = actx.createGain(); g.gain.value = 0.05 / (k + 1);
    const lfo = actx.createOscillator(); lfo.frequency.value = 0.08 + k * 0.03; const lg = actx.createGain(); lg.gain.value = 0.02 / (k + 1);
    lfo.connect(lg).connect(g.gain); lfo.start();
    o.connect(g).connect(lp); o.start();
  });
  amb.birdsLevel = 0;
  amb.nextBird = 0;
}

function chirp(when) {
  const o = actx.createOscillator(); o.type = 'sine';
  const g = actx.createGain();
  const f0 = 2600 + Math.random() * 1800;
  o.frequency.setValueAtTime(f0, when);
  o.frequency.exponentialRampToValueAtTime(f0 * (1.25 + Math.random() * 0.4), when + 0.06);
  o.frequency.exponentialRampToValueAtTime(f0 * 0.9, when + 0.12);
  g.gain.setValueAtTime(0, when);
  g.gain.linearRampToValueAtTime(0.04 * amb.birdsLevel, when + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, when + 0.14);
  o.connect(g).connect(sfxGain); o.start(when); o.stop(when + 0.16);
}
function whoosh() {
  const n = actx.createBufferSource();
  const b = actx.createBuffer(1, actx.sampleRate * 0.6, actx.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.sin((i / d.length) * Math.PI);
  n.buffer = b;
  const f = actx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2;
  f.frequency.setValueAtTime(400, actx.currentTime); f.frequency.exponentialRampToValueAtTime(3000, actx.currentTime + 0.5);
  const g = actx.createGain(); g.gain.value = 0.25;
  n.connect(f).connect(g).connect(sfxGain); n.start();
}

let lastSfxScene = -1;
function updateAmbience(f, playing) {
  if (!actx) return;
  const now = actx.currentTime;
  const kind = playing ? f.sc.sfx || 'day' : 'none';
  const tgt = (g, v) => g.gain.setTargetAtTime(v, now, 0.4);
  tgt(amb.water, kind === 'water' ? 0.09 : kind === 'day' ? 0.03 : kind === 'night' ? 0.02 : 0);
  tgt(amb.night, kind === 'night' ? 0.03 : 0);
  tgt(amb.music, playing ? (kind === 'night' ? 0.35 : 0.6) : 0);
  amb.birdsLevel = kind === 'day' ? 1 : kind === 'water' ? 0.5 : 0;
  if (playing && amb.birdsLevel > 0 && now > amb.nextBird) {
    const n = 2 + Math.floor(Math.random() * 3);
    for (let k = 0; k < n; k++) chirp(now + k * 0.17);
    amb.nextBird = now + 1.2 + Math.random() * 2.2;
  }
  if (playing && f.idx !== lastSfxScene) {
    if (f.sc.whoosh && lastSfxScene !== -1) whoosh();
    lastSfxScene = f.idx;
  }
}

async function decodeFiles(files) {
  ensureAudio();
  const bufs = [];
  for (const file of files) {
    const ab = await file.arrayBuffer();
    bufs.push(await actx.decodeAudioData(ab));
  }
  if (bufs.length === 1) return bufs[0];
  // Concatenate multiple parts with 0.8s silence between them
  const sr = bufs[0].sampleRate;
  const gap = Math.round(sr * 0.8);
  const len = bufs.reduce((a, b) => a + b.length, 0) + gap * (bufs.length - 1);
  const out = actx.createBuffer(1, len, sr);
  const o = out.getChannelData(0);
  let pos = 0;
  bufs.forEach((b, i) => {
    const c0 = b.getChannelData(0), c1 = b.numberOfChannels > 1 ? b.getChannelData(1) : c0;
    for (let k = 0; k < b.length; k++) o[pos + k] = (c0[k] + c1[k]) * 0.5;
    pos += b.length + (i < bufs.length - 1 ? gap : 0);
  });
  return out;
}

/* ------------------------------------------------------------------ */
/* Playback clock                                                      */
/* ------------------------------------------------------------------ */

let timing = estimateTimings();
let playing = false;
let pausedAt = 0;
let clockStart = 0; // performance.now based when no audio context
let audioStartAt = 0;

function now() {
  if (!playing) return pausedAt;
  if (actx && narration) return actx.currentTime - audioStartAt;
  return (performance.now() - clockStart) / 1000;
}

function play(from = pausedAt) {
  ensureAudio();
  actx.resume();
  stopSource();
  if (from >= timing.total - 0.05) from = 0;
  if (narration) {
    srcNode = actx.createBufferSource();
    srcNode.buffer = narration;
    srcNode.connect(narrGain);
    audioStartAt = actx.currentTime - from;
    srcNode.start(0, Math.min(from, narration.duration));
  } else {
    clockStart = performance.now() - from * 1000;
  }
  playing = true;
  lastSfxScene = -1;
  $('playBtn').textContent = '⏸ Pause';
  $('startOverlay').style.display = 'none';
}
function stopSource() {
  if (srcNode) { try { srcNode.stop(); } catch (e) { /* already stopped */ } srcNode.disconnect(); srcNode = null; }
}
function pause() {
  pausedAt = now();
  playing = false;
  stopSource();
  $('playBtn').textContent = '▶ Putar';
}
function seek(sec) {
  const was = playing;
  if (was) { stopSource(); playing = false; }
  pausedAt = Math.max(0, Math.min(timing.total, sec));
  if (was) play(pausedAt);
}

/* ------------------------------------------------------------------ */
/* Boot                                                                */
/* ------------------------------------------------------------------ */

const glCanvas = $('gl');
const uiCanvas = $('ui');
const lowRes = new URLSearchParams(location.search).get('q') === 'low' || Math.min(screen.width, screen.height) < 700;
glCanvas.width = lowRes ? 540 : W; glCanvas.height = lowRes ? 960 : H;
uiCanvas.width = W; uiCanvas.height = H;
const uiCtx = uiCanvas.getContext('2d');
const renderer = createStudioRenderer(glCanvas);

const recCanvas = document.createElement('canvas');
recCanvas.width = W; recCanvas.height = H;
const recCtx = recCanvas.getContext('2d');
let recorder = null;

function fmt(s) { return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`; }

function buildSceneList() {
  const list = $('sceneList');
  list.innerHTML = '';
  scenes.forEach((sc, i) => {
    const b = document.createElement('button');
    b.className = 'scene';
    b.innerHTML = `<b>${i + 1}</b> ${sc.text.slice(0, 48)}${sc.text.length > 48 ? '…' : ''}`;
    b.onclick = () => seek(timing.spans[i].start + 0.01);
    list.appendChild(b);
  });
}

function setTiming(t, label) {
  timing = t;
  $('scrub').max = String(timing.total);
  $('syncInfo').textContent = label;
}

async function loadAudio(files) {
  if (!files || !files.length) return;
  pause();
  $('syncInfo').textContent = 'Menganalisis audio…';
  try {
    narration = await decodeFiles(Array.from(files).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true })));
    const synced = syncFromAudio(narration);
    if (synced) setTiming(synced, `✅ Audio tersinkron (${fmt(narration.duration)}, ${scenes.length} adegan)`);
    else {
      const est = estimateTimings();
      const k = narration.duration / est.total;
      est.spans.forEach((s) => { ['start', 'speechStart', 'speechEnd', 'end'].forEach((key) => (s[key] *= k)); s.words.forEach((w) => { w.start *= k; w.end *= k; }); });
      est.total = narration.duration;
      setTiming(est, '⚠ Jeda kurang jelas: sinkron proporsional');
    }
    pausedAt = 0;
    $('audioName').textContent = Array.from(files).map((f) => f.name).join(' + ');
  } catch (err) {
    $('syncInfo').textContent = 'Gagal membaca audio: ' + err.message;
  }
}

async function tryAutoAudio() {
  // 1) Standalone build: audio + pre-synced timings embedded in the HTML
  // 2) Dev server: projects/padi-subur/output/narasi.mp3 + timings.json (scripts/tighten_narration.py)
  try {
    let tm = window.__EMBED_TIMINGS || null;
    let audioUrl = window.__EMBED_AUDIO || null;
    if (!audioUrl) {
      const r = await fetch('output/timings.json');
      if (!r.ok) return;
      tm = await r.json();
      audioUrl = 'output/narasi.mp3';
    }
    $('syncInfo').textContent = 'Memuat narasi…';
    let ab;
    if (audioUrl.startsWith('data:')) {
      // decode embedded base64 directly (fetch of data: URLs can be blocked by a page CSP)
      const bin = atob(audioUrl.slice(audioUrl.indexOf(',') + 1));
      const u8 = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      ab = u8.buffer;
    } else {
      ab = await (await fetch(audioUrl)).arrayBuffer();
    }
    ensureAudio();
    narration = await actx.decodeAudioData(ab);
    setTiming({ spans: tm.spans, total: tm.total }, `✅ Narasi Fahri tersinkron (${fmt(tm.total)}, ${scenes.length} adegan, jeda dipadatkan)`);
    $('audioName').textContent = 'Narasi: ElevenLabs (jeda dipangkas, tempo 1.05×)';
  } catch (e) { /* no bundled audio */ }
}

function startRecording() {
  if (recorder) { recorder.stop(); return; }
  ensureAudio();
  const stream = recCanvas.captureStream(30);
  recDest.stream.getAudioTracks().forEach((tr) => stream.addTrack(tr));
  const types = ['video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'];
  const mimeType = types.find((t) => window.MediaRecorder && MediaRecorder.isTypeSupported(t)) || '';
  recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 8_000_000 });
  const chunks = [];
  recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  recorder.onstop = async () => {
    const blob = new Blob(chunks, { type: recorder.mimeType || 'video/webm' });
    const filename = `rahasia-sawah-pak-darmo.${(recorder.mimeType || '').includes('mp4') ? 'mp4' : 'webm'}`;
    // Inside the claude.ai artifact viewer, files are saved through the `downloads` capability
    let dl = null;
    try { dl = window.claude && window.claude.use ? await window.claude.use('downloads') : null; } catch (e) { dl = null; }
    if (dl) {
      try { await dl.save({ filename, data: blob }); $('syncInfo').textContent = '✅ Video tersimpan'; }
      catch (e) { $('syncInfo').textContent = e && e.code === 'host_unavailable' ? 'Aplikasi ini tidak bisa menyimpan file — buka di browser.' : 'Video tidak tersimpan (' + (e && e.code || 'gagal') + ')'; }
    } else {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = filename;
      a.click();
    }
    recorder = null;
    $('recBtn').textContent = '⏺ Rekam & Unduh';
    $('recBtn').classList.remove('on');
  };
  seek(0);
  play(0);
  recorder.start(500);
  $('recBtn').textContent = '⏹ Stop Rekam';
  $('recBtn').classList.add('on');
}

$('playBtn').onclick = () => (playing ? pause() : play());
$('startBtn').onclick = () => play(0);
$('restartBtn').onclick = () => { seek(0); if (!playing) play(0); };
$('scrub').oninput = (e) => seek(Number(e.target.value));
$('audioInput').onchange = (e) => loadAudio(e.target.files);
$('sfxBtn').onclick = () => {
  sfxOn = !sfxOn;
  if (sfxGain) sfxGain.gain.value = sfxOn ? 1 : 0;
  $('sfxBtn').textContent = sfxOn ? '🔊 Musik & SFX: ON' : '🔈 Musik & SFX: OFF';
};
$('recBtn').onclick = startRecording;
$('fsBtn').onclick = () => {
  const el = $('stage');
  (el.requestFullscreen || el.webkitRequestFullscreen || (() => {})).call(el);
};

buildSceneList();
setTiming(timing, 'Belum ada audio: memakai durasi perkiraan');
tryAutoAudio();

let lastIdx = -1;
function loop() {
  let sec = now();
  if (playing && sec >= timing.total) {
    pause(); pausedAt = timing.total;
    if (recorder) recorder.stop();
    sec = timing.total;
  }
  const f = frameOptions(Math.min(sec, timing.total - 0.001));
  renderer.renderFrame(f.opts);
  const idx = drawOverlay(uiCtx, sec, f);
  updateAmbience(f, playing);
  if (recorder) { recCtx.drawImage(glCanvas, 0, 0, W, H); recCtx.drawImage(uiCanvas, 0, 0); }
  $('scrub').value = String(sec);
  $('time').textContent = `${fmt(sec)} / ${fmt(timing.total)}`;
  if (idx !== lastIdx) {
    document.querySelectorAll('#sceneList .scene').forEach((el, i) => el.classList.toggle('active', i === idx));
    lastIdx = idx;
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

// Hooks for automated checks
window.__seekRender = (sec) => { pausedAt = sec; const f = frameOptions(sec); renderer.renderFrame(f.opts); drawOverlay(uiCtx, sec, f); return f.idx; };
window.__timing = () => timing;
window.__syncFromBuffer = (buf) => syncFromAudio(buf);
window.__ready = true;
