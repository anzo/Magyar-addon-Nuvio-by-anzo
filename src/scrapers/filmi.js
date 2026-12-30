'use strict';
/*
 * Filmi.hu forrásmodul — saját megvalósítás.
 * Keresés: /?search=<cím>, találatok /video/<id> oldalak.
 * A részletezőn IMDb-azonosító és megjelenési év is szerepel,
 * a lejátszó iframe data-src-ben van.
 */

const {
  fetchPage, stripTags, candidateMatches, extractEmbeds,
  resolveEmbedList, toStreams,
} = require('./_common');

const BASE = 'https://filmi.hu';

async function search(query) {
  const page = await fetchPage(`${BASE}/?search=${encodeURIComponent(query)}`);
  if (!page || page.status !== 200) return [];
  const out = [];
  const seen = new Set();
  for (const m of page.text.matchAll(/href="(\/video\/\d+)"[^>]*>(.*?)<\/a>/gs)) {
    const title = stripTags(m[2]);
    if (!title || seen.has(m[1])) continue;
    seen.add(m[1]);
    out.push({ url: BASE + m[1], title });
  }
  return out;
}

async function scrapeFilmi(meta) {
  try {
    const queries = [meta.hungarianTitle, meta.englishTitle]
      .filter((q, i, a) => q && a.indexOf(q) === i);
    const candidates = [];
    const seen = new Set();
    for (const q of queries) {
      for (const hit of await search(q)) {
        if (seen.has(hit.url)) continue;
        seen.add(hit.url);
        const parsed = candidateMatches(meta, hit.title);
        if (!parsed) continue;
        // Sorozatnál a jelölés nélküli találatot a részletező címe
        // alapján ellenőrizzük lentebb.
        candidates.push({ ...hit, parsed });
        if (candidates.length >= 3) break;
      }
      if (candidates.length) break;
    }

    const results = [];
    for (const cand of candidates) {
      const page = await fetchPage(cand.url, { headers: { Referer: BASE + '/' } });
      if (!page || page.status !== 200) continue;
      // IMDb-azonosító ellenőrzése, ha mindkét oldalon ismert.
      const imdb = (page.text.match(/imdb\.com\/title\/(tt\d+)/) || [])[1];
      if (meta.imdbId && imdb && imdb !== meta.imdbId) continue;
      if (meta.type === 'series') {
        const detailTitle = (page.text.match(/<title>([^<]*)<\/title>/) || [])[1] || '';
        const dp = candidateMatches(meta, detailTitle.replace(/\s+teljes sorozat.*$/i, ''));
        if (!dp || dp.episode !== Number(meta.episode) ||
            (dp.season !== null && dp.season !== Number(meta.season))) continue;
      }
      const year = (page.text.match(/"datePublished"\s*:\s*"(\d{4})"/) || [])[1];
      if (meta.type !== 'series' && year && meta.year &&
          Math.abs(Number(year) - Number(meta.year)) > 1) continue;
      const embeds = extractEmbeds(page.text, cand.url);
      const resolved = await resolveEmbedList(embeds, cand.url, 3);
      results.push(...toStreams('Filmi.hu', meta, cand.parsed.title, resolved));
      if (results.length) break;
    }
    return results;
  } catch {
    return [];
  }
}

module.exports = { scrapeFilmi };
