# Apixora Animation Studio: instructions for any AI agent

Read `SKILL.md` first and follow its "Baca hanya yang perlu" table. Do not read every guide or the engine source up front.

- Reuse shots, sets and poses: `npm run -s catalog`. Narration timing: `npm run -s cues -- projects/<slug>`.
- Look before saying done: `npm run -s snapshot -- projects/<slug>` and open the contact sheet.
- Send the preview and wait for approval before rendering an MP4.
- After a fix, add one line to `knowledge/LESSONS_LEARNED.md`, then commit and push.
- First run on a new machine: `bash setup.sh`.
