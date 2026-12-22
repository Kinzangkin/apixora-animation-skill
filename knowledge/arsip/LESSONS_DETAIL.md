# Arsip Detail Pelajaran

> **Jangan dibaca rutin.** Versi ringkasnya ada di `knowledge/LESSONS_LEARNED.md`. Buka hanya entri `#NNN` yang relevan: `grep -A8 "#018" knowledge/arsip/LESSONS_DETAIL.md`.

---

### [2026-12-21] #001 — Warna Kurang Kontras & Karakter 2D Menyatu dengan Background
- **Gejala:** Visual terasa pucat/datar dan karakter 2D menyatu dengan warna environment 3D di belakangnya.
- **Akar Masalah:** Warna tekstur 2D canvas (sRGB) langsung dikalikan dengan tint lingkungan lalu dikompresi oleh ACES tone mapping tanpa *vibrance/contrast* dan tanpa pemisahan siluet.
- **Aturan Permanen:**
  - Selalu konversi warna sprite 2D ke linear (`pow(tex.rgb, vec3(2.15))`) sebelum pencahayaan.
  - Pasang **directional rim-light** di tepi siluet karakter utama (`uSunColor * sunRim`) dan sedikit redam background jauh (`bgDepthDim`).
  - Pertahankan grading default `saturation >= 1.25` dan `contrast >= 1.14` dengan bayangan bernuansa dingin (*cool shadows*).

### [2026-12-21] #002 — NPC Terlihat Kotak-Kotak / Pixelated
- **Gejala:** NPC pejalan kaki di latar terlihat kaku seperti kubus/blok kasar sehingga merusak gaya visual.
- **Akar Masalah:** NPC dibuat dari primitif 3D `addBox` sederhana alih-alih ilustrasi halus yang selaras dengan karakter utama.
- **Aturan Permanen:**
  - **JANGAN PERNAH** membuat karakter/NPC manusia dari kotak (`addBox`). Semua NPC wajib berupa **sprite 2D ilustratif halus** (misal `src/assets/characters/npc_pack_urban.js`) dengan garis tepi bersih, animasi langkah, dan variasi pakaian.
  - Gunakan `addSphere` dan `addCylinder` untuk pohon, lampu jalan, dan roda mobil agar environment 3D terasa halus.

### [2026-12-21] #003 — Bayangan Karakter 2D Tidak Realistis (Tipis / Terputus dari Cahaya)
- **Gejala:** Bayangan karakter 2D di trotoar terlihat terlalu tipis saat matahari menyamping dan tubuh karakter 2D tidak bereaksi terhadap perubahan arah matahari.
- **Akar Masalah:** Quad billboard 2D menghadap kamera saat shadow pass (sehingga terkena cahaya miring secara *edge-on*) dan shader sprite tidak memiliki normal 3D arah cahaya.
- **Aturan Permanen:**
  - Di **Shadow Pass**, selalu rotasikan quad shadow-caster karakter 2D & NPC menghadap arah horizontal matahari (`sunYaw = Math.atan2(sDir[0], sDir[2])`).
  - Gunakan **16-tap Poisson PCF** untuk bayangan lembut di trotoar.
  - Hitung *cylindrical fake-3D normal* pada `spriteFS` agar sisi gelap/terang tubuh karakter 2D dinamis mengikuti `uSunDir`.

### [2026-12-21] #004 — Karakter 2D & NPC Terlihat Melayang di Atas Trotoar
- **Gejala:** Sepatu karakter tampak melayang ~15cm di atas permukaan trotoar 3D.
- **Akar Masalah:** Masih terdapat ruang transparan kosong di bagian bawah 2D canvas (49px pada hero, 21px pada NPC) di bawah sol sepatu.
- **Aturan Permanen:**
  - Setiap aset karakter 2D **WAJIB** menempatkan sol sepatu menempel tepat di tepi paling bawah canvas (`0px` transparent bottom padding).
  - Posisi `Y` karakter di dunia 3D ditanam `4mm` ke permukaan lantai (`groundY - 0.004`) dan selalu dipasangkan dengan **dual-foot Contact AO** di shader lantai.

