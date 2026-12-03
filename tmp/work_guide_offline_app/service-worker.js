const CACHE_NAME = "phuc-thinh-kpi-v234-privacy1";
const APP_SHELL = [
  "./",
  "./index.html",
  "./styles.css",
  "./supabase-config.js",
  "./script.js",
  "./manifest.webmanifest",
  "./app-icon-phuc-thinh.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => Promise.allSettled(APP_SHELL.map((asset) => cache.add(new Request(asset, { cache: "reload" }))))).then(() => self.skipWaiting()));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key === "phuc-thinh-kpi-v234").map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin === self.location.origin && /\/(?:1)?people-data\.js$/i.test(url.pathname)) {
    event.respondWith(new Response(null, { status: 410, headers: { "Cache-Control": "no-store" } }));
    return;
  }
  if (url.origin !== self.location.origin) return;
  if (url.pathname.includes("/api/")) return;

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response.ok && response.type === "basic") {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() =>
        caches.match(event.request).then((cached) => {
          if (cached) return cached;
          return event.request.mode === "navigate" ? caches.match("./index.html") : Response.error();
        }),
      ),
  );
});
