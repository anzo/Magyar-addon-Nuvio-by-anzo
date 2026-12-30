'use strict';

/*
 * WordPress-alapú film/sorozat oldalak (pl. CineNuovo, FilmekSorozatok)
 * saját megvalósítású keresője.
 *
 * Működés vázlatosan:
 *  1. A WP REST keresőjével (fallback: a ?s= keresőoldal HTML-je) jelölteket
 *     gyűjtünk a magyar, majd az angol címre.
 *  2. A jelölteket normalizált címegyezéssel szűrjük; filmnél évszámot,
 *     sorozatnál évadot/epizódot is ellenőrzünk, ha az oldalon szerepel.
 *  3. A bejegyzés oldaláról kinyerjük a beágyazott lejátszókat
 *     (iframe, onclick-ben átadott URL, vagy epizódkód -> külön JS-fájlban
 *     lévő kódtérkép), majd saját feloldókkal közvetlen stream URL-t
 *     (mp4/m3u8) készítünk belőlük.
 *
 * Csak valóban lejátszható stream URL-t adunk vissza; hibánál üres tömb.
 */

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 ' +
  '(KHTML, like Gecko) Chrome/126.0 Safari/537.36';
const REQ_TIMEOUT_MS = 6000;

// ---------------------------------------------------------------- segédek

