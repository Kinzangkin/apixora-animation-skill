import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const dir = new URL('../src/assets/suara/', import.meta.url), berkas = fs.readdirSync(dir).filter((f) => f.endsWith('.ogg')).map((f) => f.slice(0, -4));
const kode = fs.readFileSync(new URL('../scripts/suara_hewan.py', import.meta.url), 'utf8');

test('animal recordings: every file has a source and licence in SUMBER.md', () => {
  const tabel = fs.readFileSync(new URL('SUMBER.md', dir), 'utf8').split('\n').filter((l) => l.startsWith('|')).map((l) => l.split('|')[1].trim().split(/,\s*/)).flatMap((d) => d.map((n) => (n.startsWith('_') ? d[0].replace(/_\d$/, n) : n)));
  for (const n of berkas) assert.ok(tabel.includes(n), `${n} is missing from SUMBER.md`);
});
test('animal recordings: every recording the mixer uses exists', () => { for (const [, n] of kode.matchAll(/main\("(\w+)"/g)) assert.ok(berkas.includes(n), n); });
