# Lessons Learned (Self-Improving Bug & Visual Fix Log)

> **ATURAN WAJIB UNTUK SEMUA AI AGENT:**
> 1. **SEBELUM** menulis/mengedit kode aset atau scene baru, **WAJIB baca file ini** agar tidak mengulang kesalahan yang pernah terjadi.
> 2. **SETELAH** user meminta revisi (misal karakter tembus dinding, shading kurang kontras, bayangan aneh, dll.) dan perbaikan dinyatakan berhasil, **WAJIB tambahkan entri baru** di bagian bawah file ini lalu commit & push ke GitHub.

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
  - Gunakan `SHADOW_SIZE = 1024`, 4-tap PCF, dan 8-tap bokeh pada mode headless CPU.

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

### [2026-12-21] #021 — Volumetric Light Cone Transparan, True Bloom & Water Shader
- **Aturan Permanen:**
  - **Jangan pernah** membuat sorot cahaya (mercusuar, senter, lampu sorot) dari balok solid (`box`). Wajib gunakan **transparent additive volumetric cone** dengan *Fresnel edge falloff* dan *distance fade*.
  - Gunakan **True Bloom** (threshold + blur aditif) agar kunang-kunang, lentera, dan lampu neon berpendar lembut di udara malam.
  - Permukaan air/laut wajib berupa **continuous vertex-wave water mesh** dengan pantulan cahaya (*specular water path*), bukan lempengan balok terpisah.

### [2026-12-21] #022 — Karakter 2D Wajib Multi-Angle (Front + Side Profile + Back OTS)
- **Aturan Permanen:**
  - Hindari karakter selalu *front-facing* di setiap scene. Sediakan minimal 3 sudut (`front`, `side`, `back_ots`) agar adegan berjalan, menyalakan objek, atau shot *Over-the-Shoulder* menatap cakrawala terasa seperti film animasi sungguhan.

### [2026-12-21] #023 — Pose-to-Pose Keyframe Acting (Bukan Loop Sinus Mekanis)
- **Aturan Permanen:**
  - Gunakan `src/engine/animation.js` (*Anticipation → Fast Action → Overshoot → Hold*) untuk gerakan aksi penting (seperti menggesek pemantik/menyalakan lampu) agar gerakan terasa memiliki bobot dan emosi manusiawi.

### [2026-12-21] #024 — Transisi Fade & Auto SFX / Ambience Wajib Ada untuk Realisme
- **Aturan Permanen:**
  - Gunakan *Fade-in*, *Fade-to-Black* pada jeda emosional, dan *Fade-out* penutup.
  - Sertakan *ambience & SFX* (ombak, hujan badai, petir, gesekan korek, *magical chimes*, pad musik) lewat `scripts/generate_sfx_mix.py` maupun Web Audio di HTML Director Preview.

### [2026-12-21] #025 — Preset `neon_night` Terlihat Seperti Siang Hari
- **Gejala:** Adegan malam di `city_street` terlihat terang & pucat seperti siang (rata-rata luminance 173/255, hampir sama dengan `golden_hour` 188), sehingga mood malam/tegang hilang.
- **Akar Masalah:** 4 point light lampu jalan (`lampGlow: 2.5`, atenuasi lemah) membanjiri seluruh fasad, ditambah moonlight `sunColor` terlalu kuat dan `exposure 1.18`, lalu diangkat lagi oleh gamma 2.2 setelah ACES.
- **Aturan Permanen:**
  - Preset malam wajib: `lampGlow <= 0.8`, `sunColor` (bulan) intensitas `<= 0.55`, `exposure <= 0.95`. Cahaya malam harus datang dari jendela/neon emissive, bukan flood light.
  - Selalu ukur luminance rata-rata frame (readPixels) saat membuat preset: malam target `~110–140`, siang `~180+`.

### [2026-12-21] #026 — Subtitle Kepotong & Kata Menempel
- **Gejala:** Kata panjang (`MENGEMBALIKANNYA`) keluar dari frame, dan kata aktif yang diperbesar 1.12× menimpa kata di sebelahnya ("KAMMENGEMBALIKANNYA").
- **Akar Masalah:** `tiktok_captions.js` tidak membatasi lebar grup dan menghitung layout dengan lebar kata sebelum diskalakan, serta spasi lebih kecil dari stroke outline.
- **Aturan Permanen:** Grup caption di-*auto-fit* ke `84%` lebar layar, slot kata aktif disiapkan selebar `1.12×`, dan spasi = `space + 0.22×fontSize`. Untuk video bertempo cepat pakai `wordsPerGroup: 3`.

