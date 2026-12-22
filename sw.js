// 簿記3級ムービー service worker：オンライン時は常に最新を取得し、圏外ではキャッシュから表示する
// （音声 mp3 はブラウザのキャッシュに任せる。iPhone の Safari は SW 経由の音声と相性が悪いため）
const CACHE = 'boki3-video-v2';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'css/style.css', 'js/key.js', 'js/engine.js', 'js/durations.js', 'js/player.js',
  'lessons/_lib.js', ...Array.from({ length: 14 }, (_, i) => 'lessons/l' + String(i).padStart(2, '0') + '.js'),
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || url.pathname.includes('/audio/')) return;
  e.respondWith(
    fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || (req.mode === 'navigate' ? caches.match('./') : Response.error())))
  );
});
