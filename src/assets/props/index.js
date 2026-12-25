// The prop library: compose a world from these before modelling anything new. Contact sheet: npm run -s assets -- properti
// size = [width, height, depth] in metres. A character is 1.7 m tall. Every prop stands on y = 0 and faces +z unless noted.
import * as B from './buildings.js';
import * as G from './raksasa_kit.js';
import { semut } from './serangga_kit.js';
import * as H from './hewan_kit.js';
import * as K from './bunker.js';
import * as M from './machines.js';
import * as N from './nature.js';
import * as L from './plants.js';
import * as R from './trees.js';
import * as S from './street.js';
import * as T from './tech.js';
import * as V from './vehicles.js';

const P = (group, build, size, desc, options = '-') => ({ group, desc, size, options, build });
export const PROPS = {
  rumah_atap: P('bangunan', B.rumahAtap, [3.75, 3.9, 3.2], 'rumah desa atap genteng, cerobong, jendela berbunga', 'w h d, wall roof frame door (warna), glow (angka), chimney (true/false)'),
  rumah_kubah: P('bangunan', B.rumahKubah, [4.3, 2.8, 4.7], 'rumah kubah futuristik: pintu bundar, panel surya, garis cahaya', 'r, wall trim panel door (warna), glow (angka)'),
  rumah_panggung: P('bangunan', B.rumahPanggung, [4.4, 5.0, 5.1], 'rumah panggung kayu tradisional dengan beranda & tangga', 'w d, wall roof trim (warna), glow (angka)'),
  rumah_kota: P('bangunan', B.rumahKota, [3.8, 5.3, 3.7], 'rumah modern bertingkat atap datar, balkon', 'w h d floors, wall accent trim (warna), glow (angka)'),
  menara_air: P('bangunan', B.menaraAir, [2.3, 5.6, 2.6], 'menara air berkaki rangka baja', 'h r, tank leg band (warna)'),
  lumbung_silo: P('bangunan', B.lumbungSilo, [5.0, 4.3, 2.9], 'lumbung merah dengan silo logam di kanan', 'wall roof silo (warna), glow (angka)'),
  rumah_kaca: P('bangunan', B.rumahKaca, [3.1, 2.4, 2.3], 'rumah kaca: rangka putih, sayur bertingkat, lampu tanam', 'w d h, frame trim crop (warna)'),
  gerbang: P('bangunan', B.gerbang, [4.5, 3.4, 0.9], 'gerbang masuk desa/kota', "style 'kayu'|'neon', w h, col trim (warna)"),
  warung: P('bangunan', B.warung, [2.8, 2.4, 1.8], 'kios pasar beratap kain garis, dagangan di meja', "w d, awning awning2 wood (warna), goods 'buah'|'tekno'"),
  pohon: P('alam', R.pohon, [3.3, 3.2, 3.3], 'pohon berdahan dan berdaun (bulat = nama lama rimbun)', "style 'rimbun'|'mangga'|'beringin'|'sakura'|'pinus'|'kelapa'|'lontar'|'pisang'|'bambu'|'bulat', h, leaf trunk (warna), seed (angka: bentuk lain), detail (0.3-1)"),
  semak: P('alam', L.semak, [1.2, 0.7, 0.9], 'semak berdaun, bisa berbunga', 'r, leaf bloom (warna), seed, detail (0.3-1)'),
  batu: P('alam', N.batu, [1.3, 0.75, 1.0], 'kelompok batu', 'r, col, seed, moss'),
  bunga: P('alam', L.bunga, [0.9, 0.55, 0.9], 'rumpun bunga berkelopak, tiga bentuk', 'n r h, petal petal2 (warna), seed, detail (0.3-1)'),
  rumput: P('alam', L.rumput, [0.9, 0.38, 0.9], 'rumpun rumput', 'n r h, col, seed, detail (0.3-1)'),
  petak_tanaman: P('alam', L.petakTanaman, [3.1, 0.65, 2.3], 'petak ladang berbaris', "crop 'padi'|'sayur'|'jagung'|'wortel', w d rows, col soil edge (warna; edge null = tanpa papan), detail (0.3-1)"),
  bukit: P('alam', N.bukit, [10, 2.2, 6], 'bukit lembut untuk latar jauh', 'r h d (d = kedalaman 0..1), col top (warna), trees, seed'),
  jamur_raksasa: P('alam', N.jamurRaksasa, [2.2, 2.4, 2.2], 'jamur raksasa, bilah bawah bercahaya', 'h r, cap spot gill (warna), glow (angka)'),
  kristal: P('alam', N.kristal, [1.6, 1.8, 1.6], 'gugus kristal bercahaya', 'h n, col, glow, seed'),
  lampu_jalan: P('jalan', S.lampuJalan, [0.9, 3.1, 0.5], 'lampu jalan (modern: lengan ke +x)', "style 'klasik'|'modern', h, col light (warna)"),
  pagar: P('jalan', S.pagar, [3.1, 1.0, 0.2], 'pagar sepanjang sumbu x', "style 'kayu'|'neon', length h, col trim (warna)"),
  bangku: P('jalan', S.bangku, [1.5, 1.0, 0.7], 'bangku taman', 'w, col leg (warna)'),
  papan_nama: P('jalan', S.papanNama, [1.3, 1.6, 0.2], 'papan nama, tulisan hanya garis hias', 'w h lines, col board text (warna), glow (angka)'),
  tong: P('jalan', S.tong, [0.55, 0.72, 0.55], 'tong kayu', 'r h, col hoop (warna)'),
  peti: P('jalan', S.peti, [0.6, 0.6, 0.6], 'peti kayu', 's (ukuran), col frame (warna)'),
  sumur: P('jalan', S.sumur, [1.9, 2.4, 1.6], 'sumur batu beratap', 'r, stone roof wood (warna)'),
  jalan_setapak: P('jalan', S.jalanSetapak, [1.6, 0.05, 4], 'jalan ubin sepanjang sumbu z', 'length w, col, trim (warna = lampu tepi)'),
  panel_surya: P('teknologi', T.panelSurya, [1.7, 1.4, 1.0], 'panel surya bertiang', 'w d tilt, cell frame trim (warna)'),
  kincir_tiang: P('teknologi', T.kincirTiang, [0.9, 5.3, 0.9], 'tiang kincir angin; baling-baling = kincir_baling', 'h, col trim (warna)'),
  kincir_baling: P('teknologi', T.kincirBaling, [3.3, 2.9, 0.4], 'baling-baling, mesh terpisah: pusat di origin, putar sumbu z; pasang di [x, h+0.13, z+0.42]', 'r n, col tip (warna)'),
  antena: P('teknologi', T.antena, [1.5, 3.5, 1.2], 'menara antena parabola', 'h, col trim (warna)'),
  papan_holo: P('teknologi', T.papanHolo, [1.0, 0.9, 1.0], 'alas proyektor; tambah life.hologram di y 1.5', 'r, col trim (warna)'),
  drone: P('teknologi', T.drone, [1.25, 0.35, 1.2], 'drone, pusat di origin (terbang, mesh terpisah)', 'col trim (warna), cargo'),
  robot_kecil: P('teknologi', T.robotKecil, [1.0, 1.35, 0.8], 'robot ladang kecil beroda rantai', 'col trim (warna), tool'),
  traktor: P('kendaraan', V.traktor, [2.2, 2.05, 1.5], 'traktor, hadap +x', 'col rim (warna), trim (warna = versi listrik)'),
  mobil_terbang: P('kendaraan', V.mobilTerbang, [2.6, 1.3, 1.3], 'mobil terbang, hadap +x, melayang', 'col roof trim (warna)'),
  gerobak: P('kendaraan', V.gerobak, [2.4, 1.4, 1.3], 'gerobak dorong', "col rim (warna), load 'jerami'|'buah'|'none'"),
  perahu: P('kendaraan', V.perahu, [3.1, 0.85, 1.7], 'perahu kayu sepanjang x', 'L, col stripe (warna), sail (warna atau null)'),
  dinding_beton: P('bunker', K.dindingBeton, [4, 2.8, 0.6], 'ruas dinding beton tebal: garis bekisting, lubang tie-rod, sambungan', "w h d, col (warna), seed, detail (0.3-1)"),
  besi_beton: P('bunker', K.besiBeton, [4, 2.6, 0.4], 'anyaman besi beton berdiri, dua lapis, diikat kawat', "w h d gap, col (warna), seed, detail (0.3-1)"),
  pintu_baja: P('bunker', K.pintuBaja, [2.4, 2.7, 0.9], 'kusen baja tebal pintu anti ledakan + daun pintu tertutup', "w h, col trim (warna), leaf (true/false: false = kusen saja)"),
  pintu_baja_daun: P('bunker', K.pintuBajaDaun, [2.1, 2.3, 0.75], 'daun pintu anti ledakan dengan roda putar dan batang kunci; mesh terpisah, engsel di origin, daun ke +x; bergerak: PINTU di bunker.js', "w h, col trim (warna), wheel bolts (true/false)"),
  ranjang_susun: P('bunker', K.ranjangSusun, [2.1, 1.9, 1.0], 'ranjang susun rangka baja, kasur, bantal, selimut, tangga', "col cloth (warna), tiers, seed"),
  rak_logistik: P('bunker', K.rakLogistik, [2.0, 2.1, 0.6], 'rak baja penuh kaleng makanan, galon air, kotak', "w h, col (warna), seed"),
  filter_udara: P('bunker', K.filterUdara, [1.6, 2.1, 0.9], 'mesin filter udara bunker: tabung filter, kipas, engkol, manometer, pipa', "col trim (warna), glow (angka)"),
  generator: P('bunker', K.generator, [1.9, 1.4, 1.0], 'generator diesel: mesin, tangki, radiator, panel, knalpot', "col (warna), glow (angka)"),
  tangki_air: P('bunker', K.tangkiAir, [1.3, 2.0, 1.3], 'tangki air tegak: rusuk, keran, pipa, penunjuk isi', "r h, col (warna)"),
  panel_kontrol: P('bunker', K.panelKontrol, [2.2, 1.7, 0.9], 'meja kendali: layar, tombol, tuas, telepon merah', "col trim (warna), glow (angka)"),
  meja_makan: P('bunker', K.mejaMakan, [1.7, 1.1, 1.5], 'meja lipat, dua bangku, panci, piring, lentera', "col (warna), glow (angka)"),
  lampu_bunker: P('bunker', K.lampuBunker, [0.5, 0.3, 0.22], 'lampu dinding berkerangkeng, menempel di dinding, menghadap +z', "col (warna), glow (angka)"),
  pipa_udara: P('bunker', K.pipaUdara, [0.8, 2.6, 0.8], 'cerobong udara di permukaan tanah: pipa bengkok, saringan, flensa', "h r, col (warna)"),
  tangga_besi: P('bunker', K.tanggaBesi, [0.6, 3.0, 0.25], 'tangga besi tegak menempel dinding', "h, col (warna), cage (true/false: kandang pengaman)"),
  ekskavator: P('alat_berat', M.ekskavator, [5.6, 3.0, 2.2], 'ekskavator rantai, hadap +x (bergerak: MESIN.ekskavator)', 'col trim (warna), seed'),
  dump_truck: P('alat_berat', M.dumpTruck, [5.2, 2.7, 2.1], 'truk pengangkut tanah, hadap +x (bergerak: MESIN.dump_truck)', 'col trim (warna), seed'),
  truk_molen: P('alat_berat', M.trukMolen, [5.6, 3.1, 2.1], 'truk molen beton, hadap +x (bergerak: MESIN.truk_molen)', 'col trim (warna), seed'),
  crane: P('alat_berat', M.craneProyek, [5.0, 7.5, 2.2], 'mobil crane berlengan rangka, hadap +x (bergerak: MESIN.crane)', 'col trim (warna), seed'),
  rusa: P('hewan', H.rusa, [1.6, 2.2, 0.7], 'rusa, hadap +x: jantan bertanduk, betina, anak berbintik (bergerak: HEWAN.rusa di hewan_kit.js)', "jenis ('jantan'/'betina'/'anak'), aksi ('diam'/'makan'), tunduk toleh (angka)"),
  anjing: P('hewan', H.anjing, [0.97, 0.76, 0.2], 'anjing peliharaan berkalung, hadap +x (bergerak: HEWAN.anjing di hewan_kit.js)', "jenis ('cokelat'/'hitam'), aksi ('diam'/'duduk'), tunduk toleh (angka)"),
  serigala: P('hewan', H.serigala, [1.6, 1.2, 0.37], 'serigala abu-abu berbulu lebat, hadap +x (bergerak: HEWAN.serigala di hewan_kit.js)', "aksi ('diam'/'duduk'/'makan'), tunduk toleh (angka)"),
  semut: P('raksasa', semut, [2.0, 1.0, 1.4], 'semut seukuran tokoh, hadap +x (berjalan: SEMUT di serangga_kit.js; laba-laba: LABA)', 'fase detail (angka), col (warna)'),
  butir_nasi: P('raksasa', (b, { seed = 1 } = {}) => b.at([0, 0.42, 0], {}, () => G.butirNasi(seed)(b)), [2.3, 0.9, 0.9], 'sebutir nasi, seukuran tokoh 5 mm', 'seed'),
  gunduk_gula: P('raksasa', (b, { r = 2.4, h = 1.7, seed = 1 } = {}) => G.gundukGula(b, r, h, seed), [5.6, 1.8, 5.6], 'gundukan kristal gula', 'r h, seed'),
  kain_lap: P('raksasa', (b, { w = 15, d = 11 } = {}) => G.kainLap(b, w, d), [15, 1.6, 11], 'kain lap dapur kotak-kotak, terlipat dan berserat', 'w d'),
  remah_roti: P('raksasa', (b, { r = 0.5, seed = 1 } = {}) => G.remah(seed, r)(b), [1.1, 1.0, 1.1], 'remah roti berpori', 'r, seed'),
  gumpal_debu: P('raksasa', (b, { r = 1, seed = 1 } = {}) => G.gumpalDebu(b, r, seed), [2.2, 1.7, 2.2], 'gumpalan debu dan rambut', 'r, seed'),
  sandal_jepit: P('raksasa', (b, { L = 1, bawah = [0.045, 0.20, 0.52], atas = [0.72, 0.74, 0.76], tali = [0.05, 0.22, 0.58] } = {}) => b.at([0, 0.012 * L, 0], { s: L }, () => G.sandalJepit(b, { bawah, atas, tali })), [1.0, 0.2, 0.5], 'sandal jepit karet, panjang L sepanjang x, tapak beralur', 'L, bawah atas tali (warna)'),
  koin: P('raksasa', (b, { L = 1 } = {}) => b.at([0, 0, 0], { s: L }, () => G.koin(b)), [1, 0.1, 1], 'koin emas pucat bergerigi, lebar L', 'L'),
  korek: P('raksasa', (b, { L = 1 } = {}) => b.at([0, 0, 0], { s: L }, () => G.korek(b)), [1, 0.08, 0.1], 'batang korek api, panjang L', 'L'),
};

