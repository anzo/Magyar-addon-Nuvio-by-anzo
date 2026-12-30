'use strict';
/*
 * Közös segédek a Mozikatalógus / Filmi.hu / OnlineFilmekIngyen /
 * Sorozat.cc forrásmodulokhoz — saját megvalósítás, az oldalak
 * nyilvános szerkezete alapján.
 */

const { resolveEmbed } = require('./wp_embed');

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 ' +
  '(KHTML, like Gecko) Chrome/126.0 Safari/537.36';

// Egyszerű süti-tároló egy keresési munkamenethez.
function makeJar() {
  return new Map();
}

function jarHeader(jar) {
  return [...jar.entries()].map(([k, v]) => `${k}=${v}`).join('; ');
}

async function fetchPage(url, { jar, method = 'GET', body, headers = {}, timeoutMs = 7000, redirect = 'follow' } = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const h = {
      'User-Agent': UA,
      Accept: 'text/html,application/xhtml+xml,application/json,*/*',
      'Accept-Language': 'hu-HU,hu;q=0.9,en;q=0.5',
      ...headers,
    };
    if (jar && jar.size) h.Cookie = jarHeader(jar);
    const res = await fetch(url, { method, body, headers: h, redirect, signal: ctrl.signal });
    if (jar && typeof res.headers.getSetCookie === 'function') {
      for (const sc of res.headers.getSetCookie()) {
        const pair = sc.split(';')[0];
        const eq = pair.indexOf('=');
        if (eq > 0) jar.set(pair.slice(0, eq).trim(), pair.slice(eq + 1).trim());
      }
    }
    const text = await res.text();
    return { status: res.status, text, url: res.url, headers: res.headers };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function decodeEntities(s) {
  return String(s || '')
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#0?39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&');
}

function stripTags(s) {
  return decodeEntities(String(s || '').replace(/<[^>]*>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

function norm(s) {
  return decodeEntities(String(s || ''))
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

const FILLER = new Set([
  'teljes', 'online', 'film', 'filmek', 'sorozat', 'sorozatok', 'magyarul',
  'magyar', 'szinkronos', 'szinkronnal', 'szinkron', 'feliratos',
  'felirattal', 'felirat', 'hd', 'fhd', 'uhd', '4k', '1080p', '720p',
  '480p', '360p', 'ingyen', 'nezd', 'meg', 'letoltes', 'evad', 'resz',
  'epizod', 'season', 'episode', 'part', 'felvonas',
]);

// Jelölt címének magja: évszám, évad/epizód jelölés és töltelékszavak nélkül.
// Visszaadja a kinyert évadot/epizódot/évszámot is, ha szerepeltek.
function parseTitle(raw) {
  const title = decodeEntities(String(raw || '')).trim();
  const n = norm(title);
  let season = null;
  let episode = null;
  let m = n.match(/\bs(\d{1,2})\s*e(\d{1,3})\b/) || n.match(/\b(\d{1,2})x(\d{1,3})\b/);
  if (m) {
    season = parseInt(m[1], 10);
    episode = parseInt(m[2], 10);
  }
  if (season === null) {
    m = n.match(/\b(\d{1,2})\s*evad\b/);
    if (m) season = parseInt(m[1], 10);
  }
  if (episode === null) {
    m = n.match(/\b(\d{1,3})\s*(?:resz|epizod)\b/);
    if (m) episode = parseInt(m[1], 10);
  }
  const yearMatch = n.match(/\b(19\d{2}|20\d{2})\b/);
  const year = yearMatch ? parseInt(yearMatch[1], 10) : null;
  const core = n
    .replace(/\bs\d{1,2}\s*e\d{1,3}\b/g, ' ')
    .replace(/\b\d{1,2}x\d{1,3}\b/g, ' ')
    .replace(/\b\d{1,2}\s*evad\b/g, ' ')
    .replace(/\b\d{1,3}\s*(?:resz|epizod)\b/g, ' ')
    .replace(/\b(?:19|20)\d{2}\b/g, ' ')
    .split(' ')
    .filter((w) => w && !FILLER.has(w))
    .join(' ')
    .trim();
  return { title, core, season, episode, year };
}

function wantedCores(meta) {
  const out = [];
  for (const t of [meta.hungarianTitle, meta.englishTitle]) {
    const c = parseTitle(t).core;
    if (c && !out.includes(c)) out.push(c);
  }
  return out;
}

// Pontos mag-cím egyezés; sorozatnál évad/epizód, filmnél évszám ellenőrzés,
// ha a jelölt címében szerepel. Így esik ki pl. a „Dűne: Prófécia” a Dűnéről.
function candidateMatches(meta, rawTitle, altTitle) {
  const wanted = wantedCores(meta);
  for (const raw of [rawTitle, altTitle]) {
    if (!raw) continue;
    const p = parseTitle(raw);
    if (!p.core || !wanted.includes(p.core)) continue;
    if (meta.type === 'series') {
      if (p.season !== null && Number(meta.season) && p.season !== Number(meta.season)) continue;
      if (p.episode !== null && Number(meta.episode) && p.episode !== Number(meta.episode)) continue;
    } else if (p.year && meta.year && Math.abs(p.year - Number(meta.year)) > 1) {
      continue;
    }
    return p;
  }
  return null;
}

const EMBED_HOST_RE =
  /(videa\.hu|videakid\.hu|indavideo\.hu|ok\.ru|voe\.|vidoza|streamwish|filemoon|dood|mixdrop|vidmoly|upstream|uqload|streamtape|fembed|supervideo|netu|hqq|vk\.com|vkvideo|dailymotion|sendvid|rumble|mega\.nz)/i;

function absUrl(url, base) {
  if (!url) return null;
  let u = decodeEntities(String(url)).trim().replace(/\\\//g, '/').replace(/\\u0026/g, '&');
  if (u.startsWith('//')) u = 'https:' + u;
  try {
    return new URL(u, base).href;
  } catch {
    return null;
  }
}

// Beágyazott lejátszó URL-ek egy részletező oldal HTML-jéből:
// iframe src/data-src, Vue-komponens :url, JSON „url” mezők.
function extractEmbeds(html, base) {
  const out = [];
  const add = (u) => {
    const a = absUrl(u, base);
    if (a && EMBED_HOST_RE.test(a) && !out.includes(a)) out.push(a);
  };
  if (!html) return out;
  for (const m of html.matchAll(/<iframe\b[^>]*(?:src|data-src)="([^"]+)"/gi)) add(m[1]);
  for (const m of html.matchAll(/:url='([^']+)'/gi)) add(m[1].replace(/^"|"$/g, ''));
  for (const m of html.matchAll(/&quot;url&quot;:&quot;([^&]+?)&quot;/gi)) add(m[1]);
  for (const m of html.matchAll(/"url"\s*:\s*"(https?:[^"]+)"/gi)) add(m[1]);
  return out;
}

// Beágyazások feloldása közvetlen streamre (legfeljebb limit darab).
async function resolveEmbedList(embeds, referer, limit = 4) {
  const out = [];
  const seen = new Set();
  for (const embed of embeds.slice(0, limit)) {
    const stream = await resolveEmbed(embed, referer).catch(() => null);
    if (!stream || seen.has(stream)) continue;
    seen.add(stream);
    let host = '';
    try {
      host = new URL(embed).hostname.replace(/^www\./, '');
    } catch { /* üres host */ }
    out.push({ stream, host });
  }
  return out;
}

function toStreams(name, meta, displayTitle, resolved) {
  const year = meta.year ? String(meta.year).slice(0, 4) : null;
  let first = decodeEntities(displayTitle || meta.hungarianTitle || '').trim();
  if (year && meta.type !== 'series' && !new RegExp(`\\b${year}\\b`).test(first)) {
    first = `${first} (${year})`;
  }
  return resolved.map(({ stream, host }) => ({
    url: stream,
    name,
    title: host ? `${first}\n${host}` : first,
  }));
}

module.exports = {
  UA,
  makeJar,
  fetchPage,
  decodeEntities,
  stripTags,
  norm,
  parseTitle,
  candidateMatches,
  extractEmbeds,
  resolveEmbedList,
  toStreams,
};