async function fetchText(url, referer) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), REQ_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      redirect: 'follow',
      headers: {
        'User-Agent': UA,
        Accept: 'text/html,application/json,application/xhtml+xml,*/*',
        'Accept-Language': 'hu-HU,hu;q=0.9,en;q=0.5',
        ...(referer ? { Referer: referer } : {}),
      },
    });
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function decodeEntities(s) {
  if (!s) return '';
  return String(s)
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

// Cím normalizálása összehasonlításhoz: ékezet nélkül, kisbetűvel,
// csak betű/szám marad, szóközök egységesítve.
function normTitle(s) {
  return decodeEntities(String(s || ''))
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

// Az oldalak címében szereplő töltelékszavak, amiket egyeztetés előtt levágunk.
const FILLER = new Set([
  'teljes', 'online', 'film', 'filmek', 'sorozat', 'sorozatok', 'magyarul',
  'magyar', 'szinkronos', 'szinkronnal', 'feliratos', 'felirattal', 'hd',
  'nezd', 'meg', 'ingyen', 'letoltes', 'resz', 'epizod', 'evad', 'season',
  'episode', 'part', 'felvonas', '1080p', '720p', '480p', '360p',
  'fhd', 'uhd', '4k', 'bluray', 'webrip',
]);

// Jelölt címéből kinyerjük az évad/epizód/évszám jelöléseket és a "mag" címet.
function parseCandidateTitle(rawTitle) {
  const title = decodeEntities(String(rawTitle || '')).trim();
  const norm = normTitle(title);

  let season = null;
  let episode = null;
  let m = norm.match(/\bs(\d{1,2})\s*e(\d{1,3})\b/) || norm.match(/\b(\d{1,2})x(\d{1,3})\b/);
  if (m) {
    season = parseInt(m[1], 10);
    episode = parseInt(m[2], 10);
  }
  if (season === null) {
    m = norm.match(/\b(\d{1,2})\s*evad\b/);
    if (m) season = parseInt(m[1], 10);
  }
  if (episode === null) {
    m = norm.match(/\b(\d{1,3})\s*(?:resz|epizod)\b/);
    if (m) episode = parseInt(m[1], 10);
  }
  const yearMatch = title.match(/\((\d{4})\)/) || norm.match(/\b(19\d{2}|20\d{2})\b/);
  const year = yearMatch ? parseInt(yearMatch[1], 10) : null;

  // Zárójeles alternatív (jellemzően angol) cím, pl. "... (Shameless)".
  const paren = title.match(/\(([^)]{2,80})\)/);
  const alt = paren && !/^\d{4}$/.test(paren[1].trim()) ? normTitle(paren[1]) : null;

  const cleanCore = (s) => s
    .replace(/\bs\d{1,2}\s*e\d{1,3}\b/g, ' ')
    .replace(/\b\d{1,2}x\d{1,3}\b/g, ' ')
    .replace(/\b\d{1,2}\s*evad\b/g, ' ')
    .replace(/\b\d{1,3}\s*(?:resz|epizod)\b/g, ' ')
    .replace(/\b(?:19|20)\d{2}\b/g, ' ')
    .split(' ')
    .filter((w) => w && !FILLER.has(w))
    .join(' ')
    .trim();

  const core = cleanCore(norm);

  // Folytatáscímeknél a kettőspont/kötőjel előtti rész is lehet a keresett
  // cím (pl. "John Wick 4. felvonás: Hagakure" -> "john wick 4"), de csak
  // ha számot tartalmaz, különben pl. a "Dűne: Prófécia" is illeszkedne
  // a "Dűne" filmre.
  const prefix = title.split(/\s*[:–—]\s*|\s+-\s+/)[0];
  let prefixCore = null;
  if (prefix && prefix !== title && /\d/.test(prefix)) {
    const c = cleanCore(normTitle(prefix));
    if (c && c !== core) prefixCore = c;
  }

  return { title, core, alt, prefixCore, season, episode, year };
}

function wantedTitles(meta) {
  const out = [];
  for (const t of [meta.hungarianTitle, meta.englishTitle]) {
    // A keresett címből is levágjuk a töltelékszavakat, ahogy a jelölt
    // mag-címéből is (pl. "John Wick: 4. felvonás" -> "john wick 4").
    const n = normTitle(t)
      .split(' ')
      .filter((w) => w && !FILLER.has(w))
      .join(' ');
    if (n && !out.includes(n)) out.push(n);
  }
  return out;
}

// A jelölt mag-címe pontosan egyezik-e a keresett címek valamelyikével?
// (Így pl. a "Dűne: Prófécia" nem találat a "Dűne" filmre.)
function titleMatches(parsed, wanted) {
  if (!parsed.core) return false;
  return wanted.includes(parsed.core) ||
    (parsed.alt && wanted.includes(parsed.alt)) ||
    (parsed.prefixCore && wanted.includes(parsed.prefixCore));
}

function absUrl(url, base) {
  if (!url) return null;
  let u = decodeEntities(String(url)).trim().replace(/\\\//g, '/');
  if (u.startsWith('//')) u = 'https:' + u;
  try {
    return new URL(u, base).href;
  } catch {
    return null;
  }
}

// ------------------------------------------------------- lejátszó-feloldók

function unescapeUrl(u) {
  return decodeEntities(String(u || ''))
    .replace(/\\\//g, '/')
    .replace(/\\u0026/g, '&')
    .trim();
}

// Közvetlen mp4/m3u8 URL-ek keresése egy HTML/JS szövegben.
function directStreamsIn(text) {
  if (!text) return [];
  const found = [];
  const re = /https?:\/\/[^\s"'<>\\]+?\.(?:mp4|m3u8)(?:\?[^\s"'<>\\]*)?/gi;
  let m;
  while ((m = re.exec(text)) !== null) {
    const u = unescapeUrl(m[0]);
    if (!found.includes(u)) found.push(u);
  }
  return found;
}

// Videa: a régi videaplayer_get_xml.php végpont ma 403-at ad. A működő
// út a lejátszóoldal _xt nonce-ából számolt _t paraméterrel hívott
// /player/xml, amelynek válasza base64 + RC4 kódolású XML; a
// video_source elemek adják a közvetlen forrásokat (md5/expires
// aláírással). A nonce-átszámítás ábécéje a lejátszó JS-ében nyilvános.
const VIDEA_NONCE_ALPHABET =
  'xHb0ZvME5q8CBcoQi6AngerDu3FGO9fkUlwPmLVY_RTzj2hJIS4NasXWKy1td7p';

function rc4(data, key) {
  const s = Array.from({ length: 256 }, (_, i) => i);
  let j = 0;
  for (let i = 0; i < 256; i++) {
    j = (j + s[i] + key[i % key.length]) % 256;
    [s[i], s[j]] = [s[j], s[i]];
  }
  const out = Buffer.alloc(data.length);
  let a = 0;
  let b = 0;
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
    const idx = i - (VIDEA_NONCE_ALPHABET.indexOf(first[i]) - 31);
    out += idx >= 0 && idx < second.length ? second[idx] : '';
  }
  return out;
}

async function resolveVidea(url, referer) {
  let id = null;
  let param = 'v'; // f= alakú fájlazonosítónál a paramétert meg kell őrizni
  let host = 'videa.hu';
  try {
    const u = new URL(url);
    host = u.hostname.toLowerCase().replace(/^www\./, '');
    id = u.searchParams.get('v');
    if (!id && u.searchParams.get('f')) {
      id = u.searchParams.get('f');
      param = 'f';
    }
    if (!id) {
      const pm = u.pathname.match(/\/player\/v\/([^/?#]+)/);
      if (pm) id = pm[1];
    }
    if (!id) {
      const vm = u.pathname.match(/-([A-Za-z0-9_-]{10,})$/);
      if (vm) id = vm[1];
    }
  } catch {
    return null;
  }
  if (!id) return null;

  const playerUrl = `https://${host}/player?${param}=${encodeURIComponent(id)}`;
  const page = await fetchText(playerUrl, referer || url);
  if (!page) return null;
  const xtMatch = page.match(/var _xt\s*=\s*"([^"]+)"/);
  if (!xtMatch || xtMatch[1].length < 64) {
    const direct = directStreamsIn(page);
    return direct.length ? direct[0] : null;
  }

  const derived = deriveVideaNonce(xtMatch[1]);
  const seedChars =
    'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let seed = '';
  for (let i = 0; i < 8; i++) {
    seed += seedChars[Math.floor(Math.random() * seedChars.length)];
  }
  const xmlUrl = `https://${host}/player/xml?${param}=${encodeURIComponent(id)}` +
    `&_s=${seed}&_t=${encodeURIComponent(derived.slice(0, 16))}&start=0`;
  // Az x-videa-xs válaszfejléc a dekódolókulcshoz kell, ezért itt nem
  // elég a fetchText (az csak a törzset adja vissza).
  let xml = null;
  let xs = '';
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), REQ_TIMEOUT_MS);
  try {
    const res = await fetch(xmlUrl, {
      signal: ctrl.signal,
      redirect: 'follow',
      headers: {
        'User-Agent': UA,
        Accept: '*/*',
        'Accept-Language': 'hu-HU,hu;q=0.9,en;q=0.5',
        Referer: playerUrl,
      },
    });
    if (!res.ok) return null;
    xs = res.headers.get('x-videa-xs') || '';
    xml = (await res.text()).trim();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
  if (!xml) return null;

  if (!xml.startsWith('<?xml')) {
    const key = Buffer.from(derived.slice(16, 32) + seed + xs, 'utf8');
    try {
      xml = rc4(Buffer.from(xml, 'base64'), key).toString('utf8');
    } catch {
      return null;
    }
  }
  if (!xml.includes('<video_source')) {
    const direct = directStreamsIn(xml);
    return direct.length ? direct[0] : null;
  }

  const hashes = {};
  const hashRe = /<hash_value_([^>]+)>([^<]+)<\/hash_value_[^>]+>/g;
  let hm;
  while ((hm = hashRe.exec(xml)) !== null) hashes[hm[1]] = hm[2].trim();

  const sources = [];
  const srcRe = /<video_source\s+([^>]*)>([^<]+)<\/video_source>/g;
  let sm;
  while ((sm = srcRe.exec(xml)) !== null) {
    const attrs = {};
    for (const am of sm[1].matchAll(/(\w+)="([^"]*)"/g)) attrs[am[1]] = am[2];
    let src = unescapeUrl(sm[2]);
    if (src.startsWith('//')) src = 'https:' + src;
    if (!/^https?:\/\//.test(src)) continue;
    if (attrs.exp && hashes[attrs.name]) {
      src += `${src.includes('?') ? '&' : '?'}md5=${hashes[attrs.name]}&expires=${attrs.exp}`;
    }
    sources.push({
      src,
      height: parseInt(attrs.height, 10) || 0,
      mimetype: attrs.mimetype || '',
    });
  }
  if (!sources.length) return null;
  const playable = sources.filter(
    (x) => x.mimetype.includes('mp4') || x.mimetype.includes('mpegurl') ||
      /\.m3u8(\?|$)/.test(x.src)
  );
  const pool = playable.length ? playable : sources;
  pool.sort((a, b) => b.height - a.height);
  return pool[0].src;
}

// Indavideo: a beágyazó oldalból próbálunk közvetlen forrást olvasni
// (a lejátszó többnyire JS-ből tölti, ezért ez best-effort).
async function resolveIndavideo(url, referer) {
  const page = await fetchText(url, referer);
  const direct = directStreamsIn(page);
  return direct.length ? direct[0] : null;
}

// OK.ru: a beágyazó oldal data-options JSON-jában metadataUrl mutat
// a forrásokat felsoroló JSON-ra.
async function resolveOkRu(url, referer) {
  const page = await fetchText(url, referer);
  if (!page) return null;
  const mm = page.match(/metadataUrl\\?"?\s*[:=]\s*\\?"([^"\\]+)/) ||
    page.match(/&quot;metadataUrl&quot;\s*:\s*&quot;([^&]+)&quot;/);
  if (mm) {
    const metaUrl = unescapeUrl(mm[1]);
    const metaText = await fetchText(metaUrl, url);
    if (metaText) {
      try {
        const meta = JSON.parse(metaText);
        const videos = Array.isArray(meta.videos) ? meta.videos : [];
        const rank = { full: 5, hd: 4, sd: 3, low: 2, lowest: 1, mobile: 0 };
        const usable = videos
          .filter((v) => v && typeof v.url === 'string' && v.url.startsWith('http'))
          .sort((a, b) => (rank[b.name] || 0) - (rank[a.name] || 0));
        if (usable.length) return usable[0].url;
      } catch {
        /* megyünk tovább a regexes útra */
      }
    }
  }
  const direct = directStreamsIn(page);
  return direct.length ? direct[0] : null;
}

// VOE lejátszó: a forrás kódolt JSON-ban van egy scriptben.
// Dekódolás: jelölőpárok eltávolítása, ROT13, base64, karakterenként
// -3 eltolás, fordítás, base64 -> JSON a source/hls mezővel.
function decodeVoePage(page) {
  try {
    for (const m of page.matchAll(/<script[^>]*>(\[\s*"[\s\S]*?"\s*\])\s*;?<\/script>/g)) {
      let arr;
      try { arr = JSON.parse(m[1]); } catch { continue; }
      if (!Array.isArray(arr) || !arr.every((x) => typeof x === 'string')) continue;
      let enc = arr.join('');
      if (!enc.includes('*~')) continue;
      for (const pat of ['@$', '^^', '~@', '%?', '*~', '!!', '#&']) {
        enc = enc.split(pat).join('');
      }
      const rot13 = enc.replace(/[a-zA-Z]/g, (ch) => {
        const base = ch <= 'Z' ? 65 : 97;
        return String.fromCharCode(((ch.charCodeAt(0) - base + 13) % 26) + base);
      });
      const shifted = Buffer.from(rot13, 'base64').toString('latin1')
        .split('').map((ch) => String.fromCharCode(ch.charCodeAt(0) - 3)).join('');
      const json = Buffer.from(shifted.split('').reverse().join(''), 'base64').toString('utf8');
      const data = JSON.parse(json);
      const src = data.source || data.hls || data.file;
      if (src && /^https?:\/\//.test(src)) return unescapeUrl(src);
    }
  } catch { /* nem VOE oldal */ }
  return null;
}

// VOE és egyéb fájlmegosztó lejátszók: a lejátszóoldal scriptjeiben
// szereplő hls/mp4 forrásokat keressük.
async function resolveGenericEmbed(url, referer) {
  let page = await fetchText(url, referer);
  if (!page) return null;
  // JS átirányítás (pl. voe.sx -> aktuális VOE domain)
  const redir = page.match(/window\.location\.href\s*=\s*'(https?:\/\/[^']+\/e\/[^']+)'/);
  if (redir && redir[1] !== url) {
    const target = await fetchText(redir[1], url);
    if (target) page = target;
  }
  const voe = decodeVoePage(page);
  if (voe) return voe;
  const labelled = page.match(/['"](?:hls|mp4|file|src)['"]\s*:\s*['"](https?:[^'"]+)['"]/i);
  if (labelled) {
    const u = unescapeUrl(labelled[1]);
    if (/\.(?:mp4|m3u8)(\?|$)/.test(u)) return u;
  }
  const direct = directStreamsIn(page).filter((u) => !u.includes('test-videos.co.uk'));
  if (!direct.length) return null;
  // m3u8 előnyben, azon belül a leghosszabb (jellemzően minőségi) URL.
  const hls = direct.filter((u) => u.includes('.m3u8'));
  const pool = hls.length ? hls : direct;
  return pool.sort((a, b) => b.length - a.length)[0];
}

async function resolveEmbed(url, referer) {
  if (!url) return null;
  if (/\.(?:mp4|m3u8)(\?|$)/i.test(url)) return url;
  let host = '';
  try {
    host = new URL(url).hostname.toLowerCase();
  } catch {
    return null;
  }
  try {
    if (host === 'videa.hu' || host === 'videakid.hu' || host.endsWith('.videa.hu')) {
      return await resolveVidea(url, referer);
    }
    if (host.includes('indavideo.hu')) return await resolveIndavideo(url, referer);
    if (host === 'ok.ru' || host.endsWith('.ok.ru')) return await resolveOkRu(url, referer);
    return await resolveGenericEmbed(url, referer);
  } catch {
    return null;
  }
}

// A beágyazott Videa-videó feltöltője gyakran letiltja a beágyazást
// (a lejátszó XML-je panelstyle="noembed" hibát ad; pl. a CineNuovo
// összes Videa-beágyazása ilyen). Ilyenkor azonos című, beágyazható
// Videa-feltöltést keresünk: csak pontos címegyezés és a játékidőhöz
// illő hosszúság esetén, hogy ne másik mű kerüljön vissza.
function parseDurationSec(text) {
  const parts = String(text || '').split(':').map((x) => parseInt(x, 10));
  if (!parts.length || parts.some((x) => Number.isNaN(x))) return null;
  return parts.reduce((acc, x) => acc * 60 + x, 0);
}

async function videaSearchFallback(meta, wanted, excludeIds) {
  const isSeries = meta.type === 'series';
  const queries = [];
  if (isSeries && meta.season != null && meta.episode != null) {
    const tag = `S${String(meta.season).padStart(2, '0')}E${String(meta.episode).padStart(2, '0')}`;
    if (meta.englishTitle) queries.push(`${meta.englishTitle} ${tag}`);
    if (meta.hungarianTitle) queries.push(`${meta.hungarianTitle} ${tag}`);
    if (meta.hungarianTitle) queries.push(meta.hungarianTitle);
    if (meta.englishTitle) queries.push(meta.englishTitle);
  } else {
    if (meta.hungarianTitle && meta.year) {
      queries.push(`${meta.hungarianTitle} ${meta.year}`);
    }
    if (meta.englishTitle && meta.year &&
        meta.englishTitle !== meta.hungarianTitle) {
      queries.push(`${meta.englishTitle} ${meta.year}`);
    }
    if (meta.hungarianTitle) queries.push(meta.hungarianTitle);
  }

  const runtimeSec = meta.runtime ? Number(meta.runtime) * 60 : null;
  const seenIds = new Set(excludeIds || []);
  for (const q of queries.filter((x, i, a) => x && a.indexOf(x) === i)) {
    const html = await fetchText(
      `https://videa.hu/kereses/${encodeURIComponent(q)}`, 'https://videa.hu/');
    if (!html) continue;
    const items = [];
    const itemRe = /data-item-id="([A-Za-z0-9_-]+)"([\s\S]{0,4000}?)<h2 class="title"><a href="([^"]+)"(?:\s+title="([^"]*)")?[^>]*>([^<]*)<\/a>/g;
    let m;
    while ((m = itemRe.exec(html)) !== null) {
      const length = (m[2].match(/<div class="length">([\d:]+)<\/div>/) || [])[1];
      items.push({
        id: m[1],
        title: decodeEntities(m[4] || m[5] || '').trim(),
        durationSec: parseDurationSec(length),
        url: decodeEntities(m[3]),
      });
    }
    const exact = items.filter((it) => {
      if (!it.id || seenIds.has(it.id) || !it.title) return false;
      if (!it.url.includes('videa.hu')) return false;
      const parsed = parseCandidateTitle(it.title);
      if (!titleMatches(parsed, wanted)) return false;
      if (isSeries) {
        if (parsed.season !== null && meta.season != null &&
            parsed.season !== Number(meta.season)) return false;
        if (parsed.episode !== null && meta.episode != null &&
            parsed.episode !== Number(meta.episode)) return false;
        if (parsed.season === null && parsed.episode === null) return false;
        return it.durationSec === null || it.durationSec >= 15 * 60;
      }
      if (parsed.season !== null || parsed.episode !== null) return false;
      if (parsed.year !== null && meta.year &&
          Math.abs(parsed.year - Number(meta.year)) > 1) return false;
      if (it.durationSec !== null && it.durationSec < 40 * 60) return false;
      if (runtimeSec && it.durationSec !== null &&
          Math.abs(it.durationSec - runtimeSec) >
            Math.max(25 * 60, runtimeSec * 0.25)) return false;
      return true;
    });
    if (!exact.length) continue;
    exact.sort((a, b) => {
      if (!runtimeSec) return 0;
      const da = a.durationSec === null ? 1e9 : Math.abs(a.durationSec - runtimeSec);
      const db = b.durationSec === null ? 1e9 : Math.abs(b.durationSec - runtimeSec);
      return da - db;
    });
    for (const it of exact.slice(0, 3)) {
      seenIds.add(it.id);
      const stream = await resolveVidea(
        `https://videa.hu/player?v=${encodeURIComponent(it.id)}`,
        'https://videa.hu/');
      if (stream) return stream;
    }
  }
  return null;
}

// ------------------------------------------------------ bejegyzés-oldal

// Epizódgombok: <button onclick="...('kod')">3</button> -> {3: 'kod'}
function episodeButtons(html) {
  const map = new Map();
  const re = /<button\b[^>]*onclick="[^"]*?\(\s*(?:this|document\.getElementById\([^)]*\)|[^,)]+)\s*,\s*'([^']+)'\s*\)"[^>]*>\s*(\d{1,3})\s*<\/button>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    map.set(parseInt(m[2], 10), m[1]);
  }
  return map;
}

// onclick-ben átadott értékek: URL-ek és rövid kódok vegyesen.
function onclickArgs(html) {
  const args = [];
  const re = /onclick="[^"]*?\(\s*(?:this|document\.getElementById\([^)]*\)|[^,)]+)\s*,\s*'([^']+)'\s*\)"/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    if (!args.includes(m[1])) args.push(m[1]);
  }
  return args;
}

function iframeSrcs(html, base) {
  const out = [];
  const re = /<iframe\b[^>]*(?:src|data-src)="([^"]+)"/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    const u = absUrl(m[1], base);
    if (u && !out.includes(u)) out.push(u);
  }
  return out;
}

