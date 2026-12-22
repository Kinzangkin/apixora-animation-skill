// Deterministic film clock for three.js projects: ONE page is both the HTML preview and the MP4 source.
//
//   const film = createFilm({ duration, fps, reset, step, render });
//   - reset()            put every piece of state back to t = 0 (actor, springs, blur history, props…)
//   - step(dt, t)        advance the simulation by a fixed dt (never real time, never Math.random)
//   - render()           draw the current state
//
// The simulation always runs in fixed sub-steps that line up with video frames, so frame N looks the
// same in the browser preview, after a scrub, and in scripts/render_three.mjs. Seeking backwards
// resets and re-simulates (no rendering while fast-forwarding).
// window.__film = { duration, fps, seek(t), frame(i), play(), pause(), t } is what the renderer drives.

export function seededRandom(seed = 1) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

export function createFilm({ duration, fps = 30, reset, step, render, onTime = null, simRate = 60, segments = [0] }) {
  // segments: start times of hard cuts (scenes). reset(k) puts the state at the start of segment k, so a
  // seek only simulates from the start of its scene (fast scrubbing in long films) and playback calls
  // the same reset(k) when it crosses the cut: preview, seek and MP4 stay identical.
  const sub = Math.max(1, Math.ceil(simRate / fps));
  const dt = 1 / (fps * sub);      // sim step: an exact divisor of one video frame
  let n = 0;                       // sim steps done since t = 0
  let playing = false, last = 0, acc = 0, fastForward = false;
  const total = () => Math.round(duration * fps * sub);
  let segStep = [0];
  const setSegments = (list) => { segStep = [...new Set([0, ...list.map((t) => Math.round(t / dt))])].sort((a, b) => a - b); };
  setSegments(segments);
  const segOf = (k) => { let i = 0; while (i + 1 < segStep.length && segStep[i + 1] <= k) i++; return i; };
  function stepOnce() {
    n++;
    const k = segStep.indexOf(n);
    if (k > 0) reset(k); else step(dt, n * dt);
  }
  function advanceTo(target) {
    target = Math.max(0, Math.min(total(), target));
    const sT = segOf(target);
    if (target < n || sT !== segOf(n)) { reset(sT); n = segStep[sT]; }
    fastForward = target - n > sub;     // skipping ahead: the app can mute sounds, skip HUD work…
    while (n < target) stepOnce();
    fastForward = false;
  }
  const api = {
    get duration() { return duration; }, set duration(v) { duration = v; },
    fps, dt, setSegments,
    get segments() { return segStep.map((k) => k * dt); },
    get t() { return n * dt; },
    get playing() { return playing; },
    get fastForward() { return fastForward; },
    /** optional master clock during playback (e.g. () => audio.currentTime): the film follows it */
    clock: null,
    seek(t) { advanceTo(Math.round(t / dt)); render(); onTime && onTime(api.t); return api.t; },
    frame(i) { advanceTo(i * sub); render(); onTime && onTime(api.t); return api.t; },
    frames: () => Math.ceil(duration * fps),
    /** state was changed outside the clock (e.g. a dry run to measure the story): start over */
    restart() { reset(0); n = 0; render(); onTime && onTime(0); },
    play() { if (n >= total()) api.seek(0); playing = true; last = performance.now(); acc = 0; },
    pause() { playing = false; },
    toggle() { playing ? api.pause() : api.play(); },
    // real-time playback: call from requestAnimationFrame; advances in the same fixed steps
    tick(now) {
      if (!playing) return;
      if (api.clock) {
        const target = Math.min(total(), Math.round(api.clock() / dt));
        if (target !== n) { if (target < n - sub * 2 || target > n + sub * 30) advanceTo(target); else { fastForward = target - n > sub * 3; while (n < target) stepOnce(); fastForward = false; } render(); onTime && onTime(api.t); }
      } else {
        acc += Math.min(0.1, (now - last) / 1000); last = now;
        const steps = Math.floor(acc / dt);
        if (steps <= 0) return;
        acc -= steps * dt;
        for (let i = 0; i < steps && n < total(); i++) stepOnce();
        render(); onTime && onTime(api.t);
      }
      if (n >= total()) playing = false;
    },
  };
  reset(0);
  window.__film = api;
  return api;
}

// Offline sound: the app logs sound events while the film runs; this renders them into a WAV
// (base64) with an OfflineAudioContext so the MP4 carries exactly the sounds of the preview.
//   synth: { name: (ctx, when, out) => void } — the same functions the live preview plays
export async function renderSoundtrack(events, synth, duration, sampleRate = 48000) {
  const ctx = new OfflineAudioContext(2, Math.ceil(duration * sampleRate), sampleRate);
  const out = ctx.createGain(); out.gain.value = 0.9; out.connect(ctx.destination);
  for (const e of events) if (synth[e.name] && e.t < duration) synth[e.name](ctx, e.t, out);
  const buf = await ctx.startRendering();
  return wavBase64(buf);
}

function wavBase64(buf) {
  const ch = buf.numberOfChannels, len = buf.length, bytes = 44 + len * ch * 2;
  const v = new DataView(new ArrayBuffer(bytes));
  const w = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); v.setUint32(4, bytes - 8, true); w(8, 'WAVE'); w(12, 'fmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, ch, true); v.setUint32(24, buf.sampleRate, true);
  v.setUint32(28, buf.sampleRate * ch * 2, true); v.setUint16(32, ch * 2, true); v.setUint16(34, 16, true);
  w(36, 'data'); v.setUint32(40, len * ch * 2, true);
  const data = [...Array(ch)].map((_, c) => buf.getChannelData(c));
  let o = 44;
  for (let i = 0; i < len; i++) for (let c = 0; c < ch; c++) { v.setInt16(o, Math.max(-1, Math.min(1, data[c][i])) * 0x7fff, true); o += 2; }
  const u8 = new Uint8Array(v.buffer); let s = '';
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  return btoa(s);
}

// Output formats. The preview letterboxes the stage to the chosen aspect; the renderer sets the viewport.
export const FORMATS = {
  '9x16': { w: 1080, h: 1920, label: '9:16 · Shorts / Reels / TikTok' },
  '16x9': { w: 1920, h: 1080, label: '16:9 · YouTube' },
  '1x1': { w: 1080, h: 1080, label: '1:1 · Feed' },
  '4x5': { w: 1080, h: 1350, label: '4:5 · Instagram feed' },
};
