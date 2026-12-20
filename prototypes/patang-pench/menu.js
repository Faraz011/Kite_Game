// PROTOTYPE - NOT FOR PRODUCTION
// The way into a match: Play, then the menu with the modes, then the kite (choose.js), then the rules. The rules stop
// you once on each device; after that they wait in the menu under How to play.
'use strict';
window.MENU = (() => {
  const READ = 'patang-pench-rules';
  let now = '', shown = '', then = null, back = null, read = false; // now: what is drawn; shown: the same, when it holds the game
  try { read = localStorage.getItem(READ) === '1'; } catch { /* private window: once each visit */ }
  const el = (tag, o = {}, ...kids) => { const n = Object.assign(document.createElement(tag), o); n.append(...kids); return n; };
  const art = html => { const t = document.createElement('template'); t.innerHTML = html; const n = t.content.firstElementChild; n.setAttribute('aria-hidden', 'true'); return n; };
  const css = document.createElement('style'); css.textContent = `
    #menu { position: absolute; inset: 0; z-index: 4; color: #fff; font-family: ${FONT}; pointer-events: none; touch-action: manipulation; } #menu[hidden] { display: none; }
    #menu.holds { pointer-events: auto; z-index: 5; background: rgba(18,15,43,.42); } #menu button { pointer-events: auto; }
    #menu .sheet { position: absolute; container-type: size; display: grid; place-items: center; }
    #menu button:focus-visible { outline: 3px solid #fff; outline-offset: 3px; }
    #menu .play { position: absolute; left: 50%; top: 60%; translate: -50% -50%; min-width: 44cqh; min-height: 17cqh; padding: 0 9cqh; font-size: 9.5cqh; font-weight: 800; line-height: 1; }
    #menu .play::before { clip-path: polygon(8.5cqh 0, calc(100% - 8.5cqh) 0, 100% 50%, calc(100% - 8.5cqh) 100%, 8.5cqh 100%, 0 50%); }
    #menu .quit { position: absolute; left: 50%; top: 80%; translate: -50% -50%; } #menu .quit::before { background: rgba(20,16,46,.82); } #menu .quit:hover::before { background: rgba(58,42,134,.92); }
    #menu h2, #menu h3, #menu p, #menu ol, #menu dl, #menu dd { margin: 0; padding: 0; } #menu h2 { font-size: clamp(24px, 5.4cqh, 46px); font-weight: 800; line-height: 1.1; }
    #menu .back { border: 0; background: none; color: #d8d1ee; font: 600 18px ${FONT}; min-height: 44px; padding: 0 10px; margin-right: -10px; border-radius: 8px; cursor: pointer; } #menu .back:hover { color: #fff; }
    #menu .top { display: flex; justify-content: space-between; align-items: center; }
    #menu .modes { width: min(94cqw, 150cqh); display: grid; gap: clamp(8px, 2.6cqh, 24px); }
    #menu .tiles { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); gap: clamp(12px, 2.6cqh, 26px); } #menu .tiles.one { justify-self: center; width: min(100%, 76cqh); }
    #menu .tile { position: relative; display: grid; grid-template-rows: 1fr auto auto; gap: 2px; height: clamp(220px, 62cqh, 620px); padding: 0 clamp(16px, 3.4cqh, 34px) clamp(12px, 3cqh, 28px); border: 0; border-radius: 18px; overflow: hidden; background: rgba(20,16,46,.9); color: #fff; font: 600 clamp(15px, 2.7cqh, 23px)/1.3 ${FONT}; text-align: left; cursor: pointer; transition: background .15s; }
    #menu .tile:hover { background: rgba(44,32,98,.95); } #menu .tile:active { transform: translateY(2px); }
    #menu .tile b { font-size: clamp(25px, 5.6cqh, 48px); font-weight: 800; line-height: 1.1; } #menu .tile span { color: #e2dcf2; text-wrap: balance; } #menu .tile em { font-style: normal; color: #ffd07a; }
    #menu .sky { position: relative; min-height: 0; margin: 0 calc(-1 * clamp(16px, 3.4cqh, 34px)) clamp(4px, 1.4cqh, 12px); } #menu .sky svg { position: absolute; inset: 0; width: 100%; height: 100%; }
    #menu .sky img { position: absolute; translate: -50% -50%; height: var(--h); left: var(--x); top: var(--y); rotate: var(--r); transition: rotate .25s; } #menu .tile:hover img { rotate: calc(var(--r) * -.4); }
    #menu .how { justify-self: center; } #menu .how::before { background: rgba(20,16,46,.82); } #menu .how:hover::before { background: rgba(58,42,134,.92); }
    #menu .rules { width: min(94cqw, 160cqh); max-height: 96cqh; overflow: auto; box-sizing: border-box; display: grid; gap: clamp(8px, 2.4cqh, 22px); padding: clamp(10px, 3cqh, 30px) clamp(18px, 4cqh, 40px) clamp(14px, 3.4cqh, 32px); border-radius: 18px; background: rgba(20,16,46,.95); }
    #menu .both { display: grid; grid-template-columns: minmax(0, 1.12fr) minmax(0, 1fr); gap: clamp(20px, 5cqh, 52px); }
    #menu h3 { font-size: clamp(16px, 2.9cqh, 25px); font-weight: 700; color: #ffd07a; margin-bottom: clamp(4px, 1.4cqh, 12px); }
    #menu ol, #menu dl { list-style: none; display: grid; gap: clamp(7px, 2cqh, 18px); align-content: start; font-size: clamp(15px, 2.7cqh, 23px); line-height: 1.28; }
    #menu li { display: grid; grid-template-columns: auto 1fr; gap: 12px; align-items: center; } #menu li p { text-wrap: pretty; }
    #menu li i { display: grid; place-items: center; font-style: normal; font-weight: 800; font-size: clamp(17px, 3cqh, 26px); width: clamp(34px, 6cqh, 52px); height: clamp(40px, 7cqh, 60px); padding-bottom: 3px; box-sizing: border-box; clip-path: polygon(50% 0, 100% 45%, 50% 100%, 0 45%); background: var(--c); }
    #menu dl > div { display: grid; grid-template-columns: clamp(58px, 12cqh, 104px) 1fr; gap: 12px; align-items: center; min-height: clamp(30px, 5cqh, 44px); } #menu dt { display: flex; gap: 5px; justify-content: center; }
    #menu dt svg { height: clamp(28px, 5cqh, 42px); fill: none; stroke: #fff; stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; } #menu kbd { font: 700 clamp(14px, 2.5cqh, 21px)/1 ${FONT}; padding: .42em .6em .34em; border-radius: 7px; background: #fff; color: #2a1c33; box-shadow: 0 3px 0 rgba(255,255,255,.4); }
    #menu .ok { justify-self: center; min-width: min(340px, 60cqw); font-size: clamp(20px, 3.6cqh, 30px); }
    @container (max-height: 480px) { #menu .rules { width: min(94cqw, 208cqh); gap: 6px; padding: 6px 22px 10px; } #menu .both { gap: 26px; } #menu .ok { min-height: 46px; padding-block: 4px; } #menu h3 { margin-bottom: 2px; } #menu ol, #menu dl { gap: 6px; } #menu li i { width: 32px; height: 37px; } }
    @container (max-width: 640px) { #menu .both { grid-template-columns: 1fr; } #menu .how { min-height: 44px; } }
    @media (prefers-reduced-motion: no-preference) { #menu .modes, #menu .rules { animation: menuIn .2s ease-out; } @keyframes menuIn { from { opacity: 0; transform: translateY(12px); } } #menu .play { animation: tug 2.8s ease-in-out infinite; } @keyframes tug { 50% { transform: translateY(-5px); } } }`;
  document.head.append(css);
  const box = el('div', { id: 'menu', hidden: true }); document.body.append(box);
  for (const t of ['pointerdown', 'pointerup']) box.addEventListener(t, e => { e.stopPropagation(); startAudio(); }); // the game behind does not hear it
  for (const t of ['keydown', 'keyup']) box.addEventListener(t, e => {
    e.stopPropagation(); if (t !== 'keydown') return; startAudio();
    if (e.repeat && (e.code === 'Enter' || e.code === 'Space')) e.preventDefault(); // a held key does not run through the screens
    else if (e.code === 'Enter' && e.target.tagName === 'BUTTON') { e.preventDefault(); e.target.click(); }
    else if (e.code === 'Escape') leave(); else if (e.code.startsWith('Arrow')) { e.preventDefault(); walk(); }
  });
  const seat = () => { const f = box.firstChild; if (f) Object.assign(f.style, { left: canvas.offsetLeft + 'px', top: canvas.offsetTop + 'px', width: canvas.offsetWidth + 'px', height: canvas.offsetHeight + 'px' }); }; // on the picture, not on the bars around it
  addEventListener('resize', () => requestAnimationFrame(seat));
  const button = (text, cls, onclick) => el('button', { type: 'button', className: cls, textContent: text, onclick });
  const coarse = () => usedTouch || matchMedia('(pointer: coarse)').matches;

  function put(name, holds, ...kids) {
    now = name; shown = holds ? name : ''; box.className = holds ? 'holds' : ''; box.replaceChildren(el('div', { className: 'sheet' }, ...kids)); box.hidden = false; seat();
    if (!holds) return; letGo(); down.clear(); hit.clear(); if (!coarse()) box.querySelector('[data-first]')?.focus({ preventScroll: true });
  }
  function close() { now = shown = ''; box.hidden = true; box.replaceChildren(); document.activeElement?.blur(); hit.clear(); }
  function leave() { if (shown === 'rules') { const f = back; close(); f(); } else if (shown) close(); } // from the menu: the title
  function walk() { const all = [...box.querySelectorAll('.tile')], i = all.indexOf(document.activeElement); if (all.length) all[(i + 1) % all.length].focus(); }

  function play() { startAudio(); if (usedTouch) widen(); modes(); }
  const kite = (id, x, y, h, r) => { const n = el('img', { src: ART[id].src, alt: '' }); n.style.cssText = `--x:${x}%;--y:${y}%;--h:${h}%;--r:${r}deg`; return n; };
  const lines = paths => art(`<svg viewBox="0 0 100 100" preserveAspectRatio="none" fill="none" stroke-width="2">${paths.map(([d, c]) => `<path d="${d}" stroke="${c}" vector-effect="non-scaling-stroke"/>`).join('')}</svg>`);
  function tile(name, text, note, sky, go, first) {
    const n = el('button', { type: 'button', className: 'tile', onclick: () => { if (usedTouch) widen(); close(); go(); } }, el('div', { className: 'sky' }, ...sky), el('b', { textContent: name }), el('span', {}, text + ' ', el('em', { textContent: note })));
    if (first) n.dataset.first = ''; return n;
  }
  /** The menu: who you fly against, and the rules. */
  function modes() {
    const mine = PICK.kite + 0, dye = KITS.threads[PICK.thread].color, s = state.save;
    const tiles = [tile('Solo', 'Take on Chintu, Bunty and Ustad.', s.streak > 1 ? `${s.streak} wins in a row.` : '',
      [lines([['M42 50Q50 84 34 112', dye], ['M76 30Q84 70 96 112', 'rgba(53,201,193,.5)'], ['M14 34Q8 70 2 112', 'rgba(53,201,193,.5)']]), kite('addha1', 14, 32, 30, -14), kite('pari1', 77, 28, 34, 12), kite(mine, 42, 47, 72, 10)], solo, true)];
    if (NET.ready) tiles.push(tile('Online 1 vs 1', 'Find an opponent, or fly with a friend.', s.online ? `${s.online} ${s.online === 1 ? 'match' : 'matches'} won.` : '',
      [lines([['M25 46Q46 66 92 112', dye], ['M75 46Q54 66 8 112', '#35c9c1']]), kite(mine, 25, 44, 66, 16), kite('chand1', 75, 44, 66, -16)], () => ONLINE.enter()));
    put('modes', true, el('div', { className: 'modes' }, el('div', { className: 'top' }, el('h2', { textContent: 'Choose a match' }), button('Back', 'back', leave)),
      el('div', { className: 'tiles' + (tiles.length > 1 ? '' : ' one') }, ...tiles), button('How to play', 'strip how', () => rules(modes, modes))));
  }
  const way = d => art(`<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="4" fill="#fff" stroke="none"/><path d="${d}"/></svg>`), key = s => el('kbd', { textContent: s });
  /** The rules card. go: what I understand does; home: where Back goes. */
  function rules(go, home) {
    then = go; back = home;
    const law = [['Cross the rival\'s string with yours.', '#e08a00'], ['The faster string cuts. Pull it in, or let it run out.', '#d81e78'], ['Watch the ring round your kite. Pull too hard in a fight and your own string snaps.', '#0a8f8a'], [`The first to ${tune.wins_needed} cuts wins the match.`, '#6a55d6']];
    const hands = coarse() ? [[[way('M24 31V44M17 37l7 7 7-7')], 'Pull down, again and again, to fly fast: khench.'], [[way('M24 17V4M17 11l7-7 7 7')], 'Push up to let the line run: dheel.'], [[way('M16 24H3M10 17l-7 7 7 7M32 24h13M38 17l7 7-7 7')], 'Slide left or right to turn your kite.'], [[way('M24 11a13 13 0 1 0 .01 0')], 'Tap for a quick jerk: thumka.']]
      : [[[key('W')], 'Khench: pull to fly fast. Or drag down.'], [[key('S')], 'Dheel: let the line run. Or drag up.'], [[key('A'), key('D')], 'Turn your kite. Or drag sideways.'], [[key('Space')], 'Thumka: a quick jerk. Or click.'], [[key('P'), key('M')], 'Pause, and turn the sound on or off.']];
    const ok = button('I understand', 'strip go ok', agree); ok.dataset.first = '';
    put('rules', true, el('div', { className: 'rules' }, el('div', { className: 'top' }, el('h2', { textContent: 'How to play' }), button('Back', 'back', leave)),
      el('div', { className: 'both' }, el('section', {}, el('h3', { textContent: 'Rules' }), el('ol', {}, ...law.map(([s, c], i) => { const n = el('i', { textContent: i + 1 }); n.style.setProperty('--c', c); return el('li', {}, n, el('p', { textContent: s })); }))),
        el('section', {}, el('h3', { textContent: 'Your hands' }), el('dl', {}, ...hands.map(([k, s]) => el('div', {}, el('dt', {}, ...k), el('dd', { textContent: s })))))), ok));
  }
  function agree() { read = true; try { localStorage.setItem(READ, '1'); } catch { /* this visit only */ } const f = then; close(); f(); }
  /** Before a match: the rules if they were not read yet, else straight on. */
  function brief(go, home) { if (read) go(); else rules(go, home); }
  /** Alone: kite, rules, sky. Also the way to fly again after a match. */
  function solo() {
    if (scene !== 'title') { reset(); scene = 'title'; }
    CHOOSE.open('solo', () => { reset(); brief(() => { scene = 'play'; }, solo); }, () => { reset(); modes(); });
  }
  canvas.addEventListener('click', () => { if (now === 'title') play(); }); // anywhere on the first picture will do

  return {
    play, modes, solo, brief, close, get shown() { return shown; }, get read() { return read; },
    update() { // keys when nothing here has the focus
      if (pressed('Escape')) leave(); else if (shown === 'modes') { if (pressed('Enter')) { close(); solo(); } else if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].some(pressed)) walk(); } else if (pressed('Enter') || pressed('Space')) agree();
    },
    tick() { // the buttons that lie on the picture itself
      if (shown) return; const want = scene === 'title' && !CHOOSE.shown && !ONLINE.open ? 'title' : scene === 'pause' ? 'pause' : ''; if (want === now) return;
      if (want === 'title') put('title', false, button('Play', 'strip go play', play)); else if (want === 'pause') put('pause', false, button('Back to the menu', 'strip quit', () => { close(); reset(); scene = 'title'; modes(); })); else { now = ''; box.hidden = true; box.replaceChildren(); }
    },
  };
})();
