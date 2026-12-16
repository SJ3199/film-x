# FILM-X · 交接文档（给接续开发的 AI）

> 这份文档是项目交接说明书。接手方请先读完本文，再看 `README.md` 与源码。
> 仓库：`https://github.com/SJ3199/film-x`　本地：`C:/Users/Administrator/WorkBuddy/2026-12-16-22-41-16/映画馆/`

---

## 🎯 当前开发目标（最高优先级，接手后第一件事）

**把这个项目部署上线，让用户能在公网真正搜索并播放影视。** 具体就是完成 Vercel 部署并验证在线搜索跑通。

- 用户**已经注册好 Vercel 账号**，就差本人用 GitHub 授权导入仓库这一步。
- 需要引导用户：打开 vercel.com → 用 GitHub 登录 → Add New → Project → 导入 `SJ3199/film-x` → Framework 选 Other → Deploy。
- 部署后**必须验证** `/api/search?q=三体` 在线返回真实结果，页面首页与播放正常。
- 用户此前愿意本人做浏览器授权操作，所以遇到需要登录授权的步骤，直接把清晰步骤给用户，不要卡在命令行里反复尝试。
- 部署成功后，GitHub Pages 的旧地址（`sj3199.github.io/film-house`）弃用，以 Vercel 地址为准。

> ⚠️ 这就是用户当下最想推进的事。请不要重新设计首页、改名或大改功能，先拿下上线。

---

## 📌 项目是什么

FILM-X：复古胶片风格的影视聚合搜索播放器。用户输入片名 → 自动并发搜 26 个采集站 → 按「相关性 → 清晰度 → 速度」优选 → 点开即 ArtPlayer + hls.js 纯净播放（无广告、无成人内容）。仅供个人学习，勿商用。

## ✅ 已完成

1. **首页视觉**：34 张 TMDB 经典电影剧照轮播，2 秒一次向左滑动；中间画面亮、两侧暗；圆角矩形、柔光融入黑底；字幕为细体小字；**无闪烁、无胶片孔洞、无多余文字**；大标题 `FILM-X`；**右上角无日期**；画面尽量大、贴边。
2. **播放交互**（参考 MoonTV 成熟方案）：加载动画、完整控件（进度/音量/倍速/画中画/设置）、默认音量 0.45、**手动全屏**（不自动全屏）。
3. **检索能力**：26 源并发、相关性过滤、m3u8 清晰度实测排序、分类筛选。
4. **后端 API**：`api/search.js`（Vercel Serverless）、`server.js`（通用 Node）；本地实测搜「三体」返回 24 条结果，含 1080P/720P、延迟、集数。

## 🔑 关键技术约束（务必遵守）

- **采集站 API 不带 CORS 头**：浏览器直连必被拦截，搜索**必须走后端代理**。GitHub Pages 纯静态部署的搜索不可用，不要用。
- **片源配置有两份**：`sources.json` 和 `api/search.js` 里内联的 `SOURCES` 数组，改动需两边同步。接口格式：苹果 CMS `?ac=videolist&wd=关键词`，返回 `list[]`，播放地址在 `vod_play_url`。
- 采集站是第三方灰色服务，稳定性由其决定，个别源失效属正常；无需为此重写架构。
- m3u8 直链 CORS 为 `*`，hls.js 可直接播放，视频流无需代理。

## 📁 文件结构

```
FILM-X/
├── api/search.js     # Vercel Serverless 搜索后端（CJS 导出 module.exports）
├── server.js         # 通用 Node 后端（本地/其他平台，默认端口 8901）
├── vercel.json       # Vercel 路由：/api/* → serverless，其余静态
├── package.json
├── index.html        # 首页结构
├── style.css         # 复古胶片视觉样式
├── app.js            # 主逻辑：轮播 / 搜索 / 播放器（顶部 FILMS 数组管剧照）
├── sources.js        # 前端采集源列表
├── sources.json      # 后端采集源列表
├── assets/           # 34 张经典电影剧照（TMDB backdrop）
├── README.md         # 部署说明
└── HANDOFF.md        # 本文档
```

## 🤝 协作约定

- 整个项目统一命名 **FILM-X**，不要再改回「映画馆」或「FILM HOUSE」。
- 首页视觉参数是用户反复调整确认过的，改动前先问用户。
- 遵守版权与法规，项目仅作个人学习用途。
