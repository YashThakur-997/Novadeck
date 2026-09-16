const CACHE_NAME = "novadeck-v1";
const PRECACHE_URLS = ["/", "/manifest.json", "/chinese-hub-bg.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    fetch(event.request).then((response) => {
      if (response.ok) {
        const responseToCache = response.clone();
        void caches.open(CACHE_NAME).then((cache) =>
          cache.put(event.request, responseToCache)
        );
      }
      return response;
    }).catch(() => caches.open(CACHE_NAME).then((cache) => cache.match(event.request)))
  );
});
