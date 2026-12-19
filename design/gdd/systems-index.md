# Systems Index: Patang Pench

> **Status**: Draft
> **Created**: 2026-12-18
> **Last Updated**: 2026-12-18
> **Source Concept**: design/gdd/game-concept.md

---

## Overview

Patang Pench is a small, physics-led competitive game: almost all of its depth
comes from one kite, one string and one lever, so the mechanical scope is narrow
but tightly coupled. A shared **Simulation Core** (one fixed-tick TypeScript
module run by the browser, the Node server and the bots) hosts **Wind**,
**String & Strain**, **Kite Flight** and **Pench & Cut**, the four systems that
make the 30-second loop (fly with the lever, cross a string, out-slide it).
They serve Pillar 2 (A real kite in one hand) and Pillar 1 (Every cut is
earned). **Bot AI** and **Match Rules & Modes** turn penches into rounds for
solo play; **Netcode** and **Rooms & Lobby** carry the same simulation to the
1v1 Duel and 2–6 Party modes, with the server deciding every cut.
**Cut Moment & Tells**, **HUD** and **Audio** make each strategy readable and
each cut loud (Pillar 3: Read the other string; Pillar 4: Sankranti on the
terrace).

**Per-system notes (balanced):**

- **Simulation Core** *(inferred)*: fixed 30 Hz tick, entity registry and seeded randomness in one module with no rendering or network code, so client prediction, the server and bots all compute identical results.
- **Charkhi Lever Input**: turns touch, mouse and keyboard into one spring-loaded lever value (0–1) plus thumka and kanni-flip events; bots and the network send the same events.
- **Wind**: horizontal wind that doubles from rooftop to top of sky, smooth noise, gusts every 8–15 s and occasional lulls.
- **String & Strain**: owns the charkhi (150 m line), paid-out line length, tension and slack, strain (rises with pull × wind, snaps your own string at 100%), and the 12-point rope shape with sag. Owns the tension contract Kite Flight reads.
- **Kite Flight**: heading and position; auto-spin at 200°/s when slack, surge along the nose when taut, drift downwind, thumka burst, kanni flip.
- **Pench & Cut**: crossings by segment intersection, slide speed per string per crossing, damage `12 × max(0, v_i·smooth_i − v_j·smooth_j) × sharp_i × height_i × ragad_i`, string health, and the six strategies (khench, dheel, upar-se in MVP; ragad, lapet with multiple crossings, chhutkara contact-break in Vertical Slice).
- **Manjha Loadouts**: Bareilly (×1.3 damage, 80 health), Mota (×0.85, 130, +20% strain cap), Chikna (slides +25%); multipliers into Pench & Cut and String & Strain, defaults 1.0.
- **Pickups**: til-gud (+40 string health), golden manjha (×1.5 sharpness 8 s), chakri (+50 m line), floating in the sky, collected by flying through.
- **Bot AI**: Pehelwan (khench brawler), Ustaad (patient dheel, flies high), Naya (wanders, panics) × three difficulties, driving the lever like a player.
- **Match Rules & Modes**: Solo (1 + 3–5 bots), Duel (best of 5 penches), Party (2–6); 3 kites each with a 3 s relaunch in Solo and Party; scoring and combos.
- **Netcode** *(inferred)*: inputs up, snapshots down, prediction of your own kite, interpolation of others, server-authoritative cuts.
- **Rooms & Lobby** *(inferred)*: room codes and links, join, ready, host start, reconnect.
- **Sky & Terrace Rendering** *(inferred)*: fixed camera framing the whole sky, kite sprites from /blender-sprites, strings drawn as curves, rooftop strip.
- **Cut Moment & Tells**: 0.4 s slow motion, shake, sparks, "BO-KAATA!", tumble sprite; strain glow and one visible tell per strategy.
- **HUD** *(inferred)*: lever widget, strain, line left, string health at crossings, kites left, score, wind arrow.
- **Menus & Flow** *(inferred)*: title, mode select, manjha picker, room screen, results.
- **Audio** *(inferred)*: wind, string zip, charkhi, snap, crowd, preset shouts.
- **Guided First Flight**: 60-second tutorial ending in one easy pench.
- **Settings & Profile** *(inferred)*: name, volume, lever handedness, in local storage.

