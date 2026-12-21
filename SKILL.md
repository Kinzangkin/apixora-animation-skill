---
name: apixora-animation-studio
description: Create 9:16 2.5D animated short videos (3D living environments + 2D illustrated characters + automatic voice actor TTS + TikTok captions) from a script prompt using a reusable code asset library and self-improving GitHub knowledge log.
---

# Apixora 2.5D Animation Studio Skill

Gunakan skill ini saat user memberikan **naskah/ide video short** (TikTok, Instagram Reels, YouTube Shorts), meminta **revisi visual/pencahayaan/bug**, atau meminta **menambah aset animasi reusable baru** di repo `apixora-animation-skill`.

## Aturan Wajib Sebelum Mulai (WAJIB BACA)
1. Baca **`knowledge/STYLE_GUIDE.md`** untuk standar visual (2.5D, kontras, rim-pop, DoF, safe zone).
2. Baca **`knowledge/CAMERA_SKILL.md`** untuk aturan sinematografi kamera 3D (EWS/Wide/MS/CU/ECU, Dolly/Truck/Orbit/Crane, lensa mm, Ease In/Out, Camera Shake, Rule of Thirds, 180-Degree Rule) dan gunakan helper di `src/engine/camera.js`.
3. Baca **`knowledge/LESSONS_LEARNED.md`** agar tidak mengulang bug lama (seperti karakter melayang, NPC kotak-kotak, bayangan tipis, atau tembus dinding).
4. Baca **`src/assets/registry.json`** untuk melihat daftar environment, karakter 2D, NPC pack, preset lighting, dan preset kamera yang **sudah tersedia**. **JANGAN coding ulang dari nol** kalau asetnya sudah ada!

---

## Workflow 1: User Mengirim Naskah / Prompt Video Baru
1. **Pecah Naskah jadi Multi-Scene Cinematic Storyboard:**
   - Buat folder baru `projects/<slug>/storyboard.json`.
   - **WAJIB variasi scene & aksi nyata:** jangan hanya menatap karakter 2D terus-menerus. Masukkan *establishing shot* (desa/kota/lautan tanpa karakter), *action shot* (aksi sesuai kata kerja naskah), *cutaway B-roll*, dan *character close-up* dengan kaki diam menapak + gerak kepala/tangan manusiawi.
   - Jaga DoF tetap halus (`aperture: 0.0–0.35`) agar background tetap tajam dan tidak membosankan.
2. **Buat HTML Director Preview Interaktif Dulu (WAJIB SEBELUM RENDER MP4 PANJANG):**
   - Buatkan file HTML preview 9:16 resolusi tajam yang bisa langsung ditonton user (lengkap dengan *play/pause*, *timeline scrubber*, tombol loncat scene, subtitle sinkron, dan tombol **Download/Record Video** langsung dari browser) agar user bisa review & revisi cepat.
3. **Jika Naskah Butuh Aset Baru yang Belum Ada di `registry.json`:**
   - Buat **1 file komponen modular reusable** di folder yang tepat (`src/assets/environments/`, `src/assets/characters/`, atau `src/assets/props/`) sesuai `STYLE_GUIDE.md` & `LESSONS_LEARNED.md`, lalu daftarkan ke `src/assets/registry.json`.
4. **Setelah Preview Disetujui -> Render Final Full HD MP4 (1080×1920):**
   ```bash
   ./scripts/build_short.sh projects/<slug>
   ```

---

## Workflow 2: User Meminta Revisi Visual atau Perbaikan Bug (Self-Improving Loop)
Setiap kali user memberi komplain/revisi (misal: *"karakter tembus dinding"*, *"pencahayaan terlalu gelap"*, *"bayangan kurang pas"*, *"subtitle kepotong"*):
1. Identifikasi akar masalah dan perbaiki kodenya di `src/engine/` atau `src/assets/`.
2. Render ulang / preview untuk memastikan perbaikan berhasil.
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
