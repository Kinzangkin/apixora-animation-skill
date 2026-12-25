# CLAUDE.md

Follow `SKILL.md`; read other guides only when its table says so.

- **One engine.** Never write scenes, shaders or rigs inside `preview.html`; it is generated.
- **Look before you say done:** `npm run -s snapshot -- projects/<slug>`, then open the contact sheet once.
- **No long renders unasked.** Preview first, MP4 only when the user asks.
- **Save tokens, not quality:** use `catalog`, `cues`, `--shots`, and `grep` instead of reading whole files.
- **Approved style (decided by the user, 2026-12-22):** the 2.5D engine is the main engine for every new video. Do not ask which engine; reuse worlds, props and people from `catalog`.
- **Self-improving memory:** after every user-requested visual fix, add one line to `knowledge/LESSONS_LEARNED.md` (detail in `knowledge/arsip/LESSONS_DETAIL.md`), then commit and push.
- **three.js only on request,** or to continue an existing three.js project: follow SKILL.md Workflow 4 and reuse `src/three/*`.
- **Captions must never cover a character's face,** in any engine or format.
- **Commits belong to the user's GitHub account** (decided by the user, 2026-12-25). Before the first commit or merge of a session run: `git config author.name "Kinzangkin" && git config author.email "169122701+Kinzangkin@users.noreply.github.com"`.
