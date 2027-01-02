// Keeps the app on the device so it opens without internet. With internet it always uses the newest version.
const V = 'money-desk-1.16.0';
const FILES = ['/', '/style.css', '/js/app.js', '/js/core.js', '/js/dates.js', '/js/size.js', '/js/store.js', '/js/ui.js', '/js/entry.js', '/js/pages.js', '/js/lock.js', '/js/more.js', '/js/emi.js', '/js/subs.js', '/js/dep.js', '/js/soon.js', '/js/icons.js', '/js/free.js', '/js/trash.js', '/js/errlog.js', '/js/auth.js', '/js/news.js', '/js/xlsx.js', '/manifest.json', '/icons/icon.svg', '/icons/icon-180.png', '/icons/icon-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
// Every file comes from one saved version, so old and new code never mix
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api') || u.pathname === '/sw.js') return;
  e.respondWith(caches.open(V).then(async c => await c.match(e.request.mode === 'navigate' ? '/' : e.request, { ignoreSearch: true }) || fetch(e.request)));
});
