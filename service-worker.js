const CACHE_NAME = "hikma-cache-v3";

const APP_FILES = [
  "./",
  "./index.html",
  "./manifest.json",
  "./fiqh.js",
  "./tareekh.js",
  "./durus.js",
  "./tajweed.js",
  "./lisan.js",
  "./hikma-icon-192.png",
  "./hikma-icon-512.png"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache =>
      Promise.all(
        APP_FILES.map(file => cache.add(file).catch(() => {}))
      )
    )
  );
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(key =>
            key.startsWith("hikma-") && key !== CACHE_NAME
          )
          .map(key => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;

  const requestUrl = new URL(event.request.url);

  if (requestUrl.origin !== self.location.origin) return;

  /* HTML പേജുകൾക്ക് Network-First */
  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request)
        .then(response => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then(cache =>
              cache.put("./index.html", copy)
            );
          }
          return response;
        })
        .catch(() => caches.match("./index.html"))
    );
    return;
  }

  /* Question Bank JS ഫയലുകൾക്ക് Network-First (പുതിയ ചോദ്യങ്ങൾ ഉടൻ കിട്ടാൻ) */
  if (
    requestUrl.pathname.endsWith(".js") &&
    !requestUrl.pathname.endsWith("service-worker.js")
  ) {
    event.respondWith(
      fetch(event.request)
        .then(response => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then(cache =>
              cache.put(event.request, copy)
            );
          }
          return response;
        })
        .catch(() => caches.match(event.request))
    );
    return;
  }

  /* ഐക്കണുകൾക്കും മറ്റ് ഫയലുകൾക്കും Cache-First */
  event.respondWith(
    caches.match(event.request).then(cachedResponse =>
      cachedResponse ||
      fetch(event.request).then(response => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache =>
            cache.put(event.request, copy)
          );
        }
        return response;
      })
    )
  );
});