**Doc depth for the weekend:** full GDDs (`/design-system`) for the MVP
simulation and gameplay systems (orders 1–8 below); one-page specs
(`/quick-design`) are enough for Presentation, UI, Audio, Settings and the
Vertical Slice extras, given the Sunday deadline.

---

## Systems Enumeration

| # | System Name | Category | Priority | Status | Design Doc | Depends On |
|---|-------------|----------|----------|--------|------------|------------|
| 1 | Simulation Core (inferred) | Core | MVP | Designed | [simulation-core.md](simulation-core.md) | — |
| 2 | Charkhi Lever Input | Core | MVP | Designed | [charkhi-lever-input.md](charkhi-lever-input.md) | Simulation Core, Settings & Profile (handedness, optional) |
| 3 | Wind | Core | MVP | Designed | [wind.md](wind.md) | Simulation Core |
| 4 | String & Strain | Core | MVP | Designed | [string-and-strain.md](string-and-strain.md) | Simulation Core, Charkhi Lever Input, Wind |
| 5 | Kite Flight | Core | MVP | Designed | [kite-flight.md](kite-flight.md) | Simulation Core, Charkhi Lever Input, Wind, String & Strain (tension) |
| 6 | Pench & Cut | Gameplay | MVP | Designed | [pench-and-cut.md](pench-and-cut.md) | Simulation Core, String & Strain, Kite Flight |
| 7 | Bot AI | Gameplay | MVP | Not Started | — | Simulation Core, Charkhi Lever Input, Wind, Kite Flight, String & Strain, Pench & Cut |
| 8 | Match Rules & Modes | Gameplay | MVP | Not Started | — | Simulation Core, Wind, Kite Flight, String & Strain, Pench & Cut, Bot AI |
| 9 | Sky & Terrace Rendering (inferred) | Presentation | MVP | Not Started | — | Kite Flight, String & Strain, Wind |
| 10 | Cut Moment & Tells | Feel | MVP | Not Started | — | Pench & Cut, String & Strain, Sky & Terrace Rendering |
| 11 | HUD (inferred) | UI | MVP | Not Started | — | Charkhi Lever Input, Wind, String & Strain, Pench & Cut, Match Rules & Modes |
| 12 | Manjha Loadouts | Gameplay | Vertical Slice | Not Started | — | Pench & Cut, String & Strain |
| 13 | Pickups | Gameplay | Vertical Slice | Not Started | — | Simulation Core, Kite Flight, String & Strain, Pench & Cut |
| 14 | Settings & Profile (inferred) | Persistence | Vertical Slice | Not Started | — | — |
| 15 | Menus & Flow (inferred) | UI | Vertical Slice | Not Started | — | Match Rules & Modes, Manjha Loadouts, Rooms & Lobby, Settings & Profile |
| 16 | Audio (inferred) | Audio | Vertical Slice | Not Started | — | Wind, Kite Flight, String & Strain, Pench & Cut, Match Rules & Modes |
| 17 | Guided First Flight | Meta | Vertical Slice | Not Started | — | Charkhi Lever Input, Kite Flight, Pench & Cut, Bot AI, HUD |
| 18 | Netcode (inferred) | Network | Alpha | Not Started | — | Simulation Core, Charkhi Lever Input, Match Rules & Modes |
| 19 | Rooms & Lobby (inferred) | Network | Alpha | Not Started | — | Netcode, Match Rules & Modes |
| 20 | Leaderboard | Meta | Full Vision | Not Started | — | Match Rules & Modes, Netcode |
| 21 | Match Commentary | Meta | Full Vision | Not Started | — | Match Rules & Modes, Leaderboard |
| 22 | Lootna | Gameplay | Full Vision | Not Started | — | Pench & Cut, Kite Flight, Match Rules & Modes |
| 23 | Birds | Gameplay | Full Vision | Not Started | — | String & Strain, Match Rules & Modes |
| 24 | Kite Customisation | Presentation | Full Vision | Not Started | — | Sky & Terrace Rendering, Menus & Flow, Settings & Profile |
| 25 | Dusk & Lantern Kites | Presentation | Full Vision | Not Started | — | Sky & Terrace Rendering, Match Rules & Modes |

