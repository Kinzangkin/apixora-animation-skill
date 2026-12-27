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

### [2026-12-22] #035 — Gaya 2D-di-3D: Karakter = Paper Puppet, Bukan Billboard Datar
- **Gejala:** Karakter billboard 2D datar tembus objek (padi, gubuk), bayangannya berbentuk kotak, kaki tampak melayang, dan kanvas sprite memotong tangan saat pose lebar.
- **Akar Masalah:** Billboard adalah satu quad tanpa ketebalan dan tanpa siluet nyata; bayangan, tabrakan, dan ukuran mengikuti persegi kanvas, bukan bentuk tubuh.
- **Aturan Permanen:**
  - Karakter kartun baru dibuat sebagai **paper puppet** (`src/three/paper_puppet.js`): tiap bagian tubuh digambar 2D dengan JavaScript (Canvas), siluetnya ditelusuri dari alpha lalu diekstrusi tipis (±2,6 cm). Sendi berputar di bidang boneka seperti wayang, tangan/kaki memakai IK 2 tulang.
  - Hasilnya: bayangan mengikuti siluet, bagian tubuh bisa saling menutupi, Box3 bisa dipakai untuk tabrakan, dan tidak ada kanvas yang terpotong.
  - Karakter selalu sedikit menghadap kamera (yaw di-clamp ±0,6 rad) agar tidak terlihat seperti kertas tipis dari samping. Pergantian tampilan depan/samping memakai **"paper flip"** (putar 90°, tukar gambar, putar balik ±0,34 detik + SFX).

### [2026-12-22] #036 — Karakter Tak Terlihat: RDP pada Kontur Tertutup & Bevel NaN
- **Gejala:** Puppet tidak muncul sama sekali, atau console menampilkan geometri dengan posisi NaN.
- **Akar Masalah:** Algoritma Ramer–Douglas–Peucker dijalankan pada kontur tertutup (titik awal == titik akhir). Garis acuannya bertitik nol, sehingga semua titik "dekat garis" dan dibuang → geometri kosong. Selain itu, titik duplikat yang sangat berdekatan membuat bevel `ExtrudeGeometry` menghasilkan NaN.
- **Aturan Permanen:** Kontur tertutup wajib disederhanakan dengan `rdpClosed` (bagi kontur di titik terjauh dari titik awal, jalankan RDP per separuh). Buang titik yang jaraknya < 0,35 px dari tetangganya. Bila geometri hasil bevel mengandung NaN, bangun ulang tanpa bevel (fallback).

### [2026-12-22] #037 — Bibit yang Ditanam Tidak Pernah Muncul (InstancedMesh Ter-cull)
- **Gejala:** Animasi tandur berjalan, tetapi bibit baru tidak pernah tampil.
- **Akar Masalah:** `InstancedMesh` bibit dibuat dengan `count = 0`. Bounding sphere dihitung saat masih kosong, sehingga mesh dianggap di luar frustum untuk selamanya.
- **Aturan Permanen:** InstancedMesh yang isinya bertambah saat runtime wajib `frustumCulled = false`, atau panggil `computeBoundingSphere()` ulang setiap kali `count`/matriks berubah.

### [2026-12-22] #038 — Tangan Tak Sampai Lumpur saat Tandur (Jangkauan IK)
- **Gejala:** Pada pose menanam, tangan Pak Darmo menggantung di udara, jauh di atas lumpur.
- **Akar Masalah:** Bahu berada ±1,02 m di atas tanah, sedangkan panjang lengan hanya ±0,64 m. Hanya membungkuk sampai horizontal tidak cukup agar IK mencapai target.
- **Aturan Permanen:** Pose tandur yang benar: badan menunjuk ke bawah **melewati horizontal** (kepala lebih rendah dari pinggul), kaki agak lurus. Hitung sudut absolut tiap tulang lalu konversi ke rotasi relatif terhadap parent (`planeAngle`, `solveIK2`). Selalu verifikasi posisi ujung tangan (`marker`) vs target secara numerik, bukan dengan mata saja.

### [2026-12-22] #039 — "Setiap Object Wajib Ada Shadow" (Gambar Masih Datar)
- **Gejala:** Screenshot dunia toon tampak datar; banyak objek (air, padi, gubuk, karakter) tidak punya bayangan yang terlihat.
- **Akar Masalah:** Ambient/hemisphere terlalu terang menghapus kontras; matahari terlalu tinggi sehingga bayangan jatuh tepat di bawah objek; shader kustom (air) tidak menerima bayangan; beberapa mesh tidak cast/receive.
- **Aturan Permanen:**
  - Kurangi ambient/hemisphere; matahari lebih rendah dan menyamping agar bayangan terlihat dari kamera.
  - Satu shadow map tetap menutup seluruh set (3072 px, frustum ±17 m) agar tidak ada objek di luar area bayangan.
  - Permukaan dengan shader kustom (air) diberi `shadowCatcher` (ShadowMaterial) di atasnya.
  - `contactShadow` (blob) di bawah **setiap** objek dan karakter agar tidak ada yang melayang.
  - `enableShadows(scene)` → cast + receive untuk semua mesh kecuali hull outline, langit, dan decal (`userData.noShadow`). Puppet juga `receiveShadow` (topi membayangi wajah).

### [2026-12-22] #040 — Objek Menembus Sawah & Padi Tumbuh Menembus Lantai Gubuk
- **Gejala:** Pohon, gubuk, dan kelapa berdiri di tengah petak air; padi muncul menembus lantai gubuk; kotak tanah belakang menutupi air petak yang jauh.
- **Akar Masalah:** Scatter tanaman dan penempatan properti tidak saling tahu posisi masing-masing.
- **Aturan Permanen:** Setiap properti mendaftarkan **footprint**; scatter tanaman (padi, rumput) wajib menghindari semua footprint. Properti yang berdiri di petak sawah diberi gundukan tanah (pad). Kotak tanah/latar belakang tidak boleh menutupi air petak jauh. Gunakan `groundAt(x, z)` untuk menaruh objek tepat di permukaan.

### [2026-12-22] #041 — Light Kit ala Referensi "Three Wishes"
- **Gejala:** Lighting terasa kurang: karakter tidak "menyala", bayangan abu-abu kusam, glow memutih.
- **Akar Masalah:** Cahaya hanya putih netral, bayangan memakai warna hitam/abu, dan bloom diterapkan pada warna yang sudah jenuh ke putih.
- **Aturan Permanen:** `src/three/light_kit.js` wajib dipakai untuk dunia toon:
  - (a) Cahaya kunci mewarnai **seluruh** karakter + **rim berwarna di luar garis tinta** (cincin di luar siluet, makin kuat saat cahaya dari belakang).
  - (b) Bayangan **ungu**, bukan abu-abu (fill hemisphere ungu; warna shadow catcher dan blob ungu, `shadowTint`).
  - (c) Glow yang tetap berwarna: bloom (UnrealBloomPass) pada warna HDR, bukan putih.
  - (d) Permukaan memantulkan cahaya (kilau matahari/lentera di air).
  - Preset waktu: `day` (siang), `dusk` (senja: cahaya pink/oranye rendah), `night` (malam: lampu di belakang = rim oranye kuat + fill ungu, bintang, kunang-kunang).

### [2026-12-22] #042 — QA Wajib untuk Halaman three.js
- **Gejala:** Bug (karakter hilang, tembus padi, NaN) baru ketahuan setelah user menonton video.
- **Akar Masalah:** Tidak ada cara deterministik untuk memajukan waktu dan memotret adegan three.js secara otomatis.
- **Aturan Permanen:**
  - Setiap halaman three.js menyediakan hook `window.__advance(detik, step)` yang deterministik.
  - Ambil screenshot Playwright (Chromium swiftshader) di beberapa langkah waktu, lalu periksa dengan mata.
  - Tampilkan HUD tabrakan langsung (Box3 puppet vs obstacles & posisi padi) dan pastikan nol tabrakan.
  - Periksa console: tidak boleh ada geometri NaN atau error shader.

