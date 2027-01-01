'use strict';
/*
 * Bővítmény-teszt Node-ban, a Nuvio futtatóját szimulálva:
 * a provider fájlt vm-ben futtatjuk Buffer/URL/TextDecoder nélkül,
 * csak fetch és console áll rendelkezésre, időzítők szándékosan nincsenek (TV-s QuickJS).
 *
 * Használat:
 *   node plugin/test/run.cjs [provider-fájl] [tmdbId] [movie|tv] [évad] [epizód]
 * Példa:
 *   node plugin/test/run.cjs plugin/providers/magyar-addon-osszes.js 438631 movie
 */
const fs = require('fs');
const vm = require('vm');
const path = require('path');

async function main() {
  const file = process.argv[2] || path.join(__dirname, '..', 'providers', 'magyar-addon-osszes.js');
  const tmdbId = process.argv[3] || '438631';
  const mediaType = process.argv[4] || 'movie';
  const season = process.argv[5] ? parseInt(process.argv[5], 10) : null;
  const episode = process.argv[6] ? parseInt(process.argv[6], 10) : null;

  const code = fs.readFileSync(file, 'utf8');
  if (/async function/.test(code) || /\bawait\b/.test(code)) {
    console.log('FIGYELEM: async/await maradt a csomagban');
  }

  const sandbox = {
    console,
    fetch,
    // Időzítők szándékosan hiányoznak: a TV-s QuickJS futtató nem
    // adja őket, mobilon/PC-n viszont vannak. Így a teszt azt a
    // környezetet fedi, ahol a bővítmény korábban üresen tért vissza.
    SCRAPER_SETTINGS: process.env.TMDB_API_KEY ? { tmdbApiKey: process.env.TMDB_API_KEY } : {},
  };
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox, { filename: path.basename(file) });

  if (typeof sandbox.getStreams !== 'function') {
    console.log('HIBA: nincs getStreams a csomagban');
    process.exit(1);
  }
  if (typeof sandbox.onSettings === 'function') {
    const fields = await sandbox.onSettings();
    console.log('Beállításmezők:', fields.map((f) => f.key).join(', '));
  }

  const t0 = Date.now();
  const streams = await sandbox.getStreams(tmdbId, mediaType, season, episode);
  console.log(`Találatok: ${streams.length} (${Date.now() - t0} ms)`);
  for (const s of streams.slice(0, 15)) {
    console.log('-', s.name, '|', String(s.title).split('\n').join(' / '), '|', s.quality, s.type, '|', String(s.url).slice(0, 90));
  }

  // Első találat valós stream-e: fejléc/első bájtok ellenőrzése
  if (streams.length) {
    try {
      const res = await fetch(streams[0].url, {
        headers: { Range: 'bytes=0-1023', 'User-Agent': 'Mozilla/5.0' },
        redirect: 'follow',
      });
      const buf = Buffer.from(await res.arrayBuffer());
      console.log(`Stream-ellenőrzés: HTTP ${res.status}, ${buf.length} bájt, eleje: ${buf.slice(0, 16).toString('latin1').replace(/[^\x20-\x7e]/g, '.')}`);
    } catch (e) {
      console.log('Stream-ellenőrzés hiba:', e.message);
    }
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
