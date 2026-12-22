// Uji coba: Pak Darmo sebagai boneka kertas 3D (three.js) di sawah bergaya toon.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import fontUrl from '../../src/assets/fonts/baloo2-800-latin.woff2';
import { tick, contactShadow, enableShadows } from '../../src/three/toon_kit.js';
import { createLightKit } from '../../src/three/light_kit.js';
import { createRenderStyle } from '../../src/three/render_style.js';
import { createPerfGovernor } from '../../src/three/optimize.js';
import { createFilm, renderSoundtrack, seededRandom } from '../../src/three/film.js';
import { createFilmUI } from '../../src/three/film_ui.js';
import { CAPTION_SLOTS, screenRect, slotRect, coverage, applySlot } from '../../src/three/caption_layout.js';
import { ease, keys, Spring, PoseBlender, SquashStretch, travelSpeed } from '../../src/three/motion.js';
import { createMotionBlur } from '../../src/three/motion_blur.js';
import { planeAngle } from '../../src/three/paper_puppet.js';
import { createMixamoSource, retargetPose, stanceFoot } from '../../src/three/mixamo_retarget.js';
import mixamoClips from '../../src/assets/motions/mixamo_xbot_clips.json';
import { buildPaddyToon, groundAt, PADDY } from '../../src/assets/environments/paddy_toon.js';
import { createDarmo } from '../../src/assets/characters/darmo_3d.js';
import {
  poseIdleFront, restPose, poseWaveFront, poseWalkSide, posePlantSide, plantReach,
} from '../../src/assets/characters/darmo_paper.js';

new FontFace('Baloo 2', `url(${fontUrl})`, { weight: '800' }).load().then((f) => document.fonts.add(f)).catch(() => {});

/* ------------------------------ mode ------------------------------ */
// default: FILM (deterministic timeline; the preview page IS the MP4 source, see scripts/render_three.mjs)
// ?lab=1: the old interactive playground (buttons, orbit camera, real-time loop)
// ?capture=1&format=9x16|16x9|1x1|4x5: used by the renderer (no controls, full quality)
const Q = new URLSearchParams(location.search);
const LAB = Q.has('lab');
const CAPTURE = Q.get('capture') === '1';
document.body.classList.add(LAB ? 'lab' : 'film'); if (CAPTURE) document.body.classList.add('capture');
const stage = document.getElementById('stage');

/* ------------------------------ renderer ------------------------------ */
const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(CAPTURE ? window.devicePixelRatio || 1 : Math.min(window.devicePixelRatio || 1, 1.75));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping; // keep flat cartoon colours
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 800);
const controls = new OrbitControls(camera, canvas);
controls.enabled = LAB; controls.enableDamping = true; controls.maxPolarAngle = Math.PI * 0.49; controls.minDistance = 1.6; controls.maxDistance = 16;
let userCamUntil = 0;
controls.addEventListener('start', () => { userCamUntil = performance.now() + 9000; });

const world = buildPaddyToon(scene);
// character style: 'paper' (2.5D puppet) or '3d' (full 3D toon) — same rig, same motion
let style = ['3d', 'real'].includes(Q.get('style')) ? Q.get('style') : 'paper';
let darmo = createDarmo({ style, thickness: 0.026 });
scene.add(darmo.root);
// soft contact shadow under the feet (on the dike or on the water surface)
const darmoBlob = contactShadow(0.38, 0.22, 0.6);
scene.add(darmoBlob);

/* ------------------------------ Mixamo motion (retargeted onto the rig) ------------------------------ */
const mixamo = createMixamoSource(mixamoClips);
const WALK_CLIP = 'walk';

/* ------------------------------ motion layer ------------------------------ */
// nothing moves linearly: pose changes are blended with easing, secondary parts lag on springs,
// the body squashes/stretches on the hop, fast parts get motion blur.
let blend, springs, squash, blur;
function makeBlenders() {
  if (darmo.is3D) { const b = new PoseBlender(darmo.side.joints); blend = { front: b, side: b }; } // one rig
  else blend = { front: new PoseBlender(darmo.front.joints), side: new PoseBlender(darmo.side.joints) };
}
makeBlenders();
const LAG = { towel: { freq: 2.2, damping: 0.28 }, head: { freq: 4.5, damping: 0.55 }, hat: { freq: 3.5, damping: 0.3 }, bundle: { freq: 2.6, damping: 0.3 } };
springs = { front: {}, side: {} };
const lagKey = (view) => (darmo.is3D ? 'side' : view);
function lagJoints(P, view, dt) {
  P.root.updateMatrixWorld(true);
  for (const [name, cfg] of Object.entries(LAG)) {
    const j = P.joints[name]; if (!j) continue;
    const parentA = planeAngle(j.parent, P.root);
    const target = parentA + j.rotation.z;          // where the pose wants it (in-plane world angle)
    const bank = springs[lagKey(view)];
    let sp = bank[name];
    if (!sp) sp = bank[name] = new Spring(target, cfg);
    j.rotation.z = sp.update(target, dt) - parentA; // drag behind the parent's motion
  }
}
function resetLag(view) { springs[lagKey(view)] = {}; }
const BLUR_OPTS = { shutter: 0.012, samples: 6, spacing: 0.008, opacity: 0.32 }; // subtle real shutter (≈1/84 s): streak = velocity × shutter
function makeMotion() {
  squash = new SquashStretch(darmo.root, { freq: 3.2, damping: 0.32 });
  if (blur) scene.remove(blur.group);
  blur = createMotionBlur(scene, darmo.is3D ? [darmo.side] : [darmo.front, darmo.side], BLUR_OPTS);
}
makeMotion();
// swap the character style at runtime, keeping the actor's state (position, action, step)
function setStyle(next) {
  if (next === style) return;
  const old = darmo, view = old.view;
  scene.remove(old.root);
  style = next; darmo = createDarmo({ style, thickness: Number(document.getElementById('thick').value) / 100 });
  darmo.setView(view); scene.add(darmo.root); darmo.root.rotation.y = old.root.rotation.y;
  makeBlenders(); springs = { front: {}, side: {} }; makeMotion();
  actor.flip = null; actor.prevView = null; actor.stance = null; actor.lastStanceX = null;
  if (darmo.is3D) darmo.flipper.rotation.y = yaw3D(view, actor.facing);
  enableShadows(darmo.root);
  if (typeof look !== 'undefined') look.refresh(); // new character + blur ghosts follow the render style
}
// 3D: where the body faces for a view (it faces +x when side/facing right)
function yaw3D(view, facing) { return view === 'front' ? -Math.PI / 2 + 0.55 : facing < 0 ? Math.PI : 0; }
window.__blur = () => blur.activeCount();
window.__blurStats = () => blur.stats;
window.__joints = () => { const P = darmo.active(); const o = { view: darmo.view, flip: darmo.flipper.rotation.y, sq: darmo.root.scale.y, x: actor.x, y: actor.y, z: actor.z }; for (const [n, j] of Object.entries(P.joints)) o[n] = j.rotation.z; return o; };