/** place(b, 'pohon', [2, -3], { ry: 0.4, s: 1.2, style: 'pinus' })   position = [x, z] or [x, y, z]; default y = 0.06 (floor). */
export function place(b, id, pos, { ry = 0, s = 1, ...options } = {}) {
  const prop = PROPS[id];
  if (!prop) throw new Error(`Properti "${id}" tidak ada. Pilihan: ${Object.keys(PROPS).join(', ')}`);
  // Fail loudly: a wrong option would otherwise be ignored, or render as black spots.
  const known = prop.options.replace(/'[^']*'|\([^)]*\)/g, '').match(/[A-Za-z]\w*/g) || [], bad = Object.keys(options).find((k) => !known.includes(k));
  if (bad) throw new Error(`Properti "${id}": opsi "${bad}" tidak dikenal. Opsi: ry, s, ${prop.options}`);
  const styles = /style ((?:'\w+'\|?)+)/.exec(prop.options)?.[1];
  if (options.style && !styles?.includes(`'${options.style}'`)) throw new Error(`Properti "${id}": style "${options.style}" tidak ada. Pilihan: ${styles}`);
  // Far plants get fewer, larger leaves: same look, much lighter
  if (known.includes('detail')) { const z = pos[pos.length - 1]; options.detail ??= z < -9 ? 0.45 : z < -4 ? 0.7 : 1; }
  try { b.at(pos.length === 2 ? [pos[0], 0.06, pos[1]] : pos, { ry, s }, () => prop.build(b, options)); } catch (e) { throw new Error(`Properti "${id}" gagal dibuat: ${e.message}. Opsi: ${prop.options}. Warna = [r, g, b], selain itu angka.`); }
}