### [2026-12-21] #005 — Pencegahan Karakter Tembus Dinding / Keluar Trotoar
- **Aturan Permanen:**
  - Setiap environment 3D baru di `src/assets/environments/` **WAJIB** mengekspor `safeZone` (`xMin, xMax, zMin, zMax`) dan `groundY`, dan renderer wajib memanggil `clampToSafeZone()` untuk semua posisi karakter agar tidak pernah menembus dinding atau melayang di atas jalan raya.

### [2026-12-21] #006 — Optimasi Kecepatan Render Headless di Cloud VM Tanpa GPU (SwiftShader)
- **Gejala:** Render 1-thread di `720×1280` dengan `2048×2048` shadow map dan 20-tap bokeh berjalan ~1.2 fps di CPU cloud VM (35+ menit untuk video 2 menit).
- **Aturan Permanen:**
  - `scripts/render_video.mjs` **WAJIB** menggunakan **multi-worker paralel** (memecah frame ke beberapa worker Chromium sesuai jumlah CPU core, lalu digabung via `ffmpeg -f concat` dengan audio asli).
  - Gunakan `SHADOW_SIZE = 1024`, 4-tap PCF, dan 8-tap bokeh pada mode headless CPU. *(Diganti oleh #022: kualitas sekarang sama di preview dan render, 2048 + 8-tap + 16-tap bokeh.)*

### [2026-12-21] #007 — Background Terlalu Blur & Monoton (Hanya Menampilkan Karakter Terus-Menerus)
- **Gejala:** Video terasa membosankan karena kamera hanya menatap karakter 2D sepanjang durasi, sementara latar belakang terlalu blur sehingga cerita visual tidak terbaca.
- **Aturan Permanen:**
  - **Jangan pakai DoF berlebihan!** Gunakan `aperture` sangat halus (`0.0`–`0.25` untuk *wide/establishing/action shot*, maksimal `0.45` untuk *close-up* karakter) agar environment 3D tetap tajam dan hidup.
  - **Wajib variasi scene & sudut kamera** setiap 4–10 detik sesuai narasi: gunakan *establishing shot* tanpa karakter (misal panorama desa/lautan), *cutaway B-roll* (misal warga desa tertawa), *action close-up* (tangan menyalakan lampu/percikan api), dan *medium shot* karakter berbicara.

### [2026-12-21] #008 — Setiap Aksi Narasi Wajib Punya Visual Aksi Nyata
- **Gejala:** Narasi menyebut "menyalakan lampu", "badai memecahkan kaca", "mencoba menyalakan 10 kali", atau "orang-orang desa", tetapi visual tidak menampilkan aksi tersebut.
- **Aturan Permanen:**
  - Setiap kata kerja/aksi penting dalam naskah **WAJIB** diterjemahkan menjadi *scene* dan properti visual nyata (misal: karakter mengangkat lentera/korek + percikan api saat menyalakan lampu, cutaway ke desa dengan NPC warga desa, kaca pecah + lampu padam saat badai, 1 kunang-kunang lalu ratusan).

### [2026-12-21] #009 — Karakter Terlihat Melayang / Terbang Saat Kamera Bergerak
- **Gejala:** Kaki karakter tampak melayang di atas lantai atau ikut bergeser aneh saat kamera miring.
- **Aturan Permanen:**
  - Lantai 3D tempat karakter berdiri **WAJIB** memiliki pola ubin/batu yang jelas + *contact shadow* gelap tepat di bawah sepatu agar bidang lantai terbaca mata.
  - Saat karakter berbicara/diam di tempat, **kaki & posisi `(x, y, z)` karakter WAJIB diam 100% di lantai** (tidak boleh ada *vertical bobbing* di kaki) — hanya **kamera** yang bergerak halus.

### [2026-12-21] #010 — Karakter Diam Terlihat Kaku Seperti Patung
- **Aturan Permanen:**
  - Bahkan saat karakter diam/berbicara di tempat, **kepala, kedipan mata, arah tatapan, dan tangan/lengan WAJIB bergerak natural layaknya manusia** (mengangguk halus, menoleh, gestur tangan bercerita, bernapas).

### [2026-12-21] #011 — Wajib Buat HTML Director Preview Dulu Sebelum Render MP4 Penuh
- **Aturan Permanen:**
  - Sebelum melakukan render MP4 panjang, AI Agent **WAJIB** membuat **HTML Director Preview interaktif** resolusi tajam 9:16 (dengan *timeline scrubber*, tombol loncat antar-scene, subtitle sinkron, dan tombol **Record & Download Video** langsung di browser) agar user bisa review & revisi cepat terlebih dahulu.

### [2026-12-21] #012 — Kamera Terlalu Dekat Memotong Konteks Ruang
- **Aturan Permanen:**
  - Jaga jarak kamera minimal `z = 6.5–8.2` pada *medium/action shot* agar arsitektur ruangan, lantai, dan latar tetap terlihat utuh dan lega (hindari *crop* terlalu ketat kecuali untuk *extreme close-up* emosional sesaat).

### [2026-12-21] #013 — Bedakan Narasi Orang Ketiga vs Dialog Langsung Karakter
- **Gejala:** Karakter terus menggerakkan mulut menghadap kamera saat narator bercerita tentang dirinya, sehingga terkesan seperti presenter alih-alih tokoh cerita.
- **Aturan Permanen:**
  - Lip-sync bicara **HANYA** boleh aktif pada timestamp kalimat kutipan langsung (`"..."`) milik karakter tersebut. Saat narator berbicara, karakter harus berakting menjalani adegan (melihat objek/laut/aksi), bukan menatap kamera.

### [2026-12-21] #014 — Detail Arsitektur 3D Tidak Boleh Flat / Asal Kotak
- **Aturan Permanen:**
  - Bangunan & properti 3D wajib punya siluet berlapis: atap pelana segitiga (prisma), kusen jendela, cerobong asap, perahu layar & tiang dermaga, lensa Fresnel kuningan bertingkat, awan & bulan, serta tekstur lantai yang jelas.

### [2026-12-21] #015 — Ekspresi Karakter 2D Wajib Emosional & Spesifik Adegan
- **Aturan Permanen:**
  - Gunakan perubahan alis tajam (tegang, sedih, takjub), variasi ukuran pupil, efek **air mata berkilau** pada adegan haru/sedih, dan gestur bahu/tangan yang kontras antar-emosi.

### [2026-12-21] #016 — Aksi Berulang dalam Narasi Wajib Tersinkron Beat-per-Beat
- **Aturan Permanen:**
  - Jika narasi menyebut hitungan aksi (misal *"Sekali. Dua kali. Sepuluh kali."*), animasi tangan, percikan api, dan kilatan cahaya ruangan **WAJIB** memicu *beat* visual berulang tepat pada timestamp kata-kata tersebut lalu padam kembali.

### [2026-12-21] #017 — Perjalanan Waktu (Time-Lapse & Penuaan) Harus Terlihat Secara Visual
- **Aturan Permanen:**
  - Jika cerita berlangsung bertahun-tahun, tampilkan progres visual nyata: kamera ditarik jauh dengan **Matahari & Bulan bergantian mengorbit cepat berkali-kali** (*time-lapse*), serta perubahan fisik karakter (rambut memutih, postur membungkuk, dan adegan berjalan melambat dengan tongkat).

### [2026-12-21] #018 — Adegan "Di Tengah Gelap Muncul 1 Cahaya" Wajib Benar-Benar Gelap
- **Gejala:** Saat narasi menyebut kegelapan dan muncul 1 titik cahaya kecil, environment masih terlalu terang sehingga titik cahaya tersebut menyatu dengan latar.
- **Aturan Permanen:**
  - Gunakan preset **`pitch_dark`** (lampu sekitar padam, ambient sangat rendah) dan pasang **1 point light dinamis tepat di posisi titik cahaya/kunang-kunang** tersebut agar kontras gelap vs cahaya dramatis dan realistis.

### [2026-12-21] #019 — Hindari Partikel Mengambang Tanpa Fungsi Jelas di Dekat Lampu
- **Gejala:** Bola-bola kuning mengambang perlahan di sekitar lampu saat menyala membingungkan penonton.
- **Aturan Permanen:**
  - Saat menyalakan lampu normal, gunakan **transisi nyala lampu & cahaya hangat ruangan** tanpa bola partikel acak. Percikan api (*sparks*) hanya boleh dipakai sesaat (`<0.3s`, kecil, jatuh kena gravitasi) saat adegan menggesek pemantik/korek.

### [2026-12-21] #020 — NPC Latar Wajib Berkualitas Proper & Reusable Setara Karakter Utama
- **Aturan Permanen:**
  - Semua NPC 2D wajib menggunakan rig beresolusi penuh (`512×768`) seperti `src/assets/characters/npc_villagers.js` dengan proporsi anatomis wajar, pakaian berlapis (*vest/collar/scarf*), cel-shading, ekspresi wajah jelas, dan sepatu menapak `0px`.

### [2026-12-21] #021 — Video Akhir Tidak Sama dengan Preview yang Disetujui
- **Gejala:** Preview punya 12 adegan, sedangkan MP4 hanya memakai environment dan kamera lama.
- **Akar Masalah:** `preview.html` berisi salinan engine sendiri (1.500 baris). `camera.js` dan `npc_villagers.js` tidak pernah di-import oleh renderer.
- **Aturan Permanen:**
  - Hanya ada **satu engine** (`src/engine/`) dan satu penerjemah storyboard (`timeline.js`). `preview.html` adalah hasil `scripts/build_preview.mjs`, tidak boleh diedit tangan.
  - Aset atau helper baru belum selesai sebelum benar-benar dipakai renderer dan terlihat di contact sheet.

### [2026-12-21] #022 — Malam Terlihat Seperti Siang & Warna Hangus
- **Gejala:** Adegan malam dan "gelap gulita" hampir putih, garis merah mercusuar jadi merah muda.
- **Akar Masalah:** Lampu berjangkauan terlalu jauh, preset malam terlalu terang, dan buffer `RGBA8` memotong cahaya di atas 1.0 sebelum tone mapping.
- **Aturan Permanen:** Pakai `RGBA16F`, falloff lampu `1 / (1 + 0.55 d²)`, dan jalankan `npm run snapshot` yang menolak luma di luar batas preset.

### [2026-12-21] #023 — Model 3D Terlihat Seperti Tumpukan Tabung & Kotak
- **Gejala:** Mercusuar seperti kue bertingkat, balkon seperti cincin kosong, sinar lampu seperti balok.
- **Akar Masalah:** Hanya ada primitif box/sphere/cylinder, silinder tegak tanpa tutup, dan cahaya digambar sebagai benda padat.
- **Aturan Permanen:** Ikuti `knowledge/MODELING_SKILL.md`: satu siluet `addLathe`, bevel di semua benda dekat kamera, cahaya selalu aditif (`{ glow }`).

### [2026-12-21] #024 — Lengan & Kaki Kaku, Siku Menekuk ke Atas
- **Akar Masalah:** Lengan satu ruas yang diputar. Setelah diberi sendi, arah `bend` sempat salah sehingga siku naik saat menunjuk.
- **Aturan Permanen:** Pakai `drawLimb()` dengan target tangan/kaki, lalu cek arah siku di contact sheet untuk setiap pose baru.

### [2026-12-21] #025 — Tokoh Terpotong & Subtitle Keluar Layar
- **Akar Masalah:** `lensToFovRad` memakai tinggi sensor 24mm padahal kamera portrait tingginya 36mm. Subtitle selalu 4 kata tanpa mengukur lebar.
- **Aturan Permanen:** Sensor portrait = 36mm. Subtitle dipecah di akhir kalimat, maksimal sekitar 20 karakter, dan mengecil otomatis bila satu kata terlalu panjang.

### [2026-12-21] #026 — Animasi Tidak Menarik: Narasi Jalan, Gambarnya Itu-Itu Saja
- **Gejala:** Bagian penutup hanya suara narator di atas satu adegan yang sama selama 29 detik. Seluruh video 2 menit hanya 12 shot.
- **Akar Masalah:** Storyboard dibagi per babak, bukan per gagasan, dan tidak ada yang memeriksa apakah gambar menceritakan kalimatnya.
- **Aturan Permanen:** Ikuti `knowledge/DIRECTING_SKILL.md`: tabel kalimat ke gambar, 1,5-5 detik per shot, tiap kalimat penutup punya kejadian baru.

### [2026-12-21] #027 — Tokoh Terasa Seperti Boneka Kertas
- **Akar Masalah:** Satu pose per adegan ditambah ayunan sinus. Tidak ada ancang-ancang, reaksi, atau arah mata.
- **Aturan Permanen:** Pakai `acting` (pose ke pose) dengan waktu dari `timings.json`. Minimal satu perubahan pose untuk shot tokoh di atas 2 detik.

### [2026-12-21] #028 — Video Terasa Kosong Tanpa Musik & Efek Suara
- **Aturan Permanen:** Setiap proyek cerita wajib punya blok `sound`. Efek suara jatuh di detik yang sama dengan kejadian di gambar, dan ada hening sebelum puncak.

### [2026-12-21] #029 — Render Panjang Dimulai Tanpa Diminta
- **Gejala:** AI merender MP4 penuh (20 menit lebih) padahal user baru meminta perbaikan.
- **Aturan Permanen:** Kirim preview dan tunggu persetujuan. Render MP4 hanya bila user memintanya.

### [2026-12-21] #030 — Skill Boros Token
- **Gejala:** Setiap tugas mewajibkan AI membaca semua panduan, lalu menulis storyboard panjang.
- **Aturan Permanen:** Baca sesuai tugas (tabel di `SKILL.md`), pakai `npm run -s catalog` dan `cues`, storyboard format ringkas dengan `shot`, dan snapshot hanya untuk adegan yang diubah.

### [2026-12-22] #034 — Tokoh Kota Kaku & Tidak Bisa Berpose
- **Gejala:** `hero_streetwear` mengabaikan `acting` dan `facing`. Shot dari belakang tetap menampilkan wajah.
- **Akar Masalah:** Tiap tokoh digambar dengan kode sendiri; hanya Kakek yang punya sendi dan pose.
- **Aturan Permanen:** Tokoh baru = satu entri di `people.js` yang digambar oleh `person_rig.js`.

### [2026-12-22] #035 — AI Bingung Saat Diminta Tema Baru
- **Gejala:** Tema seperti "pedesaan futuristik" tidak punya panduan; AI harus menebak aset apa yang dibutuhkan.
- **Aturan Permanen:** Ikuti `knowledge/WORLD_DESIGN_SKILL.md`: tiga ciri khas, aturan 60/30/10, lalu brief ke user sebelum membuat.

### [2026-12-22] #036 — Aset Lama Tidak Bisa Dipakai Ulang
- **Akar Masalah:** Rumah, tong, dan lampu menyatu di dalam satu file environment, dan pendaftaran aset tersebar di beberapa file.
- **Aturan Permanen:** Benda berulang jadi properti di `src/assets/props/`. Satu dunia (set, warga, cahaya, shot) = satu file di `src/assets/worlds/`.

### [2026-12-22] #037 — Proyek TTS Gagal Validasi & Snapshot Salah Adegan
- **Gejala:** `demo-city` gagal validasi karena tidak punya `start`. `snapshot --shots explain` menampilkan `night_showcase`.
- **Akar Masalah:** Validator dan `--shots` hanya mengenal `start` di storyboard, padahal waktu TTS ada di `output/timings.json`.
- **Aturan Permanen:** Tidak ada `start` di semua adegan = jalur TTS. Jangan mencampur kedua jalur dalam satu storyboard.

### [2026-12-22] #038 — Nama Karangan Lolos Validasi
- **Gejala:** Pose, mood, dan `sceneProps` yang tidak ada tetap dianggap "OK", lalu diam-diam diabaikan saat render.
- **Aturan Permanen:** Ambil nama dari `npm run -s catalog`. Validator wajib menolak nama yang tidak dikenal.

### [2026-12-22] #039 — Dua Tokoh Tidak Bisa Tampil Bersama
- **Akar Masalah:** `cast` hanya memilih satu tokoh per adegan.
- **Aturan Permanen:** Tokoh tambahan dalam frame yang sama ditulis di `extras` (maksimal 3).
