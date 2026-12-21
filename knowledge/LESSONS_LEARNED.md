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
  - Gunakan `SHADOW_SIZE = 1024`, 12-tap bokeh, dan render kanvas `540×960` yang di-upscale bersih dengan `scale=1080:1920:flags=lanczos` di FFmpeg untuk kecepatan ~10x lebih cepat dengan hasil tetap tajam.
