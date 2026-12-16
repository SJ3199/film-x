/* ============================================================
   FILM-X — 主逻辑
   1) 胶片轮播（经典电影剧照循环左滑 + 闪烁）
   2) 纯前端多源并发搜索（复刻 MoonTV 检索优势）
   3) MoonTV 式播放器（ArtPlayer + Hls，完整控件、加载动画、合理音量）
   ============================================================ */

'use strict';

/* ---------------- 首页：胶片轮播 ---------------- */
const FILMS = [
  { img: 'assets/dark-knight.jpg',  name: 'The Dark Knight',      year: 2008, line: 'Why so serious?' },
  { img: 'assets/matrix.jpg',       name: 'The Matrix',           year: 1999, line: 'There is no spoon' },
  { img: 'assets/forrest-gump.jpg', name: 'Forrest Gump',         year: 1994, line: 'Life is like a box of chocolates' },
  { img: 'assets/titanic.jpg',      name: 'Titanic',              year: 1997, line: 'You jump, I jump' },
  { img: 'assets/godfather.jpg',    name: 'The Godfather',        year: 1972, line: "I'm gonna make him an offer" },
  { img: 'assets/12angrymen.jpg',   name: '12 Angry Men',         year: 1957, line: 'Beyond a reasonable doubt' },
  { img: 'assets/shawshank.jpg',    name: 'Shawshank Redemption', year: 1994, line: 'Hope is a good thing' },
  { img: 'assets/prestige.jpg',     name: 'The Prestige',         year: 2006, line: 'Are you watching closely?' },
  { img: 'assets/pulp-fiction.jpg', name: 'Pulp Fiction',         year: 1994, line: 'Royale with cheese' },
  { img: 'assets/interstellar.jpg', name: 'Interstellar',         year: 2014, line: 'Mankind was born on Earth' },
  { img: 'assets/fight-club.jpg',   name: 'Fight Club',           year: 1999, line: 'The first rule is…' },
  { img: 'assets/memento.jpg',      name: 'Memento',              year: 2000, line: 'Memory can be unreliable' },
  { img: 'assets/amelie.jpg',       name: 'Amélie',               year: 2001, line: 'Follow your heart' },
  { img: 'assets/warofworlds.jpg',  name: 'War of the Worlds',    year: 2005, line: 'Nobody would have believed' },
  { img: 'assets/taxi-driver.jpg',  name: 'Taxi Driver',          year: 1976, line: 'You talkin’ to me?' },
  { img: 'assets/shining.jpg',      name: 'The Shining',          year: 1980, line: 'Here is Johnny' },
  { img: 'assets/inception.jpg',    name: 'Inception',            year: 2010, line: 'Your mind is the scene' },
  { img: 'assets/schindler2.jpg',   name: "Schindler's List",     year: 1993, line: 'One life saves the world' },
  { img: 'assets/goodfellas.jpg',   name: 'GoodFellas',           year: 1990, line: 'As far back as I can remember' },
  { img: 'assets/goodfellas2.jpg',  name: 'GoodFellas',           year: 1990, line: 'We did everything big' },
  { img: 'assets/schindler.jpg',    name: "Schindler's List",     year: 1993, line: 'If you save one life' },
  { img: 'assets/backtofuture.jpg', name: 'Back to the Future',   year: 1985, line: 'Great Scott!' },
  { img: 'assets/amelie2.jpg',      name: 'Amélie',               year: 2001, line: 'A little nothing' },
  { img: 'assets/terminator.jpg',   name: 'The Terminator',       year: 1984, line: "I'll be back" },
  { img: 'assets/godfather3.jpg',   name: 'The Dark Knight',      year: 2008, line: 'Some men just want to watch' },
  { img: 'assets/alien.jpg',        name: 'Alien',                year: 1979, line: 'In space no one can hear' },
  { img: 'assets/inception2.jpg',   name: 'Inception',            year: 2010, line: 'Dream within a dream' },
  { img: 'assets/starwars.jpg',     name: 'Star Wars',            year: 1977, line: 'May the Force be with you' },
  { img: 'assets/shawshank2.jpg',   name: 'Shawshank Redemption', year: 1994, line: 'Get busy living' },
  { img: 'assets/bladerunner.jpg',  name: 'Blade Runner',         year: 1982, line: 'All those moments will be lost' },
  { img: 'assets/pulp2.jpg',        name: 'Pulp Fiction',         year: 1994, line: 'We did everything big' },
  { img: 'assets/apocalypse.jpg',   name: 'Apocalypse Now',       year: 1979, line: 'I love the smell of napalm' },
  { img: 'assets/taxi2.jpg',        name: 'Taxi Driver',          year: 1976, line: 'Here is a good one' },
  { img: 'assets/avatar.jpg',       name: 'Avatar',               year: 2009, line: 'I see you' },
];

