---
name: apixora-animation-studio
description: Create 9:16 2.5D animated short videos (3D environments + 2D acted characters + narration + music + captions) from a script, using a reusable code library of shots, sets and rigs.
---

# Apixora 2.5D Animation Studio

Pakai skill ini untuk naskah/ide video short, revisi visual, atau menambah aset di repo ini.

## Baca hanya yang perlu
| Tugas | Baca |
|---|---|
| Semua tugas | file ini + `knowledge/LESSONS_LEARNED.md` (ringkas) |
| Video baru / ubah cerita | `knowledge/DIRECTING_SKILL.md`, lalu `npm run -s catalog` dan `npm run -s cues -- projects/<slug>` |
| **Tema atau tempat yang belum ada** | `knowledge/WORLD_DESIGN_SKILL.md`, lalu `knowledge/MODELING_SKILL.md` |
| Buat/ubah model 3D atau tokoh | `knowledge/MODELING_SKILL.md` + **satu** file aset yang mirip |
| Framing baru yang tidak ada di katalog | `knowledge/CAMERA_SKILL.md` |
| Warna, cahaya, shader | `knowledge/STYLE_GUIDE.md` |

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
