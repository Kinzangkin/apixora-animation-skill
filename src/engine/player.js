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
// Preview quality: [name, size, edge samples, corner shadows + surface texture]. Playback steps down by itself when the device cannot keep up.
const MUTU = [['Penuh', 1, 4, true], ['Halus', 2 / 3, 4, true], ['Sedang', 0.5, 2, true], ['Ringan', 0.4, 2, false], ['Hemat', 0.3, 0, false]];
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
    holdCtx.drawImage($('gl'), 0, 0, W, H);
  }
  renderer.renderFrame(frame);
  uiCtx.clearRect(0, 0, W, H);
  if (travel) {
    nextCtx.drawImage($('gl'), 0, 0, W, H);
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

  // Quality: 'otomatis' starts at Sedang (540p for a 1080p film) and only ever steps down
  const fps = sb.fps || 24, rinci = sb.detail !== 'ringan' && params.get('detail') !== 'ringan';
  let mutu = 2, otomatis = true, hitung = 0, mulaiHitung = 0, gambar = -1;
  const pasang = (i) => {
    mutu = i; const [nama, k, tepi, detail] = MUTU[i], genap = (v) => Math.max(2, Math.round((v * k) / 2) * 2);
    renderer.setSize(genap(W), genap(H), tepi); renderer.setDetail(detail && rinci);
    $('mutu').textContent = otomatis ? `Kualitas: Otomatis (${nama})` : `Kualitas: ${nama}`; hitung = mulaiHitung = 0; dirty = true;
  };
  $('mutu').onclick = () => { if (recorder) return; if (otomatis) { otomatis = false; pasang(0); } else if (mutu < MUTU.length - 1) pasang(mutu + 1); else { otomatis = true; pasang(2); } };
  const pantau = (now) => { // counts the film frames really drawn in 1.5 s of playback
    if (!playing || !siap || !otomatis || recorder || document.hidden) { mulaiHitung = 0; return; }
    if (!mulaiHitung) { mulaiHitung = now; hitung = 0; return; }
    hitung++; const lama = now - mulaiHitung;
    if (lama < 1500) return;
    if (hitung / (lama / 1000) < fps * 0.8 && mutu < MUTU.length - 1) pasang(mutu + 1); else mulaiHitung = 0;
  };
  // Everything slow happens before the first play: build every world, place every caption, draw every scene once.
  // Doing it at the cut itself freezes the picture for a second. Meanwhile a copy of the first frame covers the stage.
  let siap = false, mauPutar = false;
  const mulaiDi = (i) => (tm?.scenes?.[i]?.start ?? sb.scenes[i].start ?? 0) + 0.05;
  const ukur = (t) => { const gl = $('gl').getContext('webgl2'), px = new Uint8Array(4), selesai = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); window.__renderAtTime(t); selesai(); const a = performance.now(); window.__renderAtTime(t + 0.04); selesai(); return performance.now() - a; };
  const siapkan = async () => {
    window.__renderAtTime(0);
    const sampul = Object.assign(document.createElement('canvas'), { width: W, height: H }), c = sampul.getContext('2d'); c.drawImage($('gl'), 0, 0, W, H); c.drawImage($('ui'), 0, 0); $('stage').append(sampul);
    const n = sb.scenes.length, dunia = new Map(); sb.scenes.forEach((s, i) => { const e = s.environment ?? sb.environment; if (!dunia.has(e)) dunia.set(e, i); });
    const jeda = (k) => { $('play').textContent = `Menyiapkan ${Math.round(k * 100)}%`; return new Promise((r) => setTimeout(r, 0)); };
    let k = 0, berat = [0, 0];
    for (const i of dunia.values()) { await jeda(0.5 * k++ / dunia.size); const ms = ukur(mulaiDi(i)); if (ms > berat[0]) berat = [ms, mulaiDi(i)]; }
    const batas = 800 / fps; // room for the heavier moments inside a scene
    if (otomatis && berat[0] < batas / 4) pasang(1);
    while (otomatis && berat[0] > batas && mutu < MUTU.length - 1) { pasang(mutu + 1); await jeda(0.5); berat[0] = ukur(berat[1]); }
    const t0 = performance.now();
    for (let i = 0; i < n; i++) { await jeda(0.5 + 0.5 * i / n); if (performance.now() - t0 < 6000) window.__renderAtTime(mulaiDi(i)); else if (tm?.words?.length) placeCaption(sb, tm, i); }
    window.__renderAtTime(sec); sampul.remove(); siap = true; dirty = true; $('play').textContent = 'Putar';
    if (mauPutar) setPlaying(true);
  };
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
  $('play').onclick = () => { if (!siap) { mauPutar = true; return; } if (sec >= total - 0.05) seek(0); setPlaying(!playing); };
  $('scrub').oninput = (e) => seek(Number(e.target.value));

  // Records the browser canvas in real time. For final quality use scripts/build_short.sh.
  $('rec').onclick = () => {
    if (!siap) return;
    if (recorder) { recorder.stop(); return; }
    if (!window.MediaRecorder) { $('msg').textContent = 'Browser ini tidak mendukung rekam video.'; return; }
    const mix = Object.assign(document.createElement('canvas'), { width: W, height: H });
    const ctx = mix.getContext('2d');
    const stream = mix.captureStream(30);
    const src = audio?.captureStream();
    const chunks = [];
    const mutuLama = mutu; pasang(0); // a recording is always full size
    seek(0); setPlaying(true);
    setTimeout(() => {
      src?.getAudioTracks().forEach((tr) => stream.addTrack(tr));
      const type = ['video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find((x) => MediaRecorder.isTypeSupported(x));
      recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 10e6 });
      recorder.copy = () => { ctx.drawImage($('gl'), 0, 0, W, H); ctx.drawImage($('ui'), 0, 0); };
      recorder.ondataavailable = (e) => chunks.push(e.data);
      recorder.onstop = () => {
        recorder = null; pasang(mutuLama); setPlaying(false); $('rec').textContent = 'Rekam video'; $('rec').classList.remove('on');
        const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob(chunks, { type })), download: `preview.${type.includes('mp4') ? 'mp4' : 'webm'}` });
        a.click();
      };
      recorder.start();
      $('rec').textContent = 'Berhenti merekam'; $('rec').classList.add('on');
    }, 250);
  };

  pasang(mutu);
  setTimeout(siapkan, 30);
  (function loop(now) {
    if (playing) {
      sec = audio && !audio.paused ? audio.currentTime : sec + Math.max(0, (now - last) / 1000 || 0);
      last = now;
      if (sec >= total - 0.03) { sec = total - 0.03; setPlaying(false); recorder?.stop(); }
      if (Math.floor(sec * fps) !== gambar) dirty = true; // the film has 24 frames per second; drawing more often only heats the phone
    }
    if (dirty && siap) {
      dirty = false; gambar = Math.floor(sec * fps); pantau(performance.now());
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
