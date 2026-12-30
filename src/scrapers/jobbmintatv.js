// JobbMintATV (jobbmintatv.pro) forrás — saját megvalósítás.
// Az oldal windows-1250 kódolású. Keresés: ajax.php?keres2=<cím>
// (a lekérdezést is windows-1250 bájtokkal kell küldeni), a találat
// magyar címet, eredeti címet és évszámot tartalmaz. A részoldal címe
// /online/<Cim>/, sorozatnál /online/<Cim>/<évad>_evad/<rész>_resz/,
// a lejátszó beágyazott iframe (jellemzően Videa). A kereső egyes
// címeket nem ad vissza, ezért a címből képzett slugot is kipróbáljuk,
// de csak a részoldal cím-/évszám-ellenőrzése után fogadjuk el.
'use strict';

const BASE = 'https://jobbmintatv.pro';
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const TIMEOUT_MS = 12000;

async function getText(url, referer, encoding) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      redirect: 'follow',
      headers: { 'User-Agent': UA, 'Accept-Language': 'hu,en;q=0.8', ...(referer ? { Referer: referer } : {}) },
    });
    if (!res.ok) return null;
    const buf = await res.arrayBuffer();
    return { text: new TextDecoder(encoding || 'utf-8').decode(buf), finalUrl: res.url, headers: res.headers };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

const get1250 = (url, referer) => getText(url, referer, 'windows-1250');

// Lekérdezés kódolása windows-1250 bájtokkal (magyar ékezetek).
const CP1250 = { á: 0xe1, é: 0xe9, í: 0xed, ó: 0xf3, ö: 0xf6, ő: 0xf5, ú: 0xfa, ü: 0xfc, ű: 0xfb,
  Á: 0xc1, É: 0xc9, Í: 0xcd, Ó: 0xd3, Ö: 0xd6, Ő: 0xd5, Ú: 0xda, Ü: 0xdc, Ű: 0xdb };
function encode1250(s) {
  return [...String(s)].map((ch) => {
    if (CP1250[ch] !== undefined) return `%${CP1250[ch].toString(16).toUpperCase()}`;
    return encodeURIComponent(ch);
  }).join('');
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

function normTitle(s) {
  let t = String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  t = t.replace(/\b(4k|uhd|2160p|1080p|720p|hd)\b/g, ' ');
  t = t.replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ');
  return t.replace(/^(a|az|the) /, '');
}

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
    if (wantWords.length >= 2 && wantWords.every((w) => candWords.has(w))) best = Math.max(best, 60);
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

// Címből slug az oldal mintájára: ékezet nélkül, szóköz helyett _.
function slugOf(title) {
  return String(title || '').normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/\s+/g, '_').replace(/[^\w:.\-!()]/g, '');
}

async function searchCandidates(meta) {
  const queries = [];
  const add = (q) => { if (q && q.trim().length >= 2 && !queries.includes(q.trim())) queries.push(q.trim()); };
  add(meta.hungarianTitle);
  add(meta.englishTitle);
  for (const t of [meta.hungarianTitle, meta.englishTitle]) {
    const words = String(t || '').split(/\s+/).filter(Boolean);
    if (words.length > 1) add(words[0]);
  }

  const wanted = [meta.hungarianTitle, meta.englishTitle];
  const bySlug = new Map();
  const responses = await Promise.all(queries.slice(0, 4).map((q) =>
    get1250(`${BASE}/ajax.php?keres2=${encode1250(q)}`, `${BASE}/`)));
  for (const res of responses) {
    if (!res) continue;
    // Találat: <a href="//jobbmintatv.pro/online/<slug>/"><div...><img alt="Hu cím">
    // <b>Hu cím</b><br>Eredeti cím<br><span>... [imdb: x] ÉV ...</span>
    const re = /<a href="\/\/jobbmintatv\.pro\/online\/([^"/]+)\/">[\s\S]*?<b[^>]*>([^<]+)<\/b><br>([^<]*)<br><span>[\s\S]*?(\d{4})\s/g;
    for (const m of res.text.matchAll(re)) {
      const [, slug, huTitle, enTitle, year] = m;
      const score = Math.max(titleScore(decodeEntities(huTitle), wanted),
        titleScore(decodeEntities(enTitle).replace(/\.\.\.$/, ''), wanted));
      if (score < 60) continue;
      if (meta.type === 'movie' && meta.year && String(meta.year) !== year) continue;
      if (!bySlug.has(slug) || bySlug.get(slug).score < score) {
        bySlug.set(slug, { slug, title: decodeEntities(huTitle).trim(), year, score });
      }
    }
  }
  // Slug-tipp a címekből (a kereső nem minden címet ad vissza).
  for (const t of [meta.hungarianTitle, meta.englishTitle]) {
    const slug = slugOf(t);
    if (slug && !bySlug.has(slug)) bySlug.set(slug, { slug, title: t, year: null, score: 50 });
  }
  return [...bySlug.values()].sort((a, b) => b.score - a.score).slice(0, 4);
}

