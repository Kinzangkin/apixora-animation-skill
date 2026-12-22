# Skill Modeling Karakter & Environment (Apixora)

> **Merancang tema baru?** Buat brief dulu dengan `WORLD_DESIGN_SKILL.md`. **Jangan memodel yang sudah ada:** lihat `npm run -s assets -- properti`, lalu pasang dengan `place(b, 'rumah_kubah', [x, z], { ry, s, ... })`.

> **WAJIB DIBACA** sebelum membuat atau mengubah aset di `src/assets/`. Contoh jadi: `lighthouse_coast.js`, `lantern_room.js`, `coastal_village.js`, `elder_keeper.js`.

## 1. Urutan kerja: besar, sedang, kecil
1. **Bentuk besar (siluet).** Bayangkan objek diisi hitam polos. Kalau belum dikenali, perbaiki proporsinya dulu, jangan tambah detail.
2. **Bentuk sedang.** Bagian yang memecah siluet: balkon, atap, kusen, bibir fondasi, cerobong.
3. **Detail kecil.** Pagar, engsel, sekat jendela, paku. Kumpulkan di titik fokus (pintu, lampu), sisakan area polos.

Satu objek utama minimal punya ketiganya. Objek latar jauh cukup bentuk besar + sedikit cahaya jendela.

## 2. Pilih alat yang tepat (`src/engine/math.js`)
| Bentuk | Alat | Jangan |
|---|---|---|
| Menara, lampu, tong, tiang, botol, atap bulat | `addLathe(cx, cz, profil)` | Menumpuk beberapa `addCylinder` |
| Kusen, papan, batu lantai, meja, anak tangga | `addBevelBox(...)` | `addBox` polos untuk benda yang dekat kamera |
| Tebing, karang, batu | `addRock(..., seed)` | `addSphere` yang digepengkan |
| Atap rumah | `addGableRoof(...)` (sirap berlapis) | Prisma polos |
| Sinar lampu | `addLightCone(...)` + `draw(mesh, m, { glow: k })` | Balok emissive padat |
| Pendar lampu / kunang-kunang | `fx.halo(...)` di `coast_fx.js` | Bola besar emissive |
| Kaca jendela, sekat tipis, objek sangat jauh | `addBox` | - |

`addLathe` menerima titik `[radius, y, warna]` dari bawah ke atas. Dua titik dengan `y` sama = bibir datar. Pola (misal garis merah-putih) adalah **warna pada satu siluet**, bukan objek terpisah.

## 3. Aturan bentuk
- **Benda nyata meruncing.** Menara, tiang, dan pohon lebih lebar di bawah.
- **Tidak ada tepi setajam silet.** Bevel 0.01-0.05 m menangkap cahaya di tepi.
- **Sambungan selalu punya transisi:** bibir, cincin, kusen, atau ambang.
- **Lubang punya kedalaman.** Jendela = kusen menonjol + kaca masuk + sekat + ambang.
- **Pengulangan harus bervariasi.** Papan, batu, dan sirap diberi beda tone 15-30% dari hash indeks (deterministik, bukan `Math.random`).
- **Gelapkan pertemuan bidang** langsung di warna vertex (di bawah balkon, kaki dinding, dasar batu).
- **Skala:** karakter kira-kira 1,7 m, pintu 1,5-1,9 m, pagar 0,9 m, lantai di `y = 0.06`.

## 4. Warna & material
- Warna mesh adalah **linear**: putih cat `0.80`, batu `0.27`, kayu `0.28/0.16/0.08`, besi `0.06`. Hindari nilai di atas `0.85`, karena langsung hangus kena lampu.
- `mat = [rough, metal, emissive, 'permukaan']`; nilai keempat boleh kosong. Emissive jendela `0.6-0.8`, bohlam `1.6-2.2`. Nilai di atas `2.5` tetap menyala walau `emissive` preset 0 (khusus lampu mercusuar dan kunang-kunang).
- **Permukaan:** `polos`, `kayu`, `beton`, `batu`, `bata`, `tanah`, `rumput`, `logam`, `plester`, `aspal`, atau `auto` (serat kayu hanya untuk warna cokelat). Contoh: `b.addBevelBox(0, 1, 0, 4, 2, .4, col, [.9, 0, 0, 'beton'])`, atau untuk satu kelompok: `b.surface('logam', () => { ... })`.
- Tentukan permukaan untuk **lantai, dinding, dan bidang besar**; benda kecil dan mainan warna biarkan polos. Serat kayu mengikuti sisi terpanjang. `addRock` otomatis `batu`; bagian menyala selalu polos. Pola baru di `src/engine/surfaces.js` harus tetap halus.
- **Bayangan celah** muncul otomatis di sudut dan sambungan, jadi benda harus benar-benar bersentuhan, bukan melayang 1 cm.

