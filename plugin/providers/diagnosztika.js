"use strict";
(() => {
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __commonJS = (cb, mod) => function __require() {
    try {
      return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
    } catch (e) {
      throw mod = 0, e;
    }
  };

  // plugin/src/diagnosztika.js
  var require_diagnosztika = __commonJS({
    "plugin/src/diagnosztika.js"(exports, module) {
      "use strict";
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
        settings: false
      };
      try {
        RAW.tmdbKey = !!(typeof globalThis !== "undefined" && globalThis.TMDB_API_KEY);
        RAW.settings = !!(typeof globalThis !== "undefined" && globalThis.SCRAPER_SETTINGS);
      } catch (e) {
      }
      function row(name, detail) {
        return {
          name: "[DIAG] " + name,
          title: detail,
          description: detail,
          quality: "DIAG",
          type: "mp4",
          url: "https://example.com/magyar-addon-diagnosztika.mp4"
        };
      }
      function probe(label, url) {
        var started = Date.now();
        return Promise.resolve().then(function() {
          return fetch(url, { headers: { Accept: "application/json,*/*" } });
        }).then(function(res) {
          var status = res && typeof res.status === "number" ? res.status : "?";
          return row(label, "HTTP " + status + " (" + (Date.now() - started) + " ms)");
        }).catch(function(e) {
          return row(label, "HIBA: " + String(e && e.message ? e.message : e) + " (" + (Date.now() - started) + " ms)");
        });
      }
      function getStreams(tmdbId, mediaType, season, episode) {
        var rows = [
          row(
            "Bet\xF6lt\xE9s rendben",
            "tmdbId=" + String(tmdbId) + ", t\xEDpus=" + String(mediaType) + ", \xE9vad=" + String(season) + ", epiz\xF3d=" + String(episode)
          ),
          row(
            "Id\u0151z\xEDt\u0151k",
            "setTimeout=" + RAW.setTimeout + ", clearTimeout=" + RAW.clearTimeout + " (TV-n undefined a v\xE1rt, a b\u0151v\xEDtm\xE9ny p\xF3tolja)"
          ),
          row(
            "Futtat\xF3 API-k",
            "fetch=" + RAW.fetch + ", AbortController=" + RAW.AbortController + ", URL=" + RAW.URL + ", URLSearchParams=" + RAW.URLSearchParams + ", Buffer=" + RAW.Buffer + ", TextDecoder=" + RAW.TextDecoder
          ),
          row(
            "TMDB kulcs",
            "futtat\xF3t\xF3l=" + (RAW.tmdbKey ? "van" : "nincs") + ", be\xE1ll\xEDt\xE1sok=" + (RAW.settings ? "vannak" : "nincsenek")
          )
        ];
        if (typeof fetch !== "function") {
          rows.push(row("Fetch", "HIBA: nincs fetch a futtat\xF3ban"));
          return Promise.resolve(rows);
        }
        var id = String(tmdbId == null ? "" : tmdbId).replace(/^tmdb:/i, "").trim() || "603";
        var prop = /^(tv|series|show)$/i.test(String(mediaType || "")) ? "P4983" : "P4947";
        return probe(
          "Wikidata el\xE9r\xE9s",
          "https://www.wikidata.org/w/api.php?action=query&list=search&format=json&srsearch=" + encodeURIComponent("haswbstatement:" + prop + "=" + id)
        ).then(function(r) {
          rows.push(r);
          return probe(
            "Cinemeta el\xE9r\xE9s",
            "https://v3-cinemeta.strem.io/meta/movie/tt0133093.json"
          );
        }).then(function(r) {
          rows.push(r);
          return probe("Videa el\xE9r\xE9s", "https://videa.hu/");
        }).then(function(r) {
          rows.push(r);
          rows.push(row(
            "Diagnosztika k\xE9sz",
            "Ezeket a sorokat k\xFCldd el k\xE9perny\u0151k\xE9pen a hibajelent\xE9shez."
          ));
          return rows;
        }).catch(function(e) {
          rows.push(row("Diagnosztika hiba", String(e && e.message ? e.message : e)));
          return rows;
        });
      }
      function onSettings() {
        return [{
          type: "text",
          key: "tmdbApiKey",
          label: "TMDB API kulcs (opcion\xE1lis, magyar c\xEDmekhez)",
          isPassword: true
        }];
      }
      if (typeof globalThis !== "undefined") {
        globalThis.getStreams = getStreams;
        globalThis.onSettings = onSettings;
      }
      if (typeof module !== "undefined" && module.exports) {
        module.exports = { getStreams, onSettings };
      }
    }
  });

  // plugin/.entries/diagnosztika.js
  require_diagnosztika();
})();
