# Egypt 3D — 吉萨金字塔群

线上地址：**https://okcoy4.vercel.app**

Vite + three.js (0.160.0，npm 安装) 的可交互 3D 场景，部署在 Vercel。推送到 `main` 约 15 秒后自动上线。

## 内容
- 吉萨三大金字塔、狮身人面像、列柱神庙、方尖碑、尼罗河与棕榈树
- 昼夜 / 日落光照滑块，自动循环
- 点击任意建筑弹出中文景点介绍
- 手机单指旋转、双指缩放 / 平移

## 用任何 AI 编辑
所有 AI 先读 [`AGENTS.md`](./AGENTS.md)（文件地图、改哪里、规则）。

| 方式 | 入口 |
|---|---|
| 浏览器里直接改代码 | https://github.dev/okcoy5-a11y/okcoy4 |
| 在线运行 + 编辑 | https://stackblitz.com/github/okcoy5-a11y/okcoy4 |
| ChatGPT Codex / Claude Code / Cursor / Copilot / Gemini | 在该工具里授权 GitHub，选择仓库 `okcoy5-a11y/okcoy4` |
| 给 AI 看的摘要 | https://okcoy4.vercel.app/llms.txt |

## 本地运行
```bash
npm install
npm run dev
```

## 部署
Vercel 已连接本仓库（build: `npm run build`，输出 `dist`）。拉取请求会生成独立预览地址。
