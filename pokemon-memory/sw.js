const CACHE = 'poke-mem-2f037d0b4fb7';
const FILES = ["./", "index.html", "style.css", "pokemon-data.js", "audio.js", "game.js", "manifest.json", "icon-180.png", "icon-192.png", "icon-512.png", "web.js", "sprites/1.png", "sprites/129.png", "sprites/130.png", "sprites/131.png", "sprites/132.png", "sprites/133.png", "sprites/143.png", "sprites/149.png", "sprites/150.png", "sprites/151.png", "sprites/152.png", "sprites/155.png", "sprites/158.png", "sprites/172.png", "sprites/175.png", "sprites/197.png", "sprites/25.png", "sprites/255.png", "sprites/258.png", "sprites/384.png", "sprites/39.png", "sprites/393.png", "sprites/4.png", "sprites/448.png", "sprites/50.png", "sprites/52.png", "sprites/54.png", "sprites/6.png", "sprites/658.png", "sprites/7.png", "sprites/700.png", "sprites/778.png", "sprites/79.png", "sprites/906.png", "sprites/909.png", "sprites/94.png"];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('poke-mem-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then((c) => c.match(e.request, { ignoreSearch: true })).then((hit) => hit || fetch(e.request)));
});