### [2026-12-21] #027 — Struktur Retensi Short Video (Hook Detik 0 → Loop Ending)
- **Aturan Permanen (baca `knowledge/RETENTION_SKILL.md`):**
  - Frame 0 sudah menjadi hook: tanpa fade-in, logo, atau sapaan (`overlay.instant: true` di scene pertama).
  - Kalimat pertama berisi konflik + angka/objek spesifik. Open loop di detik ≤10, re-hook setiap 15–20 detik, twist utama di ±75% durasi.
  - Kartu prop insert tidak boleh menutupi mata karakter (default `insertPos [0.68, 0.58]`, close-up insert pakai lensa ≤55mm).
  - Kalimat terakhir harus menyambung ke kalimat pertama (loop ending) supaya video ditonton ulang.

### [2026-12-21] #028 — Grup Subtitle Melintasi Pergantian Scene
- **Gejala:** Saat cut ke scene baru, kata terakhir kalimat sebelumnya masih ikut tampil ("TERSENYUM BIAYA OPERASI").
- **Akar Masalah:** Grup caption dihitung dari indeks kata global (`floor(idx / n)`), bukan per scene.
- **Aturan Permanen:** Grup caption dihitung ulang mulai dari kata pertama setiap `sceneIndex` dan tidak boleh berisi kata dari scene lain.

### [2026-12-21] #029 — Voice TTS: Proxy, Word Timestamps & Tempo Narasi
- **Gejala:** `generate_voice.py` gagal di cloud VM (DNS error), lalu subtitle/lip-sync tidak sinkron (kata dibagi rata), dan narasi 2 menit jadi 2:40.
- **Akar Masalah:** aiohttp (edge-tts) tidak membaca `HTTPS_PROXY`. edge-tts ≥ 7 default `boundary="SentenceBoundary"` sehingga event `WordBoundary` tidak dikirim. Suara `id-ID-ArdiNeural` hanya ~1.8 kata/detik pada `+8%`.
- **Aturan Permanen:**
  - Selalu teruskan `proxy=HTTPS_PROXY` dan `boundary="WordBoundary"` ke `edge_tts.Communicate`. Host `speech.platform.bing.com` harus diizinkan di environment cloud.
  - Untuk short storytelling, pakai `voiceRate` sekitar `+35–40%` (narator) dan `+15–22%` untuk tokoh tua. Hitung durasi dengan ~2.3 kata/detik setelah tempo dinaikkan (≈290 kata ≈ 2:05).

### [2026-12-21] #030 — Kamera Monoton & Aksi Cerita Tidak Divisualkan
- **Gejala:** Feedback user: "perspektif pengambilan kameranya tidak begitu bagus dan semua action tidak dibuat visualnya". Satu karakter menghadap depan di setiap scene, kamera hanya `telephoto_cu`/`dolly_in`/`orbit_arc`, dan aksi yang dinarasikan (memungut dompet, membaca surat, berjalan di gerimis, pintu terbuka, menyerahkan foto, kasir) hanya muncul sebagai stiker 2D.
- **Akar Masalah:** Storyboard 1 kalimat = 1 kamera = 1 pose. Rig hero hanya punya tampilan depan tanpa pose aksi, renderer hanya mendukung satu aktor, dan tidak ada set untuk lokasi cerita (rumah, rumah sakit).
- **Aturan Permanen:**
  - Setiap kalimat narasi dipecah menjadi `scene.shots[]` (2–4 shot) yang **cut tepat pada kata kunci** (`at: {word}`), dengan variasi jarak (EWS → MS → CU → insert) dan sudut (low, high, top-down, OTS, two-shot, track).
  - **Setiap kata kerja di narasi harus terlihat di layar:** pose rig (`crouch_pickup` dengan `actionT:'shot'`, `read_note`, `walk`, `give_photo`, `receive_wallet`, `wipe_tear`), prop di tangan (`holding`), dan prop 3D/scene (`groundWallet`, `doorOpen:'shot'`, `rain`).
  - Dialog dua tokoh memakai shot/reverse-shot OTS dengan `side` yang konsisten (aturan 180°), dan `speaks:true` hanya pada aktor yang berbicara.
  - Benda yang dibaca/ditunjukkan memakai `insertMode:'cutaway'` (insert layar penuh dengan tangan), bukan kartu stiker di atas wajah.
  - Lokasi yang disebut narasi harus punya set sendiri (`hadi_house`, `hospital_lobby`). Kilas balik memakai lokasi + palet yang berbeda.
