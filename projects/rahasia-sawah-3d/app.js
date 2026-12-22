// Film: Rahasia Sawah Pak Darmo (three.js, narasi penuh). Pratinjau HTML = sumber MP4 (SKILL.md Workflow 4).
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import fontUrl from '../../src/assets/fonts/baloo2-800-latin.woff2';
import { tick, contactShadow, enableShadows, toon } from '../../src/three/toon_kit.js';
import { createLightKit } from '../../src/three/light_kit.js';
import { createRenderStyle } from '../../src/three/render_style.js';
import { createPerfGovernor } from '../../src/three/optimize.js';
import { createFilm, renderSoundtrack, seededRandom } from '../../src/three/film.js';
import { createFilmUI } from '../../src/three/film_ui.js';
import { screenRect, coverage } from '../../src/three/caption_layout.js';
import { createRicePlot, createWaterControl, legowoCorridorGuides } from '../../src/assets/environments/rice_plot.js';
import * as Props from '../../src/assets/props/farm_props.js';
import timings from './assets/timings.json';
import story from '../padi-subur/storyboard.json';
import narrationUrl from './assets/narasi.mp3';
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
// FILM only (deterministic, segment per scene). ?capture=1&format=... is used by scripts/render_three.mjs
const Q = new URLSearchParams(location.search);
const LAB = false;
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

const world = buildPaddyToon(scene, { riceL: false, bundles: false });
// character style: 'paper' (2.5D puppet) or '3d' (full 3D toon) — same rig, same motion
let style = ['paper', 'real'].includes(Q.get('style')) ? Q.get('style') : '3d';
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
  style = next; darmo = createDarmo({ style, thickness: 0.026 });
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
  } else if (actor.mode === 'stand') {
    restPose(P);
    P.joints.torso.rotation.z += 0.015 * Math.sin(t * 1.7); // breathing
    groundPuppet(P);
  } else if (actor.mode === 'plant') {
    posePlantSide(P, actor.plantK);
    groundPuppet(P);
    const targetLocal = { x: 0.55, y: PADDY.waterY - PADDY.mudY - 0.01 }; // hand dips just under the water surface
    const r = plantReach(P, actor.plantK, targetLocal);
    if (r.planted && !actor.planted) {
      actor.planted = true;
      const tip = P.worldOf('handN.tip');
      if (actor.onReach) actor.onReach(tip, t); else world.plantSeedling(new THREE.Vector3(tip.x, 0, actor.z - 0.02), t);
      SFX.plant();
    }
    P.joints.pinch.visible = !actor.noPinch && actor.plantK > 0.22 && actor.plantK < 0.5;
    // step backwards after each seedling (tandur = mundur)
    if (actor.plantK > 0.72 && !actor.noStepBack) {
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

/* =====================================================================================
 *  FILM: scenes driven by the narration (timings.json: one span per scene, word timings)
 * ===================================================================================== */
let clockT = 0;
const SPANS = timings.spans, TOTAL = timings.total;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const norm = (w) => w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
/** absolute time of the first word of scene k that starts with `prefix` (falls back to the scene start) */
function wt(k, prefix, nth = 0) {
  const ws = SPANS[k].words.filter((w) => norm(w.word).startsWith(norm(prefix)));
  return ws[nth] ? ws[nth].start : SPANS[k].start;
}
/** absolute time of the nth word of scene k that is exactly `word` */
function wtx(k, word, nth = 0) {
  const ws = SPANS[k].words.filter((w) => norm(w.word) === norm(word));
  return ws[nth] ? ws[nth].start : SPANS[k].start;
}

/* ------------------------------ captions: narration words, 3-word groups, active word highlighted ------------------------------ */
function captionWords(words) {
  const rules = (story.captionReplace || []).map(([from, to]) => [from.split(/\s+/), to]);
  const out = [];
  for (let i = 0; i < words.length; i++) {
    const hit = rules.find(([seq]) => seq.every((w, k) => words[i + k] && words[i + k].word.toLowerCase() === w.toLowerCase()));
    if (hit) { out.push({ word: hit[1], start: words[i].start, end: words[i + hit[0].length - 1].end }); i += hit[0].length - 1; } else out.push(words[i]);
  }
  return out;
}
function groupWords(words) {
  const groups = []; let cur = null, chars = 0;
  const endS = (w) => /[.!?]["”']?$|\.\.\.$/.test(w.word);
  words.forEach((w, i) => {
    const len = w.word.length;
    if (!cur || cur.words.length >= 3 || chars + len + 1 > 20 || (i > 0 && endS(words[i - 1]))) { cur = { words: [] }; groups.push(cur); chars = 0; }
    cur.words.push(w); chars += len + 1;
  });
  groups.forEach((g) => { g.start = g.words[0].start - 0.04; });
  groups.forEach((g, i) => { g.end = groups[i + 1] ? groups[i + 1].start : g.words[g.words.length - 1].end + 0.5; });
  return groups;
}
const CAPS = SPANS.map((sp) => groupWords(captionWords(sp.words)));

/* ------------------------------ plots, water, props ------------------------------ */
const plotR = createRicePlot(scene, PADDY.plotR, { pattern: 'legowo', seed: 31, keepClear: (x, z) => x < 0.5 || z > 0.32 });
const plotL = createRicePlot(scene, PADDY.plotL, { pattern: 'dense', seed: 47, keepClear: (x, z) => x > -0.5 || z > 0.32 });
const waterR = createWaterControl(world.waters[0], { mudRect: PADDY.plotR });
const waterL = createWaterControl(world.waters[1], { mudRect: PADDY.plotL });
enableShadows(plotR.group); enableShadows(plotL.group);
const guides = legowoCorridorGuides(plotR); scene.add(guides.group || guides);

/* legowo explainer: coloured strips over two planted rows + the empty corridor, sun shafts down the corridor */
const COR = plotR.corridors, SP = COR.length > 1 ? (COR[1] - COR[0]) / 3 : 0.25;
const C_MID = COR.reduce((a, b) => (Math.abs(b - 2.4) < Math.abs(a - 2.4) ? b : a), COR[0]);
const HL = new THREE.Group(); scene.add(HL);
const HL_Z0 = -3.4, HL_Z1 = 0.32;
function strip(x, color, kind) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(SP * 0.86, HL_Z1 - HL_Z0), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, PADDY.waterY + 0.014, (HL_Z0 + HL_Z1) / 2); m.renderOrder = 5; m.userData.kind = kind; HL.add(m); return m;
}
for (const c of [C_MID, C_MID + 3 * SP]) { strip(c - 2 * SP, '#5dff4a', 'row'); strip(c - SP, '#5dff4a', 'row'); strip(c, '#ffe14a', 'cor'); }
const shaftTex = (() => { const cv = document.createElement('canvas'); cv.width = 8; cv.height = 128; const g = cv.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 128);
  gr.addColorStop(0, 'rgba(255,240,170,0)'); gr.addColorStop(0.35, 'rgba(255,240,170,0.9)'); gr.addColorStop(1, 'rgba(255,240,170,0.15)'); g.fillStyle = gr; g.fillRect(0, 0, 8, 128); return new THREE.CanvasTexture(cv); })();
