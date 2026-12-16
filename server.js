// FILM-X 通用后端服务器（Node.js，零外部依赖）
// 本地运行：node server.js  → http://localhost:8901
// 也可部署到 Render / Railway / Cloud Run 等支持 Node 的平台（用 PORT 环境变量）
const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');

const SOURCES = require('./sources.json');
const PORT = process.env.PORT || 8901;
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36';
const ROOT = __dirname;

function parseEpisodes(vodPlayUrl) {
  if (!vodPlayUrl) return [];
  const parts = String(vodPlayUrl).split('$$$');
  let best = [];
  for (const part of parts) {
    const m = part.match(/(https?:\/\/[^"'\s#]+?\.m3u8[^"'\s#]*)/g) || [];
    if (m.length > best.length) best = m;
  }
  return [...new Set(best)].map((u) => u.replace(/^\$/, '').split('(')[0].trim());
}

async function fetchJSON(url, timeoutMs) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const r = await fetch(url, { signal: ctrl.signal, headers: { 'User-Agent': UA, 'Accept': 'application/json' } });
    return await r.json();
  } finally { clearTimeout(timer); }
}

async function searchSource(src, keyword) {
  const url = `${src.api}?ac=videolist&wd=${encodeURIComponent(keyword)}`;
  try {
    const data = await fetchJSON(url, 9000);
    const list = (data && data.list) || [];
    return list.map((it) => ({
      id: String(it.vod_id || ''),
      title: (it.vod_name || '').trim().replace(/\s+/g, ' '),
      poster: it.vod_pic || '',
      episodes: parseEpisodes(it.vod_play_url),
      source: src.key,
      sourceName: (src.name || '').replace(/^🎬/, ''),
      class: it.vod_class || '',
      typeName: it.type_name || '',
      year: (it.vod_year || '').match(/\d{4}/)?.[0] || '',
      desc: (it.vod_content || '').replace(/<[^>]+>/g, '').slice(0, 120),
    }));
  } catch (e) { return []; }
}

function relevance(title, keyword) {
  const t = (title || '').replace(/\s+/g, '').toLowerCase();
  const k = (keyword || '').replace(/\s+/g, '').toLowerCase();
  if (!t || !k) return 0;
  if (t === k) return 100;
  if (t.startsWith(k)) return 90 - (t.length - k.length);
  if (t.includes(k)) return 75 - (t.length - k.length);
  let hit = 0;
  for (const ch of k) if (t.includes(ch)) hit++;
  return hit / k.length >= 0.8 ? 50 : 0;
}

async function probe(url) {
  const t0 = Date.now();
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 6000);
  try {
    const r = await fetch(url, { signal: ctrl.signal, headers: { 'User-Agent': UA, Range: 'bytes=0-6000' } });
    const txt = (await r.text()).slice(0, 8000);
    const latency = Date.now() - t0;
    const res = [...txt.matchAll(/RESOLUTION=(\d+)x(\d+)/g)].map((m) => +m[2]);
    let quality = '未知', height = 0;
    if (res.length) { height = Math.max(...res); quality = height >= 2160 ? '4K' : height >= 1080 ? '1080P' : height >= 720 ? '720P' : `${height}P`; }
    else if (/EXT-X-STREAM-INF/.test(txt)) quality = '自适应';
    const bw = [...txt.matchAll(/BANDWIDTH=(\d+)/g)].map((m) => +m[1]);
    return { quality, height, kbps: bw.length ? Math.max(...bw) / 1000 : 0, latency };
  } catch (e) { return { quality: '未知', height: 0, kbps: 0, latency: 9999 }; }
  finally { clearTimeout(timer); }
}

async function handleSearch(keyword) {
  const batches = await Promise.all(SOURCES.map((s) => searchSource(s, keyword)));
  let raw = batches.flat();
  const seen = new Set();
  const uniq = [];
  for (const it of raw) {
    if (!it.episodes.length) continue;
    const rel = relevance(it.title, keyword);
    if (rel < 40) continue;
    const key = it.title + '|' + it.source;
    if (seen.has(key)) continue;
    seen.add(key); it.rel = rel; uniq.push(it);
  }
  uniq.sort((a, b) => b.rel - a.rel);
  const targets = uniq.slice(0, 16);
  await Promise.all(targets.map(async (it) => {
    const p = await probe(it.episodes[0]);
    it.quality = p.quality; it.height = p.height; it.kbps = p.kbps; it.latency = p.latency;
  }));
  uniq.forEach((it) => { if (!it.quality) { it.quality = '未知'; it.latency = 9999; } });
  const qScore = { '4K': 6, '1080P': 5, '720P': 4, '自适应': 3, '未知': 2 };
  uniq.sort((a, b) => (b.rel - a.rel) || ((qScore[b.quality] || 0) - (qScore[a.quality] || 0)) || (a.latency - b.latency) || (b.kbps - a.kbps));
  uniq.forEach((it) => delete it.rel);
  return { keyword, total: uniq.length, results: uniq };
}

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml' };

const server = http.createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
  if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }

  const urlObj = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = urlObj.pathname;

  if (pathname === '/api/search' || pathname === '/api/search/') {
    const keyword = (urlObj.searchParams.get('q') || '').trim();
    if (!keyword) { res.writeHead(400, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ error: 'empty keyword' })); return; }
    try {
      const data = await handleSearch(keyword);
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(data));
    } catch (e) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: String(e.message || e) }));
    }
    return;
  }
  if (pathname === '/api/health') { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end('{"ok":true}'); return; }

  // 静态文件
  let fp = pathname === '/' ? '/index.html' : pathname;
  // 防止路径穿越
  const full = path.normalize(path.join(ROOT, fp));
  if (!full.startsWith(ROOT)) { res.writeHead(403); res.end('forbidden'); return; }
  fs.readFile(full, (err, buf) => {
    if (err) { res.writeHead(404); res.end('not found'); return; }
    const ext = path.extname(full);
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    res.end(buf);
  });
});

server.listen(PORT, () => console.log(`FILM-X 后端已启动: http://localhost:${PORT}`));
