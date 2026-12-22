# Apixora Animation Studio: instructions for any AI agent

Read `SKILL.md` first and follow its "Baca hanya yang perlu" table. Do not read every guide or the engine source up front.

- Reuse shots, sets and poses: `npm run -s catalog`. Narration timing: `npm run -s cues -- projects/<slug>`.
- **New theme or place** (for example "futuristic village")? Read `knowledge/WORLD_DESIGN_SKILL.md` first. A world is one file (`npm run -s new-world -- <id> "Title"`), a character is one entry in `src/assets/characters/people.js`, props come from `src/assets/props/`.
- Look at assets before using them: `npm run -s assets -- properti`, `-- tokoh`, or `-- <world id>`.
- Choose one timing path, never mix them: SRT (every scene has `start`) or TTS (`text` per scene, no `start`).
- Validate before snapshot: `npm run -s validate -- projects/<slug>`, then `npm run -s snapshot -- projects/<slug>` and open the contact sheet.
- Ask before building new 3D environments/characters if not in `catalog`.
- Send the preview and wait for approval before rendering an MP4.
- After changing code or assets: `npm test`.
- After a fix, add one line to `knowledge/LESSONS_LEARNED.md`, run `npm run -s build-studio` if shots/poses/engine changed, then commit and push.
- First run on a new machine: `bash setup.sh`.
