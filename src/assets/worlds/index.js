// Every self-contained world. One import + one name in the list = shots, lighting, catalog, validator and PROMPT_AI all know it.
// Create a new one with:  npm run -s new-world -- <id> "Judul"
import future_village from './future_village.js';
import bunker_proyek from './bunker_proyek.js';
import bunker_dalam from './bunker_dalam.js';
import bunker_potongan from './bunker_potongan.js';
import bor_lubang from './bor_lubang.js';
import bumi_belah from './bumi_belah.js';
import menara_salju from './menara_salju.js';
import angkasa from './angkasa.js';
import desa_tropis from './desa_tropis.js';
import kota_raya from './kota_raya.js';
import dasar_laut from './dasar_laut.js';
import palung_laut from './palung_laut.js';
import kota_rimba from './kota_rimba.js';
import dapur_rumah from './dapur_rumah.js';
import dapur_raksasa from './dapur_raksasa.js';
import terowongan_kereta from './terowongan_kereta.js';
import langit_pesawat from './langit_pesawat.js';
import lab_monster from './lab_monster.js';
import teluk_kota from './teluk_kota.js';
import perut_monster from './perut_monster.js';
import lab_telur from './lab_telur.js';
import rumah_trex from './rumah_trex.js';
import ladang_pagar from './ladang_pagar.js';
import kota_trex from './kota_trex.js';
import pulau_komodo from './pulau_komodo.js';

export const WORLDS = [
  future_village,
  bunker_proyek,
  bunker_dalam,
  bunker_potongan,
  bor_lubang,
  bumi_belah,
  menara_salju,
  angkasa,
  desa_tropis,
  kota_raya,
  dasar_laut,
  palung_laut,
  kota_rimba,
  dapur_rumah,
  dapur_raksasa,
  terowongan_kereta,
  langit_pesawat,
  lab_monster,
  teluk_kota,
  perut_monster,
  lab_telur,
  rumah_trex,
  ladang_pagar,
  kota_trex,
  pulau_komodo,
];

/** Shots inherit the world's id as environment, so a world file never repeats it. */
export const WORLD_SHOTS = Object.fromEntries(WORLDS.map((w) => [w.id, Object.fromEntries(Object.entries(w.shots || {}).map(([k, s]) => [k, { environment: w.id, lighting: Object.keys(w.lighting || {})[0] || 'golden_hour', ...s }]))]));
