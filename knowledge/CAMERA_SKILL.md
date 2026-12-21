# Skill Pengambilan Kamera dalam Animasi 3D (Apixora Cinematography Guide)

> **WAJIB DIBACA OLEH SEMUA AI AGENT** sebelum menentukan sudut kamera, focal length, dan pergerakan kamera di `storyboard.json` maupun HTML Director Preview.

Pengambilan kamera dalam animasi 3D/2.5D menggabungkan prinsip sinematografi dunia nyata dengan kebebasan ruang virtual, sambil tetap mematuhi aturan psikologi visual agar penonton tidak pusing atau bingung.

---

## 1. Jenis Shot & Jarak Kamera (Framing)
- **Extreme Wide Shot (EWS):** Menunjukkan skala dunia atau lingkungan (*establishing shot* / pengenalan lokasi, misal tebing mercusuar, desa, atau kota).
- **Wide / Full Shot:** Memperlihatkan karakter secara utuh dari kepala sampai kaki beserta interaksi dengan sekitarnya. Cocok untuk adegan aksi, berjalan, atau koreografi.
- **Medium Shot (MS):** Memotong tubuh dari pinggang ke atas. Standar untuk adegan dialog agar bahasa tubuh dan gestur tangan tetap terbaca.
- **Close-Up (CU):** Fokus pada wajah. Digunakan untuk menekankan emosi karakter (air mata, senyum, ketegangan).
- **Extreme Close-Up (ECU):** Fokus pada detail spesifik (mata menyipit, korek menyala, 1 kunang-kunang, tetesan air) untuk membangun ketegangan atau keajaiban.

---

## 2. Pergerakan Kamera Virtual (Camera Moves)
- **Pan & Tilt:** Kamera diam di satu titik, hanya berputar kiri/kanan (*pan*) atau atas/bawah (*tilt*) untuk mengikuti aksi atau mengungkap elemen baru.
- **Dolly (Track In/Out):** Seluruh kamera bergerak maju/mundur sehingga tercipta efek kedalaman (*parallax*) nyata antara latar depan dan belakang (lebih sinematik daripada sekadar zoom datar).
- **Truck / Tracking:** Kamera bergerak menyamping sejajar dengan objek yang berjalan atau bergerak.
- **Orbit / Arc:** Kamera berputar melingkari karakter/objek untuk momen dramatis, klimaks, atau heroik.
- **Crane / Jib:** Kamera bergerak naik/turun secara vertikal untuk transisi skala kecil ke skala besar (atau sebaliknya).

---

## 3. Pengaturan Lensa & Optik (Focal Length & DoF)
Gunakan helper `lensToFov(mm)` di `src/engine/camera.js` (sensor 35mm full-frame ekuivalen, disesuaikan untuk framing vertikal 9:16):
- **Wide Lens (`18mm – 24mm`):** Sudut pandang lebar, perspektif dramatis — cocok untuk EWS, badai, atau aksi intens. **Hindari terlalu dekat dengan wajah** agar tidak terdistorsi.
- **Standard Lens (`35mm – 50mm`):** Paling mendekati mata manusia — natural untuk dialog, storytelling, dan *medium shot*.
- **Telephoto Lens (`85mm – 135mm+`):** Memampatkan latar belakang (*background compression*) — ideal untuk **Close-Up emosional** dan *time-lapse* matahari/bulan raksasa di belakang mercusuar.
- **Depth of Field (DoF):** Gunakan `aperture` rendah (`0.0–0.15`) untuk EWS/Wide agar dunia terlihat tajam, dan naikkan halus (`0.22–0.42`) hanya pada CU/ECU untuk mengarahkan fokus mata penonton.

---

## 4. Prinsip Animasi pada Gerakan Kamera
- **Ease In & Ease Out (WAJIB):** **JANGAN PERNAH** memakai interpolasi linear murni (`prog`). Selalu gunakan `easeInOutCubic(prog)` atau `easeOutQuint(prog)` agar kamera memulai dan berhenti dengan halus.
- **Camera Shake / Handheld Feel:** Tambahkan *organic multi-frequency shake* (`cameraShake(t, intensity)`) secara halus untuk kesan hidup, dan lebih kuat saat badai, petir, benturan, atau ketegangan.
- **Anticipation & Follow-Through:** Saat karakter mulai berjalan atau bergerak mendadak, kamera boleh sedikit tertinggal (*lag*) lalu mengejar dengan halus (*damped follow*).

---

## 5. Aturan Kontinuitas & Komposisi
- **Rule of Thirds:** Tempatkan subjek utama pada sepertiga kiri/kanan atau sepertiga atas/bawah frame (bukan selalu tepat di tengah mati) agar komposisi dinamis dan seimbang.
- **180-Degree Rule:** Dalam adegan dialog atau interaksi dua arah, jaga kamera tetap berada di satu sisi garis imajiner agar arah pandang karakter tidak terlihat tertukar.
- **Staging & Silhouette:** Pastikan sudut kamera membuat siluet karakter terbaca jelas dan tidak tertutup tiang/properti yang tidak perlu (*avoid tangents*).

## 6. Shot Breakdown per Kalimat (wajib, lihat LESSONS #030)
- Satu kalimat narasi = beberapa shot di `scene.shots[]`. Cut di kata kunci: `"at": {"word": "Tunai"}` (opsional `occurrence`, `lead`).
- Move yang tersedia di `evaluateCinematicCamera`:
  - `low_angle`, `high_angle`, `top_down`: sudut kekuatan, isolasi, dan insert benda di tanah.
  - `ots`, `two_shot`: dialog dan serah-terima benda.
  - `track_walk`: mengikuti aktor berjalan.
  - `path`: keyframe bebas, untuk tilt/push ke tangan.
- Pola dasar: establishing (EWS/high) → aksi (side/track/low) → detail (cutaway insert) → reaksi (CU/OTS). Jangan pakai move yang sama di dua shot berurutan.
- Fokus otomatis (`focusDist: 'auto'`) mengikuti jarak kamera ke subjek. Subjek dipilih dengan `cameraConfig.subject` (indeks aktor).
