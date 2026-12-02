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

  /* ---------- Stockfish (bevorzugt, realistische Spielstärke) ---------- */
  const toUci = m => m.from + m.to + (m.promotion || '');
  const fromUci = u => ({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] || undefined });

  async function viaStockfish(method, sanMoves, args, onProgress) {
    // SAN-Züge in UCI-Züge umwandeln
    const g = new Chess(), uci = [];
    for (const san of sanMoves) {
      const m = g.move(san);
      if (!m) throw new Error('ungültiger Zug ' + san);
      uci.push(toUci(m));
    }
    if (method === 'aiMove') {
      const L = (LEVELS[args.level] || LEVELS[2]).sf;
      // Anfänger: gelegentlich ein zufälliger Zug (typischer Anfängerfehler)
      if (L.blunder && Math.random() < L.blunder) {
        const ms = g.moves({ verbose: true });
        return ms[Math.floor(Math.random() * ms.length)];
      }
      const r = await SF.search(uci, L.opts, L.go);
      return r.move ? fromUci(r.move) : null;
    }
    if (method === 'hint') {
      const r = await SF.search(uci, SF.FULL, 'movetime 800');
      return r.move ? fromUci(r.move) : null;
    }
    if (method === 'analyze') {
      // Für jeden eigenen Zug: bester Zug vs. gespielter Zug (volle Stärke)
      const out = [], plies = args.plies;
      for (let i = 0; i < plies.length; i++) {
        const ply = plies[i];
        const pos = new Chess();
        for (let k = 0; k < ply; k++) pos.move(sanMoves[k]);
        const played = pos.moves({ verbose: true }).find(m => m.san === sanMoves[ply]);
        if (!played) continue;
        const before = uci.slice(0, ply), pu = toUci(played);
        const best = await SF.search(before, SF.FULL, 'movetime 250');
        if (!best.move) continue;
        let mine = best.score;
        if (best.move !== pu) mine = (await SF.search(before, SF.FULL, 'movetime 250', pu)).score;
        const loss = Math.max(0, Math.min(1000, (best.score || 0) - (mine || 0)));
        const bm = pos.move(fromUci(best.move));
        out.push({ ply, san: played.san, best: bm.san, bestFrom: bm.from, bestTo: bm.to, from: played.from, to: played.to,
          loss, cls: Engine.classify(loss, best.move === pu) });
        if (onProgress) onProgress(i + 1, plies.length);
      }
      return out;
    }
    return null;
  }

  /** Anfrage an die KI. method: 'aiMove' | 'hint' | 'analyze' – liefert ein Promise */
  function request(method, moves, args, onProgress) {
    args = args || {};
    if (window.SF && SF.available) {
      return viaStockfish(method, moves, args, onProgress).catch(() => viaOwn(method, moves, args, onProgress));
    }
    return viaOwn(method, moves, args, onProgress);
  }

  /* ---------- Eingebaute Ersatz-KI (wenn Stockfish nicht läuft, z. B. bei file://) ---------- */
  function viaOwn(method, moves, args, onProgress) {
    if (method === 'aiMove') args = Object.assign({}, args, { level: (LEVELS[args.level] || LEVELS[2]).own });
    return new Promise(resolve => {
      const job = { id: nextId++, method, moves, args: args || {}, onProgress, resolve };
      pending[job.id] = job;
      if (worker) worker.postMessage({ id: job.id, method, moves, args: job.args });
      else runLocal(job);
    });
  }

  return { request, get usesWorker() { return !!worker; }, get usesStockfish() { return !!(window.SF && SF.available); } };
})();
