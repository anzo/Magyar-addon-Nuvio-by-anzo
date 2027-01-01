'use strict';
/*
 * Metaadat-feloldás TMDB azonosítóból a bővítményhez.
 * Sorrend:
 *  1. TMDB API a felhasználó saját kulcsával, vagy a Nuvio futtatója
 *     által globálisan átadott TMDB_API_KEY értékkel (magyar +
 *     eredeti cím, évszám, hossz, IMDb id). Korábban csak a saját
 *     kulcsot néztük, ezért a legtöbb készüléken a lassabb és
 *     hiányosabb Wikidata-út futott, ami több címnél üres találatot
 *     adott, mielőtt a forráskeresés elindult volna.
 *  2. Wikidata (kulcs nélkül): a TMDB azonosító tulajdonság alapján
 *     magyar/angol cím, évszám, IMDb id; az angol címet és hosszt
 *     szükség esetén a Cinemeta egészíti ki.
 * A kulcsot sosem ágyazzuk a kódba és nem naplózzuk.
 */

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36';

function settings() {
  try {
    if (typeof globalThis !== 'undefined' && globalThis.SCRAPER_SETTINGS) {
      return globalThis.SCRAPER_SETTINGS;
    }
  } catch (e) { /* nincs beállítás */ }
  return {};
}

