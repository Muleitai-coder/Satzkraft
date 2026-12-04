var CACHE = "satzkraft-v0.41.3-berlin-neon";
var ASSETS = ["./vendor/jspdf.umd.min.js", "./vendor/LICENSE-jsPDF.txt", "./fonts/hanken-grotesk-pdf.ttf", "./fonts/OFL-Hanken-Grotesk.txt", "./index.html", "./js/progression.js", "./manifest.json", "./icon-192.png?v=berlin-neon-1", "./icon-512.png?v=berlin-neon-1", "./uebungen.json", "./fonts/hanken-grotesk-latin.woff2", "./fonts/jetbrains-mono-latin.woff2", "./programme/gym-ganzkoerper-beginner.json", "./programme/gym-ganzkoerper-fortgeschritten.json", "./programme/calisthenics-einstieg.json", "./programme/hybrid-gym-calisthenics.json", "./brand/logo-horizontal.svg", "./brand/logo-horizontal-acid.svg", "./brand/logo-horizontal-paper.svg", "./brand/symbol.svg", "./brand/symbol-acid.svg", "./brand/symbol-paper.svg", "./brand/symbol-small.svg", "./brand/symbol-small-acid.svg", "./brand/symbol-small-paper.svg", "./favicon.ico", "./favicon.svg", "./favicon-16.png", "./favicon-32.png", "./apple-touch-icon-180.png?v=berlin-neon-1"];
var APP_SCOPE = self.registration && self.registration.scope ? self.registration.scope : new URL("./", location.href).href;

function isAppNavigation(request) {
  var url = new URL(request.url);
  return url.href === new URL("./", APP_SCOPE).href || url.href === new URL("./index.html", APP_SCOPE).href;
}

function isCacheableAsset(request) {
  var href = new URL(request.url).href;
  return ASSETS.some(function (asset) { return new URL(asset, APP_SCOPE).href === href; });
}

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) { return c.addAll(ASSETS); }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) {
        return k !== CACHE && (k.indexOf("satzkraft-") === 0 || k.indexOf("trainings-block-") === 0);
      }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

function fetchWithTimeout(request, timeoutMs) {
  if (typeof AbortController !== "function") return fetch(request);
  var controller = new AbortController();
  var timeout = setTimeout(function () { controller.abort(); }, timeoutMs);
  return fetch(request, { signal: controller.signal }).then(function (response) {
    clearTimeout(timeout);
    return response;
  }, function (error) {
    clearTimeout(timeout);
    throw error;
  });
}

self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  var navigation = e.request.mode === "navigate";
  if (navigation ? !isAppNavigation(e.request) : !isCacheableAsset(e.request)) return;
  var cachePromise = caches.open(CACHE).catch(function () { return null; });
  var cachedPromise = cachePromise.then(function (cache) {
    return cache && cache.match(e.request).catch(function () { return null; });
  });
  var networkPromise = (navigation ? fetchWithTimeout(e.request, 5000) : fetch(e.request)).then(async function (response) {
    var cache = await cachePromise;
    if (response.ok && cache) {
      // A cache quota or write failure must not discard a valid network response.
      try { await cache.put(e.request, response.clone()); } catch (_) {}
    }
    return response;
  });
  if (navigation) {
    e.respondWith(networkPromise.catch(function () { return null; }).then(async function (response) {
      if (response && response.status < 500) return response;
      var cache = await cachePromise, cached = await cachedPromise;
      if (!cached && cache) cached = await cache.match("./index.html").catch(function () { return null; });
      return cached || response || new Response("Satzkraft ist gerade offline nicht verfügbar.", {status:503,headers:{"content-type":"text/plain; charset=utf-8"}});
    }));
    return;
  }
  e.waitUntil(networkPromise.then(function () {}, function () {}));
  e.respondWith(cachedPromise.then(function (cached) { return cached || networkPromise; }));
});
