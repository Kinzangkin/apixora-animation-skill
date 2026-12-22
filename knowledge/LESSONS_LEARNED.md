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

### [2026-12-21] #025 — Narasi ElevenLabs Terlalu Lambat (Jeda Kepanjangan)
- **Gejala:** Narasi ElevenLabs 179 detik terasa pelan; 40% durasi (71 detik) hanya jeda diam (median jeda 0,9 detik).
- **Akar Masalah:** Model v3 memberi jeda panjang di setiap titik, koma, dan "..."; audio dipakai mentah tanpa pemadatan.
- **Aturan Permanen:**
  - Jalankan `python3 scripts/tighten_narration.py projects/<slug> <audio.mp3> --scene-gap 0.45 --inner-gap 0.22 --tempo 1.05` sebelum preview. Skrip ini memotong jeda (antar-scene 0,45 detik, dalam kalimat 0,22 detik) dengan crossfade anti-klik, menambah tempo 5%, dan menerapkan loudnorm -16 LUFS.
  - Batas scene dipilih dengan DP **jeda panjang + kecepatan bicara konsisten per scene**. Jangan hanya memakai posisi proporsional panjang teks, karena itu salah menukar scene 22 dan 23.
  - Timestamp kata dipetakan **per frasa ke potongan suara** (jumlah frasa bertanda baca = jumlah potongan suara), sehingga subtitle tidak pernah muncul saat hening.
  - Di HP, ElevenLabs hanya membaca paragraf pertama jika teks berisi baris kosong. Berikan teks **satu baris** dengan pemisah ` ... ` antarparagraf.

### [2026-12-21] #026 — Subtitle Keluar Frame Saat Kata Panjang
- **Gejala:** Grup 4 kata panjang ("MENENGGELAMKAN PADI TERUS-MENERUS") terpotong di kiri dan kanan layar.
- **Aturan Permanen:** `drawTikTokCaption` wajib auto-fit (font mengecil sampai grup ≤ 88% lebar frame). Gunakan `wordsPerGroup: 3` untuk narasi edukasi, dan grup caption tidak boleh mencampur kata dari scene berbeda (gunakan kata per scene).

### [2026-12-21] #027 — Mode "Tanpa Render": Video Langsung sebagai HTML
- **Aturan Permanen:**
  - Bila user tidak ingin render MP4, buat `projects/<slug>/app.js` + `index.html`, lalu bundel dengan `node scripts/build_html_short.mjs projects/<slug>` menjadi **1 file HTML offline** (`dist/<slug>.html`) berisi engine WebGL, narasi base64, dan timings.
  - Player wajib punya: tombol Putar, scrubber, loncat scene, Muat Audio (1–2 MP3, auto-sync jeda), Musik & SFX prosedural, Layar Penuh, dan **Rekam & Unduh** (MediaRecorder, mp4/webm).
  - Di layar kecil (HP), canvas WebGL diturunkan ke 540×960 (UI tetap 720×1280) agar lancar.

### [2026-12-21] #028 — Adegan "Malam" Masih Terlihat Siang
- **Gejala:** Preset malam awal (`exposure 1.2`, `sunGlow` terang) membuat langit tampak biru siang.
- **Aturan Permanen:** Preset malam untuk lingkungan terbuka luas: `exposure ≤ 1.0`, `skyHorizon ≤ 0.2`, `sunGlow` (bulan) ≤ 0.7, dan cahaya hangat hanya dari lentera (`lanternLit`).

