# FILM-X

> 输入片名，自动搜遍高清源，按「相关性 → 清晰度 → 速度」优选，点开即纯净播放。无广告、无成人内容。

复古胶片风格的影视聚合搜索播放器：并发搜索 26 个采集站、实测清晰度排序、ArtPlayer + hls.js 纯净播放（控件完整、加载动画、音量适中、手动全屏）。

## ⚠️ 为什么需要后端（重要）

采集站的 API **不带 CORS 头**，浏览器直接请求会被拦截。所以：

- **纯静态托管（GitHub Pages）**：只能用公共 CORS 代理兜底，命中率不稳定。
- **带后端的部署（推荐）**：服务端直连采集站，无 CORS 问题，稳定可用。✅

本项目已内置 Node 后端（`api/search.js` / `server.js`），**推荐部署到 Vercel**（免费）。

## 🚀 部署到 Vercel（推荐，免费，5 分钟）

### 方式一：网页一键导入（最简单）

1. 打开 [vercel.com](https://vercel.com)，用 GitHub 账号登录。
2. 点 **Add New → Project**，导入本仓库（当前名 `film-house`，项目名称 FILM-X）。
3. Framework 选 **Other**，构建命令留空，直接 **Deploy**。
4. 完成后得到一个 `https://xxx.vercel.app` 地址，即在线网站。
5. 之后每次 push 到 GitHub，Vercel 自动重新部署。

### 方式二：CLI 部署

```bash
npm i -g vercel
vercel login          # 浏览器授权一次
cd film-x
vercel --prod
```

Vercel 会自动识别 `api/search.js` 为 Serverless 函数、其余为静态文件（配置见 `vercel.json`）。

## 💻 其他免费/便宜平台

后端是标准 Node.js（零外部依赖），可部署到任何支持 Node 的平台：

- **Render**：New Web Service → 连 GitHub → Build `npm install`，Start `npm start`。免费层会休眠（首次访问稍慢）。
- **Railway**：连 GitHub 仓库，自动识别 Node，秒级部署。
- **Cloudflare Workers**：需把 `server.js` 稍作适配（用 `export default { fetch() }`）。
- **自己电脑/服务器**：`node server.js`，监听 `PORT`（默认 8901）。

## 🏠 本地运行

```bash
node server.js
# 浏览器打开 http://localhost:8901
```

## ⚙️ 自定义

- **片源**：编辑 `sources.json`（兼容苹果 CMS `?ac=videolist&wd=` 接口）。改完需同步 `api/search.js` 里内联的 `SOURCES` 数组。
- **首页剧照**：`assets/` 目录，来自 TMDB 经典电影 backdrop；在 `app.js` 顶部 `FILMS` 数组修改。

## ⚠️ 说明

本项目仅聚合公开采集站的公开接口，自身不存储任何影视内容，仅供个人学习交流。请遵守当地法律法规，尊重版权。

## 📁 目录结构

```
FILM-X/
├── api/search.js    # Vercel Serverless 搜索后端
├── server.js        # 通用 Node 后端（本地/其他平台）
├── vercel.json      # Vercel 路由配置
├── package.json
├── index.html / style.css / app.js / sources.js
├── sources.json     # 采集站列表（后端用）
└── assets/          # 34 张经典电影剧照
```
