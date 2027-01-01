"use strict";
(() => {
  var __defProp = Object.defineProperty;
  var __defProps = Object.defineProperties;
  var __getOwnPropDescs = Object.getOwnPropertyDescriptors;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getOwnPropSymbols = Object.getOwnPropertySymbols;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __propIsEnum = Object.prototype.propertyIsEnumerable;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __spreadValues = (a, b) => {
    for (var prop in b || (b = {}))
      if (__hasOwnProp.call(b, prop))
        __defNormalProp(a, prop, b[prop]);
    if (__getOwnPropSymbols)
      for (var prop of __getOwnPropSymbols(b)) {
        if (__propIsEnum.call(b, prop))
          __defNormalProp(a, prop, b[prop]);
      }
    return a;
  };
  var __spreadProps = (a, b) => __defProps(a, __getOwnPropDescs(b));
  var __commonJS = (cb, mod) => function __require() {
    try {
      return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
    } catch (e) {
      throw mod = 0, e;
    }
  };
  var __async = (__this, __arguments, generator) => {
    return new Promise((resolve, reject) => {
      var fulfilled = (value) => {
        try {
          step(generator.next(value));
        } catch (e) {
          reject(e);
        }
      };
      var rejected = (value) => {
        try {
          step(generator.throw(value));
        } catch (e) {
          reject(e);
        }
      };
      var step = (x) => x.done ? resolve(x.value) : Promise.resolve(x.value).then(fulfilled, rejected);
      step((generator = generator.apply(__this, __arguments)).next());
    });
  };

  // plugin/src/shims.js
  var require_shims = __commonJS({
    "plugin/src/shims.js"(exports, module) {
      "use strict";
      var root = typeof globalThis !== "undefined" ? globalThis : exports;
      if (typeof root.setTimeout !== "function") {
        root.setTimeout = function() {
          return 0;
        };
      }
      if (typeof root.clearTimeout !== "function") {
        root.clearTimeout = function() {
        };
      }
      if (typeof root.setInterval !== "function") {
        root.setInterval = function() {
          return 0;
        };
      }
      if (typeof root.clearInterval !== "function") {
        root.clearInterval = function() {
        };
      }
      var B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
      var B64REV = {};
      for (bi = 0; bi < B64.length; bi++) B64REV[B64[bi]] = bi;
      var bi;
      function base64ToBytes(str) {
        var s = String(str || "").replace(/[^A-Za-z0-9+/=]/g, "");
        var out = [];
        for (var i = 0; i < s.length; i += 4) {
          var a = B64REV[s[i]] || 0;
          var b = B64REV[s[i + 1]] || 0;
          var c = s[i + 2] === "=" || s[i + 2] === void 0 ? -1 : B64REV[s[i + 2]];
          var d = s[i + 3] === "=" || s[i + 3] === void 0 ? -1 : B64REV[s[i + 3]];
          out.push((a << 2 | b >> 4) & 255);
          if (c >= 0) out.push(((b & 15) << 4 | c >> 2) & 255);
          if (d >= 0) out.push(((c & 3) << 6 | d) & 255);
        }
        return out;
      }
      function bytesToBase64(bytes) {
        var out = "";
        for (var i = 0; i < bytes.length; i += 3) {
          var a = bytes[i];
          var b = i + 1 < bytes.length ? bytes[i + 1] : -1;
          var c = i + 2 < bytes.length ? bytes[i + 2] : -1;
          out += B64[a >> 2] + B64[(a & 3) << 4 | (b < 0 ? 0 : b >> 4)];
          out += b < 0 ? "=" : B64[(b & 15) << 2 | (c < 0 ? 0 : c >> 6)];
          out += c < 0 ? "=" : B64[c & 63];
        }
        return out;
      }
      function utf8ToBytes(str) {
        var out = [];
        var s = String(str || "");
        for (var i = 0; i < s.length; i++) {
          var cp = s.codePointAt ? s.codePointAt(i) : s.charCodeAt(i);
          if (cp > 65535) i++;
          if (cp < 128) out.push(cp);
          else if (cp < 2048) out.push(192 | cp >> 6, 128 | cp & 63);
          else if (cp < 65536) out.push(224 | cp >> 12, 128 | cp >> 6 & 63, 128 | cp & 63);
          else out.push(240 | cp >> 18, 128 | cp >> 12 & 63, 128 | cp >> 6 & 63, 128 | cp & 63);
        }
        return out;
      }
      function bytesToUtf8(bytes) {
        var out = "";
        var i = 0;
        while (i < bytes.length) {
          var a = bytes[i];
          var cp;
          var len;
          if (a < 128) {
            cp = a;
            len = 1;
          } else if ((a & 224) === 192) {
            cp = a & 31;
            len = 2;
          } else if ((a & 240) === 224) {
            cp = a & 15;
            len = 3;
          } else if ((a & 248) === 240) {
            cp = a & 7;
            len = 4;
          } else {
            cp = 65533;
            len = 1;
          }
          if (len > 1) {
            var ok = i + len <= bytes.length;
            for (var j = 1; ok && j < len; j++) {
              if ((bytes[i + j] & 192) !== 128) ok = false;
              else cp = cp << 6 | bytes[i + j] & 63;
            }
            if (!ok) {
              cp = 65533;
              len = 1;
            }
          }
          out += String.fromCodePoint ? String.fromCodePoint(cp) : String.fromCharCode(cp);
          i += len;
        }
        return out;
      }
      var CP1250_HIGH = [
        8364,
        129,
        8218,
        131,
        8222,
        8230,
        8224,
        8225,
        136,
        8240,
        352,
        8249,
        346,
        356,
        381,
        377,
        144,
        8216,
        8217,
        8220,
        8221,
        8226,
        8211,
        8212,
        152,
        8482,
        353,
        8250,
        347,
        357,
        382,
        378,
        160,
        711,
        728,
        321,
        164,
        260,
        166,
        167,
        168,
        169,
        350,
        171,
        172,
        173,
        174,
        379,
        176,
        177,
        731,
        322,
        180,
        181,
        182,
        183,
        184,
        261,
        351,
        187,
        317,
        733,
        318,
        380,
        340,
        193,
        194,
        258,
        196,
        313,
        262,
        199,
        268,
        201,
        280,
        203,
        282,
        205,
        206,
        270,
        272,
        323,
        327,
        211,
        212,
        336,
        214,
        215,
        344,
        366,
        218,
        368,
        220,
        221,
        354,
        223,
        341,
        225,
        226,
        259,
        228,
        314,
        263,
        231,
        269,
        233,
        281,
        235,
        283,
        237,
        238,
        271,
        273,
        324,
        328,
        243,
        244,
        337,
        246,
        247,
        345,
        367,
        250,
        369,
        252,
        253,
        355,
        729
      ];
      function bytesToCp1250(bytes) {
        var out = "";
        for (var i = 0; i < bytes.length; i++) {
          var b = bytes[i];
          out += String.fromCharCode(b < 128 ? b : CP1250_HIGH[b - 128]);
        }
        return out;
      }
      function ShimBuffer(bytes) {
        var arr = bytes || [];
        for (var i = 0; i < arr.length; i++) this[i] = arr[i] & 255;
        this.length = arr.length;
      }
      ShimBuffer.prototype.toString = function(encoding) {
        var bytes = [];
        for (var i = 0; i < this.length; i++) bytes.push(this[i] & 255);
        var enc = String(encoding || "utf8").toLowerCase();
        if (enc === "base64") return bytesToBase64(bytes);
        if (enc === "latin1" || enc === "binary") {
          return bytes.map(function(b) {
            return String.fromCharCode(b);
          }).join("");
        }
        return bytesToUtf8(bytes);
      };
      ShimBuffer.from = function(input, encoding) {
        if (typeof input === "string") {
          var enc = String(encoding || "utf8").toLowerCase();
          if (enc === "base64") return new ShimBuffer(base64ToBytes(input));
          if (enc === "latin1" || enc === "binary") {
            var out = [];
            for (var i = 0; i < input.length; i++) out.push(input.charCodeAt(i) & 255);
            return new ShimBuffer(out);
          }
          return new ShimBuffer(utf8ToBytes(input));
        }
        if (input && typeof input.length === "number") {
          var bytes = [];
          for (var j = 0; j < input.length; j++) bytes.push(input[j] & 255);
          return new ShimBuffer(bytes);
        }
        return new ShimBuffer([]);
      };
      ShimBuffer.alloc = function(n) {
        var bytes = [];
        for (var i = 0; i < n; i++) bytes.push(0);
        return new ShimBuffer(bytes);
      };
      ShimBuffer.isBuffer = function(x) {
        return x instanceof ShimBuffer;
      };
      try {
        root.Buffer = ShimBuffer;
      } catch (e) {
      }
      if (typeof root.atob === "undefined") {
        root.atob = function(s) {
          return base64ToBytes(s).map(function(b) {
            return String.fromCharCode(b);
          }).join("");
        };
      }
      if (typeof root.btoa === "undefined") {
        root.btoa = function(s) {
          var bytes = [];
          for (var i = 0; i < String(s).length; i++) bytes.push(String(s).charCodeAt(i) & 255);
          return bytesToBase64(bytes);
        };
      }
      try {
        root.TextDecoder = function(label) {
          this.encoding = String(label || "utf-8").toLowerCase();
        };
        root.TextDecoder.prototype.decode = function(input) {
          var bytes;
          if (!input) bytes = [];
          else if (typeof Uint8Array !== "undefined" && input instanceof ArrayBuffer) bytes = Array.prototype.slice.call(new Uint8Array(input));
          else if (typeof input.length === "number") bytes = Array.prototype.slice.call(input);
          else bytes = [];
          if (this.encoding.indexOf("1250") >= 0 || this.encoding.indexOf("8859") >= 0) return bytesToCp1250(bytes);
          return bytesToUtf8(bytes);
        };
      } catch (e) {
      }
      if (typeof root.AbortController === "undefined") {
        root.AbortController = function() {
          this.signal = { aborted: false, _listeners: [] };
          this.signal.addEventListener = function(type, fn) {
            if (type === "abort") this._listeners.push(fn);
          };
          this.signal.removeEventListener = function() {
          };
        };
        root.AbortController.prototype.abort = function() {
          this.signal.aborted = true;
          var listeners = this.signal._listeners || [];
          for (var i = 0; i < listeners.length; i++) {
            try {
              listeners[i]();
            } catch (e) {
            }
          }
        };
      }
      if (typeof root.AbortSignal === "undefined") root.AbortSignal = {};
      if (typeof root.AbortSignal.timeout !== "function") {
        root.AbortSignal.timeout = function(ms) {
          var ctrl = new root.AbortController();
          if (typeof setTimeout === "function") setTimeout(function() {
            ctrl.abort();
          }, ms);
          return ctrl.signal;
        };
      }
      function ShimSearchParams(init) {
        this._pairs = [];
        if (!init) return;
        if (typeof init === "string") {
          var s = init.replace(/^\?/, "");
          if (!s) return;
          var parts = s.split("&");
          for (var i = 0; i < parts.length; i++) {
            if (!parts[i]) continue;
            var eq = parts[i].indexOf("=");
            var k = eq < 0 ? parts[i] : parts[i].slice(0, eq);
            var v = eq < 0 ? "" : parts[i].slice(eq + 1);
            this._pairs.push([decodeURIComponent(k.replace(/\+/g, " ")), decodeURIComponent(v.replace(/\+/g, " "))]);
          }
        } else if (init instanceof ShimSearchParams) {
          this._pairs = init._pairs.slice();
        } else if (Array.isArray(init)) {
          for (var ai = 0; ai < init.length; ai++) {
            if (init[ai]) this._pairs.push([String(init[ai][0]), String(init[ai][1] == null ? "" : init[ai][1])]);
          }
        } else if (typeof init.toString === "function" && init._params) {
          return new ShimSearchParams(String(init));
        } else if (typeof init === "object") {
          for (var key in init) {
            if (Object.prototype.hasOwnProperty.call(init, key)) this._pairs.push([key, String(init[key])]);
          }
        }
      }
      ShimSearchParams.prototype.get = function(k) {
        for (var i = 0; i < this._pairs.length; i++) if (this._pairs[i][0] === k) return this._pairs[i][1];
        return null;
      };
      ShimSearchParams.prototype.has = function(k) {
        return this.get(k) !== null;
      };
      ShimSearchParams.prototype.set = function(k, v) {
        var found = false;
        var out = [];
        for (var i = 0; i < this._pairs.length; i++) {
          if (this._pairs[i][0] === k) {
            if (!found) {
              out.push([k, String(v)]);
              found = true;
            }
          } else out.push(this._pairs[i]);
        }
        if (!found) out.push([k, String(v)]);
        this._pairs = out;
      };
      ShimSearchParams.prototype.append = function(k, v) {
        this._pairs.push([k, String(v)]);
      };
      ShimSearchParams.prototype.delete = function(k) {
        this._pairs = this._pairs.filter(function(p) {
          return p[0] !== k;
        });
      };
      ShimSearchParams.prototype.toString = function() {
        return this._pairs.map(function(p) {
          return encodeURIComponent(p[0]) + "=" + encodeURIComponent(p[1]);
        }).join("&");
      };
      try {
        root.URLSearchParams = ShimSearchParams;
      } catch (e) {
      }
      function resolveRelative(rel, base) {
        if (rel.indexOf("//") === 0) return base.protocol + rel;
        if (rel.charAt(0) === "/") return base.origin + rel;
        if (rel.charAt(0) === "?") return base.origin + base.pathname + rel;
        if (rel.charAt(0) === "#") return base.origin + base.pathname + base.search + rel;
        var dir = base.pathname.replace(/[^/]*$/, "");
        var joined = dir + rel;
        var segments = joined.split("/");
        var out = [];
        for (var i = 0; i < segments.length; i++) {
          var seg = segments[i];
          if (seg === ".") continue;
          if (seg === "..") {
            if (out.length > 1) out.pop();
            continue;
          }
          out.push(seg);
        }
        return base.origin + out.join("/");
      }
      function ShimURL(input, base) {
        var raw = String(input || "").trim();
        var baseParts = null;
        if (base) baseParts = new ShimURL(base);
        if (!/^[a-z][a-z0-9+.-]*:/i.test(raw)) {
          if (!baseParts) throw new Error("Invalid URL: " + raw);
          raw = resolveRelative(raw, baseParts);
        }
        var m = raw.match(/^([a-z][a-z0-9+.-]*:)\/\/([^/?#]*)([^?#]*)(\?[^#]*)?(#.*)?$/i);
        if (!m) throw new Error("Invalid URL: " + raw);
        this.protocol = m[1].toLowerCase();
        this.host = m[2];
        this.hostname = m[2].split("@").pop().split(":")[0].toLowerCase();
        this.port = (m[2].match(/:(\d+)$/) || [])[1] || "";
        this.pathname = m[3] || "/";
        this.search = m[4] || "";
        this.hash = m[5] || "";
        this.origin = this.protocol + "//" + this.host;
        this.href = this.origin + this.pathname + this.search + this.hash;
        this.searchParams = new ShimSearchParams(this.search);
      }
      ShimURL.prototype.toString = function() {
        return this.href;
      };
      try {
        root.URL = ShimURL;
      } catch (e) {
      }
      if (!String.prototype.matchAll) {
        String.prototype.matchAll = function(regex) {
          var re = new RegExp(regex.source, regex.flags.indexOf("g") >= 0 ? regex.flags : regex.flags + "g");
          var str = String(this);
          var out = [];
          var m;
          while ((m = re.exec(str)) !== null) {
            out.push(m);
            if (m[0] === "") re.lastIndex++;
          }
          return out;
        };
      }
      if (!String.prototype.replaceAll) {
        String.prototype.replaceAll = function(search, replacement) {
          return String(this).split(search).join(replacement);
        };
      }
      if (!Array.prototype.flat) {
        Array.prototype.flat = function(depth) {
          var d = depth === void 0 ? 1 : depth;
          var out = [];
          var walk = function(arr, level) {
            for (var i = 0; i < arr.length; i++) {
              if (Array.isArray(arr[i]) && level < d) walk(arr[i], level + 1);
              else out.push(arr[i]);
            }
          };
          walk(this, 0);
          return out;
        };
      }
      if (!Array.prototype.at) {
        Array.prototype.at = function(n) {
          var i = n < 0 ? this.length + n : n;
          return this[i];
        };
      }
      if (!Object.fromEntries) {
        Object.fromEntries = function(entries) {
          var out = {};
          entries.forEach(function(e) {
            out[e[0]] = e[1];
          });
          return out;
        };
      }
      if (typeof Promise !== "undefined" && !Promise.allSettled) {
        Promise.allSettled = function(promises) {
          return Promise.all(promises.map(function(p) {
            return Promise.resolve(p).then(
              function(value) {
                return { status: "fulfilled", value };
              },
              function(reason) {
                return { status: "rejected", reason };
              }
            );
          }));
        };
      }
      if (typeof root.fetch === "function" && !root.__magyarFetchWrapped) {
        nativeFetch = root.fetch;
        root.__magyarFetchWrapped = true;
        root.fetch = function(url, options) {
          var requestUrl = String(url && url.href ? url.href : url);
          var opts = Object.assign({}, options || {});
          if (opts.headers && typeof opts.headers === "object") {
            var plain = {};
            if (Array.isArray(opts.headers)) {
              opts.headers.forEach(function(pair) {
                if (pair) plain[String(pair[0])] = String(pair[1]);
              });
              opts.headers = plain;
            } else if (typeof opts.headers.forEach === "function" && typeof opts.headers.get === "function") {
              opts.headers.forEach(function(value, key) {
                plain[String(key)] = String(value);
              });
              opts.headers = plain;
            }
          }
          if (opts.body && typeof opts.body === "object" && typeof opts.body.toString === "function" && !(typeof ArrayBuffer !== "undefined" && opts.body instanceof ArrayBuffer) && !(typeof ArrayBuffer !== "undefined" && ArrayBuffer.isView(opts.body))) {
            opts.body = String(opts.body);
          }
          var signal = opts.signal || null;
          delete opts.signal;
          var result = Promise.resolve().then(function() {
            return nativeFetch(requestUrl, opts);
          });
          if (signal) {
            result = Promise.race([
              result,
              new Promise(function(_, reject) {
                if (signal.aborted) reject(new Error("aborted"));
                else if (typeof signal.addEventListener === "function") {
                  signal.addEventListener("abort", function() {
                    reject(new Error("aborted"));
                  });
                }
              })
            ]);
          }
          return result.then(function(res) {
            if (!res || typeof res !== "object") return res;
            try {
              if (!res.url) res.url = requestUrl;
            } catch (e) {
            }
            try {
              if (typeof res.ok === "undefined" && typeof res.status === "number") {
                res.ok = res.status >= 200 && res.status < 300;
              }
            } catch (e) {
            }
            try {
              var rawHeaders = res.headers || {};
              var headerGet = typeof rawHeaders.get === "function" ? function(name) {
                return rawHeaders.get(name);
              } : function(name) {
                var lower = String(name).toLowerCase();
                for (var k in rawHeaders) {
                  if (String(k).toLowerCase() === lower) return rawHeaders[k];
                }
                return null;
              };
              res.headers = {
                get: headerGet,
                has: function(name) {
                  return headerGet(name) !== null;
                },
                getSetCookie: function() {
                  var value = headerGet("set-cookie");
                  if (!value) return [];
                  if (Array.isArray(value)) return value;
                  return String(value).split(/,\s*(?=[^;,=]+=[^;,]*)/).filter(Boolean);
                },
                forEach: function(fn) {
                  if (typeof rawHeaders.forEach === "function" && typeof rawHeaders.get === "function") {
                    rawHeaders.forEach(fn);
                    return;
                  }
                  for (var k2 in rawHeaders) fn(rawHeaders[k2], k2);
                }
              };
            } catch (e) {
            }
            try {
              if (typeof res.text !== "function" && typeof res.body === "string") {
                var bodyText = res.body;
                res.text = function() {
                  return Promise.resolve(bodyText);
                };
              }
              if (typeof res.json !== "function" && typeof res.text === "function") {
                var jsonTextFn = res.text.bind(res);
                res.json = function() {
                  return jsonTextFn().then(function(t) {
                    return t ? JSON.parse(t) : null;
                  });
                };
              }
              if (typeof res.arrayBuffer !== "function" && typeof res.text === "function") {
                var textFn = res.text.bind(res);
                var cached = null;
                res.arrayBuffer = function() {
                  if (!cached) {
                    cached = textFn().then(function(t) {
                      var bytes = utf8ToBytes(t);
                      if (typeof Uint8Array !== "undefined") return new Uint8Array(bytes).buffer;
                      return bytes;
                    });
                  }
                  return cached;
                };
              }
            } catch (e) {
            }
            return res;
          });
        };
      }
      var nativeFetch;
      module.exports = { ShimBuffer, ShimURL, ShimSearchParams };
    }
  });

  // plugin/src/meta.js
  var require_meta = __commonJS({
    "plugin/src/meta.js"(exports, module) {
      "use strict";
      var UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36";
      function settings() {
        try {
          if (typeof globalThis !== "undefined" && globalThis.SCRAPER_SETTINGS) {
            return globalThis.SCRAPER_SETTINGS;
          }
        } catch (e) {
        }
        return {};
      }
      function fetchJson(url, timeoutMs, userAgent) {
        return __async(this, null, function* () {
          const ctrl = new AbortController();
          const timer = setTimeout(() => ctrl.abort(), timeoutMs || 3e3);
          try {
            const res = yield fetch(url, {
              headers: { "User-Agent": userAgent || UA, Accept: "application/json,*/*" },
              signal: ctrl.signal
            });
            if (!res || res.status && res.status >= 400) return null;
            if (typeof res.json === "function") return yield res.json();
            return JSON.parse(yield res.text());
          } catch (e) {
            return null;
          } finally {
            clearTimeout(timer);
          }
        });
      }
      var metaCache = {};
      function metaFromTmdb(tmdbId, mediaType, season, episode, apiKey) {
        return __async(this, null, function* () {
          const kind = mediaType === "tv" ? "tv" : "movie";
          const item = yield fetchJson(
            `https://api.themoviedb.org/3/${kind}/${encodeURIComponent(tmdbId)}?api_key=${encodeURIComponent(apiKey)}&language=hu-HU&append_to_response=external_ids`,
            3e3
          );
          if (!item || !item.title && !item.name) return null;
          const hu = item.title || item.name || null;
          const en = item.original_title || item.original_name || null;
          const date = item.release_date || item.first_air_date || "";
          const year = date ? String(date).slice(0, 4) : null;
          const runtime = item.runtime || item.episode_run_time && item.episode_run_time[0] || null;
          const imdbId = item.imdb_id || item.external_ids && item.external_ids.imdb_id || null;
          return {
            type: mediaType === "tv" ? "series" : "movie",
            imdbId,
            tmdbId: String(tmdbId),
            season: season || null,
            episode: episode || null,
            hungarianTitle: hu || en,
            englishTitle: en || hu,
            year,
            runtime
          };
        });
      }
      function claimValue(claims, prop) {
        const list = claims && claims[prop];
        if (!list || !list.length) return null;
        const snak = list[0] && list[0].mainsnak;
        return snak && snak.datavalue ? snak.datavalue.value : null;
      }
      function metaFromWikidata(tmdbId, mediaType, season, episode) {
        return __async(this, null, function* () {
          const prop = mediaType === "tv" ? "P4983" : "P4947";
          const search = yield fetchJson(
            "https://www.wikidata.org/w/api.php?action=query&list=search&format=json&srsearch=" + encodeURIComponent(`haswbstatement:${prop}=${tmdbId}`),
            3e3,
            "MagyarAddonPlugin/1.0 (Nuvio plugin meta lookup)"
          );
          const hit = search && search.query && search.query.search && search.query.search[0];
          if (!hit || !hit.title) return null;
          const data = yield fetchJson(
            "https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=labels|aliases|claims&languages=hu|en&ids=" + encodeURIComponent(hit.title),
            3e3,
            "MagyarAddonPlugin/1.0 (Nuvio plugin meta lookup)"
          );
          const entity = data && data.entities && data.entities[hit.title];
          if (!entity) return null;
          const labels = entity.labels || {};
          const aliases = entity.aliases || {};
          let hu = labels.hu && labels.hu.value;
          let en = labels.en && labels.en.value;
          if (!hu && aliases.hu && aliases.hu[0]) hu = aliases.hu[0].value;
          if (!en && aliases.en && aliases.en[0]) en = aliases.en[0].value;
          const titleClaims = entity.claims && entity.claims.P1476 || [];
          for (const claim of titleClaims) {
            const value = claim && claim.mainsnak && claim.mainsnak.datavalue && claim.mainsnak.datavalue.value;
            if (!value || !value.text) continue;
            if (value.language === "hu" && !hu) hu = value.text;
            if (value.language === "en" && !en) en = value.text;
          }
          const dateValue = claimValue(entity.claims, "P577") || claimValue(entity.claims, "P580");
          let year = dateValue && dateValue.time ? String(dateValue.time).replace(/^\+/, "").slice(0, 4) : null;
          const imdbId = claimValue(entity.claims, "P345") || null;
          let runtime = null;
          if (imdbId && (!en || !year)) {
            const type = mediaType === "tv" ? "series" : "movie";
            const cm = yield fetchJson(`https://v3-cinemeta.strem.io/meta/${type}/${imdbId}.json`, 3e3);
            const m = cm && cm.meta;
            if (m) {
              en = en || m.name || null;
              year = year || (m.releaseInfo ? String(m.releaseInfo).slice(0, 4) : null);
              runtime = m.runtime ? parseInt(m.runtime, 10) : null;
            }
          }
          if (!hu && !en) return null;
          return {
            type: mediaType === "tv" ? "series" : "movie",
            imdbId,
            tmdbId: String(tmdbId),
            season: season || null,
            episode: episode || null,
            hungarianTitle: hu || en,
            englishTitle: en || hu,
            year,
            runtime
          };
        });
      }
      function normalizeArgs(tmdbId, mediaType, season, episode) {
        const id = String(tmdbId == null ? "" : tmdbId).replace(/^tmdb:/i, "").trim();
        const type = /^(tv|series|show)$/i.test(String(mediaType || "")) ? "tv" : "movie";
        const s = season == null || season === "" ? null : parseInt(season, 10);
        const e = episode == null || episode === "" ? null : parseInt(episode, 10);
        return {
          tmdbId: id,
          mediaType: type,
          season: Number.isFinite(s) ? s : null,
          episode: Number.isFinite(e) ? e : null
        };
      }
      function tmdbApiKey() {
        const own = String(settings().tmdbApiKey || "").trim();
        if (own) return own;
        try {
          if (typeof globalThis !== "undefined" && globalThis.TMDB_API_KEY) {
            return String(globalThis.TMDB_API_KEY).trim();
          }
        } catch (e) {
        }
        return "";
      }
      function resolveMeta(rawTmdbId, rawMediaType, rawSeason, rawEpisode) {
        return __async(this, null, function* () {
          const { tmdbId, mediaType, season, episode } = normalizeArgs(rawTmdbId, rawMediaType, rawSeason, rawEpisode);
          if (!tmdbId) return null;
          const key = `${mediaType}:${tmdbId}:${season || ""}:${episode || ""}`;
          if (metaCache[key]) return metaCache[key];
          const apiKey = tmdbApiKey();
          let meta = null;
          if (apiKey) meta = yield metaFromTmdb(tmdbId, mediaType, season, episode, apiKey);
          if (!meta || !meta.hungarianTitle) {
            meta = (yield metaFromWikidata(tmdbId, mediaType, season, episode)) || meta;
          }
          if (meta && meta.hungarianTitle) metaCache[key] = meta;
          return meta;
        });
      }
      module.exports = { resolveMeta, settings };
    }
  });

  // plugin/src/decorate.js
  var require_decorate = __commonJS({
    "plugin/src/decorate.js"(exports, module) {
      "use strict";
      function normalizeTitle(s) {
        return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/&[#a-z0-9]+;/g, " ").replace(/\([^)]*\)/g, " ").replace(/[^a-z0-9]+/g, " ").trim();
      }
      function filterStreams(meta, streams) {
        const hu = normalizeTitle(meta.hungarianTitle);
        const en = normalizeTitle(meta.englishTitle);
        const metaYear = meta.year ? parseInt(meta.year, 10) : null;
        const isSeries = Boolean(meta.season && meta.episode);
        return streams.filter((s) => {
          const firstLine = String(s.title || "").split("\n")[0];
          if (!isSeries && metaYear) {
            const years = [];
            const re = /\b(19\d{2}|20\d{2})\b/g;
            let m;
            while ((m = re.exec(firstLine)) !== null) years.push(parseInt(m[1], 10));
            if (years.length && !years.some((y) => Math.abs(y - metaYear) <= 1)) return false;
          }
          const warned = /Év\?/.test(s.name || "") || /Évszám nincs/.test(s.title || "");
          if (warned) {
            const t = normalizeTitle(firstLine);
            if (t !== hu && t !== en) return false;
          }
          return true;
        });
      }
      var HUNGARIAN_BROADCAST = [
        "Filmezek",
        "JobbMintATV",
        "HDMozi",
        "Filmvil\xE1g2",
        "M\xE9diaKlikk",
        "OnlineFilmek",
        "MeseFilm",
        "Videakid",
        "CineNuovo",
        "FilmekSorozatok",
        "Sorozatok.net",
        "Mozikatal\xF3gus",
        "Filmi.hu",
        "OnlineFilmekIngyen",
        "Sorozat.cc"
      ];
      function decorateStreams(meta, streams, sourceDomains) {
        const isSeries = Boolean(meta.season && meta.episode);
        return streams.map((s) => {
          const lines = String(s.title || s.name || "").split("\n").map((x) => x.trim()).filter(Boolean);
          const firstLine = lines[0] || meta.hungarianTitle || "";
          const hostLine = lines.slice(1).find((l) => /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(l)) || null;
          const source = s._source || String(s.name || "").replace(/\s+\d{3,4}p$/i, "") || "Forr\xE1s";
          const qualityMatch = `${s.name || ""} ${s.title || ""}`.match(/\b(2160|1440|1080|720|576|480|360|240)p\b/i) || String(s.url || "").match(/[._/-](2160|1440|1080|720|576|480|360|240)p?[._/-]/i);
          const quality = qualityMatch ? `${qualityMatch[1]}p` : /\bHLS\b/i.test(s.title || "") || /\.m3u8(\?|$)/.test(s.url || "") ? "HLS" : null;
          const durationMin = s.durationSec ? Math.round(s.durationSec / 60) : null;
          const expectedMin = meta.runtime || null;
          const tooShort = durationMin && expectedMin && durationMin < expectedMin * 0.55;
          const tooLong = durationMin && expectedMin && durationMin > expectedMin * 1.6;
          const warned = /Év\?/.test(s.name || "") || /Évszám nincs/.test(s.title || "");
          const audioText = normalizeTitle(`${s.name || ""} ${s.title || ""} ${s.url || ""}`);
          const hasDub = /\bszinkron/.test(audioText);
          const hasSub = /\bfelirat/.test(audioText);
          const audio = hasDub && hasSub ? "Magyar szinkron + felirat" : hasSub ? "Magyar felirat" : hasDub || HUNGARIAN_BROADCAST.includes(source) ? "Magyar szinkron" : "Szinkron/felirat nem ismert";
          const info = [];
          info.push(hostLine || sourceDomains && sourceDomains[source] || source);
          if (quality) info.push(quality);
          info.push(audio);
          if (durationMin) info.push(`${durationMin} perc`);
          if (meta.year && !firstLine.includes(`(${meta.year})`)) info.push(String(meta.year));
          if (s.uploader) info.push(`Felt\xF6lt\u0151: ${s.uploader}`);
          if (s.views) info.push(`${Number(s.views).toLocaleString("hu-HU")} megtekint\xE9s`);
          if (isSeries) {
            info.push(`S${String(meta.season).padStart(2, "0")}E${String(meta.episode).padStart(2, "0")} epiz\xF3d`);
          } else if (!tooShort) {
            info.push("Teljes film");
          }
          const titleLines = [firstLine, `\u{1F4FA} ${info.join(" \u2022 ")}`];
          if (warned || tooShort || tooLong) {
            titleLines.push("\u26A0 Bizonytalan tal\xE1lat \u2013 lehet, hogy nem a keresett vide\xF3");
          }
          const baseName = String(s.name || source).replace(/^\[HU\]\s*/i, "");
          const url = String(s.url || "");
          const type = /\.m3u8(\?|$)/i.test(url) ? "hls" : /\.mpd(\?|$)/i.test(url) ? "dash" : "mp4";
          const nameParts = [`[HU] ${baseName}`];
          if (quality && !new RegExp(`\\b${quality}\\b`, "i").test(baseName)) nameParts.push(quality);
          nameParts.push(audio);
          const subtitle = info.join(" \u2022 ") + (warned || tooShort || tooLong ? " \u2022 \u26A0 Bizonytalan tal\xE1lat" : "");
          const out = {
            name: nameParts.join(" \u2022 "),
            title: titleLines.join("\n"),
            description: titleLines.join("\n"),
            url,
            quality: subtitle,
            type
          };
          if (s.headers && typeof s.headers === "object") out.headers = s.headers;
          else if (s.behaviorHints && s.behaviorHints.proxyHeaders) out.headers = s.behaviorHints.proxyHeaders;
          return out;
        });
      }
      module.exports = { filterStreams, decorateStreams, normalizeTitle };
    }
  });

  // plugin/src/provider.js
  var require_provider = __commonJS({
    "plugin/src/provider.js"(exports, module) {
      "use strict";
      require_shims();
      var { resolveMeta, settings } = require_meta();
      var { filterStreams, decorateStreams } = require_decorate();
      function withTimeout(promise, ms) {
        return Promise.race([
          promise,
          new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), ms))
        ]);
      }
      function runSource(source, meta) {
        return __async(this, null, function* () {
          try {
            const streams = yield withTimeout(
              Promise.resolve().then(() => source.fn(meta)),
              source.timeout || 1e4
            );
            const list = Array.isArray(streams) ? streams : [];
            return list.filter((x) => x && x.url).map((x) => __spreadProps(__spreadValues({}, x), { _source: source.name }));
          } catch (e) {
            return [];
          }
        });
      }
      var PRIORITY = [
        "videa",
        "filmezek",
        "mozikatalogus",
        "filmvilag2",
        "sorozatoknet",
        "cinenuovo",
        "indavideo",
        "onlinefilmekingyen",
        "filmi",
        "videakid",
        "jobbmintatv",
        "sorozatcc",
        "hdmozi",
        "filmeksorozatok",
        "mediaklikk",
        "mesefilm",
        "onlinefilmek"
      ];
      var TOTAL_BUDGET_MS = 28e3;
      var SOURCE_CAP_MS = 6e3;
      var ENOUGH_STREAMS = 14;
      var ENOUGH_SOURCES = 3;
      var ENOUGH_SOURCES_AFTER_MS = 14e3;
      var TWO_SOURCES_AFTER_MS = 18e3;
      var ONE_SOURCE_AFTER_MS = 2e4;
      function makeProvider2(selected) {
        const sourceDomains = {};
        for (const s of selected) sourceDomains[s.name] = s.domain;
        function getStreams(tmdbId, mediaType, season, episode) {
          return __async(this, null, function* () {
            try {
              const startedAt = Date.now();
              const meta = yield resolveMeta(tmdbId, mediaType, season, episode);
              if (!meta || !meta.hungarianTitle) return [];
              const cfg = settings();
              const priority = meta.type === "series" ? ["sorozatoknet", ...PRIORITY.filter((id) => id !== "sorozatoknet")] : PRIORITY;
              const active = selected.filter((s) => cfg[`src_${s.id}`] !== false).sort((a, b) => {
                const pa = priority.indexOf(a.id);
                const pb = priority.indexOf(b.id);
                return (pa < 0 ? 99 : pa) - (pb < 0 ? 99 : pb);
              });
              const all = [];
              const sourcesWithResults = /* @__PURE__ */ new Set();
              for (let i = 0; i < active.length; i++) {
                const source = active[i];
                const elapsed = Date.now() - startedAt;
                if (elapsed >= TOTAL_BUDGET_MS) break;
                if (all.length >= ENOUGH_STREAMS && sourcesWithResults.size >= ENOUGH_SOURCES) break;
                if (sourcesWithResults.size >= 4 && all.length >= 6) break;
                if (sourcesWithResults.size >= ENOUGH_SOURCES && all.length >= 10) break;
                if (sourcesWithResults.size >= ENOUGH_SOURCES && elapsed >= ENOUGH_SOURCES_AFTER_MS) break;
                if (sourcesWithResults.size >= 2 && elapsed >= TWO_SOURCES_AFTER_MS) break;
                if (all.length >= 1 && elapsed >= ONE_SOURCE_AFTER_MS) break;
                const remaining = TOTAL_BUDGET_MS - elapsed;
                const capped = __spreadProps(__spreadValues({}, source), {
                  timeout: Math.min(source.timeout || SOURCE_CAP_MS, SOURCE_CAP_MS, remaining)
                });
                const found = yield runSource(capped, meta);
                if (found.length) sourcesWithResults.add(source.id);
                for (const stream of found) all.push(stream);
              }
              const seen = /* @__PURE__ */ new Set();
              const deduped = all.filter((x) => {
                if (seen.has(x.url)) return false;
                seen.add(x.url);
                return true;
              });
              return decorateStreams(meta, filterStreams(meta, deduped), sourceDomains);
            } catch (e) {
              return [];
            }
          });
        }
        function onSettings() {
          const fields = [
            {
              type: "text",
              key: "tmdbApiKey",
              label: "TMDB API kulcs (opcion\xE1lis, magyar c\xEDmekhez)",
              isPassword: true
            }
          ];
          if (selected.length > 1) {
            for (const s of selected) {
              fields.push({
                type: "toggle",
                key: `src_${s.id}`,
                label: `${s.name} forr\xE1s`,
                defaultValue: true
              });
            }
          }
          return fields;
        }
        return { getStreams, onSettings };
      }
      function publish2(provider) {
        if (typeof globalThis !== "undefined") {
          globalThis.getStreams = provider.getStreams;
          globalThis.onSettings = provider.onSettings;
        }
        if (typeof module !== "undefined" && module.exports) {
          module.exports = provider;
        }
        return provider;
      }
      module.exports = { makeProvider: makeProvider2, publish: publish2 };
    }
  });

  // src/scrapers/filmezek.js
  var require_filmezek = __commonJS({
    "src/scrapers/filmezek.js"(exports, module) {
      "use strict";
      var BASE = "https://filmezek.com";
      var UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
      var TIMEOUT_MS = 12e3;
      function getText(url, referer) {
        return __async(this, null, function* () {
          const ctrl = new AbortController();
          const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
          try {
            const res = yield fetch(url, {
              signal: ctrl.signal,
              redirect: "follow",
              headers: __spreadValues({ "User-Agent": UA, "Accept-Language": "hu,en;q=0.8" }, referer ? { Referer: referer } : {})
            });
            if (!res.ok) return null;
            return { text: yield res.text(), finalUrl: res.url, headers: res.headers };
          } catch (e) {
            return null;
          } finally {
            clearTimeout(timer);
          }
        });
      }
      function decodeEntities(s) {
        return String(s || "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)));
      }
      function stripTags(html) {
        return decodeEntities(String(html || "").replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
      }
      function normTitle(s) {
        let t = String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
        t = t.replace(/\b(4k|uhd|2160p|1080p|720p|hd)\b/g, " ");
        t = t.replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");
        t = t.replace(/^(a|az|the) /, "");
        return t;
      }
      function titleScore(candidate, wantedList) {
        const cand = normTitle(candidate);
        if (!cand) return 0;
        let best = 0;
        for (const wanted of wantedList) {
          const want = normTitle(wanted);
          if (!want) continue;
          if (cand === want) return 100;
          const candWords = new Set(cand.split(" "));
          const wantWords = want.split(" ");
          const nums = (arr) => arr.filter((w) => /^\d+$/.test(w)).join(",");
          if (wantWords.length >= 2 && wantWords.every((w) => candWords.has(w)) && nums(wantWords) === nums([...candWords].filter((w) => wantWords.includes(w)))) {
            best = Math.max(best, 60);
          }
        }
        return best;
      }
      function iframeSrcs(html, pageUrl) {
        const out = [];
        for (const m of String(html).matchAll(/<iframe[^>]+src=["']([^"']+)["']/gi)) {
          try {
            const u = new URL(decodeEntities(m[1]), pageUrl);
            if (!/youtube|disqus|facebook|google/.test(u.hostname)) out.push(u.href);
          } catch (e) {
          }
        }
        return [...new Set(out)];
      }
      function decodeVoe(html) {
        const m = String(html || "").match(/<script type="application\/json">([\s\S]*?)<\/script>/);
        if (!m) return "";
        try {
          let s = JSON.parse(m[1])[0];
          if (typeof s !== "string") return "";
          for (const pat of ["@$", "^^", "~@", "%?", "*~", "!!", "#&"]) s = s.split(pat).join("_");
          s = s.replace(/_/g, "").replace(/[a-zA-Z]/g, (c) => {
            const b = c <= "Z" ? 65 : 97;
            return String.fromCharCode((c.charCodeAt(0) - b + 13) % 26 + b);
          });
          const step1 = Buffer.from(s, "base64").toString("utf8");
          const shifted = [...step1].map((c) => String.fromCharCode(c.charCodeAt(0) - 3)).reverse().join("");
          return Buffer.from(shifted, "base64").toString("utf8");
        } catch (e) {
          return "";
        }
      }
      function directStreams(html) {
        const clean = (String(html || "") + "\n" + unpackPacked(html) + "\n" + decodeVoe(html)).replace(/\\\//g, "/").replace(/&amp;/g, "&").replace(/\\u0026/g, "&").replace(/&quot;/g, '"');
        const found = /* @__PURE__ */ new Set();
        for (const m of clean.matchAll(/https?:\/\/[^\s"'<>\\]+?\.(?:mp4|m3u8)(?:\?[^\s"'<>\\]*)?/gi)) {
          if (!/poster|thumb|preview|sprite|\/download\/|test-videos\.co\.uk|big[_-]?buck[_-]?bunny/i.test(m[0])) found.add(m[0]);
        }
        for (const m of clean.matchAll(/[A-Za-z0-9+/=]{60,}/g)) {
          try {
            const decoded = Buffer.from(m[0], "base64").toString("utf8");
            for (const u of decoded.matchAll(/https?:\/\/[^\s"'<>]+?\.(?:mp4|m3u8)(?:\?[^\s"'<>]*)?/gi)) found.add(u[0]);
          } catch (e) {
          }
        }
        const rank = (u) => (/2160|4k/i.test(u) ? 4 : /1080/i.test(u) ? 3 : /720/i.test(u) ? 2 : /480|360/i.test(u) ? 1 : 0) + (/\.m3u8/i.test(u) ? 0.5 : 0);
        return [...found].sort((a, b) => rank(b) - rank(a)).slice(0, 4);
      }
      var VIDEA_ALPHABET = "xHb0ZvME5q8CBcoQi6AngerDu3FGO9fkUlwPmLVY_RTzj2hJIS4NasXWKy1td7p";
      function rc4(data, key) {
        const s = Array.from({ length: 256 }, (_, i) => i);
        let j = 0;
        for (let i = 0; i < 256; i++) {
          j = (j + s[i] + key[i % key.length]) % 256;
          [s[i], s[j]] = [s[j], s[i]];
        }
        const out = Buffer.alloc(data.length);
        let a = 0;
        let b = 0;
        for (let n = 0; n < data.length; n++) {
          a = (a + 1) % 256;
          b = (b + s[a]) % 256;
          [s[a], s[b]] = [s[b], s[a]];
          out[n] = data[n] ^ s[(s[a] + s[b]) % 256];
        }
        return out;
      }
      function deriveVideaNonce(xt) {
        const first = xt.slice(0, 32);
        const second = xt.slice(32, 64);
        let out = "";
        for (let i = 0; i < first.length; i++) {
          const idx = i - (VIDEA_ALPHABET.indexOf(first[i]) - 31);
          out += idx >= 0 && idx < second.length ? second[idx] : "";
        }
        return out;
      }
      function resolveVidea(embedUrl, referer, fetchPage) {
        return __async(this, null, function* () {
          let u;
          try {
            u = new URL(embedUrl);
          } catch (e) {
            return [];
          }
          const host = u.hostname;
          const params = new URLSearchParams();
          if (u.searchParams.get("v")) params.set("v", u.searchParams.get("v"));
          else if (u.searchParams.get("f")) params.set("f", u.searchParams.get("f"));
          else {
            const bare = u.search.replace(/^\?/, "").split("&")[0];
            const pathId = (u.pathname.match(/\/player\/v\/([A-Za-z0-9_-]+)/) || [])[1];
            if (pathId) params.set("v", pathId);
            else if (/^[A-Za-z0-9_-]{6,}$/.test(bare)) params.set("v", bare);
            else return [];
          }
          if (u.searchParams.get("apiKey")) params.set("apiKey", u.searchParams.get("apiKey"));
          const playerUrl = `https://${host}/player?${params}`;
          const page = yield fetchPage(playerUrl, referer);
          if (!page) return [];
          const xt = (page.text.match(/var _xt\s*=\s*"([^"]+)"/) || [])[1];
          if (!xt || xt.length < 64) return [];
          const derived = deriveVideaNonce(xt);
          const seed = Math.random().toString(36).slice(2, 10).padEnd(8, "0");
          const xmlParams = new URLSearchParams(params);
          xmlParams.set("_s", seed);
          xmlParams.set("_t", derived.slice(0, 16));
          xmlParams.set("start", "0");
          const resp = yield fetchPage(`https://${host}/player/xml?${xmlParams}`, playerUrl);
          if (!resp || !resp.text) return [];
          let xml = resp.text.trim();
          if (!xml.startsWith("<?xml")) {
            const xs = resp.headers && resp.headers.get("x-videa-xs") || "";
            const key = Buffer.from(derived.slice(16, 32) + seed + xs, "utf8");
            try {
              xml = rc4(Buffer.from(xml, "base64"), key).toString("utf8");
            } catch (e) {
              return [];
            }
          }
          if (!xml.includes("<video_source")) return [];
          const hashes = {};
          for (const m of xml.matchAll(/<hash_value_([^>]+)>([^<]+)<\/hash_value_[^>]+>/g)) hashes[m[1]] = m[2].trim();
          const sources = [];
          for (const m of xml.matchAll(/<video_source\s+([^>]*)>([^<]+)<\/video_source>/g)) {
            const attrs = {};
            for (const am of m[1].matchAll(/(\w+)="([^"]*)"/g)) attrs[am[1]] = am[2];
            let url = decodeEntities(m[2].trim());
            if (url.startsWith("//")) url = `https:${url}`;
            if (!/^https?:\/\//.test(url)) continue;
            if (attrs.exp && hashes[attrs.name]) {
              url += `${url.includes("?") ? "&" : "?"}md5=${hashes[attrs.name]}&expires=${attrs.exp}`;
            }
            sources.push({ url, host, height: parseInt(attrs.height, 10) || 0, mimetype: attrs.mimetype || "" });
          }
          const playable = sources.filter((s) => s.mimetype.includes("mp4") || s.mimetype.includes("mpegurl"));
          const chosen = (playable.length ? playable : sources).sort((a, b) => b.height - a.height);
          return chosen.slice(0, 3).map(({ url, host: h }) => ({ url, host: h }));
        });
      }
      function unpackPacked(html) {
        const out = [];
        const re = /eval\(function\(p,a,c,k,e,d\)\{[\s\S]*?\}\('((?:\\.|[^'\\])*)',(\d+),(\d+),'((?:\\.|[^'\\])*)'\.split\('\|'\)/g;
        for (const m of String(html || "").matchAll(re)) {
          try {
            const payload = m[1].replace(/\\(.)/g, "$1");
            const radix = Number(m[2]);
            let count = Number(m[3]);
            const words = m[4].replace(/\\(.)/g, "$1").split("|");
            const encode = (n) => (n < radix ? "" : encode(Math.floor(n / radix))) + (n % radix > 35 ? String.fromCharCode(n % radix + 29) : (n % radix).toString(36));
            const dict = {};
            while (count--) dict[encode(count)] = words[count] || encode(count);
            out.push(payload.replace(/\b\w+\b/g, (w) => dict[w] || w));
          } catch (e) {
          }
        }
        return out.join("\n");
      }
      function resolveEmbed(_0, _1) {
        return __async(this, arguments, function* (embedUrl, referer, depth = 0, seen = /* @__PURE__ */ new Set()) {
          if (depth > 2 || seen.has(embedUrl)) return [];
          seen.add(embedUrl);
          let host = "";
          try {
            host = new URL(embedUrl).hostname;
          } catch (e) {
            return [];
          }
          if (/videa(kid)?\.hu$/.test(host)) {
            const streams = yield resolveVidea(embedUrl, referer, getText);
            if (streams.length) return streams;
          }
          const pagesToTry = [embedUrl];
          const filePath = (() => {
            try {
              return new URL(embedUrl).pathname.match(/^\/file\/([A-Za-z0-9]+)/);
            } catch (e) {
              return null;
            }
          })();
          if (filePath) pagesToTry.push(`https://${host}/embed/${filePath[1]}`);
          if (/ok\.ru$/.test(host)) {
            const id = embedUrl.match(/ok\.ru\/(?:video|videoembed)\/(\d+)/);
            if (id) pagesToTry.unshift(`https://ok.ru/videoembed/${id[1]}`);
          }
          for (const page of pagesToTry) {
            const got = yield getText(page, referer);
            if (!got) continue;
            const streams = directStreams(got.text);
            if (streams.length) return streams.map((url) => ({ url, host }));
            for (const inner of iframeSrcs(got.text, got.finalUrl)) {
              const resolved = yield resolveEmbed(inner, page, depth + 1, seen);
              if (resolved.length) return resolved;
            }
            const jsRedirect = (got.text.match(/(?:window\.location\.href|location\.replace)\s*(?:=|\()\s*['"](https?:\/\/[^'"]+)['"]/) || [])[1];
            if (jsRedirect && jsRedirect !== page) {
              const resolved = yield resolveEmbed(jsRedirect, page, depth + 1, seen);
              if (resolved.length) return resolved;
            }
          }
          return [];
        });
      }
      function searchCandidates(meta) {
        return __async(this, null, function* () {
          const queries = [];
          const add = (q) => {
            if (q && q.trim().length >= 2 && !queries.includes(q.trim())) queries.push(q.trim());
          };
          add(meta.hungarianTitle);
          add(String(meta.hungarianTitle || "").replace(/^(a|az)\s+/i, ""));
          add(meta.englishTitle);
          for (const t of [meta.hungarianTitle, meta.englishTitle]) {
            const words = String(t || "").split(/\s+/).filter(Boolean);
            if (words.length > 2) add(words.slice(0, 2).join(" "));
          }
          const wanted = [meta.hungarianTitle, meta.englishTitle];
          const bySlug = /* @__PURE__ */ new Map();
          const responses = yield Promise.all(queries.slice(0, 4).map((q) => getText(`${BASE}/searchinput.php?searchType=1&term=${encodeURIComponent(q)}`, `${BASE}/`)));
          for (const res of responses) {
            if (!res) continue;
            let items;
            try {
              items = JSON.parse(res.text);
            } catch (e) {
              continue;
            }
            if (!Array.isArray(items)) continue;
            for (const item of items) {
              const isSeries = item.type === "online-sorozatok" || item.MovieTipus === "sorozat";
              if (meta.type === "series" ? !isSeries : isSeries) continue;
              const seasonMatch = String(item.MovieTitle || "").match(/-\s*(\d+)\.\s*évad\s*$/i);
              if (meta.type === "series" && seasonMatch && Number(seasonMatch[1]) !== Number(meta.season)) continue;
              const cleanTitle = String(item.MovieTitle || "").replace(/-\s*\d+\.\s*évad\s*$/i, "").trim();
              let score = titleScore(cleanTitle, wanted);
              const coverImdb = String(item.MovieCover || "").match(/tt\d+/);
              if (meta.imdbId && coverImdb && coverImdb[0] === meta.imdbId) score = Math.max(score, 95);
              if (score < 60) continue;
              const url = `${BASE}/${item.type}/${item.MovieSlug}/`;
              if (!bySlug.has(url) || bySlug.get(url).score < score) {
                bySlug.set(url, { url, title: cleanTitle, score });
              }
            }
          }
          return [...bySlug.values()].sort((a, b) => b.score - a.score).slice(0, 3);
        });
      }
      function parseDetail(html) {
        const text = stripTags(html);
        const m = text.match(/Megosztás\s+(.+?)\s*\((\d{4})\)\s+(.+?)\s+Kategória:/);
        if (m) return { title: m[1].trim(), year: m[2], originalTitle: m[3].trim() };
        const titleTag = (String(html).match(/<title[^>]*>([^<]+)<\/title>/i) || [])[1] || "";
        return { title: decodeEntities(titleTag).replace(/\s+online (film|sorozat)\s*$/i, "").trim(), year: null, originalTitle: null };
      }
      function playiconLinks(html, episode) {
        let scope = String(html || "");
        if (episode) {
          const start = scope.indexOf(`id="resz${episode}"`);
          if (start < 0) return [];
          const next = scope.indexOf(`id="resz${episode + 1}"`, start);
          scope = scope.slice(start, next > start ? next : void 0);
        }
        const links = [];
        for (const m of scope.matchAll(/<a[^>]+href=["']([^"']+)["'][^>]*class=["'][^"']*playicon/gi)) {
          links.push(decodeEntities(m[1]));
        }
        for (const m of scope.matchAll(/<a[^>]+class=["'][^"']*playicon[^"']*["'][^>]*href=["']([^"']+)["']/gi)) {
          links.push(decodeEntities(m[1]));
        }
        const priority = (u) => {
          const h = (() => {
            try {
              return new URL(u).hostname;
            } catch (e) {
              return "";
            }
          })();
          if (/videa|indavideo|ok\.ru/.test(h)) return 0;
          if (/voe|filemoon|byse|streamwish|vidhide|luluvid|d-s\.io|upstream|mixdrop|miiixdrop|vidoza|videobin|aparat|streamz|morencius|playmogo|vinovo|filelions|earnvids/.test(h)) return 1;
          if (/dood|hqq|waaw|highstream|srnet/.test(h)) return 2;
          return 3;
        };
        return [...new Set(links)].filter((u) => /^https?:\/\//.test(u) && priority(u) < 3).sort((a, b) => priority(a) - priority(b)).slice(0, 8);
      }
      function scrapeFilmezek(meta) {
        return __async(this, null, function* () {
          try {
            if (!meta || !meta.hungarianTitle && !meta.englishTitle) return [];
            const candidates = yield searchCandidates(meta);
            const results = [];
            for (const cand of candidates) {
              const page = yield getText(cand.url, `${BASE}/`);
              if (!page) continue;
              const detail = parseDetail(page.text);
              const wanted = [meta.hungarianTitle, meta.englishTitle];
              const score = Math.max(
                titleScore(detail.title.replace(/-\s*\d+\.\s*évad\s*$/i, ""), wanted),
                titleScore(detail.originalTitle, wanted),
                cand.score
              );
              if (score < 60) continue;
              if (meta.type === "movie" && meta.year && detail.year && String(meta.year) !== detail.year) continue;
              const label = detail.year ? `${detail.title} (${detail.year})` : detail.title;
              const embedPages = [];
              if (meta.type === "series") {
                const ep = Number(meta.episode);
                const links = [...page.text.matchAll(/href=["']([^"']*\/resz\/(\d+)\/?)["']/gi)].filter((m) => Number(m[2]) === ep).map((m) => decodeEntities(m[1]));
                embedPages.push(...links.filter((l) => !/filmhely\.me/.test(l)));
                if (!embedPages.length) continue;
              } else {
                embedPages.push(cand.url);
                const extra = [...page.text.matchAll(/href=["'](https?:\/\/online-filmek\.app\/film\/\d+\/?)["']/gi)].map((m) => m[1]);
                embedPages.push(...extra);
              }
              const seenUrls = /* @__PURE__ */ new Set();
              for (const embedPage of embedPages) {
                let html = page.text;
                let pageUrl = cand.url;
                if (embedPage !== cand.url) {
                  const got = yield getText(embedPage, cand.url);
                  if (!got) continue;
                  html = got.text;
                  pageUrl = got.finalUrl;
                  if (meta.type === "series" && !new RegExp(`/resz/${Number(meta.episode)}/?$`).test(new URL(pageUrl).pathname)) continue;
                }
                const embeds = [
                  ...iframeSrcs(html, pageUrl),
                  ...playiconLinks(html, meta.type === "series" ? Number(meta.episode) : null)
                ];
                const streamSets = embeds.length ? yield Promise.all(embeds.slice(0, 10).map((e) => resolveEmbed(e, pageUrl))) : [directStreams(html).map((url) => ({ url, host: new URL(pageUrl).hostname }))];
                for (const set of streamSets) {
                  for (const s of set) {
                    if (seenUrls.has(s.url)) continue;
                    seenUrls.add(s.url);
                    results.push({ url: s.url, name: "Filmezek", title: `${label}
${s.host}` });
                  }
                }
                if (results.length) break;
              }
              if (results.length) break;
            }
            return results.slice(0, 6);
          } catch (e) {
            return [];
          }
        });
      }
      module.exports = { scrapeFilmezek };
    }
  });

  // plugin/.entries/filmezek.js
  var { makeProvider, publish } = require_provider();
  publish(makeProvider([{ id: "filmezek", name: "Filmezek", domain: "filmezek.com", timeout: 6e3, fn: require_filmezek().scrapeFilmezek }]));
})();
