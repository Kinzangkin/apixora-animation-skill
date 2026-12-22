# ASSET LIBRARY — Pakai Ulang, Jangan Bikin dari Nol

Semua karakter dan environment adalah **modul JavaScript** di `src/assets/`, didaftarkan di
`src/assets/registry.json`, dan disimpan di GitHub. Video baru cukup dibuat dengan menulis
`projects/<slug>/storyboard.json` yang memanggil asset yang sudah ada.

## Aturan Urutan (WAJIB)
1. **Cek dulu** `src/assets/registry.json` (lihat `description`, `moods`, `sceneProps`, `reuseHint`).
2. **Pakai ulang** asset yang ada. Ganti tampilan lewat props, bukan file baru:
   - karakter → `characterProps` / `companion.props` (`variant`, `shirtColor`, `hatColor`, `sarungColor`, ...)
   - environment → `sceneProps` (growth, waterLevel, buffalo, lanternLit, ...)
   - suasana → `lighting` preset (`paddy_morning`, `harvest_gold`, `moonlit_paddy`, ...)
3. **Perluas** asset yang sudah ada bila kurang: tambah *mood/pose* baru ke rig yang sama, atau tambah *sceneProp* baru ke environment yang sama. Jangan menyalin file lalu mengubahnya.
4. **Buat asset baru** hanya bila topiknya benar-benar berbeda (mis. laut, kota, hutan). Asset baru wajib:
   - satu file di `src/assets/characters/` atau `src/assets/environments/`
   - didaftarkan di `registry.json` (id, file, description, moods/sceneProps, reuseHint)
   - karakter 2D: jalankan `node scripts/measure_rig_extents.mjs` (tambahkan rig ke daftar RIGS) agar ukuran tiap pose tercatat dan tidak ada yang menyentuh tepi kanvas
   - di-commit & push ke GitHub pada sesi yang sama

## Katalog Singkat

| Jenis | id | Cocok untuk |
|---|---|---|
| Karakter 2D | `farmer_darmo` | petani/warga desa (variant `darmo`, `neighbor`; 19 pose: front, side, back) |
| Karakter 2D | `hero_streetwear` | anak muda kota |
| Karakter 2D | `elder_keeper` | kakek/penjaga mercusuar |
| NPC | `npc_pack_urban`, `npc_villagers` | keramaian latar |
| Environment 3D | `rice_paddy` | pertanian, irigasi, hama, panen, desa |
| Environment 3D | `lighthouse_coast` | pantai, laut, badai, malam |
| Environment 3D | `city_street` | kota, jalan, neon |
| UI | `tiktok_captions`, `html_live_player` | subtitle karaoke, player HTML tanpa render |

## Karakter = JavaScript, Bukan PNG
Karakter digambar dengan Canvas 2D setiap frame (`drawFarmer(ctx, t, mood, props)`). Dengan begitu
karakter bisa berkedip, bicara, berjalan, dan berganti warna tanpa file gambar. Ukuran kanvas sprite
per karakter diatur di `SPRITE_SIZES` (`src/engine/renderer.js`). Rig harus menggambar relatif ke
`ctx.canvas.width/height`, bukan ke angka tetap.

