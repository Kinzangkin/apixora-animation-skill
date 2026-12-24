---
name: apixora-animation-studio
description: Animation studio as code for Shorts / Reels / TikTok (9:16), YouTube (16:9) and feeds (1:1, 4:5). Main engine is 2.5D (textured 3D worlds + 2D illustrated characters, storyboard → preview → MP4); a three.js film world is available on request. Use for scripts and story ideas, new videos, visual revisions, new assets, previews, MP4 renders and upload packaging.
---

# Apixora Animation Studio (skill v5 · 2026-12-22)

Pakai skill ini untuk naskah/ide video, revisi visual, menambah aset, pratinjau, render MP4, dan paket upload.

## Mesin: 2.5D untuk semua video baru
Keputusan user 2026-12-22. **Jangan tanya mesin mana**, langsung pakai 2.5D.

| Kebutuhan | Pakai |
|---|---|
| Video baru, tema dan format apa pun, dengan atau tanpa tokoh | **2.5D**: bagian "Video baru"; tempat baru lewat `knowledge/WORLD_DESIGN_SKILL.md` |
| Video HTML yang diputar langsung di browser (tanpa MP4) | 2.5D, bagian "Workflow 3" |
| User **meminta** three.js, atau melanjutkan proyek three.js yang sudah ada | bagian "Workflow 4" |

Satu proyek = satu mesin; properti dan tokoh keduanya tidak bisa dicampur. Selalu: **pratinjau dulu, MP4 hanya bila user minta**, teks tidak boleh menutupi wajah tokoh, dan setiap revisi dicatat sebagai pelajaran.

## Baca hanya yang perlu
| Tugas | Baca |
|---|---|
| Semua tugas | file ini + `knowledge/LESSONS_LEARNED.md` (ringkas) |
| Video baru / ubah cerita | `knowledge/DIRECTING_SKILL.md`, lalu `npm run -s catalog` dan `npm run -s cues -- projects/<slug>` |
| **Tema atau tempat yang belum ada** | `knowledge/WORLD_DESIGN_SKILL.md`, lalu `knowledge/MODELING_SKILL.md` |
| Buat/ubah model 3D atau tokoh, termasuk permintaan singkat ("buatkan pohon") | `knowledge/MODELING_SKILL.md` (wajib: **Standar detail**) + **satu** file aset yang mirip |
| Framing baru yang tidak ada di katalog | `knowledge/CAMERA_SKILL.md` |
| Warna, cahaya, shader | `knowledge/STYLE_GUIDE.md` |
| Video sebagai HTML tanpa MP4 | bagian **Workflow 3** di bawah |
| three.js (hanya bila diminta) | bagian **Workflow 4** + `knowledge/ASSET_LIBRARY.md` (bagian three.js) |
| Upload & monetisasi (format, safe zone, SRT, kebijakan platform) | bagian **Paket upload** di bawah |

**Jangan dibaca kecuali sedang diperbaiki:** `src/engine/*`, `registry.json`, `output/timings.json`, `preview.html`, `knowledge/arsip/`, `README.md`. Untuk satu aset: `npm run -s catalog -- <id>`. Untuk kode, cari dengan `grep` lalu baca potongannya saja.

## Aturan Keputusan Aset (WAJIB sebelum buat aset besar)
Jika naskah user membutuhkan lokasi atau tokoh yang **belum ada** di `npm run -s catalog`:
- **Jangan langsung menghabiskan token membuat aset 3D/2D baru tanpa izin.**
- Tawarkan dulu 2 opsi singkat ke user: **(A)** buat dunia/tokoh baru, sertakan brief singkat dari `WORLD_DESIGN_SKILL.md` (tersimpan reusable di repo), atau **(B)** adaptasi cerita ke set & tokoh yang sudah ada.

## Video baru
0. **Naskah disetujui → langsung beri teks ElevenLabs** (keputusan user 2026-12-24), sebelum aset, storyboard, atau suara otomatis:
   - Dua versi: **Indonesia dan Inggris**. Masing-masing satu paragraf utuh **tanpa enter**; jeda lewat `...`. **Satu nada utama, maksimal 5-6 tanda emosi per naskah**, hanya di pergantian suasana besar (`[curious]` hook, `[serious]` cerita, `[sad]`, `[warmly]` penutup). Jangan pakai `[whispers]`: suaranya benar-benar berbisik.
   - Tulis di chat dalam blok kode (siap salin) dan simpan di `projects/<slug>/ELEVENLABS_ID.txt` dan `ELEVENLABS_EN.txt`.
   - Inggris = terjemahan alami dengan urutan kejadian yang sama, supaya satu gambar cocok untuk dua bahasa.
   - Sambil menunggu rekaman user, kerjakan aset yang sudah disetujui. Rekaman datang tanpa SRT: bahasa Inggris `python3 scripts/align_en.py projects/<slug>` (waktu tiap kata dari teks, offline, 5 detik); Indonesia `scripts/align.py`. Lalu jalur SRT.
