// Offline cache for the installable WEB app only. Never cache OAuth, Drive or other API responses.
const CACHE = 'finance-ledger-local-337487ee360a';
const FILES = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './icon-192.png?brand=189ac04e18ac', './icon-512.png?brand=189ac04e18ac', './icon-maskable-512.png?brand=189ac04e18ac', './privacy.html'];
const SCOPE = new URL(self.registration.scope);
const STATIC = new Set(FILES.map(file => new URL(file, SCOPE).href));
const PAGE = new URL('./index.html', SCOPE).href;
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // Reload bypasses the HTTP cache when installing a new version.
    await cache.addAll(FILES.map(file => new Request(new URL(file, SCOPE), {cache:'reload'})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    // On a shared origin leave unrelated apps' caches alone.
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith('finance-ledger-') && key !== CACHE).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || req.headers.has('Authorization') || req.headers.has('Range')) return;
  const url = new URL(req.url);
  if (url.origin !== SCOPE.origin || !url.pathname.startsWith(SCOPE.pathname)) return;
  // Exact static URLs only; the three versioned logo URLs are the sole allowed queries.
  // OAuth callbacks, arbitrary queries and API responses still bypass the worker.
  if (!STATIC.has(url.href)) return;
  event.respondWith((async () => {
    let cache=null;
    try{cache=await caches.open(CACHE);}catch(_){/* a blocked cache must not stop online access */}
    const match=async key=>{try{return cache?await cache.match(key):undefined;}catch(_){return undefined;}};
    try {
      const response = await fetch(req);
      if (cache && response.ok && !response.redirected && response.type === 'basic') {
        try { await cache.put(req, response.clone()); } catch (_) { /* network result still usable */ }
      }
      if (response.status >= 500) return (await match(req)) || response;
      return response;
    } catch (_) {
      const cached = await match(req);
      if (cached) return cached;
      if (req.mode === 'navigate' && (url.href === SCOPE.href || url.href === PAGE)) {
        const page = await match(PAGE);
        if (page) return page;
      }
      return new Response('Finance Ledger is offline. Connect once to install its offline files.', {status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
    }
  })());
});
