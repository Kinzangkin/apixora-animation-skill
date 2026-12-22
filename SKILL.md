---
name: apixora-animation-studio
description: Create animated videos for YouTube (16:9), Shorts/Reels/TikTok (9:16) and feeds from a script, using a reusable code library of shots, sets and rigs: the 2.5D engine (storyboard → MP4) and the three.js film world (HTML preview → MP4, see .claude/skills/three-film).
---

# Apixora 2.5D Animation Studio

Pakai skill ini untuk naskah/ide video short, revisi visual, atau menambah aset di repo ini.

## Pilih mesin dulu (satu proyek = satu mesin)
| | **Mesin 2.5D** (`src/engine`) | **Dunia three.js** (`src/three`, Workflow 4) |
|---|---|---|
| Tokoh | kartun 2D di set 3D | boneka kertas, 3D toon, atau 3D realistis |
| Cocok untuk | tema apa pun, banyak tokoh, cerita berganti tempat | gaya kartun yang disetujui user, tokoh 3D |
| Aset siap pakai | semua tokoh `people.js`, properti `src/assets/props/`, dunia `src/assets/worlds/` | Pak Darmo (3 gaya) dan sawah `paddy_toon` |
| Cara kerja | `storyboard.json` + `npm run` | `app.js` per proyek + `.claude/skills/three-film/SKILL.md` |

User tidak menyebut gaya? **Tanyakan satu kali.** Properti dan tokoh dari kedua mesin belum bisa dicampur.

## Baca hanya yang perlu
| Tugas | Baca |
|---|---|
| Semua tugas | file ini + `knowledge/LESSONS_LEARNED.md` (ringkas) |
| Video baru / ubah cerita | `knowledge/DIRECTING_SKILL.md`, lalu `npm run -s catalog` dan `npm run -s cues -- projects/<slug>` |
| **Tema atau tempat yang belum ada** | `knowledge/WORLD_DESIGN_SKILL.md`, lalu `knowledge/MODELING_SKILL.md` |
| Buat/ubah model 3D atau tokoh | `knowledge/MODELING_SKILL.md` + **satu** file aset yang mirip |
| Framing baru yang tidak ada di katalog | `knowledge/CAMERA_SKILL.md` |
| Warna, cahaya, shader | `knowledge/STYLE_GUIDE.md` |
| Dunia three.js (toon / realistis), karakter 3D, padi | bagian **Workflow 4** di bawah + `knowledge/ASSET_LIBRARY.md` (bagian three.js) |
| Video sebagai HTML tanpa MP4 | bagian **Workflow 3** di bawah |
| Film three.js → pratinjau HTML → MP4 (YouTube/TikTok/IG) | `.claude/skills/three-film/SKILL.md` (skill khusus) + **Workflow 4** langkah 8–9 |

**Jangan dibaca kecuali sedang diperbaiki:** `src/engine/*`, `registry.json`, `output/timings.json`, `preview.html`, `knowledge/arsip/`, `README.md`. Untuk satu aset: `npm run -s catalog -- <id>`. Untuk kode, cari dengan `grep` lalu baca potongannya saja.

## Aturan Keputusan Aset (WAJIB sebelum buat aset besar)
Jika naskah user membutuhkan lokasi atau tokoh yang **belum ada** di `npm run -s catalog`:
- **Jangan langsung menghabiskan token membuat aset 3D/2D baru tanpa izin.**
- Tawarkan dulu 2 opsi singkat ke user: **(A)** buat dunia/tokoh baru, sertakan brief singkat dari `WORLD_DESIGN_SKILL.md` (tersimpan reusable di repo), atau **(B)** adaptasi cerita ke set & tokoh yang sudah ada.

## Video baru
1. Buat `projects/<slug>/`, lalu pilih **satu** jalur waktu. Jangan dicampur:

| | **Jalur SRT** (user punya rekaman suara) | **Jalur TTS** (suara dibuat otomatis) |
|---|---|---|
| Isi storyboard | `audioFile` + `srtFile`, tiap adegan punya `start`, adegan terakhir `end` | `"text"` di tiap adegan, **tanpa `start` dan `end`** di mana pun |
| Buat waktu | `python3 scripts/srt_to_timings.py projects/<slug>` **sebelum** menulis adegan | tulis adegan dulu, lalu `npm run -s voice -- projects/<slug>` |
| `acting` | detik absolut dari `cues` | relatif dari awal adegan: `"+0.4 wave; +1.5 happy .6"` |
| Yang bicara | `dialogue` | `speaker` di adegan |

