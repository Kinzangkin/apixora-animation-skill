// Phone-friendly front end: paste a storyboard, pick audio + srt, watch it with the real engine.
import { expandStoryboard, evaluateFrame, totalDuration } from './timeline.js';
import { ENVIRONMENTS, CHARACTERS } from './renderer.js';
import { getLighting } from '../assets/lighting/presets.js';
import { poseAt } from './acting.js';
import { ELDER_POSES } from '../assets/characters/elder_keeper.js';

const $ = (id) => document.getElementById(id);
const PLAYER = globalThis.__APIXORA_PLAYER__; // full player page, embedded by scripts/build_studio.mjs

/** Accept chat output as is: code fences, text around the JSON, curly quotes, trailing commas. */
export function parseStoryboard(text) {
  const a = text.indexOf('{'), b = text.lastIndexOf('}');
  if (a < 0 || b < a) throw new Error('Tidak ada JSON di teks ini. Tempel balasan AI yang dimulai dengan { dan diakhiri dengan }.');
  const body = text.slice(a, b + 1);
  for (const s of [body, body.replace(/,(\s*[}\]])/g, '$1'), body.replace(/[“”]/g, '"').replace(/,(\s*[}\]])/g, '$1')]) {
    try { return JSON.parse(s); } catch { /* try the next repair */ }
  }
  throw new Error('JSON-nya rusak atau terpotong. Minta AI: "kirim ulang JSON lengkap dalam satu blok".');
}

const split = (text, start, end) => {
  const tok = text.split(/\s+/).filter(Boolean), w = tok.map((x) => Math.max(1, x.replace(/[^\p{L}\p{N}]/gu, '').length)), sum = w.reduce((p, c) => p + c, 0);
  let t = start;
  return tok.map((word, i) => { const d = ((end - start) * w[i]) / sum, o = { word, start: t, end: t + d }; t += d; return o; });
};
export function parseSrt(text) {
  const sec = (h, m, s, ms) => +h * 3600 + +m * 60 + +s + +ms / 1000, words = [];
  for (const block of text.replace(/^\uFEFF/, '').replace(/\r/g, '').split(/\n\s*\n/)) {
    const m = /(\d+):(\d+):(\d+)[,.](\d+)\s*-->\s*(\d+):(\d+):(\d+)[,.](\d+)[^\n]*\n([\s\S]+)/.exec(block);
    if (m) words.push(...split(m[9].trim(), sec(...m.slice(1, 5)), sec(...m.slice(5, 9))));
  }
  if (!words.length) throw new Error('File subtitle tidak terbaca. Pastikan formatnya .srt.');
  return words;
}

/** Fail early with a message the user can paste back to the AI. */
function check(sb) {
  if (!Array.isArray(sb.scenes) || !sb.scenes.length) throw new Error('Storyboard tidak punya "scenes".');
  const full = expandStoryboard(sb), problems = [];
  full.scenes.forEach((s, i) => {
    const say = (m) => problems.push(`Adegan ${i + 1} (${s.id}): ${m}`);
    if (typeof s.start !== 'number') say('"start" harus angka detik');
    if (i && s.start <= full.scenes[i - 1].start) say('"start" harus lebih besar dari adegan sebelumnya');
    try {
      if (s.environment && !ENVIRONMENTS[s.environment]) say(`environment "${s.environment}" tidak ada`);
      const ch = s.character || full.character;
      if (ch && !CHARACTERS[ch]) say(`character "${ch}" tidak ada`);
      getLighting(s.lighting || full.lighting || 'golden_hour', 0);
      if (s.acting && ch === 'elder_keeper') s.acting.forEach((k) => poseAt(ELDER_POSES, [k], k.t));
      evaluateFrame(full, null, (s.start || 0) + 0.01);
    } catch (e) { say(e.message); }
  });
  if (problems.length) throw new Error(`Ada yang perlu diperbaiki. Salin pesan ini ke AI kamu:\n\n${problems.slice(0, 12).join('\n')}`);
  return full;
}

let urls = [];
const audioLength = (url) => new Promise((res) => { const a = new Audio(); a.onloadedmetadata = () => res(Number.isFinite(a.duration) ? a.duration : 0); a.onerror = () => res(0); a.src = url; });

$('go').onclick = async () => {
  $('err').textContent = '';
  try {
    const sb = parseStoryboard($('sb').value), full = check(sb);
    urls.forEach(URL.revokeObjectURL); urls = [];
    const file = $('au').files[0], srt = $('srt').files[0];
    let audio = null, len = 0;
    if (file) { audio = URL.createObjectURL(file); urls.push(audio); len = await audioLength(audio); if (!len) throw new Error('File suara tidak bisa dibuka. Coba format MP3.'); }
    const total = Math.max(totalDuration(full, null), len);
    const words = srt ? parseSrt(await srt.text()) : full.scenes.flatMap((s) => (s.text ? split(s.text, s.start + 0.1, (s.end ?? total) - 0.2) : []));
    const scenes = full.scenes.map((s) => ({ id: s.id, start: s.start, end: s.end ?? total }));
    scenes[scenes.length - 1].end = Math.max(scenes[scenes.length - 1].end, total);
    const data = JSON.stringify({ storyboard: sb, timings: { totalDuration: total, words, scenes }, audio }).replace(/</g, '\\u003c');
    $('view').srcdoc = PLAYER.replace('__PROJECT_DATA__', () => data);
    document.body.classList.add('play');
    try { localStorage.setItem('apixora.sb', $('sb').value); } catch { /* private mode */ }
  } catch (e) { $('err').textContent = e.message; $('err').scrollIntoView({ block: 'center' }); }
};
$('back').onclick = () => { $('view').srcdoc = ''; document.body.classList.remove('play'); };
$('demo').onclick = () => { $('sb').value = globalThis.__APIXORA_EXAMPLE__; $('err').textContent = ''; };
try { $('sb').value = localStorage.getItem('apixora.sb') || ''; } catch { /* private mode */ }
