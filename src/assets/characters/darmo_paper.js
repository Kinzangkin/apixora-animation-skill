// "Pak Darmo" as a three.js PAPER PUPPET (2D drawing, thin 3D slab per body part).
// Same character/palette as farmer_darmo.js, re-drawn per body part so every joint can bend.
// Views: 'front' (talk, wave, idle) and 'side' (walk, plant; faces +x, mirror with scale.x=-1).
// Poses here are pure functions on the joint rotations; grounding / foot-lock live in the actor.
import * as THREE from 'three';
import { keys } from '../../three/motion.js';
import { createPaperPuppet, planeAngle, solveIK2, setPaperGrain, grainFromCanvas } from '../../three/paper_puppet.js';
import { paintCanvas } from '../../three/texture_lib.js';
let grainReady = false;
function ensurePaperGrain() {
  if (grainReady || typeof document === 'undefined') return;
  const c = document.createElement('canvas'); c.width = c.height = 256;
  paintCanvas('paper', c.getContext('2d'), 256, 256, { seed: 7 });
  setPaperGrain(grainFromCanvas(c, 4)); grainReady = true;
}

export const DARMO_PALETTE = {
  ink: '#1d1a24', shirt: '#2f6fb0', shirtShade: '#1f4f86', shirtLight: '#5b94cf',
  pants: '#6b4430', pantsShade: '#4f3022', skin: '#d9965c', skinShade: '#b8763f', blush: '#e8806a',
  hat: '#f0c86a', hatShade: '#c99a3e', hatLine: '#a8792c', towel: '#ffffff', towelStripe: '#e0473c',
  sarung: '#2f8a55', sarungDark: '#1f6a3f', sarungLight: '#7cc79a', hair: '#2b2420', mud: '#7a5a3a',
  leaf: '#4caf50', leafLight: '#9ad66b', root: '#c9a97a',
};
const C = DARMO_PALETTE;
const LW = 0.012;

function ink(ctx, fill, lw = LW) {
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  ctx.lineWidth = lw; ctx.strokeStyle = C.ink; ctx.stroke();
}
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function ell(ctx, x, y, rx, ry, rot = 0) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); }
function clipShade(ctx, pathFn, fill, fx) {
  ctx.save(); pathFn(); ctx.clip(); ctx.fillStyle = fill; fx(); ctx.restore();
}

