// Phone-friendly front end: paste a storyboard, pick audio + srt, watch it with the real engine.
import { totalDuration } from './timeline.js';
import { validateStoryboard, buildFixPrompt } from './validate.js';

const $ = (id) => document.getElementById(id);
const PLAYER = globalThis.__APIXORA_PLAYER__; // full player page, embedded by scripts/build_studio.mjs
let lastFixPrompt = '';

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

let urls = [];
const audioLength = (url) => new Promise((res) => { const a = new Audio(); a.onloadedmetadata = () => res(Number.isFinite(a.duration) ? a.duration : 0); a.onerror = () => res(0); a.src = url; });

function showError(msg, fixPrompt = '') {
  $('err').textContent = msg;
  lastFixPrompt = fixPrompt || buildFixPrompt([msg]);
  $('copyFix').style.display = 'block';
  $('copyFix').textContent = 'Salin Prompt Perbaikan untuk AI';
  $('err').scrollIntoView({ block: 'center' });
}

$('copyFix').onclick = async () => {
  if (!lastFixPrompt) return;
  try {
    await navigator.clipboard.writeText(lastFixPrompt);
    $('copyFix').textContent = 'Tersalin! Tempel balik ke ChatGPT / Gemini';
  } catch {
    const ta = Object.assign(document.createElement('textarea'), { value: lastFixPrompt });
    document.body.append(ta); ta.select(); document.execCommand('copy'); ta.remove();
    $('copyFix').textContent = 'Tersalin! Tempel balik ke ChatGPT / Gemini';
  }
};

$('go').onclick = async () => {
  $('err').textContent = '';
  $('warn').textContent = '';
  $('copyFix').style.display = 'none';
  lastFixPrompt = '';
  try {
    const sb = parseStoryboard($('sb').value);
    const res = validateStoryboard(sb);
    if (res.warnings.length) $('warn').textContent = `Tips:\n${res.warnings.map((w) => `• ${w}`).join('\n')}`;
    if (!res.ok) {
      showError(`Ada ${res.errors.length} kesalahan di storyboard:\n\n${res.errors.slice(0, 12).join('\n')}`, res.fixPrompt);
      return;
    }
    const full = res.full;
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
  } catch (e) { showError(e.message); }
};
$('back').onclick = () => { $('view').srcdoc = ''; document.body.classList.remove('play'); };
$('demo').onclick = () => { $('sb').value = globalThis.__APIXORA_EXAMPLE__; $('err').textContent = ''; $('warn').textContent = ''; $('copyFix').style.display = 'none'; };
try { $('sb').value = localStorage.getItem('apixora.sb') || ''; } catch { /* private mode */ }
