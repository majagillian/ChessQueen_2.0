// ChessQueen – Spiellogik: Züge, KI, Hinweise, Zurücknehmen, Eröffnungstrainer, Analyse
window.Game = (function () {
  'use strict';

  const MAX_HINTS = 5;
  const AI_HIGHLIGHT_MS = 5000; // Gegenzug 5 Sekunden einfärben
  const AI_DELAY_MS = 700;      // künstliche Bedenkzeit vor dem Gegenzug

  let S = null; // aktueller Spielzustand

  // Neue Partie starten
  // opts: { color: 'w'|'b'|'random', difficulty, opening (id oder null) }
  function start(opts) {
    let color = opts.color === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : opts.color;
    const opening = opts.opening ? OPENINGS.find(o => o.id === opts.opening) : null;
    if (opening) color = opening.side;
    S = {
      chess: new Chess(),
      color,
      diff: opts.difficulty,
      hintsLeft: MAX_HINTS,
      records: [],          // Analyse je Spielerzug
      selected: null,
      hint: null,           // {from,to}
      aiMark: null,         // {from,to} – letzter Gegenzug
      aiTimer: null, markTimer: null, token: 0, busy: false,
      opening, openingActive: !!opening,
      over: false
    };
    render();
    if (S.color !== S.chess.turn()) scheduleAi();
    persist();
  }

  // Gespeicherte Partie fortsetzen
  function resume(saved) {
    const chess = new Chess();
    chess.load_pgn(saved.pgn);
    S = {
      chess, color: saved.color, diff: saved.diff, hintsLeft: saved.hintsLeft, records: saved.records || [],
      selected: null, hint: null, aiMark: null, aiTimer: null, markTimer: null, token: 0, busy: false,
      opening: saved.opening ? OPENINGS.find(o => o.id === saved.opening) : null,
      openingActive: !!saved.openingActive, over: false
    };
    render();
    if (S.color !== S.chess.turn()) scheduleAi();
  }

  // Laufende Partie lokal speichern
  function persist() {
    if (!S || S.over) return;
    Store.current = {
      pgn: S.chess.pgn(), color: S.color, diff: S.diff, hintsLeft: S.hintsLeft, records: S.records,
      opening: S.opening && S.opening.id, openingActive: S.openingActive
    };
  }

  // Nächster Zug laut Eröffnungsbuch (oder null)
  function bookMove() {
    if (!S.openingActive) return null;
    const ply = S.chess.history().length;
    const san = S.opening.moves[ply];
    if (!san) return null;
    return S.chess.moves({ verbose: true }).find(m => m.san === san) || null;
  }

  // Prüft, ob die Partie noch dem Eröffnungsbuch folgt
  function checkOpening() {
    if (!S.openingActive) return;
    const hist = S.chess.history();
    const book = S.opening.moves;
    const follows = hist.every((m, i) => m === book[i]);
    if (!follows) {
      S.openingActive = false;
      UI.popup(t('openingLeft'));
    } else if (hist.length >= book.length) {
      S.openingActive = false;
      UI.popup(t('openingDone'), true);
    }
  }

  // Tipp auf ein Feld
  function tap(sq) {
    if (!S || S.over || S.chess.turn() !== S.color || S.aiTimer || S.busy) return;
    const piece = S.chess.get(sq);
    if (S.selected) {
      const move = S.chess.moves({ square: S.selected, verbose: true }).find(m => m.to === sq);
      if (move) {
        // Bauernumwandlung: Spieler wählt die neue Figur
        if (move.promotion) UI.promotion(S.color, type => playerMove(move, type));
        else playerMove(move);
        return;
      }
    }
    // eigene Figur auswählen / abwählen
    S.selected = piece && piece.color === S.color && S.selected !== sq ? sq : null;
    render();
  }

  // Spielerzug ausführen inkl. Bewertung
  function playerMove(move, promo) {
    if (promo) move = S.chess.moves({ square: move.from, verbose: true }).find(m => m.to === move.to && m.promotion === promo);
    // Schnelle Bewertung (Tiefe 1 + Ruhesuche) für die Rückmeldung direkt nach dem Zug
    const scored = Engine.scoreMoves(S.chess, 1);
    const best = scored[0];
    const mine = scored.find(x => x.move.san === move.san) || best;
    const loss = Math.max(0, Math.min(1000, best.score - mine.score));
    const rec = { ply: S.chess.history().length, san: move.san, best: best.move.san, loss, cls: Engine.classify(loss, move.san === best.move.san) };

    const done = S.chess.move({ from: move.from, to: move.to, promotion: move.promotion });
    Sound.forMove(done, S.chess);
    S.records.push(rec);
    S.selected = null; S.hint = null;
    clearAiMark();
    if (Store.settings.feedback) UI.toast(icon(rec.cls) + ' ' + t(rec.cls), rec.cls);
    checkOpening();
    render();
    persist();
    if (!checkEnd()) scheduleAi();
  }

  function icon(cls) {
    return { best: '★', good: '👍', inaccuracy: '?!', mistake: '?', blunder: '??' }[cls];
  }

  // Gegenzug: KI rechnet im Hintergrund, Zug erscheint nach mindestens AI_DELAY_MS
  function scheduleAi() {
    UI.status(t('thinking'));
    const token = ++S.token;
    const book = bookMove();
    const calc = book ? Promise.resolve(book) : AI.request('aiMove', S.chess.history(), { level: S.diff });
    const wait = new Promise(r => { S.aiTimer = setTimeout(r, AI_DELAY_MS); });
    Promise.all([calc, wait]).then(([m]) => {
      if (!S || token !== S.token || S.over) return; // inzwischen zurückgenommen/beendet
      S.aiTimer = null;
      if (!m) return;
      const done = S.chess.move({ from: m.from, to: m.to, promotion: m.promotion || 'q' });
      Sound.forMove(done, S.chess);
      // Gegenzug für 5 Sekunden einfärben
      S.aiMark = { from: done.from, to: done.to };
      clearTimeout(S.markTimer);
      S.markTimer = setTimeout(() => { S.aiMark = null; render(); }, AI_HIGHLIGHT_MS);
      checkOpening();
      render();
      persist();
      checkEnd();
    });
  }

  function clearAiMark() { S.aiMark = null; clearTimeout(S.markTimer); }

  // Hinweis anzeigen (max. 5 pro Spiel)
  function hint() {
    if (!S || S.over || S.chess.turn() !== S.color || S.aiTimer || S.busy) return;
    if (S.hintsLeft <= 0) { UI.toast(t('noHints')); return; }
    const book = bookMove();
    if (book) return showHint(book);
    S.busy = true;
    UI.status('💡 …');
    const token = S.token;
    AI.request('hint', S.chess.history()).then(b => {
      S.busy = false;
      if (token === S.token && b && !S.over) showHint(b); else render();
    });
  }
  function showHint(b) {
    S.hintsLeft--;
    S.hint = { from: b.from, to: b.to };
    S.selected = b.from;
    UI.toast('💡 ' + t('hintShown'));
    render();
    persist();
  }

  // Beliebig viele Züge zurücknehmen (bis der Spieler wieder am Zug ist)
  function undo() {
    if (!S || S.over) return;
    if (S.aiTimer) { clearTimeout(S.aiTimer); S.aiTimer = null; }
    S.token++; S.busy = false; // laufende KI-Antworten verwerfen
    const hist = S.chess.history();
    if (!hist.length) return;
    S.chess.undo();
    while (S.chess.history().length && S.chess.turn() !== S.color) S.chess.undo();
    // Wenn der Computer beginnt und nichts mehr übrig ist: Computer zieht neu
    const len = S.chess.history().length;
    S.records = S.records.filter(r => r.ply < len);
    S.selected = null; S.hint = null;
    clearAiMark();
    // Eröffnungstrainer wieder aktivieren, wenn die Stellung noch im Buch liegt
    if (S.opening) {
      const h = S.chess.history();
      S.openingActive = h.length < S.opening.moves.length && h.every((m, i) => m === S.opening.moves[i]);
    }
    render();
    persist();
    if (S.chess.turn() !== S.color) scheduleAi();
  }

  function resign() {
    if (!S || S.over) return;
    UI.confirm(t('confirmResign'), () => finish('loss', 'byResign'));
  }

  // Spielende prüfen
  function checkEnd() {
    const c = S.chess;
    if (!c.game_over()) return false;
    if (c.in_checkmate()) finish(c.turn() === S.color ? 'loss' : 'win', 'byMate');
    else if (c.in_stalemate()) finish('draw', 'byStalemate');
    else if (c.in_threefold_repetition()) finish('draw', 'byRepetition');
    else if (c.insufficient_material()) finish('draw', 'byMaterial');
    else finish('draw', 'by50');
    return true;
  }

  function finish(result, reason) {
    S.over = true;
    S.token++;
    clearTimeout(S.aiTimer); S.aiTimer = null;
    Store.current = null;
    const history = S.chess.history();
    const quick = S.records, diff = S.diff, color = S.color; // festhalten – S kann durch neues Spiel ersetzt werden
    Sound.play(result);
    // Ergebnis-Screen sofort zeigen, Analyse läuft im Hintergrund
    const shown = new Promise(r => setTimeout(() => { App.showGameOver({ result, reason, history, color, pending: true }); r(); }, result === 'win' ? 700 : 1000));
    const analysis = AI.request('analyze', history, { plies: quick.map(r => r.ply) }, (d, n) => App.analysisProgress(d, n));
    // Analyse erst anzeigen, wenn der Ergebnis-Screen sichtbar ist
    Promise.all([analysis, shown]).then(([records]) => {
      if (!records || !records.length) records = quick;
      // Genauigkeit: Durchschnitt aus 100 - Verlust/3 je Zug
      const acc = records.length
        ? Math.round(records.reduce((a, r) => a + Math.max(0, 100 - r.loss / 3), 0) / records.length) : 0;
      const res = Store.recordGame(result, diff, acc, records.length);
      App.showAnalysis({ result, reason, acc, records, history, color, ...res });
    });
  }

  // Brett + Statusleiste zeichnen
  function render() {
    if (!S) return;
    const marks = {};
    const add = (sq, c) => { (marks[sq] = marks[sq] || []).push(c); };
    const hist = S.chess.history({ verbose: true });
    const last = hist[hist.length - 1];
    if (last && !S.aiMark) { add(last.from, 'last'); add(last.to, 'last'); }
    if (S.aiMark) { add(S.aiMark.from, 'ai-from'); add(S.aiMark.to, 'ai-to'); }
    // Eröffnungstrainer: nächsten Buchzug markieren
    if (S.chess.turn() === S.color && !S.aiTimer) {
      const bm = bookMove();
      if (bm) { add(bm.from, 'book'); add(bm.to, 'book'); }
    }
    if (S.hint) { add(S.hint.from, 'hint'); add(S.hint.to, 'hint'); }
    if (S.selected) add(S.selected, 'sel');
    if (S.chess.in_check()) {
      const b = S.chess.board();
      for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
        const p = b[r][c];
        if (p && p.type === 'k' && p.color === S.chess.turn()) add('abcdefgh'[c] + (8 - r), 'check');
      }
    }
    const legal = S.selected ? S.chess.moves({ square: S.selected, verbose: true }).map(m => m.to) : [];
    Board.render({ game: S.chess, flipped: S.color === 'b', marks, legal, view: Store.settings.view, theme: Store.settings.theme });

    if (!S.over && !S.aiTimer && !S.busy) {
      let st = S.chess.in_check() ? t('check') + ' ' : '';
      st += S.chess.turn() === S.color ? t('yourTurn') : t('thinking');
      if (bookMove() && S.chess.turn() === S.color) st = '📖 ' + t('openingNext');
      UI.status(st);
    }
    UI.gameInfo({ hintsLeft: S.hintsLeft, color: S.color, diff: S.diff, opening: S.opening, moves: hist.length });
  }

  function stop() {
    if (S) { clearTimeout(S.aiTimer); clearTimeout(S.markTimer); S.aiTimer = null; }
  }

  return { start, resume, tap, hint, undo, resign, render, stop, get state() { return S; } };
})();
