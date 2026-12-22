# CLAUDE.md — Claude Code Instructions (Apixora Animation Studio)

Follow `SKILL.md` and `AGENTS.md` in this repository.

## Key Rules for Claude Code
- **Never regenerate the 3D/2D animation engine from scratch.** Reuse modular components listed in `src/assets/registry.json` and `src/engine/camera.js`, and drive new videos via `projects/<slug>/storyboard.json`. Follow the reuse → extend → create order in `knowledge/ASSET_LIBRARY.md`; every new asset is registered and pushed in the same session.
- **Always read `knowledge/STYLE_GUIDE.md`, `knowledge/CAMERA_SKILL.md`, and `knowledge/LESSONS_LEARNED.md`** before making visual or camera changes.
- **One-command render:** Run `./scripts/build_short.sh projects/<slug>` (or `bash setup.sh` first on a fresh cloud VM).
- **Self-improving memory:** After every user-requested visual fix succeeds, append the root cause and prevention rule to `knowledge/LESSONS_LEARNED.md` and commit/push to GitHub.
- **Approved style (2026-12-22):** the user approved the three.js toon renderer + paper puppet characters for new cartoon projects. Reuse `src/three/*` and the `darmo_paper` / `paddy_toon` assets (SKILL.md Workflow 4); never rebuild them from scratch.
