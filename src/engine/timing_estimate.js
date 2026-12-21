// Offline narration timing estimator.
// Produces the same shape as scripts/generate_voice.py -> output/timings.json
// ({ totalDuration, scenes:[{index,start,end,duration}], words:[{word,start,end,sceneIndex}] })
// so the Director Preview, captions and renderer work BEFORE real TTS audio exists
// (e.g. when the TTS host is unreachable). Replace with the real timings.json once voice is generated.

function rateMultiplier(rate) {
  // edge-tts style "+6%" / "-10%"
  const m = /^([+-]?\d+)%$/.exec(String(rate || '').trim());
  return m ? 1 + Number(m[1]) / 100 : 1;
}

export function estimateTimings(storyboard) {
  const baseWps = storyboard.estimateWordsPerSec || 2.55; // id-ID neural voices ≈ 150 wpm
  const gap = Number(storyboard.sceneGapSec ?? 0.25);
  const defRate = storyboard.voiceRate || '+0%';
  const scenes = [];
  const words = [];
  let cursor = 0;

  (storyboard.scenes || []).forEach((sc, idx) => {
    const text = (sc.text || '').trim();
    const wps = baseWps * rateMultiplier(sc.voiceRate || defRate);
    let local = 0;
    if (text) {
      const tokens = text.split(/\s+/).filter(Boolean);
      tokens.forEach((tok) => {
        const clean = tok.replace(/["“”]/g, '');
        const syll = Math.max(1, (clean.match(/[aiueoAIUEO]+/g) || []).length);
        const dur = Math.max(0.16, (syll / 2.3) / wps * 1.0);
        words.push({
          word: clean.replace(/[.,!?…:;]+$/g, ''),
          start: +(cursor + local).toFixed(3),
          end: +(cursor + local + dur).toFixed(3),
          sceneIndex: idx,
        });
        local += dur;
        if (/[.!?]$/.test(tok)) local += 0.42;
        else if (/(\.\.\.|…)$/.test(tok)) local += 0.55;
        else if (/[,;:]$/.test(tok)) local += 0.2;
      });
    }
    const dur = Math.max(text ? local : 0, Number(sc.minDuration || 0), text ? 0 : Number(sc.duration || 2));
    const start = cursor;
    const end = cursor + dur + gap;
    scenes.push({ index: idx, start: +start.toFixed(3), end: +end.toFixed(3), duration: +(end - start).toFixed(3) });
    cursor = end;
  });

  return { totalDuration: +cursor.toFixed(3), scenes, words, estimated: true };
}
