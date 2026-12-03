// ChessQueen – Schwierigkeitsstufen mit gemessener Spielstärke (Elo)
// Alle Werte wurden mit Testpartien eingemessen (siehe README, „Schwierigkeitsstufen“):
// Referenz ist das volle Stockfish 19 mit Elo-Begrenzung (UCI_Elo) bei 1 s pro Zug.
// Die Handy-Engine (Stockfish lite) ist schwächer als ihr eingestellter UCI_Elo-Wert,
// deshalb weichen die Einstellungen von den angezeigten Elo-Zahlen ab.
// gemessen: 1 ≈ 785, 2 ≈ 1120, 3 ≈ 1435, 4 ≈ 1700, 5 ≈ 1960, 6 ≈ 2390 (je ca. ±100)
// own = Stufe der eingebauten Ersatz-KI, falls Stockfish nicht verfügbar ist.
window.LEVELS = {
  1: { elo: 800,  own: 1, sf: { opts: { UCI_LimitStrength: 'false', 'Skill Level': 0 }, go: 'depth 1', blunder: 0.10 } },
  2: { elo: 1100, own: 2, sf: { opts: { UCI_LimitStrength: 'false', 'Skill Level': 0 }, go: 'depth 2' } },
  3: { elo: 1400, own: 3, sf: { opts: { UCI_LimitStrength: 'true', UCI_Elo: 1450 }, go: 'movetime 500' } },
  4: { elo: 1700, own: 4, sf: { opts: { UCI_LimitStrength: 'true', UCI_Elo: 1700 }, go: 'movetime 600' } },
  5: { elo: 2000, own: 4, sf: { opts: { UCI_LimitStrength: 'true', UCI_Elo: 2100 }, go: 'movetime 800' } },
  6: { elo: 2400, own: 4, sf: { opts: { UCI_LimitStrength: 'true', UCI_Elo: 2600 }, go: 'movetime 1000' } }
};