## QA Sebelum Kirim
- `node scripts/qa_framing.mjs projects/<slug>`: karakter tidak boleh terpotong tepi frame (tanpa render).
- Screenshot setiap scene dijadikan contact sheet, lalu periksa dengan mata (lihat LESSONS #061–#066).

## Dunia Toon three.js + Karakter Paper Puppet (disetujui user 2026-12-22)
Gaya visual baru untuk proyek kartun: dunia **three.js toon** (cel shading, garis tinta, bayangan ungu,
bloom berwarna) dengan karakter **paper puppet**: bagian tubuh 2D digambar dengan JavaScript, lalu
diekstrusi tipis (±2,6 cm) sehingga tetap terlihat 2D tetapi punya bayangan, ketebalan, dan tabrakan nyata.
Engine WebGL 2.5D lama (`src/engine/`) **tetap dipakai** untuk proyek yang sudah ada (mis. `padi-subur`).

| Jenis | id / file | Isi |
|---|---|---|
| Toolkit | `toon_kit` — `src/three/toon_kit.js` | `toon()`/`toonGradient` cel shading, `addOutline`/`inked` (tinta inverted hull), `createSky`, `createToonWater` (Fresnel langit, riak berpita, buih tepi, kilau matahari/lentera), `windify` (goyang angin tanaman instanced), `contactShadow` (blob), `shadowCatcher`, `enableShadows(root)`, `shadowTint` |
| Toolkit | `paper_puppet` — `src/three/paper_puppet.js` | `createPaperPuppet`, `traceSilhouette` (Moore neighbour), `rdpClosed`, `chaikin`, `buildSlab`, cincin rim (`rimUniforms`, `rimMaterial`), `solveIK2`, `planeAngle`, marker `'part.marker'` |
| Toolkit | `light_kit` — `src/three/light_kit.js` (stabil) | preset waktu `day`/`dusk`/`night` (key hangat + fill ungu, bayangan ungu, warna rim, langit/air, lentera, kunang-kunang, bintang) + EffectComposer + UnrealBloomPass (glow tetap berwarna) |
| Karakter puppet | `darmo_paper` — `src/assets/characters/darmo_paper.js` | Pak Darmo tampak depan + samping; `poseIdleFront`, `poseWaveFront`, `poseWalkSide` (mengembalikan kaki tumpu), `posePlantSide` + `plantReach` (IK tangan ke lumpur); `posePlantSide`/`plantReach` memakai `keys()` (badan naik saat mengambil bibit, turun cepat saat menancap, tangan jauh menyodorkan bibit, kepala bergerak berlawanan); gaya `paper`/`3d` lewat `createDarmo({ style })` |
| Toolkit | `motion` — `src/three/motion.js` | Lapisan gerak (12 prinsip animasi dalam kode): `ease.*` (`inOutCubic`, `inOutSine`, `inBack` antisipasi, `outBack` overshoot, `inOutBack`, `outElastic`, `outBounce`, …), `keys(k, frames)` keyframe pose-to-pose dengan easing per segmen, `Spring` (follow-through/overlap), `PoseBlender` (blend sudut sendi dari pose frame terakhir saat aksi berganti → tanpa pop), `SquashStretch` (menjaga volume, berbasis spring), `travelSpeed` (percepatan/perlambatan jalan) |
| Toolkit | `motion_blur` — `src/three/motion_blur.js` | `createMotionBlur(scene, puppets, opts)`: blur per bagian seperti rana kamera — riwayat transform, jejak = kecepatan × `shutter` (≈1/42 s), jumlah salinan = panjang jejak / `spacing` (maks `samples`), tanpa ambang on/off; teleport (> `maxSpeed`) diabaikan. Default template `{ shutter: 0.024, samples: 10, spacing: 0.007 }`; QA `stats` / `__blurStats()` (LESSONS #047) |
| Toolkit | `texture_lib` — `src/three/texture_lib.js` | `makeTexture(kind, {repeat, contrast, seed})`: tekstur prosedural bergaya lukisan, tiling mulus — `grass`, `soil`, `mud`, `wood`, `thatch`, `bark`, `leaf`, `fabric`, `plaid`, `paper`; `paintCanvas()` untuk overlay (serat kertas boneka). Wajib untuk setiap permukaan besar; shading lewat `toon()`/`stylizeToon()` (bayangan ungu, sheen, bounce) (LESSONS #048) |
| Toolkit | `mixamo_retarget` — `src/three/mixamo_retarget.js` + `src/assets/motions/mixamo_xbot_clips.json` | Gerak motion-capture Mixamo (walk/idle/run, in place, 30 fps) di-retarget ke rig paper (planar) & 3D: `createMixamoSource(json)`, `retargetPose(src, rig, {planar})`, `stanceFoot(rig)`. Jalan = Mixamo + foot-lock (LESSONS #049). Klip baru dari mixamo.com: lihat `src/assets/motions/README.md` |
| Toolkit | `render_style` — `src/three/render_style.js` | Pilihan gaya render: `toon` (cel + tinta) atau `realistic` (PBR `MeshStandardMaterial`, `NeutralToneMapping`, cahaya langit PMREM, GTAO, tanpa tinta). `createRenderStyle({renderer, scene, kit}).set(mode)`; tanyakan user bila tidak jelas (LESSONS #052) |
| Toolkit | `photo_textures` — `src/three/photo_textures.js` + `src/assets/textures/polyhaven/` | Tekstur foto Poly Haven (CC0) untuk mode realistis: rumput, tanah, lumpur, bambu, jerami, kulit kayu, katun, papan. Ditukar otomatis oleh `render_style`; tambah set baru = unduh 1k JPG (diff, nor_gl, rough), kecilkan ke 512/256, daftarkan di `PHOTO_SETS` dan LICENSE.md (LESSONS #053) |
| Toolkit | `optimize` — `src/three/optimize.js` | Performa: `mergeRigMeshes(rig)` (gabung potongan statis per joint dan material; bagian animasi `userData.dynamic`), `mergeStaticGroup(g)` untuk properti diam, `createPerfGovernor` untuk kualitas adaptif (resolusi, AO, shadow map). Wajib dipakai pada rig dan properti baru (LESSONS #056) |
| Toolkit | `film` — `src/three/film.js` + `src/three/film_ui.js` | Film deterministik: `createFilm({duration,fps,reset,step,render})` → `seek(t)`, `frame(i)`, `play()`; `renderSoundtrack(events, synth, dur)` (WAV offline), `seededRandom`, `FORMATS` (9:16, 16:9, 1:1, 4:5). `createFilmUI` = bar putar/geser, ganti format, safe zone. MP4: `scripts/render_three.mjs` (LESSONS #067) |
| Toolkit | `caption_layout` — `src/three/caption_layout.js` | Teks tidak menutupi tokoh: `screenRect(obj, camera)` (kotak layar mesh terlihat), `CAPTION_SLOTS` per orientasi (di luar zona UI TikTok/Reels/YouTube), `slotRect`, `coverage`, `applySlot`. Dipakai bersama `frameForCaptions` (kamera) dan `planCaptions` di template film (LESSONS #068) |
| Environment | `rice_plot` — `src/assets/environments/rice_plot.js` | Petak padi per adegan: `createRicePlot(scene, rect, {pattern:'legowo'|'dense'})` → `set({growth, ripe, lodge, planted(x,z), cut(x,z), visible})`; `createWaterControl(water)` → `set({level})` (1,6 dalam, 0,35 macak-macak, 0 kering retak); `legowoCorridorGuides(plot)` |
| Props | `farm_props` — `src/assets/props/farm_props.js` | Properti sawah, semua `{group, update(t, opts)}` murni: ember uji garam, persemaian, traktor tangan, bongkahan lumpur, arit, tangki semprot, capung, jaring laba-laba, ikatan padi, hujan, lemparan pupuk, kabut semprot, wereng, kilau |
| Film | `rahasia-sawah-3d` — `projects/rahasia-sawah-3d/` | Film lengkap bernarasi (24 adegan dari `timings.json`): satu adegan per span narasi, `film` segments, teks per kata, judul/chip/checklist, tetangga = rig Darmo diwarnai ulang. Contoh acuan Workflow 4 |
| Karakter 3D | `darmo_3d` — `src/assets/characters/darmo_3d.js` | Pak Darmo 3D toon penuh (primitif cel-shaded + garis tinta) dengan **kontrak rig yang sama** dengan `darmo_paper`; `createDarmo3DRig`, `createDarmo3D`, `createDarmo({ style: 'paper' \| '3d' })`. Tampak depan = badan diputar ke kamera + lengan di bidang frontal; berbalik = putaran badan `inOutBack` |
| Karakter 3D | `darmo_real` — `src/assets/characters/darmo_real.js` | Pak Darmo versi detail untuk mode realistis: wajah sculpted (mata berkedip, hidung, bibir, kumis), baju berkerah dan berkancing, tangan berjari, kaki berjari dan berlumpur, sarung berlipat, caping anyaman. `createDarmo({style:'real'})`; rig sama dengan `darmo_3d` (LESSONS #054) |
| Environment toon | `paddy_toon` — `src/assets/environments/paddy_toon.js` | pematang, petak air, padi legowo instanced, tanam bibit, gubuk di atas gundukan + lentera, pohon, kelapa, terasering, gunung, awan, kuntul, kunang-kunang, footprint (padi tidak tembus properti), `groundAt()` |
| Font | `baloo2_800` — `src/assets/fonts/baloo2-800-latin.woff2` | font UI kartun (OFL), di-bundel sebagai dataurl oleh `scripts/build_html_short.mjs` |

### Aturan Karakter Baru (Paper Puppet)
**Karakter baru = gambar bagian tubuh (`rect`, pivot, `draw`) + daftar `parts`; tebal, sendi, rim, bayangan otomatis.**
- Tiap part: `{ parent, at:[x,y], z, rect:[x0,y0,x1,y1], draw(ctx, state), live?, markers? }` (meter, y ke atas, origin = pivot sendi).
- Wajah/mulut yang berubah diberi `live: true` lalu panggil `redraw()`; siluet tetap hasil trace saat build.
- Pose = fungsi yang memutar `joints[...].rotation.z` (lihat `darmo_paper.js`). Untuk meraih target pakai `solveIK2` dan verifikasi posisi marker secara numerik (LESSONS #038).
- Properti baru di dunia toon wajib: footprint, `contactShadow`, ikut `enableShadows` (LESSONS #039–#040).

### Pilihan Gaya Karakter: 2.5D atau 3D
Karakter tidak harus 2.5D. Pilih gaya per proyek (tanyakan user bila tidak jelas):
- `paper` — boneka kertas 2.5D (`createDarmoPaper`), tampak depan ↔ samping dengan flip kertas.
- `3d` — toon 3D penuh (`createDarmo3D`), satu rig untuk semua arah; berbalik = putaran badan ber-ease.
- Entry point: `createDarmo({ style: 'paper' | '3d' })`. Template: tombol 📄 Kertas / 🧊 3D, parameter URL `?style=3d`, `window.__style(s)`, swap saat runtime lewat `setStyle()`.

**Kontrak rig (wajib sama untuk semua gaya)** — inilah yang membuat pose/IK/foot-lock/PoseBlender/spring/blur dipakai ulang tanpa perubahan (LESSONS #046):

| Bagian | Isi |
|---|---|
| Sendi (rotasi `rotation.z` lokal) | `hips`, `torso`, `head`, `hat`, `towel`, `armN`/`foreN`/`handN`, `armF`/`foreF`/`handF`, `thighN`/`shinN`/`footN`, `thighF`/`shinF`/`footF`, `bundle`, `pinch` (N = dekat kamera, F = jauh) |
| Marker | `footN.sole`, `footN.toe`, `footF.sole`, `footF.toe`, `handN.tip` |
| Alias tampak depan (non-enumerable) | `armR=armN`, `foreR=foreN`, `handR=handN`, `armL=armF`, `foreL=foreF`, `handL=handF`, `thighR=thighN`, `shinR=shinN`, `footR=footN`, `thighL=thighF`, `shinL=shinF`, `footL=footF` — non-enumerable agar loop tidak menggandakan sendi |
| API rig | `{ root, joints, meshes, markers, state, redraw(), setThickness(), markerLocal(), worldOf() }` |
| API wrapper | `{ root, flipper, front, side, state, view, setView(), active(), setThickness(), is3D }` (di 3D `front` dan `side` adalah rig yang sama) |

- Di 3D tampilan depan: badan diputar ke kamera (yaw `-π/2 + 0.55`) dan pose lengan tampak depan dikonversi ke bidang frontal (`rotation.x`); tanpa ini lambaian menutupi wajah.
- **Karakter baru = versi paper + versi 3D dari kontrak rig yang sama.**

### Lapisan Gerak (WAJIB)
**Tidak ada gerak linear, dan gerak cepat wajib di-blur** (LESSONS #044–#045). Pakai `motion.js` + `motion_blur.js`:
- Ganti aksi → `PoseBlender.start()`, lalu `apply(dt)` setelah pose baru ditulis (juga untuk gambar yang sedang keluar saat flip kertas).
- Aksi = `keys(k, frames)` dengan easing per segmen: antisipasi `inBack`, overshoot `outBack`, slow-in/out `inOutSine`/`inOutCubic`.
- Bagian sekunder (handuk, kepala, topi, ikat bibit) diberi lag `Spring` (lihat `lagJoints` di template).
- Lompat: jongkok antisipasi → tuck → `SquashStretch.impact()` saat mendarat. Flip kertas: `inCubic` masuk, `outBack` keluar. Jalan: `travelSpeed` (ramp percepatan/perlambatan).
- Motion blur per bagian: `createMotionBlur(scene, puppets, { minSpeed: 1.5, fullSpeed: 3.4, minSpin: 7, fullSpin: 16 })`, `blur.update(dt)` setelah semua pose final dan sebelum render. Jangan pakai blur layar penuh.
- QA numerik: `window.__joints()` per frame di seluruh demo → lompatan sudut besar hanya boleh pada aksi cepat yang di-blur; `window.__blur()` = jumlah ghost aktif (0 saat diam/jalan biasa).

### Build & Uji Prototipe
- Template: `projects/darmo-puppet-test/` (`index.html` + `app.js`).
- Bundel: `node scripts/build_html_short.mjs projects/darmo-puppet-test` → `projects/darmo-puppet-test/dist/darmo-puppet-test.html` (1 file offline).
- QA: hook `window.__advance(detik, step)` + screenshot Playwright (swiftshader) di beberapa langkah, HUD tabrakan harus nol, console tanpa NaN (LESSONS #042).
- QA gerak: `window.__joints()` (lompatan sudut per frame) dan `window.__blur()` (ghost aktif); uji kedua gaya (`?style=3d`) (LESSONS #044–#046).