/* ------------------------------ shared limbs ------------------------------ */
const upperArm = (z, parent = 'torso', at) => ({
  parent, at, z, rect: [-0.085, -0.34, 0.085, 0.06],
  draw(ctx) {
    rr(ctx, -0.06, -0.31, 0.12, 0.35, 0.06); ink(ctx, C.shirt);
    clipShade(ctx, () => rr(ctx, -0.06, -0.31, 0.12, 0.35, 0.06), C.shirtShade, () => ctx.fillRect(0.02, -0.32, 0.05, 0.37));
    rr(ctx, -0.066, -0.32, 0.132, 0.065, 0.03); ink(ctx, C.shirtShade);
  },
});
const forearm = (z) => ({
  parent: null, at: [0, -0.28], z, rect: [-0.065, -0.3, 0.065, 0.05],
  draw(ctx) { rr(ctx, -0.045, -0.27, 0.09, 0.3, 0.045); ink(ctx, C.skin); },
});
const hand = (z, thumb = 1) => ({
  parent: null, at: [0, -0.245], z, rect: [-0.085, -0.15, 0.085, 0.04],
  markers: {},
  draw(ctx) {
    ell(ctx, 0.04 * thumb, -0.035, 0.022, 0.035, -0.5 * thumb); ink(ctx, C.skin);
    rr(ctx, -0.048, -0.12, 0.096, 0.13, 0.045); ink(ctx, C.skin);
    ctx.beginPath(); ctx.moveTo(-0.02, -0.11); ctx.lineTo(-0.02, -0.08); ctx.moveTo(0.008, -0.115); ctx.lineTo(0.008, -0.085);
    ctx.lineWidth = LW * 0.6; ctx.strokeStyle = C.ink; ctx.stroke();
  },
});
const thigh = (z, at) => ({
  parent: 'hips', at, z, rect: [-0.095, -0.47, 0.095, 0.07],
  draw(ctx) {
    rr(ctx, -0.077, -0.45, 0.154, 0.5, 0.075); ink(ctx, C.pants);
    clipShade(ctx, () => rr(ctx, -0.077, -0.45, 0.154, 0.5, 0.075), C.pantsShade, () => ctx.fillRect(0.025, -0.46, 0.06, 0.52));
  },
});
const shin = (z) => ({
  parent: null, at: [0, -0.4], z, rect: [-0.085, -0.43, 0.085, 0.06],
  draw(ctx) {
    rr(ctx, -0.05, -0.41, 0.1, 0.32, 0.05); ink(ctx, C.skin);
    // mud on the calf (he works in the paddy)
    ctx.save(); rr(ctx, -0.05, -0.41, 0.1, 0.32, 0.05); ctx.clip();
    ctx.fillStyle = C.mud; ctx.globalAlpha = 0.55;
    ctx.beginPath(); ctx.moveTo(-0.06, -0.42); ctx.lineTo(0.06, -0.42); ctx.lineTo(0.06, -0.33);
    ctx.quadraticCurveTo(0.03, -0.3, 0.0, -0.34); ctx.quadraticCurveTo(-0.03, -0.29, -0.06, -0.33); ctx.fill();
    ctx.restore();
    rr(ctx, -0.07, -0.12, 0.14, 0.16, 0.06); ink(ctx, C.pants);
    rr(ctx, -0.076, -0.14, 0.152, 0.055, 0.025); ink(ctx, C.pantsShade); // rolled cuff
  },
});
const footFront = (z) => ({
  parent: null, at: [0, -0.385], z, rect: [-0.09, -0.09, 0.09, 0.035],
  markers: { sole: [0, -0.072] },
  draw(ctx) {
    rr(ctx, -0.066, -0.072, 0.132, 0.085, 0.04); ink(ctx, C.skin);
    ctx.fillStyle = C.mud; ctx.globalAlpha = 0.5; rr(ctx, -0.06, -0.07, 0.12, 0.03, 0.015); ctx.fill(); ctx.globalAlpha = 1;
    ctx.beginPath(); for (const x of [-0.03, 0, 0.03]) { ctx.moveTo(x, -0.07); ctx.lineTo(x, -0.05); }
    ctx.lineWidth = LW * 0.55; ctx.strokeStyle = C.ink; ctx.stroke();
  },
});
const footSide = (z) => ({
  parent: null, at: [0, -0.385], z, rect: [-0.08, -0.09, 0.19, 0.035],
  markers: { sole: [0.03, -0.072], toe: [0.14, -0.065] },
  draw(ctx) {
    ctx.beginPath();
    ctx.moveTo(-0.05, 0.0); ctx.quadraticCurveTo(-0.065, -0.072, -0.02, -0.072);
    ctx.lineTo(0.13, -0.072); ctx.quadraticCurveTo(0.165, -0.07, 0.16, -0.045);
    ctx.quadraticCurveTo(0.15, -0.02, 0.06, -0.012); ctx.quadraticCurveTo(0.03, 0.01, 0.03, 0.02); ctx.closePath();
    ink(ctx, C.skin);
    ctx.save(); ctx.clip(); ctx.fillStyle = C.mud; ctx.globalAlpha = 0.5; ctx.fillRect(-0.08, -0.08, 0.26, 0.03); ctx.restore();
  },
});
function hatDraw(ctx) {
  ell(ctx, 0, 0.005, 0.36, 0.035); ink(ctx, C.hatShade);
  ctx.beginPath();
  ctx.moveTo(-0.375, 0.0); ctx.quadraticCurveTo(0, 0.045, 0.375, 0.0);
  ctx.lineTo(0.035, 0.205); ctx.quadraticCurveTo(0, 0.225, -0.035, 0.205); ctx.closePath();
  ink(ctx, C.hat);
  ctx.save(); ctx.clip();
  ctx.strokeStyle = C.hatLine; ctx.lineWidth = LW * 0.5;
  for (let i = -6; i <= 6; i++) { ctx.beginPath(); ctx.moveTo(0, 0.215); ctx.lineTo(i * 0.062, 0.0); ctx.stroke(); }
  for (const y of [0.05, 0.1, 0.15]) { ctx.beginPath(); ctx.moveTo(-0.4, y - 0.01); ctx.quadraticCurveTo(0, y + 0.025, 0.4, y - 0.01); ctx.stroke(); }
  ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.beginPath(); ctx.moveTo(0, 0.22); ctx.lineTo(0.38, 0); ctx.lineTo(0.12, 0.02); ctx.fill();
  ctx.restore();
}
const towelEnd = (parent, at, z) => ({
  parent, at, z, rect: [-0.06, -0.31, 0.06, 0.04],
  draw(ctx) {
    rr(ctx, -0.038, -0.28, 0.076, 0.3, 0.025); ink(ctx, C.towel);
    ctx.fillStyle = C.towelStripe; ctx.fillRect(-0.036, -0.24, 0.072, 0.014); ctx.fillRect(-0.036, -0.215, 0.072, 0.008);
    ctx.beginPath(); for (let x = -0.03; x <= 0.031; x += 0.015) { ctx.moveTo(x, -0.28); ctx.lineTo(x, -0.3); }
    ctx.lineWidth = LW * 0.5; ctx.strokeStyle = C.ink; ctx.stroke();
  },
});
function sarungDraw(ctx, x0, w) {
  rr(ctx, x0, -0.1, w, 0.27, 0.06); ink(ctx, C.sarung);
  ctx.save(); rr(ctx, x0, -0.1, w, 0.27, 0.06); ctx.clip();
  ctx.globalAlpha = 0.5; ctx.fillStyle = C.sarungDark;
  for (let x = x0 - 0.02; x < x0 + w; x += 0.07) ctx.fillRect(x, -0.12, 0.025, 0.32);
  for (let y = -0.09; y < 0.17; y += 0.07) ctx.fillRect(x0 - 0.02, y, w + 0.04, 0.022);
  ctx.globalAlpha = 0.7; ctx.fillStyle = C.sarungLight;
  for (let x = x0 + 0.02; x < x0 + w; x += 0.07) ctx.fillRect(x, -0.12, 0.007, 0.32);
  ctx.restore();
  rr(ctx, x0 - 0.008, 0.135, w + 0.016, 0.04, 0.02); ink(ctx, C.sarungDark); // folded waist roll
}