### [2026-12-22] #043 — Bloom membuat seluruh layar hitam (NaN dari helai padi)
- **Gejala:** Setelah EffectComposer + UnrealBloomPass dipasang, frame jadi hitam total; tanpa bloom gambar normal.
- **Akar Masalah:** Helai padi instanced yang tipis/meruncing menghasilkan beberapa piksel NaN (normal degenerate). Di render 8-bit biasa tidak terlihat, tetapi bloom mem-blur NaN itu ke semua mip → seluruh layar NaN → hitam. Juga: `gl.readPixels` setelah composer tanpa `preserveDrawingBuffer` selalu 0, jadi jangan dipakai untuk debug.
- **Aturan Permanen:** Setiap material dengan geometri tipis (windify) wajib menyaring `isnan/isinf` di akhir fragment shader. Debug layar hitam dengan bisection `scene.children` + baca piksel lewat `drawImage` kanvas di task yang sama dengan render. Preset malam: bloom ≤ 0.55, threshold ≥ 0.9, lentera aksen kecil — jangan sampai karakter "menyala".

### [2026-12-22] #044 — Gerakan Terasa Kaku/Linear ("motion kurang, gerakan jangan linear")
- **Gejala:** Saat aksi berganti, pose berpindah instan (pop); flip kertas berputar linear; lompat tanpa antisipasi dan tanpa pendaratan; gerak tanam bibit naik-turun linear; jalan langsung kecepatan penuh lalu berhenti mendadak.
- **Akar Masalah:** Pose ditulis langsung dari fungsi pose aksi baru tanpa transisi, dan semua interpolasi memakai `t` linear. Tidak ada follow-through untuk bagian sekunder (handuk, kepala, topi, bibit) dan tidak ada squash & stretch.
- **Aturan Permanen:** **Tidak ada gerak linear.** Pakai `src/three/motion.js`:
  - `PoseBlender` setiap kali aksi berganti (`start()` lalu `apply(dt)` setelah pose baru ditulis) — termasuk untuk gambar yang sedang keluar saat flip kertas.
  - `keys(k, frames)` pose-to-pose dengan easing per segmen: antisipasi `inBack`, overshoot `outBack`, slow-in/out `inOutSine`/`inOutCubic` (contoh: `posePlantSide`/`plantReach` — badan naik saat mengambil bibit, turun cepat saat menancap, tangan jauh menyodorkan bibit, kepala bergerak berlawanan).
  - `Spring` (lag) untuk bagian sekunder: handuk, kepala, topi, ikat bibit.
  - `SquashStretch` saat lompat (jongkok antisipasi → tuck → squash saat mendarat), flip kertas `inCubic` masuk / `outBack` keluar, `travelSpeed` untuk ramp percepatan/perlambatan jalan, langkah mundur saat menanam juga di-ease.
  - **QA numerik:** rekam lompatan sudut per frame di seluruh demo lewat `window.__joints()`; lompatan besar hanya boleh pada aksi cepat yang di-blur. Sebelum perbaikan `armR` melompat 2,49 rad/frame, sesudah 0,51 rad/frame.

### [2026-12-22] #045 — Motion Blur Wajib untuk Gerak Cepat
- **Gejala:** Tangan yang melambai cepat, flip, lompat, dan hentakan tanam terlihat "patah-patah" (strobing) karena tiap frame tajam.
- **Akar Masalah:** Tidak ada motion blur sama sekali; blur layar penuh (post-process) bukan solusi karena ikut mengaburkan latar saat kamera bergerak.
- **Aturan Permanen:** Gunakan `createMotionBlur(scene, puppets, opts)` dari `src/three/motion_blur.js`: blur **per bagian** multi-sample (shutter), N salinan transparan antara posisi sekarang dan posisi sesaat sebelumnya.
  - Pakai ambang agar jalan biasa tetap tajam; nilai template: `{ minSpeed: 1.5, fullSpeed: 3.4, minSpin: 7, fullSpin: 16 }`.
  - Abaikan teleport/reset/potongan kamera (kecepatan > `maxSpeed`) — itu bukan gerak.
  - Ghost tanpa bayangan (`castShadow`/`receiveShadow` false, `userData.noShadow`), `depthWrite` off, `renderOrder` 1.
  - Panggil `blur.update(dt)` setelah semua pose & posisi frame final, sebelum render. QA: `window.__blur()` (jumlah ghost aktif) harus 0 saat diam/jalan biasa dan > 0 saat aksi cepat.

### [2026-12-22] #046 — Gaya Karakter Bisa Dipilih: Paper (2.5D) atau 3D
- **Gejala:** User ingin karakter tidak harus 2.5D — bisa 3D penuh kalau user mau — karena skill agent animasi sedang dikembangkan untuk banyak gaya.
- **Akar Masalah:** Pose, IK, foot-lock, dan lapisan gerak terikat ke satu implementasi karakter (paper puppet); membuat versi 3D terpisah berisiko menulis ulang semua pose.
- **Aturan Permanen:** Pakai **satu kontrak rig** untuk semua gaya: nama sendi sama (`hips`, `torso`, `head`, `hat`, `towel`, `armN/foreN/handN`, `armF/foreF/handF`, `thighN/shinN/footN`, `thighF/shinF/footF`, `bundle`, `pinch`; rotasi pada sumbu z lokal), marker sama (`footN.sole`, `footN.toe`, `footF.sole`, `footF.toe`, `handN.tip`), dan alias tampak depan (`armR=armN`, `armL=armF`, ...) yang **non-enumerable** agar loop (`PoseBlender`, `__joints`) tidak menggandakan sendi. Dengan begitu pose/IK/motion/blur dipakai ulang tanpa perubahan.
  - Entry point: `createDarmo({ style: 'paper' | '3d' })`; template mendukung tombol 📄 Kertas / 🧊 3D, `?style=3d`, dan `window.__style(s)`.
  - Di 3D, tampilan depan = badan diputar ke kamera (yaw `-π/2 + 0.55`) + pose lengan tampak depan dikonversi ke bidang frontal (`rotation.x`). Tanpa konversi ini lambaian menutupi wajah.
  - Di 3D, berbalik = putaran badan ber-ease (`inOutBack`), bukan flip kertas.
  - Karakter baru: buat versi paper **dan** versi 3D dari kontrak rig yang sama. Jika gaya tidak jelas, tanyakan user.

### [2026-12-22] #047 — Motion Blur Harus Sebanding Kecepatan (Seperti Rana Kamera)
- **Gejala:** Blur versi pertama nyala/mati dengan ambang kecepatan: gerak pelan sama sekali tidak blur, lewat ambang langsung muncul beberapa "hantu" yang jelas terpisah — tidak terasa nyata.
- **Akar Masalah:** Panjang jejak dan jumlah salinan tidak dihitung dari kecepatan, tetapi dari ambang `minSpeed`/`fullSpeed` dan jumlah sampel tetap.
- **Aturan Permanen:** Pakai model rana: setiap bagian menyimpan riwayat transform singkat; jejak = pose sepanjang interval `[now - shutter, now]` (shutter ≈ 1/42 s, rana 180°). Panjang jejak = kecepatan × shutter (translasi + rotasi × radius), jumlah salinan = panjang / spacing (maks `samples`), opasitas merata dan memudar di ujung, jejak pendek lebih samar. Tidak ada ambang on/off. QA: `__blurStats()` per langkah (contoh terukur: jalan ≤ 11 cm, tanam ≤ 8 cm, lambai/lompat ≈ 33 cm).

