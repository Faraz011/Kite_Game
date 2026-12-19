# Game Concept: Patang Pench

*Created: 2026-12-18*
*Status: Draft*

---

## Elevator Pitch

> It's a browser kite-fighting game where you fly a real-feeling fighter kite
> with one charkhi lever over Sankranti rooftops, cross strings with rivals and
> saw through them with khench, dheel and ragad, until yours is the last kite
> in the sky.

---

## Core Identity

| Aspect | Detail |
| ---- | ---- |
| **Genre** | Competitive arcade action; physics-based duel / last-one-standing |
| **Platform** | Web browser, phones and laptops, nothing to install |
| **Target Audience** | Indian families and friends who fly kites at Sankranti (see Target Player Profile) |
| **Player Count** | 1 vs 3–5 bots; 1v1 online duel; 2–6 online party |
| **Session Length** | 5–15 minutes (a round is 2–5 minutes; a pench about 30 seconds) |
| **Monetization** | None |
| **Estimated Scope** | Small (hackathon build by Sun 20 Dec 2026, team of 3, then a few weeks of polish) |
| **Comparable Titles** | Pipa Combate Kite Simulator 3D, Kite Fighting (Rafael Mayworn) and Kite Basant Fighting 3D on the App Store: online kite cutting with touch-gesture khech and dheel. Sales and player numbers not researched. |

---

## Core Fantasy

You are the ustaad of your terrace on Sankranti: you feel the wind through the
string, you know exactly when to pull and when to let it run, and when strings
cross the whole street hears you win: "Bo-kaata!". The game gives the thrill
of a real pench to cousins in different cities, without glass-coated manjha
that injures people and birds.

---

## Unique Hook

It's like the mobile kite-cutting games, **and also** the string *is* the
controller: one spring-loaded charkhi lever pulls, holds and lets out line,
the kite only turns when its line goes slack (as real fighter kites do), and a
cut is decided by how fast your string slides across theirs, so pulling,
releasing, sawing and wrapping are all real attacks with counters.

---

## Player Experience Analysis (MDA Framework)

### Target Aesthetics (What the player FEELS)

| Aesthetic | Priority | How We Deliver It |
| ---- | ---- | ---- |
| **Challenge** | 1 | Lever mastery, six pench strategies with counters, strain risk, bots at three difficulties |
| **Fellowship** | 2 | Private rooms by code for 1v1 and 2–6 players; preset shouts; Sankranti framing |
| **Sensation** | 3 | String tightening and sagging, sparks at the crossing, slow-motion cut, screen shake, wind and crowd audio |
| **Fantasy** | 4 | Terrace on Sankranti: rooftops, crowds, Hindi/Gujarati shouts, kite and manjha names |
| **Expression** | 5 | Manjha loadout choice and play style (khench brawler vs dheel patient flyer) |
| **Discovery** | 6 | Finding techniques such as lapet loops and ragad rhythm |
| **Narrative** | N/A | No story |
| **Submission** | N/A | Not a relaxing flyer (anti-pillar) |

### Key Dynamics (Emergent player behaviors)

- Players read the opponent's string (taut and red = khench, sagging = dheel) and pick the counter.
- Players fight for height before engaging, to win the crossing point (Upar-se).
- Players bait an over-pull: dheel away from a khench player until their strain is near max, then counter.
- Players use thumka to aim precisely and Chhutkara to escape a losing pench, instead of trading blindly.
- Rivals develop styles and call each other out in private rooms ("dheel ka ustaad").

### Core Mechanics (Systems we build)

1. **Kite flight with the charkhi lever:** spring-loaded lever with dheel (0–25%, line pays out, nose auto-spins), hold (25–45%, line locked), khench (45–100%, reels in, surges forward, builds strain); thumka (jerk: stops spin, short burst) and kanni flip (reverses spin direction).
2. **String simulation and strain:** each string a ~12-point rope with sag from gravity and wind; strain rises with pull × wind and snaps your own string at 100%.
3. **Pench and cut:** crossings found by segment intersection on the server; at each crossing the faster-sliding string damages the slower one; Khench, Dheel, Ragad, Lapet, Chhutkara and Upar-se strategies; manjha loadouts (Bareilly, Mota, Chikna).
4. **Wind:** layered (stronger higher), smooth noise with gusts every 8–15 s and occasional lulls.
5. **Matches and modes:** solo vs bots, 1v1 duel, 2–6 party; 3 kites per player in solo and party; server decides every cut.

---

## Player Motivation Profile

### Primary Psychological Needs Served

| Need | How This Game Satisfies It | Strength |
| ---- | ---- | ---- |
| **Autonomy** | Six strategies and three manjha loadouts; when and where to engage is the player's call | Supporting |
| **Competence** | A deep, readable skill: lever control, timing ragad, avoiding over-pull, winning height | Core |
| **Relatedness** | Cousins and friends in one sky at Sankranti; shouts and rematches | Core |

