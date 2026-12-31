/* The site moved to https://aliwaa-om.github.io (31 Dec 2026). This worker only removes the old one and its copies.
   The cache storage is shared by the whole domain, so only copies of this folder are dropped. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  const mine = u => new URL(u).pathname.startsWith('/hvac-checklist/');
  for (const k of await caches.keys()) { const c = await caches.open(k); for (const r of await c.keys()) if (mine(r.url)) await c.delete(r); }
  await self.clients.claim();
  const open = await self.clients.matchAll({ type: 'window' });
  await self.registration.unregister();
  for (const w of open) if (mine(w.url)) w.navigate(w.url).catch(() => {});
})()));