1. Buat `projects/<slug>/`, lalu pilih **satu** jalur waktu. Jangan dicampur:

| | **Jalur SRT** (user punya rekaman suara) | **Jalur TTS** (suara dibuat otomatis) |
|---|---|---|
| Isi storyboard | `audioFile` + `srtFile`, tiap adegan punya `start`, adegan terakhir `end` | `"text"` di tiap adegan, **tanpa `start` dan `end`** di mana pun |
| Buat waktu | `python3 scripts/srt_to_timings.py projects/<slug>` **sebelum** menulis adegan | tulis adegan dulu, lalu `npm run -s voice -- projects/<slug>` |
| `acting` | detik absolut dari `cues` | relatif dari awal adegan: `"+0.4 wave; +1.5 happy .6"` |
| Yang bicara | `dialogue` | `speaker` di adegan |

   Belum ada rekaman tetapi ceritanya panjang? Tulis `narasi.txt` (paragraf dipisah baris kosong), jalankan `python3 scripts/narrate.py projects/<slug>` untuk `narasi.mp3` + `subtitle.srt`, lalu ikuti jalur SRT.
2. Lihat waktu narasi: `npm run -s cues -- projects/<slug>`. Di jalur TTS, ulangi `voice` setiap kali `text` berubah.
3. Tulis storyboard **format ringkas**: pakai `shot` dari `catalog`, tulis hanya yang berbeda. Untuk opening TikTok/Reels, buka langsung di visual terkuat (`black .25` maks atau tanpa fade-in) + audio hook di 0,3 dtk pertama.
4. Validasi cepat: `npm run -s validate -- projects/<slug>` — pastikan 0 error sebelum snapshot.
5. `npm run -s snapshot -- projects/<slug>`, lalu buka **satu** gambar `output/contact_sheet.jpg`. Film panjang: jalankan `--cepat --bagian 1/4` sampai `4/4` bersamaan (43 adegan = 30 detik). Perbaiki semua masalah sekaligus, cek ulang dengan `--shots id1,id2` saja.
6. `npm run -s soundtrack -- projects/<slug>` dan `npm run -s build-preview -- projects/<slug> --standalone`, kirim `output/preview.html` ke user.
7. **Tunggu user setuju.** Baru `./scripts/build_short.sh projects/<slug>` untuk MP4 (tambahkan `--format 16:9` bila perlu). Jangan render tanpa diminta.
8. **User minta MP4 = video dianggap selesai → push ke `main`** (keputusan user 2026-12-24). Setelah MP4 jadi dan dicek: `npm test` lolos, commit, push branch kerja, lalu `git fetch origin main`, gabungkan branch itu ke `main`, dan `git push origin main`. Tanpa force-push. Bila ada konflik atau push ditolak, berhenti dan beri tahu user. MP4 tidak ikut (`.gitignore`); kirim filenya langsung ke user.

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
- `format`: `"9:16"` (bawaan), `"16:9"`, `"1:1"`, `"4:5"`. Format lain dari storyboard yang sama: tambahkan `--format 16:9` pada `snapshot`, `build-preview`, `render`, atau `build_short.sh`. Format lebar memperlihatkan lebih banyak sisi kiri dan kanan, jadi selalu cek snapshot-nya.
- **Subtitle** otomatis menjauhi tokoh, satu posisi per adegan. Paksa dengan `"caption": "atas"`, `"bawah"`, atau angka 0.05-0.95 (tinggi layar). Snapshot menulis "teks menutupi wajah" bila masih kena: ubah `caption`, posisi tokoh, atau kamera.
- **Transisi yang cocok** (`transitionIn`): tempat sama `"kamera .8"`; turun/naik lapisan `"turun 1.2"` / `"naik 1"`; pindah tempat `"dissolve .6"`; masuk ke kisah nyata atau waktu lain `"black .6"`. Potongan langsung hanya untuk kejutan.
- **Keseimbangan suara:** otomatis diratakan; periksa per detik dengan `python3 scripts/make_soundtrack.py projects/<slug> --cek`.
- **Penghitung kedalaman:** `"kedalaman": "10>30"` (meter) di adegan menampilkan angka yang berjalan di kiri atas.
- `"detail": "ringan"` mematikan tekstur dan bayangan celah, untuk pratinjau di HP yang lambat.
- `resolution`: dirender lebih kecil (9:16: 720×1280) lalu diperbesar ke 1080×1920. Isi `"resolution": [1080, 1920]` untuk hasil lebih tajam (lebih lambat); nilainya harus sebentuk dengan `format`.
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

