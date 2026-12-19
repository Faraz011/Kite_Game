// PROTOTYPE - NOT FOR PRODUCTION
// Question: Does spin-and-pull feel good on a phone, and is out-sliding a bot's string fun?
// Date: 2026-12-19
// Every sound is made here, live: a dhol beat and a plucked tune that follow the fight, the crowd,
// the wind, the charkhi, the sawing strings and the cut. No files. index.html calls SOUND.frame once a step.
'use strict';
window.SOUND = (() => {
  let ac = null, out = null, bed = null, noise = null, next = 0, beat = 0, heat = 0, music = null;
  const N = {}; // last noise of a kind, so a rattle never machine-guns
  function noiseBuffer() {
    const b = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = b.getChannelData(0); let n = 7;
    for (let i = 0; i < d.length; i++) { n = (Math.imul(n, 1103515245) + 12345) | 0; d[i] = n / 2147483648; }
    return b;
  }
  function gain(v, to) { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; }
  function open(context, output) { // once, on the first key or touch
    ac = context; out = output; noise = noiseBuffer(); bed = {}; music = gain(0, out);
    const src = ac.createBufferSource(); src.buffer = noise; src.loop = true;
    for (const [k, f, q] of [['wind', 400, 0.7], ['flap', 900, 1.2], ['reel', 1800, 4], ['zip', 2600, 6], ['crowd', 900, 0.8], ['crowd2', 520, 2.2]]) {
      const fl = ac.createBiquadFilter(), g = gain(0, out); fl.type = 'bandpass'; fl.frequency.value = f; fl.Q.value = q;
      src.connect(fl); fl.connect(g); bed[k] = { fl, g };
    }
    src.start(); next = ac.currentTime + 0.1;
  }
  // One struck note: a pitch that falls, for drums, or stays, for strings.
  function note(t, f0, f1, dur, vol, type, to) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.5);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g); g.connect(to || out); o.start(t); o.stop(t + dur + 0.02);
  }
  function hiss(t, f, q, dur, vol, to) { // a burst of filtered noise: sticks, snaps, fireworks
    const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; fl.type = 'bandpass'; fl.frequency.value = f; fl.Q.value = q;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); s.connect(fl); fl.connect(g); g.connect(to || out); s.start(t); s.stop(t + dur + 0.02);
  }
  // Dhol, 16 steps to the bar. D: the deep left skin, T: the cracking right one, k: a light stick.
  const CALM = 'D..k..T.D.k...T.', HOT = 'D.kTD.TkD.kTDkTT';
  const TUNE = [0, 4, 7, 9, 7, 4, 2, 4, 0, 2, 4, 7, 4, 2, 0, -3]; // a pentatonic phrase, in semitones over D
  function bar(t, len, i) {
    const c = (heat > 0.45 ? HOT : CALM)[i % 16], v = 0.5 + heat * 0.5;
    if (c === 'D') { note(t, 130, 62, 0.34, 0.55 * v, 'sine', music); hiss(t, 260, 1, 0.05, 0.16 * v, music); }
    if (c === 'T') { note(t, 420, 300, 0.1, 0.2 * v, 'triangle', music); hiss(t, 2300, 1.4, 0.07, 0.34 * v, music); }
    if (c === 'k') hiss(t, 3600, 3, 0.03, 0.16 * v, music);
    if (heat > 0.7 && i % 2) hiss(t, 7000, 2, 0.03, 0.1, music); // little cymbals when it is close
    if (i % 2 === 0) { // a plucked string, every other step, thinning out when calm
      const k = (i / 2 + Math.floor(beat / 16) * 3) % TUNE.length;
      if (heat > 0.3 || i % 4 === 0) { const f = 293.66 * Math.pow(2, TUNE[k] / 12); note(t, f, f, len * 3.2, 0.085, 'sawtooth', music); note(t, f * 2.003, f * 2.003, len * 1.6, 0.04, 'triangle', music); }
    }
  }
  // s: on, menu, wind, flap, reel, slide, edge, fight (0-1), cheer (0-1), slow
  function frame(s) {
    if (!ac || !bed) return;
    const t = ac.currentTime, set = (n, v, f) => { bed[n].g.gain.setTargetAtTime(v, t, 0.06); if (f) bed[n].fl.frequency.setTargetAtTime(f, t, 0.06); };
    set('wind', s.on ? 0.02 + s.wind * 0.01 : 0.02, 220 + s.wind * 45);
    set('flap', s.on ? s.flap * 0.22 * (0.5 + 0.5 * Math.sin(t * 70)) : 0);
    set('reel', s.on ? Math.min(0.16, s.reel * 0.016) : 0, 1200 + s.reel * 160);
    set('zip', s.on && s.edge >= 0 ? 0.1 + Math.min(0.4, s.edge * 0.04) : 0, 1500 + s.slide * 200);
    set('crowd', 0.012 + s.fight * 0.05 + s.cheer * 0.5, 800 + s.cheer * 400); set('crowd2', s.fight * 0.04 + s.cheer * 0.45, 480 + s.cheer * 180);
    heat += ((s.menu ? 0.2 : s.fight) - heat) * 0.02; music.gain.setTargetAtTime(s.quiet ? 0 : s.menu ? 0.42 : 0.3 + heat * 0.3, t, 0.15);
    if (next < t - 0.3) next = t + 0.05; // after a hidden tab: go on from now, never catch up in a burst
    while (next < t + 0.12) { const len = 60 / (96 + heat * 34) / 4; bar(next, len, beat % 16); next += len; beat++; }
  }
  const at = d => ac.currentTime + (d || 0);
  const play = f => (...a) => { if (ac && bed) f(...a); };
  return {
    open, frame,
    thumka: play(() => { note(at(), 260, 620, 0.16, 0.3, 'triangle'); hiss(at(), 1600, 1, 0.12, 0.3); }),
    tug: play(p => { note(at(), 120, 70, 0.14, 0.35 * p, 'triangle'); hiss(at(), 2200, 1.5, 0.07, 0.25 * p); }),
    flip: play(() => { hiss(at(), 900, 1.2, 0.2, 0.35); note(at(), 620, 420, 0.14, 0.14, 'sine'); }),
    touch: play(() => { note(at(), 180, 90, 0.3, 0.5, 'sine'); note(at(), 1300, 900, 0.25, 0.12, 'sawtooth'); hiss(at(), 3000, 3, 0.15, 0.3); }),
    warn: play(() => { note(at(), 880, 880, 0.1, 0.2, 'square'); note(at(0.13), 880, 880, 0.1, 0.2, 'square'); }),
    hot: play(() => { note(at(), 700, 1500, 0.22, 0.12, 'sawtooth'); hiss(at(), 4200, 3, 0.2, 0.2); }),
    loot: play(() => { [0, 0.09].forEach((d, i) => note(at(d), [1174, 1568][i], [1174, 1568][i], 0.35, 0.12, 'triangle')); }),
    caught: play(mine => { (mine ? [587, 740, 880, 1174] : [440, 370]).forEach((f, i) => note(at(i * 0.07), f, f, 0.4, 0.2, 'triangle')); hiss(at(), 2400, 1, 0.15, 0.25); }),
    snap: play(() => { hiss(at(), 2800, 0.6, 0.09, 1.2); note(at(), 2400, 180, 0.22, 0.5, 'sawtooth'); note(at(), 95, 38, 0.8, 0.9, 'sine'); }),
    won: play(() => { // a shehnai-like call, then rolling drums
      [[0, 587], [0.14, 740], [0.28, 880], [0.46, 1174], [0.78, 1109], [0.92, 1174]].forEach(([d, f], i) => { note(at(0.2 + d), f, f, i > 2 ? 0.5 : 0.24, 0.16, 'sawtooth'); note(at(0.2 + d), f * 1.006, f * 1.006, i > 2 ? 0.5 : 0.24, 0.1, 'square'); });
      for (let i = 0; i < 12; i++) { note(at(0.2 + i * 0.09), 150, 70, 0.2, 0.35, 'sine'); hiss(at(0.2 + i * 0.09), 2300, 1.4, 0.05, 0.2); }
    }),
    lost: play(() => { [440, 392, 349, 294].forEach((f, i) => note(at(0.2 + i * 0.17), f, f * 0.98, 0.4, 0.2, 'triangle')); }),
    firework: play(far => { const v = far ? 0.16 : 0.4; note(at(), 500, 1500, 0.4, v * 0.2, 'sine'); note(at(0.4), 110, 40, 0.5, v, 'sine'); hiss(at(0.4), 1800, 0.5, 0.5, v); }),
  };
})();