### [2026-12-22] #048 — Tekstur & Shading Terasa Kurang (Warna Rata, Bayangan Abu-abu)
- **Gejala:** Permukaan berwarna polos, bayangan hanya versi gelap dari warna dasar, bentuk 3D kurang terbaca.
- **Akar Masalah:** `MeshToonMaterial` polos tanpa map; gradient map hanya mengubah kecerahan (bukan hue); tekstur prosedural pertama terlalu halus sehingga hilang oleh mipmap pada jarak kamera normal.
- **Aturan Permanen:** (1) Semua material toon lewat `toon()`/`stylizeToon()`: bayangan dikalikan `uShadeTint` (ungu), sisi terang `uLitTint` (hangat), tepi terminator bergoyang (kesan dilukis), sheen fresnel pada sisi terang, pantulan tanah dari bawah — warnanya diatur light kit per preset. (2) Setiap permukaan besar wajib punya map dari `texture_lib.js` (`grass`, `soil`, `mud`, `wood`, `thatch`, `bark`, `leaf`, `fabric`, `plaid`, `paper`); ukuran tile 1–3 m dan kontras dinaikkan (`DEFAULT_CONTRAST`) agar tetap terbaca dari jauh, rata-rata kecerahan tetap ~0,85 supaya warna material yang menentukan hue. (3) Boneka kertas: gradasi volume (cahaya kunci + bayangan inti ungu) dan serat kertas di-overlay `source-atop` agar siluet tetap persis. (4) Verifikasi dengan screenshot jarak normal DAN close-up.

### [2026-12-22] #049 — Jalan Terasa Aneh → Pakai Motion Capture Mixamo (Retarget)
- **Gejala:** Siklus jalan prosedural (sinus) terasa robotik: tidak ada heel-strike, dorongan jari kaki, atau putaran pinggul yang alami.
- **Akar Masalah:** Gerak jalan manusia terlalu kompleks untuk beberapa fungsi sinus.
- **Aturan Permanen:** Gerak lokomotif (jalan/lari/idle) diambil dari klip Mixamo, lalu di-retarget ke rig Apixora dengan `src/three/mixamo_retarget.js`:
  - Tungkai di-retarget berdasarkan **arah tulang** (aman untuk proporsi dan bind pose berbeda, misalnya T-pose Mixamo vs lengan menggantung).
  - Pinggul, badan, dan kepala di-retarget dengan **delta rotasi** dari bind pose.
  - Mode `planar` untuk boneka kertas.
  - Mixamo menghadap +z, rig menghadap +x. Sisi N (dekat kamera) = sisi KANAN karakter.
  - Klip harus *in place*. Perpindahan dihasilkan oleh foot-lock (tidak ada kaki tergelincir), dan kaki tumpu = sol terendah (`stanceFoot`).
  - Klip disimpan ringkas sebagai JSON (`src/assets/motions/`), tanpa mesh, 30 fps.
  - Untuk membawa benda, redam ayunan lengan itu (slerp ke rest) dan tekuk siku. Jangan kunci pose kaku.
  - Klip Mixamo lain (tanam, lambai, lompat) perlu diunduh user dari mixamo.com (butuh login), lihat README.
- **Catatan PoseBlender:** blend sekarang memakai quaternion penuh. Blend `rotation.z` akan merusak pose 3D dan Mixamo.

### [2026-12-22] #050 — Motion Blur Terlalu Besar (Preferensi User)
- **Gejala:** User menilai blur rana 1/42 s terlalu besar.
- **Aturan Permanen:** Default untuk proyek kartun:
  - `shutter` 0.012 (≈1/84 s, rana ~90°), `opacity` 0.32, `samples` 6.
  - Naikkan hanya bila user meminta. Blur harus "terasa", bukan "terlihat sebagai jejak".

### [2026-12-22] #051 — Tanah Terlalu Datar
- **Gejala:** Tepian, pematang, dan terasering berupa kotak datar sempurna, sehingga dunia terasa seperti maket.
- **Akar Masalah:** Daratan dibangun dari `BoxGeometry` dan plane datar, tanpa variasi tinggi.
- **Aturan Permanen:**
  - Daratan dibangun dari **satu fungsi tinggi ber-seed** (`src/three/terrain.js`: `fbm`, `valueNoise`, `heightfieldGeometry`, `paramGridGeometry`). Fungsi yang sama dipakai mesh DAN `groundAt()`, jadi kaki karakter selalu menapak.
  - Amplitudo kecil (6–14 cm) di area aksi, bukit bergelombang (sampai ±3 m) di kejauhan.
  - Pematang berpenampang trapesium:
    - puncak sedikit cembung
    - tinggi bergelombang ±2–3 cm
    - garis dan lebar sedikit goyang
    - lereng menembus di bawah tepi air (tidak ada celah)
  - Rumput dan tanah memakai vertex bersama (tidak ada retak atau z-fighting).
  - Air sawah tetap rata sempurna. Lumpur boleh bergelombang tapi selalu di bawah air.
  - Tinggi tanah dikunci di titik yang dipakai sebagai konstanta oleh skrip (titik lompat, titik mendarat).
  - Properti diletakkan di titik terendah di bawah alasnya.
  - Contact shadow di-drape mengikuti permukaan.

### [2026-12-22] #052 — Shading Terlalu Kartun → Mode Render "Realistis"
- **Gejala:** User ingin shading yang lebih realistis daripada cel shading dengan garis tinta.
- **Aturan Permanen:**
  - Render style bisa dipilih lewat `src/three/render_style.js`: `'toon'` atau `'realistic'`.
  - Mode realistis menukar `MeshToonMaterial` → `MeshStandardMaterial` di tempat (bisa ditukar balik). Warna, map, vertex color, transparansi, dan patch shader (angin, sanitizer NaN, bounce) dipertahankan.
  - Mode realistis menyembunyikan hull tinta dan rim kertas.
  - Light kit `setRealism(0..1)` mengatur:
    - cahaya lingkungan PMREM dari shader langit (di-bake ulang saat preset berubah)
    - GTAO (ambient occlusion)
    - hemisphere turun dan matahari naik
    - bayangan netral gelap, bukan ungu
    - air dengan fresnel Schlick, tanpa pita kartun
  - **Tone mapping: pakai `NeutralToneMapping` (exposure ~0.82), JANGAN ACES.** ACES membuat hijau sawah pucat seperti pastel. Lingkungan terlalu terang (`environmentIntensity` > 0.5) juga membuat gambar datar.
  - Boneka kertas otomatis diganti ke karakter 3D di mode realistis.
  - Objek baru (ganti karakter, ghost motion blur) wajib `look.refresh()`.

### [2026-12-22] #053 — Tekstur Foto Poly Haven untuk Mode Realistis
- **Permintaan:** "Pakai tekstur dari Poly Haven biar lebih nyata".
- **Aturan Permanen:**
  - Tekstur foto CC0 disimpan di `src/assets/textures/polyhaven/`, beserta LICENSE.md dan pemetaan jenis tekstur → aset.
  - Setiap set berisi albedo dan normal OpenGL (`nor_gl`) 512 px, plus roughness 256 px. Totalnya sekitar 1 MB, dan disematkan ke HTML lewat loader esbuild `.jpg: dataurl`.
  - `src/three/photo_textures.js` → `photoMaps(kind, repeat)`. Kuncinya sama dengan jenis di `texture_lib`, jadi `render_style` menukar tekstur lukis ke tekstur fotonya secara otomatis saat mode realistis. Repeat-nya ikut tekstur asli.
  - Untuk memilih foto lain per material, isi `material.userData.photo = '<kind>'`. Isi `'none'` untuk mempertahankan tekstur lukis (contoh: motif kotak sarung).
  - **Warna albedo foto JANGAN dikalikan penuh dengan warna toon.** Foto hijau/cokelat jadi gelap dan butek. Pakai tint sebagian per jenis (`KIND_TINT`: rumput 0.62, tanah 0.35). Foto putih/abu (katun) boleh tint penuh.
  - Daun pohon tetap memakai tekstur prosedural. Foto daun hutan terlihat seperti lumpur di bola daun.
  - Unduh hanya dari `api.polyhaven.com` / `dl.polyhaven.org`. Kedua host ini harus diizinkan di environment.
