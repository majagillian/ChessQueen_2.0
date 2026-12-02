// ChessQueen – lokale Speicherung (LocalStorage): Einstellungen, Profil, Statistik, laufende Partie
window.Store = (function () {
  'use strict';
  const KEY = 'chessqueen_v1';

  const defaults = {
    settings: { lang: 'de', theme: 'classic', view: '2d', difficulty: 2, color: 'w', feedback: true, sound: true, vibration: true,
      colors: { light: '', dark: '', frame: '', pw: '', pb: '' } }, // leere Farbe = Standard
    profile: { name: 'Spieler', elo: 800, points: 0 },
    games: [],   // {date, result, diff, elo, acc, moves}
    current: null // gespeicherte laufende Partie
  };

  let data;
  try { data = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { data = {}; }
  // fehlende Felder mit Standardwerten auffüllen
  data = {
    settings: Object.assign({}, defaults.settings, data.settings),
    profile: Object.assign({}, defaults.profile, data.profile),
    games: data.games || [],
    current: data.current || null
  };

  // Farbobjekt immer vollständig
  data.settings.colors = Object.assign({ light: '', dark: '', frame: '', pw: '', pb: '' }, data.settings.colors);

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* Speicher voll/gesperrt – ignorieren */ }
  }

  // Level aus Punkten: alle 300 Punkte ein Level
  function levelInfo() {
    const p = data.profile.points;
    return { level: Math.floor(p / 300) + 1, progress: (p % 300) / 300 };
  }

  // Partie-Ergebnis eintragen, Elo schätzen und Punkte vergeben
  function recordGame(result, diff, acc, moves) {
    const opp = (LEVELS[diff] || LEVELS[2]).elo;
    const me = data.profile.elo;
    const expected = 1 / (1 + Math.pow(10, (opp - me) / 400));
    const score = result === 'win' ? 1 : result === 'draw' ? 0.5 : 0;
    const k = data.games.length < 10 ? 40 : 24; // am Anfang schneller anpassen
    const delta = Math.round(k * (score - expected));
    data.profile.elo = Math.max(100, me + delta);

    let stars = 0;
    if (result === 'win') stars = acc >= 80 ? 3 : acc >= 60 ? 2 : 1;
    else if (result === 'draw') stars = 1;
    const pts = result === 'win' ? 50 * diff + stars * 10 : result === 'draw' ? 20 * diff : 5;
    const lvlBefore = levelInfo().level;
    data.profile.points += pts;

    data.games.push({ date: Date.now(), result, diff, elo: data.profile.elo, acc, moves });
    data.current = null;
    save();
    return { delta, stars, pts, levelUp: levelInfo().level > lvlBefore };
  }

  function reset() {
    data.profile = Object.assign({}, defaults.profile, { name: data.profile.name });
    data.games = [];
    data.current = null;
    save();
  }

  return {
    get settings() { return data.settings; },
    get profile() { return data.profile; },
    get games() { return data.games; },
    get current() { return data.current; },
    set current(v) { data.current = v; save(); },
    save, levelInfo, recordGame, reset
  };
})();
