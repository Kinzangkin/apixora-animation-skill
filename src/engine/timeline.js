// Single source of truth: storyboard + timings + time -> render options.
// The browser preview, the snapshot checker and the MP4 renderer ALL call evaluateFrame(),
// so what the user approves in the preview is exactly what gets rendered.

import { easeInOutCubic } from './camera.js';
import { SHOTS } from '../assets/shots.js';

const num = (s) => { const v = Number(s); if (s === '' || Number.isNaN(v)) throw new Error(`Not a number: "${s}"`); return v; };

/** "22.9 talk_open .5 look=-.3 rh=150,-300; 24 soft_smile" -> acting keys. A leading + ("+0.4 wave") = seconds after the scene start. */
export function parseActing(a) {
  if (typeof a !== 'string') return a;
  return a.split(';').map((k) => k.trim()).filter(Boolean).map((k) => {
    const [t, pose, ...rest] = k.split(/\s+/), key = { t: num(t), ...(t.startsWith('+') && { rel: true }), pose };
    for (const r of rest) {
      const [ch, v] = r.split('=');
      if (v === undefined) key.dur = num(ch); else key[ch] = v.includes(',') ? v.split(',').map(num) : num(v);
    }
    return key;
  });
}

/** "0>1.2 @.4-.6 linear" -> { from, to, start, end, ease }; anything else is returned unchanged */
function parseRamp(v) {
  const m = typeof v === 'string' && /^(-?[\d.]+)>(-?[\d.]+)(?:\s*@([\d.]+)-([\d.]+))?(\s+linear)?$/.exec(v.trim());
  return m ? { from: num(m[1]), to: num(m[2]), ...(m[3] && { start: num(m[3]), end: num(m[4]) }), ...(m[5] && { ease: 'linear' }) } : v;
}
const ramps = (o) => o && Object.fromEntries(Object.entries(o).map(([k, v]) => [k, parseRamp(v)]));

/** Turn the short storyboard form (shot names, one-line acting) into full scenes. Full scenes pass through untouched. */
export function expandStoryboard(sb) {
  const scenes = sb.scenes.map((s, i) => {
    const { shot, ...own } = s;
    if (shot && !SHOTS[shot]) throw new Error(`Adegan ${i + 1}: shot "${shot}" tidak ada. Pakai hanya nama dari daftar shot (npm run catalog atau docs/PROMPT_AI.md).`);
    const { desc, ...base } = shot ? SHOTS[shot] : {};
    const out = { id: shot || `scene_${i}`, ...base, ...own };
    for (const k of ['sceneProps', 'characterProps']) if (base[k] || own[k]) out[k] = { ...base[k], ...ramps(own[k]) };
    if (out.kedalaman !== undefined) out.kedalaman = parseRamp(out.kedalaman);
    if (out.acting) out.acting = parseActing(out.acting);
    if (Array.isArray(out.extras)) out.extras = out.extras.map((e) => (e && typeof e === 'object' ? { ...e, ...(e.acting && { acting: parseActing(e.acting) }), ...(e.props && { props: ramps(e.props) }) } : e));
    if (typeof out.transitionIn === 'string') { const [type, dur] = out.transitionIn.split(/\s+/); out.transitionIn = { type, dur: dur ? num(dur) : 0.5 }; }
    if (out.end === undefined && sb.scenes[i + 1]?.start !== undefined) out.end = sb.scenes[i + 1].start;
    return out;
  });
  return { ...sb, scenes };
}

/**
 * Any number (or array of numbers) in a scene may be written as { "from": a, "to": b }.
 * Optional: "ease": "linear" or "in" (falling, speeding up), "start"/"end" = part of the scene (0..1) where the change happens.
 * Several moves in one scene (fall, bounce, rest): { "kunci": [[0, a], [0.3, b, "in"], [0.45, c, "out"], ...] } = [part of the scene, value, ease towards it].
 */
