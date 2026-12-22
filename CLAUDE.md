# CLAUDE.md

Follow `SKILL.md`; read other guides only when its table says so.

- **One engine.** Never write scenes, shaders or rigs inside `preview.html`; it is generated.
- **Look before you say done:** `npm run -s snapshot -- projects/<slug>`, then open the contact sheet once.
- **No long renders unasked.** Preview first, MP4 only when the user asks.
- **Save tokens, not quality:** use `catalog`, `cues`, `--shots`, and `grep` instead of reading whole files.
- **Approved style (2026-12-22):** three.js toon/realistic world + paper/3D/detailed Pak Darmo (SKILL.md Workflow 4). Reuse `src/three/*`; never rebuild them from scratch.
- **Self-improving memory:** after every user-requested visual fix, add one line to `knowledge/LESSONS_LEARNED.md` (detail in `knowledge/arsip/LESSONS_DETAIL.md`), then commit and push.
- **Film three.js:** follow `.claude/skills/three-film/SKILL.md`: preview the HTML for every revision, render MP4 only when asked; captions must never cover the character.
