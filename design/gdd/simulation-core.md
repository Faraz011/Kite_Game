# Simulation Core

> **Status**: In Design
> **Author**: Faraz Akhtar + design session
> **Last Updated**: 2026-12-18
> **Last Verified**: 2026-12-18
> **Implements Pillar**: Every cut is earned; A real kite in one hand

## Summary

Simulation Core is the shared, fixed 30 Hz world every kite, string and bot runs inside, identical in the browser, on the server and in bot code. Players never see it; they get a kite that answers the lever the same way every time, and cuts every screen agrees on. It exists because the server decides every cut, so the browser, the server and the bots must compute the same match from the same inputs.

> **Quick reference** — Layer: `Foundation` · Priority: `MVP` · Key deps: `None`

## Overview

Simulation Core is the fixed-tick world that every gameplay system runs inside. It owns four things:

- the match clock;
- the order in which systems update on each tick;
- the registry of everything simulated in a match (kites, strings, pickups, and the inputs of players and bots);
- one seeded random-number stream.

It contains no drawing, sound or network code, so the same module runs in three places: the player's browser, which predicts their own kite; the Node server, which decides every cut; and the bots. Given the same starting state, seed and inputs on the same JavaScript engine, it produces the same match tick for tick.

Players never touch it directly. They feel it as a kite that answers the lever the same way every time, and as cuts that every screen in the room agrees on. Without it, Kite Flight, String & Strain and Pench & Cut would each keep their own time, and the server and the browsers would drift apart.

*Implementation choices (the loop and the module layout) are left to a future ADR.*

## Detailed Design

### Core Rules

1. **Fixed tick.** The simulation advances in ticks of exactly `DT = 1/30 s` (30 Hz). Each system gets the tick number and `DT`. No system reads the wall clock or the frame time. Durations in config are written in seconds and converted to whole ticks by rounding (a 0.3 s thumka is 9 ticks).
2. **Tick order.** Every tick runs these steps in this order, with no exceptions:
   1. Collect one input record per controller (a player or a bot) for this tick.
   2. Wind updates.
   3. Charkhi Lever Input turns each record into lever state (zone, thumka, kanni flip).
   4. String & Strain pays line in or out, then computes tension from the line length against the kite's *previous-tick* position.
   5. Kite Flight moves each kite.
   6. String & Strain solves the rope's shape.
   7. Pench & Cut finds crossings, applies damage, and resolves cuts and over-pull snaps.
   8. Pickups are collected and applied.
   9. Match Rules update scores, kite losses, relaunches and the round's end.
   10. Bot AI reads the finished tick and writes each bot's input for the *next* tick.
   11. The tick's events (cut, snap, pickup, relaunch, round end) are published for presentation.
3. **Inputs.** Players and bots are both controllers, and each controller sends one input record per tick. The record's fields belong to Charkhi Lever Input; Simulation Core only stores records by controller and tick. A tick with no record for a controller repeats that controller's last lever value, with thumka and flip off, for up to 0.5 s (see Edge Cases).
4. **Entity registry.** Every simulated thing (kite, string, pickup) gets an integer id when it is created. Ids are assigned in creation order and never reused within a match. Every system processes entities in ascending id order. An entity created or removed during a tick takes effect at the end of that tick.
5. **Randomness.** A match has one 32-bit seed. Each system that needs randomness (Wind, Bot AI, Pickups, Match Rules) gets its own stream derived from the seed and the system's name. These streams are the only source of random numbers in the simulation; `Math.random()` and `Date` are never used in it.
6. **Snapshot and restore.** Simulation Core can capture its whole state in a snapshot and restore one exactly: the tick, every entity, every random stream's position, and the stored inputs. Netcode uses this for server corrections, and tests use it to set up fixtures.
7. **Determinism.** The same snapshot plus the same inputs produces the same next state on the same JavaScript engine. Across engines (Chrome's V8 against Safari's JavaScriptCore) it is *not* guaranteed, because `Math.sin` and similar functions may round differently. Online, the server's result always wins.
8. **Driving the clock.** The browser adds up real elapsed time and runs whole ticks while at least `DT` has built up, at most **4 ticks per frame**. Anything beyond that is dropped, so the game slows briefly instead of spiralling. The server runs on a 30 Hz timer with the same 4-tick cap. Simulation Core keeps the previous and the current tick's state so rendering can blend between them.
9. **Hidden tab.** In Solo, the match pauses when the tab is hidden. On return, the built-up time is reset to zero and nothing is caught up. Online, the browser stops ticking while hidden, and on return it replaces its prediction with the server's latest snapshot (Netcode).
10. **No outside code.** Simulation Core and every system that runs inside it import no Phaser, DOM, audio or network code, and they run unchanged under Node.