/* ------------------------------ faces (live) ------------------------------ */
function faceCommon(ctx, s, cx, profile) {
  // eyes
  const blink = s.blink ?? 1;
  const eyes = profile ? [[0.075, 0.225]] : [[-0.058, 0.225], [0.058, 0.225]];
  for (const [ex, ey] of eyes) {
    ell(ctx, ex, ey, 0.03, 0.038 * blink); ink(ctx, '#ffffff', LW * 0.8);
    if (blink > 0.3) { ell(ctx, ex + (profile ? 0.01 : 0.004), ey - 0.004, 0.015, 0.019 * blink); ctx.fillStyle = C.ink; ctx.fill();
      ell(ctx, ex + 0.008, ey + 0.008, 0.005, 0.006); ctx.fillStyle = '#fff'; ctx.fill(); }
  }
  // brows
  ctx.lineWidth = LW * 1.1; ctx.strokeStyle = C.hair;
  for (const [ex, ey] of eyes) { ctx.beginPath(); ctx.moveTo(ex - 0.03, ey + 0.05 + (s.brow || 0)); ctx.quadraticCurveTo(ex, ey + 0.068 + (s.brow || 0), ex + 0.03, ey + 0.052 + (s.brow || 0)); ctx.stroke(); }
  // blush
  ctx.fillStyle = C.blush; ctx.globalAlpha = 0.35;
  for (const bx of profile ? [0.05] : [-0.09, 0.09]) { ell(ctx, bx, 0.15, 0.03, 0.016); ctx.fill(); }
  ctx.globalAlpha = 1;
  // mouth
  const mx = profile ? 0.1 : 0, my = 0.098;
  const open = s.talk || 0;
  if (open > 0.05) {
    ell(ctx, mx, my, profile ? 0.022 : 0.034, 0.012 + open * 0.028); ink(ctx, '#7a2430', LW * 0.8);
    ctx.save(); ctx.clip(); ell(ctx, mx, my - 0.02 - open * 0.01, 0.02, 0.015); ctx.fillStyle = '#e46a7a'; ctx.fill(); ctx.restore();
  } else {
    ctx.beginPath(); ctx.moveTo(mx - (profile ? 0.02 : 0.04), my + 0.012);
    ctx.quadraticCurveTo(mx, my - 0.02, mx + (profile ? 0.025 : 0.04), my + 0.012);
    ctx.lineWidth = LW * 0.9; ctx.strokeStyle = C.ink; ctx.stroke();
  }
  // mustache
  ctx.fillStyle = C.hair;
  ctx.beginPath();
  if (profile) { ctx.moveTo(0.07, 0.13); ctx.quadraticCurveTo(0.12, 0.145, 0.145, 0.125); ctx.quadraticCurveTo(0.12, 0.112, 0.07, 0.12); }
  else { ctx.moveTo(-0.055, 0.125); ctx.quadraticCurveTo(-0.025, 0.15, 0, 0.138); ctx.quadraticCurveTo(0.025, 0.15, 0.055, 0.125); ctx.quadraticCurveTo(0.02, 0.122, 0, 0.128); ctx.quadraticCurveTo(-0.02, 0.122, -0.055, 0.125); }
  ctx.fill();
}

