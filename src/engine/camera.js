// Reusable Cinematic Camera Engine (implements knowledge/CAMERA_SKILL.md)
// Provides: Ease In/Out curves, mm Focal Length -> FOV, organic Camera Shake,
// Rule of Thirds framing offset, and named cinematography shot/move presets.

export function easeInOutCubic(t) {
  const x = Math.max(0, Math.min(1, t));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function easeOutQuint(t) {
  const x = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - x, 5);
}

/**
 * Convert 35mm film focal length (mm) to vertical FOV in radians.
 * Wide: 18-24mm | Standard: 35-50mm | Telephoto: 85-135mm
 */
export function lensToFovRad(focalMm = 40) {
  const clamped = Math.max(16, Math.min(150, focalMm));
  // A full-frame camera turned to portrait has a 36mm TALL sensor (24mm wide).
  // Using 24 here cropped every shot 1.5x and cut characters off the frame.
  return 2 * Math.atan(36 / (2 * clamped));
}

/**
 * Organic multi-frequency handheld / storm camera shake offset [dx, dy, dz].
 */
export function cameraShake(t, intensity = 0.0) {
  if (intensity <= 0.0001) return [0, 0, 0];
  const sx = (Math.sin(t * 17.3) * 0.5 + Math.sin(t * 31.7) * 0.3 + Math.cos(t * 7.1) * 0.2) * intensity;
  const sy = (Math.cos(t * 19.1) * 0.5 + Math.sin(t * 27.3) * 0.3 + Math.sin(t * 5.9) * 0.2) * intensity;
  const sz = (Math.sin(t * 13.7) * 0.4 + Math.cos(t * 23.9) * 0.6) * intensity * 0.4;
  return [sx, sy, sz];
}

/**
 * Compute camera pose { camPos, camTarget, fovRad, aperture } using cinematography rules:
 * - Always applies Ease In/Out (never raw linear progress)
 * - Supports Rule of Thirds target offset
 * - Supports Dolly, Truck, Orbit, Crane, Pan/Tilt, Wide, Standard, and Telephoto lenses
 */
export function evaluateCinematicCamera(config, t, rawProgress, subjectPos = [0, 1.4, 2.5]) {
  const p = easeInOutCubic(rawProgress);
  const move = config.move || 'dolly_in';
  const lensMm = config.lensMm || 40;
  const thirdsX = config.ruleOfThirdsX || 0; // e.g. -0.35 or +0.35 for off-center framing
  const shakeAmt = config.shake || 0.0;

  let camPos = [0, 1.6, 7.5];
  let camTarget = [subjectPos[0] + thirdsX, subjectPos[1], subjectPos[2]];

  if (Array.isArray(config.from)) { // (object `from` = move "keyframed" below)
    // Explicit shot: { from:[x,y,z], to:[x,y,z], lookFrom:[..], lookTo:[..] } — the most predictable option
    // Optional start/end (0..1 of the scene): move only in that part, then hold the final frame
    const { start = 0, end = 1 } = config, q = start === 0 && end === 1 ? p : easeInOutCubic(Math.max(0, Math.min(1, (rawProgress - start) / Math.max(0.01, end - start))));
    const mix = (a, b) => a.map((v, i) => v + (b[i] - v) * q);
    camPos = mix(config.from, config.to || config.from);
    const look = config.lookFrom || subjectPos;
    camTarget = mix(look, config.lookTo || look);
  } else if (move === 'ews_crane') {
    // Extreme Wide Shot with vertical Crane rise
    camPos = [-2.8 + p * 4.2, 1.8 + p * 2.2, 11.5 - p * 2.0];
    camTarget = [subjectPos[0] + thirdsX, subjectPos[1] + 1.2, subjectPos[2] - 4.0];
  } else if (move === 'truck_follow') {
    // Lateral Tracking / Truck parallel to walking character (with subtle follow lag)
    const lagX = subjectPos[0] - 0.15 * (1 - p);
    camPos = [lagX, 1.62, 7.6];
    camTarget = [subjectPos[0] + 0.25 + thirdsX, 1.48, subjectPos[2] - 0.4];
  } else if (move === 'orbit_arc') {
    // Dramatic Orbit / Arc around subject
    const radius = config.radius || 7.2;
    const ang = (config.startAngle ?? -0.45) + p * (config.arcSpan ?? 0.9);
    camPos = [
      subjectPos[0] + Math.sin(ang) * radius,
      (config.height ?? 1.65) + Math.sin(p * Math.PI) * 0.35,
      subjectPos[2] + Math.cos(ang) * radius,
    ];
    camTarget = [subjectPos[0] + thirdsX, subjectPos[1], subjectPos[2]];
  } else if (move === 'telephoto_cu') {
    // Emotional Close-Up using 85mm-105mm telephoto compression
    camPos = [subjectPos[0] + thirdsX * 0.5, subjectPos[1] + 0.25, subjectPos[2] + 5.8 - p * 0.7];
    camTarget = [subjectPos[0] + thirdsX * 0.3, subjectPos[1] + 0.22, subjectPos[2]];
  } else if (move === 'pan_tilt_reveal') {
    // Stationary camera pivoting upward/sideways to reveal scale
    camPos = config.origin || [-0.6, 1.4, 7.6];
    camTarget = [
      subjectPos[0] - 0.8 + p * 1.4 + thirdsX,
      subjectPos[1] - 0.3 + p * 2.4,
      subjectPos[2] - 2.0,
    ];
  } else if (move === 'keyframed') {
    // Explicit eased move between two camera poses: { from: {pos, target}, to: {pos, target} }
    const a = config.from || { pos: [0, 1.6, 7.5], target: subjectPos };
    const b = config.to || a;
    // ease: 'linear' keeps a tracking shot locked to a subject that moves linearly
    const k = config.ease === 'linear' ? Math.max(0, Math.min(1, rawProgress)) : p;
    const lerp3 = (u, v) => u.map((x, i) => x + (v[i] - x) * k);
    camPos = lerp3(a.pos, b.pos);
    camTarget = lerp3(a.target, b.target);
  } else {
    // Default: Smooth Dolly In with parallax
    camPos = [
      subjectPos[0] + Math.sin(t * 0.4) * 0.18,
      1.58,
      (config.startZ ?? 7.6) - p * (config.dollyDist ?? 0.9),
    ];
    camTarget = [subjectPos[0] + thirdsX, subjectPos[1], subjectPos[2]];
  }

  const [sx, sy, sz] = cameraShake(t, shakeAmt);
  camPos = [camPos[0] + sx, camPos[1] + sy, camPos[2] + sz];

  return {
    camPos,
    camTarget,
    fovRad: lensToFovRad(lensMm),
    aperture: config.aperture ?? (lensMm >= 80 ? 0.32 : lensMm <= 26 ? 0.05 : 0.16),
  };
}
