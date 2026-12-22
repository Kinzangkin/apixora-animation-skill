# Apixora Animation Studio: instructions for any AI agent

Read `SKILL.md` first and follow its "Baca hanya yang perlu" table. Do not read every guide or the engine source up front.

- Reuse shots, sets and poses: `npm run -s catalog`. Narration timing: `npm run -s cues -- projects/<slug>`.
- **New theme or place** (for example "futuristic village")? Read `knowledge/WORLD_DESIGN_SKILL.md` first. A world is one file (`npm run -s new-world -- <id> "Title"`), a character is one entry in `src/assets/characters/people.js`, props come from `src/assets/props/`.
- **Every asset meets the "Standar detail" in `knowledge/MODELING_SKILL.md`,** even for a short request ("make a tree"): real parts, never spheres and boxes stuck together. If an existing prop is simpler than that, improve its function.
- Look at assets before using them: `npm run -s assets -- properti`, `-- tokoh`, or `-- <world id>`.
- Choose one timing path, never mix them: SRT (every scene has `start`) or TTS (`text` per scene, no `start`).
- Validate before snapshot: `npm run -s validate -- projects/<slug>`, then `npm run -s snapshot -- projects/<slug>` and open the contact sheet.
- Ask before building new 3D environments/characters if not in `catalog`.
- Send the preview and wait for approval before rendering an MP4.
- After changing code or assets: `npm test`.
- After a fix, add one line to `knowledge/LESSONS_LEARNED.md`, run `npm run -s build-studio` if shots/poses/engine changed, then commit and push.
- First run on a new machine: `bash setup.sh`.

## Approved visual direction (decided by the user, 2026-12-22)
- **The 2.5D engine is the main engine for every new video:** 3D worlds with surface textures and corner shadows, 2D illustrated characters. Do not ask which engine to use.
- **three.js** (`src/three/*`, SKILL.md Workflow 4) stays available. Use it only when the user asks for three.js, or when continuing an existing three.js project such as `projects/darmo-puppet-test`; then reuse its assets, never rebuild them.
- Any format from one storyboard: `"format": "16:9"` or `--format 16:9` (also `1:1`, `4:5`; default `9:16`).
- Captions place themselves away from the characters. If the snapshot reports "teks menutupi wajah", fix that scene.
- Commits are authored as the repo owner (Kinzangkin); the AI is a co-author.
