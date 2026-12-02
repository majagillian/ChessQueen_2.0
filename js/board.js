// ChessQueen – Schachbrett-Darstellung (1D, 2D, 3D) mit farbigen Markierungen
window.Board = (function () {
  'use strict';
  const FILES = 'abcdefgh';
  // Buchstaben für die 1D-Ansicht (deutsche Kürzel)
  const LETTERS = { de: { k: 'K', q: 'D', r: 'T', b: 'L', n: 'S', p: 'B' }, en: { k: 'K', q: 'Q', r: 'R', b: 'B', n: 'N', p: 'P' } };

  let el, onTap;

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
    const wrap = el.parentElement;
    wrap.className = 'board-wrap view-' + view + ' theme-' + theme;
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
        // Koordinaten am Rand
        if (j === 0) inner += '<span class="coord rank">' + (8 - r) + '</span>';
        if (i === 7) inner += '<span class="coord file">' + FILES[c] + '</span>';
        const p = board[r][c];
        if (p) {
          if (view === '1d') {
            inner += '<span class="pc1 ' + p.color + '">' + (LETTERS[lang][p.type] || '●') + '</span>';
          } else {
            inner += '<svg class="pc" viewBox="0 0 40 40"><use href="#' + p.color + p.type + '"/></svg>';
          }
        }
        html += '<div class="' + cls.join(' ') + '" data-sq="' + sq + '">' + inner + '</div>';
      }
    }
    el.innerHTML = html;
  }

  return { init, render };
})();
