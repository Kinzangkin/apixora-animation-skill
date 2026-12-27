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

**Mesin & tekstur**
- #076 Mesin utama = 2.5D untuk semua video baru (keputusan user). three.js hanya bila diminta.
- #077 Tekstur permukaan harus halus dan menghilang sebelum lebih kecil dari piksel, supaya tidak berkedip atau ramai. `auto` melewati logam (kuningan bukan kayu).
- #078 Bayangan celah tidak boleh mengenai tokoh 2D (alpha 0) dan benda menyala.
- #081 Daun dari gumpalan bola dilarang. Tanaman = dahan (`addTube`) + daun satuan (`crown`/`addLeaf`); aset lain ikut Standar detail di `MODELING_SKILL.md`.

**Cahaya**
- #022 #018 Malam harus gelap. Snapshot menolak luma di luar batas.
- #001 Tokoh terpisah dari latar lewat rim light. #019 Tidak ada partikel tanpa alasan cerita.

**Model & tokoh**
- #069 Tokoh baru = satu entri di `people.js`, bukan rig baru. #070 Tema baru: brief dari `WORLD_DESIGN_SKILL.md` dulu, ubah siluetnya, bukan hanya lampunya.
- #071 Dunia = satu file di `src/assets/worlds/`; benda berulang diambil dari `src/assets/props/`.
- #023 #014 Ikuti `MODELING_SKILL.md`: satu siluet, tepi bevel, cahaya aditif.
- #002 #020 NPC = rig 2D bersendi, bukan kotak. #004 Sol sepatu tepat di dasar canvas.
- #003 Bayangan tokoh menghadap matahari. #005 Environment wajib punya `safeZone` dan `groundY`.

**Kamera, subtitle, suara**
- #025 #012 Cek kepala, tangan, dan subtitle tidak terpotong di frame 9:16.
- #079 Posisi subtitle dipilih per adegan dan wajib menghitung warga serta orang lewat, bukan hanya tokoh utama dan `extras`.
- #028 Proyek cerita wajib punya blok `sound`.

**Teknis**
- #021 Satu engine. `preview.html` hasil build, jangan diedit. #006 Render memakai beberapa worker.
- #030 Hemat token: baca `catalog` dan `cues`, bukan `registry.json`, `timings.json`, atau source engine.
- #031 Validasi dulu dengan `npm run -s validate -- projects/<slug>` sebelum `snapshot`.
- #032 Opening TikTok/Reels: hindari `black` > 0,35 dtk di awal; buka langsung dengan visual + audio hook.
- #033 Pisahkan shot per world pack (`src/assets/packs/*/shots.js`), dukung `cast` multi-tokoh & `facing` (`front`/`side`/`back`), dan jalankan `npm run -s build-studio` agar `docs/PROMPT_AI.md` tidak basi.
- #072 Pilih satu jalur waktu: SRT (`start` di semua adegan) atau TTS (`text`, tanpa `start`, acting relatif `+0.4`).
- #075 Tokoh baru di `registry.json` wajib lolos `npm test`, `catalog`, dan `build-studio`. Ukuran kanvas tokoh lewat `fitCanvas` (2x), jangan diset manual: close-up jadi buram.
- #073 Nama pose, mood, dan `sceneProps` harus ada di `catalog`; jangan mengarang. #074 Tokoh kedua dalam frame memakai `extras`.

**Video HTML padi (engine 2.5D)**
- #057 Jeda narasi ElevenLabs dipadatkan (cut jeda > 0,35 dtk) sebelum timing. #058 Kata panjang di subtitle wajib auto-fit.
- #059 Mode "tanpa render": video sebagai HTML langsung (audio + timeline di browser). #060 Adegan malam wajib benar-benar gelap.
- #061 Pose lebar (membungkuk, menanam) butuh kanvas sprite lebih lebar (`SPRITE_SIZES`). #062 Cek tokoh di tepi frame 9:16.
- #063 Spasi subtitle wajib bertahan dari outline tebal. #064 Scene > 7 dtk dipecah jadi sub-shot.
- #065 Hewan penarik alat wajib ada pengendalinya. #066 Air sawah beriak + pantulan langit; ikatan bibit bukan jamur.

