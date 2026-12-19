# Wind

> **Status**: In Design
> **Author**: Faraz Akhtar + design session
> **Last Updated**: 2026-12-18
> **Last Verified**: 2026-12-18
> **Implements Pillar**: Read the other string; Every cut is earned

## Summary

The wind over the terraces: one horizontal wind that is twice as strong at the top of the sky as at the rooftops, drifting smoothly, with a gust every 8–15 s and an occasional lull. It is the same on every device, and every kite and string in the match reads it.

> **Quick reference** — Layer: `Core` · Priority: `MVP` · Key deps: `Simulation Core`

## Overview

Wind gives every height in the sky a horizontal wind speed and direction on every tick:

- **height:** it blows twice as hard at the top of the sky as at the rooftops;
- **drift:** it wanders slowly from a smooth noise curve;
- **gusts:** every 8–15 seconds a gust builds, peaks and fades;
- **lulls:** now and then the wind drops away for a few seconds.

All of it comes from the match's "wind" random stream and plain arithmetic, so every phone, laptop and the server compute the same wind tick for tick, and nothing about it needs sending over the network.

Players feel the wind through the string. A gust makes their line sag and pull harder, piling on strain. Up high, the kite drifts faster and the line strains sooner, but you get the height you need to cut from above. A lull is the moment strings go slack and kites start to spin. A good flyer reads the sky: climbing before a gust, pulling hard in a lull, holding back while a gust peaks. Without Wind, the sky would be a flat, predictable arena, and the height contest that sets up upar-se would carry no risk.

