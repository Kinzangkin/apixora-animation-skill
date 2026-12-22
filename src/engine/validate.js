// Shared storyboard validator for both CLI (npm run validate) and Phone Studio (docs/index.html).
// Fails early with actionable Indonesian errors and a ready-to-paste AI fix prompt.
import { expandStoryboard, evaluateFrame, resolveCastCharacter, sceneSpans } from './timeline.js';
import { ENVIRONMENTS, CHARACTERS, CHARACTER_POSES, ENV_SCENE_PROPS, GLOBAL_SCENE_PROPS } from './renderer.js';
import { FORMATS, formatOf } from './format.js';
import { getLighting } from '../assets/lighting/presets.js';

const VALID_TRANSITIONS = new Set(['dissolve', 'black', 'white', 'turun', 'naik', 'kamera']);
const VALID_FACING = new Set(['front', 'side', 'back']);

const COMMON_MOODS = ['idle', 'talking', 'happy', 'surprised'];
const MAX_EXTRAS = 3;
const SCENE_FIELDS = ['id', 'name', 'desc', 'shot', 'start', 'end', 'duration', 'text', 'voice', 'voiceRate', 'voicePitch', 'speaker', 'environment', 'lighting', 'camera', 'character', 'showCharacter',
  'characterProps', 'heroPosition', 'mood', 'idleMood', 'lipSync', 'acting', 'strikeBeats', 'extras', 'sceneProps', 'transitionIn', 'fadeOut', 'focusTarget', 'focusDist', 'aperture', 'bloom', 'trafficSpeed', 'caption', 'kedalaman'];
const EXTRA_FIELDS = ['character', 'position', 'mood', 'idleMood', 'acting', 'facing', 'props'];

function distance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}
/** "Mungkin maksudnya ...?" plus the valid names, so an AI can fix it in one go. */
function suggest(name, valid) {
  const s = String(name).toLowerCase();
  const best = valid.map((v) => [distance(s, v.toLowerCase()), v]).sort((a, b) => a[0] - b[0])[0];
  const hint = best && best[0] <= Math.max(2, Math.floor(s.length * 0.4)) ? `Mungkin maksudnya "${best[1]}"? ` : '';
  return `${hint}Pilihan: ${valid.join(', ') || '(tidak ada)'}.`;
}

export function buildFixPrompt(errors) {
  return [
    'Perbaiki JSON storyboard sebelumnya. Daftar error yang ditemukan validator Apixora:',
    ...errors.map((e) => `- ${e}`),
    '',
    'Kirim ulang SATU blok JSON lengkap dan valid sesuai PROMPT_AI.md (tanpa komentar).',
  ].join('\n');
}

