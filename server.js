// Saját magyar Nuvio/Stremio addon — tiszta saját kód, saját üzemeltetésre.
const http = require('http');
const fs = require('fs');
const path = require('path');

let LOGO = null;
try { LOGO = fs.readFileSync(path.join(__dirname, 'logo.png')); } catch (e) { /* beágyazott tartalék alább */ }
if (!LOGO) LOGO = Buffer.from(
  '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', 'base64');
const LOGO_URL = 'https://raw.githubusercontent.com/anzo/Magyar-addon-Nuvio-by-anzo/refs/heads/main/logo.svg';

const PORT = parseInt(process.env.PORT || '7010', 10);
const TMDB_KEY = process.env.TMDB_API_KEY || '';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
const startedAt = Date.now();

const { makeWpScraper } = require('./src/scrapers/wp_embed');

const SOURCES = [
  { id: 'filmezek', name: 'Filmezek', fn: require('./src/scrapers/filmezek').scrapeFilmezek, timeout: 8000 },
  { id: 'jobbmintatv', name: 'JobbMintATV', fn: require('./src/scrapers/jobbmintatv').scrapeJobbMintATV, timeout: 8000 },
  { id: 'hdmozi', name: 'HDMozi', fn: require('./src/scrapers/hdmozi').scrapeHDMozi, timeout: 8000 },
  { id: 'videa', name: 'Videa', fn: require('./src/scrapers/videa').scrapeVidea, timeout: 8000 },
  { id: 'indavideo', name: 'Indavideo', fn: require('./src/scrapers/indavideo').scrapeIndavideo, timeout: 8000 },
  { id: 'filmvilag2', name: 'Filmvilág2', fn: require('./src/scrapers/filmvilag').scrapeFilmvilag, timeout: 8000 },
  { id: 'mediaklikk', name: 'MédiaKlikk', fn: require('./src/scrapers/mediaklikk').scrapeMediaKlikk, timeout: 8000 },
  { id: 'onlinefilmek', name: 'OnlineFilmek', fn: require('./src/scrapers/onlinefilmek').scrapeOnlineFilmek, timeout: 12000 },
  { id: 'mesefilm', name: 'MeseFilm', fn: require('./src/scrapers/mesefilm').scrapeMeseFilm, timeout: 8000 },
  { id: 'videakid', name: 'Videakid', fn: require('./src/scrapers/videakid').scrapeVideakid, timeout: 8000 },
  { id: 'cinenuovo', name: 'CineNuovo', fn: makeWpScraper({ base: 'https://www.cinenuovo.hu', name: 'CineNuovo', sourceId: 'cinenuovo' }), timeout: 14000 },
  { id: 'filmeksorozatok', name: 'FilmekSorozatok', fn: makeWpScraper({ base: 'https://filmeksorozatok.hu', name: 'FilmekSorozatok', sourceId: 'filmeksorozatok' }), timeout: 14000 },
  { id: 'sorozatoknet', name: 'Sorozatok.net', fn: require('./src/scrapers/sorozatok_net').scrapeSorozatokNet, timeout: 8000 },
  { id: 'mozikatalogus', name: 'Mozikatalógus', fn: require('./src/scrapers/mozikatalogus').scrapeMozikatalogus, timeout: 12000 },
  { id: 'filmi', name: 'Filmi.hu', fn: require('./src/scrapers/filmi').scrapeFilmi, timeout: 10000 },
  { id: 'onlinefilmekingyen', name: 'OnlineFilmekIngyen', fn: require('./src/scrapers/onlinefilmekingyen').scrapeOnlineFilmekIngyen, timeout: 14000 },
  { id: 'sorozatcc', name: 'Sorozat.cc', fn: require('./src/scrapers/sorozatcc').scrapeSorozatCc, timeout: 14000 },
];

const stats = {};
for (const s of SOURCES) stats[s.id] = { runs: 0, hits: 0, errors: 0, lastMs: null, lastError: null, breakerUntil: 0 };

const cache = new Map(); // key -> {expires, streams}
const metaCache = new Map();

function log(...a) { console.log(new Date().toISOString(), ...a); }

async function fetchJson(url, timeout = 4000) {
  const r = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(timeout) });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}

