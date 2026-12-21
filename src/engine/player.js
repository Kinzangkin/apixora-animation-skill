// One player for everything: headless MP4 frames, snapshot checks and the interactive Director Preview.
import { createStudioRenderer } from './renderer.js';
import { evaluateFrame, sceneAt, totalDuration } from './timeline.js';
import { drawTikTokCaption } from '../assets/ui/tiktok_captions.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const embedded = globalThis.__APIXORA_PROJECT__ || null; // set by scripts/build_preview.mjs
const headless = params.get('headless') === '1';
const W = Number(params.get('w') || 720), H = Number(params.get('h') || 1280);

for (const id of ['gl', 'ui']) { $(id).width = W; $(id).height = H; }
if (headless) Object.assign($('stage').style, { width: `${W}px`, height: `${H}px` });
else document.body.classList.add('preview');

const uiCtx = $('ui').getContext('2d');
let renderer, storyboard = null, timings = null;
try { renderer = createStudioRenderer($('gl')); } catch (e) { $('msg').textContent = `Preview tidak bisa jalan di browser ini: ${e.message}`; throw e; }

window.__loadProject = (sb, tm) => { storyboard = sb; timings = tm; return true; };
window.__renderAtTime = (sec) => {
  if (!storyboard) return;
  renderer.renderFrame(evaluateFrame(storyboard, timings, sec));
  if (storyboard.captions === false) uiCtx.clearRect(0, 0, W, H);
  else drawTikTokCaption(uiCtx, W, H, timings?.words || [], sec, storyboard.captionStyle || {});
};

function startPreview(sb, tm, audioUrl) {
  window.__loadProject(sb, tm);
  const total = totalDuration(sb, tm);
  const audio = audioUrl ? new Audio(audioUrl) : null;
  let sec = 0, playing = false, last = 0, recorder = null, dirty = true;
  $('scrub').max = total;
  const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

  const setPlaying = (on) => {
    playing = on; last = performance.now();
    $('play').textContent = on ? 'Jeda' : 'Putar';
    if (audio) on ? audio.play().catch(() => { $('msg').textContent = 'Audio belum bisa diputar. Tekan Putar sekali lagi.'; }) : audio.pause();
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
    const src = audio?.captureStream?.() || audio?.mozCaptureStream?.();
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
  else if (params.get('project')) {
    const p = `/${params.get('project').replace(/^\/+/, '')}`;
    const json = (u) => fetch(u).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    Promise.all([json(`${p}/storyboard.json`), json(`${p}/output/timings.json`)]).then(([sb, tm]) => {
      if (!sb) { $('msg').textContent = `Storyboard tidak ditemukan: ${p}/storyboard.json`; return; }
      startPreview(sb, tm, tm ? `${p}/output/voice.mp3` : null);
    });
  }
}
window.__studioReady = true;
