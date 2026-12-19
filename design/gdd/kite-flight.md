# Kite Flight

> **Status**: In Design
> **Author**: Faraz Akhtar + design session
> **Last Updated**: 2026-12-18
> **Last Verified**: 2026-12-18
> **Implements Pillar**: A real kite in one hand; Every cut is earned

## Summary

How each kite moves: its nose spins when the line is slack, it surges where the nose points when the line is taut, it drifts with the wind, and thumka and kanni flip let you aim it. Tension flies, slack spins, just like a real fighter kite.

> **Quick reference** — Layer: `Core` · Priority: `MVP` · Key deps: `Simulation Core, Charkhi Lever Input, Wind, String & Strain`

## Overview

Kite Flight moves every kite once per tick, from the lever, the line and the wind:

- **slack line (dheel):** the kite's nose spins round on its own, and the kite sinks and drifts downwind;
- **taut line (khench):** the kite surges in whatever direction its nose points at that moment, faster the harder you pull;
- **hold:** the nose stops spinning and the kite rides the wind on a locked line;
- **thumka:** stops the spin dead and gives a short burst along the nose;
- **kanni flip:** reverses the spin direction.

The kite can never be farther from its anchor than the line that is out. Wind lifts it more the stronger it blows.

**For players, this is the core skill.** You don't steer the kite; you choose *when* to pull. Let the line run and watch the nose sweep round; pull the moment it points where you want to go. Thumka catches the nose exactly. Climbing above a rival takes timing, not a joystick, and the height you win is what sets up upar-se. It's how a fighter kite really flies, and the audience already knows it from the terrace.

*Implementation choices are left to a future ADR.*

## Detailed Design

### Core Rules

1. **Kite state.** Each kite has a position (x, y in metres; y above the rooftop line), a velocity, and a **heading**: the direction its nose points, 0–360°. Spin direction comes from Lever Input, which flips it.
2. **Step 5, in this order, for each kite in id order:**
   1. a flip, if any (Lever Input has already toggled the spin direction);
   2. a thumka, if any;
   3. spin;
   4. target velocity;
   5. move;
   6. keep within the line;
   7. keep within the sky.
3. **Spin follows slack.** The heading turns by **200°/s × (1 − tension)** in the spin direction. A fully slack line spins at 200°/s; a taut line doesn't spin at all.
4. **Thumka.** Stops the spin and gives a burst along the nose for **0.3 s** (9 ticks): no spin, plus a burst speed *(provisional)*. A new thumka during a burst restarts it, which in practice is limited by the 1 s cooldown.
5. **Target velocity**, the sum of four parts:
   - **surge:** along the heading, at a fixed top speed *(provisional)* × `pull_strength` × tension. Wind never changes it. In hold and dheel `pull_strength` is 0, so there is no surge.
   - **drift:** downwind at a fraction of the wind at the kite. It is bounded so a slack kite never moves away faster than dheel pays out (8 m/s).
   - **lift:** upward, a fraction of the wind × tension. Only a taut line lifts a kite.
   - **sink:** a constant fall.
6. **Response.** The kite's velocity moves toward the target with a short lag *(provisional: 0.15 s)*. Kites feel light but not twitchy, and a surge carries on briefly after you let go.
7. **Within the line.** If the move takes the kite farther from its anchor than the line out, it is pulled back onto that distance, and the part of its velocity pointing away from the anchor is removed.
8. **Within the sky.**
   - x stays between the sky's edges (0–200 m) and y at or below `sky_height` (120 m).
   - y never goes below **3 m**: a sinking kite skims the rooftops and is never lost there.
   - Hitting an edge removes the velocity into that edge.
9. **Hold rides the wind.** With no surge, drift and lift carry a taut kite up and downwind along its locked line until it settles.
10. **Weak wind.** In the weakest wind (1.6 m/s, a rooftop lull), lift is smaller than sink, so a kite on hold slowly sinks. Only khench keeps it climbing. This answers Wind's open question and makes a lull the time to pull.
11. **A free kite** (its string snapped or cut) is no longer controlled. It drifts downwind at the full drift fraction, sinks, and spins slowly. Match Rules counts it lost; the kite is removed when it leaves the sky or after **5 s**.
12. **Launch.** Match Rules launches a kite 20 m (the launch line length) straight above its anchor, heading straight up, with no velocity, so the line starts taut.
13. **What other systems can read**, for each kite: position and heading on this tick and the last, velocity, state, whether a thumka burst is active, and the owner.

