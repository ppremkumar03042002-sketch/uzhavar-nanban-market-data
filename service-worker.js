const CACHE_NAME = "uzhavar-nanban-pwa-v1";
const APP_SHELL = [
  "/",
  "/index.html",
  "/dashboard.html",
  "/crop-guide.html",
  "/water.html",
  "/market.html",
  "/calculator.html",
  "/reset-password.html",
  "/style.css",
  "/script.js",
  "/pwa.js",
  "/manifest.json",
  "/icons/icon-192.png",
  "/icons/icon-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .catch(() => Promise.resolve())
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key.startsWith("uzhavar-nanban-") && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);

  // Never intercept external services such as Supabase or market-data sources.
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  // Do not cache authentication or API routes.
  if (/\/(auth|rest|storage)\/?/i.test(url.pathname)) return;

  // Network-first keeps the installed app current when internet is available.
  event.respondWith((async () => {
    try {
      const response = await fetch(request);
      if (response && response.ok && response.type === "basic") {
        const cache = await caches.open(CACHE_NAME);
        cache.put(request, response.clone()).catch(() => {});
      }
      return response;
    } catch (error) {
      const cached = await caches.match(request);
      if (cached) return cached;

      if (request.mode === "navigate") {
        const fallback = await caches.match("/index.html");
        if (fallback) return fallback;
      }

      return new Response("இணைய இணைப்பு இல்லை. மீண்டும் இணையத்துடன் முயற்சிக்கவும்.", {
        status: 503,
        headers: { "Content-Type": "text/plain; charset=utf-8" }
      });
    }
  })());
});
