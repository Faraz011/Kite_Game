// PROTOTYPE - NOT FOR PRODUCTION
// Online 1 vs 1. Both browsers run the same rules on the same inputs (NET.Duel), and a small server on AWS
// (online/template.yaml) only pairs players and passes messages on (NET.link).
//
// Your own hand acts at once. The other hand arrives late, so the game guesses it goes on as it was, and when the
// truth comes it replays the last moments with it: the kite slides over to where it really is. One player, the host,
// has the last word on every cut, so both always see the same one.
'use strict';
window.NET = (() => {
  const LIVE = 'wss://dkbivkprxb.execute-api.ap-south-1.amazonaws.com/live'; // the server's address: the stack's Address output. Empty: no online play
  const RULES = 3; // raise it when sim.js or the messages change: only players with the same rules meet
  const DELAY = 2, SEND = 0.1, GUESS = 45, MARK = 30; // ticks your own hand waits; s between messages; most ticks flown on a guess; ticks between the host's checks
  const REST = { reel: 0, steer: 0, thumka: false };
  const copy = o => { if (o === null || typeof o !== 'object') return o; if (Array.isArray(o)) return o.map(copy); const n = {}; for (const k in o) n[k] = copy(o[k]); return n; };
  const inPack = i => [Math.round(i.reel * 10), Math.round(i.steer * 50), i.thumka ? 1 : 0], unPack = (a, j) => ({ reel: a[j] / 10, steer: a[j + 1] / 50, thumka: !!a[j + 2] });
  const OWN = new Set(['thumka', 'tug', 'warn']); // felt in your own hand at once

  // The far player sees the sky turned round, so both stand on the near terrace with the wind at their back.
  function turnRound(R) {
    const x = SIM.over, swap = v => v < 0 || v === undefined ? v : 1 - v;
    const pts = P => { for (const p of P) { p.x = x(p.x); p.px = x(p.px); if (p.vx) p.vx = -p.vx; } };
    for (const k of R.kites) { k.id = 1 - k.id; k.x = x(k.x); k.px = x(k.px); k.ax = x(k.ax); k.vx = -k.vx; k.hd = 180 - k.hd; k.phd = 180 - k.phd; k.w = -k.w; k.steer = -k.steer; k.spin = -k.spin; k.bow = -k.bow; pts(k.pts); }
    R.kites.reverse(); R.pench.dealt.reverse(); R.pench.loser = swap(R.pench.loser); for (const c of R.pench.crossings) c.x = x(c.x);
    if (R.loot.kite) { R.loot.kite.x = x(R.loot.kite.x); R.loot.kite.px = x(R.loot.kite.px); R.loot.kite.dir *= -1; }
    for (const d of R.debris) { d.id = 1 - d.id; pts(d.pts); }
    if (R.outcome) { R.outcome.winner = swap(R.outcome.winner); R.outcome.x = x(R.outcome.x); }
    for (const e of R.events) { if ('id' in e) e.id = 1 - e.id; if ('winner' in e) e.winner = swap(e.winner); if ('x' in e) e.x = x(e.x); }
    return R;
  }
  // The whole state in a message: the strings are left out, they follow from the kites.
  const pack = R => { const c = copy({ ...R, bot: 0, kites: R.kites.map(k => ({ ...k, pts: 0 })) }); return c; };
  function unpack(c, like) {
    const R = copy(c); R.bot = copy(like.bot);
    R.kites.forEach((k, i) => { k.pts = copy(like.kites[i].pts); if (k.attached) SIM.lay(k); }); return R;
  }
  const mark = R => R.kites.flatMap(k => [k.x, k.y, k.hd, k.line, k.health, k.strain]);

  class Duel {
    constructor(host, send) { Object.assign(this, { host, send, g: 0, match: 0, want: 0, theirs: 0, wins: [0, 0], kit: SIM.known(), foeKit: SIM.known(), met: false, since: 0, quiet: 0, fixes: 0, early: [], ended: false }); }
    // Host: opens the next round, or a new match.
    open(n, seed, wins) { this.g++; this.begin(this.g, n, seed, wins, [this.kit, this.foeKit]); this.flush(); }
    begin(g, n, seed, wins, kits) {
      Object.assign(this, { g, n, seed, kits, wins: [...wins], T: 0, lead: 0, theirLead: 0, pace: 1, peerDone: false, ended: false, snap: null, checks: [], marks: new Map(), err: [0, 1].map(() => ({ x: 0, y: 0, h: 0 })), shown: null, held: false });
      this.me = this.host ? 0 : 1;
      this.ins = [[REST], [REST]]; for (const a of this.ins) for (let i = 0; i < DELAY; i++) a.push(REST);
      this.have = [DELAY, DELAY]; this.ack = DELAY;
      this.base = SIM.newRound(n, seed, true, kits); this.base.guess = !this.host; this.now = copy(this.base); this.now.guess = true;
      return this.view([]);
    }
    // One tick of the rules with your hand's input. Returns the sky as you see it.
    step(inp) {
      const B = this.base, me = this.me, you = 1 - me;
      if (B.outcome) { this.ended = true; SIM.tick(B, REST, REST); return this.view(B.events); }
      this.held = this.T - this.have[you] >= GUESS; if (this.held) return this.view(this.run()); // too long without a word: wait
      this.T++; const a = inPack(inp); if (me) a[1] = -a[1]; // the far player's right is the rules' left
      this.ins[me][this.T + DELAY] = unPack(a, 0); this.have[me] = this.T + DELAY;
      const ev = this.run(); if (!this.base.outcome) ev.push(...this.now.events.filter(e => e.id === me && OWN.has(e.type)));
      return this.view(ev);
    }
    run() { // what is sure first, then the guess on top of it
      const B = this.base, me = this.me, you = 1 - me, sure = Math.min(this.have[0], this.have[1], this.T), ev = [], from = B.tick;
      while (B.tick < sure && !B.outcome) {
        const t = B.tick + 1; SIM.tick(B, this.ins[0][t], this.ins[1][t]); ev.push(...B.events.filter(e => e.id !== me || !OWN.has(e.type)));
        if (B.tick % MARK === 0) { if (this.host) this.snap = { t: B.tick, R: pack(B) }; else this.marks.set(B.tick, mark(B)); }
      }
      if (!this.host) this.check();
      if (B.outcome) { this.final = { t: B.tick, R: pack(B) }; this.slide(this.now, B); return ev; }
      const guess = (R, t) => { const a = this.ins[0][t], b = this.ins[1][t], last = this.ins[you][this.have[you]], g = { ...last, thumka: false }; SIM.tick(R, a || g, b || g); };
      if (B.tick === from && !this.redo) { while (this.now.tick < this.T) guess(this.now, this.now.tick + 1); return ev; }
      const old = this.now, R = copy(B); this.redo = false; R.guess = true; while (R.tick < this.T) guess(R, R.tick + 1); while (old.tick < this.T) guess(old, old.tick + 1);
      if (R.tick === B.tick) R.events = []; this.slide(old, R); this.now = R; return ev;
    }
    slide(old, R) { // a correction is not a jump: what changed is shown as a gap that closes
      this.err.forEach((e, i) => { const a = old.kites[i], b = R.kites[i]; e.x += a.x - b.x; e.y += a.y - b.y; e.h += SIM.diff(a.hd, b.hd); if (Math.hypot(e.x, e.y) > 60) e.x = e.y = e.h = 0; });
    }
    check() { // guest: the host's word against yours
      const B = this.base;
      this.checks = this.checks.filter(s => {
        if (s.t > B.tick) return true; const m = this.marks.get(s.t); if (!m) return false;
        if (mark(s.R).every((v, i) => Math.abs(v - m[i]) < 1e-3)) return false;
        this.fixes++; const t = B.tick; this.base = Object.assign(unpack(s.R, B), { guess: true });
        while (this.base.tick < t) { SIM.tick(this.base, this.ins[0][this.base.tick + 1], this.ins[1][this.base.tick + 1]); if (this.base.tick % MARK === 0) this.marks.set(this.base.tick, mark(this.base)); }
        this.redo = true; return false;
      });
    }
    view(ev) {
      const src = this.base.outcome ? this.base : this.now, V = copy({ ...src, bot: 0 }); V.events = copy(ev);
      V.kites.forEach((k, i) => {
        const e = this.err[i]; k.x += e.x; k.y = Math.max(3, k.y + e.y); k.hd += e.h; k.pts.forEach((p, j) => { const u = j / (k.pts.length - 1); p.x += e.x * u; p.y += e.y * u; });
        const s = this.shown?.kites[i]; if (s) { k.px = s.x; k.py = s.y; k.phd = s.hd + 360 * Math.round((k.hd - s.hd) / 360); k.pts.forEach((p, j) => { if (s.pts[j]) { p.px = s.pts[j].x; p.py = s.pts[j].y; } }); }
        e.x *= 0.86; e.y *= 0.86; e.h *= 0.8;
      });
      this.shown = { kites: V.kites.map(k => ({ x: k.x, y: k.y, hd: k.hd, pts: k.pts.map(p => ({ x: p.x, y: p.y })) })) };
      return this.me ? turnRound(V) : V;
    }
    // Call it often; dt in s. It sends ten messages a second in a fight, fewer when nothing happens.
    pump(dt) { this.since += dt; this.quiet += dt; if (this.since >= (this.g && !this.ended ? SEND : 0.25)) this.flush(); }
    flush() {
      this.since = 0; const p = { g: this.g, m: this.want, k: this.kit }; if (this.sent) p.z = this.sent; if (!this.g) return this.send(p);
      const first = this.ack + 1, i = []; for (let t = first; t <= Math.min(this.have[this.me], first + 89); t++) i.push(...inPack(this.ins[this.me][t]));
      Object.assign(p, { t: this.T, l: Math.round(this.lead * 10) / 10, a: this.have[1 - this.me], f: first, i }); if (this.ended) p.e = 1;
      if (this.host) { Object.assign(p, { n: this.n, s: this.seed, w: this.wins, M: this.match, K: this.kits }); if (this.base.outcome) { if (!this.peerDone) p.E = this.final; } else if (this.snap) { p.S = this.snap; this.snap = null; } }
      this.send(p);
    }
    sticker(i) { this.sent = [(this.sent ? this.sent[0] : 0) + 1, i]; this.flush(); } // its count and its number go with every message, so a lost one costs nothing
    // A message came. Returns 'round' when it opened one.
    hear(p) {
      this.quiet = 0; this.theirs = Math.max(this.theirs, p.m || 0); let opened; if (p.k) { this.foeKit = SIM.known(p.k); this.met = true; } if (Array.isArray(p.z) && p.z[0] > (this.seen || 0)) { this.seen = p.z[0]; this.onSticker?.(p.z[1]); } // what the other flies: the host opens a match once it knows
      if (p.g > this.g) { if (this.host) return; this.newMatch = p.M !== this.match; this.match = p.M; this.begin(p.g, p.n, p.s, p.w, (p.K || []).map(SIM.known)); opened = 'round'; }
      if (p.g !== this.g || !p.g) return opened;
      const you = 1 - this.me, I = this.ins[you]; if (p.e) this.peerDone = true;
      for (let j = 0; j < p.i.length / 3; j++) { const t = p.f + j; if (t === this.have[you] + 1) { I[t] = unPack(p.i, j * 3); this.have[you] = t; } }
      this.ack = Math.max(this.ack, p.a);
      // Both clocks should run level. Ahead of the other by more than the road explains: a touch slower.
      const lead = this.T - p.t; this.lead = this.heard ? this.lead + (lead - this.lead) * 0.3 : lead; this.heard = true; this.theirLead = p.l; const ahead = (this.lead - p.l) / 2; this.pace = ahead > 8 ? 0.5 : ahead > 3 ? 0.85 : ahead > 0.8 ? 0.95 : 1;
      if (p.S) this.checks.push(p.S);
      if (p.E && !this.base.outcome) { this.base = unpack(p.E.R, this.base); this.slide(this.now, this.base); this.cut = true; }
      return opened;
    }
    // Guest: the host's cut, as an event for this step.
    takeCut() { if (!this.cut) return null; this.cut = false; this.ended = true; const V = this.view([{ type: 'cut', winner: this.base.outcome.winner, why: this.base.outcome.why }]); return V; }
    get lag() { return Math.max(0, (this.lead + this.theirLead) / 2 * 1000 / 30); } // ms one way, as felt
  }

  // ---- The line to the server -----------------------------------------------------------------
  const here = typeof location !== 'undefined' && /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const address = () => here ? new URLSearchParams(location.search).get('server') || 'ws://127.0.0.1:8124' : LIVE;
  function version() { let h = RULES; for (const c of JSON.stringify([CONFIG, KITS])) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return RULES + '.' + h.toString(36); } // the tuning counts as rules
  function link(first, on) { // on(message) for every message, and {t:'closed'} at the end
    const ws = new WebSocket(address()); let done = false, ping = 0;
    const end = () => { if (done) return; done = true; clearInterval(ping); on({ t: 'closed' }); };
    ws.onopen = () => ws.send(JSON.stringify({ ...first, v: version() }));
    ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } if (!done && m.t) on(m); };
    ws.onclose = ws.onerror = end; ping = setInterval(() => { if (ws.readyState === 1) ws.send('{"a":"ping"}'); }, 240000); // the server hangs up on ten silent minutes
    return { send: d => { if (ws.readyState === 1) ws.send(JSON.stringify({ a: 'm', d })); }, tell(a) { if (ws.readyState === 1) ws.send(JSON.stringify({ a })); }, close() { done = true; clearInterval(ping); ws.close(); } };
  }
  return { Duel, link, get ready() { return !!address(); } };
})();
