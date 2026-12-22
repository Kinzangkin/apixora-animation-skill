#!/usr/bin/env node
// Start a new world: copies the template and registers it. Usage: npm run -s new-world -- pasar_malam "Pasar Malam"
import fs from 'node:fs';
import path from 'node:path';
import { repoRoot } from './lib.mjs';

const [id, title = id] = process.argv.slice(2);
const dir = path.join(repoRoot, 'src/assets/worlds'), index = path.join(dir, 'index.js'), file = path.join(dir, `${id}.js`);
const stop = (m) => { console.error(m); process.exit(1); };
if (!/^[a-z][a-z0-9_]{2,30}$/.test(id || '')) stop('Pemakaian: npm run -s new-world -- <id_huruf_kecil> "Judul"');
if (['index', 'world'].includes(id) || fs.existsSync(file)) stop(`Dunia "${id}" sudah ada: ${path.relative(repoRoot, file)}`);
const list = fs.readFileSync(index, 'utf-8');
if (!list.includes('\n];')) stop('src/assets/worlds/index.js berubah bentuk; daftarkan manual.');
fs.writeFileSync(file, fs.readFileSync(path.join(dir, '_template.js'), 'utf-8').replaceAll('WORLD_ID', id).replaceAll('WORLD_TITLE', title.replace(/'/g, '’')).replaceAll('PRE_', `${id}_`));
fs.writeFileSync(index, list.replace('\n\nexport const WORLDS', `\nimport ${id} from './${id}.js';\n\nexport const WORLDS`).replace('\n];', `\n  ${id},\n];`));
console.log(`Dibuat: ${path.relative(repoRoot, file)} (sudah terdaftar).
1. Isi file itu mengikuti brief dari knowledge/WORLD_DESIGN_SKILL.md
2. Lihat hasilnya: npm run -s assets -- ${id}`);