const EMBED_HOST_RE =
  /(videa\.hu|videakid\.hu|indavideo\.hu|ok\.ru|voe\.|streamwish|filemoon|dood|mixdrop|vidmoly|upstream|uqload|streamtape|fembed|supervideo|vidoza|netu|hqq)/i;

function looksLikeEmbed(url) {
  return EMBED_HOST_RE.test(url) || /\.(?:mp4|m3u8)(\?|$)/i.test(url);
}

// Rövid epizódkód feloldása az oldalhoz tartozó JS-fájlok kódtérképéből:
// a térkép jellemzően 'kod': '//videa.hu/player?...' alakú bejegyzéseket tartalmaz.
async function lookupCodeInScripts(html, base, code) {
  const scriptUrls = [];
  const re = /<script\b[^>]*src="([^"]+\.js[^"]*)"/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    const u = absUrl(m[1], base);
    if (!u) continue;
    let sameHost = false;
    try {
      sameHost = new URL(u).hostname.replace(/^www\./, '') ===
        new URL(base).hostname.replace(/^www\./, '');
    } catch { /* ignore */ }
    if (sameHost && !scriptUrls.includes(u)) scriptUrls.push(u);
  }
  // A lejátszóhoz tartozó fájlok előre (pass/video/sorozat/series a névben).
  scriptUrls.sort((a, b) => {
    const score = (u) => (/(pass|video|sorozat|series|player)/i.test(u) ? 0 : 1);
    return score(a) - score(b);
  });

  const escaped = code.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const entryRe = new RegExp(`['"]${escaped}['"]\\s*:\\s*['"]([^'"]+)['"]`);
  for (const scriptUrl of scriptUrls.slice(0, 6)) {
    const js = await fetchText(scriptUrl, base);
    if (!js) continue;
    const hit = js.match(entryRe);
    if (hit) return absUrl(hit[1], base);
  }
  return null;
}

