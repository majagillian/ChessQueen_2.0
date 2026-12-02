// ChessQueen – einfache Schach-KI (Minimax mit Alpha-Beta-Suche)
// Nutzt chess.js für Zuggenerierung. Bewertung: Material + Positionstabellen.
(function (global) {
  'use strict';

  // Materialwerte in Centipawns
  const VAL = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
  const MATE = 100000;

  // Positionstabellen aus Sicht von Weiß (Index 0 = a8, 63 = h1)
  const PST = {
    p: [0,0,0,0,0,0,0,0, 50,50,50,50,50,50,50,50, 10,10,20,30,30,20,10,10, 5,5,10,25,25,10,5,5,
        0,0,0,20,20,0,0,0, 5,-5,-10,0,0,-10,-5,5, 5,10,10,-20,-20,10,10,5, 0,0,0,0,0,0,0,0],
    n: [-50,-40,-30,-30,-30,-30,-40,-50, -40,-20,0,0,0,0,-20,-40, -30,0,10,15,15,10,0,-30, -30,5,15,20,20,15,5,-30,
        -30,0,15,20,20,15,0,-30, -30,5,10,15,15,10,5,-30, -40,-20,0,5,5,0,-20,-40, -50,-40,-30,-30,-30,-30,-40,-50],
    b: [-20,-10,-10,-10,-10,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,10,10,5,0,-10, -10,5,5,10,10,5,5,-10,
        -10,0,10,10,10,10,0,-10, -10,10,10,10,10,10,10,-10, -10,5,0,0,0,0,5,-10, -20,-10,-10,-10,-10,-10,-10,-20],
    r: [0,0,0,0,0,0,0,0, 5,10,10,10,10,10,10,5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5,
        -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, 0,0,0,5,5,0,0,0],
    q: [-20,-10,-10,-5,-5,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,5,5,5,0,-10, -5,0,5,5,5,5,0,-5,
        0,0,5,5,5,5,0,-5, -10,5,5,5,5,5,0,-10, -10,0,5,0,0,0,0,-10, -20,-10,-10,-5,-5,-10,-10,-20],
    k: [-30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30,
        -20,-30,-30,-40,-40,-30,-30,-20, -10,-20,-20,-20,-20,-20,-20,-10, 20,20,0,0,0,0,20,20, 20,30,10,0,0,10,30,20]
  };

  // Stellungsbewertung aus Sicht der Seite, die am Zug ist
  function evaluate(game) {
    const board = game.board();
    let score = 0;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = board[r][c];
        if (!p) continue;
        const idx = p.color === 'w' ? r * 8 + c : (7 - r) * 8 + c;
        const v = VAL[p.type] + PST[p.type][idx];
        score += p.color === 'w' ? v : -v;
      }
    }
    return game.turn() === 'w' ? score : -score;
  }

  // Zugsortierung: Schlagzüge (wertvolles Opfer, billiger Angreifer) und Umwandlungen zuerst
  function orderMoves(moves) {
    return moves.sort((a, b) => moveScore(b) - moveScore(a));
  }
  function moveScore(m) {
    let s = 0;
    if (m.captured) s += 10 * VAL[m.captured] - VAL[m.piece];
    if (m.promotion) s += VAL[m.promotion];
    return s;
  }

  let nodes = 0, deadline = Infinity, aborted = false;

  // Negamax mit Alpha-Beta
  function negamax(game, depth, alpha, beta, ply) {
    nodes++;
    if ((nodes & 255) === 0 && Date.now() > deadline) aborted = true;
    if (aborted) return 0;
    const moves = game.moves({ verbose: true });
    if (moves.length === 0) return game.in_check() ? -MATE + ply : 0; // Matt oder Patt
    if (game.insufficient_material() || game.in_threefold_repetition()) return 0;
    if (depth <= 0) return quiesce(game, alpha, beta, 0);
    orderMoves(moves);
    for (const m of moves) {
      game.move(m);
      const s = -negamax(game, depth - 1, -beta, -alpha, ply + 1);
      game.undo();
      if (s >= beta) return s;
      if (s > alpha) alpha = s;
    }
    return alpha;
  }

  // Ruhesuche: nur Schlagzüge weiterrechnen (verhindert grobe Rechenfehler)
  function quiesce(game, alpha, beta, qd) {
    const stand = evaluate(game);
    if (stand >= beta) return stand;
    if (stand > alpha) alpha = stand;
    if (qd >= 3) return alpha;
    const caps = game.moves({ verbose: true }).filter(m => m.captured);
    orderMoves(caps);
    for (const m of caps) {
      nodes++;
      game.move(m);
      const s = -quiesce(game, -beta, -alpha, qd + 1);
      game.undo();
      if (s >= beta) return s;
      if (s > alpha) alpha = s;
    }
    return alpha;
  }

  // Bewertet alle Züge der Wurzel; liefert sortierte Liste {move, score}
  function scoreMoves(game, depth, timeMs) {
    deadline = timeMs ? Date.now() + timeMs : Infinity;
    aborted = false;
    const moves = orderMoves(game.moves({ verbose: true }));
    const res = [];
    for (const m of moves) {
      game.move(m);
      const s = -negamax(game, depth - 1, -MATE - 1, MATE + 1, 1);
      game.undo();
      if (aborted) break;
      res.push({ move: m, score: s });
    }
    return res.sort((a, b) => b.score - a.score);
  }

  // Beste Zugsuche mit iterativer Vertiefung und Zeitlimit
  function bestMove(game, depth, timeMs) {
    const moves = game.moves({ verbose: true });
    if (!moves.length) return null;
    let best = { move: moves[0], score: 0 };
    const start = Date.now();
    for (let d = 1; d <= depth; d++) {
      const left = timeMs - (Date.now() - start);
      if (d > 1 && left <= 0) break;
      deadline = d === 1 ? Infinity : Date.now() + left;
      aborted = false;
      let alpha = -MATE - 1, cur = null;
      // bisher bester Zug zuerst
      const ordered = orderMoves(moves.slice()).sort((a, b) => (b.san === best.move.san) - (a.san === best.move.san));
      for (const m of ordered) {
        game.move(m);
        const s = -negamax(game, d - 1, -MATE - 1, -alpha, 1);
        game.undo();
        if (aborted) break;
        if (!cur || s > alpha) { alpha = s; cur = { move: m, score: s }; }
      }
      if (aborted) break;
      if (cur) { best = cur; best.depth = d; }
    }
    return best;
  }

  // Wert eines bestimmten Zuges (aus Sicht des Ziehenden)
  function moveValue(game, move, depth) {
    deadline = Infinity; aborted = false;
    game.move(move);
    const s = -negamax(game, depth - 1, -MATE - 1, MATE + 1, 1);
    game.undo();
    return s;
  }

  // Schwierigkeitsstufen: Suchtiefe, Zeitlimit, Zufallsanteil
  const LEVELS = {
    1: { depth: 1, time: 300, random: 0.55, elo: 600 },  // Anfänger
    2: { depth: 2, time: 600, random: 0.25, elo: 900 },  // Leicht
    3: { depth: 2, time: 1200, random: 0.05, elo: 1200 }, // Mittel
    4: { depth: 3, time: 2500, random: 0, elo: 1500 }     // Schwer
  };

  // Zug der KI je nach Stufe (niedrige Stufen machen absichtlich Fehler)
  function aiMove(game, level) {
    const L = LEVELS[level] || LEVELS[2];
    if (Math.random() < L.random) {
      const list = scoreMoves(game, 1);
      // zufälliger Zug aus der oberen Hälfte, aber kein völliger Unsinn
      const pool = list.slice(0, Math.max(1, Math.ceil(list.length / 2)));
      return pool[Math.floor(Math.random() * pool.length)].move;
    }
    const b = bestMove(game, L.depth, L.time);
    return b && b.move;
  }

  // Verlust in Centipawns -> Bewertungskategorie
  function classify(loss, isBest) {
    if (isBest || loss <= 15) return 'best';
    if (loss <= 60) return 'good';
    if (loss <= 150) return 'inaccuracy';
    if (loss <= 350) return 'mistake';
    return 'blunder';
  }

  // Gründliche Analyse ausgewählter Züge einer Partie (Tiefe 2 + Ruhesuche)
  function analyze(game, history, plies, progress) {
    const out = [];
    for (let i = 0; i < plies.length; i++) {
      const ply = plies[i];
      // Stellung vor dem Zug herstellen (bei ungültigen Daten abbrechen statt endlos zu laufen)
      while (game.history().length > ply) game.undo();
      while (game.history().length < ply) { if (!game.move(history[game.history().length])) return out; }
      const san = history[ply];
      const best = bestMove(game, 2, 900);
      const move = game.moves({ verbose: true }).find(m => m.san === san);
      if (!best || !move) continue;
      const mine = move.san === best.move.san ? best.score : moveValue(game, move, best.depth || 1);
      const loss = Math.max(0, Math.min(1000, best.score - mine));
      out.push({ ply, san, best: best.move.san, bestFrom: best.move.from, bestTo: best.move.to,
        from: move.from, to: move.to, loss, cls: classify(loss, move.san === best.move.san) });
      if (progress) progress(i + 1, plies.length);
    }
    return out;
  }

  // Einheitliche Schnittstelle für Worker und direkten Aufruf
  // moves: bisherige Züge (SAN) – so bleibt auch die Stellungswiederholung erhalten
  function handle(method, moves, args, progress) {
    const g = new global.Chess();
    if (method === 'analyze') return analyze(g, moves, args.plies, progress);
    moves.forEach(m => g.move(m));
    if (method === 'aiMove') return aiMove(g, args.level);
    if (method === 'hint') { const b = bestMove(g, 2, 1500); return b && b.move; }
    return null;
  }

  global.Engine = { evaluate, bestMove, moveValue, scoreMoves, aiMove, classify, analyze, handle, LEVELS, MATE };
})(typeof window !== 'undefined' ? window : globalThis);
