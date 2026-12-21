# Skill Penyutradaraan: Akting, Potongan Gambar, Suara (Apixora)

> **WAJIB DIBACA** sebelum menulis `storyboard.json`. Model yang bagus tetap terasa seperti slideshow kalau bagian ini dilewati. Contoh jadi: `projects/penjaga-lampu-terakhir/storyboard.json`.

## 1. Gambar harus MENCERITAKAN kalimatnya
Buat tabel ini dulu, baru storyboard:

| Kalimat narasi | Apa yang TERLIHAT (bukan tokoh berdiri) | Ukuran shot |
|---|---|---|
| "tidak ada kapal yang lewat" | laut kosong, pantulan bulan | wide |
| "Seratus dua belas anak tangga" | Kakek menaiki tangga spiral | full, kamera mengikuti |
| "Rambutnya memutih" | wajah, rambut berubah di depan mata | close-up |
| "menemukan jalan pulang" | satu kunang-kunang hinggap di telapak | medium |

- **Satu gagasan = satu shot.** Kalimat berisi 3 gagasan butuh 2-3 shot.
- **Durasi shot 1,5-5 detik.** Video 2 menit = 30-40 shot. Lebih dari 6 detik hanya bila ada perubahan besar di dalamnya.
- **Jangan pakai komposisi yang sama dua kali berturut-turut.** Ganti ukuran (wide, medium, close) atau tempat.
- **Bagian akhir paling rawan monoton.** Penutup naratif harus tetap punya kejadian baru di tiap kalimat, bukan tokoh diam di depan latar yang sama.
- **3 detik pertama = hook visual + audio terkuat.** Untuk TikTok/Reels/Shorts, jangan buka dengan layar hitam > 0,35 detik (`black .25` maksimal atau langsung potong) dan beri pancingan suara/SFX di 0,3 detik pertama agar penonton tidak langsung *swipe*.

## 2. Akting: pose ke pose
`"acting": "22.6 soft_smile; 22.9 talk_open .5; 24.3 talk_heart .55 look=-.3"` (angka pose apa pun boleh ditimpa)
- `t` = detik absolut, ambil dari `npm run -s cues`. **Pose berubah 0,1-0,2 detik sebelum kata penting.**
- `src/engine/acting.js` otomatis memberi ancang-ancang, lewat sedikit, lalu mendarat. Urutannya: mata, kepala, badan, tangan.
- Shot dengan tokoh lebih dari 2 detik butuh minimal **satu perubahan pose**. Ayunan sinus bukan akting.
- `dur` 0,2-0,35 = kaget; 0,5-0,7 = normal; 1,0-1,4 = lelah atau sedih.
- Beri **tahan** (diam) setelah momen emosional. Tidak semua detik harus bergerak.
- Tambah pose baru di `ELDER_POSES` (angka, bukan gambar baru) supaya bisa dicampur dengan pose lain.
- Kaki berjalan mengikuti jarak tempuh, jadi atur kecepatan lewat `heroPosition`, bukan kecepatan kaki.

## 3. Kamera & transisi
- Default: **potong langsung.** `"transitionIn": "dissolve .5"` untuk lompatan waktu/tempat, `black` untuk babak baru, `white` untuk ledakan cahaya. Maksimal sepertiga dari semua shot.
- `"follow": true` = koordinat kamera relatif terhadap tokoh.
- Wide mendirikan tempat, close-up menyampaikan perasaan. Simpan close-up terdekat untuk puncak emosi.

## 4. Suara (`"sound"` di storyboard)
`npm run soundtrack -- projects/<slug>` membuat musik, suara alam, dan efek dari kode, lalu mencampurnya dengan narasi.
- Ganti `mood` musik di setiap babak, dan pakai **hening** tepat sebelum puncak.
- Setiap benturan yang terlihat harus terdengar (kaca, petir, korek, langkah), pada detik yang sama.
- Musik otomatis mengecil saat narator bicara. Skrip mencetak selisihnya; jaga narasi minimal 6 dB di atas musik.

## 5. Periksa sebelum bilang selesai
- [ ] `npm run snapshot`: tutup subtitle, apakah cerita masih terbaca dari gambar saja?
- [ ] Ada dua shot bersebelahan yang hampir sama? Ganti salah satunya.
- [ ] `npm run snapshot -- projects/<slug> --at 22.7,23.1,23.5,...`: apakah tokoh benar-benar berubah?
- [ ] Mata tokoh melihat ke hal yang sedang diceritakan?
