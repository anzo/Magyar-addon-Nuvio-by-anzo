'use strict';
/*
 * Találatok szűrése és leírása a bővítményben — ugyanaz a logika, mint
 * a szerveres kiegészítőben: nyilvánvaló téves találatok kiszűrése,
 * [HU] jelölés, forrás, minőség, hangsáv, hossz, évszám, figyelmeztetés.
 * Ismeretlen adatot nem találunk ki.
 */

function normalizeTitle(s) {
  return String(s || '')
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/&[#a-z0-9]+;/g, ' ')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function filterStreams(meta, streams) {
  const hu = normalizeTitle(meta.hungarianTitle);
  const en = normalizeTitle(meta.englishTitle);
  const metaYear = meta.year ? parseInt(meta.year, 10) : null;
  const isSeries = Boolean(meta.season && meta.episode);
  return streams.filter((s) => {
    const firstLine = String(s.title || '').split('\n')[0];
    if (!isSeries && metaYear) {
      const years = [];
      const re = /\b(19\d{2}|20\d{2})\b/g;
      let m;
      while ((m = re.exec(firstLine)) !== null) years.push(parseInt(m[1], 10));
      if (years.length && !years.some((y) => Math.abs(y - metaYear) <= 1)) return false;
    }
    const warned = /Év\?/.test(s.name || '') || /Évszám nincs/.test(s.title || '');
    if (warned) {
      const t = normalizeTitle(firstLine);
      if (t !== hu && t !== en) return false;
    }
    return true;
  });
}

const HUNGARIAN_BROADCAST = [
  'Filmezek', 'JobbMintATV', 'HDMozi', 'Filmvilág2', 'MédiaKlikk',
  'OnlineFilmek', 'MeseFilm', 'Videakid', 'CineNuovo', 'FilmekSorozatok',
  'Sorozatok.net', 'Mozikatalógus', 'Filmi.hu', 'OnlineFilmekIngyen',
  'Sorozat.cc',
];

function decorateStreams(meta, streams, sourceDomains) {
  const isSeries = Boolean(meta.season && meta.episode);
  return streams.map((s) => {
    const lines = String(s.title || s.name || '').split('\n').map((x) => x.trim()).filter(Boolean);
    const firstLine = lines[0] || meta.hungarianTitle || '';
    const hostLine = lines.slice(1).find((l) => /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(l)) || null;
    const source = s._source || String(s.name || '').replace(/\s+\d{3,4}p$/i, '') || 'Forrás';
    const qualityMatch = `${s.name || ''} ${s.title || ''}`.match(/\b(2160|1440|1080|720|576|480|360|240)p\b/i)
      || String(s.url || '').match(/[._/-](2160|1440|1080|720|576|480|360|240)p?[._/-]/i);
    const quality = qualityMatch ? `${qualityMatch[1]}p`
      : (/\bHLS\b/i.test(s.title || '') || /\.m3u8(\?|$)/.test(s.url || '') ? 'HLS' : null);
    const durationMin = s.durationSec ? Math.round(s.durationSec / 60) : null;
    const expectedMin = meta.runtime || null;
    const tooShort = durationMin && expectedMin && durationMin < expectedMin * 0.55;
    const tooLong = durationMin && expectedMin && durationMin > expectedMin * 1.6;
    const warned = /Év\?/.test(s.name || '') || /Évszám nincs/.test(s.title || '');

    const audioText = normalizeTitle(`${s.name || ''} ${s.title || ''} ${s.url || ''}`);
    const hasDub = /\bszinkron/.test(audioText);
    const hasSub = /\bfelirat/.test(audioText);
    const audio = hasDub && hasSub ? 'Magyar szinkron + felirat'
      : hasSub ? 'Magyar felirat'
      : (hasDub || HUNGARIAN_BROADCAST.includes(source)) ? 'Magyar szinkron'
      : 'Szinkron/felirat nem ismert';

    const info = [];
    info.push(hostLine || (sourceDomains && sourceDomains[source]) || source);
    if (quality) info.push(quality);
    info.push(audio);
    if (durationMin) info.push(`${durationMin} perc`);
    if (meta.year && !firstLine.includes(`(${meta.year})`)) info.push(String(meta.year));
    if (s.uploader) info.push(`Feltöltő: ${s.uploader}`);
    if (s.views) info.push(`${Number(s.views).toLocaleString('hu-HU')} megtekintés`);
    if (isSeries) {
      info.push(`S${String(meta.season).padStart(2, '0')}E${String(meta.episode).padStart(2, '0')} epizód`);
    } else if (!tooShort) {
      info.push('Teljes film');
    }

    const titleLines = [firstLine, `📺 ${info.join(' • ')}`];
    if (warned || tooShort || tooLong) {
      titleLines.push('⚠ Bizonytalan találat – lehet, hogy nem a keresett videó');
    }

    const baseName = String(s.name || source).replace(/^\[HU\]\s*/i, '');
    const url = String(s.url || '');
    const type = /\.m3u8(\?|$)/i.test(url) ? 'hls'
      : /\.mpd(\?|$)/i.test(url) ? 'dash'
      : 'mp4';
    // A Nuvio mobil felülete a találatkártyán a name és a quality mezőt
    // mutatja, a title-t nem. Ezért a részleteknek ezekben is szerepelniük
    // kell, különben csak a forrásnév és pl. „HLS” látszik. A title és a
    // description a teljes leírást viszi azoknak a felületeknek, amelyek
    // megjelenítik.
    const nameParts = [`[HU] ${baseName}`];
    if (quality && !new RegExp(`\\b${quality}\\b`, 'i').test(baseName)) nameParts.push(quality);
    nameParts.push(audio);
    const subtitle = info.join(' • ')
      + ((warned || tooShort || tooLong) ? ' • ⚠ Bizonytalan találat' : '');
    const out = {
      name: nameParts.join(' • '),
      title: titleLines.join('\n'),
      description: titleLines.join('\n'),
      url,
      quality: subtitle,
      type,
    };
    if (s.headers && typeof s.headers === 'object') out.headers = s.headers;
    else if (s.behaviorHints && s.behaviorHints.proxyHeaders) out.headers = s.behaviorHints.proxyHeaders;
    return out;
  });
}

module.exports = { filterStreams, decorateStreams, normalizeTitle };