// Metaadat: TMDB elsődleges (magyar cím), Cinemeta tartalék.
// Hiányos metaadatot nem cache-elünk.
async function getMeta(type, rawId) {
  const key = type + ':' + rawId;
  const hit = metaCache.get(key);
  if (hit && hit.expires > Date.now()) return hit.meta;

  let imdbId = null, tmdbId = null, season = null, episode = null;
  const parts = rawId.split(':');
  if (parts[0].startsWith('tt')) {
    imdbId = parts[0];
    if (parts.length >= 3) { season = parseInt(parts[1], 10); episode = parseInt(parts[2], 10); }
  } else if (parts[0] === 'tmdb') {
    tmdbId = parts[1];
    if (parts.length >= 4) { season = parseInt(parts[2], 10); episode = parseInt(parts[3], 10); }
  } else {
    return null;
  }

  let hu = null, en = null, year = null, runtime = null;

  if (TMDB_KEY) {
    try {
      let item = null;
      if (tmdbId) {
        const kind = type === 'series' ? 'tv' : 'movie';
        item = await fetchJson(`https://api.themoviedb.org/3/${kind}/${tmdbId}?api_key=${TMDB_KEY}&language=hu-HU`, 3500);
        imdbId = imdbId || item.imdb_id || null;
        if (type === 'series' && !imdbId) {
          const ext = await fetchJson(`https://api.themoviedb.org/3/tv/${tmdbId}/external_ids?api_key=${TMDB_KEY}`, 3500).catch(() => null);
          if (ext) imdbId = ext.imdb_id || null;
        }
      } else if (imdbId) {
        const found = await fetchJson(`https://api.themoviedb.org/3/find/${imdbId}?api_key=${TMDB_KEY}&external_source=imdb_id&language=hu-HU`, 3500);
        item = (type === 'series' ? found.tv_results : found.movie_results)?.[0]
          || found.movie_results?.[0] || found.tv_results?.[0] || null;
        if (item) tmdbId = String(item.id);
      }
      if (item) {
        hu = item.title || item.name || null;
        en = item.original_title || item.original_name || null;
        const date = item.release_date || item.first_air_date || '';
        year = date ? parseInt(date.slice(0, 4), 10) : null;
        runtime = item.runtime || (item.episode_run_time && item.episode_run_time[0]) || null;
      }
    } catch (e) { log('TMDB hiba:', e.message); }
  }

  // Angol cím Cinemetából, ha hiányzik
  if ((!en || !year) && imdbId) {
    try {
      const cm = await fetchJson(`https://v3-cinemeta.strem.io/meta/${type}/${imdbId}.json`, 3000);
      const m = cm && cm.meta;
      if (m) {
        en = en || m.name || null;
        year = year || (m.releaseInfo ? parseInt(String(m.releaseInfo).slice(0, 4), 10) : null);
        runtime = runtime || (m.runtime ? parseInt(m.runtime, 10) : null);
      }
    } catch (e) { log('Cinemeta hiba:', e.message); }
  }

  const meta = {
    type, imdbId, tmdbId, season, episode,
    hungarianTitle: hu || en, englishTitle: en || hu,
    year: year ? String(year) : null, runtime,
  };
  // Csak teljes metaadat cache-elhető
  if (meta.hungarianTitle && meta.year) {
    metaCache.set(key, { meta, expires: Date.now() + 6 * 3600 * 1000 });
  }
  return meta;
}

function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, rej) => setTimeout(() => rej(new Error('timeout ' + ms + 'ms')), ms)),
  ]);
}


// --- Felhasználói beállítások (configure oldal) ---
// A beállítás base64url kódolt JSON a manifest/stream URL elején:
//   /<config>/manifest.json, /<config>/stream/movie/tt....json
// Mezők: off (kikapcsolt forrásazonosítók), maxPerSource (0 = korlátlan),
// sort: 'source' (forrássorrend) vagy 'quality' (minőség szerint).
const CATALOGS = [
  { type: 'movie', id: 'hu-movies-new', name: 'Magyar szinkronos újdonságok – filmek' },
  { type: 'series', id: 'hu-series-new', name: 'Magyar szinkronos újdonságok – sorozatok' },
  { type: 'movie', id: 'hu-movies-top', name: 'Magyar szinkronos film toplista' },
  { type: 'series', id: 'hu-series-top', name: 'Magyar szinkronos sorozat toplista' },
];

function decodeConfig(segment) {
  const empty = { off: [], maxPerSource: 0, sort: 'source', catOff: [] };
  if (!segment) return empty;
  try {
    const obj = JSON.parse(Buffer.from(segment, 'base64url').toString('utf8'));
    const ids = new Set(SOURCES.map(s => s.id));
    const catIds = new Set(CATALOGS.map(c => c.id));
    return {
      off: Array.isArray(obj.off) ? obj.off.filter(id => ids.has(id)) : [],
      maxPerSource: Number.isInteger(obj.maxPerSource) && obj.maxPerSource > 0 ? Math.min(obj.maxPerSource, 50) : 0,
      sort: obj.sort === 'quality' ? 'quality' : 'source',
      catOff: Array.isArray(obj.catOff) ? obj.catOff.filter(id => catIds.has(id)) : [],
    };
  } catch { return empty; }
}

function encodeConfig(cfg) {
  return Buffer.from(JSON.stringify(cfg), 'utf8').toString('base64url');
}

function configKey(cfg) {
  return [...cfg.off].sort().join(',') + '|' + cfg.maxPerSource + '|' + cfg.sort + '|' + [...(cfg.catOff||[])].sort().join(',');
}

function qualityRank(stream) {
  const text = ((stream.name || '') + ' ' + (stream.title || '')).toLowerCase();
  if (/2160|4k|uhd/.test(text)) return 4;
  if (/1080|fhd|full ?hd/.test(text)) return 3;
  if (/720|hd/.test(text)) return 2;
  if (/480|360|sd/.test(text)) return 1;
  return 0;
}

