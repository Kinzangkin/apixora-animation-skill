---
name: apixora-animation-studio
description: Create 9:16 2.5D animated short videos (3D living environments + 2D illustrated characters + automatic voice actor TTS + TikTok captions) from a script prompt using a reusable code asset library and self-improving GitHub knowledge log.
---

# Apixora 2.5D Animation Studio Skill

Gunakan skill ini saat user memberikan **naskah/ide video short** (TikTok, Instagram Reels, YouTube Shorts), meminta **revisi visual/pencahayaan/bug**, atau meminta **menambah aset animasi reusable baru** di repo `apixora-animation-skill`.

## Aturan Wajib Sebelum Mulai (WAJIB BACA)
1. Baca **`knowledge/STYLE_GUIDE.md`** untuk standar visual (2.5D, kontras, rim-pop, DoF, safe zone).
2. Baca **`knowledge/CAMERA_SKILL.md`** untuk aturan sinematografi kamera 3D (EWS/Wide/MS/CU/ECU, Dolly/Truck/Orbit/Crane, lensa mm, Ease In/Out, Camera Shake, Rule of Thirds, 180-Degree Rule) dan gunakan helper di `src/engine/camera.js`.
3. Baca **`knowledge/MODELING_SKILL.md`** sebelum membuat/mengubah model 3D atau karakter (siluet, `addLathe`, `addBevelBox`, `addRock`, rig bersendi).
4. Baca **`knowledge/LESSONS_LEARNED.md`** agar tidak mengulang bug lama (seperti karakter melayang, NPC kotak-kotak, bayangan tipis, atau tembus dinding).
5. Baca **`src/assets/registry.json`** untuk melihat daftar environment, karakter 2D, NPC pack, preset lighting, dan preset kamera yang **sudah tersedia**. **JANGAN coding ulang dari nol** kalau asetnya sudah ada!

---

## Workflow 1: User Mengirim Naskah / Prompt Video Baru
1. **Pecah Naskah jadi Multi-Scene Cinematic Storyboard:**
   - Buat folder baru `projects/<slug>/storyboard.json`.
   - **WAJIB variasi scene & aksi nyata:** jangan hanya menatap karakter 2D terus-menerus. Masukkan *establishing shot* (desa/kota/lautan tanpa karakter), *action shot* (aksi sesuai kata kerja naskah), *cutaway B-roll*, dan *character close-up* dengan kaki diam menapak + gerak kepala/tangan manusiawi.
   - Jaga DoF tetap halus (`aperture: 0.0–0.35`, default otomatis dari lensa) agar background tetap tajam dan tidak membosankan.
2. **Buat HTML Director Preview Interaktif Dulu (WAJIB SEBELUM RENDER MP4 PANJANG):**
   - **DILARANG menulis engine/scene di dalam `preview.html`.** Preview dan MP4 wajib memakai `src/engine/` + `storyboard.json` yang sama, supaya yang disetujui user = yang dirender.
   - Periksa dulu hasilnya sendiri, lalu buat file preview:
   ```bash
   python3 scripts/srt_to_timings.py projects/<slug>      # atau scripts/generate_voice.py
   npm run snapshot -- projects/<slug>                    # WAJIB: buka output/contact_sheet.jpg dan LIHAT
   npm run build-preview -- projects/<slug> --standalone  # output/preview.html, satu file siap kirim ke user
   ```
3. **Jika Naskah Butuh Aset Baru yang Belum Ada di `registry.json`:**
   - Buat **1 file komponen modular reusable** di folder yang tepat (`src/assets/environments/`, `src/assets/characters/`, atau `src/assets/props/`) sesuai `STYLE_GUIDE.md` & `LESSONS_LEARNED.md`, daftarkan satu baris di `ENVIRONMENTS`/`CHARACTERS` (`src/engine/renderer.js`), lalu di `src/assets/registry.json`.
4. **Setelah Preview Disetujui -> Render Final Full HD MP4 (1080×1920):**
   ```bash
   ./scripts/build_short.sh projects/<slug>
   ```

---

## Format `storyboard.json`
```jsonc
{
  "fps": 24, "resolution": [720, 1280], "exportResolution": [1080, 1920],
  "character": "elder_keeper",
  "audioFile": "narasi.mp3", "srtFile": "subtitle.srt",   // atau "voice" + "text" per scene untuk TTS
  "dialogue": [[22.9, 26.2]],                             // detik saat TOKOH bicara; di luar itu mulut diam
  "scenes": [{
    "id": "badai", "name": "6. Badai", "start": 37.5, "end": 46.2,
    "environment": "lighthouse_coast", "lighting": "storm_night",
    "showCharacter": false,                               // establishing shot tanpa tokoh
    "camera": { "from": [-2.4, 2.6, 7.6], "to": [-0.4, 4.6, 4.6], "lookFrom": [0.2, 4.2, -3.2], "lookTo": [0.2, 6, -3.2], "lensMm": 34, "shake": 0.05 },
    "sceneProps": { "lampPower": { "from": 1, "to": 0, "start": 0.6, "end": 0.66 } },
    "strikeBeats": [48.1, 49.3]                           // detik untuk aksi berulang (percikan korek)
  }]
}
```
Angka apa pun di `sceneProps`, `characterProps`, dan `heroPosition` boleh ditulis `{ "from", "to", "start", "end", "ease" }` untuk berubah selama scene. `camera` juga bisa memakai `move` dari `camera.js` atau nama preset lama.

---

## Workflow 2: User Meminta Revisi Visual atau Perbaikan Bug (Self-Improving Loop)
Setiap kali user memberi komplain/revisi (misal: *"karakter tembus dinding"*, *"pencahayaan terlalu gelap"*, *"bayangan kurang pas"*, *"subtitle kepotong"*):
1. Identifikasi akar masalah dan perbaiki kodenya di `src/engine/` atau `src/assets/`.
2. Jalankan `npm run snapshot -- projects/<slug>` lalu **buka dan lihat** `output/contact_sheet.jpg`. Jangan menyatakan selesai hanya dari membaca kode.
3. **WAJIB CATAT KE `knowledge/LESSONS_LEARNED.md`:**
   Tambahkan entri baru dengan format:
   ```markdown
   ### [YYYY-MM-DD] #NNN — Judul Singkat Masalah
   - **Gejala:** ...
   - **Akar Masalah:** ...
   - **Aturan Permanen:** ...
   ```
4. Jika revisi mengubah standar gaya visual, perbarui juga `knowledge/STYLE_GUIDE.md`.
5. **Commit & Push ke GitHub** agar perbaikan aset dan catatan pelajaran langsung tersedia di semua perangkat & semua AI agent/model berikutnya:
   ```bash
   git add src/ knowledge/ projects/
   git commit -m "fix(visual): <ringkasan perbaikan> + update LESSONS_LEARNED"
   git push
   ```
