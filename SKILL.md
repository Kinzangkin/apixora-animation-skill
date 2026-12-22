---
name: apixora-animation-studio
description: Create 9:16 2.5D animated short videos (3D living environments + 2D illustrated characters + automatic voice actor TTS + TikTok captions) from a script prompt using a reusable code asset library and self-improving GitHub knowledge log.
---

# Apixora 2.5D Animation Studio Skill

Gunakan skill ini saat user memberikan **naskah/ide video short** (TikTok, Instagram Reels, YouTube Shorts), meminta **revisi visual/pencahayaan/bug**, atau meminta **menambah aset animasi reusable baru** di repo `apixora-animation-skill`.

## Aturan Wajib Sebelum Mulai (WAJIB BACA)
1. Baca **`knowledge/STYLE_GUIDE.md`** untuk standar visual (2.5D, kontras, rim-pop, DoF, safe zone).
2. Baca **`knowledge/CAMERA_SKILL.md`** untuk aturan sinematografi kamera 3D (EWS/Wide/MS/CU/ECU, Dolly/Truck/Orbit/Crane, lensa mm, Ease In/Out, Camera Shake, Rule of Thirds, 180-Degree Rule) dan gunakan helper di `src/engine/camera.js`.
3. Baca **`knowledge/LESSONS_LEARNED.md`** (termasuk aturan **Studio Look-Dev #021–#024**: True Bloom, Volumetric Beam, Ocean Water Shader, Multi-Angle Rig `front`/`side`/`back_ots`, Pose-to-Pose Keyframes, Fade Transitions, & SFX Ambience) agar tidak mengulang bug lama.
4. Gunakan **`src/engine/animation.js`** untuk Pose-to-Pose Keyframes & 12 Principles of Animation (Anticipation, Follow-Through, Ease In/Out), dan **`scripts/generate_sfx_mix.py`** untuk mixing SFX & Ambience otomatis ke narasi.
5. Baca **`src/assets/registry.json`** untuk melihat daftar environment, karakter 2D, NPC pack, preset lighting, dan preset kamera yang **sudah tersedia**. **JANGAN coding ulang dari nol** kalau asetnya sudah ada! Panduan pakai-ulang/perluas/buat baru ada di **`knowledge/ASSET_LIBRARY.md`**.

---

## Workflow 1: User Mengirim Naskah / Prompt Video Baru
1. **Pecah Naskah jadi Multi-Scene Cinematic Storyboard:**
   - Buat folder baru `projects/<slug>/storyboard.json`.
   - **WAJIB variasi scene, sudut karakter & aksi nyata:** jangan hanya menatap karakter 2D *front-facing* terus-menerus. Gunakan Multi-Angle 2D Rig (`front`, `side`, `back_ots`), *establishing shot* (desa/kota/lautan), *action shot* dengan Pose-to-Pose Anticipation, *cutaway B-roll*, dan *fade transitions* di pergantian babak emosional.
   - Jaga DoF tetap halus (`aperture: 0.0–0.22`) dan aktifkan True Bloom + Volumetric Light + Procedural SFX/Ambience agar atmosfer hidup.
2. **Buat HTML Director Preview Interaktif Dulu (WAJIB SEBELUM RENDER MP4 PANJANG):**
   - Buatkan file HTML preview 9:16 resolusi tajam yang bisa langsung ditonton user (lengkap dengan *play/pause*, *timeline scrubber*, tombol loncat scene, toggle **SFX & Ambience**, Bloom/DoF slider, upload MP3 narasi lokal, subtitle sinkron, dan tombol **Download/Record Video** langsung dari browser) agar user bisa review & revisi cepat.
3. **Jika Naskah Butuh Aset Baru yang Belum Ada di `registry.json`:**
   - Buat **1 file komponen modular reusable** di folder yang tepat (`src/assets/environments/`, `src/assets/characters/`, atau `src/assets/props/`) sesuai `STYLE_GUIDE.md` & `LESSONS_LEARNED.md`, lalu daftarkan ke `src/assets/registry.json`.
4. **Setelah Preview Disetujui -> Mix SFX & Render Final Full HD MP4 (1080×1920):**
   ```bash
   python3 scripts/generate_sfx_mix.py --narration projects/<slug>/narration.mp3 --out projects/<slug>/mixed_audio.mp3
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

---

## Workflow 3: Video Langsung sebagai HTML (Tanpa Render MP4)
1. Narasi eksternal (ElevenLabs): `python3 scripts/tighten_narration.py projects/<slug> narasi.mp3 --tempo 1.05` (memangkas jeda dan auto-sync 1 paragraf = 1 scene).
2. Tulis `projects/<slug>/storyboard.json` + `app.js` + `index.html` (lihat `projects/padi-subur/` sebagai template), lalu preview dengan `npm run preview` → `/projects/<slug>/index.html`.
3. Bundel ke 1 file offline: `node scripts/build_html_short.mjs projects/<slug>` → `projects/<slug>/dist/<slug>.html` (bisa diputar, direkam & diunduh langsung dari browser/HP).

## QA Wajib Sebelum Kirim (Workflow 3)
1. `node scripts/measure_rig_extents.mjs` bila pose karakter berubah (tidak boleh ada WARNING).
2. `node scripts/qa_framing.mjs projects/<slug>` → harus `framing OK`.
3. Screenshot setiap scene (dan setiap sub-shot), jadikan contact sheet, lalu periksa: karakter utuh, subtitle berspasi dan di dalam frame, subjek kecil terlihat, malam benar-benar gelap.
4. Scene > 7 detik memakai `shots` (sub-shot). Lihat LESSONS #029–#034.

---

## Workflow 4: Dunia Toon three.js + Paper Puppet (gaya kartun baru, disetujui 2026-12-22)
1. Pakai ulang modul `src/three/` (`toon_kit`, `paper_puppet`, `light_kit`) dan aset `darmo_paper` / `paddy_toon` (lihat `knowledge/ASSET_LIBRARY.md`). **Jangan membangun ulang renderer dari nol.**
2. **Pilih gaya karakter:** `paper` (boneka kertas 2.5D) atau `3d` (toon 3D penuh) lewat `createDarmo({ style })` (`src/assets/characters/darmo_3d.js`). **Jika user tidak menyebutkan gaya, tanyakan dulu** (paper/3D). Keduanya memakai kontrak rig yang sama, jadi pose/IK/gerak dipakai ulang (lihat `knowledge/ASSET_LIBRARY.md` → "Pilihan Gaya Karakter", LESSONS #046).
3. Salin template `projects/darmo-puppet-test/` ke `projects/<slug>/`, lalu atur adegan, pose, dan preset cahaya (`day`/`dusk`/`night`). Template sudah punya toggle gaya (📄 Kertas / 🧊 3D, `?style=3d`, `window.__style(s)`).
4. Karakter baru = bagian tubuh 2D (`rect`, pivot, `draw`) + daftar `parts` untuk `createPaperPuppet`; tebal, sendi, rim, dan bayangan otomatis. **Buat juga versi 3D** dengan kontrak rig yang sama (nama sendi, marker, alias front non-enumerable) seperti `darmo_3d.js`.
5. **Lapisan gerak WAJIB (`src/three/motion.js`) — tidak ada gerak linear:** `PoseBlender` saat ganti aksi, `keys()` dengan easing per segmen (antisipasi `inBack`, overshoot `outBack`, slow-in/out), `Spring` untuk bagian sekunder (handuk, kepala, topi, bibit), `SquashStretch` saat lompat/mendarat, `travelSpeed` untuk ramp jalan (LESSONS #044).
6. **Motion blur WAJIB untuk gerak cepat (`src/three/motion_blur.js`):** model rana kamera. Panjang streak = kecepatan × `shutter` (default halus `{ shutter: 0.012, samples: 6, spacing: 0.008, opacity: 0.32 }`), tanpa ambang on/off. Blur per bagian, bukan blur layar penuh. Panggil `blur.update(dt)` setelah pose final sebelum render (LESSONS #045, #047, #050).
7. Properti baru: daftarkan footprint, beri `contactShadow`, dan pastikan `enableShadows(scene)` mencakupnya.
7a. **Pilih gaya render:** `toon` (cel + tinta) atau `realistic` lewat `createRenderStyle({ renderer, scene, kit }).set(mode)` (`src/three/render_style.js`). Mode realistis memakai PBR `MeshStandardMaterial`, `NeutralToneMapping` (jangan ACES), cahaya langit PMREM, GTAO, tekstur foto Poly Haven (`photo_textures.js`), dan karakter detail `createDarmo({ style: 'real' })`. **Jika user tidak menyebutkan gaya, tanyakan dulu.** Panggil `look.refresh()` setelah menambah objek (LESSONS #052–#054).
7b. **Padi:** `riceClumpGeometry` membuat rumpun anakan: pangkal rapat, daun melengkung dan terlipat di tengah, warna bervariasi, 3 varian per petak. Pangkal daun di y=0 supaya angin tetap bekerja (LESSONS #055).
7c. **Performa WAJIB:** `mergeRigMeshes(rig)` di akhir setiap konstruktor rig (bagian animasi diberi `userData.dynamic`), `mergeStaticGroup(g)` untuk properti diam, dan `createPerfGovernor` di loop render. Ukur `renderer.info` sebelum dan sesudah optimasi (LESSONS #056).
8. Bundel: `node scripts/build_html_short.mjs projects/<slug>` → `projects/<slug>/dist/<slug>.html`.

### QA Wajib (Workflow 4)
1. Hook `window.__advance(detik, step)` deterministik + screenshot Playwright (swiftshader) di beberapa langkah waktu.
2. HUD tabrakan (Box3 puppet vs obstacles & padi) harus nol; tangan/kaki IK diverifikasi numerik.
3. Console tanpa geometri NaN / error shader; setiap objek punya bayangan, bayangan berwarna ungu, glow tetap berwarna.
4. QA gerak: rekam `window.__joints()` tiap frame di seluruh demo — lompatan sudut besar per frame hanya boleh pada aksi cepat yang di-blur; `window.__blur()` (jumlah ghost aktif) harus 0 saat diam/jalan biasa dan > 0 saat aksi cepat. Uji kedua gaya (`?style=3d`).
5. Screenshot close-up: set `window.__frozen = true` dulu (loop real-time berhenti), lalu `__advance` → `__cam` → screenshot. Uji kedua gaya render (`window.__look('toon'|'realistic')`) dan catat `renderer.info.render.calls` dan `triangles`.
6. Lihat LESSONS #035–#056.

- **Lokomotif = Mixamo (LESSONS #049):** jalan/idle/lari memakai klip Mixamo yang di-retarget (`mixamo_retarget.js`) + foot-lock; gerak khusus (tanam, lambai, lompat) boleh keyframe `keys()` sampai user menyediakan FBX Mixamo-nya. Motion blur default halus: `shutter 0.012` (LESSONS #050).
