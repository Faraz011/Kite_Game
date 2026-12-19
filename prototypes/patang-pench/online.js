// PROTOTYPE - NOT FOR PRODUCTION
// The online match as the player meets it: the menu, the friend link, the rounds and the rematch. net.js keeps the two skies the same.
'use strict';
window.ONLINE = (() => {
  let line = null, duel = null, foe = '', gone = '', asked = 0, shown = '', sure = false;
  const NAME = 'patang-pench-name', LOST = 12; // s of silence before the other player counts as gone
  const css = document.createElement('style'); css.textContent = `
    #online, #goOnline { font-family: ${FONT}; color: #fff; }
    #online { position: absolute; inset: 0; z-index: 5; display: grid; place-items: center; container-type: size; background: rgba(8,13,26,.45); touch-action: manipulation; }
    #online[hidden], #goOnline[hidden] { display: none; }
    #online form { width: min(440px, 88%); max-height: 96%; overflow: auto; box-sizing: border-box; padding: 20px 24px; border-radius: 18px; background: rgba(14,20,36,.93); display: grid; gap: 12px; }
    #online h2 { margin: 0; font-size: 30px; line-height: 1.1; } #online p { margin: 0; font-size: 18px; line-height: 1.35; }
    #online label { font-size: 16px; display: grid; gap: 4px; }
    #online input { font: 600 20px ${FONT}; color: #fff; background: rgba(255,255,255,.12); border: 1.5px solid rgba(255,255,255,.5); border-radius: 10px; padding: 7px 12px; min-width: 0; width: 100%; box-sizing: border-box; }
    #online .row { display: flex; gap: 10px; } #online .row > * { flex: 1; }
    #online button, #goOnline { font: 700 20px ${FONT}; border: 0; border-radius: 12px; padding: 10px 16px; min-height: 46px; cursor: pointer; background: rgba(255,255,255,.16); color: #fff; }
    #online button.go, #goOnline { background: #ffc44d; color: #2a1c33; }
    #online button:focus-visible, #online input:focus-visible, #goOnline:focus-visible { outline: 3px solid #fff; outline-offset: 2px; }
    #online .code { font-size: 58px; font-weight: 800; letter-spacing: 12px; text-align: center; line-height: 1; padding: 8px 0 4px 12px; user-select: text; -webkit-user-select: text; }
    @container (max-height: 520px) { #online form { width: min(600px, 92%); gap: 8px; padding: 14px 20px; grid-template-columns: 1fr 1fr; } #online form > :not(button, .half) { grid-column: 1 / -1; } #online h2 { font-size: 24px; } #online p { font-size: 16px; } #online .code { font-size: 46px; } #online form > button:last-child:nth-child(odd of button) { grid-column: 1 / -1; } }
    #goOnline { position: absolute; z-index: 4; left: 50%; bottom: max(3.2%, 12px); transform: translateX(-50%); padding: 10px 26px; }`;
  document.head.append(css);
  const box = document.createElement('div'); box.id = 'online'; box.hidden = true;
  const go = document.createElement('button'); go.id = 'goOnline'; go.type = 'button'; go.textContent = 'Play online, 1 vs 1'; go.hidden = true;
  document.body.append(box, go);
  for (const el of [box, go]) for (const t of ['pointerdown', 'pointerup', 'keydown', 'keyup']) el.addEventListener(t, e => e.stopPropagation()); // the game behind does not hear it
  const el = (tag, o = {}, ...kids) => { const n = Object.assign(document.createElement(tag), o); n.append(...kids); return n; };
  const button = (text, act, main) => el('button', { type: main ? 'submit' : 'button', className: main ? 'go' : '', textContent: text, onclick: main ? null : act });
  function panel(name, submit, ...kids) { shown = name; box.replaceChildren(el('form', { onsubmit: e => { e.preventDefault(); submit?.(); } }, ...kids)); box.hidden = false; down.clear(); letGo(); (box.querySelector('input') || box.querySelector('button.go') || box.querySelector('button'))?.focus({ preventScroll: true }); }
  const close = () => { shown = ''; box.hidden = true; box.replaceChildren(); document.activeElement?.blur(); };
  const saved = () => { try { return localStorage.getItem(NAME) || ''; } catch { return ''; } };
  function myName(input) { const n = input.value.trim().slice(0, 12); try { localStorage.setItem(NAME, n); } catch { /* private window */ } return n || 'Player'; }
  const nameField = () => { const i = el('input', { value: saved(), maxLength: 12, placeholder: 'Player', autocomplete: 'nickname', enterKeyHint: 'go' }); return [el('label', {}, 'Your name', i), i]; };

  function menu(note = '', code = '') {
    quit(); startAudio(); const [nl, ni] = nameField(), ci = el('input', { value: code, maxLength: 4, placeholder: 'Code', autocapitalize: 'characters', autocomplete: 'off', ariaLabel: 'Code from your friend' }); ci.style.textTransform = 'uppercase';
    const join = () => { const c = ci.value.trim().toUpperCase(); if (c.length === 4) connect({ a: 'join', c, n: myName(ni) }, 'Joining your friend'); else { say.textContent = 'A code has 4 letters.'; ci.focus(); } };
    const say = el('p', { textContent: note }); say.setAttribute('role', 'status');
    ci.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); join(); } };
    const quick = () => connect({ a: 'quick', n: myName(ni) }, 'Looking for an opponent'), friend = () => connect({ a: 'host', n: myName(ni) }, 'Getting a code');
    const joinRow = el('div', { className: 'row' }, ci, button('Join', join, !!code));
    panel('menu', code ? join : quick, el('h2', { textContent: code ? 'A friend wants a pench!' : 'Play online' }), ...(note ? [say] : []), nl, ...(code ? [joinRow] : [button('Find an opponent', quick, true), button('Play with a friend', friend), joinRow]), ...(note ? [] : [say]), button('Back', close));
  }
  function wait(head, text, ...more) { panel('wait', null, el('h2', { textContent: head }), el('p', { textContent: text }), ...more, button('Cancel', () => menu())); }
  function connect(first, head) {
    quit(); if (usedTouch) widen(); wait(head + '...', 'One moment.'); asked = 0;
    const mine = line = NET.link(first, m => { if (line === mine) hear(m, first); });
  }
  function friendCode(c) {
    const url = location.origin + location.pathname + '?join=' + c, b = button(navigator.share && usedTouch ? 'Share the link' : 'Copy the link', async () => {
      try { if (navigator.share && usedTouch) await navigator.share({ title: TITLE, text: 'Fly against me in Patang Pench', url }); else { await navigator.clipboard.writeText(url); b.textContent = 'Link copied'; } } catch (e) { if (e.name !== 'AbortError') b.replaceWith(el('p', { textContent: url })); }
    });
    b.className = 'go'; wait('Your code', 'Send the link to your friend, or tell them these 4 letters. The match starts when they join.', el('div', { className: 'code', textContent: c }), b); shown = 'code';
  }
  function hear(m, first) {
    if (m.t === 'wait') { wait('Looking for an opponent...', 'The match starts as soon as someone else is looking too. Keep this page open.'); shown = 'looking'; }
    else if (m.t === 'code') friendCode(m.c);
    else if (m.t === 'none') menu('That code is not waiting any more. Ask your friend for a new one.');
    else if (m.t === 'busy') menu('The server is busy. Try again in a moment.');
    else if (m.t === 'start') {
      foe = m.n; gone = ''; duel = new NET.Duel(m.host, line.send);
      if (m.host) { duel.match = 1; open(1, true); } else wait('Opponent found', `You fly against ${foe}.`);
    } else if (m.t === 'm' && duel && !gone) { if (duel.hear(m.d) === 'round') begin(duel.newMatch); }
    else if (m.t === 'left') left();
    else if (m.t === 'closed') { line = null; if (!duel) menu('Could not reach the server. Check your connection and try again.'); else if (!gone) { if (decided()) gone = 'The connection was lost'; else { home(); menu('The connection was lost, so the match is over.'); } } }
  }
  const decided = () => scene === 'over' || scene === 'results';
  function left() { // the other player went away
    if (!duel || gone) return; gone = `${foe} left`; if (shown) close(); if (decided() || !state.online) { if (!state.online) { quit(); menu('Your opponent left before the match began.'); } return; }
    letGo(); state.last = gone; won(); scene = 'results'; setMood('night'); resetLook();
  }
  function won() { state.save.online = (state.save.online || 0) + 1; keep(); }
  // Host: the next round, or a new match.
  function open(n, fresh) { duel.open(n, crypto.getRandomValues(new Uint32Array(1))[0] >>> 4, fresh ? [0, 0] : state.wins); begin(fresh); }
  function begin(fresh) {
    if (shown) close(); if (fresh || !state.online) reset(); state.online = true; sure = false;
    state.wins = duel.host ? [...duel.wins] : [...duel.wins].reverse(); startRound(duel.n, duel.view([])); scene = 'play';
  }
  function quit() { duel = null; gone = ''; const l = line; line = null; l?.close(); }
  function home() { quit(); reset(); scene = 'title'; }
  function askLeave() { if (shown === 'leave') return close(); panel('leave', close, el('h2', { textContent: 'Leave the match?' }), el('p', { textContent: `The match goes on while you decide. If you leave, ${foe} wins.` }), button('Keep flying', close, true), button('Leave', () => { close(); home(); })); }

  go.onclick = () => menu();
  addEventListener('keydown', e => { if (e.code === 'Escape' && !e.repeat && shown && shown !== 'leave') close(), quit(); });
  box.addEventListener('keydown', e => { if (e.code === 'Escape') { const s = shown; close(); if (s !== 'leave') quit(); } });
  return {
    menu, askLeave, home, won,
    get open() { return !!shown; }, get foe() { return foe; }, get gone() { return gone; }, get duel() { return duel; }, get pace() { return duel ? duel.pace : 1; },
    get waiting() { return !!duel && !gone && (duel.held || duel.quiet > 2); },
    get asked() { return !!duel && duel.want > duel.match; }, get wanted() { return !!duel && duel.theirs > duel.match; },
    step: inp => duel.step(inp), takeCut: () => duel.takeCut(),
    next() { if (duel.host && duel.peerDone) open(state.wins[0] + state.wins[1] + 1, false); }, // the guest follows the host's word
    rematch() { duel.want = duel.match + 1; duel.flush(); },
    tick(dt) { // every step of the game's clock, in every scene
      go.hidden = scene !== 'title' || !!shown || !NET.ready; if (!duel) return; duel.pump(dt); if (gone) return;
      if (duel.quiet > LOST) return left();
      if (decided() && duel.host && duel.peerDone && duel.want > duel.match && duel.theirs > duel.match) { duel.match++; open(1, true); }
    },
    start() { const c = (params.get('join') || '').toUpperCase(); if (/^[A-Z]{4}$/.test(c) && NET.ready) { history.replaceState(null, '', location.pathname); menu('', c); } },
  };
})();