function headFrontDraw(ctx, s) {
  rr(ctx, -0.05, -0.03, 0.1, 0.11, 0.03); ink(ctx, C.skinShade); // neck
  for (const sx of [-1, 1]) { ell(ctx, sx * 0.152, 0.19, 0.035, 0.048); ink(ctx, C.skin); }
  ell(ctx, 0, 0.2, 0.152, 0.172); ink(ctx, C.skin);
  ctx.save(); ell(ctx, 0, 0.2, 0.152, 0.172); ctx.clip();
  ctx.fillStyle = C.hair; ctx.beginPath(); ctx.ellipse(0, 0.36, 0.17, 0.1, 0, 0, Math.PI * 2); ctx.fill(); // hairline under hat
  ctx.fillStyle = C.skinShade; ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.ellipse(0.1, 0.18, 0.07, 0.16, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ell(ctx, 0, 0.2, 0.152, 0.172); ctx.lineWidth = LW; ctx.strokeStyle = C.ink; ctx.stroke();
  // nose
  ctx.beginPath(); ctx.moveTo(-0.012, 0.19); ctx.quadraticCurveTo(-0.025, 0.155, 0.0, 0.152); ctx.quadraticCurveTo(0.02, 0.152, 0.018, 0.165);
  ctx.lineWidth = LW * 0.8; ctx.strokeStyle = C.ink; ctx.stroke();
  faceCommon(ctx, s, 0, false);
}

function headSideDraw(ctx, s) {
  rr(ctx, -0.05, -0.03, 0.1, 0.11, 0.03); ink(ctx, C.skinShade);
  ctx.beginPath();
  ctx.moveTo(-0.13, 0.28); ctx.quadraticCurveTo(-0.16, 0.12, -0.08, 0.05);
  ctx.quadraticCurveTo(0.0, 0.02, 0.09, 0.06); ctx.quadraticCurveTo(0.13, 0.08, 0.13, 0.12);
  ctx.lineTo(0.17, 0.17); ctx.quadraticCurveTo(0.18, 0.195, 0.14, 0.205); // nose
  ctx.quadraticCurveTo(0.15, 0.3, 0.1, 0.35); ctx.quadraticCurveTo(-0.02, 0.4, -0.13, 0.28); ctx.closePath();
  ink(ctx, C.skin);
  ctx.save(); ctx.clip();
  ctx.fillStyle = C.hair; ctx.beginPath(); ctx.ellipse(-0.06, 0.33, 0.13, 0.09, 0.2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(-0.13, 0.2, 0.05, 0.12, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ell(ctx, -0.035, 0.19, 0.035, 0.048); ink(ctx, C.skin); // ear
  ctx.beginPath(); ctx.arc(-0.035, 0.19, 0.018, -1.2, 1.4); ctx.lineWidth = LW * 0.6; ctx.stroke();
  faceCommon(ctx, s, 0, true);
}

function torsoFrontDraw(ctx) {
  const body = () => { ctx.beginPath(); ctx.moveTo(-0.165, -0.02); ctx.lineTo(0.165, -0.02);
    ctx.quadraticCurveTo(0.215, 0.25, 0.205, 0.44); ctx.quadraticCurveTo(0.195, 0.525, 0.1, 0.525);
    ctx.lineTo(-0.1, 0.525); ctx.quadraticCurveTo(-0.195, 0.525, -0.205, 0.44); ctx.quadraticCurveTo(-0.215, 0.25, -0.165, -0.02); ctx.closePath(); };
  body(); ink(ctx, C.shirt);
  clipShade(ctx, body, C.shirtShade, () => { ctx.beginPath(); ctx.moveTo(0.08, -0.05); ctx.quadraticCurveTo(0.16, 0.25, 0.1, 0.56); ctx.lineTo(0.3, 0.56); ctx.lineTo(0.3, -0.05); ctx.fill(); });
  clipShade(ctx, body, C.shirtLight, () => { ctx.fillRect(-0.17, 0.3, 0.03, 0.18); });
  // undershirt V + collar
  ctx.beginPath(); ctx.moveTo(-0.07, 0.525); ctx.lineTo(0, 0.42); ctx.lineTo(0.07, 0.525); ctx.closePath(); ink(ctx, '#f3efe6', LW * 0.8);
  for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx * 0.02, 0.43); ctx.lineTo(sx * 0.1, 0.53); ctx.lineTo(sx * 0.13, 0.46); ctx.closePath(); ink(ctx, C.shirtLight, LW * 0.8); }
  // towel wrapped around the neck
  ctx.beginPath(); ctx.moveTo(-0.13, 0.5); ctx.quadraticCurveTo(0, 0.6, 0.13, 0.5); ctx.lineTo(0.1, 0.47); ctx.quadraticCurveTo(0, 0.54, -0.1, 0.47); ctx.closePath(); ink(ctx, C.towel, LW * 0.9);
  // buttons + pocket
  for (let y = 0.08; y < 0.4; y += 0.08) { ell(ctx, 0, y, 0.011, 0.011); ink(ctx, '#f3efe6', LW * 0.5); }
  rr(ctx, 0.05, 0.27, 0.09, 0.09, 0.012); ink(ctx, null, LW * 0.7);
}

function torsoSideDraw(ctx) {
  const body = () => { ctx.beginPath(); ctx.moveTo(-0.115, -0.02); ctx.lineTo(0.12, -0.02);
    ctx.quadraticCurveTo(0.175, 0.25, 0.14, 0.44); ctx.quadraticCurveTo(0.12, 0.525, 0.04, 0.525);
    ctx.lineTo(-0.06, 0.525); ctx.quadraticCurveTo(-0.145, 0.5, -0.145, 0.4); ctx.quadraticCurveTo(-0.15, 0.2, -0.115, -0.02); ctx.closePath(); };
  body(); ink(ctx, C.shirt);
  clipShade(ctx, body, C.shirtShade, () => { ctx.beginPath(); ctx.moveTo(-0.2, -0.05); ctx.lineTo(-0.06, -0.05); ctx.quadraticCurveTo(-0.1, 0.25, -0.05, 0.56); ctx.lineTo(-0.2, 0.56); ctx.fill(); });
  ctx.beginPath(); ctx.moveTo(0.1, 0.47); ctx.quadraticCurveTo(0.14, 0.2, 0.12, 0.0); ctx.lineWidth = LW * 0.6; ctx.strokeStyle = C.ink; ctx.stroke();
  for (let y = 0.08; y < 0.42; y += 0.08) { ell(ctx, 0.115 + y * 0.03, y, 0.01, 0.01); ink(ctx, '#f3efe6', LW * 0.5); }
  rr(ctx, 0.02, 0.27, 0.08, 0.085, 0.012); ink(ctx, null, LW * 0.7);
  ctx.beginPath(); ctx.moveTo(-0.07, 0.53); ctx.quadraticCurveTo(0.02, 0.58, 0.1, 0.5); ctx.lineTo(0.08, 0.47); ctx.quadraticCurveTo(0.0, 0.53, -0.06, 0.49); ctx.closePath(); ink(ctx, C.towel, LW * 0.9);
}

function bundleDraw(ctx) {
  ctx.lineWidth = LW * 0.7;
  for (let i = -4; i <= 4; i++) {
    ctx.beginPath(); ctx.moveTo(i * 0.006, 0.02); ctx.quadraticCurveTo(i * 0.02, 0.14, i * 0.03 + 0.01, 0.24);
    ctx.strokeStyle = i % 2 ? C.leaf : C.leafLight; ctx.lineWidth = 0.016; ctx.stroke();
  }
  ctx.strokeStyle = C.ink; ctx.lineWidth = LW * 0.5;
  for (let i = -4; i <= 4; i += 2) { ctx.beginPath(); ctx.moveTo(i * 0.006, 0.02); ctx.quadraticCurveTo(i * 0.02, 0.14, i * 0.03 + 0.01, 0.24); ctx.stroke(); }
  rr(ctx, -0.035, -0.045, 0.07, 0.05, 0.02); ink(ctx, C.root, LW * 0.7); // muddy roots
  rr(ctx, -0.03, 0.0, 0.06, 0.02, 0.008); ink(ctx, '#c08a3e', LW * 0.6); // tie
}
function pinchDraw(ctx) {
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath(); ctx.moveTo(i * 0.004, 0); ctx.quadraticCurveTo(i * 0.015, 0.08, i * 0.025, 0.14);
    ctx.strokeStyle = i ? C.leafLight : C.leaf; ctx.lineWidth = 0.014; ctx.stroke();
  }
  rr(ctx, -0.015, -0.03, 0.03, 0.035, 0.01); ink(ctx, C.root, LW * 0.5);
}

