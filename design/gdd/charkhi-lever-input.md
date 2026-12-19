# Charkhi Lever Input

> **Status**: In Design
> **Author**: Faraz Akhtar + design session
> **Last Updated**: 2026-12-18
> **Last Verified**: 2026-12-18
> **Implements Pillar**: A real kite in one hand; Every cut is earned

## Summary

The charkhi lever: one spring-loaded control that pulls, holds and lets out line, plus a thumka jerk and a kanni flip. It turns touch, mouse and keyboard into one input record per tick.

> **Quick reference** — Layer: `Foundation` · Priority: `MVP` · Key deps: `Simulation Core`

## Overview

Charkhi Lever Input is how a player flies. On a phone, the right thumb holds a vertical lever:

- **pull it up** to khench (reel in, so the kite surges where it points);
- **rest it in the middle notch** to hold the line;
- **let go**, and it springs down to dheel: line pays out and the kite's nose spins.

The left thumb adds two moves: a **tap** for thumka (a jerk that stops the spin and gives a short burst) and a **swipe** for kanni flip (the spin reverses direction). On a laptop, the same lever is a left-mouse drag or the W key, with Space for thumka and Q for flip.

Every device produces the same thing: one input record per controller per tick, holding the lever position from 0 to 1, its zone, and whether a thumka or flip fires this tick. Bots and the network send the same record, so a bot and a human fly by exactly the same rules.

The player feels the charkhi as the whole game in one hand, the verb that makes "A real kite in one hand" true. Without it, the kite would steer like an arrow-key toy instead of a fighter kite.

