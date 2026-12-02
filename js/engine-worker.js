// ChessQueen – Web Worker: die KI rechnet im Hintergrund, damit die App nicht einfriert
importScripts('lib/chess.js', 'engine.js');

self.onmessage = e => {
  const { id, method, moves, args } = e.data;
  const progress = (done, total) => self.postMessage({ id, progress: [done, total] });
  const result = Engine.handle(method, moves, args || {}, progress);
  self.postMessage({ id, result });
};
