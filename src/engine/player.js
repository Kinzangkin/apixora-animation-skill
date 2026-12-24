// One player for everything: headless MP4 frames, snapshot checks and the interactive Director Preview.
import { createStudioRenderer } from './renderer.js';
import { expandStoryboard, evaluateFrame, sceneAt, totalDuration, transitionAt } from './timeline.js';
import { formatOf } from './format.js';
import { drawTravel, carryHero, glideCamera } from './travel.js';
import { createCaptionPlacer } from './caption_place.js';
import { drawDepthMeter } from '../assets/ui/depth_meter.js';
import { drawTikTokCaption } from '../assets/ui/tiktok_captions.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const embedded = globalThis.__APIXORA_PROJECT__ || null; // set by scripts/build_preview.mjs
const headless = params.get('headless') === '1';
// Blocking on purpose: the format decides the canvas size, and only the local dev server uses this path
const json = (u) => { try { const x = new XMLHttpRequest(); x.open('GET', u, false); x.send(); return x.status === 200 ? JSON.parse(x.responseText) : null; } catch { return null; } };
const projectPath = !headless && !embedded && params.get('project') ? `/${params.get('project').replace(/^\/+/, '')}` : null;
const linked = projectPath ? [json(`${projectPath}/storyboard.json`), json(`${projectPath}/output/timings.json`)] : null;
const fmtOf = () => { try { return formatOf(embedded?.storyboard || linked?.[0] || {}, params.get('format') || embedded?.format); } catch (e) { $('msg').textContent = e.message; return formatOf(); } };
const format = fmtOf();
const W = Number(params.get('w') || format.w), H = Number(params.get('h') || format.h);
document.documentElement.style.setProperty('--ar', String(W / H));

for (const id of ['gl', 'ui']) { $(id).width = W; $(id).height = H; }
if (headless) Object.assign($('stage').style, { width: `${W}px`, height: `${H}px` });
else document.body.classList.add('preview');

const uiCtx = $('ui').getContext('2d');
const hold = Object.assign(document.createElement('canvas'), { width: W, height: H }), holdCtx = hold.getContext('2d');
const next = Object.assign(document.createElement('canvas'), { width: W, height: H }), nextCtx = next.getContext('2d');
let placeCaption = null;
let renderer, storyboard = null, timings = null;
try { renderer = createStudioRenderer($('gl')); } catch (e) { $('msg').textContent = `Preview tidak bisa jalan di browser ini: ${e.message}`; throw e; }

window.__loadProject = (sb, tm) => {
  storyboard = expandStoryboard(sb); timings = tm; placeCaption = createCaptionPlacer(renderer, W, H);
  renderer.setDetail(storyboard.detail !== 'ringan' && params.get('detail') !== 'ringan');
  return true;
};
/** Share of the caption that lies over a character / a face in this scene (snapshot QA) */
window.__captionAt = (sec) => {
  if (storyboard.captions === false || !(timings?.words || []).some((w) => sec >= w.start && sec <= w.end + 0.15)) return null;
  return placeCaption(storyboard, timings, sceneAt(storyboard, timings, sec).index);
};
window.__renderAtTime = (sec) => {
  if (!storyboard) return;
  const tr = transitionAt(storyboard, timings, sec);
  const dissolve = (tr?.type === 'dissolve' || tr?.type === 'kamera') && tr.from >= 0;
  const travel = (tr?.type === 'turun' || tr?.type === 'naik') && tr.from >= 0;
  const frame = evaluateFrame(storyboard, timings, sec);
  if (dissolve || travel) { // outgoing shot keeps moving underneath the fade
    const old = evaluateFrame(storyboard, timings, sec, tr.from);
    if (tr.type === 'turun') carryHero(old, frame, 1 - tr.k);
    if (tr.type === 'kamera') glideCamera(old, frame, 1 - tr.k);
    renderer.renderFrame(old);
    holdCtx.drawImage($('gl'), 0, 0);
  }
  renderer.renderFrame(frame);
  uiCtx.clearRect(0, 0, W, H);
  if (travel) {
    nextCtx.drawImage($('gl'), 0, 0);
    drawTravel(uiCtx, W, H, hold, next, 1 - Math.max(0, Math.min(1, tr.k)), tr.type === 'turun' ? 1 : -1);
  } else if (tr) {
    const k = Math.max(0, Math.min(1, tr.k));
    uiCtx.globalAlpha = k * k * (3 - 2 * k);
    if (dissolve) uiCtx.drawImage(hold, 0, 0);
    else { uiCtx.fillStyle = tr.type === 'white' ? '#fff3d6' : '#000'; uiCtx.fillRect(0, 0, W, H); }
    uiCtx.globalAlpha = 1;
  }
  if (Number.isFinite(frame.depth)) drawDepthMeter(uiCtx, W, H, frame.depth, sec * 2, ['palung_laut', 'dasar_laut'].includes(frame.environment));
  if (storyboard.captions !== false && timings?.words?.length) drawTikTokCaption(uiCtx, W, H, timings.words, sec, { ...storyboard.captionStyle, y: placeCaption(storyboard, timings, sceneAt(storyboard, timings, sec).index).y });
};

/**
 * <audio> first. File viewers (chat apps, sandboxed frames) often block embedded audio without a word,
 * so an embedded track is then decoded here and played through Web Audio instead.
 */
