const CACHE_NAME = "designgroove-portfolio-v12";
const APP_SHELL = [
  "./INDEX.HTML",
  "./graphic-design.html",
  "./web-design.html",
  "./video-editing.html",
  "./brand-identity.html",
  "./digital-experiences.html",
  "./creative-direction.html",
  "./service-detail.css",
  "./service-detail.js",
  "./preloader.css",
  "./preloader.js",
  "./cursor.css",
  "./cursor.js",
  "./pwa.js",
  "./manifest.json",
  "./app-icon-180.png",
  "./app-icon-192.png",
  "./app-icon-512.png",
  "./app-icon-192-maskable.png",
  "./app-icon-512-maskable.png",
  "./about-dg-logo.png"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(cacheNames => Promise.all(
        cacheNames
          .filter(name =>
            (name.startsWith("yn-portfolio-") || name.startsWith("designgroove-portfolio-") || name.startsWith("aurev-portfolio-")) &&
            name !== CACHE_NAME
          )
          .map(name => caches.delete(name))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  const requestUrl = new URL(request.url);

  if (request.method !== "GET" || requestUrl.origin !== self.location.origin) {
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);

    try {
      const response = await fetch(request);
      if (response.ok && response.type !== "opaque") {
        await cache.put(request, response.clone());
      }
      return response;
    } catch (error) {
      const cachedResponse = await cache.match(request, { ignoreSearch: true });
      if (cachedResponse) {
        return cachedResponse;
      }

      if (request.mode === "navigate") {
        const homePage = await cache.match("./INDEX.HTML");
        if (homePage) {
          return homePage;
        }
      }

      return Response.error();
    }
  })());
});