const SHAFTS = new THREE.Group(); scene.add(SHAFTS);
for (const c of [C_MID, C_MID + 3 * SP]) for (let i = 0; i < 4; i++) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(SP * 0.8, 1.9), new THREE.MeshBasicMaterial({ map: shaftTex, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  m.position.set(c + 0.28, 0.95, -0.4 - i * 0.8); m.rotation.z = -0.3; m.renderOrder = 6; SHAFTS.add(m);
}
function setExplainers(rows = 0, cor = 0, shafts = 0, t = 0) {
  HL.visible = rows + cor > 0;
  for (const m of HL.children) m.material.opacity = (m.userData.kind === 'row' ? rows : cor) * (0.42 + 0.12 * Math.sin(t * 4));
  SHAFTS.visible = shafts > 0;
  SHAFTS.children.forEach((m, i) => { m.material.opacity = shafts * (0.55 + 0.25 * Math.sin(t * 2 + i)); });
}
/** clump nearest to (x, z) on Darmo's plot (for the 2–3 seedlings close-up) */
const nearestClump = (x, z) => plotR.positions.reduce((a, p) => (Math.hypot(p.x - x, p.z - z) < Math.hypot(a.x - x, a.z - z) ? p : a), plotR.positions[0]);
const CLUMP = nearestClump(C_MID - SP, -0.35);

/* fertilizer sacks on the dike: one per stage, hop when the narration names them */
const FERT = [
  { name: 'Pupuk kandang', body: '#8a6a45', band: '#5b4127', grain: '#6b4423' },
  { name: 'Urea', body: '#f4f4ef', band: '#2f6fd6', grain: '#ffffff' },
  { name: 'SP-36 + KCl', body: '#c9d0d6', band: '#d9483b', grain: '#e58b7a' },
];
const SACKS = new THREE.Group(); SACKS.visible = false; scene.add(SACKS);
FERT.forEach((f, i) => {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.125, 0.3, 14), toon(f.body)); body.scale.z = 0.72; body.position.y = 0.15;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.113, 0.119, 0.07, 14), toon(f.band)); band.scale.z = 0.74; band.position.y = 0.15;
  const neck = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.08, 10), toon(f.body)); neck.position.y = 0.34; neck.rotation.x = Math.PI;
  const pile = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), toon(f.grain)); pile.position.y = 0.3; pile.scale.y = 0.45;
  g.add(body, band, neck, pile); enableShadows(g);
  g.scale.setScalar(1.35); const x = 1.55 + i * 0.42; g.position.set(x, groundAt(x, PADDY.dikeZ + 0.12), PADDY.dikeZ + 0.12); g.userData.y0 = g.position.y; SACKS.add(g);
});

const PROPS = {};
function prop(name, obj, place) { PROPS[name] = obj; if (place) place(obj.group); obj.group.visible = false; scene.add(obj.group); return obj; }
const onGround = (g, x, z, dy = 0) => g.position.set(x, groundAt(x, z) + dy, z);
prop('basin', Props.createSeedBasin(), (g) => onGround(g, 2.55, PADDY.dikeZ + 0.05));
prop('seedbed', Props.createSeedbed(), (g) => onGround(g, 1.7, 2.05));
prop('tractor', Props.createHandTractor());
prop('clods', Props.createClodField(PADDY.plotR, { seed: 5 }));
prop('sheaves', Props.createRiceSheaves(8, { seed: 3 }), (g) => onGround(g, 1.2, PADDY.dikeZ + 0.05));
prop('tank', Props.createSprayerTank(), (g) => onGround(g, 1.75, PADDY.dikeZ + 0.12));
prop('dragonflies', Props.createDragonflies(7, { x0: 0.8, x1: 5.5, y0: 0.5, y1: 1.6, z0: -3, z1: 0.6 }, { seed: 9 }));
prop('webs', Props.createSpiderWebs([[1.25, 0.3, 0.15], [2.45, 0.34, -0.05], [3.6, 0.32, 0.12]], { seed: 4 }));
prop('rain', Props.createRain({ x0: -7, x1: 7, y0: 0, y1: 6, z0: -6, z1: 5 }));
prop('pellets', Props.createPelletThrow({ perBurst: 90, maxBursts: 4, size: 0.055 }));
prop('mist', Props.createMist());
prop('swarm', Props.createSwarm({ x0: -5.6, x1: -0.8, y0: 0.15, y1: 1.1, z0: -3.6, z1: 0.3 }, { count: 260, seed: 12, color: '#8a5a2b' }));
prop('sparkle', Props.createSparkle({ x0: 0.5, x1: 6, y0: 0.4, y1: 2.2, z0: -4.2, z1: 0.4 }));
const sickle = Props.createSickle(); sickle.group.visible = false;
const nbTank = Props.createSprayerTank(); nbTank.group.visible = false;

/* ------------------------------ the neighbour (same rig, red shirt) ------------------------------ */
const nb = createDarmo({ style: style === 'paper' ? '3d' : style, thickness: 0.026 });
nb.root.traverse((o) => {
  if (!o.isMesh || !o.material) return;
  const recolor = (m) => {
    if (!m.color) return m; const c = m.clone(), hsl = {}; c.color.getHSL(hsl);
    if (hsl.h > 0.5 && hsl.h < 0.72 && hsl.s > 0.2) c.color.setHSL(0.99, Math.min(1, hsl.s * 1.1), hsl.l * 0.95);     // blue shirt -> red
    else if (hsl.h > 0.2 && hsl.h < 0.45 && hsl.s > 0.25) c.color.setHSL(0.08, hsl.s, hsl.l);                        // green sarong -> brown
    return c;
  };
  o.material = Array.isArray(o.material) ? o.material.map(recolor) : recolor(o.material);
});
nb.root.visible = false; scene.add(nb.root); enableShadows(nb.root);
const nbBlob = contactShadow(0.36, 0.2, 0.55); nbBlob.visible = false; scene.add(nbBlob);
function poseNeighbour(spec, t) {
  if (!spec) { nb.root.visible = nbBlob.visible = nbTank.group.visible = false; return; }
  nb.root.visible = nbBlob.visible = true;
  nb.setView(spec.view || 'front');
  const Pn = nb.active();
  restPose(Pn);
  if (spec.pose === 'spray' || spec.pose === 'panic') poseWaveFront(Pn, t * (spec.pose === 'panic' ? 1.8 : 1)); else poseIdleFront(Pn, t);
  groundPuppet(Pn); Pn.redraw();
  if (nb.is3D) nb.flipper.rotation.y = yaw3D(spec.view || 'front', spec.facing || 1) + (spec.yaw || 0);
  const y = groundAt(spec.x, spec.z);
  nb.root.position.set(spec.x, y, spec.z);
  nb.root.rotation.y = spec.rootYaw || 0;
  nbBlob.position.set(spec.x, Math.max(y, PADDY.waterY) + 0.004, spec.z);
  if (spec.tank) {
    nbTank.group.visible = true;
    if (nbTank.group.parent !== Pn.joints.torso) { Pn.joints.torso.add(nbTank.group); nbTank.group.position.set(-0.17, -0.05, 0); nbTank.group.rotation.set(0, Math.PI / 2, 0); nbTank.group.scale.setScalar(0.85); }
  } else nbTank.group.visible = false;
}
function handTip(rig) { const Pr = rig.active(); Pr.root.updateMatrixWorld(true); const j = (rig.view === 'front' && Pr.joints.handR) || Pr.joints.handN; return j.getWorldPosition(new THREE.Vector3()); } // waving hand in the front view

