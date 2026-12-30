'use strict';
// OnlineFilmek forrásmodul — saját megvalósítás, önálló fájl.
// --- Saját segédfüggvények (minden modul önálló) ---
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';
const TIMEOUT = 9000;

async function httpGet(url, opts = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), opts.timeout || TIMEOUT);
  try {
    const res = await fetch(url, {
      method: opts.method || 'GET',
      body: opts.body,
      redirect: 'follow',
      signal: ctrl.signal,
      headers: Object.assign({ 'user-agent': UA, 'accept-language': 'hu,en;q=0.8' }, opts.headers || {}),
    });
    const text = await res.text();
    return { status: res.status, url: res.url, text, headers: res.headers };
  } catch (_) {
    return null;
  } finally { clearTimeout(timer); }
}

function decodeEntities(s) {
  return String(s || '')
    .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'")
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)));
}
function stripTags(s) { return decodeEntities(String(s || '').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim(); }

// Ékezet- és írásjel-mentes, kisbetűs normalizálás címegyeztetéshez.
function norm(s) {
  return decodeEntities(String(s || ''))
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/&/g, ' es ')
    .replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ');
}
const NOISE = new Set(['fhd','hd','uhd','4k','2k','1080p','720p','480p','bluray','webrip','web','dl','x264','x265','h264','mkv','mp4','online','teljes','film','filmek','magyarul','szinkronos','feliratos','evad','epizod','resz','sorozat','mese','mesek','repack','hun','eng','voice','aac','ac3']);
function cleanTitle(s) {
  const toks = norm(s).split(' ').filter(t => t && !NOISE.has(t) && !/^(19|20)\d\d$/.test(t));
  return toks.join(' ');
}
// Pontos egyezés, vagy a jelölt a keresett cím részhalmaza (pl. névelő nélkül),
// illetve a keresett cím a jelölt eleje alcím-elválasztóval.
function titleMatches(candidate, meta) {
  const cand = cleanTitle(candidate);
  if (!cand) return false;
  for (const raw of [meta.hungarianTitle, meta.englishTitle]) {
    if (!raw) continue;
    const want = cleanTitle(raw);
    if (!want) continue;
    if (cand === want) return true;
    const ct = cand.split(' '), wt = want.split(' ');
    if (ct.length >= 2 && ct.every(t => wt.includes(t)) && wt.length - ct.length <= 1) return true;
    if (wt.length >= 2 && wt.every(t => ct.includes(t)) && ct.length - wt.length <= 0) return true;
  }
  return false;
}
function yearsIn(s) {
  const out = [];
  for (const m of String(s || '').matchAll(/\b(19\d\d|20[0-3]\d)\b/g)) out.push(m[1]);
  return out;
}
// Filmnél: ha van évszám-jel és egyik sem a keresett, elutasítjuk.
function yearOk(texts, meta) {
  if (!meta.year) return true;
  const ys = texts.flatMap(yearsIn);
  if (!ys.length) return true;
  return ys.includes(String(meta.year));
}
function displayTitle(meta, foundTitle) {
  const base = (foundTitle && stripTags(foundTitle)) || meta.hungarianTitle || meta.englishTitle || '';
  const clean = base.replace(/\s*\(?(?:FHD|HD|UHD|4K)\)?\s*$/gi, '').replace(/\s*\((?:FHD|HD|UHD|4K)\)\s*/gi, ' ').trim();
  if (meta.type === 'series' && meta.season != null && meta.episode != null)
    return `${clean}${meta.year ? ` (${meta.year})` : ''} S${String(meta.season).padStart(2,'0')}E${String(meta.episode).padStart(2,'0')}`;
  return meta.year && !clean.includes(String(meta.year)) ? `${clean} (${meta.year})` : clean;
}
function iframeSrcs(html, base) {
  const out = [];
  for (const m of String(html || '').matchAll(/<(?:iframe|embed)[^>]+src=["']([^"']+)["']/gi)) {
    try { out.push(new URL(decodeEntities(m[1]), base).href); } catch (_) {}
  }
  return [...new Set(out)];
}
function directMedia(html) {
  const out = [];
  const text = decodeEntities(String(html || '').replace(/\\\//g, '/'));
  for (const m of text.matchAll(/https?:\/\/[^\s"'<>]+\.(?:mp4|m3u8)(?:\?[^\s"'<>]*)?/gi)) out.push(m[0]);
  return [...new Set(out)];
}

// --- Beágyazott lejátszók feloldása saját kóddal ---
// Videa: a lejátszóoldal _xt értékéből származtatott kulccsal kérjük az XML-t;
// a válasz base64 + RC4 kódolású lehet. A videa.hu egyes címekről nem érhető
// el, ezért a videakid.hu tükröt is megpróbáljuk.
async function resolveVidea(code, referer) {
  let fallbackTitle = '';
  for (const host of ['videakid.hu', 'videa.hu']) {
    try {
      const page = await httpGet(`https://${host}/player?v=${encodeURIComponent(code)}`, { headers: { referer: referer || 'https://videa.hu/' } });
      if (!page || page.status !== 200) continue;
      const title = stripTags((page.text.match(/<title>([^<]*)<\/title>/i) || [])[1] || '');
      const xt = (page.text.match(/var _xt = "([^"]+)"/) || [])[1];
      if (!xt || xt.length < 64) { if (title) fallbackTitle = title; continue; }
      const KEY = 'xHb0ZvME5q8CBcoQi6AngerDu3FGO9fkUlwPmLVY_RTzj2hJIS4NasXWKy1td7p';
      const d = xt.slice(0, 32), u = xt.slice(32, 64);
      let m = '';
      for (let i = 0; i < d.length; i++) m += u.charAt(i - (KEY.indexOf(d.charAt(i)) - 31));
      const rnd = Math.random().toString(36).slice(2, 10).padEnd(8, 'x');
      const xmlRes = await httpGet(
        `https://${host}/player/xml?v=${encodeURIComponent(code)}&_s=${rnd}&_t=${encodeURIComponent(m.slice(0, 16))}&start=0`,
        { headers: { referer: `https://${host}/player?v=${code}` } });
      if (!xmlRes || xmlRes.status !== 200) { if (title) fallbackTitle = title; continue; }
      let xml = xmlRes.text;
      if (!xml.trim().startsWith('<')) {
        const xs = xmlRes.headers.get('x-videa-xs') || '';
        xml = rc4(Buffer.from(xml.trim(), 'base64'), Buffer.from(m.slice(16, 32) + rnd + xs, 'utf8')).toString('utf8');
      }
      if (/<error[\s>]/.test(xml)) { if (title) fallbackTitle = title; continue; }
      const hashes = {};
      for (const hm of xml.matchAll(/<hash_value_([^>]+)>([^<]+)<\/hash_value_/g)) hashes[hm[1]] = hm[2];
      const urls = [];
      for (const sm of xml.matchAll(/<video_source[^>]*name="([^"]*)"[^>]*(?:exp="(\d+)")?[^>]*>([^<]+)<\/video_source>/g)) {
        let src = decodeEntities(sm[3]).trim();
        if (src.startsWith('//')) src = 'https:' + src;
        const exp = sm[2] || (xml.match(/<video_sources[^>]*exp="(\d+)"/) || [])[1];
        if (hashes[sm[1]] && exp) src += `?md5=${hashes[sm[1]]}&expires=${exp}`;
        urls.push({ src, h: parseInt((sm[1].match(/(\d{3,4})/) || [])[1], 10) || 0 });
      }
      urls.sort((a, b) => b.h - a.h);
      const sortedUrls = urls.map(x => x.src);
      const xmlTitle = stripTags((xml.match(/<title>([^<]*)<\/title>/) || [])[1] || '') || title;
      if (sortedUrls.length) return { title: xmlTitle, urls: sortedUrls };
      if (title) fallbackTitle = title;
    } catch (_) { /* következő tükör */ }
  }
  return { title: fallbackTitle, urls: [] };
}
function rc4(buf, key) {
  const S = Array.from({ length: 256 }, (_, i) => i);
  let j = 0;
  for (let i = 0; i < 256; i++) { j = (j + S[i] + key[i % key.length]) & 255; [S[i], S[j]] = [S[j], S[i]]; }
  let a = 0, b = 0;
  const out = Buffer.alloc(buf.length);
  for (let n = 0; n < buf.length; n++) {
    a = (a + 1) & 255; b = (b + S[a]) & 255; [S[a], S[b]] = [S[b], S[a]];
    out[n] = buf[n] ^ S[(S[a] + S[b]) & 255];
  }
  return out;
}
// OK.ru: a beágyazó oldal data-options JSON-ja tartalmazza a minőségeket.
async function resolveOkRu(id, referer) {
  const page = await httpGet(`https://ok.ru/videoembed/${id}`, { headers: { referer: referer || 'https://ok.ru/' } });
  if (!page || page.status !== 200) return { title: '', urls: [] };
  const attr = (page.text.match(/data-options="([^"]+)"/) || [])[1];
  if (!attr) return { title: '', urls: [] };
  try {
    const data = JSON.parse(decodeEntities(attr));
    const meta = data.flashvars && data.flashvars.metadata;
    const title = (meta && meta.movie && meta.movie.title) || '';
    const videos = (meta && meta.videos) || [];
    const rank = { full: 5, hd: 4, sd: 3, low: 2, lowest: 1, mobile: 0 };
    videos.sort((x, y) => (rank[y.name] || 0) - (rank[x.name] || 0));
    const urls = videos.map(v => v.url).filter(Boolean);
    if (meta && meta.hlsManifestUrl) urls.unshift(meta.hlsManifestUrl);
    return { title, urls: [...new Set(urls)].slice(0, 2) };
  } catch (_) { return { title: '', urls: [] }; }
}
// Indavideo: nyilvános JSON végpont adja a fájlokat és a tokeneket.
async function resolveIndavideo(id) {
  const res = await httpGet(`https://amfphp.indavideo.hu/SYm0json.php/player.playerHandler.getVideoData/${id}`);
  if (!res || res.status !== 200) return { title: '', urls: [] };
  try {
    const video = (JSON.parse(res.text) || {}).data || {};
    let files = [].concat(video.video_files || [], video.video_file ? [video.video_file] : []);
    files = [...new Set(files.filter(Boolean))];
    const urls = files.map(f => {
      const h = (f.match(/\.(\d{3,4})\.mp4/) || [])[1];
      const token = video.filesh && h ? video.filesh[h] : null;
      return token ? `${f}${f.includes('?') ? '&' : '?'}token=${token}` : f;
    });
    return { title: video.title || '', urls };
  } catch (_) { return { title: '', urls: [] }; }
}
// VOE: átirányító csonk -> tükördomain -> kódolt JSON (ROT13, jelölők,
// dupla base64, -3 eltolás, fordítás).
async function resolveVoe(url, referer) {
  let page = await httpGet(url, { headers: { referer: referer || 'https://voe.sx/' }, timeout: 12000 });
  if (!page) return { title: '', urls: [] };
  const mirror = (page.text.match(/window\.location\.href\s*=\s*'([^']+\/e\/[^']+)'/) || [])[1];
  if (mirror && !page.text.includes('application/json')) {
    page = null;
    for (let attempt = 0; attempt < 2 && !page; attempt++) {
      page = await httpGet(mirror, { headers: { referer: url }, timeout: 12000 });
      if (page && !page.text.includes('application/json')) page = null;
    }
    if (!page) return { title: '', urls: [] };
  }
  const blobMatch = page.text.match(/<script type="application\/json">\s*(\[.*?\])\s*<\/script>/s);
  if (!blobMatch) return { title: '', urls: directMedia(page.text) };
  try {
    let s = JSON.parse(blobMatch[1])[0];
    s = s.replace(/[a-zA-Z]/g, c => {
      const b = c <= 'Z' ? 65 : 97;
      return String.fromCharCode((c.charCodeAt(0) - b + 13) % 26 + b);
    });
    for (const sep of ['@$', '^^', '~@', '%?', '*~', '!!', '#&']) s = s.split(sep).join('_');
    s = s.replace(/_/g, '');
    const once = Buffer.from(s, 'base64').toString('latin1');
    const shifted = [...once].map(c => String.fromCharCode(c.charCodeAt(0) - 3)).join('');
    const cfg = JSON.parse(Buffer.from([...shifted].reverse().join(''), 'base64').toString('utf8'));
    const urls = [];
    if (cfg.source) urls.push(cfg.source);
    for (const f of cfg.fallback || []) if (f.file) urls.push(f.file);
    return { title: cfg.title || '', urls };
  } catch (_) { return { title: '', urls: [] }; }
}
// Egy beágyazott lejátszó URL feloldása szolgáltató szerint.
async function resolveEmbed(url, referer) {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, '');
    if (host === 'videa.hu' || host === 'videakid.hu') {
      const code = u.searchParams.get('v') || (u.pathname.match(/\/player\/v\/([^/?]+)/) || [])[1];
      if (code) return resolveVidea(code, referer);
    }
    if (host === 'ok.ru' || host === 'odnoklassniki.ru') {
      const id = (u.pathname.match(/\/(?:videoembed|video)\/(\d+)/) || [])[1];
      if (id) return resolveOkRu(id, referer);
    }
    if (host.endsWith('indavideo.hu')) {
      const id = (u.pathname.match(/\/player\/video\/([\da-f]+)/i) || [])[1] || u.searchParams.get('vID') || u.searchParams.get('vid');
      if (id) return resolveIndavideo(id);
    }
    if (host === 'voe.sx' || /\/e\/[a-z0-9]{8,}$/i.test(u.pathname)) {
      return resolveVoe(url, referer);
    }
    // Ismeretlen lejátszó: közvetlen médiafájl keresése az oldalban.
    const page = await httpGet(url, { headers: { referer: referer || url } });
    if (!page) return { title: '', urls: [] };
    const title = stripTags((page.text.match(/<title>([^<]*)<\/title>/i) || [])[1] || '');
    const nested = iframeSrcs(page.text, url).filter(x => x !== url);
    for (const n of nested.slice(0, 3)) {
      const r = await resolveEmbed(n, url);
      if (r.urls.length) return r;
    }
    return { title, urls: directMedia(page.text) };
  } catch (_) { return { title: '', urls: [] }; }
}

// --- OnlineFilmek ---
// A forrás jelenleg halott, stemen (magyar IP) ellenőrizve 2026-12-30-án:
// - online-filmek.me/.co/.cc: lefoglalva, az alliance4creativity.com
//   "watch it legally" oldalára irányít; POST /kereses 404.
// - online-filmek.tv, onlinefilmek.it, online-filmek.im: DNS nem old fel.
// - filmpont.hu él, de csak adatlap-adatbázis: a filmoldalakon nincs
//   lejátszó/beágyazás, a /kereses pedig hirdetési sablont ad vissza
//   találatok nélkül.
// A filmpont.hu-t azért tartjuk meg egyedüli alapként, hogy ha a lejátszó
// vagy a kereső visszatér, a modul magától újra működjön; addig üres
// tömböt adunk vissza, gyorsan.
const BASES = ['https://www.filmpont.hu'];
const SOURCE_NAME = 'OnlineFilmek';

async function searchBase(base, query) {
  const body = new URLSearchParams({ mit: query, hol: 'Országosan' }).toString();
  const res = await httpGet(`${base}/kereses`, {
    method: 'POST', body, timeout: 5000,
    headers: { 'content-type': 'application/x-www-form-urlencoded', referer: `${base}/` },
  });
  if (!res || res.status !== 200) return [];
  const out = [];
  for (const m of res.text.matchAll(/<a[^>]+href=["']([^"']*\/(?:film|sorozat)\/[^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    out.push({ url: new URL(decodeEntities(m[1]), base).href, title: stripTags(m[2]) });
  }
  return out;
}
async function scrapeOnlineFilmek(meta) {
  try {
    if (!meta || (!meta.hungarianTitle && !meta.englishTitle)) return [];
    const queries = [...new Set([meta.hungarianTitle, meta.englishTitle].filter(Boolean))];
    const results = [];
    for (const base of BASES) {
      const hitLists = await Promise.all(queries.map(q => searchBase(base, q)));
      let hits = hitLists.flat();
      const seen = new Set();
      const candidates = hits.filter(h => {
        if (seen.has(h.url)) return false;
        seen.add(h.url);
        const slug = h.url.split('/').pop().replace(/_\d+$/, '').replace(/-/g, ' ');
        const isSeriesPath = h.url.includes('/sorozat/');
        if (meta.type === 'series' && !isSeriesPath && hits.some(x => x.url.includes('/sorozat/'))) return false;
        return titleMatches(h.title, meta) || titleMatches(slug, meta);
      });
      for (const cand of candidates.slice(0, 3)) {
        const page = await httpGet(cand.url, { timeout: 5000 });
        if (!page || page.status !== 200) continue;
        const pageTitle = stripTags((page.text.match(/<title>([^<]*)<\/title>/i) || [])[1] || '')
          .replace(/\s*\|\s*Online Filmek.*$/i, '').trim() || cand.title;
        if (meta.type !== 'series' && !yearOk([pageTitle, cand.url], meta)) continue;
        let embeds = iframeSrcs(page.text, cand.url);
        // Sorozatnál az epizódhivatkozást követjük, ha van ilyen.
        if (meta.type === 'series') {
          const epRe = new RegExp(`${meta.season}\\.\\s*évad[^<]*${meta.episode}\\.\\s*(?:epizód|rész)`, 'i');
          for (const m of page.text.matchAll(/<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
            if (epRe.test(stripTags(m[2]))) {
              const epPage = await httpGet(new URL(decodeEntities(m[1]), cand.url).href, { timeout: 5000 });
              if (epPage) embeds = iframeSrcs(epPage.text, epPage.url);
              break;
            }
          }
        }
        for (const embed of embeds.slice(0, 4)) {
          const resolved = await resolveEmbed(embed, cand.url);
          if (!resolved.urls.length) continue;
          if (meta.type !== 'series' && !yearOk([resolved.title], meta)) continue;
          for (const url of resolved.urls.slice(0, 2)) {
            results.push({ url, name: SOURCE_NAME, title: displayTitle(meta, pageTitle) });
          }
        }
      }
      if (results.length) break;
    }
    return dedupe(results);
  } catch (_) { return []; }
}
function dedupe(list) {
  const seen = new Set();
  return list.filter(x => x.url && !seen.has(x.url) && seen.add(x.url));
}
module.exports = { scrapeOnlineFilmek };
