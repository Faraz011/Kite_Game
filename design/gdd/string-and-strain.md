# String & Strain

> **Status**: In Design
> **Author**: Faraz Akhtar + design session
> **Last Updated**: 2026-12-18
> **Last Verified**: 2026-12-18
> **Implements Pillar**: A real kite in one hand; Read the other string; Every cut is earned

## Summary

The kite's line, from charkhi to kite: how much is paid out, whether it is taut or slack, how it sags in the wind, and the strain that snaps your own string if you pull too hard for too long. It is the tension Kite Flight flies by, and the rope Pench & Cut saws across.

> **Quick reference** — Layer: `Core` · Priority: `MVP` · Key deps: `Simulation Core, Charkhi Lever Input, Wind`

## Overview

String & Strain models each kite's line as a rope of about 12 points between the terrace and the kite, on every tick:

- **the charkhi** holds 150 m of line. Khench reels line in, hold locks it, dheel lets it run out;
- **tension** comes from how much line is out compared with the distance to the kite. A line shorter than that distance is taut and pulls; a longer one is slack;
- **the rope's shape** sags under gravity and bows downwind;
- **strain** builds while you pull against the wind and eases when you stop. At 100% your own string snaps and the kite is lost.

Kite Flight reads the tension to decide whether the kite surges or spins. Pench & Cut reads the rope's points and how fast each line moves to decide who out-slides whom. Health and damage from crossings belong to Pench & Cut, not here.

**For players,** the string *is* the controller. They watch their own line go tight as the kite surges, slacken as it spins, and turn red as strain climbs. They read a rival's the same way: taut and red means khench, sagging means dheel. Strain is the price of pulling: khench is strong but can't be held forever, especially high up in a gust. Without this system the lever would just be a throttle, and nothing would stop a player from pulling non-stop.

*Implementation choices (rope solver method, number of passes) are left to a future ADR.*

## Detailed Design

### Core Rules

1. **One string per kite.** It runs from the owner's **anchor** on their terrace (placed by Match Rules) to their kite. A new kite launches with **20 m** of line out *(provisional)*.
2. **The charkhi** holds **150 m**. Line out never goes above 150 m or below **10 m**.
3. **Line moves in step 4, by zone** (from Lever Input):
   - **dheel:** pays out at a fixed **8 m/s** *(provisional)*, faster than the kite can take it, so the line goes slack;
   - **hold:** locked; no change;
   - **khench:** reels in at **6 m/s × `pull_strength`** *(provisional)*.

   **`line_speed`** is this tick's change in line out per second: positive when paying out, negative when reeling in, 0 when locked. Pench & Cut uses it for slide speed.
4. **Tension, step 4.** `slack` = line out − distance from anchor to kite, using the kite's position from the *previous* tick (Simulation Core rule).
   - Tension is **1** (taut) when slack ≤ 0.
   - It falls evenly to **0** across a **3 m** slack band.

   String & Strain gives Kite Flight the tension, the direction from kite to anchor, and the line out. Kite Flight never lets the kite get farther from the anchor than the line out.
5. **Strain, step 4,** from 0 to the strain cap (100 × the manjha multiplier, 1.0 by default):
   - **khench** builds it, scaled by pull × tension × wind at the kite. Reeling in a slack line builds none.
   - **hold** eases it slowly;
   - **dheel** eases it quickly;
   - **each thumka** adds **8** at once.
6. **Warning and snap.**
   - From **80%** of the cap the string is in **Warning**: Rendering colours it red and shakes it; HUD warns.
   - The tick strain reaches the cap, the string **snaps**. It is removed at the end of the step, the kite flies free, and an event `snapped(kite, cause: strain)` goes to Match Rules.
   - No grace period: the warning *is* the grace.
7. **Rope shape, step 6.**
   - 12 points: the anchor, 10 free points, and the kite end. The ends are pinned at the anchor and the kite's *current* position.
   - The free points fall under gravity and are pushed downwind by `wind_speed` at their own height. A few constraint passes per tick *(provisional: 4)* keep each segment at line out ÷ 11.
   - The rope's shape is for drawing and for Pench & Cut's crossings only. It never feeds back into tension.