function resolveKeys(K, progress) {
  if (progress <= K[0][0]) return K[0][1];
  const i = K.findIndex((k) => k[0] > progress);
  if (i < 0) return K[K.length - 1][1];
  const [a, from] = K[i - 1], [b, to, ease] = K[i], r = (progress - a) / (b - a);
  const p = ease === 'linear' ? r : ease === 'in' ? r * r : ease === 'out' ? 1 - (1 - r) ** 2 : easeInOutCubic(r);
  return Array.isArray(from) ? from.map((x, j) => x + (to[j] - x) * p) : from + (to - from) * p;
}
export function resolveValue(v, progress) {
  if (Array.isArray(v) || v === null || typeof v !== 'object') return v;
  if (Array.isArray(v.kunci)) return resolveKeys(v.kunci, progress);
  if ('from' in v && 'to' in v) {
    const a = v.start ?? 0, b = v.end ?? 1;
    const raw = Math.max(0, Math.min(1, (progress - a) / Math.max(1e-4, b - a)));
    const p = v.ease === 'linear' ? raw : v.ease === 'in' ? raw * raw : easeInOutCubic(raw);
    const up = v.arc ? v.arc * 4 * p * (1 - p) : 0; // "arc": a jump, highest halfway; on a position only y gets it
    return Array.isArray(v.from) ? v.from.map((x, i) => x + (v.to[i] - x) * p + (i === 1 ? up : 0)) : v.from + (v.to - v.from) * p + up;
  }
  return resolveProps(v, progress);
}

export function resolveProps(obj = {}, progress = 0) {
  return Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, resolveValue(v, progress)]));
}

/** Rough length of a scene whose narration has not been recorded yet (2.3 words per second). */
export const estimateDuration = (s) => s.duration || (s.text ? s.text.trim().split(/\s+/).length / 2.3 + 0.35 : 4);

/**
 * Real { start, end } of every scene. The ONE place that decides scene times.
 * Voice timings win over the storyboard (the audio is the truth), except with an SRT, where the storyboard's own `start` is the truth.
 */
export function sceneSpans(storyboard, timings) {
  const srt = timings?.source === 'srt', scenes = storyboard.scenes;
  let cursor = 0;
  return scenes.map((s, i) => {
    const tm = (srt && s.start !== undefined ? null : timings?.scenes?.[i]) || {};
    const start = tm.start ?? s.start ?? cursor;
    let end = tm.end ?? s.end ?? scenes[i + 1]?.start ?? start + estimateDuration(s);
    if (srt && i === scenes.length - 1) end = Math.max(end, timings.totalDuration || 0);
    cursor = end;
    return { start, end };
  });
}

export function totalDuration(storyboard, timings) {
  return timings?.totalDuration || Math.max(0, ...sceneSpans(storyboard, timings).map((s) => s.end));
}

export function sceneAt(storyboard, timings, sec) {
  const spans = sceneSpans(storyboard, timings);
  let i = spans.findIndex((s) => sec >= s.start && sec < s.end);
  if (i < 0) i = sec < spans[0].start ? 0 : spans.length - 1;
  const { start, end } = spans[i];
  return { index: i, scene: storyboard.scenes[i], start, end, progress: Math.max(0, Math.min(1, (sec - start) / Math.max(0.01, end - start))) };
}

/** Resolve optional storyboard.cast aliases: { "kakek": "elder_keeper" } or { "kakek_muda": { "character": "elder_keeper", "age": 0.15 } }. */
export function resolveCastCharacter(storyboard, id) {
  const entry = storyboard?.cast && id ? storyboard.cast[id] : null;
  if (!entry) return { alias: id, character: id, props: {} };
  if (typeof entry === 'string') return { alias: id, character: entry, props: {} };
  const { character, ...props } = entry;
  return { alias: id, character: character || id, props };
}

/** Whose mouth moves now? who = { alias, character, main }. */
function isSpeaking(storyboard, timings, scene, sec, who) {
  const inWord = () => (timings?.words || []).some((w) => sec >= w.start - 0.03 && sec <= w.end + 0.05);
  const isWho = (id) => id === who.alias || id === who.character;
  // scene.speaker: only this character lip-syncs to the narration words ("narator" = nobody)
  if (scene.speaker) return isWho(scene.speaker) && inWord();
  // LESSON #013: with a narrator, the mouth only moves inside the character's own quotes.
  // Supports [start, end] (main character) or [start, end, speakerAliasOrCharId] (multi-cast).
  if (storyboard.dialogue) return storyboard.dialogue.some(([a, b, speaker]) => sec >= a && sec <= b && (speaker ? isWho(speaker) : who.main));
  return who.main && (scene.mood === 'talking' || Boolean(scene.lipSync)) && inWord();
}
const talkWave = (sec, k = 0) => 0.25 + 0.75 * Math.abs(Math.sin(sec * 14.0 + k) * Math.cos(sec * 5.3 + k));
const moodOf = (s, speaking) => (speaking ? s.mood || 'talking' : s.idleMood || (s.mood === 'talking' ? 'idle' : s.mood) || 'idle');
/** Relative acting keys become absolute once the real scene start is known. */
const absoluteActing = (keys, start) => (Array.isArray(keys) ? keys.map(({ rel, ...k }) => (rel ? { ...k, t: k.t + start } : k)) : keys);