let kit = null;
let stageW = window.innerWidth, stageH = window.innerHeight;
function resize() {
  const w = stageW, h = stageH;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  if (kit) kit.setSize(w, h);
}
if (LAB) window.addEventListener('resize', () => { stageW = window.innerWidth; stageH = window.innerHeight; resize(); });
resize();
kit = createLightKit({ renderer, scene, camera, world }); window.__kit = kit; window.__scene = scene;
// render style: 'toon' (cel + ink) or 'realistic' (PBR + ACES + sky light + AO)
const look = createRenderStyle({ renderer, scene, kit });
resize();
// adaptive quality: steps resolution / AO / shadow map down when the device can't hold ~50 fps
const DPR = Math.min(window.devicePixelRatio || 1, 1.75);
const QUALITY = [
  { dpr: DPR, ao: true, shadow: 2048 },
  { dpr: Math.min(DPR, 1.4), ao: true, shadow: 2048 },
  { dpr: Math.min(DPR, 1.2), ao: false, shadow: 1536 },
  { dpr: 1, ao: false, shadow: 1024 },
  { dpr: 0.8, ao: false, shadow: 1024 },
];
const qParam = CAPTURE ? 'max' : Q.get('quality');
const governor = createPerfGovernor({
  levels: QUALITY, targetFps: 50, start: qParam === 'low' ? 3 : 0,
  apply(q) {
    if (renderer.getPixelRatio() !== q.dpr) { renderer.setPixelRatio(q.dpr); kit.composer.setPixelRatio(q.dpr); resize(); }
    kit.setAO(q.ao);
    const sh = world.sun.shadow;
    if (sh.mapSize.x !== q.shadow) { sh.mapSize.set(q.shadow, q.shadow); if (sh.map) { sh.map.dispose(); sh.map = null; } }
  },
});
window.__quality = (l) => governor.force(l); window.__gov = governor;

/* ------------------------------ sound (synthesised, timed to events) ------------------------------ */
let ac = null, soundOn = true;
function audio() {
  if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { ac = null; } }
  if (ac && ac.state === 'suspended') ac.resume();
  return ac;
}
// synth voices take (ctx, when, out) so the same sounds play live AND render offline into the MP4
function noiseBurst(c, when, out, { dur = 0.08, f = 800, q = 1, type = 'bandpass', gain = 0.3, sweep = 0 } = {}) {
  const n = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
  const src = c.createBufferSource(); src.buffer = buf;
  const flt = c.createBiquadFilter(); flt.type = type; flt.frequency.setValueAtTime(f, when); flt.Q.value = q;
  if (sweep) flt.frequency.exponentialRampToValueAtTime(f * sweep, when + dur);
  const g = c.createGain(); g.gain.value = gain;
  src.connect(flt).connect(g).connect(out); src.start(when);
}
function tone(c, when, out, { f0 = 300, f1 = 120, dur = 0.1, gain = 0.25, type = 'sine' } = {}) {
  const o = c.createOscillator(), g = c.createGain(); o.type = type;
  o.frequency.setValueAtTime(f0, when); o.frequency.exponentialRampToValueAtTime(f1, when + dur);
  g.gain.setValueAtTime(gain, when); g.gain.exponentialRampToValueAtTime(0.001, when + dur);
  o.connect(g).connect(out); o.start(when); o.stop(when + dur + 0.02);
}
const SYNTH = {
  stepDry: (c, w, o) => { noiseBurst(c, w, o, { dur: 0.06, f: 500, q: 0.7, gain: 0.22 }); tone(c, w, o, { f0: 110, f1: 60, dur: 0.07, gain: 0.18 }); },
  stepWet: (c, w, o) => { noiseBurst(c, w, o, { dur: 0.16, f: 1400, q: 1.2, gain: 0.2, sweep: 0.5 }); tone(c, w, o, { f0: 200, f1: 90, dur: 0.08, gain: 0.08 }); },
  plant: (c, w, o) => { tone(c, w, o, { f0: 620, f1: 180, dur: 0.09, gain: 0.22 }); noiseBurst(c, w, o, { dur: 0.12, f: 1800, q: 1.5, gain: 0.15, sweep: 0.6 }); },
  flip: (c, w, o) => noiseBurst(c, w, o, { dur: 0.14, f: 2500, q: 0.6, type: 'highpass', gain: 0.12, sweep: 2 }),
  hop: (c, w, o) => tone(c, w, o, { f0: 300, f1: 640, dur: 0.18, gain: 0.12, type: 'triangle' }),
  splash: (c, w, o) => { noiseBurst(c, w, o, { dur: 0.3, f: 1200, q: 0.8, gain: 0.3, sweep: 0.4 }); tone(c, w, o, { f0: 180, f1: 70, dur: 0.15, gain: 0.15 }); },
  chirp: (c, w, o) => { tone(c, w, o, { f0: 2800, f1: 3800, dur: 0.07, gain: 0.04 }); tone(c, w + 0.11, o, { f0: 3000, f1: 4200, dur: 0.06, gain: 0.035 }); },
};
// every sound is logged with its film time (for the MP4 soundtrack); it plays live only during real-time playback
const soundLog = [];
let film = null;
function sfx(name) {
  soundLog.push({ name, t: clockT });
  if (!soundOn || CAPTURE || (film && (!film.playing || film.fastForward))) return;
  const c = audio(); if (!c || c.state !== 'running') return;
  SYNTH[name](c, c.currentTime, c.destination);
}
const SFX = Object.fromEntries(Object.keys(SYNTH).map((k) => [k, () => sfx(k)]));

