// ChessQueen – Zugriff auf die KI: bevorzugt im Web Worker, sonst direkt (z. B. bei file://)
window.AI = (function () {
  'use strict';
  let worker = null, nextId = 1;
  const pending = {};

  try {
    if (location.protocol !== 'file:') {
      worker = new Worker('js/engine-worker.js');
      worker.onmessage = e => {
        const { id, result, progress } = e.data;
        const p = pending[id];
        if (!p) return;
        if (progress) { if (p.onProgress) p.onProgress(progress[0], progress[1]); return; }
        delete pending[id];
        p.resolve(result);
      };
      worker.onerror = () => { worker = null; Object.keys(pending).forEach(id => runLocal(pending[id])); };
    }
  } catch (e) { worker = null; }

  // Rückfall: im Hauptthread rechnen (kurz verzögert, damit die Oberfläche vorher zeichnet)
  function runLocal(job) {
    delete pending[job.id];
    setTimeout(() => {
      if (job.method === 'analyze') {
        // Zug für Zug in kleinen Portionen, damit der Fortschritt sichtbar bleibt
        const g = new Chess(), out = [];
        const plies = job.args.plies;
        let i = 0;
        (function step() {
          if (i >= plies.length) { job.resolve(out); return; }
          out.push(...Engine.analyze(g, job.moves, [plies[i]]));
          i++;
          if (job.onProgress) job.onProgress(i, plies.length);
          setTimeout(step, 0);
        })();
      } else {
        job.resolve(Engine.handle(job.method, job.moves, job.args));
      }
    }, 30);
  }

  /** Anfrage an die KI. method: 'aiMove' | 'hint' | 'analyze' – liefert ein Promise */
  function request(method, moves, args, onProgress) {
    return new Promise(resolve => {
      const job = { id: nextId++, method, moves, args: args || {}, onProgress, resolve };
      pending[job.id] = job;
      if (worker) worker.postMessage({ id: job.id, method, moves, args: job.args });
      else runLocal(job);
    });
  }

  return { request, get usesWorker() { return !!worker; } };
})();
