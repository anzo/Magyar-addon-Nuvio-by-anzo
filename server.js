// Saját magyar Nuvio/Stremio addon — tiszta saját kód, saját üzemeltetésre.
const http = require('http');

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
  version: '0.5.0',
  name: 'Saját Magyar Streaming',
  description: 'Saját üzemeltetésű magyar szinkronos források, beállítási oldallal',
  resources: ['catalog', 'meta', 'stream'],
  types: ['movie', 'series'],
  idPrefixes: ['tt', 'tmdb:'],
  catalogs: CATALOGS.map(c => ({ ...c, extra: [{ name: 'skip' }, { name: 'search' }] })),
  behaviorHints: { configurable: true, configurationRequired: false },
};

function buildManifest(cfg) {
  return {
    ...manifest,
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
<h1>Saját Magyar Streaming — beállítások</h1>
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
    if (path === '/configure') return sendHtml(res, 200, configurePage(decodeConfig(null)));
    const cfgMatch = path.match(/^\/([A-Za-z0-9_-]+)(\/manifest\.json|\/configure|\/(?:stream|catalog|meta)\/(?:movie|series)\/.+\.json)$/);
    const cfg = cfgMatch ? decodeConfig(cfgMatch[1]) : decodeConfig(null);
    const effPath = cfgMatch ? cfgMatch[2] : path;
    if (effPath === '/configure') return sendHtml(res, 200, configurePage(cfg));
    if (effPath === '/manifest.json') return sendJson(res, 200, buildManifest(cfg));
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