let strip, filmWrap, filmIndex = 0, filmTimer = null, frameW = 0;
const FRAME_MS = 2000; // 每 2 秒切换

function buildFilmstrip() {
  strip = document.getElementById('filmstrip');
  filmWrap = document.querySelector('.filmstrip-wrap');
  if (!strip) return;
  // 无缝循环：头部补最后 1 张（左预备），尾部补前 2 张（右侧进入缓冲）
  const n = FILMS.length;
  const seq = [FILMS[n - 1], ...FILMS, FILMS[0], FILMS[1]];
  strip.innerHTML = '';
  seq.forEach((f) => {
    const el = document.createElement('div');
    el.className = 'frame';
    el.innerHTML = `
      <div class="pic"><img src="${f.img}" alt="${f.name}" loading="lazy" onerror="this.parentNode.style.background='#241d12'"></div>
      <div class="caption">${f.line}</div>
    `;
    strip.appendChild(el);
  });
  // 关键：每帧宽度 = 视窗宽度的 1/3（一次显示 3 张）
  frameW = filmWrap.clientWidth / 3;
  strip.style.setProperty('--fw', frameW + 'px');
  strip.style.transition = 'none';
  filmIndex = 1; // seq[1]=FILMS[0] 位于中间位；seq[0]/seq[2] 为左右
  strip.style.transform = `translateX(${-(filmIndex - 1) * frameW}px)`;
  applyFrameClasses();
  filmTimer = setInterval(advanceFilm, FRAME_MS);
  window.addEventListener('resize', onFilmResize);
}

function onFilmResize() {
  if (!filmWrap || !strip) return;
  frameW = filmWrap.clientWidth / 3;
  strip.style.setProperty('--fw', frameW + 'px');
  strip.style.transition = 'none';
  strip.style.transform = `translateX(${-(filmIndex - 1) * frameW}px)`;
}

function applyFrameClasses() {
  const frames = strip.children;
  // 当前中间位的序列索引 = filmIndex + 1（因为 filmIndex 表示 "中心左边那张" 的起点... 见下）
  // 实际显示三张：seq[filmIndex], seq[filmIndex+1], seq[filmIndex+2]
  // 中间 = filmIndex+1
  const center = filmIndex + 1;
  for (let i = 0; i < frames.length; i++) {
    frames[i].classList.remove('center', 'side');
    if (i === center) frames[i].classList.add('center');
    else if (Math.abs(i - center) === 1) frames[i].classList.add('side');
  }
}

function advanceFilm() {
  const n = FILMS.length;
  // 整体左移一帧：画面外的下一张从右进入，最左一张出画
  filmIndex++;
  strip.style.transition = 'transform .6s cubic-bezier(.22,.61,.36,1)';
  strip.style.transform = `translateX(${-(filmIndex - 1) * frameW}px)`;
  // 走到尾部克隆区（filmIndex 达到 n+1，即中心落在 FILMS 末尾后）时瞬移回起点
  setTimeout(() => {
    if (filmIndex >= n + 1) {
      strip.style.transition = 'none';
      filmIndex = 1;
      strip.style.transform = `translateX(${-(filmIndex - 1) * frameW}px)`;
    }
    applyFrameClasses();
  }, 620);
}

/* ---------------- 页面切换 ---------------- */
const homePage = document.getElementById('homePage');
const resultPage = document.getElementById('resultPage');
const playerPage = document.getElementById('playerPage');

function showHome() {
  if (art) { try { art.destroy(); } catch(e){} art = null; }
  if (hls) { try { hls.destroy(); } catch(e){} hls = null; }
  playerPage.classList.add('hidden');
  resultPage.classList.add('hidden');
  homePage.style.display = '';
  homePage.classList.remove('hidden');
  if (!filmTimer) filmTimer = setInterval(advanceFilm, FRAME_MS);
}
function showResults() {
  homePage.style.display = 'none';
  homePage.classList.add('hidden');
  playerPage.classList.add('hidden');
  resultPage.classList.remove('hidden');
  if (filmTimer) { clearInterval(filmTimer); filmTimer = null; }
}