*Implementation choices (pointer handling, the record's encoding) are left to a future ADR.*

## Detailed Design

### Core Rules

The system has two parts. The **device layer** runs only in the browser and turns touches and keys into a lever value and gestures. The **lever step** is step 3 of Simulation Core's tick; it runs on every machine and enforces the rules for humans, bots and network players alike.

**Device layer (browser only)**

1. **Lever value.** Each player has a lever value `L` from 0 to 1.
2. **Phone.** A vertical track is drawn on the right edge (the left edge if Settings says left-handed). The first finger to touch the track grabs the lever, and `L` is that finger's height along the track: bottom = 0, top = 1. That finger keeps the lever even after sliding off the track; above the top reads 1, below the bottom reads 0. Other fingers on the track are ignored.
3. **The hold notch.** While the finger sits inside the hold band (0.25–0.45), `L` reads exactly **0.35** (the notch centre), and the drawn lever snaps into the notch with a click sound. Phones that support it also vibrate briefly.
4. **Spring.** When nothing holds the lever, `L` falls back to 0 at the spring rate: from full to 0 in **0.15 s**.
5. **Left thumb.** On the other half of the screen, a **tap** sends thumka and a **horizontal swipe** sends kanni flip (either direction toggles).
6. **Mouse.** Dragging the drawn track with the left button works exactly like a finger.
7. **Keyboard.** Holding **W** raises `L` steadily from where it is to 1 (0 to 1 in **0.5 s**). Holding **S** puts `L` at the notch (0.35). If both are held, W wins. With neither held, the spring applies. **Space** = thumka, **Q** = kanni flip. Keys are read by physical position.
8. **Sampling.** At each tick, the device layer sends the latest `L`, rounded to a whole percent (0–100), plus whether a thumka or a flip gesture happened since the last tick. Several taps between two ticks count as one thumka.

**Lever step (inside the simulation, step 3)**

9. **Input record.** Every controller (player, bot or network player) sends `{ lever: 0–100, thumka: yes/no, flip: yes/no }` per tick. Whole percents keep every machine working from identical numbers.
10. **Zone.** The zone comes from `lever`: **dheel** below 25, **hold** from 25 to 45, **khench** above 45.
11. **Pull strength.** In khench, pull strength runs from 0 at the zone's edge to 1 at full lever (formula in Formulas). In dheel and hold it is 0.
12. **Thumka.** A thumka fires only if its **1.0 s (30-tick)** cooldown has run out; firing restarts the cooldown. A thumka sent during the cooldown waits up to 0.15 s (5 ticks) for it to end, and is dropped if it does not (see Edge Cases). It can fire in any zone.
13. **Kanni flip.** A flip fires only if its **2.0 s (60-tick)** cooldown has run out, and it toggles the controller's spin direction. A flip sent during the cooldown is dropped.
14. **The step's output** is each controller's zone, pull strength, and a `thumka` and `flip` event for this tick. What those *do* (spin, surge, burst, strain) belongs to Kite Flight and String & Strain.

### States and Transitions

| State machine | States | Transition |
|---|---|---|
| Zone (per controller) | Dheel → Hold → Khench | Recomputed every tick from `lever`. It can jump straight from Dheel to Khench in one tick. |
| Thumka (per controller) | Ready → Cooling (30 ticks) → Ready | Ready + thumka sent → fires, Cooling. Cooling counts down 1 per tick. |
| Kanni flip (per controller) | Ready → Cooling (60 ticks) → Ready | Ready + flip sent → fires, spin direction toggles, Cooling. |
| Lever grab (device layer) | Free → Held (finger, mouse or W/S) → Free | Held while the grabbing finger, button or key is down; Free means the spring applies. |

### Interactions with Other Systems

| System | Gives Lever Input | Gets from Lever Input |
|---|---|---|
| Simulation Core | The tick number and `DT`; runs the lever step as step 3; holds the lever at the notch after 0.5 s without input | One input record per controller per tick |
| String & Strain | — | Zone, pull strength, the thumka event (String & Strain decides how much strain a thumka adds) |
| Kite Flight | — | Zone (dheel means spin), spin direction, thumka and flip events |
| Bot AI | Each bot's input record, same format and cooldowns as a human's | Its own cooldown state, so it knows when a thumka is ready |
| Netcode *(Alpha)* | Records from remote players | The local player's records, to send |
| HUD | — | `L`, zone, and the time left on the thumka and flip cooldowns, to draw the lever and cooldown rings |
| Settings & Profile | Handedness (which edge the track sits on) | — |
| Guided First Flight | — | Zone changes and events, to advance its steps |

*Rows for systems without a GDD are provisional.*

## Formulas

The **lever_sent** formula is defined as:

`lever_sent = round(L × 100)`, where `L` is replaced by 0.35 while the finger sits in the hold band (0.25–0.45)

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| L | float | 0–1 | calculated | The device layer's lever value |

**Output Range:** whole numbers 0–100. Halves round up, so 0.245 sends 25 (hold).
**Example:** a thumb at 80% of the track sends **80**; a thumb anywhere in the band sends **35**.

The **lever_zone** formula is defined as:

`lever_zone = lever < 25 ? dheel : (lever ≤ 45 ? hold : khench)`

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| lever | int | 0–100 | input record | The lever value from the record |
| 25, 45 | int | — | data file | `DHEEL_MAX` and `HOLD_MAX`, the zone edges from the concept |

**Output Range:** one of dheel, hold, khench.
**Example:** 24 → dheel, 25 → hold, 45 → hold, 46 → khench.

The **pull_strength** formula is defined as:

`pull_strength = lever > HOLD_MAX ? PULL_FLOOR + (1 − PULL_FLOOR) × (lever − HOLD_MAX) / (100 − HOLD_MAX) : 0`

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| lever | int | 46–100 in khench | input record | The lever value |
| HOLD_MAX | int | 45 | data file | Top of the hold zone |
| PULL_FLOOR | float | 0–0.5, default 0.2 | data file | Pull strength at the first step into khench, so entering khench always pulls noticeably |

**Output Range:** 0 outside khench; 0.21 to 1.0 in khench. String & Strain turns it into reel speed.
**Example:** lever 46 → 0.2 + 0.8 × 1/55 = **0.21**; lever 73 → 0.2 + 0.8 × 28/55 = **0.61**; lever 100 → **1.0**.

The **spring and ramp** formulas are defined as (they run every frame in the device layer, in real time):

`L_next = max(0, L − SPRING_RATE × frame_seconds)` when the lever is free
`L_next = min(1, L + RAMP_RATE × frame_seconds)` while W is held

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| SPRING_RATE | float | 1/0.15 ≈ 6.67 per s | data file | Full to 0 in 0.15 s |
| RAMP_RATE | float | 2.0 per s | data file | 0 to full in 0.5 s on W |
| frame_seconds | float | 0–0.25, larger clamped | calculated | Real time since the last frame; negative or NaN counts as 0 |

**Output Range:** always 0–1.
**Example:** released from full at 60 fps → 0.89, 0.78 … 0 after 9 frames (0.15 s). W from 0 → 0.033 per frame, full after 30 frames.

The **cooldown_ticks** formula is defined as:

`cooldown_ticks = ticks_from_seconds(cooldown_seconds)` (registry, owned by Simulation Core)

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| cooldown_seconds | float | thumka 1.0, flip 2.0 | data file | From the concept |

**Output Range:** thumka **30** ticks, flip **60** ticks.
**Example:** a thumka fired at tick 100 can fire again at tick 130.

The **gesture** formulas are defined as (S is the screen's shorter side in pixels):

`tap = duration ≤ TAP_MAX_TIME and travel ≤ TAP_MAX_TRAVEL × S`
`swipe = duration ≤ SWIPE_MAX_TIME and |dx| ≥ SWIPE_MIN_TRAVEL × S and |dx| ≥ 2 × |dy|`

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| duration, travel, dx, dy | float | — | calculated | One touch on the left half, from down to up |
| TAP_MAX_TIME | float | 0.25 s | data file | Longest touch that counts as a tap |
| TAP_MAX_TRAVEL | float | 0.04 | data file | Most a tap may move |
| SWIPE_MAX_TIME | float | 0.35 s | data file | Longest a swipe may take |
| SWIPE_MIN_TRAVEL | float | 0.10 | data file | Shortest horizontal swipe |

**Output Range:** tap, swipe, or neither. Never both, because a swipe's travel (≥ 10%) is always beyond a tap's (≤ 4%). A movement between the two does nothing, on purpose: a sloppy tap never flips the spin.
**Example (S = 390 px phone):** a tap may move up to 15.6 px; a swipe needs at least 39 px sideways, mostly horizontal, within 0.35 s.

## Edge Cases

- **If a thumka is sent during its cooldown:** it is held for up to **0.15 s (5 ticks)**. If the cooldown ends within that time it fires then; otherwise it is dropped.
- **If a thumka and a flip fire in the same tick:** both events go out. Kite Flight applies the flip first, then the thumka.
- **If the lever finger lifts while another finger is on the track:** the lever goes free and springs back. The second finger does not take over until it lifts and touches the track again.
- **If the lever finger slides onto the left half:** it keeps controlling the lever, and lifting it there is not a tap or a swipe.
- **If a touch starts on the left half and slides onto the track:** it stays a gesture and never grabs the lever.
- **If two fingers tap the left half within the same tick:** one thumka.
- **If the browser cancels a touch** (a system gesture, a notification pulled down): the lever is treated as released and springs back.
- **If the window loses focus while W or S is held** (so the key-up never arrives): every key counts as released, and the lever springs back.
- **If keys and the mouse are both in use:** a held W or S overrides the mouse. When the keys are released and the mouse button is still down, the mouse takes control again.
- **If the screen rotates or resizes mid-drag:** the track is laid out again, and `L` keeps its value until the finger moves.
- **If the handedness setting changes mid-match:** it applies from the next match.
- **If a record arrives with `lever` outside 0–100 or not a whole number** (a buggy bot or a modified client): the lever step clamps it to 0–100 and rounds it.
- **If a record says `thumka: yes` every tick:** the cooldown limits it to one thumka per second, whatever the sender.
- **If no record arrives for more than 0.5 s:** Simulation Core puts the lever at the notch (35, hold zone), per the registry's `input_timeout`, and no thumka or flip fires.
- **If a flip fires while the kite isn't spinning** (hold or khench): the spin direction still toggles, and takes effect the next time the kite spins.
- **If the lever track is only tapped briefly:** it grabs the lever for that moment. It is never a thumka.

## Dependencies

**Charkhi Lever Input depends on:**

| System | Hard / soft | Interface |
|---|---|---|
| Simulation Core | Hard | Runs the lever step as step 3 of each tick; supplies the tick number for cooldowns; applies `input_timeout` (lever to 35 after 0.5 s without input) |
| Settings & Profile | Soft | Handedness picks which edge the track sits on. Without it, the track is on the right. |

**Depended on by:**

| System | Hard / soft | What it needs from Lever Input |
|---|---|---|
| String & Strain | Hard | Zone, `pull_strength` (0.21–1.0 in khench), the thumka event |
| Kite Flight | Hard | Zone, spin direction, thumka and flip events; applies a same-tick flip before the thumka |
| Bot AI | Hard | The input record format and the cooldown state; bots obey the same cooldowns |
| HUD | Hard | `L`, zone, cooldown time left, to draw the lever, the notch and the cooldown rings |
| Netcode *(Alpha)* | Hard | The record `{ lever 0–100, thumka, flip }` to send and receive |
| Guided First Flight | Soft | Zone changes and events, to advance its steps |

**Bidirectional note:** Simulation Core's GDD already lists this system. The GDDs of String & Strain, Kite Flight, Bot AI, HUD, Netcode and Guided First Flight must list Charkhi Lever Input; the systems index already does.

## Visual/Audio Requirements

- **The track:** a vertical bar inset from the right edge (left if left-handed), about 60% of the screen's height and a thumb wide. It shows three bands:
  - dheel at the bottom, in pale sky blue;
  - the hold notch as a visible groove;
  - khench at the top, in marigold. Red stays reserved for strain, per the concept's colour rules.

  The handle is a small charkhi spool.
- **Notch cue:** the handle snaps into the groove, a short wooden "tak" plays, and phones that support it vibrate for about 10 ms.
- **Spring:** the handle visibly drops when released. The sound of line paying out belongs to String & Strain and Audio, not to the lever.
- **Thumka:** a small ripple where the left thumb tapped. The kite's jerk itself is drawn by Kite Flight.
- **Kanni flip:** a brief curved-arrow mark at the swipe, pointing the new spin direction.

## Game Feel

- **The handle follows the finger in the same frame.** The device layer draws it at once without waiting for a tick; the kite answers at the next tick (Simulation Core: ≤ 50 ms).
- **Letting go is a release, not a slide:** full to dheel in 0.15 s.
- **The notch can be found without looking.** The band is 20% of the track and magnetic: anywhere inside reads as the notch.
- **Thumka forgives early taps** by up to 0.15 s.
- **On a keyboard, holding W longer pulls harder** (0.5 s to full), so press length is a skill.
- **Playtest questions:** can a first-timer find the notch within 3 tries without looking at it? Does the auto-spin on release feel intentional or random?

## UI Requirements

- **The lever track** (phone and mouse) sits on the handedness side, inset from the screen edge so a vertical drag never starts the system's back gesture.
- **First-match hints:** faint labels on the gesture half, "tap: thumka" and "swipe: kanni flip". They fade after each has been used 3 times.
- **Cooldown rings** for thumka and flip, drawn by HUD from this system's cooldown data.
- **On desktop,** a key legend: "W pull · S hold · Space thumka · Q flip".
- **Landscape only.** Held in portrait, the phone shows "rotate your phone".

## Cross-References

| Document | What this GDD relies on |
|---|---|
| `design/gdd/game-concept.md` | Zone edges 25/45, thumka 1 s and flip 2 s cooldowns, phone and desktop controls |
| `design/gdd/simulation-core.md` | Step 3 of the tick; input records (Core Rule 3); the no-input fallback (Edge Cases) |
| `design/registry/entities.yaml` | `input_timeout` 0.5 s; `ticks_from_seconds` for the cooldowns |
| String & Strain GDD *(not yet written)* | Turns `pull_strength` into reel speed; decides thumka's strain cost |
| Kite Flight GDD *(not yet written)* | Dheel means spin; applies a same-tick flip before the thumka |
| HUD GDD *(not yet written)* | Draws the lever, the notch and the cooldown rings |
| `docs/engine-reference/web/current-best-practices.md`, "Touch, mouse and pen" and "Keyboard" | Pointer Events, pointer capture, `touch-action: none`, keys read by `code` |

## Acceptance Criteria

*Tags: **[Unit]** Vitest, **[Integ]** Playwright with simulated pointer and key events, **[Device]** a real phone.*

**Formulas**

1. **[Unit]** **GIVEN** device lever values 0, 0.245, 0.3, 0.8 and 1.0, **WHEN** `lever_sent` is computed, **THEN** they send 0, 25, 35 (inside the band), 80 and 100.
2. **[Unit]** **GIVEN** record levers 0, 24, 25, 45, 46 and 100, **WHEN** the zone is computed, **THEN** they read dheel, dheel, hold, hold, khench, khench.
3. **[Unit]** **GIVEN** record levers 10, 45, 46, 73 and 100, **WHEN** `pull_strength` is computed, **THEN** they give 0, 0, 0.21, 0.61 and 1.0 (±0.01).
4. **[Unit]** **GIVEN** a free lever at 1.0 and 60 fps frames, **WHEN** the spring runs, **THEN** it reaches exactly 0 on the 9th frame and never goes below 0. A negative or NaN frame time leaves it unchanged.
5. **[Unit]** **GIVEN** a lever at 0 with W held at 60 fps, **WHEN** the ramp runs, **THEN** it reaches exactly 1.0 on the 30th frame and never goes above 1.
6. **[Unit]** **GIVEN** a screen whose shorter side is 390 px, **WHEN** these touches end on the left half, **THEN** they read:
   - 0.2 s, 10 px of travel → tap;
   - 0.3 s, dx 50 / dy 10 → swipe;
   - 0.3 s, dx 30 → neither;
   - 0.3 s, dx 50 / dy 30 → neither (not horizontal enough);
   - 0.4 s, dx 60 → neither.

**Lever step (cooldowns and records)**

7. **[Unit]** **GIVEN** a thumka fired at tick 100, **WHEN** another is sent at tick 110, **THEN** none fires. **WHEN** one is sent at tick 126, **THEN** it fires at tick 130 (buffered). **WHEN** one is sent at tick 130, **THEN** it fires at tick 130.
8. **[Unit]** **GIVEN** a flip fired at tick 200, **WHEN** another is sent at tick 259, **THEN** none fires and the spin direction is unchanged. **WHEN** one is sent at tick 260, **THEN** it fires and the direction toggles back.
9. **[Unit]** **GIVEN** a controller sending `thumka: yes` on every tick, **WHEN** 300 ticks run, **THEN** exactly 10 thumkas fire.
10. **[Unit]** **GIVEN** records with `lever` 150, −3 and 47.6, **WHEN** the lever step reads them, **THEN** it uses 100, 0 and 48.
11. **[Unit] (cross-system)** **GIVEN** a controller at lever 90 that stops sending records, **WHEN** 16 ticks pass, **THEN** the lever step sees lever 35, zone hold, and no thumka or flip (Simulation Core's `input_timeout`).

**Device layer**

12. **[Integ]** **GIVEN** the phone layout, **WHEN** a pointer presses the track at 80% height, **THEN** the next record has lever 80. **WHEN** it moves to 30%, **THEN** the record has lever 35. **WHEN** it lifts, **THEN** a record with lever 0 follows within 0.2 s (6 ticks). The same holds for a left-button mouse drag.
13. **[Integ]** **GIVEN** a finger holding the lever, **WHEN** it slides above the track's top, **THEN** lever is 100. **WHEN** a second finger touches the track and the first lifts, **THEN** the lever springs to 0 even though the second finger is still down.
14. **[Integ]** **GIVEN** the lever held at 60, **WHEN** a tap and, later, a swipe happen on the left half, **THEN** exactly one record has `thumka: yes` and one later record has `flip: yes`, and the lever stays 60 throughout.
15. **[Integ]** **GIVEN** two taps on the left half within one tick, **WHEN** the next record is sent, **THEN** it carries one thumka.
16. **[Integ]** **GIVEN** the keyboard, **WHEN** W is held for 0.25 s, **THEN** the lever reads 50 (±4). **WHEN** S alone is held, **THEN** it reads 35. **WHEN** W and S are both held, **THEN** it keeps rising. **WHEN** both are released, **THEN** it reads 0 within 0.2 s.
17. **[Integ]** **GIVEN** W held, **WHEN** the window loses focus, **THEN** the lever springs to 0 without a key-up event. **GIVEN** a key event with `code` KeyW and `key` "z" (an AZERTY keyboard), **THEN** the lever rises.
18. **[Integ]** **GIVEN** a finger holding the lever, **WHEN** the browser cancels the pointer, **THEN** the lever springs to 0.
19. **[Integ]** **GIVEN** handedness set to left, **WHEN** a match starts, **THEN** the track is on the left edge and taps on the right half send thumka.
20. **[Device]** **GIVEN** a real Android phone and an iPhone, **WHEN** the player drags the lever while tapping with the other thumb for 30 s, **THEN** the page never scrolls or zooms, and every tap shows a thumka.
21. **[Device]** **GIVEN** a real phone, **WHEN** the finger enters the hold band, **THEN** the drawn lever visibly snaps to the notch and a click plays. The Android phone also vibrates; the iPhone needs only the click and the snap.

*The ≤ 50 ms lever-to-screen response is Simulation Core's Game Feel target and is not repeated here. "The notch feels right" and "the spring feels like a charkhi" are playtest questions, not criteria.*

## Open Questions

| # | Question | Owner | Resolve by |
|---|---|---|---|
| 1 | Does vibration work on the team's phones (likely not on iPhone)? | Team, device test (criterion 21) | Sat 19 Dec |
| 2 | Does a vertical drag near the right edge ever trigger Android's back gesture, and how far in must the track sit? | Team, device test | Sat 19 Dec |
| 3 | Is the 20% hold band easy to find without looking? | Lever prototype playtest | Sat 19 Dec |
| 4 | Are 1 s (thumka) and 2 s (flip) the right cooldowns? | Lever prototype playtest | Sat 19 Dec |
| 5 | Gamepad support (left stick as the lever)? | Out of scope for Sunday; Full Vision backlog | After the hackathon |
