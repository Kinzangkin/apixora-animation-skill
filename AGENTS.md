# AGENTS.md — Universal AI Agent Instructions (Apixora Animation Studio)

This repository is a **Zero-DB, model-agnostic 2.5D Animation Studio** designed to be operated by any AI coding agent (Antigravity, Claude Code, Codex, Cursor, OpenCode, etc.) on any cloud computer or local machine.

## Mandatory Pre-Flight Checklist
Before generating any storyboard, modifying shaders, or creating new 3D/2D assets:
1. Read `SKILL.md` for the complete production workflow.
2. Read `knowledge/STYLE_GUIDE.md` for locked-in visual quality rules.
3. Read `knowledge/CAMERA_SKILL.md` for 3D cinematography rules (shot types, camera moves, focal length mm, Ease In/Out, Rule of Thirds, 180-Degree Rule) and reuse `src/engine/camera.js`.
4. Read `knowledge/MODELING_SKILL.md` before creating or editing any 3D model or character rig.
5. Read `knowledge/LESSONS_LEARNED.md` to avoid repeating previously fixed visual bugs.
6. Read `src/assets/registry.json` to **reuse existing modular assets** instead of coding from scratch.

## Quick Commands
- One-time cloud/local setup: `bash setup.sh`
- Build a short video (Voice Actor TTS + 1080×1920 MP4): `./scripts/build_short.sh projects/demo-city`
- **Look at every scene (required before saying done):** `npm run snapshot -- projects/<slug>`, then open `output/contact_sheet.jpg`
- Single-file preview for the user: `npm run build-preview -- projects/<slug> --standalone`
- Live browser preview: `npm run preview -- projects/demo-city`

## Mandatory Self-Improvement Protocol
Whenever the user reports a visual/layout/lighting/collision issue and you fix it:
1. Document the root cause and permanent prevention rule in `knowledge/LESSONS_LEARNED.md`.
2. If you added a new reusable asset, register it in `src/assets/registry.json`.
3. Commit and push the updated code + `knowledge/` files to GitHub so all future sessions and devices benefit automatically.