/** forceIndex renders another shot at this time (used by dissolves to keep the outgoing shot moving). */
export function evaluateFrame(storyboard, timings, sec, forceIndex = null) {
  let { scene: sc, progress, start, end } = sceneAt(storyboard, timings, sec);
  if (forceIndex !== null) {
    sc = storyboard.scenes[forceIndex];
    ({ start, end } = sceneSpans(storyboard, timings)[forceIndex]);
    progress = Math.max(0, Math.min(1, (sec - start) / Math.max(0.01, end - start)));
  }
  const heroPosition = resolveValue(sc.heroPosition, progress) || [-0.25, 0.056, 2.75];
  const sceneProps = resolveProps(sc.sceneProps, progress);
  const rawChar = sc.character || storyboard.character || 'hero_streetwear';
  const castSpec = resolveCastCharacter(storyboard, rawChar);
  const speaking = isSpeaking(storyboard, timings, sc, sec, { alias: castSpec.alias, character: castSpec.character, main: true });
  const strike = (sc.strikeBeats || []).reduce((m, b) => {
    const dt = sec - b;
    return dt >= 0 && dt < 0.34 ? Math.max(m, Math.sin((dt / 0.34) * Math.PI)) : m;
  }, 0);

  // Other characters sharing the frame, each with their own acting and voice
  const extras = (sc.extras || []).map((e, i) => {
    const who = resolveCastCharacter(storyboard, e.character), position = resolveValue(e.position, progress);
    const talks = isSpeaking(storyboard, timings, sc, sec, { alias: who.alias, character: who.character, main: false });
    return {
      character: who.character, position, mood: moodOf(e, talks), talk: talks ? talkWave(sec, i + 1) : 0,
      props: { ...resolveProps(who.props, progress), ...(e.facing && { facing: e.facing }), travel: position[0], ...resolveProps(e.props, progress), ...(e.acting && { acting: absoluteActing(e.acting, start) }) },
    };
  });

  return {
    time: sec,
    sceneProgress: progress,
    sceneTime: sec - start,
    focusTarget: sc.focusTarget,
    depth: sc.kedalaman === undefined ? null : resolveValue(sc.kedalaman, progress),
    bloom: sc.bloom ?? storyboard.bloom,
    environment: sc.environment || storyboard.environment || 'city_street',
    character: castSpec.character,
    showCharacter: sc.showCharacter ?? true,
    lighting: sc.lighting || storyboard.lighting || 'golden_hour',
    camera: sc.camera || 'cinematic_dolly',
    mood: moodOf(sc, speaking),
    talkAmplitude: speaking ? talkWave(sec) : 0,
    extras,
    sceneProps: { strike, ...sceneProps },
    characterProps: { strike, travel: sceneProps.climb !== undefined ? sceneProps.climb * 0.36 : heroPosition[0], acting: absoluteActing(sc.acting, start), ...resolveProps(castSpec.props, progress), ...resolveProps(storyboard.characterProps, progress), ...resolveProps(sc.characterProps, progress) },
    heroPosition,
    trafficSpeed: sc.trafficSpeed ?? 1,
    aperture: sc.aperture ?? storyboard.aperture,
    focusDist: sc.focusDist,
    saturation: storyboard.saturation,
    contrast: storyboard.contrast,
  };
}

/** { type: 'dissolve' | 'kamera' | 'turun' | 'naik' | 'black' | 'white', k: 0..1 remaining, from: previous index } or null */
export function transitionAt(storyboard, timings, sec) {
  const { index, scene, start, end } = sceneAt(storyboard, timings, sec);
  const tr = scene.transitionIn, dur = tr?.dur ?? 0.5;
  if (tr && sec < start + dur) return { type: tr.type, k: 1 - (sec - start) / dur, from: index - 1 };
  const out = scene.fadeOut;
  if (out && sec > end - out) return { type: 'black', k: (sec - (end - out)) / out, from: index };
  return null;
}