/* ------------------------------ helpers for the actor ------------------------------ */
function placeActor(o) {
  for (const k of Object.keys(actor)) delete actor[k];
  Object.assign(actor, freshActor(), { carry: false }, o);
  darmo.root.visible = o.hidden !== true;
  darmoBlob.visible = o.hidden !== true;
  for (const Pr of darmo.is3D ? [darmo.side] : [darmo.front, darmo.side]) { restPose(Pr); Pr.joints.hips.position.y = Pr.joints.hips.userData.rest.y; }
  darmo.setView(actor.view || 'side'); darmo.root.rotation.set(0, 0, 0); darmo.root.scale.set(1, 1, 1);
  darmo.flipper.rotation.set(0, darmo.is3D ? yaw3D(actor.view || 'side', actor.facing) : 0, 0);
  makeBlenders(); springs = { front: {}, side: {} };
  squash = new SquashStretch(darmo.root, { freq: 3.2, damping: 0.32 }); blur.reset();
  actor.prevMode = actor.mode; actor.prevView = darmo.view;
  if (actor.mode === 'walk') { actor.walkFrom = actor.walkFrom ?? actor.x; actor.walkTo = actor.walkTo ?? actor.x + 3 * actor.facing; }
}
function walkUntil(stopX, then = 'stand') {
  if (actor.mode === 'walk' && (actor.x - stopX) * actor.facing >= 0) { actor.mode = then; actor.stance = null; }
}
function turnFront() { if (darmo.view !== 'front' && !actor.flip) setView('front'); }
let sickleOn = false;
function holdSickle(on) {
  const Pr = darmo.active();
  if (on && sickle.group.parent !== Pr.joints.handN) { Pr.joints.handN.add(sickle.group); sickle.group.position.set(0.02, -0.06, 0); sickle.group.rotation.set(0, 0, -1.2); }
  sickle.group.visible = on; sickleOn = on;
}

