'use strict';
/*
 * Környezeti pótlások a Nuvio bővítmény-futtatójához (QuickJS/Hermes).
 * A forrásmodulok a szerveres változattal közösek, ezért néhány
 * Node/web API-t itt pótolunk, ha a futtató nem adja őket:
 * Buffer (base64/utf8/latin1), URL, URLSearchParams, TextDecoder,
 * AbortController/AbortSignal.timeout, időzítők, atob/btoa, matchAll, flat stb.
 * Saját megvalósítás.
 */

var root = typeof globalThis !== 'undefined' ? globalThis : this;

// --- Időzítők --------------------------------------------------------------
// A Nuvio TV-s QuickJS futtatója nem ad setTimeout/clearTimeout
// függvényeket (mobilon/PC-n a React Native futtató adja őket).
// A közös forrásmodulok és a metaadat-feloldás minden kérés előtt
// időzítőt indítanak megszakításhoz: pótlás nélkül az első ilyen
// hívás ReferenceError-t dob, a keresés még az első hálózati kérés
// előtt üres eredménnyel tér vissza. Valódi időzítést itt nem tudunk
// pótolni, ezért a pótlás nem hív vissza: a kérés a natív fetch
// saját korlátjával fut végig, a keresési keretet a provider a
// források között, eltelt idő alapján ellenőrzi.
if (typeof root.setTimeout !== 'function') {
  root.setTimeout = function () { return 0; };
}
if (typeof root.clearTimeout !== 'function') {
  root.clearTimeout = function () {};
}
if (typeof root.setInterval !== 'function') {
  root.setInterval = function () { return 0; };
}
if (typeof root.clearInterval !== 'function') {
  root.clearInterval = function () {};
}

// --- base64 / utf8 segédek -------------------------------------------------
var B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
var B64REV = {};
for (var bi = 0; bi < B64.length; bi++) B64REV[B64[bi]] = bi;

function base64ToBytes(str) {
  var s = String(str || '').replace(/[^A-Za-z0-9+/=]/g, '');
  var out = [];
  for (var i = 0; i < s.length; i += 4) {
    var a = B64REV[s[i]] || 0;
    var b = B64REV[s[i + 1]] || 0;
    var c = s[i + 2] === '=' || s[i + 2] === undefined ? -1 : B64REV[s[i + 2]];
    var d = s[i + 3] === '=' || s[i + 3] === undefined ? -1 : B64REV[s[i + 3]];
    out.push(((a << 2) | (b >> 4)) & 0xff);
    if (c >= 0) out.push((((b & 15) << 4) | (c >> 2)) & 0xff);
    if (d >= 0) out.push((((c & 3) << 6) | d) & 0xff);
  }
  return out;
}

function bytesToBase64(bytes) {
  var out = '';
  for (var i = 0; i < bytes.length; i += 3) {
    var a = bytes[i];
    var b = i + 1 < bytes.length ? bytes[i + 1] : -1;
    var c = i + 2 < bytes.length ? bytes[i + 2] : -1;
    out += B64[a >> 2] + B64[((a & 3) << 4) | (b < 0 ? 0 : b >> 4)];
    out += b < 0 ? '=' : B64[((b & 15) << 2) | (c < 0 ? 0 : c >> 6)];
    out += c < 0 ? '=' : B64[c & 63];
  }
  return out;
}

function utf8ToBytes(str) {
  var out = [];
  var s = String(str || '');
  for (var i = 0; i < s.length; i++) {
    var cp = s.codePointAt ? s.codePointAt(i) : s.charCodeAt(i);
    if (cp > 0xffff) i++;
    if (cp < 0x80) out.push(cp);
    else if (cp < 0x800) out.push(0xc0 | (cp >> 6), 0x80 | (cp & 63));
    else if (cp < 0x10000) out.push(0xe0 | (cp >> 12), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
    else out.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 63), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
  }
  return out;
}

function bytesToUtf8(bytes) {
  var out = '';
  var i = 0;
  while (i < bytes.length) {
    var a = bytes[i];
    var cp;
    var len;
    if (a < 0x80) { cp = a; len = 1; }
    else if ((a & 0xe0) === 0xc0) { cp = a & 31; len = 2; }
    else if ((a & 0xf0) === 0xe0) { cp = a & 15; len = 3; }
    else if ((a & 0xf8) === 0xf0) { cp = a & 7; len = 4; }
    else { cp = 0xfffd; len = 1; }
    if (len > 1) {
      var ok = i + len <= bytes.length;
      for (var j = 1; ok && j < len; j++) {
        if ((bytes[i + j] & 0xc0) !== 0x80) ok = false;
        else cp = (cp << 6) | (bytes[i + j] & 63);
      }
      if (!ok) { cp = 0xfffd; len = 1; }
    }
    out += String.fromCodePoint ? String.fromCodePoint(cp) : String.fromCharCode(cp);
    i += len;
  }
  return out;
}