/* ------------------------------ actor ------------------------------ */
const freshActor = () => ({
  x: -3.4, z: PADDY.dikeZ, y: PADDY.dikeTop, facing: 1, mode: 'idle', phase: 0, stance: null, lastStanceX: null,
  carry: true, plantK: 0, planted: false, plantsDone: 0, plantTarget: 0, hopT: 0, hopFrom: null, hopTo: null,
  spinUntil: 0, flip: null, talkUntil: 0,
});
const actor = freshActor();
const WALK_FREQ = 1.55; // rad/s of phase per... (cycle = 2π)

function setView(view, facing = actor.facing) {
  if (darmo.view === view && facing === actor.facing) return;
  actor.flip = { t: 0, view, facing };
  SFX.flip();
}

function groundPuppet(p) {
  const J = p.joints;
  const soles = Object.keys(p.markers).filter((k) => k.endsWith('.sole') || k.endsWith('.toe'));
  let minY = Infinity;
  for (const k of soles) minY = Math.min(minY, p.markerLocal(k).y);
  J.hips.position.y -= minY;
}

function updateActor(t, dt) {
  const p = darmo.active();
  const st = darmo.state;
  // blink + talk
  const bc = t % 3.7; st.blink = bc > 3.55 && bc < 3.66 ? 0.12 : 1;
  st.talk = t < actor.talkUntil ? Math.abs(Math.sin(t * 11)) * (0.6 + 0.4 * Math.sin(t * 3.1)) : 0;
  st.brow = actor.mode === 'wave' ? 0.01 : 0;

  // paper flip (spin 90°, swap drawing / direction, spin back)
  if (actor.flip && darmo.is3D) {
    // 3D: a real body turn (anticipation + overshoot), no drawing swap needed
    const F = actor.flip;
    if (F.t === 0) { F.from = darmo.flipper.rotation.y; F.to = yaw3D(F.view, F.facing); darmo.setView(F.view); actor.facing = F.facing;
      while (F.to - F.from > Math.PI) F.to -= Math.PI * 2; while (F.from - F.to > Math.PI) F.to += Math.PI * 2; }
    F.t = Math.min(1, F.t + dt / 0.5);
    darmo.flipper.rotation.y = F.from + (F.to - F.from) * ease.inOutBack(F.t, 1.2);
    if (F.t >= 1) actor.flip = null;
  } else if (actor.flip) {
    actor.flip.t += dt / 0.34;
    const f = actor.flip.t;
    if (f >= 0.5 && !actor.flip.swapped) {
      darmo.setView(actor.flip.view); actor.facing = actor.flip.facing; actor.flip.swapped = true;
      // the new drawing starts from a neutral pose and eases into the action (no stale pose)
      const NP = darmo.active();
      if (actor.flip.view === 'front') poseIdleFront(NP, t); else poseWalkSide(NP, 0, t, { carry: actor.carry });
      blend[actor.flip.view].last.clear(); blend[actor.flip.view].apply(0); blend[actor.flip.view].start({ duration: 0.45, easing: 'outBack', overshoot: 1.6 });
      resetLag(actor.flip.view);
    }
    // ease in to edge-on (accelerate), ease out of it with a small overshoot (snap)
    darmo.flipper.rotation.y = f < 0.5 ? ease.inCubic(f / 0.5) * Math.PI / 2 : (1 - ease.outBack(Math.min(1, (f - 0.5) / 0.5), 2.2)) * -Math.PI / 2;
    if (f >= 1) { darmo.flipper.rotation.y = 0; actor.flip = null; }
  }
  darmo.flipper.scale.x = darmo.is3D ? 1 : darmo.view === 'side' ? actor.facing : 1;
  if (darmo.is3D && !actor.flip) darmo.flipper.rotation.y = yaw3D(darmo.view, actor.facing);

  const P = darmo.active();
  const view = darmo.view;
  if (view !== actor.prevView) {
    // drawing swapped without a flip (timeline reset): forget the old pose of that drawing
    if (!actor.flip && !darmo.is3D) { blend[view].last.clear(); resetLag(view); }
    actor.prevView = view;
  }
  if (actor.mode !== actor.prevMode) {
    const cfg = { wave: { duration: 0.42, easing: 'outBack', overshoot: 1.8 }, hop: { duration: 0.22, easing: 'inOutCubic' },
      plant: { duration: 0.85, easing: 'inOutSine' }, walk: { duration: 0.35, easing: 'inOutSine' }, idle: { duration: 0.4, easing: 'inOutCubic' } }[actor.mode];
    blend[view].start(cfg); // also the outgoing drawing during a flip (no arm pop before edge-on)
    actor.prevMode = actor.mode; actor.modeT = 0;
  }
  actor.modeT = (actor.modeT || 0) + dt;
  P.joints.hips.position.y = P.joints.hips.userData.rest.y;
  if (darmo.view === 'front') {
    if (actor.mode === 'wave') poseWaveFront(P, t); else poseIdleFront(P, t);
    groundPuppet(P);
  } else if (actor.mode === 'walk' || actor.mode === 'hop') {
    const ramp = travelSpeed(actor.x - actor.walkFrom, actor.walkTo - actor.x, { accel: 0.6, decel: 0.9, min: 0.22 });
    let stance;
    if (actor.mode === 'walk') {
      // Mixamo walk cycle (motion capture), played at its natural rate, slowed by the start/stop ramp;
      // foot-lock below turns the captured leg motion into travel, so the feet never slide.
      actor.phase += dt * (Math.PI * 2 / mixamo.duration(WALK_CLIP)) * ramp;
      restPose(P);
      mixamo.sample(WALK_CLIP, (actor.phase / (Math.PI * 2)) * mixamo.duration(WALK_CLIP));
      retargetPose(mixamo, P, { planar: !darmo.is3D });
      if (actor.carry) {
        // carrying the seedling bundle: the captured swing is damped and the elbow bends a little
        const I = new THREE.Quaternion();
        P.joints.armF.quaternion.slerp(I, 0.45);
        P.joints.foreF.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), 0.55));
      }
      stance = stanceFoot(P);
    } else stance = poseWalkSide(P, actor.phase, t, { carry: actor.carry });
    if (actor.mode === 'hop') {
      const h = actor.hopT, J = P.joints;
      // crouch (anticipation) -> tuck in the air -> crouch on landing (follow-through) -> stand
      const crouch = keys(h, [[0, 0], [0.24, 1, 'outQuad'], [0.34, 0, 'outCubic'], [0.76, 0], [0.84, 1.15, 'outQuad'], [1, 0, 'inOutCubic']]);
      const tuck = keys(h, [[0.26, 0], [0.42, 1, 'outCubic'], [0.68, 1], [0.78, 0, 'inQuad']]);
      J.thighN.rotation.z = 0.15 + 0.55 * crouch + 0.6 * tuck; J.shinN.rotation.z = -0.1 - 1.0 * crouch - 1.0 * tuck;
      J.thighF.rotation.z = -0.1 + 0.55 * crouch + 0.35 * tuck; J.shinF.rotation.z = -0.1 - 1.0 * crouch - 0.85 * tuck;
      J.footN.rotation.z = -(J.thighN.rotation.z + J.shinN.rotation.z); J.footF.rotation.z = -(J.thighF.rotation.z + J.shinF.rotation.z);
      J.torso.rotation.z = -0.07 - 0.35 * crouch + 0.1 * tuck;
      const swing = keys(h, [[0, 0], [0.24, -1, 'inOutSine'], [0.4, 1.2, 'outCubic'], [0.78, 0.6], [0.9, -0.2, 'outQuad'], [1, 0]]);
      J.armN.rotation.z = 0.9 * swing; J.foreN.rotation.z = 0.3 + 0.3 * Math.abs(swing);
    }
    groundPuppet(P);
    if (actor.mode === 'walk') {
      // foot lock: the stance foot stays planted, the body moves over it (no sliding)
      const key = stance === 'N' ? 'footN.sole' : 'footF.sole';
      const sx = P.markerLocal(key).x;
      if (actor.stance === stance && actor.lastStanceX !== null) actor.x += -(sx - actor.lastStanceX) * actor.facing;
      else if (actor.stance !== null) { (groundAt(actor.x, actor.z) < 0 ? SFX.stepWet : SFX.stepDry)(); }
      actor.stance = stance; actor.lastStanceX = sx;
    }
  } else if (actor.mode === 'plant') {
    posePlantSide(P, actor.plantK);
    groundPuppet(P);
    const targetLocal = { x: 0.55, y: PADDY.waterY - PADDY.mudY - 0.01 }; // hand dips just under the water surface
    const r = plantReach(P, actor.plantK, targetLocal);
    if (r.planted && !actor.planted) {
      actor.planted = true;
      const tip = P.worldOf('handN.tip');
      world.plantSeedling(new THREE.Vector3(tip.x, 0, actor.z - 0.02), t);
      SFX.plant();
    }
    P.joints.pinch.visible = actor.plantK > 0.22 && actor.plantK < 0.5;
    // step backwards after each seedling (tandur = mundur)
    if (actor.plantK > 0.72) {
      const s = (actor.plantK - 0.72) / 0.28;
      // eased step back (slow-in / slow-out): move by the change of an eased offset
      const off = ease.inOutCubic(s) * 0.26;
      actor.x -= (off - (actor.stepOff || 0)) * actor.facing; actor.stepOff = off;
      P.joints.thighF.rotation.z += keys(s, [[0, 0], [0.45, -0.35, 'outQuad'], [1, 0, 'inOutSine']]);
      P.joints.shinF.rotation.z += keys(s, [[0, 0], [0.45, -0.4, 'outQuad'], [1, 0, 'inOutSine']]);
      if (!actor.stepSfx && s > 0.5) { SFX.stepWet(); actor.stepSfx = true; }
    }
  }
  blend[view].apply(dt);
  groundPuppet(P);
  lagJoints(P, view, dt);
  P.joints.bundle && (P.joints.bundle.visible = darmo.view === 'side' && actor.carry);
  P.redraw();

  // world placement
  let y = groundAt(actor.x, actor.z);
  if (actor.mode === 'hop') {
    // ballistic arc only between take-off (0.3) and touch-down (0.8); still before and after
    const u = Math.min(1, Math.max(0, (actor.hopT - 0.3) / 0.5));
    actor.z = THREE.MathUtils.lerp(actor.hopFrom.z, actor.hopTo.z, ease.inOutSine(u));
    y = THREE.MathUtils.lerp(actor.hopFrom.y, actor.hopTo.y, u) + 4 * u * (1 - u) * 0.38;
    if (u > 0 && u < 0.5) squash.stretch(0.1); else squash.release();
  }
  squash.update(dt);
  actor.y = y;
  darmo.root.position.set(actor.x, actor.y, actor.z);
  const surf = Math.max(groundAt(actor.x, actor.z), PADDY.waterY) + 0.004;
  const lift = Math.max(0, actor.y - groundAt(actor.x, actor.z));
  darmoBlob.position.set(actor.x + (actor.mode === 'plant' ? 0.12 * actor.facing : 0), surf, actor.z);
  darmoBlob.scale.setScalar(Math.max(0.45, 1 - lift * 1.4) * (actor.mode === 'plant' ? 1.35 : 1));
  darmoBlob.material.opacity = 0.6 * Math.max(0.3, 1 - lift * 1.6);
  // face the camera a little so the paper never shows its edge (unless spinning to show thickness)
  if (t < actor.spinUntil) darmo.root.rotation.y += dt * 1.6;
  else {
    const camYaw = Math.atan2(camera.position.x - actor.x, camera.position.z - actor.z);
    const want = THREE.MathUtils.clamp(camYaw, -0.6, 0.6);
    darmo.root.rotation.y += (want - darmo.root.rotation.y) * Math.min(1, dt * 4);
  }
}
const PLANT_PERIOD = 1.9;

