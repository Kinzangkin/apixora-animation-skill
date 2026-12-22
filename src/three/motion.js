// Motion toolkit: the 12 principles in code, so nothing in the toon world moves linearly.
//  - ease.*            : slow-in / slow-out, anticipation (inBack), overshoot (outBack), bounce
//  - keys(k, frames)   : pose-to-pose keyframes, each segment with its own easing
//  - Spring            : critically/under-damped follow-through & overlapping action
//  - PoseBlender       : when the action changes, blend joint angles from the last frame's pose
//                        to the new pose (no pops), with an eased weight.
//  - SquashStretch     : volume-preserving squash/stretch driven by a spring
import * as THREE from 'three';

export const ease = {
  linear: (x) => x,
  inQuad: (x) => x * x,
  outQuad: (x) => 1 - (1 - x) * (1 - x),
  inOutQuad: (x) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2),
  inCubic: (x) => x * x * x,
  outCubic: (x) => 1 - Math.pow(1 - x, 3),
  inOutCubic: (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
  inOutSine: (x) => -(Math.cos(Math.PI * x) - 1) / 2,
  inBack: (x, s = 1.7) => (s + 1) * x * x * x - s * x * x,                  // anticipation
  outBack: (x, s = 1.7) => 1 + (s + 1) * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2), // overshoot
  inOutBack: (x, s = 1.7) => {
    const c = s * 1.525;
    return x < 0.5 ? (Math.pow(2 * x, 2) * ((c + 1) * 2 * x - c)) / 2 : (Math.pow(2 * x - 2, 2) * ((c + 1) * (x * 2 - 2) + c) + 2) / 2;
  },
  outElastic: (x) => (x === 0 || x === 1 ? x : Math.pow(2, -10 * x) * Math.sin((x * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1),
  outBounce: (x) => {
    const n = 7.5625, d = 2.75;
    if (x < 1 / d) return n * x * x;
    if (x < 2 / d) return n * (x -= 1.5 / d) * x + 0.75;
    if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + 0.9375;
    return n * (x -= 2.625 / d) * x + 0.984375;
  },
};
const clamp01 = (x) => Math.min(1, Math.max(0, x));

/**
 * Pose-to-pose keyframes. frames = [[time, value, easeName?], ...] sorted by time.
 * The ease of a frame shapes the segment that ENDS at that frame.
 */
export function keys(k, frames) {
  if (k <= frames[0][0]) return frames[0][1];
  for (let i = 1; i < frames.length; i++) {
    const [t1, v1, e = 'inOutCubic'] = frames[i];
    if (k <= t1) {
      const [t0, v0] = frames[i - 1];
      const f = ease[e](clamp01((k - t0) / Math.max(1e-6, t1 - t0)));
      return v0 + (v1 - v0) * f;
    }
  }
  return frames[frames.length - 1][1];
}

/** damped spring (semi-implicit Euler). freq in Hz, damping 1 = critical, <1 = wobbly. */
export class Spring {
  constructor(value = 0, { freq = 3, damping = 0.5 } = {}) { this.x = value; this.v = 0; this.freq = freq; this.damping = damping; }
  reset(v) { this.x = v; this.v = 0; return this; }
  update(target, dt) {
    const w = 2 * Math.PI * this.freq, steps = Math.max(1, Math.ceil(dt / (1 / 120)));
    const h = dt / steps;
    for (let i = 0; i < steps; i++) {
      this.v += (-2 * this.damping * w * this.v - w * w * (this.x - target)) * h;
      this.x += this.v * h;
    }
    return this.x;
  }
  kick(dv) { this.v += dv; return this; }
}

/**
 * Remembers the last rendered joint angles of a puppet. Call start() when the action changes,
 * then apply(dt) after the new pose was written: angles are blended from the remembered pose.
 */
export class PoseBlender {
  // blends full joint quaternions (works for z-only paper joints and for 3D / Mixamo poses)
  constructor(joints, { duration = 0.32, easing = 'outBack', overshoot = 1.15 } = {}) {
    this.joints = joints; this.duration = duration; this.easing = easing; this.overshoot = overshoot;
    this.last = new Map(); this.from = null; this.t = 1;
  }
  start({ duration = this.duration, easing = this.easing, overshoot = this.overshoot } = {}) {
    if (!this.last.size) return;
    this.from = new Map([...this.last].map(([k, q]) => [k, q.clone()])); this.t = 0; this.d = duration; this.e = easing; this.s = overshoot;
  }
  apply(dt) {
    if (this.from && this.t < 1) {
      this.t = Math.min(1, this.t + dt / this.d);
      const w = this.e === 'outBack' ? ease.outBack(this.t, this.s) : ease[this.e](this.t);
      for (const [name, j] of Object.entries(this.joints)) {
        const q0 = this.from.get(name);
        if (q0) j.quaternion.copy(q0.clone().slerp(j.quaternion, w)); // w>1 = overshoot (extrapolated)
      }
      if (this.t >= 1) this.from = null;
    }
    for (const [name, j] of Object.entries(this.joints)) {
      const q = this.last.get(name); if (q) q.copy(j.quaternion); else this.last.set(name, j.quaternion.clone());
    }
  }
  get busy() { return !!this.from; }
}

/** volume-preserving squash & stretch on a group (scale y = s, x/z = 1/sqrt(s)), spring-driven. */
export class SquashStretch {
  constructor(object, { freq = 4, damping = 0.35 } = {}) { this.o = object; this.spring = new Spring(1, { freq, damping }); this.target = 1; }
  impact(amount = 0.18) { this.spring.kick(-amount * 12); return this; }   // landing: squash then wobble back
  stretch(amount = 0.08) { this.target = 1 + amount; return this; }
  release() { this.target = 1; return this; }
  update(dt) {
    const s = Math.max(0.6, Math.min(1.4, this.spring.update(this.target, dt)));
    const sx = 1 / Math.sqrt(s);
    this.o.scale.y = s; this.o.scale.z = sx;
    this.o.scale.x = Math.sign(this.o.scale.x || 1) * sx;
    return s;
  }
}

/** smooth speed ramp: accelerate in, decelerate out over a travel distance */
export function travelSpeed(done, remaining, { accel = 0.5, decel = 0.7, min = 0.18 } = {}) {
  const a = ease.outQuad(clamp01(done / accel)), d = ease.outQuad(clamp01(remaining / decel));
  return Math.max(min, Math.min(a, d));
}

export const lerp = THREE.MathUtils.lerp;