/* ------------------------------ part sets ------------------------------ */
function frontParts() {
  return {
    hips: { parent: null, at: [0, 0.87], z: 0.006, rect: [-0.235, -0.13, 0.235, 0.2], draw: (c) => sarungDraw(c, -0.2, 0.4) },
    torso: { parent: 'hips', at: [0, 0.12], z: -0.006, rect: [-0.24, -0.05, 0.24, 0.62], draw: torsoFrontDraw },
    head: { parent: 'torso', at: [0, 0.49], z: -0.004, rect: [-0.205, -0.045, 0.205, 0.39], draw: headFrontDraw, live: true },
    hat: { parent: 'head', at: [0, 0.3], z: 0.014, rect: [-0.395, -0.05, 0.395, 0.24], draw: hatDraw },
    towel: towelEnd('torso', [-0.085, 0.49], 0.02),
    armL: upperArm(0.014, 'torso', [-0.19, 0.45]), foreL: { ...forearm(0.003), parent: 'armL' }, handL: { ...hand(0.003, 1), parent: 'foreL' },
    armR: upperArm(0.014, 'torso', [0.19, 0.45]), foreR: { ...forearm(0.003), parent: 'armR' }, handR: { ...hand(0.003, -1), parent: 'foreR' },
    thighL: thigh(-0.012, [-0.088, -0.02]), shinL: { ...shin(0.003), parent: 'thighL' }, footL: { ...footFront(0.003), parent: 'shinL' },
    thighR: thigh(-0.012, [0.088, -0.02]), shinR: { ...shin(0.003), parent: 'thighR' }, footR: { ...footFront(0.003), parent: 'shinR' },
  };
}
function sideParts() {
  const p = {
    hips: { parent: null, at: [0, 0.87], z: 0.004, rect: [-0.175, -0.13, 0.175, 0.2], draw: (c) => sarungDraw(c, -0.14, 0.28) },
    torso: { parent: 'hips', at: [0, 0.12], z: -0.004, rect: [-0.18, -0.05, 0.2, 0.62], draw: torsoSideDraw },
    head: { parent: 'torso', at: [0.02, 0.49], z: 0.004, rect: [-0.2, -0.045, 0.205, 0.415], draw: headSideDraw, live: true },
    hat: { parent: 'head', at: [0.0, 0.3], z: 0.012, rect: [-0.395, -0.05, 0.395, 0.24], draw: hatDraw },
    towel: towelEnd('torso', [0.075, 0.48], 0.022),
    // far = behind the body (z<0), near = in front (z>0)
    armF: upperArm(-0.034, 'torso', [0.0, 0.45]), foreF: { ...forearm(-0.003), parent: 'armF' }, handF: { ...hand(-0.003, 1), parent: 'foreF' },
    armN: upperArm(0.034, 'torso', [0.0, 0.45]), foreN: { ...forearm(0.003), parent: 'armN' }, handN: { ...hand(0.003, 1), parent: 'foreN' },
    thighF: thigh(-0.02, [0, -0.02]), shinF: { ...shin(-0.003), parent: 'thighF' }, footF: { ...footSide(-0.003), parent: 'shinF' },
    thighN: thigh(0.02, [0, -0.02]), shinN: { ...shin(0.003), parent: 'thighN' }, footN: { ...footSide(0.003), parent: 'shinN' },
    bundle: { parent: 'handF', at: [0.0, -0.08], z: -0.012, rect: [-0.08, -0.06, 0.1, 0.26], draw: bundleDraw },
    pinch: { parent: 'handN', at: [0.0, -0.09], z: 0.012, rect: [-0.05, -0.045, 0.06, 0.155], draw: pinchDraw },
  };
  p.handN.markers = { tip: [0, -0.115] };
  return p;
}

