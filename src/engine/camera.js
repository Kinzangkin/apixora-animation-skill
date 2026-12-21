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
  // 24mm vertical sensor height (portrait-friendly cinematography curve)
  return 2 * Math.atan(24 / (2 * clamped));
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
export function evaluateCinematicCamera(config, t, rawProgress, subjectPos = [0, 1.4, 2.5], actorPositions = []) {
  const p = easeInOutCubic(rawProgress);
  const move = config.move || 'dolly_in';
  const lensMm = config.lensMm || 40;
  const thirdsX = config.ruleOfThirdsX || 0; // e.g. -0.35 or +0.35 for off-center framing
  const shakeAmt = config.shake || 0.0;

  let camPos = [0, 1.6, 7.5];
  let camTarget = [subjectPos[0] + thirdsX, subjectPos[1], subjectPos[2]];

  const ground = [subjectPos[0], 0, subjectPos[2]];
  const lerp3 = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  const actor = (i) => actorPositions[i] || ground;

  if (move === 'path') {
    // Free keyframed dolly/crane: from {pos,target} -> to {pos,target}; relative:true = offsets from subject ground point
    const off = config.relative ? ground : [0, 0, 0];
    const add = (v) => [v[0] + off[0], v[1] + off[1], v[2] + off[2]];
    const from = config.from || { pos: [0, 1.6, 7.5], target: [0, 1.4, 0] };
    const to = config.to || from;
    camPos = lerp3(add(from.pos), add(to.pos), p);
    camTarget = lerp3(add(from.target), add(to.target), p);
  } else if (move === 'ots') {
    // Over-The-Shoulder: camera behind actor `over`, looking at actor `look` (180-degree rule: keep `side` constant)
    const a = actor(config.over ?? 0);
    const b = actor(config.look ?? 1);
    let dx = b[0] - a[0];
    let dz = b[2] - a[2];
    const len = Math.hypot(dx, dz) || 1;
    dx /= len; dz /= len;
    const side = config.side ?? 1; // +1 = right shoulder
    const back = (config.back ?? 1.25) - p * (config.push ?? 0.25);
    camPos = [a[0] - dx * back - dz * side * 0.55, config.height ?? 1.72, a[2] - dz * back + dx * side * 0.55];
    camTarget = [b[0] + thirdsX, config.lookY ?? 1.5, b[2]];
  } else if (move === 'two_shot') {
    // Both actors in one frame, camera perpendicular to the line between them (staging & silhouettes)
    const a = actor(config.a ?? 0);
    const b = actor(config.b ?? 1);
    const mid = [(a[0] + b[0]) / 2, 0, (a[2] + b[2]) / 2];
    const dist = (config.dist ?? 6.6) - p * (config.dollyDist ?? 0.6);
    const ang = (config.angle ?? 0) + Math.sin(t * 0.3) * 0.02;
    camPos = [mid[0] + Math.sin(ang) * dist, config.height ?? 1.55, mid[2] + Math.cos(ang) * dist];
    camTarget = [mid[0] + thirdsX, config.lookY ?? 1.3, mid[2]];
  } else if (move === 'low_angle') {
    // Heroic / ominous low angle: lens near the ground looking up at the subject
    const d = (config.dist ?? 4.2) - p * (config.dollyDist ?? 0.7);
    const ang = config.angle ?? 0.35;
    camPos = [subjectPos[0] + Math.sin(ang) * d, config.height ?? 0.32, subjectPos[2] + Math.cos(ang) * d];
    camTarget = [subjectPos[0] + thirdsX, config.lookY ?? 1.7, subjectPos[2]];
  } else if (move === 'high_angle') {
    // Vulnerable high angle: camera above, looking down at the subject (character feels small)
    const d = config.dist ?? 4.6;
    const h = (config.height ?? 5.2) + p * (config.rise ?? 0.8);
    const ang = config.angle ?? -0.3;
    camPos = [subjectPos[0] + Math.sin(ang) * d, h, subjectPos[2] + Math.cos(ang) * d];
    camTarget = [subjectPos[0] + thirdsX, config.lookY ?? 0.6, subjectPos[2]];
  } else if (move === 'top_down') {
    // Near-overhead insert (object on the ground), slow push down
    const pt = config.point ? [config.point[0], 0, config.point[1]] : ground;
    const h = (config.height ?? 1.4) - p * (config.dollyDist ?? 0.35);
    camPos = [pt[0] + (config.offsetX ?? 0.12), h, pt[2] + h * (config.tilt ?? 0.42)];
    camTarget = [pt[0], 0.06, pt[2]];
  } else if (move === 'track_walk') {
    // Truck alongside a walking actor with lead room in the walking direction (Rule of Thirds)
    const dir = config.dir ?? 1;
    const dist = config.dist ?? 5.4;
    camPos = [subjectPos[0] + dir * (config.lead ?? 0.5), config.height ?? 1.45, subjectPos[2] + dist];
    camTarget = [subjectPos[0] + dir * (config.lead ?? 0.5) * 1.6, config.lookY ?? 1.2, subjectPos[2]];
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