// windows-1250 felső tartomány (0x80-0xFF) Unicode kódpontjai
var CP1250_HIGH = [
  0x20ac, 0x0081, 0x201a, 0x0083, 0x201e, 0x2026, 0x2020, 0x2021,
  0x0088, 0x2030, 0x0160, 0x2039, 0x015a, 0x0164, 0x017d, 0x0179,
  0x0090, 0x2018, 0x2019, 0x201c, 0x201d, 0x2022, 0x2013, 0x2014,
  0x0098, 0x2122, 0x0161, 0x203a, 0x015b, 0x0165, 0x017e, 0x017a,
  0x00a0, 0x02c7, 0x02d8, 0x0141, 0x00a4, 0x0104, 0x00a6, 0x00a7,
  0x00a8, 0x00a9, 0x015e, 0x00ab, 0x00ac, 0x00ad, 0x00ae, 0x017b,
  0x00b0, 0x00b1, 0x02db, 0x0142, 0x00b4, 0x00b5, 0x00b6, 0x00b7,
  0x00b8, 0x0105, 0x015f, 0x00bb, 0x013d, 0x02dd, 0x013e, 0x017c,
  0x0154, 0x00c1, 0x00c2, 0x0102, 0x00c4, 0x0139, 0x0106, 0x00c7,
  0x010c, 0x00c9, 0x0118, 0x00cb, 0x011a, 0x00cd, 0x00ce, 0x010e,
  0x0110, 0x0143, 0x0147, 0x00d3, 0x00d4, 0x0150, 0x00d6, 0x00d7,
  0x0158, 0x016e, 0x00da, 0x0170, 0x00dc, 0x00dd, 0x0162, 0x00df,
  0x0155, 0x00e1, 0x00e2, 0x0103, 0x00e4, 0x013a, 0x0107, 0x00e7,
  0x010d, 0x00e9, 0x0119, 0x00eb, 0x011b, 0x00ed, 0x00ee, 0x010f,
  0x0111, 0x0144, 0x0148, 0x00f3, 0x00f4, 0x0151, 0x00f6, 0x00f7,
  0x0159, 0x016f, 0x00fa, 0x0171, 0x00fc, 0x00fd, 0x0163, 0x02d9,
];

function bytesToCp1250(bytes) {
  var out = '';
  for (var i = 0; i < bytes.length; i++) {
    var b = bytes[i];
    out += String.fromCharCode(b < 0x80 ? b : CP1250_HIGH[b - 0x80]);
  }
  return out;
}

// --- Buffer pótlás ---------------------------------------------------------
function ShimBuffer(bytes) {
  var arr = bytes || [];
  for (var i = 0; i < arr.length; i++) this[i] = arr[i] & 0xff;
  this.length = arr.length;
}
ShimBuffer.prototype.toString = function (encoding) {
  var bytes = [];
  for (var i = 0; i < this.length; i++) bytes.push(this[i] & 0xff);
  var enc = String(encoding || 'utf8').toLowerCase();
  if (enc === 'base64') return bytesToBase64(bytes);
  if (enc === 'latin1' || enc === 'binary') {
    return bytes.map(function (b) { return String.fromCharCode(b); }).join('');
  }
  return bytesToUtf8(bytes);
};
ShimBuffer.from = function (input, encoding) {
  if (typeof input === 'string') {
    var enc = String(encoding || 'utf8').toLowerCase();
    if (enc === 'base64') return new ShimBuffer(base64ToBytes(input));
    if (enc === 'latin1' || enc === 'binary') {
      var out = [];
      for (var i = 0; i < input.length; i++) out.push(input.charCodeAt(i) & 0xff);
      return new ShimBuffer(out);
    }
    return new ShimBuffer(utf8ToBytes(input));
  }
  if (input && typeof input.length === 'number') {
    var bytes = [];
    for (var j = 0; j < input.length; j++) bytes.push(input[j] & 0xff);
    return new ShimBuffer(bytes);
  }
  return new ShimBuffer([]);
};
ShimBuffer.alloc = function (n) {
  var bytes = [];
  for (var i = 0; i < n; i++) bytes.push(0);
  return new ShimBuffer(bytes);
};
ShimBuffer.isBuffer = function (x) { return x instanceof ShimBuffer; };

try { root.Buffer = ShimBuffer; } catch (e) { /* csak olvasható */ }