async function runSources(meta, cfg = decodeConfig(null)) {
  const active = SOURCES.filter(s => !cfg.off.includes(s.id));
  const jobs = active.map(async (s) => {
    const st = stats[s.id];
    if (st.breakerUntil > Date.now()) return [];
    const t0 = Date.now();
    st.runs++;
    try {
      const streams = await withTimeout(Promise.resolve().then(() => s.fn(meta)), s.timeout);
      st.lastMs = Date.now() - t0;
      const list = Array.isArray(streams) ? streams : [];
      if (list.length) st.hits++;
      return list.map(x => ({ ...x, _source: s.name }));
    } catch (e) {
      st.errors++;
      st.lastMs = Date.now() - t0;
      st.lastError = e.message;
      // Circuit breaker: időtúllépésnél rövidebb (2 perc), egyéb hibánál 15 perc
      st.breakerUntil = Date.now() + (/timeout|aborted/i.test(e.message) ? 2 : 15) * 60 * 1000;
      log('Forrás hiba', s.id, e.message);
      return [];
    }
  });
  const all = (await Promise.all(jobs)).flat();
  // Dedupe URL alapján
  const seen = new Set();
  let out = all.filter(x => {
    if (!x || !x.url || seen.has(x.url)) return false;
    seen.add(x.url);
    return true;
  });
  if (cfg.maxPerSource > 0) {
    const perSource = {};
    out = out.filter(x => {
      perSource[x._source] = (perSource[x._source] || 0) + 1;
      return perSource[x._source] <= cfg.maxPerSource;
    });
  }
  if (cfg.sort === 'quality') {
    out = out.map((x, i) => [x, i]).sort((a, b) => qualityRank(b[0]) - qualityRank(a[0]) || a[1] - b[1]).map(p => p[0]);
  }
  return out;
}

