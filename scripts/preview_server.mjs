#!/usr/bin/env node
/**
 * Zero-dependency local preview server for live 2.5D visual inspection.
 * Usage: npm run preview -- projects/demo-city
 */
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';

const repoRoot = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const projectArg = process.argv[2] || 'projects/demo-city';
const port = Number(process.env.PORT || 4173);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
};

const server = http.createServer((req, res) => {
  const cleanUrl = (req.url || '/').split('?')[0];
  const rel = cleanUrl === '/' ? 'src/engine/player.html' : cleanUrl.replace(/^\/+/, '');
  const filePath = path.join(repoRoot, rel);
  if (!filePath.startsWith(repoRoot) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404);
    res.end('Not found');
    return;
  }
  const ext = path.extname(filePath);
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

server.listen(port, '127.0.0.1', () => {
  console.log(`Preview running at: http://127.0.0.1:${port}/src/engine/player.html?project=${projectArg}`);
});
