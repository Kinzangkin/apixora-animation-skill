# Skill Merancang Dunia: dari Tema menjadi Daftar Aset

> **WAJIB** saat user meminta tempat atau tema yang belum ada di `npm run -s catalog`. Rancang dan tunjukkan brief dulu, baru membuat kode. Cara memodel bentuk ada di `MODELING_SKILL.md`; setiap properti baru wajib memenuhi **Standar detail** di sana, dan properti lama yang lebih sederhana ditingkatkan dulu. Semua dunia baru dibuat di mesin 2.5D.

## 1. Tujuh keputusan (urut, jangan dilewati)
1. **Tiga ciri khas.** Apa yang membuat orang mengenali tema ini hanya dari **siluet hitam**? Tulis 3 benda, bukan kata sifat. "Futuristik" bukan ciri; "kincir angin ramping" adalah ciri.
2. **Tema gabungan = 60 / 30 / 10.** 60% dasar yang akrab, 30% diubah oleh tema kedua, 10% aksen menyala. Pilih benda yang **diubah** dan benda yang **dibiarkan**. Kalau semuanya diubah, tema dasarnya hilang.
   Contoh: desa tetap punya sawah, jalan tanah, pohon. Rumahnya jadi kubah, traktornya jadi robot. Jalur air dan lampu menyala cyan.
3. **Palet: 3 warna dasar + 1 aksen.** Nilai linear 0..1 (putih cat `0.80`, jangan di atas `0.85`). Aksen hanya untuk benda menyala dan detail kecil. Warna baju tokoh utama harus berbeda dari warna latar. Pilih juga **permukaan** lantai dan dinding (`rumput`, `beton`, `bata`, ...; daftar di `MODELING_SKILL.md` bagian 4).
4. **Satu bangunan utama** yang paling besar dan paling detail, terlihat di shot pembuka. Bangunan lain lebih sederhana.
5. **5-8 properti.** Lihat dulu `npm run -s assets -- properti`. Pakai ulang dan ubah warna, ukuran, atau opsinya. **Maksimal 2-3 model yang benar-benar baru**, yaitu ciri khas yang belum ada.
6. **Tokoh.** Lihat `npm run -s assets -- tokoh`. Satu tokoh utama, 2-4 warga latar (`crowd`) dengan siluet berbeda. Tokoh baru = satu entri di `people.js`.
7. **Cahaya, gerak, suara.**
   - Dua suasana: siang atau senja, dan malam. Keduanya turunan preset yang ada (`base`).
   - **Tiga lapis gerak:** dekat (daun, partikel), tengah (warga, kendaraan, mesin), jauh (awan, kincir, burung). Gerak harus punya alasan di tema itu.
   - Musik dan ambience dari `catalog`.

## 2. Brief: isi dan tunjukkan ke user SEBELUM membuat
```
Tema            :
Ciri khas (3)   :
Tetap / diubah  :
Format          : 9:16 | 16:9 | 1:1 | 4:5
Palet           : dasar 1, dasar 2, dasar 3 + aksen | permukaan lantai, dinding
Bangunan utama  :
Properti        : pakai ulang [...] | baru, maks 3 [...]
Tokoh & warga   :
Cahaya          : siang/senja ... | malam ...
Gerak           : dekat ... | tengah ... | jauh ...
Suara           : musik ... | ambience ...
Shot (min. 8)   :
```
Kalau user sudah menyuruh langsung buat, tetap tulis brief singkat lalu lanjut tanpa menunggu.

## 3. Letak benda (meter)
Kamera ada di **+z** dan melihat ke **-z**. Lantai atas di `y = 0.06`, tinggi orang sekitar 1,7.

| Lapisan | z | Isi |
|---|---|---|
| Depan | 3.2 .. 4.5, di tepi kiri/kanan | 1-2 benda pembingkai: rumput, pagar, dahan |
| Tokoh | sekitar 2.6 (`safeZone`) | lantai kosong; jangan menaruh benda di sini |
| Tengah | -1 .. -6 | bangunan utama, properti, warga |
| Belakang | -12 .. -20 | bukit, gunung, siluet kota |