/* ------------------------------ demo timeline ------------------------------ */
const captionLog = []; // film captions with their times (exported as .srt next to the MP4)
const say = (txt) => { captionLog.push({ t: clockT, text: txt }); const b = document.getElementById('bubble'); b.textContent = txt; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); };
const STEPS = [
  { id: 'walk', enter() { Object.assign(actor, { x: -3.4, walkFrom: -3.4, walkTo: 3.4, z: PADDY.dikeZ, mode: 'walk', carry: true, stance: null }); world.clearSeedlings(); darmo.setView('side'); actor.facing = 1; say('Pak Darmo berjalan di pematang…'); },
    run() { return actor.x >= 3.4; } },
  { id: 'greet', enter() { actor.mode = 'wave'; setView('front'); actor.talkUntil = clockT + 2.4; say('"Ayo, kita tanam padi!"'); }, dur: 3.0 },
  { id: 'hop', enter() { setView('side', 1); actor.mode = 'hop'; actor.hopT = 0; actor.landed = false; actor.hopFrom = { z: actor.z, y: PADDY.dikeTop }; actor.hopTo = { z: -0.25, y: PADDY.mudY }; SFX.hop(); say('Turun ke petak sawah'); },
    run(dt) {
      actor.hopT = Math.min(1, actor.hopT + dt / 1.25);
      if (!actor.landed && actor.hopT >= 0.8) { actor.landed = true; SFX.splash(); squash.impact(0.2); }
      return actor.hopT >= 1;
    } },
  { id: 'plant', enter() { actor.mode = 'plant'; actor.plantK = 0; actor.plantsDone = 0; actor.planted = false; say('Menanam mundur: tandur = "tanam mundur"'); },
    run(dt) {
      actor.plantK += dt / PLANT_PERIOD;
      if (actor.plantK >= 1) { actor.plantK -= 1; actor.planted = false; actor.stepSfx = false; actor.stepOff = 0; actor.plantsDone++; }
      return actor.plantsDone >= 7;
    } },
  { id: 'proud', enter() { actor.mode = 'wave'; setView('front'); actor.talkUntil = clockT + 2; say('"Rapi kan? Jajar legowo!"'); }, dur: 3.2 },
];
let stepIdx = 0, stepT = 0, clockT = 0, demoOn = true;
let filmEnd = null; // film time the last step finished (film mode holds the last pose instead of looping)
function startStep(i) { stepIdx = i % STEPS.length; stepT = 0; STEPS[stepIdx].enter(); }
function runTimeline(dt) {
  if (!demoOn) return;
  stepT += dt;
  const s = STEPS[stepIdx];
  if (!LAB && filmEnd !== null) { if (s.run) s.run(dt); return; }
  const done = s.run ? s.run(dt) : stepT >= s.dur;
  if (done) { if (!LAB && stepIdx === STEPS.length - 1) filmEnd = clockT; else startStep(stepIdx + 1); }
}

