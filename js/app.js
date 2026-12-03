// ChessQueen – App-Steuerung: Navigation, Screens, Einstellungen, Statistik, Konfetti
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const THEMES = ['classic', 'forest', 'wood', 'marble', 'ocean', 'night', 'tournament'];
  window.App = {};
  let lastStart = null; // letzte Spiel-Optionen für "Nochmal spielen"

  /* ---------- UI-Hilfsfunktionen (global für game.js) ---------- */
  let toastTimer;
  window.UI = {
    toast(msg, cls) {
      const el = $('toast');
      el.textContent = msg;
      el.className = 'toast show ' + (cls || '');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => { el.className = 'toast'; }, 1800);
    },
    status(msg) { $('status').textContent = msg; },
    popup(msg, celebrate) {
      showModal(msg, [{ label: t('ok'), primary: true }]);
      if (celebrate) confetti(80);
    },
    confirm(msg, onYes) {
      showModal(msg, [{ label: t('no') }, { label: t('yes'), primary: true, fn: onYes }]);
    },
    // Auswahl der Figur bei der Bauernumwandlung
    promotion(color, onPick) {
      $('promoBtns').innerHTML = ['q', 'r', 'b', 'n'].map(p =>
        '<button class="promo-btn" data-p="' + p + '"><svg class="pc" viewBox="0 0 40 40"><use href="#' + color + p + '"/></svg></button>').join('');
      Board.applyColors($('promo'));
      $('promo').classList.add('show');
      $('promoBtns').onclick = e => {
        const b = e.target.closest('[data-p]');
        if (!b) return;
        $('promo').classList.remove('show');
        onPick(b.dataset.p);
      };
    },
    gameInfo(info) {
      $('hintCount').textContent = info.hintsLeft;
      $('btnHint').classList.toggle('disabled', info.hintsLeft <= 0);
      $('gDiff').textContent = t('d' + info.diff) + ' · ~' + LEVELS[info.diff].elo;
      $('gColor').textContent = info.color === 'w' ? '♔ ' + t('white') : '♚ ' + t('black');
      const o = $('gOpening');
      o.textContent = info.opening ? '📖 ' + info.opening.name[Store.settings.lang] : '';
      o.style.display = info.opening ? '' : 'none';
      $('viewLbl').textContent = Store.settings.view.toUpperCase();
    }
  };

  function showModal(msg, buttons) {
    $('modalText').textContent = msg;
    const box = $('modalBtns');
    box.innerHTML = '';
    buttons.forEach(b => {
      const btn = document.createElement('button');
      btn.className = 'btn ' + (b.primary ? 'primary' : 'ghost');
      btn.textContent = b.label;
      btn.onclick = () => { $('modal').classList.remove('show'); if (b.fn) b.fn(); };
      box.appendChild(btn);
    });
    $('modal').classList.add('show');
  }

  /* ---------- Navigation ---------- */
  let current = 'home';
  function show(name) {
    if (current === 'game' && name !== 'game') Game.stop();
    current = name;
    document.querySelectorAll('.screen').forEach(s => s.classList.toggle('active', s.id === 'scr-' + name));
    // aktiven Tab markieren (Spiel und Ergebnis gehören zum Tab „Spielen“)
    const tab = (name === 'over') ? 'game' : name;
    document.querySelectorAll('#tabbar [data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
    window.scrollTo(0, 0);
    if (name === 'home') renderHome();
    if (name === 'profile') renderProfile();
    if (name === 'settings') renderSettings();
    if (name === 'openings') renderOpenings();
    renderTop();
  }
  // Tab „Spielen“: laufende Partie fortsetzen, sonst neue Partie starten
  function tabGame() {
    if (current === 'game') return;
    if (Store.current) { show('game'); Game.resume(Store.current); }
    else startGame();
  }

  function nav(target) {
    if (target === 'newgame') return startGame();
    show(target);
  }

  function startGame(openingId) {
    const s = Store.settings;
    lastStart = { color: s.color, difficulty: s.difficulty, opening: openingId || null };
    show('game');
    Game.start(lastStart);
  }

  function renderTop() {
    $('topElo').textContent = 'Elo ' + Store.profile.elo;
  }

  /* ---------- Segment-Buttons (Auswahlknöpfe) ---------- */
  function bindSeg(id, key, parse) {
    const seg = $(id);
    seg.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      Store.settings[key] = parse ? parse(b.dataset.v) : b.dataset.v;
      Store.save();
      syncSegs();
      if (key === 'lang') { applyI18n(); renderSettings(); }
    });
  }
  function syncSegs() {
    const s = Store.settings;
    const map = { segDiff: s.difficulty, segDiff2: s.difficulty, segColor: s.color, segColor2: s.color,
      segViewHome: s.view, segView: s.view, segLang: s.lang };
    Object.keys(map).forEach(id => {
      $(id).querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === String(map[id])));
    });
  }

  /* ---------- Startseite ---------- */
  function renderHome() {
    const p = Store.profile, l = Store.levelInfo();
    $('homeName').textContent = p.name;
    $('homeElo').textContent = p.elo;
    $('homeLevel').textContent = l.level;
    $('homePoints').textContent = p.points;
    $('homeProgress').style.width = Math.round(l.progress * 100) + '%';
    $('btnContinue').style.display = Store.current ? '' : 'none';
    syncSegs();
  }

  /* ---------- Eröffnungen ---------- */
  function renderOpenings() {
    const lang = Store.settings.lang;
    ['w', 'b'].forEach(side => {
      $(side === 'w' ? 'openW' : 'openB').innerHTML = OPENINGS.filter(o => o.side === side).map(o =>
        '<button class="list-item" data-open="' + o.id + '"><b>' + o.name[lang] + '</b><small>' + o.desc[lang] +
        '</small><span class="moves">' + o.moves.slice(0, 6).join(' ') + ' …</span></button>').join('');
    });
  }

  /* ---------- Einstellungen ---------- */
  function renderSettings() {
    syncSegs();
    $('chkFeedback').checked = Store.settings.feedback;
    $('chkSound').checked = Store.settings.sound;
    $('chkVibration').checked = Store.settings.vibration;
    $('themes').innerHTML = THEMES.map(th =>
      '<button class="theme-btn theme-' + th + (Store.settings.theme === th ? ' on' : '') + '" data-theme="' + th + '">' +
      '<span class="mini"><i class="light"><svg viewBox="0 0 40 40"><use href="#wq"/></svg></i><i class="dark"><svg viewBox="0 0 40 40"><use href="#bn"/></svg></i>' +
      '<i class="dark"><svg viewBox="0 0 40 40"><use href="#wn"/></svg></i><i class="light"><svg viewBox="0 0 40 40"><use href="#bq"/></svg></i></span>' +
      '<b>' + t('t_' + th) + '</b></button>').join('');
    renderColors();
  }

  // Farbwähler + Vorschau (zeigt aktuelle Farben: eigene oder vom Theme)
  function renderColors() {
    const prev = $('colorPreview');
    prev.className = 'board-wrap color-preview theme-' + Store.settings.theme;
    Board.applyColors(prev);
    const pc = (code, light) => '<i class="' + (light ? 'light' : 'dark') + '"><svg class="pc" viewBox="0 0 40 40"><use href="#' + code + '"/></svg></i>';
    prev.innerHTML = '<div class="pv">' + pc('wk', true) + pc('bq', false) + pc('wn', true) + pc('bn', false) + pc('wr', true) + pc('bp', false) + '</div>';
    const st = getComputedStyle(prev);
    const toHex = v => {
      v = v.trim();
      if (/^#[0-9a-f]{6}$/i.test(v)) return v;
      if (/^#[0-9a-f]{3}$/i.test(v)) return '#' + v.slice(1).split('').map(c => c + c).join('');
      return '#000000';
    };
    const defaults = { light: st.getPropertyValue('--light'), dark: st.getPropertyValue('--dark'), frame: st.getPropertyValue('--frame'), pw: st.getPropertyValue('--pw'), pb: st.getPropertyValue('--pb') };
    document.querySelectorAll('[data-color]').forEach(inp => {
      const k = inp.dataset.color;
      inp.value = toHex(Store.settings.colors[k] || defaults[k]);
    });
  }

  /* ---------- Profil + Diagramme ---------- */
  function renderProfile() {
    const p = Store.profile, g = Store.games;
    $('pName').value = p.name;
    $('pElo').textContent = p.elo;
    $('pLevel').textContent = Store.levelInfo().level;
    $('pPoints').textContent = p.points;
    $('pGames').textContent = g.length;
    $('pWins').textContent = g.filter(x => x.result === 'win').length;
    $('pDraws').textContent = g.filter(x => x.result === 'draw').length;
    $('pLosses').textContent = g.filter(x => x.result === 'loss').length;
    // Letzte 10 Partien (neueste zuerst)
    const icons = { win: '🏆', draw: '🤝', loss: '❌' };
    const locale = Store.settings.lang === 'en' ? 'en-GB' : 'de-DE';
    $('pRecent').innerHTML = g.length ? g.slice(-10).reverse().map(x =>
      '<li class="' + x.result + '"><span>' + icons[x.result] + ' <b>' + t(x.result) + '</b> · ' + t('d' + x.diff) + '</span>' +
      '<span class="muted">' + new Date(x.date).toLocaleDateString(locale, { day: '2-digit', month: '2-digit' }) +
      ' · ' + x.acc + '% · Elo ' + x.elo + '</span></li>').join('') : '<li class="muted">' + t('noGames') + '</li>';
    requestAnimationFrame(() => { drawEloChart(); drawDiffChart(); });
  }

  // Farbwerte aus CSS lesen
  const css = v => getComputedStyle(document.documentElement).getPropertyValue(v).trim();

  function prepCanvas(c) {
    const dpr = window.devicePixelRatio || 1;
    const w = c.clientWidth, h = c.height / (c._dpr || 1);
    c._dpr = dpr;
    c.width = w * dpr; c.height = h * dpr;
    const ctx = c.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.font = '12px system-ui, sans-serif';
    return { ctx, w, h };
  }

  // Liniendiagramm: Elo-Verlauf
  function drawEloChart() {
    const { ctx, w, h } = prepCanvas($('chartElo'));
    const pts = [800].concat(Store.games.map(g => g.elo));
    ctx.clearRect(0, 0, w, h);
    if (pts.length < 2) { ctx.fillStyle = css('--muted'); ctx.fillText(t('noGames'), 10, h / 2); return; }
    const min = Math.min(...pts) - 20, max = Math.max(...pts) + 20;
    const L = 40, R = 10, T = 10, B = 20;
    const x = i => L + (i / (pts.length - 1)) * (w - L - R);
    const y = v => T + (1 - (v - min) / (max - min)) * (h - T - B);
    // Gitternetz + Achsenbeschriftung
    ctx.strokeStyle = css('--line'); ctx.fillStyle = css('--muted'); ctx.lineWidth = 1;
    [min, (min + max) / 2, max].forEach(v => {
      ctx.beginPath(); ctx.moveTo(L, y(v)); ctx.lineTo(w - R, y(v)); ctx.stroke();
      ctx.fillText(Math.round(v), 4, y(v) + 4);
    });
    // Linie
    ctx.strokeStyle = css('--primary'); ctx.lineWidth = 2.5; ctx.beginPath();
    pts.forEach((v, i) => (i ? ctx.lineTo(x(i), y(v)) : ctx.moveTo(x(i), y(v))));
    ctx.stroke();
    // Endpunkt
    ctx.fillStyle = css('--accent');
    ctx.beginPath(); ctx.arc(x(pts.length - 1), y(pts[pts.length - 1]), 4, 0, 7); ctx.fill();
  }

  // Balkendiagramm: Siege/Remis/Niederlagen je Stufe
  function drawDiffChart() {
    const { ctx, w, h } = prepCanvas($('chartDiff'));
    ctx.clearRect(0, 0, w, h);
    const g = Store.games;
    if (!g.length) { ctx.fillStyle = css('--muted'); ctx.fillText(t('noGames'), 10, h / 2); return; }
    const cols = [1, 2, 3, 4, 5, 6].map(d => ({
      d, win: g.filter(x => x.diff === d && x.result === 'win').length,
      draw: g.filter(x => x.diff === d && x.result === 'draw').length,
      loss: g.filter(x => x.diff === d && x.result === 'loss').length
    }));
    const max = Math.max(1, ...cols.map(c => c.win + c.draw + c.loss));
    const bw = (w - 20) / 6, B = 22, H = h - B - 8;
    const colors = { win: css('--primary'), draw: css('--accent'), loss: '#B91C1C' };
    cols.forEach((c, i) => {
      let yy = h - B;
      ['win', 'draw', 'loss'].forEach(k => {
        const hh = (c[k] / max) * H;
        ctx.fillStyle = colors[k];
        ctx.fillRect(10 + i * bw + bw * 0.2, yy - hh, bw * 0.6, hh);
        yy -= hh;
      });
      ctx.fillStyle = css('--text');
      ctx.textAlign = 'center';
      ctx.font = '11px system-ui, sans-serif';
      ctx.fillText(t('d' + c.d), 10 + i * bw + bw / 2, h - 6);
      ctx.textAlign = 'left';
    });
  }

  /* ---------- Game Over ---------- */
  // Ergebnis-Screen: zuerst nur Ergebnis, Analyse folgt (siehe showAnalysis)
  App.showGameOver = function (r) {
    show('over');
    $('oStars').innerHTML = [1, 2, 3].map(() => '<span>★</span>').join('');
    $('oTitle').textContent = t(r.result);
    $('oReason').textContent = t(r.reason);
    ['oAcc', 'oElo', 'oPts'].forEach(id => { $(id).textContent = '…'; });
    $('oSummary').innerHTML = ''; $('oList').innerHTML = '';
    $('oPending').style.display = '';
    $('oProgTxt').textContent = t('analyzing');
    $('oProg').style.width = '0%';
    replay = { history: r.history, color: r.color, records: [], idx: r.history.length, focus: null };
    renderReplay();
    if (r.result === 'win') confetti(160);
  };

  App.analysisProgress = function (done, total) {
    $('oProgTxt').textContent = t('analyzing') + ' ' + done + '/' + total;
    $('oProg').style.width = Math.round(done / total * 100) + '%';
  };

  // Ergebnis der gründlichen Analyse anzeigen
  App.showAnalysis = function (r) {
    $('oPending').style.display = 'none';
    $('oStars').innerHTML = [1, 2, 3].map(i => '<span class="' + (i <= r.stars ? 'on' : '') + '">★</span>').join('');
    $('oReason').textContent = t(r.reason) + (r.levelUp ? ' · 🎉 Level ' + Store.levelInfo().level + '!' : '');
    $('oAcc').textContent = r.acc + '%';
    $('oElo').textContent = Store.profile.elo + ' (' + (r.delta >= 0 ? '+' : '') + r.delta + ')';
    $('oPts').textContent = '+' + r.pts;
    // Zusammenfassung je Kategorie
    const cats = ['best', 'good', 'inaccuracy', 'mistake', 'blunder'];
    $('oSummary').innerHTML = cats.map(c =>
      '<span class="chip ' + c + '">' + r.records.filter(x => x.cls === c).length + ' ' + t(c) + '</span>').join('') +
      (r.records.length ? '<p class="muted small">' + t('tapMove') + '</p>' : '');
    // Liste aller eigenen Züge – antippen zeigt den Zug auf dem Brett
    $('oList').innerHTML = r.records.length ? r.records.map((x, i) =>
      '<li class="' + x.cls + '" data-rec="' + i + '"><span class="mv">' + (Math.floor(x.ply / 2) + 1) + (x.ply % 2 ? '… ' : '. ') + x.san +
      '</span><span class="cl">' + t(x.cls) + '</span>' +
      (x.cls !== 'best' && x.cls !== 'good' ? '<span class="bt">' + t('better') + ': ' + x.best + '</span>' : '') +
      '</li>').join('') : '<li>' + t('noMoves') + '</li>';
    if (replay && current === 'over') { replay.records = r.records; renderReplay(); }
    renderTop();
  };

  /* ---------- Partie nachspielen ---------- */
  let replay = null;
  function renderReplay() {
    if (!replay) return;
    const R = replay, chess = new Chess(), marks = {};
    const add = (sq, c) => { (marks[sq] = marks[sq] || []).push(c); };
    const n = R.history.length;
    const upto = R.focus ? R.focus.ply : R.idx;
    for (let i = 0; i < upto; i++) chess.move(R.history[i]);
    let info;
    const num = ply => (Math.floor(ply / 2) + 1) + (ply % 2 ? '… ' : '. ');
    if (R.focus) {
      // Stellung vor dem eigenen Zug: rot = gespielt, grün = besser
      const f = R.focus;
      add(f.from, 'bad'); add(f.to, 'bad');
      if (f.cls !== 'best') { add(f.bestFrom, 'hint'); add(f.bestTo, 'hint'); }
      info = '<b>' + num(f.ply) + f.san + '</b> – <span class="' + f.cls + ' cl">' + t(f.cls) + '</span>' +
        (f.cls !== 'best' ? '<br><small>' + f.san + ' ' + t('played') + ' · ' + f.best + ' ' + t('betterGreen') + '</small>' : '');
    } else {
      const h = chess.history({ verbose: true }), last = h[h.length - 1];
      if (last) { add(last.from, 'last'); add(last.to, 'last'); }
      const rec = R.records.find(x => x.ply === upto - 1);
      info = upto === 0 || !last ? t('start') : '<b>' + t('move') + ' ' + upto + '/' + n + ': ' + num(upto - 1) + last.san + '</b>' +
        (rec ? ' – <span class="' + rec.cls + ' cl">' + t(rec.cls) + '</span>' : '');
    }
    Board.renderStatic($('replayBoard'), { game: chess, flipped: R.color === 'b', marks });
    $('replayInfo').innerHTML = info;
  }
  function replayStep(cmd) {
    if (!replay) return;
    const R = replay;
    if (R.focus) { R.idx = R.focus.ply; R.focus = null; }
    const n = R.history.length;
    R.idx = cmd === 'first' ? 0 : cmd === 'last' ? n : cmd === 'prev' ? Math.max(0, R.idx - 1) : Math.min(n, R.idx + 1);
    renderReplay();
  }

  /* ---------- Konfetti ---------- */
  function confetti(n) {
    const c = $('confetti'), ctx = c.getContext('2d');
    c.width = innerWidth; c.height = innerHeight;
    const colors = ['#10B981', '#34D399', '#E5B53A', '#FDE68A', '#ECFDF5'];
    const parts = Array.from({ length: n }, () => ({
      x: Math.random() * c.width, y: -20 - Math.random() * c.height * 0.5,
      vx: (Math.random() - 0.5) * 3, vy: 2 + Math.random() * 4, r: Math.random() * 6,
      s: 5 + Math.random() * 6, col: colors[Math.floor(Math.random() * colors.length)]
    }));
    let frames = 0;
    (function loop() {
      ctx.clearRect(0, 0, c.width, c.height);
      parts.forEach(p => {
        p.x += p.vx; p.y += p.vy; p.r += 0.1;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
        ctx.fillStyle = p.col; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
        ctx.restore();
      });
      if (++frames < 220) requestAnimationFrame(loop); else ctx.clearRect(0, 0, c.width, c.height);
    })();
  }

  /* ---------- Ereignisse verbinden ---------- */
  function bind() {
    $('tabbar').addEventListener('click', e => {
      const b = e.target.closest('[data-tab]');
      if (!b) return;
      if (b.dataset.tab === 'game') tabGame(); else show(b.dataset.tab);
    });
    document.addEventListener('click', e => {
      const n = e.target.closest('[data-nav]');
      if (n) nav(n.dataset.nav);
      const o = e.target.closest('[data-open]');
      if (o) startGame(o.dataset.open);
      const rp = e.target.closest('[data-rp]');
      if (rp) replayStep(rp.dataset.rp);
      const rec = e.target.closest('[data-rec]');
      if (rec && replay && replay.records[rec.dataset.rec]) {
        replay.focus = replay.records[rec.dataset.rec];
        renderReplay();
        $('replayBoard').scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      const th = e.target.closest('[data-theme]');
      if (th) {
        // Theme wählen setzt eigene Farben zurück – Figuren passen dann zum Brett
        Object.assign(Store.settings.colors, { light: '', dark: '', frame: '', pw: '', pb: '' });
        Store.settings.theme = th.dataset.theme; Store.save(); renderSettings();
      }
    });
    bindSeg('segDiff', 'difficulty', Number); bindSeg('segDiff2', 'difficulty', Number);
    bindSeg('segColor', 'color'); bindSeg('segColor2', 'color');
    bindSeg('segViewHome', 'view'); bindSeg('segView', 'view');
    bindSeg('segLang', 'lang');
    $('chkFeedback').onchange = e => { Store.settings.feedback = e.target.checked; Store.save(); };
    $('chkSound').onchange = e => { Store.settings.sound = e.target.checked; Store.save(); if (e.target.checked) Sound.play('move'); };
    $('chkVibration').onchange = e => { Store.settings.vibration = e.target.checked; Store.save(); if (e.target.checked && navigator.vibrate) navigator.vibrate(40); };
    $('pName').onchange = e => { Store.profile.name = e.target.value.trim() || 'Spieler'; Store.save(); };
    $('btnStart').onclick = () => startGame();
    $('btnContinue').onclick = () => { show('game'); Game.resume(Store.current); };
    $('btnAgain').onclick = () => { show('game'); Game.start(lastStart || Store.settings); };
    $('btnHint').onclick = () => Game.hint();
    $('btnUndo').onclick = () => Game.undo();
    $('btnResign').onclick = () => Game.resign();
    // Ansicht im Spiel direkt umschalten: 1D -> 2D -> 3D
    $('btnView').onclick = () => {
      const order = ['1d', '2d', '3d'];
      Store.settings.view = order[(order.indexOf(Store.settings.view) + 1) % 3];
      Store.save(); Game.render();
    };
    document.querySelectorAll('[data-color]').forEach(inp => {
      inp.addEventListener('input', () => {
        Store.settings.colors[inp.dataset.color] = inp.value;
        Store.save();
        renderColors();
      });
    });
    $('btnColorsReset').onclick = () => {
      Store.settings.colors = { light: '', dark: '', frame: '', pw: '', pb: '' };
      Store.save(); renderSettings();
    };
    $('btnReset').onclick = () => UI.confirm(t('confirmReset'), () => { Store.reset(); show('home'); });
    Board.init($('board'), sq => Game.tap(sq));
  }

  /* ---------- Start ---------- */
  bind();
  applyI18n();
  show('home');

  // Installieren: Chrome/Android meldet, dass die App installierbar ist -> eigenen Knopf zeigen
  let installEvent = null;
  const installBtns = [$('installHome')];
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    installEvent = e;
    installBtns.forEach(b => { b.hidden = false; });
  });
  installBtns.forEach(b => b.addEventListener('click', () => {
    if (!installEvent) return;
    installEvent.prompt();
    installEvent.userChoice.finally(() => {
      installEvent = null;
      installBtns.forEach(x => { x.hidden = true; });
    });
  }));
  window.addEventListener('appinstalled', () => UI.toast(t('installed')));

  // Stockfish im Hintergrund vorladen (falls möglich)
  if (window.SF) SF.start().catch(() => {});

  // Offline-Fähigkeit über Service Worker (nur bei http/https möglich)
  // In der Android-App (Capacitor) liegen alle Dateien bereits im Gerät – dort kein Service Worker nötig
  const nativeApp = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  if (!nativeApp && 'serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
