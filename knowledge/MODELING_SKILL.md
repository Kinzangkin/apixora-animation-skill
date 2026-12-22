# Skill Modeling Karakter & Environment (Apixora)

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
- `mat = [rough, metal, emissive]`. Emissive jendela `0.6-0.8`, bohlam `1.6-2.2`. Nilai di atas `2.5` tetap menyala walau `emissive` preset 0 (khusus lampu mercusuar dan kunang-kunang).

## 5. Karakter 2D (`src/assets/characters/rig.js`)
- **Gerakkan target tangan/kaki, bukan memutar lengan kaku.** `drawLimb(root, target, { bend })` menghitung siku dan lutut.
- Cek arah `bend`: siku jatuh ke **bawah/luar** badan, tidak pernah ke atas saat tangan menunjuk.
- **Bedakan siluet tiap tokoh:** tinggi, lebar badan (`build`), rambut/topi, pakaian, dan pose.
- **Arah hadap & Multi-Angle (`facing`):** isi `look` (-1..1) untuk 3/4 view, dan dukung `characterProps.facing` (`"front"` | `"side"` | `"back"`) supaya karakter bisa berjalan menyamping (*side profile*) atau membelakangi kamera (*over-the-shoulder*) tanpa tampak datar.
- Emosi dibaca berurutan dari pose badan, alis, lalu mata dan mulut. Adegan sedih harus terbaca walau wajahnya ditutup.
- Kaki yang menapak diam total. Sol tepat di `y = 0` rig (dasar canvas).

## 6. Menambah aset baru
1. Buat file di `src/assets/environments/` atau `characters/`. Environment mengekspor `meta` (`groundY`, `safeZone`, `lampPositions`), `render()`, dan bila lampunya berubah, `getLamps(t, props)` (maksimal 4 lampu `[x, y, z, intensitas]`).
2. Daftarkan satu baris di `ENVIRONMENTS` / `CHARACTERS` (`src/engine/renderer.js`) dan di `src/assets/registry.json`.
3. Render dan **lihat** (langkah 7). Uji dari jarak jauh dan dekat.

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