/* ------------------------------ puppet + poses ------------------------------ */
export const LIMB = { upperArm: 0.28, forearm: 0.245, handTip: 0.115, thigh: 0.4, shin: 0.385 };

export function createDarmoPaper({ thickness = 0.026 } = {}) {
  ensurePaperGrain();
  const state = { blink: 1, talk: 0, brow: 0 };
  const front = createPaperPuppet({ parts: frontParts(), thickness, state });
  const side = createPaperPuppet({ parts: sideParts(), thickness, state });
  const root = new THREE.Group();      // world position + yaw (set by the actor)
  const flipper = new THREE.Group();   // paper-flip spin + mirror
  root.add(flipper); flipper.add(front.root, side.root);
  side.root.visible = false;
  side.joints.bundle.visible = false; side.joints.pinch.visible = false;
  return {
    root, flipper, front, side, state,
    get view() { return front.root.visible ? 'front' : 'side'; },
    setView(v) { front.root.visible = v === 'front'; side.root.visible = v === 'side'; },
    active() { return front.root.visible ? front : side; },
    setThickness(t) { front.setThickness(t); side.setThickness(t); },
  };
}

const R = (j, a) => { j.rotation.z = a; };

/** reset every joint to its rest pose */
export function restPose(p) {
  for (const j of Object.values(p.joints)) { j.rotation.set(0, 0, 0); j.position.copy(j.userData.rest); j.scale.set(1, 1, 1); }
}