/* ------------------------------ scenes (one per narration span) ------------------------------ */
// cam: { fov, from, to, look, lookTo, ease } fixed dolly, or { follow: [ox, oy, oz], fov, lead } follow camera
// zone: subject zone [top, bottom] in the frame (captions below, titles above)
const MID = { R: { growth: 0.55, ripe: 0, visible: true }, L: { growth: 0.55, ripe: 0, visible: true } };
const EMPTY = { R: { visible: false }, L: { visible: false } };
const S = [
  { id: 'hook_compare', light: 'day',
    world: () => ({ ...MID, rain: 0.9 }),
    actor: { x: 0.95, z: PADDY.dikeZ, view: 'front', mode: 'idle' }, nb: () => ({ x: -0.95, z: PADDY.dikeZ, view: 'front' }),
    cam: { fov: 44, from: [0, 2.3, 7.4], to: [0, 2.0, 6.3], look: [0, 0.55, -0.6] }, subjects: () => [darmo.root, nb.root] },
  { id: 'hook_question', light: 'day',
    world: () => ({ R: { growth: 1, ripe: 1, visible: true }, L: { growth: 0.72, ripe: 0.55, lodge: 0.55, visible: true } }),
    actor: { x: 0.95, z: PADDY.dikeZ, view: 'front', mode: 'wave' }, nb: () => ({ x: -0.95, z: PADDY.dikeZ, view: 'front', pose: 'idle' }),
    cam: { fov: 46, from: [0, 2.4, 6.8], to: [0, 2.0, 5.8], look: [0, 0.6, -0.8], lookTo: [0, 0.65, -0.5] },
    titles: [{ at: (k) => wt(k, 'panen'), text: 'PANEN 2× LIPAT?!', big: true }], zone: [0.3, 0.66], subjects: () => [darmo.root, nb.root] },
  { id: 'reveal', light: 'day',
    world: () => MID, actor: { x: 2.6, z: PADDY.dikeZ, view: 'front', mode: 'wave' },
    cam: { follow: [0.25, 0.95, 2.7], fov: 38 },
    act(lt) { darmo.state.talk = 0; },
    titles: [{ at: (k) => wt(k, 'rahasia'), text: 'RAHASIA SAWAH\nPAK DARMO', big: true }], zone: [0.4, 0.665] },
  { id: 'seed_intro', light: 'day',
    world: () => EMPTY, actor: { x: -0.8, z: PADDY.dikeZ, view: 'side', facing: 1, mode: 'walk', walkTo: 2.4, carry: true },
    act() { walkUntil(2.4); }, cam: { follow: [1.1, 1.0, 4.2], fov: 40 },
    titles: [{ at: (k) => SPANS[k].start + 0.3, text: 'RAHASIA #1', sub: 'Benih pilihan' }], zone: [0.27, 0.665] },
  { id: 'seed_salt', light: 'day', props: ['basin'],
    world: () => EMPTY, actor: { x: 3.05, z: PADDY.dikeZ + 0.02, view: 'side', facing: -1, mode: 'plant', plantK: 0.32, noStepBack: true, noPinch: true },
    act(lt, u) { actor.plantK = 0.3 + 0.05 * Math.sin(lt * 1.3); PROPS.basin.update(clockT, { sort: smooth(0.3, 0.92, u), glowSunk: 0 }); },
    cam: { fov: 40, from: [1.2, 1.7, 3.9], to: [1.5, 1.5, 3.4], look: [2.8, 0.5, 0.9], lookTo: [2.75, 0.45, 0.9] },
    subjects: () => [PROPS.basin.group, darmo.root] },
  { id: 'seed_sink', light: 'day', props: ['basin'],
    world: () => EMPTY, actor: { x: 3.05, z: PADDY.dikeZ + 0.02, view: 'side', facing: -1, mode: 'plant', plantK: 0.32, noStepBack: true, noPinch: true },
    act(lt, u) { actor.plantK = 0.31; PROPS.basin.update(clockT, { sort: 1, glowSunk: smooth(0.1, 0.5, u) }); },
    cam: { fov: 34, from: [2.2, 1.25, 2.1], to: [2.35, 1.05, 1.8], look: [2.55, 0.1, 0.85] }, subjects: () => [PROPS.basin.group],
    titles: [{ at: (k) => wt(k, 'itulah'), text: 'CALON PADI JUARA', sub: 'benih yang tenggelam' }], zone: [0.27, 0.665] },
  { id: 'seedbed', light: 'day', props: ['seedbed'],
    world: () => EMPTY, actor: { x: 2.4, z: 2.15, view: 'front', mode: 'idle' },
    act(lt, u) { PROPS.seedbed.update(clockT, { growth: smooth(0.05, 0.9, u) }); },
    cam: { fov: 42, from: [0.7, 1.6, 5.0], to: [0.9, 1.45, 4.5], look: [2.05, 0.5, 2.05] }, subjects: () => [PROPS.seedbed.group, darmo.root] },
  { id: 'tilling', light: 'day', props: ['tractor', 'clods'],
    world: () => ({ R: { visible: false }, L: { visible: false }, waterR: 0.25 }),
    actor: { x: 0.2, z: -1.25, view: 'side', facing: 1, mode: 'walk', walkTo: 9 },
    act(lt, u) {
      const tx = 1.0 + 4.6 * smooth(0.02, 0.98, u);
      PROPS.tractor.group.position.set(tx, groundAt(tx, -1.25) + 0.02, -1.25);
      PROPS.tractor.update(clockT, { speed: 1, progress: u });
      PROPS.clods.update(clockT, { smoothX: tx - 0.5, dir: 1 });
      actor.x = tx - 1.0; // walks behind the handles
    },
    cam: { follow: [0.9, 1.3, 4.3], fov: 42, lead: 0.6 } },
  { id: 'leveling', light: 'day', props: ['clods'],
    world: (u) => ({ R: { visible: false }, L: { visible: false }, waterR: 0.05 + 0.95 * smooth(0.05, 0.85, u) }),
    actor: { x: 0.9, z: PADDY.dikeZ, view: 'front', mode: 'idle' },
    act() { PROPS.clods.update(clockT, { smoothX: 99, dir: 1 }); },
    cam: { fov: 48, from: [3.2, 3.6, 4.6], to: [3.0, 3.1, 3.9], look: [3.2, -0.1, -1.6] },
    titles: [{ at: (k) => wt(k, 'tanah'), text: 'TANAH RATA', sub: 'air terbagi rata' }], zone: [0.28, 0.665] },
  { id: 'planting_title', light: 'day',
    world: () => ({ R: { visible: false }, L: { growth: 0.08, visible: true } }),
    actor: { x: 0.4, z: PADDY.dikeZ, view: 'side', facing: 1, mode: 'walk', walkTo: 3.0, carry: true },
    act() { walkUntil(3.0); }, cam: { follow: [1.1, 1.0, 4.2], fov: 40 },
    titles: [{ at: (k) => wt(k, 'rahasia'), text: 'RAHASIA #2', sub: 'Cara menanam' }], zone: [0.27, 0.665] },
  { id: 'planting', light: 'day',
    world: (u, lt, k) => {
      const top = clockT >= wtx(k, 'dua') - 0.15;
      return { R: { growth: top ? 0.14 : 0, visible: true, planted: top ? null : (x) => x > actor.x + 0.32 }, L: { growth: 0.1, visible: true },
        rows: smooth(wtx(k, 'baris'), wtx(k, 'baris') + 0.5, clockT), cor: smooth(wtx(k, 'lorong'), wtx(k, 'lorong') + 0.5, clockT), guides: smooth(wtx(k, 'lorong'), wtx(k, 'lorong') + 0.8, clockT) };
    },
    actor: { x: 5.0, z: -0.3, view: 'side', facing: 1, mode: 'plant', plantK: 0 },
    info: (k, t) => (t < wtx(k, 'dua') - 0.15 ? 'JAJAR LEGOWO 2 : 1' : ''), // top view: the pins explain the pattern
    act(lt, u, dt, k) {
      actor.plantK += dt / PLANT_PERIOD; if (actor.plantK >= 1) { actor.plantK -= 1; actor.planted = false; actor.stepOff = 0; actor.stepSfx = false; }
      darmo.root.visible = darmoBlob.visible = clockT < wtx(k, 'dua') - 0.15; // top view: only the pattern
    },
    shots: [
      { cam: { follow: [0.05, 0.85, 3.4], fov: 42 } },                                    // full body while planting
      { at: (k) => wtx(k, 'dua') - 0.15, subjects: () => [], cam: { fov: 42, from: [C_MID - 0.35, 3.0, 0.95], to: [C_MID - 0.35, 2.7, 0.75], look: [C_MID - 0.35, 0, -1.35], wideL: 1.6 } },
    ],
    pins: (k) => [
      { id: 'b1', text: 'Baris 1', at: [C_MID - 2 * SP, 0.12, -2.0], cls: 'row', from: wtx(k, 'baris') },
      { id: 'b2', text: 'Baris 2', at: [C_MID - SP, 0.12, -1.45], cls: 'row', from: wtx(k, 'baris') + 0.15 },
      { id: 'lo', text: 'Lorong kosong (2 : 1)', at: [C_MID, 0.08, -0.75], cls: 'cor', from: wtx(k, 'lorong') },
    ] },
  { id: 'legowo_detail', light: 'day',
    world: (u, lt, k) => ({ R: { growth: 0.14 + 0.1 * u, visible: true }, L: { growth: 0.12 + 0.1 * u, visible: true },
      cor: clockT > wtx(k, 'semua') ? 1 : 0, rows: clockT > wtx(k, 'semua') ? 0.6 : 0, shafts: smooth(wtx(k, 'sinar') - 0.4, wtx(k, 'sinar') + 0.3, clockT), guides: clockT > wtx(k, 'lebih') ? 1 : 0 }),
    actor: { hidden: true, x: 9, z: 3, view: 'front', mode: 'idle' },
    act(lt, u, dt, k) {
      if (clockT >= wtx(k, 'lebih') - 0.2 && !flags.tend) { // Darmo tends the plants from the corridor
        flags.tend = true; placeActor({ x: C_MID - 0.05, z: -0.9, view: 'side', facing: 1, mode: 'plant', plantK: 0.25, noStepBack: true, noPinch: true });
      }
      if (flags.tend) actor.plantK = 0.25 + 0.08 * Math.sin(lt * 2);
    },
    info: () => '',
    shots: [
      { subjects: () => [], cam: { fov: 34, from: [CLUMP.x + 0.35, 0.5, CLUMP.z + 0.95], to: [CLUMP.x + 0.22, 0.4, CLUMP.z + 0.72], look: [CLUMP.x, 0.08, CLUMP.z] } },
      { at: (k) => wtx(k, 'dengan'), subjects: () => [], cam: { fov: 44, from: [C_MID + 1.0, 2.4, 1.9], to: [C_MID + 0.7, 2.1, 1.4], look: [C_MID + 0.2, 0.1, -2.0] } },
      { at: (k) => wtx(k, 'lebih') - 0.2, cam: { follow: [0.7, 0.9, 3.0], fov: 42 } },
    ],
    pins: (k) => [
      { id: 'bibit', text: '2–3 bibit / lubang', at: [CLUMP.x, 0.32, CLUMP.z], cls: 'on', from: wtx(k, 'dua'), to: wtx(k, 'dengan') },
      { id: 'sun', text: '☀ Sinar masuk lewat lorong', at: [C_MID + 0.2, 1.15, -1.6], cls: 'cor', from: wtx(k, 'sinar'), to: wtx(k, 'lebih') - 0.2 },
      { id: 'jalan', text: 'Lorong = jalan merawat', at: [C_MID, 0.75, -3.2], cls: 'cor', from: wtx(k, 'lebih') },
    ] },
  { id: 'water_title', light: 'day',
    world: () => ({ R: { growth: 0.35, visible: true }, L: { growth: 0.35, visible: true }, waterR: 1.6 }),
    actor: { x: 2.2, z: PADDY.dikeZ, view: 'front', mode: 'idle' },
    cam: { fov: 46, from: [2.6, 2.3, 5.0], to: [2.4, 2.0, 4.4], look: [2.6, 0.3, -0.8] },
    titles: [{ at: (k) => wt(k, 'rahasia'), text: 'RAHASIA #3', sub: 'Air yang bijak' }], zone: [0.27, 0.665] },
  { id: 'water_awd', light: 'day',
    world: (u) => ({ R: { growth: 0.42, visible: true }, L: { growth: 0.42, visible: true }, waterR: u < 0.5 ? 1.6 - 1.25 * smooth(0.02, 0.4, u) : 0.35 - 0.33 * smooth(0.6, 0.85, u) }),
    actor: { hidden: true, x: 9, z: 3, view: 'front', mode: 'idle' }, subjects: () => [],
    cam: { fov: 40, from: [1.3, 1.15, 2.2], to: [1.6, 1.0, 1.9], look: [2.8, -0.05, -0.9] } },
  { id: 'fertilizer', light: 'day', props: ['pellets'],
    world: (u, lt, k) => {
      const [, cu, cs] = fertCues(k), g = 0.22 + 0.23 * smooth(cu + 1.0, cu + 1.7, clockT) + 0.23 * smooth(cs + 1.0, cs + 1.7, clockT);
      return { R: { growth: g, visible: true }, L: { growth: g + 0.02, visible: true }, sacks: true };
    },
    actor: { x: 2.78, z: PADDY.dikeZ, view: 'front', mode: 'idle' },
    act(lt, u, dt, k) {
      const cues = fertCues(k), bursts = [cues[0], cues[1], cues[2], wtx(k, 'k')].map((t) => t + 0.15);
      const thrown = bursts.filter((b) => clockT >= b - 0.35).length;
      actor.mode = bursts.some((b) => clockT > b - 0.45 && clockT < b + 0.9) ? 'wave' : 'idle';
      const tip = handTip(darmo);
      PROPS.pellets.update(clockT, { origin: tip, dir: V3(-0.15, 0, -1).normalize(), bursts, color: ['#6b4423', '#ffffff', '#b8c0c8', '#e58b7a'][Math.max(0, thrown - 1)] });
      SACKS.children.forEach((g, i) => {
        const h = clockT - cues[i], hop = h > 0 && h < 0.45 ? Math.sin(Math.PI * h / 0.45) * 0.12 : 0;
        g.position.y = g.userData.y0 + hop; g.scale.setScalar(fertStage(k) === i ? 1.55 : 1.35);
      });
    },
    info: () => '',
    steps: (k) => {
      const intro = [wtx(k, 'tiga'), wtx(k, 'kali'), wtx(k, 'sesuai')], st = fertStage(k);
      return [['🌱', 'Tahap 1', 'Kandang'], ['🌿', 'Tahap 2', 'Urea'], ['🌾', 'Tahap 3', 'SP-36 + KCl']].map(([ic, a, b], i) => ({ ic, a, b, seen: clockT >= intro[i] - 0.05, on: st === i }));
    },
    pins: (k) => FERT.map((f, i) => ({ id: 's' + i, text: f.name, at: () => SACKS.children[i].position.clone().add(V3(0, 0.55, 0)), cls: 'on', from: fertCues(k)[i], to: fertCues(k)[i + 1] })),
    cam: { fov: 40, from: [2.15, 1.25, 3.7], to: [2.2, 1.15, 3.4], look: [2.15, 0.36, 0.3] }, subjects: () => [darmo.root, SACKS], zone: [0.29, 0.665] },
  { id: 'over_fertilizer', light: 'day', props: ['swarm'],
    world: (u) => ({ R: { growth: 0.72, visible: true }, L: { growth: 0.78, lodge: smooth(0.1, 0.7, u), visible: true } }),
    act(lt, u) { PROPS.swarm.update(clockT, { amount: 0.35 * smooth(0.5, 0.9, u) }); },
    actor: { hidden: true, x: 9, z: 3, view: 'front', mode: 'idle' }, nb: () => ({ x: -1.4, z: PADDY.dikeZ, view: 'front', pose: 'idle' }),
    cam: { fov: 42, from: [-1.2, 1.6, 3.1], to: [-1.6, 1.4, 2.6], look: [-2.8, 0.2, -1.0] }, subjects: () => [nb.root], danger: true },
  { id: 'pest_night', light: 'night', props: ['swarm', 'mist'],
    world: () => ({ R: { growth: 0.75, visible: true }, L: { growth: 0.78, lodge: 0.75, visible: true } }),
    act(lt, u) {
      PROPS.swarm.update(clockT, { amount: 0.4 + 0.6 * smooth(0, 0.3, u) });
      const spraying = u > 0.42;
      PROPS.mist.update(clockT, { origin: handTip(nb), dir: V3(-0.6, -0.35, -1).normalize(), amount: spraying ? 1 : 0 });
    },
    actor: { hidden: true, x: 9, z: 3, view: 'front', mode: 'idle' },
    nb: (u) => ({ x: -1.5, z: PADDY.dikeZ, view: 'front', pose: u > 0.42 ? 'spray' : 'panic', tank: u > 0.42 }),
    cam: { fov: 42, from: [-0.6, 1.5, 3.3], to: [-0.9, 1.35, 2.8], look: [-2.3, 0.55, -0.2] }, subjects: () => [nb.root], danger: true,
    titles: [{ at: (k) => wt(k, 'wereng'), text: 'WERENG DATANG!', danger: true }], zone: [0.27, 0.665] },
  { id: 'pest_ipm', light: 'day', props: ['dragonflies', 'webs'],
    world: () => ({ R: { growth: 0.78, visible: true }, L: { growth: 0.78, lodge: 0.6, visible: true } }),
    actor: { x: 0.9, z: PADDY.dikeZ, view: 'side', facing: 1, mode: 'walk', walkTo: 3.3 },
    act(lt, u) {
      walkUntil(3.3, 'plant');
      if (actor.mode === 'plant') { actor.noStepBack = true; actor.noPinch = false; actor.plantK = Math.min(0.42, (actor.plantK || 0) + 0.004); }
      PROPS.dragonflies.update(clockT); PROPS.webs.update(clockT, { visible: 1 });
    },
    cam: { follow: [0.9, 1.05, 3.9], fov: 42 } },
  { id: 'pest_last', light: 'day', props: ['tank'],
    world: () => ({ R: { growth: 0.82, visible: true }, L: { growth: 0.8, lodge: 0.6, visible: true } }),
    actor: { x: 2.4, z: PADDY.dikeZ, view: 'front', mode: 'idle' },
    cam: { follow: [0.5, 1.0, 3.6], fov: 40 }, subjects: () => [darmo.root, PROPS.tank.group],
    titles: [{ at: (k) => SPANS[k].start + 0.2, text: 'RACUN?', sub: 'hanya kalau benar-benar perlu' }], zone: [0.27, 0.665] },
  { id: 'harvest', light: 'day', props: ['sheaves'],
    world: () => ({ R: { growth: 1, ripe: 1, visible: true, cut: (x, z) => x > actor.x + 0.2 && z > -1.1 }, L: { growth: 0.85, ripe: 0.8, lodge: 0.6, visible: true } }),
    actor: { x: 5.0, z: -0.35, view: 'side', facing: 1, mode: 'plant', plantK: 0.1, noPinch: true },
    act(lt, u, dt) {
      holdSickle(true);
      actor.plantK += dt / 1.5; if (actor.plantK >= 1) { actor.plantK -= 1; actor.planted = false; actor.stepOff = 0; actor.stepSfx = false; }
      actor.onReach = () => {};
      PROPS.sheaves.update(clockT, { count: Math.floor(1 + u * 7) });
    },
    cam: { fov: 42, from: [5.6, 1.6, 2.6], to: [4.4, 1.5, 2.4], look: [4.6, 0.45, -0.6], lookTo: [3.7, 0.45, -0.6] } },
  { id: 'not_magic', light: 'day', props: ['sparkle'],
    world: () => ({ R: { growth: 1, ripe: 1, visible: true }, L: { growth: 0.85, ripe: 0.8, lodge: 0.6, visible: true } }),
    actor: { x: 2.9, z: PADDY.dikeZ, view: 'front', mode: 'idle' },
    act(lt, u) { PROPS.sparkle.update(clockT, { amount: smooth(0, 0.4, u) }); },
    cam: { fov: 46, from: [2.4, 1.9, 5.6], to: [2.7, 1.7, 4.8], look: [3.0, 0.6, -0.6] },
    titles: [{ at: (k) => wt(k, 'bukan'), text: 'BUKAN SIHIR ✨', big: true }], zone: [0.3, 0.665] },
  { id: 'recap', light: 'day',
    world: () => ({ R: { growth: 1, ripe: 1, visible: true }, L: { growth: 0.85, ripe: 0.8, lodge: 0.6, visible: true } }),
    actor: { x: 3.2, z: PADDY.dikeZ, view: 'front', mode: 'idle' },
    cam: { fov: 48, from: [6.2, 2.6, 4.2], to: [1.2, 2.4, 4.8], look: [3.2, 0.4, -1.0] },
    checks: (k) => [['Benih pilihan', wt(k, 'benih')], ['Jarak tanam tepat', wt(k, 'jarak')], ['Air yang bijak', wt(k, 'air')], ['Pupuk yang pas', wt(k, 'pupuk')]],
    zone: [0.4, 0.665] },
  { id: 'every_day', light: 'dusk',
    world: () => ({ R: { growth: 1, ripe: 1, visible: true }, L: { growth: 0.85, ripe: 0.8, lodge: 0.6, visible: true } }),
    actor: { x: -0.6, z: PADDY.dikeZ, view: 'side', facing: 1, mode: 'walk', walkTo: 9 },
    cam: { follow: [1.3, 1.1, 4.4], fov: 40 } },
  { id: 'cta', light: 'day',
    world: () => ({ R: { growth: 1, ripe: 1, visible: true }, L: { growth: 0.85, ripe: 0.8, lodge: 0.6, visible: true } }),
    actor: { x: 2.8, z: PADDY.dikeZ, view: 'front', mode: 'wave' },
    act(lt) { actor.mode = (lt % 4) < 2.2 ? 'wave' : 'idle'; },
    cam: { follow: [0.3, 1.0, 3.1], fov: 40 },
    titles: [{ at: (k) => wt(k, 'simpan'), text: 'SIMPAN VIDEO INI 🔖', big: true }, { at: (k) => wt(k, 'juara'), text: 'SAWAHMU YANG JADI JUARA! 🏆', big: true }], zone: [0.32, 0.665] },
];
console.assert(S.length === SPANS.length, 'one scene per narration span');
S.forEach((s, k) => { s.k = k; s.t0 = SPANS[k].start; s.t1 = SPANS[k].end; s.info0 = story.scenes[k] && story.scenes[k].info; });
function fertCues(k) { return [wtx(k, 'kandang'), wtx(k, 'urea'), wtx(k, 's')]; }
function fertStage(k) { const c = fertCues(k); return clockT >= c[2] ? 2 : clockT >= c[1] ? 1 : clockT >= c[0] ? 0 : -1; }
let flags = {};
const sceneAt = (t) => { let k = 0; while (k + 1 < S.length && S[k + 1].t0 <= t + 1e-6) k++; return k; };

