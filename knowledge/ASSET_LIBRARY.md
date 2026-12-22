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
- Screenshot setiap scene dijadikan contact sheet, lalu periksa dengan mata (lihat LESSONS_LEARNED #029–#034).

## Dunia Toon three.js + Karakter Paper Puppet (disetujui user 2026-12-22)
Gaya visual baru untuk proyek kartun: dunia **three.js toon** (cel shading, garis tinta, bayangan ungu,
bloom berwarna) dengan karakter **paper puppet**: bagian tubuh 2D digambar dengan JavaScript, lalu
diekstrusi tipis (±2,6 cm) sehingga tetap terlihat 2D tetapi punya bayangan, ketebalan, dan tabrakan nyata.
Engine WebGL 2.5D lama (`src/engine/`) **tetap dipakai** untuk proyek yang sudah ada (mis. `padi-subur`).

| Jenis | id / file | Isi |
|---|---|---|
| Toolkit | `toon_kit` — `src/three/toon_kit.js` | `toon()`/`toonGradient` cel shading, `addOutline`/`inked` (tinta inverted hull), `createSky`, `createToonWater` (Fresnel langit, riak berpita, buih tepi, kilau matahari/lentera), `windify` (goyang angin tanaman instanced), `contactShadow` (blob), `shadowCatcher`, `enableShadows(root)`, `shadowTint` |
| Toolkit | `paper_puppet` — `src/three/paper_puppet.js` | `createPaperPuppet`, `traceSilhouette` (Moore neighbour), `rdpClosed`, `chaikin`, `buildSlab`, cincin rim (`rimUniforms`, `rimMaterial`), `solveIK2`, `planeAngle`, marker `'part.marker'` |
| Toolkit | `light_kit` — `src/three/light_kit.js` (baru) | preset waktu `day`/`dusk`/`night` (key hangat + fill ungu, bayangan ungu, warna rim, langit/air, lentera, kunang-kunang, bintang) + EffectComposer + UnrealBloomPass (glow tetap berwarna) |
| Karakter puppet | `darmo_paper` — `src/assets/characters/darmo_paper.js` | Pak Darmo tampak depan + samping; `poseIdleFront`, `poseWaveFront`, `poseWalkSide` (mengembalikan kaki tumpu), `posePlantSide` + `plantReach` (IK tangan ke lumpur) |
| Environment toon | `paddy_toon` — `src/assets/environments/paddy_toon.js` | pematang, petak air, padi legowo instanced, tanam bibit, gubuk di atas gundukan + lentera, pohon, kelapa, terasering, gunung, awan, kuntul, kunang-kunang, footprint (padi tidak tembus properti), `groundAt()` |
| Font | `baloo2_800` — `src/assets/fonts/baloo2-800-latin.woff2` | font UI kartun (OFL), di-bundel sebagai dataurl oleh `scripts/build_html_short.mjs` |

### Aturan Karakter Baru (Paper Puppet)
**Karakter baru = gambar bagian tubuh (`rect`, pivot, `draw`) + daftar `parts`; tebal, sendi, rim, bayangan otomatis.**
- Tiap part: `{ parent, at:[x,y], z, rect:[x0,y0,x1,y1], draw(ctx, state), live?, markers? }` (meter, y ke atas, origin = pivot sendi).
- Wajah/mulut yang berubah diberi `live: true` lalu panggil `redraw()`; siluet tetap hasil trace saat build.
- Pose = fungsi yang memutar `joints[...].rotation.z` (lihat `darmo_paper.js`). Untuk meraih target pakai `solveIK2` dan verifikasi posisi marker secara numerik (LESSONS #038).
- Properti baru di dunia toon wajib: footprint, `contactShadow`, ikut `enableShadows` (LESSONS #039–#040).

### Build & Uji Prototipe
- Template: `projects/darmo-puppet-test/` (`index.html` + `app.js`).
- Bundel: `node scripts/build_html_short.mjs projects/darmo-puppet-test` → `projects/darmo-puppet-test/dist/darmo-puppet-test.html` (1 file offline).
- QA: hook `window.__advance(detik, step)` + screenshot Playwright (swiftshader) di beberapa langkah, HUD tabrakan harus nol, console tanpa NaN (LESSONS #042).
