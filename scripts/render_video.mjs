#!/usr/bin/env node
/**
 * Multi-Worker Parallel Headless MP4 Renderer, any format (Playwright Chromium + FFmpeg)
 * Splits frames across CPU cores for 4x-8x faster cloud rendering, then stitches seamlessly with audio.
 *
 * Usage:
 *   node scripts/render_video.mjs projects/penjaga-lampu-terakhir [--format 16:9]   (default: "format" in the storyboard, else 9:16)
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { repoRoot, startServer, openStudio } from './lib.mjs';
import { formatOf } from '../src/engine/format.js';
import { expandStoryboard, totalDuration as projectDuration } from '../src/engine/timeline.js';

const projectArg = process.argv[2];
if (!projectArg) {
  console.error('Usage: node scripts/render_video.mjs <project_dir>');
  process.exit(1);
}

const projectDir = path.resolve(repoRoot, projectArg);
const storyboardPath = path.join(projectDir, 'storyboard.json');
const outDir = path.join(projectDir, 'output');
const segDir = path.join(outDir, '_segments');
const timingsPath = path.join(outDir, 'timings.json');
const voicePath = path.join(outDir, 'voice.mp3');

if (!fs.existsSync(storyboardPath)) {
  console.error(`Missing storyboard: ${storyboardPath}`);
  process.exit(1);
}

const storyboard = expandStoryboard(JSON.parse(fs.readFileSync(storyboardPath, 'utf-8')));
const timings = fs.existsSync(timingsPath) ? JSON.parse(fs.readFileSync(timingsPath, 'utf-8')) : null;
fs.mkdirSync(segDir, { recursive: true });

const fps = storyboard.fps || 24;
const askedFormat = process.argv.includes('--format') ? process.argv[process.argv.indexOf('--format') + 1] : null;
const { id: formatId, w: renderW, h: renderH, outW: exportW, outH: exportH } = formatOf(storyboard, askedFormat);
const totalDuration = projectDuration(storyboard, timings);
const totalFrames = Math.max(1, Math.ceil(totalDuration * fps));
const projectSlug = path.basename(projectDir);
const outputMp4 = path.join(outDir, `${projectSlug}${askedFormat ? `_${formatId.replace(':', 'x')}` : ''}.mp4`);
const workerCount = Math.min(Number(process.env.RENDER_WORKERS || Math.max(2, Math.min(6, os.cpus().length))), totalFrames);

function runFfmpeg(args) {
  return new Promise((resolve, reject) => {
    const p = spawn('ffmpeg', args, { stdio: ['ignore', 'ignore', 'pipe'] });
    let err = '';
    p.stderr.on('data', (d) => { err += d.toString(); });
    p.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited ${code}\n${err}`))));
  });
}

async function renderChunk(workerIdx, startFrame, endFrame, port, progressCb) {
  const segMp4 = path.join(segDir, `seg_${String(workerIdx).padStart(2, '0')}.mp4`);
  const { browser, page } = await openStudio({ port, w: renderW, h: renderH, storyboard, timings });

  try {
    const scaleFilter = renderW !== exportW || renderH !== exportH ? ['-vf', `scale=${exportW}:${exportH}:flags=lanczos`] : [];
    const ff = spawn(
      'ffmpeg',
      [
        '-y',
        '-f', 'image2pipe',
        '-vcodec', 'mjpeg',
        '-framerate', String(fps),
        '-i', '-',
        ...scaleFilter,
        '-c:v', 'libx264',
        '-pix_fmt', 'yuv420p',
        '-preset', 'veryfast',
        '-crf', '18',
        segMp4,
      ],
      { stdio: ['pipe', 'ignore', 'pipe'] }
    );
    let ffErr = '';
    ff.stderr.on('data', (d) => { ffErr += d.toString(); });

    const stage = page.locator('#stage');
    for (let f = startFrame; f < endFrame; f++) {
      await page.evaluate((s) => window.__renderAtTime(s), f / fps);
      const buf = await stage.screenshot({ type: 'jpeg', quality: 90 });
      if (!ff.stdin.write(buf)) {
        await new Promise((res) => ff.stdin.once('drain', res));
      }
      progressCb();
    }
    ff.stdin.end();

    await new Promise((resolve, reject) => {
      ff.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`segment ${workerIdx} ffmpeg ${code}\n${ffErr}`))));
    });
    return segMp4;
  } finally {
    await browser.close();
  }
}

async function run() {
  const { server, port } = await startServer();
  const t0 = Date.now();
  let doneFrames = 0;

  console.log(
    `[Render] ${totalFrames} frames (${renderW}x${renderH} -> ${exportW}x${exportH}, ${totalDuration.toFixed(2)}s @ ${fps}fps) using ${workerCount} parallel workers`
  );

  const chunkSize = Math.ceil(totalFrames / workerCount);
  const tasks = [];
  for (let i = 0; i < workerCount; i++) {
    const s = i * chunkSize;
    const e = Math.min(totalFrames, s + chunkSize);
    if (s >= e) break;
    tasks.push(
      renderChunk(i, s, e, port, () => {
        doneFrames++;
        if (doneFrames % (fps * 2) === 0 || doneFrames === totalFrames) {
          const pct = Math.round((doneFrames / totalFrames) * 100);
          const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
          console.log(`[Render] ${doneFrames}/${totalFrames} (${pct}%) - ${elapsed}s elapsed`);
        }
      })
    );
  }

  try {
    const segments = await Promise.all(tasks);
    const concatList = path.join(segDir, 'concat.txt');
    fs.writeFileSync(concatList, segments.map((s) => `file '${s}'`).join('\n') + '\n', 'utf-8');

    const stitchArgs = ['-y', '-f', 'concat', '-safe', '0', '-i', concatList];
    if (fs.existsSync(voicePath)) {
      stitchArgs.push('-i', voicePath, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', outputMp4);
    } else {
      stitchArgs.push('-c:v', 'copy', '-movflags', '+faststart', outputMp4);
    }
    await runFfmpeg(stitchArgs);
    fs.rmSync(segDir, { recursive: true, force: true });

    const totalSec = ((Date.now() - t0) / 1000).toFixed(1);
    console.log(`[Render] Done in ${totalSec}s! Saved MP4 to ${outputMp4}`);
  } finally {
    server.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
