// ChessQueen – Töne (synthetisch per WebAudio, keine Dateien nötig) und Vibration
window.Sound = (function () {
  'use strict';
  let ctx = null;

  function ac() {
    if (!ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      ctx = new C();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  // Kurzes "Klacken" wie Holz auf Holz
  function knock(time, freq, vol) {
    const a = ac(); if (!a) return;
    const len = 0.07, buf = a.createBuffer(1, Math.floor(a.sampleRate * len), a.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 4);
    const src = a.createBufferSource(); src.buffer = buf;
    const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 3;
    const g = a.createGain(); g.gain.value = vol;
    src.connect(f); f.connect(g); g.connect(a.destination);
    src.start(a.currentTime + time);
  }

  // Einfacher Ton
  function tone(time, freq, dur, vol, type) {
    const a = ac(); if (!a) return;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine'; o.frequency.value = freq;
    const t0 = a.currentTime + time;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(a.destination);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }

  function vibrate(pattern) {
    if (Store.settings.vibration && navigator.vibrate) navigator.vibrate(pattern);
  }

  function play(type) {
    const on = Store.settings.sound;
    try {
      switch (type) {
        case 'move': if (on) knock(0, 900, 1.2); vibrate(15); break;
        case 'capture': if (on) { knock(0, 700, 1.4); knock(0.06, 1100, 1); } vibrate(35); break;
        case 'check': if (on) { tone(0, 660, 0.15, 0.15, 'triangle'); tone(0.12, 880, 0.2, 0.15, 'triangle'); } vibrate([40, 40, 40]); break;
        case 'win': if (on) [523, 659, 784, 1047].forEach((f, i) => tone(i * 0.12, f, 0.35, 0.18, 'triangle')); vibrate([60, 50, 60, 50, 120]); break;
        case 'draw': if (on) { tone(0, 523, 0.3, 0.15); tone(0.2, 523, 0.3, 0.15); } vibrate(80); break;
        case 'loss': if (on) [392, 330, 262].forEach((f, i) => tone(i * 0.18, f, 0.4, 0.15)); vibrate(200); break;
      }
    } catch (e) { /* Audio nicht verfügbar – ignorieren */ }
  }

  // Passender Ton zu einem ausgeführten Zug
  function forMove(move, chess) {
    if (!move) return;
    if (chess.in_check()) play('check');
    else play(move.captured ? 'capture' : 'move');
  }

  return { play, forMove };
})();
