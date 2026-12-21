#!/usr/bin/env node
/**
 * Deterministic Headless 1080x1920 MP4 Renderer (Playwright Chromium + FFmpeg)
 *
 * Usage:
 *   node scripts/render_video.mjs projects/demo-city
 */

import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';

const repoRoot = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const projectArg = process.argv[2];
if (!projectArg) {
  console.error('Usage: node scripts/render_video.mjs <project_dir>');
  process.exit(1);
}

const projectDir = path.resolve(repoRoot, projectArg);
const storyboardPath = path.join(projectDir, 'storyboard.json');
const outDir = path.join(projectDir, 'output');
const timingsPath = path.join(outDir, 'timings.json');
const voicePath = path.join(outDir, 'voice.mp3');

if (!fs.existsSync(storyboardPath)) {
  console.error(`Missing storyboard: ${storyboardPath}`);
  process.exit(1);
}

const storyboard = JSON.parse(fs.readFileSync(storyboardPath, 'utf-8'));
const timings = fs.existsSync(timingsPath) ? JSON.parse(fs.readFileSync(timingsPath, 'utf-8')) : null;
fs.mkdirSync(outDir, { recursive: true });

const fps = storyboard.fps || 30;
const totalDuration = timings?.totalDuration || storyboard.scenes.reduce((a, s) => a + (s.duration || 4), 0);
const totalFrames = Math.max(1, Math.ceil(totalDuration * fps));
const projectSlug = path.basename(projectDir);
const outputMp4 = path.join(outDir, `${projectSlug}.mp4`);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
};

function startStaticServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const cleanUrl = (req.url || '/').split('?')[0];
      const filePath = path.join(repoRoot, cleanUrl);
      if (!filePath.startsWith(repoRoot) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const ext = path.extname(filePath);
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, port: addr.port });
    });
  });
}

async function run() {
  const { server, port } = await startStaticServer();
  const browser = await chromium.launch({
    headless: true,
    args: [
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-webgl',
      '--ignore-gpu-blocklist',
      '--no-sandbox',
    ],
  });

  try {
    const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
    page.on('pageerror', (err) => console.error('[Player Error]', err));

    await page.goto(`http://127.0.0.1:${port}/src/engine/player.html?headless=1`, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => window.__studioReady === true);
    await page.evaluate(({ sb, tm }) => window.__loadProject(sb, tm), { sb: storyboard, tm: timings });

    const ffmpegArgs = [
      '-y',
      '-f', 'image2pipe',
      '-vcodec', 'png',
      '-framerate', String(fps),
      '-i', '-',
    ];
    if (fs.existsSync(voicePath)) {
      ffmpegArgs.push('-i', voicePath, '-c:a', 'aac', '-b:a', '192k', '-shortest');
    }
    ffmpegArgs.push(
      '-c:v', 'libx264',
      '-pix_fmt', 'yuv420p',
      '-preset', 'medium',
      '-crf', '18',
      '-movflags', '+faststart',
      outputMp4
    );

    const ff = spawn('ffmpeg', ffmpegArgs, { stdio: ['pipe', 'inherit', 'pipe'] });
    let ffErr = '';
    ff.stderr.on('data', (d) => { ffErr += d.toString(); });

    const stage = page.locator('#stage');
    console.log(`[Render] Rendering ${totalFrames} frames (${totalDuration.toFixed(2)}s @ ${fps}fps) -> ${outputMp4}`);

    for (let f = 0; f < totalFrames; f++) {
      const sec = f / fps;
      await page.evaluate((s) => window.__renderAtTime(s), sec);
      const buf = await stage.screenshot({ type: 'png' });
      if (!ff.stdin.write(buf)) {
        await new Promise((res) => ff.stdin.once('drain', res));
      }
      if ((f + 1) % fps === 0 || f === totalFrames - 1) {
        process.stdout.write(`\r[Render] Frame ${f + 1}/${totalFrames} (${Math.round(((f + 1) / totalFrames) * 100)}%)`);
      }
    }
    process.stdout.write('\n');
    ff.stdin.end();

    await new Promise((resolve, reject) => {
      ff.on('close', (code) => {
        if (code === 0) resolve();
        else reject(new Error(`ffmpeg exited with code ${code}\n${ffErr}`));
      });
    });

    console.log(`[Render] Done! Saved MP4 to ${outputMp4}`);
  } finally {
    await browser.close();
    server.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
