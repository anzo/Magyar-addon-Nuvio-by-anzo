'use strict';

/*
 * MédiaKlikk (mediaklikk.hu) saját megvalósítású keresője.
 *
 * Az oldal WordPress-alapú, de a WP REST kereső 500-at ad, a ?s=
 * keresőoldal pedig nem tartalmaz találatokat. A működő keresés a
 * találati lista AJAX-végpontja (get_results.php, action=search);
 * dátumtartomány nélkül mindig üres találatot ad. A találat a videó
 * tokenjét is tartalmazza; fallbackként a műsorlista (allMusor.json)
 * alapján a műsoroldal videólinkjei használhatók.
 *
 * A token URL-kódoltan szerepel: a player.mediaklikk.hu
 * lejátszóoldalának egyszer dekódolva kell átadni (kétszer kódolva
 * nincs pl.setup). A lejátszóoldal pl.setup({ ... }) JSON-ja
 * tartalmazza a HLS (m3u8) lejátszási listát. A videóoldalon a
 * beállítások loadPlayer('player_...', { ... }) hívásban szerepelnek.
 *
 * Csak valóban lejátszható stream URL-t adunk vissza; hibánál üres tömb.
 */

const BASE = 'https://mediaklikk.hu';
const PLAYER = 'https://player.mediaklikk.hu/playernew/player.php';
const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 ' +
  '(KHTML, like Gecko) Chrome/126.0 Safari/537.36';
const REQ_TIMEOUT_MS = 5000;

// ---------------------------------------------------------------- segédek

async function fetchText(url, referer, postBody) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), REQ_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      redirect: 'follow',
      ...(postBody
        ? { method: 'POST', body: postBody }
        : {}),
      headers: {
        'User-Agent': UA,
        Accept: 'text/html,application/json,application/xhtml+xml,*/*',
        'Accept-Language': 'hu-HU,hu;q=0.9,en;q=0.5',
        ...(referer ? { Referer: referer } : {}),
        ...(postBody
          ? {
              'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
              'X-Requested-With': 'XMLHttpRequest',
            }
          : {}),
      },
    });
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function decodeEntities(s) {
  if (!s) return '';
  return String(s)
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#0?39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&');
}