8. **What other systems can read**, for each string: owner, line out, line left (150 − line out), `line_speed`, tension and its direction, strain and the cap, state, and the 12 points now and on the previous tick (for blending).
9. **Removal by a cut.** When Pench & Cut decides a string is cut, it tells String & Strain, which removes the string at the end of that step, the same as a snap but with `cause: cut`. String & Strain never decides cuts.
10. **Same rules for everyone.** Bots and players use the same rules. Manjha Loadouts may change only the strain-cap multiplier here; slide and damage multipliers belong to Pench & Cut.

### States and Transitions

| State | Entered when | Exits to |
|---|---|---|
| **Attached: Calm** | Kite launches; strain falls below 80% | Warning (strain ≥ 80%); Removed |
| **Attached: Warning** | Strain ≥ 80% of cap | Calm (< 80%); Snapped (≥ cap) |
| **Snapped** | Strain ≥ cap | Removed at the end of the step |
| **Cut** | Pench & Cut says so | Removed at the end of the step |
| **Removed** | — | — (the next kite gets a new string with a new id) |

**Line sub-states** (any Attached state):
- **Paying out**, **Locked** and **Reeling in** follow the zone.
- At 150 m the charkhi is **Empty** and dheel acts as hold.
- At 10 m the line is **Short** and khench stops reeling but still builds strain.

### Interactions with Other Systems

| System | Gives String & Strain | Gets from String & Strain |
|---|---|---|
| Simulation Core | `DT`, steps 4 and 6, the registry, the kite's previous-tick position | — |
| Charkhi Lever Input | Zone, `pull_strength`, thumka events | — |
| Wind | `wind_speed` at the kite and at each rope point | — |
| Kite Flight | Kite position (previous tick for tension, current for the rope end) | Tension, its direction, line out |
| Pench & Cut | "This string is cut" | Rope points, `line_speed`, tension |
| Manjha Loadouts | Strain-cap multiplier (default 1.0) | — |
| Match Rules & Modes | Anchor positions; "launch a kite" | `snapped` and `removed` events |
| Bot AI | — | Its own and rivals' strain, tension, line out |
| Sky & Terrace Rendering | — | Rope points (both ticks), strain state for colour |
| HUD | — | Strain, line left |
| Audio | — | `line_speed` (charkhi sound), snap events |

*Rows for systems without a GDD are provisional.*

## Formulas

*Coordinates: x in metres, increasing downwind (to the right); y in metres above the rooftop line. Wind's height is `h = y / SKY_HEIGHT`.*

The **line_out** update is defined as (step 4):

`line_out' = clamp(line_out + rate × DT, LINE_MIN, LINE_MAX)`, where rate = `+DHEEL_RATE` (dheel), `0` (hold), `−REEL_MAX × pull_strength` (khench)
`line_speed = (line_out' − line_out) / DT`

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| DHEEL_RATE | float | 4–12 m/s, default 8 | data file | Pay-out speed in dheel |
| REEL_MAX | float | 3–10 m/s, default 6 | data file | Reel-in speed at full pull |
| pull_strength | float | 0 or 0.21–1.0 | Lever Input | Pull strength |
| LINE_MIN, LINE_MAX | float | 10 m and 150 m | data file | Shortest line and charkhi capacity |

**Output Range:** line_out 10–150 m; line_speed −6 to +8 m/s (0 when clamped).
**Example:** khench with pull 0.61 → −3.66 m/s, −0.122 m a tick. Dheel at 149.9 m → 150 m, and line_speed 3 m/s on that tick only, then 0.

The **tension** formula is defined as:

`slack = line_out − distance(anchor, kite_prev)`; `tension = clamp(1 − slack / SLACK_BAND, 0, 1)`

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| kite_prev | point | in the sky | Kite Flight, previous tick | Kite position |
| SLACK_BAND | float | 0.5–8 m, default 3 | data file | Slack over which tension fades from 1 to 0 |

