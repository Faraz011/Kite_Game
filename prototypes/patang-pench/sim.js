// PROTOTYPE - NOT FOR PRODUCTION
// Question: Does spin-and-pull feel good on a phone, and is out-sliding a bot's string fun?
// Date: 2026-12-19
// The rules only: no drawing, sound, clock or input devices. One SIM.tick is 1/30 s and runs in
// the order of design/gdd/simulation-core.md: wind, lever, string, flight, rope, pench, match.
// Metres; x grows downwind (right), y is height above the rooftop line. Angles in degrees.
'use strict';
window.SIM = (() => {
  const T = new Proxy({}, { get: (_, k) => CONFIG[k].value });
  const DT = 1 / 30, N = 20, SEGS = N - 1;
  const SKY_W = 200, SKY_H = 120, FLOOR = 3, LINE_MIN = 18, LINE_MAX = 150, CAP = 100;
  const WIND_CAP = 15, HEIGHT_GAIN = 2, DRIFT_AMP = 0.2, DRIFT_PERIOD = 20, LULL = 0.6, FRONT = 20;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const smooth = f => { f = clamp(f, 0, 1); return f * f * (3 - 2 * f); };
  const RAD = Math.PI / 180;
  const wrap = a => ((a % 360) + 360) % 360;
  const diff = (a, b) => wrap(a - b + 180) - 180; // shortest signed turn from b to a
  const ticks = s => Math.round(s * 30);

  // One random stream per system, its state a plain number.
  function draw(st) {
    st.s = (st.s + 0x6D2B79F5) | 0;
    let t = Math.imul(st.s ^ (st.s >>> 15), st.s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const hash = (seed, i) => draw({ s: Math.imul(seed ^ (i * 374761393), 668265263) }) * 2 - 1;

  // ---- Wind -------------------------------------------------------------------------------
  function schedule(w, t) {
    while (w.next < t + 20) {
      const lull = draw(w.rng) < T.lull_chance;
      w.events.push({ start: w.next, lull, peak: 0.3 + 0.3 * draw(w.rng), hold: 3 + 2 * draw(w.rng) });
      w.next += T.gust_gap_min + (T.gust_gap_max - T.gust_gap_min) * draw(w.rng);
    }
    while (w.events.length && w.events[0].start < t - 25) w.events.shift();
  }
  function eventFactor(w, x, t) {
    for (const e of w.events) {
      const a = t - e.start - clamp(x, 0, SKY_W) / FRONT;
      if (a < 0) continue;
      if (e.lull) {
        if (a < 0.75 + e.hold) return 1 - LULL * smooth(a / 0.75);
        if (a < 1.75 + e.hold) return 1 - LULL * (1 - smooth(a - 0.75 - e.hold));
      } else {
        if (a < 2.5) return 1 + e.peak * smooth(a / 1.5);
        if (a < 4.5) return 1 + e.peak * (1 - smooth((a - 2.5) / 2));
      }
    }
    return 1;
  }
  function wind(R, x, y) {
    const t = R.tick * DT, u = t / DRIFT_PERIOD, i = Math.floor(u);
    const a = hash(R.wind.seed, i), b = hash(R.wind.seed, i + 1);
    const drift = 1 + DRIFT_AMP * (a + (b - a) * smooth(u - i));
    const h = 1 + (HEIGHT_GAIN - 1) * clamp(y / SKY_H, 0, 1);
    return Math.min(WIND_CAP, T.base_wind * drift * h * eventFactor(R.wind, x, t));
  }

  // Slow, smooth, seeded unrest in the air, -1 to 1: what rocks a loose kite.
  const unrest = (R, i, u) => { const n = Math.floor(u), a = hash(R.wind.seed + i * 977, n), b = hash(R.wind.seed + i * 977, n + 1); return a + (b - a) * smooth(u - n); };
  const ease = t => 1 - Math.exp(-DT / Math.max(0.01, t)); // the share of a gap closed in one tick, for a lag of t seconds

  // ---- A round ------------------------------------------------------------------------------
  function makeKite(id, ax) {
    const y = T.launch_line, pts = [];
    for (let i = 0; i < N; i++) pts.push({ x: ax, y: y * i / SEGS, px: ax, py: y * i / SEGS, vx: 0, vy: 0 });
    return {
      id, ax, x: ax, y, px: ax, py: y, vx: 0, vy: 0, hd: 90, phd: 90, w: 0, easy: 0, spin: id ? 1 : -1,
      burst: 0, thumkaCd: 0, flipCd: 0, thumkaWait: 0, zone: 'hold', pull: 0, lever: 35,
      line: T.launch_line, lineSpeed: 0, tension: 1, strain: 0, warned: false,
      health: 100, slide: 0, attached: true, free: 0, lost: false, loose: 0, stroke: 0, heat: 0, dir: 0, fresh: 0, reelT: 0, payT: 0, pts,
    };
  }
  function newRound(round, seed) {
    const base = Math.imul(seed, 7919) + round * 104729;
    const R = {
      round, tick: 0,
      wind: { seed: base | 0, rng: { s: (base ^ 0x51ab) | 0 }, next: 5, events: [] },
      kites: [makeKite(0, 70), makeKite(1, 70 + T.anchor_gap)],
      pench: { on: false, gap: 99, crossings: [], crossedLast: false, dealt: [0, 0], loser: -1, upar: false, time: 0 },
      bot: { rng: { s: (base ^ 0x3c6e) | 0 }, q: [], lever: 35, mode: 'seek', modeT: 0, err: 0, tx: 130, ty: 45, roamT: 0, tac: '', tacT: 0, limit: 85 },
      loot: { rng: { s: (base ^ 0x77d1) | 0 }, next: T.loot_first, kite: null, n: 0 },
      debris: [], outcome: null, events: [],
    };
    schedule(R.wind, 0);
    return R;
  }

  // ---- Step 3: lever ----------------------------------------------------------------------
  function leverStep(R, k, inp) {
    k.lever = inp.lever;
    k.zone = inp.lever < 25 ? 'dheel' : inp.lever <= 45 ? 'hold' : 'khench';
    k.pull = k.zone === 'khench' ? T.pull_floor + (1 - T.pull_floor) * (inp.lever - 45) / 55 : 0;
    k.thumkaCd = Math.max(0, k.thumkaCd - 1); k.flipCd = Math.max(0, k.flipCd - 1);
    k.thumkaWait = inp.thumka ? 5 : Math.max(0, k.thumkaWait - 1);
    k.thumkaNow = false;
    if (k.thumkaWait > 0 && k.thumkaCd === 0) {
      k.thumkaNow = true; k.thumkaWait = 0; k.thumkaCd = ticks(T.thumka_cooldown);
      R.events.push({ type: 'thumka', id: k.id });
    }
    if (inp.flip && k.flipCd === 0) {
      k.spin = -k.spin; k.flipCd = ticks(T.flip_cooldown); R.events.push({ type: 'flip', id: k.id });
    }
  }
  // ---- Step 4: line, tension, strain --------------------------------------------------------
  function stringStep(R, k) {
    const rate = k.zone === 'dheel' ? T.dheel_rate : k.zone === 'khench' ? -T.reel_max * k.pull : 0;
    const was = k.line;
    const out = Math.hypot(k.x - k.ax, k.y);
    // The kite draws line off the charkhi: it runs out only as fast as the kite takes it, plus a small belly.
    const belly = out + T.belly_min + T.belly_share * out;
    k.line = clamp(rate > 0 ? Math.min(was + rate * DT, Math.max(was, belly)) : was + rate * DT, LINE_MIN, LINE_MAX);
    k.lineSpeed = (k.line - was) / DT;
    // A kite coming back leaves thread loose: the flyer gathers it by hand. It does not saw, so it is not line speed.
    if (k.line > belly) k.line = Math.max(LINE_MIN, belly, k.line - T.gather_rate * DT);
    // A free charkhi holds nothing, so letting go loosens the line at once, however little slack there is.
    k.loose = clamp(k.loose + (k.zone === 'dheel' ? DT / T.loosen_time : -DT / 0.1), 0, 1);
    k.tension = Math.min(clamp(1 - (k.line - out) / T.slack_band, 0, 1), 1 - k.loose);
    let d = k.zone === 'khench' ? T.strain_rate * k.pull * k.tension * wind(R, k.x, k.y) / T.base_wind
      : k.zone === 'hold' ? -T.hold_recover : -T.dheel_recover;
    k.strain = clamp(k.strain + d * DT + (k.thumkaNow ? T.thumka_strain : 0), 0, CAP);
    const warn = k.strain >= 0.8 * CAP;
    if (warn && !k.warned) R.events.push({ type: 'warn', id: k.id });
    k.warned = warn;
    if (k.strain >= CAP) k.lost = 'strain';
    // A long steady stroke heats the string and bites deeper; every change of direction starts it cold.
    const dir = Math.abs(k.lineSpeed) < 0.5 ? 0 : Math.sign(k.lineSpeed);
    k.stroke = dir && dir === k.dir ? k.stroke + DT : 0; k.dir = dir;
    k.heat = dir ? clamp(k.stroke / T.stroke_time, 0, 1) : Math.max(0, k.heat - DT * 4);
    k.fresh = Math.max(0, k.fresh - DT);
    const n = 1 / 30;
    k.reelT = clamp(k.reelT + (k.lineSpeed < -0.1 ? DT : -DT * n), 0, 1);
    k.payT = clamp(k.payT + (k.lineSpeed > 0.1 ? DT : -DT * n), 0, 1);
    if (k.lineSpeed < -0.1) k.payT = Math.max(0, k.payT - DT * 2);
    if (k.lineSpeed > 0.1) k.reelT = Math.max(0, k.reelT - DT * 2);
  }
  // The lowest a kite flies: clear of the rooftops, and higher the further out it is, so the thread clears them too.
  const lowest = k => Math.min(Math.max(T.fly_floor, Math.abs(k.x - k.ax) * Math.tan(T.low_angle * RAD)), k.line * 0.8);
  // ---- Step 5: flight -----------------------------------------------------------------------
  function flightStep(R, k) {
    k.px = k.x; k.py = k.y; k.phd = k.hd;
    const w = wind(R, k.x, k.y);
    let tx, ty;
    if (k.attached) {
      if (k.thumkaNow) { k.burst = 9; k.vx += T.thumka_snap * Math.cos(k.hd * RAD); k.vy += T.thumka_snap * Math.sin(k.hd * RAD); }
      const bursting = k.burst > 0;
      const grip = k.pull > 0 ? Math.max(k.tension, T.pull_grip) : k.tension; // a pull bites even on a slack line
      if (bursting) k.burst--;
      // The nose has weight: it winds up into a spin, and swings on a little when a pull stops it.
      const turn = bursting ? 0 : k.spin * T.spin_rate * (1 - grip);
      k.w += (turn - k.w) * ease(Math.abs(turn) > Math.abs(k.w) || turn * k.w < 0 ? T.nose_start : T.nose_stop); k.hd += k.w * DT;
      const twirl = k.pull > 0 || bursting ? 0 : clamp(Math.abs(k.w) / T.spin_rate, 0, 1); // 1: turning freely
      const s = T.surge_speed * k.pull * grip + (bursting ? T.thumka_burst : 0);
      tx = s * Math.cos(k.hd * RAD) + T.drift_factor * w;
      ty = s * Math.sin(k.hd * RAD) + T.lift_factor * w * k.tension - T.sink_speed;
      tx += T.twirl_loop * twirl * Math.cos(k.hd * RAD); ty += T.twirl_loop * twirl * Math.sin(k.hd * RAD); // it follows its own nose round: a small, even loop
      if (k.pull === 0) { // not pulled: the wind carries the kite out along its line until the line is taut
        const d = Math.hypot(k.x - k.ax, k.y) || 1, c = T.wind_carry * Math.min(1.2, w / T.base_wind) * (1 - k.tension) * (k.line >= LINE_MAX ? 0 : 1);
        tx += c * (k.x - k.ax) / d; ty += c * k.y / d;
      }
      const rock = T.buffet * (0.35 + 0.65 * (1 - k.tension)) * (1 - 0.75 * twirl) * w / T.base_wind, u = R.tick * DT * 1.4; // rough air rocks a loose kite most, but a spinning one holds steady, like a top
      tx += rock * unrest(R, k.id * 2 + 1, u); ty += rock * 0.7 * unrest(R, k.id * 2 + 2, u + 0.5);
      const room = k.y - lowest(k); // air rising off the warm roofs: a dive flattens out, never lands
      if (room < T.floor_soft && ty < 0) ty *= clamp(room / T.floor_soft, 0, 1);
      if (room < 3) ty += (3 - room) * T.floor_push;
      if (room < T.floor_soft && k.vy < 0) k.vy *= 1 - 0.35 * clamp(1 - room / T.floor_soft, 0, 1);
      // The kite has weight too. It slips easily along its nose and badly sideways, so a pull builds speed,
      // letting go glides on, and a turn at speed is carved instead of stepped.
      const c = Math.cos(k.hd * RAD), n = Math.sin(k.hd * RAD), dx = tx - k.vx, dy = ty - k.vy;
      const even = twirl * twirl, glide = T.glide_time + (T.twirl_time - T.glide_time) * even, side = T.side_time + (T.twirl_time - T.side_time) * even; // spinning, it meets the air the same on every side
      const along = (dx * c + dy * n) * ease(k.pull > 0 || bursting ? T.surge_time : glide), across = (dy * c - dx * n) * ease(side);
      k.vx += along * c - across * n; k.vy += along * n + across * c;
    } else { // a cut kite swings down like a leaf: side to side, quick through the middle, hanging at each end
      k.free += DT; const p = k.free * T.leaf_rate + k.id;
      k.w += (T.leaf_swing * 2.2 * Math.cos(p) + 30 * k.spin - k.w) * 0.12; k.hd += k.w * DT;
      tx = T.free_drift * w + T.leaf_swing * 0.07 * Math.cos(p); ty = -T.free_sink * (1 - 1.6 * Math.cos(2 * p));
      k.vx += (tx - k.vx) * 0.12; k.vy += (ty - k.vy) * 0.12;
    }
    k.x += k.vx * DT; k.y += k.vy * DT;
    if (k.attached) {
      const dx = k.x - k.ax, d = Math.hypot(dx, k.y);
      k.easy = d < k.line - 0.4 ? k.easy + DT : k.easy;
      if (d > k.line) { // the line gives a little, then tugs back
        const ux = dx / d, uy = k.y / d, over = Math.min(d - k.line, T.stretch), out = Math.max(0, k.vx * ux + k.vy * uy);
        if (k.easy > 0.12 && out > 1.5) R.events.push({ type: 'tug', id: k.id, power: clamp(out / 7, 0.2, 1) });
        k.easy = 0; const at = k.line + over * (1 - T.stretch_back), v = out * 0.75 + over * T.stretch_tug;
        k.x = k.ax + ux * at; k.y = uy * at; k.vx -= v * ux; k.vy -= v * uy;
      }
      if (k.x < 0) { k.x = 0; k.vx = Math.max(0, k.vx); }
      if (k.x > SKY_W) { k.x = SKY_W; k.vx = Math.min(0, k.vx); }
      if (k.y > SKY_H) { k.y = SKY_H; k.vy = Math.min(0, k.vy); }
    }
    if (k.y < FLOOR) { k.y = FLOOR; k.vy = Math.max(0, k.vy); }
  }
  // ---- Step 6: rope ------------------------------------------------------------------------
  function ropeMove(R, pts, from, to) {
    for (let i = from; i <= to; i++) {
      const p = pts[i], vx = (p.x - p.px) * 0.98, vy = (p.y - p.py) * 0.98;
      p.px = p.x; p.py = p.y;
      p.x += vx + T.thread_wind * (wind(R, p.x, p.y) - vx / DT) * DT * DT; p.y += vy - T.thread_weight * DT * DT; // the wind leans on every metre of thread
    }
  }
  function ropePass(pts, seg, pinA, pinB) {
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1e-6;
      const fa = pinA && i === 0, fb = pinB && i === pts.length - 2;
      if (fa && fb) continue;
      const e = (d - seg) / d, wa = fa ? 0 : fb ? 1 : 0.5, wb = 1 - wa;
      a.x += dx * e * wa; a.y += dy * e * wa; b.x -= dx * e * wb; b.y -= dy * e * wb;
    }
  }
  // A live string, in four small steps a tick. Thread is light, so the air stops it almost at once: it floats and
  // streams, it never bounces. It holds hard when pulled long, and only gently when there is too much of it, so
  // loose line hangs in one smooth belly instead of crumpling.
  const FINE = 4, push = new Float64Array(N);
  function ropeStep(R, k) {
    const P = k.pts, e = P[SEGS], seg = k.line / SEGS, h = DT / FINE, keep = Math.exp(-h * T.thread_drag), ex = e.x, ey = e.y;
    for (let i = 0; i < N; i++) { P[i].px = P[i].x; P[i].py = P[i].y; push[i] = T.thread_wind * wind(R, P[i].x, P[i].y); }
    for (let s = 1; s <= FINE; s++) {
      e.x = ex + (k.x - ex) * s / FINE; e.y = ey + (k.y - ey) * s / FINE;
      for (let i = 1; i < SEGS; i++) { const p = P[i]; p.ox = p.x; p.oy = p.y; p.vx = (p.vx + push[i] * h) * keep; p.vy = (p.vy - T.thread_weight * h) * keep; p.x += p.vx * h; p.y += p.vy * h; }
      for (let n = 0; n < 8; n++) for (let j = 0; j < SEGS; j++) { // from the hand up, then from the kite down, so a tug runs both ways
        const i = n % 2 ? SEGS - 1 - j : j, a = P[i], b = P[i + 1], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1e-6, f = (d - seg) / d * (d < seg ? T.thread_give : 1);
        const wa = i === 0 ? 0 : i === SEGS - 1 ? 1 : 0.5, wb = 1 - wa; a.x += dx * f * wa; a.y += dy * f * wa; b.x -= dx * f * wb; b.y -= dy * f * wb;
      }
      for (let i = 1; i < SEGS; i++) { const p = P[i], a = P[i - 1], b = P[i + 1]; p.x += ((a.x + b.x) / 2 - p.x) * T.thread_stiff; p.y += ((a.y + b.y) / 2 - p.y) * T.thread_stiff; } // glass-coated: it bends, never folds
      for (let i = 1; i < SEGS; i++) { const p = P[i], low = k.y * i / SEGS * T.thread_lift; if (p.y < low) p.y += (low - p.y) * 0.12; p.vx = clamp((p.x - p.ox) / h, -60, 60); p.vy = clamp((p.y - p.oy) / h, -60, 60); } // wind under the thread holds its belly up
    }
  }
  // ---- Step 7: pench and cut -----------------------------------------------------------------
  function findCrossings(a, b) {
    const out = [];
    for (let i = 0; i < SEGS; i++) for (let j = 0; j < SEGS; j++) {
      const p = a.pts[i], p2 = a.pts[i + 1], q = b.pts[j], q2 = b.pts[j + 1];
      const rx = p2.x - p.x, ry = p2.y - p.y, sx = q2.x - q.x, sy = q2.y - q.y, den = rx * sy - ry * sx;
      if (Math.abs(den) < 1e-9) continue;
      const u = ((q.x - p.x) * sy - (q.y - p.y) * sx) / den, v = ((q.x - p.x) * ry - (q.y - p.y) * rx) / den;
      if (u < 0 || u > 1 || v < 0 || v > 1) continue;
      const x = p.x + rx * u, y = p.y + ry * u;
      if (y < FLOOR || out.some(c => Math.hypot(c.x - x, c.y - y) < 3)) continue;
      out.push({ x, y });
    }
    return out;
  }
  const slideOf = k => (Math.abs(k.lineSpeed) * (T.stroke_cold + (T.stroke_hot - T.stroke_cold) * k.heat) * (k.lineSpeed > 0 ? T.dheel_bite : 1)
    + T.slide_drag * Math.hypot(k.vx, k.vy) * k.tension) * (k.fresh > 0 ? T.loot_bite : 1);
  // Strings fray as a round goes on, so a long round always comes to a cut.
  const fray = R => 1 + clamp((R.tick * DT - T.fray_after) / 30, 0, 1) * (T.fray_max - 1);
  // ---- Step 8: loose kites (lootna). One sails across on the wind; the first string or kite to touch its tail takes it.
  function lootStep(R) {
    const O = R.loot, t = R.tick * DT;
    if (!O.kite) {
      if (t < O.next) return;
      O.kite = { n: O.n++, x: 30, y: 34 + 26 * draw(O.rng), px: 30, py: 40, t: 0, ph: draw(O.rng) * 6 };
      O.kite.px = O.kite.x; O.kite.py = O.kite.y; R.events.push({ type: 'loot' });
      return;
    }
    const L = O.kite; L.px = L.x; L.py = L.y; L.t += DT;
    L.x += (0.8 * wind(R, L.x, L.y) + Math.sin(L.t * 1.3 + L.ph)) * DT; L.y += (Math.sin(L.t * 1.7 + L.ph) * 3 - 0.5) * DT;
    const gone = () => { O.kite = null; O.next = t + T.loot_gap * (0.7 + 0.6 * draw(O.rng)); };
    for (const k of R.kites) {
      if (!k.attached) continue;
      let near = Math.hypot(k.x - L.x, k.y - L.y);
      for (let i = Math.round(0.36 * SEGS); i < N; i++) near = Math.min(near, Math.hypot(k.pts[i].x - L.x + 2, k.pts[i].y - L.y + 4));
      if (near > T.loot_reach) continue;
      k.fresh = T.loot_time; k.strain = Math.max(0, k.strain - 40);
      R.events.push({ type: 'caught', id: k.id, x: L.x, y: L.y, n: L.n }); gone(); return;
    }
    if (L.x > SKY_W - 5 || L.y < 12) gone();
  }
  function penchStep(R) {
    const P = R.pench, [a, b] = R.kites;
    a.slide = slideOf(a); b.slide = slideOf(b);
    P.crossedLast = P.crossings.length > 0;
    P.crossings = findCrossings(a, b); P.loser = -1; P.edge = 0; P.upar = false;
    if (!P.crossings.length) {
      P.gap += DT;
      if (P.on && P.gap > 0.5) {
        P.on = false;
        const worst = a.health < b.health ? 0 : 1;
        if (P.dealt[1 - worst] > 3) R.events.push({ type: 'escape', id: worst });
        P.dealt = [0, 0]; P.time = 0;
      }
      return;
    }
    if (!P.on) { P.on = true; P.time = 0; R.events.push({ type: 'pench' }); }
    P.gap = 0; P.time += DT;
    const edge = a.slide - b.slide;
    if (R.tick < ticks(T.launch_protect) || Math.abs(edge) < T.edge_min) return;
    const win = edge > 0 ? a : b, lose = edge > 0 ? b : a;
    P.loser = lose.id; P.edge = Math.abs(edge); P.upar = win.y - lose.y >= T.upar_height;
    const dmg = T.damage_rate * fray(R) * P.edge * DT * (P.upar ? T.upar_bonus : 1)
      * Math.min(P.crossings.length, T.crossings_max);
    lose.health = Math.max(0, lose.health - dmg); P.dealt[win.id] += dmg;
    if (lose.health <= 0) lose.lost = lose.lost || 'cut';
  }
  function strategy(k, upar) {
    const how = k.payT > k.reelT ? 'dheel' : k.reelT > 0.1 ? 'khench' : 'a firm hold';
    return how + (upar ? ' from above' : '');
  }
  function removeString(R, k, at) {
    k.attached = false; k.tension = 0; k.pull = 0; k.lineSpeed = 0; k.slide = 0;
    let cut = SEGS >> 1, best = Infinity; // the rope parts at the point nearest the crossing
    if (at) k.pts.forEach((p, i) => {
      const d = Math.hypot(p.x - at.x, p.y - at.y);
      if (i > 0 && i < SEGS && d < best) { best = d; cut = i; }
    });
    // All the pull stored in the line lets go at once: both ends whip back from the cut, curling as they go.
    const whip = (list, far) => list.map((p, i) => {
      const q = list[clamp(i + (far ? 1 : -1), 0, list.length - 1)], dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1, f = list.length > 1 ? i / (list.length - 1) : 0;
      const v = T.recoil * (far ? 1 - f : f), side = v * 0.5 * Math.sin(i * 0.75 + k.id);
      return { x: p.x, y: p.y, px: p.x - (dx / d * v - dy / d * side) * DT, py: p.y - (dy / d * v + dx / d * side) * DT };
    }), seg = k.line / SEGS;
    R.debris.push({ id: k.id, seg, pts: whip(k.pts.slice(0, cut + 1), false), pin: 'anchor' });
    R.debris.push({ id: k.id, seg, pts: whip(k.pts.slice(cut), true), pin: 'kite' });
  }
  function settle(R) {
    const lost = R.kites.filter(k => k.lost && k.attached);
    if (!lost.length) return;
    const P = R.pench, at = P.crossings[0] || null;
    if (lost.length === 2) R.outcome = { winner: -1, how: 'Both strings gone', why: 'draw' };
    else {
      const k = lost[0], w = R.kites[1 - k.id];
      R.outcome = k.lost === 'cut'
        ? { winner: w.id, how: 'Cut by ' + strategy(w, P.upar), why: 'cut' }
        : P.crossedLast ? { winner: w.id, how: 'Baited into an over-pull', why: 'bait' }
          : { winner: w.id, how: 'Pulled too hard: the string snapped', why: 'strain' };
    }
    const k0 = lost[0], p = at || k0.pts[SEGS >> 1];
    R.outcome.x = p.x; R.outcome.y = p.y;
    for (const k of lost) removeString(R, k, at);
    P.crossings = []; P.on = false; P.loser = -1;
    R.events.push({ type: 'cut', winner: R.outcome.winner, why: R.outcome.why });
  }

  // ---- Step 10: the rival. Sees only what a player sees, acts late, by the same lever ---------
  function botInput(R) {
    const B = R.bot, me = R.kites[1], foe = R.kites[0], t = R.tick * DT, P = R.pench;
    const sharp = Math.pow(T.bot_sharpen, R.round - 1), delay = Math.max(2, ticks(T.bot_delay * sharp));
    const habit = [T.bot_khench_1, T.bot_khench_2, T.bot_khench_3][clamp(R.round, 1, 3) - 1]; // each round's rival has its own way to fight
    const rnd = () => draw(B.rng), want = { lever: 35, thumka: false, flip: false };
    const rollLimit = () => { B.limit = P.crossings.length && rnd() < T.bot_overpull * sharp ? 130 : 62 + 26 * rnd(); };
    if (P.crossings.length) {                         // in a pench: saw
      if (!B.tac) { B.tac = rnd() < 0.25 ? 'hold' : rnd() < habit ? 'khench' : 'dheel'; B.tacT = t; rollLimit(); }
      if (t - B.tacT > T.bot_patience + delay * DT) {
        B.tacT = t;
        if (P.loser === 1 || B.tac === 'hold') B.tac = B.tac === 'khench' ? 'dheel' : 'khench';
      }
      if (B.tac === 'khench' && me.strain > B.limit) { B.tac = 'dheel'; B.tacT = t; rollLimit(); }
      if (B.tac === 'dheel' && me.line > 140) { B.tac = 'khench'; B.tacT = t; }
      want.lever = B.tac === 'khench' ? 100 : B.tac === 'dheel' ? 5 : 35;
    } else {                                           // fly to a target point
      if (P.gap > 0.5) B.tac = '';
      const hunting = t > T.bot_hunt_at * sharp, prize = R.loot.kite;
      if (prize && me.fresh <= 0 && Math.hypot(prize.x - me.x, prize.y - me.y) < T.bot_greed) { B.tx = prize.x + 4; B.ty = prize.y; }
      else if (hunting && foe.attached) {                    // past the player's string, so its own lies across it
        const q = foe.pts[Math.round(0.64 * SEGS)], qx = q.x - me.ax, qy = Math.max(q.y, 6), r = Math.hypot(qx, qy) || 1;
        B.tx = q.x + 14 * qx / r; B.ty = qy + 14 * qy / r;
      } else if (t > B.roamT) {
        B.roamT = t + 5; B.tx = me.ax + 12 + 35 * rnd(); B.ty = 28 + 30 * rnd();
      }
      const tx = clamp(B.tx, 12, 188), ty = clamp(B.ty, 12, 108);
      const dx = tx - me.x, dy = ty - me.y, d = Math.hypot(dx, dy);
      const need = Math.hypot(tx - me.ax, ty), aim = Math.atan2(dy, dx) / RAD + B.err;
      const turn = me.spin * T.spin_rate * (1 - me.tension);
      const off = diff(aim, me.hd + turn * (delay + 3) * DT + me.w * T.nose_stop); // it knows the nose swings on
      if (B.mode === 'go') {
        const ease = Math.min(B.limit, 62); // out of a fight it never risks the string
        want.lever = me.strain > ease ? 35 : clamp(55 + d * 3, 60, 100);
        const now = Math.abs(diff(aim, me.hd));
        if (d < 7 || now > 75 || me.strain > ease + 8 || t - B.modeT > 1.6 || me.line < need - 10) {
          B.mode = 'seek'; B.modeT = t; B.err = (rnd() * 2 - 1) * T.bot_aim_error * sharp; rollLimit();
        }
      } else if (d < 7 && Math.abs(me.line - need) < 12) want.lever = 35;
      else {
        want.lever = 5;
        const ahead = wrap(me.spin * diff(aim, me.hd)); // degrees still to turn this way round
        if (ahead > 230 && me.flipCd === 0 && me.tension < 0.3) want.flip = true;
        if (me.strain < T.bot_rest && ((Math.abs(off) < 22 && me.line > Math.min(need, 30) - 4) || me.line > need + 22)) { // rested enough to pull
          B.mode = 'go'; B.modeT = t; want.lever = 90; want.thumka = rnd() < 0.5 && me.strain < 40;
        }
      }
    }
    B.q.push(want);
    const cmd = B.q.length > delay ? B.q.shift() : { lever: 35, thumka: false, flip: false };
    while (B.q.length > delay) B.q.shift();
    B.lever += clamp(cmd.lever - B.lever, -22, 22);
    return { lever: Math.round(B.lever), thumka: cmd.thumka, flip: cmd.flip };
  }

  // ---- One tick ------------------------------------------------------------------------------
  function tick(R, playerInput) {
    R.tick++; R.events = [];
    schedule(R.wind, R.tick * DT);
    const rest = { lever: 35, thumka: false, flip: false };
    const inputs = R.outcome ? [rest, rest] : [playerInput, botInput(R)];
    for (const k of R.kites) if (k.attached) { leverStep(R, k, inputs[k.id]); stringStep(R, k); }
    for (const k of R.kites) flightStep(R, k);
    for (const k of R.kites) if (k.attached) ropeStep(R, k);
    if (!R.outcome) { penchStep(R); lootStep(R); settle(R); }
    for (const d of R.debris) {
      const n = d.pts.length - 1, k = R.kites[d.id];
      ropeMove(R, d.pts, 0, n);
      if (d.pin === 'anchor') { d.pts[0].x = k.ax; d.pts[0].y = 0; } else { d.pts[n].x = k.x; d.pts[n].y = k.y; }
      for (let i = 0; i < 6; i++) {
        ropePass(d.pts, d.seg, d.pin === 'anchor', d.pin === 'kite');
        for (let j = 1; j < n; j++) { const p = d.pts[j], a = d.pts[j - 1], b = d.pts[j + 1]; p.x += ((a.x + b.x) / 2 - p.x) * 0.05; p.y += ((a.y + b.y) / 2 - p.y) * 0.05; } // a cut end curls, it never folds
      }
      for (const p of d.pts) if (p.y < -2) p.y = -2;
    }
  }
  return { tick, newRound, wind, eventFactor, unrest, DT, SKY_W, SKY_H, LINE_MAX, CAP, N, clamp, RAD, diff, draw };
})();
