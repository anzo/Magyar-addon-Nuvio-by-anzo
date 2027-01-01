'use strict';
/*
 * Diagnosztikai provider a Magyar Addon bővítményhez.
 *
 * Külön repository címen érhető el (plugin/manifest-diagnosztika.json),
 * hogy hibajelentésnél a felhasználó a saját készülékén lássa, meddig
 * jut el a kód: betöltődik-e, vannak-e időzítők, működik-e a fetch,
 * elérhető-e a TMDB kulcs, és válaszolnak-e a kulcs nélküli
 * metaadat-források. A sorok nem lejátszható találatok, hanem
 * állapotjelzések; a teszt és egy film megnyitása is kiírja őket.
 *
 * Szándékosan nem használ időzítőt, AbortControllert és a közös
 * pótlásokat sem: a nyers futtatót méri, ahogy a Nuvio adja.
 */

// A nyers környezet állapotát betöltéskor rögzítjük, mielőtt bármi
// pótolná a hiányzó függvényeket.
var RAW = {
  setTimeout: typeof setTimeout,
  clearTimeout: typeof clearTimeout,
  fetch: typeof fetch,
  AbortController: typeof AbortController,
  URL: typeof URL,
  URLSearchParams: typeof URLSearchParams,
  Buffer: typeof Buffer,
  TextDecoder: typeof TextDecoder,
  tmdbKey: false,
  settings: false,
};
try {
  RAW.tmdbKey = !!(typeof globalThis !== 'undefined' && globalThis.TMDB_API_KEY);
  RAW.settings = !!(typeof globalThis !== 'undefined' && globalThis.SCRAPER_SETTINGS);
} catch (e) { /* marad false */ }

function row(name, detail) {
  return {
    name: '[DIAG] ' + name,
    title: detail,
    description: detail,
    quality: 'DIAG',
    type: 'mp4',
    url: 'https://example.com/magyar-addon-diagnosztika.mp4',
  };
}

function probe(label, url) {
  var started = Date.now();
  return Promise.resolve()
    .then(function () {
      return fetch(url, { headers: { Accept: 'application/json,*/*' } });
    })
    .then(function (res) {
      var status = res && typeof res.status === 'number' ? res.status : '?';
      return row(label, 'HTTP ' + status + ' (' + (Date.now() - started) + ' ms)');
    })
    .catch(function (e) {
      return row(label, 'HIBA: ' + String(e && e.message ? e.message : e) +
        ' (' + (Date.now() - started) + ' ms)');
    });
}

function getStreams(tmdbId, mediaType, season, episode) {
  var rows = [
    row('Betöltés rendben',
      'tmdbId=' + String(tmdbId) + ', típus=' + String(mediaType) +
      ', évad=' + String(season) + ', epizód=' + String(episode)),
    row('Időzítők',
      'setTimeout=' + RAW.setTimeout + ', clearTimeout=' + RAW.clearTimeout +
      ' (TV-n undefined a várt, a bővítmény pótolja)'),
    row('Futtató API-k',
      'fetch=' + RAW.fetch + ', AbortController=' + RAW.AbortController +
      ', URL=' + RAW.URL + ', URLSearchParams=' + RAW.URLSearchParams +
      ', Buffer=' + RAW.Buffer + ', TextDecoder=' + RAW.TextDecoder),
    row('TMDB kulcs',
      'futtatótól=' + (RAW.tmdbKey ? 'van' : 'nincs') +
      ', beállítások=' + (RAW.settings ? 'vannak' : 'nincsenek')),
  ];
  if (typeof fetch !== 'function') {
    rows.push(row('Fetch', 'HIBA: nincs fetch a futtatóban'));
    return Promise.resolve(rows);
  }
  var id = String(tmdbId == null ? '' : tmdbId).replace(/^tmdb:/i, '').trim() || '603';
  var prop = /^(tv|series|show)$/i.test(String(mediaType || '')) ? 'P4983' : 'P4947';
  return probe('Wikidata elérés',
      'https://www.wikidata.org/w/api.php?action=query&list=search&format=json&srsearch=' +
      encodeURIComponent('haswbstatement:' + prop + '=' + id))
    .then(function (r) {
      rows.push(r);
      return probe('Cinemeta elérés',
        'https://v3-cinemeta.strem.io/meta/movie/tt0133093.json');
    })
    .then(function (r) {
      rows.push(r);
      return probe('Videa elérés', 'https://videa.hu/');
    })
    .then(function (r) {
      rows.push(r);
      rows.push(row('Diagnosztika kész',
        'Ezeket a sorokat küldd el képernyőképen a hibajelentéshez.'));
      return rows;
    })
    .catch(function (e) {
      rows.push(row('Diagnosztika hiba', String(e && e.message ? e.message : e)));
      return rows;
    });
}

function onSettings() {
  return [{
    type: 'text',
    key: 'tmdbApiKey',
    label: 'TMDB API kulcs (opcionális, magyar címekhez)',
    isPassword: true,
  }];
}

if (typeof globalThis !== 'undefined') {
  globalThis.getStreams = getStreams;
  globalThis.onSettings = onSettings;
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { getStreams: getStreams, onSettings: onSettings };
}
