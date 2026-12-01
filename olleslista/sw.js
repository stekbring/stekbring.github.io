// Service worker: gör att appen startar snabbt och fungerar offline.
const VERSION = 'ol-v4';
const SHELL = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css',
  'js/app.js', 'js/api.js', 'js/ui.js', 'js/state.js', 'js/config.js', 'js/share.js',
  'js/views/lists.js', 'js/views/item.js', 'js/views/listsettings.js', 'js/views/social.js', 'js/views/auth.js',
  'js/adapters/local.js', 'js/adapters/firebase.js', 'js/vendor/qrcode.js',
  'icons/logo-light.png', 'icons/logo-dark.png', 'icons/ikon-A-transparent.png', 'icons/ikon-A-mork-transparent.png', 'icons/icon-192.png',
];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Firebase, Worker-anrop och annat externt (utom typsnitt) går alltid direkt mot nätet
  if (url.origin !== location.origin) {
    if (url.hostname.endsWith('fonts.googleapis.com') || url.hostname.endsWith('fonts.gstatic.com')) {
      e.respondWith(caches.open(VERSION + '-fonts').then(async (c) => {
        const hit = await c.match(req);
        const net = fetch(req).then((r) => { c.put(req, r.clone()); return r; }).catch(() => hit);
        return hit || net;
      }));
    }
    return;
  }
  // egna filer: nätet först (så uppdateringar syns direkt), cache om offline
  e.respondWith(fetch(req).then((r) => {
    if (r.ok) { const copy = r.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
    return r;
  }).catch(() => caches.match(req).then((r) => r || caches.match('index.html'))));
});

// Notiser från prisbevakningen (skickas av workern)
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { title: 'Olles lista', body: e.data?.text() || '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Olles lista', {
    body: d.body || '', icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: d.url || undefined, data: { url: d.url || './', link: d.link || null },
  }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = e.notification.data?.url || './';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    const win = list.find((c) => c.url.startsWith(self.registration.scope));
    if (win) { win.navigate ? win.navigate(url).catch(() => {}) : null; return win.focus(); }
    return self.clients.openWindow(url);
  }));
});
