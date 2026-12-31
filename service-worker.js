
"use strict";

const CACHE_NAME = "auvyqo-v2";

const APP_FILES = [
  "./",
  "./index.html",
  "./dashboard.html",
  "./onboarding.html",
  "./smart-planner.html",
  "./academic-tracker.html",
  "./exam-manager.html",
  "./auvy-assistant.html",
  "./manifest.json",
  "./icons/auvyqo-icon.png"
];

// Install: Cache available app files
self.addEventListener("install", event => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);

      await Promise.all(
        APP_FILES.map(async file => {
          try {
            const url = new URL(file, self.registration.scope);
            const response = await fetch(url, { cache: "reload" });

            if (response.ok) {
              await cache.put(url, response);
            }
          } catch (error) {
            console.warn("Could not cache:", file);
          }
        })
      );

      await self.skipWaiting();
    })()
  );
});

// Activate: Remove old Auvyqo caches
self.addEventListener("activate", event => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();

      await Promise.all(
        keys
          .filter(key =>
            key.startsWith("auvyqo-") && key !== CACHE_NAME
          )
          .map(key => caches.delete(key))
      );

      await self.clients.claim();
    })()
  );
});

// Network-first: Get latest files, use cache when offline
self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== "GET") return;
  if (url.origin !== self.location.origin) return;

  const scopePath = new URL(self.registration.scope).pathname;
  if (!url.pathname.startsWith(scopePath)) return;

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);

      try {
        const response = await fetch(request);

        if (response.ok) {
          await cache.put(request, response.clone());
        }

        return response;
      } catch (error) {
        const cached = await caches.match(request);

        if (cached) return cached;

        if (request.mode === "navigate") {
          return (
            await caches.match("./index.html")
          ) || new Response("You are offline.", {
            status: 503,
            headers: { "Content-Type": "text/plain" }
          });
        }

        return new Response("Offline", { status: 503 });
      }
    })()
  );
});
