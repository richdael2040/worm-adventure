const CACHE = 'poke-mem-385919e99687';
const CORE_FILES = ["./", "index.html", "style.css", "pokemon-data.js", "audio.js", "game.js", "manifest.json", "icon-180.png", "icon-192.png", "icon-512.png", "web.js", "sprites/1.webp", "sprites/4.webp", "sprites/7.webp", "sprites/25.webp", "sprites/133.webp"];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE_FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('poke-mem-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    caches.open(CACHE).then((c) =>
      c.match(e.request, { ignoreSearch: true }).then((hit) =>
        hit || fetch(e.request).then((resp) => {
          if (resp && resp.ok && resp.type === 'basic') c.put(e.request, resp.clone());
          return resp;
        })
      )
    )
  );
});