/* ---------------- 检索：纯前端多源并发 ---------------- */
const SOURCES = (window.FILM_SOURCES || []);
let allResults = [];       // 当前全部结果
let currentFilter = 'all'; // 分类筛选

function relevance(title, keyword) {
  const t = (title || '').replace(/\s+/g, '').toLowerCase();
  const k = (keyword || '').replace(/\s+/g, '').toLowerCase();
  if (!t || !k) return 0;
  if (t === k) return 100;
  if (t.startsWith(k)) return 90 - (t.length - k.length);
  if (t.includes(k)) return 75 - (t.length - k.length);
  // 关键词每个字都出现
  let hit = 0;
  for (const ch of k) if (t.includes(ch)) hit++;
  if (hit / k.length >= 0.8) return 50;
  return 0;
}

// 解析苹果CMS返回：从 vod_play_url 提取 m3u8
function parseEpisodes(vodPlayUrl) {
  if (!vodPlayUrl) return [];
  const parts = String(vodPlayUrl).split('$$$');
  let best = [];
  for (const part of parts) {
    const matches = part.match(/(https?:\/\/[^"'\s#]+?\.m3u8[^"'\s#]*)/g) || [];
    if (matches.length > best.length) best = matches;
  }
  return [...new Set(best)].map((u) => u.replace(/^\$/, '').split('(')[0].trim());
}

// 探测 m3u8 清晰度与延迟（限流：只探前若干条）
async function probeStream(url) {
  const t0 = performance.now();
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 6000);
  try {
    const r = await fetch(url, { signal: ctrl.signal, headers: { Range: 'bytes=0-4096' } });
    const txt = (await r.text()).slice(0, 8000);
    const latency = Math.round(performance.now() - t0);
    const res = [...txt.matchAll(/RESOLUTION=(\d+)x(\d+)/g)].map((m) => +m[2]);
    let quality = '未知', height = 0;
    if (res.length) { height = Math.max(...res); quality = height >= 2160 ? '4K' : height >= 1080 ? '1080P' : height >= 720 ? '720P' : `${height}P`; }
    else if (/EXT-X-STREAM-INF/.test(txt)) quality = '自适应';
    const bw = [...txt.matchAll(/BANDWIDTH=(\d+)/g)].map((m) => +m[1]);
    const kbps = bw.length ? Math.max(...bw) / 1000 : 0;
    return { quality, height, kbps, latency };
  } catch (e) {
    return { quality: '未知', height: 0, kbps: 0, latency: 9999 };
  } finally { clearTimeout(timer); }
}

// CORS 代理：采集站通常不带跨域头，浏览器直连会被拦截，这里用多个公共代理赛马兜底
const CORS_PROXIES = [
  { name: 'allorigins', build: (u) => `https://api.allorigins.win/get?url=${encodeURIComponent(u)}`, parse: (j) => { try { return JSON.parse(j.contents); } catch(e){ return null; } } },
  { name: 'codetabs',   build: (u) => `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(u)}`, parse: (j) => j },
  { name: 'corsproxy',  build: (u) => `https://corsproxy.io/?url=${encodeURIComponent(u)}`, parse: (j) => j },
];
let workingProxies = null; // 缓存探测到的可用代理

// 用某个代理拉取并解析 JSON
async function fetchViaProxy(proxy, targetUrl, timeoutMs) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const r = await fetch(proxy.build(targetUrl), { signal: ctrl.signal });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const txt = await r.text();
    let data;
    try { data = JSON.parse(txt); } catch(e) { throw new Error('bad json'); }
    const parsed = proxy.parse(data);
    if (!parsed || !Array.isArray(parsed.list)) throw new Error('no list');
    return parsed;
  } finally { clearTimeout(timer); }
}

// 探测可用代理（只做一次，结果缓存）
async function detectProxies() {
  if (workingProxies) return workingProxies;
  const test = 'https://iqiyizyapi.com/api.php/provide/vod?ac=videolist&wd=' + encodeURIComponent('三体');
  const results = await Promise.allSettled(CORS_PROXIES.map((p) => fetchViaProxy(p, test, 8000)));
  workingProxies = CORS_PROXIES.filter((p, i) => results[i].status === 'fulfilled' && results[i].value.list.length > 0);
  return workingProxies;
}

