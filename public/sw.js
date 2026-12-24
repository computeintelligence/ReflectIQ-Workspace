/* ReflectIQ Workspace service worker: enables installability without caching app HTML. */
self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", () => {
  /* Network only: every request is handled by the browser and the platform. */
});