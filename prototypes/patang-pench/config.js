// PROTOTYPE - NOT FOR PRODUCTION
// Question: Does spin-and-pull feel good on a phone, and is out-sliding a bot's string fun?
// Date: 2026-12-19
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
// Defaults are the approved numbers in design/gdd/ unless the comment says otherwise.
window.CONFIG = {
  seed: 1, // every gameplay random call reads a stream seeded from this (or ?seed= in the address)
  // The hand (NOT in the docs: replaces the lever after "we should have to move hands for dheel and all")
  pull_gain: { value: 4.4, min: 2, max: 16, step: 0.5 },           // m of line for a pull the full height of the screen
  pull_rest: { value: 0.16, min: 0.04, max: 0.6, step: 0.02 },   // s a stroke rings on, so hand over hand runs together
  push_out: { value: 0.07, min: 0.02, max: 0.3, step: 0.01 },    // share of the screen height you push up before line runs
  flick_run: { value: 1.3, min: 0, max: 4, step: 0.1 },          // s the charkhi runs free after a flick up
  steer_reach: { value: 0.3, min: 0.1, max: 0.8, step: 0.02 },   // share of the screen height sideways for a full turn
  steer_back: { value: 0.7, min: 0, max: 3, step: 0.1 },         // s after letting go before the nose comes up again
  reach_time: { value: 0.5, min: 0.1, max: 1.5, step: 0.05 },    // s between strokes that keeps the string hot
  // Flight
  steer_range: { value: 125, min: 60, max: 175, step: 5 },       // degrees the nose leans at a full turn
  turn_snap: { value: 70, min: 10, max: 200, step: 5 },          // how hard the nose turns to the hand
  turn_damp: { value: 13, min: 2, max: 30, step: 1 },            // how soon it settles
  twirl_rate: { value: 220, min: 0, max: 600, step: 10 },        // degrees/s a kite twirls while its line runs
  twirl_in: { value: 0.45, min: 0.1, max: 2, step: 0.05 },       // s for the twirl to build
  twirl_out: { value: 0.15, min: 0.05, max: 1, step: 0.05 },     // s for a held string to stop it
  twirl_loop: { value: 3, min: 0, max: 12, step: 0.5 },          // m/s along the nose while it twirls, so it corkscrews away
  loose_time: { value: 0.22, min: 0.05, max: 1, step: 0.01 },    // s for a loose kite to take up the speed of the air
  slack_rock: { value: 26, min: 0, max: 90, step: 2 },           // degrees a loose kite rocks
  hold_glide: { value: 2.5, min: 0, max: 10, step: 0.5 },          // m/s a taut kite goes along its nose with no pull
  surge_speed: { value: 32, min: 6, max: 40, step: 0.5 },        // m/s at the fastest pull, taut; a slower pull goes slower by the same share
  pull_grip: { value: 0.85, min: 0, max: 1, step: 0.05 },        // NOT in the docs: how far a pull acts on a slack line; 0 = kite-flight.md as written (the kite cannot climb)
  // Weight (NOT in the docs: added after the 3D view, "improve the dynamics of kite, thread")
  surge_time: { value: 0.16, min: 0.05, max: 0.6, step: 0.01 },  // s for a pull to build speed
  glide_time: { value: 0.6,  min: 0.05, max: 1.5, step: 0.02 },  // s the kite glides on along its nose after a pull
  side_time: { value: 0.2, min: 0.05, max: 0.8, step: 0.01 },    // s for sideways speed to die: longer carves wider turns
  buffet: { value: 1.2, min: 0, max: 5, step: 0.1 },             // m/s of rocking in rough air, at base wind, fully loose
  thumka_snap: { value: 6, min: 0, max: 10, step: 0.5 },         // m/s added at once by a thumka
  stretch: { value: 1.6, min: 0, max: 4, step: 0.1 },            // m the line gives before it holds hard
  stretch_back: { value: 0.4, min: 0.1, max: 1, step: 0.05 },    // share of that stretch taken back each tick
  stretch_tug: { value: 2.2, min: 0, max: 8, step: 0.2 },        // m/s of tug back for each m of stretch
  thumka_burst: { value: 6, min: 0, max: 12, step: 0.5 },        // m/s along the nose for 0.3 s
  drift_factor: { value: 0.42, min: 0, max: 1.2, step: 0.02 },    // downwind m/s per m/s of wind
  lift_factor: { value: 0.8, min: 0, max: 1, step: 0.05 },       // lift per m/s of wind, taut
  sink_speed: { value: 2, min: 0.5, max: 5, step: 0.25 },        // m/s
  // Staying in the air (NOT in the docs: added after the first play, when kites and thread lay on the roofs)
  wind_carry: { value: 0.95, min: 0, max: 1.5, step: 0.05 },     // share of the wind's speed a loose kite is carried away at
  dheel_sink: { value: 5, min: 0, max: 10, step: 0.5 },        // m/s more a loose kite drops, on top of sink_speed
  feed_give: { value: 3.5, min: 0, max: 6, step: 0.5 },            // how much of the lift goes while line is fed on a taut string: even a little dheel sinks
  wind_side: { value: 0.3, min: 0, max: 1, step: 0.05 },        // share of the wind that blows across the sky; the rest blows away from you
  low_far: { value: 0.15, min: 0, max: 0.6, step: 0.01 },       // m of height kept for each m a kite is away
  rest_angle: { value: 64, min: 30, max: 89, step: 1 },          // degrees above the horizon where a held kite starts
  fly_floor: { value: 18, min: 3, max: 30, step: 1 },            // m, the lowest a kite flies near its own terrace
  low_angle: { value: 20, min: 0, max: 45, step: 1 },            // degrees above the horizon, the lowest a line lies further out
  floor_soft: { value: 8, min: 1, max: 20, step: 1 },            // m above that height where a dive starts to flatten out
  floor_push: { value: 2, min: 0, max: 3, step: 0.1 },         // m/s of lift for each m below it (plus 3 m)
  free_drift: { value: 0.9, min: 0, max: 1.5, step: 0.1 },       // share of the wind speed a cut kite sails off at
  free_sink: { value: 1.4, min: 0, max: 6, step: 0.2 },          // m/s a cut kite sinks
  leaf_rate: { value: 2.6, min: 0.5, max: 6, step: 0.1 },        // how fast a cut kite swings side to side (radians/s)
  leaf_swing: { value: 75, min: 0, max: 180, step: 5 },          // how far it swings
  recoil: { value: 26, min: 0, max: 50, step: 1 },               // m/s the two cut ends whip back at
  bot_vigour: { value: 0.7, min: 0.3, max: 1, step: 0.05 },      // how fast the rival pulls, as a share of the fastest
  bot_grow: { value: 0.08, min: 0, max: 0.3, step: 0.01 },       // added to that each round
  bot_attack: { value: 0.35, min: 0, max: 1, step: 0.05 },       // chance it goes for your string each time it makes up its mind, round 1
  bot_attack_grow: { value: 0.15, min: 0, max: 0.4, step: 0.05 }, // added each round
  bot_feint: { value: 0.2, min: 0, max: 0.6, step: 0.05 },       // chance it only pretends to
  bot_dodge: { value: 0.3, min: 0, max: 1, step: 0.05 },         // chance it slips away when you come for its string, or when it is losing, round 1
  bot_dodge_grow: { value: 0.25, min: 0, max: 0.4, step: 0.05 },  // added each round
  bot_dither: { value: 0.35, min: 0, max: 1, step: 0.05 },       // chance it only holds when strings cross, shared out over the rounds
  bot_rest: { value: 45, min: 10, max: 80, step: 5 },            // the rival starts a new pull only below this strain
  // Thumka (charkhi-lever-input.md)
  thumka_cooldown: { value: 1, min: 0.3, max: 3, step: 0.1 },    // s
  // String (string-and-strain.md)
  dheel_rate: { value: 12, min: 4, max: 16, step: 0.5 },          // m/s paid out
  pull_take: { value: 0.35, min: 0.1, max: 1, step: 0.05 },       // share of a pull that shortens the line; the rest is speed
  belly_run: { value: 6, min: 1, max: 8, step: 0.5 },            // how much more belly a freely running line may hang in
  reel_max: { value: 12, min: 3, max: 16, step: 0.5 },            // m/s, the fastest pull (the docs say 6, before strokes)
  slack_band: { value: 3, min: 0.5, max: 8, step: 0.25 },        // m of slack from taut to loose
  belly_min: { value: 1.5, min: 0.5, max: 6, step: 0.25 },       // NOT in the docs: m of loose line allowed, plus
  belly_share: { value: 0.03, min: 0, max: 0.2, step: 0.01 },    //   this share of the distance to the kite
  gather_rate: { value: 30, min: 0, max: 30, step: 1 },          // m/s of loose line gathered in by hand
  loosen_time: { value: 0.25, min: 0.1, max: 1, step: 0.05 },    // s from letting go to a fully loose line
  thread_wind: { value: 0.8, min: 0, max: 3, step: 0.1 },        // how hard the wind leans on loose thread
  thread_weight: { value: 5, min: 0, max: 12, step: 0.5 },       // m/s2 pulling loose thread down
  bow_most: { value: 0.1, min: 0, max: 0.3, step: 0.01 },        // how far loose line may hang, as a share of its length
  bow_least: { value: 0.015, min: 0, max: 0.1, step: 0.005 },    // how far even a tight line hangs
  bow_drag: { value: 0.12, min: 0, max: 0.5, step: 0.01 },       // m it trails for each m/s the kite darts sideways
  bow_snap: { value: 40, min: 5, max: 150, step: 5 },            // how fast the curve follows
  bow_damp: { value: 9, min: 1, max: 30, step: 1 },              // how soon it stops swinging
  launch_line: { value: 70, min: 10, max: 80, step: 5 },         // m of line at the start of a round (the docs say 20)
  strain_rate: { value: 38, min: 10, max: 60, step: 1 },         // strain/s at full pull, base wind
  calm_strain: { value: 70, min: 30, max: 100, step: 5 },        // NOT in the docs: the most strain outside a fight
  hold_recover: { value: 8, min: 0, max: 30, step: 1 },         // strain/s
  dheel_recover: { value: 30, min: 10, max: 60, step: 1 },       // strain/s
  thumka_strain: { value: 8, min: 0, max: 20, step: 1 },
  // Pench (pench-and-cut.md)
  damage_rate: { value: 3.5, min: 1, max: 8, step: 0.25 },         // health/s per m/s of slide edge
  slide_drag: { value: 0.35, min: 0, max: 1, step: 0.05 },        // slide per m/s of taut kite speed
  edge_min: { value: 0.5, min: 0, max: 2, step: 0.1 },           // m/s
  upar_bonus: { value: 1.25, min: 1, max: 1.5, step: 0.05 },
  upar_height: { value: 5, min: 0, max: 20, step: 1 },           // m
  crossings_max: { value: 1, min: 1, max: 3, step: 1 },          // 1 here: lapet (3) comes later
  // Added after the second play ("very dull"): NOT in the docs
  stroke_time: { value: 1.1, min: 0.2, max: 3, step: 0.1 },      // s of sliding one way before the string is hot
  stroke_cold: { value: 0.35, min: 0, max: 1, step: 0.05 },      // bite of a fresh stroke, as a share of its speed
  stroke_hot: { value: 1.4, min: 1, max: 2.5, step: 0.05 },      // bite of a hot one
  dheel_bite: { value: 0.95, min: 0.4, max: 1.2, step: 0.05 },   // running line is faster than pulled line, so it bites a little less
  loose_bite: { value: 0.4, min: 0.1, max: 1, step: 0.05 },      // what is left of that bite when the line runs with no pull on it at all
  fray_after: { value: 40, min: 0, max: 120, step: 5 },          // s into a round when both strings start to fray
  fray_max: { value: 2.5, min: 1, max: 5, step: 0.25 },          // damage x this, reached 30 s later
  // Loose kites (lootna)
  loot_first: { value: 5, min: 1, max: 60, step: 1 },            // s before the first one drifts in
  loot_gap: { value: 14, min: 4, max: 60, step: 1 },             // s until the next, give or take a third
  loot_reach: { value: 4.5, min: 1, max: 12, step: 0.5 },        // m from its tail to your kite or string
  loot_time: { value: 8, min: 1, max: 20, step: 1 },             // s of fresh manjha for whoever catches it
  loot_bite: { value: 1.35, min: 1, max: 2, step: 0.05 },        // how much better fresh manjha slides
  launch_protect: { value: 2, min: 0, max: 5, step: 0.5 },       // s
  // Wind (wind.md)
  base_wind: { value: 5, min: 3, max: 8, step: 0.25 },           // m/s at the rooftops
  gust_gap_min: { value: 8, min: 7.5, max: 12, step: 0.5 },      // s
  gust_gap_max: { value: 15, min: 12, max: 30, step: 0.5 },      // s
  lull_chance: { value: 0.2, min: 0, max: 0.5, step: 0.05 },
  // The rival (no design doc yet: guessed)
  bot_hunt_at: { value: 5, min: 0, max: 40, step: 1 },          // s before it hunts, round 1
  bot_delay: { value: 0.3, min: 0.1, max: 1, step: 0.05 },       // s of reaction, round 1
  bot_aim_error: { value: 16, min: 0, max: 60, step: 2 },        // degrees, round 1
  bot_overpull: { value: 0.14, min: 0, max: 0.5, step: 0.02 },   // chance a hard pull in a pench goes too far
  bot_sharpen: { value: 0.6, min: 0.4, max: 1, step: 0.05 },     // delay and error x this each round
  bot_patience: { value: 2, min: 0.2, max: 3, step: 0.1 },       // s it stays with a stroke before changing
  bot_greed: { value: 40, min: 0, max: 100, step: 5 },           // m from which it goes after a loose kite
  bot_khench_1: { value: 0.35, min: 0, max: 1, step: 0.05 },      // chance it fights by pulling: round 1 lets line run,
  bot_khench_2: { value: 0.9, min: 0, max: 1, step: 0.05 },     //   round 2 pulls,
  bot_khench_3: { value: 0.7, min: 0, max: 1, step: 0.05 },      //   round 3 mixes both
  // The kites and threads you choose (KITS below): what one point above or below 3 changes
  kit_speed: { value: 0.05, min: 0, max: 0.15, step: 0.01 },     // of the speed of a pull
  kit_turn: { value: 0.16, min: 0, max: 0.3, step: 0.01 },       // of how hard the nose turns
  kit_steady: { value: 0.05, min: 0, max: 0.2, step: 0.01 },      // of the strain of a pull and the rocking in rough air, the other way
  kit_pull: { value: 0.05, min: 0, max: 0.25, step: 0.01 },      // of the bite of string pulled in
  kit_run: { value: 0.045, min: 0, max: 0.2, step: 0.005 },        // of the bite of string let out
  kit_tough: { value: 0.06, min: 0, max: 0.25, step: 0.01 },     // of the sawing the string stands
  // The match (no design doc yet: guessed)
  wins_needed: { value: 2, min: 1, max: 5, step: 1 },
  anchor_gap: { value: 62, min: 15, max: 120, step: 5 },          // m between the two terraces
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },
  air_volume: { value: 1, min: 0, max: 2, step: 0.1 }, // the breeze and the paper flutter alone; 0 is still air
};
// What a player chooses before a match. Points run from 1 to 5, 3 is the middle, and every kite and every thread has 9,
// so each is good at something and pays for it. Pictures: assets/source/kits.py and KITS in mesh3d.py.
window.KITS = {
  kites: {
    chand: { name: 'Chand', say: 'The moon kite. No weak side, so it fits any plan.', speed: 3, turn: 3, steady: 3, size: 1, tail: 'fin', paper: ['#f7a400', '#3a2a86'] },
    addha: { name: 'Addha', say: 'Half size. Turns in a blink, but shakes in a hard pull.', speed: 3, turn: 5, steady: 1, size: 0.84, tail: 'fin', paper: ['#e8435a', '#ffd166'] },
    cheel: { name: 'Cheel', say: 'The eagle. Dives fastest of all and needs room to turn.', speed: 5, turn: 1, steady: 3, size: 1.06, tail: 'feathers', paper: ['#ff9a2e', '#5a2d82'] },
    tukkal: { name: 'Tukkal', say: 'Heavy and calm. Pull as long as you like, it holds.', speed: 2, turn: 2, steady: 5, size: 1.08, tail: 'ribbons', paper: ['#f26a1b', '#1f2f7a'] },
    aankh: { name: 'Aankh', say: 'The eye. Sits still and turns well, never in a hurry.', speed: 1, turn: 4, steady: 4, size: 1, tail: 'fin', paper: ['#ffd23c', '#d63a2f'] },
    pari: { name: 'Pari', say: 'The fairy. Light and quick, hard on your string.', speed: 4, turn: 4, steady: 1, size: 0.96, tail: 'ribbons', paper: ['#ff9cba', '#7b3fa0'] },
  },
  threads: {
    bareilly: { name: 'Bareilly', say: 'The classic. Cuts well whichever way it runs.', pull: 3, run: 3, tough: 3, color: '#ff6a1f' },
    surti: { name: 'Surti', say: 'For khench. Bites hard when you pull.', pull: 5, run: 2, tough: 2, color: '#ff5fa8' },
    chhe: { name: 'Chhe Taar', say: 'Six fine strands for dheel. Bites as it runs out.', pull: 2, run: 5, tough: 2, color: '#ffd21a' },
    nau: { name: 'Nau Taar', say: 'Nine thick strands. Slow to cut and slow to break.', pull: 2, run: 2, tough: 5, color: '#8a3ffc' },
  },
  winds: { light: { name: 'Light', blow: 0.8 }, fresh: { name: 'Fresh', blow: 1 }, strong: { name: 'Strong', blow: 1.2 } }, // x base_wind, alone against the rivals
  rivals: [['addha', 'chhe'], ['pari', 'bareilly'], ['tukkal', 'nau']], // what Chintu, Bunty and Ustad fly
};