2. Lihat waktu narasi: `npm run -s cues -- projects/<slug>`. Di jalur TTS, ulangi `voice` setiap kali `text` berubah.
3. Tulis storyboard **format ringkas**: pakai `shot` dari `catalog`, tulis hanya yang berbeda. Untuk opening TikTok/Reels, buka langsung di visual terkuat (`black .25` maks atau tanpa fade-in) + audio hook di 0,3 dtk pertama.
4. Validasi cepat: `npm run -s validate -- projects/<slug>` — pastikan 0 error sebelum snapshot.
5. `npm run -s snapshot -- projects/<slug>`, lalu buka **satu** gambar `output/contact_sheet.jpg`. Perbaiki semua masalah sekaligus, cek ulang dengan `--shots id1,id2` saja.
6. `npm run -s soundtrack -- projects/<slug>` dan `npm run -s build-preview -- projects/<slug> --standalone`, kirim `output/preview.html` ke user.
7. **Tunggu user setuju.** Baru `./scripts/build_short.sh projects/<slug>` untuk MP4 1080×1920. Jangan render tanpa diminta.

```jsonc
{ "title": "...", "character": "elder_keeper", "audioFile": "narasi.mp3", "srtFile": "subtitle.srt",
  "cast": { "kakek": "elder_keeper", "teman": "hero_streetwear" }, // opsional untuk dialog >1 tokoh
  "dialogue": [[22.9, 26.4, "kakek"]],                             // detik tokoh bicara (pembicara opsional)
  "sound": { "music": [[0,"sepi",0.8]], "ambience": {"ocean": [[0,0.5]]}, "sfx": [[41.3,"glass"]] },
  "scenes": [
    { "id": "awal", "start": 0, "shot": "mercusuar_dorong", "transitionIn": "black .25" },
    { "id": "jawab", "start": 22.6, "shot": "teras_dialog", "acting": "22.6 soft_smile; 22.9 talk_open .5; 24.3 talk_heart .55 look=-.3" },
    { "id": "samping", "start": 27.0, "shot": "teras_jalan_wide", "characterProps": { "facing": "side" } },
    { "id": "padam", "start": 43.1, "shot": "lampu_mati", "sceneProps": { "lampPower": "1>0 @.5-.6" }, "end": 46 }
  ] }
```
- `end` diisi otomatis dari `start` adegan berikutnya; hanya adegan terakhir yang butuh `end`.
- `acting`: `detik pose [durasi] [kanal=nilai]`, dipisah `;`. Angka berubah: `"dari>ke @mulai-selesai"` (0..1 dalam adegan).
- `extras`: sampai 3 tokoh tambahan dalam frame yang sama, misal `"extras": [{ "character": "gadis_desa", "position": [0.7, 2.5], "acting": "+0.2 laugh", "facing": "side" }]`. `position` = `[x, z]`.
- `resolution`: default dirender 720×1280 lalu diperbesar ke 1080×1920. Isi `"resolution": [1080, 1920]` untuk hasil lebih tajam (lebih lambat).
- `characterProps.facing`: `"front"` (default), `"side"` (profil samping), atau `"back"` (over-the-shoulder).
- Tidak ada shot yang cocok? Isi `environment`, `lighting`, `camera: {from,to,lookFrom,lookTo,lensMm}`, `heroPosition`. Setelah disetujui, simpan ke `shots` di file dunianya (`src/assets/worlds/<id>.js`), atau `src/assets/packs/<pack>/shots.js` untuk kota dan mercusuar.

## Tanpa clone (user pakai HP + ChatGPT/Gemini)
`docs/PROMPT_AI.md` dan `docs/index.html` otomatis di-generate dari kode (single source of truth). Setelah mengubah engine, shot, atau pose: jalankan `npm run -s build-studio`. Studio HP memvalidasi JSON otomatis dan menyediakan tombol **Salin Prompt Perbaikan untuk AI** jika ada error.

## Aset baru
| Butuh | Cukup ubah | Lihat hasilnya |
|---|---|---|
| Dunia baru | `npm run -s new-world -- <id> "Judul"`, lalu isi **satu file** `src/assets/worlds/<id>.js` (set, warga, cahaya, shot) | `npm run -s assets -- <id>` |
| Tokoh baru | satu entri di `src/assets/characters/people.js` | `npm run -s assets -- tokoh` |
| Properti baru | satu fungsi di `src/assets/props/` | `npm run -s assets -- properti` |

Shot, cahaya, dan `sceneProps` dunia otomatis masuk ke `catalog`, validator, snapshot, dan `PROMPT_AI.md`. Gambar hasil `assets` ada di `output/assets/`; **buka gambarnya**. Setelah selesai: `npm test`. Jangan menulis engine, shader, atau rig di `preview.html`.

