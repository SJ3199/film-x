// Vercel Serverless Function — 影视聚合搜索后端
// 部署在海外节点，服务端直连采集站，绕过浏览器 CORS 限制。
// 路径：/api/search?q=关键词   →   { keyword, total, results }

const SOURCES = [{"key":"iqiyizyapi.com","name":"-爱奇艺-","api":"https://iqiyizyapi.com/api.php/provide/vod"},{"key":"dbzy.tv","name":"豆瓣资源","api":"https://caiji.dbzy5.com/api.php/provide/vod"},{"key":"mtzy.me","name":"茅台资源","api":"https://caiji.maotaizy.cc/api.php/provide/vod"},{"key":"wolongzyw.com","name":"卧龙资源","api":"https://wolongzyw.com/api.php/provide/vod"},{"key":"ikunzy.com","name":"iKun资源","api":"https://ikunzyapi.com/api.php/provide/vod"},{"key":"dyttzyapi.com","name":"电影天堂","api":"http://caiji.dyttzyapi.com/api.php/provide/vod"},{"key":"www.maoyanzy.com","name":"猫眼资源","api":"https://api.maoyanapi.top/api.php/provide/vod"},{"key":"cj.lzcaiji.com","name":"量子资源","api":"https://cj.lzcaiji.com/api.php/provide/vod"},{"key":"360zy.com","name":"360 资源","api":"https://360zyzz.com/api.php/provide/vod"},{"key":"jszyapi.com","name":"极速资源","api":"https://jszyapi.com/api.php/provide/vod"},{"key":"www.moduzy.net","name":"魔都资源","api":"https://www.mdzyapi.com/api.php/provide/vod"},{"key":"ffzyapi.com","name":"非凡资源","api":"https://api.ffzyapi.com/api.php/provide/vod"},{"key":"bfzy.tv","name":"暴风资源","api":"https://bfzyapi.com/api.php/provide/vod"},{"key":"zuida.xyz","name":"最大资源","api":"https://api.zuidapi.com/api.php/provide/vod"},{"key":"wujinzy.me","name":"无尽资源","api":"https://api.wujinapi.me/api.php/provide/vod"},{"key":"xinlangapi.com","name":"新浪资源","api":"https://api.xinlangapi.com/xinlangapi.php/provide/vod"},{"key":"api.wwzy.tv","name":"旺旺资源","api":"https://api.wwzy.tv/api.php/provide/vod"},{"key":"www.subozy.com","name":"速播资源","api":"https://subocaiji.com/api.php/provide/vod"},{"key":"jinyingzy.com","name":"金鹰点播","api":"https://jyzyapi.com/provide/vod/from/jinyingyun/at/json"},{"key":"p2100.net","name":"飘零资源","api":"https://p2100.net/api.php/provide/vod"},{"key":"api.ukuapi88.com","name":"U酷影视","api":"https://api.ukuapi88.com/api.php/provide/vod"},{"key":"api.guangsuapi.com","name":"光速资源","api":"https://api.guangsuapi.com/api.php/provide/vod"},{"key":"www.hongniuzy.com","name":"红牛资源","api":"https://www.hongniuzy2.com/api.php/provide/vod"},{"key":"caiji.moduapi.cc","name":"魔都动漫","api":"https://caiji.moduapi.cc/api.php/provide/vod"},{"key":"www.ryzyw.com","name":"如意资源","api":"https://cj.rycjapi.com/api.php/provide/vod"},{"key":"www.haohuazy.com","name":"豪华资源","api":"https://hhzyapi.com/api.php/provide/vod"}];

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36';

function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
}

// 从 vod_play_url 解析 m3u8 列表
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

// 单个源搜索
async function searchSource(src, keyword) {
  const url = `${src.api}?ac=videolist&wd=${encodeURIComponent(keyword)}`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 9000);
  try {
    const r = await fetch(url, { signal: ctrl.signal, headers: { 'User-Agent': UA, 'Accept': 'application/json' } });
    const data = await r.json();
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
  } catch (e) {
    return [];
  } finally { clearTimeout(timer); }
}

// 相关性评分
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

// 探测 m3u8 清晰度与延迟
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
    const kbps = bw.length ? Math.max(...bw) / 1000 : 0;
    return { quality, height, kbps, latency };
  } catch (e) {
    return { quality: '未知', height: 0, kbps: 0, latency: 9999 };
  } finally { clearTimeout(timer); }
}

module.exports = async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') { res.status(204).end(); return; }
  const keyword = (req.query.q || '').toString().trim();
  if (!keyword) { res.status(400).json({ error: 'empty keyword' }); return; }

  try {
    // 并发搜索所有源
    const batches = await Promise.all(SOURCES.map((s) => searchSource(s, keyword)));
    let raw = batches.flat();

    // 去重 + 相关性过滤
    const seen = new Set();
    const uniq = [];
    for (const it of raw) {
      if (!it.episodes.length) continue;
      const rel = relevance(it.title, keyword);
      if (rel < 40) continue;
      const key = it.title + '|' + it.source;
      if (seen.has(key)) continue;
      seen.add(key);
      it.rel = rel;
      uniq.push(it);
    }
    uniq.sort((a, b) => b.rel - a.rel);

    // 探测前 16 条清晰度
    const targets = uniq.slice(0, 16);
    await Promise.all(targets.map(async (it) => {
      const p = await probe(it.episodes[0]);
      it.quality = p.quality; it.height = p.height; it.kbps = p.kbps; it.latency = p.latency;
    }));
    uniq.forEach((it) => { if (!it.quality) { it.quality = '未知'; it.latency = 9999; } });

    const qScore = { '4K': 6, '1080P': 5, '720P': 4, '自适应': 3, '未知': 2 };
    uniq.sort((a, b) => (b.rel - a.rel) || ((qScore[b.quality] || 0) - (qScore[a.quality] || 0)) || (a.latency - b.latency) || (b.kbps - a.kbps));
    uniq.forEach((it) => delete it.rel);

    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');
    res.status(200).json({ keyword, total: uniq.length, results: uniq });
  } catch (e) {
    res.status(500).json({ error: String(e && e.message || e) });
  }
}