### [2026-12-21] #029 — Karakter 2D Terpotong (Kanvas Sprite Terlalu Sempit)
- **Gejala:** Tangan/tubuh Pak Darmo terpotong lurus saat pose menyemprot, menunjuk, menanam, memanen, menabur, dan heran.
- **Akar Masalah:** Semua rig digambar di kanvas tetap 512×768 (quad ±0,76 unit). Hasil ukur menunjukkan 7 pose lebih lebar dari itu (menyemprot −0,91…+1,09 unit). Rig juga memakai `translate(256, 768)` hard-coded.
- **Aturan Permanen:**
  - Ukuran kanvas sprite diatur per karakter (`SPRITE_SIZES` di `renderer.js`, `spriteCanvas` di registry). Quad dan `uTexelStep` mengikuti ukuran kanvas dengan skala dunia tetap (2,28/768 unit per px), sehingga tinggi karakter tidak berubah.
  - Rig wajib menggambar relatif ke `ctx.canvas.width/height`, bukan ke angka 512/768.
  - Setiap menambah pose, jalankan `node scripts/measure_rig_extents.mjs`. Skrip memberi WARNING bila ada pose yang menyentuh tepi kanvas.
  - Karakter tetap digambar dengan **JavaScript (Canvas 2D)**, bukan PNG, agar bisa berkedip, bicara, dan berganti warna tanpa file gambar.

### [2026-12-21] #030 — Kamera Terlalu Dekat Memotong Karakter di Tepi Frame
- **Gejala:** Scene 2, 4, 10, 11, 16, 17, dan 21 memotong lengan atau badan di tepi kiri/kanan frame 9:16.
- **Akar Masalah:** Posisi kamera dipilih dengan perkiraan. Frame portrait sangat sempit (35mm ≈ ±0,19 × jarak), dan dolly-in mendorong karakter keluar frame di akhir gerakan.
- **Aturan Permanen:** Sebelum screenshot, jalankan `node scripts/qa_framing.mjs projects/<slug>` sampai muncul `framing OK`. Skrip memproyeksikan ukuran asli tiap pose (`rig_extents.json`) melalui kamera di progres 0/0,5/1 untuk setiap scene dan shot. Medium close-up yang sengaja memotong kaki diberi tanda `"framing": "closeup"`. Two-shot di portrait: jarak antartokoh ≤ 2,7 m dan lensa ≤ 28mm.

### [2026-12-21] #031 — Spasi Subtitle Hilang ("BIBITNYASAMA")
- **Akar Masalah:** Spasi font tebal sempit, lalu habis termakan outline tebal dan pembesaran 1,12× pada kata aktif.
- **Aturan Permanen:** Jarak antarkata = max(spasi, 0,2em) + ½ lineWidth + 0,12em. Lebar kata aktif dihitung ×1,12 saat layout, bukan hanya saat menggambar.

### [2026-12-21] #032 — Scene Panjang Terasa Statis → Sub-Shot
- **Aturan Permanen:** Scene di atas ±7 detik wajib punya `shots: [{at, camera, hero?, aperture?}]` (cut di tengah scene dengan dip lembut). Kamera dan tokoh memakai progres lokal shot; props tetap memakai progres scene. Subjek kecil (jaring laba-laba, capung, wereng, bibit) **wajib** mendapat insert ECU (lensa 45mm+, jarak < 1,5 m, `hero: null`). Kalau tidak, subjeknya tidak terlihat sama sekali.

### [2026-12-21] #033 — Hewan Penarik Alat Harus Ada Pengendalinya
- **Gejala:** Kerbau membajak sendirian, bentuknya bulat seperti gumpalan, dan petani hanya berdiri.
- **Aturan Permanen:** Kerbau dibangun dari bagian anatomi (badan, punuk, leher menunduk, tanduk sabit, kaki dengan kuku, kuk, balok bajak, pegangan). Petani berjalan (`walk`) di belakang pegangan (x = buffaloX − 2,05). Gunakan `propsEase: "linear"` dan kamera `ease: "linear"` agar kerbau, petani, dan kamera tracking bergerak bersamaan tanpa slip.

### [2026-12-21] #034 — Air Sawah Datar Seperti Plastik & Ikatan Padi Seperti Jamur
- **Aturan Permanen:** Material air (mat.x < 0,1, mat.y > 0,45, normal ke atas) diberi riak normal + pantulan langit Fresnel di shader. Ikatan padi dibuat dari quad jerami + malai merunduk + tali, bukan bola/silinder. Pakai ulang aset & props lewat `knowledge/ASSET_LIBRARY.md`; jangan membuat dari nol.