**Dunia three.js, hanya bila diminta (SKILL.md Workflow 4)**
- #035 Karakter 2D di 3D = boneka kertas (slab tipis + rim), bukan billboard. #036 Kontur tertutup: hindari RDP/bevel NaN.
- #037 InstancedMesh count dinamis: `frustumCulled = false`. #038 IK tandur: badan menunduk dulu agar tangan sampai lumpur.
- #039 Setiap objek wajib bayangan (cast + contact blob). #040 Tidak ada objek/padi menembus lantai, sawah, atau gubuk.
- #041 Light kit: rim di luar tinta, bayangan ungu, glow tetap berwarna (HDR), preset day/dusk/night. #042 QA three.js: hook `__advance`, screenshot, HUD tabrakan nol.
- #043 Bloom hitam = piksel NaN; sanitasi di shader. #044 Tidak ada gerak linear: `PoseBlender`, `keys()` + easing, `Spring`, squash.
- #045 #047 #050 Motion blur per bagian, panjang = kecepatan × shutter (default 0.012), tanpa ambang on/off.
- #046 Gaya karakter dipilih: `paper` / `3d` / `real`, satu kontrak rig. #048 Shading painterly: bayangan bergeser hue, tekstur prosedural kontras.
- #049 Jalan/idle/lari = klip Mixamo di-retarget + foot-lock. #051 Tanah tidak datar: satu fungsi tinggi untuk mesh dan `groundAt`.
- #052 Mode realistis: PBR + `NeutralToneMapping` (bukan ACES) + cahaya langit + GTAO, tanpa tinta. #053 Tekstur foto Poly Haven (CC0) tint sebagian.
- #054 Karakter realistis `darmo_real`: wajah sculpted, proporsi orang dewasa, rig sama. #055 Padi = rumpun anakan, daun melengkung terlipat, 3 varian.
- #056 Performa: `mergeRigMeshes` / `mergeStaticGroup`, governor kualitas adaptif; ukur `renderer.info` sebelum dan sesudah.
- #067 Film three.js: satu halaman = pratinjau HTML = sumber MP4. Simulasi dt tetap + `resetFilm()` + seeded random; revisi di HTML, render sekali (`render-three`).
- #068 Teks tidak boleh menutupi tokoh: kamera menjaga tokoh di zona bebas teks (lens shift + mundur, `frameForCaptions`), `caption_layout.js` memilih slot per kalimat, QA `__captionQA` harus 0. Kotak teks `width: max-content` (bukan dibatasi `left:50%`).
- #080 `camera.setViewOffset(1,1,…)` mengubah `camera.aspect` jadi 1 (tokoh terpotong/kebesaran di 9:16). Pakai ukuran stage: `setViewOffset(W, H, 0, shift*H, W, H)`. Film panjang: satu adegan per span narasi, film `segments` supaya seek cepat.
- #082 Penjelasan = visual, bukan hanya teks: tiap konsep yang dinarasikan (pola tanam, takaran, tahap) punya benda/sorotan/label 3D yang muncul tepat di kata narasinya. Kamera film menjaga tokoh muat lebar (≤70%) dan tinggi, dengan cut per kata (`shots`).
- #083 Benturan (pintu, crane, ember) dicek dengan `snapshot --at` rapat: bunyi harus jatuh di detik benda benar-benar bersentuhan. Teks dipindah (`caption`) bila menutupi titik kerja mesin.
- #084 Pratinjau HTML bisa bisu di penampil file aplikasi chat: `player.js` kini punya cadangan Web Audio. Saat mengirim pratinjau, kirim juga `voice.mp3` dan ingatkan tombol Putar.
- #085 Billboard tokoh membuang alpha di bawah 0,08: cahaya lembut yang lebar di rig 2D menjadi kubah bertepi keras. Buat glow kecil di dalam badan; cahaya besar dibuat di dunia (`life.halo`).
- #086 Tokoh yang harus melayang, terapung, atau turun: `freeHeight: true` di dunia, lalu `heroPosition` [x, y, z]. Kamera boleh diberi `start`/`end` agar berhenti sebelum adegan habis.
- #087 Pindah lapisan/scene jangan dipotong langsung: pakai `transitionIn` `kamera` (tempat sama), `turun`/`naik` (antarlapisan), `dissolve` (pindah tempat). `dissolve` di tempat yang sama membuat tokoh dobel.
- #088 Rata-rata dB menipu: musik "puncak" dan efek pendek bisa lebih keras dari narator. `make_soundtrack.py` kini meratakan musik dan efek; cek per detik dengan `--cek`.
- #089 `sceneProps` global `dark` (matahari padam), `snow` (salju dan es), `emissiveScale` (mati lampu) jalan di semua dunia: ubah suasana lewat ini, jangan membuat dunia versi malam atau beku. Dunia bawah tanah mengisi `snowFrom`.
- #090 Naskah: tanpa bagian "makna" yang menggurui untuk short; ganti dengan kejadian atau twist. Hook = kalimat judul.
- #091 Suara otomatis cerita panjang: `scripts/narrate.py` (satu tarikan per paragraf + SRT kata asli), bukan satu klip per adegan. Kilatan warna satu frame = nilai interpolasi meluap; `clamp` di shader.
- #092 Narasi otomatis terasa datar bila dibaca satu nada: beri `[mood]` dan `(jeda)` per kalimat di `narasi.txt` (lihat `scripts/narrate.py`). Ganti rekaman = simpan `timings.json` lama, lalu `scripts/retime.py` menggeser semua adegan. Batas suara gratis tetap ada; untuk emosi penuh pakai ElevenLabs (`ELEVENLABS.txt`).
- #093 Naskah untuk ElevenLabs: satu paragraf utuh tanpa enter; jeda lewat `...` dan tanda emosi.
- #094 Rekaman ElevenLabs tanpa SRT, naskah sama: `scripts/align.py` (cari waktu kata) → `srt_to_timings.py` → `retime.py`. Cocokkan awal frasa dengan jeda di `silencedetect`.
- #095 Naskah harus mengalir: tiap kalimat disambung sebab-akibat atau waktu (jadi, tapi, akibatnya, lalu, ternyata), bukan potongan fakta. Hook langsung menyebut tokoh, misi, dan bahayanya; tiap kejadian (mis. badan penyok) dijelaskan sebabnya sebelum terjadi.
- #096 Wujud tokoh harus cocok dengan tempatnya dan naskahnya: Bori di laut memakai `characterProps.bentuk: "selam"` (kaki bersirip, baling-baling; `kayuh` 0 berdiri, 1 berenang), bukan mata bor. Cek juga ikon di layar (penghitung kedalaman).
- #097 Tokoh menempel di tepi frame padahal `heroPosition` sudah digeser = posisinya dijepit `safeZone` dunia. Lebarkan `safeZone` untuk dunia yang luas atau `freeHeight`.
- #098 Kejutan jangan bocor: benda yang baru terungkap di kalimat berikutnya ditampilkan samar dulu (`samar: 1`, siluet gelap terbalik), baru jelas tepat di kata pengungkapnya. Berkas lampu harus keluar dari lampunya; mesh `glow` jangan digambar saat nilainya 0.
- #099 Naskah disetujui = kirim teks ElevenLabs dulu, versi Indonesia dan Inggris, satu paragraf tanpa enter (SKILL.md "Video baru" langkah 0).
- #100 Naskah "bagaimana jika": hook = pertanyaan judul, sebab-akibat jelas tetapi kata "karena" jangan diulang-ulang; penutup tetap di konteks cerita dan berupa pertanyaan ke penonton.
- #101 User minta render MP4 = video selesai: setelah MP4 dicek dan `npm test` lolos, gabungkan branch kerja ke `main` dan push (SKILL.md "Video baru" langkah 8).
- #102 Tanda emosi ElevenLabs di tiap kalimat membuat suara melompat-lompat, dan `[whispers]` dibaca harfiah. Pakai satu nada utama, maksimal 5-6 tanda, tanpa `[whispers]`.
- #103 Bukti kalimat harus terlihat sebagai perubahan: "bintang untuk pertama kalinya" berarti langit kota sebelumnya hampir tanpa bintang (`sceneProps.stars` 0..2). Hook "lenyap" = dua adegan berkamera sambung, tokoh hilang tepat di katanya.
- #104 Hewan: gerakkan lewat `maju` (meter), dan cek kamera khusus tidak masuk ke dalam mobil atau bunga (`snapshot --at`).
- #105 Suara makhluk dibuat dari nol dengan `scripts/make_roar.py` (sfx `auman*`), bukan rekaman film. "Pilihan suara" bisa berarti suara makhluknya, bukan narator: tanyakan bila ada dua arti.
- #106 Monster 3D yang berbagi beberapa dunia: tetapkan kontrak pose dan titik (`gorgara_kit.js`) dulu, lalu dunia dikerjakan bersamaan. `caption: "atas"` untuk close-up monster, karena penjaga wajah hanya mengenal tokoh 2D.
- #107 Laser/semburan harus tampak keluar dari DALAM mulut: pakai titik `tenggorok` (bukan ujung rahang `mulut`), kepala diarahkan ke sasaran, dan cahaya di pangkal kecil. Periksa detik pertama dari samping dan dari belakang dengan `--at`.
- #108 Subtitle tanpa kotak latar (pilihan pengguna, semua video): teks tebal, garis tepi gelap, dan bayangan halus di `tiktok_captions.js`. Jangan kembalikan kotaknya.
- #109 Bagian yang dipasang ke tokoh harus benda yang sama dengan hasil akhirnya, bukan pengganti kasar yang lalu bertukar. Perlihatkan ia terbentuk dulu (cahaya, lalu padat), baru menempel satu per satu (`rakit` di Gorgara).
- #110 Tokoh mengecil atau raksasa: pakai `characterProps.skala` / `extras[].props.skala` (dan `putar` untuk jatuh atau rebah), dunia lama dibesarkan lewat matriks + `far`, lalu hanya benda di dekat tokoh yang dimodel ulang. Air dan kaca: `draw(..., { kaca: 1 })`, bukan `glow`.
- #111 Cek gerak tanpa storyboard: `npm run -s assets -- <dunia> shot1,shot2 --di .1,.5,.9` menampilkan beberapa detik per shot.
- #112 Cek kesinambungan tempat sebelum storyboard: tulis di mana tokoh berada di tiap kalimat. Bila pindah tempat (lantai ke meja), perlihatkan cara ia sampai di sana; setelah jatuh, kejadian berikutnya tetap di lantai.
- #113 Jatuh harus punya patokan kecepatan (benda melesat ke atas, tokoh membesar), dan mendarat butuh 4 hal: bayangan di titik jatuh, badan memendek (`pipih`), debu (`kepul`), pantulan kecil. Kamera sedikit menunduk supaya lantai di bawah kaki terlihat; tokoh rebah menyamping selalu tampak melayang.
- #114 Setiap pindah tempat harus terlihat jalannya atau punya patokan yang sama di kedua sisi potongan (tepi lemari, kain, remah). Cek gambar 0,05 dtk sebelum dan sesudah tiap potongan.
- #115 Makhluk berkaki jangan pernah digeser atau diputar lewat `base` saja: kakinya terseret. Pakai `jalurTrex` (tapak ditanam di tanah, badan ikut) untuk jalan, belok, mundur, dan berputar. `tests/langkah_trex.test.mjs` mengukur geser tapak; periksa gerak dengan 8 gambar berurutan, bukan satu gambar diam.
- #116 Pratinjau harus ringan: ukuran gambar menyesuaikan perangkat, hanya 24 gambar per detik, dan semua dunia, teks, serta adegan disiapkan sebelum tombol Putar aktif (`siapkan` di `player.js`). Jangan membangun apa pun tepat saat adegan berganti.
- #117 Makan = menggigit LALU mengunyah: pakai pose `kunyah` (T-Rex dan bayi), kepala terangkat, sisa makanan di mulut mengecil per kunyahan. Rahang yang hanya terbuka lalu diam terlihat palsu.
- #118 Kabel, tali, atau pagar yang disentuh tokoh harus melengkung mengikuti badannya (`tekan` di `ladang_pagar`): kabel atas selalu lewat di atas kepala, kabel bawah di bawah dagu, dan wajah keluar di sela keduanya. Potongan adegan yang bersambung melanjutkan angka terakhir (`rusak` .43), bukan mengulang dari awal.
- #119 Suara hewan = rekaman hewan ASLI, bukan sintesis (keputusan user, 2026-12-27): pakai `scripts/suara_hewan.py` + `src/assets/suara` (singa, grizzly, ayam, anak ayam, babi). Tambahan baru hanya CC0/domain publik, dicatat di `SUMBER.md`; cari di Wikimedia Commons, jangan pakai Freesound otomatis (dilarang robots.txt-nya).