### Player Type Appeal (Bartle Taxonomy)

- [x] **Achievers** — How: cut counts, combos, beating harder bots, a Sankranti leaderboard later
- [ ] **Explorers** — How: light; discovering lapet and ragad
- [x] **Socializers** — How: private rooms with family and friends, preset shouts
- [x] **Killers/Competitors** — How: 1v1 duels, last kite flying, out-reading a rival

Not for: players looking for a calm, relaxing kite flyer.

### Flow State Design

- **Onboarding curve**: a 60-second guided first flight: hold the lever (khench), let go (dheel, watch it spin), find the hold notch, thumka to stop the spin, then one easy bot pench with on-screen tells.
- **Difficulty scaling**: bots at three levels (reaction time, strain control, strategy mix); humans in duels and party.
- **Feedback clarity**: string colour and shake for strain; sparks and health bars at crossings; a post-round line ("Cut by ragad from above") naming the strategy that won.
- **Recovery from failure**: a lost kite relaunches in 3 s (3 kites per player); a duel pench restarts in seconds.

---

## Core Loop

### Moment-to-Moment (30 seconds)

Work the lever to fly: let go to spin the nose round, hold to stop, pull to
surge where it points, thumka to aim. Climb for height, then cross a rival's
string and saw: khench, dheel or ragad, watching both strings' health and your
strain, until one string snaps. Satisfying in itself because the kite answers
the lever immediately and the string visibly tightens, sags and sparks.

### Short-Term (5-15 minutes)

A round: 3 kites each (duel: best of 5 penches). Choose a manjha, pick fights,
avoid getting ganged up on, survive to be the last kite flying. "One more
round" comes from close penches and rivalries.

### Session-Level (30-120 minutes)

A private-room evening at Sankranti: a few rounds of party and some 1v1 grudge
duels, or a solo run up the bot difficulties. Natural stop between rounds.

### Long-Term Progression

Mastery, not stats. Players get better at reading strings and timing; harder
bots; later a Sankranti-day leaderboard of most cuts. No stat upgrades (anti-pillar).

### Retention Hooks

- **Curiosity**: techniques to discover (lapet loops, ragad rhythm)
- **Investment**: light; a name and a rank on the leaderboard (later)
- **Social**: the family room code, rematches, the festival itself
- **Mastery**: beat hard bots, win duels, fewer over-pull snaps

---

## Game Pillars

### Pillar 1: Every cut is earned
A cut only ever comes from string play: no random cuts, no pickup that cuts on its own.

*Design test*: if a feature can cut a string without a player's input, it is out.

### Pillar 2: A real kite in one hand
Anyone who flies on a terrace recognises the lever, thumka, dheel and kanni.

*Design test*: between realistic and easier, choose realistic, then add a tell so it stays readable.

### Pillar 3: Read the other string
Every strategy has a counter and a visible tell; nothing dominates.

*Design test*: a tactic with no visible tell gets one, or it is cut.

### Pillar 4: Sankranti on the terrace
Loud, warm and festive, with penches of about 30 seconds.

*Design test*: between quieter and louder feedback, choose louder.

Pillars 2 and 3 pull against each other on purpose: realism hides information; readability demands tells.

### Anti-Pillars (What This Game Is NOT)

- **NOT gore or injury from manjha**: it would betray Pillar 4 and the safety message.
- **NOT stat upgrades or manjha grind**: paid or earned power breaks Pillar 1; loadouts stay sidegrades.
- **NOT free-text chat**: preset shouts only, so rooms are safe for cousins of every age (Pillar 4).
- **NOT 3D or open world**: every string must stay readable on a phone (Pillar 3).

---

## Inspiration and References

| Reference | What We Take From It | What We Do Differently | Why It Matters |
| ---- | ---- | ---- | ---- |
| Real Indian fighter-kite flying (patang, manjha, charkhi) | Tension flies, slack spins; khench and dheel cuts; thumka; kanni | Abstracted to one lever plus two moves | Pillar 2: the audience already knows the verbs |
| Pipa Combate / Kite Fighting / Kite Basant Fighting 3D (App Store) | Online kite cutting exists and people play it | Browser, no install; one lever; visible strategy tells; no ads | Store reviews mention controls that are hard to figure out, so readable controls are our edge (source: App Store listings, 2026-12-18) |

**Non-game inspirations**: Uttarayan in Ahmedabad and Sankranti terraces; "Kai po che!" and "Bo-kaata!"; the sound of a charkhi spinning out.

---

## Target Player Profile

| Attribute | Detail |
| ---- | ---- |
| **Age range** | 12–45, families and friend groups |
| **Gaming experience** | Casual to mid-core |
| **Time availability** | Short bursts, a festival evening with family |
| **Platform preference** | Phones first, laptops second |
| **Current games they play** | Not researched |
| **What they're looking for** | The pench with people who are far away, safely |
| **What would turn them away** | Installs, sign-ups, ads, controls they cannot figure out in a minute |