function createSound(url, say) {
  const el = new Audio(url), Ctx = window.AudioContext || window.webkitAudioContext;
  let ctx = null, buffer = null, node = null, at = 0, from = 0, want = false, blocked = false;
  const now = () => (node ? from + ctx.currentTime - at : from);
  const halt = () => { if (node) { from = now(); node.onended = null; node.stop(); node = null; } };
  const start = () => { halt(); if (!want || !buffer || from >= buffer.duration) return; node = ctx.createBufferSource(); node.buffer = buffer; node.connect(ctx.destination); at = ctx.currentTime; node.start(0, from); };
  const fallback = async () => {
    if (blocked) return; blocked = true; from = el.currentTime || from;
    try {
      if (!url.startsWith('data:') || !ctx) throw new Error('no embedded audio');
      const raw = atob(url.slice(url.indexOf(',') + 1)), bytes = new Uint8Array(raw.length);
      for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
      buffer = await ctx.decodeAudioData(bytes.buffer); await ctx.resume(); start();
    } catch { say('Suara diblokir oleh aplikasi ini. Unduh file ini lalu buka di Chrome atau Safari.'); }
  };
  return {
    get paused() { return blocked ? !node : el.paused; },
    get currentTime() { return blocked ? now() : el.currentTime; },
    set currentTime(s) { if (!blocked) { el.currentTime = s; from = s; return; } halt(); from = s; start(); },
    play() {
      want = true; if (Ctx && !ctx) ctx = new Ctx(); ctx?.resume(); // must be created inside the tap, or phones keep it silent
      if (blocked) return start();
      el.play().catch((e) => { if (e.name !== 'AbortError') fallback(); });
    },
    pause() { want = false; if (blocked) halt(); else el.pause(); },
    captureStream() { return el.captureStream?.() || el.mozCaptureStream?.(); },
  };
}

function startPreview(raw, tm, audioUrl) {
  window.__loadProject(raw, tm);
  const sb = storyboard;
  const total = totalDuration(sb, tm);
  const audio = audioUrl ? createSound(audioUrl, (m) => { $('msg').textContent = m; }) : null;
  let sec = 0, playing = false, last = 0, recorder = null, dirty = true;
  $('scrub').max = total;
  const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

  const setPlaying = (on) => {
    playing = on; last = performance.now();
    $('play').textContent = on ? 'Jeda' : 'Putar';
    if (audio) on ? audio.play() : audio.pause();
  };
  const seek = (s) => { sec = Math.max(0, Math.min(total - 0.02, s)); if (audio) audio.currentTime = sec; dirty = true; };

  const buttons = sb.scenes.map((s, i) => {
    const btn = document.createElement('button');
    btn.textContent = s.name || s.id || `Adegan ${i + 1}`;
    btn.onclick = () => seek((tm?.scenes?.[i]?.start ?? s.start ?? 0) + 0.02);
    $('scenes').append(btn);
    return btn;
  });
  $('play').onclick = () => { if (sec >= total - 0.05) seek(0); setPlaying(!playing); };
  $('scrub').oninput = (e) => seek(Number(e.target.value));

  // Records the browser canvas in real time. For final quality use scripts/build_short.sh.
  $('rec').onclick = () => {
    if (recorder) { recorder.stop(); return; }
    if (!window.MediaRecorder) { $('msg').textContent = 'Browser ini tidak mendukung rekam video.'; return; }
    const mix = Object.assign(document.createElement('canvas'), { width: W, height: H });
    const ctx = mix.getContext('2d');
    const stream = mix.captureStream(30);
    const src = audio?.captureStream();
    const chunks = [];
    seek(0); setPlaying(true);
    setTimeout(() => {
      src?.getAudioTracks().forEach((tr) => stream.addTrack(tr));
      const type = ['video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find((x) => MediaRecorder.isTypeSupported(x));
      recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 10e6 });
      recorder.copy = () => { ctx.drawImage($('gl'), 0, 0); ctx.drawImage($('ui'), 0, 0); };
      recorder.ondataavailable = (e) => chunks.push(e.data);
      recorder.onstop = () => {
        recorder = null; setPlaying(false); $('rec').textContent = 'Rekam video'; $('rec').classList.remove('on');
        const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob(chunks, { type })), download: `preview.${type.includes('mp4') ? 'mp4' : 'webm'}` });
        a.click();
      };
      recorder.start();
      $('rec').textContent = 'Berhenti merekam'; $('rec').classList.add('on');
    }, 250);
  };

  (function loop(now) {
    if (playing) {
      sec = audio && !audio.paused ? audio.currentTime : sec + Math.max(0, (now - last) / 1000 || 0);
      last = now;
      if (sec >= total - 0.03) { sec = total - 0.03; setPlaying(false); recorder?.stop(); }
      dirty = true;
    }
    if (dirty) {
      dirty = false;
      window.__renderAtTime(sec);
      recorder?.copy();
      $('scrub').value = sec;
      $('time').textContent = `${fmt(sec)} / ${fmt(total)}`;
      const idx = sceneAt(sb, tm, sec).index;
      buttons.forEach((b, i) => b.classList.toggle('on', i === idx));
    }
    requestAnimationFrame(loop);
  })(performance.now());
}

if (!headless) {
  if (embedded) startPreview(embedded.storyboard, embedded.timings, embedded.audio);
  else if (linked) {
    const [sb, tm] = linked;
    if (!sb) $('msg').textContent = `Storyboard tidak ditemukan: ${projectPath}/storyboard.json`;
    else startPreview(sb, tm, tm ? `${projectPath}/output/voice.mp3` : null);
  }
}
window.__studioReady = true;
