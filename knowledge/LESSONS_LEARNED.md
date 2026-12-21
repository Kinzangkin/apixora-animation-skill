# Pelajaran (ringkas)
Satu baris = satu aturan. Gejala dan penyebab lengkap ada di `arsip/LESSONS_DETAIL.md` (cari `#NNN`, jangan dibaca semua).

**Cerita & shot**
- #026 #007 #008 Satu gagasan narasi = satu shot (1,5-5 dtk) yang menampilkan isi kalimatnya, termasuk bagian penutup.
- #016 Aksi yang dihitung ("sekali, dua kali") jatuh tepat di detik katanya (`strikeBeats`).
- #017 Waktu berlalu harus terlihat: `timelapse`, rambut memutih, langkah melambat.
- #011 Preview disetujui user dulu, baru render MP4. #029 Jangan mulai render panjang tanpa diminta.

**Akting**
- #027 #010 #015 Pakai `acting` pose ke pose; minimal satu perubahan pose untuk shot tokoh di atas 2 dtk.
- #013 Mulut hanya bergerak di rentang `dialogue`. Saat narator bicara, tokoh berakting.
- #009 Kaki yang menapak diam total. #024 Siku menekuk ke bawah/luar.

**Cahaya**
- #022 #018 Malam harus gelap. Snapshot menolak luma di luar batas.
- #001 Tokoh terpisah dari latar lewat rim light. #019 Tidak ada partikel tanpa alasan cerita.

**Model & tokoh**
- #023 #014 Ikuti `MODELING_SKILL.md`: satu siluet, tepi bevel, cahaya aditif.
- #002 #020 NPC = rig 2D bersendi, bukan kotak. #004 Sol sepatu tepat di dasar canvas.
- #003 Bayangan tokoh menghadap matahari. #005 Environment wajib punya `safeZone` dan `groundY`.

**Kamera, subtitle, suara**
- #025 #012 Cek kepala, tangan, dan subtitle tidak terpotong di frame 9:16.
- #028 Proyek cerita wajib punya blok `sound`.

**Teknis**
- #021 Satu engine. `preview.html` hasil build, jangan diedit. #006 Render memakai beberapa worker.
- #030 Hemat token: baca `catalog` dan `cues`, bukan `registry.json`, `timings.json`, atau source engine.
- #031 Validasi dulu dengan `npm run -s validate -- projects/<slug>` sebelum `snapshot`.
- #032 Opening TikTok/Reels: hindari `black` > 0,35 dtk di awal; buka langsung dengan visual + audio hook.
- #033 Pisahkan shot per world pack (`src/assets/packs/*/shots.js`), dukung `cast` multi-tokoh & `facing` (`front`/`side`/`back`), dan jalankan `npm run -s build-studio` agar `docs/PROMPT_AI.md` tidak basi.
