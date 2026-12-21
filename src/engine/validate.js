// Shared storyboard validator for both CLI (npm run validate) and Phone Studio (docs/index.html).
// Fails early with actionable Indonesian errors and a ready-to-paste AI fix prompt.
import { expandStoryboard, evaluateFrame, resolveCastCharacter } from './timeline.js';
import { ENVIRONMENTS, CHARACTERS, CHARACTER_POSES } from './renderer.js';
import { getLighting } from '../assets/lighting/presets.js';
import { poseAt } from './acting.js';

const VALID_TRANSITIONS = new Set(['dissolve', 'black', 'white']);
const VALID_FACING = new Set(['front', 'side', 'back']);

export function buildFixPrompt(errors) {
  return [
    'Perbaiki JSON storyboard sebelumnya. Daftar error yang ditemukan validator Apixora:',
    ...errors.map((e) => `- ${e}`),
    '',
    'Kirim ulang SATU blok JSON lengkap dan valid sesuai PROMPT_AI.md (tanpa komentar).',
  ].join('\n');
}

export function validateStoryboard(sb) {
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

  full.scenes.forEach((s, i) => {
    const say = (m) => errors.push(`Adegan ${i + 1} (${s.id}): ${m}`);
    const warn = (m) => warnings.push(`Adegan ${i + 1} (${s.id}): ${m}`);

    if (typeof s.start !== 'number' || Number.isNaN(s.start)) say('"start" harus angka detik.');
    if (i > 0 && typeof s.start === 'number' && typeof full.scenes[i - 1].start === 'number' && s.start <= full.scenes[i - 1].start) {
      say(`"start" (${s.start}) harus lebih besar dari adegan sebelumnya (${full.scenes[i - 1].start}).`);
    }
    const isLast = i === full.scenes.length - 1;
    if (isLast && (typeof s.end !== 'number' || s.end <= s.start) && !(typeof s.duration === 'number' && s.duration > 0)) {
      say('Adegan terakhir wajib memiliki "end" > "start" (atau "duration" > 0).');
    }
    if (i > 0 && sb.scenes[i].shot && sb.scenes[i].shot === sb.scenes[i - 1].shot) {
      warn(`shot "${sb.scenes[i].shot}" dipakai 2 kali berturut-turut; pertimbangkan ganti variasi framing.`);
    }
    if (i === 0 && s.transitionIn?.type === 'black' && (s.transitionIn.dur ?? 0.5) > 0.35) {
      warn(`opening "black ${s.transitionIn.dur}" > 0.35 detik kurang ideal untuk retensi 3 detik pertama TikTok/Reels.`);
    }
    if (s.transitionIn && !VALID_TRANSITIONS.has(s.transitionIn.type)) {
      say(`transitionIn "${s.transitionIn.type}" tidak dikenal (gunakan dissolve, black, atau white).`);
    }

    try {
      const env = s.environment || full.environment || 'city_street';
      if (!ENVIRONMENTS[env]) say(`environment "${env}" tidak ada (${Object.keys(ENVIRONMENTS).join(', ')}).`);

      const resolved = resolveCastCharacter(full, s.character || full.character || 'hero_streetwear');
      if (!CHARACTERS[resolved.character]) {
        say(`character "${resolved.character}" tidak ada (${Object.keys(CHARACTERS).join(', ')}).`);
      }

      getLighting(s.lighting || full.lighting || 'golden_hour', 0);

      const facing = s.characterProps?.facing ?? full.characterProps?.facing;
      if (facing && typeof facing === 'string' && !VALID_FACING.has(facing)) {
        say(`characterProps.facing "${facing}" tidak valid (gunakan front, side, atau back).`);
      }

      if (s.acting) {
        const poses = CHARACTER_POSES[resolved.character];
        const sEnd = s.end ?? (typeof s.duration === 'number' ? s.start + s.duration : undefined);
        s.acting.forEach((k, idx) => {
          if (poses) poseAt(poses, [k], k.t);
          if (typeof s.start === 'number' && !(idx === 0 && k.t === 0) && k.t < s.start - 0.25) {
            say(`detik acting ${k.t} lebih awal dari start adegan (${s.start}).`);
          }
          if (typeof sEnd === 'number' && k.t > sEnd + 0.15) {
            say(`detik acting ${k.t} melewati akhir adegan (${sEnd}).`);
          }
        });
      }

      evaluateFrame(full, null, (s.start || 0) + 0.01);
    } catch (e) {
      say(e.message);
    }
  });

  return {
    ok: errors.length === 0,
    full: errors.length === 0 ? full : null,
    errors,
    warnings,
    fixPrompt: errors.length ? buildFixPrompt(errors) : '',
  };
}
