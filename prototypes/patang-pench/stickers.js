// PROTOTYPE - NOT FOR PRODUCTION
// Stickers for an online match: eight pictures cut from kite paper, each with a word. You pick one, it hangs on a thread
// from your kite, and the other player sees it on theirs. Only the number of a sticker travels, never words of your own.
'use strict';
window.STICKERS = (() => {
  const SIZE = 120, LIFE = 2.6, REST = 3, OPEN = 6; // points; s a sticker stays, s between two (longer than a sticker, so nobody can keep the sky covered), s the tray waits for you
  const P = { ink: '#2a1c33', gold: '#f7a400', sun: '#ffc93c', pink: '#d81e78', teal: '#0a8f8a', blue: '#3a2a86', red: '#d4101c', cream: '#fff6e2' };
  const line = (d, c = P.ink, w = 5, more = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
  const fill = (d, c) => `<path d="${d}" fill="${c}"/>`, dot = (x, y, r, c = P.ink) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  // A patang with a face: two papers, the spine and the bow, and a small tail.
  const patang = (a, b, tail = P.gold) => fill('M60 98 44 114 76 114Z', tail) + fill('M60 8 12 54 60 100Z', a) + fill('M60 8 108 54 60 100Z', b) + line('M60 8V100', 'rgba(42,28,51,.35)', 2.5) + line('M12 54Q60 10 108 54', 'rgba(42,28,51,.5)', 3);
  const LIST = [
    { word: 'Haha!', notes: [587, 740, 587, 880], art: patang(P.gold, P.sun, P.pink) + line('M34 53Q41 43 48 53M72 53Q79 43 86 53') + fill('M40 62H80Q78 84 60 84 42 84 40 62Z', P.ink) + fill('M49 78Q60 69 71 78 66 84 60 84 54 84 49 78Z', '#ff7a6b') + fill('M27 56Q18 69 26 71 34 70 27 56ZM93 56Q102 69 94 71 86 70 93 56Z', '#7fd3f2') },
    { word: 'Aaja!', notes: [294, 440], art: patang(P.teal, '#13b3ab', P.gold) + line('M32 41 50 49M88 41 70 49', P.ink, 6) + dot(43, 56, 5.5) + dot(77, 56, 5.5) + dot(45, 54, 1.8, '#fff') + dot(79, 54, 1.8, '#fff') + line('M45 73Q62 82 77 67') },
    { word: 'Dheel de!', notes: [440, 392, 349], art: line('M72 60Q104 66 98 86T106 110', P.pink, 4) + fill('M14 52H106V66H14Z', '#8a5226') + fill('M34 30H86V88H34Z', P.pink) + line('M34 40H86M34 78H86', '#f06aa9', 4) + fill('M24 22H38V96H24ZM82 22H96V96H82Z', P.sun) + line('M47 53Q53 46 58 53', P.ink, 4.5) + dot(71, 53, 4.6) + line('M48 65Q59 75 71 65', P.ink, 4.5) },
    { word: 'Kaata!', notes: [1174, 880, 1174], art: fill('M60 10 70 40 100 24 84 54 114 62 84 72 98 100 69 85 60 114 50 85 22 100 36 72 6 62 36 54 20 24 50 40Z', P.sun) + line('M8 26 52 56M70 68 112 96', P.pink, 6) + line('M14 104 106 18', P.teal, 6) + line('M52 56l-7 5M52 56l1 8M70 68l8-5M70 68l-1-8', P.pink, 3.5) },
    { word: 'Arre yaar!', notes: [440, 370, 311], art: patang(P.pink, '#ee4f9b', P.blue) + fill('M82 30 108 54 92 69 84 56 90 49 80 44Z', P.cream) + line('M32 49 48 43M88 49 72 43', P.ink, 4.5) + dot(43, 56, 5) + dot(76, 56, 5) + line('M48 78Q60 66 72 78') + fill('M41 62Q31 80 41 83 51 80 41 62Z', '#7fd3f2') },
    { word: 'Shabash!', notes: [587, 880], art: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => dot((60 + 37 * Math.cos(i * 0.6283)).toFixed(1), (60 + 37 * Math.sin(i * 0.6283)).toFixed(1), 16, i % 2 ? '#f08a00' : P.gold)).join('') + dot(60, 60, 35, '#f08a00') + dot(60, 60, 29, P.sun) + dot(50, 55, 4.5) + dot(70, 55, 4.5) + line('M47 67Q60 80 73 67') + dot(43, 66, 4, '#ff9d7a') + dot(77, 66, 4, '#ff9d7a') },
    { word: 'Laddoo lo!', notes: [494, 587, 740], art: fill('M8 84Q60 100 112 84 98 112 60 112 22 112 8 84Z', P.teal) + dot(36, 74, 21, '#c9822b') + dot(84, 74, 21, '#c9822b') + dot(60, 42, 23, '#dd9a3d') + [[28, 64], [40, 82], [30, 80], [44, 66], [78, 66], [92, 80], [80, 84], [94, 66], [48, 30], [70, 28], [60, 24], [42, 42], [78, 42]].map(p => dot(p[0], p[1], 2.4, P.cream)).join('') + dot(53, 42, 3.6) + dot(67, 42, 3.6) + line('M52 50Q60 57 68 50', P.ink, 4) },
    { word: 'Sankranti!', notes: [587, 740, 880, 1174], art: fill([...Array(24)].map((_, i) => { const r = i % 2 ? 40 : 56, a = i * Math.PI / 12; return (i ? 'L' : 'M') + (60 + r * Math.cos(a)).toFixed(1) + ' ' + (60 + r * Math.sin(a)).toFixed(1); }).join('') + 'Z', '#f08a00') + dot(60, 60, 35, P.sun) + fill('M28 47H92V52Q90 67 77 67 65 67 62 53H58Q55 67 43 67 30 67 28 52Z', P.ink) + line('M36 53 42 59M70 53 76 59', '#8f7bd8', 3.5) + line('M46 76Q60 87 74 76') },
  ];
  // Each picture once, with the white edge of a cut-out sticker and a soft shadow.
  const sheet = LIST.map(s => {
    const c = document.createElement('canvas'), im = new Image(); c.width = c.height = 320;
    im.onload = () => {
      const x = c.getContext('2d'), t = document.createElement('canvas'); t.width = t.height = 320; const q = t.getContext('2d'); q.drawImage(im, 28, 24, 264, 264);
      const e = document.createElement('canvas'); e.width = e.height = 320; const w = e.getContext('2d'); for (let i = 0; i < 28; i++) w.drawImage(t, Math.cos(i * 0.2244) * 13, Math.sin(i * 0.2244) * 13); w.globalCompositeOperation = 'source-in'; w.fillStyle = P.cream; w.fillRect(0, 0, 320, 320);
      x.shadowColor = 'rgba(10,15,26,.45)'; x.shadowBlur = 12; x.shadowOffsetY = 6; x.drawImage(e, 0, 0); x.shadowColor = 'transparent'; x.drawImage(t, 0, 0);
    };
    im.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="264" height="264" viewBox="0 0 120 120">${s.art}</svg>`); return c;
  });

  let open = false, idle = 0, rest = 0, shown = [null, null], heard = -9, clock = 0, hidden = false, used = false;
  const ended = () => scene === 'over' || scene === 'results';
  const on = () => !!(state.online && ONLINE.duel && !ONLINE.gone && !ONLINE.open && !CHOOSE.shown && (scene === 'play' || ended()));
  const knob = () => ended() ? { code: 'KeyE', x: W - 46, y: 46 } : { code: 'KeyE', x: W - 156, y: 142 };
  function tray() { // four and four, under the button, with the switch for the other player's below
    const cw = 98, ch = 104, w = cw * 4 + 20, h = ch * 2 + 58, x = W - 14 - w, y = knob().y + 34;
    return { x, y, w, h, cells: LIST.map((_, i) => ({ x: x + 10 + (i % 4) * cw, y: y + 8 + (i >> 2) * ch, w: cw, h: ch })), toggle: { x: x + 10, y: y + h - 46, w: w - 20, h: 44 } };
  }
  const inside = (p, b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
  function show(who, i) { shown[who] = { i, t: 0 }; SOUND.sticker(LIST[i].notes, who === 0); }
  function send(i) { if (!on() || rest > 0) return false; rest = REST; open = false; used = true; show(0, i); ONLINE.duel.sticker(i); buzz(8); return true; }
  /** A sticker came from the other player. Anything that is not one of ours, or comes too fast, is dropped. */
  function got(i) { if (!Number.isInteger(i) || !LIST[i] || hidden || clock - heard < REST * 0.6) return; heard = clock; show(1, i); }
  /** True when the touch was for the stickers, so the hands never feel it. */
  function touch(p) {
    if (!on()) return false; const k = knob(); if (Math.hypot(p.x - k.x, p.y - k.y) < 34) { open = !open; idle = 0; return true; }
    if (!open) return false; const t = tray(); if (!inside(p, t)) { if (ended()) { open = false; return true; } return false; } idle = 0;
    if (inside(p, t.toggle)) { hidden = !hidden; if (hidden) shown[1] = null; return true; }
    const i = t.cells.findIndex(c => inside(p, c)); if (i >= 0) send(i); return true;
  }
  function update(dt) {
    clock += dt; rest = Math.max(0, rest - dt); for (const i of [0, 1]) if (shown[i] && (shown[i].t += dt) > LIFE) shown[i] = null;
    if (!on()) { open = false; if (!state.online) shown = [null, null]; return; }
    if (pressed('KeyE')) { open = !open; idle = 0; } for (let i = 0; i < LIST.length; i++) if (pressed('Digit' + (i + 1))) send(i);
    if (open && (idle += dt) > OPEN) open = false;
  }
  function face(i, x, y, s) { ctx.drawImage(sheet[i], x - s / 2, y - s / 2, s, s); }
  function button(k) { // a small smiling kite, filling up again after each sticker
    ctx.save(); ctx.translate(k.x, k.y); ctx.scale(0.86, 0.86); panel(-27, -27, 54, 54); if (open) { ctx.strokeStyle = '#ffc44d'; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(-27, -27, 54, 54, 14); ctx.stroke(); }
    const c = slim() ? '#ffffff' : P.ink; ctx.globalAlpha = rest > 0 ? 0.45 : 1; ctx.strokeStyle = ctx.fillStyle = c; ctx.lineWidth = 3.5; ctx.lineJoin = ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -19); ctx.lineTo(19, 0); ctx.lineTo(0, 19); ctx.lineTo(-19, 0); ctx.closePath(); ctx.stroke(); ctx.beginPath(); ctx.arc(-5.5, -3, 2.4, 0, 7); ctx.arc(5.5, -3, 2.4, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(0, 1, 7, 0.4, Math.PI - 0.4); ctx.stroke();
    ctx.globalAlpha = 1; if (rest > 0) { ctx.fillStyle = '#ffc44d'; ctx.fillRect(-20, 22, 40 * (1 - rest / REST), 3); } ctx.restore();
  }
  function hang(who) { // the sticker swings on a thread below its sender's kite, or stands by its side of the result
    const s = shown[who]; if (!s) return; const a = Math.min(1, s.t * 9, (LIFE - s.t) * 4), pop = CALM ? 1 : s.t < 0.28 ? 0.5 + 0.62 * Math.sin(Math.min(1, s.t / 0.2) * 1.571) : 1 + 0.12 * Math.max(0, 1 - (s.t - 0.28) * 8); if (a <= 0) return;
    const sway = CALM ? 0 : Math.sin(s.t * 5) * 0.16 * Math.exp(-s.t * 0.8), k = state.R.kites[who], q = !ended() && k ? spot(k.x, k.y) : null;
    if (q && s.up === undefined) s.up = q.y > H * 0.5; const up = q && s.up, busy = q && state.R.pench.crossings.length; // below a high kite, above a low one; small and faint while strings are locked
    const top = q ? { x: SIM.clamp(q.x, 80, W - 80), y: up ? SIM.clamp(q.y, 300, H - 40) : SIM.clamp(q.y, 44, H - 290) } : { x: W * (who ? 0.84 : 0.16), y: H * 0.34 }, drop = q ? (up ? -138 : 104) : 60;
    ctx.save(); ctx.globalAlpha = a * (busy ? 0.55 : 1); ctx.translate(top.x, top.y); ctx.rotate(sway); if (q) { ctx.strokeStyle = KITS.threads[k.thread].color; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(0, up ? -30 : 30); ctx.lineTo(0, up ? drop + 78 : drop - 34); ctx.stroke(); }
    ctx.translate(0, drop + 10); ctx.scale(pop * (busy ? 0.7 : 1), pop * (busy ? 0.7 : 1)); face(s.i, 0, 0, SIZE); label(LIST[s.i].word, 0, SIZE * 0.5 + 8, 25, INK); ctx.restore();
  }
  function draw() {
    if (!state.online) return; for (const i of [1, 0]) hang(i); if (!on()) return;
    const k = knob(); button(k);
    if (!open) { if (!used && scene === 'play' && state.R.tick > 100 && state.R.tick < 330) label(usedTouch ? 'Stickers' : 'Stickers: E', k.x + 24, k.y + 42, 21, INK, 'right'); return; }
    const t = tray(); ctx.save(); if (slim()) { ctx.fillStyle = 'rgba(20,16,46,.86)'; ctx.beginPath(); ctx.roundRect(t.x, t.y, t.w, t.h, 16); ctx.fill(); } else panel(t.x, t.y, t.w, t.h);
    t.cells.forEach((c, i) => { ctx.globalAlpha = rest > 0 ? 0.45 : 1; face(i, c.x + c.w / 2, c.y + 40, 84); text(LIST[i].word, c.x + c.w / 2, c.y + 89, 20, INK); if (!usedTouch) { ctx.globalAlpha = 0.75; text(String(i + 1), c.x + 10, c.y + 14, 18, INK); } }); ctx.globalAlpha = 1;
    const g = t.toggle; text(hidden ? `${ONLINE.foe}'s stickers are hidden. Show` : `Hide ${ONLINE.foe}'s stickers`, g.x + g.w / 2, g.y + g.h / 2 - 2, 21, INK); ctx.restore();
  }
  return { touch, update, draw, got, send, count: LIST.length, get open() { return open; }, get shown() { return shown; }, get hidden() { return hidden; } };
})();
