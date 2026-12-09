# Egypt 3D — 吉萨金字塔群

Vite + three.js (0.160.0, 直接从 npm 安装，不依赖 Fork) 的可交互 3D 场景，部署在 Vercel。

## 内容
- 吉萨三大金字塔、狮身人面像、列柱神庙、方尖碑、尼罗河与棕榈树
- 昼夜 / 日落光照滑块，自动循环
- 点击任意建筑弹出中文景点介绍
- 手机单指旋转、双指缩放 / 平移

## 本地运行
```bash
npm install
npm run dev
```

## 部署
Vercel 导入本仓库即可自动识别 Vite（build: `npm run build`，输出 `dist`）。
