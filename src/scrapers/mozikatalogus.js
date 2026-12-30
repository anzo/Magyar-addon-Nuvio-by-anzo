'use strict';
/*
 * Mozikatalógus (mozikatalogus.hu) forrásmodul — saját megvalósítás.
 * Gyorskereső: POST /filmlistaban-kereses {title} (Laravel XSRF sütivel).
 * Részletező: /film/<slug>, epizód: /film/<slug>/<évad>-evad/<rész>-resz.
 * A beágyazások JSON-ban szerepelnek az oldalon, nyelvi jelöléssel.
 */

const {
  makeJar, fetchPage, decodeEntities, candidateMatches,
  extractEmbeds, resolveEmbedList, toStreams,
} = require('./_common');

const BASE = 'https://mozikatalogus.hu';

async function quickSearch(jar, query) {
  const page = await fetchPage(`${BASE}/filmlistaban-kereses`, {
    jar,
    method: 'POST',
    body: JSON.stringify({ title: query }),
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
      'X-XSRF-TOKEN': decodeURIComponent(jar.get('XSRF-TOKEN') || ''),
      Referer: BASE + '/',
    },
  });
  if (!page || page.status !== 200) return [];
  try {
    const data = JSON.parse(page.text);
    return Array.isArray(data.films) ? data.films : [];
  } catch {
    return [];
  }
}

function rank(url) {
  if (url.includes('videa.hu')) return 0;
  if (url.includes('indavideo.hu')) return 1;
  if (url.includes('ok.ru')) return 3;
  return 2;
}

async function scrapeMozikatalogus(meta) {
  try {
    const jar = makeJar();
    const home = await fetchPage(BASE + '/', { jar });
    if (!home || home.status !== 200) return [];

    const queries = [meta.hungarianTitle, meta.englishTitle]
      .filter((q, i, a) => q && a.indexOf(q) === i);
    let match = null;
    for (const q of queries) {
      const hits = await quickSearch(jar, q);
      for (const hit of hits) {
        if (!hit.slug) continue;
        const parsed = candidateMatches(meta, hit.hungarian_title, hit.original_title);
        if (!parsed) continue;
        if (meta.type !== 'series' && hit.release_date && meta.year &&
            Math.abs(Number(hit.release_date) - Number(meta.year)) > 1) continue;
        match = { hit, parsed };
        break;
      }
      if (match) break;
    }
    if (!match) return [];

    const detailUrl = meta.type === 'series'
      ? `${BASE}/film/${match.hit.slug}/${Number(meta.season) || 1}-evad/${Number(meta.episode) || 1}-resz`
      : `${BASE}/film/${match.hit.slug}`;
    const page = await fetchPage(detailUrl, { jar, headers: { Referer: BASE + '/' } });
    if (!page || page.status !== 200) return [];

    // Magyar nyelvű beágyazások előnyben: a JSON-ban language:"hu" jelöli.
    const huEmbeds = [];
    for (const m of page.text.matchAll(/&quot;language&quot;:&quot;hu&quot;,&quot;url&quot;:&quot;([^&]+?)&quot;/gi)) {
      const u = decodeEntities(m[1]).replace(/\\\//g, '/');
      if (!huEmbeds.includes(u)) huEmbeds.push(u);
    }
    const embeds = [...huEmbeds, ...extractEmbeds(page.text, detailUrl)]
      .filter((u, i, a) => a.indexOf(u) === i)
      // Videa/Indavideo előnyben: az ok.ru aláírt HLS címe gyorsan lejár.
      .sort((a, b) => rank(a) - rank(b));
    const resolved = await resolveEmbedList(embeds, detailUrl, 4);
    const title = (match.hit.hungarian_title || meta.hungarianTitle || '')
      .replace(/\s*-\s*(?:19|20)\d{2}$/, '');
    return toStreams('Mozikatalógus', meta, title, resolved);
  } catch {
    return [];
  }
}

module.exports = { scrapeMozikatalogus };
