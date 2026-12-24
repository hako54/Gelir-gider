/* Çevrimdışı çalışma için basit önbellek. Sürüm değişince eski önbellek silinir. */
const CACHE = 'kasadefteri-v34';
const ASSETS = ['./', './index.html', './css/styles.css', './js/i18n.js', './js/capacitor.js', './js/config.js', './js/supabase.js', './js/app.js', './manifest.webmanifest', './icons/icon.svg', './icons/apple-touch-icon.png', './icons/icon-192.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  // Yalnızca uygulamanın kendi dosyaları önbelleğe alınır; sunucu (eşitleme) istekleri doğrudan ağa gider.
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request).then(res => {
      if (res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy));
      }
      return res;
    }).catch(() => caches.match(e.request).then(r => r || caches.match('./index.html')))
  );
});
