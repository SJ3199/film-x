# 映画馆 · FILM HOUSE

> 输入片名，自动搜遍高清源，按「相关性 → 清晰度 → 速度」优选，点开即纯净播放。无广告、无成人内容、无后端服务器。

一个纯前端的影视聚合搜索播放器。首页是复古胶片风格的经典电影剧照轮播，搜索时并发请求多个采集站并按清晰度与响应速度自动优选，播放采用 ArtPlayer + hls.js（与 MoonTV 同款方案），控件完整、加载有动画、音量适中、手动全屏。

## ✨ 特性

- 🎞️ **胶片首页**：17 张经典电影剧照，每 2 秒闪烁并向左滑动一轮（电影胶片质感）
- 🔍 **多源聚合**：并发搜索 26 个采集站，单个源失败不影响整体
- 🎯 **智能优选**：相关性过滤 → 清晰度实测（1080P/720P/4K）→ 响应速度 → 码率排序
- ▶️ **纯净播放**：ArtPlayer + hls.js，完整控件、加载动画、选集、倍速、画中画、手动全屏
- 🧹 **无广告无成人**：源头已过滤成人内容，播放器无贴片广告
- ☁️ **零后端**：纯静态页面，可直接部署到 GitHub Pages / Vercel / Netlify / Cloudflare Pages

## 🚀 在线部署（GitHub Pages）

### 方式一：GitHub Pages（推荐，免费）

1. 本仓库已是静态站点，无需构建。
2. 进入仓库 **Settings → Pages**。
3. Source 选择 **Deploy from a branch**，分支选 `main`，目录选 `/ (root)`，保存。
4. 等待几分钟，访问 `https://<你的用户名>.github.io/<仓库名>/` 即可。

### 方式二：Vercel / Netlify / Cloudflare Pages

导入本仓库，框架选 **Other / Static**，构建命令留空，输出目录填 `.` 或根目录，直接部署。

## 💻 本地运行

因为浏览器对 `file://` 协议有跨域限制，本地运行需要起一个静态服务器：

```bash
# Python
python -m http.server 8901

# 或 Node
npx serve .
```

然后浏览器打开 `http://localhost:8901`。

## ⚙️ 更换片源

编辑 `sources.js`，按以下格式增删采集站：

```js
window.FILM_SOURCES = [
  { "key": "源标识", "name": "显示名称", "api": "https://xxx/api.php/provide/vod" },
  ...
];
```

接口需兼容苹果 CMS `?ac=videolist&wd=关键词` 格式。

## 🎬 更换首页剧照

剧照位于 `assets/`，来自 [TMDB](https://www.themoviedb.org/) 的经典电影 backdrop。
在 `app.js` 顶部的 `FILMS` 数组中修改图片路径、片名、年份和台词即可。

## ⚠️ 说明

- 本项目仅聚合公开采集站的公开接口，自身不存储、不上传任何影视内容，仅供个人学习交流。
- 采集站为第三方服务，稳定性由其决定；个别源失效或跨域失败属正常现象，工具会自动尝试其他源。
- 请遵守当地法律法规，尊重影视版权。

## 📁 目录结构

```
映画馆/
├── index.html      # 页面结构
├── style.css       # 复古胶片视觉样式
├── app.js          # 轮播 / 搜索 / 播放器逻辑
├── sources.js      # 采集站列表
├── assets/         # 17 张经典电影剧照
└── README.md
```