/* ------------------------------ camera ------------------------------ */
const SUBJECT_ZONE = { portrait: [0.27, 0.665], landscape: [0.29, 0.8], square: [0.28, 0.72] }; // top: below the title / info chip
const camFrame = { shift: 0, zoom: 1, pan: 0 };
const camTarget = new THREE.Vector3(), camWant = new THREE.Vector3(), camPos = new THREE.Vector3();
const orient = () => stage.dataset.orient || 'portrait';
function zoneOf(sc) {
  const base = SUBJECT_ZONE[orient()], z = shotOf(sc).zone;
  if (!z) return base;
  if (orient() === 'portrait') return z;
  return [Math.max(base[0], z[0]), base[1]];
}
/** active shot of a scene: scenes may cut between cameras on narration words (shots[i].at) */
function shotOf(sc) {
  if (!sc.shots) return { cam: sc.cam, subjects: sc.subjects, zone: sc.zone, t0: sc.t0, t1: sc.t1, i: 0 };
  let i = 0; while (i + 1 < sc.shots.length && clockT >= sc.shots[i + 1].at(sc.k)) i++;
  const sh = sc.shots[i];
  return { cam: sh.cam, subjects: 'subjects' in sh ? sh.subjects : sc.subjects, zone: sh.zone ?? sc.zone, t0: i ? sh.at(sc.k) : sc.t0, t1: sc.shots[i + 1] ? sc.shots[i + 1].at(sc.k) : sc.t1, i };
}
function subjectsOf(sc) { const f = shotOf(sc).subjects; return f ? f().filter((o) => o && o.visible !== false) : darmo.root.visible ? [darmo.root] : []; }
function frameForCaptions(sc, dt) {
  const [top, bottom] = zoneOf(sc);
  camera.setViewOffset(stageW, stageH, 0, camFrame.shift * stageH, stageW, stageH); // full size = stage: setViewOffset also sets camera.aspect (1,1 would force a square)
  camera.updateMatrixWorld(); darmo.root.updateMatrixWorld(true); nb.root.updateMatrixWorld(true);
  const subs = subjectsOf(sc); if (!subs.length) return;
  const r = screenRect(subs, camera, 0.01); if (!r) return;
  const h = r.y1 - r.y0, room = bottom - top, wRoom = 0.7;
  const need = Math.max(h / room, (r.x1 - r.x0) / wRoom); // fit height (captions) and width (no cut-off sides)
  if (need > 1) camFrame.zoom = Math.min(3.6, camFrame.zoom + (need - 1) * Math.min(1, dt * 2));
  else if (need < 0.8 && camFrame.zoom > 1) camFrame.zoom = Math.max(1, camFrame.zoom - (1 - need) * Math.min(1, dt * 0.6));
  if (shotOf(sc).cam.follow) camFrame.pan = THREE.MathUtils.clamp(camFrame.pan + ((r.x0 + r.x1) / 2 - 0.5) * 1.6 * Math.min(1, dt * 4), -1, 1); // centre the subject sideways
  const err = r.y1 > bottom ? r.y1 - bottom : r.y0 < top ? r.y0 - top : 0;
  camFrame.shift = THREE.MathUtils.clamp(camFrame.shift + err * Math.min(1, dt * 6), -0.35, 0.35);
  camera.setViewOffset(stageW, stageH, 0, camFrame.shift * stageH, stageW, stageH); // full size = stage: setViewOffset also sets camera.aspect (1,1 would force a square)
}
function placeCamera(sc, lt, u, dt, snap) {
  const sh = shotOf(sc), c = sh.cam, portrait = camera.aspect < 1;
  if (sc.shots) u = clamp01((clockT - sh.t0) / Math.max(0.01, sh.t1 - sh.t0));
  const fov = (c.fov || 40) * (portrait ? 1.0 : 0.72);
  if (Math.abs(camera.fov - fov) > 1e-3) { camera.fov = fov; camera.updateProjectionMatrix(); }
  if (c.follow) {
    const k = portrait ? 1.35 : 1;
    const plant = actor.mode === 'plant';
    camWant.set(actor.x + camFrame.pan + (plant ? 0.1 * actor.facing : (c.lead || 0) * actor.facing), actor.y + (plant ? 0.55 : 0.85), actor.z);
    if (snap) camTarget.copy(camWant); else camTarget.lerp(camWant, Math.min(1, dt * 3));
    camPos.copy(camWant).add(V3(...c.follow).multiplyScalar(k * camFrame.zoom));
    if (snap) camera.position.copy(camPos); else camera.position.lerp(camPos, Math.min(1, dt * 2));
    camera.lookAt(camTarget);
  } else {
    const p = c.ease === 'linear' ? u : ease.inOutSine(u);
    const look = V3(...c.look).lerp(V3(...(c.lookTo || c.look)), p);
    const pos = V3(...c.from).lerp(V3(...(c.to || c.from)), p);
    const wide = portrait ? 1.12 : (c.wideL || 1); // wideL: extra distance for wide (16:9) frames
    camera.position.copy(look).add(pos.sub(look).multiplyScalar(wide * camFrame.zoom));
    camTarget.copy(look); camera.lookAt(look);
  }
}

