// PROTOTYPE - NOT FOR PRODUCTION
// Question: Does spin-and-pull feel good on a phone, and is out-sliding a bot's string fun?
// Date: 2026-12-19
// The rules only: no drawing, sound, clock or input devices. One SIM.tick is 1/30 s and runs in
// the order of design/gdd/simulation-core.md: wind, hand, string, flight, rope, pench, match.
// Metres; x is across the sky, to the right, y is height above the rooftop line, z is how far off the kite is, out over
// the city, the way the wind mostly blows. The fight is what a flyer sees: x and y. Angles in degrees.
'use strict';
window.SIM = (() => {
  const T = new Proxy({}, { get: (_, k) => CONFIG[k].value });
  const DT = 1 / 30, N = 20, SEGS = N - 1;
  const HOME = 110, SKY_W = 300, SKY_H = 170, FLOOR = 3, LINE_MIN = 18, LINE_MAX = 220, CAP = 100;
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
  const over = x => 2 * HOME + T.anchor_gap - x; // the same place seen from the other terrace
  function wind(R, x, y) {
    const t = R.tick * DT, u = t / DRIFT_PERIOD, i = Math.floor(u);
    const a = hash(R.wind.seed, i), b = hash(R.wind.seed, i + 1);
    const drift = 1 + DRIFT_AMP * (a + (b - a) * smooth(u - i));
    const h = 1 + (HEIGHT_GAIN - 1) * clamp(y / SKY_H, 0, 1);
    return Math.min(WIND_CAP, T.base_wind * R.breeze * drift * h * eventFactor(R.wind, x, t));
  }

  // Online (R.fair, net.js) each player has the wind at their own back, so neither side is better: kite 1 flies in the
  // mirror image of kite 0's air. Against the bot there is one wind, as outside.
  const way = (R, k) => R.fair && k.id ? -1 : 1;
  const air = (R, k, x, y) => wind(R, way(R, k) < 0 ? over(x) : x, y);

  // Slow, smooth, seeded unrest in the air, -1 to 1: what rocks a loose kite.
  const unrest = (R, i, u) => { const n = Math.floor(u), a = hash(R.wind.seed + i * 977, n), b = hash(R.wind.seed + i * 977, n + 1); return a + (b - a) * smooth(u - n); };
  const ease = t => 1 - Math.exp(-DT / Math.max(0.01, t)); // the share of a gap closed in one tick, for a lag of t seconds

  // ---- A round ------------------------------------------------------------------------------
  const PLAIN = ['chand', 'bareilly'];
  // What the chosen kite and thread change: 1 in the middle, a share more or less for each point. Kept on the kite, as numbers.
  function gear(kite, thread) {
    const K = KITS.kites[kite], M = KITS.threads[thread], f = (points, share) => 1 + (points - 3) * share;
    return { speed: f(K.speed, T.kit_speed), turn: f(K.turn, T.kit_turn), rough: f(6 - K.steady, T.kit_steady), pull: f(M.pull, T.kit_pull), run: f(M.run, T.kit_run), tough: f(M.tough, T.kit_tough) };
  }
  const known = kit => Array.isArray(kit) && Object.hasOwn(KITS.kites, kit[0]) && Object.hasOwn(KITS.threads, kit[1]) ? [kit[0], kit[1]] : PLAIN;
  function makeKite(id, ax, [kite, thread]) {
    const y = T.launch_line, pts = [];
    for (let i = 0; i < N; i++) pts.push({ x: ax, y: y * i / SEGS, px: ax, py: y * i / SEGS, vx: 0, vy: 0 });
    return {
      id, kite, thread, gear: gear(kite, thread), ax, x: ax, y, z: 0, px: ax, py: y, pz: 0, vx: 0, vy: 0, vz: 0, hd: 90, phd: 90, w: 0, easy: 0, steer: 0, bow: 0, bowV: 0, idle: 0,
      burst: 0, thumkaCd: 0, thumkaWait: 0, zone: 'hold', pull: 0, reel: 0,
      line: T.launch_line, lineSpeed: 0, tension: 1, strain: 0, warned: false,
      health: 100, slide: 0, attached: true, free: 0, lost: false, loose: 0, twirl: 0, spin: 0, stroke: 0, heat: 0, dir: 0, fresh: 0, reelT: 0, payT: 0, pts,
    };
  }
  // kits: what each side flies, [kite, thread]. breeze: how hard it blows today, as a share of base_wind.
  function newRound(round, seed, fair = false, kits = [], breeze = 1) {
    const base = Math.imul(seed, 7919) + round * 104729;
    const R = {
      round, fair, breeze, tick: 0,
      wind: { seed: base | 0, rng: { s: (base ^ 0x51ab) | 0 }, next: 5, events: [] },
      kites: [makeKite(0, HOME, known(kits[0])), makeKite(1, HOME + T.anchor_gap, known(kits[1]))],
      pench: { on: false, gap: 99, crossings: [], crossedLast: false, dealt: [0, 0], loser: -1, upar: false, time: 0 },
      bot: { rng: { s: (base ^ 0x3c6e) | 0 }, q: [], reel: 0, steer: 0, rest: false, run: false, err: 0, errT: 0, lean: 0, tx: 0, ty: 0, mode: 'patrol', until: 0, near: 99, seen: 0, lost: 0, ph: hash(base, 5) * 3, tac: '', tacT: 0, limit: 85 },
      loot: { rng: { s: (base ^ 0x77d1) | 0 }, next: T.loot_first, kite: null, n: 0 },
      debris: [], outcome: null, events: [],
    };
    for (const k of R.kites) { const a = T.rest_angle * RAD; k.y = k.py = k.line * Math.sin(a); k.z = k.pz = k.line * Math.cos(a); lay(k); lay(k); } // already up, where the wind holds it
    schedule(R.wind, 0);
    return R;
  }

  // ---- Step 3: the hand ----------------------------------------------------------------------
  // What a hand does to the string: reel, m/s (minus pulls it in, plus lets it out), steer, -1 to 1 (which way it
  // leans the string, and so which way the nose turns), and thumka, a jerk.
  function handStep(R, k, inp) {
    k.reel = clamp(inp.reel, -T.reel_max, T.dheel_rate); k.steer = clamp(inp.steer, -1, 1);
    k.zone = k.reel > 0.3 ? 'dheel' : k.reel < -0.3 ? 'khench' : 'hold';
    k.pull = k.zone === 'khench' ? -k.reel / T.reel_max : 0;
    k.thumkaCd = Math.max(0, k.thumkaCd - 1);
    k.thumkaWait = inp.thumka ? 5 : Math.max(0, k.thumkaWait - 1);
    k.thumkaNow = false;
    if (k.thumkaWait > 0 && k.thumkaCd === 0) {
      k.thumkaNow = true; k.thumkaWait = 0; k.thumkaCd = ticks(T.thumka_cooldown);
      R.events.push({ type: 'thumka', id: k.id });
    }
  }
  const reach = k => Math.hypot(k.x - k.ax, k.y, k.z); // from the hand to the kite
  // ---- Step 4: line, tension, strain --------------------------------------------------------
  function stringStep(R, k) {
    const rate = k.zone === 'hold' ? 0 : k.reel;
    const was = k.line;
    const out = reach(k);
    // The kite draws line off the charkhi: it runs out only as fast as the kite takes it, plus a small belly.
    const belly = out + (T.belly_min + T.belly_share * out) * (k.zone === 'dheel' ? Math.max(0.15, k.loose * T.belly_run) : 1);
    // Pulled, most of the stroke goes into speed: the kite runs up the sky and the line comes in by a share of it.
    k.line = clamp(rate > 0 ? Math.min(was + rate * DT, Math.max(was, belly)) : was + rate * T.pull_take * DT, LINE_MIN, LINE_MAX);
    k.lineSpeed = rate < 0 && k.line < was ? rate : (k.line - was) / DT; // what the hands feel, and what saws
    // A kite coming back leaves thread loose: the flyer gathers it by hand. It does not saw, so it is not line speed.
    if (k.line > belly) k.line = Math.max(LINE_MIN, belly, k.line - T.gather_rate * DT);
    // Line fed out gently keeps some pull on the kite, so it flies on where it points. A free charkhi holds nothing:
    // letting go loosens the line at once, however little slack there is.
    const free = k.zone === 'dheel' ? clamp((k.reel / T.dheel_rate - 0.35) / 0.45, 0, 1) : 0;
    k.loose = k.loose < free ? Math.min(free, k.loose + DT / T.loosen_time) : Math.max(free, k.loose - DT / 0.1);
    k.tension = Math.min(clamp(1 - (k.line - out) / T.slack_band, 0, 1), 1 - k.loose);
    let d = k.zone === 'khench' ? T.strain_rate * k.gear.rough * k.pull * k.tension * air(R, k, k.x, k.y) / T.base_wind
      : k.zone === 'hold' ? -T.hold_recover : -T.dheel_recover;
    const most = R.pench.on ? CAP : Math.max(T.calm_strain, k.strain - DT * 10); // only a string that is being sawn snaps: pulling alone never loses a round
    k.strain = clamp(k.strain + d * DT + (k.thumkaNow ? T.thumka_strain : 0), 0, most);
    const warn = k.strain >= 0.8 * CAP;
    if (warn && !k.warned) R.events.push({ type: 'warn', id: k.id });
    k.warned = warn;
    if (k.strain >= CAP) k.lost = 'strain';
    // Stroke after stroke the same way heats the string and it bites deeper. The moment a hand takes to reach up again
    // does not cool it; a longer rest does, and changing direction starts it cold.
    const dir = Math.abs(k.lineSpeed) < 0.5 ? 0 : Math.sign(k.lineSpeed);
    if (dir) { k.stroke = dir === k.dir ? k.stroke + DT : 0; k.dir = dir; k.idle = 0; } else if ((k.idle += DT) > T.reach_time) k.stroke = Math.max(0, k.stroke - DT * 3);
    k.heat = clamp(k.stroke / T.stroke_time, 0, 1);
    k.fresh = Math.max(0, k.fresh - DT);
    const n = 1 / 30;
    k.reelT = clamp(k.reelT + (k.lineSpeed < -0.1 ? DT : -DT * n), 0, 1);
    k.payT = clamp(k.payT + (k.lineSpeed > 0.1 ? DT : -DT * n), 0, 1);
    if (k.lineSpeed < -0.1) k.payT = Math.max(0, k.payT - DT * 2);
    if (k.lineSpeed > 0.1) k.reelT = Math.max(0, k.reelT - DT * 2);
  }
  // The lowest a kite flies: clear of the rooftops, and higher the further out it is, so the thread clears them too.
  const lowest = k => Math.min(Math.max(T.fly_floor, Math.abs(k.x - k.ax) * Math.tan(T.low_angle * RAD), k.z * T.low_far), k.line * 0.8);
  // ---- Step 5: flight -----------------------------------------------------------------------
  function flightStep(R, k) {
    k.px = k.x; k.py = k.y; k.pz = k.z; k.phd = k.hd;
    const w = air(R, k, k.x, k.y), lee = way(R, k);
    let tx, ty, tz = 0;
    if (k.attached) {
      if (k.thumkaNow) { k.burst = 9; k.vx += T.thumka_snap * Math.cos(k.hd * RAD); k.vy += T.thumka_snap * Math.sin(k.hd * RAD); }
      const bursting = k.burst > 0;
      const grip = k.pull > 0 ? Math.max(k.tension, T.pull_grip) : k.tension; // a pull bites even on a slack line
      if (bursting) k.burst--;
      // The nose turns to where the hand leans the string, with the weight of a real sail: quick, a touch past, then still.
      // A loose kite rocks about that direction, a taut one holds it.
      const rest = 1 - k.tension, want = 90 - k.steer * T.steer_range + T.slack_rock * k.gear.rough * rest * unrest(R, k.id * 2 + 5, R.tick * DT * 1.1);
      // Let the line run and the sheet goes flat, has no grip on the air, and twirls at one steady rate, the way it was
      // leaning. Take the string again and it stops by the shortest way, nose to the hand.
      const runs = k.zone === 'dheel' && k.loose > 0.6;
      if (runs) { if (Math.abs(k.steer) > 0.25) k.spin = Math.sign(k.steer); else if (!k.spin) k.spin = Math.abs(k.w) > 15 ? -Math.sign(k.w) : k.id ? -1 : 1; }
      else if (k.spin) { const turns = 360 * Math.round((k.hd + k.w * 0.12 - want) / 360); k.hd -= turns; k.phd -= turns; k.spin = 0; }
      k.twirl = clamp(k.twirl + (runs ? DT / T.twirl_in : -DT / T.twirl_out), 0, 1);
      if (runs) k.w += (-k.spin * T.twirl_rate * k.twirl - k.w) * ease(0.12);
      else k.w += ((want - k.hd) * T.turn_snap * k.gear.turn * (1 - 0.4 * rest) - k.w * T.turn_damp * Math.sqrt(k.gear.turn)) * DT;
      k.hd += k.w * DT;
      // How fast the hand pulls is how fast the kite goes, the way its nose points.
      const s = T.surge_speed * k.gear.speed * k.pull * grip + T.hold_glide * k.tension * (1 - k.pull) + T.twirl_loop * k.twirl + (bursting ? T.thumka_burst : 0);
      // It flies on the inside of a great ball, its line the radius: up is also back towards you, over your head.
      const C = Math.cos(k.hd * RAD), N1 = Math.sin(k.hd * RAD), q = clamp(-(C * (k.x - k.ax) + N1 * k.y) / Math.max(k.z, 1), -3, 3) * k.tension, f = s / Math.hypot(1, q), push = T.drift_factor * w * (1 - 0.75 * k.pull);
      tx = f * C + lee * T.wind_side * push; tz = f * q + push; // a hard pull cuts through the wind
      // The lift is the string's doing: it holds the sheet up against the wind. Held, the wind carries the kite slowly up
      // to its resting place, high and a little downwind. Fed line, it lies back and gives way. Let go, it has no lift
      // at all: it drops, and the wind takes it away.
      const feed = clamp(k.reel / T.dheel_rate, 0, 1) * k.tension;
      ty = f * N1 + T.lift_factor * w * (k.tension - feed * T.feed_give) - T.sink_speed;
      if (k.pull === 0) { const free = 1 - k.tension, c = T.wind_carry * w * Math.max(free, feed); tx += lee * T.wind_side * c; tz += c; ty -= T.dheel_sink * free; }
      const rock = T.buffet * k.gear.rough * (0.35 + 0.65 * rest) * w / T.base_wind, u = R.tick * DT * 1.4; // rough air rocks a loose kite most
      tx += rock * unrest(R, k.id * 2 + 1, u); ty += rock * 0.7 * unrest(R, k.id * 2 + 2, u + 0.5);
      const room = k.y - lowest(k); // air rising off the warm roofs: a dive flattens out, never lands
      if (room < T.floor_soft && ty < 0) ty *= clamp(room / T.floor_soft, 0, 1);
      if (room < 3) ty += (3 - room) * T.floor_push;
      if (room < T.floor_soft && k.vy < 0) k.vy *= 1 - 0.35 * clamp(1 - room / T.floor_soft, 0, 1);
      // The kite has weight too. It slips easily along its nose and badly sideways, so a pull builds speed,
      // letting go glides on, and a turn at speed is carved instead of stepped.
      const c = Math.cos(k.hd * RAD), n = Math.sin(k.hd * RAD), dx = tx - k.vx, dy = ty - k.vy;
      // A fast pull also bites sooner than a slow one. A loose sheet slips the same every way, so its twirl stays round.
      const mix = (a, b) => a + (b - a) * k.twirl, bite = T.surge_time * (1.5 - 0.9 * k.pull);
      const along = (dx * c + dy * n) * mix(ease(k.pull > 0 || bursting || dx * c + dy * n > 0 ? bite : T.glide_time), ease(T.loose_time)), across = (dy * c - dx * n) * mix(ease(T.side_time), ease(T.loose_time));
      k.vx += along * c - across * n; k.vy += along * n + across * c; k.vz += (tz - k.vz) * mix(ease(k.pull > 0 ? bite : T.side_time), ease(T.loose_time));
    } else { // a cut kite swings down like a leaf: side to side, quick through the middle, hanging at each end
      k.free += DT; const p = k.free * T.leaf_rate + k.id;
      k.w += (T.leaf_swing * 2.2 * Math.cos(p) + (k.id ? 30 : -30) - k.w) * 0.12; k.hd += k.w * DT;
      tx = lee * T.free_drift * w + T.leaf_swing * 0.07 * Math.cos(p); ty = -T.free_sink * (1 - 1.6 * Math.cos(2 * p));
      k.vx += (tx - k.vx) * 0.12; k.vy += (ty - k.vy) * 0.12; k.vz += (w - k.vz) * 0.12;
    }
    k.x += k.vx * DT; k.y += k.vy * DT; k.z = Math.max(0, k.z + k.vz * DT); if (!k.z && k.vz < 0) k.vz = 0;
    if (k.attached) {
      const dx = k.x - k.ax, d = reach(k);
      k.easy = d < k.line - 0.4 ? k.easy + DT : k.easy;
      if (d > k.line) { // the line gives a little, then tugs back
        const ux = dx / d, uy = k.y / d, uz = k.z / d, over = Math.min(d - k.line, T.stretch), out = Math.max(0, k.vx * ux + k.vy * uy + k.vz * uz);
        if (k.easy > 0.12 && out > 1.5) R.events.push({ type: 'tug', id: k.id, power: clamp(out / 7, 0.2, 1) });
        k.easy = 0; const at = k.line + over * (1 - T.stretch_back), v = out * 0.75 + over * T.stretch_tug;
        k.x = k.ax + ux * at; k.y = uy * at; k.z = uz * at; k.vx -= v * ux; k.vy -= v * uy; k.vz -= v * uz;
      }
      if (k.x < 0) { k.x = 0; k.vx = Math.max(0, k.vx); }
      if (k.x > SKY_W) { k.x = SKY_W; k.vx = Math.min(0, k.vx); }
      if (k.y > SKY_H) { k.y = SKY_H; k.vy = Math.min(0, k.vy); }
    }
    if (k.y < FLOOR) { k.y = FLOOR; k.vy = Math.max(0, k.vy); }
  }
  // ---- Step 6: rope ------------------------------------------------------------------------
  function ropeMove(R, pts, from, to, lee = 1) {
    for (let i = from; i <= to; i++) {
      const p = pts[i], vx = (p.x - p.px) * 0.98, vy = (p.y - p.py) * 0.98;
      p.px = p.x; p.py = p.y;
      p.x += vx + T.thread_wind * (lee * wind(R, p.x, p.y) - vx / DT) * DT * DT; p.y += vy - T.thread_weight * DT * DT; // the wind leans on every metre of thread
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
  // A flying string is nearly straight. What is loose in it hangs in one long curve, down and downwind, and a kite that
  // darts sideways drags the curve behind it. So one number, the bow, carries the whole shape: it swings with weight
  // and can never kink or wriggle.
  function ropeStep(R, k) {
    const dx = k.x - k.ax, d = Math.hypot(dx, k.y) || 1, ux = dx / d, uy = k.y / d, lee = way(R, k); // the normal (uy, -ux) points down and downwind
    const belly = Math.min(Math.sqrt(0.375 * d * Math.max(0, k.line - reach(k))), T.bow_most * d) + T.bow_least * d;
    const want = lee * belly * clamp(ux * lee + uy * 0.8 * air(R, k, (k.x + k.ax) / 2, k.y / 2) / T.base_wind, -1, 1) - (k.vx * uy - k.vy * ux) * T.bow_drag;
    k.bowV += ((want - k.bow) * T.bow_snap - k.bowV * T.bow_damp) * DT; k.bow += k.bowV * DT;
    const low = ux * lee > 0.05 ? 0.2 * k.y / (ux * lee) : 1e9; k.bow = lee * clamp(k.bow * lee, -0.2 * d, Math.min(0.2 * d, low)); // never down among the roofs
    lay(k);
  }
  function lay(k) { // puts the string where the bow says
    const P = k.pts, dx = k.x - k.ax, d = Math.hypot(dx, k.y) || 1, ux = dx / d, uy = k.y / d;
    for (let i = 0; i < N; i++) {
      const p = P[i], u = i / SEGS, b = k.bow * 4 * u * (1 - u) * (0.8 + 0.4 * u); // a little fuller towards the kite, where the wind is stronger
      p.px = p.x; p.py = p.y; p.x = k.ax + dx * u + uy * b; p.y = k.y * u - ux * b;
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
  const slideOf = k => (Math.abs(k.lineSpeed) * (T.stroke_cold + (T.stroke_hot - T.stroke_cold) * k.heat) * (k.lineSpeed > 0 ? k.gear.run * T.dheel_bite * (T.loose_bite + (1 - T.loose_bite) * k.tension) : k.gear.pull)
    + T.slide_drag * Math.hypot(k.vx, k.vy) * k.tension) * (k.fresh > 0 ? T.loot_bite : 1);
  // Strings fray as a round goes on, so a long round always comes to a cut.
  const fray = R => 1 + clamp((R.tick * DT - T.fray_after) / 30, 0, 1) * (T.fray_max - 1);
  // ---- Step 8: loose kites (lootna). One sails across on the wind; the first string or kite to touch its tail takes it.
  function lootStep(R) {
    const O = R.loot, t = R.tick * DT;
    if (!O.kite) {
      if (t < O.next) return;
      O.kite = { n: O.n++, x: HOME - 45, y: 42 + 40 * draw(O.rng), px: 0, py: 0, t: 0, ph: draw(O.rng) * 6, dir: 1 };
      if (R.fair && draw(O.rng) < 0.5) { O.kite.dir = -1; O.kite.x = over(O.kite.x); }
      O.kite.px = O.kite.x; O.kite.py = O.kite.y; R.events.push({ type: 'loot' });
      return;
    }
    const L = O.kite; L.px = L.x; L.py = L.y; L.t += DT;
    L.x += L.dir * (0.8 * wind(R, L.x, L.y) + Math.sin(L.t * 1.3 + L.ph)) * DT; L.y += (Math.sin(L.t * 1.7 + L.ph) * 3 - 0.5) * DT;
    const gone = () => { O.kite = null; O.next = t + T.loot_gap * (0.7 + 0.6 * draw(O.rng)); };
    for (const k of R.kites) {
      if (!k.attached) continue;
      let near = Math.hypot(k.x - L.x, k.y - L.y);
      for (let i = Math.round(0.36 * SEGS); i < N; i++) near = Math.min(near, Math.hypot(k.pts[i].x - L.x + 2 * L.dir, k.pts[i].y - L.y + 4));
      if (near > T.loot_reach) continue;
      k.fresh = T.loot_time; k.strain = Math.max(0, k.strain - 40);
      R.events.push({ type: 'caught', id: k.id, x: L.x, y: L.y, n: L.n }); gone(); return;
    }
    if ((L.dir < 0 ? over(L.x) : L.x) > HOME + T.anchor_gap + 55 || L.y < 12) gone();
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
      * Math.min(P.crossings.length, T.crossings_max) / lose.gear.tough;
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
    }), seg = 1.02 * k.pts.reduce((sum, p, i) => i ? sum + Math.hypot(p.x - k.pts[i - 1].x, p.y - k.pts[i - 1].y) : 0, 0) / SEGS; // its length as you see it, or it would lie in folds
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

  // ---- Step 10: the rival. Sees only what a player sees, acts late, with the same hands ---------
  function botInput(R) {
    const B = R.bot, me = R.kites[1], foe = R.kites[0], t = R.tick * DT, P = R.pench, n = clamp(R.round, 1, 3) - 1;
    const sharp = Math.pow(T.bot_sharpen, n), delay = Math.max(2, ticks(T.bot_delay * sharp));
    const habit = [T.bot_khench_1, T.bot_khench_2, T.bot_khench_3][n]; // each round's rival has its own way to fight
    const dodge = T.bot_dodge + T.bot_dodge_grow * n, attack = T.bot_attack + T.bot_attack_grow * n;
    const rnd = () => draw(B.rng), want = { reel: 0, steer: 0, thumka: false };
    const pullAt = share => -T.reel_max * Math.min(1, share) * (0.75 + 0.08 * n + (0.25 - 0.08 * n) * Math.sin(t * 11)), hard = T.bot_vigour + T.bot_grow * n; // hand over hand, as you do
    const rollLimit = () => { B.limit = P.crossings.length && rnd() < T.bot_overpull * sharp ? 130 : 66 + 22 * rnd(); };
    const steerTo = (x, y) => { let a = Math.atan2(y - me.y, x - me.x) / RAD + B.err; if (a < -90) a += 360; return clamp((90 - a) / T.steer_range, -1, 1); };
    const go = (mode, time) => { B.mode = mode; B.until = t + time; };
    if (t > B.errT) { B.errT = t + 1.2; B.err = (rnd() * 2 - 1) * T.bot_aim_error * sharp; B.lean = (rnd() * 2 - 1) * (0.5 - 0.2 * n); }
    const losing = P.loser === 1 ? (B.lost += DT) : (B.lost = Math.max(0, B.lost - DT)), patience = T.bot_patience * sharp * sharp;
    if (P.crossings.length && B.mode !== 'flee') {     // in a pench: saw, watch who is winning, and change stroke
      if (!B.tac) { B.tac = rnd() < T.bot_dither * sharp * sharp ? 'hold' : rnd() < habit ? 'khench' : 'dheel'; B.tacT = t; B.lost = 0; rollLimit(); }
      if (losing > patience || (B.tac === 'hold' && t - B.tacT > patience)) { // out-sawn: another stroke, or away while the string still holds
        B.tacT = t; B.lost = 0;
        if (me.health < foe.health - 15 && rnd() < dodge) go('flee', 1.6); else B.tac = B.tac === 'khench' ? 'dheel' : 'khench';
      }
      if (B.tac === 'khench' && me.strain > B.limit) { B.tac = 'dheel'; B.tacT = t; rollLimit(); }
      if (B.tac === 'dheel' && (me.line > LINE_MAX - 15 || (t - B.tacT > 0.8 && me.strain < 12 + 14 * n && habit > 0.5))) { B.tac = 'khench'; B.tacT = t; rollLimit(); }
      want.reel = B.tac === 'khench' ? pullAt(hard) : B.tac === 'dheel' ? T.dheel_rate * (0.95 - 0.2 * n) : 0; // a better flyer keeps some pull on the line he lets out
      want.steer = B.tac === 'khench' ? B.lean : 0;
    } else {                                           // in the open: patrol, feint, strike, dodge
      if (P.gap > 0.5) B.tac = '';
      const prize = R.loot.kite, L = Math.hypot(me.x - me.ax, me.y) || 1, F = Math.hypot(foe.x - foe.ax, foe.y) || 1;
      const near = ((me.x - me.ax) * foe.y - me.y * (foe.x - me.ax)) / L;   // how far your kite still is from its string
      const reach = (foe.y * (me.x - foe.ax) - (foe.x - foe.ax) * me.y) / F; // how far its kite still is from yours
      const ready = me.strain < 45 && me.health > 30;
      if (near < 16 && near > -4 && near < B.near - 0.05 && B.mode !== 'flee' && B.mode !== 'strike' && t > B.seen) { // you are coming for its string: it slips away, or turns to meet you
        B.seen = t + 1.1; if (rnd() < dodge) go('flee', 1.3 + rnd()); else if (ready) go('strike', 4);
      }
      B.near = near;
      if (t > B.until) {
        const hunting = t > T.bot_hunt_at * sharp, r = rnd();
        if (prize && me.fresh <= 0 && Math.hypot(prize.x - me.x, prize.y - me.y) < T.bot_greed) go('prize', 2);
        else if (hunting && ready && foe.attached && r < attack + (foe.strain > 45 ? 0.15 * (n + 1) : 0)) go('strike', 5 + 2 * rnd());
        else if (hunting && r < attack + T.bot_feint) go('feint', 1.4 + rnd());
        else go('patrol', 1.6 + 1.6 * rnd());
      }
      if (B.mode === 'prize' && !prize) B.until = 0;
      if (B.mode === 'feint' && reach < 9) go('flee', 1);  // close enough to worry you, then away again
      let power = 0.55;
      if (B.mode === 'strike' || B.mode === 'feint') {     // past your string, so its own lies across it, and from above when it can
        const q = foe.pts[Math.round((0.5 + 0.2 * Math.sin(B.until * 7)) * SEGS)], qx = q.x - me.ax, qy = Math.max(q.y, 8), r = Math.hypot(qx, qy) || 1;
        B.tx = q.x + 16 * qx / r; B.ty = qy + 16 * qy / r; power = hard;
      } else if (B.mode === 'flee') { B.tx = me.ax + 34; B.ty = clamp(me.y + (me.y > foe.y ? 18 : -14), 26, SKY_H - 25); power = 0.95; }
      else if (B.mode === 'prize' && prize) { B.tx = prize.x + 4; B.ty = prize.y; power = 0.8; }
      else { const u = t * 0.55 + B.ph; B.tx = me.ax + 4 + 30 * Math.sin(u); B.ty = 62 + 15 * Math.sin(2 * u + 0.6); } // a lazy figure of eight
      const tx = clamp(B.tx, 12, SKY_W - 12), ty = clamp(B.ty, 12, SKY_H - 12), d = Math.hypot(tx - me.x, ty - me.y), need = Math.hypot(tx - me.ax, ty);
      want.steer = d < 5 ? 0 : steerTo(tx, ty);
      if (me.strain > 62) B.rest = true; else if (me.strain < T.bot_rest) B.rest = false; // out of a fight it never risks the string
      // It lets out enough line to spare while the kite flies on, then pulls across to where it wants to be.
      if (me.line < need + 2) B.run = true; else if (me.line > need + 9 || me.line > LINE_MAX - 15) B.run = false;
      if (B.run && d > 5) want.reel = T.dheel_rate * (need - me.line > 22 && ty > me.y + 8 ? 1 : 0.45);
      else if (d > 5 && !B.rest && Math.abs(diff(90 - want.steer * T.steer_range, me.hd)) < 45) { want.reel = pullAt(power); want.thumka = B.mode === 'strike' && d > 18 && rnd() < 0.03; }
    }
    B.q.push(want);
    const cmd = B.q.length > delay ? B.q.shift() : { reel: 0, steer: 0, thumka: false };
    while (B.q.length > delay) B.q.shift();
    B.reel += clamp(cmd.reel - B.reel, -3, 3); B.steer += clamp(cmd.steer - B.steer, -0.14, 0.14);
    return { reel: B.reel, steer: B.steer, thumka: cmd.thumka };
  }

  // ---- One tick ------------------------------------------------------------------------------
  // Without a second hand the bot flies kite 1. A guess (R.guess, net.js) never decides a cut.
  function tick(R, playerInput, rivalInput) {
    R.tick++; R.events = [];
    schedule(R.wind, R.tick * DT);
    const rest = { reel: 0, steer: 0, thumka: false };
    const inputs = R.outcome ? [rest, rest] : [playerInput, rivalInput || botInput(R)];
    for (const k of R.kites) if (k.attached) { handStep(R, k, inputs[k.id]); stringStep(R, k); }
    for (const k of R.kites) flightStep(R, k);
    for (const k of R.kites) if (k.attached) ropeStep(R, k);
    if (!R.outcome) { penchStep(R); lootStep(R); if (!R.guess) settle(R); }
    for (const d of R.debris) {
      const n = d.pts.length - 1, k = R.kites[d.id];
      ropeMove(R, d.pts, 0, n, way(R, k));
      if (d.pin === 'anchor') { d.pts[0].x = k.ax; d.pts[0].y = 0; } else { d.pts[n].x = k.x; d.pts[n].y = k.y; }
      for (let i = 0; i < 6; i++) {
        ropePass(d.pts, d.seg, d.pin === 'anchor', d.pin === 'kite');
        for (let j = 1; j < n; j++) { const p = d.pts[j], a = d.pts[j - 1], b = d.pts[j + 1]; p.x += ((a.x + b.x) / 2 - p.x) * 0.05; p.y += ((a.y + b.y) / 2 - p.y) * 0.05; } // a cut end curls, it never folds
      }
      for (const p of d.pts) if (p.y < -2) p.y = -2;
    }
  }
  return { tick, newRound, known, lay, over, wind, eventFactor, unrest, DT, HOME, SKY_W, SKY_H, LINE_MAX, CAP, N, clamp, RAD, diff, draw };
})();
