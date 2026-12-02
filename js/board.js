// ChessQueen – Schachbrett-Darstellung (1D, 2D, 3D) mit farbigen Markierungen
window.Board = (function () {
  'use strict';
  const FILES = 'abcdefgh';
  // Buchstaben für die 1D-Ansicht (deutsche Kürzel)
  const LETTERS = { de: { k: 'K', q: 'D', r: 'T', b: 'L', n: 'S', p: 'B' }, en: { k: 'K', q: 'Q', r: 'R', b: 'B', n: 'N', p: 'P' } };

  let el, onTap, init3d = false, no3d = false;

  function init(container, tapHandler) {
    el = container;
    onTap = tapHandler;
    el.addEventListener('click', e => {
      const sq = e.target.closest('.sq');
      if (sq) onTap(sq.dataset.sq);
    });
  }

  /**
   * Zeichnet das Brett neu.
   * opts: { game, flipped, marks: {square: ['cls', ...]}, legal: [squares], view, theme }
   */
  function render(opts) {
    const { game, flipped, marks = {}, legal = [], view, theme } = opts;
    const wrap = el.parentElement.parentElement;
    wrap.className = 'board-wrap view-' + view + ' theme-' + theme;
    applyColors(wrap);
    const box3d = document.getElementById('board3d');
    // 3D-Ansicht: echte 3D-Grafik (three.js); Rückfall auf 2D, falls WebGL fehlt
    if (view === '3d' && !no3d) {
      try {
        if (!init3d) { Board3D.init(box3d, onTap); init3d = true; }
        el.parentElement.style.display = 'none';
        box3d.style.display = 'block';
        Board3D.render(opts);
        return;
      } catch (e) { no3d = true; }
    }
    el.parentElement.style.display = '';
    box3d.style.display = 'none';
    el.innerHTML = frameHtml(opts);
  }

  // HTML für Brett + Rahmen mit Koordinaten (1D/2D)
  function frameHtml(opts) {
    const { game, flipped, marks = {}, legal = [], view } = opts;
    const board = game.board();
    const lang = Store.settings.lang;
    let html = '';
    for (let i = 0; i < 8; i++) {
      for (let j = 0; j < 8; j++) {
        const r = flipped ? 7 - i : i;  // Zeile im chess.js-Brett (0 = Reihe 8)
        const c = flipped ? 7 - j : j;
        const sq = FILES[c] + (8 - r);
        const light = (r + c) % 2 === 0;
        const cls = ['sq', light ? 'light' : 'dark'].concat(marks[sq] || []);
        if (legal.includes(sq)) cls.push(board[r][c] ? 'legal-cap' : 'legal');
        let inner = '';
        const p = board[r][c];
        if (p) {
          if (view === '1d') {
            inner += '<span class="pc1 ' + p.color + '">' + (LETTERS[lang][p.type] || '●') + '</span>';
          } else {
            inner += '<svg class="pc ' + p.color + '" viewBox="0 0 40 40"><use href="#' + p.color + p.type + '"/></svg>';
          }
        }
        html += '<div class="' + cls.join(' ') + '" data-sq="' + sq + '">' + inner + '</div>';
      }
    }
    // Koordinaten außen am Rahmen (oben/unten Buchstaben, links/rechts Zahlen)
    const files = [...Array(8)].map((_, k) => FILES[flipped ? 7 - k : k]);
    const ranks = [...Array(8)].map((_, k) => flipped ? k + 1 : 8 - k);
    const row = arr => arr.map(x => '<span>' + x + '</span>').join('');
    return '<div class="cf ct">' + row(files) + '</div>' +
      '<div class="cr cl">' + row(ranks) + '</div>' +
      '<div class="board">' + html + '</div>' +
      '<div class="cr crr">' + row(ranks) + '</div>' +
      '<div class="cf cb">' + row(files) + '</div>';
  }

  // Statisches 2D-Brett in beliebigem Container (z. B. Partie nachspielen)
  function renderStatic(wrap, opts) {
    wrap.className = 'board-wrap view-2d theme-' + Store.settings.theme;
    applyColors(wrap);
    wrap.innerHTML = '<div class="frame">' + frameHtml(Object.assign({ view: '2d' }, opts)) + '</div>';
  }

  // Eigene Farben als CSS-Variablen setzen (leer = Farbe des Themes)
  function applyColors(target) {
    const col = Store.settings.colors || {};
    // Figurenfarben: eigene Wahl > aus eigenen Feldfarben abgeleitet > Farben des Themes
    const derived = {
      pw: col.pw || (col.light ? mix(col.light, '#ffffff', 0.45) : ''),
      pb: col.pb || (col.dark ? mix(col.dark, '#000000', 0.5) : '')
    };
    ['light', 'dark', 'frame', 'pw', 'pb'].forEach(k => {
      const v = col[k] || derived[k];
      if (v) target.style.setProperty('--' + k, v); else target.style.removeProperty('--' + k);
    });
    if (col.frame) target.style.setProperty('--frame3d', col.frame); else target.style.removeProperty('--frame3d');
    // eigene Feldfarben ersetzen auch Holz-/Marmor-Muster
    target.classList.toggle('custom-board', !!(col.light || col.dark));
  }

  // Zwei Hex-Farben mischen (amt = Anteil der Zielfarbe)
  function mix(hex, target, amt) {
    const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
    const a = p(hex), b = p(target);
    return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * amt).toString(16).padStart(2, '0')).join('');
  }

  return { init, render, renderStatic, applyColors };
})();