### States and Transitions

| State | Entered when | Exits to |
|---|---|---|
| **Flying** | Launch | Burst (thumka); Free (string removed) |
| **Burst** (0.3 s) | A thumka fires | Flying (time up); Burst again (a new thumka); Free |
| **Free** | String snapped or cut | Removed (leaves the sky, or 5 s passes) |
| **Removed** | — | — |

**Skimming** (y at the 3 m floor) is a condition, not a state: the kite is still Flying, and HUD or Rendering may show it.

### Interactions with Other Systems

| System | Gives Kite Flight | Gets from Kite Flight |
|---|---|---|
| Simulation Core | `DT`, step 5, the registry | Kite state for snapshots |
| Charkhi Lever Input | Zone, `pull_strength`, spin direction, thumka and flip events | — |
| Wind | `wind_speed` at the kite | — |
| String & Strain | Tension, direction to the anchor, line out, "string removed" | Position (previous tick for tension, current for the rope's end) |
| Pench & Cut | — | Kite positions and velocities (for slide speed and upar-se height) |
| Bot AI | — | Its own and rivals' position, heading and velocity |
| Match Rules & Modes | Launch point; anchors | Free and removed events |
| Sky & Terrace Rendering | `sky_width`, `sky_height` | Position and heading on both ticks, for drawing the blend |
| Audio | — | Thumka bursts, surge speed |

*Rows for systems without a GDD are provisional.*

## Formulas

*Angles in degrees, 0° = pointing downwind (+x), 90° = straight up. Positions in metres.*

The **heading** update is defined as:

`heading' = heading + spin_dir × SPIN_RATE × (1 − tension) × DT` (no change while a thumka burst is active)

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| spin_dir | int | +1 or −1 | Lever Input | Counter-clockwise or clockwise |
| SPIN_RATE | float | 90–360 °/s, default 200 | data file | Spin speed on a fully slack line (concept) |
| tension | float | 0–1 | String & Strain | This tick's tension |

**Output Range:** wrapped to 0–360°; at most 6.67° a tick.
**Example:** tension 0.25 → 200 × 0.75 = 150 °/s, 5° a tick.

The **target velocity** is defined as:

`v_target = SURGE_SPEED × pull_strength × tension × nose + THUMKA_BURST × burst × nose + (DRIFT_FACTOR × w, 0) + (0, LIFT_FACTOR × w × tension − SINK_SPEED)`
where `nose = (cos heading, sin heading)`, `w` = `wind_speed` at the kite, and `burst` = 1 during a thumka burst

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| SURGE_SPEED | float | 6–20 m/s, default 12 | data file | Surge at full pull on a taut line; crosses the 200 m sky in about 17 s |
| THUMKA_BURST | float | 0–12 m/s, default 6 | data file | Extra speed along the nose for 0.3 s |
| DRIFT_FACTOR | float | 0–0.5, default 0.4 | data file | Downwind drift per m/s of wind; must keep `DRIFT_FACTOR × 15` and sink under 8 m/s |
| LIFT_FACTOR | float | 0–1, default 0.6 | data file | Lift per m/s of wind on a taut line |
| SINK_SPEED | float | 0.5–5 m/s, default 2 | data file | Constant fall |

**Output Range:** at most about 33 m/s in the worst combination (full surge, burst, top-of-sky gust); a slack kite moves at most 6.3 m/s.
**Example:** mid-sky (w = 7.5), full pull, taut, nose straight up → (0, 12) + (3, 0) + (0, 4.5 − 2) = **(3, 14.5) m/s**. The same kite in a rooftop lull (w = 1.6) on hold → (0.64, 0.96 − 2) = **(0.64, −1.04)**: it sinks.

**Balance checks:**
- A slack kite moves away from its anchor at most √(6² + 2²) = 6.3 m/s, under dheel's 8 m/s, so dheel always makes the line slack. After khench → dheel the remaining surge decays in about 3 ticks (0.1 s). A thumka in dheel can make the line briefly taut, like a real jerk on the line.
- On hold, a taut kite settles where lift balances drift: about 40° above the anchor at mid-sky wind. Height from a long line costs position (far downwind) and time to reel back. A trade, not a free win; checked in playtest.
- The response blend uses no `exp`. Heading uses `sin`/`cos`, which may differ in the last digit between browsers; Simulation Core's server correction covers this. Only Wind needs bit-exact results.

The **velocity and position** update is defined as:

`v' = v + (v_target − v) × RESPONSE`; `p' = p + v' × DT`

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| RESPONSE | float | 0.1–1, default 0.22 | data file | Per-tick blend (≈ 0.15 s lag at 30 Hz); 1 = no lag |

**Output Range:** v' lies between v and v_target.
**Example:** v = (0, 12), target (3, 0) → v' = (0.66, 9.36).

The **line and sky limits** are defined as (applied in order):

`if |p' − anchor| > line_out: p' = anchor + (p' − anchor) × line_out / |p' − anchor|`, and `v' −= max(0, v'·u) × u`, with `u` the unit vector from the anchor to the kite
`x = clamp(x, 0, SKY_WIDTH)`; `y = clamp(y, FLOOR, SKY_HEIGHT)`; the velocity into a clamped edge is set to 0

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| line_out | float | 10–150 m | String & Strain | This tick's line out |
| FLOOR | float | 1–10 m, default 3 | data file | Rooftop skim height |
| SKY_WIDTH, SKY_HEIGHT | float | 200, 120 m | registry (provisional) | Sky bounds |

**Output Range:** the kite is always within line_out of its anchor and inside the sky.
**Example:** anchor (20, 0), line 50 m, kite moved to (60, 40) (56.6 m away) → pulled back to (55.4, 35.4).

## Edge Cases

- **If two kites overlap:** they pass through each other. Kites never collide; only strings interact, through Pench & Cut. Nothing distracts from string play.
- **If a flip and a thumka fire in the same tick:** the flip applies first, then the thumka. The burst stops the spin, so the new direction shows once the burst ends.
- **If a thumka fires on a fully slack line:** the burst still applies and can make the line briefly taut, like a real jerk on the line.
- **If khench points the nose at the anchor:** the kite surges toward you (12 m/s) faster than the line reels in (6 m/s), so the line goes slack and the kite starts to spin. Pulling a kite toward yourself makes it spin; players learn to pull when the nose points away or up. This is intended.
- **At launch:** the kite appears 20 m straight above its anchor (the launch line length), heading up, with no velocity. The line starts taut, so a new kite never spins on its first tick.
- **If the kite is exactly at its anchor** (distance 0): the line limit doesn't remove any velocity, since there is no "away" direction. This only happens through the fault rule below.
- **If clamping to the 3 m floor lifts a kite slightly past its line's reach:** this is allowed for one tick. String & Strain treats it as fully taut, and the next tick's line limit pulls it back.
- **If a kite reaches the top or a side of the sky:** it stops there and skims the edge; only the velocity into the edge is removed.
- **If the string is removed in step 4** (a strain snap): the kite is Free in step 5 of the same tick.
- **If a Free kite leaves the sky, or 5 s pass:** it is removed. Free kites can't be caught or re-flown (catching them, lootna, is not in the MVP).
- **If the wind changes sharply** (a lull drops in 0.75 s): the response lag smooths the change over about 0.15 s, so there is no jolt.
- **If the heading passes 360° or 0°:** it wraps around; spin and surge are unaffected.
- **If a kite's position or velocity becomes a non-number:** it is reset to 20 m above its anchor with no velocity, and a warning is logged.
- **If Solo is paused:** kites freeze with the ticks.

## Dependencies

**Kite Flight depends on:**

| System | Hard / soft | Interface |
|---|---|---|
| Simulation Core | Hard | `DT`, step 5, the registry, snapshots |
| Charkhi Lever Input | Hard | Zone, `pull_strength`, spin direction, thumka and flip events (flip first) |
| Wind | Hard | `wind_speed` at the kite |
| String & Strain | Hard | Tension, direction to the anchor, line out, string removal; `launch_line`, `sky_height` |

**The contract with String & Strain:** Kite Flight reads tension from this tick (computed in step 4 from the kite's previous position), and String & Strain reads the position Kite Flight wrote. This is the approved way of breaking the cycle (systems index, Circular Dependencies).

**Depended on by:**

| System | Hard / soft | What it needs |
|---|---|---|
| Pench & Cut | Hard | Kite positions and velocities (slide speed; upar-se height) |
| Bot AI | Hard | Position, heading, velocity of every kite |
| Match Rules & Modes | Hard | Free and removed events; it launches kites |
| Sky & Terrace Rendering | Hard | Position and heading on both ticks |
| Pickups | Hard | Kite positions (to be defined in Pickups' GDD) |
| Guided First Flight | Hard | Kite state, to check each tutorial step |
| Audio | Soft | Thumka bursts, surge speed (Kite Flight is added to Audio's dependencies in the index) |

**Bidirectional note:** Simulation Core, Lever Input, Wind and String & Strain already list Kite Flight.

## Visual/Audio Requirements

- **The kite sprite rotates to its heading.** Sprites are rendered with `/blender-sprites`, two-tone patang patterns readable at 48 px, drawn blended between ticks.
- **The tail streams opposite the kite's velocity** and flutters faster as it spins, so a spinning kite reads as spinning even when small.
- **Thumka:** a quick forward lunge with a short squash of the sprite; a soft *thup* of the line.
- **Surge:** a faint speed streak behind the kite above about 8 m/s.
- **Skimming the rooftops:** a small dust puff and paper rustle.
- **Free kite:** it tumbles, the tail goes limp, and it drifts away downwind.

## Game Feel

- **The nose sweeps visibly:** at 200°/s a full turn takes 1.8 s, slow enough to time a pull and fast enough to aim quickly.
- **Pulling answers within 0.15 s** (the response lag) on top of the next tick, so the surge feels immediate but has weight.
- **Thumka catches the nose on the tick it fires;** no wind-up.
- **Mistakes are recoverable:** sinking to the rooftops costs height and time, never the kite.
- **Playtest questions:** can a first-timer aim the kite with spin-and-pull within the 60-second guided flight? Does pulling toward yourself and getting a spin feel natural or broken?

## UI Requirements

No screen of its own. HUD may mark your kite with a small ring when it is off-screen or skimming (HUD GDD).

## Cross-References

| Document | What this GDD relies on |
|---|---|
| `design/gdd/game-concept.md` | Spin 200°/s when slack, surge when taut, drift, thumka burst 0.3 s, kanni flip, fighting for height |
| `design/gdd/simulation-core.md` | Step 5; server correction covers `sin`/`cos` differences |
| `design/gdd/charkhi-lever-input.md` | `pull_strength`, spin direction, thumka and flip events, flip before thumka |
| `design/gdd/wind.md` | `wind_speed` at the kite; the 1.6 m/s minimum (answered here: a kite on hold sinks; khench climbs) |
| `design/gdd/string-and-strain.md` | Tension, line out, launch line 20 m, 8 m/s dheel (this GDD keeps slack drift under it) |
| Pench & Cut GDD *(not yet written)* | Reads positions and velocities; height for upar-se |
| Match Rules & Modes GDD *(not yet written)* | Launches kites; counts free kites as lost |

## Acceptance Criteria

*Tags: **[Unit]** Vitest, **[Integ]** headless run. A "wind stub" gives the same wind everywhere.*

**Heading and thumka**

1. **[Unit]** **GIVEN** heading 0°, spin +1, **WHEN** 30 ticks run at tension 0, 0.25 and 1, **THEN** heading is 200°, 150° and 0° (±0.01).
2. **[Unit]** **GIVEN** a thumka at tick T with tension 0, **WHEN** ticks T to T+8 run, **THEN** heading doesn't change and the target velocity includes 6 m/s along the nose; at T+9 spin and the normal target resume.
3. **[Unit]** **GIVEN** a flip and a thumka in the same tick, **WHEN** the burst ends, **THEN** the kite spins in the new direction.

**Velocity and limits**

4. **[Unit]** **GIVEN** wind stub 7.5 m/s, full pull, tension 1, heading 90°, **WHEN** the target is computed, **THEN** it is (3, 14.5). **GIVEN** wind stub 1.6, hold, tension 1, **THEN** it is (0.64, −1.04).
5. **[Unit]** **GIVEN** v = (0, 12) and target (3, 0), **WHEN** one tick runs, **THEN** v' is (0.66, 9.36).
6. **[Unit]** **GIVEN** anchor (20, 0), line 50 m and a move to (60, 40) with v = (5, 0), **WHEN** limits apply, **THEN** the kite is at (55.36, 35.36) and v is (2.5, −2.5) (±0.01).
7. **[Unit]** **GIVEN** a move to y = 1 with vy = −3, and a move to x = 205, **WHEN** limits apply, **THEN** y = 3 with vy = 0, and x = 200.
8. **[Unit]** **GIVEN** a slack kite (tension 0, dheel) in random winds of 1.6–15 m/s for 10 minutes, **WHEN** it is measured from the 4th tick after dheel starts, **THEN** it never moves away from its anchor faster than 6.4 m/s.
9. **[Unit] (cross-system)** **GIVEN** a taut kite 45° above its anchor at full pull, heading up, wind stub 7.5, **WHEN** the lever goes to dheel with String & Strain's 8 m/s pay-out, **THEN** tension is below 0.5 within 0.5 s and 0 within 1 s, and the kite is spinning.

**Hold, weak wind, khench toward the anchor**

10. **[Unit]** **GIVEN** wind stub 7.5, hold, line 60 m and a taut kite, **WHEN** 10 s run, **THEN** it settles at 40° (±5°) above its anchor, downwind.
11. **[Unit]** **GIVEN** wind stub 1.6, hold and a taut kite at 50 m height, **WHEN** 60 s run, **THEN** its height falls every second until it reaches 3 m, and never goes below 3 m.
12. **[Unit] (cross-system)** **GIVEN** khench at full pull with the nose pointing at the anchor, **WHEN** 0.5 s run, **THEN** tension has dropped below 1 and the heading has started to turn.

**Launch, free kites, robustness**

13. **[Unit] (cross-system)** **GIVEN** a launch, **WHEN** the first tick runs, **THEN** the kite is 20 m above its anchor, heading 90°, velocity 0, and tension is 1 (no spin).
14. **[Unit]** **GIVEN** a string removed in step 4 of tick N, **WHEN** step 5 of tick N runs, **THEN** the kite is Free and ignores the lever. It is removed on leaving the sky, or at tick N+150 at the latest.
15. **[Unit]** **GIVEN** two kites at the same position, **WHEN** 30 ticks run, **THEN** each moves exactly as it would alone.
16. **[Unit]** **GIVEN** a non-number injected into a kite's position, **WHEN** step 5 runs, **THEN** the kite is reset 20 m above its anchor with no velocity, and one warning is logged.
17. **[Unit]** **GIVEN** heading 358° spinning +6.67° a tick, **WHEN** one tick runs, **THEN** heading is 4.67°.
18. **[Unit]** **GIVEN** a flying kite, **WHEN** its readable state is listed, **THEN** it has position and heading on both ticks, velocity, state, burst flag and owner.
19. **[Integ]** **GIVEN** 6 kites, **WHEN** the Node server runs 60 s, **THEN** Kite Flight's share of a tick has a median ≤ 0.1 ms.

*Whether the spin-and-pull feels good on a phone is the concept's main prototype question, a playtest rather than a criterion.*

## Open Questions

| # | Question | Owner | Resolve by |
|---|---|---|---|
| 1 | Does spin-and-pull feel good on a phone? (The concept's main risk.) | Flight + lever prototype | Sat 19 Dec |
| 2 | Are 12 m/s surge and 200°/s spin the right pair, so the nose can be timed? | Prototype | Sat 19 Dec |
| 3 | Does hold on a long line give height too cheaply? | Playtest with bots | Sat 19 Dec |
| 4 | Should free kites be catchable (lootna) after the MVP? | Full Vision backlog | After the hackathon |
