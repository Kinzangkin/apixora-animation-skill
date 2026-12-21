# Apixora Animation Studio: instructions for any AI agent

Read `SKILL.md` first and follow its "Baca hanya yang perlu" table. Do not read every guide or the engine source up front.

- Reuse shots, sets and poses: `npm run -s catalog`. Narration timing: `npm run -s cues -- projects/<slug>`.
- Validate before snapshot: `npm run -s validate -- projects/<slug>`, then `npm run -s snapshot -- projects/<slug>` and open the contact sheet.
- Ask before building new 3D environments/characters if not in `catalog`.
- Send the preview and wait for approval before rendering an MP4.
- After a fix, add one line to `knowledge/LESSONS_LEARNED.md`, run `npm run -s build-studio` if shots/poses/engine changed, then commit and push.
- First run on a new machine: `bash setup.sh`.