/* ------------------------------ world state per scene ------------------------------ */
const LIGHT = { day: 'day', dusk: 'dusk', night: 'night' };
let curScene = -1;
function applyWorld(sc, lt, u) {
  const w = sc.world ? sc.world(u, lt, sc.k) : {};
  plotR.set({ growth: 0, ripe: 0, lodge: 0, planted: null, cut: null, visible: false, ...(w.R || {}) });
  plotL.set({ growth: 0, ripe: 0, lodge: 0, planted: null, cut: null, visible: false, ...(w.L || {}) });
  waterR.set({ level: w.waterR ?? 1 }); waterL.set({ level: w.waterL ?? 1 });
  guides.update(clockT, { amount: w.guides || 0 });
  setExplainers(w.rows || 0, w.cor || 0, w.shafts || 0, clockT);
  SACKS.visible = !!w.sacks;
  PROPS.rain.update(clockT, { amount: w.rain || 0 }); PROPS.rain.group.visible = !!w.rain;
  for (const [name, o] of Object.entries(PROPS)) if (name !== 'rain') o.group.visible = !!(sc.props && sc.props.includes(name));
}
/** state at the start of scene k (film segment): everything is defined by the scene, nothing carries over */
let lastShot = 0;
function settleCamera(sc) {
  camFrame.shift = 0; camFrame.zoom = 1; camFrame.pan = 0; camera.clearViewOffset();
  placeCamera(sc, 0, 0, 0, true);
  for (let i = 0; i < 40; i++) { frameForCaptions(sc, 0.1); placeCamera(sc, 0, 0, 0.1, true); } // settle the framing before the first frame of a shot
  frameForCaptions(sc, 0.1);
  lastShot = shotOf(sc).i;
}
function resetScene(k) {
  const sc = S[k]; curScene = k; flags = {};
  clockT = sc.t0; soundLog.length = 0;
  kit.apply(LIGHT[sc.light] || 'day', true);
  holdSickle(false);
  placeActor({ ...sc.actor });
  world.clearSeedlings();
  applyWorld(sc, 0, 0);
  if (sc.act) sc.act(0, 0, 0, k);
  updateActor(clockT, 0);
  poseNeighbour(sc.nb ? sc.nb(0) : null, clockT);
  settleCamera(sc);
  world.update(clockT); tick(clockT); kit.update(0.016);
}
function simStep(dt) {
  clockT += dt; tick(clockT);
  const sc = S[curScene], lt = clockT - sc.t0, u = clamp01(lt / (sc.t1 - sc.t0));
  applyWorld(sc, lt, u);
  if (sc.act) sc.act(lt, u, dt, sc.k);
  updateActor(clockT, dt);
  poseNeighbour(sc.nb ? sc.nb(u) : null, clockT);
  blur.update(dt);
  world.update(clockT);
  if (shotOf(sc).i !== lastShot) settleCamera(sc); // hard cut
  else { placeCamera(sc, lt, u, dt, false); frameForCaptions(sc, dt); }
  kit.update(dt);
  if (clockT > chirpAt) { SFX.chirp(); chirpAt = clockT + 3 + rng() * 5; }
}
let chirpAt = 3, rng = seededRandom(7);