/** timings = output/timings.json when it exists: acting is then checked against the real voice, not an estimate. */
export function validateStoryboard(sb, timings = null) {
  const errors = [];
  const warnings = [];
  if (!sb || typeof sb !== 'object' || Array.isArray(sb)) {
    errors.push('Storyboard harus berupa objek JSON `{ ... }`.');
    return { ok: false, full: null, errors, warnings, fixPrompt: buildFixPrompt(errors) };
  }
  if (!Array.isArray(sb.scenes) || !sb.scenes.length) {
    errors.push('Storyboard tidak punya array "scenes" yang berisi minimal 1 adegan.');
    return { ok: false, full: null, errors, warnings, fixPrompt: buildFixPrompt(errors) };
  }

  let full;
  try {
    full = expandStoryboard(sb);
  } catch (e) {
    errors.push(e.message);
    return { ok: false, full: null, errors, warnings, fixPrompt: buildFixPrompt(errors) };
  }

  try { formatOf(full); } catch { errors.push(`"format": "${full.format}" tidak ada. ${suggest(full.format, Object.keys(FORMATS))}`); }
  if (full.detail !== undefined && !['penuh', 'ringan'].includes(full.detail)) errors.push('"detail" hanya boleh "penuh" (bawaan) atau "ringan" (tanpa tekstur dan bayangan celah, untuk HP lambat).');
  const badCaption = (v) => v !== undefined && !['atas', 'bawah', 'auto'].includes(v) && !(typeof v === 'number' && v > 0.04 && v < 0.96);
  if (badCaption(full.captionStyle?.position)) errors.push('captionStyle.position harus "auto", "atas", "bawah", atau angka 0.05-0.95.');

  // Validate optional multi-cast map
  if (full.cast && typeof full.cast === 'object') {
    for (const [alias, spec] of Object.entries(full.cast)) {
      const charId = typeof spec === 'string' ? spec : spec?.character;
      if (!charId || !CHARACTERS[charId]) {
        errors.push(`cast["${alias}"]: character "${charId || ''}" tidak tersedia (${Object.keys(CHARACTERS).join(', ')}).`);
      }
    }
  }

  // Validate optional dialogue spans: [start, end] or [start, end, speakerAliasOrCharId]
  if (full.dialogue !== undefined) {
    if (!Array.isArray(full.dialogue)) {
      errors.push('"dialogue" harus berupa array rentang detik, contoh [[13.2, 16.0]] atau [[13.2, 16.0, "kakek"]].');
    } else {
      full.dialogue.forEach((d, idx) => {
        if (!Array.isArray(d) || d.length < 2 || typeof d[0] !== 'number' || typeof d[1] !== 'number' || d[1] <= d[0]) {
          errors.push(`dialogue[${idx}]: harus [mulai, selesai] dengan selesai > mulai.`);
        } else if (d[2] !== undefined) {
          const sp = String(d[2]);
          const valid = (full.cast && sp in full.cast) || Boolean(CHARACTERS[sp]);
          if (!valid) errors.push(`dialogue[${idx}]: pembicara "${sp}" tidak ditemukan di "cast" atau CHARACTERS.`);
        }
      });
    }
  }

  // Without any "start", scene times come from the recorded voice (text per scene) or from "duration"
  const starts = full.scenes.filter((s) => s.start !== undefined).length;
  const auto = starts === 0;
  if (!auto && starts < full.scenes.length) errors.push('Sebagian adegan punya "start" dan sebagian tidak. Isi "start" di semua adegan, atau hapus semuanya dan pakai "text" per adegan (suara otomatis).');
  if (auto && (full.srtFile || full.audioFile)) errors.push('Storyboard dengan "audioFile" atau "srtFile" wajib punya "start" di setiap adegan (lihat npm run -s cues).');
  const stale = Boolean(timings?.scenes?.length) && timings.source !== 'srt' && timings.scenes.length !== full.scenes.length;
  if (stale) warnings.push(`output/timings.json berisi ${timings.scenes.length} adegan, storyboard ${full.scenes.length}. Jalankan ulang scripts/generate_voice.py.`);
  const known = stale ? null : timings;
  const spans = sceneSpans(full, known);
  const exact = !auto || Boolean(known?.scenes?.length); // estimated spans only give warnings

  full.scenes.forEach((s, i) => {
    const say = (m) => errors.push(`Adegan ${i + 1} (${s.id}): ${m}`);
    const warn = (m) => warnings.push(`Adegan ${i + 1} (${s.id}): ${m}`);

    const { start, end } = spans[i];
    for (const k of Object.keys(s)) if (!SCENE_FIELDS.includes(k)) warn(`isian "${k}" tidak dikenal dan diabaikan. ${suggest(k, SCENE_FIELDS)}`);
    if (auto && !s.text?.trim?.() && !(s.duration > 0)) say('tanpa "start", adegan wajib punya "text" (untuk suara otomatis) atau "duration" > 0.');
    if (badCaption(s.caption)) say('"caption" harus "auto", "atas", "bawah", atau angka 0.05-0.95.');
    if (s.start !== undefined && (typeof s.start !== 'number' || Number.isNaN(s.start))) say('"start" harus angka detik.');
    if (i > 0 && typeof s.start === 'number' && typeof full.scenes[i - 1].start === 'number' && s.start <= full.scenes[i - 1].start) {
      say(`"start" (${s.start}) harus lebih besar dari adegan sebelumnya (${full.scenes[i - 1].start}).`);
    }
    const isLast = i === full.scenes.length - 1;
    if (!auto && isLast && (typeof s.end !== 'number' || s.end <= s.start) && !(typeof s.duration === 'number' && s.duration > 0)) {
      say('Adegan terakhir wajib memiliki "end" > "start" (atau "duration" > 0).');
    }
    if (i > 0 && sb.scenes[i].shot && sb.scenes[i].shot === sb.scenes[i - 1].shot && !sb.scenes[i].camera && !sb.scenes[i - 1].camera) {
      warn(`shot "${sb.scenes[i].shot}" dipakai 2 kali berturut-turut; pertimbangkan ganti variasi framing.`);
    }
    if (i === 0 && s.transitionIn?.type === 'black' && (s.transitionIn.dur ?? 0.5) > 0.35) {
      warn(`opening "black ${s.transitionIn.dur}" > 0.35 detik kurang ideal untuk retensi 3 detik pertama TikTok/Reels.`);
    }
    if (s.transitionIn && !VALID_TRANSITIONS.has(s.transitionIn.type)) {
      say(`transitionIn "${s.transitionIn.type}" tidak dikenal (gunakan dissolve, kamera, turun, naik, black, atau white).`);
    }

    try {
      const env = s.environment || full.environment || 'city_street';
      if (!ENVIRONMENTS[env]) say(`environment "${env}" tidak ada (${Object.keys(ENVIRONMENTS).join(', ')}).`);

      if (ENV_SCENE_PROPS[env]) {
        const valid = [...ENV_SCENE_PROPS[env], ...GLOBAL_SCENE_PROPS];
        for (const k of Object.keys(s.sceneProps || {})) if (!valid.includes(k)) say(`sceneProps "${k}" tidak ada di ${env}. ${suggest(k, valid)}`);
      }

      getLighting(s.lighting || full.lighting || 'golden_hour', 0);

      const checkCharacter = (who, { character, mood, idleMood, acting, facing }) => {
        const id = resolveCastCharacter(full, character).character;
        if (!CHARACTERS[id]) { say(`${who}character "${id ?? ''}" tidak ada. ${suggest(id ?? '', [...Object.keys(full.cast || {}), ...Object.keys(CHARACTERS)])}`); return; }
        const poses = Object.keys(CHARACTER_POSES[id] || {}).filter((p) => p !== 'base');
        const moods = [...new Set([...COMMON_MOODS, ...poses])];
        for (const m of [mood, idleMood]) if (m !== undefined && !moods.includes(m)) say(`${who}mood "${m}" tidak ada untuk ${id}. ${suggest(m, moods)}`);
        if (facing !== undefined && !VALID_FACING.has(facing)) say(`${who}facing "${facing}" tidak valid (gunakan front, side, atau back).`);
        if (acting === undefined) return;
        if (!Array.isArray(acting)) { say(`${who}"acting" harus berupa teks, contoh "+0.2 talking; +1.4 happy .6".`); return; }
        acting.forEach((k, idx) => {
          if (!poses.includes(k.pose)) say(`${who}pose "${k.pose}" tidak ada untuk ${id}. ${suggest(k.pose, poses)}`);
          const at = k.rel ? start + k.t : k.t, label = `${k.rel ? '+' : ''}${k.t}`;
          const range = exact ? say : warn, note = exact ? '' : ' (perkiraan, suara belum dibuat)';
          if (!(idx === 0 && k.t === 0) && at < start - 0.25) range(`${who}detik acting ${label} lebih awal dari start adegan (${+start.toFixed(2)})${note}.`);
          if (at > end + 0.15) range(`${who}detik acting ${label} melewati akhir adegan (${k.rel ? `lamanya ${+(end - start).toFixed(2)} detik` : +end.toFixed(2)})${note}.`);
          if (auto && !k.rel && start > 0) warn(`${who}acting "${label} ${k.pose}" memakai detik absolut; di mode suara otomatis pakai detik relatif, contoh "+0.4 ${k.pose}".`);
        });
      };
      if (s.showCharacter !== false || s.character) {
        checkCharacter('', { character: s.character || full.character || 'hero_streetwear', mood: s.mood, idleMood: s.idleMood, acting: s.acting, facing: s.characterProps?.facing ?? full.characterProps?.facing });
      }

      if (s.extras !== undefined) {
        if (!Array.isArray(s.extras)) { say('"extras" harus berupa array tokoh.'); return; }
        if (s.extras.length > MAX_EXTRAS) say(`"extras" maksimal ${MAX_EXTRAS} tokoh.`);
        let bad = false;
        s.extras.forEach((e, n) => {
          const who = `extras[${n}]: `;
          if (e?.character === 'farmer_darmo') say(who + 'farmer_darmo memakai kanvas lebar dan hanya bisa jadi tokoh utama. Pakai "petani_muda" atau "bapak_peci".');
          if (!e || typeof e !== 'object') { bad = true; say(`${who}harus berupa objek.`); return; }
          for (const k of Object.keys(e)) if (!EXTRA_FIELDS.includes(k)) say(`${who}isian "${k}" tidak dikenal. ${suggest(k, EXTRA_FIELDS)}`);
          const xz = (v) => Array.isArray(v) && v.length === 2 && v.every((x) => typeof x === 'number');
          if (!xz(e.position) && !(xz(e.position?.from) && xz(e.position?.to))) { bad = true; say(`${who}"position" harus [x, z] (atau { "from": [x,z], "to": [x,z] }), contoh [0.6, 2.6].`); }
          checkCharacter(who, e);
        });
        if (bad) return;
      }

      if (s.speaker !== undefined && s.speaker !== 'narator') {
        const same = (id) => id && (id === s.speaker || resolveCastCharacter(full, id).character === s.speaker);
        const here = [s.showCharacter === false ? null : s.character || full.character || 'hero_streetwear', ...(Array.isArray(s.extras) ? s.extras.map((e) => e.character) : [])].filter(Boolean);
        if (!here.some(same)) say(`speaker "${s.speaker}" tidak tampil di adegan ini. ${suggest(s.speaker, [...here, 'narator'])}`);
      }

      if (typeof start === 'number') evaluateFrame(full, known, start + 0.01);
    } catch (e) {
      say(e.message);
    }
  });

  // Callers without voice timings (phone studio) still get usable scene times
  if (auto) full = { ...full, scenes: full.scenes.map((s, i) => ({ ...s, ...spans[i] })) };
  return {
    ok: errors.length === 0,
    full: errors.length === 0 ? full : null,
    errors,
    warnings,
    fixPrompt: errors.length ? buildFixPrompt(errors) : '',
  };
}