// Címegyeztetés szigorítása: nyilvánvaló téves találatok kiszűrése.
// - Filmnél a címben szereplő, meta évtől >1 évvel eltérő évszám -> ki.
// - „Év?” figyelmeztetésű találat, amelynek címe nem egyezik pontosan
//   a keresett magyar/angol címmel -> ki (pl. Jodorowsky Dűnéje a Dűnénél).
function normalizeTitle(s) {
  return String(s || '')
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/&[#a-z0-9]+;/g, ' ')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function filterStreams(meta, streams) {
  const hu = normalizeTitle(meta.hungarianTitle);
  const en = normalizeTitle(meta.englishTitle);
  const metaYear = meta.year ? parseInt(meta.year, 10) : null;
  const isSeries = Boolean(meta.season && meta.episode);
  return streams.filter(s => {
    const firstLine = String(s.title || '').split('\n')[0];
    if (!isSeries && metaYear) {
      const years = [...firstLine.matchAll(/\b(19\d{2}|20\d{2})\b/g)].map(m => parseInt(m[1], 10));
      if (years.length && !years.some(y => Math.abs(y - metaYear) <= 1)) return false;
    }
    const warned = /Év\?/.test(s.name || '') || /Évszám nincs/.test(s.title || '');
    if (warned) {
      const t = normalizeTitle(firstLine);
      if (t !== hu && t !== en) return false;
    }
    return true;
  });
}

// Találatleírás plusz infóval: [HU] jelölés, forrás, minőség, hossz
// (csak ha a forrás megadta), teljes film/epizód jelölés, figyelmeztetés
// bizonytalan találatnál. Ismeretlen adatot nem találunk ki.
const SOURCE_DOMAINS = {
  Filmezek: 'filmezek.com', JobbMintATV: 'jobbmintatv.pro', HDMozi: 'hdmozi.hu',
  Videa: 'videa.hu', Indavideo: 'indavideo.hu', 'Filmvilág2': 'onlinefilmvilag2.eu',
  'MédiaKlikk': 'mediaklikk.hu', OnlineFilmek: 'filmpont.hu',
  MeseFilm: 'mese-film.hu', Videakid: 'videakid.hu', CineNuovo: 'cinenuovo.hu',
  FilmekSorozatok: 'filmeksorozatok.hu', 'Sorozatok.net': 'sorozatok.net',
  'Mozikatalógus': 'mozikatalogus.hu', 'Filmi.hu': 'filmi.hu',
  OnlineFilmekIngyen: 'onlinefilmekingyen1.com', 'Sorozat.cc': 'sorozat.cc',
};

function decorateStreams(meta, streams) {
  const isSeries = Boolean(meta.season && meta.episode);
  return streams.map(s => {
    const lines = String(s.title || s.name || '').split('\n').map(x => x.trim()).filter(Boolean);
    const firstLine = lines[0] || meta.hungarianTitle || '';
    // A második sor gyakran a lejátszó hostja (pl. videa.hu)
    const hostLine = lines.slice(1).find(l => /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(l)) || null;
    const source = s._source || String(s.name || '').replace(/\s+\d{3,4}p$/i, '') || 'Forrás';
    const qualityMatch = `${s.name || ''} ${s.title || ''}`.match(/\b(2160|1440|1080|720|576|480|360|240)p\b/i)
      || String(s.url || '').match(/[._/-](2160|1440|1080|720|576|480|360|240)p?[._/-]/i);
    const quality = qualityMatch ? `${qualityMatch[1]}p`
      : (/\bHLS\b/i.test(s.title || '') || /\.m3u8(\?|$)/.test(s.url || '') ? 'HLS' : null);
    const durationMin = s.durationSec ? Math.round(s.durationSec / 60) : null;
    const expectedMin = meta.runtime || null;
    const tooShort = durationMin && expectedMin && durationMin < expectedMin * 0.55;
    const tooLong = durationMin && expectedMin && durationMin > expectedMin * 1.6;
    const warned = /Év\?/.test(s.name || '') || /Évszám nincs/.test(s.title || '');
    // Hangsáv jelölése: címben/URL-ben szereplő „szinkron”/„felirat”
    // jelzés az elsődleges; feliratjelzés nélkül a szinkronos
    // forrásoldalak találata Magyar szinkron, a közösségi feltöltések
    // (Videa/Indavideo) jelzés nélkül „nem ismert” maradnak.
    const audioText = normalizeTitle(`${s.name || ''} ${s.title || ''} ${s.url || ''}`);
    const hasDub = /\bszinkron/.test(audioText);
    const hasSub = /\bfelirat/.test(audioText);
    const hungarianBroadcast = ['Filmezek', 'JobbMintATV', 'HDMozi', 'Filmvilág2',
      'MédiaKlikk', 'OnlineFilmek', 'MeseFilm', 'Videakid', 'CineNuovo',
      'FilmekSorozatok', 'Sorozatok.net', 'Mozikatalógus', 'Filmi.hu',
      'OnlineFilmekIngyen', 'Sorozat.cc'].includes(source);
    const audio = hasDub && hasSub ? 'Magyar szinkron + felirat'
      : hasSub ? 'Magyar felirat'
      : (hasDub || hungarianBroadcast) ? 'Magyar szinkron'
      : 'Szinkron/felirat nem ismert';

    const info = [];
    info.push(hostLine || SOURCE_DOMAINS[source] || source);
    if (quality) info.push(quality);
    info.push(audio);
    if (durationMin) info.push(`${durationMin} perc`);
    if (meta.year && !firstLine.includes(`(${meta.year})`)) info.push(String(meta.year));
    if (s.uploader) info.push(`Feltöltő: ${s.uploader}`);
    if (s.views) info.push(`${Number(s.views).toLocaleString('hu-HU')} megtekintés`);
    if (isSeries) {
      info.push(`S${String(meta.season).padStart(2, '0')}E${String(meta.episode).padStart(2, '0')} epizód`);
    } else if (!tooShort) {
      info.push('Teljes film');
    }

    const titleLines = [firstLine, `📺 ${info.join(' • ')}`];
    if (warned || tooShort || tooLong) {
      titleLines.push('⚠ Bizonytalan találat – lehet, hogy nem a keresett videó');
    }
    const baseName = String(s.name || source).replace(/^\[HU\]\s*/i, '');
    return { ...s, name: `[HU] ${baseName}`, title: titleLines.join('\n') };
  });
}

async function getStreams(type, id, cfg = decodeConfig(null)) {
  const key = type + ':' + id + ':' + configKey(cfg);
  const hit = cache.get(key);
  if (hit && hit.expires > Date.now()) return hit.streams;

  const meta = await getMeta(type, id);
  if (!meta || !meta.hungarianTitle) return [];

  let streams = filterStreams(meta, await runSources(meta, cfg));
  if (streams.length === 0) {
    // Üres kör: egyszer automatikus újrapróbálás
    log('Üres kör, újrapróbálás:', key, meta.hungarianTitle);
    streams = filterStreams(meta, await runSources(meta, cfg));
  }

  const ttl = streams.length ? 6 * 3600 * 1000 : 60 * 1000; // negatív cache 60 mp
  streams = decorateStreams(meta, streams);
  cache.set(key, { streams, expires: Date.now() + ttl });
  return streams;
}


// --- Katalógusok (TMDB népszerűség, magyar címekkel) ---
const catalogCache = new Map();

function tmdbPoster(path, size = 'w500') {
  return path ? `https://image.tmdb.org/t/p/${size}${path}` : undefined;
}

function catalogItem(type, item) {
  const date = item.release_date || item.first_air_date || '';
  return {
    id: 'tmdb:' + item.id,
    type,
    name: item.title || item.name,
    poster: tmdbPoster(item.poster_path),
    posterShape: 'poster',
    background: tmdbPoster(item.backdrop_path, 'w1280'),
    description: item.overview || undefined,
    releaseInfo: date ? date.slice(0, 4) : undefined,
    imdbRating: item.vote_average ? String(Math.round(item.vote_average * 10) / 10) : undefined,
  };
}

// Ellenőrzött újdonságsorok: TMDB népszerű, friss címek közül csak
// azok kerülnek be, amelyekhez a saját források közül legalább egy
// tényleges találatot ad. Így kezdőknél nem lesz üres találat.
// A szűrés drága, ezért az eredmény 12 óráig cache-elt, induláskor
// háttérben előmelegítjük, lejáratkor a régi lista azonnal megy ki,
// miközben háttérben frissül (stale-while-revalidate).
const VERIFY_SOURCE_IDS = ['filmezek', 'videa', 'filmvilag2', 'jobbmintatv',
  'hdmozi', 'sorozatoknet', 'mozikatalogus', 'cinenuovo', 'filmi',
  'onlinefilmekingyen', 'videakid', 'mesefilm'];
const verifiedCache = new Map(); // type+cfg -> {items, expires}
const verifiedInflight = new Map();
const titleCheckCache = new Map(); // type:tmdbId:off -> {ok, expires}

function candidateMeta(type, item) {
  const date = item.release_date || item.first_air_date || '';
  return {
    type, imdbId: null, tmdbId: String(item.id),
    season: type === 'series' ? 1 : null,
    episode: type === 'series' ? 1 : null,
    hungarianTitle: item.title || item.name,
    englishTitle: item.original_title || item.original_name || item.title || item.name,
    year: date ? date.slice(0, 4) : null, runtime: null,
  };
}

// Igaz, ha legalább egy (bekapcsolt) forrás találatot ad. Első
// találatnál azonnal visszatér, nem várja meg a lassú forrásokat.
async function hasPlayable(meta, cfg) {
  const key = meta.type + ':' + meta.tmdbId + ':' + [...cfg.off].sort().join(',');
  const hit = titleCheckCache.get(key);
  if (hit && hit.expires > Date.now()) return hit.ok;
  const active = SOURCES.filter(s => VERIFY_SOURCE_IDS.includes(s.id) && !cfg.off.includes(s.id));
  const ok = await new Promise(resolve => {
    let pending = active.length;
    if (!pending) return resolve(false);
    let done = false;
    for (const s of active) {
      const st = stats[s.id];
      if (st.breakerUntil > Date.now()) { if (--pending === 0 && !done) resolve(false); continue; }
      const t0 = Date.now(); st.runs++;
      withTimeout(Promise.resolve().then(() => s.fn(meta)), Math.min(s.timeout, 9000))
        .then(streams => {
          st.lastMs = Date.now() - t0;
          // Csak teljes hosszúságú találat számít: ismert hossz
          // esetén filmnél legalább 40, epizódnál legalább 15 perc
          // (előzetes/trailer így nem kerül be ellenőrzött címként).
          const minSec = meta.type === 'series' ? 900 : 2400;
          const list = filterStreams(meta, Array.isArray(streams) ? streams : [])
            .filter(x => !x.durationSec || x.durationSec >= minSec);
          if (list.length) st.hits++;
          if (list.length && !done) { done = true; resolve(true); }
        })
        .catch(e => {
          st.errors++; st.lastMs = Date.now() - t0; st.lastError = e.message;
          st.breakerUntil = Date.now() + (/timeout|aborted/i.test(e.message) ? 2 : 15) * 60 * 1000;
        })
        .finally(() => { if (--pending === 0 && !done) { done = true; resolve(false); } });
    }
  });
  titleCheckCache.set(key, { ok, expires: Date.now() + (ok ? 24 : 6) * 3600 * 1000 });
  return ok;
}

async function buildVerifiedCatalog(type, cfg) {
  const kind = type === 'series' ? 'tv' : 'movie';
  const to = new Date(Date.now() - 60 * 24 * 3600 * 1000) // legalább 2 hónapja bemutatott: szinkronnak idő kell, előzetes nem számít.toISOString().slice(0, 10);
  const from = new Date(Date.now() - 3 * 365 * 24 * 3600 * 1000).toISOString().slice(0, 10);
  const dateField = type === 'series' ? 'first_air_date' : 'primary_release_date';
  const voteMin = type === 'series' ? 100 : 300;
  const candidates = [];
  for (let page = 1; page <= 3 && candidates.length < 60; page++) {
    const url = `https://api.themoviedb.org/3/discover/${kind}?api_key=${TMDB_KEY}&language=hu-HU&sort_by=popularity.desc&vote_count.gte=${voteMin}&with_original_language=en|hu&without_genres=10763,10767,10764&${dateField}.gte=${from}&${dateField}.lte=${to}&page=${page}&include_adult=false`;
    let data = await fetchJson(url, 20000).catch(e => { log('TMDB discover hiba:', e.message); return null; });
    if (!data) { // egyszeri újrapróbálás átmeneti hibánál
      await new Promise(r => setTimeout(r, 2000));
      data = await fetchJson(url, 20000).catch(e => { log('TMDB discover hiba (újra):', e.message); return null; });
    }
    if (!data || !(data.results || []).length) break;
    candidates.push(...data.results.filter(i => (i.title || i.name) && i.poster_path));
  }
  const verified = [];
  const queue = [...candidates];
  async function worker() {
    while (queue.length && verified.length < 40) {
      const item = queue.shift();
      const meta = candidateMeta(type, item);
      if (await hasPlayable(meta, cfg).catch(() => false)) verified.push({ item, rank: candidates.indexOf(item) });
    }
  }
  await Promise.all([worker(), worker(), worker()]);
  verified.sort((a, b) => a.rank - b.rank);
  const items = verified.slice(0, 40).map(v => catalogItem(type, v.item));
  log('Ellenőrzött katalógus', type, items.length, 'cím', candidates.length, 'jelöltből');
  return items;
}

function getVerifiedCatalog(type, cfg) {
  const key = type + ':' + [...cfg.off].sort().join(',');
  const hit = verifiedCache.get(key);
  if (hit && hit.expires > Date.now()) return Promise.resolve(hit.items);
  if (!verifiedInflight.has(key)) {
    const job = buildVerifiedCatalog(type, cfg)
      .then(items => {
        if (items.length) verifiedCache.set(key, { items, expires: Date.now() + 12 * 3600 * 1000 });
        return items.length ? items : (hit ? hit.items : items);
      })
      .catch(e => { log('Ellenőrzött katalógus hiba:', e.message); return hit ? hit.items : []; })
      .finally(() => verifiedInflight.delete(key));
    verifiedInflight.set(key, job);
  }
  // Lejárt, de van régi lista: azonnal azt adjuk, frissítés háttérben.
  if (hit) return Promise.resolve(hit.items);
  return verifiedInflight.get(key);
}

async function getCatalog(type, catalogId, extra = {}, cfg = decodeConfig(null)) {
  if (!TMDB_KEY) return [];
  const skip = parseInt(extra.skip || '0', 10) || 0;
  const search = (extra.search || '').trim();
  if (!search && (catalogId === 'hu-movies-new' || catalogId === 'hu-series-new')) {
    const items = await getVerifiedCatalog(type, cfg);
    return items.slice(skip, skip + 20);
  }
  const page = Math.floor(skip / 20) + 1;
  const key = `${type}:${catalogId}:${page}:${search}`;
  const hit = catalogCache.get(key);
  if (hit && hit.expires > Date.now()) return hit.items;

  const kind = type === 'series' ? 'tv' : 'movie';
  let url;
  if (search) {
    url = `https://api.themoviedb.org/3/search/${kind}?api_key=${TMDB_KEY}&language=hu-HU&query=${encodeURIComponent(search)}&page=${page}&include_adult=false`;
  } else {
    const today = new Date(Date.now() - 90 * 24 * 3600 * 1000).toISOString().slice(0, 10);
    const dateFilter = type === 'series' ? `first_air_date.lte=${today}` : `primary_release_date.lte=${today}`;
    url = `https://api.themoviedb.org/3/discover/${kind}?api_key=${TMDB_KEY}&language=hu-HU&sort_by=popularity.desc&vote_count.gte=1000&with_original_language=en|hu&without_genres=10763,10767,10764&${dateFilter}&page=${page}&include_adult=false`;
  }
  const data = await fetchJson(url, 20000);
  const items = (data.results || [])
    .filter(item => (item.title || item.name) && item.poster_path)
    .map(item => catalogItem(type, item));
  catalogCache.set(key, { items, expires: Date.now() + 6 * 3600 * 1000 });
  return items;
}

async function getMetaDetail(type, rawId) {
  if (!TMDB_KEY || !rawId.startsWith('tmdb:')) return null;
  const tmdbId = rawId.split(':')[1];
  const kind = type === 'series' ? 'tv' : 'movie';
  const item = await fetchJson(
    `https://api.themoviedb.org/3/${kind}/${tmdbId}?api_key=${TMDB_KEY}&language=hu-HU`, 20000);
  const meta = {
    ...catalogItem(type, item),
    genres: (item.genres || []).map(g => g.name),
    runtime: item.runtime ? item.runtime + ' perc' : undefined,
  };
  if (type === 'series' && Array.isArray(item.seasons)) {
    const videos = [];
    for (const season of item.seasons) {
      if (!season.season_number || season.season_number < 1) continue;
      try {
        const detail = await fetchJson(
          `https://api.themoviedb.org/3/tv/${tmdbId}/season/${season.season_number}?api_key=${TMDB_KEY}&language=hu-HU`, 20000);
        for (const ep of detail.episodes || []) {
          videos.push({
            id: `tmdb:${tmdbId}:${ep.season_number}:${ep.episode_number}`,
            title: ep.name || `${ep.episode_number}. rész`,
            season: ep.season_number,
            episode: ep.episode_number,
            released: ep.air_date ? ep.air_date + 'T00:00:00.000Z' : undefined,
            overview: ep.overview || undefined,
            thumbnail: tmdbPoster(ep.still_path, 'w300'),
          });
        }
      } catch (e) { log('Évad meta hiba:', e.message); }
    }
    meta.videos = videos;
  }
  return meta;
}

const manifest = {
  id: 'hu.sajat.magyar-addon',
  version: '0.5.1',
  name: 'Saját Magyar Streaming',
  description: 'Saját üzemeltetésű magyar szinkronos források, beállítási oldallal',
  logo: LOGO_URL,
  background: LOGO_URL,
  resources: ['catalog', 'meta', 'stream'],
  types: ['movie', 'series'],
  idPrefixes: ['tt', 'tmdb:'],
  catalogs: CATALOGS.map(c => ({ ...c, extra: [{ name: 'skip' }, { name: 'search' }] })),
  behaviorHints: { configurable: true, configurationRequired: false },
};

function buildManifest(cfg, req) {
  const host = req && req.headers && req.headers.host;
  const proto = (req && req.headers && req.headers['x-forwarded-proto']) || 'http';
  const logo = LOGO && host ? `${proto}://${host}/logo.png` : LOGO_URL;
  return {
    ...manifest,
    logo,
    background: logo,
    catalogs: manifest.catalogs.filter(c => !(cfg.catOff || []).includes(c.id)),
  };
}

function sendJson(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}


function configurePage(cfg) {
  const rows = SOURCES.map(s => `
      <label class="row"><input type="checkbox" data-source="${s.id}" ${cfg.off.includes(s.id) ? '' : 'checked'}> ${s.name}</label>`).join('');
  const catRows = CATALOGS.map(c => `
      <label class="row"><input type="checkbox" data-catalog="${c.id}" ${(cfg.catOff || []).includes(c.id) ? '' : 'checked'}> ${c.name}</label>`).join('');
  return `<!DOCTYPE html>
<html lang="hu"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Saját Magyar Streaming — beállítások</title>
<link rel="icon" type="image/png" href="/logo.png">
<style>
body{font-family:system-ui,sans-serif;background:#14161a;color:#eee;margin:0;padding:24px}
main{max-width:560px;margin:0 auto}h1{font-size:22px}h2{font-size:16px;margin-top:28px}
.row{display:block;padding:8px 10px;background:#1e2128;border-radius:8px;margin:6px 0;cursor:pointer}
select,input[type=number]{background:#1e2128;color:#eee;border:1px solid #444;border-radius:8px;padding:8px}
button{background:#7c3aed;color:#fff;border:0;border-radius:8px;padding:12px 20px;font-size:16px;cursor:pointer;margin-top:24px}
button.secondary{background:#2a2e38}
textarea{width:100%;box-sizing:border-box;background:#1e2128;color:#eee;border:1px solid #444;border-radius:8px;padding:10px;margin-top:12px;font-family:monospace;font-size:13px}
.note{color:#bbb;line-height:1.5}ol{line-height:1.6;padding-left:22px}
a{color:#b79cff}
</style></head><body><main>
<h1><img src="/logo.png" alt="" width="40" height="40" style="vertical-align:-10px;border-radius:9px;margin-right:10px">Saját Magyar Streaming — beállítások</h1>
<h2>Katalógusok a kezdőképernyőn</h2>
<div id="catalogs">${catRows}
</div>
<p class="note">Az újdonságsorokba csak olyan cím kerül, amelyhez legalább egy forrás tényleges találatot ad.</p>
<h2>Források</h2>
<div id="sources">${rows}
</div>
<h2>Sorrend</h2>
<select id="sort">
  <option value="source" ${cfg.sort === 'source' ? 'selected' : ''}>Forrás szerint</option>
  <option value="quality" ${cfg.sort === 'quality' ? 'selected' : ''}>Minőség szerint (jobb elöl)</option>
</select>
<h2>Maximum találat forrásonként (0 = korlátlan)</h2>
<input type="number" id="max" min="0" max="50" value="${cfg.maxPerSource}">
<br><button id="copy">Cím másolása</button>
<textarea id="url" rows="3" readonly></textarea>
<p id="copied" class="note" aria-live="polite"></p>
<h2>Kézi felvétel Nuvióba</h2>
<ol>
<li>Állítsd be a forrásokat, majd nyomd meg a „Cím másolása” gombot.</li>
<li>Nuvióban: Beállítások → Addons → addon hozzáadása címmel, illeszd be a másolt manifest címet.</li>
<li>A régi változatot töröld ugyanott, hogy ne duplázódjon.</li>
</ol>
<p class="note">A beállítás a manifest címébe kódolódik: minden változtatáshoz új címet kell felvenni.</p>
<button id="install" class="secondary">Telepítés Stremióban</button>
<p class="note">Ez a gomb csak Stremióban működik, Nuvióban a fenti kézi felvételt használd.</p>
<script>
function currentConfig(){
  const off=[...document.querySelectorAll('[data-source]')].filter(c=>!c.checked).map(c=>c.dataset.source);
  const catOff=[...document.querySelectorAll('[data-catalog]')].filter(c=>!c.checked).map(c=>c.dataset.catalog);
  const maxPerSource=parseInt(document.getElementById('max').value,10)||0;
  const sort=document.getElementById('sort').value;
  return {off,maxPerSource,sort,catOff};
}
function manifestUrl(){
  const cfg=currentConfig();
  const encoded=btoa(JSON.stringify(cfg)).split('+').join('-').split('/').join('_').replace(/=+$/,'');
  const empty=cfg.off.length===0&&cfg.maxPerSource===0&&cfg.sort==='source'&&cfg.catOff.length===0;
  return location.origin+(empty?'':'/'+encoded)+'/manifest.json';
}
function refresh(){document.getElementById('url').value=manifestUrl();document.getElementById('copied').textContent='';}
document.addEventListener('change',refresh);refresh();
document.getElementById('copy').onclick=async()=>{
  const field=document.getElementById('url');
  field.select();field.setSelectionRange(0,field.value.length);
  try{await navigator.clipboard.writeText(field.value);}
  catch(e){document.execCommand('copy');}
  document.getElementById('copied').textContent='Cím másolva: '+field.value;
};
document.getElementById('install').onclick=()=>{
  location.href='stremio://'+manifestUrl().split('://')[1];
};
</script>
</main></body></html>`;
}

function sendHtml(res, code, html) {
  res.writeHead(code, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Length': Buffer.byteLength(html), 'Cache-Control': 'no-store' });
  res.end(html);
}

async function handler(req, res) {
  try {
    const url = new URL(req.url, 'http://localhost');
    const path = decodeURIComponent(url.pathname);
    if (path === '/logo.png' && LOGO) {
      res.writeHead(200, { 'Content-Type': 'image/png', 'Content-Length': LOGO.length, 'Cache-Control': 'public, max-age=86400', 'Access-Control-Allow-Origin': '*' });
      return res.end(LOGO);
    }
    if (path === '/configure') return sendHtml(res, 200, configurePage(decodeConfig(null)));
    const cfgMatch = path.match(/^\/([A-Za-z0-9_-]+)(\/manifest\.json|\/configure|\/(?:stream|catalog|meta)\/(?:movie|series)\/.+\.json)$/);
    const cfg = cfgMatch ? decodeConfig(cfgMatch[1]) : decodeConfig(null);
    const effPath = cfgMatch ? cfgMatch[2] : path;
    if (effPath === '/configure') return sendHtml(res, 200, configurePage(cfg));
    if (effPath === '/manifest.json') return sendJson(res, 200, buildManifest(cfg, req));
    if (path === '/api/health') {
      return sendJson(res, 200, {
        status: 'ok', version: manifest.version,
        uptimeSec: Math.floor((Date.now() - startedAt) / 1000),
        sources: Object.fromEntries(Object.entries(stats).map(([k, v]) => [k, {
          ...v, breakerUntil: v.breakerUntil > Date.now() ? new Date(v.breakerUntil).toISOString() : null,
        }])),
      });
    }

    const catMatch = effPath.match(/^\/catalog\/(movie|series)\/([^/]+?)(?:\/([^/]+))?\.json$/);
    if (catMatch) {
      const extra = {};
      if (catMatch[3]) {
        for (const pair of catMatch[3].split('&')) {
          const [k, v] = pair.split('=');
          if (k) extra[decodeURIComponent(k)] = decodeURIComponent(v || '');
        }
      }
      const metas = await getCatalog(catMatch[1], catMatch[2], extra, cfg).catch(e => { log('Katalógus hiba:', e.message); return []; });
      return sendJson(res, 200, { metas });
    }
    const metaMatch = effPath.match(/^\/meta\/(movie|series)\/(.+)\.json$/);
    if (metaMatch) {
      const meta = await getMetaDetail(metaMatch[1], metaMatch[2]).catch(e => { log('Meta hiba:', e.message); return null; });
      return sendJson(res, 200, { meta });
    }
    const m = effPath.match(/^\/stream\/(movie|series)\/(.+)\.json$/);
    if (m) {
      const t0 = Date.now();
      const streams = await getStreams(m[1], m[2], cfg);
      log('stream', m[1], m[2], '->', streams.length, 'találat', Date.now() - t0, 'ms');
      return sendJson(res, 200, {
        streams: streams.map(s => ({
          url: s.url,
          name: s.name || s._source,
          title: s.title || s.name || s._source,
          behaviorHints: s.behaviorHints || undefined,
        })),
      });
    }
    if (path === '/' ) return sendJson(res, 200, { name: manifest.name, manifest: '/manifest.json', health: '/api/health' });
    return sendJson(res, 404, { error: 'not found' });
  } catch (e) {
    log('Szerver hiba:', e.stack || e.message);
    return sendJson(res, 500, { streams: [] });
  }
}

module.exports = handler;
module.exports.decorateStreams = decorateStreams;

// Helyi/otthoni futtatás: node server.js
// Vercelen az api/index.js hívja ugyanezt a kezelőt serverless függvényként.
if (require.main === module) {
  const server = http.createServer(handler);
  server.listen(PORT, () => {
    log(`Saját magyar addon fut: ${PORT}, források: ${SOURCES.map(s => s.id).join(', ')}`);
    if (TMDB_KEY) {
      // Ellenőrzött újdonságsorok előmelegítése háttérben, hogy az
      // első katalóguskérés ne várjon a forrásellenőrzésre.
      setTimeout(async () => {
        for (const type of ['movie', 'series']) {
          await getVerifiedCatalog(type, decodeConfig(null)).catch(() => []);
        }
        log('Ellenőrzött katalógusok előmelegítve');
      }, 5000);
    }
  });
}
