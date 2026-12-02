// ChessQueen – Anbindung der Schach-Engine Stockfish (WASM, läuft offline im Web Worker)
// Stockfish ist freie Software (GPLv3), siehe js/lib/stockfish/COPYING.txt
window.SF = (function () {
  'use strict';
  const PATH = 'js/lib/stockfish/stockfish-19-lite-single.js';
  let worker = null, ready = null, listeners = [];
  let queue = Promise.resolve();
  let failed = false;

  const send = cmd => worker.postMessage(cmd);
  const wait = pred => new Promise(res => listeners.push(line => (pred(line) ? (res(line), true) : false)));

  // Engine starten (einmalig); schlägt bei file:// oder fehlendem WASM fehl
  function start() {
    if (ready) return ready;
    ready = new Promise((resolve, reject) => {
      try {
        if (location.protocol === 'file:' || typeof WebAssembly !== 'object') throw new Error('nicht verfügbar');
        worker = new Worker(PATH);
      } catch (e) { reject(e); return; }
      const timeout = setTimeout(() => reject(new Error('Zeitüberschreitung')), 20000);
      worker.onmessage = e => {
        const line = typeof e.data === 'string' ? e.data : '';
        listeners = listeners.filter(f => !f(line));
      };
      worker.onerror = err => { clearTimeout(timeout); reject(err); };
      wait(l => l === 'uciok')
        .then(() => { send('setoption name Hash value 16'); return isReady(); })
        .then(() => { clearTimeout(timeout); resolve(); });
      send('uci');
    });
    ready.catch(() => { failed = true; if (worker) worker.terminate(); worker = null; });
    return ready;
  }

  function isReady() { const p = wait(l => l === 'readyok'); send('isready'); return p; }

  // Aufträge nacheinander abarbeiten (die Engine kann nur eine Suche gleichzeitig)
  function job(fn) {
    const p = queue.then(start).then(fn);
    queue = p.catch(() => {});
    return p;
  }

  // Bewertung in Centipawns aus Sicht der Seite am Zug (Matt = ±10000)
  function parseScore(line) {
    const m = line.match(/score (cp|mate) (-?\d+)/);
    if (!m) return null;
    const v = +m[2];
    if (m[1] === 'cp') return v;
    return v > 0 ? 10000 - v * 10 : -10000 - v * 10;
  }

  /**
   * Eine Suche ausführen.
   * moves: bisherige Züge im UCI-Format (z. B. "e2e4"), opts: UCI-Optionen,
   * go: z. B. "movetime 500", searchmoves: optional nur diesen Zug untersuchen
   */
  function search(moves, opts, go, searchmoves) {
    return job(async () => {
      Object.keys(opts).forEach(k => send('setoption name ' + k + ' value ' + opts[k]));
      await isReady();
      send('position startpos' + (moves.length ? ' moves ' + moves.join(' ') : ''));
      let score = null;
      const done = wait(l => {
        if (l.startsWith('info') && l.includes(' score ') && !/bound/.test(l)) {
          const s = parseScore(l); if (s !== null) score = s;
        }
        return l.startsWith('bestmove');
      });
      send('go ' + go + (searchmoves ? ' searchmoves ' + searchmoves : ''));
      const line = await done;
      const mv = line.split(' ')[1];
      return { move: mv && mv !== '(none)' ? mv : null, score };
    });
  }

  // Volle Stärke für Hinweise und Analyse
  const FULL = { UCI_LimitStrength: 'false', 'Skill Level': 20 };

  return {
    start, search, FULL,
    get available() { return !failed; }
  };
})();