// A bejegyzés oldaláról a kért epizódhoz (vagy filmhez) tartozó
// beágyazott lejátszó URL-ek összegyűjtése.
async function collectEmbeds(html, pageUrl, meta, parsed) {
  const embeds = [];
  const push = (u) => {
    if (u && looksLikeEmbed(u) && !embeds.includes(u)) embeds.push(u);
  };

  if (meta.type === 'series' && meta.episode != null) {
    const buttons = episodeButtons(html);
    if (buttons.size) {
      const code = buttons.get(Number(meta.episode));
      if (!code) return embeds; // van epizódlista, de a kért rész nincs benne
      if (/^(?:https?:)?\/\//.test(code)) push(absUrl(code, pageUrl));
      else push(await lookupCodeInScripts(html, pageUrl, code));
      return embeds;
    }
  }

  const iframes = iframeSrcs(html, pageUrl).filter(looksLikeEmbed);
  if (meta.type === 'series' && meta.episode != null &&
      parsed && parsed.season !== null && parsed.episode === null &&
      iframes.length > 1) {
    // Évadbejegyzés (pl. CineNuovo): az iframe-ek epizódonként,
    // sorrendben szerepelnek, epizódgomb nélkül.
    const idx = Number(meta.episode) - 1;
    if (idx >= 0 && idx < iframes.length) push(iframes[idx]);
    return embeds;
  }
  for (const src of iframes) push(src);
  for (const arg of onclickArgs(html)) {
    if (/^(?:https?:)?\/\//.test(arg)) push(absUrl(arg, pageUrl));
  }
  // Ha csak kódok vannak (epizódgomb nélkül), próbáljuk feloldani őket.
  if (!embeds.length) {
    for (const arg of onclickArgs(html)) {
      if (!/^(?:https?:)?\/\//.test(arg) && arg.length <= 32) {
        push(await lookupCodeInScripts(html, pageUrl, arg));
      }
    }
  }
  for (const direct of directStreamsIn(html)) push(direct);
  return embeds;
}

// Film évszáma a bejegyzés oldaláról ("Bemutató dátuma: 2023. ..." stb.).
function yearFromPage(html) {
  const text = stripTags(
    String(html || '')
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
  );
  const m =
    text.match(/Bemutat[óo](?:\s+d[áa]tuma)?\s*:?\s*(19\d{2}|20\d{2})/i) ||
    text.match(/(?:Megjelen[ée]s|Premier|Év)\s*:?\s*(19\d{2}|20\d{2})/i);
  return m ? parseInt(m[1], 10) : null;
}

// ----------------------------------------------------------------- keresés

async function searchRest(base, query) {
  const url = `${base}/wp-json/wp/v2/search?search=${encodeURIComponent(query)}&per_page=20`;
  const text = await fetchText(url, base + '/');
  if (!text) return [];
  try {
    const arr = JSON.parse(text);
    if (!Array.isArray(arr)) return [];
    return arr
      .filter((x) => x && x.url && x.title)
      .map((x) => ({ title: decodeEntities(x.title), url: x.url }));
  } catch {
    return [];
  }
}

async function searchHtml(base, query, page = 1) {
  const url = page > 1
    ? `${base}/page/${page}/?s=${encodeURIComponent(query)}`
    : `${base}/?s=${encodeURIComponent(query)}`;
  const html = await fetchText(url, base + '/');
  if (!html) return [];
  const host = new URL(base).hostname.replace(/^www\./, '');
  const out = [];
  const seen = new Set();
  const re = /<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    const link = absUrl(m[1], base);
    if (!link || seen.has(link)) continue;
    let linkHost = '';
    try {
      linkHost = new URL(link).hostname.replace(/^www\./, '');
    } catch {
      continue;
    }
    if (linkHost !== host) continue;
    const path = new URL(link).pathname;
    if (/\/(category|tag|author|page|feed|wp-)/.test(path) || path === '/') continue;
    const title = stripTags(m[2]);
    if (!title || title.length < 2) continue;
    seen.add(link);
    out.push({ title, url: link });
  }
  return out;
}

// ------------------------------------------------------------------- fő ág

function makeWpScraper({ base, name, sourceId }) {
  const cleanBase = String(base || '').replace(/\/+$/, '');

  return async function scrapeWp(meta) {
    try {
      if (!meta || !cleanBase) return [];
      const wanted = wantedTitles(meta);
      if (!wanted.length) return [];
      const isSeries = meta.type === 'series';
      const wantYear = meta.year ? parseInt(meta.year, 10) : null;

      // Egy jelölt átmegy-e a cím- és évad/epizód/évszám-szűrésen?
      const candidateMatches = (cand) => {
        const parsed = parseCandidateTitle(cand.title);
        if (!titleMatches(parsed, wanted)) return null;
        if (isSeries) {
          if (parsed.season !== null && meta.season != null &&
              parsed.season !== Number(meta.season)) return null;
          if (parsed.episode !== null && meta.episode != null &&
              parsed.episode !== Number(meta.episode)) return null;
          // Sorozatnál kell valamilyen évad/epizód jelölés, különben
          // nem tudjuk, melyik részről van szó.
          if (parsed.season === null && parsed.episode === null) return null;
        } else {
          // Filmnél az évados/részes bejegyzés nem jó.
          if (parsed.season !== null || parsed.episode !== null) return null;
          if (parsed.year !== null && wantYear &&
              Math.abs(parsed.year - wantYear) > 1) return null;
        }
        return parsed;
      };

      // Jelöltek mindkét címre, REST-ből, szükség esetén HTML keresésből.
      // A REST kereső gyakran csak kapcsolódó találatokat ad vissza a
      // keresett cím nélkül (pl. CineNuovo "Dűne"), ezért HTML-fallback
      // akkor is kell, ha a REST-találatok közt nincs címegyezés.
      // Sorozatnál epizód-specifikus lekérdezés is megy: az epizódonkénti
      // bejegyzéstípusnál (pl. FilmekSorozatok) a sima címkeresés első
      // oldala csak a legfrissebb részeket tartalmazza.
      const queries = [meta.hungarianTitle, meta.englishTitle];
      if (isSeries && meta.episode != null && meta.hungarianTitle) {
        queries.push(`${meta.hungarianTitle} ${meta.episode}. rész`);
      }
      const candidates = [];
      const seenUrls = new Set();
      for (const q of queries.filter((x, i, a) => x && a.indexOf(x) === i)) {
        let hits = await searchRest(cleanBase, q);
        if (!hits.some((h) => candidateMatches(h))) {
          hits = hits.concat(await searchHtml(cleanBase, q));
        }
        for (const hit of hits) {
          if (seenUrls.has(hit.url)) continue;
          seenUrls.add(hit.url);
          candidates.push(hit);
        }
        // Van már címegyező jelölt: nem kell további lekérdezés.
        if (candidates.some((c) => candidateMatches(c))) break;
      }

      // Epizódonkénti bejegyzéseknél a keresés első oldala csak a
      // legfrissebb részeket adja (a WP-kereső a számokat figyelmen
      // kívül hagyja), ezért sorozatnál lapozunk is, amíg nincs egyezés.
      if (isSeries && meta.episode != null &&
          !candidates.some((c) => candidateMatches(c))) {
        for (let page = 2; page <= 3; page++) {
          const hits = await searchHtml(
            cleanBase, meta.hungarianTitle || meta.englishTitle, page);
          if (!hits.length) break;
          for (const hit of hits) {
            if (seenUrls.has(hit.url)) continue;
            seenUrls.add(hit.url);
            candidates.push(hit);
          }
          if (candidates.some((c) => candidateMatches(c))) break;
        }
      }

      // Címegyeztetés + évad/epizód szűrés a jelölt cím alapján.
      const matched = [];
      for (const cand of candidates) {
        const parsed = candidateMatches(cand);
        if (!parsed) continue;
        matched.push({ ...cand, parsed });
        if (matched.length >= 4) break;
      }

      const results = [];
      const seenStreams = new Set();
      for (const cand of matched) {
        const html = await fetchText(cand.url, cleanBase + '/');
        if (!html) continue;

        let displayYear = cand.parsed.year;
        if (!isSeries) {
          const pageYear = yearFromPage(html);
          if (pageYear !== null) {
            if (wantYear && Math.abs(pageYear - wantYear) > 1) continue;
            displayYear = pageYear;
          }
        }

        const embeds = await collectEmbeds(html, cand.url, meta, cand.parsed);
        const resultsBefore = results.length;
        for (const embed of embeds.slice(0, 4)) {
          const stream = await resolveEmbed(embed, cand.url);
          if (!stream || seenStreams.has(stream)) continue;
          seenStreams.add(stream);
          let host = '';
          try {
            host = new URL(embed).hostname.replace(/^www\./, '');
          } catch { /* ignore */ }
          const firstLine =
            cand.parsed.title + (displayYear ? ` (${displayYear})` : '');
          results.push({
            url: stream,
            name,
            title: host ? `${firstLine}\n${host}` : firstLine,
          });
        }
        if (results.length === resultsBefore) {
          const embedIds = embeds
            .map((e) => (e.match(/[?&]v=([A-Za-z0-9_-]+)/) || [])[1])
            .filter(Boolean);
          const stream = await videaSearchFallback(meta, wanted, embedIds);
          if (stream && !seenStreams.has(stream)) {
            seenStreams.add(stream);
            const firstLine =
              cand.parsed.title + (displayYear ? ` (${displayYear})` : '');
            results.push({
              url: stream,
              name,
              title: `${firstLine}\nvidea.hu`,
            });
          }
        }
      }
      return results;
    } catch {
      return [];
    }
  };
}

module.exports = { makeWpScraper, resolveEmbed };