/* ------------------------------ overlays: captions, titles, info chip, checklist ------------------------------ */
const pinsEl = document.getElementById('pins'), stepsEl = document.getElementById('steps');
const capEl = document.getElementById('cap'), titleEl = document.getElementById('title'), infoEl = document.getElementById('info'), checksEl = document.getElementById('checks');
let capKey = '', titleKey = '', infoKey = '', checksKey = '';
function renderOverlays(t) {
  const k = sceneAt(t), sc = S[k];
  // narration caption
  const g = CAPS[k].find((x) => t >= x.start && t < x.end);
  const ai = g ? g.words.findIndex((w, i) => t >= w.start && (i === g.words.length - 1 || t < g.words[i + 1].start)) : -1;
  const key = g ? `${k}:${CAPS[k].indexOf(g)}:${ai}` : '';
  if (key !== capKey) {
    capKey = key;
    capEl.innerHTML = g ? g.words.map((w, i) => `<span class="${i === ai ? 'on' : i < ai ? 'said' : ''}">${w.word.replace(/</g, '&lt;')}</span>`).join(' ') : '';
    capEl.style.visibility = g ? 'visible' : 'hidden';
  }
  // title
  const tt = (sc.titles || []).filter((x) => t >= x.at(k)).pop();
  const tk = tt ? `${k}:${tt.text}` : '';
  if (tk !== titleKey) {
    titleKey = tk;
    titleEl.className = tt ? `show ${tt.big ? 'big' : ''} ${tt.danger ? 'danger' : ''}` : '';
    titleEl.innerHTML = tt ? `<b>${tt.text.replace(/\n/g, '<br>')}</b>${tt.sub ? `<span>${tt.sub}</span>` : ''}` : '';
  }
  // info chip (from the storyboard, or the scene's own function)
  const info = tt ? '' : sc.info ? sc.info(k, t) : (sc.info0 && !/PANEN/.test(sc.info0) ? sc.info0 : '');
  const ik = info ? `${k}:${info}` : '';
  if (ik !== infoKey) { infoKey = ik; infoEl.textContent = info; infoEl.className = info ? `show ${sc.danger || /⚠/.test(info) ? 'danger' : ''}` : ''; }
  // checklist (recap)
  const list = sc.checks ? sc.checks(k).filter(([, at]) => t >= at - 0.05) : [];
  const ck = list.map((x) => x[0]).join('|');
  if (ck !== checksKey) { checksKey = ck; checksEl.innerHTML = list.map(([txt]) => `<div>✅ ${txt}</div>`).join(''); checksEl.className = list.length ? 'show' : ''; }
}
let pinsKey = '', stepsKey = '';
const pv = new THREE.Vector3();
function renderPins(t) {
  const sc = S[curScene], list = sc.pins ? sc.pins(sc.k).filter((p) => t >= p.from - 0.02 && (p.to === undefined || t < p.to)) : [];
  const key = list.map((p) => p.id + p.cls + p.text).join('|');
  if (key !== pinsKey) { pinsKey = key; pinsEl.innerHTML = list.map((p) => `<div class="pin ${p.cls}">${p.text}</div>`).join(''); }
  camera.updateMatrixWorld();
  list.forEach((p, i) => {
    const el = pinsEl.children[i]; if (!el) return;
    const a = typeof p.at === 'function' ? p.at() : pv.set(...p.at);
    pv.copy(a).project(camera);
    el.style.display = pv.z > 1 ? 'none' : '';
    el.style.left = ((pv.x + 1) * 50).toFixed(2) + '%'; el.style.top = ((1 - pv.y) * 50).toFixed(2) + '%';
  });
}
function renderSteps() {
  const sc = S[curScene], st = sc.steps ? sc.steps(sc.k) : [];
  const key = st.map((x) => +x.seen + '' + +x.on).join('');
  if (key === stepsKey) return; stepsKey = key;
  stepsEl.className = st.some((x) => x.seen) ? 'show' : '';
  stepsEl.innerHTML = st.map((x, i) => `${i ? '<b class="arr">→</b>' : ''}<div class="step ${x.seen ? 'seen' : ''} ${x.on ? 'on' : ''}"><i>${x.ic}</i>${x.a}<small>${x.b}</small></div>`).join('');
}
function renderFrame() {
  renderOverlays(clockT);
  kit.render();
  renderPins(clockT); renderSteps();
  window.__state = { t: clockT, scene: S[curScene].id, x: actor.x, view: darmo.view, mode: actor.mode };
}
window.__frame = () => { camera.updateMatrixWorld(); const r = screenRect(subjectsOf(S[curScene]), camera, 0); return { r, ...camFrame, zone: zoneOf(S[curScene]), cam: camera.position.toArray(), fov: camera.fov, aspect: camera.aspect, tgt: camTarget.toArray(), actor: [actor.x, actor.y, actor.z] }; };
/** QA: share of each visible overlay that covers the subjects (0 = clear) */
window.__liveCover = () => {
  const sc = S[curScene], subs = subjectsOf(sc); if (!subs.length) return 0;
  camera.updateMatrixWorld(); const r = screenRect(subs, camera, 0); if (!r) return 0;
  const st = stage.getBoundingClientRect(); let worst = 0;
  for (const el of [capEl, titleEl, infoEl, checksEl, stepsEl]) {
    if (!el.textContent || getComputedStyle(el).visibility === 'hidden' || !el.offsetWidth) continue;
    const b = el.getBoundingClientRect();
    worst = Math.max(worst, coverage({ x0: (b.left - st.left) / st.width, x1: (b.right - st.left) / st.width, y0: (b.top - st.top) / st.height, y1: (b.bottom - st.top) / st.height }, r));
  }
  return worst;
};

