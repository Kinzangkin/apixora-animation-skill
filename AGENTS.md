# AGENTS.md — Universal AI Agent Instructions (Apixora Animation Studio)

This repository is a **Zero-DB, model-agnostic 2.5D Animation Studio** designed to be operated by any AI coding agent (Antigravity, Claude Code, Codex, Cursor, OpenCode, etc.) on any cloud computer or local machine.

## Mandatory Pre-Flight Checklist
Before generating any storyboard, modifying shaders, or creating new 3D/2D assets:
1. Read `SKILL.md` for the complete production workflow.
2. Read `knowledge/STYLE_GUIDE.md` for locked-in visual quality rules.
3. Read `knowledge/CAMERA_SKILL.md` for 3D cinematography rules (shot types, camera moves, focal length mm, Ease In/Out, Rule of Thirds, 180-Degree Rule) and reuse `src/engine/camera.js`.
4. Read `knowledge/LESSONS_LEARNED.md` to avoid repeating previously fixed visual bugs.
5. Read `src/assets/registry.json` to **reuse existing modular assets** instead of coding from scratch (reuse → extend → create order in `knowledge/ASSET_LIBRARY.md`).

## Quick Commands
- One-time cloud/local setup: `bash setup.sh`
- Build a short video (Voice Actor TTS + 1080×1920 MP4): `./scripts/build_short.sh projects/demo-city`
- Live browser preview: `npm run preview -- projects/demo-city`

## Mandatory Self-Improvement Protocol
Whenever the user reports a visual/layout/lighting/collision issue and you fix it:
1. Document the root cause and permanent prevention rule in `knowledge/LESSONS_LEARNED.md`.
2. If you added a new reusable asset, register it in `src/assets/registry.json`.
3. Commit and push the updated code + `knowledge/` files to GitHub so all future sessions and devices benefit automatically.

## Approved Visual Direction (2026-12-22)
- The user approved the **three.js toon renderer + paper puppet characters** for new cartoon projects. Reuse `src/three/*` (`toon_kit.js`, `paper_puppet.js`, `light_kit.js`) and the `darmo_paper` / `paddy_toon` assets; never rebuild them from scratch. The old 2.5D WebGL engine stays for existing projects (e.g. `padi-subur`). See SKILL.md Workflow 4.
- Character style is selectable: `paper` (2.5D puppet) or `3d` (full 3D toon) via `createDarmo({ style })` on one shared rig contract (ask the user if unclear); the motion layer is mandatory — no linear motion (`src/three/motion.js`) and per-part motion blur on fast motion (`src/three/motion_blur.js`). See LESSONS #044–#046.
