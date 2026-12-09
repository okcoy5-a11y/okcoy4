# Copilot instructions

Follow `AGENTS.md` in the repo root. Summary:
- Vite + three.js 0.160.0, plain JavaScript (no React, no TypeScript).
- Scene: `src/main.js`. UI: `index.html`, `src/style.css`. Landmark text: `DATA` in `src/main.js`.
- Mobile-first performance; keep touch controls, tap-to-open panel and the time slider working.
- User-facing text in Simplified Chinese.
- Pushes to `main` auto-deploy to https://okcoy4.vercel.app; pull requests get Vercel preview URLs.
- `npm run build` must succeed.
