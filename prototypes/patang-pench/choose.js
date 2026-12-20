// PROTOTYPE - NOT FOR PRODUCTION
// Before every match: your kite, your manjha, and alone also the sky and the wind. The kite you pick flies beside the
// choices, in the real sky. What each one changes is in config.js (KITS) and sim.js (gear).
'use strict';
/** What you fly: remembered on this device, checked on the way in. */
const PICK = (() => {
  let p = {}; try { p = JSON.parse(localStorage.getItem('patang-pench-kit') || '{}') || {}; } catch { /* private window */ }
  const [kite, thread] = SIM.known([p.kite, p.thread]);
  return { kite, thread, sky: ['day', 'noon', 'dusk', 'night'].includes(p.sky) ? p.sky : 'day', wind: Object.hasOwn(KITS.winds, p.wind) ? p.wind : 'fresh' };
})();
/** A kite's picture in art.js: side 0 in your colours, 1 in the rival's. Two of them have a whole fluttering sheet. */
const pictureOf = (kite, side) => ({ chand0: 'you', tukkal1: 'rival' })[kite + side] || kite + side;

window.CHOOSE = (() => {
  let shown = '', done = null, back = null;
  const el = (tag, o = {}, ...kids) => { const n = Object.assign(document.createElement(tag), o); n.append(...kids); return n; };
  const css = document.createElement('style'); css.textContent = `
    #kit { position: absolute; inset: 0; z-index: 5; container-type: size; color: #fff; font-family: ${FONT}; touch-action: manipulation; } #kit[hidden] { display: none; }
    #kit form { position: absolute; display: grid; grid-template-columns: minmax(0, 41fr) minmax(0, 59fr); gap: 24px; padding: 22px 26px; box-sizing: border-box; }
    #kit .card { align-self: end; display: grid; gap: 12px; padding: 16px 20px 18px; border-radius: 16px; background: rgba(20,16,46,.82); }
    #kit .card > div { display: grid; grid-template-columns: 1fr auto; gap: 2px 16px; align-items: center; } #kit .card > div + div { border-top: 2px solid var(--dye); padding-top: 12px; }
    #kit h2, #kit h3, #kit p { margin: 0; } #kit h3 { font-size: 26px; line-height: 1.1; font-weight: 800; } #kit p { font-size: 16px; line-height: 1.3; color: #e2dcf2; text-wrap: pretty; } #kit .card p { align-self: start; }
    #kit dl { grid-row: 1 / 3; grid-column: 2; margin: 0; display: grid; grid-template-columns: auto auto; gap: 3px 10px; align-items: center; font-size: 16px; } #kit dt { text-align: right; color: #d8d1ee; } #kit dd { margin: 0; display: flex; gap: 2px; }
    #kit dd i { width: 13px; height: 16px; clip-path: polygon(50% 0, 100% 45%, 50% 100%, 0 45%); background: rgba(255,255,255,.2); transition: background .15s; } #kit dd i.on { background: var(--c); }
    #kit .picks { align-self: center; display: grid; gap: 14px; padding: 18px 22px 22px; border-radius: 18px; background: rgba(20,16,46,.9); box-shadow: 0 18px 60px rgba(8,5,24,.4); max-height: 100%; overflow: auto; box-sizing: border-box; }
    #kit .top { display: flex; align-items: center; justify-content: space-between; } #kit h2 { font-size: 30px; font-weight: 800; line-height: 1.1; }
    #kit .back { border: 0; background: none; color: #d8d1ee; font: 600 18px ${FONT}; min-height: 44px; padding: 0 10px; margin: -6px -10px -6px 0; border-radius: 8px; cursor: pointer; } #kit .back:hover { color: #fff; }
    #kit fieldset { border: 0; margin: 0; padding: 0; min-width: 0; display: grid; gap: 4px; } #kit legend { padding: 0; font-size: 16px; font-weight: 600; color: #d8d1ee; margin-bottom: 4px; }
    #kit .row { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); gap: 6px; }
    #kit label { position: relative; display: grid; justify-items: center; align-content: end; gap: 2px; padding: 6px 2px 5px; border-radius: 10px; font-size: 16px; font-weight: 600; line-height: 1.15; text-align: center; cursor: pointer; color: #d8d1ee; transition: background .15s; }
    #kit label:hover { background: rgba(255,255,255,.1); } #kit label:has(:checked) { background: rgba(255,255,255,.17); color: #fff; box-shadow: inset 0 -3px 0 var(--c, #ffc44d); } #kit label:has(:focus-visible), #kit button:focus-visible { outline: 3px solid #fff; outline-offset: 2px; }
    #kit input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer; }
    #kit label img { display: block; height: 78px; transition: rotate .2s, scale .2s; } #kit .spools img { height: 50px; } #kit .kites label:has(:checked) img { rotate: -9deg; scale: 1.08; }
    #kit .day { display: grid; grid-template-columns: 4fr 3fr; gap: 16px; } #kit .day label { min-height: 40px; align-content: center; padding: 2px; background: rgba(255,255,255,.07); } #kit .day label:has(:checked) { background: rgba(255,255,255,.2); }
    #kit .fly { display: grid; grid-template-columns: 1fr auto; gap: 16px; align-items: center; } #kit .fly .strip { min-width: 210px; font-size: 23px; }
    @container (max-height: 560px) {
      #kit form { gap: 14px; padding: 10px 14px; } #kit .picks { gap: 7px; padding: 10px 16px 12px; } #kit h2 { font-size: 22px; } #kit .back { font-size: 16px; } #kit legend { display: none; } #kit label { font-size: 14px; padding: 3px 2px 4px; } #kit label img { height: 52px; } #kit .spools img { height: 34px; }
      #kit .day { gap: 10px; } #kit .day label { min-height: 36px; } #kit .fly .strip { min-height: 44px; min-width: 170px; font-size: 20px; padding-block: 6px; } #kit .card { padding: 8px 14px 10px; gap: 7px; } #kit .card > div + div { padding-top: 7px; } #kit .card p { display: none; } #kit h3 { font-size: 20px; } #kit dl { font-size: 14px; gap: 0 8px; grid-row: 1; } #kit dd i { width: 10px; height: 13px; } #kit .fly p { font-size: 14px; }
    }
    @container (max-width: 720px) { #kit form { gap: 10px; padding: 10px; } #kit .picks { padding-inline: 12px; } #kit .card p { display: none; } #kit .fly .strip { min-width: 0; padding-inline: 30px; } #kit label { font-size: 13px; } #kit label img { max-width: 100%; height: auto; max-height: 56px; } #kit .card > div { grid-template-columns: 1fr; } #kit dl { grid-row: auto; grid-column: 1; justify-content: start; } #kit dt { text-align: left; } }
    @container (max-width: 560px) { #kit form { grid-template-columns: minmax(0, 1fr); } #kit .card, #kit legend, #kit .fly p { display: none; } #kit h2 { font-size: 20px; } #kit .picks { gap: 4px; padding-block: 6px; } #kit .kites img { height: 36px; } #kit .spools img { height: 24px; } #kit .fly { grid-template-columns: 1fr; } }
    @media (prefers-reduced-motion: no-preference) { #kit .picks { animation: slide .2s ease-out; } @keyframes slide { from { opacity: 0; transform: translateX(24px); } } }`;
  document.head.append(css);
  const box = el('div', { id: 'kit', hidden: true }); document.body.append(box);
  for (const t of ['pointerdown', 'pointerup']) box.addEventListener(t, e => { e.stopPropagation(); startAudio(); }); // the game behind does not hear it
  for (const t of ['keydown', 'keyup']) box.addEventListener(t, e => { e.stopPropagation(); if (t !== 'keydown') return; if (e.code === 'Escape') leave(); else if (e.code === 'Enter' && e.target.tagName !== 'BUTTON') { e.preventDefault(); if (!e.repeat) fly(); } }); // a held Enter does not run past the choice
  const seat = () => { const f = box.firstChild; if (f) Object.assign(f.style, { left: canvas.offsetLeft + 'px', top: canvas.offsetTop + 'px', width: canvas.offsetWidth + 'px', height: canvas.offsetHeight + 'px' }); }; // on the picture, not on the bars around it
  addEventListener('resize', () => requestAnimationFrame(seat));
  const meter = (word, n, c) => { const d = el('dd', {}, ...[1, 2, 3, 4, 5].map(i => el('i', { className: i <= n ? 'on' : '' }))); d.style.setProperty('--c', c); d.setAttribute('aria-label', `${n} of 5`); return [el('dt', { textContent: word }), d]; };
  function card() { // what you hold now
    const K = KITS.kites[PICK.kite], M = KITS.threads[PICK.thread], c = box.querySelector('.card'), won = state.save.with?.[PICK.kite] || 0; c.style.setProperty('--dye', M.color);
    c.replaceChildren(el('div', {}, el('h3', { textContent: K.name }), el('p', { textContent: K.say + (won ? ` You won ${won} ${won === 1 ? 'match' : 'matches'} with it.` : '') }), el('dl', {}, ...meter('Speed', K.speed, K.paper[0]), ...meter('Turning', K.turn, K.paper[0]), ...meter('Calm', K.steady, K.paper[0]))),
      el('div', {}, el('h3', { textContent: M.name }), el('p', { textContent: M.say }), el('dl', {}, ...meter('Khench', M.pull, M.color), ...meter('Dheel', M.run, M.color), ...meter('Strength', M.tough, M.color))));
  }
  function set(what, id) {
    if (PICK[what] === id) return; PICK[what] = id; try { localStorage.setItem('patang-pench-kit', JSON.stringify(PICK)); } catch { /* this visit only */ }
    const r = box.querySelector(`input[name="${what}"][value="${id}"]`); if (r) r.checked = true;
    if (what === 'sky') { setMood(moodOf(1)); resetLook(); } else if (what !== 'wind') { dress(); card(); cloth[0].twang = 1; cloth[0].vr += 7; tone(what === 'kite' ? 520 : 390, 0.09, 'triangle', 0.14); }
  }
  function choices(what, word, list, cls) { // a row of radio buttons: the arrow keys walk it, Enter flies
    return el('fieldset', { className: cls || '' }, el('legend', { textContent: word }), el('div', { className: 'row' }, ...list.map(([id, name, img, c]) => {
      const r = el('input', { type: 'radio', name: what, value: id, checked: PICK[what] === id, onchange: () => set(what, id) }), l = el('label', {}, r, ...(img ? [el('img', { src: ART[img].src, alt: '' })] : []), el('span', { textContent: name })); if (c) l.style.setProperty('--c', c); return l;
    })));
  }
  /** Opens it. how: 'solo', 'online' or 'rematch'; then: what the big button does; home: where Back goes. */
  function open(how, then, home) {
    shown = how; done = then; back = home; letGo(); down.clear(); hit.clear(); const solo = how === 'solo', first = RIVALS[0], k = KITS.rivals[0];
    const picks = el('div', { className: 'picks' }, el('div', { className: 'top' }, el('h2', { textContent: 'Choose your kite' }), el('button', { type: 'button', className: 'back', textContent: 'Back', onclick: leave })),
      choices('kite', 'Kite', Object.entries(KITS.kites).map(([id, K]) => [id, K.name, id + 0, K.paper[0]]), 'kites'),
      choices('thread', 'Manjha, the cutting thread', Object.entries(KITS.threads).map(([id, M]) => [id, M.name, 'spool_' + id, M.color]), 'spools'),
      ...(solo ? [el('div', { className: 'day' }, choices('sky', 'Sky', [['day', 'All day'], ['noon', 'Noon'], ['dusk', 'Sunset'], ['night', 'Night']]), choices('wind', 'Wind', Object.entries(KITS.winds).map(([id, w]) => [id, w.name])))] : []),
      el('div', { className: 'fly' }, el('p', { textContent: solo ? `First up: ${first.name}, with ${KITS.kites[k[0]].name} on ${KITS.threads[k[1]].name}.` : how === 'online' ? 'All kites and threads are open to both players.' : `${ONLINE.foe} sees your choice when the match starts.` }), el('button', { type: 'submit', className: 'strip go', textContent: solo ? 'Fly' : how === 'online' ? 'Go online' : 'Ask for a rematch' })));
    box.replaceChildren(el('form', { onsubmit: e => { e.preventDefault(); fly(); } }, el('div', { className: 'card' }), picks)); box.hidden = false; seat(); card(); dress(); if (scene === 'title') setMood(moodOf(1));
    if (!matchMedia('(pointer: coarse)').matches) box.querySelector('input:checked')?.focus({ preventScroll: true });
  }
  function close() { shown = ''; box.hidden = true; box.replaceChildren(); document.activeElement?.blur(); hit.clear(); }
  function fly() { const f = done; close(); f(); }
  function leave() { const f = back; close(); f?.(); }
  return {
    open, close, get shown() { return shown; },
    update() { // keys when nothing on the panel has the focus
      const walk = (what, all, d) => { const n = Object.keys(all); set(what, n[mod(n.indexOf(PICK[what]) + d, n.length)]); };
      if (pressed('ArrowRight')) walk('kite', KITS.kites, 1); if (pressed('ArrowLeft')) walk('kite', KITS.kites, -1);
      if (pressed('ArrowDown')) walk('thread', KITS.threads, 1); if (pressed('ArrowUp')) walk('thread', KITS.threads, -1);
      if (pressed('Enter')) fly(); else if (pressed('Escape')) leave();
    },
    draw() { // your kite in the sky beside the panel
      const t = state.clock; view = { x: 88, y: H / 2 / 13 - 9, s: 13 }; if (V3.on) { V3.draw(); return; }
      drawSky(); drawRoofs(state.R); const x = W * 0.21, y = H * 0.32 + Math.sin(t * 1.3) * 10; ctx.beginPath(); ctx.moveTo(sx(state.R.kites[0].ax), sy(0)); ctx.quadraticCurveTo(x + 60, H * 0.7, x, y); strokeString(YOU, 0, false, t * 3); drawKite(x, y, 90 + Math.sin(t * 0.8) * 14, YOU, 128);
    },
  };
})();