## Revisi
1. Cari penyebabnya, ubah bagian itu saja, jalankan `npm run -s validate` lalu cek dengan `snapshot --shots <id>`.
2. Kalau pelajarannya baru: tambah **satu baris** di `LESSONS_LEARNED.md`, detailnya di `arsip/LESSONS_DETAIL.md`.
3. Jika shot/pose/engine berubah, jalankan `npm run -s build-studio`.
4. Commit & push `src/ knowledge/ projects/ docs/`.

## Workflow 3: Video Langsung sebagai HTML (Tanpa Render MP4)
1. Narasi eksternal (ElevenLabs): `python3 scripts/tighten_narration.py projects/<slug> narasi.mp3 --tempo 1.05` (memangkas jeda dan auto-sync 1 paragraf = 1 scene).
2. Tulis `projects/<slug>/storyboard.json` + `app.js` + `index.html` (lihat `projects/padi-subur/` sebagai template), lalu preview dengan `npm run preview` → `/projects/<slug>/index.html`.
3. Bundel ke 1 file offline: `node scripts/build_html_short.mjs projects/<slug>` → `projects/<slug>/dist/<slug>.html` (bisa diputar, direkam & diunduh langsung dari browser/HP).

## QA Wajib Sebelum Kirim (Workflow 3)
1. `node scripts/measure_rig_extents.mjs` bila pose karakter berubah (tidak boleh ada WARNING).
2. `node scripts/qa_framing.mjs projects/<slug>` → harus `framing OK`.
3. Screenshot setiap scene (dan setiap sub-shot), jadikan contact sheet, lalu periksa: karakter utuh, subtitle berspasi dan di dalam frame, subjek kecil terlihat, malam benar-benar gelap.
4. Scene > 7 detik memakai `shots` (sub-shot). Lihat LESSONS #061–#066.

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
8. **Film = satu halaman untuk pratinjau dan MP4 (`src/three/film.js` + `film_ui.js`, LESSONS #067):** semua gerak lewat `simStep(dt)` dengan dt tetap; `resetFilm()` mengembalikan semua state ke t=0; tanpa `Math.random`/`performance.now` di simulasi (pakai `seededRandom`). Suara lewat `sfx(name)` (tercatat untuk MP4), teks lewat `say()` (jadi `.srt`). Pratinjau: `node scripts/build_html_short.mjs projects/<slug>` → `dist/<slug>.html` (putar, geser timeline, ganti 9:16/16:9/1:1/4:5, tombol ▦ Safe; `?lab=1` = taman uji interaktif lama). **Revisi selalu di pratinjau HTML, jangan render ulang untuk mengecek.**
9. **MP4 hanya bila user minta:** `npm run -s render-three -- projects/<slug> --format 9x16|16x9 [--draft] [--from a --to b] [--look realistic] [--style real]` → `output/<slug>_<format>.mp4` + `.srt` (suara efek dirender offline + `output/narasi.mp3` bila ada, −14 LUFS). Cek dulu dengan `--draft --from --to` beberapa detik.

### QA Wajib (Workflow 4)
1. Hook `window.__advance(detik, step)` deterministik + screenshot Playwright (swiftshader) di beberapa langkah waktu.
2. HUD tabrakan (Box3 puppet vs obstacles & padi) harus nol; tangan/kaki IK diverifikasi numerik.
3. Console tanpa geometri NaN / error shader; setiap objek punya bayangan, bayangan berwarna ungu, glow tetap berwarna.
4. QA gerak: rekam `window.__joints()` tiap frame di seluruh demo — lompatan sudut besar per frame hanya boleh pada aksi cepat yang di-blur; `window.__blur()` (jumlah ghost aktif) harus 0 saat diam/jalan biasa dan > 0 saat aksi cepat. Uji kedua gaya (`?style=3d`).
5. Screenshot close-up: set `window.__frozen = true` dulu (loop real-time berhenti), lalu `__advance` → `__cam` → screenshot. Uji kedua gaya render (`window.__look('toon'|'realistic')`) dan catat `renderer.info.render.calls` dan `triangles`.
6. Film: seek maju lalu mundur ke detik yang sama harus identik piksel (selisih 0). **Teks tidak boleh menutupi tokoh:** `window.__captionQA` harus cover ≈0 di 9:16, 16:9 dan 1:1 (LESSONS #068); tokoh baru ikut diukur di `frameForCaptions`/`planCaptions`.
7. Lihat LESSONS #035–#068 (ringkas di `LESSONS_LEARNED.md`, detail di `arsip/LESSONS_DETAIL.md`).

- **Lokomotif = Mixamo (LESSONS #049):** jalan/idle/lari memakai klip Mixamo yang di-retarget (`mixamo_retarget.js`) + foot-lock; gerak khusus (tanam, lambai, lompat) boleh keyframe `keys()` sampai user menyediakan FBX Mixamo-nya. Motion blur default halus: `shutter 0.012` (LESSONS #050).
