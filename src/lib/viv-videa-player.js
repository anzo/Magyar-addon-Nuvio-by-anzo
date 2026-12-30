'use strict';
/*
 * A videa.hu és a videakid.hu közös kereső- és lejátszófelületének kezelése.
 * Saját megvalósítás a nyilvános oldalak szerkezete alapján:
 *  - keresés:  https://<host>/kereses/<kifejezés>
 *  - lejátszó: https://<host>/player?v=<azonosító>, benne egy _xt nonce;
 *    ebből számolódik az XML-lekérés _t paramétere, a válasz pedig
 *    base64 + RC4 kódolású XML, amely a video_source elemekben adja
 *    a közvetlen stream címeket (md5/expires aláírással).
 */

const {
  fetchText, decodeHtml, parseDuration, matchScore, queriesFor, displayTitle,
} = require('./viv-common');

// A lejátszó JS-ében is szereplő, nyilvános ábécé a nonce átszámításához.
const NONCE_ALPHABET = 'xHb0ZvME5q8CBcoQi6AngerDu3FGO9fkUlwPmLVY_RTzj2hJIS4NasXWKy1td7p';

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

function randomSeed() {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let out = '';
  for (let i = 0; i < 8; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

// A 64 karakteres _xt nonce átszámítása a lejátszó eljárása szerint.
function deriveNonce(xt) {
  const first = xt.slice(0, 32);
  const second = xt.slice(32, 64);
  let out = '';
  for (let i = 0; i < first.length; i++) {
    const idx = i - (NONCE_ALPHABET.indexOf(first[i]) - 31);
    out += idx >= 0 && idx < second.length ? second[idx] : '';
  }
  return out;
}

// Keresési találatok kinyerése a találati oldal HTML-jéből.
function parseSearchPage(html, host) {
  const items = [];
  const seen = new Set();
  const itemRe = /data-item-id="([A-Za-z0-9_-]+)"([\s\S]{0,4000}?)<h2 class="title"><a href="([^"]+)"(?:\s+title="([^"]*)")?[^>]*>([^<]*)<\/a>/g;
  let m;
  while ((m = itemRe.exec(html)) !== null) {
    const [, id, middle, href, titleAttr, titleText] = m;
    if (seen.has(id)) continue;
    seen.add(id);
    const lengthMatch = middle.match(/<div class="length">([\d:]+)<\/div>/);
    items.push({
      id,
      url: decodeHtml(href),
      title: decodeHtml(titleAttr || titleText),
      durationSec: lengthMatch ? parseDuration(lengthMatch[1]) : null,
      hd: /<div class="hd">/.test(middle),
    });
  }
  if (items.length) return items;

  // Tartalék: csak a videólinkek és címük.
  const linkRe = new RegExp(
    `href="(https://${host.replace(/\./g, '\\.')}/videok/[^"]*-([A-Za-z0-9_-]{10,}))"(?:\\s+title="([^"]*)")?`,
    'g',
  );
  while ((m = linkRe.exec(html)) !== null) {
    const [, url, id, title] = m;
    if (seen.has(id) || !title) continue;
    seen.add(id);
    items.push({ id, url: decodeHtml(url), title: decodeHtml(title), durationSec: null, hd: false });
  }
  return items;
}

// Egy videó közvetlen stream címei a lejátszó XML-jéből.
// Visszaad: [{ url, quality, height }] vagy üres tömb.
async function extractStreams(host, videoId) {
  const playerUrl = `https://${host}/player?v=${encodeURIComponent(videoId)}`;
  const page = await fetchText(playerUrl, { timeoutMs: 4000 });
  if (!page || page.status !== 200) return [];
  const xtMatch = page.text.match(/var _xt\s*=\s*"([^"]+)"/);
  if (!xtMatch || xtMatch[1].length < 64) return [];

  const derived = deriveNonce(xtMatch[1]);
  const seed = randomSeed();
  const xmlUrl = `https://${host}/player/xml?v=${encodeURIComponent(videoId)}`
    + `&_s=${seed}&_t=${encodeURIComponent(derived.slice(0, 16))}&start=0`;
  const resp = await fetchText(xmlUrl, { timeoutMs: 4000, referer: playerUrl });
  if (!resp || resp.status !== 200 || !resp.text) return [];

  let xml = resp.text.trim();
  if (!xml.startsWith('<?xml')) {
    const xs = resp.headers.get('x-videa-xs') || '';
    const key = Buffer.from(derived.slice(16, 32) + seed + xs, 'utf8');
    try {
      xml = rc4(Buffer.from(xml, 'base64'), key).toString('utf8');
    } catch {
      return [];
    }
  }
  if (!xml.includes('<video_source')) return [];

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
    let url = decodeHtml(sm[2].trim());
    if (url.startsWith('//')) url = `https:${url}`;
    if (!/^https?:\/\//.test(url)) continue;
    if (attrs.exp && hashes[attrs.name]) {
      url += `${url.includes('?') ? '&' : '?'}md5=${hashes[attrs.name]}&expires=${attrs.exp}`;
    }
    sources.push({
      url,
      quality: attrs.name || (attrs.height ? `${attrs.height}p` : ''),
      height: parseInt(attrs.height, 10) || 0,
      mimetype: attrs.mimetype || '',
    });
  }

  // Csak biztosan lejátszható formátumok: mp4 és HLS; webm csak végső esetben.
  const playable = sources.filter(
    (s) => s.mimetype.includes('mp4') || s.mimetype.includes('mpegurl') || /\.m3u8(\?|$)/.test(s.url),
  );
  const chosen = playable.length ? playable : sources;
  chosen.sort((a, b) => b.height - a.height);
  return chosen.slice(0, 2).map(({ url, quality, height }) => ({ url, quality, height }));
}

/*
 * Közös keresés a videa.hu / videakid.hu felületén.
 * label: a forrás megjelenített neve (pl. "Videa").
 */
async function scrapeVideaFamily(host, label, meta) {
  try {
    if (!meta || (!meta.hungarianTitle && !meta.englishTitle)) return [];
    const queries = queriesFor(meta);
    const pages = await Promise.all(queries.map((q) => fetchText(
      `https://${host}/kereses/${encodeURIComponent(q)}`,
      { timeoutMs: 4000 },
    )));

    const byId = new Map();
    for (const page of pages) {
      if (!page || page.status !== 200) continue;
      for (const item of parseSearchPage(page.text, host)) {
        if (!byId.has(item.id)) byId.set(item.id, item);
      }
    }

    const candidates = [];
    for (const item of byId.values()) {
      const score = matchScore(meta, item);
      if (score !== null) candidates.push({ ...item, score: score + (item.hd ? 3 : 0) });
    }
    candidates.sort((a, b) => b.score - a.score);

    const results = [];
    const seenUrls = new Set();
    const top = candidates.slice(0, 5);
    const streamLists = await Promise.all(
      top.map((c) => extractStreams(host, c.id).catch(() => [])),
    );
    top.forEach((candidate, i) => {
      for (const stream of streamLists[i]) {
        if (seenUrls.has(stream.url)) continue;
        seenUrls.add(stream.url);
        results.push({
          url: stream.url,
          name: stream.quality ? `${label} ${stream.quality}` : label,
          title: displayTitle(meta, candidate.title),
          durationSec: candidate.durationSec || null,
        });
      }
    });
    return results;
  } catch {
    return [];
  }
}

module.exports = { scrapeVideaFamily, extractStreams };
