'use strict';
/*
 * Indavideo (indavideo.hu) forrásmodul — saját megvalósítás.
 * Keresés:  /search?action=search&search=<kifejezés> (HTML találati lista)
 * Stream:   a videóoldal embed-azonosítójával lekérhető JSON
 *           (amfphp.indavideo.hu .../player.playerHandler.getVideoData/<hash>),
 *           amely a közvetlen mp4 címeket adja minőségenként.
 */

const {
  fetchText, decodeHtml, parseDuration, matchScore, queriesFor, displayTitle,
} = require('../lib/viv-common');

const BASE = 'https://indavideo.hu';

// Találatok a keresőoldal HTML-jéből: cím, slug, hossz.
function parseSearchPage(html) {
  const items = [];
  const seen = new Set();
  const re = /<div class="duration">([\d:]+)<\/div>\s*<\/div>\s*<a class="title" href="https:\/\/indavideo\.hu\/video\/([^"]+)">\s*([^<]+)/g;
  let m;
  while ((m = re.exec(html)) !== null) {
    const [, duration, slug, rawTitle] = m;
    if (seen.has(slug)) continue;
    seen.add(slug);
    items.push({
      slug,
      title: decodeHtml(rawTitle),
      // A keresőben csonkolt cím mellé a slugból képzett teljes alak is
      // részt vesz az egyeztetésben.
      altTitle: slug.replace(/_/g, ' '),
      durationSec: parseDuration(duration),
    });
  }
  return items;
}

// Egy videó mp4 címei és teljes címe az embed-azonosítón keresztül.
async function extractStreams(slug) {
  const page = await fetchText(`${BASE}/video/${encodeURIComponent(slug)}`, {
    timeoutMs: 3500,
  });
  if (!page || page.status !== 200) return null;
  const hashMatch = page.text.match(/embed\.indavideo\.hu\/player\/video\/([0-9a-f]+)/i);
  if (!hashMatch) return null;

  const jsonUrl = 'https://amfphp.indavideo.hu/SYm0json.php/'
    + `player.playerHandler.getVideoData/${hashMatch[1]}`;
  const resp = await fetchText(jsonUrl, {
    timeoutMs: 3500,
    referer: `https://embed.indavideo.hu/player/video/${hashMatch[1]}`,
  });
  if (!resp || resp.status !== 200) return null;

  let data;
  try {
    data = JSON.parse(resp.text).data;
  } catch {
    return null;
  }
  if (!data) return null;

  const files = Array.isArray(data.video_files) && data.video_files.length
    ? data.video_files
    : (data.video_file ? [data.video_file] : []);
  const streams = [];
  for (const file of files) {
    let url = String(file || '');
    if (url.startsWith('//')) url = `https:${url}`;
    if (!/^https?:\/\//.test(url) || !/\.mp4(\?|$)/.test(url)) continue;
    const qualityMatch = url.match(/\.(\d{3,4})\.mp4/);
    streams.push({
      url,
      quality: qualityMatch ? `${qualityMatch[1]}p` : '',
      height: qualityMatch ? parseInt(qualityMatch[1], 10) : 0,
    });
  }
  streams.sort((a, b) => b.height - a.height);
  return {
    title: data.title ? decodeHtml(data.title) : null,
    durationSec: data.length ? parseInt(data.length, 10) || null : null,
    streams: streams.slice(0, 2),
  };
}

async function scrapeIndavideo(meta) {
  try {
    if (!meta || (!meta.hungarianTitle && !meta.englishTitle)) return [];
    const queries = queriesFor(meta);
    const pages = await Promise.all(queries.map((q) => fetchText(
      `${BASE}/search?action=search&search=${encodeURIComponent(q)}`,
      { timeoutMs: 4000 },
    )));

    const bySlug = new Map();
    for (const page of pages) {
      if (!page || page.status !== 200) continue;
      for (const item of parseSearchPage(page.text)) {
        if (!bySlug.has(item.slug)) bySlug.set(item.slug, item);
      }
    }

    const candidates = [];
    for (const item of bySlug.values()) {
      const score = matchScore(meta, item);
      if (score !== null) candidates.push({ ...item, score });
    }
    candidates.sort((a, b) => b.score - a.score);

    const top = candidates.slice(0, 5);
    const details = await Promise.all(
      top.map((c) => extractStreams(c.slug).catch(() => null)),
    );

    const results = [];
    const seenUrls = new Set();
    top.forEach((candidate, i) => {
      const detail = details[i];
      if (!detail) return;
      // A JSON-ból kapott teljes címmel és hosszal újra ellenőrizzük,
      // hogy a csonkolt keresőcím ne vezethessen félre.
      const recheck = matchScore(meta, {
        title: detail.title || candidate.title,
        altTitle: candidate.altTitle,
        durationSec: detail.durationSec || candidate.durationSec,
      });
      if (recheck === null) return;
      for (const stream of detail.streams) {
        if (seenUrls.has(stream.url)) continue;
        seenUrls.add(stream.url);
        results.push({
          url: stream.url,
          name: stream.quality ? `Indavideo ${stream.quality}` : 'Indavideo',
          title: displayTitle(meta, detail.title || candidate.title),
          durationSec: detail.durationSec || candidate.durationSec || null,
        });
      }
    });
    return results;
  } catch {
    return [];
  }
}

module.exports = { scrapeIndavideo };