/* ------------------------------ camera ------------------------------ */
const camTarget = new THREE.Vector3(), camPos = new THREE.Vector3();
// film opening: a slow crane down from a wide establishing view, then the follow camera takes over
const INTRO = { dur: 2.6, from: new THREE.Vector3(-6.5, 4.2, 10.5), to: new THREE.Vector3(-2.3, 1.9, 6.4) };
function autoCamera(dt) {
  if (!LAB && clockT < INTRO.dur) {
    const k = ease.inOutCubic(clockT / INTRO.dur), wide = camera.aspect < 1 ? 1.35 : 1;
    camera.position.lerpVectors(INTRO.from, INTRO.to, k).multiplyScalar(1).sub(new THREE.Vector3(actor.x, 0, actor.z)).multiplyScalar(wide).add(new THREE.Vector3(actor.x, 0, actor.z));
    camTarget.set(actor.x + 0.4 * (1 - k), actor.y + 0.85, actor.z); controls.target.copy(camTarget); camera.lookAt(camTarget);
    return;
  }
  const portrait = camera.aspect < 1;
  const k = portrait ? 1.45 : 1;
  const plant = actor.mode === 'plant';
  const off = plant ? new THREE.Vector3(0.55, 1.0, 3.7) : new THREE.Vector3(1.1, 1.0, 4.4);
  // plant: frame the bowing body + the hands + the fresh row in front of him
  const want = new THREE.Vector3(actor.x + (plant ? 0.3 * actor.facing : 0), actor.y + (plant ? 0.55 : 0.85), actor.z);
  camTarget.lerp(want, Math.min(1, dt * 3));
  if (userCamUntil !== Infinity) controls.target.copy(camTarget);
  if (!LAB || performance.now() > userCamUntil) {
    camPos.copy(want).add(off.multiplyScalar(k * (LAB ? 1 : camFrame.zoom)));
    camera.position.lerp(camPos, Math.min(1, dt * 2));
  }
}

