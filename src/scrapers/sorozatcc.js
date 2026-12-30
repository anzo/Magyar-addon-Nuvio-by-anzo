'use strict';
/*
 * Sorozat.cc forrásmodul — saját megvalósítás.
 * A fejléc-kereső Laravel Livewire komponens: a főoldalról vett
 * snapshot + CSRF token mellett POST /livewire/update, searchkeyword
 * frissítéssel. Film részletezőn iframe beágyazás, epizódnál az
 * évadoldal episode-links komponensének setIframeUrl hívása adja
 * a lejátszót.
 */

const {
  makeJar, fetchPage, decodeEntities, stripTags, candidateMatches,
  extractEmbeds, resolveEmbedList, toStreams,
} = require('./_common');

const BASE = 'https://sorozat.cc';

function csrfOf(html) {
  return (html.match(/csrf-token" content="([^"]+)"/) || [])[1] || null;
}

function snapshotsOf(html) {
  return [...html.matchAll(/wire:snapshot="([^"]+)"/g)]
    .map((m) => decodeEntities(m[1]));
}

async function livewire(jar, csrf, referer, snapshot, updates, calls) {
  const page = await fetchPage(`${BASE}/livewire/update`, {
    jar,
    method: 'POST',
    body: JSON.stringify({ components: [{ snapshot, updates, calls }] }),
    headers: {
      'Content-Type': 'application/json',
      'X-CSRF-TOKEN': csrf,
      'X-Livewire': 'true',
      Referer: referer,
    },
    timeoutMs: 9000,
  });
  if (!page || page.status !== 200) return null;
  try {
    const data = JSON.parse(page.text);
    const comp = data.components && data.components[0];
    return comp && comp.effects ? comp.effects.html || '' : null;
  } catch {
    return null;
  }
}

async function search(jar, csrf, snapshot, query) {
  const html = await livewire(jar, csrf, BASE + '/', snapshot,
    { searchkeyword: query }, []);
  if (!html) return [];
  const out = [];
  const seen = new Set();
  for (const m of html.matchAll(/href="(\/(?:film|sorozat)\/\d+\/[^"]+)"[^>]*>(.*?)<\/a>/gs)) {
    if (seen.has(m[1])) continue;
    seen.add(m[1]);
    out.push({ path: m[1], title: stripTags(m[2]) });
  }
  return out;
}

async function scrapeSorozatCc(meta) {
  try {
    const jar = makeJar();
    const home = await fetchPage(BASE + '/', { jar });
    if (!home || home.status !== 200) return [];
    const csrf = csrfOf(home.text);
    const snapshot = snapshotsOf(home.text).find((s) => s.includes('"name":"search"'));
    if (!csrf || !snapshot) return [];

    const wantKind = meta.type === 'series' ? '/sorozat/' : '/film/';
    const queries = [meta.hungarianTitle, meta.englishTitle]
      .filter((q, i, a) => q && a.indexOf(q) === i);
    let match = null;
    for (const q of queries) {
      for (const hit of await search(jar, csrf, snapshot, q)) {
        if (!hit.path.startsWith(wantKind)) continue;
        // A találati cím végén évszám és értékelés áll: „Dűne 2021 8”.
        const cleanTitle = hit.title.replace(/\s+((?:19|20)\d{2})\s+\d+(?:\.\d+)?$/, ' $1');
        const parsed = candidateMatches(meta, cleanTitle);
        if (!parsed) continue;
        match = { hit, parsed };
        break;
      }
      if (match) break;
    }
    if (!match) return [];

    if (meta.type !== 'series') {
      const url = BASE + match.hit.path;
      const page = await fetchPage(url, { jar, headers: { Referer: BASE + '/' } });
      if (!page || page.status !== 200) return [];
      const imdb = (page.text.match(/\b(tt\d{7,})\b/) || [])[1];
      if (meta.imdbId && imdb && imdb !== meta.imdbId) return [];
      const embeds = extractEmbeds(page.text, url);
      const resolved = await resolveEmbedList(embeds, url, 3);
      return toStreams('Sorozat.cc', meta, match.parsed.title, resolved);
    }

    // Epizód: évadoldal, getLinks(rész, epizódId, sorozatId) térkép,
    // majd setIframeUrl(epizódId, beágyazásId) Livewire hívás.
    const seasonUrl = `${BASE}${match.hit.path}/evad/${Number(meta.season) || 1}`;
    const page = await fetchPage(seasonUrl, { jar, headers: { Referer: BASE + '/' } });
    if (!page || page.status !== 200) return [];
    const epMap = new Map();
    for (const m of page.text.matchAll(/getLinks\((\d+),\s*(\d+),\s*\d+\)/g)) {
      epMap.set(parseInt(m[1], 10), m[2]);
    }
    const episodeId = epMap.get(Number(meta.episode) || 1);
    if (!episodeId) return [];
    const embedIds = [...page.text.matchAll(
      new RegExp(`setIframeUrl\\(${episodeId},\\s*(\\d+)\\)`, 'g'))]
      .map((m) => m[1])
      .filter((id, i, a) => a.indexOf(id) === i);
    if (!embedIds.length) return [];

    const pageCsrf = csrfOf(page.text) || csrf;
    const epSnapshot = snapshotsOf(page.text)
      .find((s) => s.includes('series.episode-links'));
    if (!epSnapshot) return [];

    const embeds = [];
    for (const embedId of embedIds.slice(0, 2)) {
      const html = await livewire(jar, pageCsrf, seasonUrl, epSnapshot, {},
        [{ path: '', method: 'setIframeUrl', params: [Number(episodeId), Number(embedId)] }]);
      if (!html) continue;
      for (const embed of extractEmbeds(html, seasonUrl)) {
        if (!embeds.includes(embed)) embeds.push(embed);
      }
    }
    const resolved = await resolveEmbedList(embeds, seasonUrl, 3);
    return toStreams('Sorozat.cc', meta, match.parsed.title, resolved);
  } catch {
    return [];
  }
}

module.exports = { scrapeSorozatCc };