function stripTags(s) {
  return decodeEntities(String(s || '').replace(/<[^>]*>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

// Cím normalizálása: ékezet nélkül, kisbetűvel, csak betű/szám marad.
function normTitle(s) {
  return decodeEntities(String(s || ''))
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

const FILLER = new Set([
  'teljes', 'online', 'film', 'sorozat', 'magyarul', 'magyar', 'resz',
  'epizod', 'evad', 'adas', 'eloadas',
]);

// Jelölt címéből évad/epizód/évszám és a "mag" cím kinyerése.
// MédiaKlikk-címek jellemzően: "Cím", "Cím 2. évad 5. rész",
// "Műsor – alcím", ezért a mag-cím mellé a kötőjel előtti részt is
// külön változatként kezeljük.
function parseCandidateTitle(rawTitle) {
  const title = decodeEntities(String(rawTitle || '')).trim();
  const norm = normTitle(title);

  let season = null;
  let episode = null;
  let m = norm.match(/\bs(\d{1,2})e(\d{1,3})\b/) || norm.match(/\b(\d{1,2})x(\d{1,3})\b/);
  if (m) {
    season = parseInt(m[1], 10);
    episode = parseInt(m[2], 10);
  }
  if (season === null) {
    m = norm.match(/\b(\d{1,2})\s*evad\b/);
    if (m) season = parseInt(m[1], 10);
  }
  if (episode === null) {
    m = norm.match(/\b(\d{1,3})\s*(?:resz|epizod)\b/);
    if (m) episode = parseInt(m[1], 10);
  }
  // Római számos részjelölés is gyakori: "Abigél I. rész", "Abigél, IV. rész".
  let romanEpisode = null;
  if (episode === null) {
    const rm = norm.match(/\b(x|ix|viii|vii|vi|iv|v|iii|ii|i)\s+(?:resz|epizod)\b/);
    if (rm) {
      romanEpisode = rm[1];
      episode = { i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7,
        viii: 8, ix: 9, x: 10 }[rm[1]];
    }
  }
  const yearMatch = title.match(/\((\d{4})\)/);
  const year = yearMatch ? parseInt(yearMatch[1], 10) : null;

  const cleanCore = (s) => {
    let out = s
      .replace(/\bs\d{1,2}e\d{1,3}\b/g, ' ')
      .replace(/\b\d{1,2}x\d{1,3}\b/g, ' ')
      .replace(/\b\d{1,2}\s*evad\b/g, ' ')
      .replace(/\b\d{1,3}\s*(?:resz|epizod)\b/g, ' ');
    if (romanEpisode) {
      out = out.replace(
        new RegExp(`\\b${romanEpisode}\\s+(?:resz|epizod)\\b`), ' ');
    }
    return out
      .split(' ')
      .filter((w) => w && !FILLER.has(w))
      .join(' ')
      .trim();
  };

  const cores = [cleanCore(norm)];
  const dashPart = title.split(/\s+[–—-]\s+/)[0];
  if (dashPart && dashPart !== title) {
    const c = cleanCore(normTitle(dashPart));
    if (c && !cores.includes(c)) cores.push(c);
  }
  return { title, cores, season, episode, year };
}

function wantedTitles(meta) {
  const out = [];
  for (const t of [meta.hungarianTitle, meta.englishTitle]) {
    const n = normTitle(t)
      .split(' ')
      .filter((w) => w && !FILLER.has(w))
      .join(' ');
    if (n && !out.includes(n)) out.push(n);
  }
  return out;
}

function absUrl(url, base) {
  if (!url) return null;
  let u = decodeEntities(String(url)).trim().replace(/\\\//g, '/');
  if (u.startsWith('//')) u = 'https:' + u;
  try {
    return new URL(u, base).href;
  } catch {
    return null;
  }
}

// Kiegyensúlyozott zárójelű JSON-objektum kinyerése egy jelölő után,
// pl. extractJsonAfter(html, 'pl.setup(') -> a {...} objektum.
function extractJsonAfter(text, marker) {
  const idx = text.indexOf(marker);
  if (idx === -1) return null;
  const start = text.indexOf('{', idx + marker.length);
  if (start === -1) return null;
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) {
        try {
          return JSON.parse(text.slice(start, i + 1));
        } catch {
          return null;
        }
      }
    }
  }
  return null;
}

// ----------------------------------------------------------------- keresés

const SEARCH_ENDPOINT =
  `${BASE}/wp-content/plugins/hms-mediaklikk/interfaces//get_results.php`;

// A találati lista AJAX-keresője. Dátumtartomány nélkül mindig üres
// találatot ad, ezért széles tartományt küldünk. A találat a videó
// tokenjét is tartalmazza, így a videóoldalt sem kell külön lekérni.
async function searchAjax(query) {
  const body = new URLSearchParams({
    action: 'search',
    s_type: 'video',
    keyword: query,
    fromDate: '2000.01.01',
    toDate: '2099.12.31',
    pageSize: '20',
    pageNumber: '1',
    getAudioPrograms: 'false',
  });
  const text = await fetchText(
    SEARCH_ENDPOINT,
    `${BASE}/talalati-lista/?search_mk=${encodeURIComponent(query)}`,
    body
  );
  if (!text) return [];
  try {
    const data = JSON.parse(text)[0].data;
    const items = Array.isArray(data.items) ? data.items : [];
    return items
      .filter((x) => x && x.post_type === 'video' && (x.URL || x.permalink))
      .map((x) => ({
        title: stripTags(x.post_title || ''),
        url: absUrl(x.URL || x.permalink, BASE),
        token: x.token || null,
        contentId: x.ID || null,
      }))
      .filter((x) => x.title && x.url);
  } catch {
    return [];
  }
}

// Fallback: a műsorlista alapján pontos címegyezésű műsor oldala,
// onnan a videólinkek (címük a linkben lévő h1).
async function searchProgramPage(query, wanted) {
  const text = await fetchText(
    `${BASE}/iface/mediaklikk/allPrograms/allMusor.json`, BASE + '/');
  if (!text) return [];
  let programs;
  try {
    programs = JSON.parse(text);
  } catch {
    return [];
  }
  if (!Array.isArray(programs)) return [];
  const program = programs.find(
    (x) => x && x.url && wanted.includes(normTitle(x.value || x.label || ''))
  );
  if (!program) return [];
  const programUrl = absUrl(program.url, BASE);
  const html = await fetchText(programUrl, BASE + '/musoraink');
  if (!html) return [];
  const out = [];
  const seen = new Set();
  const re = /<a\b[^>]*href="([^"]*\/video\/[^"]*)"[^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    const link = absUrl(m[1], BASE);
    if (!link || seen.has(link)) continue;
    const h1 = (m[2].match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [])[1];
    const title = stripTags(h1 || m[2]).replace(/,\s*videó\s*$/i, '').trim();
    if (!title || title.length < 2) continue;
    seen.add(link);
    out.push({ title, url: link, token: null, contentId: null });
  }
  return out;
}

// ------------------------------------------------------------ streamoldal

// Tokenből HLS URL a lejátszóoldal pl.setup JSON-ja alapján.
// A token URL-kódoltan érkezik (keresési találatban és videóoldalon
// is); a lejátszónak egyszer dekódolva kell átadni, különben a
// URLSearchParams újra kódolja és a lejátszó nem ismeri fel.
async function streamFromToken(token, setup, referer) {
  if (!token) return null;
  let decoded = String(token);
  try {
    decoded = decodeURIComponent(decoded);
  } catch { /* marad az eredeti */ }

  const params = new URLSearchParams();
  params.set('video', decoded);
  params.set('noflash', 'yes');
  const passthrough = {
    title: setup && setup.title,
    series: setup && setup.series,
    contentid: setup && (setup.contentId || setup.contentid),
    bgimage: setup && setup.bgImage,
    vastpreroll: setup && setup.adVastPreroll,
  };
  for (const [key, value] of Object.entries(passthrough)) {
    if (value !== undefined && value !== null && value !== '') {
      params.set(key, String(value));
    }
  }

  const playerHtml = await fetchText(`${PLAYER}?${params.toString()}`, referer);
  if (!playerHtml) return null;

  const playerSetup = extractJsonAfter(playerHtml, 'pl.setup(');
  if (playerSetup && Array.isArray(playerSetup.playlist)) {
    for (const entry of playerSetup.playlist) {
      if (entry && typeof entry.file === 'string' &&
          (entry.type === 'hls' || entry.type === 'm3u8' ||
           entry.file.includes('.m3u8'))) {
        return decodeEntities(entry.file).replace(/\\\//g, '/');
      }
    }
    for (const entry of playerSetup.playlist) {
      if (entry && typeof entry.file === 'string' && entry.file.startsWith('http')) {
        return decodeEntities(entry.file).replace(/\\\//g, '/');
      }
    }
  }

  const unescaped = playerHtml.replace(/\\\//g, '/');
  const m3u8 = unescaped.match(/https?:\/\/[^\s"'<>\\]+\.m3u8(?:\?[^\s"'<>\\]*)?/i);
  return m3u8 ? decodeEntities(m3u8[0]) : null;
}

// A videóoldal lejátszó-beállításaiból token, majd abból HLS URL.
// A beállítások loadPlayer('player_...', { ... }) hívásban vannak
// (régebben mtva_player_manager.player(...) volt).
async function streamFromVideoPage(pageUrl) {
  const html = await fetchText(pageUrl, BASE + '/');
  if (!html) return null;

  const direct = html.match(/https?:\/\/[^\s"'<>\\]+\.m3u8(?:\?[^\s"'<>\\]*)?/i);
  if (direct) return decodeEntities(direct[0]).replace(/\\\//g, '/');

  const setup =
    extractJsonAfter(html, 'loadPlayer(') ||
    extractJsonAfter(html, 'mtva_player_manager.player(') ||
    extractJsonAfter(html, 'mtva_player_manager.player (');
  if (!setup) return null;

  const token = setup.token || setup.streamId || setup.video;
  return streamFromToken(token, setup, pageUrl);
}

// ------------------------------------------------------------------- fő ág

async function scrapeMediaKlikk(meta) {
  try {
    if (!meta) return [];
    const wanted = wantedTitles(meta);
    if (!wanted.length) return [];
    const isSeries = meta.type === 'series';
    const wantYear = meta.year ? parseInt(meta.year, 10) : null;

    // Egy jelölt átmegy-e a cím- és évad/epizód/évszám-szűrésen?
    const candidateMatches = (cand) => {
      const parsed = parseCandidateTitle(cand.title);
      if (!parsed.cores.some((c) => wanted.includes(c))) return null;
      if (isSeries) {
        if (parsed.season !== null && meta.season != null &&
            parsed.season !== Number(meta.season)) return null;
        if (parsed.episode !== null && meta.episode != null &&
            parsed.episode !== Number(meta.episode)) return null;
        if (parsed.season === null && parsed.episode === null) return null;
      } else {
        if (parsed.season !== null || parsed.episode !== null) return null;
        // Csak a címben zárójelben szereplő évszámot ellenőrizzük;
        // a sugárzás dátuma nem a film éve.
        if (parsed.year !== null && wantYear &&
            Math.abs(parsed.year - wantYear) > 1) return null;
      }
      return parsed;
    };

    const queries = [meta.hungarianTitle, meta.englishTitle].filter(
      (q, i, a) => q && a.indexOf(q) === i
    );
    const candidates = [];
    const seenUrls = new Set();
    const addCandidates = (hits) => {
      for (const hit of hits) {
        if (seenUrls.has(hit.url)) continue;
        seenUrls.add(hit.url);
        candidates.push(hit);
      }
    };
    for (const q of queries) {
      addCandidates(await searchAjax(q));
      // Van már címegyező jelölt: nem kell további lekérdezés.
      if (candidates.some((c) => candidateMatches(c))) break;
    }
    if (!candidates.some((c) => candidateMatches(c))) {
      addCandidates(await searchProgramPage(queries[0], wanted));
    }

    // Ha van pontos magcím-egyezés, a csak kötőjel előtti résszel
    // egyező találatokat eldobjuk (pl. "Valami Amerika - Borbély
    // Richárd | Dal'a carte" nem a film).
    const exactExists = candidates.some((c) => {
      const parsed = candidateMatches(c);
      return parsed && wanted.includes(parsed.cores[0]);
    });

    const matched = [];
    const seenMatched = new Set();
    for (const cand of candidates) {
      const parsed = candidateMatches(cand);
      if (!parsed) continue;
      if (exactExists && !wanted.includes(parsed.cores[0])) continue;
      // Ugyanaz a rész/film több sugárzási bejegyzéssel is szerepelhet.
      const key = `${parsed.cores[0]}|${parsed.season}|${parsed.episode}`;
      if (seenMatched.has(key)) continue;
      seenMatched.add(key);
      matched.push({ ...cand, parsed });
      if (matched.length >= 4) break;
    }

    const results = [];
    const seenStreams = new Set();
    for (const cand of matched) {
      // A keresési találat tokenjéből közvetlenül, különben a
      // videóoldalról.
      let stream = cand.token
        ? await streamFromToken(
            cand.token,
            { title: cand.parsed.title, contentId: cand.contentId },
            cand.url
          )
        : null;
      if (!stream) stream = await streamFromVideoPage(cand.url);
      if (!stream || seenStreams.has(stream)) continue;
      seenStreams.add(stream);
      const year = cand.parsed.year || wantYear;
      results.push({
        url: stream,
        name: 'MédiaKlikk',
        title: cand.parsed.title + (year ? ` (${year})` : '') + '\nHLS',
      });
    }
    return results;
  } catch {
    return [];
  }
}

module.exports = { scrapeMediaKlikk };