// --- atob / btoa -----------------------------------------------------------
if (typeof root.atob === 'undefined') {
  root.atob = function (s) {
    return base64ToBytes(s).map(function (b) { return String.fromCharCode(b); }).join('');
  };
}
if (typeof root.btoa === 'undefined') {
  root.btoa = function (s) {
    var bytes = [];
    for (var i = 0; i < String(s).length; i++) bytes.push(String(s).charCodeAt(i) & 0xff);
    return bytesToBase64(bytes);
  };
}

// --- TextDecoder -----------------------------------------------------------
// A futtató saját változata a windows-1250 címkét nem feltétlenül
// kezeli, ezért a sajátunkat tesszük a helyére, ha írható.
try {
  root.TextDecoder = function (label) { this.encoding = String(label || 'utf-8').toLowerCase(); };
  root.TextDecoder.prototype.decode = function (input) {
    var bytes;
    if (!input) bytes = [];
    else if (typeof Uint8Array !== 'undefined' && input instanceof ArrayBuffer) bytes = Array.prototype.slice.call(new Uint8Array(input));
    else if (typeof input.length === 'number') bytes = Array.prototype.slice.call(input);
    else bytes = [];
    if (this.encoding.indexOf('1250') >= 0 || this.encoding.indexOf('8859') >= 0) return bytesToCp1250(bytes);
    return bytesToUtf8(bytes);
  };
} catch (e) { /* csak olvasható, marad a futtató változata */ }

// --- AbortController / AbortSignal ----------------------------------------
if (typeof root.AbortController === 'undefined') {
  root.AbortController = function () {
    this.signal = { aborted: false, _listeners: [] };
    this.signal.addEventListener = function (type, fn) {
      if (type === 'abort') this._listeners.push(fn);
    };
    this.signal.removeEventListener = function () {};
  };
  root.AbortController.prototype.abort = function () {
    this.signal.aborted = true;
    var listeners = this.signal._listeners || [];
    for (var i = 0; i < listeners.length; i++) {
      try { listeners[i](); } catch (e) { /* figyelmen kívül */ }
    }
  };
}
if (typeof root.AbortSignal === 'undefined') root.AbortSignal = {};
if (typeof root.AbortSignal.timeout !== 'function') {
  root.AbortSignal.timeout = function (ms) {
    var ctrl = new root.AbortController();
    if (typeof setTimeout === 'function') setTimeout(function () { ctrl.abort(); }, ms);
    return ctrl.signal;
  };
}

// --- URLSearchParams -------------------------------------------------------
function ShimSearchParams(init) {
  this._pairs = [];
  if (!init) return;
  if (typeof init === 'string') {
    var s = init.replace(/^\?/, '');
    if (!s) return;
    var parts = s.split('&');
    for (var i = 0; i < parts.length; i++) {
      if (!parts[i]) continue;
      var eq = parts[i].indexOf('=');
      var k = eq < 0 ? parts[i] : parts[i].slice(0, eq);
      var v = eq < 0 ? '' : parts[i].slice(eq + 1);
      this._pairs.push([decodeURIComponent(k.replace(/\+/g, ' ')), decodeURIComponent(v.replace(/\+/g, ' '))]);
    }
  } else if (init instanceof ShimSearchParams) {
    this._pairs = init._pairs.slice();
  } else if (Array.isArray(init)) {
    for (var ai = 0; ai < init.length; ai++) {
      if (init[ai]) this._pairs.push([String(init[ai][0]), String(init[ai][1] == null ? '' : init[ai][1])]);
    }
  } else if (typeof init.toString === 'function' && init._params) {
    // A Nuvio saját URLSearchParams változata: a toString adja vissza
    // a párokat, az Object.keys csak a belső _params mezőt látná.
    return new ShimSearchParams(String(init));
  } else if (typeof init === 'object') {
    for (var key in init) {
      if (Object.prototype.hasOwnProperty.call(init, key)) this._pairs.push([key, String(init[key])]);
    }
  }
}
ShimSearchParams.prototype.get = function (k) {
  for (var i = 0; i < this._pairs.length; i++) if (this._pairs[i][0] === k) return this._pairs[i][1];
  return null;
};
ShimSearchParams.prototype.has = function (k) { return this.get(k) !== null; };
ShimSearchParams.prototype.set = function (k, v) {
  var found = false;
  var out = [];
  for (var i = 0; i < this._pairs.length; i++) {
    if (this._pairs[i][0] === k) {
      if (!found) { out.push([k, String(v)]); found = true; }
    } else out.push(this._pairs[i]);
  }
  if (!found) out.push([k, String(v)]);
  this._pairs = out;
};
ShimSearchParams.prototype.append = function (k, v) { this._pairs.push([k, String(v)]); };
ShimSearchParams.prototype.delete = function (k) {
  this._pairs = this._pairs.filter(function (p) { return p[0] !== k; });
};
ShimSearchParams.prototype.toString = function () {
  return this._pairs.map(function (p) {
    return encodeURIComponent(p[0]) + '=' + encodeURIComponent(p[1]);
  }).join('&');
};
try { root.URLSearchParams = ShimSearchParams; } catch (e) { /* csak olvasható */ }

