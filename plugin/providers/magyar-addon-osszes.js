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

  // src/scrapers/wp_embed.js
  var require_wp_embed = __commonJS({
    "src/scrapers/wp_embed.js"(exports, module) {
      "use strict";
      var UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36";
      var REQ_TIMEOUT_MS = 6e3;
      function fetchText(url, referer) {
        return __async(this, null, function* () {
          const ctrl = new AbortController();
          const timer = setTimeout(() => ctrl.abort(), REQ_TIMEOUT_MS);
          try {
            const res = yield fetch(url, {
              signal: ctrl.signal,
              redirect: "follow",
              headers: __spreadValues({
                "User-Agent": UA,
                Accept: "text/html,application/json,application/xhtml+xml,*/*",
                "Accept-Language": "hu-HU,hu;q=0.9,en;q=0.5"
              }, referer ? { Referer: referer } : {})
            });
            if (!res.ok) return null;
            return yield res.text();
          } catch (e) {
            return null;
          } finally {
            clearTimeout(timer);
          }
        });
      }
      function decodeEntities(s) {
        if (!s) return "";
        return String(s).replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10))).replace(/&quot;/g, '"').replace(/&apos;|&#0?39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");
      }
      function stripTags(s) {
        return decodeEntities(String(s || "").replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();
      }
      function normTitle(s) {
        return decodeEntities(String(s || "")).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");
      }
      var FILLER = /* @__PURE__ */ new Set([
        "teljes",
        "online",
        "film",
        "filmek",
        "sorozat",
        "sorozatok",
        "magyarul",
        "magyar",
        "szinkronos",
        "szinkronnal",
        "feliratos",
        "felirattal",
        "hd",
        "nezd",
        "meg",
        "ingyen",
        "letoltes",
        "resz",
        "epizod",
        "evad",
        "season",
        "episode",
        "part",
        "felvonas",
        "1080p",
        "720p",
        "480p",
        "360p",
        "fhd",
        "uhd",
        "4k",
        "bluray",
        "webrip"
      ]);
      function parseCandidateTitle(rawTitle) {
        const title = decodeEntities(String(rawTitle || "")).trim();
        const norm = normTitle(title);
        let season = null;
        let episode = null;
        let m = norm.match(/\bs(\d{1,2})\s*e(\d{1,3})\b/) || norm.match(/\b(\d{1,2})x(\d{1,3})\b/);
        if (m) {
          season = parseInt(m[1], 10);
          episode = parseInt(m[2], 10);
        }
        if (season === null) {
          m = norm.match(/\b(\d{1,2})\s*evad\b/);
          if (m) season = parseInt(m[1], 10);
        }
        if (episode === null) {
          m = norm.match(/\b(\d{1,3})\s*(?:resz|epizod)\b/);
          if (m) episode = parseInt(m[1], 10);
        }
        const yearMatch = title.match(/\((\d{4})\)/) || norm.match(/\b(19\d{2}|20\d{2})\b/);
        const year = yearMatch ? parseInt(yearMatch[1], 10) : null;
        const paren = title.match(/\(([^)]{2,80})\)/);
        const alt = paren && !/^\d{4}$/.test(paren[1].trim()) ? normTitle(paren[1]) : null;
        const cleanCore = (s) => s.replace(/\bs\d{1,2}\s*e\d{1,3}\b/g, " ").replace(/\b\d{1,2}x\d{1,3}\b/g, " ").replace(/\b\d{1,2}\s*evad\b/g, " ").replace(/\b\d{1,3}\s*(?:resz|epizod)\b/g, " ").replace(/\b(?:19|20)\d{2}\b/g, " ").split(" ").filter((w) => w && !FILLER.has(w)).join(" ").trim();
        const core = cleanCore(norm);
        const prefix = title.split(/\s*[:–—]\s*|\s+-\s+/)[0];
        let prefixCore = null;
        if (prefix && prefix !== title && /\d/.test(prefix)) {
          const c = cleanCore(normTitle(prefix));
          if (c && c !== core) prefixCore = c;
        }
        return { title, core, alt, prefixCore, season, episode, year };
      }
      function wantedTitles(meta) {
        const out = [];
        for (const t of [meta.hungarianTitle, meta.englishTitle]) {
          const n = normTitle(t).split(" ").filter((w) => w && !FILLER.has(w)).join(" ");
          if (n && !out.includes(n)) out.push(n);
        }
        return out;
      }
      function titleMatches(parsed, wanted) {
        if (!parsed.core) return false;
        return wanted.includes(parsed.core) || parsed.alt && wanted.includes(parsed.alt) || parsed.prefixCore && wanted.includes(parsed.prefixCore);
      }
      function absUrl(url, base) {
        if (!url) return null;
        let u = decodeEntities(String(url)).trim().replace(/\\\//g, "/");
        if (u.startsWith("//")) u = "https:" + u;
        try {
          return new URL(u, base).href;
        } catch (e) {
          return null;
        }
      }
      function unescapeUrl(u) {
        return decodeEntities(String(u || "")).replace(/\\\//g, "/").replace(/\\u0026/g, "&").trim();
      }
      function directStreamsIn(text) {
        if (!text) return [];
        const found = [];
        const re = /https?:\/\/[^\s"'<>\\]+?\.(?:mp4|m3u8)(?:\?[^\s"'<>\\]*)?/gi;
        let m;
        while ((m = re.exec(text)) !== null) {
          const u = unescapeUrl(m[0]);
          if (!found.includes(u)) found.push(u);
        }
        return found;
      }
      var VIDEA_NONCE_ALPHABET = "xHb0ZvME5q8CBcoQi6AngerDu3FGO9fkUlwPmLVY_RTzj2hJIS4NasXWKy1td7p";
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
          const idx = i - (VIDEA_NONCE_ALPHABET.indexOf(first[i]) - 31);
          out += idx >= 0 && idx < second.length ? second[idx] : "";
        }
        return out;
      }
      function resolveVidea(url, referer) {
        return __async(this, null, function* () {
          let id = null;
          let param = "v";
          let host = "videa.hu";
          try {
            const u = new URL(url);
            host = u.hostname.toLowerCase().replace(/^www\./, "");
            id = u.searchParams.get("v");
            if (!id && u.searchParams.get("f")) {
              id = u.searchParams.get("f");
              param = "f";
            }
            if (!id) {
              const pm = u.pathname.match(/\/player\/v\/([^/?#]+)/);
              if (pm) id = pm[1];
            }
            if (!id) {
              const vm = u.pathname.match(/-([A-Za-z0-9_-]{10,})$/);
              if (vm) id = vm[1];
            }
          } catch (e) {
            return null;
          }
          if (!id) return null;
          const playerUrl = `https://${host}/player?${param}=${encodeURIComponent(id)}`;
          const page = yield fetchText(playerUrl, referer || url);
          if (!page) return null;
          const xtMatch = page.match(/var _xt\s*=\s*"([^"]+)"/);
          if (!xtMatch || xtMatch[1].length < 64) {
            const direct = directStreamsIn(page);
            return direct.length ? direct[0] : null;
          }
          const derived = deriveVideaNonce(xtMatch[1]);
          const seedChars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
          let seed = "";
          for (let i = 0; i < 8; i++) {
            seed += seedChars[Math.floor(Math.random() * seedChars.length)];
          }
          const xmlUrl = `https://${host}/player/xml?${param}=${encodeURIComponent(id)}&_s=${seed}&_t=${encodeURIComponent(derived.slice(0, 16))}&start=0`;
          let xml = null;
          let xs = "";
          const ctrl = new AbortController();
          const timer = setTimeout(() => ctrl.abort(), REQ_TIMEOUT_MS);
          try {
            const res = yield fetch(xmlUrl, {
              signal: ctrl.signal,
              redirect: "follow",
              headers: {
                "User-Agent": UA,
                Accept: "*/*",
                "Accept-Language": "hu-HU,hu;q=0.9,en;q=0.5",
                Referer: playerUrl
              }
            });
            if (!res.ok) return null;
            xs = res.headers.get("x-videa-xs") || "";
            xml = (yield res.text()).trim();
          } catch (e) {
            return null;
          } finally {
            clearTimeout(timer);
          }
          if (!xml) return null;
          if (!xml.startsWith("<?xml")) {
            const key = Buffer.from(derived.slice(16, 32) + seed + xs, "utf8");
            try {
              xml = rc4(Buffer.from(xml, "base64"), key).toString("utf8");
            } catch (e) {
              return null;
            }
          }
          if (!xml.includes("<video_source")) {
            const direct = directStreamsIn(xml);
            return direct.length ? direct[0] : null;
          }
          const hashes = {};
          const hashRe = /<hash_value_([^>]+)>([^<]+)<\/hash_value_[^>]+>/g;
          let hm;
          while ((hm = hashRe.exec(xml)) !== null) hashes[hm[1]] = hm[2].trim();
          const sources = [];
          const srcRe = /<video_source\s+([^>]*)>([^<]+)<\/video_source>/g;
          let sm;
          while ((sm = srcRe.exec(xml)) !== null) {
            const attrs = {};
            for (const am of sm[1].matchAll(/(\w+)="([^"]*)"/g)) attrs[am[1]] = am[2];
            let src = unescapeUrl(sm[2]);
            if (src.startsWith("//")) src = "https:" + src;
            if (!/^https?:\/\//.test(src)) continue;
            if (attrs.exp && hashes[attrs.name]) {
              src += `${src.includes("?") ? "&" : "?"}md5=${hashes[attrs.name]}&expires=${attrs.exp}`;
            }
            sources.push({
              src,
              height: parseInt(attrs.height, 10) || 0,
              mimetype: attrs.mimetype || ""
            });
          }
          if (!sources.length) return null;
          const playable = sources.filter(
            (x) => x.mimetype.includes("mp4") || x.mimetype.includes("mpegurl") || /\.m3u8(\?|$)/.test(x.src)
          );
          const pool = playable.length ? playable : sources;
          pool.sort((a, b) => b.height - a.height);
          return pool[0].src;
        });
      }
      function resolveIndavideo(url, referer) {
        return __async(this, null, function* () {
          const page = yield fetchText(url, referer);
          const direct = directStreamsIn(page);
          return direct.length ? direct[0] : null;
        });
      }
      function resolveOkRu(url, referer) {
        return __async(this, null, function* () {
          const page = yield fetchText(url, referer);
          if (!page) return null;
          const mm = page.match(/metadataUrl\\?"?\s*[:=]\s*\\?"([^"\\]+)/) || page.match(/&quot;metadataUrl&quot;\s*:\s*&quot;([^&]+)&quot;/);
          if (mm) {
            const metaUrl = unescapeUrl(mm[1]);
            const metaText = yield fetchText(metaUrl, url);
            if (metaText) {
              try {
                const meta = JSON.parse(metaText);
                const videos = Array.isArray(meta.videos) ? meta.videos : [];
                const rank = { full: 5, hd: 4, sd: 3, low: 2, lowest: 1, mobile: 0 };
                const usable = videos.filter((v) => v && typeof v.url === "string" && v.url.startsWith("http")).sort((a, b) => (rank[b.name] || 0) - (rank[a.name] || 0));
                if (usable.length) return usable[0].url;
              } catch (e) {
              }
            }
          }
          const direct = directStreamsIn(page);
          return direct.length ? direct[0] : null;
        });
      }
      function decodeVoePage(page) {
        try {
          for (const m of page.matchAll(/<script[^>]*>(\[\s*"[\s\S]*?"\s*\])\s*;?<\/script>/g)) {
            let arr;
            try {
              arr = JSON.parse(m[1]);
            } catch (e) {
              continue;
            }
            if (!Array.isArray(arr) || !arr.every((x) => typeof x === "string")) continue;
            let enc = arr.join("");
            if (!enc.includes("*~")) continue;
            for (const pat of ["@$", "^^", "~@", "%?", "*~", "!!", "#&"]) {
              enc = enc.split(pat).join("");
            }
            const rot13 = enc.replace(/[a-zA-Z]/g, (ch) => {
              const base = ch <= "Z" ? 65 : 97;
              return String.fromCharCode((ch.charCodeAt(0) - base + 13) % 26 + base);
            });
            const shifted = Buffer.from(rot13, "base64").toString("latin1").split("").map((ch) => String.fromCharCode(ch.charCodeAt(0) - 3)).join("");
            const json = Buffer.from(shifted.split("").reverse().join(""), "base64").toString("utf8");
            const data = JSON.parse(json);
            const src = data.source || data.hls || data.file;
            if (src && /^https?:\/\//.test(src)) return unescapeUrl(src);
          }
        } catch (e) {
        }
        return null;
      }
      function resolveGenericEmbed(url, referer) {
        return __async(this, null, function* () {
          let page = yield fetchText(url, referer);
          if (!page) return null;
          const redir = page.match(/window\.location\.href\s*=\s*'(https?:\/\/[^']+\/e\/[^']+)'/);
          if (redir && redir[1] !== url) {
            const target = yield fetchText(redir[1], url);
            if (target) page = target;
          }
          const voe = decodeVoePage(page);
          if (voe) return voe;
          const labelled = page.match(/['"](?:hls|mp4|file|src)['"]\s*:\s*['"](https?:[^'"]+)['"]/i);
          if (labelled) {
            const u = unescapeUrl(labelled[1]);
            if (/\.(?:mp4|m3u8)(\?|$)/.test(u)) return u;
          }
          const direct = directStreamsIn(page).filter((u) => !u.includes("test-videos.co.uk"));
          if (!direct.length) return null;
          const hls = direct.filter((u) => u.includes(".m3u8"));
          const pool = hls.length ? hls : direct;
          return pool.sort((a, b) => b.length - a.length)[0];
        });
      }
      function resolveEmbed(url, referer) {
        return __async(this, null, function* () {
          if (!url) return null;
          if (/\.(?:mp4|m3u8)(\?|$)/i.test(url)) return url;
          let host = "";
          try {
            host = new URL(url).hostname.toLowerCase();
          } catch (e) {
            return null;
          }
          try {
            if (host === "videa.hu" || host === "videakid.hu" || host.endsWith(".videa.hu")) {
              return yield resolveVidea(url, referer);
            }
            if (host.includes("indavideo.hu")) return yield resolveIndavideo(url, referer);
            if (host === "ok.ru" || host.endsWith(".ok.ru")) return yield resolveOkRu(url, referer);
            return yield resolveGenericEmbed(url, referer);
          } catch (e) {
            return null;
          }
        });
      }
      function parseDurationSec(text) {
        const parts = String(text || "").split(":").map((x) => parseInt(x, 10));
        if (!parts.length || parts.some((x) => Number.isNaN(x))) return null;
        return parts.reduce((acc, x) => acc * 60 + x, 0);
      }
      function videaSearchFallback(meta, wanted, excludeIds) {
        return __async(this, null, function* () {
          const isSeries = meta.type === "series";
          const queries = [];
          if (isSeries && meta.season != null && meta.episode != null) {
            const tag = `S${String(meta.season).padStart(2, "0")}E${String(meta.episode).padStart(2, "0")}`;
            if (meta.englishTitle) queries.push(`${meta.englishTitle} ${tag}`);
            if (meta.hungarianTitle) queries.push(`${meta.hungarianTitle} ${tag}`);
            if (meta.hungarianTitle) queries.push(meta.hungarianTitle);
            if (meta.englishTitle) queries.push(meta.englishTitle);
          } else {
            if (meta.hungarianTitle && meta.year) {
              queries.push(`${meta.hungarianTitle} ${meta.year}`);
            }
            if (meta.englishTitle && meta.year && meta.englishTitle !== meta.hungarianTitle) {
              queries.push(`${meta.englishTitle} ${meta.year}`);
            }
            if (meta.hungarianTitle) queries.push(meta.hungarianTitle);
          }
          const runtimeSec = meta.runtime ? Number(meta.runtime) * 60 : null;
          const seenIds = new Set(excludeIds || []);
          for (const q of queries.filter((x, i, a) => x && a.indexOf(x) === i)) {
            const html = yield fetchText(
              `https://videa.hu/kereses/${encodeURIComponent(q)}`,
              "https://videa.hu/"
            );
            if (!html) continue;
            const items = [];
            const itemRe = /data-item-id="([A-Za-z0-9_-]+)"([\s\S]{0,4000}?)<h2 class="title"><a href="([^"]+)"(?:\s+title="([^"]*)")?[^>]*>([^<]*)<\/a>/g;
            let m;
            while ((m = itemRe.exec(html)) !== null) {
              const length = (m[2].match(/<div class="length">([\d:]+)<\/div>/) || [])[1];
              items.push({
                id: m[1],
                title: decodeEntities(m[4] || m[5] || "").trim(),
                durationSec: parseDurationSec(length),
                url: decodeEntities(m[3])
              });
            }
            const exact = items.filter((it) => {
              if (!it.id || seenIds.has(it.id) || !it.title) return false;
              if (!it.url.includes("videa.hu")) return false;
              const parsed = parseCandidateTitle(it.title);
              if (!titleMatches(parsed, wanted)) return false;
              if (isSeries) {
                if (parsed.season !== null && meta.season != null && parsed.season !== Number(meta.season)) return false;
                if (parsed.episode !== null && meta.episode != null && parsed.episode !== Number(meta.episode)) return false;
                if (parsed.season === null && parsed.episode === null) return false;
                return it.durationSec === null || it.durationSec >= 15 * 60;
              }
              if (parsed.season !== null || parsed.episode !== null) return false;
              if (parsed.year !== null && meta.year && Math.abs(parsed.year - Number(meta.year)) > 1) return false;
              if (it.durationSec !== null && it.durationSec < 40 * 60) return false;
              if (runtimeSec && it.durationSec !== null && Math.abs(it.durationSec - runtimeSec) > Math.max(25 * 60, runtimeSec * 0.25)) return false;
              return true;
            });
            if (!exact.length) continue;
            exact.sort((a, b) => {
              if (!runtimeSec) return 0;
              const da = a.durationSec === null ? 1e9 : Math.abs(a.durationSec - runtimeSec);
              const db = b.durationSec === null ? 1e9 : Math.abs(b.durationSec - runtimeSec);
              return da - db;
            });
            for (const it of exact.slice(0, 3)) {
              seenIds.add(it.id);
              const stream = yield resolveVidea(
                `https://videa.hu/player?v=${encodeURIComponent(it.id)}`,
                "https://videa.hu/"
              );
              if (stream) return stream;
            }
          }
          return null;
        });
      }
      function episodeButtons(html) {
        const map = /* @__PURE__ */ new Map();
        const re = /<button\b[^>]*onclick="[^"]*?\(\s*(?:this|document\.getElementById\([^)]*\)|[^,)]+)\s*,\s*'([^']+)'\s*\)"[^>]*>\s*(\d{1,3})\s*<\/button>/gi;
        let m;
        while ((m = re.exec(html)) !== null) {
          map.set(parseInt(m[2], 10), m[1]);
        }
        return map;
      }
      function onclickArgs(html) {
        const args = [];
        const re = /onclick="[^"]*?\(\s*(?:this|document\.getElementById\([^)]*\)|[^,)]+)\s*,\s*'([^']+)'\s*\)"/gi;
        let m;
        while ((m = re.exec(html)) !== null) {
          if (!args.includes(m[1])) args.push(m[1]);
        }
        return args;
      }
      function iframeSrcs(html, base) {
        const out = [];
        const re = /<iframe\b[^>]*(?:src|data-src)="([^"]+)"/gi;
        let m;
        while ((m = re.exec(html)) !== null) {
          const u = absUrl(m[1], base);
          if (u && !out.includes(u)) out.push(u);
        }
        return out;
      }
      var EMBED_HOST_RE = /(videa\.hu|videakid\.hu|indavideo\.hu|ok\.ru|voe\.|streamwish|filemoon|dood|mixdrop|vidmoly|upstream|uqload|streamtape|fembed|supervideo|vidoza|netu|hqq)/i;
      function looksLikeEmbed(url) {
        return EMBED_HOST_RE.test(url) || /\.(?:mp4|m3u8)(\?|$)/i.test(url);
      }
      function lookupCodeInScripts(html, base, code) {
        return __async(this, null, function* () {
          const scriptUrls = [];
          const re = /<script\b[^>]*src="([^"]+\.js[^"]*)"/gi;
          let m;
          while ((m = re.exec(html)) !== null) {
            const u = absUrl(m[1], base);
            if (!u) continue;
            let sameHost = false;
            try {
              sameHost = new URL(u).hostname.replace(/^www\./, "") === new URL(base).hostname.replace(/^www\./, "");
            } catch (e) {
            }
            if (sameHost && !scriptUrls.includes(u)) scriptUrls.push(u);
          }
          scriptUrls.sort((a, b) => {
            const score = (u) => /(pass|video|sorozat|series|player)/i.test(u) ? 0 : 1;
            return score(a) - score(b);
          });
          const escaped = code.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
          const entryRe = new RegExp(`['"]${escaped}['"]\\s*:\\s*['"]([^'"]+)['"]`);
          for (const scriptUrl of scriptUrls.slice(0, 6)) {
            const js = yield fetchText(scriptUrl, base);
            if (!js) continue;
            const hit = js.match(entryRe);
            if (hit) return absUrl(hit[1], base);
          }
          return null;
        });
      }
      function collectEmbeds(html, pageUrl, meta, parsed) {
        return __async(this, null, function* () {
          const embeds = [];
          const push = (u) => {
            if (u && looksLikeEmbed(u) && !embeds.includes(u)) embeds.push(u);
          };
          if (meta.type === "series" && meta.episode != null) {
            const buttons = episodeButtons(html);
            if (buttons.size) {
              const code = buttons.get(Number(meta.episode));
              if (!code) return embeds;
              if (/^(?:https?:)?\/\//.test(code)) push(absUrl(code, pageUrl));
              else push(yield lookupCodeInScripts(html, pageUrl, code));
              return embeds;
            }
          }
          const iframes = iframeSrcs(html, pageUrl).filter(looksLikeEmbed);
          if (meta.type === "series" && meta.episode != null && parsed && parsed.season !== null && parsed.episode === null && iframes.length > 1) {
            const idx = Number(meta.episode) - 1;
            if (idx >= 0 && idx < iframes.length) push(iframes[idx]);
            return embeds;
          }
          for (const src of iframes) push(src);
          for (const arg of onclickArgs(html)) {
            if (/^(?:https?:)?\/\//.test(arg)) push(absUrl(arg, pageUrl));
          }
          if (!embeds.length) {
            for (const arg of onclickArgs(html)) {
              if (!/^(?:https?:)?\/\//.test(arg) && arg.length <= 32) {
                push(yield lookupCodeInScripts(html, pageUrl, arg));
              }
            }
          }
          for (const direct of directStreamsIn(html)) push(direct);
          return embeds;
        });
      }
      function yearFromPage(html) {
        const text = stripTags(
          String(html || "").replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ")
        );
        const m = text.match(/Bemutat[óo](?:\s+d[áa]tuma)?\s*:?\s*(19\d{2}|20\d{2})/i) || text.match(/(?:Megjelen[ée]s|Premier|Év)\s*:?\s*(19\d{2}|20\d{2})/i);
        return m ? parseInt(m[1], 10) : null;
      }
      function searchRest(base, query) {
        return __async(this, null, function* () {
          const url = `${base}/wp-json/wp/v2/search?search=${encodeURIComponent(query)}&per_page=20`;
          const text = yield fetchText(url, base + "/");
          if (!text) return [];
          try {
            const arr = JSON.parse(text);
            if (!Array.isArray(arr)) return [];
            return arr.filter((x) => x && x.url && x.title).map((x) => ({ title: decodeEntities(x.title), url: x.url }));
          } catch (e) {
            return [];
          }
        });
      }
      function searchHtml(base, query, page = 1) {
        return __async(this, null, function* () {
          const url = page > 1 ? `${base}/page/${page}/?s=${encodeURIComponent(query)}` : `${base}/?s=${encodeURIComponent(query)}`;
          const html = yield fetchText(url, base + "/");
          if (!html) return [];
          const host = new URL(base).hostname.replace(/^www\./, "");
          const out = [];
          const seen = /* @__PURE__ */ new Set();
          const re = /<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
          let m;
          while ((m = re.exec(html)) !== null) {
            const link = absUrl(m[1], base);
            if (!link || seen.has(link)) continue;
            let linkHost = "";
            try {
              linkHost = new URL(link).hostname.replace(/^www\./, "");
            } catch (e) {
              continue;
            }
            if (linkHost !== host) continue;
            const path = new URL(link).pathname;
            if (/\/(category|tag|author|page|feed|wp-)/.test(path) || path === "/") continue;
            const title = stripTags(m[2]);
            if (!title || title.length < 2) continue;
            seen.add(link);
            out.push({ title, url: link });
          }
          return out;
        });
      }
      function makeWpScraper({ base, name, sourceId }) {
        const cleanBase = String(base || "").replace(/\/+$/, "");
        return function scrapeWp(meta) {
          return __async(this, null, function* () {
            try {
              if (!meta || !cleanBase) return [];
              const wanted = wantedTitles(meta);
              if (!wanted.length) return [];
              const isSeries = meta.type === "series";
              const wantYear = meta.year ? parseInt(meta.year, 10) : null;
              const candidateMatches = (cand) => {
                const parsed = parseCandidateTitle(cand.title);
                if (!titleMatches(parsed, wanted)) return null;
                if (isSeries) {
                  if (parsed.season !== null && meta.season != null && parsed.season !== Number(meta.season)) return null;
                  if (parsed.episode !== null && meta.episode != null && parsed.episode !== Number(meta.episode)) return null;
                  if (parsed.season === null && parsed.episode === null) return null;
                } else {
                  if (parsed.season !== null || parsed.episode !== null) return null;
                  if (parsed.year !== null && wantYear && Math.abs(parsed.year - wantYear) > 1) return null;
                }
                return parsed;
              };
              const queries = [meta.hungarianTitle, meta.englishTitle];
              if (isSeries && meta.episode != null && meta.hungarianTitle) {
                queries.push(`${meta.hungarianTitle} ${meta.episode}. r\xE9sz`);
              }
              const candidates = [];
              const seenUrls = /* @__PURE__ */ new Set();
              for (const q of queries.filter((x, i, a) => x && a.indexOf(x) === i)) {
                let hits = yield searchRest(cleanBase, q);
                if (!hits.some((h) => candidateMatches(h))) {
                  hits = hits.concat(yield searchHtml(cleanBase, q));
                }
                for (const hit of hits) {
                  if (seenUrls.has(hit.url)) continue;
                  seenUrls.add(hit.url);
                  candidates.push(hit);
                }
                if (candidates.some((c) => candidateMatches(c))) break;
              }
              if (isSeries && meta.episode != null && !candidates.some((c) => candidateMatches(c))) {
                for (let page = 2; page <= 3; page++) {
                  const hits = yield searchHtml(
                    cleanBase,
                    meta.hungarianTitle || meta.englishTitle,
                    page
                  );
                  if (!hits.length) break;
                  for (const hit of hits) {
                    if (seenUrls.has(hit.url)) continue;
                    seenUrls.add(hit.url);
                    candidates.push(hit);
                  }
                  if (candidates.some((c) => candidateMatches(c))) break;
                }
              }
              const matched = [];
              for (const cand of candidates) {
                const parsed = candidateMatches(cand);
                if (!parsed) continue;
                matched.push(__spreadProps(__spreadValues({}, cand), { parsed }));
                if (matched.length >= 4) break;
              }
              const results = [];
              const seenStreams = /* @__PURE__ */ new Set();
              for (const cand of matched) {
                const html = yield fetchText(cand.url, cleanBase + "/");
                if (!html) continue;
                let displayYear = cand.parsed.year;
                if (!isSeries) {
                  const pageYear = yearFromPage(html);
                  if (pageYear !== null) {
                    if (wantYear && Math.abs(pageYear - wantYear) > 1) continue;
                    displayYear = pageYear;
                  }
                }
                const embeds = yield collectEmbeds(html, cand.url, meta, cand.parsed);
                const resultsBefore = results.length;
                for (const embed of embeds.slice(0, 4)) {
                  const stream = yield resolveEmbed(embed, cand.url);
                  if (!stream || seenStreams.has(stream)) continue;
                  seenStreams.add(stream);
                  let host = "";
                  try {
                    host = new URL(embed).hostname.replace(/^www\./, "");
                  } catch (e) {
                  }
                  const firstLine = cand.parsed.title + (displayYear ? ` (${displayYear})` : "");
                  results.push({
                    url: stream,
                    name,
                    title: host ? `${firstLine}
${host}` : firstLine
                  });
                }
                if (results.length === resultsBefore) {
                  const embedIds = embeds.map((e) => (e.match(/[?&]v=([A-Za-z0-9_-]+)/) || [])[1]).filter(Boolean);
                  const stream = yield videaSearchFallback(meta, wanted, embedIds);
                  if (stream && !seenStreams.has(stream)) {
                    seenStreams.add(stream);
                    const firstLine = cand.parsed.title + (displayYear ? ` (${displayYear})` : "");
                    results.push({
                      url: stream,
                      name,
                      title: `${firstLine}
videa.hu`
                    });
                  }
                }
              }
              return results;
            } catch (e) {
              return [];
            }
          });
        };
      }
      module.exports = { makeWpScraper, resolveEmbed };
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

  // src/scrapers/jobbmintatv.js
  var require_jobbmintatv = __commonJS({
    "src/scrapers/jobbmintatv.js"(exports, module) {
      "use strict";
      var BASE = "https://jobbmintatv.pro";
      var UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
      var TIMEOUT_MS = 12e3;
      function getText(url, referer, encoding) {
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
            const buf = yield res.arrayBuffer();
            return { text: new TextDecoder(encoding || "utf-8").decode(buf), finalUrl: res.url, headers: res.headers };
          } catch (e) {
            return null;
          } finally {
            clearTimeout(timer);
          }
        });
      }
      var get1250 = (url, referer) => getText(url, referer, "windows-1250");
      var CP1250 = {
        \u00E1: 225,
        \u00E9: 233,
        \u00ED: 237,
        \u00F3: 243,
        \u00F6: 246,
        \u0151: 245,
        \u00FA: 250,
        \u00FC: 252,
        \u0171: 251,
        \u00C1: 193,
        \u00C9: 201,
        \u00CD: 205,
        \u00D3: 211,
        \u00D6: 214,
        \u0150: 213,
        \u00DA: 218,
        \u00DC: 220,
        \u0170: 219
      };
      function encode1250(s) {
        return [...String(s)].map((ch) => {
          if (CP1250[ch] !== void 0) return `%${CP1250[ch].toString(16).toUpperCase()}`;
          return encodeURIComponent(ch);
        }).join("");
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
        return t.replace(/^(a|az|the) /, "");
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
          if (wantWords.length >= 2 && wantWords.every((w) => candWords.has(w))) best = Math.max(best, 60);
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
      function slugOf(title) {
        return String(title || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, "_").replace(/[^\w:.\-!()]/g, "");
      }
      function searchCandidates(meta) {
        return __async(this, null, function* () {
          const queries = [];
          const add = (q) => {
            if (q && q.trim().length >= 2 && !queries.includes(q.trim())) queries.push(q.trim());
          };
          add(meta.hungarianTitle);
          add(meta.englishTitle);
          for (const t of [meta.hungarianTitle, meta.englishTitle]) {
            const words = String(t || "").split(/\s+/).filter(Boolean);
            if (words.length > 1) add(words[0]);
          }
          const wanted = [meta.hungarianTitle, meta.englishTitle];
          const bySlug = /* @__PURE__ */ new Map();
          const responses = yield Promise.all(queries.slice(0, 4).map((q) => get1250(`${BASE}/ajax.php?keres2=${encode1250(q)}`, `${BASE}/`)));
          for (const res of responses) {
            if (!res) continue;
            const re = /<a href="\/\/jobbmintatv\.pro\/online\/([^"/]+)\/">[\s\S]*?<b[^>]*>([^<]+)<\/b><br>([^<]*)<br><span>[\s\S]*?(\d{4})\s/g;
            for (const m of res.text.matchAll(re)) {
              const [, slug, huTitle, enTitle, year] = m;
              const score = Math.max(
                titleScore(decodeEntities(huTitle), wanted),
                titleScore(decodeEntities(enTitle).replace(/\.\.\.$/, ""), wanted)
              );
              if (score < 60) continue;
              if (meta.type === "movie" && meta.year && String(meta.year) !== year) continue;
              if (!bySlug.has(slug) || bySlug.get(slug).score < score) {
                bySlug.set(slug, { slug, title: decodeEntities(huTitle).trim(), year, score });
              }
            }
          }
          for (const t of [meta.hungarianTitle, meta.englishTitle]) {
            const slug = slugOf(t);
            if (slug && !bySlug.has(slug)) bySlug.set(slug, { slug, title: t, year: null, score: 50 });
          }
          return [...bySlug.values()].sort((a, b) => b.score - a.score).slice(0, 4);
        });
      }
      function parseDetail(html) {
        const titleTag = decodeEntities((String(html).match(/<title[^>]*>([^<]+)<\/title>/i) || [])[1] || "");
        const m = titleTag.match(/^(.+?)(?:\s+(\d+)\.évad\s+(\d+)\.rész)?\s+Online Ingyen Nézhető/);
        const text = stripTags(html);
        const year = (text.match(/Évjárat:\s*(\d{4})/) || [])[1] || null;
        const isSeries = /\/online\/[^"']+\/\d+_evad\//.test(html) || /Évadok:/.test(text);
        return {
          title: m ? m[1].trim() : null,
          season: m && m[2] ? Number(m[2]) : null,
          episode: m && m[3] ? Number(m[3]) : null,
          year,
          isSeries
        };
      }
      function scrapeJobbMintATV(meta) {
        return __async(this, null, function* () {
          try {
            if (!meta || !meta.hungarianTitle && !meta.englishTitle) return [];
            const candidates = yield searchCandidates(meta);
            const results = [];
            const wanted = [meta.hungarianTitle, meta.englishTitle];
            for (const cand of candidates) {
              const detailUrl = `${BASE}/online/${cand.slug}/`;
              const page = yield get1250(detailUrl, `${BASE}/`);
              if (!page) continue;
              if (!new URL(page.finalUrl).pathname.startsWith(`/online/${cand.slug}`)) continue;
              const detail = parseDetail(page.text);
              if (!detail.title) continue;
              const score = Math.max(titleScore(detail.title, wanted), cand.score >= 60 ? cand.score : 0);
              if (score < 60) continue;
              if (meta.type === "movie" && detail.isSeries) continue;
              if (meta.type === "movie" && meta.year && detail.year && String(meta.year) !== detail.year) continue;
              const year = detail.year || cand.year;
              const label = year ? `${detail.title} (${year})` : detail.title;
              let playerHtml = page.text;
              let playerUrl = page.finalUrl;
              if (meta.type === "series") {
                if (!detail.isSeries) continue;
                const epUrl = `${BASE}/online/${cand.slug}/${Number(meta.season)}_evad/${Number(meta.episode)}_resz/`;
                const epPage = yield get1250(epUrl, detailUrl);
                if (!epPage) continue;
                if (!new URL(epPage.finalUrl).pathname.includes(`/${Number(meta.season)}_evad/${Number(meta.episode)}_resz`)) continue;
                const epDetail = parseDetail(epPage.text);
                if (epDetail.season !== Number(meta.season) || epDetail.episode !== Number(meta.episode)) continue;
                playerHtml = epPage.text;
                playerUrl = epPage.finalUrl;
              }
              const embeds = iframeSrcs(playerHtml, playerUrl);
              const streamSets = yield Promise.all(embeds.slice(0, 4).map((e) => resolveEmbed(e, playerUrl)));
              const seenUrls = /* @__PURE__ */ new Set();
              for (const set of streamSets) {
                for (const s of set) {
                  if (seenUrls.has(s.url)) continue;
                  seenUrls.add(s.url);
                  results.push({ url: s.url, name: "JobbMintATV", title: `${label}
${s.host}` });
                }
              }
              if (results.length) break;
            }
            return results.slice(0, 6);
          } catch (e) {
            return [];
          }
        });
      }
      module.exports = { scrapeJobbMintATV };
    }
  });

  // src/scrapers/hdmozi.js
  var require_hdmozi = __commonJS({
    "src/scrapers/hdmozi.js"(exports, module) {
      "use strict";
      var BASE = "https://hdmozi.hu";
      var UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
      var TIMEOUT_MS = 12e3;
      function request(_0) {
        return __async(this, arguments, function* (url, { referer, form } = {}) {
          const ctrl = new AbortController();
          const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
          try {
            const res = yield fetch(url, __spreadValues({
              signal: ctrl.signal,
              redirect: "follow",
              method: form ? "POST" : "GET",
              headers: __spreadValues(__spreadValues({
                "User-Agent": UA,
                "Accept-Language": "hu,en;q=0.8"
              }, referer ? { Referer: referer } : {}), form ? { "Content-Type": "application/x-www-form-urlencoded" } : {})
            }, form ? { body: new URLSearchParams(form).toString() } : {}));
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
        return t.replace(/^(a|az|the) /, "");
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
          if (wantWords.length >= 2 && wantWords.every((w) => candWords.has(w))) best = Math.max(best, 60);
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
            const streams = yield resolveVidea(embedUrl, referer, (url, ref) => request(url, { referer: ref }));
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
            const got = yield request(page, { referer });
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
          const wanted = [meta.hungarianTitle, meta.englishTitle];
          const byUrl = /* @__PURE__ */ new Map();
          const responses = yield Promise.all(queries.slice(0, 3).map((q) => request(`${BASE}/?s=${encodeURIComponent(q)}`, { referer: `${BASE}/` })));
          for (const res of responses) {
            if (!res) continue;
            const re = /<div class="title"><a href="(https:\/\/hdmozi\.hu\/(movies|tvshows)\/[^"]+)">([^<]+)<\/a><\/div>\s*<div class="meta">(?:<span[^>]*>[^<]*<\/span>)*?<span class="year">(\d{4})?<\/span>/g;
            for (const m of res.text.matchAll(re)) {
              const [, url, kind, rawTitle, year] = m;
              const isSeries = kind === "tvshows";
              if (meta.type === "series" ? !isSeries : isSeries) continue;
              const title = decodeEntities(rawTitle).trim();
              const score = titleScore(title, wanted);
              if (score < 60) continue;
              if (meta.type === "movie" && meta.year && year && String(meta.year) !== year) continue;
              if (!byUrl.has(url) || byUrl.get(url).score < score) byUrl.set(url, { url, title, year: year || null, score });
            }
          }
          return [...byUrl.values()].sort((a, b) => b.score - a.score).slice(0, 3);
        });
      }
      function embedsFromPage(html, pageUrl) {
        return __async(this, null, function* () {
          const options = [];
          for (const m of String(html).matchAll(/<li[^>]*class='dooplay_player_option'[^>]*>/gi)) {
            const tag = m[0];
            const post = (tag.match(/data-post='(\d+)'/) || [])[1];
            const nume = (tag.match(/data-nume='([^']+)'/) || [])[1];
            const type = (tag.match(/data-type='([^']+)'/) || [])[1] || "movie";
            if (post && nume && nume !== "trailer") options.push({ post, nume, type });
          }
          const embeds = [];
          for (const opt of options.slice(0, 4)) {
            const res = yield request(`${BASE}/wp-admin/admin-ajax.php`, {
              referer: pageUrl,
              form: { action: "doo_player_ajax", post: opt.post, nume: opt.nume, type: opt.type }
            });
            if (!res) continue;
            let embedUrl = null;
            try {
              const data = JSON.parse(res.text);
              if (data && data.embed_url) embedUrl = data.embed_url;
            } catch (e) {
            }
            if (!embedUrl) {
              const found = iframeSrcs(res.text, pageUrl);
              if (found.length) embedUrl = found[0];
            }
            if (embedUrl) {
              try {
                embeds.push(new URL(decodeEntities(embedUrl), pageUrl).href);
              } catch (e) {
              }
            }
          }
          return [...new Set(embeds)];
        });
      }
      function scrapeHDMozi(meta) {
        return __async(this, null, function* () {
          try {
            if (!meta || !meta.hungarianTitle && !meta.englishTitle) return [];
            const candidates = yield searchCandidates(meta);
            const results = [];
            for (const cand of candidates) {
              const page = yield request(cand.url, { referer: `${BASE}/` });
              if (!page) continue;
              const text = stripTags(page.text);
              const original = (text.match(/EREDETI FILM CÍM\s+(.+?)\s+(?:TMDB ÉRTÉKELÉS|RENDEZŐ|SZEREPLŐK)/) || [])[1];
              const wanted = [meta.hungarianTitle, meta.englishTitle];
              const score = Math.max(titleScore(cand.title, wanted), titleScore(original, wanted));
              if (score < 60) continue;
              if (meta.type === "movie" && meta.year && cand.year && String(meta.year) !== cand.year) continue;
              const label = cand.year ? `${cand.title} (${cand.year})` : cand.title;
              let playerHtml = page.text;
              let playerUrl = cand.url;
              if (meta.type === "series") {
                const epRe = /<div class='numerando'>\s*(\d+)\s*-\s*(\d+)\s*<\/div>\s*<div class='episodiotitle'><a href='([^']+)'/g;
                let episodeUrl = null;
                for (const m of page.text.matchAll(epRe)) {
                  if (Number(m[1]) === Number(meta.season) && Number(m[2]) === Number(meta.episode)) episodeUrl = m[3];
                }
                if (!episodeUrl) continue;
                const epPage = yield request(episodeUrl, { referer: cand.url });
                if (!epPage) continue;
                playerHtml = epPage.text;
                playerUrl = epPage.finalUrl;
              }
              const embeds = yield embedsFromPage(playerHtml, playerUrl);
              const streamSets = yield Promise.all(embeds.map((e) => resolveEmbed(e, playerUrl)));
              const seenUrls = /* @__PURE__ */ new Set();
              for (const set of streamSets) {
                for (const s of set) {
                  if (seenUrls.has(s.url)) continue;
                  seenUrls.add(s.url);
                  results.push({ url: s.url, name: "HDMozi", title: `${label}
${s.host}` });
                }
              }
              if (results.length) break;
            }
            return results.slice(0, 6);
          } catch (e) {
            return [];
          }
        });
      }
      module.exports = { scrapeHDMozi };
    }
  });

  // src/lib/viv-common.js
  var require_viv_common = __commonJS({
    "src/lib/viv-common.js"(exports, module) {
      "use strict";
      var UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36";
      function fetchText(_0) {
        return __async(this, arguments, function* (url, { timeoutMs = 5e3, referer } = {}) {
          try {
            const headers = {
              "User-Agent": UA,
              "Accept-Language": "hu-HU,hu;q=0.9,en;q=0.5",
              Accept: "text/html,application/xhtml+xml,application/json,text/plain,*/*"
            };
            if (referer) headers.Referer = referer;
            const res = yield fetch(url, {
              headers,
              redirect: "follow",
              signal: AbortSignal.timeout(timeoutMs)
            });
            const text = yield res.text();
            return { status: res.status, headers: res.headers, text, url: res.url };
          } catch (e) {
            return null;
          }
        });
      }
      function decodeHtml(s) {
        if (!s) return "";
        return String(s).replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
      }
      function normalize(s) {
        return String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/&/g, " es ").replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
      }
      function parseDuration(str) {
        if (!str) return null;
        const parts = String(str).trim().split(":").map((p) => parseInt(p, 10));
        if (parts.some((p) => Number.isNaN(p)) || parts.length < 2 || parts.length > 3) return null;
        return parts.reduce((acc, p) => acc * 60 + p, 0);
      }
      var NOISE = /* @__PURE__ */ new Set([
        "szinkronos",
        "szinkronizalt",
        "szinkron",
        "magyar",
        "feliratos",
        "felirat",
        "felirattal",
        "teljes",
        "film",
        "online",
        "ingyen",
        "hd",
        "fhd",
        "uhd",
        "4k",
        "720p",
        "1080p",
        "480p",
        "360p",
        "240p",
        "720",
        "1080",
        "480",
        "360",
        "webrip",
        "web",
        "dl",
        "bluray",
        "blu",
        "ray",
        "dvdrip",
        "dvd",
        "hdtv",
        "tvrip",
        "cam",
        "cimu",
        "mese",
        "rajzfilm",
        "animacio",
        "animacios",
        "sorozat",
        "evad",
        "resz",
        "episode",
        "a",
        "az",
        "the",
        "akcio",
        "drama",
        "horror",
        "thriller",
        "romantikus",
        "kaland",
        "fantasy",
        "sci",
        "fi",
        "vigjatek",
        "csaladi",
        "krimi",
        "misztikus",
        "zenes"
      ]);
      var REJECT = /* @__PURE__ */ new Set([
        "elozetes",
        "trailer",
        "teaser",
        "promo",
        "klip",
        "clip",
        "videoklip",
        "megamix",
        "remix",
        "parodia",
        "kritika",
        "elemzes",
        "osszefoglalo",
        "interju",
        "bakik",
        "jelenet",
        "jelenetek",
        "bemutato",
        "kedvcsinalo",
        "soundtrack",
        "dal",
        "reakcio",
        "reaction",
        "review",
        "magyarazat",
        "elmelet",
        "teoria",
        "jatek",
        "gameplay",
        "lets",
        "play"
      ]);
      function extractEpisode(norm) {
        let m = norm.match(/\bs(\d{1,2})\s*e(\d{1,3})\b/);
        if (!m) m = norm.match(/\b(\d{1,2})x(\d{1,3})\b/);
        if (!m) m = norm.match(/\b(\d{1,2})\s*evad\s*(\d{1,3})\s*resz\b/);
        if (!m) m = norm.match(/\b(\d{1,2})\s*evad\s*(\d{1,3})\b/);
        if (m) {
          return {
            season: parseInt(m[1], 10),
            episode: parseInt(m[2], 10),
            rest: norm.replace(m[0], " ")
          };
        }
        m = norm.match(/\b(\d{1,3})\s*resz\b/);
        if (m) {
          return { season: null, episode: parseInt(m[1], 10), rest: norm.replace(m[0], " ") };
        }
        return null;
      }
      function titleTokens(title) {
        return normalize(title).split(" ").filter((t) => t && !NOISE.has(t));
      }
      function matchScore(meta, candidate) {
        if (!meta || !candidate || !candidate.title) return null;
        const isSeries = meta.type === "series";
        const year = meta.year ? String(meta.year).slice(0, 4) : null;
        const wanted = [];
        for (const t of [meta.hungarianTitle, meta.englishTitle]) {
          const toks = titleTokens(t);
          if (toks.length && !wanted.some((w) => w.join(" ") === toks.join(" "))) wanted.push(toks);
        }
        if (!wanted.length) return null;
        let best = null;
        for (const rawTitle of [candidate.title, candidate.altTitle]) {
          if (!rawTitle) continue;
          const score = scoreOneTitle(meta, rawTitle, wanted, isSeries, year, candidate.durationSec);
          if (score !== null && (best === null || score > best)) best = score;
        }
        return best;
      }
      function scoreOneTitle(meta, rawTitle, wanted, isSeries, year, durationSec) {
        let norm = normalize(rawTitle);
        if (!norm) return null;
        const rawTokens = norm.split(" ");
        if (rawTokens.some((t) => REJECT.has(t))) return null;
        if (isSeries) {
          const ep = extractEpisode(norm);
          if (!ep) return null;
          const seasonOk = ep.season === null ? Number(meta.season) === 1 : ep.season === Number(meta.season);
          if (!seasonOk || ep.episode !== Number(meta.episode)) return null;
          norm = ep.rest;
        }
        const years = norm.match(/\b(19|20)\d\d\b/g) || [];
        if (!isSeries && year && years.some((y) => y !== year)) return null;
        norm = norm.replace(/\b(19|20)\d\d\b/g, " ");
        const candTokens = norm.split(" ").filter((t) => t && !NOISE.has(t));
        if (!candTokens.length) return null;
        const candStr = candTokens.join(" ");
        if (!wanted.some((w) => w.join(" ") === candStr)) return null;
        const runtimeSec = meta.runtime ? Number(meta.runtime) * 60 : null;
        if (durationSec) {
          if (runtimeSec) {
            const ratio = durationSec / runtimeSec;
            const [lo, hi] = isSeries ? [0.45, 2] : [0.55, 1.6];
            if (ratio < lo || ratio > hi) return null;
          } else if (durationSec < (isSeries ? 8 * 60 : 25 * 60)) {
            return null;
          }
        }
        let score = 100;
        if (year && years.includes(year)) score += 20;
        if (durationSec && runtimeSec) {
          score += Math.max(0, 20 - Math.abs(durationSec - runtimeSec) / 60);
        } else if (durationSec) {
          score += 5;
        }
        return score;
      }
      function queriesFor(meta) {
        const hu = (meta.hungarianTitle || "").trim();
        const en = (meta.englishTitle || "").trim();
        const year = meta.year ? String(meta.year).slice(0, 4) : "";
        const out = [];
        const add = (q) => {
          q = q.replace(/\s+/g, " ").trim();
          if (q && !out.includes(q)) out.push(q);
        };
        if (meta.type === "series") {
          const s = Number(meta.season) || 1;
          const e = Number(meta.episode) || 1;
          const ee = String(e).padStart(2, "0");
          const ss = String(s).padStart(2, "0");
          if (hu) add(`${hu} ${s}x${ee}`);
          if (hu) add(`${hu} ${s}. \xE9vad ${e}. r\xE9sz`);
          if (en && en !== hu) add(`${en} S${ss}E${ee}`);
          if (!out.length && en) add(`${en} ${s}x${ee}`);
        } else {
          if (hu && year) add(`${hu} ${year}`);
          if (en && en !== hu && year) add(`${en} ${year}`);
          if (hu) add(hu);
          if (!out.length && en) add(en);
        }
        return out.slice(0, 3);
      }
      function displayTitle(meta, rawTitle) {
        let title = decodeHtml(rawTitle).replace(/\.\.\.$/, "").trim();
        const year = meta && meta.year ? String(meta.year).slice(0, 4) : null;
        if (year && meta.type !== "series" && !new RegExp(`\\b${year}\\b`).test(title)) {
          title = `${title} (${year})`;
        }
        return title;
      }
      module.exports = {
        UA,
        fetchText,
        decodeHtml,
        normalize,
        parseDuration,
        matchScore,
        queriesFor,
        displayTitle
      };
    }
  });

  // src/lib/viv-videa-player.js
  var require_viv_videa_player = __commonJS({
    "src/lib/viv-videa-player.js"(exports, module) {
      "use strict";
      var {
        fetchText,
        decodeHtml,
        parseDuration,
        matchScore,
        queriesFor,
        displayTitle
      } = require_viv_common();
      var NONCE_ALPHABET = "xHb0ZvME5q8CBcoQi6AngerDu3FGO9fkUlwPmLVY_RTzj2hJIS4NasXWKy1td7p";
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
      function randomSeed() {
        const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
        let out = "";
        for (let i = 0; i < 8; i++) out += chars[Math.floor(Math.random() * chars.length)];
        return out;
      }
      function deriveNonce(xt) {
        const first = xt.slice(0, 32);
        const second = xt.slice(32, 64);
        let out = "";
        for (let i = 0; i < first.length; i++) {
          const idx = i - (NONCE_ALPHABET.indexOf(first[i]) - 31);
          out += idx >= 0 && idx < second.length ? second[idx] : "";
        }
        return out;
      }
      function parseSearchPage(html, host) {
        const items = [];
        const seen = /* @__PURE__ */ new Set();
        const itemRe = /data-item-id="([A-Za-z0-9_-]+)"([\s\S]{0,4000}?)<h2 class="title"><a href="([^"]+)"(?:\s+title="([^"]*)")?[^>]*>([^<]*)<\/a>/g;
        let m;
        while ((m = itemRe.exec(html)) !== null) {
          const [, id, middle, href, titleAttr, titleText] = m;
          if (seen.has(id)) continue;
          seen.add(id);
          const lengthMatch = middle.match(/<div class="length">([\d:]+)<\/div>/);
          items.push({
            id,
            url: decodeHtml(href),
            title: decodeHtml(titleAttr || titleText),
            durationSec: lengthMatch ? parseDuration(lengthMatch[1]) : null,
            hd: /<div class="hd">/.test(middle)
          });
        }
        if (items.length) return items;
        const linkRe = new RegExp(
          `href="(https://${host.replace(/\./g, "\\.")}/videok/[^"]*-([A-Za-z0-9_-]{10,}))"(?:\\s+title="([^"]*)")?`,
          "g"
        );
        while ((m = linkRe.exec(html)) !== null) {
          const [, url, id, title] = m;
          if (seen.has(id) || !title) continue;
          seen.add(id);
          items.push({ id, url: decodeHtml(url), title: decodeHtml(title), durationSec: null, hd: false });
        }
        return items;
      }
      function extractStreams(host, videoId) {
        return __async(this, null, function* () {
          const playerUrl = `https://${host}/player?v=${encodeURIComponent(videoId)}`;
          const page = yield fetchText(playerUrl, { timeoutMs: 4e3 });
          if (!page || page.status !== 200) return [];
          const xtMatch = page.text.match(/var _xt\s*=\s*"([^"]+)"/);
          if (!xtMatch || xtMatch[1].length < 64) return [];
          const derived = deriveNonce(xtMatch[1]);
          const seed = randomSeed();
          const xmlUrl = `https://${host}/player/xml?v=${encodeURIComponent(videoId)}&_s=${seed}&_t=${encodeURIComponent(derived.slice(0, 16))}&start=0`;
          const resp = yield fetchText(xmlUrl, { timeoutMs: 4e3, referer: playerUrl });
          if (!resp || resp.status !== 200 || !resp.text) return [];
          let xml = resp.text.trim();
          if (!xml.startsWith("<?xml")) {
            const xs = resp.headers.get("x-videa-xs") || "";
            const key = Buffer.from(derived.slice(16, 32) + seed + xs, "utf8");
            try {
              xml = rc4(Buffer.from(xml, "base64"), key).toString("utf8");
            } catch (e) {
              return [];
            }
          }
          if (!xml.includes("<video_source")) return [];
          const hashes = {};
          const hashRe = /<hash_value_([^>]+)>([^<]+)<\/hash_value_[^>]+>/g;
          let hm;
          while ((hm = hashRe.exec(xml)) !== null) hashes[hm[1]] = hm[2].trim();
          const sources = [];
          const srcRe = /<video_source\s+([^>]*)>([^<]+)<\/video_source>/g;
          let sm;
          while ((sm = srcRe.exec(xml)) !== null) {
            const attrs = {};
            for (const am of sm[1].matchAll(/(\w+)="([^"]*)"/g)) attrs[am[1]] = am[2];
            let url = decodeHtml(sm[2].trim());
            if (url.startsWith("//")) url = `https:${url}`;
            if (!/^https?:\/\//.test(url)) continue;
            if (attrs.exp && hashes[attrs.name]) {
              url += `${url.includes("?") ? "&" : "?"}md5=${hashes[attrs.name]}&expires=${attrs.exp}`;
            }
            sources.push({
              url,
              quality: attrs.name || (attrs.height ? `${attrs.height}p` : ""),
              height: parseInt(attrs.height, 10) || 0,
              mimetype: attrs.mimetype || ""
            });
          }
          const playable = sources.filter(
            (s) => s.mimetype.includes("mp4") || s.mimetype.includes("mpegurl") || /\.m3u8(\?|$)/.test(s.url)
          );
          const chosen = playable.length ? playable : sources;
          chosen.sort((a, b) => b.height - a.height);
          return chosen.slice(0, 2).map(({ url, quality, height }) => ({ url, quality, height }));
        });
      }
      function scrapeVideaFamily(host, label, meta) {
        return __async(this, null, function* () {
          try {
            if (!meta || !meta.hungarianTitle && !meta.englishTitle) return [];
            const queries = queriesFor(meta);
            const pages = yield Promise.all(queries.map((q) => fetchText(
              `https://${host}/kereses/${encodeURIComponent(q)}`,
              { timeoutMs: 4e3 }
            )));
            const byId = /* @__PURE__ */ new Map();
            for (const page of pages) {
              if (!page || page.status !== 200) continue;
              for (const item of parseSearchPage(page.text, host)) {
                if (!byId.has(item.id)) byId.set(item.id, item);
              }
            }
            const candidates = [];
            for (const item of byId.values()) {
              const score = matchScore(meta, item);
              if (score !== null) candidates.push(__spreadProps(__spreadValues({}, item), { score: score + (item.hd ? 3 : 0) }));
            }
            candidates.sort((a, b) => b.score - a.score);
            const results = [];
            const seenUrls = /* @__PURE__ */ new Set();
            const top = candidates.slice(0, 5);
            const streamLists = yield Promise.all(
              top.map((c) => extractStreams(host, c.id).catch(() => []))
            );
            top.forEach((candidate, i) => {
              for (const stream of streamLists[i]) {
                if (seenUrls.has(stream.url)) continue;
                seenUrls.add(stream.url);
                results.push({
                  url: stream.url,
                  name: stream.quality ? `${label} ${stream.quality}` : label,
                  title: displayTitle(meta, candidate.title),
                  durationSec: candidate.durationSec || null
                });
              }
            });
            return results;
          } catch (e) {
            return [];
          }
        });
      }
      module.exports = { scrapeVideaFamily, extractStreams };
    }
  });

  // src/scrapers/videa.js
  var require_videa = __commonJS({
    "src/scrapers/videa.js"(exports, module) {
      "use strict";
      var { scrapeVideaFamily, extractStreams } = require_viv_videa_player();
      function scrapeVidea(meta) {
        return __async(this, null, function* () {
          return scrapeVideaFamily("videa.hu", "Videa", meta);
        });
      }
      function extractVideaStreams(idOrUrl) {
        return __async(this, null, function* () {
          try {
            const raw = String(idOrUrl || "");
            const fromUrl = raw.match(/videa\.hu\/(?:videok\/(?:[^/]+\/)*[^/?#]*-|player\?v=|player\/v\/)([A-Za-z0-9_-]+)/);
            const id = fromUrl ? fromUrl[1] : raw.trim();
            if (!/^[A-Za-z0-9_-]+$/.test(id)) return [];
            return yield extractStreams("videa.hu", id);
          } catch (e) {
            return [];
          }
        });
      }
      module.exports = { scrapeVidea, extractVideaStreams };
    }
  });

  // src/scrapers/indavideo.js
  var require_indavideo = __commonJS({
    "src/scrapers/indavideo.js"(exports, module) {
      "use strict";
      var {
        fetchText,
        decodeHtml,
        parseDuration,
        matchScore,
        queriesFor,
        displayTitle
      } = require_viv_common();
      var BASE = "https://indavideo.hu";
      function parseSearchPage(html) {
        const items = [];
        const seen = /* @__PURE__ */ new Set();
        const re = /<div class="duration">([\d:]+)<\/div>\s*<\/div>\s*<a class="title" href="https:\/\/indavideo\.hu\/video\/([^"]+)">\s*([^<]+)/g;
        let m;
        while ((m = re.exec(html)) !== null) {
          const [, duration, slug, rawTitle] = m;
          if (seen.has(slug)) continue;
          seen.add(slug);
          items.push({
            slug,
            title: decodeHtml(rawTitle),
            // A keresőben csonkolt cím mellé a slugból képzett teljes alak is
            // részt vesz az egyeztetésben.
            altTitle: slug.replace(/_/g, " "),
            durationSec: parseDuration(duration)
          });
        }
        return items;
      }
      function extractStreams(slug) {
        return __async(this, null, function* () {
          const page = yield fetchText(`${BASE}/video/${encodeURIComponent(slug)}`, {
            timeoutMs: 3500
          });
          if (!page || page.status !== 200) return null;
          const hashMatch = page.text.match(/embed\.indavideo\.hu\/player\/video\/([0-9a-f]+)/i);
          if (!hashMatch) return null;
          const jsonUrl = `https://amfphp.indavideo.hu/SYm0json.php/player.playerHandler.getVideoData/${hashMatch[1]}`;
          const resp = yield fetchText(jsonUrl, {
            timeoutMs: 3500,
            referer: `https://embed.indavideo.hu/player/video/${hashMatch[1]}`
          });
          if (!resp || resp.status !== 200) return null;
          let data;
          try {
            data = JSON.parse(resp.text).data;
          } catch (e) {
            return null;
          }
          if (!data) return null;
          const files = Array.isArray(data.video_files) && data.video_files.length ? data.video_files : data.video_file ? [data.video_file] : [];
          const streams = [];
          for (const file of files) {
            let url = String(file || "");
            if (url.startsWith("//")) url = `https:${url}`;
            if (!/^https?:\/\//.test(url) || !/\.mp4(\?|$)/.test(url)) continue;
            const qualityMatch = url.match(/\.(\d{3,4})\.mp4/);
            streams.push({
              url,
              quality: qualityMatch ? `${qualityMatch[1]}p` : "",
              height: qualityMatch ? parseInt(qualityMatch[1], 10) : 0
            });
          }
          streams.sort((a, b) => b.height - a.height);
          return {
            title: data.title ? decodeHtml(data.title) : null,
            durationSec: data.length ? parseInt(data.length, 10) || null : null,
            streams: streams.slice(0, 2)
          };
        });
      }
      function scrapeIndavideo(meta) {
        return __async(this, null, function* () {
          try {
            if (!meta || !meta.hungarianTitle && !meta.englishTitle) return [];
            const queries = queriesFor(meta);
            const pages = yield Promise.all(queries.map((q) => fetchText(
              `${BASE}/search?action=search&search=${encodeURIComponent(q)}`,
              { timeoutMs: 4e3 }
            )));
            const bySlug = /* @__PURE__ */ new Map();
            for (const page of pages) {
              if (!page || page.status !== 200) continue;
              for (const item of parseSearchPage(page.text)) {
                if (!bySlug.has(item.slug)) bySlug.set(item.slug, item);
              }
            }
            const candidates = [];
            for (const item of bySlug.values()) {
              const score = matchScore(meta, item);
              if (score !== null) candidates.push(__spreadProps(__spreadValues({}, item), { score }));
            }
            candidates.sort((a, b) => b.score - a.score);
            const top = candidates.slice(0, 5);
            const details = yield Promise.all(
              top.map((c) => extractStreams(c.slug).catch(() => null))
            );
            const results = [];
            const seenUrls = /* @__PURE__ */ new Set();
            top.forEach((candidate, i) => {
              const detail = details[i];
              if (!detail) return;
              const recheck = matchScore(meta, {
                title: detail.title || candidate.title,
                altTitle: candidate.altTitle,
                durationSec: detail.durationSec || candidate.durationSec
              });
              if (recheck === null) return;
              for (const stream of detail.streams) {
                if (seenUrls.has(stream.url)) continue;
                seenUrls.add(stream.url);
                results.push({
                  url: stream.url,
                  name: stream.quality ? `Indavideo ${stream.quality}` : "Indavideo",
                  title: displayTitle(meta, detail.title || candidate.title),
                  durationSec: detail.durationSec || candidate.durationSec || null
                });
              }
            });
            return results;
          } catch (e) {
            return [];
          }
        });
      }
      module.exports = { scrapeIndavideo };
    }
  });

  // src/scrapers/filmvilag.js
  var require_filmvilag = __commonJS({
    "src/scrapers/filmvilag.js"(exports, module) {
      "use strict";
      var UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";
      var TIMEOUT = 9e3;
      function httpGet(_0) {
        return __async(this, arguments, function* (url, opts = {}) {
          const ctrl = new AbortController();
          const timer = setTimeout(() => ctrl.abort(), opts.timeout || TIMEOUT);
          try {
            const res = yield fetch(url, {
              method: opts.method || "GET",
              body: opts.body,
              redirect: "follow",
              signal: ctrl.signal,
              headers: Object.assign({ "user-agent": UA, "accept-language": "hu,en;q=0.8" }, opts.headers || {})
            });
            const text = yield res.text();
            return { status: res.status, url: res.url, text, headers: res.headers };
          } catch (_) {
            return null;
          } finally {
            clearTimeout(timer);
          }
        });
      }
      function decodeEntities(s) {
        return String(s || "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)));
      }
      function stripTags(s) {
        return decodeEntities(String(s || "").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
      }
      function norm(s) {
        return decodeEntities(String(s || "")).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/&/g, " es ").replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");
      }
      var NOISE = /* @__PURE__ */ new Set(["fhd", "hd", "uhd", "4k", "2k", "1080p", "720p", "480p", "bluray", "webrip", "web", "dl", "x264", "x265", "h264", "mkv", "mp4", "online", "teljes", "film", "filmek", "magyarul", "szinkronos", "feliratos", "evad", "epizod", "resz", "sorozat", "mese", "mesek", "repack", "hun", "eng", "voice", "aac", "ac3"]);
      function cleanTitle(s) {
        const toks = norm(s).split(" ").filter((t) => t && !NOISE.has(t) && !/^(19|20)\d\d$/.test(t));
        return toks.join(" ");
      }
      function titleMatches(candidate, meta) {
        const cand = cleanTitle(candidate);
        if (!cand) return false;
        for (const raw of [meta.hungarianTitle, meta.englishTitle]) {
          if (!raw) continue;
          const want = cleanTitle(raw);
          if (!want) continue;
          if (cand === want) return true;
          const ct = cand.split(" "), wt = want.split(" ");
          if (ct.length >= 2 && ct.every((t) => wt.includes(t)) && wt.length - ct.length <= 1) return true;
          if (wt.length >= 2 && wt.every((t) => ct.includes(t)) && ct.length - wt.length <= 0) return true;
        }
        return false;
      }
      function yearsIn(s) {
        const out = [];
        for (const m of String(s || "").matchAll(/\b(19\d\d|20[0-3]\d)\b/g)) out.push(m[1]);
        return out;
      }
      function yearOk(texts, meta) {
        if (!meta.year) return true;
        const ys = texts.flatMap(yearsIn);
        if (!ys.length) return true;
        return ys.includes(String(meta.year));
      }
      function displayTitle(meta, foundTitle) {
        const base = foundTitle && stripTags(foundTitle) || meta.hungarianTitle || meta.englishTitle || "";
        const clean = base.replace(/\s*\(?(?:FHD|HD|UHD|4K)\)?\s*$/gi, "").replace(/\s*\((?:FHD|HD|UHD|4K)\)\s*/gi, " ").trim();
        if (meta.type === "series" && meta.season != null && meta.episode != null)
          return `${clean}${meta.year ? ` (${meta.year})` : ""} S${String(meta.season).padStart(2, "0")}E${String(meta.episode).padStart(2, "0")}`;
        return meta.year && !clean.includes(String(meta.year)) ? `${clean} (${meta.year})` : clean;
      }
      function iframeSrcs(html, base) {
        const out = [];
        for (const m of String(html || "").matchAll(/<(?:iframe|embed)[^>]+src=["']([^"']+)["']/gi)) {
          try {
            out.push(new URL(decodeEntities(m[1]), base).href);
          } catch (_) {
          }
        }
        return [...new Set(out)];
      }
      function directMedia(html) {
        const out = [];
        const text = decodeEntities(String(html || "").replace(/\\\//g, "/"));
        for (const m of text.matchAll(/https?:\/\/[^\s"'<>]+\.(?:mp4|m3u8)(?:\?[^\s"'<>]*)?/gi)) out.push(m[0]);
        return [...new Set(out)];
      }
      function resolveVidea(code, referer) {
        return __async(this, null, function* () {
          let fallbackTitle = "";
          for (const host of ["videakid.hu", "videa.hu"]) {
            try {
              const page = yield httpGet(`https://${host}/player?v=${encodeURIComponent(code)}`, { headers: { referer: referer || "https://videa.hu/" } });
              if (!page || page.status !== 200) continue;
              const title = stripTags((page.text.match(/<title>([^<]*)<\/title>/i) || [])[1] || "");
              const xt = (page.text.match(/var _xt = "([^"]+)"/) || [])[1];
              if (!xt || xt.length < 64) {
                if (title) fallbackTitle = title;
                continue;
              }
              const KEY = "xHb0ZvME5q8CBcoQi6AngerDu3FGO9fkUlwPmLVY_RTzj2hJIS4NasXWKy1td7p";
              const d = xt.slice(0, 32), u = xt.slice(32, 64);
              let m = "";
              for (let i = 0; i < d.length; i++) m += u.charAt(i - (KEY.indexOf(d.charAt(i)) - 31));
              const rnd = Math.random().toString(36).slice(2, 10).padEnd(8, "x");
              const xmlRes = yield httpGet(
                `https://${host}/player/xml?v=${encodeURIComponent(code)}&_s=${rnd}&_t=${encodeURIComponent(m.slice(0, 16))}&start=0`,
                { headers: { referer: `https://${host}/player?v=${code}` } }
              );
              if (!xmlRes || xmlRes.status !== 200) {
                if (title) fallbackTitle = title;
                continue;
              }
              let xml = xmlRes.text;
              if (!xml.trim().startsWith("<")) {
                const xs = xmlRes.headers.get("x-videa-xs") || "";
                xml = rc4(Buffer.from(xml.trim(), "base64"), Buffer.from(m.slice(16, 32) + rnd + xs, "utf8")).toString("utf8");
              }
              if (/<error[\s>]/.test(xml)) {
                if (title) fallbackTitle = title;
                continue;
              }
              const hashes = {};
              for (const hm of xml.matchAll(/<hash_value_([^>]+)>([^<]+)<\/hash_value_/g)) hashes[hm[1]] = hm[2];
              const urls = [];
              for (const sm of xml.matchAll(/<video_source[^>]*name="([^"]*)"[^>]*(?:exp="(\d+)")?[^>]*>([^<]+)<\/video_source>/g)) {
                let src = decodeEntities(sm[3]).trim();
                if (src.startsWith("//")) src = "https:" + src;
                const exp = sm[2] || (xml.match(/<video_sources[^>]*exp="(\d+)"/) || [])[1];
                if (hashes[sm[1]] && exp) src += `?md5=${hashes[sm[1]]}&expires=${exp}`;
                urls.push({ src, h: parseInt((sm[1].match(/(\d{3,4})/) || [])[1], 10) || 0 });
              }
              urls.sort((a, b) => b.h - a.h);
              const sortedUrls = urls.map((x) => x.src);
              const xmlTitle = stripTags((xml.match(/<title>([^<]*)<\/title>/) || [])[1] || "") || title;
              if (sortedUrls.length) return { title: xmlTitle, urls: sortedUrls };
              if (title) fallbackTitle = title;
            } catch (_) {
            }
          }
          return { title: fallbackTitle, urls: [] };
        });
      }
      function rc4(buf, key) {
        const S = Array.from({ length: 256 }, (_, i) => i);
        let j = 0;
        for (let i = 0; i < 256; i++) {
          j = j + S[i] + key[i % key.length] & 255;
          [S[i], S[j]] = [S[j], S[i]];
        }
        let a = 0, b = 0;
        const out = Buffer.alloc(buf.length);
        for (let n = 0; n < buf.length; n++) {
          a = a + 1 & 255;
          b = b + S[a] & 255;
          [S[a], S[b]] = [S[b], S[a]];
          out[n] = buf[n] ^ S[S[a] + S[b] & 255];
        }
        return out;
      }
      function resolveOkRu(id, referer) {
        return __async(this, null, function* () {
          const page = yield httpGet(`https://ok.ru/videoembed/${id}`, { headers: { referer: referer || "https://ok.ru/" } });
          if (!page || page.status !== 200) return { title: "", urls: [] };
          const attr = (page.text.match(/data-options="([^"]+)"/) || [])[1];
          if (!attr) return { title: "", urls: [] };
          try {
            const data = JSON.parse(decodeEntities(attr));
            const meta = data.flashvars && data.flashvars.metadata;
            const title = meta && meta.movie && meta.movie.title || "";
            const videos = meta && meta.videos || [];
            const rank = { full: 5, hd: 4, sd: 3, low: 2, lowest: 1, mobile: 0 };
            videos.sort((x, y) => (rank[y.name] || 0) - (rank[x.name] || 0));
            const urls = videos.map((v) => v.url).filter(Boolean);
            if (meta && meta.hlsManifestUrl) urls.unshift(meta.hlsManifestUrl);
            return { title, urls: [...new Set(urls)].slice(0, 2) };
          } catch (_) {
            return { title: "", urls: [] };
          }
        });
      }
      function resolveIndavideo(id) {
        return __async(this, null, function* () {
          const res = yield httpGet(`https://amfphp.indavideo.hu/SYm0json.php/player.playerHandler.getVideoData/${id}`);
          if (!res || res.status !== 200) return { title: "", urls: [] };
          try {
            const video = (JSON.parse(res.text) || {}).data || {};
            let files = [].concat(video.video_files || [], video.video_file ? [video.video_file] : []);
            files = [...new Set(files.filter(Boolean))];
            const urls = files.map((f) => {
              const h = (f.match(/\.(\d{3,4})\.mp4/) || [])[1];
              const token = video.filesh && h ? video.filesh[h] : null;
              return token ? `${f}${f.includes("?") ? "&" : "?"}token=${token}` : f;
            });
            return { title: video.title || "", urls };
          } catch (_) {
            return { title: "", urls: [] };
          }
        });
      }
      function resolveVoe(url, referer) {
        return __async(this, null, function* () {
          let page = yield httpGet(url, { headers: { referer: referer || "https://voe.sx/" }, timeout: 12e3 });
          if (!page) return { title: "", urls: [] };
          const mirror = (page.text.match(/window\.location\.href\s*=\s*'([^']+\/e\/[^']+)'/) || [])[1];
          if (mirror && !page.text.includes("application/json")) {
            page = null;
            for (let attempt = 0; attempt < 2 && !page; attempt++) {
              page = yield httpGet(mirror, { headers: { referer: url }, timeout: 12e3 });
              if (page && !page.text.includes("application/json")) page = null;
            }
            if (!page) return { title: "", urls: [] };
          }
          const blobMatch = page.text.match(new RegExp('<script type="application\\/json">\\s*(\\[.*?\\])\\s*<\\/script>', "s"));
          if (!blobMatch) return { title: "", urls: directMedia(page.text) };
          try {
            let s = JSON.parse(blobMatch[1])[0];
            s = s.replace(/[a-zA-Z]/g, (c) => {
              const b = c <= "Z" ? 65 : 97;
              return String.fromCharCode((c.charCodeAt(0) - b + 13) % 26 + b);
            });
            for (const sep of ["@$", "^^", "~@", "%?", "*~", "!!", "#&"]) s = s.split(sep).join("_");
            s = s.replace(/_/g, "");
            const once = Buffer.from(s, "base64").toString("latin1");
            const shifted = [...once].map((c) => String.fromCharCode(c.charCodeAt(0) - 3)).join("");
            const cfg = JSON.parse(Buffer.from([...shifted].reverse().join(""), "base64").toString("utf8"));
            const urls = [];
            if (cfg.source) urls.push(cfg.source);
            for (const f of cfg.fallback || []) if (f.file) urls.push(f.file);
            return { title: cfg.title || "", urls };
          } catch (_) {
            return { title: "", urls: [] };
          }
        });
      }
      function resolveEmbed(url, referer) {
        return __async(this, null, function* () {
          try {
            const u = new URL(url);
            const host = u.hostname.replace(/^www\./, "");
            if (host === "videa.hu" || host === "videakid.hu") {
              const code = u.searchParams.get("v") || (u.pathname.match(/\/player\/v\/([^/?]+)/) || [])[1];
              if (code) return resolveVidea(code, referer);
            }
            if (host === "ok.ru" || host === "odnoklassniki.ru") {
              const id = (u.pathname.match(/\/(?:videoembed|video)\/(\d+)/) || [])[1];
              if (id) return resolveOkRu(id, referer);
            }
            if (host.endsWith("indavideo.hu")) {
              const id = (u.pathname.match(/\/player\/video\/([\da-f]+)/i) || [])[1] || u.searchParams.get("vID") || u.searchParams.get("vid");
              if (id) return resolveIndavideo(id);
            }
            if (host === "voe.sx" || /\/e\/[a-z0-9]{8,}$/i.test(u.pathname)) {
              return resolveVoe(url, referer);
            }
            const page = yield httpGet(url, { headers: { referer: referer || url } });
            if (!page) return { title: "", urls: [] };
            const title = stripTags((page.text.match(/<title>([^<]*)<\/title>/i) || [])[1] || "");
            const nested = iframeSrcs(page.text, url).filter((x) => x !== url);
            for (const n of nested.slice(0, 3)) {
              const r = yield resolveEmbed(n, url);
              if (r.urls.length) return r;
            }
            return { title, urls: directMedia(page.text) };
          } catch (_) {
            return { title: "", urls: [] };
          }
        });
      }
      function parseLengthSec(s) {
        const parts = String(s || "").split(":").map(Number);
        if (!parts.length || parts.some(Number.isNaN)) return 0;
        return parts.reduce((a, p) => a * 60 + p, 0);
      }
      var FALLBACK_EXTRA_OK = /* @__PURE__ */ new Set(["magyar", "szinkron", "felirat", "dvdrip", "bdrip", "hdtv", "tvrip", "cam", "ts", "1"]);
      function fallbackScore(item, meta) {
        const titleNorm = norm(item.title);
        if (/\b(elozetes|trailer|teaser|reszlet|podcast|soundtrack|album|official|music)\b/.test(titleNorm)) return -1;
        const cand = cleanTitle(item.title).split(" ").filter(Boolean);
        if (!cand.length) return -1;
        const wants = [meta.hungarianTitle, meta.englishTitle].filter(Boolean).map((t) => cleanTitle(t).split(" ").filter(Boolean)).filter((w) => w.length);
        const allWant = new Set(wants.flat());
        let score = -1;
        for (const want of wants) {
          if (!want.every((t) => cand.includes(t))) continue;
          const extras = cand.filter((t) => !want.includes(t));
          if (extras.some((t) => !allWant.has(t) && !FALLBACK_EXTRA_OK.has(t))) continue;
          score = Math.max(score, cand.length === want.length ? 3 : 2);
        }
        if (score < 0) return -1;
        const ys = yearsIn(item.title);
        if (meta.year && ys.length) {
          if (!ys.some((y) => Math.abs(+y - +meta.year) <= 1)) return -1;
          if (ys.includes(String(meta.year))) score += 1;
        }
        const secs = parseLengthSec(item.length);
        if (meta.runtime) {
          if (secs < meta.runtime * 60 * 0.55 || secs > meta.runtime * 60 * 1.6) return -1;
        } else if (secs < 35 * 60 || secs > 320 * 60) return -1;
        return score;
      }
      function videaSearchFallback(meta, referer) {
        return __async(this, null, function* () {
          if (!meta || meta.type === "series") return [];
          const queries = [...new Set([meta.hungarianTitle, meta.englishTitle].filter(Boolean).map((t) => meta.year ? `${t} ${meta.year}` : t))];
          const pages = yield Promise.all(queries.flatMap((q) => ["videa.hu", "videakid.hu"].map((host) => __async(null, null, function* () {
            const page = yield httpGet(`https://${host}/kereses/${encodeURIComponent(q)}`, { timeout: 6e3 });
            return page && page.status === 200 ? page.text : "";
          }))));
          const byId = /* @__PURE__ */ new Map();
          for (const html of pages) {
            const re = /data-item-id="([A-Za-z0-9_-]+)"([\s\S]{0,4000}?)<h2 class="title"><a href="[^"]+"(?:\s+title="([^"]*)")?[^>]*>([^<]*)<\/a>/g;
            let m;
            while ((m = re.exec(html)) !== null) {
              if (byId.has(m[1])) continue;
              const length = (m[2].match(/<div class="length">([\d:]+)<\/div>/) || [])[1] || "";
              byId.set(m[1], { id: m[1], title: decodeEntities(m[3] || m[4] || ""), length });
            }
          }
          const ranked = [...byId.values()].map((item) => ({ item, score: fallbackScore(item, meta) })).filter((x) => x.score >= 0).sort((a, b) => b.score - a.score).slice(0, 4);
          const resolved = yield Promise.all(ranked.map((x) => __async(null, null, function* () {
            return {
              score: x.score,
              urls: (yield resolveVidea(x.item.id, referer)).urls
            };
          })));
          for (const r of resolved) if (r.urls.length) return r.urls.slice(0, 2);
          return [];
        });
      }
      var BASE = "https://onlinefilmvilag2.eu";
      var SOURCE_NAME = "Filmvil\xE1g2";
      function slugTitle(slug) {
        return slug.replace(/\.html$/, "").replace(/-/g, " ");
      }
      var sitemapCache = { at: 0, locs: null, promise: null };
      function sitemapLocs() {
        return __async(this, null, function* () {
          if (sitemapCache.locs && Date.now() - sitemapCache.at < 6 * 36e5) return sitemapCache.locs;
          if (!sitemapCache.promise) {
            sitemapCache.promise = (() => __async(null, null, function* () {
              const sm = yield httpGet(`${BASE}/sitemap.xml`, { timeout: 12e3 });
              if (!sm || sm.status !== 200) {
                sitemapCache.promise = null;
                return null;
              }
              const locs = [...sm.text.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => decodeEntities(m[1]));
              sitemapCache = { at: Date.now(), locs, promise: null };
              return locs;
            }))().catch(() => {
              sitemapCache.promise = null;
              return null;
            });
          }
          return sitemapCache.promise;
        });
      }
      function scrapeFilmvilag(meta) {
        return __async(this, null, function* () {
          try {
            if (!meta || !meta.hungarianTitle && !meta.englishTitle) return [];
            const locs = yield sitemapLocs();
            if (!locs) return [];
            const candidates = [];
            for (const loc of locs) {
              if (!loc.endsWith(".html")) continue;
              const slug = loc.split("/").pop();
              const slugNorm = norm(slugTitle(slug));
              if (meta.type === "series") {
                const seasonMatch = slugNorm.match(/\b(\d{1,2}) evad\b/);
                if (!seasonMatch || +seasonMatch[1] !== +meta.season) continue;
                const titlePart = slugNorm.replace(/\b\d{1,2} evad\b.*$/, "").trim();
                if (titleMatches(titlePart, meta)) candidates.push(loc);
              } else {
                if (/\bevad\b/.test(slugNorm)) continue;
                if (titleMatches(slugTitle(slug), meta)) candidates.push(loc);
              }
            }
            const results = [];
            for (const loc of candidates.slice(0, 4)) {
              const page = yield httpGet(loc);
              if (!page || page.status !== 200) continue;
              let pageTitle = stripTags((page.text.match(/<title>([^<]*)<\/title>/i) || [])[1] || "");
              if (/^Filmvilág2\s*-/.test(pageTitle)) pageTitle = pageTitle.split(/\s+-\s+/).slice(2).join(" - ").trim();
              const editor = (page.text.match(/<div class="editor-area">([\s\S]*?)<\/div>\s*<!--/) || [])[1] || page.text;
              const bodyText = stripTags(editor);
              const categoryYear = (loc.match(/filmek--(\d{4})/) || [])[1];
              let embeds = iframeSrcs(editor, loc);
              if (!embeds.length) embeds = iframeSrcs(page.text, loc);
              if (meta.type === "series") {
                const ep = embeds[+meta.episode - 1];
                embeds = ep ? [ep] : [];
              }
              for (const embed of embeds.slice(0, 4)) {
                const resolved = yield resolveEmbed(embed, loc);
                if (!resolved.urls.length) continue;
                if (meta.type !== "series" && !yearOk([categoryYear || "", bodyText, resolved.title], meta)) continue;
                for (const url of resolved.urls.slice(0, 2)) {
                  results.push({ url, name: SOURCE_NAME, title: displayTitle(meta, pageTitle) });
                }
              }
            }
            if (!results.length && candidates.length && meta.type !== "series") {
              for (const url of yield videaSearchFallback(meta, candidates[0])) {
                results.push({ url, name: SOURCE_NAME, title: displayTitle(meta, meta.hungarianTitle || meta.englishTitle) });
              }
            }
            return dedupe(results);
          } catch (_) {
            return [];
          }
        });
      }
      function dedupe(list) {
        const seen = /* @__PURE__ */ new Set();
        return list.filter((x) => x.url && !seen.has(x.url) && seen.add(x.url));
      }
      module.exports = { scrapeFilmvilag };
    }
  });

  // src/scrapers/mediaklikk.js
  var require_mediaklikk = __commonJS({
    "src/scrapers/mediaklikk.js"(exports, module) {
      "use strict";
      var BASE = "https://mediaklikk.hu";
      var PLAYER = "https://player.mediaklikk.hu/playernew/player.php";
      var UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36";
      var REQ_TIMEOUT_MS = 5e3;
      function fetchText(url, referer, postBody) {
        return __async(this, null, function* () {
          const ctrl = new AbortController();
          const timer = setTimeout(() => ctrl.abort(), REQ_TIMEOUT_MS);
          try {
            const res = yield fetch(url, __spreadProps(__spreadValues({
              signal: ctrl.signal,
              redirect: "follow"
            }, postBody ? { method: "POST", body: postBody } : {}), {
              headers: __spreadValues(__spreadValues({
                "User-Agent": UA,
                Accept: "text/html,application/json,application/xhtml+xml,*/*",
                "Accept-Language": "hu-HU,hu;q=0.9,en;q=0.5"
              }, referer ? { Referer: referer } : {}), postBody ? {
                "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
                "X-Requested-With": "XMLHttpRequest"
              } : {})
            }));
            if (!res.ok) return null;
            return yield res.text();
          } catch (e) {
            return null;
          } finally {
            clearTimeout(timer);
          }
        });
      }
      function decodeEntities(s) {
        if (!s) return "";
        return String(s).replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10))).replace(/&quot;/g, '"').replace(/&apos;|&#0?39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");
      }
      function stripTags(s) {
        return decodeEntities(String(s || "").replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();
      }
      function normTitle(s) {
        return decodeEntities(String(s || "")).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");
      }
      var FILLER = /* @__PURE__ */ new Set([
        "teljes",
        "online",
        "film",
        "sorozat",
        "magyarul",
        "magyar",
        "resz",
        "epizod",
        "evad",
        "adas",
        "eloadas"
      ]);
      function parseCandidateTitle(rawTitle) {
        const title = decodeEntities(String(rawTitle || "")).trim();
        const norm = normTitle(title);
        let season = null;
        let episode = null;
        let m = norm.match(/\bs(\d{1,2})e(\d{1,3})\b/) || norm.match(/\b(\d{1,2})x(\d{1,3})\b/);
        if (m) {
          season = parseInt(m[1], 10);
          episode = parseInt(m[2], 10);
        }
        if (season === null) {
          m = norm.match(/\b(\d{1,2})\s*evad\b/);
          if (m) season = parseInt(m[1], 10);
        }
        if (episode === null) {
          m = norm.match(/\b(\d{1,3})\s*(?:resz|epizod)\b/);
          if (m) episode = parseInt(m[1], 10);
        }
        let romanEpisode = null;
        if (episode === null) {
          const rm = norm.match(/\b(x|ix|viii|vii|vi|iv|v|iii|ii|i)\s+(?:resz|epizod)\b/);
          if (rm) {
            romanEpisode = rm[1];
            episode = {
              i: 1,
              ii: 2,
              iii: 3,
              iv: 4,
              v: 5,
              vi: 6,
              vii: 7,
              viii: 8,
              ix: 9,
              x: 10
            }[rm[1]];
          }
        }
        const yearMatch = title.match(/\((\d{4})\)/);
        const year = yearMatch ? parseInt(yearMatch[1], 10) : null;
        const cleanCore = (s) => {
          let out = s.replace(/\bs\d{1,2}e\d{1,3}\b/g, " ").replace(/\b\d{1,2}x\d{1,3}\b/g, " ").replace(/\b\d{1,2}\s*evad\b/g, " ").replace(/\b\d{1,3}\s*(?:resz|epizod)\b/g, " ");
          if (romanEpisode) {
            out = out.replace(
              new RegExp(`\\b${romanEpisode}\\s+(?:resz|epizod)\\b`),
              " "
            );
          }
          return out.split(" ").filter((w) => w && !FILLER.has(w)).join(" ").trim();
        };
        const cores = [cleanCore(norm)];
        const dashPart = title.split(/\s+[–—-]\s+/)[0];
        if (dashPart && dashPart !== title) {
          const c = cleanCore(normTitle(dashPart));
          if (c && !cores.includes(c)) cores.push(c);
        }
        return { title, cores, season, episode, year };
      }
      function wantedTitles(meta) {
        const out = [];
        for (const t of [meta.hungarianTitle, meta.englishTitle]) {
          const n = normTitle(t).split(" ").filter((w) => w && !FILLER.has(w)).join(" ");
          if (n && !out.includes(n)) out.push(n);
        }
        return out;
      }
      function absUrl(url, base) {
        if (!url) return null;
        let u = decodeEntities(String(url)).trim().replace(/\\\//g, "/");
        if (u.startsWith("//")) u = "https:" + u;
        try {
          return new URL(u, base).href;
        } catch (e) {
          return null;
        }
      }
      function extractJsonAfter(text, marker) {
        const idx = text.indexOf(marker);
        if (idx === -1) return null;
        const start = text.indexOf("{", idx + marker.length);
        if (start === -1) return null;
        let depth = 0;
        let inString = false;
        let escaped = false;
        for (let i = start; i < text.length; i++) {
          const ch = text[i];
          if (inString) {
            if (escaped) escaped = false;
            else if (ch === "\\") escaped = true;
            else if (ch === '"') inString = false;
            continue;
          }
          if (ch === '"') inString = true;
          else if (ch === "{") depth++;
          else if (ch === "}") {
            depth--;
            if (depth === 0) {
              try {
                return JSON.parse(text.slice(start, i + 1));
              } catch (e) {
                return null;
              }
            }
          }
        }
        return null;
      }
      var SEARCH_ENDPOINT = `${BASE}/wp-content/plugins/hms-mediaklikk/interfaces//get_results.php`;
      function searchAjax(query) {
        return __async(this, null, function* () {
          const body = new URLSearchParams({
            action: "search",
            s_type: "video",
            keyword: query,
            fromDate: "2000.01.01",
            toDate: "2099.12.31",
            pageSize: "20",
            pageNumber: "1",
            getAudioPrograms: "false"
          });
          const text = yield fetchText(
            SEARCH_ENDPOINT,
            `${BASE}/talalati-lista/?search_mk=${encodeURIComponent(query)}`,
            body
          );
          if (!text) return [];
          try {
            const data = JSON.parse(text)[0].data;
            const items = Array.isArray(data.items) ? data.items : [];
            return items.filter((x) => x && x.post_type === "video" && (x.URL || x.permalink)).map((x) => ({
              title: stripTags(x.post_title || ""),
              url: absUrl(x.URL || x.permalink, BASE),
              token: x.token || null,
              contentId: x.ID || null
            })).filter((x) => x.title && x.url);
          } catch (e) {
            return [];
          }
        });
      }
      function searchProgramPage(query, wanted) {
        return __async(this, null, function* () {
          const text = yield fetchText(
            `${BASE}/iface/mediaklikk/allPrograms/allMusor.json`,
            BASE + "/"
          );
          if (!text) return [];
          let programs;
          try {
            programs = JSON.parse(text);
          } catch (e) {
            return [];
          }
          if (!Array.isArray(programs)) return [];
          const program = programs.find(
            (x) => x && x.url && wanted.includes(normTitle(x.value || x.label || ""))
          );
          if (!program) return [];
          const programUrl = absUrl(program.url, BASE);
          const html = yield fetchText(programUrl, BASE + "/musoraink");
          if (!html) return [];
          const out = [];
          const seen = /* @__PURE__ */ new Set();
          const re = /<a\b[^>]*href="([^"]*\/video\/[^"]*)"[^>]*>([\s\S]*?)<\/a>/gi;
          let m;
          while ((m = re.exec(html)) !== null) {
            const link = absUrl(m[1], BASE);
            if (!link || seen.has(link)) continue;
            const h1 = (m[2].match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [])[1];
            const title = stripTags(h1 || m[2]).replace(/,\s*videó\s*$/i, "").trim();
            if (!title || title.length < 2) continue;
            seen.add(link);
            out.push({ title, url: link, token: null, contentId: null });
          }
          return out;
        });
      }
      function streamFromToken(token, setup, referer) {
        return __async(this, null, function* () {
          if (!token) return null;
          let decoded = String(token);
          try {
            decoded = decodeURIComponent(decoded);
          } catch (e) {
          }
          const params = new URLSearchParams();
          params.set("video", decoded);
          params.set("noflash", "yes");
          const passthrough = {
            title: setup && setup.title,
            series: setup && setup.series,
            contentid: setup && (setup.contentId || setup.contentid),
            bgimage: setup && setup.bgImage,
            vastpreroll: setup && setup.adVastPreroll
          };
          for (const [key, value] of Object.entries(passthrough)) {
            if (value !== void 0 && value !== null && value !== "") {
              params.set(key, String(value));
            }
          }
          const playerHtml = yield fetchText(`${PLAYER}?${params.toString()}`, referer);
          if (!playerHtml) return null;
          const playerSetup = extractJsonAfter(playerHtml, "pl.setup(");
          if (playerSetup && Array.isArray(playerSetup.playlist)) {
            for (const entry of playerSetup.playlist) {
              if (entry && typeof entry.file === "string" && (entry.type === "hls" || entry.type === "m3u8" || entry.file.includes(".m3u8"))) {
                return decodeEntities(entry.file).replace(/\\\//g, "/");
              }
            }
            for (const entry of playerSetup.playlist) {
              if (entry && typeof entry.file === "string" && entry.file.startsWith("http")) {
                return decodeEntities(entry.file).replace(/\\\//g, "/");
              }
            }
          }
          const unescaped = playerHtml.replace(/\\\//g, "/");
          const m3u8 = unescaped.match(/https?:\/\/[^\s"'<>\\]+\.m3u8(?:\?[^\s"'<>\\]*)?/i);
          return m3u8 ? decodeEntities(m3u8[0]) : null;
        });
      }
      function streamFromVideoPage(pageUrl) {
        return __async(this, null, function* () {
          const html = yield fetchText(pageUrl, BASE + "/");
          if (!html) return null;
          const direct = html.match(/https?:\/\/[^\s"'<>\\]+\.m3u8(?:\?[^\s"'<>\\]*)?/i);
          if (direct) return decodeEntities(direct[0]).replace(/\\\//g, "/");
          const setup = extractJsonAfter(html, "loadPlayer(") || extractJsonAfter(html, "mtva_player_manager.player(") || extractJsonAfter(html, "mtva_player_manager.player (");
          if (!setup) return null;
          const token = setup.token || setup.streamId || setup.video;
          return streamFromToken(token, setup, pageUrl);
        });
      }
      function scrapeMediaKlikk(meta) {
        return __async(this, null, function* () {
          try {
            if (!meta) return [];
            const wanted = wantedTitles(meta);
            if (!wanted.length) return [];
            const isSeries = meta.type === "series";
            const wantYear = meta.year ? parseInt(meta.year, 10) : null;
            const candidateMatches = (cand) => {
              const parsed = parseCandidateTitle(cand.title);
              if (!parsed.cores.some((c) => wanted.includes(c))) return null;
              if (isSeries) {
                if (parsed.season !== null && meta.season != null && parsed.season !== Number(meta.season)) return null;
                if (parsed.episode !== null && meta.episode != null && parsed.episode !== Number(meta.episode)) return null;
                if (parsed.season === null && parsed.episode === null) return null;
              } else {
                if (parsed.season !== null || parsed.episode !== null) return null;
                if (parsed.year !== null && wantYear && Math.abs(parsed.year - wantYear) > 1) return null;
              }
              return parsed;
            };
            const queries = [meta.hungarianTitle, meta.englishTitle].filter(
              (q, i, a) => q && a.indexOf(q) === i
            );
            const candidates = [];
            const seenUrls = /* @__PURE__ */ new Set();
            const addCandidates = (hits) => {
              for (const hit of hits) {
                if (seenUrls.has(hit.url)) continue;
                seenUrls.add(hit.url);
                candidates.push(hit);
              }
            };
            for (const q of queries) {
              addCandidates(yield searchAjax(q));
              if (candidates.some((c) => candidateMatches(c))) break;
            }
            if (!candidates.some((c) => candidateMatches(c))) {
              addCandidates(yield searchProgramPage(queries[0], wanted));
            }
            const exactExists = candidates.some((c) => {
              const parsed = candidateMatches(c);
              return parsed && wanted.includes(parsed.cores[0]);
            });
            const matched = [];
            const seenMatched = /* @__PURE__ */ new Set();
            for (const cand of candidates) {
              const parsed = candidateMatches(cand);
              if (!parsed) continue;
              if (exactExists && !wanted.includes(parsed.cores[0])) continue;
              const key = `${parsed.cores[0]}|${parsed.season}|${parsed.episode}`;
              if (seenMatched.has(key)) continue;
              seenMatched.add(key);
              matched.push(__spreadProps(__spreadValues({}, cand), { parsed }));
              if (matched.length >= 4) break;
            }
            const results = [];
            const seenStreams = /* @__PURE__ */ new Set();
            for (const cand of matched) {
              let stream = cand.token ? yield streamFromToken(
                cand.token,
                { title: cand.parsed.title, contentId: cand.contentId },
                cand.url
              ) : null;
              if (!stream) stream = yield streamFromVideoPage(cand.url);
              if (!stream || seenStreams.has(stream)) continue;
              seenStreams.add(stream);
              const year = cand.parsed.year || wantYear;
              results.push({
                url: stream,
                name: "M\xE9diaKlikk",
                title: cand.parsed.title + (year ? ` (${year})` : "") + "\nHLS"
              });
            }
            return results;
          } catch (e) {
            return [];
          }
        });
      }
      module.exports = { scrapeMediaKlikk };
    }
  });

  // src/scrapers/onlinefilmek.js
  var require_onlinefilmek = __commonJS({
    "src/scrapers/onlinefilmek.js"(exports, module) {
      "use strict";
      var UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";
      var TIMEOUT = 9e3;
      function httpGet(_0) {
        return __async(this, arguments, function* (url, opts = {}) {
          const ctrl = new AbortController();
          const timer = setTimeout(() => ctrl.abort(), opts.timeout || TIMEOUT);
          try {
            const res = yield fetch(url, {
              method: opts.method || "GET",
              body: opts.body,
              redirect: "follow",
              signal: ctrl.signal,
              headers: Object.assign({ "user-agent": UA, "accept-language": "hu,en;q=0.8" }, opts.headers || {})
            });
            const text = yield res.text();
            return { status: res.status, url: res.url, text, headers: res.headers };
          } catch (_) {
            return null;
          } finally {
            clearTimeout(timer);
          }
        });
      }
      function decodeEntities(s) {
        return String(s || "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)));
      }
      function stripTags(s) {
        return decodeEntities(String(s || "").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
      }
      function norm(s) {
        return decodeEntities(String(s || "")).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/&/g, " es ").replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");
      }
      var NOISE = /* @__PURE__ */ new Set(["fhd", "hd", "uhd", "4k", "2k", "1080p", "720p", "480p", "bluray", "webrip", "web", "dl", "x264", "x265", "h264", "mkv", "mp4", "online", "teljes", "film", "filmek", "magyarul", "szinkronos", "feliratos", "evad", "epizod", "resz", "sorozat", "mese", "mesek", "repack", "hun", "eng", "voice", "aac", "ac3"]);
      function cleanTitle(s) {
        const toks = norm(s).split(" ").filter((t) => t && !NOISE.has(t) && !/^(19|20)\d\d$/.test(t));
        return toks.join(" ");
      }
      function titleMatches(candidate, meta) {
        const cand = cleanTitle(candidate);
        if (!cand) return false;
        for (const raw of [meta.hungarianTitle, meta.englishTitle]) {
          if (!raw) continue;
          const want = cleanTitle(raw);
          if (!want) continue;
          if (cand === want) return true;
          const ct = cand.split(" "), wt = want.split(" ");
          if (ct.length >= 2 && ct.every((t) => wt.includes(t)) && wt.length - ct.length <= 1) return true;
          if (wt.length >= 2 && wt.every((t) => ct.includes(t)) && ct.length - wt.length <= 0) return true;
        }
        return false;
      }
      function yearsIn(s) {
        const out = [];
        for (const m of String(s || "").matchAll(/\b(19\d\d|20[0-3]\d)\b/g)) out.push(m[1]);
        return out;
      }
      function yearOk(texts, meta) {
        if (!meta.year) return true;
        const ys = texts.flatMap(yearsIn);
        if (!ys.length) return true;
        return ys.includes(String(meta.year));
      }
      function displayTitle(meta, foundTitle) {
        const base = foundTitle && stripTags(foundTitle) || meta.hungarianTitle || meta.englishTitle || "";
        const clean = base.replace(/\s*\(?(?:FHD|HD|UHD|4K)\)?\s*$/gi, "").replace(/\s*\((?:FHD|HD|UHD|4K)\)\s*/gi, " ").trim();
        if (meta.type === "series" && meta.season != null && meta.episode != null)
          return `${clean}${meta.year ? ` (${meta.year})` : ""} S${String(meta.season).padStart(2, "0")}E${String(meta.episode).padStart(2, "0")}`;
        return meta.year && !clean.includes(String(meta.year)) ? `${clean} (${meta.year})` : clean;
      }
      function iframeSrcs(html, base) {
        const out = [];
        for (const m of String(html || "").matchAll(/<(?:iframe|embed)[^>]+src=["']([^"']+)["']/gi)) {
          try {
            out.push(new URL(decodeEntities(m[1]), base).href);
          } catch (_) {
          }
        }
        return [...new Set(out)];
      }
      function directMedia(html) {
        const out = [];
        const text = decodeEntities(String(html || "").replace(/\\\//g, "/"));
        for (const m of text.matchAll(/https?:\/\/[^\s"'<>]+\.(?:mp4|m3u8)(?:\?[^\s"'<>]*)?/gi)) out.push(m[0]);
        return [...new Set(out)];
      }
      function resolveVidea(code, referer) {
        return __async(this, null, function* () {
          let fallbackTitle = "";
          for (const host of ["videakid.hu", "videa.hu"]) {
            try {
              const page = yield httpGet(`https://${host}/player?v=${encodeURIComponent(code)}`, { headers: { referer: referer || "https://videa.hu/" } });
              if (!page || page.status !== 200) continue;
              const title = stripTags((page.text.match(/<title>([^<]*)<\/title>/i) || [])[1] || "");
              const xt = (page.text.match(/var _xt = "([^"]+)"/) || [])[1];
              if (!xt || xt.length < 64) {
                if (title) fallbackTitle = title;
                continue;
              }
              const KEY = "xHb0ZvME5q8CBcoQi6AngerDu3FGO9fkUlwPmLVY_RTzj2hJIS4NasXWKy1td7p";
              const d = xt.slice(0, 32), u = xt.slice(32, 64);
              let m = "";
              for (let i = 0; i < d.length; i++) m += u.charAt(i - (KEY.indexOf(d.charAt(i)) - 31));
              const rnd = Math.random().toString(36).slice(2, 10).padEnd(8, "x");
              const xmlRes = yield httpGet(
                `https://${host}/player/xml?v=${encodeURIComponent(code)}&_s=${rnd}&_t=${encodeURIComponent(m.slice(0, 16))}&start=0`,
                { headers: { referer: `https://${host}/player?v=${code}` } }
              );
              if (!xmlRes || xmlRes.status !== 200) {
                if (title) fallbackTitle = title;
                continue;
              }
              let xml = xmlRes.text;
              if (!xml.trim().startsWith("<")) {
                const xs = xmlRes.headers.get("x-videa-xs") || "";
                xml = rc4(Buffer.from(xml.trim(), "base64"), Buffer.from(m.slice(16, 32) + rnd + xs, "utf8")).toString("utf8");
              }
              if (/<error[\s>]/.test(xml)) {
                if (title) fallbackTitle = title;
                continue;
              }
              const hashes = {};
              for (const hm of xml.matchAll(/<hash_value_([^>]+)>([^<]+)<\/hash_value_/g)) hashes[hm[1]] = hm[2];
              const urls = [];
              for (const sm of xml.matchAll(/<video_source[^>]*name="([^"]*)"[^>]*(?:exp="(\d+)")?[^>]*>([^<]+)<\/video_source>/g)) {
                let src = decodeEntities(sm[3]).trim();
                if (src.startsWith("//")) src = "https:" + src;
                const exp = sm[2] || (xml.match(/<video_sources[^>]*exp="(\d+)"/) || [])[1];
                if (hashes[sm[1]] && exp) src += `?md5=${hashes[sm[1]]}&expires=${exp}`;
                urls.push({ src, h: parseInt((sm[1].match(/(\d{3,4})/) || [])[1], 10) || 0 });
              }
              urls.sort((a, b) => b.h - a.h);
              const sortedUrls = urls.map((x) => x.src);
              const xmlTitle = stripTags((xml.match(/<title>([^<]*)<\/title>/) || [])[1] || "") || title;
              if (sortedUrls.length) return { title: xmlTitle, urls: sortedUrls };
              if (title) fallbackTitle = title;
            } catch (_) {
            }
          }
          return { title: fallbackTitle, urls: [] };
        });
      }
      function rc4(buf, key) {
        const S = Array.from({ length: 256 }, (_, i) => i);
        let j = 0;
        for (let i = 0; i < 256; i++) {
          j = j + S[i] + key[i % key.length] & 255;
          [S[i], S[j]] = [S[j], S[i]];
        }
        let a = 0, b = 0;
        const out = Buffer.alloc(buf.length);
        for (let n = 0; n < buf.length; n++) {
          a = a + 1 & 255;
          b = b + S[a] & 255;
          [S[a], S[b]] = [S[b], S[a]];
          out[n] = buf[n] ^ S[S[a] + S[b] & 255];
        }
        return out;
      }
      function resolveOkRu(id, referer) {
        return __async(this, null, function* () {
          const page = yield httpGet(`https://ok.ru/videoembed/${id}`, { headers: { referer: referer || "https://ok.ru/" } });
          if (!page || page.status !== 200) return { title: "", urls: [] };
          const attr = (page.text.match(/data-options="([^"]+)"/) || [])[1];
          if (!attr) return { title: "", urls: [] };
          try {
            const data = JSON.parse(decodeEntities(attr));
            const meta = data.flashvars && data.flashvars.metadata;
            const title = meta && meta.movie && meta.movie.title || "";
            const videos = meta && meta.videos || [];
            const rank = { full: 5, hd: 4, sd: 3, low: 2, lowest: 1, mobile: 0 };
            videos.sort((x, y) => (rank[y.name] || 0) - (rank[x.name] || 0));
            const urls = videos.map((v) => v.url).filter(Boolean);
            if (meta && meta.hlsManifestUrl) urls.unshift(meta.hlsManifestUrl);
            return { title, urls: [...new Set(urls)].slice(0, 2) };
          } catch (_) {
            return { title: "", urls: [] };
          }
        });
      }
      function resolveIndavideo(id) {
        return __async(this, null, function* () {
          const res = yield httpGet(`https://amfphp.indavideo.hu/SYm0json.php/player.playerHandler.getVideoData/${id}`);
          if (!res || res.status !== 200) return { title: "", urls: [] };
          try {
            const video = (JSON.parse(res.text) || {}).data || {};
            let files = [].concat(video.video_files || [], video.video_file ? [video.video_file] : []);
            files = [...new Set(files.filter(Boolean))];
            const urls = files.map((f) => {
              const h = (f.match(/\.(\d{3,4})\.mp4/) || [])[1];
              const token = video.filesh && h ? video.filesh[h] : null;
              return token ? `${f}${f.includes("?") ? "&" : "?"}token=${token}` : f;
            });
            return { title: video.title || "", urls };
          } catch (_) {
            return { title: "", urls: [] };
          }
        });
      }
      function resolveVoe(url, referer) {
        return __async(this, null, function* () {
          let page = yield httpGet(url, { headers: { referer: referer || "https://voe.sx/" }, timeout: 12e3 });
          if (!page) return { title: "", urls: [] };
          const mirror = (page.text.match(/window\.location\.href\s*=\s*'([^']+\/e\/[^']+)'/) || [])[1];
          if (mirror && !page.text.includes("application/json")) {
            page = null;
            for (let attempt = 0; attempt < 2 && !page; attempt++) {
              page = yield httpGet(mirror, { headers: { referer: url }, timeout: 12e3 });
              if (page && !page.text.includes("application/json")) page = null;
            }
            if (!page) return { title: "", urls: [] };
          }
          const blobMatch = page.text.match(new RegExp('<script type="application\\/json">\\s*(\\[.*?\\])\\s*<\\/script>', "s"));
          if (!blobMatch) return { title: "", urls: directMedia(page.text) };
          try {
            let s = JSON.parse(blobMatch[1])[0];
            s = s.replace(/[a-zA-Z]/g, (c) => {
              const b = c <= "Z" ? 65 : 97;
              return String.fromCharCode((c.charCodeAt(0) - b + 13) % 26 + b);
            });
            for (const sep of ["@$", "^^", "~@", "%?", "*~", "!!", "#&"]) s = s.split(sep).join("_");
            s = s.replace(/_/g, "");
            const once = Buffer.from(s, "base64").toString("latin1");
            const shifted = [...once].map((c) => String.fromCharCode(c.charCodeAt(0) - 3)).join("");
            const cfg = JSON.parse(Buffer.from([...shifted].reverse().join(""), "base64").toString("utf8"));
            const urls = [];
            if (cfg.source) urls.push(cfg.source);
            for (const f of cfg.fallback || []) if (f.file) urls.push(f.file);
            return { title: cfg.title || "", urls };
          } catch (_) {
            return { title: "", urls: [] };
          }
        });
      }
      function resolveEmbed(url, referer) {
        return __async(this, null, function* () {
          try {
            const u = new URL(url);
            const host = u.hostname.replace(/^www\./, "");
            if (host === "videa.hu" || host === "videakid.hu") {
              const code = u.searchParams.get("v") || (u.pathname.match(/\/player\/v\/([^/?]+)/) || [])[1];
              if (code) return resolveVidea(code, referer);
            }
            if (host === "ok.ru" || host === "odnoklassniki.ru") {
              const id = (u.pathname.match(/\/(?:videoembed|video)\/(\d+)/) || [])[1];
              if (id) return resolveOkRu(id, referer);
            }
            if (host.endsWith("indavideo.hu")) {
              const id = (u.pathname.match(/\/player\/video\/([\da-f]+)/i) || [])[1] || u.searchParams.get("vID") || u.searchParams.get("vid");
              if (id) return resolveIndavideo(id);
            }
            if (host === "voe.sx" || /\/e\/[a-z0-9]{8,}$/i.test(u.pathname)) {
              return resolveVoe(url, referer);
            }
            const page = yield httpGet(url, { headers: { referer: referer || url } });
            if (!page) return { title: "", urls: [] };
            const title = stripTags((page.text.match(/<title>([^<]*)<\/title>/i) || [])[1] || "");
            const nested = iframeSrcs(page.text, url).filter((x) => x !== url);
            for (const n of nested.slice(0, 3)) {
              const r = yield resolveEmbed(n, url);
              if (r.urls.length) return r;
            }
            return { title, urls: directMedia(page.text) };
          } catch (_) {
            return { title: "", urls: [] };
          }
        });
      }
      var BASES = ["https://www.filmpont.hu"];
      var SOURCE_NAME = "OnlineFilmek";
      function searchBase(base, query) {
        return __async(this, null, function* () {
          const body = new URLSearchParams({ mit: query, hol: "Orsz\xE1gosan" }).toString();
          const res = yield httpGet(`${base}/kereses`, {
            method: "POST",
            body,
            timeout: 5e3,
            headers: { "content-type": "application/x-www-form-urlencoded", referer: `${base}/` }
          });
          if (!res || res.status !== 200) return [];
          const out = [];
          for (const m of res.text.matchAll(/<a[^>]+href=["']([^"']*\/(?:film|sorozat)\/[^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
            out.push({ url: new URL(decodeEntities(m[1]), base).href, title: stripTags(m[2]) });
          }
          return out;
        });
      }
      function scrapeOnlineFilmek(meta) {
        return __async(this, null, function* () {
          try {
            if (!meta || !meta.hungarianTitle && !meta.englishTitle) return [];
            const queries = [...new Set([meta.hungarianTitle, meta.englishTitle].filter(Boolean))];
            const results = [];
            for (const base of BASES) {
              const hitLists = yield Promise.all(queries.map((q) => searchBase(base, q)));
              let hits = hitLists.flat();
              const seen = /* @__PURE__ */ new Set();
              const candidates = hits.filter((h) => {
                if (seen.has(h.url)) return false;
                seen.add(h.url);
                const slug = h.url.split("/").pop().replace(/_\d+$/, "").replace(/-/g, " ");
                const isSeriesPath = h.url.includes("/sorozat/");
                if (meta.type === "series" && !isSeriesPath && hits.some((x) => x.url.includes("/sorozat/"))) return false;
                return titleMatches(h.title, meta) || titleMatches(slug, meta);
              });
              for (const cand of candidates.slice(0, 3)) {
                const page = yield httpGet(cand.url, { timeout: 5e3 });
                if (!page || page.status !== 200) continue;
                const pageTitle = stripTags((page.text.match(/<title>([^<]*)<\/title>/i) || [])[1] || "").replace(/\s*\|\s*Online Filmek.*$/i, "").trim() || cand.title;
                if (meta.type !== "series" && !yearOk([pageTitle, cand.url], meta)) continue;
                let embeds = iframeSrcs(page.text, cand.url);
                if (meta.type === "series") {
                  const epRe = new RegExp(`${meta.season}\\.\\s*\xE9vad[^<]*${meta.episode}\\.\\s*(?:epiz\xF3d|r\xE9sz)`, "i");
                  for (const m of page.text.matchAll(/<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
                    if (epRe.test(stripTags(m[2]))) {
                      const epPage = yield httpGet(new URL(decodeEntities(m[1]), cand.url).href, { timeout: 5e3 });
                      if (epPage) embeds = iframeSrcs(epPage.text, epPage.url);
                      break;
                    }
                  }
                }
                for (const embed of embeds.slice(0, 4)) {
                  const resolved = yield resolveEmbed(embed, cand.url);
                  if (!resolved.urls.length) continue;
                  if (meta.type !== "series" && !yearOk([resolved.title], meta)) continue;
                  for (const url of resolved.urls.slice(0, 2)) {
                    results.push({ url, name: SOURCE_NAME, title: displayTitle(meta, pageTitle) });
                  }
                }
              }
              if (results.length) break;
            }
            return dedupe(results);
          } catch (_) {
            return [];
          }
        });
      }
      function dedupe(list) {
        const seen = /* @__PURE__ */ new Set();
        return list.filter((x) => x.url && !seen.has(x.url) && seen.add(x.url));
      }
      module.exports = { scrapeOnlineFilmek };
    }
  });

  // src/scrapers/mesefilm.js
  var require_mesefilm = __commonJS({
    "src/scrapers/mesefilm.js"(exports, module) {
      "use strict";
      var UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";
      var TIMEOUT = 9e3;
      function httpGet(_0) {
        return __async(this, arguments, function* (url, opts = {}) {
          const ctrl = new AbortController();
          const timer = setTimeout(() => ctrl.abort(), opts.timeout || TIMEOUT);
          try {
            const res = yield fetch(url, {
              method: opts.method || "GET",
              body: opts.body,
              redirect: "follow",
              signal: ctrl.signal,
              headers: Object.assign({ "user-agent": UA, "accept-language": "hu,en;q=0.8" }, opts.headers || {})
            });
            const text = yield res.text();
            return { status: res.status, url: res.url, text, headers: res.headers };
          } catch (_) {
            return null;
          } finally {
            clearTimeout(timer);
          }
        });
      }
      function decodeEntities(s) {
        return String(s || "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)));
      }
      function stripTags(s) {
        return decodeEntities(String(s || "").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
      }
      function norm(s) {
        return decodeEntities(String(s || "")).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/&/g, " es ").replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");
      }
      var NOISE = /* @__PURE__ */ new Set(["fhd", "hd", "uhd", "4k", "2k", "1080p", "720p", "480p", "bluray", "webrip", "web", "dl", "x264", "x265", "h264", "mkv", "mp4", "online", "teljes", "film", "filmek", "magyarul", "szinkronos", "feliratos", "evad", "epizod", "resz", "sorozat", "mese", "mesek", "repack", "hun", "eng", "voice", "aac", "ac3"]);
      function cleanTitle(s) {
        const toks = norm(s).split(" ").filter((t) => t && !NOISE.has(t) && !/^(19|20)\d\d$/.test(t));
        return toks.join(" ");
      }
      function titleMatches(candidate, meta) {
        const cand = cleanTitle(candidate);
        if (!cand) return false;
        for (const raw of [meta.hungarianTitle, meta.englishTitle]) {
          if (!raw) continue;
          const want = cleanTitle(raw);
          if (!want) continue;
          if (cand === want) return true;
          const ct = cand.split(" "), wt = want.split(" ");
          if (ct.length >= 2 && ct.every((t) => wt.includes(t)) && wt.length - ct.length <= 1) return true;
          if (wt.length >= 2 && wt.every((t) => ct.includes(t)) && ct.length - wt.length <= 0) return true;
        }
        return false;
      }
      function yearsIn(s) {
        const out = [];
        for (const m of String(s || "").matchAll(/\b(19\d\d|20[0-3]\d)\b/g)) out.push(m[1]);
        return out;
      }
      function yearOk(texts, meta) {
        if (!meta.year) return true;
        const ys = texts.flatMap(yearsIn);
        if (!ys.length) return true;
        return ys.includes(String(meta.year));
      }
      function displayTitle(meta, foundTitle) {
        const base = foundTitle && stripTags(foundTitle) || meta.hungarianTitle || meta.englishTitle || "";
        const clean = base.replace(/\s*\(?(?:FHD|HD|UHD|4K)\)?\s*$/gi, "").replace(/\s*\((?:FHD|HD|UHD|4K)\)\s*/gi, " ").trim();
        if (meta.type === "series" && meta.season != null && meta.episode != null)
          return `${clean}${meta.year ? ` (${meta.year})` : ""} S${String(meta.season).padStart(2, "0")}E${String(meta.episode).padStart(2, "0")}`;
        return meta.year && !clean.includes(String(meta.year)) ? `${clean} (${meta.year})` : clean;
      }
      function iframeSrcs(html, base) {
        const out = [];
        for (const m of String(html || "").matchAll(/<(?:iframe|embed)[^>]+src=["']([^"']+)["']/gi)) {
          try {
            out.push(new URL(decodeEntities(m[1]), base).href);
          } catch (_) {
          }
        }
        return [...new Set(out)];
      }
      function directMedia(html) {
        const out = [];
        const text = decodeEntities(String(html || "").replace(/\\\//g, "/"));
        for (const m of text.matchAll(/https?:\/\/[^\s"'<>]+\.(?:mp4|m3u8)(?:\?[^\s"'<>]*)?/gi)) out.push(m[0]);
        return [...new Set(out)];
      }
      function resolveVidea(code, referer) {
        return __async(this, null, function* () {
          let fallbackTitle = "";
          for (const host of ["videakid.hu", "videa.hu"]) {
            try {
              const page = yield httpGet(`https://${host}/player?v=${encodeURIComponent(code)}`, { headers: { referer: referer || "https://videa.hu/" } });
              if (!page || page.status !== 200) continue;
              const title = stripTags((page.text.match(/<title>([^<]*)<\/title>/i) || [])[1] || "");
              const xt = (page.text.match(/var _xt = "([^"]+)"/) || [])[1];
              if (!xt || xt.length < 64) {
                if (title) fallbackTitle = title;
                continue;
              }
              const KEY = "xHb0ZvME5q8CBcoQi6AngerDu3FGO9fkUlwPmLVY_RTzj2hJIS4NasXWKy1td7p";
              const d = xt.slice(0, 32), u = xt.slice(32, 64);
              let m = "";
              for (let i = 0; i < d.length; i++) m += u.charAt(i - (KEY.indexOf(d.charAt(i)) - 31));
              const rnd = Math.random().toString(36).slice(2, 10).padEnd(8, "x");
              const xmlRes = yield httpGet(
                `https://${host}/player/xml?v=${encodeURIComponent(code)}&_s=${rnd}&_t=${encodeURIComponent(m.slice(0, 16))}&start=0`,
                { headers: { referer: `https://${host}/player?v=${code}` } }
              );
              if (!xmlRes || xmlRes.status !== 200) {
                if (title) fallbackTitle = title;
                continue;
              }
              let xml = xmlRes.text;
              if (!xml.trim().startsWith("<")) {
                const xs = xmlRes.headers.get("x-videa-xs") || "";
                xml = rc4(Buffer.from(xml.trim(), "base64"), Buffer.from(m.slice(16, 32) + rnd + xs, "utf8")).toString("utf8");
              }
              if (/<error[\s>]/.test(xml)) {
                if (title) fallbackTitle = title;
                continue;
              }
              const hashes = {};
              for (const hm of xml.matchAll(/<hash_value_([^>]+)>([^<]+)<\/hash_value_/g)) hashes[hm[1]] = hm[2];
              const urls = [];
              for (const sm of xml.matchAll(/<video_source[^>]*name="([^"]*)"[^>]*(?:exp="(\d+)")?[^>]*>([^<]+)<\/video_source>/g)) {
                let src = decodeEntities(sm[3]).trim();
                if (src.startsWith("//")) src = "https:" + src;
                const exp = sm[2] || (xml.match(/<video_sources[^>]*exp="(\d+)"/) || [])[1];
                if (hashes[sm[1]] && exp) src += `?md5=${hashes[sm[1]]}&expires=${exp}`;
                urls.push({ src, h: parseInt((sm[1].match(/(\d{3,4})/) || [])[1], 10) || 0 });
              }
              urls.sort((a, b) => b.h - a.h);
              const sortedUrls = urls.map((x) => x.src);
              const xmlTitle = stripTags((xml.match(/<title>([^<]*)<\/title>/) || [])[1] || "") || title;
              if (sortedUrls.length) return { title: xmlTitle, urls: sortedUrls };
              if (title) fallbackTitle = title;
            } catch (_) {
            }
          }
          return { title: fallbackTitle, urls: [] };
        });
      }
      function rc4(buf, key) {
        const S = Array.from({ length: 256 }, (_, i) => i);
        let j = 0;
        for (let i = 0; i < 256; i++) {
          j = j + S[i] + key[i % key.length] & 255;
          [S[i], S[j]] = [S[j], S[i]];
        }
        let a = 0, b = 0;
        const out = Buffer.alloc(buf.length);
        for (let n = 0; n < buf.length; n++) {
          a = a + 1 & 255;
          b = b + S[a] & 255;
          [S[a], S[b]] = [S[b], S[a]];
          out[n] = buf[n] ^ S[S[a] + S[b] & 255];
        }
        return out;
      }
      function resolveOkRu(id, referer) {
        return __async(this, null, function* () {
          const page = yield httpGet(`https://ok.ru/videoembed/${id}`, { headers: { referer: referer || "https://ok.ru/" } });
          if (!page || page.status !== 200) return { title: "", urls: [] };
          const attr = (page.text.match(/data-options="([^"]+)"/) || [])[1];
          if (!attr) return { title: "", urls: [] };
          try {
            const data = JSON.parse(decodeEntities(attr));
            const meta = data.flashvars && data.flashvars.metadata;
            const title = meta && meta.movie && meta.movie.title || "";
            const videos = meta && meta.videos || [];
            const rank = { full: 5, hd: 4, sd: 3, low: 2, lowest: 1, mobile: 0 };
            videos.sort((x, y) => (rank[y.name] || 0) - (rank[x.name] || 0));
            const urls = videos.map((v) => v.url).filter(Boolean);
            if (meta && meta.hlsManifestUrl) urls.unshift(meta.hlsManifestUrl);
            return { title, urls: [...new Set(urls)].slice(0, 2) };
          } catch (_) {
            return { title: "", urls: [] };
          }
        });
      }
      function resolveIndavideo(id) {
        return __async(this, null, function* () {
          const res = yield httpGet(`https://amfphp.indavideo.hu/SYm0json.php/player.playerHandler.getVideoData/${id}`);
          if (!res || res.status !== 200) return { title: "", urls: [] };
          try {
            const video = (JSON.parse(res.text) || {}).data || {};
            let files = [].concat(video.video_files || [], video.video_file ? [video.video_file] : []);
            files = [...new Set(files.filter(Boolean))];
            const urls = files.map((f) => {
              const h = (f.match(/\.(\d{3,4})\.mp4/) || [])[1];
              const token = video.filesh && h ? video.filesh[h] : null;
              return token ? `${f}${f.includes("?") ? "&" : "?"}token=${token}` : f;
            });
            return { title: video.title || "", urls };
          } catch (_) {
            return { title: "", urls: [] };
          }
        });
      }
      function resolveVoe(url, referer) {
        return __async(this, null, function* () {
          let page = yield httpGet(url, { headers: { referer: referer || "https://voe.sx/" }, timeout: 12e3 });
          if (!page) return { title: "", urls: [] };
          const mirror = (page.text.match(/window\.location\.href\s*=\s*'([^']+\/e\/[^']+)'/) || [])[1];
          if (mirror && !page.text.includes("application/json")) {
            page = null;
            for (let attempt = 0; attempt < 2 && !page; attempt++) {
              page = yield httpGet(mirror, { headers: { referer: url }, timeout: 12e3 });
              if (page && !page.text.includes("application/json")) page = null;
            }
            if (!page) return { title: "", urls: [] };
          }
          const blobMatch = page.text.match(new RegExp('<script type="application\\/json">\\s*(\\[.*?\\])\\s*<\\/script>', "s"));
          if (!blobMatch) return { title: "", urls: directMedia(page.text) };
          try {
            let s = JSON.parse(blobMatch[1])[0];
            s = s.replace(/[a-zA-Z]/g, (c) => {
              const b = c <= "Z" ? 65 : 97;
              return String.fromCharCode((c.charCodeAt(0) - b + 13) % 26 + b);
            });
            for (const sep of ["@$", "^^", "~@", "%?", "*~", "!!", "#&"]) s = s.split(sep).join("_");
            s = s.replace(/_/g, "");
            const once = Buffer.from(s, "base64").toString("latin1");
            const shifted = [...once].map((c) => String.fromCharCode(c.charCodeAt(0) - 3)).join("");
            const cfg = JSON.parse(Buffer.from([...shifted].reverse().join(""), "base64").toString("utf8"));
            const urls = [];
            if (cfg.source) urls.push(cfg.source);
            for (const f of cfg.fallback || []) if (f.file) urls.push(f.file);
            return { title: cfg.title || "", urls };
          } catch (_) {
            return { title: "", urls: [] };
          }
        });
      }
      function resolveEmbed(url, referer) {
        return __async(this, null, function* () {
          try {
            const u = new URL(url);
            const host = u.hostname.replace(/^www\./, "");
            if (host === "videa.hu" || host === "videakid.hu") {
              const code = u.searchParams.get("v") || (u.pathname.match(/\/player\/v\/([^/?]+)/) || [])[1];
              if (code) return resolveVidea(code, referer);
            }
            if (host === "ok.ru" || host === "odnoklassniki.ru") {
              const id = (u.pathname.match(/\/(?:videoembed|video)\/(\d+)/) || [])[1];
              if (id) return resolveOkRu(id, referer);
            }
            if (host.endsWith("indavideo.hu")) {
              const id = (u.pathname.match(/\/player\/video\/([\da-f]+)/i) || [])[1] || u.searchParams.get("vID") || u.searchParams.get("vid");
              if (id) return resolveIndavideo(id);
            }
            if (host === "voe.sx" || /\/e\/[a-z0-9]{8,}$/i.test(u.pathname)) {
              return resolveVoe(url, referer);
            }
            const page = yield httpGet(url, { headers: { referer: referer || url } });
            if (!page) return { title: "", urls: [] };
            const title = stripTags((page.text.match(/<title>([^<]*)<\/title>/i) || [])[1] || "");
            const nested = iframeSrcs(page.text, url).filter((x) => x !== url);
            for (const n of nested.slice(0, 3)) {
              const r = yield resolveEmbed(n, url);
              if (r.urls.length) return r;
            }
            return { title, urls: directMedia(page.text) };
          } catch (_) {
            return { title: "", urls: [] };
          }
        });
      }
      function parseLengthSec(s) {
        const parts = String(s || "").split(":").map(Number);
        if (!parts.length || parts.some(Number.isNaN)) return 0;
        return parts.reduce((a, p) => a * 60 + p, 0);
      }
      var FALLBACK_EXTRA_OK = /* @__PURE__ */ new Set(["magyar", "szinkron", "felirat", "dvdrip", "bdrip", "hdtv", "tvrip", "cam", "ts", "1"]);
      function fallbackScore(item, meta) {
        const titleNorm = norm(item.title);
        if (/\b(elozetes|trailer|teaser|reszlet|podcast|soundtrack|album|official|music)\b/.test(titleNorm)) return -1;
        const cand = cleanTitle(item.title).split(" ").filter(Boolean);
        if (!cand.length) return -1;
        const wants = [meta.hungarianTitle, meta.englishTitle].filter(Boolean).map((t) => cleanTitle(t).split(" ").filter(Boolean)).filter((w) => w.length);
        const allWant = new Set(wants.flat());
        let score = -1;
        for (const want of wants) {
          if (!want.every((t) => cand.includes(t))) continue;
          const extras = cand.filter((t) => !want.includes(t));
          if (extras.some((t) => !allWant.has(t) && !FALLBACK_EXTRA_OK.has(t))) continue;
          score = Math.max(score, cand.length === want.length ? 3 : 2);
        }
        if (score < 0) return -1;
        const ys = yearsIn(item.title);
        if (meta.year && ys.length) {
          if (!ys.some((y) => Math.abs(+y - +meta.year) <= 1)) return -1;
          if (ys.includes(String(meta.year))) score += 1;
        }
        const secs = parseLengthSec(item.length);
        if (meta.runtime) {
          if (secs < meta.runtime * 60 * 0.55 || secs > meta.runtime * 60 * 1.6) return -1;
        } else if (secs < 35 * 60 || secs > 320 * 60) return -1;
        return score;
      }
      function videaSearchFallback(meta, referer) {
        return __async(this, null, function* () {
          if (!meta || meta.type === "series") return [];
          const queries = [...new Set([meta.hungarianTitle, meta.englishTitle].filter(Boolean).map((t) => meta.year ? `${t} ${meta.year}` : t))];
          const pages = yield Promise.all(queries.flatMap((q) => ["videa.hu", "videakid.hu"].map((host) => __async(null, null, function* () {
            const page = yield httpGet(`https://${host}/kereses/${encodeURIComponent(q)}`, { timeout: 6e3 });
            return page && page.status === 200 ? page.text : "";
          }))));
          const byId = /* @__PURE__ */ new Map();
          for (const html of pages) {
            const re = /data-item-id="([A-Za-z0-9_-]+)"([\s\S]{0,4000}?)<h2 class="title"><a href="[^"]+"(?:\s+title="([^"]*)")?[^>]*>([^<]*)<\/a>/g;
            let m;
            while ((m = re.exec(html)) !== null) {
              if (byId.has(m[1])) continue;
              const length = (m[2].match(/<div class="length">([\d:]+)<\/div>/) || [])[1] || "";
              byId.set(m[1], { id: m[1], title: decodeEntities(m[3] || m[4] || ""), length });
            }
          }
          const ranked = [...byId.values()].map((item) => ({ item, score: fallbackScore(item, meta) })).filter((x) => x.score >= 0).sort((a, b) => b.score - a.score).slice(0, 4);
          const resolved = yield Promise.all(ranked.map((x) => __async(null, null, function* () {
            return {
              score: x.score,
              urls: (yield resolveVidea(x.item.id, referer)).urls
            };
          })));
          for (const r of resolved) if (r.urls.length) return r.urls.slice(0, 2);
          return [];
        });
      }
      var BASE = "https://mese-film.hu";
      var SOURCE_NAME = "MeseFilm";
      var homeCache = { at: 0, text: null, promise: null };
      function homePage() {
        return __async(this, null, function* () {
          if (homeCache.text && Date.now() - homeCache.at < 6 * 36e5) return homeCache.text;
          if (!homeCache.promise) {
            homeCache.promise = (() => __async(null, null, function* () {
              const home = yield httpGet(`${BASE}/index.html`, { timeout: 12e3 });
              if (!home || home.status !== 200) {
                homeCache.promise = null;
                return null;
              }
              homeCache = { at: Date.now(), text: home.text, promise: null };
              return home.text;
            }))().catch(() => {
              homeCache.promise = null;
              return null;
            });
          }
          return homeCache.promise;
        });
      }
      function scrapeMeseFilm(meta) {
        return __async(this, null, function* () {
          try {
            if (!meta || meta.type === "series" || !meta.hungarianTitle && !meta.englishTitle) return [];
            const homeText = yield homePage();
            if (!homeText) return [];
            const home = { text: homeText };
            const seen = /* @__PURE__ */ new Set();
            const candidates = [];
            for (const m of home.text.matchAll(/<a[^>]+href=["']([^"']*gyerekvideo\.php\?id=[^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
              const href = decodeEntities(m[1]);
              if (seen.has(href)) continue;
              seen.add(href);
              const linkTitle = stripTags(m[2]);
              const idTitle = decodeURIComponent(href.split("id=")[1] || "").replace(/-/g, " ");
              if (titleMatches(linkTitle, meta) || titleMatches(idTitle, meta)) {
                candidates.push({ url: new URL(href, BASE).href, title: linkTitle || idTitle });
              }
            }
            const results = [];
            for (const cand of candidates.slice(0, 3)) {
              const page = yield httpGet(cand.url);
              if (!page || page.status !== 200) continue;
              const pageTitle = stripTags((page.text.match(/<title>([^<]*)<\/title>/i) || [])[1] || "").replace(/\s*-\s*Mese filmek.*$/i, "").trim() || cand.title;
              if (!titleMatches(pageTitle, meta) && !titleMatches(cand.title, meta)) continue;
              for (const embed of iframeSrcs(page.text, cand.url).slice(0, 3)) {
                const resolved = yield resolveEmbed(embed, cand.url);
                if (!resolved.urls.length) continue;
                if (!yearOk([resolved.title], meta)) continue;
                for (const url of resolved.urls.slice(0, 2)) {
                  results.push({ url, name: SOURCE_NAME, title: displayTitle(meta, pageTitle) });
                }
              }
              for (const url of directMedia(page.text)) {
                results.push({ url, name: SOURCE_NAME, title: displayTitle(meta, pageTitle) });
              }
            }
            if (!results.length && candidates.length) {
              for (const url of yield videaSearchFallback(meta, candidates[0].url)) {
                results.push({ url, name: SOURCE_NAME, title: displayTitle(meta, meta.hungarianTitle || meta.englishTitle) });
              }
            }
            return dedupe(results);
          } catch (_) {
            return [];
          }
        });
      }
      function dedupe(list) {
        const seen = /* @__PURE__ */ new Set();
        return list.filter((x) => x.url && !seen.has(x.url) && seen.add(x.url));
      }
      module.exports = { scrapeMeseFilm };
    }
  });

  // src/scrapers/videakid.js
  var require_videakid = __commonJS({
    "src/scrapers/videakid.js"(exports, module) {
      "use strict";
      var { scrapeVideaFamily } = require_viv_videa_player();
      function scrapeVideakid(meta) {
        return __async(this, null, function* () {
          return scrapeVideaFamily("videakid.hu", "Videakid", meta);
        });
      }
      module.exports = { scrapeVideakid };
    }
  });

  // src/scrapers/sorozatok_net.js
  var require_sorozatok_net = __commonJS({
    "src/scrapers/sorozatok_net.js"(exports, module) {
      "use strict";
      var UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";
      var TIMEOUT = 9e3;
      function httpGet(_0) {
        return __async(this, arguments, function* (url, opts = {}) {
          const ctrl = new AbortController();
          const timer = setTimeout(() => ctrl.abort(), opts.timeout || TIMEOUT);
          try {
            const res = yield fetch(url, {
              method: opts.method || "GET",
              body: opts.body,
              redirect: "follow",
              signal: ctrl.signal,
              headers: Object.assign({ "user-agent": UA, "accept-language": "hu,en;q=0.8" }, opts.headers || {})
            });
            const text = yield res.text();
            return { status: res.status, url: res.url, text, headers: res.headers };
          } catch (_) {
            return null;
          } finally {
            clearTimeout(timer);
          }
        });
      }
      function decodeEntities(s) {
        return String(s || "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)));
      }
      function stripTags(s) {
        return decodeEntities(String(s || "").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
      }
      function norm(s) {
        return decodeEntities(String(s || "")).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/&/g, " es ").replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");
      }
      var NOISE = /* @__PURE__ */ new Set(["fhd", "hd", "uhd", "4k", "2k", "1080p", "720p", "480p", "bluray", "webrip", "web", "dl", "x264", "x265", "h264", "mkv", "mp4", "online", "teljes", "film", "filmek", "magyarul", "szinkronos", "feliratos", "evad", "epizod", "resz", "sorozat", "mese", "mesek", "repack", "hun", "eng", "voice", "aac", "ac3"]);
      function cleanTitle(s) {
        const toks = norm(s).split(" ").filter((t) => t && !NOISE.has(t) && !/^(19|20)\d\d$/.test(t));
        return toks.join(" ");
      }
      function titleMatches(candidate, meta) {
        const cand = cleanTitle(candidate);
        if (!cand) return false;
        for (const raw of [meta.hungarianTitle, meta.englishTitle]) {
          if (!raw) continue;
          const want = cleanTitle(raw);
          if (!want) continue;
          if (cand === want) return true;
          const ct = cand.split(" "), wt = want.split(" ");
          if (ct.length >= 2 && ct.every((t) => wt.includes(t)) && wt.length - ct.length <= 1) return true;
          if (wt.length >= 2 && wt.every((t) => ct.includes(t)) && ct.length - wt.length <= 0) return true;
        }
        return false;
      }
      function displayTitle(meta, foundTitle) {
        const base = foundTitle && stripTags(foundTitle) || meta.hungarianTitle || meta.englishTitle || "";
        const clean = base.replace(/\s*\(?(?:FHD|HD|UHD|4K)\)?\s*$/gi, "").replace(/\s*\((?:FHD|HD|UHD|4K)\)\s*/gi, " ").trim();
        if (meta.type === "series" && meta.season != null && meta.episode != null)
          return `${clean}${meta.year ? ` (${meta.year})` : ""} S${String(meta.season).padStart(2, "0")}E${String(meta.episode).padStart(2, "0")}`;
        return meta.year && !clean.includes(String(meta.year)) ? `${clean} (${meta.year})` : clean;
      }
      function iframeSrcs(html, base) {
        const out = [];
        for (const m of String(html || "").matchAll(/<(?:iframe|embed)[^>]+src=["']([^"']+)["']/gi)) {
          try {
            out.push(new URL(decodeEntities(m[1]), base).href);
          } catch (_) {
          }
        }
        return [...new Set(out)];
      }
      function directMedia(html) {
        const out = [];
        const text = decodeEntities(String(html || "").replace(/\\\//g, "/"));
        for (const m of text.matchAll(/https?:\/\/[^\s"'<>]+\.(?:mp4|m3u8)(?:\?[^\s"'<>]*)?/gi)) out.push(m[0]);
        return [...new Set(out)];
      }
      function resolveVidea(code, referer) {
        return __async(this, null, function* () {
          let fallbackTitle = "";
          for (const host of ["videakid.hu", "videa.hu"]) {
            try {
              const page = yield httpGet(`https://${host}/player?v=${encodeURIComponent(code)}`, { headers: { referer: referer || "https://videa.hu/" } });
              if (!page || page.status !== 200) continue;
              const title = stripTags((page.text.match(/<title>([^<]*)<\/title>/i) || [])[1] || "");
              const xt = (page.text.match(/var _xt = "([^"]+)"/) || [])[1];
              if (!xt || xt.length < 64) {
                if (title) fallbackTitle = title;
                continue;
              }
              const KEY = "xHb0ZvME5q8CBcoQi6AngerDu3FGO9fkUlwPmLVY_RTzj2hJIS4NasXWKy1td7p";
              const d = xt.slice(0, 32), u = xt.slice(32, 64);
              let m = "";
              for (let i = 0; i < d.length; i++) m += u.charAt(i - (KEY.indexOf(d.charAt(i)) - 31));
              const rnd = Math.random().toString(36).slice(2, 10).padEnd(8, "x");
              const xmlRes = yield httpGet(
                `https://${host}/player/xml?v=${encodeURIComponent(code)}&_s=${rnd}&_t=${encodeURIComponent(m.slice(0, 16))}&start=0`,
                { headers: { referer: `https://${host}/player?v=${code}` } }
              );
              if (!xmlRes || xmlRes.status !== 200) {
                if (title) fallbackTitle = title;
                continue;
              }
              let xml = xmlRes.text;
              if (!xml.trim().startsWith("<")) {
                const xs = xmlRes.headers.get("x-videa-xs") || "";
                xml = rc4(Buffer.from(xml.trim(), "base64"), Buffer.from(m.slice(16, 32) + rnd + xs, "utf8")).toString("utf8");
              }
              if (/<error[\s>]/.test(xml)) {
                if (title) fallbackTitle = title;
                continue;
              }
              const hashes = {};
              for (const hm of xml.matchAll(/<hash_value_([^>]+)>([^<]+)<\/hash_value_/g)) hashes[hm[1]] = hm[2];
              const urls = [];
              for (const sm of xml.matchAll(/<video_source[^>]*name="([^"]*)"[^>]*(?:exp="(\d+)")?[^>]*>([^<]+)<\/video_source>/g)) {
                let src = decodeEntities(sm[3]).trim();
                if (src.startsWith("//")) src = "https:" + src;
                const exp = sm[2] || (xml.match(/<video_sources[^>]*exp="(\d+)"/) || [])[1];
                if (hashes[sm[1]] && exp) src += `?md5=${hashes[sm[1]]}&expires=${exp}`;
                urls.push({ src, h: parseInt((sm[1].match(/(\d{3,4})/) || [])[1], 10) || 0 });
              }
              urls.sort((a, b) => b.h - a.h);
              const sortedUrls = urls.map((x) => x.src);
              const xmlTitle = stripTags((xml.match(/<title>([^<]*)<\/title>/) || [])[1] || "") || title;
              if (sortedUrls.length) return { title: xmlTitle, urls: sortedUrls };
              if (title) fallbackTitle = title;
            } catch (_) {
            }
          }
          return { title: fallbackTitle, urls: [] };
        });
      }
      function rc4(buf, key) {
        const S = Array.from({ length: 256 }, (_, i) => i);
        let j = 0;
        for (let i = 0; i < 256; i++) {
          j = j + S[i] + key[i % key.length] & 255;
          [S[i], S[j]] = [S[j], S[i]];
        }
        let a = 0, b = 0;
        const out = Buffer.alloc(buf.length);
        for (let n = 0; n < buf.length; n++) {
          a = a + 1 & 255;
          b = b + S[a] & 255;
          [S[a], S[b]] = [S[b], S[a]];
          out[n] = buf[n] ^ S[S[a] + S[b] & 255];
        }
        return out;
      }
      function resolveOkRu(id, referer) {
        return __async(this, null, function* () {
          const page = yield httpGet(`https://ok.ru/videoembed/${id}`, { headers: { referer: referer || "https://ok.ru/" } });
          if (!page || page.status !== 200) return { title: "", urls: [] };
          const attr = (page.text.match(/data-options="([^"]+)"/) || [])[1];
          if (!attr) return { title: "", urls: [] };
          try {
            const data = JSON.parse(decodeEntities(attr));
            const meta = data.flashvars && data.flashvars.metadata;
            const title = meta && meta.movie && meta.movie.title || "";
            const videos = meta && meta.videos || [];
            const rank = { full: 5, hd: 4, sd: 3, low: 2, lowest: 1, mobile: 0 };
            videos.sort((x, y) => (rank[y.name] || 0) - (rank[x.name] || 0));
            const urls = videos.map((v) => v.url).filter(Boolean);
            if (meta && meta.hlsManifestUrl) urls.unshift(meta.hlsManifestUrl);
            return { title, urls: [...new Set(urls)].slice(0, 2) };
          } catch (_) {
            return { title: "", urls: [] };
          }
        });
      }
      function resolveIndavideo(id) {
        return __async(this, null, function* () {
          const res = yield httpGet(`https://amfphp.indavideo.hu/SYm0json.php/player.playerHandler.getVideoData/${id}`);
          if (!res || res.status !== 200) return { title: "", urls: [] };
          try {
            const video = (JSON.parse(res.text) || {}).data || {};
            let files = [].concat(video.video_files || [], video.video_file ? [video.video_file] : []);
            files = [...new Set(files.filter(Boolean))];
            const urls = files.map((f) => {
              const h = (f.match(/\.(\d{3,4})\.mp4/) || [])[1];
              const token = video.filesh && h ? video.filesh[h] : null;
              return token ? `${f}${f.includes("?") ? "&" : "?"}token=${token}` : f;
            });
            return { title: video.title || "", urls };
          } catch (_) {
            return { title: "", urls: [] };
          }
        });
      }
      function resolveVoe(url, referer) {
        return __async(this, null, function* () {
          let page = yield httpGet(url, { headers: { referer: referer || "https://voe.sx/" }, timeout: 12e3 });
          if (!page) return { title: "", urls: [] };
          const mirror = (page.text.match(/window\.location\.href\s*=\s*'([^']+\/e\/[^']+)'/) || [])[1];
          if (mirror && !page.text.includes("application/json")) {
            page = null;
            for (let attempt = 0; attempt < 2 && !page; attempt++) {
              page = yield httpGet(mirror, { headers: { referer: url }, timeout: 12e3 });
              if (page && !page.text.includes("application/json")) page = null;
            }
            if (!page) return { title: "", urls: [] };
          }
          return parseVoePage(page.text);
        });
      }
      function parseVoePage(text) {
        const blobMatch = String(text || "").match(new RegExp('<script type="application\\/json">\\s*(\\[.*?\\])\\s*<\\/script>', "s"));
        if (!blobMatch) return { title: "", urls: directMedia(text) };
        try {
          let s = JSON.parse(blobMatch[1])[0];
          s = s.replace(/[a-zA-Z]/g, (c) => {
            const b = c <= "Z" ? 65 : 97;
            return String.fromCharCode((c.charCodeAt(0) - b + 13) % 26 + b);
          });
          for (const sep of ["@$", "^^", "~@", "%?", "*~", "!!", "#&"]) s = s.split(sep).join("_");
          s = s.replace(/_/g, "");
          const once = Buffer.from(s, "base64").toString("latin1");
          const shifted = [...once].map((c) => String.fromCharCode(c.charCodeAt(0) - 3)).join("");
          const cfg = JSON.parse(Buffer.from([...shifted].reverse().join(""), "base64").toString("utf8"));
          const urls = [];
          if (cfg.source) urls.push(cfg.source);
          for (const f of cfg.fallback || []) if (f.file) urls.push(f.file);
          return { title: cfg.title || "", urls };
        } catch (_) {
          return { title: "", urls: [] };
        }
      }
      function resolveEmbed(url, referer) {
        return __async(this, null, function* () {
          try {
            const u = new URL(url);
            const host = u.hostname.replace(/^www\./, "");
            if (host === "videa.hu" || host === "videakid.hu") {
              const code = u.searchParams.get("v") || (u.pathname.match(/\/player\/v\/([^/?]+)/) || [])[1];
              if (code) return resolveVidea(code, referer);
            }
            if (host === "ok.ru" || host === "odnoklassniki.ru") {
              const id = (u.pathname.match(/\/(?:videoembed|video)\/(\d+)/) || [])[1];
              if (id) return resolveOkRu(id, referer);
            }
            if (host.endsWith("indavideo.hu")) {
              const id = (u.pathname.match(/\/player\/video\/([\da-f]+)/i) || [])[1] || u.searchParams.get("vID") || u.searchParams.get("vid");
              if (id) return resolveIndavideo(id);
            }
            if (host === "voe.sx" || /\/e\/[a-z0-9]{8,}$/i.test(u.pathname)) {
              return resolveVoe(url, referer);
            }
            const page = yield httpGet(url, { headers: { referer: referer || url } });
            if (!page) return { title: "", urls: [] };
            const title = stripTags((page.text.match(/<title>([^<]*)<\/title>/i) || [])[1] || "");
            const nested = iframeSrcs(page.text, url).filter((x) => x !== url);
            for (const n of nested.slice(0, 3)) {
              const r = yield resolveEmbed(n, url);
              if (r.urls.length) return r;
            }
            return { title, urls: directMedia(page.text) };
          } catch (_) {
            return { title: "", urls: [] };
          }
        });
      }
      var BASE = "https://www.sorozatok.net";
      var SOURCE_NAME = "Sorozatok.net";
      function makeJar() {
        const jar = /* @__PURE__ */ new Map();
        return {
          header() {
            return [...jar.entries()].map(([k, v]) => `${k}=${v}`).join("; ");
          },
          store(headers) {
            const list = typeof headers.getSetCookie === "function" ? headers.getSetCookie() : [];
            for (const c of list) {
              const pair = c.split(";")[0];
              const i = pair.indexOf("=");
              if (i > 0) jar.set(pair.slice(0, i).trim(), pair.slice(i + 1).trim());
            }
          }
        };
      }
      function getWithJar(url, jar, referer) {
        return __async(this, null, function* () {
          const headers = {};
          if (jar.header()) headers.cookie = jar.header();
          if (referer) headers.referer = referer;
          const res = yield httpGet(url, { headers, timeout: 12e3 });
          if (res) jar.store(res.headers);
          return res;
        });
      }
      function unpackScripts(html) {
        const out = [];
        const alphabet = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ+/";
        const convert = (d, e, f) => {
          const h = alphabet.slice(0, e), i2 = alphabet.slice(0, f);
          let j = d.split("").reverse().reduce((a, b, c) => h.indexOf(b) !== -1 ? a + h.indexOf(b) * Math.pow(e, c) : a, 0);
          let k = "";
          while (j > 0) {
            k = i2[j % f] + k;
            j = (j - j % f) / f;
          }
          return k || "0";
        };
        for (const m of String(html || "").matchAll(/\}\("([A-Za-z0-9]+)",(\d+),"([^"]+)",(\d+),(\d+),(\d+)\)/g)) {
          const [, payload, , dict, offset, base] = m;
          let r = "";
          for (let i = 0; i < payload.length; i++) {
            let s = "";
            while (i < payload.length && payload[i] !== dict[+base]) {
              s += payload[i];
              i++;
            }
            for (let j = 0; j < dict.length; j++) s = s.split(dict[j]).join(String(j));
            r += String.fromCharCode(parseInt(convert(s, +base, 10), 10) - +offset);
          }
          try {
            out.push(decodeURIComponent(escape(r)));
          } catch (_) {
            out.push(r);
          }
        }
        return out.join("\n");
      }
      function resolveGoPage(goUrl, jar, referer) {
        return __async(this, null, function* () {
          const goPage = yield getWithJar(goUrl, jar, referer);
          if (!goPage) return [];
          const unpacked = unpackScripts(goPage.text);
          const playMatch = (unpacked + goPage.text).match(/https?:\/\/[^\s"'<>]*videoplayback\.php\?hash=[a-f0-9]+/i) || (unpacked + goPage.text).match(/setAttribute\(["']src["'],\s*["']([^"']+)["']\)/i);
          if (!playMatch) return [];
          const playUrl = playMatch[1] && playMatch[1].startsWith("http") ? playMatch[1] : playMatch[0];
          const playPage = yield getWithJar(playUrl, jar, goPage.url);
          if (!playPage) return [];
          if (playPage.text.includes("application/json")) return parseVoePage(playPage.text).urls;
          const finalUrl = playPage.url;
          if (/voe\.sx|\/e\/[a-z0-9]{8,}$/i.test(finalUrl)) {
            return (yield resolveVoe(finalUrl, playUrl)).urls;
          }
          const r = yield resolveEmbed(finalUrl, playUrl);
          return r.urls.length ? r.urls : directMedia(playPage.text);
        });
      }
      function resolveEpisodeFast(id, key) {
        return __async(this, null, function* () {
          const jar = makeJar();
          return resolveGoPage(`https://sorozatok.net/go.php?id=${encodeURIComponent(id)}&key=${encodeURIComponent(key)}`, jar, BASE + "/");
        });
      }
      function resolveEpisode(watchUrl) {
        return __async(this, null, function* () {
          const jar = makeJar();
          const watch = yield getWithJar(watchUrl, jar, BASE + "/");
          if (!watch || watch.status !== 200) return [];
          const embeds = iframeSrcs(watch.text, watchUrl);
          const urls = [];
          for (const embed of embeds.slice(0, 2)) {
            const embedPage = yield getWithJar(embed, jar, watchUrl);
            if (!embedPage) continue;
            for (const inner of iframeSrcs(embedPage.text, embed)) {
              const r = yield resolveEmbed(inner, embed);
              urls.push(...r.urls);
            }
            if (urls.length) continue;
            const goMatch = embedPage.text.match(/href=["']([^"']*go\.php[^"']*)["']/i);
            if (!goMatch) continue;
            const goUrl = new URL(decodeEntities(goMatch[1]), embed).href;
            urls.push(...yield resolveGoPage(goUrl, jar, embed));
          }
          return [...new Set(urls)];
        });
      }
      var indexCache = { at: 0, shows: null, promise: null };
      function loadIndex() {
        if (indexCache.shows && Date.now() - indexCache.at < 12 * 36e5) return Promise.resolve(indexCache.shows);
        if (!indexCache.promise) {
          indexCache.promise = (() => __async(null, null, function* () {
            const index = yield httpGet(`${BASE}/api/search.json`, { timeout: 12e3 });
            if (!index || index.status !== 200) {
              indexCache.promise = null;
              return null;
            }
            let shows;
            try {
              shows = JSON.parse(index.text);
            } catch (_) {
              indexCache.promise = null;
              return null;
            }
            indexCache = { at: Date.now(), shows, promise: null };
            return shows;
          }))().catch(() => {
            indexCache.promise = null;
            return null;
          });
        }
        return indexCache.promise;
      }
      if (typeof process !== "undefined" && process.versions && process.versions.node) {
        loadIndex();
      }
      var channelCache = /* @__PURE__ */ new Map();
      function channelPage(url) {
        return __async(this, null, function* () {
          const hit = channelCache.get(url);
          if (hit && Date.now() - hit.at < 6 * 36e5) return hit.text;
          const channel = yield httpGet(url, { timeout: 12e3 });
          if (!channel || channel.status !== 200) return null;
          channelCache.set(url, { at: Date.now(), text: channel.text });
          return channel.text;
        });
      }
      function scrapeSorozatokNet(meta) {
        return __async(this, null, function* () {
          try {
            if (!meta || meta.type !== "series" || !meta.hungarianTitle && !meta.englishTitle) return [];
            const shows = yield loadIndex();
            if (!shows) return [];
            const matches = shows.filter((s) => {
              const nameOk = titleMatches(decodeEntities(s.cat_name || ""), meta) || titleMatches(decodeEntities(s.cat_eng || ""), meta);
              if (!nameOk) return false;
              if (meta.year && s.year && String(s.year) !== String(meta.year)) return false;
              return true;
            });
            const results = [];
            for (const show of matches.slice(0, 3)) {
              const channelText = yield channelPage(`${BASE}/${show.url}-online`);
              if (!channelText) continue;
              const epRe = new RegExp(`(?:^|\\s)${meta.season}\\.\\s*\xC9vad\\s+${meta.episode}\\.\\s*Epiz\xF3d`, "i");
              let watchUrl = null, epId = null, epKey = null;
              for (const m of channelText.matchAll(/<a([^>]+)>([\s\S]*?)<\/a>/gi)) {
                const attrs = m[1];
                const href = attrs.match(/href=["']([^"']*watch\.php\?v=([^"'&]+)[^"']*)["']/i) || [];
                if (!href[1]) continue;
                const titleAttr = decodeEntities((attrs.match(/title=["']([^"']*)["']/i) || [])[1] || "");
                if (!epRe.test(titleAttr) && !epRe.test(stripTags(m[2]))) continue;
                watchUrl = new URL(decodeEntities(href[1]), BASE).href;
                epKey = decodeEntities(href[2]);
                epId = (attrs.match(/data-id=["'](\d+)["']/) || [])[1] || null;
                if (epId) break;
              }
              if (!watchUrl) continue;
              let urls = [];
              if (epId && epKey) urls = yield resolveEpisodeFast(epId, epKey).catch(() => []);
              if (!urls.length) urls = yield resolveEpisode(watchUrl);
              const foundTitle = decodeEntities(show.cat_name || meta.hungarianTitle || "");
              for (const url of urls.slice(0, 3)) {
                results.push({ url, name: SOURCE_NAME, title: displayTitle(meta, foundTitle) });
              }
              if (results.length) break;
            }
            return dedupe(results);
          } catch (_) {
            return [];
          }
        });
      }
      function dedupe(list) {
        const seen = /* @__PURE__ */ new Set();
        return list.filter((x) => x.url && !seen.has(x.url) && seen.add(x.url));
      }
      module.exports = { scrapeSorozatokNet };
    }
  });

  // src/scrapers/_common.js
  var require_common = __commonJS({
    "src/scrapers/_common.js"(exports, module) {
      "use strict";
      var { resolveEmbed } = require_wp_embed();
      var UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36";
      function makeJar() {
        return /* @__PURE__ */ new Map();
      }
      function jarHeader(jar) {
        return [...jar.entries()].map(([k, v]) => `${k}=${v}`).join("; ");
      }
      function fetchPage(_0) {
        return __async(this, arguments, function* (url, { jar, method = "GET", body, headers = {}, timeoutMs = 7e3, redirect = "follow" } = {}) {
          const ctrl = new AbortController();
          const timer = setTimeout(() => ctrl.abort(), timeoutMs);
          try {
            const h = __spreadValues({
              "User-Agent": UA,
              Accept: "text/html,application/xhtml+xml,application/json,*/*",
              "Accept-Language": "hu-HU,hu;q=0.9,en;q=0.5"
            }, headers);
            if (jar && jar.size) h.Cookie = jarHeader(jar);
            const res = yield fetch(url, { method, body, headers: h, redirect, signal: ctrl.signal });
            if (jar && typeof res.headers.getSetCookie === "function") {
              for (const sc of res.headers.getSetCookie()) {
                const pair = sc.split(";")[0];
                const eq = pair.indexOf("=");
                if (eq > 0) jar.set(pair.slice(0, eq).trim(), pair.slice(eq + 1).trim());
              }
            }
            const text = yield res.text();
            return { status: res.status, text, url: res.url, headers: res.headers };
          } catch (e) {
            return null;
          } finally {
            clearTimeout(timer);
          }
        });
      }
      function decodeEntities(s) {
        return String(s || "").replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10))).replace(/&quot;/g, '"').replace(/&apos;|&#0?39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");
      }
      function stripTags(s) {
        return decodeEntities(String(s || "").replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();
      }
      function norm(s) {
        return decodeEntities(String(s || "")).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");
      }
      var FILLER = /* @__PURE__ */ new Set([
        "teljes",
        "online",
        "film",
        "filmek",
        "sorozat",
        "sorozatok",
        "magyarul",
        "magyar",
        "szinkronos",
        "szinkronnal",
        "szinkron",
        "feliratos",
        "felirattal",
        "felirat",
        "hd",
        "fhd",
        "uhd",
        "4k",
        "1080p",
        "720p",
        "480p",
        "360p",
        "ingyen",
        "nezd",
        "meg",
        "letoltes",
        "evad",
        "resz",
        "epizod",
        "season",
        "episode",
        "part",
        "felvonas"
      ]);
      function parseTitle(raw) {
        const title = decodeEntities(String(raw || "")).trim();
        const n = norm(title);
        let season = null;
        let episode = null;
        let m = n.match(/\bs(\d{1,2})\s*e(\d{1,3})\b/) || n.match(/\b(\d{1,2})x(\d{1,3})\b/);
        if (m) {
          season = parseInt(m[1], 10);
          episode = parseInt(m[2], 10);
        }
        if (season === null) {
          m = n.match(/\b(\d{1,2})\s*evad\b/);
          if (m) season = parseInt(m[1], 10);
        }
        if (episode === null) {
          m = n.match(/\b(\d{1,3})\s*(?:resz|epizod)\b/);
          if (m) episode = parseInt(m[1], 10);
        }
        const yearMatch = n.match(/\b(19\d{2}|20\d{2})\b/);
        const year = yearMatch ? parseInt(yearMatch[1], 10) : null;
        const core = n.replace(/\bs\d{1,2}\s*e\d{1,3}\b/g, " ").replace(/\b\d{1,2}x\d{1,3}\b/g, " ").replace(/\b\d{1,2}\s*evad\b/g, " ").replace(/\b\d{1,3}\s*(?:resz|epizod)\b/g, " ").replace(/\b(?:19|20)\d{2}\b/g, " ").split(" ").filter((w) => w && !FILLER.has(w)).join(" ").trim();
        return { title, core, season, episode, year };
      }
      function wantedCores(meta) {
        const out = [];
        for (const t of [meta.hungarianTitle, meta.englishTitle]) {
          const c = parseTitle(t).core;
          if (c && !out.includes(c)) out.push(c);
        }
        return out;
      }
      function candidateMatches(meta, rawTitle, altTitle) {
        const wanted = wantedCores(meta);
        for (const raw of [rawTitle, altTitle]) {
          if (!raw) continue;
          const p = parseTitle(raw);
          if (!p.core || !wanted.includes(p.core)) continue;
          if (meta.type === "series") {
            if (p.season !== null && Number(meta.season) && p.season !== Number(meta.season)) continue;
            if (p.episode !== null && Number(meta.episode) && p.episode !== Number(meta.episode)) continue;
          } else if (p.year && meta.year && Math.abs(p.year - Number(meta.year)) > 1) {
            continue;
          }
          return p;
        }
        return null;
      }
      var EMBED_HOST_RE = /(videa\.hu|videakid\.hu|indavideo\.hu|ok\.ru|voe\.|vidoza|streamwish|filemoon|dood|mixdrop|vidmoly|upstream|uqload|streamtape|fembed|supervideo|netu|hqq|vk\.com|vkvideo|dailymotion|sendvid|rumble|mega\.nz)/i;
      function absUrl(url, base) {
        if (!url) return null;
        let u = decodeEntities(String(url)).trim().replace(/\\\//g, "/").replace(/\\u0026/g, "&");
        if (u.startsWith("//")) u = "https:" + u;
        try {
          return new URL(u, base).href;
        } catch (e) {
          return null;
        }
      }
      function extractEmbeds(html, base) {
        const out = [];
        const add = (u) => {
          const a = absUrl(u, base);
          if (a && EMBED_HOST_RE.test(a) && !out.includes(a)) out.push(a);
        };
        if (!html) return out;
        for (const m of html.matchAll(/<iframe\b[^>]*(?:src|data-src)="([^"]+)"/gi)) add(m[1]);
        for (const m of html.matchAll(/:url='([^']+)'/gi)) add(m[1].replace(/^"|"$/g, ""));
        for (const m of html.matchAll(/&quot;url&quot;:&quot;([^&]+?)&quot;/gi)) add(m[1]);
        for (const m of html.matchAll(/"url"\s*:\s*"(https?:[^"]+)"/gi)) add(m[1]);
        return out;
      }
      function resolveEmbedList(embeds, referer, limit = 4) {
        return __async(this, null, function* () {
          const out = [];
          const seen = /* @__PURE__ */ new Set();
          for (const embed of embeds.slice(0, limit)) {
            const stream = yield resolveEmbed(embed, referer).catch(() => null);
            if (!stream || seen.has(stream)) continue;
            seen.add(stream);
            let host = "";
            try {
              host = new URL(embed).hostname.replace(/^www\./, "");
            } catch (e) {
            }
            out.push({ stream, host });
          }
          return out;
        });
      }
      function toStreams(name, meta, displayTitle, resolved) {
        const year = meta.year ? String(meta.year).slice(0, 4) : null;
        let first = decodeEntities(displayTitle || meta.hungarianTitle || "").trim();
        if (year && meta.type !== "series" && !new RegExp(`\\b${year}\\b`).test(first)) {
          first = `${first} (${year})`;
        }
        return resolved.map(({ stream, host }) => ({
          url: stream,
          name,
          title: host ? `${first}
${host}` : first
        }));
      }
      module.exports = {
        UA,
        makeJar,
        fetchPage,
        decodeEntities,
        stripTags,
        norm,
        parseTitle,
        candidateMatches,
        extractEmbeds,
        resolveEmbedList,
        toStreams
      };
    }
  });

  // src/scrapers/mozikatalogus.js
  var require_mozikatalogus = __commonJS({
    "src/scrapers/mozikatalogus.js"(exports, module) {
      "use strict";
      var {
        makeJar,
        fetchPage,
        decodeEntities,
        candidateMatches,
        extractEmbeds,
        resolveEmbedList,
        toStreams
      } = require_common();
      var BASE = "https://mozikatalogus.hu";
      function quickSearch(jar, query) {
        return __async(this, null, function* () {
          const page = yield fetchPage(`${BASE}/filmlistaban-kereses`, {
            jar,
            method: "POST",
            body: JSON.stringify({ title: query }),
            headers: {
              "Content-Type": "application/json",
              "X-Requested-With": "XMLHttpRequest",
              "X-XSRF-TOKEN": decodeURIComponent(jar.get("XSRF-TOKEN") || ""),
              Referer: BASE + "/"
            }
          });
          if (!page || page.status !== 200) return [];
          try {
            const data = JSON.parse(page.text);
            return Array.isArray(data.films) ? data.films : [];
          } catch (e) {
            return [];
          }
        });
      }
      function rank(url) {
        if (url.includes("videa.hu")) return 0;
        if (url.includes("indavideo.hu")) return 1;
        if (url.includes("ok.ru")) return 3;
        return 2;
      }
      function scrapeMozikatalogus(meta) {
        return __async(this, null, function* () {
          try {
            const jar = makeJar();
            const home = yield fetchPage(BASE + "/", { jar });
            if (!home || home.status !== 200) return [];
            const queries = [meta.hungarianTitle, meta.englishTitle].filter((q, i, a) => q && a.indexOf(q) === i);
            let match = null;
            for (const q of queries) {
              const hits = yield quickSearch(jar, q);
              for (const hit of hits) {
                if (!hit.slug) continue;
                const parsed = candidateMatches(meta, hit.hungarian_title, hit.original_title);
                if (!parsed) continue;
                if (meta.type !== "series" && hit.release_date && meta.year && Math.abs(Number(hit.release_date) - Number(meta.year)) > 1) continue;
                match = { hit, parsed };
                break;
              }
              if (match) break;
            }
            if (!match) return [];
            const detailUrl = meta.type === "series" ? `${BASE}/film/${match.hit.slug}/${Number(meta.season) || 1}-evad/${Number(meta.episode) || 1}-resz` : `${BASE}/film/${match.hit.slug}`;
            const page = yield fetchPage(detailUrl, { jar, headers: { Referer: BASE + "/" } });
            if (!page || page.status !== 200) return [];
            const huEmbeds = [];
            for (const m of page.text.matchAll(/&quot;language&quot;:&quot;hu&quot;,&quot;url&quot;:&quot;([^&]+?)&quot;/gi)) {
              const u = decodeEntities(m[1]).replace(/\\\//g, "/");
              if (!huEmbeds.includes(u)) huEmbeds.push(u);
            }
            const embeds = [...huEmbeds, ...extractEmbeds(page.text, detailUrl)].filter((u, i, a) => a.indexOf(u) === i).sort((a, b) => rank(a) - rank(b));
            const resolved = yield resolveEmbedList(embeds, detailUrl, 4);
            const title = (match.hit.hungarian_title || meta.hungarianTitle || "").replace(/\s*-\s*(?:19|20)\d{2}$/, "");
            return toStreams("Mozikatal\xF3gus", meta, title, resolved);
          } catch (e) {
            return [];
          }
        });
      }
      module.exports = { scrapeMozikatalogus };
    }
  });

  // src/scrapers/filmi.js
  var require_filmi = __commonJS({
    "src/scrapers/filmi.js"(exports, module) {
      "use strict";
      var {
        fetchPage,
        stripTags,
        candidateMatches,
        extractEmbeds,
        resolveEmbedList,
        toStreams
      } = require_common();
      var BASE = "https://filmi.hu";
      function search(query) {
        return __async(this, null, function* () {
          const page = yield fetchPage(`${BASE}/?search=${encodeURIComponent(query)}`);
          if (!page || page.status !== 200) return [];
          const out = [];
          const seen = /* @__PURE__ */ new Set();
          for (const m of page.text.matchAll(new RegExp('href="(\\/video\\/\\d+)"[^>]*>(.*?)<\\/a>', "gs"))) {
            const title = stripTags(m[2]);
            if (!title || seen.has(m[1])) continue;
            seen.add(m[1]);
            out.push({ url: BASE + m[1], title });
          }
          return out;
        });
      }
      function scrapeFilmi(meta) {
        return __async(this, null, function* () {
          try {
            const queries = [meta.hungarianTitle, meta.englishTitle].filter((q, i, a) => q && a.indexOf(q) === i);
            const candidates = [];
            const seen = /* @__PURE__ */ new Set();
            for (const q of queries) {
              for (const hit of yield search(q)) {
                if (seen.has(hit.url)) continue;
                seen.add(hit.url);
                const parsed = candidateMatches(meta, hit.title);
                if (!parsed) continue;
                candidates.push(__spreadProps(__spreadValues({}, hit), { parsed }));
                if (candidates.length >= 3) break;
              }
              if (candidates.length) break;
            }
            const results = [];
            for (const cand of candidates) {
              const page = yield fetchPage(cand.url, { headers: { Referer: BASE + "/" } });
              if (!page || page.status !== 200) continue;
              const imdb = (page.text.match(/imdb\.com\/title\/(tt\d+)/) || [])[1];
              if (meta.imdbId && imdb && imdb !== meta.imdbId) continue;
              if (meta.type === "series") {
                const detailTitle = (page.text.match(/<title>([^<]*)<\/title>/) || [])[1] || "";
                const dp = candidateMatches(meta, detailTitle.replace(/\s+teljes sorozat.*$/i, ""));
                if (!dp || dp.episode !== Number(meta.episode) || dp.season !== null && dp.season !== Number(meta.season)) continue;
              }
              const year = (page.text.match(/"datePublished"\s*:\s*"(\d{4})"/) || [])[1];
              if (meta.type !== "series" && year && meta.year && Math.abs(Number(year) - Number(meta.year)) > 1) continue;
              const embeds = extractEmbeds(page.text, cand.url);
              const resolved = yield resolveEmbedList(embeds, cand.url, 3);
              results.push(...toStreams("Filmi.hu", meta, cand.parsed.title, resolved));
              if (results.length) break;
            }
            return results;
          } catch (e) {
            return [];
          }
        });
      }
      module.exports = { scrapeFilmi };
    }
  });

  // src/scrapers/onlinefilmekingyen.js
  var require_onlinefilmekingyen = __commonJS({
    "src/scrapers/onlinefilmekingyen.js"(exports, module) {
      "use strict";
      var {
        makeJar,
        fetchPage,
        decodeEntities,
        candidateMatches,
        resolveEmbedList,
        toStreams
      } = require_common();
      var BASE = "https://www.onlinefilmekingyen1.com";
      function search(query) {
        return __async(this, null, function* () {
          const page = yield fetchPage(
            `${BASE}/wp-json/wp/v2/search?search=${encodeURIComponent(query)}&per_page=30`
          );
          if (!page || page.status !== 200) return [];
          try {
            const data = JSON.parse(page.text);
            return Array.isArray(data) ? data : [];
          } catch (e) {
            return [];
          }
        });
      }
      function resolveHash(jar, hash, referer) {
        return __async(this, null, function* () {
          const goUrl = `${BASE}/wp-json/dbmovies/v1/sources/go/${hash}`;
          const boot = yield fetchPage(goUrl, { jar, headers: { Referer: referer } });
          if (!boot || boot.status !== 200) return null;
          const id = (boot.text.match(/fd\.append\('id',\s*"([^"]+)"\)/) || [])[1];
          const sig = (boot.text.match(/fd\.append\('sig',\s*"([^"]+)"\)/) || [])[1];
          const key = (boot.text.match(/var k = "([^"]+)"/) || [])[1];
          if (!id || !sig || !key) return null;
          const body = new URLSearchParams({ action: "wlv_resolve", id, sig }).toString();
          const res = yield fetchPage(`${BASE}/wp-admin/admin-ajax.php`, {
            jar,
            method: "POST",
            body,
            headers: { "Content-Type": "application/x-www-form-urlencoded", Referer: goUrl }
          });
          if (!res || res.status !== 200) return null;
          try {
            const data = JSON.parse(res.text);
            const p = data && data.data && data.data.p;
            if (!p) return null;
            const raw = Buffer.from(p, "base64");
            let out = "";
            for (let i = 0; i < raw.length; i++) {
              out += String.fromCharCode(raw[i] ^ key.charCodeAt(i % key.length));
            }
            return /^https?:\/\//.test(out.trim()) ? out.trim() : null;
          } catch (e) {
            return null;
          }
        });
      }
      function scrapeOnlineFilmekIngyen(meta) {
        return __async(this, null, function* () {
          try {
            const wantSubtype = meta.type === "series" ? "dbmvs-episodes" : "dbmvs-movies";
            const queries = [meta.hungarianTitle, meta.englishTitle].filter((q, i, a) => q && a.indexOf(q) === i);
            let match = null;
            for (const q of queries) {
              for (const hit of yield search(q)) {
                if (hit.subtype !== wantSubtype || !hit.url) continue;
                const title = decodeEntities(hit.title || "");
                const parsed = candidateMatches(meta, title);
                if (!parsed) continue;
                if (meta.type === "series" && (parsed.season !== Number(meta.season) || parsed.episode !== Number(meta.episode))) continue;
                match = { hit, parsed, title };
                break;
              }
              if (match) break;
            }
            if (!match) return [];
            const jar = makeJar();
            const page = yield fetchPage(match.hit.url, { jar, headers: { Referer: BASE + "/" } });
            if (!page || page.status !== 200) return [];
            const year = (page.text.match(/video:release_date" content="(\d{4})/) || [])[1];
            if (meta.type !== "series" && year && meta.year && Math.abs(Number(year) - Number(meta.year)) > 1) return [];
            const hashes = [...page.text.matchAll(/class="esd-item" data-hash="([a-f0-9]+)"/g)].map((m) => m[1]).filter((h, i, a) => a.indexOf(h) === i);
            if (!hashes.length) return [];
            yield fetchPage(`${BASE}/wp-admin/admin-ajax.php`, {
              jar,
              method: "POST",
              body: new URLSearchParams({ action: "wlv_ses" }).toString(),
              headers: { "Content-Type": "application/x-www-form-urlencoded", Referer: match.hit.url }
            });
            const embeds = [];
            for (const hash of hashes.slice(0, 3)) {
              const embed = yield resolveHash(jar, hash, match.hit.url);
              if (embed && !embeds.includes(embed)) embeds.push(embed);
            }
            const resolved = yield resolveEmbedList(embeds, match.hit.url, 3);
            return toStreams("OnlineFilmekIngyen", meta, match.title, resolved);
          } catch (e) {
            return [];
          }
        });
      }
      module.exports = { scrapeOnlineFilmekIngyen };
    }
  });

  // src/scrapers/sorozatcc.js
  var require_sorozatcc = __commonJS({
    "src/scrapers/sorozatcc.js"(exports, module) {
      "use strict";
      var {
        makeJar,
        fetchPage,
        decodeEntities,
        stripTags,
        candidateMatches,
        extractEmbeds,
        resolveEmbedList,
        toStreams
      } = require_common();
      var BASE = "https://sorozat.cc";
      function csrfOf(html) {
        return (html.match(/csrf-token" content="([^"]+)"/) || [])[1] || null;
      }
      function snapshotsOf(html) {
        return [...html.matchAll(/wire:snapshot="([^"]+)"/g)].map((m) => decodeEntities(m[1]));
      }
      function livewire(jar, csrf, referer, snapshot, updates, calls) {
        return __async(this, null, function* () {
          const page = yield fetchPage(`${BASE}/livewire/update`, {
            jar,
            method: "POST",
            body: JSON.stringify({ components: [{ snapshot, updates, calls }] }),
            headers: {
              "Content-Type": "application/json",
              "X-CSRF-TOKEN": csrf,
              "X-Livewire": "true",
              Referer: referer
            },
            timeoutMs: 9e3
          });
          if (!page || page.status !== 200) return null;
          try {
            const data = JSON.parse(page.text);
            const comp = data.components && data.components[0];
            return comp && comp.effects ? comp.effects.html || "" : null;
          } catch (e) {
            return null;
          }
        });
      }
      function search(jar, csrf, snapshot, query) {
        return __async(this, null, function* () {
          const html = yield livewire(
            jar,
            csrf,
            BASE + "/",
            snapshot,
            { searchkeyword: query },
            []
          );
          if (!html) return [];
          const out = [];
          const seen = /* @__PURE__ */ new Set();
          for (const m of html.matchAll(new RegExp('href="(\\/(?:film|sorozat)\\/\\d+\\/[^"]+)"[^>]*>(.*?)<\\/a>', "gs"))) {
            if (seen.has(m[1])) continue;
            seen.add(m[1]);
            out.push({ path: m[1], title: stripTags(m[2]) });
          }
          return out;
        });
      }
      function scrapeSorozatCc(meta) {
        return __async(this, null, function* () {
          try {
            const jar = makeJar();
            const home = yield fetchPage(BASE + "/", { jar });
            if (!home || home.status !== 200) return [];
            const csrf = csrfOf(home.text);
            const snapshot = snapshotsOf(home.text).find((s) => s.includes('"name":"search"'));
            if (!csrf || !snapshot) return [];
            const wantKind = meta.type === "series" ? "/sorozat/" : "/film/";
            const queries = [meta.hungarianTitle, meta.englishTitle].filter((q, i, a) => q && a.indexOf(q) === i);
            let match = null;
            for (const q of queries) {
              for (const hit of yield search(jar, csrf, snapshot, q)) {
                if (!hit.path.startsWith(wantKind)) continue;
                const cleanTitle = hit.title.replace(/\s+((?:19|20)\d{2})\s+\d+(?:\.\d+)?$/, " $1");
                const parsed = candidateMatches(meta, cleanTitle);
                if (!parsed) continue;
                match = { hit, parsed };
                break;
              }
              if (match) break;
            }
            if (!match) return [];
            if (meta.type !== "series") {
              const url = BASE + match.hit.path;
              const page2 = yield fetchPage(url, { jar, headers: { Referer: BASE + "/" } });
              if (!page2 || page2.status !== 200) return [];
              const imdb = (page2.text.match(/\b(tt\d{7,})\b/) || [])[1];
              if (meta.imdbId && imdb && imdb !== meta.imdbId) return [];
              const embeds2 = extractEmbeds(page2.text, url);
              const resolved2 = yield resolveEmbedList(embeds2, url, 3);
              return toStreams("Sorozat.cc", meta, match.parsed.title, resolved2);
            }
            const seasonUrl = `${BASE}${match.hit.path}/evad/${Number(meta.season) || 1}`;
            const page = yield fetchPage(seasonUrl, { jar, headers: { Referer: BASE + "/" } });
            if (!page || page.status !== 200) return [];
            const epMap = /* @__PURE__ */ new Map();
            for (const m of page.text.matchAll(/getLinks\((\d+),\s*(\d+),\s*\d+\)/g)) {
              epMap.set(parseInt(m[1], 10), m[2]);
            }
            const episodeId = epMap.get(Number(meta.episode) || 1);
            if (!episodeId) return [];
            const embedIds = [...page.text.matchAll(
              new RegExp(`setIframeUrl\\(${episodeId},\\s*(\\d+)\\)`, "g")
            )].map((m) => m[1]).filter((id, i, a) => a.indexOf(id) === i);
            if (!embedIds.length) return [];
            const pageCsrf = csrfOf(page.text) || csrf;
            const epSnapshot = snapshotsOf(page.text).find((s) => s.includes("series.episode-links"));
            if (!epSnapshot) return [];
            const embeds = [];
            for (const embedId of embedIds.slice(0, 2)) {
              const html = yield livewire(
                jar,
                pageCsrf,
                seasonUrl,
                epSnapshot,
                {},
                [{ path: "", method: "setIframeUrl", params: [Number(episodeId), Number(embedId)] }]
              );
              if (!html) continue;
              for (const embed of extractEmbeds(html, seasonUrl)) {
                if (!embeds.includes(embed)) embeds.push(embed);
              }
            }
            const resolved = yield resolveEmbedList(embeds, seasonUrl, 3);
            return toStreams("Sorozat.cc", meta, match.parsed.title, resolved);
          } catch (e) {
            return [];
          }
        });
      }
      module.exports = { scrapeSorozatCc };
    }
  });

  // plugin/src/sources.js
  var require_sources = __commonJS({
    "plugin/src/sources.js"(exports, module) {
      "use strict";
      var { makeWpScraper } = require_wp_embed();
      var SOURCES2 = [
        { id: "filmezek", name: "Filmezek", domain: "filmezek.com", timeout: 6e3, fn: require_filmezek().scrapeFilmezek },
        { id: "jobbmintatv", name: "JobbMintATV", domain: "jobbmintatv.pro", timeout: 6e3, fn: require_jobbmintatv().scrapeJobbMintATV },
        { id: "hdmozi", name: "HDMozi", domain: "hdmozi.hu", timeout: 6e3, fn: require_hdmozi().scrapeHDMozi },
        { id: "videa", name: "Videa", domain: "videa.hu", timeout: 6e3, fn: require_videa().scrapeVidea },
        { id: "indavideo", name: "Indavideo", domain: "indavideo.hu", timeout: 6e3, fn: require_indavideo().scrapeIndavideo },
        { id: "filmvilag2", name: "Filmvil\xE1g2", domain: "onlinefilmvilag2.eu", timeout: 6e3, fn: require_filmvilag().scrapeFilmvilag },
        { id: "mediaklikk", name: "M\xE9diaKlikk", domain: "mediaklikk.hu", timeout: 6e3, fn: require_mediaklikk().scrapeMediaKlikk },
        { id: "onlinefilmek", name: "OnlineFilmek", domain: "filmpont.hu", timeout: 6e3, fn: require_onlinefilmek().scrapeOnlineFilmek },
        { id: "mesefilm", name: "MeseFilm", domain: "mese-film.hu", timeout: 6e3, fn: require_mesefilm().scrapeMeseFilm },
        { id: "videakid", name: "Videakid", domain: "videakid.hu", timeout: 6e3, fn: require_videakid().scrapeVideakid },
        { id: "cinenuovo", name: "CineNuovo", domain: "cinenuovo.hu", timeout: 6e3, fn: makeWpScraper({ base: "https://www.cinenuovo.hu", name: "CineNuovo", sourceId: "cinenuovo" }) },
        { id: "filmeksorozatok", name: "FilmekSorozatok", domain: "filmeksorozatok.hu", timeout: 6e3, fn: makeWpScraper({ base: "https://filmeksorozatok.hu", name: "FilmekSorozatok", sourceId: "filmeksorozatok" }) },
        { id: "sorozatoknet", name: "Sorozatok.net", domain: "sorozatok.net", timeout: 6e3, fn: require_sorozatok_net().scrapeSorozatokNet },
        { id: "mozikatalogus", name: "Mozikatal\xF3gus", domain: "mozikatalogus.hu", timeout: 6e3, fn: require_mozikatalogus().scrapeMozikatalogus },
        { id: "filmi", name: "Filmi.hu", domain: "filmi.hu", timeout: 6e3, fn: require_filmi().scrapeFilmi },
        { id: "onlinefilmekingyen", name: "OnlineFilmekIngyen", domain: "onlinefilmekingyen1.com", timeout: 6e3, fn: require_onlinefilmekingyen().scrapeOnlineFilmekIngyen },
        { id: "sorozatcc", name: "Sorozat.cc", domain: "sorozat.cc", timeout: 6e3, fn: require_sorozatcc().scrapeSorozatCc }
      ];
      module.exports = { SOURCES: SOURCES2 };
    }
  });

  // plugin/.entries/magyar-addon-osszes.js
  var { makeProvider, publish } = require_provider();
  var { SOURCES } = require_sources();
  publish(makeProvider(SOURCES));
})();