/* ------------------------------ collision QA (live) ------------------------------ */
const hud = document.getElementById('hud');
const box = new THREE.Box3();
let hitLog = new Set(), fpsAcc = 0, fpsN = 0, fps = 60;
function collisionCheck() {
  box.setFromObject(darmo.active().root);
  const hits = [];
  for (const o of world.obstacles) if (box.intersectsBox(o.box)) hits.push(o.name);
  // rice is ~0.55 m tall: test it against the LOWER body only (hips + legs). A top-down check of the
  // whole body flagged the wide hat brim floating far above the rice tips as a collision.
  const J = darmo.active().joints, b = new THREE.Box3();
  for (const n of ['thighN', 'thighF']) if (J[n]) b.union(new THREE.Box3().setFromObject(J[n])); // thigh->shin->foot chain
  for (const m of J.hips.children) if (m.isMesh) b.union(new THREE.Box3().setFromObject(m));      // hips' own meshes only (not torso/head/hat)
  b.expandByScalar(-0.04);
  let riceHit = 0;
  for (const p of world.rice) if (p.x > b.min.x - 0.08 && p.x < b.max.x + 0.08 && p.z > b.min.z - 0.08 && p.z < b.max.z + 0.08) riceHit++;
  if (riceHit) hits.push(`padi×${riceHit}`);
  hits.forEach((h) => { if (!hitLog.has(h)) (window.__hitInfo = window.__hitInfo || []).push({ h, t: +clockT.toFixed(2), step: STEPS[stepIdx].id, x: +actor.x.toFixed(2), z: +actor.z.toFixed(2), mode: actor.mode, view: darmo.view, box: [b.min.toArray().map((v) => +v.toFixed(2)), b.max.toArray().map((v) => +v.toFixed(2))], rice: world.rice.filter((p) => p.x > b.min.x - 0.08 && p.x < b.max.x + 0.08 && p.z > b.min.z - 0.08 && p.z < b.max.z + 0.08).map((p) => [+p.x.toFixed(2), +p.z.toFixed(2)]) }); hitLog.add(h); });
  return hits;
}

/* ------------------------------ UI ------------------------------ */
const LIGHT_SAY = { day: 'Siang: cahaya hangat, bayangan ungu', dusk: 'Senja: sinar rendah & rim oranye', night: 'Malam: lentera di belakang, rim menyala' };
for (const [id, preset] of [['dayBtn', 'day'], ['duskBtn', 'dusk'], ['nightBtn', 'night']]) {
  document.getElementById(id).onclick = () => { audio(); kit.apply(preset); say(LIGHT_SAY[preset]); document.querySelectorAll('.light').forEach((b) => b.classList.toggle('on', b.id === id)); };
}
window.__light = (preset) => { kit.apply(preset, true); kit.update(1); kit.render(); };
document.getElementById('demoBtn').onclick = () => { audio(); demoOn = true; startStep(0); userCamUntil = 0; };
document.getElementById('waveBtn').onclick = () => { audio(); demoOn = false; actor.mode = 'wave'; setView('front'); actor.talkUntil = clockT + 2.5; say('"Halo! Saya Pak Darmo."'); };
document.getElementById('spinBtn').onclick = () => { audio(); actor.spinUntil = clockT + 4; say('Lihat: badannya tipis seperti kertas tebal'); };
document.getElementById('plantBtn').onclick = () => { audio(); demoOn = true; Object.assign(actor, { x: 3.4, z: -0.25 }); darmo.setView('side'); actor.facing = 1; startStep(3); };
const styleBtn = document.getElementById('styleBtn');
const syncStyleUI = () => { styleBtn.textContent = style === 'real' ? '🧍 Detail' : style === '3d' ? '🧊 3D' : '📄 Kertas'; document.getElementById('thickRow').style.display = style === 'paper' ? '' : 'none'; };
const lookBtn = document.getElementById('lookBtn');
const syncLookUI = () => { lookBtn.textContent = look.mode === 'realistic' ? '📷 Realistis' : '🎨 Kartun'; lookBtn.classList.toggle('on', look.mode === 'realistic'); };
function setLook(mode, instant = false) {
  // realistic look -> detailed sculpted model; cartoon look -> toon 3D (paper drawings belong to the cartoon look)
  if (mode === 'realistic' && style !== 'real') { setStyle('real'); syncStyleUI(); }
  if (mode !== 'realistic' && style === 'real') { setStyle('3d'); syncStyleUI(); }
  look.set(mode, instant); syncLookUI();
}
lookBtn.onclick = () => { audio(); setLook(look.mode === 'realistic' ? 'toon' : 'realistic'); say(look.mode === 'realistic' ? 'Shading realistis: PBR, cahaya langit, AO' : 'Shading kartun: cel + garis tinta'); };
window.__look = (m) => { setLook(m, true); kit.update(0.016); kit.render(); };
if (new URLSearchParams(location.search).get('render') === 'realistic') setLook('realistic', true);
styleBtn.onclick = () => { audio(); if (look.mode === 'realistic') { setStyle(style === 'real' ? '3d' : 'real'); syncStyleUI(); say(style === 'real' ? 'Model detail (realistis)' : 'Model 3D sederhana'); return; } setStyle(style === '3d' ? 'paper' : '3d'); syncStyleUI(); say(style === '3d' ? 'Gaya 3D penuh — rig & gerakan sama' : 'Gaya boneka kertas 2.5D'); };
syncStyleUI();
window.__style = (s) => { setStyle(s); syncStyleUI(); };
const sndBtn = document.getElementById('sndBtn');
sndBtn.onclick = () => { audio(); soundOn = !soundOn; sndBtn.textContent = soundOn ? '🔊' : '🔇'; };
const thick = document.getElementById('thick'), thickVal = document.getElementById('thickVal');
thick.oninput = () => { const t = Number(thick.value) / 100; darmo.setThickness(t); thickVal.textContent = `${(t * 100).toFixed(1)} cm`; };
window.addEventListener('pointerdown', () => audio(), { once: true });