function normalizeList(data, src) {
  const list = (data && data.list) || [];
  return list.map((it) => ({
    id: String(it.vod_id || ''),
    title: (it.vod_name || '').trim().replace(/\s+/g, ' '),
    poster: it.vod_pic || '',
    episodes: parseEpisodes(it.vod_play_url),
    source: src.key,
    sourceName: src.name,
    class: it.vod_class || '',
    typeName: it.type_name || '',
    year: (it.vod_year || '').match(/\d{4}/)?.[0] || '',
    desc: (it.vod_content || '').replace(/<[^>]+>/g, '').slice(0, 120),
  }));
}

async function searchOneSource(src, keyword, proxies) {
  const url = `${src.api}?ac=videolist&wd=${encodeURIComponent(keyword)}`;
  // 1) 先尝试浏览器直连（部分采集站带 CORS 头，直连最快）
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 6000);
    const r = await fetch(url, { signal: ctrl.signal, headers: { 'Accept': 'application/json' } });
    clearTimeout(timer);
    if (r.ok) {
      const data = await r.json();
      if (data && Array.isArray(data.list)) return normalizeList(data, src);
    }
  } catch (e) { /* 直连失败，走代理 */ }

  // 2) 用可用代理赛马：谁先返回有效 list 就用谁
  if (proxies && proxies.length) {
    try {
      const winner = await Promise.any(proxies.map((p) => fetchViaProxy(p, url, 9000)));
      return normalizeList(winner, src);
    } catch (e) { /* 全部代理失败 */ }
  }
  return [];
}

async function doSearch() {
  const kw = document.getElementById('kw');
  const btn = document.getElementById('btn');
  const statusEl = document.getElementById('status');
  const keyword = kw.value.trim();
  if (!keyword) { kw.focus(); return; }

  showResults();
  document.getElementById('resultTitle').textContent = `「${keyword}」的放映结果`;
  btn.disabled = true; btn.textContent = '搜索中';
  statusEl.textContent = `正在检测网络通道…`;
  document.getElementById('progressTrack').style.display = 'block';
  document.getElementById('progressFill').style.width = '10%';
  document.getElementById('grid').innerHTML = '';
  document.getElementById('filterBar').innerHTML = '';
  allResults = [];

  try {
    let uniq = [];

    // ===== 通道 1：同源后端 API（Vercel / Node 部署时可用，无 CORS 问题）=====
    try {
      statusEl.textContent = '正在通过放映服务器搜索…';
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 30000);
      const r = await fetch(`/api/search?q=${encodeURIComponent(keyword)}`, { signal: ctrl.signal });
      clearTimeout(timer);
      if (r.ok) {
        const data = await r.json();
        if (Array.isArray(data.results) && data.results.length > 0) {
          uniq = data.results;
          document.getElementById('progressFill').style.width = '100%';
        }
      }
    } catch (e) { /* 无后端（纯静态托管），走前端通道 */ }

    // ===== 通道 2：纯前端直连 + CORS 代理（GitHub Pages 静态托管时用）=====
    if (uniq.length === 0) {
      const proxies = await detectProxies();
      statusEl.textContent = `正在并发搜索 ${SOURCES.length} 个片源${proxies.length ? '（代理通道 ' + proxies.length + ' 条）' : '（直连通道）'}…`;
      document.getElementById('progressFill').style.width = '20%';
      const batches = await Promise.allSettled(SOURCES.map((s) => searchOneSource(s, keyword, proxies)));
      let raw = [];
      batches.forEach((b) => { if (b.status === 'fulfilled') raw = raw.concat(b.value); });
      document.getElementById('progressFill').style.width = '55%';
      const seen = new Set();
      for (const it of raw) {
        if (!it.episodes.length) continue;
        const rel = relevance(it.title, keyword);
        if (rel < 40) continue;
        const key = it.title + '|' + it.source;
        if (seen.has(key)) continue;
        seen.add(key); it.rel = rel; uniq.push(it);
      }
      uniq.sort((a, b) => b.rel - a.rel);
      const probeTargets = uniq.slice(0, 18);
      await Promise.all(probeTargets.map(async (it) => {
        const p = await probeStream(it.episodes[0]);
        it.quality = p.quality; it.height = p.height; it.kbps = p.kbps; it.latency = p.latency;
      }));
      uniq.forEach((it) => { if (!it.quality) { it.quality = '未知'; it.latency = 9999; } });
      const qScore = { '4K': 6, '1080P': 5, '720P': 4, '自适应': 3, '未知': 2 };
      uniq.sort((a, b) => (b.rel - a.rel) || ((qScore[b.quality] || 0) - (qScore[a.quality] || 0)) || (a.latency - b.latency) || (b.kbps - a.kbps));
    }

    allResults = uniq;
    document.getElementById('progressFill').style.width = '100%';
    setTimeout(() => { document.getElementById('progressTrack').style.display = 'none'; }, 400);
    buildFilterBar();
    renderResults();
    if (uniq.length > 0) {
      statusEl.textContent = `共 ${uniq.length} 个相关片源，已按「相关性 → 清晰度 → 速度」优选（点击卡片即放映）：`;
    } else {
      statusEl.textContent = '暂时没有搜到相关片源。可能是采集站波动，请换个片名或稍后重试。';
    }
  } catch (e) {
    statusEl.textContent = '搜索出错：' + e.message;
    document.getElementById('progressTrack').style.display = 'none';
  } finally {
    btn.disabled = false; btn.textContent = '搜索';
  }
}

