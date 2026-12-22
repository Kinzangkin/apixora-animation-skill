#!/usr/bin/env node
/**
 * MP4 from a three.js film page (src/three/film.js). The page you previewed IS what gets rendered:
 * same build, same deterministic clock, frame by frame — so revise in the HTML preview, render once.
 *
 *   node scripts/render_three.mjs projects/<slug> [options]
 *     --format 9x16 | 16x9 | 1x1 | 4x5   output aspect (default 9x16 = 1080x1920)
 *     --fps 30                           frame rate (default 30)
 *     --draft                            half resolution, quick check (e.g. 540x960)
 *     --from 3 --to 8                    render only part of the film (seconds)
 *     --workers 3                        parallel browsers (default: cores/2, max 4)
 *     --look realistic --style real --light dusk   page options (same as the preview URL)
 *     --no-build                         reuse projects/<slug>/dist/<slug>.html
 *
 * Output: projects/<slug>/output/<slug>_<format>.mp4 (+ .srt captions). Sound: the page's own effects,
 * rendered offline, mixed with output/narasi.mp3 if present, loudness-normalised to -14 LUFS.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { repoRoot, startServer, findBrowser } from './lib.mjs';

const args = process.argv.slice(2);
const proj = args.find((a) => !a.startsWith('--') && !/^\d/.test(a)) || 'projects/darmo-puppet-test';
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : d; };
const flag = (k) => args.includes('--' + k);

const FORMATS = { '9x16': [1080, 1920], '16x9': [1920, 1080], '1x1': [1080, 1080], '4x5': [1080, 1350] };
const format = opt('format', '9x16');
if (!FORMATS[format]) { console.error(`Unknown --format ${format} (${Object.keys(FORMATS).join(', ')})`); process.exit(1); }
const fps = Number(opt('fps', 30));
const draft = flag('draft');
let [W, H] = FORMATS[format];
if (draft) { W /= 2; H /= 2; }
const DPR = draft ? 1 : 1.5;                 // render 720x1280 CSS px at 1.5x = 1080x1920 (captions keep their layout)
const vw = Math.round(W / DPR), vh = Math.round(H / DPR);

const projDir = path.resolve(repoRoot, proj);
const slug = path.basename(projDir);
const outDir = path.join(projDir, 'output');
const segDir = path.join(outDir, `_seg_${format}`);
fs.mkdirSync(segDir, { recursive: true });
const outMp4 = path.join(outDir, `${slug}_${format}${draft ? '_draft' : ''}.mp4`);

if (!flag('no-build')) execFileSync(process.execPath, [path.join(repoRoot, 'scripts/build_html_short.mjs'), projDir], { stdio: 'inherit' });
const page = `/${path.relative(repoRoot, path.join(projDir, 'dist', `${slug}.html`))}`;
const query = new URLSearchParams({ capture: '1', format, fps: String(fps) });
for (const k of ['look', 'style', 'light']) if (opt(k)) query.set(k, opt(k));

const run = (cmd, a) => new Promise((res, rej) => { const p = spawn(cmd, a, { stdio: ['ignore', 'ignore', 'pipe'] }); let e = ''; p.stderr.on('data', (d) => { e += d; }); p.on('close', (c) => (c ? rej(new Error(`${cmd} ${c}\n${e.slice(-1500)}`)) : res())); });

async function openPage(port) {
  const { chromium } = await import('playwright');
  const browser = await chromium.launch({
    executablePath: findBrowser(chromium),
    args: ['--use-gl=angle', process.env.RENDER_GPU ? '--ignore-gpu-blocklist' : '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--no-sandbox'],
  });
  const p = await browser.newPage({ viewport: { width: vw, height: vh }, deviceScaleFactor: DPR });
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.goto(`http://127.0.0.1:${port}${page}?${query}`);
  await p.waitForFunction(() => window.__filmReady === true, null, { timeout: 180000 }).catch(() => { throw new Error(`Film page failed to load: ${errors.join('; ') || 'timeout'}`); });
  return { browser, p, errors };
}

async function renderChunk(port, idx, f0, f1, onFrame) {
  const seg = path.join(segDir, `seg_${String(idx).padStart(2, '0')}.mp4`);
  const { browser, p, errors } = await openPage(port);
  try {
    const ff = spawn('ffmpeg', ['-y', '-f', 'image2pipe', '-vcodec', 'mjpeg', '-framerate', String(fps), '-i', '-',
      '-vf', `scale=${W}:${H}:flags=lanczos`, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'medium', '-crf', '19', '-maxrate', '16M', '-bufsize', '32M', seg] /* capped bitrate: upload-friendly */, { stdio: ['pipe', 'ignore', 'pipe'] });
    let ffErr = ''; ff.stderr.on('data', (d) => { ffErr += d; });
    for (let f = f0; f < f1; f++) {
      await p.evaluate((i) => window.__film.frame(i), f);
      const buf = await p.screenshot({ type: 'jpeg', quality: 93 });
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
      onFrame();
    }
    ff.stdin.end();
    await new Promise((res, rej) => ff.on('close', (c) => (c ? rej(new Error(`segment ${idx}: ffmpeg ${c}\n${ffErr.slice(-800)}`)) : res())));
    if (errors.length) console.warn(`[worker ${idx}] page errors: ${errors.slice(0, 3).join(' | ')}`);
    return seg;
  } finally { await browser.close(); }
}

