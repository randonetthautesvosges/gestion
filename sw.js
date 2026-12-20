// Rando'Nett — service worker : appli de gestion et espace adhérent installables, utilisables hors connexion.
// v4 : deux applis séparées (gestion = index.html, espace = adherent.html, icônes espace-*.png). v3 : ajoute l'espace adhérent (adherent.html + espace.webmanifest). Les pages sont toujours redemandées au serveur
// sans cache du navigateur, pour recevoir les mises à jour dès leur dépôt sur GitHub ; la copie locale sert hors réseau.
const CACHE = 'randonett-v7';   // version 2.9
const FILES = ['./', './index.html', './adherent.html', './manifest.webmanifest', './espace.webmanifest', './icon-192.png', './icon-512.png', './espace-192.png', './espace-512.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(f => c.add(new Request(f, { cache: 'reload' })).catch(() => {}))))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;   // GitHub, Google : jamais mis en cache
  const page = e.request.mode === 'navigate' || /\.html$|\/$/.test(u.pathname);
  const espace = /adherent\.html$/.test(u.pathname);
  const key = page ? (espace ? './adherent.html' : u.pathname.endsWith('/') ? './index.html' : u.pathname) : e.request;
  const net = page ? fetch(u.href, { cache: 'no-store', credentials: 'same-origin' }) : fetch(e.request);
  e.respondWith(net.then(r => { if (r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(key, cp)); } return r; })
    .catch(() => caches.match(key, { ignoreSearch: true }).then(r => r || caches.match(espace ? './adherent.html' : './index.html'))));
});
self.addEventListener('message', e => { if (e.data === 'skipWaiting') self.skipWaiting(); });
// Clic sur une notification : ouvre la bonne appli (gestion ou espace) sur la bonne page
self.addEventListener('notificationclick', e => {
  e.notification.close(); const url = (e.notification.data && e.notification.data.url) || './index.html';
  const page = (u => { try { return new URL(u, self.registration.scope).pathname; } catch (x) { return ''; } })(url);
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => { const c = cs.find(x => new URL(x.url).pathname === page); if (c) { c.focus(); return c.navigate ? c.navigate(url).catch(() => {}) : null; } return self.clients.openWindow(url); }));
});