### States and Transitions

| From | To | When |
|---|---|---|
| Idle | Running | A match starts with a seed and a roster of controllers |
| Running | Paused | **Solo only:** the player pauses, or the tab is hidden |
| Paused | Running | The player resumes, or the tab is visible again; built-up time resets to 0 |
| Running | Ended | Match Rules report the match is over; ticks stop and the final state is kept for results |
| Ended | Idle | The results screen closes; the match state is released |
| Running / Paused / Ended | Idle | The player quits |

Online matches never enter Paused. A browser that falls out of step does not change state; Netcode restores a server snapshot while the match stays Running.

### Interactions with Other Systems

| System | Gives Simulation Core | Gets from Simulation Core |
|---|---|---|
| Charkhi Lever Input | One input record per controller per tick | Tick number, `DT` |
| Wind | Wind state, read by String & Strain and Kite Flight | `DT`, step 2 of the tick, its own random stream |
| String & Strain, Kite Flight | Kite and string entity state | Steps 4 to 6, `DT`, registry access in id order |
| Pench & Cut, Pickups, Match Rules | Damage, cuts, pickups, scores; cut, snap and round-end events | Steps 7 to 9; Pickups and Match Rules get their own random streams |
| Bot AI | Each bot's input for the next tick | Read access to the finished tick, its own random stream |
| Netcode *(Alpha)* | Inputs forwarded to the server, server snapshots to restore | Snapshot and restore; the server runs the ticks that count |
| Sky & Terrace Rendering, Cut Moment & Tells, HUD, Audio | Nothing (read-only) | The previous and current tick's state, the blend fraction, and each tick's events |

*All rows are provisional until each system's GDD confirms them.*

## Formulas

The **ticks_from_seconds** formula is defined as:

`ticks_from_seconds = seconds > 0 ? max(1, round(seconds × TICK_RATE)) : 0`

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| seconds | float | 0–600 | data file | A duration from config (cooldown, burst, round length) |
| TICK_RATE | int | 30 | constant | Ticks per second; a deliberate constant, because every tuned duration depends on it |

**Output Range:** 0 to 18,000 ticks. A positive duration always lasts at least 1 tick, and rounding changes a duration by at most ±1/60 s (16.7 ms). Halves round up.
**Example:** a thumka of 0.3 s becomes round(9.0) = **9 ticks**; a 0.25 s effect becomes round(7.5) = **8 ticks** (0.267 s); a 0.01 s effect becomes max(1, 0) = **1 tick**.

The **ticks_this_frame** formula is defined as:

`ticks_this_frame = min(MAX_CATCHUP, floor(acc / DT))`, where `acc = acc_prev + max(0, frame_seconds)`, then `acc_next = acc − floor(acc / DT) × DT`

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| frame_seconds | float | any; negative or NaN treated as 0 | calculated | Real time since the last frame, as the browser reports it |
| acc_prev | float | 0 to < DT | calculated | Unspent time carried over from the last frame |
| DT | float | 1/30 s | constant | Tick length, 1 / TICK_RATE |
| MAX_CATCHUP | int | 1–8, default 4 | data file | Most ticks run in one frame |

**Output Range:** 0 to MAX_CATCHUP ticks per frame. Every whole tick past the cap is dropped, so `acc_next` always lands between 0 and just under DT and can never build up into a backlog.
**Example:** a normal 60 Hz frame: acc = 0.020 + 0.0167 = 0.0367 → **1 tick**, acc_next = 0.0034. A 200 ms hitch: acc = 0.2034 → floor = 6, so **4 ticks** run, 2 are dropped, and acc_next = 0.0034 s.

The **blend_alpha** formula is defined as:

`blend_alpha = acc_next / DT`

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| acc_next | float | 0 to < DT | calculated | Time left over after this frame's ticks |
| DT | float | 1/30 s | constant | Tick length |

**Output Range:** 0 up to, but not reaching, 1. Rendering draws `previous + (current − previous) × blend_alpha`.
**Example:** acc_next = 0.0034 → alpha = **0.10**: the kite is drawn 10% of the way from last tick's position to this tick's.

The **stream_seed** formula is defined as:

`stream_seed = mix32(match_seed XOR hash32(system_name))`

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| match_seed | uint32 | 0 – 4,294,967,295 | calculated | Chosen when the match starts (the server's choice online) |
| system_name | string | "wind", "bots", "pickups", "rules" | constant | Names the stream |
| hash32, mix32 | function | — | constant | 32-bit integer hash and bit mixer; the algorithms are an ADR choice |

**Output Range:** any uint32. Requirements for the generator:

- seed 0 is valid;
- its period is at least 2³²;
- it uses integer maths only (`Math.imul`, shifts, XOR), so it gives the **same numbers on every JavaScript engine**, unlike `Math.sin`.

**Example:** match_seed 0 still gives four different, non-zero stream seeds. Adding a random call in Bot AI leaves the "wind" stream's sequence untouched.

## Edge Cases

- **If two things happen to different entities in the same step** (two strings cut in one tick): each system works out its results from the state at the *start* of its step, then applies them all at once. A lower entity id never wins a tie, and events are published in ascending id order.
- **If a controller sends no input for more than 0.5 s (15 ticks)** (a dropped connection or a stalled bot): its lever moves to the hold notch and stays there until input resumes. Repeating a held khench forever would snap the string by over-pull, and repeating dheel would pay out all the line.
- **If an input record arrives for a tick that has already run:** Simulation Core ignores it. Netcode decides whether to re-time it for a later tick.
- **If an input record arrives for a future tick:** it is stored and used when that tick runs.
- **If a frame takes very long (a hitch, or a laptop waking from sleep):** at most 4 ticks run, and the rest of the time is dropped (`ticks_this_frame`). In Solo, the hidden-tab rule usually pauses the match first anyway.
- **If the frame time is negative or NaN:** it counts as 0 and no ticks run.
- **If a phone can't finish one tick within 33 ms:** in Solo the game runs in slow motion. Online, the server's corrections pull the player's kite back each time. The minimum device is set by Acceptance Criteria's tick budget.
- **If a snapshot from a different game version or config is restored:** the restore is refused and the match does not start. The snapshot carries the version and a fingerprint of the config.
- **If a system throws an error during a tick:** in Solo, the match stops and shows an error screen, with no half-finished tick drawn. On the server, the room closes and every player sees "match ended: server error".
- **If the player pauses an online match:** nothing happens. Online matches have no Paused state.
- **If the tab is hidden while the match is Paused or Ended:** nothing changes.
- **If the match runs a long time:** the tick counter reaches 108,000 per hour, well inside the range a JavaScript number counts exactly, so there is no overflow.

## Dependencies

**Simulation Core depends on:** nothing. It is Foundation layer. It stores input records without knowing their fields, so it does not depend on Charkhi Lever Input.

**Depended on by:**

| System | Hard / soft | What it needs from Simulation Core |
|---|---|---|
| Charkhi Lever Input | Hard | Tick number and `DT` to time thumka and kanni-flip cooldowns; step 3 of the tick |
| Wind | Hard | `DT`, step 2, the "wind" random stream |
| String & Strain | Hard | `DT`, steps 4 and 6, registry access, the previous-tick kite position |
| Kite Flight | Hard | `DT`, step 5, registry access |
| Pench & Cut | Hard | Step 7, the start-of-step fairness rule, event publishing |
| Pickups | Hard | Step 8, the "pickups" random stream, entity creation and removal |
| Match Rules & Modes | Hard | Step 9, the match states (Running, Paused, Ended), the "rules" random stream |
| Bot AI | Hard | Read access to the finished tick, step 10, the "bots" random stream |
| Netcode *(Alpha)* | Hard | Snapshot and restore; the server-side tick loop |
| Sky & Terrace Rendering, Cut Moment & Tells, HUD, Audio | Soft (read-only) | Previous and current state, `blend_alpha`, each tick's events. They draw and play only what the core says happened. |
| Guided First Flight | Soft | Solo pause and the event list, to time its prompts |

**Bidirectional note:** each of these systems' GDDs must list Simulation Core as a dependency. The systems index will be updated to match in this session's last step.

## Visual/Audio Requirements

Simulation Core draws nothing and plays nothing. What it requires of the systems that do:

- **Draw the blend.** Rendering draws every kite and string between the previous and current tick using `blend_alpha`. Drawing only the latest tick stutters on 60 and 120 Hz screens.
- **Effects come from events.** Cut sparks, the "BO-KAATA!" banner, snap and pickup sounds start only from the tick's published events. Presentation never works out for itself whether a cut happened.
- **The simulation never changes speed for an effect online.** Whether Solo may slow it for the cut moment is an open question.

## Game Feel

- **Lever response:** a lever change made in one frame is applied at the next tick, so it shows on screen within **one tick plus one frame (≤ 50 ms on a 60 Hz screen)** in Solo. Checked by playtest, not automated.
- **Smoothness:** blending makes 30 Hz movement look continuous; a kite never visibly steps.
- **Hitches:** after a long frame, the game slows briefly (at most 4 ticks catch up) instead of jumping. A short slowdown feels better than a kite teleporting.

## UI Requirements

No screen of its own. It provides:

- the Running, Paused and Ended states the pause menu and results screen follow (screens owned by Menus & Flow);
- the error that triggers Solo's error screen (Menus & Flow);
- for a development-only overlay, the tick number, ticks dropped per second and the last tick's time in ms.

## Cross-References

| Document | What this GDD relies on |
|---|---|
| `design/gdd/game-concept.md` | Server decides every cut; Solo, Duel and Party modes; the pillars |
| `design/gdd/systems-index.md`, Circular Dependencies | The approved per-tick order that breaks the Kite Flight ↔ String & Strain cycle |
| String & Strain GDD *(not yet written)* | Tension uses the kite's previous-tick position (Core Rule 2, step 4) |
| Charkhi Lever Input GDD *(not yet written)* | The input record's fields and the hold notch used after 0.5 s without input |
| Netcode GDD *(not yet written)* | Re-timing late inputs, the online hidden-tab re-sync, the snapshot send rate |
| Cut Moment & Tells GDD *(not yet written)* | Whether slow motion is presentation only |
| `docs/engine-reference/web/current-best-practices.md`, "Time and the hidden tab" | Browsers pause animation in hidden tabs; clamp the first frame back |

## Acceptance Criteria

*Tags: **[Unit]** Vitest, **[Integ]** Playwright or a headless Node run, **[Device]** a measured run on a real phone.*

**Fixed tick and formulas**

1. **[Unit]** **GIVEN** config durations of 0, 0.01, 0.25, 0.3 and 600 s, **WHEN** each is converted with `ticks_from_seconds`, **THEN** they give 0, 1, 8, 9 and 18,000 ticks.
2. **[Unit]** **GIVEN** carried-over time of 0.020 s, **WHEN** a frame of 0.0167 s arrives, **THEN** 1 tick runs and 0.0034 s (±0.0001) carries over. **WHEN** a frame of 0.2034 s arrives, **THEN** exactly 4 ticks run. **WHEN** a frame is −5 s or NaN, **THEN** 0 ticks run.
3. **[Unit]** **GIVEN** 10,000 frames with random times from 0 to 2 s, **WHEN** each is processed, **THEN** carried-over time is always ≥ 0 and < 1/30 s, and ticks per frame never exceed 4.
4. **[Unit]** **GIVEN** 0.0034 s left over, **WHEN** `blend_alpha` is computed, **THEN** it is 0.10 (±0.001). Across criterion 3's frames it is always ≥ 0 and < 1.

**Tick order and inputs**

5. **[Unit]** **GIVEN** a match with a probe in each of the 11 steps, **WHEN** one tick runs, **THEN** each probe fires exactly once, in order 1 to 11.
6. **[Unit] (cross-system)** **GIVEN** a kite that moved during tick N, **WHEN** String & Strain computes tension in step 4 of tick N+1, **THEN** it reads the kite's position from the end of tick N.
7. **[Unit]** **GIVEN** a controller that sent lever 0.8 with thumka on at tick 10, then nothing, **WHEN** ticks 11 to 25 run, **THEN** its lever stays 0.8 with thumka and flip off. **WHEN** tick 26 runs, **THEN** its lever is in the hold notch.
8. **[Unit]** **GIVEN** a record for tick 40 arriving at tick 50, and one for tick 60 arriving at tick 50, **WHEN** ticks run to 60, **THEN** the first is ignored and the second is used at tick 60.

**Registry, randomness and snapshots**

9. **[Unit]** **GIVEN** entities created as ids 1, 2 and 3, **WHEN** id 2 is removed during a tick and a new entity is created, **THEN** later steps of that tick still see id 2. From the next tick, systems see ids 1, 3, 4 in that order.
10. **[Unit]** **GIVEN** an effect a test system applies to two entities from each other's state, **WHEN** their ids are swapped, **THEN** the outcome is the same, mirrored. A lower id never wins.
11. **[Unit]** **GIVEN** match seed 0, **WHEN** the four stream seeds are derived, **THEN** they are all different, and the "wind" stream's first 1,000 values are identical across two runs.
12. **[Unit]** **GIVEN** the same seed, **WHEN** one extra number is drawn from the "bots" stream, **THEN** the "wind" stream's first 1,000 values are unchanged.
13. **[Unit]** **GIVEN** a match at tick 900, **WHEN** it is snapshotted, restored and run 300 more ticks with the same inputs, **THEN** the final state equals running the same 300 ticks without the restore.
14. **[Unit]** **GIVEN** a snapshot taken under a different game version or config, **WHEN** it is restored, **THEN** the restore is refused with an error naming the mismatch.

**Determinism, isolation, pause, errors**

15. **[Integ]** **GIVEN** seed 12345 and a recorded 60-second input log for 6 controllers, **WHEN** it runs twice under Node, **THEN** the two final snapshots are byte-for-byte equal.
16. **[Unit]** **GIVEN** the simulation folder, **WHEN** it is imported under Node with no DOM, **THEN** a match runs 1 tick. A static check fails if any file there imports Phaser, DOM APIs or network code, or calls `Math.random` or `Date`.
17. **[Integ]** **GIVEN** a running Solo match, **WHEN** the tab is hidden for 5 s and then shown, **THEN** the tick count does not grow while hidden, the state is Paused while hidden, and at most 1 tick runs on the first frame back.
18. **[Integ]** **GIVEN** a Solo match with a test system that throws at tick 100, **WHEN** tick 100 runs, **THEN** the error screen shows and the last frame drawn is tick 99's.
19. **[Integ]** **GIVEN** a Solo match, **WHEN** the player pauses and resumes after 10 s, **THEN** at most 1 tick runs on the first frame after resuming.

**Performance**

20. **[Device]** **GIVEN** a Solo match with 6 kites and 5 bots on a 2022 mid-range Android phone in Chrome, **WHEN** it runs for 60 s, **THEN** the median tick takes ≤ **4 ms** and the slowest 5% take ≤ **8 ms**.
21. **[Integ]** **GIVEN** the Node server running one 6-player room, **WHEN** it runs 60 s, **THEN** the median tick takes ≤ **2 ms**.

*Online hidden-tab re-sync (Core Rule 9, online part) is checked in Netcode's criteria, because it needs Netcode to exist. Matching across engines (Chrome vs Safari) is deliberately not promised (Core Rule 7), so it has no criterion.*

## Open Questions

| # | Question | Owner | Resolve by |
|---|---|---|---|
| 1 | Which algorithms do `hash32`, `mix32` and the random generator use? | Faraz, via `/architecture-decision` | Sat 19 Dec, before Simulation Core code |
| 2 | Can Solo slow the simulation for the cut moment, or is slow motion drawn only? | Cut Moment & Tells design | Sat 19 Dec |
| 3 | Does the 12-point rope stay stable at 30 Hz, or does String & Strain need extra solver passes per tick? | String & Strain design and prototype | Sat 19 Dec |
| 4 | Does the server send snapshots every tick (30 Hz) or every other (15 Hz)? | Netcode design | Sat 19 Dec night |
| 5 | Which phone is the "2022 mid-range Android" for criterion 20? | Team | Before criterion 20 is run |