const srtTime = (t) => { const ms = Math.max(0, Math.round(t * 1000)); const h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60; return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`; };

const { server, port } = await startServer();
const t0 = Date.now();
try {
  // 1) length, soundtrack and captions from one page
  const meta = await openPage(port);
  const duration = await meta.p.evaluate(() => window.__film.duration);
  const from = Math.max(0, Number(opt('from', 0))), to = Math.min(duration, Number(opt('to', duration)));
  const fA = Math.round(from * fps), fB = Math.round(to * fps);
  const wavB64 = await meta.p.evaluate(() => (window.__soundtrack ? window.__soundtrack() : null));
  const captions = await meta.p.evaluate(() => (window.__captions ? window.__captions() : []));
  const capQA = await meta.p.evaluate(() => window.__captionQA || []);
  const covered = capQA.filter((c) => c.cover > 0.03);
  if (covered.length) console.warn(`[render_three] WARNING: caption covers the character: ${covered.map((c) => `${c.t}s "${c.text}" (${Math.round(c.cover * 100)}%)`).join('; ')}`);
  await meta.browser.close();
  const sfxWav = path.join(segDir, 'sfx.wav');
  if (wavB64) fs.writeFileSync(sfxWav, Buffer.from(wavB64, 'base64'));
  if (captions.length) {
    const srt = captions.map((c, i) => ({ ...c, end: (captions[i + 1]?.t ?? duration) })).filter((c) => c.end > from && c.t < to)
      .map((c, i) => `${i + 1}\n${srtTime(c.t - from)} --> ${srtTime(Math.min(c.end, to) - from - 0.05)}\n${c.text}\n`).join('\n');
    fs.writeFileSync(outMp4.replace(/\.mp4$/, '.srt'), srt);
  }

  // 2) frames, split across parallel browsers (each seeks to its first frame; the clock is deterministic)
  const total = fB - fA;
  const workers = Math.max(1, Math.min(Number(opt('workers', Math.min(4, Math.max(1, Math.floor(os.cpus().length / 2))))), Math.ceil(total / (fps * 2))));
  console.log(`[render_three] ${slug}: ${format} ${W}x${H} @ ${fps} fps, ${(total / fps).toFixed(1)} s = ${total} frames, ${workers} worker(s)`);
  let done = 0;
  const tick = () => { done++; if (done % (fps * 2) === 0 || done === total) console.log(`[render_three] ${done}/${total} frames (${Math.round((done / total) * 100)}%) ${((Date.now() - t0) / 1000).toFixed(0)} s`); };
  const size = Math.ceil(total / workers);
  const segs = await Promise.all([...Array(workers)].map((_, i) => renderChunk(port, i, fA + i * size, Math.min(fB, fA + (i + 1) * size), tick)));

  // 3) stitch + sound (effects [+ narration]) normalised for YouTube / TikTok / Reels
  const list = path.join(segDir, 'concat.txt');
  fs.writeFileSync(list, segs.map((s) => `file '${s}'`).join('\n') + '\n');
  const voice = path.join(outDir, 'narasi.mp3');
  const a = ['-y', '-f', 'concat', '-safe', '0', '-i', list];
  const inputs = [];
  if (fs.existsSync(sfxWav)) inputs.push(['-ss', String(from), '-i', sfxWav]);
  if (fs.existsSync(voice)) inputs.push(['-ss', String(from), '-i', voice]);
  inputs.forEach((x) => a.push(...x));
  if (inputs.length) {
    const mix = inputs.length === 2 ? '[1:a]volume=0.55[s];[2:a][s]amix=inputs=2:duration=longest:normalize=0,' : '[1:a]';
    a.push('-filter_complex', `${mix}loudnorm=I=-14:TP=-1.5:LRA=11[a]`, '-map', '0:v', '-map', '[a]', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-t', String(total / fps));
  }
  a.push('-c:v', 'copy', '-movflags', '+faststart', outMp4);
  await run('ffmpeg', a);
  fs.rmSync(segDir, { recursive: true, force: true });
  console.log(`[render_three] done in ${((Date.now() - t0) / 1000).toFixed(0)} s → ${path.relative(repoRoot, outMp4)}`);
} finally { server.close(); }
