/* global assets, version */
const prefix = `qia-shell:${self.registration.scope}:`;
const cacheName = `${prefix}${version}`;
const shellUrls = assets.map((name) => new URL(name, self.registration.scope).href);
const home = new URL(self.registration.scope);
const index = new URL("index.html", home);

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(cacheName).then((cache) => cache.addAll(
    shellUrls.map((url) => new Request(url, { cache: "reload" })),
  )));
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith(prefix) && name !== cacheName) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  const isHome = event.request.mode === "navigate" && url.origin === home.origin &&
    (url.pathname === home.pathname || url.pathname === index.pathname);
  if (!isHome && !shellUrls.includes(url.href)) return;
  const key = isHome ? index.href : url.href;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    return await cache.match(key) ?? fetch(event.request);
  })());
});
