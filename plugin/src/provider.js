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

// selected: [{ id, name, domain, timeout, fn }]
function makeProvider(selected) {
  const sourceDomains = {};
  for (const s of selected) sourceDomains[s.name] = s.domain;

  async function getStreams(tmdbId, mediaType, season, episode) {
    try {
      const meta = await resolveMeta(tmdbId, mediaType, season, episode);
      if (!meta || !meta.hungarianTitle) return [];

      const cfg = settings();
      const active = selected.filter((s) => cfg[`src_${s.id}`] !== false);
      const jobs = active.map((s) => runSource(s, meta));
      const all = (await Promise.all(jobs)).flat();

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
