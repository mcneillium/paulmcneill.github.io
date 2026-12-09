// The portfolio copy of Leonida Life is a showcase only (9 December 2026); the web app lives at https://leonidalife.app.
// This replaces the app's service worker for anyone who installed or opened the app here: it clears the old offline copy,
// and removes itself; the next page load shows play.html's "moved" page (with the offer to download saves).
// Saved progress is in localStorage, which this does not touch.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil((async () => {
  // Only the app's caches: the portfolio's own service worker (scope /) keeps its pmcneill-* caches.
  for (const key of await caches.keys()) if (key.startsWith('ll-') || key.startsWith('leonida-')) await caches.delete(key);
  await self.registration.unregister();
  // Open windows are not reloaded, so nothing half-typed is lost; their next load shows the moved page.
})()));
