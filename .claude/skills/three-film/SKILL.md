---
name: three-film
description: Shortcut to the repo skill for three.js films (toon or realistic world, Pak Darmo rigs): HTML preview with a scrubbable timeline, then MP4 for YouTube 16:9 or Shorts/Reels/TikTok 9:16. Use only when the user asks for three.js or continues an existing three.js project; every other video uses the 2.5D engine in the root SKILL.md.
---

Ikuti **`SKILL.md` → "Workflow 4: Film three.js"** dan **"Paket upload"** di root repo. Itulah satu-satunya sumber aturan, jadi jangan menyalin isinya ke sini.

Ringkas: salin `projects/darmo-puppet-test/` → atur `STEPS` → pratinjau `node scripts/build_html_short.mjs projects/<slug>` → revisi di HTML → QA (`__captionQA` ≈ 0, seek deterministik) → MP4 hanya bila diminta: `npm run -s render-three -- projects/<slug> --format 9x16|16x9`.
