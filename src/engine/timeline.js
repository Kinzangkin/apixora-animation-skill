// Single source of truth: storyboard + timings + time -> render options.
// The browser preview, the snapshot checker and the MP4 renderer ALL call evaluateFrame(),
// so what the user approves in the preview is exactly what gets rendered.

import { easeInOutCubic } from './camera.js';

/**
 * Any number (or array of numbers) in a scene may be written as { "from": a, "to": b }.
 * Optional: "ease": "linear", "start"/"end" = part of the scene (0..1) where the change happens.
 */
export function resolveValue(v, progress) {
  if (Array.isArray(v) || v === null || typeof v !== 'object') return v;
  if ('from' in v && 'to' in v) {
    const a = v.start ?? 0, b = v.end ?? 1;
    const raw = Math.max(0, Math.min(1, (progress - a) / Math.max(1e-4, b - a)));
    const p = v.ease === 'linear' ? raw : easeInOutCubic(raw);
    return Array.isArray(v.from) ? v.from.map((x, i) => x + (v.to[i] - x) * p) : v.from + (v.to - v.from) * p;
  }
  return resolveProps(v, progress);
}

export function resolveProps(obj = {}, progress = 0) {
  return Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, resolveValue(v, progress)]));
}

export function totalDuration(storyboard, timings) {
  return timings?.totalDuration || storyboard.scenes.reduce((a, s, i) => Math.max(a, s.end ?? (s.start ?? i * 4) + (s.duration || 4)), 0);
}

export function sceneAt(storyboard, timings, sec) {
  const scenes = storyboard.scenes;
  let cursor = 0;
  const spans = scenes.map((s, i) => {
    const tm = timings?.scenes?.[i] || {};
    const start = tm.start ?? s.start ?? cursor;
    const end = tm.end ?? s.end ?? start + (s.duration || 4);
    cursor = end;
    return { start, end };
  });
  let i = spans.findIndex((s) => sec >= s.start && sec < s.end);
  if (i < 0) i = sec < spans[0].start ? 0 : spans.length - 1;
  const { start, end } = spans[i];
  return { index: i, scene: scenes[i], start, end, progress: Math.max(0, Math.min(1, (sec - start) / Math.max(0.01, end - start))) };
}

function isSpeaking(storyboard, timings, scene, sec) {
  // LESSON #013: with a narrator, the mouth only moves inside the character's own quotes.
  if (storyboard.dialogue) return storyboard.dialogue.some(([a, b]) => sec >= a && sec <= b);
  if (scene.mood !== 'talking' && !scene.lipSync) return false;
  return (timings?.words || []).some((w) => sec >= w.start - 0.03 && sec <= w.end + 0.05);
}

export function evaluateFrame(storyboard, timings, sec) {
  const { scene: sc, progress } = sceneAt(storyboard, timings, sec);
  const speaking = isSpeaking(storyboard, timings, sc, sec);
  const strike = (sc.strikeBeats || []).reduce((m, b) => {
    const dt = sec - b;
    return dt >= 0 && dt < 0.34 ? Math.max(m, Math.sin((dt / 0.34) * Math.PI)) : m;
  }, 0);

  return {
    time: sec,
    sceneProgress: progress,
    environment: sc.environment || storyboard.environment || 'city_street',
    character: sc.character || storyboard.character || 'hero_streetwear',
    showCharacter: sc.showCharacter ?? true,
    lighting: sc.lighting || storyboard.lighting || 'golden_hour',
    camera: sc.camera || 'cinematic_dolly',
    mood: speaking ? sc.mood || 'talking' : sc.idleMood || (sc.mood === 'talking' ? 'idle' : sc.mood) || 'idle',
    talkAmplitude: speaking ? 0.25 + 0.75 * Math.abs(Math.sin(sec * 14.0) * Math.cos(sec * 5.3)) : 0,
    sceneProps: { strike, ...resolveProps(sc.sceneProps, progress) },
    characterProps: { strike, ...resolveProps(storyboard.characterProps, progress), ...resolveProps(sc.characterProps, progress) },
    heroPosition: resolveValue(sc.heroPosition, progress) || [-0.25, 0.056, 2.75],
    trafficSpeed: sc.trafficSpeed ?? 1,
    aperture: sc.aperture ?? storyboard.aperture,
    focusDist: sc.focusDist,
    saturation: storyboard.saturation,
    contrast: storyboard.contrast,
  };
}