// --- URL -------------------------------------------------------------------
function resolveRelative(rel, base) {
  // rel: útvonal jellegű hivatkozás; base: abszolút URL részei
  if (rel.indexOf('//') === 0) return base.protocol + rel;
  if (rel.charAt(0) === '/') return base.origin + rel;
  if (rel.charAt(0) === '?') return base.origin + base.pathname + rel;
  if (rel.charAt(0) === '#') return base.origin + base.pathname + base.search + rel;
  var dir = base.pathname.replace(/[^/]*$/, '');
  var joined = dir + rel;
  // . és .. feloldása
  var segments = joined.split('/');
  var out = [];
  for (var i = 0; i < segments.length; i++) {
    var seg = segments[i];
    if (seg === '.') continue;
    if (seg === '..') { if (out.length > 1) out.pop(); continue; }
    out.push(seg);
  }
  return base.origin + out.join('/');
}

function ShimURL(input, base) {
  var raw = String(input || '').trim();
  var baseParts = null;
  if (base) baseParts = new ShimURL(base);
  if (!/^[a-z][a-z0-9+.-]*:/i.test(raw)) {
    if (!baseParts) throw new Error('Invalid URL: ' + raw);
    raw = resolveRelative(raw, baseParts);
  }
  var m = raw.match(/^([a-z][a-z0-9+.-]*:)\/\/([^/?#]*)([^?#]*)(\?[^#]*)?(#.*)?$/i);
  if (!m) throw new Error('Invalid URL: ' + raw);
  this.protocol = m[1].toLowerCase();
  this.host = m[2];
  this.hostname = m[2].split('@').pop().split(':')[0].toLowerCase();
  this.port = (m[2].match(/:(\d+)$/) || [])[1] || '';
  this.pathname = m[3] || '/';
  this.search = m[4] || '';
  this.hash = m[5] || '';
  this.origin = this.protocol + '//' + this.host;
  this.href = this.origin + this.pathname + this.search + this.hash;
  this.searchParams = new ShimSearchParams(this.search);
}
ShimURL.prototype.toString = function () { return this.href; };
try { root.URL = ShimURL; } catch (e) { /* csak olvasható */ }

// --- Egyéb ES-pótlások -----------------------------------------------------
if (!String.prototype.matchAll) {
  String.prototype.matchAll = function (regex) {
    var re = new RegExp(regex.source, regex.flags.indexOf('g') >= 0 ? regex.flags : regex.flags + 'g');
    var str = String(this);
    var out = [];
    var m;
    while ((m = re.exec(str)) !== null) {
      out.push(m);
      if (m[0] === '') re.lastIndex++;
    }
    return out;
  };
}
if (!String.prototype.replaceAll) {
  String.prototype.replaceAll = function (search, replacement) {
    return String(this).split(search).join(replacement);
  };
}
if (!Array.prototype.flat) {
  Array.prototype.flat = function (depth) {
    var d = depth === undefined ? 1 : depth;
    var out = [];
    var walk = function (arr, level) {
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
  Array.prototype.at = function (n) {
    var i = n < 0 ? this.length + n : n;
    return this[i];
  };
}
if (!Object.fromEntries) {
  Object.fromEntries = function (entries) {
    var out = {};
    entries.forEach(function (e) { out[e[0]] = e[1]; });
    return out;
  };
}
if (typeof Promise !== 'undefined' && !Promise.allSettled) {
  Promise.allSettled = function (promises) {
    return Promise.all(promises.map(function (p) {
      return Promise.resolve(p).then(
        function (value) { return { status: 'fulfilled', value: value }; },
        function (reason) { return { status: 'rejected', reason: reason }; }
      );
    }));
  };
}

// --- fetch válasz normalizálása -------------------------------------------
// A Nuvio futtató fetch-e eltérhet a webes változattól: a headers csak
// get() metódust ad (getSetCookie nélkül a süti-tároló üres marad, és
// a munkamenetet igénylő források nem adnak találatot), az abort jel
// a szinkron natív hívás alatt nem érvényesül. Pótoljuk a hiányzó
// részeket, a jelet pedig időkorlát-versennyel helyettesítjük.
if (typeof root.fetch === 'function' && !root.__magyarFetchWrapped) {
  var nativeFetch = root.fetch;
  root.__magyarFetchWrapped = true;
  root.fetch = function (url, options) {
    var requestUrl = String(url && url.href ? url.href : url);
    var opts = Object.assign({}, options || {});
    // Fejlécek sima objektummá: tömb/Headers alakot a natív híd
    // JSON.stringify-val üres objektummá alakítana.
    if (opts.headers && typeof opts.headers === 'object') {
      var plain = {};
      if (Array.isArray(opts.headers)) {
        opts.headers.forEach(function (pair) {
          if (pair) plain[String(pair[0])] = String(pair[1]);
        });
        opts.headers = plain;
      } else if (typeof opts.headers.forEach === 'function' && typeof opts.headers.get === 'function') {
        opts.headers.forEach(function (value, key) { plain[String(key)] = String(value); });
        opts.headers = plain;
      }
    }
    if (opts.body && typeof opts.body === 'object' && typeof opts.body.toString === 'function'
        && !(typeof ArrayBuffer !== 'undefined' && opts.body instanceof ArrayBuffer)
        && !(typeof ArrayBuffer !== 'undefined' && ArrayBuffer.isView(opts.body))) {
      opts.body = String(opts.body);
    }
    var signal = opts.signal || null;
    delete opts.signal;
    var result = Promise.resolve().then(function () { return nativeFetch(requestUrl, opts); });
    if (signal) {
      result = Promise.race([
        result,
        new Promise(function (_, reject) {
          if (signal.aborted) reject(new Error('aborted'));
          else if (typeof signal.addEventListener === 'function') {
            signal.addEventListener('abort', function () { reject(new Error('aborted')); });
          }
        }),
      ]);
    }
    return result.then(function (res) {
      if (!res || typeof res !== 'object') return res;
      try {
        if (!res.url) res.url = requestUrl;
      } catch (e) { /* csak olvasható */ }
      try {
        if (typeof res.ok === 'undefined' && typeof res.status === 'number') {
          res.ok = res.status >= 200 && res.status < 300;
        }
      } catch (e) { /* figyelmen kívül */ }
      try {
        var rawHeaders = res.headers || {};
        var headerGet = typeof rawHeaders.get === 'function'
          ? function (name) { return rawHeaders.get(name); }
          : function (name) {
              var lower = String(name).toLowerCase();
              for (var k in rawHeaders) {
                if (String(k).toLowerCase() === lower) return rawHeaders[k];
              }
              return null;
            };
        res.headers = {
          get: headerGet,
          has: function (name) { return headerGet(name) !== null; },
          getSetCookie: function () {
            var value = headerGet('set-cookie');
            if (!value) return [];
            if (Array.isArray(value)) return value;
            // Több süti vesszővel összefűzve érkezik; a lejárati
            // dátumban lévő vesszőt nem szabad elválasztónak venni.
            return String(value).split(/,\s*(?=[^;,=]+=[^;,]*)/).filter(Boolean);
          },
          forEach: function (fn) {
            if (typeof rawHeaders.forEach === 'function' && typeof rawHeaders.get === 'function') {
              rawHeaders.forEach(fn);
              return;
            }
            for (var k2 in rawHeaders) fn(rawHeaders[k2], k2);
          },
        };
      } catch (e) { /* figyelmen kívül */ }
      try {
        if (typeof res.text !== 'function' && typeof res.body === 'string') {
          var bodyText = res.body;
          res.text = function () { return Promise.resolve(bodyText); };
        }
        if (typeof res.json !== 'function' && typeof res.text === 'function') {
          var jsonTextFn = res.text.bind(res);
          res.json = function () {
            return jsonTextFn().then(function (t) { return t ? JSON.parse(t) : null; });
          };
        }
        if (typeof res.arrayBuffer !== 'function' && typeof res.text === 'function') {
          var textFn = res.text.bind(res);
          var cached = null;
          res.arrayBuffer = function () {
            if (!cached) {
              cached = textFn().then(function (t) {
                var bytes = utf8ToBytes(t);
                if (typeof Uint8Array !== 'undefined') return new Uint8Array(bytes).buffer;
                return bytes;
              });
            }
            return cached;
          };
        }
      } catch (e) { /* figyelmen kívül */ }
      return res;
    });
  };
}

module.exports = { ShimBuffer: ShimBuffer, ShimURL: ShimURL, ShimSearchParams: ShimSearchParams };
