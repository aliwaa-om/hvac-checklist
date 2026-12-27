/* AL-Iwaa O&M service worker (13 Dec 2026): makes the site open fast and work as a home-screen app.
   - Pages (.html): the site is asked first and given 2 seconds; its answer is shown and kept, so a new version is seen
     on the very next open. With no signal or a slow one, the phone's copy is shown at once and, when the answer comes
     late and differs, the open page gets {type:'updated'} and offers a reload.
   - Fonts, logos, icons, lib (the PDF library, versioned file name): kept on the phone and used as they are. When one of them changes, bump VERSION below so
     every phone drops its copies and fetches them again.
   - Only GET requests to this site. Calls to the Apps Script server (another site) are never touched, so data is
     always live from the server.
   To switch it off everywhere: replace this file with one that only unregisters itself (see CLAUDE.md, PWA). */
const VERSION = 'om-v2', WAIT = 2000;
const PAGE = /\.html$|\/$/;
self.addEventListener('install', e => { self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== VERSION) await caches.delete(k);
    await self.clients.claim();
  })());
});
async function tell(type) { for (const c of await self.clients.matchAll({ type: 'window' })) c.postMessage({ type }); }
async function same(a, b) { try { return (await a.clone().text()) === (await b.clone().text()); } catch (e) { return true; } }
async function page(req) {
  const cache = await caches.open(VERSION), key = new URL(req.url); key.search = ''; key.hash = '';
  const old = await cache.match(key.href);
  const net = fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }).then(async r => {
    if (r && r.ok && r.type === 'basic') {
      await cache.put(key.href, r.clone());
    }
    return r;
  });
  if (!old) return net;
  /* network first (18 Dec 2026): wait up to WAIT ms for the site; if it answers, show that copy, so a new version is
     seen on the very next open. Slow or no signal: show the phone's copy at once (the late answer still refreshes it). */
  const late = new Promise(res => setTimeout(() => res(null), WAIT));
  try { const r = await Promise.race([net, late]); if (r && r.ok) return r; } catch (e) {}
  net.then(async r => { if (r && r.ok && r.type === 'basic' && !(await same(old, r))) tell('updated'); }).catch(() => {});
  return old;
}
async function asset(req) {
  const cache = await caches.open(VERSION), hit = await cache.match(req);
  if (hit) return hit;
  const r = await fetch(req);
  if (r && r.ok && r.type === 'basic') cache.put(req, r.clone());
  return r;
}
self.addEventListener('fetch', e => {
  const req = e.request, u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== self.location.origin) return;
  if (u.pathname.endsWith('/sw.js')) return;
  if (req.mode === 'navigate' || PAGE.test(u.pathname)) return e.respondWith(page(req));
  if (/\/(fonts|logos|icons|lib)\//.test(u.pathname) || u.pathname.endsWith('.webmanifest')) return e.respondWith(asset(req));
});