/* ------------------------------ look ------------------------------ */
function setLook(mode) {
  if (mode === 'realistic' && style !== 'real') setStyle('real');
  look.set(mode, true);
}
if (Q.get('look') === 'realistic' || Q.get('render') === 'realistic') setLook('realistic');
if (CAPTURE) governor.force(0);

/* ------------------------------ film clock + narration ------------------------------ */
film = createFilm({ duration: TOTAL, fps: Number(Q.get('fps')) || 30, segments: S.map((s) => s.t0),
  reset: (k) => resetScene(k || 0), step: (dt) => simStep(dt), render: renderFrame, onTime: (t) => ui && ui.update && ui.update(t) });
const narr = new Audio(narrationUrl); narr.preload = 'auto';
const play0 = film.play, pause0 = film.pause;
film.play = () => { play0(); if (CAPTURE) return; narr.currentTime = film.t; narr.play().then(() => { film.clock = () => narr.currentTime; }).catch(() => { film.clock = null; }); };
film.pause = () => { pause0(); narr.pause(); film.clock = null; };
narr.addEventListener('ended', () => film.pause());
const CHAPTERS = S.map((s) => ({ t: s.t0, label: (story.scenes[s.k] && story.scenes[s.k].text || s.id).slice(0, 48) }));
var ui = createFilmUI({ film, stage, format: Q.get('format') || '9x16', chapters: CHAPTERS, capture: CAPTURE,
  onResize: (w, h) => { stageW = w; stageH = h; resize(); if (window.__filmReady) { const keep = film.t; film.restart(); film.seek(keep); } } });
film.restart(); film.seek(Number(Q.get('t')) || 0);
window.__captions = () => CAPS.flat().map((g) => ({ t: g.start, end: g.end, text: g.words.map((w) => w.word).join(' ') }));
window.__soundtrack = async () => null; // narration is mixed by render_three from output/narasi.mp3
window.__filmReady = true;
const loop = (now) => { if (film.playing) { film.tick(now); if (!qParam) governor.frame(1 / 60); } requestAnimationFrame(loop); };
requestAnimationFrame(loop);
window.addEventListener('pointerdown', () => audio());