/* ------------------------------ caption-safe framing (film) ------------------------------ */
// The camera operator keeps Pak Darmo inside the zone the captions never use: a lens shift moves him
// up/down in the frame, a slow dolly backs off when he is too tall for the zone. Part of the simulation,
// so it is deterministic (same framing in the preview and the MP4).
const SUBJECT_ZONE = { portrait: [0.1, 0.665], landscape: [0.05, 0.79], square: [0.05, 0.71] };
const camFrame = { shift: 0, zoom: 1 };
function frameForCaptions(dt) {
  if (LAB) return;
  const [top, bottom] = SUBJECT_ZONE[stage.dataset.orient || 'portrait'];
  camera.setViewOffset(stageW, stageH, 0, camFrame.shift * stageH, stageW, stageH); // full size = stage: setViewOffset also sets camera.aspect (1,1 would force a square)
  camera.updateMatrixWorld(); darmo.root.updateMatrixWorld(true);
  const r = screenRect(darmo.active().root, camera, 0.01);
  if (!r) return;
  const h = r.y1 - r.y0, room = bottom - top;
  if (h > room) camFrame.zoom = Math.min(2.4, camFrame.zoom + (h / room - 1) * Math.min(1, dt * 2));      // too tall: back off
  else if (h < room * 0.8 && camFrame.zoom > 1) camFrame.zoom = Math.max(1, camFrame.zoom - (1 - h / room) * Math.min(1, dt * 0.6));
  const err = r.y1 > bottom ? r.y1 - bottom : r.y0 < top ? r.y0 - top : 0;                          // >0: too low -> move image up
  camFrame.shift = THREE.MathUtils.clamp(camFrame.shift + err * Math.min(1, dt * 6), -0.3, 0.3);
  camera.setViewOffset(stageW, stageH, 0, camFrame.shift * stageH, stageW, stageH); // full size = stage: setViewOffset also sets camera.aspect (1,1 would force a square)
}

/* ------------------------------ simulation step (shared by lab loop and film clock) ------------------------------ */
let chirpAt = 3, rng = seededRandom(7), hudLast = '';
function simStep(dt) {
  clockT += dt; tick(clockT);
  runTimeline(dt);
  updateActor(clockT, dt);
  blur.update(dt);
  world.update(clockT);
  autoCamera(dt);
  if (LAB) controls.update(); else { camera.lookAt(controls.target); frameForCaptions(dt); }
  kit.update(dt);
  if (clockT > chirpAt) { SFX.chirp(); chirpAt = clockT + 3 + rng() * 5; } // seeded: same chirps every run
}
// caption slot per caption (planned so no caption covers Pak Darmo; see src/three/caption_layout.js)
let captionPlan = [];
function planCaptions() {
  const slots = CAPTION_SLOTS[stage.dataset.orient || 'portrait'], bubble = document.getElementById('bubble');
  const sw = stage.clientWidth || 1, sh = stage.clientHeight || 1, acc = [];
  let size = null, last = -1, n = 0;
  resetFilm();
  while (clockT < film.duration) {
    simStep(film.dt);
    const i = captionLog.length - 1; if (i < 0 || (++n % 2 && i === last)) continue; // every 2nd step is plenty
    if (i !== last) { last = i; size = [bubble.offsetWidth / sw, bubble.offsetHeight / sh]; acc[i] = slots.map(() => ({ sum: 0, max: 0, n: 0 })); }
    darmo.root.updateMatrixWorld(true); camera.updateMatrixWorld();
    const subj = screenRect(darmo.active().root, camera);
    slots.forEach((sl, k) => { const c = coverage(slotRect(sl, size[0], size[1]), subj); const a = acc[i][k]; a.sum += c; a.n++; a.max = Math.max(a.max, c); });
  }
  captionPlan = acc.map((a) => { let best = 0, bs = Infinity; a.forEach((x, k) => { const sc = x.max + x.sum / Math.max(1, x.n) + k * 1e-3; if (sc < bs) { bs = sc; best = k; } }); return slots[best]; });
  window.__captionQA = acc.map((a, i) => ({ t: +captionLog[i].t.toFixed(2), text: captionLog[i].text, slot: captionPlan[i].id, cover: +a[slots.indexOf(captionPlan[i])].max.toFixed(3) }));
}
function renderFrame() {
  const ci = captionLog.length - 1;
  if (!LAB && ci >= 0 && captionPlan[ci]) applySlot(document.getElementById('bubble'), captionPlan[ci]);
  kit.render();
  const hits = collisionCheck();
  if (LAB) {
    const hudText = `${hits.length ? `⚠️ Tabrakan: ${hits.join(', ')}` : '✅ Tanpa tabrakan'} · ${fps} fps · Q${governor.level}`;
    if (hudText !== hudLast) { hud.innerHTML = hudText; hud.classList.toggle('bad', hits.length > 0); hudLast = hudText; } // no DOM churn every frame
  }
  window.__state = { t: clockT, step: STEPS[stepIdx].id, x: actor.x, hits: [...hitLog], seedlings: world.seedlingPositions().length };
}
// back to t = 0: actor, springs, pose blending, blur history, seedlings, camera, captions, sounds
function resetFilm() {
  camFrame.shift = 0; camFrame.zoom = 1; if (!LAB) camera.clearViewOffset();
  clockT = 0; filmEnd = null; chirpAt = 3; rng = seededRandom(7); soundLog.length = 0; captionLog.length = 0; hitLog = new Set(); window.__hitInfo = [];
  for (const k of Object.keys(actor)) delete actor[k];
  Object.assign(actor, freshActor());
  for (const P of darmo.is3D ? [darmo.side] : [darmo.front, darmo.side]) { restPose(P); P.joints.hips.position.y = P.joints.hips.userData.rest.y; }
  darmo.setView('side'); darmo.root.rotation.set(0, 0, 0); darmo.root.scale.set(1, 1, 1);
  darmo.flipper.rotation.set(0, darmo.is3D ? yaw3D('side', 1) : 0, 0);
  makeBlenders(); springs = { front: {}, side: {} };
  squash = new SquashStretch(darmo.root, { freq: 3.2, damping: 0.32 }); blur.reset();
  world.clearSeedlings(); world.update(0);
  stepIdx = 0; stepT = 0; demoOn = true; startStep(0);
  camera.position.copy(INTRO.from); camTarget.set(actor.x, 1, actor.z); controls.target.copy(camTarget);
  autoCamera(0); camera.lookAt(controls.target);
}

/* ------------------------------ loop ------------------------------ */
startStep(0);
camera.position.set(-2.3, 1.9, 6.4); camTarget.set(actor.x, 1, actor.z);
const startLight = Q.get('light'); if (['day', 'dusk', 'night'].includes(startLight)) { kit.apply(startLight, true); document.querySelectorAll('.light').forEach((b) => b.classList.toggle('on', b.id === startLight + 'Btn')); }
if (Q.get('look') === 'realistic') setLook('realistic', true);

