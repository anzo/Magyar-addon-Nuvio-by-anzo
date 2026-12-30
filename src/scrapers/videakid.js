'use strict';
/*
 * Videakid (videakid.hu) forrásmodul — saját megvalósítás.
 * A videa.hu-val közös kereső- és lejátszófelületet használja
 * (lásd src/lib/viv-videa-player.js), gyerek-/mesefilmes kínálattal.
 */

const { scrapeVideaFamily } = require('../lib/viv-videa-player');

async function scrapeVideakid(meta) {
  return scrapeVideaFamily('videakid.hu', 'Videakid', meta);
}

module.exports = { scrapeVideakid };
