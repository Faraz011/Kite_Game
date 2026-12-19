# Pench & Cut

> **Status**: In Design
> **Author**: Faraz Akhtar + design session
> **Last Updated**: 2026-12-18
> **Last Verified**: 2026-12-18
> **Implements Pillar**: Every cut is earned; Read the other string

## Summary

The pench: when two strings cross, the one sliding faster saws through the other. Khench, dheel, upar-se, ragad, lapet and chhutkara are all ways of winning or escaping that one contest, and the first string to run out of health is cut.

> **Quick reference** — Layer: `Feature` · Priority: `MVP` · Key deps: `Simulation Core, String & Strain, Kite Flight`

## Overview

A pench starts the moment your string crosses a rival's. From then on, every tick, the string that is **sliding faster** at the crossing damages the slower one:

- **khench:** reel in hard while your taut line drags across theirs;
- **dheel:** let your line run out fast across theirs, free of strain;
- **upar-se:** cross from above, with a higher kite, for extra bite;
- **ragad:** saw back and forth, pull and release in rhythm, for extra bite;
- **lapet:** wrap so your strings cross more than once, each crossing sawing separately;
- **chhutkara:** break away when you're losing, until the strings no longer touch.

Each string has health, shown as a bar at the crossing. At zero it's cut: the kite flies free, and the cut goes to whoever was sawing. The whole contest happens inside the shared simulation, so the server decides every cut and every screen agrees.

**For players,** this is the fight they came for: read the rival's string, pick the counter, and feel the moment it gives. A taut red string means they're pulling, so match it or out-last their strain; a sagging string means dheel, so out-pull it or climb above it. No dice and no hidden numbers, just two strings and whoever slides faster. When it parts, the street shouts "Bo-kaata!".

## Detailed Design

### Core Rules

1. **Finding crossings, step 7.**
   - For every pair of strings with different owners, each of one string's 11 segments is tested against each of the other's, on this tick's rope (step 6).
   - Every intersection is a **crossing**.
   - Crossings below **3 m** (strings lying on the rooftops) don't count.
   - Crossings of the same pair within 3 m of each other along either string count as one.
2. **A pench** is a pair of strings with at least one crossing.
   - It starts on the first tick they cross.
   - It is **Separating** once they stop crossing, and ends after **0.5 s** without a crossing. If they cross again within that time, it is the same pench.
3. **Slide speed,** per string per tick, from the state at the start of the step:
   `slide = (|line_speed| + drag × kite speed × tension) × slide multiplier`
   - A slack line's kite adds nothing, so dheel slides at its pay-out speed.
   - A full khench slides about 12 m/s.
   - The slide multiplier comes from Manjha Loadouts (Chikna 1.25; default 1).
4. **At each crossing, the faster string damages the slower one.** Damage grows with the difference in slide speed, scaled by:
   - the attacker's manjha damage multiplier;
   - **upar-se:** × 1.25 if the attacker's kite is at least 5 m higher than the victim's;
   - the attacker's **ragad** bonus.

   A difference under **0.5 m/s** deals no damage, so evenly matched strings don't jitter. **The faster string never takes damage.**
5. **Lapet.** Each crossing between the same pair deals its own damage, up to **3 crossings** per pair, so wrapping a rival's string pays off within limits.
6. **Ragad** *(Vertical Slice)*.
   - While in a pench, a string earns a **ragad stack** each time its `line_speed` changes direction (reel in ↔ pay out), at least 0.25 s after its last reversal.
   - Up to 3 stacks; each adds +15% damage.
   - All stacks drop after 1 s without a reversal.
7. **Health.**
   - Each string starts with **100 × the manjha health multiplier** (Bareilly 0.8, Mota 1.3) when its kite launches.
   - For **2 s** after launch a string neither deals nor takes damage (launch protection).
   - Health **never heals**. Escaping saves the kite, not the string.
   - No other system may change health. **Only string play cuts** (Pillar 1).
8. **The cut.**
   - All damage in a step is computed from the state at its start, then applied together. Within one pair only the slower string takes damage, so two strings never cut each other; two can still be lost in one tick in a three-way fight (A cuts B while C cuts A).
   - A string at 0 health is cut: Pench & Cut tells String & Strain (`cause: cut`), and the cut is credited to the string that dealt the most damage to it in that pench.
