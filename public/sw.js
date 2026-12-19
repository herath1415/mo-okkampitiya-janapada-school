/* Kill switch: an earlier app-shell service worker made the theme flash
   worse on refresh, so it is removed. This file exists only so browsers
   holding the old worker update to it, clear its caches, and unregister.
   It has no fetch handler: every request goes straight to the network. */
self.addEventListener('install', () => { self.skipWaiting(); });
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    try {
      const names = await caches.keys();
      await Promise.all(names.map((n) => caches.delete(n)));
    } catch (e) { /* ignore */ }
    try { await self.registration.unregister(); } catch (e) { /* ignore */ }
    try { await self.clients.claim(); } catch (e) { /* ignore */ }
  })());
});
