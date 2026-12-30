'use strict';
/*
 * Közös segédfüggvények a Videa / Indavideo / Videakid modulokhoz.
 * Saját megvalósítás, a forrásoldalak nyilvános szerkezete alapján.
 */

const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36';

// Egy HTTP GET szövegként; hibánál null, sosem dob.
async function fetchText(url, { timeoutMs = 5000, referer } = {}) {
  try {
    const headers = {
      'User-Agent': UA,
      'Accept-Language': 'hu-HU,hu;q=0.9,en;q=0.5',
      Accept: 'text/html,application/xhtml+xml,application/json,text/plain,*/*',
    };
    if (referer) headers.Referer = referer;
    const res = await fetch(url, {
      headers,
      redirect: 'follow',
      signal: AbortSignal.timeout(timeoutMs),
    });
    const text = await res.text();
    return { status: res.status, headers: res.headers, text, url: res.url };
  } catch {
    return null;
  }
}

function decodeHtml(s) {
  if (!s) return '';
  return String(s)
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

// Ékezet- és írásjel-mentes, kisbetűs alak címegyeztetéshez.
function normalize(s) {
  return String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/&/g, ' es ')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseDuration(str) {
  if (!str) return null;
  const parts = String(str).trim().split(':').map((p) => parseInt(p, 10));
  if (parts.some((p) => Number.isNaN(p)) || parts.length < 2 || parts.length > 3) return null;
  return parts.reduce((acc, p) => acc * 60 + p, 0);
}

// Szavak, amelyek a találat címében a valódi cím mellett állhatnak.
const NOISE = new Set([
  'szinkronos', 'szinkronizalt', 'szinkron', 'magyar', 'feliratos', 'felirat',
  'felirattal', 'teljes', 'film', 'online', 'ingyen', 'hd', 'fhd', 'uhd', '4k',
  '720p', '1080p', '480p', '360p', '240p', '720', '1080', '480', '360',
  'webrip', 'web', 'dl', 'bluray', 'blu', 'ray', 'dvdrip', 'dvd', 'hdtv',
  'tvrip', 'cam', 'cimu', 'mese', 'rajzfilm', 'animacio', 'animacios',
  'sorozat', 'evad', 'resz', 'episode', 'a', 'az', 'the',
  'akcio', 'drama', 'horror', 'thriller', 'romantikus', 'kaland', 'fantasy',
  'sci', 'fi', 'vigjatek', 'csaladi', 'krimi', 'misztikus', 'zenes',
]);

// Ha ezek bármelyike szerepel a címben, az nem a keresett mű (előzetes, klip stb.).
const REJECT = new Set([
  'elozetes', 'trailer', 'teaser', 'promo', 'klip', 'clip', 'videoklip',
  'megamix', 'remix', 'parodia', 'kritika', 'elemzes', 'osszefoglalo',
  'interju', 'bakik', 'jelenet', 'jelenetek', 'bemutato', 'kedvcsinalo',
  'soundtrack', 'dal', 'reakcio', 'reaction', 'review', 'magyarazat',
  'elmelet', 'teoria', 'jatek', 'gameplay', 'lets', 'play',
]);

// Évad/epizód jelölés kinyerése normalizált címből.
// Visszaad: { season, episode, rest } vagy null, ha nincs jelölés.
function extractEpisode(norm) {
  let m = norm.match(/\bs(\d{1,2})\s*e(\d{1,3})\b/);
  if (!m) m = norm.match(/\b(\d{1,2})x(\d{1,3})\b/);
  if (!m) m = norm.match(/\b(\d{1,2})\s*evad\s*(\d{1,3})\s*resz\b/);
  if (!m) m = norm.match(/\b(\d{1,2})\s*evad\s*(\d{1,3})\b/);
  if (m) {
    return {
      season: parseInt(m[1], 10),
      episode: parseInt(m[2], 10),
      rest: norm.replace(m[0], ' '),
    };
  }
  // Csak "N. rész" alak: csak 1. évadnál értelmezhető egyértelműen.
  m = norm.match(/\b(\d{1,3})\s*resz\b/);
  if (m) {
    return { season: null, episode: parseInt(m[1], 10), rest: norm.replace(m[0], ' ') };
  }
  return null;
}

function titleTokens(title) {
  return normalize(title).split(' ').filter((t) => t && !NOISE.has(t));
}

/*
 * Egy találat ellenőrzése a meta adatok ellen.
 * candidate: { title, altTitle?, durationSec? }
 * Visszaad pontszámot (nagyobb = jobb) vagy null-t, ha nem egyezik.
 */
function matchScore(meta, candidate) {
  if (!meta || !candidate || !candidate.title) return null;
  const isSeries = meta.type === 'series';
  const year = meta.year ? String(meta.year).slice(0, 4) : null;

  const wanted = [];
  for (const t of [meta.hungarianTitle, meta.englishTitle]) {
    const toks = titleTokens(t);
    if (toks.length && !wanted.some((w) => w.join(' ') === toks.join(' '))) wanted.push(toks);
  }
  if (!wanted.length) return null;

  // A megjelenített cím és az alternatív (pl. URL-slugból képzett) cím közül
  // bármelyik egyezhet; a jobbat vesszük.
  let best = null;
  for (const rawTitle of [candidate.title, candidate.altTitle]) {
    if (!rawTitle) continue;
    const score = scoreOneTitle(meta, rawTitle, wanted, isSeries, year, candidate.durationSec);
    if (score !== null && (best === null || score > best)) best = score;
  }
  return best;
}

function scoreOneTitle(meta, rawTitle, wanted, isSeries, year, durationSec) {
  let norm = normalize(rawTitle);
  if (!norm) return null;

  const rawTokens = norm.split(' ');
  if (rawTokens.some((t) => REJECT.has(t))) return null;

  // Évad/epizód ellenőrzés sorozatnál.
  if (isSeries) {
    const ep = extractEpisode(norm);
    if (!ep) return null; // jelölés nélküli találat nem azonosítható biztosan
    const seasonOk = ep.season === null
      ? Number(meta.season) === 1
      : ep.season === Number(meta.season);
    if (!seasonOk || ep.episode !== Number(meta.episode)) return null;
    norm = ep.rest;
  }

  // Évszámok a címben.
  const years = norm.match(/\b(19|20)\d\d\b/g) || [];
  if (!isSeries && year && years.some((y) => y !== year)) return null;
  norm = norm.replace(/\b(19|20)\d\d\b/g, ' ');

  const candTokens = norm.split(' ').filter((t) => t && !NOISE.has(t));
  if (!candTokens.length) return null;

  // A találat címének (zajszavak nélkül) pontosan a keresett címnek kell
  // lennie: így esik ki pl. a "Dune World" vagy a "Shrek 2" a "Shrek" alól.
  const candStr = candTokens.join(' ');
  if (!wanted.some((w) => w.join(' ') === candStr)) return null;

  // Hossz ellenőrzése: előzetesek és klipek kiszűrése.
  const runtimeSec = meta.runtime ? Number(meta.runtime) * 60 : null;
  if (durationSec) {
    if (runtimeSec) {
      const ratio = durationSec / runtimeSec;
      const [lo, hi] = isSeries ? [0.45, 2.0] : [0.55, 1.6];
      if (ratio < lo || ratio > hi) return null;
    } else if (durationSec < (isSeries ? 8 * 60 : 25 * 60)) {
      return null;
    }
  }

  let score = 100;
  if (year && years.includes(year)) score += 20;
  if (durationSec && runtimeSec) {
    score += Math.max(0, 20 - Math.abs(durationSec - runtimeSec) / 60);
  } else if (durationSec) {
    score += 5;
  }
  return score;
}

// Keresőkifejezések a meta adatokból (legfeljebb 3, duplikáció nélkül).
function queriesFor(meta) {
  const hu = (meta.hungarianTitle || '').trim();
  const en = (meta.englishTitle || '').trim();
  const year = meta.year ? String(meta.year).slice(0, 4) : '';
  const out = [];
  const add = (q) => {
    q = q.replace(/\s+/g, ' ').trim();
    if (q && !out.includes(q)) out.push(q);
  };
  if (meta.type === 'series') {
    const s = Number(meta.season) || 1;
    const e = Number(meta.episode) || 1;
    const ee = String(e).padStart(2, '0');
    const ss = String(s).padStart(2, '0');
    if (hu) add(`${hu} ${s}x${ee}`);
    if (hu) add(`${hu} ${s}. évad ${e}. rész`);
    if (en && en !== hu) add(`${en} S${ss}E${ee}`);
    if (!out.length && en) add(`${en} ${s}x${ee}`);
  } else {
    if (hu && year) add(`${hu} ${year}`);
    if (en && en !== hu && year) add(`${en} ${year}`);
    if (hu) add(hu);
    if (!out.length && en) add(en);
  }
  return out.slice(0, 3);
}

// Megjelenített cím: a találat címe, évszámmal kiegészítve, ha hiányzik belőle.
function displayTitle(meta, rawTitle) {
  let title = decodeHtml(rawTitle).replace(/\.\.\.$/, '').trim();
  const year = meta && meta.year ? String(meta.year).slice(0, 4) : null;
  if (year && meta.type !== 'series' && !new RegExp(`\\b${year}\\b`).test(title)) {
    title = `${title} (${year})`;
  }
  return title;
}

module.exports = {
  UA,
  fetchText,
  decodeHtml,
  normalize,
  parseDuration,
  matchScore,
  queriesFor,
  displayTitle,
};