**Output Range:** 0 to 1. Negative slack (the kite a little past the line's reach for one tick) gives 1.
**Example:** line 60 m, kite 58.5 m away → slack 1.5 → tension **0.5**.

The **strain** update is defined as (step 4, after line and tension):

`Δ = STRAIN_RATE × pull_strength × tension × (wind_at_kite / BASE_WIND) × DT` (khench); `−HOLD_RECOVER × DT` (hold); `−DHEEL_RECOVER × DT` (dheel)
`strain' = clamp(strain + Δ + THUMKA_STRAIN × thumka, 0, CAP)`, where `CAP = 100 × strain_cap_mult`
Then **Warning** if `strain' ≥ 0.8 × CAP`, and **Snapped** if `strain' ≥ CAP`

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| STRAIN_RATE | float | 10–40 /s, default 20 | data file | Strain per second at full pull, tension 1, base wind. Full pull snaps after 5 s at the rooftops, 3.3 s mid-sky, 1.7 s at the top in the strongest gust. |
| wind_at_kite | float | 1.6–15 m/s | Wind | `wind_speed` at the kite's previous-tick position |
| BASE_WIND | float | 5 m/s | registry (Wind) | Base wind |
| HOLD_RECOVER | float | 0–30 /s, default 10 | data file | Recovery in hold |
| DHEEL_RECOVER | float | 10–60 /s, default 30 | data file | Recovery in dheel |
| THUMKA_STRAIN | float | 0–20, default 8 | data file | Strain per thumka (concept) |
| thumka | 0 or 1 | — | Lever Input | Thumka fired this tick |
| strain_cap_mult | float | 0.8–1.5, default 1.0 | Manjha Loadouts | Mota is 1.2 |

**Output Range:** strain 0 to CAP. The largest rise in one tick is 2 (full pull in 15 m/s wind) plus 8 for a thumka, so 10.
**Example:** khench pull 0.61, tension 1, wind 7.5 m/s → 20 × 0.61 × 1.5 = 18.3/s, so from 50 to 80 (Warning) takes 1.6 s.

**Balance check:** at mid-sky and full pull (30/s), alternating khench and hold sustains pulling 25% of the time; khench and dheel, 50%, but each dheel pays out line at 8 m/s, giving ground away. Thumka at its 1 s cooldown adds 8/s, a net −2/s in hold, so it cannot snap a string on its own.

The **rope** step is defined as (step 6, one pass of motion, then `ROPE_PASSES` constraint passes):

`p' = p + (p − p_prev) × ROPE_DAMPING + (WIND_DRAG × wind_speed(p.x, p.y / SKY_HEIGHT), −ROPE_GRAVITY) × DT²`, for the 10 free points
Constraint pass: each segment's two ends move toward or apart from each other to restore `seg_len = line_out / 11`. Pinned ends (anchor, kite) don't move. After the passes, any free point below the rooftop line is set to y = 0.

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| ROPE_GRAVITY | float | 1–10 m/s², default 4 | data file | Sag; lighter than real gravity, tuned for the look |
| WIND_DRAG | float | 0–1 /s, default 0.3 | data file | How much wind bows the rope downwind |
| ROPE_DAMPING | float | 0.9–1.0, default 0.98 | data file | Fraction of motion kept per tick (stability) |
| ROPE_PASSES | int | 2–12, default 4 | data file | Constraint passes per tick (Simulation Core's open question) |
| SKY_HEIGHT | float | provisional 120 m | Sky & Terrace Rendering | Top of the sky above the rooftop line |

**Output Range:** 12 points; the rope is never longer than line_out and never shorter than the straight line between its ends.
**Example:** line_out 60 m → segment 5.45 m. Anchor at (20, 0) and kite at (70, 40) are 64 m apart, so the rope is drawn straight (taut).

## Edge Cases

- **If strain snaps a string while it is crossing a rival's:** the rival gets the cut ("cut by baiting an over-pull"), because baiting an over-pull is one of the concept's named tactics. String & Strain only reports `snapped(kite, cause: strain)`. Strain is step 4 and Pench & Cut is step 7, so a snapped string is gone before Pench & Cut runs that tick. **Requirement for Pench & Cut and Match Rules:** credit a strain snap to the rival whose string crossed the snapped one on the previous tick.
- **If the lever is in dheel with the charkhi empty (150 m):** the line locks as in hold; strain recovers at the hold rate, and the line goes taut, so the kite surges. Running out of line has a cost.
- **If khench runs at the 10 m minimum:** no more reeling; `line_speed` is 0, and strain still builds while the line is taut.
- **If the kite is past the line's reach for a tick** (its previous position is farther than line out): tension is 1, and Kite Flight pulls the kite back within reach on its step.
- **If the kite is exactly at the anchor** (distance 0, only at launch): the direction from kite to anchor is taken as straight down, and tension follows the slack formula as usual.
- **At launch:** line out 20 m; the rope starts as a straight line from anchor to kite with no motion; strain 0; state Calm.
- **If strain lands exactly on 80% or 100% of the cap:** 80% counts as Warning and 100% snaps (both `≥`).
- **If a thumka pushes strain past the cap** (95 + 8): strain is clamped to the cap and the string snaps that tick.
- **If a controller sends no input for 0.5 s:** Simulation Core moves its lever to the hold notch, strain recovers at 10/s, and a dropped player never snaps from being away.
- **If the rope solver goes unstable** (a non-number, or any segment longer than twice its length after the passes): that string's rope is reset to a straight line between its ends and a warning is logged. Tension and strain are unaffected, since they never read the rope.
- **If a manjha's strain-cap multiplier is set:** it is fixed when the kite launches and can't change mid-flight.
- **If Pench & Cut cuts a string in the same tick it would have reached Warning:** the cut is applied at the end of step 7. Warning was already shown for that one tick, which is harmless.
- **If a very slack rope would sag below the rooftop line:** free points never go below y = 0; they rest on the rooftops, as real line does.
- **In a lull** (wind × 0.32 at the rooftops): khench builds strain at a third of the base rate. That makes a lull the safe moment to pull hard, as the Wind design intends.

## Dependencies

**String & Strain depends on:**

| System | Hard / soft | Interface |
|---|---|---|
| Simulation Core | Hard | `DT`, steps 4 and 6, the registry, the kite's previous-tick position |
| Charkhi Lever Input | Hard | Zone, `pull_strength`, thumka events |
| Wind | Hard | `wind_speed` at the kite and at each rope point; `base_wind` |
| Manjha Loadouts | Soft | Strain-cap multiplier; 1.0 when absent, as in the MVP |

**The contract with Kite Flight** is not a design dependency. String & Strain reads the kite's position through Simulation Core's registry, and Kite Flight reads tension, its direction and line out. This is the approved way of breaking the cycle (systems index, Circular Dependencies).

**Depended on by:**

| System | Hard / soft | What it needs |
|---|---|---|
| Kite Flight | Hard | Tension, its direction, line out (to keep the kite in reach) |
| Pench & Cut | Hard | Rope points, `line_speed`, tension; it sends "cut" back, and must credit a strain snap to the rival who crossed it on the previous tick |
| Bot AI | Hard | Strain, tension, line out, for itself and rivals |
| Match Rules & Modes | Hard | `snapped` and `removed` events; gives anchors and launches |
| Sky & Terrace Rendering | Hard | Rope points (both ticks), strain state; provides `sky_height` |
| Cut Moment & Tells | Hard | Snap events, strain state |
| HUD | Hard | Strain, line left |
| Manjha Loadouts | Hard | Applies the strain-cap multiplier here |
| Pickups | Hard | (To be defined in Pickups' GDD) |
| Audio | Soft | `line_speed`, snap events |

**Bidirectional note:** Simulation Core, Lever Input and Wind already list String & Strain, and the systems index has every link above. The constant `sky_height` (provisional 120 m) is registered and owned here until Sky & Terrace Rendering takes it over.

## Visual/Audio Requirements

- **Every string is a thin line in its owner's kite colour,** drawn blended between ticks. Per the art direction, strings are the brightest, highest-contrast things on screen.
- **Taut** lines are drawn straight and slightly brighter; **slack** lines show their sag.
- **Warning (≥ 80%):** the string turns red (red is reserved for strain) and trembles, harder as strain nears the cap.
- **Snap:** the string whips back toward the anchor and falls onto the rooftops. A sharp *tunk* plays, and the kite flies free.
- **Sound:**
  - the charkhi whirrs with its pitch following how fast the line moves; a fast dheel gives the familiar sound of a charkhi spinning out;
  - a creak rises above 80% strain.

## Game Feel

- **The line answers the lever on the next tick** (Simulation Core: ≤ 50 ms).
- **Warning gives a window before the snap.** At mid-sky with a full pull, Warning comes 0.67 s before the snap. In the strongest top-of-sky gust it is only 0.33 s (see Open Questions).
- **Dheel vents fast:** from Warning back down to 50% in 1 s.
- **A slack line visibly sags before the kite starts to spin,** so the spin never feels random.
- **Playtest questions:** does a full pull feel strong but limited? Can players tell a rival's khench from their dheel at a glance, on a phone?

## UI Requirements

HUD shows, near the lever:

- a **strain meter** with a mark at 80%;
- a **line-left gauge**, drawn as the charkhi's remaining line.

Both are specified in the HUD GDD; this system only provides the values.

## Cross-References

| Document | What this GDD relies on |
|---|---|
| `design/gdd/game-concept.md` | 150 m charkhi, ~12-point rope, strain from pull × wind, thumka +8; the concept's 25%/s guess, lowered to 20%/s |
| `design/gdd/simulation-core.md` | Steps 4 and 6; tension from the previous-tick kite position (Core Rule 2); rope stability open question |
| `design/gdd/charkhi-lever-input.md` | Zones, `pull_strength` (0.21–1.0), thumka events |
| `design/gdd/wind.md` | `wind_speed` at any point, `base_wind` 5 m/s, cap 15 m/s, lulls |
| `design/gdd/systems-index.md`, Circular Dependencies | The approved String ↔ Kite Flight contract |
| Kite Flight GDD *(not yet written)* | Keeps the kite within line out; surges or spins by tension |
| Pench & Cut GDD *(not yet written)* | Sends "cut"; credits strain snaps to the rival who crossed |
| Sky & Terrace Rendering GDD *(not yet written)* | Takes over `sky_height`; draws strings |

## Acceptance Criteria

*Tags: **[Unit]** Vitest, **[Integ]** headless run, **[Device]** a real phone. DT = 1/30 s.*

**Line and tension**

1. **[Unit]** **GIVEN** line out 60 m in khench with pull 0.61, **WHEN** one tick runs, **THEN** line out is 59.878 m (±0.001) and `line_speed` is −3.66 m/s.
2. **[Unit]** **GIVEN** line out 149.9 m in dheel, **WHEN** two ticks run, **THEN** line out is 150 m after the first, with `line_speed` 3.0 then 0.
3. **[Unit]** **GIVEN** line out 10 m in khench with pull 1.0 and a taut line, **WHEN** 30 ticks run, **THEN** line out stays 10 m, `line_speed` is 0, and strain still rises.
4. **[Unit]** **GIVEN** line out 60 m, **WHEN** the kite's previous position is 61, 60, 58.5 and 57 m from the anchor, **THEN** tension is 1, 1, 0.5 and 0.
5. **[Unit] (cross-system)** **GIVEN** a kite that moves during tick N, **WHEN** tension is computed in tick N+1, **THEN** it uses the kite's position at the end of tick N.

**Strain**

6. **[Unit]** **GIVEN** strain 0, khench pull 1.0, tension 1 and wind 5 m/s, **WHEN** 30 ticks run, **THEN** strain is 20 (±0.01).
7. **[Unit]** **GIVEN** strain 0, full pull, tension 1 and wind 7.5 m/s, **WHEN** ticks run, **THEN** Warning starts on tick 80 (±1) and the string snaps on tick 100 (±1).
8. **[Unit]** **GIVEN** strain 50, **WHEN** 30 ticks run in hold, and separately in dheel, **THEN** strain is 40 and 20.
9. **[Unit]** **GIVEN** khench with tension 0 (reeling in slack), **WHEN** 30 ticks run, **THEN** strain doesn't change.
10. **[Unit]** **GIVEN** strain 95, **WHEN** a thumka fires, **THEN** strain is 100 and the string snaps that tick. **GIVEN** strain 50 in hold with a thumka every 30 ticks, **WHEN** 300 ticks run, **THEN** strain is 30 (±1).
11. **[Unit]** **GIVEN** strain-cap multiplier 1.2, **WHEN** strain rises, **THEN** Warning starts at 96 and the snap at 120. **GIVEN** strain exactly 80 with multiplier 1.0, **THEN** the state is Warning.
12. **[Unit]** **GIVEN** the charkhi at 150 m in dheel with strain 50, **WHEN** 30 ticks run, **THEN** line out stays 150 m, strain is 40 (the hold rate), and the line becomes taut once the kite moves away.

**Snap, cut and launch**

13. **[Unit] (cross-system)** **GIVEN** a string that snaps in step 4 of tick N while it crossed a rival's string in tick N−1, **WHEN** tick N finishes, **THEN** `snapped(kite, cause: strain)` was emitted once, Pench & Cut never saw the string in step 7, and the cut is credited to the rival.
14. **[Unit]** **GIVEN** Pench & Cut marks a string cut in step 7, **WHEN** the step ends, **THEN** the string is removed with `cause: cut`, and the next kite's string gets a new id.
15. **[Unit]** **GIVEN** a new kite, **WHEN** it launches, **THEN** line out is 20 m, strain 0, the state Calm, and the 12 points lie on the straight line from anchor to kite.

**Rope**

16. **[Unit]** **GIVEN** ends at (0, 0) and (60, 40) (72.1 m apart):
    - **WHEN** line out is 60 m (taut) and 30 ticks run, **THEN** every point lies within 0.5 m of the straight line between the ends;
    - **WHEN** line out is 100 m with no wind and 90 ticks run, **THEN** the lowest free point is at least 5 m below that line, and the rope's total length is within 5% of 100 m;
    - **WHEN** line out is 150 m (deep sag), **THEN** no point is ever below y = 0 (the rooftop line).
17. **[Unit]** **GIVEN** the slack rope from criterion 16, **WHEN** wind is 10 m/s instead of 0, **THEN** its middle point is further downwind (larger x) than with no wind.
18. **[Unit]** **GIVEN** a rope with a non-number injected into one point, **WHEN** step 6 runs, **THEN** the rope is reset to a straight line, one warning is logged, and tension and strain equal those of a run without the fault.

**Contract and robustness**

19. **[Unit]** **GIVEN** an attached string, **WHEN** its readable state is listed, **THEN** it has owner, line out, line left, `line_speed`, tension and its direction, strain, the cap, state, and 12 points for this tick and the previous one.
20. **[Integ]** **GIVEN** a player at strain 90 in khench whose input stops, **WHEN** 2 s pass, **THEN** the string hasn't snapped and strain is falling (the lever is at the hold notch).
21. **[Integ]** **GIVEN** 6 strings with 4 constraint passes, **WHEN** the Node server runs 60 s, **THEN** String & Strain's share of a tick has a median ≤ 0.3 ms, inside Simulation Core's 2 ms.

*Whether 3.3 s of full pull at mid-sky feels right, and whether a sagging rope reads clearly on a phone, are playtest questions, not criteria.*

## Open Questions

| # | Question | Owner | Resolve by |
|---|---|---|---|
| 1 | Is a 0.33 s Warning window enough at the top of the sky in a gust, or should Warning start earlier when strain is rising fast? | Prototype playtest | Sat 19 Dec |
| 2 | Is the rope stable with 4 passes at 30 Hz? (Answers Simulation Core's open question 3.) | String prototype | Sat 19 Dec |
| 3 | Does an 8 m/s dheel always out-run the kite, so the line really goes slack? | Kite Flight design | Sat 19 Dec |
| 4 | Is the sky 120 m high? | Sky & Terrace Rendering design | Sat 19 Dec |
| 5 | Is 20 m the right launch length, and where is each anchor? | Match Rules & Modes design | Sat 19 Dec |