- Frame 9:16 sempit. Ciri khas harus ada di **x -3 .. 3**; benda di x lebih dari 6 hanya terlihat di shot jauh.
- Untuk **16:9** lebar pandang sekitar 1,8x tingginya (3x lebih lebar dari 9:16). Isi juga sisi kiri dan kanan, dan panjangkan jalan, pagar, serta lantai supaya ujungnya tidak terlihat. Warga berjalan tanpa `turn` otomatis diberi `range` lebih lebar.
- Bayangan matahari hanya mencakup sekitar ±13 m (±18 m di 16:9). Jangan menaruh benda penting di luar itu.
- Bangunan utama sedikit di samping (x sekitar -2 atau 2), supaya tidak tertutup kepala tokoh.
- Maksimal 4 lampu lokal (`lamps`). Lampu lain cukup emissive dan halo.
- Beri tumpang tindih: benda yang saling menutupi sebagian membuat kedalaman. Benda berjajar rata terlihat seperti mainan.

## 4. Delapan shot minimum
| # | Ukuran | Fungsi |
|---|---|---|
| 1 | jauh | pembuka: bangunan utama + ciri khas |
| 2 | jauh | sudut atau suasana lain (malam) |
| 3 | jauh, tokoh kecil | tokoh di dalam dunianya |
| 4 | sedang | tokoh bicara |
| 5 | dekat | wajah, emosi |
| 6 | sedang | dari belakang tokoh (`facing: "back"`) memandang dunia |
| 7 | sedang | dua tokoh dalam satu frame (`extras`) |
| 8 | dekat, tanpa tokoh | detail ciri khas |

## 5. Urutan membuat
1. `npm run -s new-world -- <id> "Judul"`. Semua isi dunia ada di **satu file**: `src/assets/worlds/<id>.js`.
2. Lantai, bukit, dan bangunan utama saja. Jalankan `npm run -s assets -- <id>` dan **buka gambarnya**. Perbaiki siluet dulu.
3. Isi properti lewat `place(b, 'id', [x, z], { ry, s, ... })`, lalu model baru.
4. `crowd`, gerakan (`animate`), dua `lighting` (dengan batas `luma`), lalu 8 `shots`.
5. Lihat lagi, perbaiki sekaligus. Terakhir `npm test` dan `npm run -s build-studio`.

## 5b. Tema proses (membangun, merakit, memasak)
- Satu angka `tahap` 0..n di `sceneProps` menggerakkan seluruh urutan, termasuk nilai antaranya. Shot time-lapse cukup `"tahap": "1>2 @.05-.95"`. Contoh: `bunker_proyek.js`.
- Pisahkan **proses** (luar), **hasil** (dalam), dan **potongan** (tembus pandang) menjadi dunia terpisah; pakai properti yang sama.
- Mesin bergerak: `MESIN.<id>.meshes` + `.draw(d, mesh, base, pose)` di `src/assets/props/machines.js`; pintu baja: `PINTU` di `bunker_pintu.js`.

## 6. Contoh brief
Properti bertanda **baru** harus dimodel kalau belum ada di perpustakaan.

