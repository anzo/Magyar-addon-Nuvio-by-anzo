// Filmezek (filmezek.com) forrás — saját megvalósítás.
// Működés: a keresőmező nyilvános autocomplete-végpontja JSON-t ad
// (cím, slug, típus, borítókép — a borító neve gyakran az IMDb-azonosító).
// A részoldalon a cím, az évszám és az eredeti cím ellenőrizhető, a
// lejátszó pedig beágyazott iframe (jellemzően Videa). Sorozatnál évadonként
// külön oldal van, a részek linkjei a részoldalról olvashatók ki.
'use strict';

const BASE = 'https://filmezek.com';
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const TIMEOUT_MS = 12000;

async function getText(url, referer) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      redirect: 'follow',
      headers: { 'User-Agent': UA, 'Accept-Language': 'hu,en;q=0.8', ...(referer ? { Referer: referer } : {}) },
    });
    if (!res.ok) return null;
    return { text: await res.text(), finalUrl: res.url, headers: res.headers };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function decodeEntities(s) {
  return String(s || '')
    .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'")
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)));
}

function stripTags(html) {
  return decodeEntities(String(html || '').replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
}

// Cím normalizálása összehasonlításhoz: ékezet, írásjel és névelő nélkül.
function normTitle(s) {
  let t = String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  t = t.replace(/\b(4k|uhd|2160p|1080p|720p|hd)\b/g, ' ');
  t = t.replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ');
  t = t.replace(/^(a|az|the) /, '');
  return t;
}

// 100 = pontos egyezés, 60 = az egyik cím szavai mind szerepelnek a másikban
// (pl. "John Wick 4" a "John Wick: 4. felvonás"-ban), különben 0.
function titleScore(candidate, wantedList) {
  const cand = normTitle(candidate);
  if (!cand) return 0;
  let best = 0;
  for (const wanted of wantedList) {
    const want = normTitle(wanted);
    if (!want) continue;
    if (cand === want) return 100;
    const candWords = new Set(cand.split(' '));
    const wantWords = want.split(' ');
    const nums = (arr) => arr.filter((w) => /^\d+$/.test(w)).join(',');
    if (wantWords.length >= 2 && wantWords.every((w) => candWords.has(w))
        && nums(wantWords) === nums([...candWords].filter((w) => wantWords.includes(w)))) {
      best = Math.max(best, 60);
    }
  }
  return best;
}

function iframeSrcs(html, pageUrl) {
  const out = [];
  for (const m of String(html).matchAll(/<iframe[^>]+src=["']([^"']+)["']/gi)) {
    try {
      const u = new URL(decodeEntities(m[1]), pageUrl);
      if (!/youtube|disqus|facebook|google/.test(u.hostname)) out.push(u.href);
    } catch { /* hibás src */ }
  }
  return [...new Set(out)];
}

// Közvetlen mp4/m3u8 címek kinyerése egy lejátszóoldal szövegéből.
// VOE lejátszó: a forráslista kódolt JSON-ban van az oldalban
// (elválasztó-minták eltávolítása, rot13, base64, -3 eltolás,
// megfordítás, base64). A dekódolt szövegben keresünk streamcímet.
function decodeVoe(html) {
  const m = String(html || '').match(/<script type="application\/json">([\s\S]*?)<\/script>/);
  if (!m) return '';
  try {
    let s = JSON.parse(m[1])[0];
    if (typeof s !== 'string') return '';
    for (const pat of ['@$', '^^', '~@', '%?', '*~', '!!', '#&']) s = s.split(pat).join('_');
    s = s.replace(/_/g, '').replace(/[a-zA-Z]/g, (c) => {
      const b = c <= 'Z' ? 65 : 97;
      return String.fromCharCode(((c.charCodeAt(0) - b + 13) % 26) + b);
    });
    const step1 = Buffer.from(s, 'base64').toString('utf8');
    const shifted = [...step1].map((c) => String.fromCharCode(c.charCodeAt(0) - 3)).reverse().join('');
    return Buffer.from(shifted, 'base64').toString('utf8');
  } catch { return ''; }
}

function directStreams(html) {
  const clean = (String(html || '') + '\n' + unpackPacked(html) + '\n' + decodeVoe(html))
    .replace(/\\\//g, '/').replace(/&amp;/g, '&').replace(/\\u0026/g, '&')
    .replace(/&quot;/g, '"');
  const found = new Set();
  for (const m of clean.matchAll(/https?:\/\/[^\s"'<>\\]+?\.(?:mp4|m3u8)(?:\?[^\s"'<>\\]*)?/gi)) {
    if (!/poster|thumb|preview|sprite|\/download\/|test-videos\.co\.uk|big[_-]?buck[_-]?bunny/i.test(m[0])) found.add(m[0]);
  }
  // Base64-ba csomagolt címek (egyes lejátszók így rejtik a forrást).
  for (const m of clean.matchAll(/[A-Za-z0-9+/=]{60,}/g)) {
    try {
      const decoded = Buffer.from(m[0], 'base64').toString('utf8');
      for (const u of decoded.matchAll(/https?:\/\/[^\s"'<>]+?\.(?:mp4|m3u8)(?:\?[^\s"'<>]*)?/gi)) found.add(u[0]);
    } catch { /* nem base64 */ }
  }
  const rank = (u) => (/2160|4k/i.test(u) ? 4 : /1080/i.test(u) ? 3 : /720/i.test(u) ? 2 : /480|360/i.test(u) ? 1 : 0)
    + (/\.m3u8/i.test(u) ? 0.5 : 0);
  return [...found].sort((a, b) => rank(b) - rank(a)).slice(0, 4);
}

// --- Videa lejátszó feloldása -------------------------------------------
// A videa.hu/videakid.hu lejátszóoldala _xt nonce-t tartalmaz; ebből
// számolódik az XML-lekérés _t paramétere, a válasz base64 + RC4
// kódolású XML, a video_source elemekben a közvetlen streamcímekkel.
// (A régi videaplayer_get_xml.php végpont már 403-at ad, a lejátszóoldal
// önmagában nem tartalmaz streamcímet.) A beágyazás lehet ?v=<id>,
// ?f=<id> vagy csupasz ?<id> alakú.
const VIDEA_ALPHABET = 'xHb0ZvME5q8CBcoQi6AngerDu3FGO9fkUlwPmLVY_RTzj2hJIS4NasXWKy1td7p';

function rc4(data, key) {
  const s = Array.from({ length: 256 }, (_, i) => i);
  let j = 0;
  for (let i = 0; i < 256; i++) {
    j = (j + s[i] + key[i % key.length]) % 256;
    [s[i], s[j]] = [s[j], s[i]];
  }
  const out = Buffer.alloc(data.length);
  let a = 0; let b = 0;
  for (let n = 0; n < data.length; n++) {
    a = (a + 1) % 256;
    b = (b + s[a]) % 256;
    [s[a], s[b]] = [s[b], s[a]];
    out[n] = data[n] ^ s[(s[a] + s[b]) % 256];
  }
  return out;
}

function deriveVideaNonce(xt) {
  const first = xt.slice(0, 32);
  const second = xt.slice(32, 64);
  let out = '';
  for (let i = 0; i < first.length; i++) {
    const idx = i - (VIDEA_ALPHABET.indexOf(first[i]) - 31);
    out += idx >= 0 && idx < second.length ? second[idx] : '';
  }
  return out;
}

async function resolveVidea(embedUrl, referer, fetchPage) {
  let u;
  try { u = new URL(embedUrl); } catch { return []; }
  const host = u.hostname;
  const params = new URLSearchParams();
  if (u.searchParams.get('v')) params.set('v', u.searchParams.get('v'));
  else if (u.searchParams.get('f')) params.set('f', u.searchParams.get('f'));
  else {
    const bare = u.search.replace(/^\?/, '').split('&')[0];
    const pathId = (u.pathname.match(/\/player\/v\/([A-Za-z0-9_-]+)/) || [])[1];
    if (pathId) params.set('v', pathId);
    else if (/^[A-Za-z0-9_-]{6,}$/.test(bare)) params.set('v', bare);
    else return [];
  }
  if (u.searchParams.get('apiKey')) params.set('apiKey', u.searchParams.get('apiKey'));
  const playerUrl = `https://${host}/player?${params}`;
  const page = await fetchPage(playerUrl, referer);
  if (!page) return [];
  const xt = (page.text.match(/var _xt\s*=\s*"([^"]+)"/) || [])[1];
  if (!xt || xt.length < 64) return [];
  const derived = deriveVideaNonce(xt);
  const seed = Math.random().toString(36).slice(2, 10).padEnd(8, '0');
  const xmlParams = new URLSearchParams(params);
  xmlParams.set('_s', seed);
  xmlParams.set('_t', derived.slice(0, 16));
  xmlParams.set('start', '0');
  const resp = await fetchPage(`https://${host}/player/xml?${xmlParams}`, playerUrl);
  if (!resp || !resp.text) return [];
  let xml = resp.text.trim();
  if (!xml.startsWith('<?xml')) {
    const xs = (resp.headers && resp.headers.get('x-videa-xs')) || '';
    const key = Buffer.from(derived.slice(16, 32) + seed + xs, 'utf8');
    try { xml = rc4(Buffer.from(xml, 'base64'), key).toString('utf8'); } catch { return []; }
  }
  // Törölt / beágyazást tiltó (noembed) videónál nincs video_source.
  if (!xml.includes('<video_source')) return [];
  const hashes = {};
  for (const m of xml.matchAll(/<hash_value_([^>]+)>([^<]+)<\/hash_value_[^>]+>/g)) hashes[m[1]] = m[2].trim();
  const sources = [];
  for (const m of xml.matchAll(/<video_source\s+([^>]*)>([^<]+)<\/video_source>/g)) {
    const attrs = {};
    for (const am of m[1].matchAll(/(\w+)="([^"]*)"/g)) attrs[am[1]] = am[2];
    let url = decodeEntities(m[2].trim());
    if (url.startsWith('//')) url = `https:${url}`;
    if (!/^https?:\/\//.test(url)) continue;
    if (attrs.exp && hashes[attrs.name]) {
      url += `${url.includes('?') ? '&' : '?'}md5=${hashes[attrs.name]}&expires=${attrs.exp}`;
    }
    sources.push({ url, host, height: parseInt(attrs.height, 10) || 0, mimetype: attrs.mimetype || '' });
  }
  const playable = sources.filter((s) => s.mimetype.includes('mp4') || s.mimetype.includes('mpegurl'));
  const chosen = (playable.length ? playable : sources).sort((a, b) => b.height - a.height);
  return chosen.slice(0, 3).map(({ url, host: h }) => ({ url, host: h }));
}

// Dean Edwards-féle packerrel tömörített szkriptek kibontása
// (streamwish-klónok így rejtik a m3u8 címet).
function unpackPacked(html) {
  const out = [];
  const re = /eval\(function\(p,a,c,k,e,d\)\{[\s\S]*?\}\('((?:\\.|[^'\\])*)',(\d+),(\d+),'((?:\\.|[^'\\])*)'\.split\('\|'\)/g;
  for (const m of String(html || '').matchAll(re)) {
    try {
      const payload = m[1].replace(/\\(.)/g, '$1');
      const radix = Number(m[2]);
      let count = Number(m[3]);
      const words = m[4].replace(/\\(.)/g, '$1').split('|');
      const encode = (n) => (n < radix ? '' : encode(Math.floor(n / radix)))
        + ((n % radix) > 35 ? String.fromCharCode((n % radix) + 29) : (n % radix).toString(36));
      const dict = {};
      while (count--) dict[encode(count)] = words[count] || encode(count);
      out.push(payload.replace(/\b\w+\b/g, (w) => dict[w] || w));
    } catch { /* hibás csomag */ }
  }
  return out.join('\n');
}

// Beágyazott lejátszó feloldása közvetlen streammé.
async function resolveEmbed(embedUrl, referer, depth = 0, seen = new Set()) {
  if (depth > 2 || seen.has(embedUrl)) return [];
  seen.add(embedUrl);
  let host = '';
  try { host = new URL(embedUrl).hostname; } catch { return []; }

  if (/videa(kid)?\.hu$/.test(host)) {
    const streams = await resolveVidea(embedUrl, referer, getText);
    if (streams.length) return streams;
  }
  const pagesToTry = [embedUrl];
  const filePath = (() => { try { return new URL(embedUrl).pathname.match(/^\/file\/([A-Za-z0-9]+)/); } catch { return null; } })();
  if (filePath) pagesToTry.push(`https://${host}/embed/${filePath[1]}`);
  if (/ok\.ru$/.test(host)) {
    const id = embedUrl.match(/ok\.ru\/(?:video|videoembed)\/(\d+)/);
    if (id) pagesToTry.unshift(`https://ok.ru/videoembed/${id[1]}`);
  }

  for (const page of pagesToTry) {
    const got = await getText(page, referer);
    if (!got) continue;
    const streams = directStreams(got.text);
    if (streams.length) return streams.map((url) => ({ url, host }));
    // Ha a lejátszóoldal maga is iframe-et ágyaz be, egy szinttel beljebb megyünk.
    for (const inner of iframeSrcs(got.text, got.finalUrl)) {
      const resolved = await resolveEmbed(inner, page, depth + 1, seen);
      if (resolved.length) return resolved;
    }
    const jsRedirect = (got.text.match(/(?:window\.location\.href|location\.replace)\s*(?:=|\()\s*['"](https?:\/\/[^'"]+)['"]/) || [])[1];
    if (jsRedirect && jsRedirect !== page) {
      const resolved = await resolveEmbed(jsRedirect, page, depth + 1, seen);
      if (resolved.length) return resolved;
    }
  }
  return [];
}

async function searchCandidates(meta) {
  const queries = [];
  const add = (q) => { if (q && q.trim().length >= 2 && !queries.includes(q.trim())) queries.push(q.trim()); };
  add(meta.hungarianTitle);
  add(String(meta.hungarianTitle || '').replace(/^(a|az)\s+/i, ''));
  add(meta.englishTitle);
  // A kereső néha csak rövidebb alakkal talál (pl. "John Wick 4" üres,
  // "John Wick" viszont ad találatot).
  for (const t of [meta.hungarianTitle, meta.englishTitle]) {
    const words = String(t || '').split(/\s+/).filter(Boolean);
    if (words.length > 2) add(words.slice(0, 2).join(' '));
  }

  const wanted = [meta.hungarianTitle, meta.englishTitle];
  const bySlug = new Map();
  const responses = await Promise.all(queries.slice(0, 4).map((q) =>
    getText(`${BASE}/searchinput.php?searchType=1&term=${encodeURIComponent(q)}`, `${BASE}/`)));
  for (const res of responses) {
    if (!res) continue;
    let items;
    try { items = JSON.parse(res.text); } catch { continue; }
    if (!Array.isArray(items)) continue;
    for (const item of items) {
      const isSeries = item.type === 'online-sorozatok' || item.MovieTipus === 'sorozat';
      if (meta.type === 'series' ? !isSeries : isSeries) continue;
      // Sorozatnál az évad a cím végén szerepel: "... - 1. évad".
      const seasonMatch = String(item.MovieTitle || '').match(/-\s*(\d+)\.\s*évad\s*$/i);
      if (meta.type === 'series' && seasonMatch && Number(seasonMatch[1]) !== Number(meta.season)) continue;
      const cleanTitle = String(item.MovieTitle || '').replace(/-\s*\d+\.\s*évad\s*$/i, '').trim();
      let score = titleScore(cleanTitle, wanted);
      const coverImdb = String(item.MovieCover || '').match(/tt\d+/);
      if (meta.imdbId && coverImdb && coverImdb[0] === meta.imdbId) score = Math.max(score, 95);
      if (score < 60) continue;
      const url = `${BASE}/${item.type}/${item.MovieSlug}/`;
      if (!bySlug.has(url) || bySlug.get(url).score < score) {
        bySlug.set(url, { url, title: cleanTitle, score });
      }
    }
  }
  return [...bySlug.values()].sort((a, b) => b.score - a.score).slice(0, 3);
}

// Részoldal: "Cím (ÉV) Eredeti cím Kategória: ..." szerkezet a szövegben.
function parseDetail(html) {
  const text = stripTags(html);
  const m = text.match(/Megosztás\s+(.+?)\s*\((\d{4})\)\s+(.+?)\s+Kategória:/);
  if (m) return { title: m[1].trim(), year: m[2], originalTitle: m[3].trim() };
  const titleTag = (String(html).match(/<title[^>]*>([^<]+)<\/title>/i) || [])[1] || '';
  return { title: decodeEntities(titleTag).replace(/\s+online (film|sorozat)\s*$/i, '').trim(), year: null, originalTitle: null };
}

// "Beküldött linkek" (playicon) az online-filmek.app oldalról. Sorozatnál
// az oldal minden rész linkjeit tartalmazza, részenként id="reszN"
// szakaszokban — csak a kért rész szakaszát nézzük.
function playiconLinks(html, episode) {
  let scope = String(html || '');
  if (episode) {
    const start = scope.indexOf(`id="resz${episode}"`);
    if (start < 0) return [];
    const next = scope.indexOf(`id="resz${episode + 1}"`, start);
    scope = scope.slice(start, next > start ? next : undefined);
  }
  const links = [];
  for (const m of scope.matchAll(/<a[^>]+href=["']([^"']+)["'][^>]*class=["'][^"']*playicon/gi)) {
    links.push(decodeEntities(m[1]));
  }
  for (const m of scope.matchAll(/<a[^>]+class=["'][^"']*playicon[^"']*["'][^>]*href=["']([^"']+)["']/gi)) {
    links.push(decodeEntities(m[1]));
  }
  const priority = (u) => {
    const h = (() => { try { return new URL(u).hostname; } catch { return ''; } })();
    if (/videa|indavideo|ok\.ru/.test(h)) return 0;
    if (/voe|filemoon|byse|streamwish|vidhide|luluvid|d-s\.io|upstream|mixdrop|miiixdrop|vidoza|videobin|aparat|streamz|morencius|playmogo|vinovo|filelions|earnvids/.test(h)) return 1;
    if (/dood|hqq|waaw|highstream|srnet/.test(h)) return 2;
    return 3;
  };
  return [...new Set(links)]
    .filter((u) => /^https?:\/\//.test(u) && priority(u) < 3)
    .sort((a, b) => priority(a) - priority(b))
    .slice(0, 8);
}

async function scrapeFilmezek(meta) {
  try {
    if (!meta || (!meta.hungarianTitle && !meta.englishTitle)) return [];
    const candidates = await searchCandidates(meta);
    const results = [];

    for (const cand of candidates) {
      const page = await getText(cand.url, `${BASE}/`);
      if (!page) continue;
      const detail = parseDetail(page.text);
      const wanted = [meta.hungarianTitle, meta.englishTitle];
      const score = Math.max(titleScore(detail.title.replace(/-\s*\d+\.\s*évad\s*$/i, ''), wanted),
        titleScore(detail.originalTitle, wanted), cand.score);
      if (score < 60) continue;
      if (meta.type === 'movie' && meta.year && detail.year && String(meta.year) !== detail.year) continue;

      const label = detail.year ? `${detail.title} (${detail.year})` : detail.title;
      const embedPages = [];

      if (meta.type === 'series') {
        // A kért rész linkje a részoldalról: .../sorozat/<id>/resz/<rész>/
        const ep = Number(meta.episode);
        const links = [...page.text.matchAll(/href=["']([^"']*\/resz\/(\d+)\/?)["']/gi)]
          .filter((m) => Number(m[2]) === ep).map((m) => decodeEntities(m[1]));
        // A filmhely.me tükör már nem él, azt kihagyjuk.
        embedPages.push(...links.filter((l) => !/filmhely\.me/.test(l)));
        if (!embedPages.length) continue;
      } else {
        embedPages.push(cand.url);
        // A "beküldött linkek" oldal további forrásokat tartalmazhat.
        const extra = [...page.text.matchAll(/href=["'](https?:\/\/online-filmek\.app\/film\/\d+\/?)["']/gi)]
          .map((m) => m[1]);
        embedPages.push(...extra);
      }

      const seenUrls = new Set();
      for (const embedPage of embedPages) {
        let html = page.text;
        let pageUrl = cand.url;
        if (embedPage !== cand.url) {
          const got = await getText(embedPage, cand.url);
          if (!got) continue;
          html = got.text; pageUrl = got.finalUrl;
          // Sorozatnál ellenőrizzük, hogy tényleg a kért rész oldala jött vissza.
          if (meta.type === 'series' && !new RegExp(`/resz/${Number(meta.episode)}/?$`).test(new URL(pageUrl).pathname)) continue;
        }
        const embeds = [...iframeSrcs(html, pageUrl),
          ...playiconLinks(html, meta.type === 'series' ? Number(meta.episode) : null)];
        const streamSets = embeds.length
          ? await Promise.all(embeds.slice(0, 10).map((e) => resolveEmbed(e, pageUrl)))
          : [directStreams(html).map((url) => ({ url, host: new URL(pageUrl).hostname }))];
        for (const set of streamSets) {
          for (const s of set) {
            if (seenUrls.has(s.url)) continue;
            seenUrls.add(s.url);
            results.push({ url: s.url, name: 'Filmezek', title: `${label}\n${s.host}` });
          }
        }
        if (results.length) break;
      }
      if (results.length) break;
    }
    return results.slice(0, 6);
  } catch {
    return [];
  }
}

module.exports = { scrapeFilmezek };