> **UX Flag — Charkhi Lever Input:** has UI requirements (lever track, notch, gesture hints, cooldown rings). Run `/ux-design` for the HUD lever before writing epics.

---

## Categories

| Category | Description | Typical Systems |
|----------|-------------|-----------------|
| **Core** | Foundation systems everything depends on | Simulation Core, Lever Input, Wind, String & Strain, Kite Flight |
| **Gameplay** | The systems that make the game fun | Pench & Cut, Loadouts, Pickups, Bot AI, Match Rules, Lootna, Birds |
| **Network** | Online play | Netcode, Rooms & Lobby |
| **Presentation** | What the sky looks like | Sky & Terrace Rendering, Kite Customisation, Dusk |
| **Feel** | Feedback that makes actions readable and loud | Cut Moment & Tells |
| **Persistence** | Settings kept between visits | Settings & Profile |
| **UI** | Player-facing information displays | HUD, Menus & Flow |
| **Audio** | Sound | Audio |
| **Meta** | Outside the core loop | Guided First Flight, Leaderboard, Match Commentary |

Not used: Progression, Economy, Narrative (anti-pillars: no stat upgrades, no story).

---

## Priority Tiers

| Tier | Definition | Target Milestone | Design Urgency |
|------|------------|------------------|----------------|
| **MVP** | Required for the core loop to function: lever flight and out-sliding a bot's string | First playable, Fri 18 Dec night | Design FIRST |
| **Vertical Slice** | Solo mode complete for judges | Sat 19 Dec midday | Design SECOND |
| **Alpha** | Online Duel, then Party | Sat 19 Dec night | Design THIRD |
| **Full Vision** | Leaderboard, commentary, lootna, birds, customisation, dusk | After the hackathon | Design as needed |

Pench & Cut's strategies split across tiers: khench, dheel and upar-se are MVP;
ragad, lapet and chhutkara are Vertical Slice and can be cut without touching
the core formula.

---

## Dependency Map

### Foundation Layer (no dependencies)

1. Simulation Core — every simulated system runs inside its tick; a single module shared by client, server and bots.
2. Charkhi Lever Input — the only way intent enters the game; bots and the network produce the same events. Depends on: Simulation Core (tick timing for thumka and flip cooldowns).
3. Settings & Profile — supplies the player name and lever handedness; nothing it needs.

### Core Layer (depends on foundation)

1. Wind — depends on: Simulation Core
2. String & Strain — depends on: Simulation Core, Charkhi Lever Input, Wind
3. Kite Flight — depends on: Simulation Core, Charkhi Lever Input, Wind, String & Strain (tension contract)

### Feature Layer (depends on core)

1. Pench & Cut — depends on: Simulation Core, String & Strain, Kite Flight
2. Manjha Loadouts — depends on: Pench & Cut, String & Strain
3. Pickups — depends on: Simulation Core, Kite Flight, String & Strain, Pench & Cut
4. Bot AI — depends on: Simulation Core, Charkhi Lever Input, Wind, Kite Flight, String & Strain, Pench & Cut
5. Match Rules & Modes — depends on: Simulation Core, Wind (restarts the gust schedule each round), Kite Flight, String & Strain, Pench & Cut, Bot AI
6. Netcode — depends on: Simulation Core, Charkhi Lever Input, Match Rules & Modes
7. Rooms & Lobby — depends on: Netcode, Match Rules & Modes

### Presentation Layer (depends on features)

1. Sky & Terrace Rendering — depends on: Kite Flight, String & Strain, Wind
2. Cut Moment & Tells — depends on: Pench & Cut, String & Strain, Sky & Terrace Rendering
3. HUD — depends on: Charkhi Lever Input, Wind (wind arrow), String & Strain, Pench & Cut, Match Rules & Modes
4. Audio — depends on: Wind, Kite Flight (thumka bursts, surge), String & Strain, Pench & Cut, Match Rules & Modes
5. Menus & Flow — depends on: Match Rules & Modes, Manjha Loadouts, Rooms & Lobby, Settings & Profile

### Polish Layer (depends on everything)

1. Guided First Flight — depends on: Charkhi Lever Input, Kite Flight, Pench & Cut, Bot AI, HUD

