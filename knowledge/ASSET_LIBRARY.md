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
