'use strict';
/*
 * Videa (videa.hu) forrásmodul — saját megvalósítás.
 * Keresés a /kereses/<kifejezés> oldalon, a közvetlen stream címek
 * a lejátszó XML-jéből (lásd src/lib/viv-videa-player.js).
 */

const { scrapeVideaFamily, extractStreams } = require('../lib/viv-videa-player');

async function scrapeVidea(meta) {
  return scrapeVideaFamily('videa.hu', 'Videa', meta);
}

// Egy videa.hu videó stream címei azonosító vagy videó-URL alapján.
async function extractVideaStreams(idOrUrl) {
  try {
    const raw = String(idOrUrl || '');
    const fromUrl = raw.match(/videa\.hu\/(?:videok\/(?:[^/]+\/)*[^/?#]*-|player\?v=|player\/v\/)([A-Za-z0-9_-]+)/);
    const id = fromUrl ? fromUrl[1] : raw.trim();
    if (!/^[A-Za-z0-9_-]+$/.test(id)) return [];
    return await extractStreams('videa.hu', id);
  } catch {
    return [];
  }
}

module.exports = { scrapeVidea, extractVideaStreams };