9. **Over-pull credit** (String & Strain's requirement). When String & Strain reports a strain snap, the cut is credited to the rival whose string crossed the snapped one on the previous tick. If there were several, it goes to the one that dealt it the most damage in the pench, then to the lowest id.
10. **Chhutkara** isn't a move; it's the result of breaking contact. A pench that ends with the losing string still attached is recorded as an **escape** (`chhutkara`) for that string.
11. **Naming the winning strategy.** Each cut records how it was won, from the attacker's last 1 s:
    - **khench** (reeling in) or **dheel** (paying out);
    - plus **"from above"** if upar-se applied, **ragad** if it had 2 or more stacks, and **lapet** if 2 or more crossings;
    - a strain snap is recorded as **"baiting an over-pull"**.

    Match Rules shows it, for example "Cut by dheel from above".
12. **What other systems can read:**
    - the active crossings (point, the two strings, who is winning, damage per second);
    - each string's health and maximum;
    - pench events: start, separating, end, escape, cut (with credit and the strategy name).

### States and Transitions

| Pench (per pair of strings) | Entered when | Exits to |
|---|---|---|
| **None** | — | Engaged (first crossing) |
| **Engaged** | ≥ 1 crossing this tick | Separating (no crossing); Over (a string is cut or removed) |
| **Separating** (≤ 0.5 s) | No crossing | Engaged (crossing again); Over (0.5 s passed: escape recorded if the losing string survives) |
| **Over** | — | — |

**String health:** Full (100%) → Damaged → Cut (0). It never goes back up.

### Interactions with Other Systems

| System | Gives Pench & Cut | Gets from Pench & Cut |
|---|---|---|
| Simulation Core | `DT`, step 7, the registry, start-of-step state | — |
| String & Strain | Rope points, `line_speed`, tension, `snapped` events | "Cut this string" |
| Kite Flight | Kite positions (height) and speeds | — |
| Manjha Loadouts | Damage, health and slide multipliers (default 1) | — |
| Match Rules & Modes | — | Cut events with credit and strategy name; escapes |
| Bot AI | — | Crossings, who's winning, health |
| Cut Moment & Tells | — | Cut and escape events, crossing points, who's winning |
| HUD | — | Health of both strings at each crossing |
| Audio | — | Crossings (zip intensity), cuts |
| Pickups | — | Must never change health or cut (Pillar 1) |

*Rows for systems without a GDD are provisional.*

## Formulas

The **slide speed** formula is defined as (per string, start-of-step state):

`slide = (|line_speed| + DRAG × |v_kite| × tension) × slide_mult`

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| line_speed | float | −6 to +8 m/s | String & Strain | Reeling in (−) or paying out (+) |
| v_kite | float | 0–33 m/s | Kite Flight | Kite speed |
| tension | float | 0–1 | String & Strain | Tension |
| DRAG | float | 0–1, default 0.5 | data file | How much a taut, moving kite rubs its string |
| slide_mult | float | 1–1.5, default 1 | Manjha Loadouts | Chikna 1.25 |

**Output Range:** 0 to about 28 m/s (the extreme); typically 2 (hold) to 13 (full khench).
**Example:** full khench (line −6, kite 12 m/s, tension 1) → 6 + 6 = **12**. Dheel (line +8, tension 0) → **8**.

The **crossing damage** formula is defined as (per crossing, per tick, to the slower string):

`dmg = DAMAGE_RATE × (slide_fast − slide_slow) × DT × dmg_mult × upar × (1 + RAGAD_STEP × stacks)`, applied only if `slide_fast − slide_slow ≥ EDGE_MIN`
`upar = UPAR_BONUS` if `y_attacker − y_victim ≥ UPAR_HEIGHT`, else 1

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| DAMAGE_RATE | float | 1–8, default 4 | data file | Health per second per m/s of edge |
| EDGE_MIN | float | 0–2 m/s, default 0.5 | data file | Smallest edge that deals damage |
| dmg_mult | float | 0.8–1.5, default 1 | Manjha Loadouts | Bareilly 1.3, Mota 0.85 |
| UPAR_BONUS | float | 1–1.5, default 1.25 | data file | Upar-se multiplier |
| UPAR_HEIGHT | float | 0–20 m, default 5 | data file | Height lead needed for upar-se |
| RAGAD_STEP | float | 0–0.3, default 0.15 | data file | Bonus per ragad stack *(Vertical Slice)* |
| stacks | int | 0–3 | calculated | Attacker's ragad stacks |

**Output Range:** 0 to about 8.8 a tick per crossing (the extreme); × at most 3 crossings per pair = 26.4 a tick.
**Example:** the khench (12) vs dheel (8) pair above, the attacker 10 m higher → 4 × 4 × (1/30) × 1.25 = **0.667 a tick** (20/s).

**Matchups** (time to cut a full 100-health string): full khench vs dheel 6.3 s, or 5 s from above; full khench vs hold 2.5 s; dheel vs hold 4.2 s; dheel vs soft khench (lever at 60) 8.3 s. Khench runs into strain (about 3.3 s of full pull at mid-sky), so it wins in bursts, from above, or against a kite on hold. Dheel costs line (8 m/s) and height, and an empty charkhi slides like hold.

The **ragad stacks** rule is defined as:

`stacks' = min(3, stacks + 1)` when `sign(line_speed)` flips and `≥ RAGAD_GAP` has passed since the last flip; `stacks' = 0` after `RAGAD_DECAY` with no flip; only while in a pench

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| RAGAD_GAP | float | 0.1–1 s, default 0.25 | data file | Shortest gap between counted reversals |
| RAGAD_DECAY | float | 0.5–3 s, default 1 | data file | Time without a reversal before stacks drop |

**Output Range:** 0–3 stacks (+0% to +45% damage).
**Example:** reversals at 0, 0.2, 0.5, 0.9 s → stacks 1, 1 (too soon), 2, 3; nothing after 0.9 s → 0 at 1.9 s.

The **health and credit** formulas are defined as:

`max_health = 100 × health_mult`; `health' = health − Σ dmg` (never above max, never healed); cut when `health' ≤ 0`
`credit = argmax over rivals (damage dealt to this string in this pench)`, ties broken by the lowest id; strain snap: among rivals crossing on the previous tick

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| health_mult | float | 0.8–1.3, default 1 | Manjha Loadouts | Bareilly 0.8, Mota 1.3 |

**Output Range:** health 0–130.
**Example:** a Bareilly string (80) losing at 16/s is cut in 5 s.

## Edge Cases

- **If a kite launches while its line already crosses a rival's:** for **2 s** (`LAUNCH_PROTECT`) after launch, a string neither deals nor takes pench damage, and a strain snap in that time credits nobody. The launch can't be camped, and a fresh kite can't cut on its first tick. Crossings still show, so the pench starts as soon as the protection ends.
- **If two or more rivals attack one string at once:** each pair is a separate pench, and their damage adds up. If it's cut, credit goes to whoever dealt it the most damage.
- **If both strings slide at nearly the same speed** (edge < 0.5 m/s): neither takes damage; the pench goes on until someone changes speed or leaves.
- **If both strings in a pench snap from strain on the same tick** (both over-pulling): each is credited with the other, a "double cut". In a three-way fight, A can cut B on the tick C cuts A; each cut goes to its own attacker. Scoring a double cut is Match Rules' decision.
- **If a string snaps from strain while in a pench:** the snap is step 4, so it's gone before step 7. Rule 9 credits the rival.
- **If one crossing falls exactly on a joint between two rope segments:** it counts once, not twice. Parallel, overlapping segments don't count as crossings.
- **If a wobbling rope crosses the same rival several times close together:** crossings within **3 m** (`LAPET_GAP`) of each other along either string count as one, so rope jitter can't fake a lapet.
- **If a crossing is below 3 m:** it doesn't count (strings lying on the rooftops).
- **If a player disconnects mid-pench:** Simulation Core moves their lever to the hold notch, so their string slides at about 2 m/s and is easy to cut. Whether to pause or replace them is Match Rules' and Netcode's decision.
- **If the attacker is cut in the same tick it deals the last damage:** it still gets the credit.
- **If the pench drops to Separating and starts again within 0.5 s:** damage dealt so far still counts for credit. Once the pench is Over, the tally resets.
- **If a snapshot is restored mid-pench:** health, pench state, damage tallies and ragad stacks are all in the snapshot, so the pench continues exactly.

## Dependencies

**Pench & Cut depends on:**

| System | Hard / soft | Interface |
|---|---|---|
| Simulation Core | Hard | `DT`, step 7, the registry, start-of-step state, snapshots |
| String & Strain | Hard | Rope points, `line_speed`, tension, `snapped` events; receives "cut this string" |
| Kite Flight | Hard | Kite heights and speeds |
| Manjha Loadouts | Soft | Damage, health and slide multipliers; 1.0 when absent, as in the MVP |

**Depended on by:**

| System | Hard / soft | What it needs |
|---|---|---|
| Bot AI | Hard | Crossings, who is winning, health of every string |
| Match Rules & Modes | Hard | Cut events with credit and strategy name; escapes; double cuts. Must decide how to score a double cut |
| Cut Moment & Tells | Hard | Cut and escape events, crossing points, who is winning |
| HUD | Hard | Health of both strings at each crossing |
| Manjha Loadouts | Hard | Applies damage, health and slide multipliers here |
| Pickups | Hard | Must never change health or cut a string (Pillar 1) |
| Guided First Flight | Hard | Needs to know when a pench starts and who is winning, for the practice bot |
| Audio | Soft | Zip intensity from slide speed, cut sound |

**Bidirectional note:** String & Strain and Kite Flight already list Pench & Cut, including the strain-snap credit requirement.

## Visual/Audio Requirements

- **Sparks** at every crossing, flying off the *losing* string in the winning kite's colour, denser the faster it is losing.
- **A zip sound** at each crossing, its pitch following the faster string's slide speed.
- **A tell for every strategy** (Pillar 3):
  - khench: the string goes taut and the sparks run steady;
  - dheel: the string sags with a whistling run;
  - upar-se: a short glow on the crossing from the higher side;
  - ragad: the string visibly saws back and forth;
  - lapet: the crossings multiply, each with its own sparks.
- **The cut:** the losing string whips apart at the crossing, the screen shakes briefly, and the crowd shouts "Bo-kaata!" (Audio). Any slow-motion is drawing only; the simulation never slows down (Simulation Core).
- **Chhutkara:** when a losing string breaks free, a small "Chhutkara!" pops up at the kite.

## Game Feel

- **You always know who's winning.** Sparks, the zip and the health bars all point at the losing string on the tick it starts losing.
- **A pench is a few seconds of decisions:** typical matchups take 2.5–8 s of contact, inside a ~30 s fight.
- **Switching strategy mid-pench works:** letting go into dheel, or climbing for upar-se, changes the slide speeds on the next tick.
- **Losing teaches:** the post-round line names how you lost ("Cut by dheel from above").
- **Playtest questions:** can players tell who is winning within 1 s of contact? Does a full khench from above feel decisive?

## UI Requirements

- **Two small health bars at each crossing,** one per string in its kite's colour (HUD GDD).
- **The strategy line** after each cut, shown by Match Rules or HUD.

## Cross-References

| Document | What this GDD relies on |
|---|---|
| `design/gdd/game-concept.md` | Faster string damages the slower; six strategies and their MVP / Vertical Slice split; post-round strategy line; "damage 12" (kept as 4/s per m/s of edge) |
| `design/gdd/simulation-core.md` | Step 7; start-of-step fairness; solo slow-motion open question |
| `design/gdd/string-and-strain.md` | `line_speed`, tension, rope points; strain-snap credit |
| `design/gdd/kite-flight.md` | Kite speeds (up to 33 m/s) and heights |
| Manjha Loadouts GDD *(not yet written)* | Damage ×1.3 / ×0.85, health ×0.8 / ×1.3, slide ×1.25 |
| Match Rules & Modes GDD *(not yet written)* | Scores cuts, escapes and double cuts |
| HUD, Cut Moment & Tells, Audio GDDs *(not yet written)* | Show everything above |

## Acceptance Criteria

*Tags: **[Unit]** Vitest (stubbed strings and kites), **[Integ]** headless run.*

**Crossings**

1. **[Unit]** **GIVEN** two ropes that cross once, **WHEN** step 7 runs, **THEN** exactly one crossing is found at the right point (±0.01 m). Zero are found if it is below 3 m, or if the ropes only overlap along parallel segments. Exactly one is found if it falls on a joint between two segments.
2. **[Unit]** **GIVEN** a pair crossing 4 times at least 3 m apart, **WHEN** damage is computed, **THEN** 3 crossings count. **GIVEN** two crossings 2 m apart, **THEN** they count as one.
3. **[Unit]** **GIVEN** a pench whose crossing stops at tick N, **WHEN** it crosses again at N+15, **THEN** it is the same pench (tally kept). **WHEN** it first crosses again at N+16, **THEN** the old pench ended with an escape recorded, and a new one starts.

**Slide and damage**

4. **[Unit]** **GIVEN** line −6, kite 12 m/s, tension 1; line +8, kite 4, tension 0; line 0, kite 4, tension 1, **WHEN** slide is computed, **THEN** it is 12, 8 and 2. With Chikna, the first is 15.
5. **[Unit]** **GIVEN** slides 12 vs 8, **WHEN** one tick runs, **THEN** the slower string loses 0.533 (±0.001) and the faster none. With the attacker's kite 5 m higher, 0.667; at 4.9 m higher, 0.533.
6. **[Unit]** **GIVEN** edges of 0.49 and 0.5 m/s, **WHEN** one tick runs, **THEN** damage is 0 and 0.067.
7. **[Unit]** **GIVEN** a full 100-health string at slides 12 vs 8, **WHEN** ticks run, **THEN** it is cut on tick 188; with upar-se, on tick 150 (both ±1).
8. **[Unit]** **GIVEN** Bareilly and Mota at launch, **WHEN** health is read, **THEN** it is 80 and 130. **GIVEN** any string out of contact for 60 s, **THEN** its health hasn't changed.
9. **[Unit]** **GIVEN** a string 1 tick after launch crossing a rival's, **WHEN** 60 ticks run, **THEN** neither takes damage; from tick 61 on, the slower one does.

**Cuts and credit**

10. **[Unit]** **GIVEN** a string cut in step 7, **WHEN** the step ends, **THEN** String & Strain removed it with `cause: cut`, and one cut event names the attacker and the strategy.
11. **[Unit]** **GIVEN** a string attacked by A (60 damage) and C (40) and then cut, **WHEN** credit is given, **THEN** it goes to A; on equal damage, to the lowest id.
12. **[Unit] (cross-system)** **GIVEN** a strain snap in step 4 of tick N, **WHEN** the string crossed B's in tick N−1, **THEN** B gets the cut as "baiting an over-pull"; with no crossing in N−1, or during launch protection, nobody does.
13. **[Unit]** **GIVEN** both strings in a pench snapping from strain on the same tick, **WHEN** credit is given, **THEN** each is credited with the other. **GIVEN** A cutting B on the tick C cuts A, **THEN** B is credited to A and A to C.
14. **[Unit]** **GIVEN** an attacker that was paying out with a 5 m height lead, **WHEN** it cuts, **THEN** the strategy name is "dheel from above".
15. **[Unit] (Vertical Slice)** **GIVEN** line-speed reversals at 0, 0.2, 0.5 and 0.9 s in a pench, **WHEN** stacks are read, **THEN** they go 1, 1, 2, 3, and to 0 at 1.9 s; at 3 stacks damage is × 1.45.

**Contract and robustness**

16. **[Unit]** **GIVEN** the interface Pench & Cut offers, **WHEN** it is listed, **THEN** no other system can change a string's health or cut it, except Manjha's multipliers at launch (Pillar 1).
17. **[Unit]** **GIVEN** a match snapshotted mid-pench and restored, **WHEN** 300 ticks run, **THEN** health, credit tallies and cuts equal the run without the restore.
18. **[Integ]** **GIVEN** 6 strings (15 pairs, 121 segment tests each), **WHEN** the Node server runs 60 s, **THEN** Pench & Cut's share of a tick has a median ≤ 0.3 ms.

*Whether penches feel fair and last about the right time is a playtest question, not a criterion.*

## Open Questions

| # | Question | Owner | Resolve by |
|---|---|---|---|
| 1 | Do the matchups feel right: can full khench from above beat dheel before strain runs out? | Pench prototype with bots | Sat 19 Dec |
| 2 | Can players actually wrap for lapet with these kite speeds, or does it happen only by luck? | Prototype (Vertical Slice) | Sat 19 Dec |
| 3 | Does sustained two-on-one attacking feel unfair in Party? | Playtest | Sat 19 Dec |
| 4 | Should a disconnected player's string be protected? | Match Rules & Modes / Netcode design | Sat 19 Dec |
