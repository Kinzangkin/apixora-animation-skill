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
| Buat/ubah model 3D atau tokoh | `knowledge/MODELING_SKILL.md` + **satu** file aset yang mirip |
| Framing baru yang tidak ada di katalog | `knowledge/CAMERA_SKILL.md` |
| Warna, cahaya, shader | `knowledge/STYLE_GUIDE.md` |

**Jangan dibaca kecuali sedang diperbaiki:** `src/engine/*`, `registry.json`, `output/timings.json`, `preview.html`, `knowledge/arsip/`, `README.md`. Untuk satu aset: `npm run -s catalog -- <id>`. Untuk kode, cari dengan `grep` lalu baca potongannya saja.

## Video baru
1. Buat `projects/<slug>/` berisi `storyboard.json` + narasi & `.srt` (atau `"text"` per scene untuk TTS).
2. Waktu narasi: `python3 scripts/srt_to_timings.py projects/<slug>` (atau `scripts/generate_voice.py`), lalu `npm run -s cues -- projects/<slug>`.
3. Tulis storyboard **format ringkas**: pakai `shot` dari katalog, tulis hanya yang berbeda.
4. `npm run -s snapshot -- projects/<slug>`, lalu buka **satu** gambar `output/contact_sheet.jpg`. Perbaiki semua masalah sekaligus, cek ulang dengan `--shots id1,id2` saja.
5. `npm run -s soundtrack -- projects/<slug>` dan `npm run -s build-preview -- projects/<slug> --standalone`, kirim `output/preview.html` ke user.
6. **Tunggu user setuju.** Baru `./scripts/build_short.sh projects/<slug>` untuk MP4 1080×1920. Jangan render tanpa diminta.

```jsonc
{ "title": "...", "character": "elder_keeper", "audioFile": "narasi.mp3", "srtFile": "subtitle.srt",
  "dialogue": [[22.9, 26.4]],            // detik tokoh bicara
  "sound": { "music": [[0,"sepi",0.8]], "ambience": {"ocean": [[0,0.5]]}, "sfx": [[41.3,"glass"]] },
  "scenes": [
    { "id": "awal", "start": 0, "shot": "mercusuar_dorong", "transitionIn": "black 1" },
    { "id": "jawab", "start": 22.6, "shot": "teras_dialog", "acting": "22.6 soft_smile; 22.9 talk_open .5; 24.3 talk_heart .55 look=-.3" },
    { "id": "padam", "start": 43.1, "shot": "lampu_mati", "sceneProps": { "lampPower": "1>0 @.5-.6" }, "end": 46 }
  ] }
```
- `end` diisi otomatis dari `start` adegan berikutnya; hanya adegan terakhir yang butuh `end`.
- `acting`: `detik pose [durasi] [kanal=nilai]`, dipisah `;`. Angka berubah: `"dari>ke @mulai-selesai"` (0..1 dalam adegan).
- Tidak ada shot yang cocok? Isi `environment`, `lighting`, `camera: {from,to,lookFrom,lookTo,lensMm}`, `heroPosition`. Setelah disetujui, simpan ke `src/assets/shots.js`.

## Tanpa clone (user pakai HP + ChatGPT/Gemini)
`docs/PROMPT_AI.md` diberikan ke AI chat, `docs/index.html` untuk menempel hasilnya, menonton, dan merekam. Setelah mengubah engine, shot, atau pose: `npm run -s build-studio`.

## Aset baru
Satu file di `src/assets/`, daftarkan di `ENVIRONMENTS`/`CHARACTERS` (`src/engine/renderer.js`) dan `registry.json`. Pakai ulang yang ada; jangan menulis engine, shader, atau rig di `preview.html`.

## Revisi
1. Cari penyebabnya, ubah bagian itu saja, cek dengan `snapshot --shots <id>`.
2. Kalau pelajarannya baru: tambah **satu baris** di `LESSONS_LEARNED.md`, detailnya di `arsip/LESSONS_DETAIL.md`.
3. Commit & push `src/ knowledge/ projects/`.
