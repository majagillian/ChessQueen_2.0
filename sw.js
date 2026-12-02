// ChessQueen – Service Worker: speichert alle Dateien für die Offline-Nutzung
const CACHE = 'chessqueen-v4';
const FILES = [
  './', 'index.html', 'manifest.json', 'css/style.css',
  'js/pieces.js', 'js/lib/chess.js', 'js/i18n.js', 'js/engine.js', 'js/storage.js',
  'js/openings.js', 'js/lib/three.min.js', 'js/board3d.js', 'js/board.js', 'js/game.js', 'js/app.js',
  'assets/icons/icon.svg', 'assets/fonts/fredoka-latin-400-normal.woff2', 'assets/fonts/fredoka-latin-600-normal.woff2'
];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
));
// Zuerst Cache, sonst Netzwerk
self.addEventListener('fetch', e => e.respondWith(caches.match(e.request).then(r => r || fetch(e.request))));