function buildFilterBar() {
  // 按类型归纳筛选标签
  const cats = new Map();
  allResults.forEach((it) => {
    const c = (it.class || it.typeName || '其他').split(',')[0].trim() || '其他';
    cats.set(c, (cats.get(c) || 0) + 1);
  });
  const bar = document.getElementById('filterBar');
  bar.innerHTML = '';
  const chips = [['all', `全部 ${allResults.length}`], ...[...cats.entries()].slice(0, 8).map(([c, n]) => [c, `${c} ${n}`])];
  chips.forEach(([val, label]) => {
    const b = document.createElement('button');
    b.className = 'filter-chip' + (val === currentFilter ? ' active' : '');
    b.textContent = label;
    b.onclick = () => { currentFilter = val; buildFilterBar(); renderResults(); };
    bar.appendChild(b);
  });
}

function renderResults() {
  const grid = document.getElementById('grid');
  grid.innerHTML = '';
  const list = currentFilter === 'all' ? allResults
    : allResults.filter((it) => (it.class || it.typeName || '其他').split(',')[0].trim() === currentFilter);
  list.forEach((it, idx) => {
    const card = document.createElement('div');
    card.className = 'card';
    card.onclick = () => openPlayer(it);
    const poster = /^https?:/.test(it.poster)
      ? `<img class="poster" src="${it.poster}" referrerpolicy="no-referrer" onerror="this.style.display='none'">`
      : `<div class="poster"></div>`;
    const qlabel = it.quality === '未知' ? '待探测' : it.quality;
    const qcls = it.quality === '1080P' || it.quality === '4K' ? 'q' : it.quality === '720P' ? 'q q720' : 'q qfail';
    const speed = it.latency && it.latency < 9999 ? `${it.latency}ms` : '-';
    card.innerHTML = `
      ${idx < 3 ? `<span class="rank">优选 ${idx + 1}</span>` : ''}
      ${poster}
      <div class="info">
        <div class="title">${esc(it.title)}</div>
        <div class="meta">${esc(it.year)} · ${esc((it.class || it.typeName || '').split(',')[0])} · ${it.episodes.length} 集</div>
        <div class="tags">
          <span class="tag ${qcls}">${qlabel}</span>
          <span class="tag src">${esc(it.sourceName)}</span>
          <span class="tag">${speed}</span>
        </div>
      </div>`;
    grid.appendChild(card);
  });
}

