# Apixora 2.5D Visual Style Guide

Standar visual resmi yang harus selalu diikuti oleh semua AI Agent saat membuat atau memodifikasi scene, karakter, maupun environment.

## 1. Core Aesthetic: 2.5D (3D Living Environment + 2D Illustrated Characters)
- **Format:** Vertikal **9:16 (`1080×1920`)**, 30fps, siap upload untuk TikTok, Instagram Reels, dan YouTube Shorts.
- **Environment 3D:** Menggunakan geometri halus (gabungan Box + Sphere + Cylinder) agar pohon, lampu jalan, roda/atap mobil, dan properti tidak terlihat kaku/kotak-kotak.
- **Karakter & NPC 2D:** Ilustrasi vektor 2D halus (*clean dark-navy outlines*, *cel-shading*, *catchlight* di mata) yang ditempatkan di dalam dunia 3D.

## 2. Lighting, Shading & Color Contrast
- **Warm Light vs. Cool Shadows:** Selalu ciptakan kontras suhu warna (cahaya utama hangat / neon terang vs. bayangan dingin biru-ungu) agar visual kaya dan tidak pucat.
- **Color Grading Default:**
  - `saturation`: `1.28`
  - `contrast`: `1.16`
  - Tone mapping: ACES Filmic + Gamma 2.2
- **Character Pop / Separation:**
  - Warna karakter 2D dikonversi dari sRGB ke linear (`pow(rgb, 2.15)`) agar tetap cerah & jenuh setelah tone mapping.
  - Tambahkan **Directional Luminous Rim-Light** di tepi siluet sesuai arah matahari + redam sedikit kecerahan background jauh (`bgDepthDim`) agar karakter 2D selalu menonjol dan tidak menyatu dengan latar.

## 3. Shadows & Grounding
- **Shadow Map:** `2048×2048` dengan **16-tap Poisson PCF** agar bayangan lembut dan bersih.
- **Sun-Facing 2D Shadow Casters:** Saat shadow pass, quad karakter 2D & NPC wajib menghadap arah horizontal matahari (`sunYaw`), bukan arah kamera, agar bayangan tidak pernah tipis/gepeng.
- **Zero-Gap Grounding:** Sol sepatu semua karakter 2D & NPC wajib menempel tepat di tepi paling bawah canvas (`0px` transparent bottom gap) dan quad ditanam `4mm` (`groundY - 0.004`) dengan **Contact AO** tepat di bawah sepatu.

## 4. Camera, Depth of Field & Living World
- **Depth of Field (Bokeh):** Default `aperture: 1.20`, `focusDist: 4.4` (fokus tajam di karakter utama, latar belakang mobil & lampu kota menjadi bokeh halus dengan *highlight boost*).
- **Living Environment:** Latar kota/publik tidak boleh statis—selalu ada mobil bergerak 2 arah (dengan lampu depan/belakang menyala), NPC 2D berjalan di trotoar, pohon bergoyang, dan partikel udara.
- **TikTok/Reels Safe Zone:** Subtitle dinamis ditempatkan di sekitar **77% tinggi layar** agar tidak tertutup tombol like/comment kanan maupun deskripsi bawah.
