// ChessQueen – Schwierigkeitsstufen mit realistischer Spielstärke (Elo)
// Stufen 3–6 nutzen die kalibrierte Elo-Begrenzung von Stockfish (UCI_Elo).
// Stufen 1–2 liegen unter dem Minimum von Stockfish (1320) und wurden per
// Testpartien gegen die kalibrierte Stufe Elo 1320 eingemessen (siehe README).
// own = Stufe der eingebauten Ersatz-KI, falls Stockfish nicht verfügbar ist.
window.LEVELS = {
  1: { elo: 800,  own: 1, sf: { opts: { UCI_LimitStrength: 'false', 'Skill Level': 0 }, go: 'depth 1', blunder: 0.15 } },
  2: { elo: 1100, own: 2, sf: { opts: { UCI_LimitStrength: 'false', 'Skill Level': 0 }, go: 'depth 3' } },
  3: { elo: 1400, own: 3, sf: { opts: { UCI_LimitStrength: 'true', UCI_Elo: 1400 }, go: 'movetime 500' } },
  4: { elo: 1700, own: 4, sf: { opts: { UCI_LimitStrength: 'true', UCI_Elo: 1700 }, go: 'movetime 600' } },
  5: { elo: 2000, own: 4, sf: { opts: { UCI_LimitStrength: 'true', UCI_Elo: 2000 }, go: 'movetime 700' } },
  6: { elo: 2400, own: 4, sf: { opts: { UCI_LimitStrength: 'true', UCI_Elo: 2400 }, go: 'movetime 800' } }
};
