#!/usr/bin/env node
/*
 * Bővítmény (plugin) csomagok építése.
 *
 * Minden forrás külön provider fájlt kap a plugin/providers/ mappában,
 * plusz egy „összes forrás” providert. A fájlok önállóak (a közös
 * forrásmodulok és a környezeti pótlások bele vannak csomagolva), és
 * ES2015-re vannak lefordítva, mert a Nuvio futtatója (QuickJS/Hermes)
 * nem mindenhol fogadja el az async/await szintaxist.
 *
 * Használat: node plugin/build.mjs
 * (esbuild kell hozzá: helyi telepítés vagy npx.)
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const entriesDir = join(here, '.entries');
const providersDir = join(here, 'providers');

const SOURCES = [
  // [id, név, domain, időkorlát ms, függvény-kifejezés az entry fájlhoz]
  ['filmezek', 'Filmezek', 'filmezek.com', 6000, "require('../../src/scrapers/filmezek').scrapeFilmezek"],
  ['jobbmintatv', 'JobbMintATV', 'jobbmintatv.pro', 6000, "require('../../src/scrapers/jobbmintatv').scrapeJobbMintATV"],
  ['hdmozi', 'HDMozi', 'hdmozi.hu', 6000, "require('../../src/scrapers/hdmozi').scrapeHDMozi"],
  ['videa', 'Videa', 'videa.hu', 6000, "require('../../src/scrapers/videa').scrapeVidea"],
  ['indavideo', 'Indavideo', 'indavideo.hu', 6000, "require('../../src/scrapers/indavideo').scrapeIndavideo"],
  ['filmvilag2', 'Filmvilág2', 'onlinefilmvilag2.eu', 6000, "require('../../src/scrapers/filmvilag').scrapeFilmvilag"],
  ['mediaklikk', 'MédiaKlikk', 'mediaklikk.hu', 6000, "require('../../src/scrapers/mediaklikk').scrapeMediaKlikk"],
  ['onlinefilmek', 'OnlineFilmek', 'filmpont.hu', 6000, "require('../../src/scrapers/onlinefilmek').scrapeOnlineFilmek"],
  ['mesefilm', 'MeseFilm', 'mese-film.hu', 6000, "require('../../src/scrapers/mesefilm').scrapeMeseFilm"],
  ['videakid', 'Videakid', 'videakid.hu', 6000, "require('../../src/scrapers/videakid').scrapeVideakid"],
  ['cinenuovo', 'CineNuovo', 'cinenuovo.hu', 6000, "require('../../src/scrapers/wp_embed').makeWpScraper({ base: 'https://www.cinenuovo.hu', name: 'CineNuovo', sourceId: 'cinenuovo' })"],
  ['filmeksorozatok', 'FilmekSorozatok', 'filmeksorozatok.hu', 6000, "require('../../src/scrapers/wp_embed').makeWpScraper({ base: 'https://filmeksorozatok.hu', name: 'FilmekSorozatok', sourceId: 'filmeksorozatok' })"],
  ['sorozatoknet', 'Sorozatok.net', 'sorozatok.net', 6000, "require('../../src/scrapers/sorozatok_net').scrapeSorozatokNet"],
  ['mozikatalogus', 'Mozikatalógus', 'mozikatalogus.hu', 6000, "require('../../src/scrapers/mozikatalogus').scrapeMozikatalogus"],
  ['filmi', 'Filmi.hu', 'filmi.hu', 6000, "require('../../src/scrapers/filmi').scrapeFilmi"],
  ['onlinefilmekingyen', 'OnlineFilmekIngyen', 'onlinefilmekingyen1.com', 6000, "require('../../src/scrapers/onlinefilmekingyen').scrapeOnlineFilmekIngyen"],
  ['sorozatcc', 'Sorozat.cc', 'sorozat.cc', 6000, "require('../../src/scrapers/sorozatcc').scrapeSorozatCc"],
];

const VERSION = '1.0.6';
const LOGO = 'https://raw.githubusercontent.com/anzo/Magyar-addon-Nuvio-by-anzo/refs/heads/main/logo.svg';

function allEntrySource() {
  return [
    "'use strict';",
    "const { makeProvider, publish } = require('../src/provider');",
    "const { SOURCES } = require('../src/sources');",
    'publish(makeProvider(SOURCES));',
    '',
  ].join('\n');
}

function singleEntrySource([id, name, domain, timeout, fnExpr]) {
  return [
    "'use strict';",
    "const { makeProvider, publish } = require('../src/provider');",
    `publish(makeProvider([{ id: ${JSON.stringify(id)}, name: ${JSON.stringify(name)}, ` +
      `domain: ${JSON.stringify(domain)}, timeout: ${timeout}, fn: ${fnExpr} }]));`,
    '',
  ].join('\n');
}

function bundle(entryFile, outFile) {
  const args = [
    entryFile,
    '--bundle',
    '--platform=neutral',
    '--format=iife',
    '--target=es2015',
    `--outfile=${outFile}`,
    '--log-level=warning',
  ];
  try {
    execFileSync('esbuild', args, { stdio: 'inherit' });
  } catch {
    execFileSync('npx', ['-y', 'esbuild', ...args], { stdio: 'inherit' });
  }
}

mkdirSync(entriesDir, { recursive: true });
mkdirSync(providersDir, { recursive: true });

const scrapers = [];
const singleScrapers = [];

// Összes forrás egy providerben — ez az alapértelmezett, így a
// metaadat-feloldás és a keresés egy körben történik.
writeFileSync(join(entriesDir, 'magyar-addon-osszes.js'), allEntrySource());
bundle(join(entriesDir, 'magyar-addon-osszes.js'), join(providersDir, 'magyar-addon-osszes.js'));
scrapers.push({
  id: 'magyar-addon-osszes',
  name: 'Magyar Addon (összes forrás)',
  description: '17 magyar forrás egyben: magyar szinkronos filmek és sorozatok, szerver nélkül, a készüléken keresve.',
  version: VERSION,
  author: 'anzo',
  supportedTypes: ['movie', 'tv'],
  filename: 'providers/magyar-addon-osszes.js',
  enabled: true,
  hasSettings: true,
  formats: ['mp4', 'm3u8'],
  logo: LOGO,
  contentLanguage: ['hu'],
});

// Forrásonkénti providerek külön manifestbe. A Nuvio manifestjében az
// enabled: false nem „alapból kikapcsolt, de bekapcsolható” állapotot
// jelent, hanem „a repó által letiltva” jelölést: a kapcsoló szürke,
// a felhasználó nem tudja bekapcsolni. Ezért az egyedi providerek
// külön repository címen érhetők el, enabled: true értékkel; a két
// manifestet nem érdemes egyszerre hozzáadni, mert a találatok
// duplázódnak.
for (const source of SOURCES) {
  const [id, name, domain] = source;
  writeFileSync(join(entriesDir, `${id}.js`), singleEntrySource(source));
  bundle(join(entriesDir, `${id}.js`), join(providersDir, `${id}.js`));
  singleScrapers.push({
    id,
    name,
    description: `${name} magyar forrás a Magyar Addonból.`,
    version: VERSION,
    author: 'anzo',
    supportedTypes: ['movie', 'tv'],
    filename: `providers/${id}.js`,
    enabled: true,
    hasSettings: true,
    formats: ['mp4', 'm3u8'],
    logo: `https://www.google.com/s2/favicons?domain=${domain}&sz=128`,
    contentLanguage: ['hu'],
  });
}

const manifest = {
  name: 'Magyar Addon bővítmény',
  version: VERSION,
  logo: LOGO,
  scrapers,
};
writeFileSync(join(here, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');

const singleManifest = {
  name: 'Magyar Addon bővítmény (egyedi források)',
  version: VERSION,
  logo: LOGO,
  scrapers: singleScrapers,
};
writeFileSync(
  join(here, 'manifest-egyedi.json'),
  JSON.stringify(singleManifest, null, 2) + '\n'
);
// Diagnosztikai provider külön manifestben: TV-n is megmutatja,
// meddig jut el a kód (betöltés, időzítők, fetch, TMDB kulcs).
writeFileSync(join(entriesDir, 'diagnosztika.js'),
  "'use strict';\nrequire('../src/diagnosztika');\n");
bundle(join(entriesDir, 'diagnosztika.js'), join(providersDir, 'diagnosztika.js'));
const diagnosticManifest = {
  name: 'Magyar Addon diagnosztika',
  version: VERSION,
  logo: LOGO,
  scrapers: [{
    id: 'magyar-addon-diagnosztika',
    name: 'Magyar Addon diagnosztika',
    description: 'Hibakereső provider: megmutatja, meddig jut el a bővítmény kódja ezen a készüléken.',
    version: VERSION,
    author: 'anzo',
    supportedTypes: ['movie', 'tv'],
    filename: 'providers/diagnosztika.js',
    enabled: true,
    hasSettings: true,
    formats: ['mp4', 'm3u8'],
    logo: LOGO,
    contentLanguage: ['hu'],
  }],
};
writeFileSync(
  join(here, 'manifest-diagnosztika.json'),
  JSON.stringify(diagnosticManifest, null, 2) + '\n'
);

rmSync(entriesDir, { recursive: true, force: true });
console.log(
  `Kész: ${scrapers.length} összesített + ${singleScrapers.length} egyedi + diagnosztikai provider, plugin/manifest.json + plugin/manifest-egyedi.json + plugin/manifest-diagnosztika.json`
);
