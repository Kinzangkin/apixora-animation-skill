// Shot Resolver — turns storyboard.json + timings.json into per-frame render options.
// Shared by the HTML Director Preview and the headless MP4 player so both show EXACTLY the same cut.
//
// A scene (one narration line) may contain several SHOTS that cut on specific spoken words:
//   scene.shots = [
//     { at: 0, cameraConfig: {...}, actors: [...], overlay: {...} },
//     { at: { word: "kertas" }, ... },        // cut right before the word "kertas" in this scene
//     { at: 2.4, environment: "hospital_lobby", lighting: "vibrant_day", ... }
//   ]
// Actor spec: { character, props, mood, speaks, pos:[x,z], to:[x,z], facing, clamp }
//   props.actionT: "shot" -> animated 0..1 across the shot (e.g. crouch_pickup)
//   speaks: true -> lip-sync only while this scene's words are spoken (LESSON #013)
// sceneProps values "shot" are replaced by the shot progress (e.g. doorOpen: "shot").

function clamp01(x) {
  return Math.max(0, Math.min(1, x));
}

function sceneIndexAt(tm, sec) {
  for (let i = 0; i < tm.scenes.length; i++) if (sec >= tm.scenes[i].start && sec < tm.scenes[i].end) return i;
  return sec < 0 ? 0 : tm.scenes.length - 1;
}

function shotStartSec(shot, sceneIdx, sceneStart, words) {
  const at = shot.at ?? 0;
  if (typeof at === 'number') return sceneStart + at;
  const target = String(at.word || '').toLowerCase();
  let n = at.occurrence ?? 1;
  for (const w of words) {
    if (w.sceneIndex !== sceneIdx) continue;
    if (w.word.toLowerCase().startsWith(target) && --n === 0) return Math.max(sceneStart, w.start - (at.lead ?? 0.06));
  }
  return sceneStart;
}

export function listShots(sb, tm) {
  const out = [];
  sb.scenes.forEach((sc, i) => {
    const st = tm.scenes[i];
    const shots = sc.shots && sc.shots.length ? sc.shots : [{ at: 0 }];
    const starts = shots.map((sh) => shotStartSec(sh, i, st.start, tm.words));
    shots.forEach((sh, k) => out.push({ sceneIndex: i, shotIndex: k, start: starts[k], end: k + 1 < shots.length ? starts[k + 1] : st.end }));
  });
  return out;
}

export function resolveFrame(sb, tm, sec) {
  const i = sceneIndexAt(tm, sec);
  const sc = sb.scenes[i];
  const st = tm.scenes[i];
  const shots = sc.shots && sc.shots.length ? sc.shots : [{ at: 0 }];
  const starts = shots.map((sh) => shotStartSec(sh, i, st.start, tm.words));
  let k = 0;
  for (let j = 0; j < shots.length; j++) if (sec >= starts[j]) k = j;
  const shot = shots[k];
  const shotStart = starts[k];
  const shotEnd = k + 1 < shots.length ? starts[k + 1] : st.end;
  const shotProgress = clamp01((sec - shotStart) / Math.max(0.01, shotEnd - shotStart));
  const sceneProgress = clamp01((sec - st.start) / Math.max(0.01, st.end - st.start));

  let speaking = false;
  for (const w of tm.words) {
    if (w.sceneIndex === i && sec >= w.start - 0.03 && sec <= w.end + 0.05) {
      speaking = true;
      break;
    }
  }
  const talkAmp = speaking ? 0.25 + 0.75 * Math.abs(Math.sin(sec * 18) * Math.cos(sec * 7.2)) : 0;

  const pick = (key, dflt) => shot[key] ?? sc[key] ?? sb[key] ?? dflt;
  const sceneProps = { ...(sc.sceneProps || {}), ...(shot.sceneProps || {}) };
  Object.keys(sceneProps).forEach((key) => {
    if (sceneProps[key] === 'shot') sceneProps[key] = shotProgress;
  });

  const defaultsFor = (ch) =>
    ch === 'elder_keeper' ? sb.elderProps || {} : ch === 'hero_streetwear' || !ch ? sb.characterProps || {} : {};
  const actorSpecs = shot.actors || sc.actors || null;
  const actors = actorSpecs
    ? actorSpecs.map((a) => {
        const ch = a.character || sb.character;
        const props = { ...defaultsFor(ch), ...(a.props || {}) };
        if (props.actionT === 'shot') props.actionT = shotProgress;
        const talking = a.speaks && speaking;
        return {
          character: ch,
          mood: talking ? a.talkMood || 'talking' : a.mood || 'idle',
          props,
          pos: a.pos,
          to: a.to,
          facing: a.facing,
          clamp: a.clamp,
          talkAmplitude: talking ? talkAmp : 0,
        };
      })
    : null;

  const cameraConfig = shot.cameraConfig || sc.cameraConfig || null;
  const renderOpts = {
    time: sec,
    environment: pick('environment', 'city_street'),
    character: pick('character', 'hero_streetwear'),
    lighting: pick('lighting', 'golden_hour'),
    mood: speaking ? sc.mood || 'talking' : sc.idleMood || sc.mood || 'idle',
    camera: pick('camera', 'cinematic_dolly'),
    cameraConfig,
    sceneProgress,
    shotProgress,
    sceneProps,
    trafficSpeed: shot.trafficSpeed ?? sc.trafficSpeed ?? 1.0,
    aperture: cameraConfig?.aperture ?? sc.aperture ?? sb.aperture ?? 0.2,
    focusDist: cameraConfig ? 'auto' : sc.focusDist ?? 4.4,
    saturation: sb.saturation,
    contrast: sb.contrast,
    actors,
    characterProps: { ...defaultsFor(sc.character || sb.character), ...(sc.characterProps || {}) },
    heroPosition: sc.heroPosition || [-0.25, 0.056, 2.75],
    talkAmplitude: sc.mood === 'talking' ? talkAmp : 0,
  };

  return {
    sceneIndex: i,
    scene: sc,
    sceneStart: st.start,
    sceneEnd: st.end,
    shot,
    shotIndex: k,
    shotStart,
    shotEnd,
    shotProgress,
    sceneProgress,
    renderOpts,
  };
}
