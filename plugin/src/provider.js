'use strict';
/*
 * Nuvio bővítmény (plugin) belépési pont.
 * A Nuvio a készüléken futtatja: getStreams(tmdbId, mediaType, season,
 * episode) hívással, és forráslistát vár vissza. Szerver nem kell hozzá.
 */

require('./shims');
const { resolveMeta, settings } = require('./meta');
const { filterStreams, decorateStreams } = require('./decorate');

function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms)),
  ]);
}

async function runSource(source, meta) {
  try {
    const streams = await withTimeout(
      Promise.resolve().then(() => source.fn(meta)),
      source.timeout || 10000
    );
    const list = Array.isArray(streams) ? streams : [];
    return list
      .filter((x) => x && x.url)
      .map((x) => ({ ...x, _source: source.name }));
  } catch (e) {
    return [];
  }
}

// A Nuvio QuickJS futtatójában a fetch natív hívása szinkron blokkolja
// a JS szálat, ezért a 17 forrás „párhuzamos” indítása valójában
// egymás után fut, és lassú készüléken/hálózaton túllépheti a Nuvio
// időkorlátját: ilyenkor a felhasználó üres találatot vagy hibát lát,
// pedig a gyors források már adtak volna eredményt. Ezért a források
// megbízhatósági sorrendben, egymás után futnak, és elég találatnál
// vagy az időkeret végén részleges eredménnyel térünk vissza, ahelyett
// hogy a leglassabb forrásra várnánk.
const PRIORITY = [
  'videa', 'filmezek', 'mozikatalogus', 'filmvilag2', 'sorozatoknet',
  'cinenuovo', 'indavideo', 'onlinefilmekingyen', 'filmi',
  'videakid', 'jobbmintatv', 'sorozatcc', 'hdmozi',
  'filmeksorozatok', 'mediaklikk', 'mesefilm', 'onlinefilmek',
];
// TV-n a keresés lassabb (gyengébb processzor, lassabb hálózat),
// és a szinkron fetch miatt egyetlen lassú forrás is túllépheti a
// Nuvio időkorlátját, miközben mobilon/PC-n ugyanez belefér.
// Ezért szűk a keret: összesen 13 másodperc, forrásonként legfeljebb
// 6 másodperc, és az első körben csak a 7 legmegbízhatóbb forrás
// fut. Ha azok adtak találatot, nem várunk a többi 10-re; a
// maradék csak akkor fut, ha az első kör üres volt.
const TOTAL_BUDGET_MS = 13000;
const SOURCE_CAP_MS = 6000;
const FIRST_TIER_COUNT = 7;
const ENOUGH_STREAMS = 8;
const ENOUGH_AFTER_MS = 6000;
const ENOUGH_STREAMS_LATE = 2;

// selected: [{ id, name, domain, timeout, fn }]
function makeProvider(selected) {
  const sourceDomains = {};
  for (const s of selected) sourceDomains[s.name] = s.domain;

  async function getStreams(tmdbId, mediaType, season, episode) {
    try {
      const startedAt = Date.now();
      const meta = await resolveMeta(tmdbId, mediaType, season, episode);
      if (!meta || !meta.hungarianTitle) return [];

      const cfg = settings();
      const priority = meta.type === 'series'
        ? ['sorozatoknet', ...PRIORITY.filter((id) => id !== 'sorozatoknet')]
        : PRIORITY;
      const active = selected
        .filter((s) => cfg[`src_${s.id}`] !== false)
        .sort((a, b) => {
          const pa = priority.indexOf(a.id);
          const pb = priority.indexOf(b.id);
          return (pa < 0 ? 99 : pa) - (pb < 0 ? 99 : pb);
        });

      const all = [];
      for (let i = 0; i < active.length; i++) {
        const source = active[i];
        const elapsed = Date.now() - startedAt;
        if (all.length >= ENOUGH_STREAMS) break;
        if (elapsed >= TOTAL_BUDGET_MS) break;
        if (all.length >= ENOUGH_STREAMS_LATE && elapsed >= ENOUGH_AFTER_MS) break;
        if (all.length >= 1 && elapsed >= 8000) break;
        // Első kör vége: ha a megbízható források adtak találatot,
        // nem futtatjuk a maradékot, így TV-n is beleférünk a
        // Nuvio időkorlátjába.
        if (i >= FIRST_TIER_COUNT && all.length > 0) break;
        const remaining = TOTAL_BUDGET_MS - elapsed;
        const capped = {
          ...source,
          timeout: Math.min(source.timeout || SOURCE_CAP_MS, SOURCE_CAP_MS, remaining),
        };
        const found = await runSource(capped, meta);
        for (const stream of found) all.push(stream);
      }

      const seen = new Set();
      const deduped = all.filter((x) => {
        if (seen.has(x.url)) return false;
        seen.add(x.url);
        return true;
      });

      return decorateStreams(meta, filterStreams(meta, deduped), sourceDomains);
    } catch (e) {
      return [];
    }
  }

  function onSettings() {
    const fields = [
      {
        type: 'text',
        key: 'tmdbApiKey',
        label: 'TMDB API kulcs (opcionális, magyar címekhez)',
        isPassword: true,
      },
    ];
    if (selected.length > 1) {
      for (const s of selected) {
        fields.push({
          type: 'toggle',
          key: `src_${s.id}`,
          label: `${s.name} forrás`,
          defaultValue: true,
        });
      }
    }
    return fields;
  }

  return { getStreams, onSettings };
}

function publish(provider) {
  if (typeof globalThis !== 'undefined') {
    globalThis.getStreams = provider.getStreams;
    globalThis.onSettings = provider.onSettings;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = provider;
  }
  return provider;
}

module.exports = { makeProvider, publish };
