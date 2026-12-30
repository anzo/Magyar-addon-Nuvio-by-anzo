'use strict';
/*
 * OnlineFilmekIngyen (onlinefilmekingyen1.com) forrásmodul — saját
 * megvalósítás. WordPress REST kereső, a részletezőn hash-sel jelölt
 * lejátszók; a hash a /wp-json/dbmovies/v1/sources/go/<hash> oldalon
 * keresztül, munkamenet-sütivel oldódik fel beágyazott lejátszóra.
 */

const {
  makeJar, fetchPage, decodeEntities, candidateMatches,
  resolveEmbedList, toStreams,
} = require('./_common');

const BASE = 'https://www.onlinefilmekingyen1.com';

async function search(query) {
  const page = await fetchPage(
    `${BASE}/wp-json/wp/v2/search?search=${encodeURIComponent(query)}&per_page=30`);
  if (!page || page.status !== 200) return [];
  try {
    const data = JSON.parse(page.text);
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

// Hash feloldása beágyazott lejátszó URL-re a lejátszó-boot oldal
// id/sig paramétereivel (a válasz XOR-kódolt, a kulcs az oldalon van).
async function resolveHash(jar, hash, referer) {
  const goUrl = `${BASE}/wp-json/dbmovies/v1/sources/go/${hash}`;
  const boot = await fetchPage(goUrl, { jar, headers: { Referer: referer } });
  if (!boot || boot.status !== 200) return null;
  const id = (boot.text.match(/fd\.append\('id',\s*"([^"]+)"\)/) || [])[1];
  const sig = (boot.text.match(/fd\.append\('sig',\s*"([^"]+)"\)/) || [])[1];
  const key = (boot.text.match(/var k = "([^"]+)"/) || [])[1];
  if (!id || !sig || !key) return null;
  const body = new URLSearchParams({ action: 'wlv_resolve', id, sig }).toString();
  const res = await fetchPage(`${BASE}/wp-admin/admin-ajax.php`, {
    jar,
    method: 'POST',
    body,
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Referer: goUrl },
  });
  if (!res || res.status !== 200) return null;
  try {
    const data = JSON.parse(res.text);
    const p = data && data.data && data.data.p;
    if (!p) return null;
    const raw = Buffer.from(p, 'base64');
    let out = '';
    for (let i = 0; i < raw.length; i++) {
      out += String.fromCharCode(raw[i] ^ key.charCodeAt(i % key.length));
    }
    return /^https?:\/\//.test(out.trim()) ? out.trim() : null;
  } catch {
    return null;
  }
}

async function scrapeOnlineFilmekIngyen(meta) {
  try {
    const wantSubtype = meta.type === 'series' ? 'dbmvs-episodes' : 'dbmvs-movies';
    const queries = [meta.hungarianTitle, meta.englishTitle]
      .filter((q, i, a) => q && a.indexOf(q) === i);
    let match = null;
    for (const q of queries) {
      for (const hit of await search(q)) {
        if (hit.subtype !== wantSubtype || !hit.url) continue;
        const title = decodeEntities(hit.title || '');
        const parsed = candidateMatches(meta, title);
        if (!parsed) continue;
        if (meta.type === 'series' &&
            (parsed.season !== Number(meta.season) || parsed.episode !== Number(meta.episode))) continue;
        match = { hit, parsed, title };
        break;
      }
      if (match) break;
    }
    if (!match) return [];

    const jar = makeJar();
    const page = await fetchPage(match.hit.url, { jar, headers: { Referer: BASE + '/' } });
    if (!page || page.status !== 200) return [];
    const year = (page.text.match(/video:release_date" content="(\d{4})/) || [])[1];
    if (meta.type !== 'series' && year && meta.year &&
        Math.abs(Number(year) - Number(meta.year)) > 1) return [];

    const hashes = [...page.text.matchAll(/class="esd-item" data-hash="([a-f0-9]+)"/g)]
      .map((m) => m[1])
      .filter((h, i, a) => a.indexOf(h) === i);
    if (!hashes.length) return [];

    // Munkamenet indítása, enélkül a feloldó elutasít.
    await fetchPage(`${BASE}/wp-admin/admin-ajax.php`, {
      jar,
      method: 'POST',
      body: new URLSearchParams({ action: 'wlv_ses' }).toString(),
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', Referer: match.hit.url },
    });

    const embeds = [];
    for (const hash of hashes.slice(0, 3)) {
      const embed = await resolveHash(jar, hash, match.hit.url);
      if (embed && !embeds.includes(embed)) embeds.push(embed);
    }
    const resolved = await resolveEmbedList(embeds, match.hit.url, 3);
    return toStreams('OnlineFilmekIngyen', meta, match.title, resolved);
  } catch {
    return [];
  }
}

module.exports = { scrapeOnlineFilmekIngyen };
