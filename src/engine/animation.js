// Pose-to-Pose Keyframe Animation & 12 Principles of Animation Helpers
// Replaces mechanical Math.sin() loops with Anticipation, Fast Action, Overshoot, and Emotional Holds.

export function clamp01(x) {
  return Math.max(0, Math.min(1, x));
}

export function easeInOutCubic(t) {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function easeOutBack(t, overshoot = 1.7) {
  const x = clamp01(t);
  const c3 = overshoot + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + overshoot * Math.pow(x - 1, 2);
}

export function easeInBack(t, pull = 1.4) {
  const x = clamp01(t);
  const c3 = pull + 1;
  return c3 * x * x * x - pull * x * x;
}

/**
 * Evaluate a Pose-to-Pose keyframe track:
 * keys = [{ t: 0.0, v: 0, ease: 'cubic' | 'overshoot' | 'anticipation' | 'hold' }, ...]
 */
export function evalKeyframes(keys, time) {
  if (!keys || keys.length === 0) return 0;
  if (time <= keys[0].t) return keys[0].v;
  if (time >= keys[keys.length - 1].t) return keys[keys.length - 1].v;

  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    if (time >= a.t && time <= b.t) {
      if (a.ease === 'hold') return a.v;
      const raw = (time - a.t) / Math.max(0.0001, b.t - a.t);
      let k = raw;
      if (a.ease === 'overshoot') k = easeOutBack(raw);
      else if (a.ease === 'anticipation') k = easeInBack(raw);
      else k = easeInOutCubic(raw);
      return a.v + (b.v - a.v) * k;
    }
  }
  return keys[keys.length - 1].v;
}
