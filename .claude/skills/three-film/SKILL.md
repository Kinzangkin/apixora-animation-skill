---
name: three-film
description: Make or revise a three.js animated film (toon or realistic world, Pak Darmo paper/3D/detailed rigs) as a single-file HTML preview with a scrubbable timeline, then render the SAME page to MP4 for YouTube (16:9), Shorts/Reels/TikTok (9:16) or feed (1:1, 4:5). Use for any three.js video, preview, revision, or MP4/upload request in this repo.
---

# Film three.js: pratinjau HTML → revisi → MP4

**Prinsip:** satu halaman = pratinjau = sumber MP4. Revisi selalu dicek di pratinjau HTML. MP4 dirender **sekali**, hanya bila user minta.

## Mulai film baru
1. Salin template `projects/darmo-puppet-test/` ke `projects/<slug>/`. Isinya sudah lengkap: film clock, UI, kamera aman-teks, suara, teks.
2. Cerita = daftar `STEPS` di `app.js`: `{ id, enter(), run(dt) → selesai?, dur }`. Teks layar lewat `say('…')`, suara lewat `SFX.nama()`. Label bab ada di `STEP_LABEL`.
3. Gaya: `?style=paper|3d|real`, `?look=toon|realistic`, `?light=day|dusk|night`. Kalau user belum menyebut gaya, tanyakan dulu.
4. Pakai ulang `src/three/*` dan aset di `knowledge/ASSET_LIBRARY.md`. Jangan membangun ulang renderer atau rig.

## Aturan determinisme (wajib, LESSONS #067)
- Semua gerak hanya di `simStep(dt)`, dengan dt tetap dari film clock (`src/three/film.js`). Jangan pakai `performance.now()`, `Date.now()` atau `Math.random()` di simulasi; pakai `seededRandom(seed)`.
- State baru wajib dikembalikan ke t=0 di `resetFilm()`: aktor, pegas, PoseBlender, `blur.reset()`, properti, kamera, log suara dan teks.
- Suara: tambahkan voice di `SYNTH` (fungsi `(ctx, when, out)`), lalu panggil `sfx('nama')`. Suara yang sama diputar live dan dirender offline untuk MP4.

## Teks tidak boleh menutupi tokoh (LESSONS #068)
- Kamera film memanggil `frameForCaptions(dt)`, yang menjaga tokoh di `SUBJECT_ZONE` per orientasi (lens shift + mundur).
- `planCaptions()` memilih slot teks per kalimat (`src/three/caption_layout.js`). Slot selalu di luar zona UI TikTok/Reels/YouTube.
- Tokoh atau properti penting baru: masukkan ke `screenRect(...)` di kedua fungsi itu.

## Pratinjau (untuk revisi)
```bash
node scripts/build_html_short.mjs projects/<slug>   # → projects/<slug>/dist/<slug>.html (satu file, offline)
```
- Bar kontrol: ▶ putar, geser timeline, ⏮, ganti format (9:16 → 16:9 → 1:1 → 4:5), ▦ Safe (zona UI aplikasi). Spasi = putar/jeda, ←/→ = 1 frame (Shift = 1 detik).
- URL: `?t=12` buka di detik 12, `?format=16x9`, `?lab=1` untuk taman uji interaktif lama.
- Kirim pratinjau ke user lewat artifact atau file HTML. Jangan render MP4 hanya untuk mengecek revisi.

## QA sebelum bilang selesai
1. Tanpa error console. `window.__state.hits` kosong saat timeline digeser dari awal sampai akhir.
2. Determinisme: `__film.seek(12)` → screenshot; `seek(20)` → `seek(12)` → screenshot. Selisih harus 0.
3. `window.__captionQA`: nilai `cover` ≈ 0 untuk setiap kalimat di 9:16, 16:9 dan 1:1.
4. Screenshot beberapa detik di tiap format, lalu lihat sekali sebagai contact sheet.

## MP4 (hanya bila diminta)
```bash
npm run -s render-three -- projects/<slug> --draft --from 0 --to 4      # cek cepat (setengah resolusi)
npm run -s render-three -- projects/<slug> --format 9x16                # 1080x1920 Shorts/Reels/TikTok
npm run -s render-three -- projects/<slug> --format 16x9                # 1920x1080 YouTube
```
- Hasil: `projects/<slug>/output/<slug>_<format>.mp4` + `.srt` (untuk upload subtitle).
- Suara: efek halaman + `output/narasi.mp3` bila ada, dinormalisasi ke −14 LUFS.
- Opsi: `--fps 30`, `--workers N`, `--look`, `--style`, `--light`, `--no-build`.
- Kalau ada WARNING teks menutupi tokoh, perbaiki dulu sebelum mengirim MP4.

## Setelah revisi visual dari user
Tambah satu baris di `knowledge/LESSONS_LEARNED.md` (detail di `knowledge/arsip/LESSONS_DETAIL.md`), lalu commit dan push.
