// Shared by render_video, snapshot and preview: static server + headless Chromium with the studio loaded.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { expandStoryboard } from '../src/engine/timeline.js';

export const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4' };

export function startServer(port = 0) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const file = path.join(repoRoot, decodeURIComponent((req.url || '/').split('?')[0]));
      if (!file.startsWith(repoRoot + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('Not found'); return; }
      const size = fs.statSync(file).size, type = MIME[path.extname(file)] || 'application/octet-stream';
      const m = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || ''); // audio seeking needs range requests
      if (m && Number(m[1]) < size) {
        const a = Number(m[1]), b = m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
        res.writeHead(206, { 'Content-Type': type, 'Content-Range': `bytes ${a}-${b}/${size}`, 'Accept-Ranges': 'bytes', 'Content-Length': b - a + 1 });
        fs.createReadStream(file, { start: a, end: b }).pipe(res);
      } else { res.writeHead(200, { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Content-Length': size }); fs.createReadStream(file).pipe(res); }
    });
    server.on('error', reject);
    server.listen(port, '127.0.0.1', () => resolve({ server, port: server.address().port }));
  });
}

export function loadProject(arg) {
  const dir = path.resolve(repoRoot, arg);
  const sbPath = path.join(dir, 'storyboard.json');
  if (!fs.existsSync(sbPath)) throw new Error(`Missing storyboard: ${sbPath}`);
  const tmPath = path.join(dir, 'output', 'timings.json');
  return { dir, storyboard: expandStoryboard(JSON.parse(fs.readFileSync(sbPath, 'utf-8'))), timings: fs.existsSync(tmPath) ? JSON.parse(fs.readFileSync(tmPath, 'utf-8')) : null };
}

// Playwright's own Chromium if installed, else CHROMIUM_PATH, else a system Chrome (cloud VMs often lack the exact build)
export function findBrowser(chromium) {
  if (process.env.CHROMIUM_PATH) return process.env.CHROMIUM_PATH;
  if (fs.existsSync(chromium.executablePath())) return undefined;
  const found = ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/opt/pw-browsers/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((f) => fs.existsSync(f) && fs.statSync(f).isFile());
  if (!found) throw new Error('No Chromium found. Run: npx playwright install chromium (or set CHROMIUM_PATH)');
  return found;
}

export async function openStudio({ port, w, h, storyboard, timings }) {
  const { chromium } = await import('playwright');
  const browser = await chromium.launch({
    headless: true,
    executablePath: findBrowser(chromium),
    args: ['--use-gl=angle', process.env.RENDER_GPU ? '--ignore-gpu-blocklist' : '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--no-sandbox'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`http://127.0.0.1:${port}/src/engine/player.html?headless=1&w=${w}&h=${h}`);
    await page.waitForFunction(() => window.__studioReady === true, null, { timeout: 60000 }).catch(() => { throw new Error(`Studio failed to load: ${errors.join('; ') || 'timeout'}`); });
    await page.evaluate(({ sb, tm }) => window.__loadProject(sb, tm), { sb: storyboard, tm: timings });
    return { browser, page };
  } catch (e) { await browser.close(); throw e; }
}