- **Bug ikutan:** cek tabrakan padi memakai kotak seluruh badan. Akibatnya, pinggiran caping yang melayang jauh di atas ujung padi dianggap menabrak. Sekarang yang dicek hanya pinggul dan kaki.

### [2026-12-22] #054 — Model Karakter Detail untuk Mode Realistis (`darmo_real`)
- **Gejala:** User ingin model karakter lebih detail dan realistis. Model 3D toon hanya kapsul, bola, dan kerucut dengan kepala besar.
- **Akar Masalah:** shading PBR menonjolkan bentuk. Primitif polos dan proporsi kartun langsung terlihat "mainan".
- **Aturan Permanen:**
  - Mode realistis memakai `createDarmo({ style: 'real' })` (`src/assets/characters/darmo_real.js`). Mode kartun tetap memakai `darmo_3d` (toon) atau boneka kertas. Jangan menimpa model toon.
  - Kontrak rig WAJIB sama: nama dan posisi joint, marker sole/toe/tip, alias, `state`, dan `redraw()`. Dengan begitu pose, IK, foot-lock, retarget Mixamo, spring, dan blur tetap jalan tanpa perubahan.
  - Detail dibuat prosedural:
    - **Kepala:** sphere yang di-*sculpt* dengan fungsi `headShape(dir)`: lekuk mata, tulang alis, tulang pipi, rahang, dan dagu. Pakai fungsi yang sama untuk menempatkan mata, hidung, bibir, dan telinga (`headPoint`) supaya semuanya menempel di wajah.
    - **Badan dan anggota tubuh:** lathe dengan profil anatomi (dada, betis, otot lengan bawah) plus lipatan kain (`folds`).
    - **Warna kulit:** vertex color untuk pipi kemerahan, bayangan janggut tipis, garis dahi, dan lumpur di telapak kaki.
    - **Wajah:** kelopak mata berupa tutup setengah bola yang berputar untuk berkedip. Jangan men-scale bola mata.
  - **Proporsi realistis:** kepala sekitar 23 cm (sekitar 1/7,5 tinggi badan), leher pendek, bahu miring ke leher.
  - **Ujung lathe yang terbuka (lengan baju) wajib ditutup kubah**, karena potongan rata terlihat seperti kotak.
  - **Warna kulit kartun (#d9965c) terlihat seperti plastik oranye di bawah PBR.** Pakai sawo matang yang lebih netral (#c4855a).
  - `smoothSeams()` meratakan normal di jahitan UV lathe dan sphere supaya tidak ada garis.
- **QA:** `window.__frozen = true` menghentikan loop real-time, supaya `__cam` + screenshot menangkap frame yang sama. Tanpa ini karakter terus berjalan keluar bingkai di swiftshader yang lambat.

### [2026-12-22] #055 — Padi Lebih Natural
- **Gejala:** "Padi nya juga kurang enak di lihat". Setiap rumpun hanya ~7 helai plane datar yang seragam di grid sempurna. Hasilnya seperti strip/sisir rumput hijau, kaku, satu warna, tanpa struktur rumpun.
- **Akar Masalah:** `riceClumpGeometry` memakai `PlaneGeometry` 1 kolom (penampang datar), panjang dan lengkung hampir sama, warna hanya gradasi pangkal→ujung. Satu geometri yang sama di-instance ribuan kali dengan tint yang hampir sama.
- **Aturan Permanen:**
  - **Rumpun = anakan (tiller):** pangkal sempit (helai mulai ≤ 1,2 cm dari pusat), lalu mengipas keluar. 13–16 daun per rumpun, panjang bervariasi. Daun dalam (muda) tegak. Daun luar condong dan merunduk di sepertiga atas: sudut `theta = theta0 + bend·s^1.8`, ujung tetap di atas air.
  - **Helai daun:** 3 vertex per baris (tepi, tulang daun, tepi). Kedua tepi diangkat sepanjang normal daun, jadi penampangnya berbentuk V dan menangkap cahaya. Helai sempit di pelepah, paling lebar di ~30–50 %, lalu meruncing. Twist ringan sepanjang helai.
  - **Ujung daun = SATU vertex** dengan dua segitiga yang tidak degenerate. Lebar baris tidak pernah nol (+1,2 mm). Normal nol diganti (0,1,0). Sanitizer NaN di `windify` tetap wajib (#043).
  - **Warna per vertex:**
    - hue berbeda per daun (hijau kebiruan ↔ hijau kekuningan)
    - fake AO: pangkal/dalam rumpun gelap (×0,42)
    - pelepah pucat di dekat air
    - ujung lebih terang
    - ±15 % daun dengan ujung kering kuning-cokelat
    - tulang daun sedikit lebih terang dari tepinya
  - **Penanaman:** tetap berbaris (tandur/legowo). Posisi grid tidak diubah karena dipakai QA tabrakan; RNG kedua dipakai untuk variasi. Pecah kesan mekanis dengan:
    - 3 varian geometri (seed/droop/spread berbeda) sebagai InstancedMesh terpisah
    - yaw acak
    - condong ±4,5°
    - skala tinggi dan lebar acak
    - tint per rumpun
  - **Anggaran:** petak dekat 7 segmen per daun, petak jauh (z < −5) 4 segmen (sedikit lebih tinggi/rapat). Total padi + bibit + rumput ≈ 440 rb segitiga. Batas < 600 rb.
  - Pangkal tetap di y=0 agar `windify` (lentur ∝ y²) bekerja. Mode realistis: `userData.roughness = 0.62` (daun berlilin).
  - Opsi baru `riceClumpGeometry`: `segments`, `droop` (0 = rumput tegak, 1 = padi merunduk), `spread`, `dry`. Rumput tepian/bibit/ikatan bibit memakai droop rendah.

### [2026-12-22] #056 — Optimasi Engine 3D (Draw Call, Segitiga, Kualitas Adaptif)
- **Gejala:** mode Realistis butuh sekitar 1.700 draw call dan 2,8 juta segitiga per frame. Karakter detail terdiri dari 147 potongan mesh. Setiap potongan digambar ulang di pass utama, pass bayangan, dan pass normal AO, lalu dikloning lagi oleh motion blur.
- **Ukur dulu sebelum mengoptimasi:** `renderer.info` dengan `autoReset = false`, lalu `info.reset()` → `kit.render()` → baca `render.calls` dan `render.triangles`. Lalu rinci per objek tingkat atas scene: jumlah mesh terlihat, yang memberi bayangan, dan jumlah segitiga. Dari situ terlihat sumber bebannya.
- **Aturan Permanen:**
  - Rig karakter WAJIB memanggil `mergeRigMeshes(rig)` (`src/three/optimize.js`) di akhir konstruktor. Potongan yang diam relatif terhadap joint-nya digabung jadi satu mesh per (joint, material). Joint tetap ada, jadi pose dan IK aman. `rig.meshes` diganti supaya blur ikut hemat.
  - Bagian yang dianimasikan di `redraw()` (kelopak mata, bibir bawah, mulut, alis) WAJIB diberi `userData.dynamic = true` supaya tidak ikut digabung.
  - Hull tinta ikut digabung terpisah dan tetap ber-flag `isHull`.
  - Properti statis (pohon, gubuk, awan, bangau) → `return mergeStaticGroup(g)`.
  - Material ber-angin (`windify` → `userData.wind`), InstancedMesh, dan Points tidak boleh digabung, karena goyangan angin membaca `position.y` lokal.
  - Objek yang dirujuk langsung oleh kode (misal `lantern.mesh` untuk `getWorldPosition`) WAJIB `userData.dynamic = true`. Kalau tidak, referensinya terlepas dari scene.
  - **Bayangan:** shadow map 2048 (3072 = 2,25× fill tanpa beda terlihat). Petak padi jauh `castShadow = false`.
  - **Detail tanah:** grid sekitar 0,18 m di dekat kamera, lebih kasar di luar.
  - **Detail padi:** daun dekat 6 segmen, daun jauh 4 segmen.
  - **Light kit:** lerp dan dorongan uniform penuh hanya jalan selama transisi preset atau realism (`busy` sekitar 5 detik). Saat diam, hanya update arah kamera dan posisi lentera.
  - **HUD:** `innerHTML` hanya ditulis saat teksnya berubah, supaya tidak ada DOM churn tiap frame.
  - **Kualitas adaptif:** `createPerfGovernor({ levels, targetFps: 50, apply })`. Kalau FPS < 44 selama jendela 1,5 detik, kualitas turun satu level (resolusi `dpr`, AO, ukuran shadow map). Kalau FPS > 58 selama 3 jendela berturut-turut, kualitas naik lagi. Ada cool-down supaya tidak berkedip. `?quality=low` memaksa level rendah, `window.__quality(n)` dipakai untuk QA, dan HUD menampilkan `Q<n>`.
- **Hasil (mode Realistis):**
  - draw call 1.701 → 1.041
  - segitiga 2,78 juta → 2,50 juta
  - mesh karakter 147 → 58
  - mesh karakter toon 109 → 79
  - Visual tidak berubah, dan tetap tidak ada tabrakan.

### [2026-12-21] #057 — Narasi ElevenLabs Terlalu Lambat (Jeda Kepanjangan)
- **Gejala:** Narasi ElevenLabs 179 detik terasa pelan; 40% durasi (71 detik) hanya jeda diam (median jeda 0,9 detik).
- **Akar Masalah:** Model v3 memberi jeda panjang di setiap titik, koma, dan "..."; audio dipakai mentah tanpa pemadatan.
- **Aturan Permanen:**
  - Jalankan `python3 scripts/tighten_narration.py projects/<slug> <audio.mp3> --scene-gap 0.45 --inner-gap 0.22 --tempo 1.05` sebelum preview. Skrip ini memotong jeda (antar-scene 0,45 detik, dalam kalimat 0,22 detik) dengan crossfade anti-klik, menambah tempo 5%, dan menerapkan loudnorm -16 LUFS.
  - Batas scene dipilih dengan DP **jeda panjang + kecepatan bicara konsisten per scene**. Jangan hanya memakai posisi proporsional panjang teks, karena itu salah menukar scene 22 dan 23.
  - Timestamp kata dipetakan **per frasa ke potongan suara** (jumlah frasa bertanda baca = jumlah potongan suara), sehingga subtitle tidak pernah muncul saat hening.
  - Di HP, ElevenLabs hanya membaca paragraf pertama jika teks berisi baris kosong. Berikan teks **satu baris** dengan pemisah ` ... ` antarparagraf.

### [2026-12-21] #058 — Subtitle Keluar Frame Saat Kata Panjang
- **Gejala:** Grup 4 kata panjang ("MENENGGELAMKAN PADI TERUS-MENERUS") terpotong di kiri dan kanan layar.
- **Aturan Permanen:** `drawTikTokCaption` wajib auto-fit (font mengecil sampai grup ≤ 88% lebar frame). Gunakan `wordsPerGroup: 3` untuk narasi edukasi, dan grup caption tidak boleh mencampur kata dari scene berbeda (gunakan kata per scene).

### [2026-12-21] #059 — Mode "Tanpa Render": Video Langsung sebagai HTML
- **Aturan Permanen:**
  - Bila user tidak ingin render MP4, buat `projects/<slug>/app.js` + `index.html`, lalu bundel dengan `node scripts/build_html_short.mjs projects/<slug>` menjadi **1 file HTML offline** (`dist/<slug>.html`) berisi engine WebGL, narasi base64, dan timings.
  - Player wajib punya: tombol Putar, scrubber, loncat scene, Muat Audio (1–2 MP3, auto-sync jeda), Musik & SFX prosedural, Layar Penuh, dan **Rekam & Unduh** (MediaRecorder, mp4/webm).
  - Di layar kecil (HP), canvas WebGL diturunkan ke 540×960 (UI tetap 720×1280) agar lancar.

### [2026-12-21] #060 — Adegan "Malam" Masih Terlihat Siang
- **Gejala:** Preset malam awal (`exposure 1.2`, `sunGlow` terang) membuat langit tampak biru siang.
- **Aturan Permanen:** Preset malam untuk lingkungan terbuka luas: `exposure ≤ 1.0`, `skyHorizon ≤ 0.2`, `sunGlow` (bulan) ≤ 0.7, dan cahaya hangat hanya dari lentera (`lanternLit`).

### [2026-12-21] #061 — Karakter 2D Terpotong (Kanvas Sprite Terlalu Sempit)
- **Gejala:** Tangan/tubuh Pak Darmo terpotong lurus saat pose menyemprot, menunjuk, menanam, memanen, menabur, dan heran.
- **Akar Masalah:** Semua rig digambar di kanvas tetap 512×768 (quad ±0,76 unit). Hasil ukur menunjukkan 7 pose lebih lebar dari itu (menyemprot −0,91…+1,09 unit). Rig juga memakai `translate(256, 768)` hard-coded.
- **Aturan Permanen:**
  - Ukuran kanvas sprite diatur per karakter (`SPRITE_SIZES` di `renderer.js`, `spriteCanvas` di registry). Quad dan `uTexelStep` mengikuti ukuran kanvas dengan skala dunia tetap (2,28/768 unit per px), sehingga tinggi karakter tidak berubah.
  - Rig wajib menggambar relatif ke `ctx.canvas.width/height`, bukan ke angka 512/768.
  - Setiap menambah pose, jalankan `node scripts/measure_rig_extents.mjs`. Skrip memberi WARNING bila ada pose yang menyentuh tepi kanvas.
  - Karakter tetap digambar dengan **JavaScript (Canvas 2D)**, bukan PNG, agar bisa berkedip, bicara, dan berganti warna tanpa file gambar.

### [2026-12-21] #062 — Kamera Terlalu Dekat Memotong Karakter di Tepi Frame
- **Gejala:** Scene 2, 4, 10, 11, 16, 17, dan 21 memotong lengan atau badan di tepi kiri/kanan frame 9:16.
- **Akar Masalah:** Posisi kamera dipilih dengan perkiraan. Frame portrait sangat sempit (35mm ≈ ±0,19 × jarak), dan dolly-in mendorong karakter keluar frame di akhir gerakan.
- **Aturan Permanen:** Sebelum screenshot, jalankan `node scripts/qa_framing.mjs projects/<slug>` sampai muncul `framing OK`. Skrip memproyeksikan ukuran asli tiap pose (`rig_extents.json`) melalui kamera di progres 0/0,5/1 untuk setiap scene dan shot. Medium close-up yang sengaja memotong kaki diberi tanda `"framing": "closeup"`. Two-shot di portrait: jarak antartokoh ≤ 2,7 m dan lensa ≤ 28mm.

### [2026-12-21] #063 — Spasi Subtitle Hilang ("BIBITNYASAMA")
- **Akar Masalah:** Spasi font tebal sempit, lalu habis termakan outline tebal dan pembesaran 1,12× pada kata aktif.
- **Aturan Permanen:** Jarak antarkata = max(spasi, 0,2em) + ½ lineWidth + 0,12em. Lebar kata aktif dihitung ×1,12 saat layout, bukan hanya saat menggambar.

### [2026-12-21] #064 — Scene Panjang Terasa Statis → Sub-Shot
- **Aturan Permanen:** Scene di atas ±7 detik wajib punya `shots: [{at, camera, hero?, aperture?}]` (cut di tengah scene dengan dip lembut). Kamera dan tokoh memakai progres lokal shot; props tetap memakai progres scene. Subjek kecil (jaring laba-laba, capung, wereng, bibit) **wajib** mendapat insert ECU (lensa 45mm+, jarak < 1,5 m, `hero: null`). Kalau tidak, subjeknya tidak terlihat sama sekali.

### [2026-12-21] #065 — Hewan Penarik Alat Harus Ada Pengendalinya
- **Gejala:** Kerbau membajak sendirian, bentuknya bulat seperti gumpalan, dan petani hanya berdiri.
- **Aturan Permanen:** Kerbau dibangun dari bagian anatomi (badan, punuk, leher menunduk, tanduk sabit, kaki dengan kuku, kuk, balok bajak, pegangan). Petani berjalan (`walk`) di belakang pegangan (x = buffaloX − 2,05). Gunakan `propsEase: "linear"` dan kamera `ease: "linear"` agar kerbau, petani, dan kamera tracking bergerak bersamaan tanpa slip.

### [2026-12-21] #066 — Air Sawah Datar Seperti Plastik & Ikatan Padi Seperti Jamur
- **Aturan Permanen:** Material air (mat.x < 0,1, mat.y > 0,45, normal ke atas) diberi riak normal + pantulan langit Fresnel di shader. Ikatan padi dibuat dari quad jerami + malai merunduk + tali, bukan bola/silinder. Pakai ulang aset & props lewat `knowledge/ASSET_LIBRARY.md`; jangan membuat dari nol.

### [2026-12-22] #067 — Film three.js: pratinjau HTML dan MP4 dari halaman yang sama
- **Gejala:** halaman three.js berjalan real-time (dt dari jam dinding, kamera bisa diputar, acak), jadi tidak bisa digeser ke detik tertentu dan tidak bisa direkam frame demi frame; setiap revisi berarti render ulang MP4.
- **Akar Masalah:** state simulasi bergantung pada waktu nyata, `Math.random`, dan input pengguna; tidak ada cara kembali ke t=0.
- **Aturan Permanen:** pakai `createFilm({ duration, fps, reset, step, render })` (`src/three/film.js`). Semua gerak lewat `simStep(dt)` dengan sub-step tetap yang pas dengan frame video; `resetFilm()` mengembalikan aktor, pegas, PoseBlender, riwayat motion blur (`blur.reset()`), bibit, kamera, log suara dan teks. Acak hanya `seededRandom`. Seek mundur = reset + simulasi ulang tanpa render (≈0,1 s untuk 28 s film). Suara dicatat dengan waktunya lalu dirender `OfflineAudioContext` untuk MP4; teks `say()` jadi `.srt`. `scripts/render_three.mjs` membuka halaman yang sama dengan `?capture=1&format=…`, memecah frame ke beberapa browser (masing-masing seek ke frame awalnya), lalu ffmpeg + loudnorm −14 LUFS. Uji: seek ke detik yang sama dari depan dan setelah mundur harus identik piksel. Posisi teks per orientasi (`#stage[data-orient]`): 9:16 bawah 20,5% (di atas zona UI TikTok/Reels), 16:9 bawah 6%.

### [2026-12-22] #068 — Teks menutupi tokoh di video vertikal
- **Gejala:** di 9:16 dan 1:1 kotak teks menutupi kaki/kepala Pak Darmo (QA: 30–48% kotak teks di atas tokoh); posisi teks tetap per format tidak cukup karena kamera dan pose berubah.
- **Akar Masalah:** (1) kamera follow membingkai tokoh hampir setinggi layar, jadi tidak ada ruang bebas di atas maupun bawah; (2) kotak teks dengan `left:50%` dibatasi setengah lebar stage, jadi patah 3 baris dan menjulang; (3) ukuran tokoh diukur dari satu Box3 dunia (termasuk bagian tersembunyi), terlalu kasar.
- **Aturan Permanen:** (a) kamera film memanggil `frameForCaptions(dt)` di dalam `simStep`: tokoh dijaga di `SUBJECT_ZONE` per orientasi (9:16 y 0,10–0,665; 16:9 0,05–0,79; 1:1 0,05–0,71) dengan `camera.setViewOffset` (lens shift) dan dolly mundur bila terlalu tinggi; (b) `planCaptions()` mensimulasikan film sekali dan untuk setiap kalimat memilih slot (`CAPTION_SLOTS`, semua di luar zona UI aplikasi) yang paling sedikit menutupi tokoh, diukur per mesh yang terlihat (`screenRect`); dijalankan ulang saat format berganti; (c) `width: max-content; max-width: 86%` untuk kotak teks; (d) QA: `window.__captionQA` (cover per kalimat) dan `__liveCover()` harus ≈0 di semua format; `render_three.mjs` memberi WARNING bila > 3%.

### [2026-12-22] #069 — Tokoh Kota Kaku & Tidak Bisa Berpose
- **Gejala:** `hero_streetwear` mengabaikan `acting` dan `facing`. Shot dari belakang tetap menampilkan wajah.
- **Akar Masalah:** Tiap tokoh digambar dengan kode sendiri; hanya Kakek yang punya sendi dan pose.
- **Aturan Permanen:** Tokoh baru = satu entri di `people.js` yang digambar oleh `person_rig.js`.

### [2026-12-22] #070 — AI Bingung Saat Diminta Tema Baru
- **Gejala:** Tema seperti "pedesaan futuristik" tidak punya panduan; AI harus menebak aset apa yang dibutuhkan.
- **Aturan Permanen:** Ikuti `knowledge/WORLD_DESIGN_SKILL.md`: tiga ciri khas, aturan 60/30/10, lalu brief ke user sebelum membuat.

### [2026-12-22] #071 — Aset Lama Tidak Bisa Dipakai Ulang
- **Akar Masalah:** Rumah, tong, dan lampu menyatu di dalam satu file environment, dan pendaftaran aset tersebar di beberapa file.
- **Aturan Permanen:** Benda berulang jadi properti di `src/assets/props/`. Satu dunia (set, warga, cahaya, shot) = satu file di `src/assets/worlds/`.

### [2026-12-22] #072 — Proyek TTS Gagal Validasi & Snapshot Salah Adegan
- **Gejala:** `demo-city` gagal validasi karena tidak punya `start`. `snapshot --shots explain` menampilkan `night_showcase`.
- **Akar Masalah:** Validator dan `--shots` hanya mengenal `start` di storyboard, padahal waktu TTS ada di `output/timings.json`.
- **Aturan Permanen:** Tidak ada `start` di semua adegan = jalur TTS. Jangan mencampur kedua jalur dalam satu storyboard.

### [2026-12-22] #073 — Nama Karangan Lolos Validasi
- **Gejala:** Pose, mood, dan `sceneProps` yang tidak ada tetap dianggap "OK", lalu diam-diam diabaikan saat render.
- **Aturan Permanen:** Ambil nama dari `npm run -s catalog`. Validator wajib menolak nama yang tidak dikenal.

### [2026-12-22] #074 — Dua Tokoh Tidak Bisa Tampil Bersama
- **Akar Masalah:** `cast` hanya memilih satu tokoh per adegan.
- **Aturan Permanen:** Tokoh tambahan dalam frame yang sama ditulis di `extras` (maksimal 3).

### [2026-12-22] #075 — Daftar Aset Macet & Tokoh Buram Setelah Tokoh Baru Ditambahkan
- **Gejala:** `catalog` dan `build-studio` berhenti dengan error, dan semua tokoh tampak lebih buram saat close-up.
- **Akar Masalah:** Tokoh three.js dan `farmer_darmo` tidak punya `CHARACTER_POSES`. `fitCanvas` mengecilkan kanvas tokoh dari 1024x1536 menjadi 512x768.
- **Aturan Permanen:** Jalankan `npm test` setelah mengubah `registry.json` atau renderer. Kanvas tokoh biasa selalu memakai `CHAR_RES`.

### [2026-12-22] #076 — Mesin Utama 2.5D
- **Gejala:** User lebih suka tampilan 2.5D; three.js detail tetapi terlihat kurang bagus. Panduan lama justru mengarahkan proyek baru ke three.js.
- **Aturan Permanen:** Semua video baru memakai 2.5D tanpa bertanya. Keunggulan three.js (tekstur, bayangan celah, format, penempatan teks) dibawa ke 2.5D. three.js hanya bila diminta.

### [2026-12-22] #077 — Tekstur Prosedural Halus
- **Akar Masalah:** Pola yang lebih kecil dari satu piksel berkedip saat kamera bergerak, dan pori atau pola yang kuat mengalahkan bentuk benda.
- **Aturan Permanen:** Setiap lapis noise di `surfaces.js` memudar menurut ukuran piksel (`fw`). Koordinat tekstur ikut benda, bukan dunia, supaya tidak bergeser saat benda bergerak.

### [2026-12-22] #078 — Bayangan Celah Mengotori Tokoh
- **Akar Masalah:** Tokoh 2D ikut tercatat di kedalaman, sehingga efek dari kedalaman menggelapkan tepinya.
- **Aturan Permanen:** Tokoh menulis alpha 0 dan benda terang dilewati. Efek layar baru wajib memeriksa hal yang sama.

### [2026-12-22] #079 — Subtitle Menutupi Warga
- **Gejala:** Teks menjauhi tokoh utama, tetapi menutupi kaki warga dan wajah petani yang lewat.
- **Aturan Permanen:** `renderer.measure()` mengukur semua orang yang cukup besar di layar. Satu posisi per adegan supaya teks tidak melompat; wajah dihitung jauh lebih mahal daripada kaki.

### [2026-12-22] #080 — Lens shift merusak rasio kamera; film narasi penuh
- **Gejala:** di film Rahasia Sawah 9:16, Pak Darmo terlalu besar dan kepalanya tertutup judul; `camera.aspect` terbaca 1.
- **Akar Masalah:** `camera.setViewOffset(1, 1, 0, shift, 1, 1)` juga menyetel `aspect = fullWidth/fullHeight` = 1, jadi framing dihitung untuk layar persegi.
- **Aturan Permanen:** panggil `setViewOffset(stageW, stageH, 0, shift * stageH, stageW, stageH)`. Zona subjek atas ≥ 0,27 (9:16) / 0,29 (16:9) bila ada judul/chip. Film panjang: satu adegan per span `timings.json`, `createFilm({segments})` supaya seek hanya mensimulasi dari awal adegan (~0,3 s/lompatan).

### [2026-12-22] #081 — Pohon Hanya Batang dan Bulatan
- **Gejala:** Permintaan singkat "buatkan pohon" menghasilkan batang lurus dengan bola hijau. User meminta pohon sungguhan.
- **Akar Masalah:** Perpustakaan sendiri berisi pohon bola, dan panduan tidak punya batas mutu minimum.
- **Aturan Permanen:** Ikuti **Standar detail** di `MODELING_SKILL.md`, patokannya pohon `rimbun`. Bola gelap hanya boleh jadi inti tajuk, dan daun harus rapat serta tersusun seperti genteng supaya intinya tidak terlihat.

### [2026-12-22] #082 — Penanaman terpotong, legowo dan pupuk hanya teks
- **Gejala (keluhan user):** Pak Darmo saat menanam tidak terlihat utuh; penjelasan jajar legowo sulit dicerna; bagian pupuk hanya berupa teks tanpa visual.
- **Akar Masalah:** kamera hanya menjaga batas atas-bawah (zona teks), tidak lebar; konsep diajarkan lewat chip teks saja.
- **Aturan Permanen:** (a) `frameForCaptions` juga mengukur lebar (tokoh ≤70% lebar) dan menggeser kamera follow ke samping (`camFrame.pan`); (b) adegan boleh punya `shots` yang berganti tepat di kata narasi (`wtx` = kata persis, bukan awalan, karena 's' cocok dengan 'sedikit'); (c) konsep diajarkan dengan visual: strip warna + label 3D (`pins`) untuk baris dan lorong dari atas, close-up rumpun "2–3 bibit", sinar matahari lewat lorong, karung pupuk yang melompat saat disebut, lemparan pupuk berwarna sesuai jenis, padi tumbuh per tahap, bagan 🌱→🌿→🌾.

### [2026-12-22] #083 — Bunyi dan benturan harus bertemu
- **Gejala:** pintu baja tampak tertutup setengah detik sebelum dentumannya, dan teks menutupi ember ekskavator.
- **Akar Masalah:** `pintu` 1>0 juga memuat putaran roda dan batang kunci, jadi daunnya menutup di tengah rentang, bukan di akhir.
- **Aturan Permanen:** ambil `snapshot --at` tiap 0,1-0,2 detik di sekitar benturan, lalu setel `sfx` (dentuman `pintu` jatuh 0,85 detik setelah awal efek).

### [2026-12-22] #084 — User tidak menemukan audio di pratinjau
- **Gejala:** file HTML berisi suara, tetapi user tidak mendengarnya.
- **Dugaan sebab:** penampil file memblokir `<audio>` bawaan (`media-src`); diuji dengan memblokirnya, bukan di HP user.
- **Aturan Permanen:** `createSound` mencoba `<audio>`, lalu Web Audio, lalu menulis pesan yang jelas. Jangan kembali ke `new Audio` polos.

### [2026-12-22] #085 — Kubah padat di belakang helm robot
- **Gejala:** cahaya lampu kepala Bori tampak seperti piringan cokelat padat di belakang kepalanya.
- **Akar Masalah:** shader billboard melakukan `discard` untuk alpha < 0,08, jadi gradasi lebar terpotong menjadi tepi keras.
- **Aturan Permanen:** glow di rig 2D tetap kecil dan di dalam siluet. Cahaya yang keluar badan memakai `life.halo` atau lampu dunia.

### [2026-12-22] #086 — Tokoh di ketinggian bebas dan akhir gerak kamera
- **Gejala:** tokoh selalu berdiri di `groundY`; gambar kaki di penutup baru terlihat di detik terakhir.
- **Aturan Permanen:** dunia lubang, air, atau ruang angkasa memakai `freeHeight: true`. Kamera `from/to` menerima `start` dan `end` (0..1) supaya gambar akhir sempat terbaca.

### [2026-12-22] #087 — Transisi antarlapisan terasa tiba-tiba
- **Gejala:** user merasa perpindahan lapisan tanah meloncat dan meminta transisi sederhana yang cocok.
- **Akar Masalah:** semua adegan dipotong langsung, dan angka kedalaman ikut meloncat.
- **Aturan Permanen:** `src/engine/travel.js`: `turun`/`naik` menggeser dua adegan dengan sambungan lembut, tokoh lama mengebor keluar dan tokoh baru jatuh masuk; `kamera` meluncurkan kamera dan posisi tokoh. Angka `kedalaman` dimulai dari nilai adegan sebelumnya. Cek 3-5 momen di tiap transisi dengan `snapshot --at`, termasuk teks yang dilewati wajah.

### [2026-12-22] #088 — Backsound terlalu kencang
- **Gejala:** beberapa bagian musik dan efek menutupi narator.
- **Akar Masalah:** volume musik diatur dari rata-rata seluruh film, jadi suasana "puncak" dan "aksi" naik sampai 2,6 dB di atas narator; semburan air juga.
- **Aturan Permanen:** pembatas `level()` menurunkan apa pun di atas batas, lebih rendah saat ada narasi. Matikan hanya bila perlu dengan `"sound": { "rata": false }`.

### [2026-12-22] #095 — Narasi terasa tiba-tiba
- Gejala: draf pertama Bori ke palung laut: hook tidak nyambung, Bori kabur lalu langsung "3.800 meter", badan penyok tanpa sebab.
- Perbaikan: hook = tokoh + misi + bahaya; kata penghubung di setiap perpindahan; sebab (badan berongga udara) diceritakan sebelum akibat (penyok), lalu dipakai lagi untuk solusinya.

### [2026-12-22] #096 — Robot bor di laut
- Gejala: user bertanya kenapa Bori masih berbentuk bor padahal sedang menyelam; narasi juga menyebut "kaki Bori".
- Perbaikan: `bentuk: 'selam'` di `bori.js` (fungsi `legs`), pita gelombang mengganti garis proyek, bingkai jendela kapal di layar wajah; ikon tetes air di `depth_meter.js` untuk dunia laut.

### [2026-12-22] #097 — Posisi tokoh tidak berubah
- Gejala: di shot Titanic, x 8 dan x 9.3 menghasilkan gambar yang sama; lompatan dari kapal jatuh di tempat yang salah.
- Sebab: `safeZone` xMax 3 menjepit `heroPosition`. Perbaikan: safeZone `palung_laut` dilebarkan.

### [2026-12-22] #098 — Kantong plastik terlihat sebelum "ternyata bukan"
- Gejala: kantong putih berlabel merah sudah jelas saat narator bertanya "Apakah itu makhluk baru?"; berkas lampu melayang di atas kepala; elips abu-abu muncul sebelum lampu menyala (`glow: 0` digambar sebagai benda padat).
- Perbaikan: sceneProps `samar` di `palung_laut`, berkas diturunkan ke lampu helm, halo hanya digambar bila k > 0.01.

### [2026-12-24] #107 — Laser tidak keluar dari mulut
- Gejala: di adegan "Laser!" sinar tampak keluar dari dada, dan pecahan cahaya muncul di belakang punggung.
- Sebab: titik awal di ujung rahang bawah, kepala tidak mendongak ke sasaran, halo pangkal terlalu besar, dan tabung `pilin` melar 22% panjang sinar ke belakang karena dimampatkan ke y 0..1.
- Perbaikan: titik `tenggorok`, `tunduk` dicari otomatis sampai `arahMulut` searah sasaran, `PILIN_L`, dan badan sinar dari rangkaian halo.

### [2026-12-24] #108 — Subtitle tanpa kotak latar
- Permintaan pengguna: teks saja. Kotak di `tiktok_captions.js` dihapus; ukuran 0.058 → 0.066, garis tepi 0.22 → 0.26, ditambah bayangan halus.

### [2026-12-24] #109 — Pemasangan sirip kurang bagus
- Gejala: derek menurunkan lempengan segitiga kasar, lalu tiba-tiba berganti menjadi sirip asli.
- Perbaikan: pose `rakit` 0>1 di `gorgara_kit.js`: 18 sirip asli dicetak dari cahaya di belakang punggung, memadat, lalu terkunci berurutan dengan kilat. Muatan derek "sirip" dihapus.

## #112 Kesinambungan tempat (sekecil-semut)
- **Keluhan:** tokoh mengecil di lantai, lalu tiba-tiba jatuh dari meja.
- **Sebab:** naskah menyebut tempat baru tanpa menunjukkan perpindahannya; nasi, air, dan kain juga kembali ke meja setelah ia jatuh.
- **Perbaikan:** shot `dk_panjat` dan `dk_panjat_atas` di sela kalimat sebelumnya (tanpa rekaman ulang), dan `sceneProps.dilantai: 1` memindahkan nasi, air, dan kain ke lantai.

## #113 Jatuh dan mendarat (sekecil-semut)
- **Keluhan:** jatuhnya aneh dan saat menyentuh tanah seperti melayang.
- **Sebab:** tokoh berputar di tempat tanpa patokan; saat mendarat ia gambar datar yang rebah, dilihat dari setinggi lantai.
- **Perbaikan:** `sceneProps.lesat / bayang / kepul`, `characterProps.pipih`, pose `mendarat`, `jongkok`, `duduk_pusing`, dan nilai bertahap `{ "kunci": [[bagian, nilai, ease], ...] }`. Pose dengan `walk` di atas 0,5 mengambil alih tangan, jadi pakai di bawah itu bila tangan harus meronta.

## #114 Pindah tempat tiba-tiba (sekecil-semut)
- **Keluhan:** dari kolong lemari yang gelap langsung ke lantai terang.
- **Perbaikan:** adegan `kabur` dari dalam ke luar, muka lemari terlihat di luar (`lemari`), dan enam potongan lain dibuat berbagi patokan. Cahaya bisa berubah di dalam satu adegan: `"lighting": "a>b"`. Lompatan: `"arc": n` pada ramp.

### [2026-12-25] #115 — T-Rex di kota tidak berjalan dan berputar dengan benar
- Gejala: badan serong tapi bergerak lurus (`kx_atas`), meluncur saat menggigit donat, berputar 100 derajat dalam 0,3 detik dengan kaki terseret (`kx_kibas`), meluncur 1,7 m saat rebah.
- Perbaikan: `jalurTrex` di `trex_kit.js`; prop `jalan`, `keX`, `keZ`, `keHadap` di `kota_trex`; ekor menyusul putaran (`ekorAyun`); `geserKaki` saat rebah.

### [2026-12-25] #116 — Pratinjau berat, tersendat di setiap pergantian adegan
- Sebab: selalu 1080x1920 dengan MSAA 4x, digambar 60-120 kali per detik; dunia baru dibangun tepat di pergantian adegan (sekitar 1 detik).
- Perbaikan: `setSize` di `renderer.js`, lima tingkat kualitas dengan pilihan otomatis, dan tahap "Menyiapkan". Jalur MP4 tidak berubah.

### [2026-12-25] #117 dan #118 — Pintu, mengunyah, kabel listrik
- Gejala: T-Rex masih tergeser di pintu; makan tanpa mengunyah; kabel menembus kepala saat disetrum.
- Sebab: `rt_pintu_kepala` memindahkan `trexZ` tanpa langkah, `rt_runtuh` mengulang dari .1; rahang hanya buka-diam; kabel garis lurus.
- Perbaikan: prop `jalan` + `keZ` di `rumah_trex` (lewat `jalurTrex`), pose `kunyah` di dua kit, `tekan()` untuk kabel; tes tapak kini juga membaca gambar dunia `rumah_trex`.

### [2026-12-27] #119 — Rekaman hewan asli
- Gejala: petok, ciap, dan auman buatan (`beak`, `make_roar`) terdengar tidak cocok.
- Perbaikan: rekaman asli dipotong dan dibersihkan, lalu diperlambat untuk hewan besar (singa 0,60 + oktaf bawah + grizzly = `auman_trex`). Bass di bawah 250 Hz jangan mendominasi, supaya terdengar di speaker HP.
- Ganti suara saja tidak perlu render ulang: `make_soundtrack.py`, lalu gabungkan `voice.mp3` ke MP4 dengan `-c:v copy`.