function esc(s) { return String(s || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

/* ---------------- 播放器：MoonTV 式（ArtPlayer 管理 m3u8） ---------------- */
let current = null, art = null, hls = null, curEp = 0;

function openPlayer(item) {
  current = item;
  curEp = 0;
  resultPage.classList.add('hidden');
  playerPage.classList.remove('hidden');
  document.getElementById('ptitle').textContent = item.title || '';
  document.getElementById('pmeta').innerHTML =
    `${esc(item.year)} · ${esc((item.class || item.typeName || '').split(',')[0])} · 共 ${item.episodes.length} 集<br>片源：${esc(item.sourceName)}`;
  renderEpisodes(item);
  playEpisode(0);
}

function closePlayer() {
  if (art) { try { art.destroy(); } catch (e) {} art = null; }
  if (hls) { try { hls.destroy(); } catch (e) {} hls = null; }
  playerPage.classList.add('hidden');
  resultPage.classList.remove('hidden');
}

function renderEpisodes(item) {
  const eps = item.episodes || [];
  const bar = document.getElementById('epsbar');
  bar.innerHTML = '';
  eps.slice(0, 200).forEach((url, i) => {
    const b = document.createElement('div');
    b.className = 'ep' + (i === 0 ? ' active' : '');
    b.textContent = i + 1;
    b.title = `第 ${i + 1} 集`;
    b.onclick = () => {
      document.querySelectorAll('.ep').forEach((e) => e.classList.remove('active'));
      b.classList.add('active');
      curEp = i;
      playEpisode(i);
    };
    bar.appendChild(b);
  });
}

function setLoading(title, stage) {
  const l = document.getElementById('playerLoading');
  if (title) document.getElementById('loadingTitle').textContent = title;
  if (stage) document.getElementById('loadingStage').textContent = stage;
  l.classList.remove('gone');
}
function hideLoading() {
  document.getElementById('playerLoading').classList.add('gone');
}

function playEpisode(i) {
  const url = current.episodes[i];
  if (!url) return;
  setLoading(current.title, `正在加载第 ${i + 1} 集…`);

  // 销毁旧实例
  if (art) { try { art.destroy(); } catch (e) {} art = null; }
  if (hls) { try { hls.destroy(); } catch (e) {} hls = null; }

  const container = document.getElementById('player');
  container.innerHTML = '';

  // 关键：像 MoonTV 一样，把 url 交给 ArtPlayer，由 customType.m3u8 管理 Hls，
  // 这样加载动画、进度条、音量、全屏等控件都完整可用。
  ArtPlayer.USE_RAF = true;
  art = new ArtPlayer({
    container,
    url,
    title: `${current.title} · 第${i + 1}集`,
    theme: '#f0b429',
    lang: 'zh-cn',
    volume: 0.45,          // 合理音量，不刺耳（MoonTV 默认 0.7）
    muted: false,
    autoplay: true,
    pip: true,
    setting: true,
    playbackRate: true,
    fullscreen: true,
    fullscreenWeb: true,   // 网页全屏按钮（不强制自动全屏）
    screenshot: true,
    hotkey: true,
    fastForward: true,
    lock: true,
    autoSize: false,
    autoMini: false,
    playsInline: true,
    mutex: true,
    moreVideoAttr: { crossOrigin: 'anonymous' },
    customType: {
      m3u8: function (video, url) {
        if (video.hls) video.hls.destroy();
        const _hls = new Hls({
          enableWorker: true,
          lowLatencyMode: true,
          maxBufferLength: 30,
          backBufferLength: 30,
          maxBufferSize: 60 * 1000 * 1000,
        });
        _hls.loadSource(url);
        _hls.attachMedia(video);
        video.hls = _hls;
        hls = _hls;
        _hls.on(Hls.Events.MANIFEST_PARSED, () => { hideLoading(); video.play().catch(() => {}); });
        _hls.on(Hls.Events.ERROR, (e, data) => {
          if (!data.fatal) return;
          if (data.type === Hls.ErrorTypes.NETWORK_ERROR) _hls.startLoad();
          else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) _hls.recoverMediaError();
          else setLoading(current.title, '片源暂时不可用，可切换其他集 or 返回换源');
        });
      },
    },
  });

  art.on('ready', () => hideLoading());
  art.on('video:canplay', () => hideLoading());
  art.on('error', () => setLoading(current.title, '加载失败，试试切换片源'));
  // 3 秒兜底：即使 hls 事件没触发也隐藏遮罩，避免一直转圈
  setTimeout(() => { if (art) hideLoading(); }, 3000);
}

/* ---------------- 初始化 ---------------- */
buildFilmstrip();

document.getElementById('btn').addEventListener('click', doSearch);
document.getElementById('kw').addEventListener('keydown', (e) => { if (e.key === 'Enter') doSearch(); });