---

## Technical Considerations

| Consideration | Assessment |
| ---- | ---- |
| **Recommended Engine** | Web: Phaser 3 + TypeScript + Vite (team's choice). Kite, string and cut logic in a plain TypeScript module shared with the Node server |
| **Key Technical Challenges** | Server-authoritative pench at 20 Hz with smooth client interpolation; multi-crossing detection for lapet; slide-speed measurement at a crossing; mobile touch lever |
| **Art Style** | 2D with 3D-shaded kite sprites (rendered with /blender-sprites), drawn strings, painted sky and terraces |
| **Art Pipeline Complexity** | Low to medium: code-drawn strings and UI, Blender-rendered kite sheets, free sounds |
| **Audio Needs** | Moderate: wind, string zip, charkhi, snap, crowd, shouts |
| **Networking** | Client-server, authoritative (Node.js + Socket.io) |
| **Content Volume** | 1 sky arena, 3 bot personalities × 3 difficulties, 3 manjhas, 3 pickups, 3 modes |
| **Procedural Systems** | Wind and gusts from noise; pickup spawns |

---

## Risks and Open Questions

### Design Risks
- The auto-spin lever may feel unfair to first-time players (judges); mitigated by the 60-second guided flight.
- Six strategies may be too many to read in a 30-second pench; tells must be clear on a phone.
- Strain tuning: too strict makes khench useless, too loose makes it dominant.

### Technical Risks
- Measuring slide speed per crossing and multi-crossings (lapet) on the server is new code with no prototype.
- Latency: a 100–200 ms round trip may make the lever feel late; needs client-side prediction of your own kite.
- Phone touch: a vertical lever plus left-thumb gestures may conflict with browser scrolling and zoom.

### Market Risks
- Kite-cutting games already exist on app stores (source: App Store listings); our edge is no install, readable controls and private rooms.

### Scope Risks
- All six strategies, three modes and loadouts by Sunday is a lot for a team of 3; solo vs bots must be complete by Friday night.
- Multiplayer may slip; solo is the fallback submission.

### Open Questions
- Does the auto-spin feel good on a phone? Answer with a throwaway /prototype of flight + lever today.
- Party when your last kite is gone: spectate with preset cheers (provisional).
- Exact numbers (damage 12, strain 25%/s, spin 200°/s) are first guesses; tune in the prototype.

---

## MVP Definition

**Core hypothesis**: Flying with the charkhi lever and winning a pench by
out-sliding the other string is fun in a 30-second fight against a bot.

**Required for MVP**:
1. Kite flight with the lever, thumka and kanni flip, plus string sag and strain
2. Pench with khench, dheel and upar-se from the slide-speed formula, and the cut moment
3. Layered wind with gusts
4. Solo vs 3 bots, 3 kites each

**Explicitly NOT in MVP** (defer to later):
- Lootna, birds, kite customisation, dusk, leaderboard, commentary
- Ragad, lapet, chhutkara and loadouts until the core pench is fun

### Scope Tiers (if budget/time shrinks)

| Tier | Content | Features | Timeline |
| ---- | ---- | ---- | ---- |
| **MVP** | 1 sky, 3 bots | Lever flight, khench/dheel/upar-se, cut moment, wind | Fri 18 Dec night |
| **Vertical Slice** | Solo complete | + ragad, lapet, chhutkara, loadouts, pickups, bot difficulties | Sat 19 Dec midday |
| **Alpha** | + online | + 1v1 duel rooms, then 2–6 party | Sat 19 Dec night |
| **Full Vision** | Polished | + leaderboard, commentary, lootna, birds, customisation, dusk | Weeks after the hackathon |

---

## Visual Identity Anchor (provisional: art-director review skipped in Lean mode)

**Direction: "Sankranti noon"**: warm daylight sky, saturated paper-kite colours, flat rooftops.
**Visual rule**: the strings and kites are the brightest, highest-contrast things on screen; everything else steps back.
- *Strings first*: if a background element is as bright as a string, darken it.
- *Kites as paper*: two-tone patang patterns (halves, chand, band) with a dark outline, readable at 48 px.
- *Festive edges*: crowds and colour on the rooftop strip at the bottom, never in the sky where fights happen.

**Colour philosophy**: a pale warm sky (cream to light blue), saturated kite colours (red, marigold, teal, magenta), one dark outline colour, and red reserved for strain and danger.

---

## Next Steps

- [ ] `/prototype` the lever flight and one pench against a bot (prototype-first: the auto-spin lever is unproven)
- [ ] `/setup-engine web` and pin Phaser
- [ ] `/map-systems`: systems, dependencies and design order
- [ ] `/design-system` for each MVP system
- [ ] `/design-review` each GDD
