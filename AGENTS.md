# AGENTS.md — Egypt 3D (okcoy4)

Instructions for ANY AI coding agent (Codex, Claude Code, Cursor, Copilot, Gemini, Jules, Windsurf, Bolt, v0, Infinall, etc.).
给所有 AI 编程助手的统一说明。先读完本文件再改代码。

## What this is / 项目是什么
- Interactive 3D scene of the Giza plateau (pyramids, Sphinx, temple, obelisk, Nile, palms), day/night slider, tap-a-landmark info panel, full mobile touch.
- Live site: https://okcoy4.vercel.app
- Repo: https://github.com/okcoy5-a11y/okcoy4 (public)
- Stack: Vite 5 + three.js 0.160.0 (plain JavaScript, no React, no TypeScript).
- Deploy: Vercel is connected to this repo. Every push to `main` auto-deploys production. Every pull request gets its own preview URL.

## File map / 文件地图
| File | Purpose |
|---|---|
| `index.html` | Page skeleton: top bar, bottom dock (time slider, play, reset), info panel, intro overlay |
| `src/main.js` | Entire 3D scene: renderer, camera + OrbitControls, sky shader, stars, lights, ground dunes, all landmarks, day/night `setTime()`, landmark text `DATA`, raycast click handling, render loop |
| `src/style.css` | All UI styles (gold accent `#e0a85a`, dark navy `#0a0e1a`) |
| `public/llms.txt` | Machine-readable summary served at https://okcoy4.vercel.app/llms.txt |
| `vite.config.js`, `vercel.json`, `package.json` | Build config. Do not change unless the task requires it |

## Where to change things / 改哪里
- Landmark text (中文介绍): the `DATA` object in `src/main.js`. Keys: `khufu, khafre, menkaure, sphinx, obelisk, temple, nile`.
- Landmark position/size: search for the landmark variable (`khufu`, `khafre`, `menk`, `sphinx`, `ob`, `temple`, `nile`) and its `.position.set(...)`.
- Colours of sky / sun: the `COL` object in `src/main.js`.
- Lighting & day/night: function `setTime(hour)` in `src/main.js`.
- Camera start / zoom limits: `camera.position.set(...)` and `controls.*` near the top of `src/main.js`.
- UI look: `src/style.css`. UI text: `index.html`.

## Add a new clickable landmark / 新增可点击景点
1. Build a `THREE.Group` (or load a GLB into `public/models/`).
2. Call `shadowAll(group)`, set `group.position`, `scene.add(group)`.
3. Call `tag(group, 'yourKey')`.
4. Add `yourKey: { tag, t, s, d, m: [[label, value], ...] }` to `DATA`.
Click detection works automatically through `userData.key`.

## Rules / 规则
1. Keep it plain JS + three.js 0.160.0. Import addons from `three/addons/...`. Do not add React/R3F, TypeScript or a UI framework unless the owner asks.
2. Mobile first: must stay smooth on mid-range phones. Pixel ratio capped at 2, one shadow-casting light. Prefer shared materials and `InstancedMesh` for repeated objects.
3. Never break: touch rotate/zoom, tap-to-open panel (drag > 8px must not open it), the time slider.
4. Assets: put models/textures in `public/` and reference them as `/models/x.glb`. Only add assets with a licence that allows redistribution (CC0 preferred). Record source + licence in `ASSETS.md`.
5. All user-facing text is Simplified Chinese.
6. Before committing, `npm run build` must succeed. No secrets, tokens or API keys in the repo.
7. Small, focused commits with clear messages. For big changes open a pull request so the Vercel preview can be checked first.

## Run locally
```bash
npm install
npm run dev     # http://localhost:5173
npm run build   # outputs dist/
```