**Bottlenecks:** Simulation Core (every simulated system), String & Strain (9 dependents), Pench & Cut (8 dependents).
**Leaves (design late, low risk):** Guided First Flight, Audio, Menus & Flow, Rooms & Lobby.

---

## Recommended Design Order

| Order | System | Priority | Layer | Agent(s) | Est. Effort |
|-------|--------|----------|-------|----------|-------------|
| 1 | Simulation Core | MVP | Foundation | lead-programmer, network-programmer | S |
| 2 | Charkhi Lever Input | MVP | Foundation | game-designer, ux-designer | S |
| 3 | Wind | MVP | Core | systems-designer | S |
| 4 | String & Strain | MVP | Core | systems-designer, game-designer | M |
| 5 | Kite Flight | MVP | Core | game-designer, systems-designer | M |
| 6 | Pench & Cut | MVP | Feature | systems-designer, game-designer | L |
| 7 | Bot AI | MVP | Feature | ai-programmer, game-designer | M |
| 8 | Match Rules & Modes | MVP | Feature | game-designer | M |
| 9 | Sky & Terrace Rendering | MVP | Presentation | art-director, technical-artist | S |
| 10 | Cut Moment & Tells | MVP | Presentation | technical-artist, game-designer | S |
| 11 | HUD | MVP | Presentation | ux-designer, ui-programmer | S |
| 12 | Manjha Loadouts | Vertical Slice | Feature | systems-designer | S |
| 13 | Pickups | Vertical Slice | Feature | game-designer | S |
| 14 | Settings & Profile | Vertical Slice | Foundation | ux-designer | S |
| 15 | Menus & Flow | Vertical Slice | Presentation | ux-designer | S |
| 16 | Audio | Vertical Slice | Presentation | audio-director, sound-designer | S |
| 17 | Guided First Flight | Vertical Slice | Polish | ux-designer, game-designer | S |
| 18 | Netcode | Alpha | Feature | network-programmer | M |
| 19 | Rooms & Lobby | Alpha | Feature | network-programmer | S |

Effort: S = 1 session, M = 2–3 sessions, L = 4+ sessions.

---

## Circular Dependencies

- **Kite Flight <-> String & Strain**: the kite needs tension to choose spin or surge; the string needs the kite's position for tension and shape. **Resolution (approved):** a fixed per-tick order: lever → paid-out line length (String) → tension from line length vs the distance to the kite's *previous-tick* position (String) → kite moves (Flight) → rope shape solved (String). String & Strain is designed first and owns the tension contract; Kite Flight only reads it.

---

## High-Risk Systems

| System | Risk Type | Risk Description | Mitigation |
|--------|-----------|-----------------|------------|
| Kite Flight | Design | Auto-spin on slack may feel unfair or random to first-time players | /prototype the lever before Friday night; Guided First Flight; tune spin rate |
| Pench & Cut | Technical | Slide speed per crossing and multiple crossings (lapet) are unproven code | Unit-test the formula with fixed rope fixtures; lapet is Vertical Slice and can be cut |
| Pench & Cut | Design | Six strategies may be unreadable in a 30-second pench | One visible tell per strategy (Cut Moment & Tells); playtest with people outside the team |
| String & Strain | Design | Strain too strict makes khench useless; too loose makes it dominant | Strain rates as tuning knobs; balance against bots |
| Netcode | Technical | 100–200 ms round trip may make the lever feel late | Predict your own kite on the client; server corrects; solo is the fallback |
| Simulation Core | Technical | Client and server drifting apart if anything non-deterministic leaks in | Seeded randomness only; fixed tick; same module everywhere |

---

## Progress Tracker

| Metric | Count |
|--------|-------|
| Total systems identified | 25 (19 planned + 6 Full Vision) |
| Design docs started | 6 |
| Design docs reviewed | 0 |
| Design docs approved | 0 |
| MVP systems designed | 6/11 |
| Vertical Slice systems designed | 0/6 |

---

## Next Steps

- [ ] Review and approve this systems enumeration
- [ ] Design MVP-tier systems first (use `/design-system [system-name]`)
- [ ] Run `/design-review` on each completed GDD
- [ ] Run `/gate-check technical-setup` when MVP systems are designed
- [ ] Validate the highest-risk systems with `/vertical-slice` before committing to Production
