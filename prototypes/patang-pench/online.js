// PROTOTYPE - NOT FOR PRODUCTION
// The online match as the player meets it: the menu, the friend link, the rounds and the rematch. net.js keeps the two skies the same.
'use strict';
window.ONLINE = (() => {
  let line = null, duel = null, foe = '', gone = '', asked = 0, shown = '', sure = false, looked = 0, wide = false;
  const NAME = 'patang-pench-name', LOST = 12; // s of silence before the other player counts as gone
  // The look: dark glass over the sky, paper strips with kite-pointed ends for buttons, and the game's own two kites.
  const css = document.createElement('style'); css.textContent = `
    #online, #goOnline { font-family: ${FONT}; color: #fff; }
    #online[hidden], #goOnline[hidden] { display: none; }
    #online { position: absolute; inset: 0; z-index: 5; display: grid; place-items: center; container-type: size; background: rgba(18,15,43,.5); touch-action: manipulation; }
    #online form { position: relative; box-sizing: border-box; width: min(720px, 94%); max-height: 96%; overflow: auto; padding: 24px 30px 28px; border-radius: 18px; background: rgba(20,16,46,.95); box-shadow: 0 18px 60px rgba(8,5,24,.5); display: grid; gap: 16px; }
    #online h2 { margin: 0; padding-right: 90px; font-size: 34px; font-weight: 800; line-height: 1.1; }
    #online p { margin: 0; font-size: 18px; line-height: 1.35; color: #e9e4f5; text-wrap: balance; } #online p:empty { display: none; } #online p.note { color: #ffd07a; }
    #online canvas, #goOnline canvas { margin: 0; touch-action: auto; display: block; }
    .strip { position: relative; isolation: isolate; border: 0; background: none; color: #fff; font: 700 20px/1.2 ${FONT}; min-height: 50px; padding: 10px 30px; cursor: pointer; border-radius: 8px; }
    .strip::before { content: ''; position: absolute; inset: 0; z-index: -1; clip-path: polygon(18px 0, calc(100% - 18px) 0, 100% 50%, calc(100% - 18px) 100%, 18px 100%, 0 50%); background: rgba(255,255,255,.17); transition: background .15s; }
    .strip:hover::before { background: rgba(255,255,255,.27); } .strip.go { color: #2a1c33; } .strip.go::before { background: #ffc44d; } .strip.go:hover::before { background: #ffd67f; } .strip:active { transform: translateY(1px); }
    .strip:focus-visible, #online .back:focus-visible, #online input:focus-visible, #online .slots:focus-within { outline: 3px solid #fff; outline-offset: 2px; }
    #online .back { position: absolute; top: 20px; right: 22px; border: 0; background: none; color: #d8d1ee; font: 600 18px ${FONT}; min-height: 44px; padding: 0 10px; border-radius: 8px; cursor: pointer; } #online .back:hover { color: #fff; }
    #online .menu { display: grid; grid-template-columns: 210px 1fr; gap: 34px; align-items: center; }
    #online .me { display: grid; justify-items: center; gap: 10px; } #online .me canvas { height: 168px; }
    #online label { width: 100%; font-size: 16px; color: #d8d1ee; display: grid; gap: 4px; }
    #online .name { box-sizing: border-box; width: 100%; min-width: 0; font: 700 21px ${FONT}; text-align: center; color: #fff; background: rgba(255,255,255,.1); border: 0; border-bottom: 2px solid #ffb04a; border-radius: 8px 8px 0 0; padding: 7px 10px; } #online input::placeholder { color: rgba(255,255,255,.55); }
    #online .ways { display: grid; gap: 12px; } #online .ways p { font-size: 17px; margin-top: 8px; }
    #online .row { display: flex; gap: 12px; align-items: center; } #online .row > .strip { flex: 1; padding-inline: 24px; }
    #online .slots { position: relative; flex: none; display: flex; gap: 2px; border-radius: 10px; padding: 2px; } #online .slots input { position: absolute; inset: 0; width: 100%; height: 100%; box-sizing: border-box; border: 0; padding: 0; opacity: 0; font-size: 20px; cursor: text; }
    .leaf { position: relative; display: grid; place-items: center; width: 50px; height: 58px; padding-bottom: 5px; box-sizing: border-box; font-weight: 800; font-size: 23px; line-height: 1; color: #fff; clip-path: polygon(50% 0, 100% 45%, 50% 100%, 0 45%); background: var(--c); }
    .leaf.none { background: rgba(255,255,255,.16); color: rgba(255,255,255,.45); } .slots:focus-within .leaf.next { background: rgba(255,255,255,.42); }
    #online .laddi { position: relative; display: flex; justify-content: center; gap: 10px; } #online .laddi svg { position: absolute; inset: 0; width: 100%; height: 100%; } #online .laddi .leaf { width: 92px; height: 106px; font-size: 44px; padding-bottom: 9px; user-select: text; -webkit-user-select: text; } #online .laddi .leaf:nth-of-type(2), #online .laddi .leaf:nth-of-type(3) { margin-top: 12px; }
    #online .versus { position: relative; display: grid; grid-template-columns: 1fr 1fr; justify-items: center; gap: 60px; } #online .versus > svg { position: absolute; inset: 0; width: 100%; height: 100%; }
    #online .side { position: relative; display: grid; justify-items: center; gap: 4px; font-weight: 700; font-size: 21px; } #online .side canvas, #online .side svg { height: 150px; width: auto; }
    #online .side:first-of-type canvas { rotate: 14deg; } #online .side:last-of-type :is(canvas, svg) { rotate: -14deg; }
    #online .center { justify-items: center; text-align: center; } #online .center h2 { padding: 0; } #online .center .row { width: min(460px, 100%); }
    #goOnline { color: #2a1c33; position: absolute; z-index: 4; left: 50%; translate: -50% -100%; display: flex; align-items: center; gap: 10px; padding: 8px 58px; white-space: nowrap; font-size: 23px; } #goOnline small { font-size: 18px; font-weight: 600; }
    #goOnline canvas { position: absolute; top: 50%; height: 82px; margin-top: -44px; transition: rotate .25s; filter: drop-shadow(0 3px 5px rgba(20,10,40,.45)); } #goOnline canvas:first-child { left: -22px; rotate: 12deg; } #goOnline canvas:last-child { right: -22px; rotate: -12deg; } #goOnline:hover canvas:first-child { rotate: 26deg; } #goOnline:hover canvas:last-child { rotate: -26deg; }
    #newKite { position: absolute; z-index: 4; left: 50%; translate: -50% -100%; } #newKite[hidden] { display: none; } #newKite::before { background: rgba(20,16,46,.82); } #newKite:hover::before { background: rgba(58,42,134,.92); }
    #online .swap { border: 0; background: none; padding: 4px 6px; color: #ffd07a; font: 600 16px/1.2 ${FONT}; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; border-radius: 6px; } #online .swap:focus-visible { outline: 3px solid #fff; }
    @media (max-height: 480px), (max-width: 480px) { #newKite { min-height: 40px; padding: 4px 34px; font-size: 18px; } #goOnline { min-height: 42px; padding: 5px 46px; font-size: 20px; } #goOnline small { font-size: 16px; } #goOnline canvas { height: 64px; margin-top: -34px; } #goOnline canvas:first-child { left: -16px; } #goOnline canvas:last-child { right: -16px; } }
    @container (max-height: 520px) {
      #online form { padding: 14px 24px 16px; gap: 10px; } #online h2 { font-size: 26px; } #online p { font-size: 16px; } #online .back { top: 8px; right: 14px; }
      #online .strip { min-height: 44px; padding-block: 7px; font-size: 18px; } #online .menu { gap: 26px; grid-template-columns: 180px 1fr; } #online .me { gap: 4px; } #online .me canvas { height: 112px; } #online .ways { gap: 8px; } #online .ways p { margin-top: 2px; font-size: 16px; }
      #online .side canvas, #online .side svg { height: 104px; } #online .laddi .leaf { width: 74px; height: 86px; font-size: 36px; } .leaf { height: 50px; width: 44px; font-size: 20px; }
    }
    @container (max-width: 560px) { #online form { padding-inline: 20px; } #online .menu { grid-template-columns: 1fr; gap: 16px; } #online .me { grid-template-columns: auto 1fr; gap: 16px; } #online .me canvas { height: 92px; } #online .laddi { gap: 2px; } #online .laddi .leaf { width: 70px; height: 82px; font-size: 34px; } #online .versus { gap: 10px; } #online .side canvas, #online .side svg { height: 110px; } }
    @media (prefers-reduced-motion: no-preference) { #online form { animation: rise .18s ease-out; } @keyframes rise { from { opacity: 0; transform: translateY(10px); } } #online .side.hunt svg { animation: hunt 1.8s ease-in-out infinite alternate; } @keyframes hunt { from { opacity: .45; } to { opacity: 1; } } }`;
  document.head.append(css);
  const box = document.createElement('div'); box.id = 'online'; box.hidden = true;
  const go = document.createElement('button'); go.id = 'goOnline'; go.className = 'strip go'; go.type = 'button'; go.hidden = true;
  document.body.append(box, go);
  for (const el of [box, go]) for (const t of ['pointerdown', 'pointerup', 'keydown', 'keyup']) el.addEventListener(t, e => e.stopPropagation()); // the game behind does not hear it
  const el = (tag, o = {}, ...kids) => { const n = Object.assign(document.createElement(tag), o); n.append(...kids); return n; };
  const button = (text, act, main) => el('button', { type: main ? 'submit' : 'button', className: main ? 'strip go' : 'strip', textContent: text, onclick: main ? null : act });
  // The two kites of the game, as pictures that flutter (tick turns the frames).
  const kites = new Set(); let wave = 0;
  function kite(name) { const a = ART[name], c = el('canvas', { width: a.w, height: a.h }); c.dataset.k = name; c.setAttribute('aria-hidden', 'true'); kites.add({ c, a }); paint(c, a); return c; }
  function paint(c, a) { if (!a.im.complete || !a.im.naturalWidth) return; const x = c.getContext('2d'), f = Math.floor(wave) % a.n; x.clearRect(0, 0, a.w, a.h); x.drawImage(a.im, (f % a.cols) * a.w, Math.floor(f / a.cols) * a.h, a.w, a.h, 0, 0, a.w, a.h); }
  const draw = (html, cls = '') => { const t = document.createElement('template'); t.innerHTML = html; const n = t.content.firstElementChild; n.setAttribute('aria-hidden', 'true'); if (cls) n.setAttribute('class', cls); return n; };
  const PAPER = ['#e08a00', '#d81e78', '#0a8f8a', '#6a55d6']; // a code is four kites on one string, a laddi
  const leaf = (ch, i) => { const n = el('span', { className: 'leaf' + (ch ? '' : ' none'), textContent: ch || 'CODE'[i] }); n.style.setProperty('--c', PAPER[i]); return n; };
  function laddi(code) { const n = el('div', { className: 'laddi' }, draw('<svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M0 22Q50 66 100 22" fill="none" stroke="#ffb04a" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>'), ...[...code].map(leaf)); n.setAttribute('role', 'img'); n.setAttribute('aria-label', 'Code ' + [...code].join(' ')); return n; }
  // You on the left, the other on the right: an empty outline until somebody takes that string.
  function versus(other) {
    const side = (k, name, cls = '') => el('div', { className: 'side ' + cls }, k, name);
    return el('div', { className: 'versus' }, draw(`<svg viewBox="0 0 100 100" preserveAspectRatio="none" fill="none"><path d="M26 42Q50 62 92 100" stroke="#ffb04a" stroke-width="2" vector-effect="non-scaling-stroke"/><path d="M74 42Q50 62 8 100" stroke="${other ? '#35c9c1' : 'rgba(255,255,255,.45)'}" stroke-width="2" ${other ? '' : 'stroke-dasharray="5 7"'} vector-effect="non-scaling-stroke"/></svg>`),
      side(mine(), saved() || 'You'), other ? side(kite('rival'), other) : side(draw('<svg viewBox="0 0 352 368"><path d="M176 22 318 158 176 318 34 158ZM176 318l38 34h-76Z" fill="rgba(255,255,255,.07)" stroke="#fff" stroke-width="5" stroke-dasharray="16 12" stroke-linejoin="round"/></svg>'), '...', 'hunt'));
  }
  function panel(name, submit, ...kids) { kites.forEach(k => { if (!go.contains(k.c)) kites.delete(k); }); shown = name; box.replaceChildren(el('form', { onsubmit: e => { e.preventDefault(); submit?.(); } }, ...kids)); box.hidden = false; down.clear(); letGo(); for (const c of box.querySelectorAll('canvas')) kites.add({ c, a: ART[c.dataset.k] }); if (!matchMedia('(pointer: coarse)').matches) (box.querySelector('input') || box.querySelector('button.go') || box.querySelector('button'))?.focus({ preventScroll: true }); } // on a phone the keyboard waits until it is asked for
  const close = () => { shown = ''; box.hidden = true; box.replaceChildren(); document.activeElement?.blur(); };
  const saved = () => { try { return localStorage.getItem(NAME) || ''; } catch { return ''; } };
  function myName(input) { const n = input.value.trim().slice(0, 12); try { localStorage.setItem(NAME, n); } catch { /* private window */ } return n || 'Player'; }
  const nameField = () => { const i = el('input', { className: 'name', value: saved(), maxLength: 12, placeholder: 'Player', autocomplete: 'nickname', enterKeyHint: 'go' }); return [el('label', {}, 'Your name', i), i]; };

  /** Kite first, then the menu: the same step as alone. */
  function enter(code = '') { close(); startAudio(); CHOOSE.open('online', () => menu('', code), () => menu('', code)); }
  function menu(note = '', code = '') {
    quit(); startAudio(); if (scene === 'title') reset(); // the sky behind shows what you just chose
    const [nl, ni] = nameField(), ci = el('input', { value: code, maxLength: 4, autocapitalize: 'characters', autocomplete: 'off', spellcheck: false, ariaLabel: 'Code from your friend, 4 letters' });
    const slots = el('div', { className: 'slots' }, ci), joinIt = button('Join', () => join(), !!code), say = el('p', { className: 'note', textContent: note }); say.setAttribute('role', 'status');
    const show = () => { ci.value = ci.value.toUpperCase().replace(/[^A-Z]/g, ''); const c = ci.value, n = [0, 1, 2, 3].map(i => leaf(c[i], i)); n[c.length]?.classList.add('next'); for (const o of slots.querySelectorAll('.leaf')) o.remove(); slots.prepend(...n); joinIt.classList.toggle('go', c.length === 4); };
    const join = () => { const c = ci.value; if (c.length === 4) connect({ a: 'join', c, n: myName(ni) }, 'Joining your friend'); else { say.textContent = 'A code has 4 letters.'; ci.focus(); } };
    ci.oninput = show; ci.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); join(); } }; show();
    const quick = () => connect({ a: 'quick', n: myName(ni) }, 'Looking for an opponent'), friend = () => connect({ a: 'host', n: myName(ni) }, 'Getting a code'), row = el('div', { className: 'row' }, slots, joinIt);
    panel('menu', code ? join : quick, el('h2', { textContent: code ? 'A friend wants a pench!' : 'Play online' }), el('button', { type: 'button', className: 'back', textContent: 'Back', onclick: close }), say,
      el('div', { className: 'menu' }, el('div', { className: 'me' }, mine(), el('button', { type: 'button', className: 'swap', textContent: `${KITS.kites[PICK.kite].name} on ${KITS.threads[PICK.thread].name}. Change`, onclick: () => { myName(ni); enter(ci.value); } }), nl), el('div', { className: 'ways' }, ...(code ? [el('p', { textContent: 'Your friend is waiting with this code.' }), row] : [button('Find an opponent', quick, true), el('p', { textContent: 'Or fly with a friend' }), button('Get a code to share', friend), row]))));
    if (code) joinIt.focus({ preventScroll: true });
  }
  const mine = () => kite(pictureOf(PICK.kite, 0));
  function wait(head, text, middle = versus(), ...more) { panel('wait', null, el('h2', { textContent: head }), middle, el('p', { textContent: text }), el('div', { className: 'row' }, ...more, button('Cancel', () => menu()))); box.firstChild.classList.add('center'); }
  function connect(first, head) {
    quit(); if (usedTouch) widen(); wait(head + '...', 'One moment.'); asked = 0;
    const mine = line = NET.link(first, m => { if (line === mine) hear(m, first); });
  }
  function friendCode(c) {
    const url = location.origin + location.pathname + '?join=' + c, b = button(navigator.share && usedTouch ? 'Share the link' : 'Copy the link', async () => {
      try { if (navigator.share && usedTouch) await navigator.share({ title: TITLE, text: 'Fly against me in Patang Pench', url }); else { await navigator.clipboard.writeText(url); b.textContent = 'Link copied'; } } catch (e) { if (e.name !== 'AbortError') b.replaceWith(el('p', { textContent: url })); }
    });
    b.className = 'strip go'; wait('Your code', 'Send the link to your friend, or tell them these 4 letters. The match starts when they join.', laddi(c), b); shown = 'code';
  }
  function hear(m, first) {
    if (m.t === 'wait') { wait('Looking for an opponent...', 'The match starts as soon as someone else is looking too. Keep this page open.'); shown = 'looking'; looked = 0; }
    else if (m.t === 'code') friendCode(m.c);
    else if (m.t === 'none') menu('That code is not waiting any more. Ask your friend for a new one.');
    else if (m.t === 'busy') menu('The server is busy. Try again in a moment.');
    else if (m.t === 'start') {
      foe = m.n; gone = ''; duel = new NET.Duel(m.host, line.send); duel.kit = [PICK.kite, PICK.thread]; duel.onSticker = i => STICKERS.got(i); if (m.host) duel.match = 1; // the host opens it when the first message says what the other flies
      wait('Opponent found', `You fly against ${foe}.`, versus(foe));
    } else if (m.t === 'm' && duel && !gone) { if (duel.hear(m.d) === 'round') begin(duel.newMatch); else if (duel.host && !duel.g && duel.met) open(1, true); }
    else if (m.t === 'left') left();
    else if (m.t === 'closed') { line = null; if (!duel) menu('Could not reach the server. Check your connection and try again.'); else if (!gone) { if (decided()) gone = 'The connection was lost'; else { home(); menu('The connection was lost, so the match is over.'); } } }
  }
  const decided = () => scene === 'over' || scene === 'results';
  function left() { // the other player went away
    if (!duel || gone) return; gone = `${foe} left`; if (shown) close(); if (CHOOSE.shown) CHOOSE.close(), dress(); if (decided() || !state.online) { if (!state.online) { quit(); menu('Your opponent left before the match began.'); } return; }
    letGo(); state.last = gone; won(); scene = 'results'; setMood('night'); resetLook();
  }
  function won() { state.save.online = (state.save.online || 0) + 1; keep(); }
  // Host: the next round, or a new match.
  function open(n, fresh) { duel.open(n, crypto.getRandomValues(new Uint32Array(1))[0] >>> 4, fresh ? [0, 0] : state.wins); begin(fresh); }
  function begin(fresh) {
    if (fresh) wide = false;
    if (shown) close(); if (CHOOSE.shown) CHOOSE.close(); if (fresh || !state.online) reset(); state.online = true; sure = false;
    state.wins = duel.host ? [...duel.wins] : [...duel.wins].reverse(); startRound(duel.n, duel.view([])); scene = 'play';
  }
  function quit() { duel = null; gone = ''; const l = line; line = null; l?.close(); }
  function home() { quit(); reset(); scene = 'title'; }
  function askLeave() { if (shown === 'leave') return close(); panel('leave', close, el('h2', { textContent: 'Leave the match?' }), el('p', { textContent: `The match goes on while you decide. If you leave, ${foe} wins.` }), el('div', { className: 'row' }, button('Keep flying', close, true), button('Leave', () => { close(); home(); }))); box.firstChild.classList.add('center'); }

  go.append(kite('you'), 'Play online ', el('small', { textContent: '1 vs 1' }), kite('rival')); go.onclick = () => { if (usedTouch) widen(); enter(); };
  // Sharing a code or a call can end the full screen, and a match that starts by itself may not ask for it: its first touch does, once.
  addEventListener('pointerup', e => { if (e.pointerType === 'touch' && state.online && scene === 'play' && !wide && !document.fullscreenElement) { wide = true; widen(); } }, true);
  const again = button('Change kite', () => CHOOSE.open('rematch', () => { if (!duel || gone) return home(); duel.kit = [PICK.kite, PICK.thread]; ONLINE.rematch(); }, () => dress())); again.id = 'newKite'; again.hidden = true; document.body.append(again);
  for (const t of ['pointerdown', 'pointerup', 'keydown', 'keyup']) again.addEventListener(t, e => e.stopPropagation());
  const seat = () => { again.style.top = go.style.top = canvas.offsetTop + canvas.offsetHeight * 0.965 + 'px'; }; addEventListener('resize', seat); seat(); // on the picture, not on the bars around it
  addEventListener('keydown', e => { if (e.code === 'Escape' && !e.repeat && shown && shown !== 'leave') close(), quit(); });
  box.addEventListener('keydown', e => { if (e.code === 'Escape') { const s = shown; close(); if (s !== 'leave') quit(); } });
  return {
    menu, enter, askLeave, home, won,
    get open() { return !!shown; }, get foe() { return foe; }, get gone() { return gone; }, get duel() { return duel; }, get pace() { return duel ? duel.pace : 1; },
    get waiting() { return !!duel && !gone && (duel.held || duel.quiet > 2); },
    get asked() { return !!duel && duel.want > duel.match; }, get wanted() { return !!duel && duel.theirs > duel.match; },
    step: inp => duel.step(inp), takeCut: () => duel.takeCut(),
    next() { if (duel.host && duel.peerDone) open(state.wins[0] + state.wins[1] + 1, false); }, // the guest follows the host's word
    rematch() { duel.want = duel.match + 1; duel.flush(); },
    tick(dt) { // every step of the game's clock, in every scene
      go.hidden = scene !== 'title' || !!shown || !!CHOOSE.shown || !NET.ready; again.hidden = !duel || !!gone || !decided() || !state.online || duel.want > duel.match || !!CHOOSE.shown;
      if ((!go.hidden || shown) && !CALM && Math.floor(wave) !== Math.floor(wave += dt * 9)) for (const k of kites) paint(k.c, k.a);
      if (shown === 'looking' && looked < 20 && (looked += dt) >= 20) box.querySelector('p').textContent = 'Nobody else is looking right now. Keep waiting, or cancel and send a friend a code.';
      if (!duel) return; duel.pump(dt); if (gone) return;
      if (duel.quiet > LOST) return left();
      if (decided() && duel.host && duel.peerDone && duel.want > duel.match && duel.theirs > duel.match && !CHOOSE.shown) { duel.match++; open(1, true); }
    },
    start() { const c = (params.get('join') || '').toUpperCase(); if (/^[A-Z]{4}$/.test(c) && NET.ready) { history.replaceState(null, '', location.pathname); menu('', c); } },
  };
})();