| Tema | Tiga ciri khas | Bangunan utama | Diubah atau baru | Palet + aksen | Tokoh | Gerak | Musik; ambience |
|---|---|---|---|---|---|---|---|
| Pedesaan futuristik | rumah kubah, sawah berlajur, kincir ramping | rumah kubah besar | panel surya, drone, robot ladang | hijau padi, putih gading, tanah + cyan | petani muda, robot | padi, drone, kincir | futuristik; birds |
| Pasar malam | tenda bergaris, untaian lampu, bianglala | bianglala (**baru**) | gerobak, tenda | merah bata, krem, biru malam + kuning lampu | anak, pedagang | asap, orang lewat, bianglala | ceria; city |
| Hutan ajaib | pohon raksasa, jamur besar, cahaya melayang | pohon berongga (**baru**) | jamur menyala, batu berlumut | hijau tua, cokelat, ungu + toska | gadis, penjaga hutan | spora, dedaunan, kunang-kunang | misteri; crickets |
| Sekolah | gedung panjang berjendela, tiang bendera, lapangan | gedung kelas | bendera, papan nama | krem, bata, hijau + kuning | bocah, guru | daun, murid lewat, bendera | ceria; birds |
| Luar angkasa | kawah, modul bulat, planet besar di langit | modul pangkalan | roket (**baru**), piringan antena | abu bulan, putih, hitam + oranye | penjelajah, robot | debu, robot, satelit | futuristik; hum |
| Laut dalam (sudah jadi: `palung_laut`, `dasar_laut`) | palung bertebing, haluan Titanic berkarat, ikan pemangsa berumpan | kapal karam Titanic | kapal riset, kapal selam, ikan siput, paus, sampah plastik, jempol raksasa | biru ke hitam, karat, lumpur + toska | bori (`bentuk: "selam"`) | serpihan, gelembung, ikan, panah tekanan | misteri; air |
| Bawah laut | karang bercabang, gelembung, kapal karam | kapal karam (**baru**) | karang, rumput laut | biru tua, toska, pasir + koral | penyelam | gelembung, ikan, rumput laut | misteri; hum |
| Bunker (sudah jadi: `bunker_proyek`, `bunker_dalam`, `bunker_potongan`) | pintu baja beroda, lubang berlapis tanah, dinding beton tebal | potongan rumah bawah tanah | ekskavator, dump truck, molen, crane, isi bunker | beton, tanah, kuning alat + lampu hangat | mandor, pekerja proyek | gali, tuang, crane, debu | aksi, misteri; mesin, hum |
| Perut bumi (sudah jadi: `bor_lubang`, `bumi_belah`, `menara_salju`) | lubang bor terbelah, bumi berlapis, menara bor bersalju | menara bor | pipa baja, terowongan tambang, fosil, cacing | tanah, merah bara, emas + toska | bori, mandor | air, es, gelombang gempa, serpih | misteri; bor, angkasa |
| Kota tanpa manusia (sudah jadi: `kota_raya` dengan `liar`/`tabrak`/`padam`/`hewan`, `kota_rimba`, `dapur_rumah`, `langit_pesawat`, `terowongan_kereta`) | menara terbungkus daun, jembatan berkarat patah, jalan raya menjadi padang | kerangka menara | rusa, anjing, serigala (`HEWAN` di `hewan_kit.js`; gerakkan lewat `maju` = meter) | hijau daun, beton, karat + jendela hangat | tanpa tokoh | rumput tumbuh, hewan berjalan, air naik, api merambat | sepi, harapan; birds, wind |
| Dunia raksasa, tokoh sekecil semut (sudah jadi: `dapur_raksasa`; adegan mengecil: `dr_menyusut` di `dapur_rumah`) | meja setinggi gedung, tetes air setinggi badan, semut seukuran tokoh | dapur_rumah yang dibesarkan 140 kali | semut, laba-laba lompat, butir nasi, gula, kain lap, sandal jepit (`raksasa_kit.js`, `serangga_kit.js`) | krem, kayu, merah bata + mata merah menyala | tokoh utama, `ibu_rumah` dengan `skala: 130` | air merambat, semut mengepung, laba-laba melompat, sandal menghantam | misteri, aksi; hum |
| Kerajaan kuno | gerbang besar, atap bertumpuk, patung | gerbang istana (**baru**) | obor, patung, tangga batu | batu, merah tua, kayu + emas | raja, prajurit | api obor, panji, burung | puncak; wind |
| Padang salju | cemara bersalju, kabin berasap, gunung putih | kabin kayu | cemara putih, manusia salju (**baru**) | putih kebiruan, kayu, hijau tua + oranye jendela | anak berkupluk, kakek | salju turun, asap, awan | harapan; wind |

## 7. Periksa sebelum bilang selesai
- [ ] Tutup subtitle dan nama dunia: orang lain bisa menebak temanya dari satu shot jauh?
- [ ] Ketiga ciri khas terlihat di shot pembuka
- [ ] Aksen menyala sekitar 10%, bukan di semua benda
- [ ] Tokoh jelas terpisah dari latar, di siang dan malam
- [ ] Ada benda di depan, tengah, dan belakang
- [ ] Tiga lapis gerak benar-benar bergerak (cek beberapa detik berbeda)
- [ ] Tidak ada benda melayang, tembus tanah, atau berdiri di `safeZone`

## 8. Kesalahan umum
- Mengganti warna lampu lalu menyebutnya dunia baru. Ubah **siluet**, bukan hanya cahaya.
- Semua benda menyala neon. Yang menyala jadi tidak berarti.
- Menyalin rumah dari dunia lain. Pakai `place()`; kalau bentuknya berguna lagi, jadikan properti.
- Membuat 10 model baru sekaligus lalu baru melihatnya. Lihat tiap tahap.
- Menulis nama properti, pose, atau preset karangan. Ambil dari `catalog`.
