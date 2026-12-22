# Apixora Animation Studio (`apixora-animation-skill`) · skill v5

Studio animasi berbasis kode, **tanpa database**, dan **model-agnostic**, untuk **Shorts / Reels / TikTok (9:16)**, **YouTube (16:9)** dan feed (1:1, 4:5).
- **Mesin utama, 2.5D:** dunia 3D bertekstur + tokoh 2D ilustratif, dari naskah/storyboard ke MP4. Dipakai untuk semua video baru.
- **Film three.js:** dunia toon atau realistis dengan tokoh 3D. Tetap tersedia, dipakai bila diminta.

### Baru di v5 (2026-12-22)
- **Tekstur permukaan** (kayu, beton, batu, bata, tanah, rumput, logam, plester, aspal) dan **bayangan celah** di mesin 2.5D, tanpa file gambar. Bisa dimatikan dengan `"detail": "ringan"`.
- **Semua format dari satu storyboard:** `"format": "16:9"` atau `--format 16:9`.
- **Subtitle menjauhi tokoh** secara otomatis, dan snapshot memperingatkan bila wajah masih tertutup.

### Baru di v4 (2026-12-22)
- **Pratinjau = MP4 untuk three.js:** `dist/<slug>.html` bisa diputar dan digeser per frame, dengan ganti format dan safe zone. `npm run render-three` merender halaman yang sama ke MP4 (9:16 / 16:9 / 1:1 / 4:5), plus `.srt` dan suara efek yang dirender offline (−14 LUFS).
- **Teks tidak pernah menutupi tokoh:** kamera menjaga tokoh di zona bebas teks, dan slot teks dipilih otomatis per kalimat dengan QA `__captionQA`.
- **Mode realistis** (PBR, tekstur Poly Haven CC0), **Pak Darmo detail**, padi rumpun alami, dan optimasi mesh/draw call.
- **Paket upload & monetisasi** di `SKILL.md`, serta **`knowledge/PERFORMANCE_LOG.md`** untuk belajar dari angka penonton.

## Fitur Utama
- **Reusable Asset Code Library (`src/assets/`):** Komponen 3D environment, karakter 2D, NPC 2D ilustratif, preset pencahayaan, dan subtitle TikTok yang fleksibel & terus bertambah tanpa coding dari nol.
- **Dunia baru dari tema apa pun:** AI menerjemahkan tema menjadi brief dan daftar aset (`knowledge/WORLD_DESIGN_SKILL.md`), lalu menyusunnya dari perpustakaan properti dan tokoh yang bisa diatur. Satu dunia = satu file di `src/assets/worlds/`.
- **Sinematik WebGL2 2.5D Engine (`src/engine/`):** HDR + MSAA 4x, 8-tap Poisson soft shadows, cahaya lampu lokal, sinar & pendar aditif, *sun-facing 2D silhouette shadow casters*, *grounded dual-foot Contact AO*, *dynamic cylindrical 3D shading* pada karakter 2D, *GPU Depth of Field (Bokeh)*, dan *ACES + Vibrance/Contrast grading*.
- **Auto Voice Actor + Word-Synced Captions (`scripts/generate_voice.py`):** Menggunakan `edge-tts` gratis (suara Indonesia `id-ID-ArdiNeural` / `id-ID-GadisNeural` & Inggris) + otomatis menghitung durasi tiap scene dan timestamp per kata untuk *lip-sync* & subtitle TikTok.
- **Akting pose ke pose:** tokoh bereaksi per kata dengan gerakan yang punya ancang-ancang dan jeda (`src/engine/acting.js`).
- **Musik & efek suara orisinal:** dibuat dari kode, mengecil otomatis saat narator bicara (`scripts/make_soundtrack.py`).
- **Hemat token:** AI membaca panduan sesuai tugas, memakai katalog shot siap pakai, dan menulis storyboard ringkas.
- **Preview = Render:** Director Preview interaktif dan MP4 memakai engine serta storyboard yang sama (`src/engine/timeline.js`).
- **Cek visual otomatis:** `npm run snapshot -- projects/<slug>` membuat contact sheet semua adegan dan memeriksa pencahayaannya.
- **Self-Improving AI Memory (`knowledge/LESSONS_LEARNED.md`):** Setiap revisi visual/bug yang berhasil diperbaiki dicatat ke GitHub agar semua AI Agent (Claude Code, Antigravity, Codex, Cursor, dll.) makin pintar di video berikutnya.

## Pakai dari HP dengan ChatGPT, Gemini, atau AI lain (tanpa clone)
1. Unduh [`docs/PROMPT_AI.md`](docs/PROMPT_AI.md), lampirkan ke chat AI bersama naskah atau file `.srt`.
2. AI membalas satu blok JSON. Salin.
3. Buka Apixora Studio ([`docs/index.html`](docs/index.html), atau alamat GitHub Pages repo ini), tempel JSON, pilih file suara, lalu **Tonton video** dan **Rekam video**.

Mengaktifkan alamat studio: *Settings > Pages > Deploy from a branch > pilih branch, folder `/docs` > Save*. Musik dan efek suara otomatis hanya ada di jalur komputer/cloud; di HP, campurkan ke file suara lebih dulu.

## Cara Pakai di Perangkat / Cloud Agent Mana Saja
```bash
git clone https://github.com/Kinzangkin/apixora-animation-skill.git
cd apixora-animation-skill
bash setup.sh

# Lihat semua adegan dalam satu gambar
npm run snapshot -- projects/penjaga-lampu-terakhir

# Lihat properti dan tokoh yang tersedia
npm run assets -- properti
npm run assets -- tokoh

# Buat satu file preview interaktif (bisa dibuka di HP)
npm run build-preview -- projects/penjaga-lampu-terakhir --standalone

# Render video demo (otomatis generate suara voice actor + render MP4 1080x1920; YouTube: tambahkan --format 16:9)
./scripts/build_short.sh projects/demo-city
```

Lalu cukup beri prompt naskah ke AI Agent favoritmu (Claude Code / Antigravity / Cursor / Codex):
> *"Buatkan video short 25 detik di jalanan kota malam neon tentang tips produktivitas untuk programmer, pakai gaya hero jaket biru dan suara Ardi."*

> *"Buat dunia baru: pasar malam di bulan. Tunjukkan brief-nya dulu."*
