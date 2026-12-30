'use strict';
/*
 * Forrásjegyzék a bővítményhez. A forrásmodulok közösek a szerveres
 * kiegészítővel (src/scrapers), itt csak összekötjük őket a Nuvio
 * bővítmény felületével.
 */

const { makeWpScraper } = require('../../src/scrapers/wp_embed');

const SOURCES = [
  { id: 'filmezek', name: 'Filmezek', domain: 'filmezek.com', timeout: 9000, fn: require('../../src/scrapers/filmezek').scrapeFilmezek },
  { id: 'jobbmintatv', name: 'JobbMintATV', domain: 'jobbmintatv.pro', timeout: 14000, fn: require('../../src/scrapers/jobbmintatv').scrapeJobbMintATV },
  { id: 'hdmozi', name: 'HDMozi', domain: 'hdmozi.hu', timeout: 9000, fn: require('../../src/scrapers/hdmozi').scrapeHDMozi },
  { id: 'videa', name: 'Videa', domain: 'videa.hu', timeout: 9000, fn: require('../../src/scrapers/videa').scrapeVidea },
  { id: 'indavideo', name: 'Indavideo', domain: 'indavideo.hu', timeout: 9000, fn: require('../../src/scrapers/indavideo').scrapeIndavideo },
  { id: 'filmvilag2', name: 'Filmvilág2', domain: 'onlinefilmvilag2.eu', timeout: 9000, fn: require('../../src/scrapers/filmvilag').scrapeFilmvilag },
  { id: 'mediaklikk', name: 'MédiaKlikk', domain: 'mediaklikk.hu', timeout: 9000, fn: require('../../src/scrapers/mediaklikk').scrapeMediaKlikk },
  { id: 'onlinefilmek', name: 'OnlineFilmek', domain: 'filmpont.hu', timeout: 13000, fn: require('../../src/scrapers/onlinefilmek').scrapeOnlineFilmek },
  { id: 'mesefilm', name: 'MeseFilm', domain: 'mese-film.hu', timeout: 9000, fn: require('../../src/scrapers/mesefilm').scrapeMeseFilm },
  { id: 'videakid', name: 'Videakid', domain: 'videakid.hu', timeout: 9000, fn: require('../../src/scrapers/videakid').scrapeVideakid },
  { id: 'cinenuovo', name: 'CineNuovo', domain: 'cinenuovo.hu', timeout: 15000, fn: makeWpScraper({ base: 'https://www.cinenuovo.hu', name: 'CineNuovo', sourceId: 'cinenuovo' }) },
  { id: 'filmeksorozatok', name: 'FilmekSorozatok', domain: 'filmeksorozatok.hu', timeout: 15000, fn: makeWpScraper({ base: 'https://filmeksorozatok.hu', name: 'FilmekSorozatok', sourceId: 'filmeksorozatok' }) },
  { id: 'sorozatoknet', name: 'Sorozatok.net', domain: 'sorozatok.net', timeout: 9000, fn: require('../../src/scrapers/sorozatok_net').scrapeSorozatokNet },
  { id: 'mozikatalogus', name: 'Mozikatalógus', domain: 'mozikatalogus.hu', timeout: 13000, fn: require('../../src/scrapers/mozikatalogus').scrapeMozikatalogus },
  { id: 'filmi', name: 'Filmi.hu', domain: 'filmi.hu', timeout: 11000, fn: require('../../src/scrapers/filmi').scrapeFilmi },
  { id: 'onlinefilmekingyen', name: 'OnlineFilmekIngyen', domain: 'onlinefilmekingyen1.com', timeout: 15000, fn: require('../../src/scrapers/onlinefilmekingyen').scrapeOnlineFilmekIngyen },
  { id: 'sorozatcc', name: 'Sorozat.cc', domain: 'sorozat.cc', timeout: 15000, fn: require('../../src/scrapers/sorozatcc').scrapeSorozatCc },
];

module.exports = { SOURCES };
