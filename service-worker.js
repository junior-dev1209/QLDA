const RELEASE_VERSION = "3.4.119";
const CACHE_NAME = `phuc-thinh-kpi-v${RELEASE_VERSION.replace(/\D/g, "")}-privacy-io1-privacy1`;
const APP_SHELL = [
  "index.html",
  "styles.css",
  "work-calendar.css",
  "work-calendar.js",
  "virtual-assistant.css",
  "virtual-assistant.js",
  "document-templates.css",
  "document-templates.js",
  "auth-bootstrap.js",
  "gpmb-workflow-data.js",
  "supabase-config.js",
  "script.js",
  "manifest.webmanifest",
  "app-icon-phuc-thinh.png",
  "assets/topbar-v2-infrastructure-scene.jpg",
  "assets/topbar-v2-scene-tet.jpg",
  "assets/topbar-v2-scene-national-day.jpg",
  "assets/topbar-v2-scene-anniversary.jpg",
  "assets/topbar-v2-scene-women-day.jpg",
  "assets/topbar-v2-scene-new-year.jpg",
  "assets/topbar-v2-scene-hung-kings.jpg",
  "assets/topbar-v2-scene-reunification-day.jpg",
  "assets/topbar-v2-scene-children-day.jpg",
  "assets/topbar-v2-scene-martyrs-day.jpg",
  "assets/topbar-v2-scene-august-revolution.jpg",
  "assets/topbar-v2-scene-vietnamese-women-day.jpg",
  "assets/topbar-v2-scene-vietnamese-culture-day.jpg",
  "assets/topbar-v2-scene-christmas.jpg",
  "assets/notification-bell-glass.png",
  "assets/virtual-assistant.png",
  "assets/luna-outfit-field.png",
  "assets/luna-outfit-aodai-red.png",
  "assets/luna-outfit-aodai-heritage.png",
  "assets/luna-flower.webp",
  "assets/luna-cake.webp",
  "assets/luna-notes.webp",
  "assets/luna-research.webp",
  "assets/luna-happy.webp",
  "assets/luna-outfit-festival.webp",
  "assets/luna-outfit-rose.webp",
  "assets/luna-outfit-heritage.webp",
  "assets/luna-outfit-anniversary.webp",
].map((asset) => `./${asset}?v=${encodeURIComponent(asset === "script.js" ? `${RELEASE_VERSION}-privacy-io1` : RELEASE_VERSION)}`);
const APP_SHELL_URLS = new Set(APP_SHELL.map((asset) => new URL(asset, self.registration.scope).href));
const NAVIGATION_FALLBACK = new URL(APP_SHELL[0], self.registration.scope).href;

async function precacheReleaseShell() {
  const cache = await caches.open(CACHE_NAME);
  await Promise.all(APP_SHELL.map(async (asset) => {
    const request = new Request(asset, { cache: "reload" });
    const response = await fetch(request);
    if (!response.ok) throw new Error(`Unable to cache ${asset}: ${response.status}`);
    await cache.put(request, response);
  }));
}

self.addEventListener("install", (event) => {
  event.waitUntil(precacheReleaseShell().then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith("phuc-thinh-kpi-") && key !== CACHE_NAME).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin === self.location.origin && /\/(?:1)?people-data\.js$/i.test(url.pathname)) {
    event.respondWith(new Response(null, { status: 410, headers: { "Cache-Control": "no-store" } }));
    return;
  }
  if (url.origin !== self.location.origin || url.pathname.includes("/api/")) return;

  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(new Request(event.request, { cache: "no-store" }))
        .catch(() => caches.open(CACHE_NAME).then((cache) => cache.match(NAVIGATION_FALLBACK))),
    );
    return;
  }

  if (APP_SHELL_URLS.has(url.href)) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(event.request);
        return cached || fetch(new Request(event.request, { cache: "reload" }));
      }),
    );
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response.ok && response.type === "basic") {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() => caches.match(event.request).then((cached) => cached || Response.error())),
  );
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") self.skipWaiting();
});