// Részoldal címének és évjáratának kiolvasása.
function parseDetail(html) {
  const titleTag = decodeEntities((String(html).match(/<title[^>]*>([^<]+)<\/title>/i) || [])[1] || '');
  const m = titleTag.match(/^(.+?)(?:\s+(\d+)\.évad\s+(\d+)\.rész)?\s+Online Ingyen Nézhető/);
  const text = stripTags(html);
  const year = (text.match(/Évjárat:\s*(\d{4})/) || [])[1] || null;
  const isSeries = /\/online\/[^"']+\/\d+_evad\//.test(html) || /Évadok:/.test(text);
  return {
    title: m ? m[1].trim() : null,
    season: m && m[2] ? Number(m[2]) : null,
    episode: m && m[3] ? Number(m[3]) : null,
    year, isSeries,
  };
}

async function scrapeJobbMintATV(meta) {
  try {
    if (!meta || (!meta.hungarianTitle && !meta.englishTitle)) return [];
    const candidates = await searchCandidates(meta);
    const results = [];
    const wanted = [meta.hungarianTitle, meta.englishTitle];

    for (const cand of candidates) {
      const detailUrl = `${BASE}/online/${cand.slug}/`;
      const page = await get1250(detailUrl, `${BASE}/`);
      if (!page) continue;
      // Nem létező slug esetén a kezdőlapra irányít.
      if (!new URL(page.finalUrl).pathname.startsWith(`/online/${cand.slug}`)) continue;
      const detail = parseDetail(page.text);
      if (!detail.title) continue;
      const score = Math.max(titleScore(detail.title, wanted), cand.score >= 60 ? cand.score : 0);
      if (score < 60) continue;
      if (meta.type === 'movie' && detail.isSeries) continue;
      if (meta.type === 'movie' && meta.year && detail.year && String(meta.year) !== detail.year) continue;

      const year = detail.year || cand.year;
      const label = year ? `${detail.title} (${year})` : detail.title;
      let playerHtml = page.text;
      let playerUrl = page.finalUrl;

      if (meta.type === 'series') {
        if (!detail.isSeries) continue;
        const epUrl = `${BASE}/online/${cand.slug}/${Number(meta.season)}_evad/${Number(meta.episode)}_resz/`;
        const epPage = await get1250(epUrl, detailUrl);
        if (!epPage) continue;
        // Hiányzó/eltávolított rész esetén a sorozat főoldalára irányít vissza.
        if (!new URL(epPage.finalUrl).pathname.includes(`/${Number(meta.season)}_evad/${Number(meta.episode)}_resz`)) continue;
        const epDetail = parseDetail(epPage.text);
        if (epDetail.season !== Number(meta.season) || epDetail.episode !== Number(meta.episode)) continue;
        playerHtml = epPage.text;
        playerUrl = epPage.finalUrl;
      }

      const embeds = iframeSrcs(playerHtml, playerUrl);
      const streamSets = await Promise.all(embeds.slice(0, 4).map((e) => resolveEmbed(e, playerUrl)));
      const seenUrls = new Set();
      for (const set of streamSets) {
        for (const s of set) {
          if (seenUrls.has(s.url)) continue;
          seenUrls.add(s.url);
          results.push({ url: s.url, name: 'JobbMintATV', title: `${label}\n${s.host}` });
        }
      }
      if (results.length) break;
    }
    return results.slice(0, 6);
  } catch {
    return [];
  }
}

module.exports = { scrapeJobbMintATV };
