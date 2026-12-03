// ChessQueen – Service Worker: Offline-Nutzung
// Strategie: zuerst Netzwerk (damit Updates sofort ankommen), ohne Netz aus dem Cache.
const CACHE = 'chessqueen-v8';
const FILES = [
  './', 'index.html', 'manifest.json', 'css/style.css',
  'js/pieces.js', 'js/lib/chess.js', 'js/i18n.js', 'js/engine.js', 'js/ai.js', 'js/engine-worker.js', 'js/sound.js',
  'js/levels.js', 'js/stockfish.js', 'js/lib/stockfish/stockfish-19-lite-single.js', 'js/lib/stockfish/stockfish-19-lite-single.wasm',
  'js/storage.js', 'js/openings.js', 'js/lib/three.min.js', 'js/board3d.js', 'js/board.js', 'js/game.js', 'js/app.js',
  'assets/icons/icon.svg', 'assets/icons/icon-192.png', 'assets/icons/icon-512.png', 'assets/icons/maskable-512.png',
  'assets/icons/apple-touch-icon.png',
  'assets/fonts/fredoka-latin-400-normal.woff2', 'assets/fonts/fredoka-latin-600-normal.woff2'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => e.waitUntil(
  caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim())
));

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.location.origin)) return;
  e.respondWith(
    fetch(e.request)
      .then(res => {
        // frische Antwort im Cache ablegen
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true })
        .then(r => r || (e.request.mode === 'navigate' ? caches.match('index.html') : undefined)))
  );
});
