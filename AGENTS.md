# AGENTS.md — Egypt 3D (okcoy4)

Instructions for ANY AI coding agent (Codex, Claude Code, Cursor, Copilot, Gemini, Jules, Windsurf, Bolt, v0, Infinall, etc.).
给所有 AI 编程助手的统一说明。先读完本文件再改代码。

## What this is / 项目是什么
- Interactive 3D scene of the Giza plateau (pyramids, Sphinx, temple, obelisk, Nile, palms), day/night slider, tap-a-landmark info panel, full mobile touch.
- Live site: https://okcoy4.vercel.app
- Repo: https://github.com/okcoy5-a11y/okcoy4 (public)
- Stack: Vite 5 + three.js 0.160.0 (plain JavaScript, no React, no TypeScript).
- Deploy: Vercel is connected to this repo. Every push to `main` auto-deploys production. Every pull request gets its own preview URL.

## Owner workflow / 协作规则（最重要，先读这一节）

本仓库同时被多个 AI 编辑，为避免互相覆盖，规则如下：

| 角色 | 允许做什么 |
|---|---|
| **Google AI Studio (Gemini)** | 可以直接推送 `main`（它只能整包覆盖，没有别的办法） |
| **其他所有 AI（含 Infinall / Claude / Codex / Copilot）** | **禁止直接推 `main`**。必须新建分支 + 开 Pull Request，由仓库所有者点 Merge |

Any agent other than AI Studio MUST:
1. Create a branch, e.g. `agent/<short-task-name>`.
2. Commit the change there.
3. Open a pull request against `main` with a short description of what changed and why.
4. Stop. Do NOT merge. The owner reviews the Vercel preview URL and merges.

理由 / Why: `main` 只有一条线，谁后推谁覆盖。AI Studio 推送时是整包覆盖，不知道别人改了什么。走 PR 就能在合并前看到 diff 和预览，冲突也能当场发现。

### Backups / 备份
- Every known-good state is kept on a branch named `backup/<YYYY-MM-DD>-<source>-<short-sha>`.
- Current backups:
  - `backup/2026-12-10-gemini-5d33d1e` — AI Studio 精修版（修复尼美斯头巾、绯红日落、5 个视角预设）
- Before any large or risky change, create a new backup branch from the current `main` first. Never delete a backup branch.
- 恢复方法 / To restore: open a PR from the backup branch into `main`, or `git checkout main && git reset --hard <backup-branch>` locally.

## File map / 文件地图
| File | Purpose |
|---|---|
| `index.html` | Page skeleton: top bar, bottom dock (time slider, play, reset, camera presets), info panel, intro overlay |
| `src/main.js` | Entire 3D scene: renderer, camera + OrbitControls, sky shader, stars, lights, ground dunes, all landmarks, day/night `setTime()`, landmark text `DATA`, raycast click handling, render loop |
| `src/style.css` | All UI styles (gold accent `#e0a85a`, dark navy `#0a0e1a`) |
| `ASSETS.md` | Source + licence of every asset |
| `BRAIN.md`, `api/brain.js` | Optional orchestrator endpoint at `/api/brain`. Needs `LLM_API_KEY` etc. in Vercel env vars. Not required for the 3D scene |
| `public/llms.txt` | Machine-readable summary served at https://okcoy4.vercel.app/llms.txt |
| `vite.config.js`, `vercel.json`, `package.json` | Build config. Do not change unless the task requires it |

## Where to change things / 改哪里
- Landmark text (中文介绍): the `DATA` object in `src/main.js`. Keys: `khufu, khafre, menkaure, sphinx, obelisk, temple, nile`.
- Landmark position/size: search for the landmark variable (`khufu`, `khafre`, `menk`, `sphinx`, `ob`, `temple`, `nile`) and its `.position.set(...)`. Use `groundHeightAt(x, z)` for Y so nothing floats.
- Colours of sky / sun: the `COL` object in `src/main.js`.
- Lighting & day/night: function `setTime(hour)` in `src/main.js`.
- Camera presets (全景 / 狮身人面像 / 胡夫 / 神庙): the `CAM_PRESETS` object in `src/main.js`.
- Materials: the shared `mat*` constants (`matLimestone`, `matGranite`, `matNemes`, ...). Reuse them instead of creating new materials per mesh.
- UI look: `src/style.css`. UI text: `index.html`.

## Add a new clickable landmark / 新增可点击景点
1. Build a `THREE.Group` (or load a GLB into `public/models/`).
2. Call `shadowAll(group)`, set `group.position` using `groundHeightAt(x, z)` for Y, `scene.add(group)`.
3. Call `tag(group, 'yourKey')`.
4. Add `yourKey: { tag, t, s, d, m: [[label, value], ...] }` to `DATA`.
Click detection works automatically through `userData.key`.

## Rules / 规则
1. Keep it plain JS + three.js 0.160.0. Import addons from `three/addons/...`. Do not add React/R3F, TypeScript or a UI framework unless the owner asks.
2. Mobile first: must stay smooth on mid-range phones. Pixel ratio capped at 2, one shadow-casting light. Prefer shared materials and `InstancedMesh` for repeated objects. Keep the `isSoftwareGl` fallback.
3. Never break: touch rotate/zoom, tap-to-open panel (drag > 8px must not open it), the time slider, the camera preset buttons.
4. Assets: put models/textures in `public/` and reference them as `/models/x.glb` (absolute path, not `./`). Only add assets with a licence that allows redistribution (CC0 preferred). Record source + licence in `ASSETS.md`.
5. All user-facing text is Simplified Chinese. Do not leave dev notes in user-facing strings (e.g. no "已精修" inside a `DATA.tag`).
6. Before committing, `npm run build` must succeed. No secrets, tokens or API keys in the repo.
7. Small, focused commits with clear messages. One task per pull request.

## Run locally
```bash
npm install
npm run dev     # http://localhost:5173
npm run build   # outputs dist/
```