export function poseIdleFront(p, t) {
  restPose(p);
  const J = p.joints, b = Math.sin(t * 2.2);
  J.torso.position.y += b * 0.004;
  R(J.armL, -0.08 - b * 0.02); R(J.foreL, 0.12); R(J.armR, 0.08 + b * 0.02); R(J.foreR, -0.12);
  R(J.head, Math.sin(t * 1.3) * 0.04);
  R(J.towel, Math.sin(t * 1.7) * 0.05);
}

export function poseWaveFront(p, t) {
  poseIdleFront(p, t);
  const J = p.joints;
  R(J.armR, 2.55); R(J.foreR, 0.35 + Math.sin(t * 9) * 0.45); R(J.handR, Math.sin(t * 9 + 0.6) * 0.2);
  R(J.head, -0.06 + Math.sin(t * 2) * 0.03);
}

/** walk cycle, phase in radians; returns which foot is the stance foot ('N' | 'F') */
export function poseWalkSide(p, phase, t, { carry = false } = {}) {
  restPose(p);
  const J = p.joints;
  const leg = (thighJ, shinJ, footJ, ph) => {
    const th = 0.42 * Math.sin(ph);
    const kn = -0.08 - 0.95 * Math.pow(Math.max(0, Math.cos(ph)), 2);
    R(thighJ, th); R(shinJ, kn);
    const toeOff = Math.max(0, -Math.sin(ph)) * Math.max(0, -Math.cos(ph)) * 0.9;
    R(footJ, -(th + kn) + toeOff * 0.6);
  };
  leg(J.thighN, J.shinN, J.footN, phase);
  leg(J.thighF, J.shinF, J.footF, phase + Math.PI);
  // arms swing opposite to the leg on the same side
  R(J.armN, -0.5 * Math.sin(phase)); R(J.foreN, 0.25 + 0.3 * Math.max(0, -Math.sin(phase)));
  R(J.armF, carry ? 0.9 : 0.5 * Math.sin(phase)); R(J.foreF, carry ? 1.1 : 0.25 + 0.3 * Math.max(0, Math.sin(phase)));
  R(J.torso, -0.07 + Math.sin(phase * 2) * 0.015);
  R(J.head, 0.05 - Math.sin(phase * 2 + 0.6) * 0.025);
  R(J.towel, 0.18 + Math.sin(phase * 2 + 1.2) * 0.12); // secondary motion lags the body
  R(J.hips, Math.sin(phase) * 0.03);
  return Math.cos(phase) < 0 ? 'N' : 'F';
}