*Implementation choices (the noise function's layout) are left to a future ADR.*

## Detailed Design

### Core Rules

1. **One direction.** The wind blows left to right for the whole match. Only its speed changes, and it never drops to zero or reverses: even the deepest lull keeps a floor of wind.
2. **Ask anywhere, any tick.** Any system can ask for the wind speed at a horizontal position `x` (metres) and a height `h` (0 = rooftop line, 1 = top of the sky) on the current tick. The answer depends only on the tick, `x`, `h` and the match seed. Asking changes nothing, and Wind keeps no per-kite state.
3. **Three layers multiply.** Speed = drift × height factor × event factor (formulas in Formulas).
   - **Height factor:** 1× at the rooftops, rising evenly to 2× at the top of the sky. Heights outside 0–1 are clamped.
   - **Drift:** a smooth wander of ±20% around the base speed with a period of about 20 s, the same across the whole sky.
   - **Event factor:** 1 in calm air; raised during a gust, lowered during a lull.
4. **Event schedule.** The first event starts **5 s** into each round (see Edge Cases). Each next event starts **8–15 s** after the previous one began, drawn from the "wind" stream. Each event is a **gust** (80%) or a **lull** (20%).
   - **Gust:** rises over **1.5 s**, holds **1 s** at its peak of **+30% to +60%** (drawn per gust), then fades over **2 s**.
   - **Lull:** drops over **0.75 s** to **−60%**, holds **3–5 s** (drawn), then recovers over **1 s**.

   Events never overlap at any point in the sky: the shortest gap (8 s) is longer than the longest event (6.75 s).
5. **Gusts roll across.** Each event starts at the sky's upwind (left) edge and moves downwind at the front speed. A point further right feels the same event later, by its distance from the left edge ÷ front speed. Upwind kites feel a gust first, and a player can watch it reach the strings ahead of theirs.
6. **Same everywhere, same for everyone.** Wind uses only the "wind" random stream and plain arithmetic (no `sin` or `cos`), so every device computes identical wind. Solo, Duel and Party use the same rules, and bots feel the same wind as players.
7. **No forecasts.** Systems can read the wind now, at any point, but not the future schedule. Bot AI sees exactly what a player could see: the gust that is already rolling across the sky.

### States and Transitions

| State (at one point in the sky) | Next state | When |
|---|---|---|
| Calm | Gust: rising | A gust's front reaches this point |
| Gust: rising (1.5 s) | Gust: peak (1 s) | Rise time over |
| Gust: peak | Gust: fading (2 s) | Hold time over |
| Gust: fading | Calm | Fade time over |
| Calm | Lull: dropping (0.75 s) | A lull's front reaches this point |
| Lull: dropping | Lull: holding (3–5 s) | Drop time over |
| Lull: holding | Lull: recovering (1 s) | Hold time over |
| Lull: recovering | Calm | Recovery over |

Drift and the height factor apply in every state.

### Interactions with Other Systems

| System | Gives Wind | Gets from Wind |
|---|---|---|
| Simulation Core | Step 2 of the tick, `DT`, the "wind" stream; saves and restores the schedule in snapshots | Nothing else; wind is a pure function of tick, position and seed |
| String & Strain | — | Wind speed at each rope point (sag, and strain from pull × wind) |
| Kite Flight | — | Wind speed at the kite (drift and lift) |
| Bot AI | — | Wind now, at any point; never future events |
| Match Rules & Modes | The tick each round starts, to restart the schedule | — |
| Sky & Terrace Rendering | The sky's left edge and width | Where each gust or lull front is now, to draw it rolling across |
| HUD | — | Wind speed at the player's kite, for the wind arrow |
| Audio | — | Wind speed at the player's kite (loudness); the moment a front reaches it (whoosh) |

*Rows for systems without a GDD are provisional.*

## Formulas

The **wind_speed** formula is defined as:

`wind_speed(x, h, t) = min(WIND_CAP, BASE_WIND × drift(t) × height_factor(h) × event_factor(x, t))`

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| BASE_WIND | float | 3–8 m/s, default 5 | data file | Calm wind at the rooftops |
| WIND_CAP | float | 8–25 m/s, default 15 | data file | Hard ceiling, so the strongest top-of-sky gust (19.2 m/s uncapped) cannot exceed what String & Strain is tuned for |
| x, h, t | — | see below | calculated | Position, height (0–1), tick |

**Output Range:** 1.6 m/s (a lull at the rooftops with low drift) up to 15 m/s; always above 0, always left to right.
**Example:** calm, mid-sky (h = 0.5), drift 1.0 → 5 × 1.0 × 1.5 × 1.0 = **7.5 m/s**. The same point at a +45% gust peak → **10.9 m/s**. The top of the sky at drift 1.2 and a +60% gust → 19.2, capped to **15 m/s**.

The **height_factor** formula is defined as:

`height_factor(h) = 1 + (HEIGHT_GAIN − 1) × clamp(h, 0, 1)`

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| h | float | any; clamped to 0–1 | calculated | 0 = rooftop line, 1 = top of the sky |
| HEIGHT_GAIN | float | 1–3, default 2 | data file | How much stronger the top is than the rooftops (the concept's "doubles") |

**Output Range:** 1.0 to HEIGHT_GAIN.
**Example:** h = 0 → 1.0; h = 0.75 → **1.75**; h = 1.3 → clamped to 2.0.

The **drift** formula is defined as:

`drift(t) = 1 + DRIFT_AMP × noise(t_seconds / DRIFT_PERIOD)`
`noise(u) = lerp(r(⌊u⌋), r(⌊u⌋+1), f²(3 − 2f))`, where `f = u − ⌊u⌋` and `r(i)` is a value in −1…1 hashed from the "wind" stream seed and the integer `i`

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| DRIFT_AMP | float | 0–0.4, default 0.2 | data file | How far drift wanders from the base (±) |
| DRIFT_PERIOD | float | 5–60 s, default 20 | data file | Seconds between noise points |
| r(i) | float | −1 to 1 | calculated | Integer-hashed (stateless, so any tick can be asked); identical on every device |

**Output Range:** 1 − DRIFT_AMP to 1 + DRIFT_AMP (0.8 to 1.2), always smooth, with no `sin` or `cos`.
**Example:** at t = 30 s, u = 1.5, f = 0.5 → the halfway blend of r(1) and r(2); if those are 0.4 and −0.2, noise = 0.1 and drift = **1.02**.

The **event_factor** formula is defined as (τ is how long ago the event's front reached this point):

`τ = t − event_start − (clamp(x, X_LEFT, X_RIGHT) − X_LEFT) / FRONT_SPEED`

- Gust with peak P: `1 + P × s(τ / 1.5)` while rising, `1 + P` at the peak, `1 + P × (1 − s((τ − 2.5) / 2))` while fading, then 1.
- Lull: `1 − LULL_DEPTH × s(τ / 0.75)` while dropping, `1 − LULL_DEPTH` holding, `1 − LULL_DEPTH × (1 − s((τ − 0.75 − hold) / 1))` while recovering, then 1.
- `s(f) = f²(3 − 2f)`, with f clamped to 0–1.

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| P | float | 0.3–0.6 per gust | calculated ("wind" stream) | Gust strength |
| LULL_DEPTH | float | 0.3–0.8, default 0.6 | data file | How far a lull drops the wind |
| hold | float | 3–5 s per lull | calculated ("wind" stream) | How long a lull holds |
| FRONT_SPEED | float | 5–50 m/s, default 20 | data file | How fast an event rolls across; 0 is rejected at load |
| X_LEFT, X_RIGHT | float | provisional 0 and 200 m | Sky & Terrace Rendering | Upwind and downwind edges of the sky |

**Output Range:** 1 − LULL_DEPTH (0.4) to 1 + max P (1.6).
**Example:** a +40% gust starting at t = 20 s, a kite at x = 100 m → its front arrives 100 / 20 = 5 s later. At t = 25.75 s, τ = 0.75 s, so the gust is half risen: 1 + 0.4 × s(0.5) = **1.2**.

The **event schedule** formula is defined as:

`start₀ = 5 s`; `startₙ₊₁ = startₙ + U(GAP_MIN, GAP_MAX)`; `type = U(0,1) < LULL_CHANCE ? lull : gust`

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| GAP_MIN, GAP_MAX | float | 8 and 15 s | data file | From the concept. Load rejects GAP_MIN < 7.25 s (longest event + 0.5 s). |
| LULL_CHANCE | float | 0–0.5, default 0.2 | data file | Share of events that are lulls |
| U(a, b) | — | — | calculated ("wind" stream, in order) | Uniform draw |

**Output Range:** 4 to 7.5 events a minute at any one point. Times are turned into ticks with `ticks_from_seconds`.
**Example:** draws of 11.2 s and 9.6 s → events start at 5.0, 16.2 and 25.8 s.

*There are no feedback loops: players and bots never change the wind.*

## Edge Cases

- **If a new round starts mid-match (Duel's best of 5, Party relaunches):** each round restarts the schedule. The first event comes 5 s into the round, so no round opens in the middle of a gust. The schedule keeps drawing from the same "wind" stream, and drift keeps running. Match Rules tells Wind when a round starts.
- **If a kite is above the top of the sky or below the rooftop line:** its height is clamped to 0–1, so it feels the wind of the nearest edge.
- **If a point lies left of the sky's upwind edge or right of its downwind edge:** `x` is clamped, so it feels events as the edge does.
- **If the uncapped wind goes above 15 m/s:** it holds at 15 until it drops below again. The top of a very strong gust flattens; this is intended.
- **If config sets FRONT_SPEED to 0, GAP_MIN below 7.25 s, or any value outside its range:** loading refuses the config and names the bad value. A build never ships a config that fails this check.
- **If two events would overlap at one point:** this cannot happen, because the load check above guarantees every gap is longer than the longest event.
- **If a match runs long:** events are created one at a time as needed. An event is discarded once no point in the sky can still feel it: its longest duration plus the time the front takes to cross the sky (6.75 + 10 = 16.75 s).
- **If a snapshot is restored mid-gust:** the snapshot holds the schedule and the stream's position, and drift is computed fresh from the seed, so the wind carries on exactly as before.
- **If Solo is paused:** the wind stops with the ticks. Gusts do not happen while paused.
- **If the wind is at its weakest (1.6 m/s, a lull at the rooftops):** Wind still reports it. Whether a kite can stay up at that speed is Kite Flight's rule to define (listed as an open question for Kite Flight).
- **If a player hangs low to dodge strong wind:** that's allowed and intended. Low air is safer but gives away height, and with it upar-se. It isn't a degenerate strategy.

## Dependencies

**Wind depends on:**

| System | Hard / soft | Interface |
|---|---|---|
| Simulation Core | Hard | Step 2 of the tick, `DT`, the "wind" random stream, schedule kept in snapshots |

**Depended on by:**

| System | Hard / soft | What it needs from Wind |
|---|---|---|
| String & Strain | Hard | `wind_speed` at each rope point, for sag and for strain (pull × wind) |
| Kite Flight | Hard | `wind_speed` at the kite, for drift and lift; must define what happens at the 1.6 m/s minimum |
| Bot AI | Hard | `wind_speed` now, anywhere; no forecasts |
| Match Rules & Modes | Hard | A "round starts" call that restarts the schedule (Match Rules depends on Wind, so Wind stays in the Core layer) |
| Sky & Terrace Rendering | Soft | Where each front is now, to draw it; the shared `sky_width` constant |
| HUD | Soft | `wind_speed` at the player's kite, for the wind arrow |
| Audio | Soft | `wind_speed` at the player's kite; the moment a front arrives |

**Bidirectional note:** the systems index lists Wind for String & Strain, Kite Flight and Bot AI; Match Rules & Modes and HUD get Wind added. The constant `sky_width` (provisional 200 m) is registered and owned here until Sky & Terrace Rendering takes it over.

## Visual/Audio Requirements

- **A gust front is visible:** a soft band of motion streaks and drifting paper bits rolls across the sky at the front's speed. Terrace flags and washing lines flap harder as it passes.
- **A lull is visible:** the streaks thin out, flags droop, and kite tails hang.
- **Drift:** clouds move at the drifting wind speed.
- **Sound:** the wind's loudness and pitch follow the wind at the player's kite, and a whoosh plays when a gust front reaches it.

## Game Feel

- **Readable gusts:** a kite in mid-sky sees a front coming for about 5 s, first on the strings and flags upwind of it.
- **A gust builds over 1.5 s,** felt as a rising pull rather than a hit. A lull drops in 0.75 s: a sudden slackening, which is the opening to pull hard.
- **Drift is never noticed on its own;** it only keeps the sky from feeling mechanical.

## UI Requirements

No screen of its own. HUD draws a wind arrow at the player's kite, its length matching the wind speed (specified in the HUD GDD).

## Cross-References

| Document | What this GDD relies on |
|---|---|
| `design/gdd/game-concept.md` | Layered wind that doubles with height; gusts every 8–15 s; lulls |
| `design/gdd/simulation-core.md` | Step 2 of the tick; the "wind" stream; no `sin`/`cos` for identical results (Core Rule 7) |
| `design/registry/entities.yaml` | `tick_rate`, `ticks_from_seconds` |
| String & Strain GDD *(not yet written)* | Uses wind for sag and strain; tuned against the 15 m/s cap |
| Kite Flight GDD *(not yet written)* | Drift and lift from wind; behaviour at the 1.6 m/s minimum |
| Match Rules & Modes GDD *(not yet written)* | Calls "round starts" to restart the schedule |
| Sky & Terrace Rendering GDD *(not yet written)* | Draws the fronts; takes over `sky_width` |

## Acceptance Criteria

*Tags: **[Unit]** Vitest, **[Integ]** headless run (Node, Playwright WebKit), **[Device]** a real phone.*

**Formulas**

1. **[Unit]** **GIVEN** heights −0.2, 0, 0.75 and 1.3, **WHEN** `height_factor` is computed, **THEN** it gives 1.0, 1.0, 1.75 and 2.0.
2. **[Unit]** **GIVEN** a fixed seed, **WHEN** drift is sampled on every tick for 10 minutes, **THEN** it always stays within 0.8–1.2 and never changes by more than 0.002 between two ticks.
3. **[Unit]** **GIVEN** drift forced to 1.0 at h = 0.5, **WHEN** `wind_speed` is computed in calm air and at a +45% gust peak, **THEN** it gives 7.5 and 10.875 m/s (±0.01). **GIVEN** h = 1, drift 1.2 and a +60% peak, **THEN** it gives exactly 15 (the cap).
4. **[Unit]** **GIVEN** 10 minutes of ticks and 20 heights per tick, **WHEN** `wind_speed` is sampled, **THEN** every value lies within 1.6–15 m/s.
5. **[Unit]** **GIVEN** a +40% gust starting at t = 20 s and a point at x = 100 m, **WHEN** the event factor is read at t = 25, 25.75, 27 and 29.5 s, **THEN** it gives 1.0, 1.2, 1.4 and 1.0 (±0.001).
6. **[Unit]** **GIVEN** a lull with a 4 s hold starting at t = 10 s at x = 0, **WHEN** it is read 0.75 s, 4.75 s and 5.75 s after the start, **THEN** it gives 0.4, 0.4 and 1.0.
7. **[Unit]** **GIVEN** a fixed seed, **WHEN** 1,000 events are scheduled, **THEN**:
   - the first starts at exactly tick 150 (5 s);
   - every gap is 240–450 ticks (8–15 s);
   - 15–25% of events are lulls;
   - every gust peak is within 0.3–0.6;
   - every lull hold is within 3–5 s.

**Rules**

8. **[Unit]** **GIVEN** those 1,000 events, **WHEN** the point x = 200 m is checked on every tick, **THEN** at most one event affects it at any tick.
9. **[Unit]** **GIVEN** one gust, **WHEN** points at x = 0 and x = 200 m are watched, **THEN** the gust starts rising at the second point exactly 300 ticks (10 s) after the first.
10. **[Unit]** **GIVEN** a fixed seed, **WHEN** the wind at tick 5,000 is asked directly, and again after asking every tick from 0 to 4,999 in order, **THEN** both answers are identical. Asking 10,000 random points between ticks changes no later value.
11. **[Unit] (cross-system)** **GIVEN** tick N, **WHEN** String & Strain and Kite Flight read the wind in steps 4–6, **THEN** they get `wind_speed` for tick N, not tick N−1.
12. **[Integ]** **GIVEN** seed 12345, **WHEN** the wind at 1,000 sample points is computed under Node and in Playwright's WebKit (Safari's engine), **THEN** the two lists are identical bit for bit. A static check also fails if the wind code calls `Math.sin`, `Math.cos`, `Math.exp`, `Math.pow` or `Math.random`.
13. **[Unit]** **GIVEN** a round that starts at tick 3,000, **WHEN** the schedule restarts, **THEN** the round's first event starts at tick 3,150, and drift changes by no more than 0.002 across the restart.
14. **[Unit]** **GIVEN** the interface Wind offers other systems, **WHEN** it is listed, **THEN** it offers only wind speed now and front positions now. There is no way to read future events.

**Edge cases**

15. **[Unit]** **GIVEN** configs with FRONT_SPEED 0, GAP_MIN 7.0 and GAP_MIN 7.25, **WHEN** each loads, **THEN** the first two are refused with an error naming the bad value, and the third loads.
16. **[Unit]** **GIVEN** a match snapshotted mid-gust and restored, **WHEN** 300 more ticks run, **THEN** every wind value equals the run without the restore.
17. **[Integ]** **GIVEN** a Solo match paused for 10 s, **WHEN** it resumes, **THEN** the wind on the first tick after resuming equals what the next tick would have given with no pause.

**Performance**

18. **[Integ]** **GIVEN** 6 kites (78 wind reads a tick: 12 rope points and the kite each), **WHEN** the Node server runs 60 s, **THEN** Wind's share of a tick has a median ≤ 0.2 ms, inside Simulation Core's 2 ms.

*Whether players can see a gust coming in time to react is a playtest question, not a criterion. Criterion 12 needs Playwright's WebKit browser, a one-time download of roughly 100 MB, installed only with the user's go-ahead when that test is built.*

## Open Questions

| # | Question | Owner | Resolve by |
|---|---|---|---|
| 1 | Are a 5 m/s base and a 15 m/s cap right for how kites and strings feel? | String & Strain and Kite Flight prototype | Sat 19 Dec |
| 2 | Is the sky 200 m wide? | Sky & Terrace Rendering design | Sat 19 Dec |
| 3 | Can a kite stay up in 1.6 m/s (a lull at the rooftops)? | Kite Flight design | Sat 19 Dec |
| 4 | Can players read a gust front on a phone screen in time? | Playtest | Sat 19 Dec |
| 5 | Install Playwright WebKit (~100 MB) for criterion 12? | Team, when that test is built | Before Netcode work |
