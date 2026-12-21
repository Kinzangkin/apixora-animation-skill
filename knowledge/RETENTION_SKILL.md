# Retention Skill — Short Video yang Tidak Di-skip & Ditonton Sampai Habis

> Wajib dibaca bersama `CAMERA_SKILL.md` saat membuat storyboard TikTok / Reels / Shorts.
> Contoh implementasi lengkap: `projects/dompet-30-juta/` (lihat `RETENTION_PLAN.md`).

## 1. Detik 0–3 (Hook)
- **Frame pertama = thumbnail.** Wajah emosional close-up (85mm) + objek konflik (insert prop) + headline besar ≤5 kata. Tanpa fade-in, logo, atau "Halo guys". Pakai `overlay.instant: true`.
- **Kalimat pertama:** konflik + angka/objek spesifik ("Tiga puluh juta. Tunai."). Kalimatnya pendek-pendek.
- **Gerak + suara di 0:00:** camera shake ringan + SFX boom/whoosh. Cut pertama terjadi sebelum detik 4.

## 2. Detik 3–10 (Open Loop)
- Ajukan pertanyaan yang baru dijawab jauh kemudian ("…bukan uangnya, melainkan selembar kertas"). Perkuat dengan chip `overlay.tag`.

## 3. Badan Video (Re-hook Chain)
- Setiap 15–20 detik: jawab 1 misteri, lalu buka misteri baru (`overlay.tag`: "Siapa Pak Hadi?").
- Variasi shot setiap 3–8 detik (`cameraConfig.move` + `lensMm`), pergantian palet lighting di titik balik cerita.
- Pertanyaan ke penonton di tengah video (`overlay.hookText`: "Ambil atau balikin?") untuk memancing komentar.
- Setiap benda/aksi penting ditampilkan lewat insert prop (`overlay.insert`).

## 4. Klimaks & Ending
- Twist utama di ±75% durasi, lalu twist penutup kecil supaya penonton tidak keluar setelah twist utama.
- Satu kalimat pesan yang mudah dikutip/dibagikan.
- **Loop ending:** kalimat terakhir menggantung dan tersambung ke kalimat pertama. CTA cukup berupa teks di layar, tidak diucapkan, supaya loop tetap mulus.
- Progress bar (`storyboard.retention.progressBar`) membantu penonton merasa "tinggal sedikit lagi".
