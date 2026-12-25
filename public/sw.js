// Keeps the app and the last price list usable without a connection.
const CACHE = "kisan-mitra-v1";
const BASE = ["./", "./icon.svg", "./manifest.webmanifest", "./data/prices.json"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await cache.addAll(BASE);
      // The page loaded its files before this worker existed, so save them too.
      const html = await (await cache.match("./")).text();
      const files = [...html.matchAll(/(?:src|href)="(\.\/assets\/[^"]+)"/g)].map((m) => m[1]);
      await cache.addAll(files);
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== location.origin) return;
  // Built files have a hash in their name and never change; the rest may.
  event.respondWith(url.pathname.includes("/assets/") ? cacheFirst(request) : networkFirst(request));
});

async function store(request, response) {
  if (response.ok) await (await caches.open(CACHE)).put(request, response.clone());
  return response;
}

async function cacheFirst(request) {
  return (await caches.match(request, { ignoreVary: true })) ?? store(request, await fetch(request));
}

async function networkFirst(request) {
  try {
    return await store(request, await fetch(request));
  } catch (error) {
    const saved = await caches.match(request, { ignoreSearch: true, ignoreVary: true });
    if (saved) return saved;
    if (request.mode === "navigate") return caches.match("./");
    throw error;
  }
}