async function fetchJson(url, timeoutMs, userAgent) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs || 6000);
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': userAgent || UA, Accept: 'application/json,*/*' },
      signal: ctrl.signal,
    });
    if (!res || (res.status && res.status >= 400)) return null;
    if (typeof res.json === 'function') return await res.json();
    return JSON.parse(await res.text());
  } catch (e) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

const metaCache = {};

async function metaFromTmdb(tmdbId, mediaType, season, episode, apiKey) {
  const kind = mediaType === 'tv' ? 'tv' : 'movie';
  const item = await fetchJson(
    `https://api.themoviedb.org/3/${kind}/${encodeURIComponent(tmdbId)}?api_key=${encodeURIComponent(apiKey)}&language=hu-HU&append_to_response=external_ids`,
    6000
  );
  if (!item || (!item.title && !item.name)) return null;
  const hu = item.title || item.name || null;
  const en = item.original_title || item.original_name || null;
  const date = item.release_date || item.first_air_date || '';
  const year = date ? String(date).slice(0, 4) : null;
  const runtime = item.runtime || (item.episode_run_time && item.episode_run_time[0]) || null;
  const imdbId = item.imdb_id || (item.external_ids && item.external_ids.imdb_id) || null;
  return {
    type: mediaType === 'tv' ? 'series' : 'movie',
    imdbId,
    tmdbId: String(tmdbId),
    season: season || null,
    episode: episode || null,
    hungarianTitle: hu || en,
    englishTitle: en || hu,
    year,
    runtime,
  };
}

function claimValue(claims, prop) {
  const list = claims && claims[prop];
  if (!list || !list.length) return null;
  const snak = list[0] && list[0].mainsnak;
  return snak && snak.datavalue ? snak.datavalue.value : null;
}

async function metaFromWikidata(tmdbId, mediaType, season, episode) {
  // P4947 = TMDB filmazonosító, P4983 = TMDB sorozatazonosító
  const prop = mediaType === 'tv' ? 'P4983' : 'P4947';
  const search = await fetchJson(
    'https://www.wikidata.org/w/api.php?action=query&list=search&format=json&srsearch=' +
      encodeURIComponent(`haswbstatement:${prop}=${tmdbId}`),
    5000,
    'MagyarAddonPlugin/1.0 (Nuvio plugin meta lookup)'
  );
  const hit = search && search.query && search.query.search && search.query.search[0];
  if (!hit || !hit.title) return null;

  const data = await fetchJson(
    'https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=labels|aliases|claims&languages=hu|en&ids=' +
      encodeURIComponent(hit.title),
    5000,
    'MagyarAddonPlugin/1.0 (Nuvio plugin meta lookup)'
  );
  const entity = data && data.entities && data.entities[hit.title];
  if (!entity) return null;

  const labels = entity.labels || {};
  const aliases = entity.aliases || {};
  let hu = labels.hu && labels.hu.value;
  let en = labels.en && labels.en.value;
  if (!hu && aliases.hu && aliases.hu[0]) hu = aliases.hu[0].value;
  if (!en && aliases.en && aliases.en[0]) en = aliases.en[0].value;
  // P1476 = cím (monolingvális), ha címke nincs
  const titleClaims = (entity.claims && entity.claims.P1476) || [];
  for (const claim of titleClaims) {
    const value = claim && claim.mainsnak && claim.mainsnak.datavalue && claim.mainsnak.datavalue.value;
    if (!value || !value.text) continue;
    if (value.language === 'hu' && !hu) hu = value.text;
    if (value.language === 'en' && !en) en = value.text;
  }

  const dateValue = claimValue(entity.claims, 'P577') || claimValue(entity.claims, 'P580');
  let year = dateValue && dateValue.time ? String(dateValue.time).replace(/^\+/, '').slice(0, 4) : null;
  const imdbId = claimValue(entity.claims, 'P345') || null;
  let runtime = null;

  // Angol cím / évszám / hossz kiegészítése Cinemetáról, ha van IMDb id
  if (imdbId && (!en || !year || !runtime)) {
    const type = mediaType === 'tv' ? 'series' : 'movie';
    const cm = await fetchJson(`https://v3-cinemeta.strem.io/meta/${type}/${imdbId}.json`, 6000);
    const m = cm && cm.meta;
    if (m) {
      en = en || m.name || null;
      year = year || (m.releaseInfo ? String(m.releaseInfo).slice(0, 4) : null);
      runtime = m.runtime ? parseInt(m.runtime, 10) : null;
    }
  }

  if (!hu && !en) return null;
  return {
    type: mediaType === 'tv' ? 'series' : 'movie',
    imdbId,
    tmdbId: String(tmdbId),
    season: season || null,
    episode: episode || null,
    hungarianTitle: hu || en,
    englishTitle: en || hu,
    year,
    runtime,
  };
}

function normalizeArgs(tmdbId, mediaType, season, episode) {
  // A Nuvio változatonként eltérően adhatja át: „603”, 603 vagy
  // „tmdb:603”, a típus pedig „movie”/„tv” vagy „series” is lehet.
  const id = String(tmdbId == null ? '' : tmdbId).replace(/^tmdb:/i, '').trim();
  const type = /^(tv|series|show)$/i.test(String(mediaType || '')) ? 'tv' : 'movie';
  const s = season == null || season === '' ? null : parseInt(season, 10);
  const e = episode == null || episode === '' ? null : parseInt(episode, 10);
  return {
    tmdbId: id,
    mediaType: type,
    season: Number.isFinite(s) ? s : null,
    episode: Number.isFinite(e) ? e : null,
  };
}

function tmdbApiKey() {
  const own = String(settings().tmdbApiKey || '').trim();
  if (own) return own;
  try {
    if (typeof globalThis !== 'undefined' && globalThis.TMDB_API_KEY) {
      return String(globalThis.TMDB_API_KEY).trim();
    }
  } catch (e) { /* nincs futtatói kulcs */ }
  return '';
}

async function resolveMeta(rawTmdbId, rawMediaType, rawSeason, rawEpisode) {
  const { tmdbId, mediaType, season, episode } =
    normalizeArgs(rawTmdbId, rawMediaType, rawSeason, rawEpisode);
  if (!tmdbId) return null;
  const key = `${mediaType}:${tmdbId}:${season || ''}:${episode || ''}`;
  if (metaCache[key]) return metaCache[key];

  const apiKey = tmdbApiKey();
  let meta = null;
  if (apiKey) meta = await metaFromTmdb(tmdbId, mediaType, season, episode, apiKey);
  if (!meta || !meta.hungarianTitle) {
    meta = (await metaFromWikidata(tmdbId, mediaType, season, episode)) || meta;
  }
  if (meta && meta.hungarianTitle) metaCache[key] = meta;
  return meta;
}

module.exports = { resolveMeta, settings };