if (LAB) {
  let last = performance.now();
  const frame = (now) => {
    if (window.__frozen) { last = now; requestAnimationFrame(frame); return; } // QA: hold the frame for screenshots
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    simStep(dt); renderFrame();
    if (!qParam) governor.frame(dt);
    fpsAcc += dt; fpsN++; if (fpsAcc > 0.5) { fps = Math.round(fpsN / fpsAcc); fpsAcc = 0; fpsN = 0; }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
} else {
  // FILM: one deterministic clock drives the preview and the MP4 render
  if (CAPTURE) governor.force(0);
  const CHAPTERS = [{ t: 0, label: 'Berjalan di pematang' }];
  film = createFilm({ duration: 120, fps: Number(Q.get('fps')) || 30, reset: resetFilm, step: (dt) => simStep(dt), render: renderFrame, onTime: (t) => ui && ui.update && ui.update(t) });
  // measure the story length once (the steps decide it: walk until the end of the dike, 7 seedlings, …)
  const STEP_LABEL = { walk: 'Berjalan di pematang', greet: 'Menyapa penonton', hop: 'Turun ke sawah', plant: 'Menanam mundur (tandur)', proud: 'Penutup' };
  let prev = null;
  const probe = (dt) => { simStep(dt); if (STEPS[stepIdx].id !== prev) { prev = STEPS[stepIdx].id; if (clockT > 0.01) CHAPTERS.push({ t: +clockT.toFixed(2), label: STEP_LABEL[prev] || prev }); } };
  const t0 = performance.now();
  resetFilm(); while (filmEnd === null && clockT < 120) probe(film.dt);
  film.duration = Math.ceil(((filmEnd ?? clockT) + 0.8) * film.fps) / film.fps; // short hold on the last pose
  window.__filmMeasureMs = Math.round(performance.now() - t0);
  var ui = createFilmUI({ film, stage, format: Q.get('format') || '9x16', chapters: CHAPTERS, capture: CAPTURE,
    onResize: (w, h) => { stageW = w; stageH = h; resize(); if (window.__filmReady) { const keep = film.t; planCaptions(); film.restart(); film.seek(keep); } } });
  planCaptions(); film.restart(); film.seek(Number(Q.get('t')) || 0);
  window.__soundtrack = async () => { const keep = film.t; film.seek(film.duration); const ev = soundLog.slice(); film.seek(keep); return renderSoundtrack(ev, SYNTH, film.duration); };
  window.__liveCover = () => { const b = document.getElementById('bubble').getBoundingClientRect(), r = stage.getBoundingClientRect();
    darmo.root.updateMatrixWorld(true); camera.updateMatrixWorld();
    return coverage({ x0: (b.left - r.left) / r.width, x1: (b.right - r.left) / r.width, y0: (b.top - r.top) / r.height, y1: (b.bottom - r.top) / r.height }, screenRect(darmo.active().root, camera)); };
  window.__captions = () => { const keep = film.t; film.seek(film.duration); const c = captionLog.slice(); film.seek(keep); return c; };
  window.__filmReady = true;
  const loop = (now) => { if (film.playing) { film.tick(now); if (!qParam) governor.frame(1 / 60); } requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
  window.addEventListener('pointerdown', () => audio());
}

// test hook: jump the demo to a step and advance simulated time deterministically
window.__cam = (pos, tgt) => { userCamUntil = Infinity; camera.position.set(...pos); controls.target.set(...tgt); camTarget.set(...tgt); controls.update(); kit.update(0.016); kit.render(); };
window.__reach = () => { const P = darmo.active(); const tip = P.markerLocal('handN.tip'); const sh = P.root.worldToLocal(P.joints.armN.getWorldPosition(new THREE.Vector3())); return { tip: tip.toArray(), shoulder: sh.toArray(), k: actor.plantK }; };
window.__debug = () => {
  const P = darmo.active(); const b = new THREE.Box3().setFromObject(P.root);
  return { root: darmo.root.position.toArray(), hipsY: P.joints.hips.position.y, view: darmo.view, box: [b.min.toArray(), b.max.toArray()],
    cam: camera.position.toArray(), tgt: controls.target.toArray(), markers: Object.keys(P.markers), visible: P.root.visible,
    bad: Object.entries(P.meshes).filter(([n, m]) => { const a = m.geometry.attributes.position.array; return a.some(Number.isNaN) || !m.geometry.boundingBox || Number.isNaN(m.geometry.boundingBox.min.x); }).map(([n, m]) => n + ':' + m.geometry.attributes.position.count + ':' + JSON.stringify(m.geometry.boundingBox)),
    mw: (P.root.updateMatrixWorld(true), [darmo.root.matrixWorld.elements.slice(12), darmo.flipper.matrixWorld.elements.slice(0,4), P.meshes.torso.matrixWorld.elements.slice(12)]), rootRot: darmo.root.rotation.toArray(), flipRot: darmo.flipper.rotation.toArray(),
    counts: Object.entries(P.meshes).map(([n, m]) => n + ':' + m.geometry.attributes.position.count + ':' + JSON.stringify(m.geometry.userData.dbg)).slice(0,4),
    nanJoint: Object.entries(P.joints).filter(([n, j]) => [j.position.x, j.position.y, j.position.z, j.rotation.z].some(Number.isNaN)).map(([n]) => n), flip: darmo.flipper.scale.toArray() };
};
window.__advance = (sec, fromStep) => {
  if (fromStep != null) {
    const i = STEPS.findIndex((s) => s.id === fromStep);
    if (fromStep === 'plant') Object.assign(actor, { x: 3.4, z: -0.25 }), darmo.setView('side'), actor.facing = 1;
    if (fromStep === 'greet') Object.assign(actor, { x: 3.4, z: PADDY.dikeZ, mode: 'walk' });
    startStep(i);
  }
  const step = 1 / 60;
  for (let s = 0; s < sec; s += step) simStep(step);
  controls.update(); kit.render();
  window.__state = { t: clockT, step: STEPS[stepIdx].id, x: actor.x, hits: [...hitLog], seedlings: world.seedlingPositions().length };
  return window.__state;
};
