#!/usr/bin/env node
// Fast CLI storyboard validator. Run before snapshot or render:
//   npm run -s validate -- projects/<slug>
import fs from 'node:fs';
import path from 'node:path';
import { repoRoot } from './lib.mjs';
import { validateStoryboard } from '../src/engine/validate.js';

const arg = process.argv[2];
if (!arg) {
  console.error('Pemakaian: npm run -s validate -- projects/<slug>');
  process.exit(1);
}
const dir = path.isAbsolute(arg) ? arg : path.resolve(repoRoot, arg);
const file = dir.endsWith('.json') ? dir : path.join(dir, 'storyboard.json');
if (!fs.existsSync(file)) {
  console.error(`Storyboard tidak ditemukan: ${file}`);
  process.exit(1);
}

let sb;
try {
  sb = JSON.parse(fs.readFileSync(file, 'utf-8'));
} catch (e) {
  console.error(`JSON tidak valid di ${file}: ${e.message}`);
  process.exit(1);
}

const res = validateStoryboard(sb);
if (res.warnings.length) {
  console.log('Peringatan:');
  for (const w of res.warnings) console.log(`  ! ${w}`);
}
if (!res.ok) {
  console.error(`VALIDASI GAGAL (${res.errors.length} error):`);
  for (const e of res.errors) console.error(`  x ${e}`);
  process.exit(1);
}
console.log(`OK: ${file} (${sb.scenes.length} adegan valid${res.warnings.length ? `, ${res.warnings.length} peringatan` : ''})`);