**Standar detail** (`MODELING_SKILL.md`) berlaku untuk semua aset: bagian asli bendanya lengkap, bukan bola dan kotak ditempel. Properti lama yang masih sederhana ditingkatkan, bukan diam-diam dipakai. Angin tanaman: `sceneProps.wind` 0 tenang, 1 biasa, 2 badai.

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

## Workflow 4: Film three.js (toon / realistis) — pratinjau HTML → MP4
> Hanya bila user meminta three.js atau melanjutkan proyek three.js yang sudah ada. Selain itu pakai 2.5D.

**Prinsip:** satu halaman = pratinjau = sumber MP4. Revisi dicek di pratinjau HTML. MP4 dirender sekali, hanya bila user minta. Jangan membangun ulang renderer atau rig: pakai ulang `src/three/*` dan aset di `knowledge/ASSET_LIBRARY.md`.

### Gaya (tanyakan bila user belum menyebut)
- **Tokoh:** `createDarmo({ style: 'paper' | '3d' | 'real' })`. Ketiganya satu kontrak rig (sendi, marker), jadi pose/IK/gerak dipakai ulang (LESSONS #046, #054). Tokoh baru: buat versi paper dan 3D dengan kontrak yang sama seperti `darmo_3d.js`.
- **Render:** `createRenderStyle({ renderer, scene, kit }).set('toon' | 'realistic')`. Realistis = PBR + `NeutralToneMapping` (jangan ACES) + cahaya langit + GTAO + tekstur Poly Haven; panggil `look.refresh()` setelah menambah objek (LESSONS #052–#053).
- **Cahaya:** `day` / `dusk` / `night`. URL pratinjau: `?style=`, `?look=`, `?light=`.

### Langkah
- **F1. Proyek:** salin `projects/darmo-puppet-test/` ke `projects/<slug>/`. Template sudah berisi film clock, UI pratinjau, kamera aman-teks, suara, dan teks.
- **F2. Cerita:** daftar `STEPS` di `app.js` berisi `{ id, enter(), run(dt) → selesai?, dur }`. Teks layar lewat `say('…')` (otomatis jadi `.srt`), suara lewat `SFX.nama()`, judul bab di `STEP_LABEL`.
- **F3. Gerak (wajib, tidak ada gerak linear, `src/three/motion.js`):** `PoseBlender` saat ganti aksi, `keys()` dengan easing (antisipasi/overshoot), `Spring` untuk bagian sekunder, `SquashStretch`, `travelSpeed`. Jalan/idle/lari = klip Mixamo + foot-lock (LESSONS #044, #049). Motion blur per bagian, `shutter 0.012`, `blur.update(dt)` setelah pose final (#045, #050).
- **F4. Determinisme (wajib, LESSONS #067):** semua gerak hanya di `simStep(dt)` dengan dt tetap dari `createFilm` (`src/three/film.js`). Dilarang `performance.now()` / `Date.now()` / `Math.random()` di simulasi; pakai `seededRandom`. State baru wajib dikembalikan di `resetFilm()` (aktor, pegas, PoseBlender, `blur.reset()`, properti, kamera, log). Suara baru = voice di `SYNTH` `(ctx, when, out)`; suara yang sama diputar live dan dirender offline.
- **F5. Teks tidak menutupi tokoh (wajib, LESSONS #068):** kamera memanggil `frameForCaptions(dt)` (tokoh dijaga di `SUBJECT_ZONE`), `planCaptions()` memilih slot per kalimat lewat `src/three/caption_layout.js`. Tokoh/properti penting baru ikut dimasukkan ke `screenRect(...)`.
- **F6. Properti & performa:** footprint + `contactShadow` + `enableShadows`; `mergeRigMeshes(rig)` di akhir konstruktor rig (bagian animasi `userData.dynamic`), `mergeStaticGroup(g)`, `createPerfGovernor` (LESSONS #056). Padi: `riceClumpGeometry`, pangkal daun di y=0 (#055).

### Pratinjau (untuk revisi)
`node scripts/build_html_short.mjs projects/<slug>` → `projects/<slug>/dist/<slug>.html` (satu file, offline, bisa dibuka di HP).
- Bar: ▶ putar, geser timeline, ⏮, ganti format 9:16 → 16:9 → 1:1 → 4:5, ▦ Safe. Spasi = putar/jeda, ←/→ = 1 frame (Shift = 1 detik).
- `?t=12` buka di detik 12, `?format=16x9`, `?lab=1` = taman uji interaktif (tombol, kamera bebas).
- Kirim ke user sebagai artifact atau file HTML. Jangan render MP4 hanya untuk mengecek revisi.

### MP4 (hanya bila diminta)
```bash
npm run -s render-three -- projects/<slug> --draft --from 0 --to 4   # cek cepat, setengah resolusi
npm run -s render-three -- projects/<slug> --format 9x16             # 1080x1920 Shorts/Reels/TikTok
npm run -s render-three -- projects/<slug> --format 16x9             # 1920x1080 YouTube
```
Hasil `output/<slug>_<format>.mp4` + `.srt`. Suara: efek + `output/narasi.mp3` bila ada, −14 LUFS. Opsi: `--fps`, `--workers`, `--look`, `--style`, `--light`, `--no-build`. Ada WARNING teks menutupi tokoh → perbaiki dulu.

### QA wajib (Workflow 4)
1. Console tanpa error/NaN. `window.__state.hits` kosong saat timeline digeser dari awal sampai akhir (tabrakan tokoh vs properti/padi).
2. Determinisme: `__film.seek(12)` → screenshot; `seek(20)` → `seek(12)` → screenshot; selisih harus 0.
3. `window.__captionQA`: `cover` ≈ 0 untuk setiap kalimat di 9:16, 16:9 dan 1:1.
4. Contact sheet beberapa detik per format, dilihat sekali. Uji gaya yang dipakai (`?style`, `?look`); catat `renderer.info` bila menambah objek besar.
5. Lab (`?lab=1`): `__advance`, `__joints`, `__blur`, `__frozen`, `__cam` untuk QA gerak dan close-up.
6. LESSONS #035–#068 (ringkas di `LESSONS_LEARNED.md`, detail di `arsip/LESSONS_DETAIL.md`).

## Paket upload (YouTube / TikTok / Instagram)
- **Format:** 9:16 1080×1920 (Shorts/Reels/TikTok), 16:9 1920×1080 (YouTube; ≥ 8 menit membuka iklan tengah), 1:1 / 4:5 (feed). Satu proyek bisa dirender ke beberapa format.
- **Safe zone 9:16:** atas 8% (tab aplikasi), bawah 20% dan kanan 14% (tombol/caption aplikasi): tidak boleh ada teks atau wajah penting di sana.
- **3 detik pertama:** langsung aksi/pertanyaan; pembuka hitam ≤ 0,35 s (validator 2.5D memperingatkan).
- **Kirim bersama MP4:** `.srt`, usulan judul (≤ 60 karakter, kata kunci di depan), deskripsi 2–3 kalimat + hashtag, chapter dari `STEP_LABEL`/adegan, dan satu frame kandidat thumbnail (`?t=<detik>` + screenshot).
- **Kebijakan monetisasi (ingatkan user bila relevan):** tiap episode harus berbeda nyata (cerita, set, aksi), bukan template yang cuma ganti narasi (YouTube menolak konten berulang). Edukasi kartun bisa dianggap "dibuat untuk anak", jadi tentukan target penonton. Konten realistis buatan AI wajib diberi label di YouTube. Klip Mixamo boleh dipakai di video, tapi file animasinya tidak boleh dibagikan ulang (repo publik → pertimbangkan private).

## Belajar dari setiap video (self-improving)
1. Setiap revisi visual dari user: satu baris di `knowledge/LESSONS_LEARNED.md`, detailnya di `knowledge/arsip/LESSONS_DETAIL.md`, lalu commit & push.
2. Setelah video tayang, bila user memberi angka (retensi, rata-rata durasi tonton, CTR, titik penonton keluar), catat di `knowledge/PERFORMANCE_LOG.md` dan simpulkan satu aturan bila polanya berulang (misal "adegan diam > 4 s = penonton keluar"). Aturan itu dipakai di naskah berikutnya.
3. Aset baru selalu reusable: satu file di `src/assets/` atau `src/three/`, daftarkan di `registry.json` dan `ASSET_LIBRARY.md` pada sesi yang sama.
