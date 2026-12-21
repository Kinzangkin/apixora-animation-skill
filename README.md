# Apixora 2.5D Animation Studio (`apixora-animation-skill`)

Studio animasi **2.5D (3D Living Environment + 2D Illustrated Characters)** berbasis kode, **tanpa database**, dan **model-agnostic** untuk membuat video short vertikal **9:16 (TikTok, Instagram Reels, YouTube Shorts)** otomatis dari prompt naskah.

## Fitur Utama
- **Reusable Asset Code Library (`src/assets/`):** Komponen 3D environment, karakter 2D, NPC 2D ilustratif, preset pencahayaan, dan subtitle TikTok yang fleksibel & terus bertambah tanpa coding dari nol.
- **Sinematik WebGL2 2.5D Engine (`src/engine/`):** 16-tap Poisson soft shadows, *sun-facing 2D silhouette shadow casters*, *grounded dual-foot Contact AO*, *dynamic cylindrical 3D shading* pada karakter 2D, *GPU Depth of Field (Bokeh)*, dan *ACES + Vibrance/Contrast grading*.
- **Auto Voice Actor + Word-Synced Captions (`scripts/generate_voice.py`):** Menggunakan `edge-tts` gratis (suara Indonesia `id-ID-ArdiNeural` / `id-ID-GadisNeural` & Inggris) + otomatis menghitung durasi tiap scene dan timestamp per kata untuk *lip-sync* & subtitle TikTok.
- **Self-Improving AI Memory (`knowledge/LESSONS_LEARNED.md`):** Setiap revisi visual/bug yang berhasil diperbaiki dicatat ke GitHub agar semua AI Agent (Claude Code, Antigravity, Codex, Cursor, dll.) makin pintar di video berikutnya.

## Cara Pakai di Perangkat / Cloud Agent Mana Saja
```bash
git clone https://github.com/Kinzangkin/apixora-animation-skill.git
cd apixora-animation-skill
bash setup.sh

# Render video demo (otomatis generate suara voice actor + render 1080x1920 MP4)
./scripts/build_short.sh projects/demo-city
```

Lalu cukup beri prompt naskah ke AI Agent favoritmu (Claude Code / Antigravity / Cursor / Codex):
> *"Buatkan video short 25 detik di jalanan kota malam neon tentang tips produktivitas untuk programmer, pakai gaya hero jaket biru dan suara Ardi."*