## 5. Karakter 2D
- **Tokoh baru = satu entri di `src/assets/characters/people.js`.** Tidak perlu kode gambar atau pendaftaran. Pilihan rambut, pakaian, topi, dan barang ada di awal `person_rig.js` (`PERSON_DEFAULTS`, `HAIR_STYLES`, `OUTFITS`, `HATS`, `HELD`).
- **Bedakan siluet tiap tokoh:** `height`, `build`, rambut/topi, pakaian, `held`. Anak kecil: `height .7`, `headScale 1.3`. Robot: `body: 'robot'`.
- Semua tokoh `people.js` memakai pose yang sama (`PERSON_POSES`) dan mendukung `facing` `"front"`, `"side"`, `"back"`. `elder_keeper` punya rig dan pose sendiri.
- Pilihan belum ada (misal topi baru)? Tambahkan satu cabang di `person_rig.js`; jangan menyalin rig.
- Pose baru = angka di `PERSON_POSES`. Gerakkan **target** tangan/kaki; siku dan lutut dihitung otomatis. Siku jatuh ke **bawah/luar** badan.
- Emosi dibaca berurutan dari pose badan, alis, lalu mata dan mulut. Adegan sedih harus terbaca walau wajahnya ditutup.
- Kaki yang menapak diam total. Sol tepat di `y = 0` rig (dasar canvas).
- Lihat hasilnya: `npm run -s assets -- tokoh`.

## 6. Menambah dunia dan properti
1. **Dunia:** `npm run -s new-world -- <id> "Judul"` menyalin template dan mendaftarkannya. Isi satu file `src/assets/worlds/<id>.js`:

| Kunci | Isi |
|---|---|
| `id`, `title`, `desc` | nama dan penjelasan singkat |
| `safeZone`, `lamps` | area berdiri tokoh; maksimal 4 lampu `[x, y, z, intensitas]` |
| `build(b, place)` | benda diam: `b` = alat di bagian 2, `place` = properti perpustakaan |
| `meshes`, `animate({ draw, mesh, life, t, speed, p })` | benda bergerak, halo, partikel; `p` = `sceneProps` |
| `sceneProps` | nama kontrol yang boleh dipakai storyboard |
| `crowd` | warga latar; disembunyikan dengan `sceneProps.crowd: false` (pakai ini di close-up dan dialog). `turn: true` = berjalan bolak-balik dalam `range` |
| `lighting` | `{ preset_id: { base: 'golden_hour', ...ubahan, luma: [min, maks] } }` |
| `shots` | minimal 8 framing dengan `desc` |

2. **Properti:** satu fungsi di `src/assets/props/`, dimodel di titik nol menghadap +z, dengan opsi warna dan ukuran supaya bisa dipakai ulang di tema lain.
3. **Lihat** dari jauh dan dekat: `npm run -s assets -- <id dunia>` atau `-- properti`.

Dunia lama (`src/assets/environments/`: kota dan mercusuar) tetap berjalan, tetapi jangan dijadikan contoh struktur.

## 7. Wajib dilihat sebelum bilang selesai
```bash
npm run snapshot -- projects/<slug>
```
Buka `projects/<slug>/output/contact_sheet.jpg` dan periksa:
- [ ] Siluet objek utama langsung dikenali
- [ ] Tidak ada tumpukan silinder, tabung berlubang, atau balok cahaya padat
- [ ] Malam terlihat malam, tidak ada area putih hangus
- [ ] Siku/lutut menekuk ke arah yang wajar, kaki menapak
- [ ] Kepala, tangan, dan properti penting tidak terpotong
- [ ] Subtitle utuh dan tidak menutupi wajah

Angka luma di terminal hanya menangkap masalah pencahayaan. Bentuk tetap harus dilihat.
