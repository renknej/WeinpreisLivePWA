/**
 * WeinpreisLive service worker: caches the app shell and static regional
 * offer snapshots for offline use using network-first with cache fallback.
 */

const CACHE_PREFIX = "weinpreislive-";
const CACHE_VERSION = "weinpreislive-v7";

const PRECACHE_PATHS = [
  "./",
  "index.html",
  "css/styles.css",
  "js/app.js",
  "js/wine-service.js",
  "js/location-service.js",
  "js/background.js",
  "manifest.webmanifest",
  "icons/favicon-32.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-maskable-512.png",
  "icons/apple-touch-icon.png"
];

const scopeUrl = (path) => new URL(path, self.location.href).href;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_VERSION)
      .then((cache) => cache.addAll(PRECACHE_PATHS.map(scopeUrl)))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_VERSION)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/") || url.pathname.includes("/api/")) return;

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_VERSION);
      try {
        const response = await fetch(request);
        if (response && response.ok) {
          await cache.put(request, response.clone());
          if (request.mode === "navigate") {
            await cache.put(scopeUrl("index.html"), response.clone());
          }
        }
        return response;
      } catch {
        if (request.mode === "navigate") {
          const fallback =
            (await cache.match(scopeUrl("index.html"))) || (await cache.match(scopeUrl("./")));
          if (fallback) return fallback;
        }
        const cached = await cache.match(request, { ignoreSearch: true });
        if (cached) return cached;
        return new Response("Offline – diese Ressource ist nicht zwischengespeichert.", {
          status: 503,
          statusText: "Offline",
          headers: { "Content-Type": "text/plain; charset=utf-8" }
        });
      }
    })()
  );
});
