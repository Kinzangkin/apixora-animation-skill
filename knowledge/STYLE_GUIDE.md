# Apixora 2.5D Visual Style Guide

Standar visual resmi yang harus selalu diikuti oleh semua AI Agent saat membuat atau memodifikasi scene, karakter, maupun environment.

## 1. Core Aesthetic: 2.5D (3D Living Environment + 2D Illustrated Characters)
- **Format:** bawaan vertikal **9:16 (`1080×1920`)** untuk TikTok, Reels, dan Shorts; juga 16:9, 1:1, dan 4:5 lewat `format`. fps dari storyboard (bawaan 24).
- **Environment 3D:** Menggunakan geometri halus (lathe, bevel box, rock, gable roof; lihat `MODELING_SKILL.md`) agar pohon, lampu jalan, roda/atap mobil, dan properti tidak terlihat kaku/kotak-kotak.
- **Karakter & NPC 2D:** Ilustrasi vektor 2D halus (*clean dark-navy outlines*, *cel-shading*, *catchlight* di mata) yang ditempatkan di dalam dunia 3D.

## 2. Lighting, Shading & Color Contrast
- **Warm Light vs. Cool Shadows:** Selalu ciptakan kontras suhu warna (cahaya utama hangat / neon terang vs. bayangan dingin biru-ungu) agar visual kaya dan tidak pucat.
- **Color Grading Default:**
  - `saturation`: `1.12`
  - `contrast`: `1.06`
  - Buffer scene **HDR `RGBA16F` + MSAA 4x**. Jangan kembali ke `RGBA8`: lampu akan terpotong jadi putih rata.
  - Tone mapping: ACES Filmic + Gamma 2.2
- **Character Pop / Separation:**
  - Warna karakter 2D dikonversi dari sRGB ke linear (`pow(rgb, 2.15)`) agar tetap cerah & jenuh setelah tone mapping.
  - Tambahkan **Directional Luminous Rim-Light** di tepi siluet sesuai arah matahari + redam sedikit kecerahan background jauh (`bgDepthDim`) agar karakter 2D selalu menonjol dan tidak menyatu dengan latar.

- **Pencahayaan lokal:** lampu punya jangkauan pendek (`1 / (1 + 0.55 d²)`) dan ikut menerangi karakter. Lampu bukan matahari kedua.
- **Malam harus malam.** Batas luma rata-rata tiap preset ada di `scripts/snapshot.mjs` dan diperiksa otomatis.

- **Bloom & grain:** `bloom` default `0.16`; turunkan ke `0.05` untuk close-up lampu. Karakter digambar 2x (1024×1536) agar close-up tajam.

## 3. Shadows & Grounding
- **Shadow Map:** `2048×2048` dengan **8-tap Poisson PCF** agar bayangan lembut dan bersih.
- **Sun-Facing 2D Shadow Casters:** Saat shadow pass, quad karakter 2D & NPC wajib menghadap arah horizontal matahari (`sunYaw`), bukan arah kamera, agar bayangan tidak pernah tipis/gepeng.
- **Zero-Gap Grounding:** Sol sepatu semua karakter 2D & NPC wajib menempel tepat di tepi paling bawah canvas (`0px` transparent bottom gap) dan quad ditanam `4mm` (`groundY - 0.004`) dengan **Contact AO** tepat di bawah sepatu.

## 4. Camera, Depth of Field & Living World
- **Depth of Field (Bokeh):** `aperture` maksimal `0.35`; kalau tidak diisi, dipilih otomatis dari lensa (wide `0.05`, standar `0.16`, tele `0.32`). Fokus otomatis ke karakter, atau ke titik yang dilihat kamera bila karakter tidak tampil.
- **Living Environment:** Latar kota/publik tidak boleh statis—selalu ada mobil bergerak 2 arah (dengan lampu depan/belakang menyala), NPC 2D berjalan di trotoar, pohon bergoyang, dan partikel udara.
- **Subtitle:** posisi dipilih otomatis per adegan (`src/engine/caption_place.js`) di tempat yang paling sedikit menutupi tokoh. Di 9:16: 77%, 81%, atau 12% tinggi layar, sehingga bebas dari tombol dan deskripsi aplikasi. Lebar maksimal 84%, dipecah di akhir kalimat.
- **Tekstur halus:** permukaan memberi rasa bahan, siluet tetap yang bercerita. Bayangan celah tidak pernah jatuh di tokoh 2D.