/**
 * planting cycle (k in [0,1)): reach the near hand to `target` (root-local {x,y}) with IK.
 * Pose-to-pose: anticipation (lift) -> fast push into the mud -> hold -> recover.
 */
export function posePlantSide(p, k, target) {
  restPose(p);
  const J = p.joints;
  // Real 'tandur' posture: the torso points DOWN past horizontal (head lower than hips) with
  // fairly straight legs. Only then do the shoulders drop to ~arm length (0.64 m) above the
  // mud. A torso that stops at horizontal leaves the hand ~20 cm short. Angles are absolute
  // ("world" in the puppet plane) and converted to relative joint rotations.
  // Body follows the hand (never static): rises a little while the hand fetches a seedling
  // (anticipation), drops fast with the push (accelerating), holds, then settles slowly.
  const dT = keys(k, [[0, 0], [0.26, 0.12, 'inOutSine'], [0.42, -0.1, 'inCubic'], [0.5, -0.14, 'outQuad'], [0.62, -0.1, 'inOutSine'], [0.92, 0, 'inOutCubic'], [1, 0]]);
  const hips = -0.7 + dT * 0.35, torsoW = -2.25 + dT;
  R(J.hips, hips);
  R(J.torso, torsoW - hips);
  R(J.head, -0.55 - torsoW - dT * 0.6); // head counter-moves: eyes stay on the hand (overlap)
  R(J.towel, 0 - torsoW);        // towel hangs straight down (spring adds the lag)
  const leg = (thW, shW, thighJ, shinJ, footJ) => { R(thighJ, thW - hips); R(shinJ, shW - thW); R(footJ, -shW); }; // feet flat
  leg(0.45, -0.38, J.thighN, J.shinN, J.footN);
  leg(0.05, -0.5, J.thighF, J.shinF, J.footF);
  // far hand holds the seedling bundle below the chest
  // ...and offers it forward when the planting hand comes to take one
  const offer = keys(k, [[0, 0], [0.22, 0.35, 'inOutSine'], [0.4, 0, 'inOutCubic'], [1, 0]]);
  R(J.armF, 0.25 - torsoW + offer); R(J.foreF, 0.45 - offer * 0.5); R(J.handF, -0.2);
  return { J, k, target };
}

/** finish the plant pose once the puppet is grounded: IK the near arm to target */
export function plantReach(p, k, target) {
  const J = p.joints;
  // keyframes for the hand target height above the mud: lift -> plunge -> hold -> recover
  // pose-to-pose, every segment eased: fetch (slow-in/out) -> wind-up (inBack = small lift
  // before the drop) -> fast plunge -> press -> quick pull-out (outCubic) -> settle
  const lift = keys(k, [[0, 0], [0.26, 0.22, 'inOutSine'], [0.42, -0.02, 'inBack'], [0.5, -0.035, 'outQuad'], [0.62, -0.02, 'inOutSine'], [0.76, 0.2, 'outCubic'], [1, 0, 'inOutSine']]);
  const reachX = keys(k, [[0, 0], [0.24, -0.1, 'inOutSine'], [0.4, 0.02, 'outCubic'], [0.5, 0, 'inOutSine'], [1, 0]]);
  p.root.updateMatrixWorld(true);
  const sh = p.root.worldToLocal(J.armN.getWorldPosition(new THREE.Vector3()));
  const parentA = planeAngle(J.torso, p.root);
  const tgt = { x: target.x + reachX, y: target.y + lift };
  const ik = solveIK2({ x: sh.x, y: sh.y }, tgt, LIMB.upperArm, LIMB.forearm + LIMB.handTip, parentA, 1);
  R(J.armN, ik.upper); R(J.foreN, ik.lower); R(J.handN, 0);
  return { planted: k >= 0.42 && k < 0.62 };
}
