'use strict';
// Sorozatok.net forrásmodul — saját megvalósítás, önálló fájl.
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
  return parseVoePage(page.text);
}
// Már letöltött VOE-oldal feldolgozása (újraletöltés nélkül).
function parseVoePage(text) {
  const blobMatch = String(text || '').match(/<script type="application\/json">\s*(\[.*?\])\s*<\/script>/s);
  if (!blobMatch) return { title: '', urls: directMedia(text) };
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

// --- Sorozatok.net ---
// A kereső nyilvános JSON-ja (/api/search.json) adja a sorozatokat,
// a csatornaoldal az epizódokat, a watch oldal beágyazása pedig egy
// köztes átirányítón (streambot) át a tényleges lejátszóra mutat.
const BASE = 'https://www.sorozatok.net';
const SOURCE_NAME = 'Sorozatok.net';

// Egyszerű sütitároló a lejátszó-lánchoz (a köztes token sütikhez kötött).
function makeJar() {
  const jar = new Map();
  return {
    header() { return [...jar.entries()].map(([k, v]) => `${k}=${v}`).join('; '); },
    store(headers) {
      const list = typeof headers.getSetCookie === 'function' ? headers.getSetCookie() : [];
      for (const c of list) {
        const pair = c.split(';')[0];
        const i = pair.indexOf('=');
        if (i > 0) jar.set(pair.slice(0, i).trim(), pair.slice(i + 1).trim());
      }
    },
  };
}
async function getWithJar(url, jar, referer) {
  const headers = {};
  if (jar.header()) headers.cookie = jar.header();
  if (referer) headers.referer = referer;
  const res = await httpGet(url, { headers, timeout: 12000 });
  if (res) jar.store(res.headers);
  return res;
}
// A köztes oldal csomagolt (packer) szkriptjeinek kicsomagolása eval nélkül.
function unpackScripts(html) {
  const out = [];
  const alphabet = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ+/';
  const convert = (d, e, f) => {
    const h = alphabet.slice(0, e), i2 = alphabet.slice(0, f);
    let j = d.split('').reverse().reduce((a, b, c) => (h.indexOf(b) !== -1 ? a + h.indexOf(b) * Math.pow(e, c) : a), 0);
    let k = '';
    while (j > 0) { k = i2[j % f] + k; j = (j - (j % f)) / f; }
    return k || '0';
  };
  for (const m of String(html || '').matchAll(/\}\("([A-Za-z0-9]+)",(\d+),"([^"]+)",(\d+),(\d+),(\d+)\)/g)) {
    const [, payload, , dict, offset, base] = m;
    let r = '';
    for (let i = 0; i < payload.length; i++) {
      let s = '';
      while (i < payload.length && payload[i] !== dict[+base]) { s += payload[i]; i++; }
      for (let j = 0; j < dict.length; j++) s = s.split(dict[j]).join(String(j));
      r += String.fromCharCode(parseInt(convert(s, +base, 10), 10) - +offset);
    }
    try { out.push(decodeURIComponent(escape(r))); } catch (_) { out.push(r); }
  }
  return out.join('\n');
}
// A go.php köztes oldalról a tényleges lejátszó címének feloldása.
async function resolveGoPage(goUrl, jar, referer) {
  const goPage = await getWithJar(goUrl, jar, referer);
  if (!goPage) return [];
  const unpacked = unpackScripts(goPage.text);
  const playMatch = (unpacked + goPage.text).match(/https?:\/\/[^\s"'<>]*videoplayback\.php\?hash=[a-f0-9]+/i)
    || (unpacked + goPage.text).match(/setAttribute\(["']src["'],\s*["']([^"']+)["']\)/i);
  if (!playMatch) return [];
  const playUrl = playMatch[1] && playMatch[1].startsWith('http') ? playMatch[1] : playMatch[0];
  const playPage = await getWithJar(playUrl, jar, goPage.url);
  if (!playPage) return [];
  // A lejátszóoldal jellemzően VOE felületre irányít; a letöltött oldal
  // ilyenkor már tartalmazza a kódolt JSON-t, nem töltjük le újra.
  if (playPage.text.includes('application/json')) return parseVoePage(playPage.text).urls;
  const finalUrl = playPage.url;
  if (/voe\.sx|\/e\/[a-z0-9]{8,}$/i.test(finalUrl)) {
    return (await resolveVoe(finalUrl, playUrl)).urls;
  }
  const r = await resolveEmbed(finalUrl, playUrl);
  return r.urls.length ? r.urls : directMedia(playPage.text);
}
// Gyors út: a csatornaoldal epizódhivatkozása data-id-t és watch-kulcsot
// is tartalmaz, ezekből a go.php közvetlenül hívható (watch- és
// embed-oldal letöltése nélkül; stemen ellenőrizve működik).
async function resolveEpisodeFast(id, key) {
  const jar = makeJar();
  return resolveGoPage(`https://sorozatok.net/go.php?id=${encodeURIComponent(id)}&key=${encodeURIComponent(key)}`, jar, BASE + '/');
}
async function resolveEpisode(watchUrl) {
  const jar = makeJar();
  const watch = await getWithJar(watchUrl, jar, BASE + '/');
  if (!watch || watch.status !== 200) return [];
  const embeds = iframeSrcs(watch.text, watchUrl);
  const urls = [];
  for (const embed of embeds.slice(0, 2)) {
    const embedPage = await getWithJar(embed, jar, watchUrl);
    if (!embedPage) continue;
    // Közvetlen lejátszó a beágyazásban?
    for (const inner of iframeSrcs(embedPage.text, embed)) {
      const r = await resolveEmbed(inner, embed);
      urls.push(...r.urls);
    }
    if (urls.length) continue;
    const goMatch = embedPage.text.match(/href=["']([^"']*go\.php[^"']*)["']/i);
    if (!goMatch) continue;
    const goUrl = new URL(decodeEntities(goMatch[1]), embed).href;
    urls.push(...await resolveGoPage(goUrl, jar, embed));
  }
  return [...new Set(urls)];
}
// A keresőindex (~266 KB, stemen ~1,7-2 mp) és a csatornaoldalak
// folyamaton belüli cache-e; enélkül a lánc a szerver 8 mp-es
// forrás-időkorlátjába ütközik. Az indexet betöltéskor előre kérjük.
let indexCache = { at: 0, shows: null, promise: null };
function loadIndex() {
  if (indexCache.shows && Date.now() - indexCache.at < 12 * 3600e3) return Promise.resolve(indexCache.shows);
  if (!indexCache.promise) {
    indexCache.promise = (async () => {
      const index = await httpGet(`${BASE}/api/search.json`, { timeout: 12000 });
      if (!index || index.status !== 200) { indexCache.promise = null; return null; }
      let shows;
      try { shows = JSON.parse(index.text); } catch (_) { indexCache.promise = null; return null; }
      indexCache = { at: Date.now(), shows, promise: null };
      return shows;
    })().catch(() => { indexCache.promise = null; return null; });
  }
  return indexCache.promise;
}
// Előtöltés csak szerveren (Node): a Nuvio bővítmény QuickJS
// futtatójában a fetch szinkron blokkol, így a betöltéskori
// indexletöltés minden keresést (filmeket is) lassítana, és lassú
// készüléken időkorlátba ütközhet. Ott az index az első sorozat-
// kereséskor töltődik le.
if (typeof process !== 'undefined' && process.versions && process.versions.node) {
  loadIndex();
}
const channelCache = new Map();
async function channelPage(url) {
  const hit = channelCache.get(url);
  if (hit && Date.now() - hit.at < 6 * 3600e3) return hit.text;
  const channel = await httpGet(url, { timeout: 12000 });
  if (!channel || channel.status !== 200) return null;
  channelCache.set(url, { at: Date.now(), text: channel.text });
  return channel.text;
}
async function scrapeSorozatokNet(meta) {
  try {
    if (!meta || meta.type !== 'series' || (!meta.hungarianTitle && !meta.englishTitle)) return [];
    const shows = await loadIndex();
    if (!shows) return [];
    const matches = shows.filter(s => {
      const nameOk = titleMatches(decodeEntities(s.cat_name || ''), meta)
        || titleMatches(decodeEntities(s.cat_eng || ''), meta);
      if (!nameOk) return false;
      if (meta.year && s.year && String(s.year) !== String(meta.year)) return false;
      return true;
    });
    const results = [];
    for (const show of matches.slice(0, 3)) {
      const channelText = await channelPage(`${BASE}/${show.url}-online`);
      if (!channelText) continue;
      const epRe = new RegExp(`(?:^|\\s)${meta.season}\\.\\s*Évad\\s+${meta.episode}\\.\\s*Epizód`, 'i');
      let watchUrl = null, epId = null, epKey = null;
      // Két horgony mutat az epizódra: a képes (data-id + title
      // attribútum) és a szöveges; mindkettőt elfogadjuk.
      for (const m of channelText.matchAll(/<a([^>]+)>([\s\S]*?)<\/a>/gi)) {
        const attrs = m[1];
        const href = (attrs.match(/href=["']([^"']*watch\.php\?v=([^"'&]+)[^"']*)["']/i) || []);
        if (!href[1]) continue;
        const titleAttr = decodeEntities((attrs.match(/title=["']([^"']*)["']/i) || [])[1] || '');
        if (!epRe.test(titleAttr) && !epRe.test(stripTags(m[2]))) continue;
        watchUrl = new URL(decodeEntities(href[1]), BASE).href;
        epKey = decodeEntities(href[2]);
        epId = (attrs.match(/data-id=["'](\d+)["']/) || [])[1] || null;
        if (epId) break;
      }
      if (!watchUrl) continue;
      let urls = [];
      if (epId && epKey) urls = await resolveEpisodeFast(epId, epKey).catch(() => []);
      if (!urls.length) urls = await resolveEpisode(watchUrl);
      const foundTitle = decodeEntities(show.cat_name || meta.hungarianTitle || '');
      for (const url of urls.slice(0, 3)) {
        results.push({ url, name: SOURCE_NAME, title: displayTitle(meta, foundTitle) });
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
module.exports = { scrapeSorozatokNet };
