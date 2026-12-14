"use strict";
const PREFIX = "enchant-forge:" + self.registration.scope + ":";
const CURRENT = PREFIX + "2b3f9f0ebbb12e0f";
const staticPaths = [
  "./",
  "./index.html",
  "./manifest.json",
  "./assets/icons/forge.svg",
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png",
  "./assets/css/main.css",
  "./assets/css/themes.css",
  "./assets/js/data.js",
  "./assets/js/version-manager.js",
  "./assets/js/command-generator.js",
  "./assets/js/i18n.js",
  "./assets/js/app.js",
  "./assets/js/install.js",
];
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CURRENT)
      .then((cache) =>
        cache
          .addAll(
            staticPaths.map((url) => new Request(url, { cache: "reload" })),
          )
          .then(() => self.skipWaiting()),
      ),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((ids) =>
        Promise.all(
          ids
            .filter((id) => id.startsWith(PREFIX) && id !== CURRENT)
            .map((id) => caches.delete(id)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});
self.addEventListener("fetch", (event) => {
  const { request } = event;
  const scope = self.registration.scope;
  const allowed = staticPaths.some(
    (path) => new URL(path, scope).href === request.url,
  );
  if (request.method !== "GET" || !allowed) return;
  event.respondWith(
    caches
      .open(CURRENT)
      .then(async (cache) => (await cache.match(request)) || fetch(request)),
  );
});
