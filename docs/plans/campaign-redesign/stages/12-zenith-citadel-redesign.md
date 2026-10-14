# Zenith Citadel: redesign layout

Status: **implemented in part, 2026-10-13.** Done: the `laser` strike skin, the 384×28 map and its 51 records (`zenithChunks`, `zenithGimmicks` and `zenithHiddenCells` in `src/levels.ts`, generated from the grid below), the interior back walls, the Overlord Zenith contract in `src/bosses2.ts`, and the `final` entry in `tools/check-stages.cjs`. Not done: the Zenith pixel rework (it needs ImageGen assets, and `zenithSprites()` is still procedural), the stage-art dressing beyond the interior walls, `tools/check-zenith.cjs` with `tools/zenith-route.cjs` (no real-input route or bot proof yet), the placement registry and the feature ledger. The sections below remain the design reference. This page replaces the 24-screen 14-row manifest in the [previous Zenith Citadel page](12-zenith-citadel.md) with a 384×28 layout. That page stays unchanged for its identity, campaign and ending rules and the Overlord Zenith contract this page builds on; its fans, pistons, steam, thorns, conveyors and shuttle platforms are superseded. The runtime still loads the 176×14 compatibility map (`LEVEL_DATA.final`, eight chunks) and a `Zenith` class that does not yet follow the original contract (see [Overlord Zenith](#overlord-zenith)). Mechanics or skins that do not exist yet are marked **new** and listed under [engine work required](#engine-work-required). Return to the [campaign plan](../README.md).

The layout was authored as rectangles and markers in a scratch Python script, and the grid below was generated from it. The script checked row widths, marker support, turret perches, the Juggernauts' headroom, that every pulse and frost cell is air in the authored map, pulse windows against the `validateWorldMetadata` rules, crusher columns against the `src/world.ts` validation (integer rect, width ≥ 16, height ≥ 76, air along the head's path), checkpoint sanctuaries (three clear floor columns, no machinery cell under them, no well circle, force zone, beam or crusher column over them), enemy distances to checkpoints and that no record reaches the arena. It simulated movement with the player constants from `src/player.ts` (`JUMPV −5.2`, `GRAV 0.25`, `MAXFALL 5.5`, `WALK 1.5`, `DASH 3.5`, `KICKV −5.0`, `WALLSLIDE 1.1`, the jump-release cut at −1.2, the 7-tick kick lock, the airborne dash cancel, the 22-tick hurt state and 80 ticks of invulnerability from `Player.damage`) and the `src/world.ts` rules for every mechanic the stage uses: crushers (`worldCrusherOffset`, `resolveWorldSolids`: fixed 180-tick cycle, 20 px head, solid top, side block, underside bonk, pin death), force zones (`applyWorldForces`: 1.0 px/tick grounded, 1.4 airborne, updraft −0.6 per tick to the −2.8 cap, skipped while hurt), pulse cells (`stepPulseCells`), collapsing floors (`stepCollapse`), gravity wells (`applyWorldWheels`) and timed strike beams (`updateWorldHazards`: an 8 px beam at the rect's x, 3 damage, 4 px/tick push-out every overlapping tick, spikes harmless while invulnerable). The wall probe matches the code: `solidAt` at y+6 and y+h−6, so **any solid cell, even a one-tile lip, is kickable** while Nova's feet are within about [top+6, bottom+20) of it. A randomized input search (2,000 jump, dash, direction and kick sequences per target, random clock phase) was run against every main-route challenge and every sealed or optional area with that probe, again with the Boots air dash for the long spans, and a scripted bot walked the whole main route with plain jumps only. **These are static simulations, not route checks with real input.** Enemies, enemy knockback and the Helmet ram are not modelled.

## Identity

| Field | Value |
| --- | --- |
| Stage ID / name | `final` / ZENITH CITADEL (campaign stage 12, the third fortress mission and the finale) |
| Theme / music / boss | `fortress` / `final` (exists in `src/audio.ts`, 148 BPM) / `zenith` (OVERLORD ZENITH, boss music `finalboss`, 178 BPM) |
| Unlock and clear | Unlocked by and automatically following the Core Works clear (`fortress2.campaign.nextStage` is `final`); grants no weapon. Clear saves `final` and launches the ending (unchanged from the [previous page](12-zenith-citadel.md#presentation-completion-and-acceptance)) |
| Size | 384×28 tiles (24 chunks), carved from a solid mass by `zenithRects` / `zenithMarkers` (proposed names); `BOSS_ROOM` copied at cols 368–383, rows 0–13, so `bossRoomY` is 0. Replaces the 176×14 compatibility map |
| Floors | Command Halls (leg 1): row 16 (y256). Undercroft (leg 2): row 24 (y384). The Spire: floors at rows 25 (y400), 19 (y304) and 13 (y208). The Crown: row 7 (y112). Sunken court: row 13 (y208). Throne forecourt and arena: row 11 (y176) |
| Shape | **A loop.** The run heads **east** along the middle of the map through the Command Halls, drops 128 px into the Undercroft and heads back **west** underneath its own start, climbs the Spire at the west edge of the map (288 px in three machine rises) and comes out on the Crown, the citadel's roof, to run **east** over everything it has crossed, dipping once into a sunken court, to the throne |
| Signature hazard | **Sequences**: the five fortress machines the player has just met (portcullis gates and blower gusts from Citadel Ramparts; hard-light, frost and flux wells from Core Works) remixed in pairs, plus the **laser grid** (the timed strike beam with a `laser` skin, **new** skin; Storm Reactor's arc-beam mechanic). Every Zenith machine runs on one 180-tick clock, so each pair keeps a fixed relation and the player learns to read it: which machine acts first, and where to wait |
| Other mechanics | None. Spike tiles are the only lethal surface. No conveyors, platforms, bounce pads, tremors or water |
| Materials | None (see [open questions](#open-questions)) |
| Permanents | **None.** All fifteen permanent IDs belong to master stages; no `UPGRADE_DATA` or registry change |
| Optional rewards | Two Extra Lives (beam-well cellar, crosswind gallery), two caches (the cellar's large health; the spire lantern's large health and large energy) and lesson supplies |

## Design rules for this stage

- Main route: run, jump and the Nova Buster only. No dash, wall kick, special weapon or armor is ever required. A scripted bot crossed the whole map with plain jumps, the lift, the stair, the updraft, the gusts and the float (see [verification](#verification-of-this-design)).
- No weapon-keyed doors or controls and no materials. All three secrets are reached with the base kit, each with a different pattern: a laser beam that sinks into a pit with no visible bottom (the hazard's art as the clue, and the stage's own safety rule as the invitation), a flux well whose ring cuts through a "solid" wall (the hazard drags Nova into a fake wall), and a crosswind across a drop that carries a dash jump into a gallery on the far wall (catching a gust in mid-fall).
- The stage's verb is **reading the pair**. Each section puts two machines side by side, and both run on the same 180-tick clock: a gate and the beam behind it, a frost runway and the beam at its end, a bridge and the beams chasing it, a lift and the beam down its slot, a gust and the beam across its path. The safe moment is always "after the first machine acts, before the second does", and the second machine's tell is visible from where the player waits.
- **Shape: a loop (middle east → bottom west → up the west edge → top east).** The other stages:
  - Highway is deck → street → deck and the Foundry high → low → high; Glacier descends to a bottom arena.
  - Storm Reactor is low → high → low; Sky Turbine ascends monotonically from the map bottom to its crown, always heading east.
  - Seismic Quarry is a valley (rim, descent, climb out); Tidal Aqueduct is a sawtooth (high, low, high, low, high, low); Overgrown Bioforge is a swing (middle, top, bottom, middle).
  - Jackpot Orbit is a descending switchback (top east, middle west, bottom east) ending at a bottom arena; Core Works is an ascending switchback (bottom east, middle west, top east) and then a plunge into the core.
  - Citadel Ramparts is an escalade (low → high → middle → high, always heading east).
  - Zenith Citadel is the only stage whose route **passes its own start twice**: beneath it on the way west and above it on the Crown. Its one big climb is at the **west edge** of the map, against the direction of travel, and its legs are not monotonic (middle, bottom, top), so it reads as a loop rather than a switchback: the player goes down and back before going up and over. The Command Halls are visible from the Crown and the Crown's edge from the Command Halls (the cutaway between them is four tiles), so the first screen shows a sliver of where the stage will end.
- Lethal falls only into visible spikes: the F2 runway (one row below the runway), the B2 bridge (one row below), the G2 moat, the H1 bridge, the gauntlet's stones, bridge and gust moat, and the gatehouse floor (each one row below the Crown's floor). Every blind drop lands on safe floor that leads back: the drop hall (128 px, the main route, onto checkpoint 2), every miss in the Spire (96 px to the floor below, which restarts that floor's machine), a fall through the Crown's updraft slot (96 px to Spire floor 3), the sunken court (96 px, the main route) and the beam well (48 px, the S1 cellar). The F1 trench (32 px), the B1 pit (32 px) and the G1 dip (16 px) are lessons that a hop leaves.
- Each Spire floor is a box whose only way up is a two-tile slot in its ceiling, 96 px above its floor, so the slot's one-tile faces stay out of kick range of the floor below (floor 1: kick range ends at feet 340, a floor jump tops out at feet 346; floor 2: 244 against 250; floor 3: 148 against 154). The stair slot sits 128 px from the Spire's west wall and 160 px from its east wall, so a wall climb cannot reach it either (an earlier draft had it 32 px from the west wall: 7 of 400 random sequences climbed the wall and kicked into it). The sunken court's lip is a one-row ledge over a three-tile recess, 96 px above the court floor (kick range ends at feet 148; a court jump tops out at feet 154).
- Leg 1 sits between the Crown's floor slab (rows 7–10) and the Undercroft (rows 19–23), so a pit in it can be at most 48 px deep and is always escapable by a held jump. Pits over leg 1 are therefore either lessons (F1, G1) or spikes; the "costs progress" step of the teaching happens in the Spire, which has room for it.
- No enemy flies or shoots over a lethal span. A hurt Nova is not in `normal` state, so gusts and wells skip her and frost keeps shaking under her: a hit over a lethal span is usually a fall (see the [damage-boost note](#skip-analysis-and-planned-negative-checks) for the exception).
- Turrets stand on a one-tile perch.
- Final-act tuning: about 36 HP plus some optional equipment and every special weapon. Twenty-three enemies (Core Works has twenty), five checkpoints, rests after the pressure sections. Body Anchor Plating halves conventional damage; recheck the fights and the laser hits (3 → 2) against it.
- Laser teach order: harmless lesson beam that fires behind a walker (L0) → a three-beam wave on flat floor, where a hit costs 3 HP (L1) → paired with every other machine (below).
- Pair teach order. Every machine except the laser has been taught to lethal in Citadel Ramparts or Core Works, which immediately precede this stage, so each pair starts at its forced step:
  - Gate → beam: forced (P1 and L2: a rush through the rising gate meets the beam; standing under the gate as it slams pins Nova, as in Ramparts).
  - Frost → beam: harmless (F1, over a 32 px trench) → lethal (F2, over spikes).
  - Hard-light → beam: forced (B1, chasing beams over a 32 px pit) → lethal (B2, over spikes).
  - Lift → beam (Spire floor 1, forced), hard-light stair (Spire floor 2, a miss drops Nova back to that floor), frost → updraft (Spire floor 3, a miss costs the stair).
  - Gust → beam: harmless (G1, over a 16 px dip; the beam costs HP) → lethal (G2, the beam across the gust's path).
  - Headwind → hard-light (H1, lethal). Both parts say "cross in the calm" and each was taught to lethal before (Ramparts' tower winds, Core Works' H2), the rule Core Works used for its relay.
  - Float → beam (the sunken court, forced: a miss drops Nova back into the court).
  - The gauntlet (lethal): hard-light stepping stones under a beam, then a hard-light bridge that ends at a gust bridge.
  - The last gate (lethal): a portcullis whose passage floor is hard-light that is lit only while the gate is up.

## Mechanics as used here

### Laser grid (strike zone, `laser` skin; skin new, mechanic exists)

Existing timed `strike` behavior (Storm Reactor's arc beam), unchanged: a beam 8 px wide at the record's rect x, as tall as the rect, active for `active` ticks after `warning` ticks in a per-record `period`, phase-shifted by `phaseOffset`, after the 60-tick grace and `delay`. While active it deals 3 to Nova (and to enemies in it) and pushes her out of it at 4 px/tick on every overlapping tick, even while invulnerable. Zenith authors every beam with period 180, warning 45 and active 30, so it shares the clock of the crushers, gusts and wells; the beam's "active at" column in the [records](#hazard-records) gives the clock ticks it burns.

| Pattern | Records | Numbers (simulated) |
| --- | --- | --- |
| Lesson beam | L0 | Walking straight from the stage start reaches it during its first warning; it fires 25 ticks after she passes |
| Wave | L1 (three beams 48 px apart) | Each beam fires 24 ticks after the one before it (2 px/tick, faster than a walk). Walking on as the first beam finishes crosses; L1 passes 121 of 180 start phases |
| Pair beam | L2 (behind P1), L3, L4a and L4b (runways), the lift slot beam, A1, A2, the court beam, the gauntlet's stone beam | Placed where the first machine of the pair delivers Nova, timed against it (below) |
| Chasing beams | B1 (four), B2 (four) | Beams 48 px apart on a westward travelling bridge, each burning 32 ticks after the one before it and 54–88 ticks after the cell under it lights: a walker who starts as the bridge's first cell lights stays ahead of them; a walker who starts late is caught |

Tell (skin, new): a violet emitter housing in the ceiling (on the Crown, the beams fire from the citadel's orbital halo, so the emitter is a small drone node at the top of the screen) and a receiver plate at the rect bottom. Warning: the emitter charges in three steps over 45 ticks while a dashed guide line flickers along the whole beam. Active: a white core with magenta and green edges (the Zenith colours), sparks at the receiver. The beam is drawn over the whole rect, so a beam over a pit is drawn to the pit's floor.

### Portcullis gates (crusher, `portcullis` skin; exists)

Existing crusher behavior and the Ramparts skin (the `fortress` theme default): warning 0–45, slam 45–53, hold 53–83, rise 83–143, rest 143–180; the 20 px head hangs 28 px below the rect top when raised; solid top, sides and underside; a head that drives Nova into terrain kills her if her centre is under it.

| Use | Record | Numbers (simulated) |
| --- | --- | --- |
| Tower gate | P1 | A 48 px passage under a gatehouse block; the raised head sits in a two-tile slot whose top 12 px are all that is left above it (no room for a rider). A walker passes under it from clock tick 115, when the rising head clears her head, until the next slam at tick 45. Setting off two tiles west of it: clock 3–24 is pinned; 25–110 presses against the lowered head and, walking on as it rises, meets L2; 111–179 and 0–2 pass both |
| Lift | The Spire lift | Ramparts' L1 numbers: the slammed head stands 20 px above floor 1, rises 80 px in 60 ticks and stops 4 px proud of floor 2 inside the slot. Its beam burns down the slot during the slam and hold, so the rider boards the rising head: a jump from beside the column at ticks 63–88 boards (26 of 180) |
| Last gate | The throne gate | A tower gate over a hard-light floor lit at ticks 110–180 and 0–50, the gate's open window. Walking on from the west lip at ticks 92–155 crosses (64 of 180); other starts die on the spikes or pinned |

### Gusts (force zone, `blower` skin; exists)

Existing force behavior and the Ramparts skin: push 1.0 px/tick grounded and 1.4 airborne, an upward component subtracts 0.6 per tick down to −2.8; the timed cycle is warning 0–45, active 45–120, off 120–180. A diagonal `[1, −1]` gust carries a jumper at the zone's top edge at 2.9 px/tick (Ramparts' gust bridge).

| Use | Records | Numbers (simulated) |
| --- | --- | --- |
| Diagonal gust bridge | G1 (over a 16 px dip), G2 (192 px of spikes), gauntlet C (160 px of spikes) | G2: jumping into the gust at ticks 7–46 crosses (40 of 180); later take-offs are caught by the A2 beam or fall short |
| Headwind | H1 `[−1, 0]` over a hard-light bridge | Walking into it nets 0.5 px/tick, so the bridge's cells go out under her; walking on at wind ticks 82–145 (as the gust stops) crosses (64 of 180) |
| Updraft | The Spire updraft `[0, −1]`, over frost | Stepping onto the frost at ticks 0–70 or 133–179 is lifted before the frost falls (118 of 180); a held jump rises through the Crown's slot |
| Crosswind | The drop hall `[1, 0]` (S3) | A dash jump from leg 1's edge while it blows lands in the gallery on the hall's far wall (101 of 180 phases); a walking jump with it, or a dash jump without it, falls short |

### Hard-light (pulse blocks, `hardlight` skin; exists)

Existing pulse behavior and the Core Works skin (the `fortress` theme default): one-tile cells lit in authored windows; a cell lighting under Nova lifts her when her feet are within 8 px of its top and pushes her out otherwise; a 30-tick bracket tell before a cell lights and a 20-tick blink before it goes out.

| Pattern | Records | Numbers (simulated) |
| --- | --- | --- |
| Travelling bridge | B1, B2 (westward), H1, gauntlet B (eastward) | Cell k lights 8 ticks after cell k−1 and stays lit 110 ticks (Core Works' numbers on the 180 clock; cells past the period wrap into two windows). B1: start ticks 164–41 cross (58 of 180), B2: 164–31 (48) |
| Stair | The Spire stair s1–s2 | s1 32 px above floor 2, s2 16 px higher and directly under the slot (`delay` 150: s1 lights 7 ticks after the lift arrives). Hopping onto s1 at stair ticks 145–65 climbs (101 of 180) |
| Stepping stones | Gauntlet A | Four single cells three tiles apart over spikes, each lit 90 ticks, 30 ticks after the one before; the beam over the third stone burns at ticks 110–140. Stepping onto the first stone at ticks 164–26 crosses (43 of 180) |
| Gate floor | The last gate | Seven cells lit together while the gate is up |

### Frost (collapsing floor, `frost` skin; exists)

Existing collapse behavior and the Core Works skin (the `fortress` theme default) with thin ice's `shake: 40`: 32 px records hand a walker on (she needs 31 ticks to clear one) and drop a Nova who stands 40 ticks.

| Use | Records | Numbers (simulated) |
| --- | --- | --- |
| Runway into a beam | F1 (four records over a 32 px trench), F2 (five over spikes) | F1: start ticks 0–122 and 167–179 clear the lip beam (136 of 180). F2 has a beam mid-runway and one on the lip: start ticks 29–80 and 124–165 cross (94 of 180) |
| Updraft floor | Two records under the Spire updraft | See gusts |

### Flux wells (gravity well, `flux` skin; exists)

Existing well behavior and the Core Works skin (records name `flux`): timed 45 warning / 75 active / 60 off, a shift of `min(pull, d)·dx/d` toward the hub and `grav·dy/d` added to vertical speed inside radius `r`.

| Use | Record | Numbers (simulated) |
| --- | --- | --- |
| Float onto a lip | The court well (Core Works F2's numbers: hub 8 px short of the lip's edge and 26 px above its top, r 100, `grav` 0.2) | A held jump from the court floor beside the lip at well ticks 56–83 lands on the lip after the court beam has burned (28 of 180) |
| Drag into a wall | The lantern well (hub inside the hidden loft, 8 px behind the wall face, r 44) | A walking Nova is never inside it (her centre is 69 px below the hub); a held jump beside the face while it pulls floats her into the loft (S2) |

## Route

| Section | Columns | Floor | Content |
| --- | --- | --- | --- |
| 1 Arrival | 46–60 | 16 | Start. **L0 (harmless):** the lesson beam fires behind her. Walker |
| 2 Laser wave | 61–75 | 16 | **L1 (forced):** three beams firing in a wave. Shellguard |
| 3 Gatehouse | 76–92 | 16 | **P1 → L2 (forced):** a tower gate, a three-tile pocket (Crawler), a beam |
| 4 CP 1 and the runways | 93–129 | 16 | **CP 1.** **F1 (harmless):** frost over a 32 px trench to a beam on the lip (small health in the trench). Lancer. **F2 (lethal):** frost over spikes with a beam mid-runway and one on the lip |
| 5 Leg 1 end | 130–149 | 16 | Turret on its perch, Gnat. The floor ends over the drop hall |
| 6 Drop hall | 150–161 | 16 → 24 | **The drop:** 128 px to **CP 2**. A crosswind blows across the hall's upper half toward a dark opening on the far wall (S3); small energy by that wall |
| 7 Undercroft (westward) | 149 → 46 | 24 | **B1 (forced):** a westward bridge over a 32 px pit with four chasing beams (small energy in the pit). Hopper. A beam sinks into a two-tile pit with no visible bottom (S1). Walker. **B2 (lethal):** the same over spikes. Juggernaut, Gnat, Shellguard by the Spire door |
| 8 The Spire | 24–43 | 25 → 19 → 13 → 7 | **Floor 1 (forced):** the lift, its slot beam burning during the slam and hold; board the rising head. **Floor 2:** the hard-light stair (Gnat). **Floor 3 (a miss costs the stair):** frost round an updraft that lifts her through the Crown's floor |
| 9 Crown: the spire top | 34–55 | 7 | **CP 3.** Rest. The spire lantern rises at the west end, a well's ring cutting its face (S2) |
| 10 Crown: the gust court | 56–90 | 7 | **G1 (harmless):** a gust over a 16 px dip to a beam on the far lip (small health in the dip). **G2 (lethal):** a gust bridge over spikes, a beam across its path |
| 11 Crown: field 1 | 91–125 | 7 | Bomber, turret on its perch, Walker. **CP 4** |
| 12 Crown: the headwind | 126–165 | 7 | **H1 (lethal):** a hard-light bridge under a timed headwind. Lancer |
| 13 Sunken court | 166–199 | 13 → 7 | **The court:** a 96 px drop into a courtyard (Juggernaut, Gnat). **Float (forced):** the court well lifts a held jump onto the east lip after the lip's beam |
| 14 CP 5 | 200–210 | 7 | **CP 5.** Rest |
| 15 The gauntlet | 211–252 | 7 | **A (lethal):** hard-light stepping stones, a beam over the third. Island. **B → C (lethal):** a hard-light bridge that ends at a gust bridge. Island 2: rest (large health, large energy) |
| 16 Crown: field 3 | 253–315 | 7 | Hive Carrier, turret on its perch, Shellguard, Bomber, Lancer |
| 17 The last gate | 316–322 | 7 | **Gate + floor (lethal):** a tower gate over a hard-light floor that is lit only while the gate is up |
| 18 Throne forecourt | 323–367 | 7 → 11 | Rest; two steps down into the forecourt (large health, large energy); the shutter at col 368 |
| Arena | 368–383 | 11 | `BOSS_ROOM` at rows 0–13; `bossRoomY` 0; boss marker col 379, row 10 |

Rhythm: calm arrival and lesson beam → forced wave → forced gate pair → checkpoint → harmless runway → Lancer → lethal runway → turret and Gnat → wow drop into the hall → checkpoint → forced chasing bridge → the beam well → lethal chasing bridge → Undercroft fight (Juggernaut) → the Spire (lift, stair, updraft: three forced rises, each miss safe) → out onto the Crown under the orbital sky → checkpoint (rest) → harmless then lethal gust pairs → field fight → checkpoint → lethal headwind bridge → drop into the court fight → forced float → checkpoint (rest) → the gauntlet (lethal) → rest on island 2 → field fight → the last gate (lethal) → rest and supplies → Overlord Zenith.

Bot timings (plain jumps, enemies not modelled, waiting at each machine): CP 1 at tick 568, CP 2 at 1,395, Spire floor 2 at 3,083, floor 3 at 3,352, the Crown at 3,594, CP 3 at 3,609, CP 4 at 4,521, the court floor at 5,176, CP 5 at 5,649 and the door at 7,556 (126 s; Core Works' bot took 6,680). From start delays of 0–290 ticks the bot always finished, and from every checkpoint retry (clock restarted in its grace) it reached the door. The required traversal is about 580 columns plus the Spire's 288 px climb, the 128 px drop and the court; the arena and the secrets add nothing to it.

## Full layout grid

Every cell of the 384×28 map, in six bands of 64 columns. The three ruler lines give the hundreds, tens and units of the global column; the number on the left is the row. Tiles are 16 px; row `r` has top y = 16·r and column `c` has left x = 16·c.

Authored map characters (what `levels.ts` would contain):

| Char | Meaning |
| --- | --- |
| `#` | Solid terrain |
| `^` | Floor spikes, lethal |
| `.` | Air |
| `D` | Boss shutter (from `BOSS_ROOM`) |
| `@` | Start (col 50, row 15) |
| `C` | Checkpoint |
| `w` `t` `l` `c` `s` `h` `g` `b` `J` `H` | Walker, Turret, Lancer, Crawler, Shellguard, Hopper, Gnat, Bomber, Juggernaut, Hive Carrier |
| `e` `E` `p` `P` `L` | Small / large health, small / large energy, Extra Life |
| `B` | Boss position |

Metadata overlays, drawn on the grid for reading only. In these cells the authored map has `.`:

| Char | Meaning |
| --- | --- |
| `+` | Hard-light cell (pulse record) |
| `_` | Frost cell (collapse record) |
| `\|` | Laser beam column (strike record; the beam is 8 px wide inside the cell) |
| `/` `<` `>` `A` | Gust zone: diagonal bridge `[1, −1]`, headwind `[−1, 0]`, crosswind `[1, 0]`, updraft `[0, −1]` |
| `H` | Raised crusher head (gate or lift) |
| `O` | Flux well hub |
| `;` | Hidden air painted as ground behind fake walls: the beam-well cellar, the gallery's far part and the lantern loft |

```text
cols 0-63
     0000000000000000000000000000000000000000000000000000000000000000
     0000000000111111111122222222223333333333444444444455555555556666
     0123456789012345678901234567890123456789012345678901234567890123
  0  ##################################..............................
  1  ##############################;;;O..............................
  2  ##############################;PE;......................////////
  3  ##################################......................////////
  4  ##################################......................////////
  5  ##################################......................////////
  6  ##################################....AA..C.............////////
  7  ######################################AA################////e///
  8  ########################..............AA....####################
  9  ########################..............AA....####################
 10  ########################..............AA....####################
 11  ########################..............AA....##...........|.....|
 12  ########################..............AA....##...........|.....|
 13  ################################..###____#####...........|.....|
 14  ########################....................##...........|.....|
 15  ########################.................g..##....@......|...w.|
 16  ########################........+...........####################
 17  ########################.......+............####################
 18  ########################..........HH........####################
 19  ##################################|.##########..................
 20  ########################..........|.............................
 21  ########################..........|.............................
 22  ########################..........|.............................
 23  ########################..........|.................s...........
 24  ########################....................####################
 25  ################################################################
 26  ################################################################
 27  ################################################################

cols 64-127
     0000000000000000000000000000000000001111111111111111111111111111
     6666667777777777888888888899999999990000000000111111111122222222
     4567890123456789012345678901234567890123456789012345678901234567
  0  ...|..........|.................................................
  1  ...|..........|.................................................
  2  //.|....//////|/////............................................
  3  //.|....//////|/////........b..................................<
  4  //.|....//////|/////...........................................<
  5  //.|....//////|/////................t..........................<
  6  //.|....//////|/////................#.....w...........C........<
  7  //######//////|/////############################################
  8  ########^^^^^^^^^^^^############################################
  9  ################################################################
 10  ################################################################
 11  ..|..|......##HH###..|....................|...............|.....
 12  ..|..|......##..###..|....................|...............|.....
 13  ..|..|...............|....................|...............|.....
 14  ..|..|...............|....................|...............|.....
 15  ..|..|....s.......c..|.......C............|.....l.........|.....
 16  ##################################________############__________
 17  ##################################...e....############^^^^^^^^^^
 18  ################################################################
 19  ........................|..|..|..|..............|.............|.
 20  g.......................|..|..|..|..............|.............|.
 21  ........................|..|..|..|..............|.............|.
 22  ........................|..|..|..|..............|.............|.
 23  ..........J.............|..|..|..|......w.......|.....h.......|.
 24  ######################++++++++++++++############|.############++
 25  ######################^^^^^^^^^^^^^^####;;;;;;;;|.############|.
 26  ########################################;E;L;;;;|###############
 27  ################################################################

cols 128-191
     1111111111111111111111111111111111111111111111111111111111111111
     2233333333334444444444555555555566666666667777777777888888888899
     8901234567890123456789012345678901234567890123456789012345678901
  0  ................................................................
  1  ................................................................
  2  ................................................................
  3  <<<<<<<<<<<.....................................................
  4  <<<<<<<<<<<.....................................................
  5  <<<<<<<<<<<.....................................................
  6  <<<<<<<<<<<...........l.........................................
  7  ++++++++++############################..........................
  8  ^^^^^^^^^^############################..........................
  9  ######################################.........g................
 10  ######################################..........................
 11  |.....................>>>>>>>>>>>>####..........................
 12  |................g....>>>>>>>>>>>>####................J.........
 13  |.....................>>>>>>>>>>>>##############################
 14  |.........t...........>>>>>>>>>>>>##############################
 15  |.........#...........>>>>>>>>>>>>##############################
 16  ######################>>>>>>>>>>>>..;;;;;;######################
 17  ######################..............;;;;L;######################
 18  ######################............##############################
 19  .|..|..|..........................##############################
 20  .|..|..|..........................##############################
 21  .|..|..|..........................##############################
 22  .|..|..|..........................##############################
 23  .|..|..|...........C...........p..##############################
 24  ++++++++++######################################################
 25  .|.p|..|..######################################################
 26  ################################################################
 27  ################################################################

cols 192-255
     1111111122222222222222222222222222222222222222222222222222222222
     9999999900000000001111111111222222222233333333334444444444555555
     2345678901234567890123456789012345678901234567890123456789012345
  0  ....|.....................|.....................................
  1  ....|.....................|.....................................
  2  ....|.....................|..............//////////.............
  3  ....|.....................|..............//////////.............
  4  ....|.....................|..............//////////.............
  5  ...O|.....................|..............//////////.............
  6  ....|.....C...............|..............//////////...E.P.......
  7  ....################+..+..+..+###++++++++//////////#############
  8  .......#############^^^^^^^^^^###^^^^^^^^^^^^^^^^^^#############
  9  .......#########################################################
 10  .......#########################################################
 11  .......#########################################################
 12  .......#########################################################
 13  ################################################################
 14  ################################################################
 15  ################################################################
 16  ################################################################
 17  ################################################################
 18  ################################################################
 19  ################################################################
 20  ################################################################
 21  ################################################################
 22  ################################################################
 23  ################################################################
 24  ################################################################
 25  ################################################################
 26  ################################################################
 27  ################################################################

cols 256-319
     2222222222222222222222222222222222222222222233333333333333333333
     5555666666666677777777778888888888999999999900000000001111111111
     6789012345678901234567890123456789012345678901234567890123456789
  0  ............................................................####
  1  ............................................................####
  2  ............H...............................b...............##HH
  3  ............................................................##..
  4  ................................................................
  5  ........................t.......................................
  6  ........................#...........s.............l.............
  7  ############################################################++++
  8  ############################################################^^^^
  9  ################################################################
 10  ################################################################
 11  ################################################################
 12  ################################################################
 13  ################################################################
 14  ################################################################
 15  ################################################################
 16  ################################################################
 17  ################################################################
 18  ################################################################
 19  ################################################################
 20  ################################################################
 21  ################################################################
 22  ################################################################
 23  ################################################################
 24  ################################################################
 25  ################################################################
 26  ################################################################
 27  ################################################################

cols 320-383
     3333333333333333333333333333333333333333333333333333333333333333
     2222222222333333333344444444445555555555666666666677777777778888
     0123456789012345678901234567890123456789012345678901234567890123
  0  ###.............................................################
  1  ###.............................................################
  2  ###.............................................#..............#
  3  ###.............................................#..............#
  4  ................................................#..............#
  5  ................................................#..............#
  6  ................................................#..............#
  7  +++#######################......................#..............#
  8  ^^^#######################......................D..............#
  9  #############################...................D..............#
 10  #############################.......E.P.........D..........B...#
 11  ################################################################
 12  ################################################################
 13  ################################################################
 14  ################################################################
 15  ################################################################
 16  ################################################################
 17  ################################################################
 18  ################################################################
 19  ################################################################
 20  ################################################################
 21  ################################################################
 22  ################################################################
 23  ################################################################
 24  ################################################################
 25  ################################################################
 26  ################################################################
 27  ################################################################
```

## Terrain rectangles

Global tile rectangles `[col, row, w, h, char]`, applied in order over a solid 384×28 mass. Markers are stamped next, then the `BOSS_ROOM` chunk at col 368, row 0.

| # | Rect | Purpose |
| --- | --- | --- |
| 1 | [0,0,384,28,'#'] | Citadel mass; every space is carved from it |
| 2 | [46,11,104,5,'.'] | Leg 1 corridor (cols 46-149, rows 11-15, 80 px headroom) |
| 3 | [76,11,7,2,'#'] | Gatehouse block over the passage (cols 76-82, rows 11-12; 48 px passage under it) |
| 4 | [78,11,2,2,'.'] | Gate P1 slot (cols 78-79, rows 11-12; the raised head leaves 12 px above it) |
| 5 | [98,16,8,2,'.'] | F1 lesson trench (cols 98-105, rows 16-17, 32 px; floor row 18, y288); frost cells on row 16 |
| 6 | [118,16,10,1,'.'] | F2 frost cells (cols 118-127, row 16) |
| 7 | [118,17,10,1,'^'] | F2 spikes (row 17) |
| 8 | [138,15,1,1,'#'] | Leg 1 turret perch |
| 9 | [150,11,12,13,'.'] | Drop hall (cols 150-161, rows 11-23; floor row 24, y384) |
| 10 | [162,16,8,2,'.'] | Crosswind gallery (cols 162-169, rows 16-17; floor row 18, y288); far part hidden |
| 11 | [46,19,104,5,'.'] | Leg 2 corridor (cols 46-149, rows 19-23, 80 px headroom) |
| 12 | [126,24,12,2,'.'] | B1 pit under the first bridge (cols 126-137, rows 24-25, 32 px; floor row 26) |
| 13 | [112,24,2,3,'.'] | Beam well (cols 112-113, rows 24-26; floor row 27, y432) |
| 14 | [113,26,1,1,'#'] | Beam well step (col 113, top y416) |
| 15 | [104,25,8,2,'.'] | Beam well cellar (cols 104-111, rows 25-26); hidden |
| 16 | [86,24,14,1,'.'] | B2 bridge cells (cols 86-99, row 24) |
| 17 | [86,25,14,1,'^'] | B2 spikes (row 25) |
| 18 | [44,20,2,4,'.'] | Spire doorway (cols 44-45, rows 20-23; floor row 24) |
| 19 | [24,20,20,5,'.'] | Spire floor 1 (rows 20-24; floor row 25, y400) |
| 20 | [34,19,2,1,'.'] | Lift slot (cols 34-35, row 19) |
| 21 | [24,14,20,5,'.'] | Spire floor 2 (rows 14-18; floor row 19, y304) |
| 22 | [32,13,2,1,'.'] | Stair slot (cols 32-33, row 13) |
| 23 | [24,8,20,5,'.'] | Spire floor 3 (rows 8-12; floor row 13, y208) |
| 24 | [37,13,4,1,'.'] | Frost cells round the updraft (cols 37-40, row 13) |
| 25 | [38,7,2,1,'.'] | Updraft slot through the crown floor (cols 38-39, row 7) |
| 26 | [34,0,334,7,'.'] | Crown air (cols 34-367, rows 0-6); the spire lantern (cols 30-33) is the west wall |
| 27 | [30,1,4,2,'.'] | Lantern loft (cols 30-33, rows 1-2; floor row 3, y48); hidden |
| 28 | [56,7,10,1,'.'] | G1 dip (cols 56-65, row 7; floor row 8, y128) |
| 29 | [72,7,12,1,'.'] | G2 moat (cols 72-83, row 7) |
| 30 | [72,8,12,1,'^'] | G2 spikes (row 8) |
| 31 | [100,6,1,1,'#'] | Field 1 turret perch |
| 32 | [128,7,10,1,'.'] | H1 headwind bridge cells (cols 128-137, row 7) |
| 33 | [128,8,10,1,'^'] | H1 spikes (row 8) |
| 34 | [166,7,30,6,'.'] | Sunken court (cols 166-195, rows 7-12; floor row 13, y208) |
| 35 | [196,8,3,5,'.'] | Recess under the court lip (cols 196-198, rows 8-12) |
| 36 | [212,7,10,1,'.'] | Gauntlet A: stepping-stone moat (cols 212-221, row 7) |
| 37 | [212,8,10,1,'^'] | Gauntlet A spikes (row 8) |
| 38 | [225,7,18,1,'.'] | Gauntlet B bridge cells (cols 225-232) and gust moat C (cols 233-242), row 7 |
| 39 | [225,8,18,1,'^'] | Gauntlet B and C spikes (row 8) |
| 40 | [280,6,1,1,'#'] | Field 3 turret perch |
| 41 | [316,0,7,4,'#'] | Throne gatehouse (cols 316-322, rows 0-3; 48 px passage under it) |
| 42 | [316,7,7,1,'.'] | Gatehouse floor cells (cols 316-322, row 7) |
| 43 | [316,8,7,1,'^'] | Gatehouse spikes (row 8) |
| 44 | [318,2,2,2,'.'] | Last gate slot (cols 318-319, rows 2-3; the raised head leaves 12 px above it) |
| 45 | [346,7,22,4,'.'] | Throne forecourt (cols 346-367, rows 7-10; floor row 11, y176) |
| 46 | [346,9,3,2,'#'] | Forecourt step (cols 346-348, top y144) |

Back walls: the Command Halls, the drop hall, the gallery's mouth, the Undercroft, the beam well and the three Spire floors are interior and need rear walls (the Zenith room modules, dressed per [art](#art-and-audio-notes)). The Crown (rows 0–6 from col 34), the G1 dip, the sunken court and the throne forecourt are exterior: they show the orbital sky and the far and mid parallax at camera y 0, which no earlier stage on this theme does at this scale. The metadata cells (`+`, `_`) are air with a back wall or sky behind them (the lesson about back walls behind `T_SLAB` cells). Hidden cells (`zenithHiddenCells`, painted as ground like `highwayHiddenCells`, with fake walls drawn over the actors): `[104, 25, 8, 2]` (the beam-well cellar; the pit stays visible), `[164, 16, 6, 2]` (the gallery's far part; its mouth, cols 162–163, stays visible) and `[30, 1, 4, 2]` (the lantern loft, including its face cell at col 33).

## Hazard records

Delays are extra ticks after the 60-tick grace. Every record's cycle is 180 ticks, so the "clock" below is `(playAge − 60 − delay) mod 180`.

### Laser grid (`strike`, skin `laser`; new skin)

Every beam: `kind: 'strike'`, `skin: 'laser'`, `period: 180`, `warning: 45`, `active: 30`, `delay: 0`, no `pushDir` (pushed away from the beam's centre). The beam is active while `(clock + phaseOffset) mod 180` is in [45, 75); the last column converts that to clock ticks.

| ID | Rect (world px) | Column | Beam | Period | Warning / active | phaseOffset | Active at clock ticks | Role |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `zenith-laser-l0` | [916,176,8,80] | 57 | y176-256 | 180 | 45 / 30 | 0 | [45,75) | L0 lesson beam |
| `zenith-laser-l1a` | [1012,176,8,80] | 63 | y176-256 | 180 | 45 / 30 | 0 | [45,75) | L1 fence |
| `zenith-laser-l1b` | [1060,176,8,80] | 66 | y176-256 | 180 | 45 / 30 | 156 | [69,99) | L1 fence |
| `zenith-laser-l1c` | [1108,176,8,80] | 69 | y176-256 | 180 | 45 / 30 | 132 | [93,123) | L1 fence |
| `zenith-laser-l2` | [1364,176,8,80] | 85 | y176-256 | 180 | 45 / 30 | 45 | [0,30) | L2 beam past the gate |
| `zenith-laser-l3` | [1700,176,8,80] | 106 | y176-256 | 180 | 45 / 30 | 0 | [45,75) | F1 runway lip beam |
| `zenith-laser-l4a` | [1956,176,8,80] | 122 | y176-256 | 180 | 45 / 30 | 0 | [45,75) | F2 mid-runway beam |
| `zenith-laser-l4b` | [2052,176,8,80] | 128 | y176-256 | 180 | 45 / 30 | 21 | [24,54) | F2 lip beam |
| `zenith-laser-b1-0` | [2164,304,8,112] | 135 | y304-416 | 180 | 45 / 30 | 145 | [80,110) | B1 chasing beam |
| `zenith-laser-b1-1` | [2116,304,8,112] | 132 | y304-416 | 180 | 45 / 30 | 113 | [112,142) | B1 chasing beam |
| `zenith-laser-b1-2` | [2068,304,8,112] | 129 | y304-416 | 180 | 45 / 30 | 81 | [144,174) | B1 chasing beam |
| `zenith-laser-b1-3` | [2020,304,8,112] | 126 | y304-416 | 180 | 45 / 30 | 49 | [176,180) + [0,26) | B1 chasing beam |
| `zenith-laser-well` | [1796,304,8,128] | 112 | y304-432 | 180 | 45 / 30 | 0 | [45,75) | S1 beam into the well |
| `zenith-laser-b2-0` | [1556,304,8,96] | 97 | y304-400 | 180 | 45 / 30 | 155 | [70,100) | B2 chasing beam |
| `zenith-laser-b2-1` | [1508,304,8,96] | 94 | y304-400 | 180 | 45 / 30 | 123 | [102,132) | B2 chasing beam |
| `zenith-laser-b2-2` | [1460,304,8,96] | 91 | y304-400 | 180 | 45 / 30 | 91 | [134,164) | B2 chasing beam |
| `zenith-laser-b2-3` | [1412,304,8,96] | 88 | y304-400 | 180 | 45 / 30 | 59 | [166,180) + [0,16) | B2 chasing beam |
| `zenith-laser-a1` | [1076,0,8,112] | 67 | y0-112 | 180 | 45 / 30 | 95 | [130,160) | G1 beam on the far lip |
| `zenith-laser-a2` | [1252,0,8,128] | 78 | y0-128 | 180 | 45 / 30 | 130 | [95,125) | G2 mid-moat beam |
| `zenith-laser-court` | [3140,0,8,112] | 196 | y0-112 | 180 | 45 / 30 | 155 | [70,100) | Court beam over the lip |
| `zenith-laser-ga` | [3492,0,8,128] | 218 | y0-128 | 180 | 45 / 30 | 115 | [110,140) | Gauntlet A beam over stone 3 |
| `zenith-laser-lift` | [556,304,8,76] | 34 | y304-380 | 180 | 45 / 30 | 0 | [45,75) | Beam down the lift slot during the slam and hold |

### Hard-light (`pulse`, skin `hardlight`)

| ID | Period | Delay | Cells (col,row: on-window) | Role |
| --- | --- | --- | --- | --- |
| `zenith-light-b1` | 180 | 0 | 137,24: [0,110); 136,24: [8,118); 135,24: [16,126); 134,24: [24,134); 133,24: [32,142); 132,24: [40,150); 131,24: [48,158); 130,24: [56,166); 129,24: [64,174); 128,24: [0,2) + [72,180); 127,24: [0,10) + [80,180); 126,24: [0,18) + [88,180) | B1 westward travelling bridge (32 px pit) |
| `zenith-light-b2` | 180 | 0 | 99,24: [0,110); 98,24: [8,118); 97,24: [16,126); 96,24: [24,134); 95,24: [32,142); 94,24: [40,150); 93,24: [48,158); 92,24: [56,166); 91,24: [64,174); 90,24: [0,2) + [72,180); 89,24: [0,10) + [80,180); 88,24: [0,18) + [88,180); 87,24: [0,26) + [96,180); 86,24: [0,34) + [104,180) | B2 westward travelling bridge (spikes) |
| `zenith-light-h1` | 180 | 120 | 128,7: [0,110); 129,7: [8,118); 130,7: [16,126); 131,7: [24,134); 132,7: [32,142); 133,7: [40,150); 134,7: [48,158); 135,7: [56,166); 136,7: [64,174); 137,7: [0,2) + [72,180) | H1 eastward bridge under the headwind |
| `zenith-light-ga` | 180 | 0 | 212,7: [0,90); 215,7: [30,120); 218,7: [60,150); 221,7: [90,180) | Gauntlet A stepping stones |
| `zenith-light-gb` | 180 | 0 | 225,7: [0,110); 226,7: [8,118); 227,7: [16,126); 228,7: [24,134); 229,7: [32,142); 230,7: [40,150); 231,7: [48,158); 232,7: [56,166) | Gauntlet B eastward bridge into the gust |
| `zenith-light-gate` | 180 | 0 | 316,7: [0,50) + [110,180); 317,7: [0,50) + [110,180); 318,7: [0,50) + [110,180); 319,7: [0,50) + [110,180); 320,7: [0,50) + [110,180); 321,7: [0,50) + [110,180); 322,7: [0,50) + [110,180) | Gatehouse floor, lit while the last gate is up |
| `zenith-light-stair` | 180 | 150 | 31,17: [0,110); 32,16: [30,150) | Spire stair s1-s2 |

Authoring rules kept by the script: no pulse cell under a checkpoint, an item or an enemy marker; every travelling bridge lights from the lip Nova stands on toward the far side; the stair's `delay` (150) puts s1's first light 7 ticks after the lift's head stops at floor 2; the gate floor is lit for the gate's whole open window (clock 110–230) so it adds the spikes' threat without adding a second timing.

### Frost (`collapse`, skin `frost`)

| ID | Rect (world px) | Tiles | Shake | Role |
| --- | --- | --- | --- | --- |
| `zenith-frost-f1-0` | [1568,256,32,16] | cols 98-99, row 16 | 40 | F1 lesson runway (32 px trench) |
| `zenith-frost-f1-1` | [1600,256,32,16] | cols 100-101, row 16 | 40 | F1 lesson runway (32 px trench) |
| `zenith-frost-f1-2` | [1632,256,32,16] | cols 102-103, row 16 | 40 | F1 lesson runway (32 px trench) |
| `zenith-frost-f1-3` | [1664,256,32,16] | cols 104-105, row 16 | 40 | F1 lesson runway (32 px trench) |
| `zenith-frost-f2-0` | [1888,256,32,16] | cols 118-119, row 16 | 40 | F2 runway (spikes) |
| `zenith-frost-f2-1` | [1920,256,32,16] | cols 120-121, row 16 | 40 | F2 runway (spikes) |
| `zenith-frost-f2-2` | [1952,256,32,16] | cols 122-123, row 16 | 40 | F2 runway (spikes) |
| `zenith-frost-f2-3` | [1984,256,32,16] | cols 124-125, row 16 | 40 | F2 runway (spikes) |
| `zenith-frost-f2-4` | [2016,256,32,16] | cols 126-127, row 16 | 40 | F2 runway (spikes) |
| `zenith-frost-updraft-0` | [592,208,32,16] | cols 37-38, row 13 | 40 | Spire floor 3 frost round the updraft |
| `zenith-frost-updraft-1` | [624,208,32,16] | cols 39-40, row 13 | 40 | Spire floor 3 frost round the updraft |

Every record is 32 px wide with the 40-tick shake and respawns (the default).

### Gusts (`force`, skin `blower`)

| ID | Rect (world px) | Tiles | dir | Timing | Role |
| --- | --- | --- | --- | --- | --- |
| `zenith-gust-hall` | [2400,176,192,96] | cols 150-161, y176-272 | [1, 0] | timed, delay 0 | S3 crosswind across the drop hall |
| `zenith-updraft-spire` | [608,96,32,112] | cols 38-39, y96-208 | [0, -1] | timed, delay 0 | Spire floor 3 updraft to the crown |
| `zenith-gust-g1` | [896,32,160,96] | cols 56-65, y32-128 | [1, -1] | timed, delay 0 | G1 gust over the lesson dip (harmless) |
| `zenith-gust-g2` | [1152,32,192,96] | cols 72-83, y32-128 | [1, -1] | timed, delay 0 | G2 gust bridge over spikes |
| `zenith-wind-h1` | [2032,48,192,64] | cols 127-138, y48-112 | [-1, 0] | timed, delay 0 | H1 headwind over the bridge |
| `zenith-gust-gc` | [3728,32,160,96] | cols 233-242, y32-128 | [1, -1] | timed, delay 31 | Gauntlet C gust bridge |

### Portcullis gates (`crusher`, skin `portcullis`)

| ID | Rect (world px) | Columns | Raised head | Slammed head | Travel | Delay | Role |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `zenith-gate-p1` | [1248,160,32,96] | 78-79 | y188-208 | y236-256 | 48 | 0 | Gatehouse P1 (tower gate) |
| `zenith-lift-spire` | [544,272,32,128] | 34-35 | y300-320 | y380-400 | 80 | 0 | Spire lift: floor 1 to floor 2 |
| `zenith-gate-last` | [5088,16,32,96] | 318-319 | y44-64 | y92-112 | 48 | 0 | Last gate before the throne |

The two tower gates' slots leave 12 px above the raised head, so a rider carried up by the gate is pushed out rather than parked in a pocket (an earlier draft had a 28 px pocket above each raised head: reachable and empty).

### Flux wells (`physics`, skin `flux`)

| ID | Hub (world px) | r | pull | grav | Timing | Role |
| --- | --- | --- | --- | --- | --- | --- |
| `zenith-well-lantern` | (536, 30) | 44 | 1.0 | 0.2 | timed, delay 0 | S2 lantern well (hub inside the hidden loft) |
| `zenith-well-court` | (3128, 86) | 100 | 1.0 | 0.2 | timed, delay 0 | Court float onto the east lip |

Circles in world px. No circle covers a checkpoint's standing centre point or an enemy marker; the lantern well's circle covers its own cache (wells do not move items). The court well's circle covers the lip's first tiles and the beam over them, so a Nova who lands while it still pulls keeps walking east (net 0.5 px/tick) or slides back into the court (safe).

There are no conveyors, platforms, bounce pads, tremors, water or materials on this stage, and no record reaches the arena (the last is the throne gate at col 322).

## Markers

| Col, row | Marker | Note |
| --- | --- | --- |
| 31,2 | `P` | Spire lantern loft (S2) |
| 32,2 | `E` | Spire lantern loft (S2) |
| 41,15 | `g` | Spire floor 2 Gnat |
| 42,6 | `C` | CP 3 |
| 50,15 | `@` | Start |
| 52,23 | `s` | Shellguard by the spire door |
| 60,7 | `e` | G1 dip floor |
| 61,15 | `w` | Arrival Walker (the L1 beams hurt it too) |
| 64,20 | `g` | Undercroft Gnat |
| 74,15 | `s` | Shellguard before the gatehouse |
| 74,23 | `J` | Undercroft Juggernaut |
| 82,15 | `c` | Crawler in the gate pocket |
| 92,3 | `b` | Field 1 Bomber |
| 93,15 | `C` | CP 1 |
| 100,5 | `t` | Field 1 turret on its perch |
| 101,17 | `e` | F1 trench floor |
| 104,23 | `w` | Walker east of B2 |
| 105,26 | `E` | Beam well cellar (S1) |
| 106,6 | `w` | Field 1 Walker |
| 107,26 | `L` | Beam well cellar Extra Life (S1) |
| 112,15 | `l` | Lancer between the runways |
| 118,6 | `C` | CP 4 |
| 118,23 | `h` | Hopper before the beam well |
| 131,25 | `p` | B1 pit floor |
| 138,14 | `t` | Leg 1 turret on its perch |
| 145,12 | `g` | Gnat over the drop |
| 147,23 | `C` | CP 2 |
| 150,6 | `l` | Field 2 Lancer |
| 159,23 | `p` | Drop hall floor, by the east wall (draws the eye to the gallery mouth) |
| 168,17 | `L` | Crosswind gallery Extra Life (S3) |
| 175,9 | `g` | Court Gnat |
| 182,12 | `J` | Court Juggernaut |
| 202,6 | `C` | CP 5 |
| 246,6 | `E` | Island 2 rest |
| 248,6 | `P` | Island 2 rest |
| 268,2 | `H` | Field 3 Hive Carrier |
| 280,5 | `t` | Field 3 turret on its perch |
| 292,6 | `s` | Field 3 Shellguard |
| 300,2 | `b` | Field 3 Bomber |
| 306,6 | `l` | Field 3 Lancer |
| 356,10 | `E` | Throne forecourt rest |
| 358,10 | `P` | Throne forecourt rest |

Twenty-three enemies: three Walkers, three Shellguards, four Gnats, three Lancers, two Juggernauts, three Turrets (all on perches), two Bombers, a Crawler, a Hopper and a Hive Carrier. Every enemy marker is at least 176 px from the checkpoint on its floor. None stands or flies over a lethal span. Where Nova meets an enemy next to a span, it stands so that the knockback (away from the attacker) points away from the span: the leg 1 Lancer is met from the west after F1 (a knockback drops her into F1's harmless trench at worst), the Undercroft Hopper and Walker are met heading west (knockback east, away from the beam well and B2), and the field 2 and field 3 Lancers are met heading east (knockback west, away from the court edge and the last gate). The beams hurt enemies too (3 per burn): the arrival Walker patrols into L1's beams, which shows the player that rule early. Lasers do not hurt bosses.

## Checkpoints, door and arena

| Item | Position |
| --- | --- |
| Start | col 50, row 15 (x808, y256) |
| CP 1 | col 93, row 15: Command Halls, after the gatehouse |
| CP 2 | col 147, row 23: the drop hall floor, at the foot of the drop |
| CP 3 | col 42, row 6: the Crown, at the Spire's top |
| CP 4 | col 118, row 6: the Crown, after field 1 |
| CP 5 | col 202, row 6: the Crown, after the court |
| Door | col 368, rows 8–10; pre-door retry point x`368*16−40` (5848), y176 on the forecourt floor |
| Arena | `BOSS_ROOM` at cols 368–383, rows 0–13; floor row 11 (y176); `bossRoomY` 0; `ROOM()` gives left 5904, right 6128, floor 176, top 32 |

Each checkpoint has three clear columns on permanent floor, no machinery under them and no well circle, gust zone, beam or crusher column over them (checked by the script). Checkpoint activation is by column at the checkpoint's height (±16 px) east of it. CP 2 sits west of where the drop lands, so Nova activates it on landing (the Undercroft runs west); no floor at y368–400 east of col 147 is reachable before the drop except the hall floor itself. CP 3, CP 4 and CP 5 share the Crown's height and activate in order as she walks east; no other floor at y96–128 is reachable west of them before the Spire (the lantern loft, y48, is not within 16 px). Retry restarts every record in its grace (gates raised, cells off, frost intact, gusts and wells resting, beams dark), so nothing is active over a respawn point for 60 ticks, and the bot completes the route from every checkpoint.

## Secrets (implementer notes; the user wants to discover these in play)

Do not describe these placements to the user in chat. The three use different patterns, and differ from Citadel Ramparts' (a crusher ride down into a cellar, a pit-wall alcove, a teased expert gust climb) and Core Works' (a hard-light flight built past the route into a duct, a cross-leg glimpse, a frost sprint runway): the hazard's art reveals a hollow, the hazard drags Nova through a fake wall, and a gust catches her in mid-fall.

### Beam well: Extra Life and large health (the laser as the clue; S1)

- **Taught first.** L0 to B1 have shown that every beam fires from an emitter onto a receiver plate on the floor, and the stage has kept its rule that a drop whose bottom is off screen lands on safe floor.
- **Clue.** Between B1 and B2, a beam (`zenith-laser-well`, col 112) fires down into a two-tile pit (cols 112–113) instead of onto the floor. The pit is 48 px deep; from the Undercroft floor the camera shows 48 px below Nova's feet, so the pit's floor (y432) sits exactly at the bottom edge of the view and its receiver plate is never seen from the route (camera replay). No spikes show in it. A step (col 113, row 26) is visible inside it.
- **Way in.** Drop into the pit while the beam rests (clock 75–180 and 0–45, 150 of 180), then walk west into the pit's west wall, which is the fake wall of the cellar (cols 104–111, rows 25–26). The large health (col 105) and Extra Life (col 107) are inside. Random input from the Undercroft floor reached the cellar in 23 of 2,000 sequences (they must both drop in at a safe moment and walk into the wall).
- **Exit.** Walk east to the pit, hop onto the step (16 px) and jump out (32 px) onto the Undercroft floor; standing on the step keeps Nova east of the beam. 319 of 2,000 random sequences from the cellar reached the Undercroft floor.
- **Why it is sealed.** The cellar is enclosed by mass except for its side of the pit. Its items are inside the camera's view from the Undercroft floor (rows 25–26 are within 48 px of her feet), so they rely on the hidden-cell fake wall, which captures must confirm.
- Needs a positioned stage-check fixture: drop in at clock 80, walk west, collect, climb out; negative: a drop at clock 50 is hit by the beam.

### Spire lantern: large health and large energy (a well that drags Nova through a wall; S2)

- **Taught first.** Core Works taught that a flux well's ring is its reach and that a held jump inside a well floats.
- **Clue.** The Crown's west end is the spire lantern, the top of the citadel's west wall (cols 30–33). A flux well's coil sits inside it (hub (536, 30), hidden by the fake wall), so only its rim lights show: an arc of radius 44 emerging from the lantern's face and curving back into it, with filings streaming *into* the wall while it pulls. The arc is in view from the updraft exit, from CP 3 and from Spire floor 3 (camera replay).
- **Way in.** Stand against the face and make a held jump while the well pulls (clock 45–120): the well lifts her centre toward the hub's height (feet about 43) and drags her west through the face cell (col 33, hidden air) into the loft (floor y48). The large energy (col 31) and large health (col 32) are inside. Random sequences that avoid pressing jump against a wall got in 79 times in 2,000 with the well and 7 times without it (one of those replayed: a kick the filter let slip). A walking Nova is never in the circle, so nobody is pulled in by accident. Alternative (optional, kicks allowed): a jump against the face and one kick off it reaches the loft without the well (196 of 2,000 with kicks; the face is the lantern's solid lower part). A plain jump tops out at feet 58, 10 px below the loft floor, so without the well or a kick it stays closed.
- **Exit.** Walk east out of the loft and drop 64 px to the Crown. 1,839 of 2,000 random sequences from the loft reached the Crown floor.
- **Why it is sealed.** The loft is enclosed by mass except its east face cell. Its items are inside the camera's view on the Crown (the Crown is always at camera y 0), so they rely on the fake wall.
- Needs a positioned stage-check fixture: a held jump at the face at clock 50, float in, collect, walk out; negatives: the same jump at clock 130 (well off) bonks the face; a walker under the lantern is never pulled.

### Crosswind gallery: Extra Life (catching a gust in mid-fall; S3)

- **Taught first.** Citadel Ramparts taught that a gust carries a jumper; the drop hall is the first gust in this stage.
- **Clue.** The drop hall's upper half carries a timed crosswind blowing east (streaks, and pennants on the hall's west lip). Below the far wall's crosswind band is a dark two-tile opening, 32 px below leg 1's floor (cols 162–163, rows 16–17). The opening is not visible from leg 1's edge (it is 192 px east); it is visible from the hall floor once Nova walks east toward the small energy by the east wall (col 159). Most players will notice it there, on the way down.
- **Way in.** From leg 1's edge, a dash jump into the hall while the crosswind blows (dash 3.5 + push 1.4 px/tick over about 47 ticks of air) lands on the gallery's mouth: 101 of 180 phases in a deterministic sweep. A dash jump without the crosswind, or a walking jump with it, falls short into the hall (0 of 180 each). Alternative (optional, kicks allowed): a wall-kick climb up the hall's east wall from the hall floor reaches the mouth (111 of 2,000). The Extra Life (col 168) is inside the hidden far part.
- **Exit.** Drop out of the mouth into the hall (96 px) onto CP 2's floor. 1,136 of 2,000 random sequences from the gallery reached the hall or Undercroft floor.
- **Fail state.** A short jump lands in the hall beside CP 2: the main route.
- **Why it is sealed.** The gallery is enclosed by mass except its mouth; the Extra Life is behind the fake wall of the far part, and never in the camera's view on the route (closest 16 px outside).
- Needs a positioned stage-check fixture: from leg 1's edge, a dash jump at crosswind tick 60, collect, drop out; negatives: the same jump with the crosswind off, and a walking jump with it, land in the hall.

### Lesson rewards

- **F1 trench (small health)** pays off falling into the harmless runway lesson.
- **B1 pit (small energy)** pays off the forced bridge's pit.
- **G1 dip (small health)** pays off the harmless gust lesson.
- **Drop hall (small energy)** by the east wall draws the eye to the gallery's mouth (S3 clue).

## Reachability audit

Every ledge, block and wall face, assuming run, jump, dash jump and wall kicks. Rows marked *search* were tested by the randomized input search with the code's wall probe (2,000 sequences).

| Place | Reachable how | Result |
| --- | --- | --- |
| Arrival room west wall (cols 44–45) | Kick climb | Leg 1's ceiling (row 10); the Spire is behind 2 tiles of mass |
| Leg 1 ceiling and gatehouse block | Jumps bonk; kicks off the block's faces | Nothing; the gate slot leaves 12 px above the raised head |
| F1 trench | Fall in / hop out either side | Small health (lesson; escaping east is allowed) |
| F2 spike row | — | Lethal (see the damage-boost note) |
| Leg 1 turret perch | Jump | The turret's footing |
| Drop hall walls | East wall kick climb from the hall floor; the west lip is leg 1's floor | The gallery (S3) and back up to leg 1 (backtracking only) |
| Crosswind gallery | Dash jump in the crosswind, or kick climb (*search*) | Extra Life (S3) |
| B1 pit | Fall in / hop out either side | Small energy (lesson) |
| Beam well and cellar | Drop in, fake wall (*search*) | Extra Life and large health (S1) |
| B2 spike row | — | Lethal |
| Undercroft west end | Walk | The Spire door |
| Spire floor 1 walls and ceiling | Kick climbs to the ceiling (row 19) | Nothing; the lift slot's faces are out of kick range of the floor (*search*: 0 of 2,000 without the lift) |
| Spire floor 2 | The lift | The stair (*search*: 0 of 2,000 without it; see the skip table for an accepted s1 variation) |
| Spire floor 3 | The stair | The updraft (*search*: 0 of 2,000 without it); the frost drops a waiting Nova to floor 2 |
| Crown west landing (cols 34–37) and the lantern | Walk | The lantern loft (S2) |
| Lantern face and the citadel's west wall | Kick climb | The map top (solid); nothing |
| Crown floor everywhere | Walk | Main route; the map top is solid, 112 px above the Crown floor |
| G1 dip | Walk in, hop out | Small health (lesson) |
| G2, H1, gauntlet spike rows | — | Lethal |
| Field 1 and field 3 perches | Jump | Turret footings |
| Sunken court west wall (col 165) | Kick climb from the court floor | Back onto the Crown (backtracking only) |
| Sunken court east lip | The float (*search*: 0 of 2,000 without the well) | Main route |
| Recess under the lip (cols 196–198) | Walk | The court's east bay: it exists to keep the lip out of kick range; nothing in it, nothing reached from it |
| Island 1, island 2 | The gauntlet | Rest; island 2 has large health and large energy |
| Throne gatehouse | Passage only (it reaches the map top) | Nothing above it |
| Arena west face (col 368, rows 0–7) | Kick climb from the forecourt | The map top; nothing |

**Boots.** An air dash ignores gusts and wells and adds about 56 px of travel. Unlike Core Works this was simulated: with the air dash, 0 of 2,000 crossed G2 (192 px), B2 (224 px) or the gauntlet's bridge and gust (288 px) without their machines, and none rose a Spire floor or reached the court's lip without its machine. 2 of 2,000 crossed each of the three 160 px spans (F2's runway, H1's bridge, the gauntlet's stones) without them, with a dash jump and an air dash: an expert skip that the Boots earn (see [open questions](#open-questions)). The air dash also reaches the crosswind gallery without the crosswind (21 of 2,000 with kicks).

**Helmet.** No brittle ceilings and no falling objects on this stage.

**Invulnerability.** Spike tiles only kill when Nova is not invulnerable (`Player.update` checks `inv === 0`), and this stage hits Nova with beams over spikes on purpose. See the damage-boost row in the skip table.

## Skip analysis and planned negative checks

Every main-route challenge was rechecked for kicks off one-tile faces (lips, lit cells, frost cells, the perches, the gatehouse block, the slot lips and the court lip). Every row is a static simulation.

| Challenge | Possible skip | Why it fails | Negative check |
| --- | --- | --- | --- |
| P1 + L2 | Over the gatehouse; through the gate early | The gatehouse block hangs from leg 1's ceiling, so the passage is the only way. A walker setting off two tiles west of the gate at clock 3–24 is pinned; at 25–110 she waits against the lowered head and, walking on as it rises, meets L2 | Setting off at clock 10 dies pinned; at clock 60, walking on as the gate rises, is hit by L2 |
| F1 | Dash jump over the runway; through the trench | Allowed: F1 is the harmless lesson (its trench is 32 px). L3 on the lip still has to be timed | — |
| F2 | Dash jump over 160 px of runway | A dash jump gives 143.5 px: 0 of 2,000 crossed with the frost removed | Start clocks 0–28, 81–123 and 166–179 die or are hit |
| B1 | Through the pit | Allowed: B1 is forced (32 px pit); the chasing beams reach its floor, so walking through still meets them | — |
| B2 | Dash jump over 224 px of bridge | 0 of 2,000 crossed without the bridge | Start clocks 32–163 die |
| Spire floor 1 → 2 | Kick climbs to the lift slot | The slot's faces end their kick range at feet 340 and a floor jump tops out at 346; the slot is 160 px from the west wall: 0 of 2,000 without the lift | Without the lift, floor 2 is unreachable |
| Spire floor 2 → 3 | Wall climbs into the stair slot; kicks from s1 | First draft: the slot 32 px from the west wall, 7 of 400 climbed the wall into it. Now 128 px from it: 0 of 2,000 without the stair. **Accepted:** a jump from s1 into the slot and one kick off its side skips s2 (30 of 2,000 with s1 lit and s2 removed): it still needs s1 lit and saves at most 30 ticks | Without the stair cells, floor 3 is unreachable |
| Spire floor 3 → Crown | Kicks off the Crown slot's faces | Kick range ends at feet 148; a floor jump tops out at 154: 0 of 2,000 without the updraft | Without the updraft, the Crown is unreachable from the Spire |
| G2 | Dash jump over 192 px of spikes | 0 of 2,000 without the gust | Take-offs at clocks 47–179 and 0–6 die or are hit |
| H1 | Dash jump over 160 px into the headwind | 0 of 2,000 without the bridge and the wind | Walking on at wind clocks 146–81 dies |
| Sunken court | Kick climb up the lip | One-row lip over a three-tile recess: 0 of 2,000 without the well | Without the well the Crown east of the court is unreachable |
| Gauntlet A | Dash jump over 160 px of stones | 0 of 2,000 without the stones | Stepping on at clocks 27–163 dies |
| Gauntlet B → C | Dash jumps over 288 px | 0 of 2,000 without the bridge and gust; 0 of 2,000 with the bridge but without the gust | Walking on at clocks 24–163 dies |
| Last gate | Over the gatehouse; a dash jump over the floor | The gatehouse reaches the map top; the gate column blocks the passage whenever the floor is dark | Walking on at clocks 156–91 dies |
| Damage boost | A beam hit grants 80 ticks of invulnerability, during which a spike row does not kill | Counting hits as allowed instead of as failures raised random crossings with every machine present from 59 to 83 of 2,000 on F2, from 7 to 17 on B2 and from 30 to 40 on G2, and left the gauntlet's stones at 5; with G2's gust removed it stayed at 0. A hit forgives more often than it skips a machine | The stage check should measure it on F2, B2, G2 and gauntlet A |

## Camera audit plan (capture before handover)

The camera keeps Nova's feet at screen y176 and her centre at x128, clamped to the map (0–224 vertically; 0–5648 horizontally before the door). In the Command Halls (feet y256) the view is y80–304: the Crown's floor and a strip of sky (rows 5–6) show above leg 1's ceiling, so the first screen already shows the G1 gust and its small health on the roof, unreachable until the end of the loop. In the Undercroft (y384) it is y208–432; in the Spire floors y224–448, y128–352 and y32–256; on the Crown and in the sunken court the vertical clamp shows y0–224. The bot's whole main route was replayed through these rules, tick by tick:

- The beam-well pit is in view for about 190 ticks from the Undercroft; its floor (row 27) never enters the view (the drop is blind), while the cellar's rows and items are inside the view for about 290 ticks: hidden cells with a fake wall, which captures must confirm.
- The lantern's ring arc is in view for about 300 ticks (from Spire floor 3, the updraft exit and CP 3); the loft's items are in view for about 250 ticks behind the fake wall.
- The crosswind is in view for about 550 ticks (from leg 1's end, the hall, and later from the court rim); the gallery's mouth never enters the view on the bot's route (it walks west at once), which is why the hall's small energy sits by the east wall; the gallery's Extra Life never enters the view (closest 16 px outside).
- The Spire's east column is at the left edge of the first screen (cols 42–43, behind the arrival room's wall).

| Nova stands at | Must see | Must not see |
| --- | --- | --- |
| Start, col 50 (feet y256) | L0 and its emitter; the Crown's edge above | — |
| Gate pocket, col 82 | L2's emitter and receiver; the raised gate behind | — |
| F2 lip, col 117 | F2's frost and spikes and L4a (L4b, 176 px away, comes into view as she crosses) | — |
| Leg 1's edge, col 149 | The crosswind's streaks and pennants, the hall below | The gallery's Extra Life |
| Hall floor, col 159 (feet y384) | The gallery's mouth and the crosswind band above it | The gallery's Extra Life |
| B1 lip, col 138 | The bridge's first cells and its first two chasing emitters | — |
| Beam well, col 115 | The beam sinking into the pit, the step | The pit's floor, the cellar and its items |
| B2 lip, col 100 | B2's first cells and spikes and its first two chasing emitters | — |
| Spire floor 1, col 37 (feet y400) | The lift column, the slot beam | — |
| Spire floor 2, on the lift's head | s1, s2, the slot above | — |
| Spire floor 3, col 35 | The frost, the updraft's louvres and streaks | — |
| Updraft exit, col 40 (feet y112) | The lantern's ring arc, CP 3 | The loft's items |
| G2 lip, col 71 | G2's near spikes and A2's emitter and guide line (the far lip comes into view during the crossing) | — |
| H1 lip, col 127 | The bridge's first cells and the headwind's pennants | — |
| Court rim, col 165 | The court floor 96 px below and its Juggernaut | — |
| Court floor, col 195 (feet y208) | The well's ring, the lip and its beam | — |
| Gauntlet lip, col 211 | The first three stones and the beam over the third | — |
| Island 1, col 224 | Bridge B (the gust moat comes into view as she walks it) | — |
| Last gate lip, col 315 | The gate, its shadow, the dark floor and the spikes under it | — |

Also check that every carved interior has a back wall, that every beam's warning and burn read against both the interior walls and the orbital sky, that the frost and the hard-light read as different from the Crown's steel, that the sunken court reads as an open courtyard (sky above it), and that the hidden cells show as solid wall until Nova enters.

## Overlord Zenith

Keeps the [previous page](12-zenith-citadel.md#zenith-lifecycle-and-damage)'s contract except where listed: `zenith` keeps its 20×42 body and identity (now drawn as native pixel art, below), the grounded phase one, the transformation (enemy shots cleared, intangible, explosions, rise, full refill to 28 HP), the floating phase two, two 28 HP bars and the normal final defeat; contact 4, ordinary shots 3, the horizontal laser 5; special weapons deal 2 (`dmgMod`, no elemental weakness), the Buster 1/2/3 and Arms maximum charge 4; a shuffled bag per phase with no immediate repeat, harmless warnings, attack-owned projectiles with a bounded drain before recovery, and the attack table (Spread, Dash, Orbs, Warp; Laser, Rain, Spiral, Dive) with its timings. That contract is **not implemented**: today's `Zenith` in `src/bosses2.ts` picks attacks with `Math.random()` (repeats allowed), has no destination outline, beam preview or rain lane, no projectile ownership or drain, and its laser fires from `this.y + 24`. Implementing the previous page's contract is part of this plan's engine work. Every position below is relative to `ROOM()` (`l` 5904, `r` 6128, `floor` 176, `top` 32 for this arena), so the class also works in a translated arena.

Changes, with reasons:

- **Positions from `ROOM()`.** The previous page wrote fixed heights (laser target y120, body bottom at or above y144, beam centre y164) for the old one-band arena. They become `R.floor − 56`, `R.floor − 32` and `R.floor − 12`; the rain lanes stay `R.l + 37 / 112 / 187` with 64 px width.
- **Phase-two float band within a jump shot.** The current float target (`R.top + 38 ± 16`, body bottom 75–107) is mostly above a jump shot from the floor (at a jump's apex Nova's pellet spans y103–109). The Null Architect plan hit the same problem (standing shots passed under its float band). During the 70-tick vulnerable floats the target centre becomes `R.floor − 80 ± 12` (body bottom between `R.floor − 71` and `R.floor − 47`), so a jump shot reaches it; the attacks keep their own positions.
- **Linked sequences (new; the stage's signature in the fight).** Below 14 HP in phase two, each attack drawn from the bag is followed by its partner without a recovery in between: Laser → Dive, Rain → Spiral, Spiral → Laser, Dive → Rain. The partner keeps its full warning, which starts when the first attack's owned projectiles are gone (its drain), and the pair ends with one 90-tick vulnerable float instead of 70. The bag draws only first attacks, so no attack plays twice in a row. A 24-tick tell marks the link: Zenith's halo flares and the two attack icons flash in sequence on its chest core. Every pair was chosen so the second attack's safe answer is reachable from where the first leaves Nova: after Laser she is in the refuge behind the emitter (a wall strip), and Dive aims at her there (jump or run); after Rain she is in the announced lane, and Spiral's gaps cross every lane; after Spiral she is anywhere, and Laser's 70-tick preparation is designed for "start at either edge"; after Dive Zenith is low, and Rain's lane is announced 20 ticks before the first ball.
- **Damage kept**, including the laser's 5: it is the finale's single heaviest hit and is telegraphed for 70 ticks. Body plating gives 2/2/3.
- The arena has no world gimmicks; the stage's records stop at col 322.

Art and class work: the `Zenith` class rewrite in `src/bosses2.ts` (bag, outlines, the laser preview and refuge marks, rain lane marks, drains, the float band and the link). Warnings must stay readable through damage flashes and without relying on colour.

**Native pixel rework (owner decision, 2026-10-13).** Zenith's procedural sprites (`zenithSprites()`, which paints polygons and shaded blobs at load time) are replaced by native pixel art, like the Aegis Warden ([assets](../../../../assets/warden-rework-v1/README.md)) and the Null Architect ([assets](../../../../assets/architect-rework-v1/README.md)): hand-cleaned pixel maps at the game's 1× scale, embedded as row data in a new `src/zenith-boss-art-data.ts` with cached sprite factories in `src/zenith-boss-art.ts` (loaded before `bosses2.ts`). The design keeps Zenith's silhouette and violet, gold and crimson armor so the encounter still reads as the original game's overlord, and gives the two phases different bodies: a grounded, caped armored lord in phase one, and in phase two the same figure lifted into its halo (the cape opened into wing-like vanes, the chest core exposed). Poses: phase one idle, cast (spread and orbs), dash crouch and dash, warp outline and arrival, hurt; the transformation (two frames); phase two float, laser cast (arm toward the orb), dive, the link tell (halo flare), hurt; and a 40×40 portrait. The collision body stays 20×42 in both phases. Follow the boss rework lessons: supply the checkerboard guide, inspect the recovered native grid before packing, register a stable body pin (the chest core, since phase two floats and the vanes move) rather than the feet, and derive the warp outline from the registered runtime body. Review poses at 3× and in the arena at 2×, against the throne room's sky.

## Art and audio notes

- The `fortress` theme uses the owner-approved Zenith art: terrain (`zenithMaterialPx`, `zenithDeckPx`, `zenithGirderPx`), the blade spike beds, the room modules, the orbital sky and the far bastions and mid viaduct (`zenith-art.ts`, `zenith-backdrop.ts`; [art direction](../../../architecture/art-direction.md#zenith-citadel)). Most of the route after the Spire is **exterior at camera y 0** (the Crown and the court), the height at which the far and mid strips serve Zenith Citadel. The stage-art skill pass needs:
  - Command Halls (leg 1): banner-hung halls, consoles and Zenith sigils on the room modules; the gatehouse as a heavy violet block with the gate's housing; a cutaway strip of sky above the ceiling where the Crown shows.
  - Drop hall: a tall atrium with pennants on the west lip (the crosswind's tell) and the gallery's mouth as a dark service port.
  - Undercroft (leg 2): cold storage and cable trunks; the beam well's rim plated like the other emitters' receivers, but without a receiver plate.
  - The Spire: a shaft of three floors with the lift's guide rails, the stair's emitter nodes and the updraft's louvres; windows on the east wall looking toward the arrival room.
  - The Crown: battlements, antenna masts and the halo emitters' drones along the top edge; the spire lantern as a lit stone cap whose face the well's ring cuts.
  - Sunken court: an open courtyard with colonnades, the float well's coil on the east side, the lip's beam.
  - The throne gatehouse and forecourt: the largest Zenith sigil, braziers, the steps down to the shutter; the arena as the throne room, its rear wall open to the sky.
- Laser skin (new): see [the mechanic](#laser-grid-strike-zone-laser-skin-skin-new-mechanic-exists). It must read as a full-height barrier when active, as a harmless guide line while warning, and as nothing but an emitter and a plate when dark.
- Clues: the beam sinking into a pit without a plate; the ring arc cutting the lantern's face; the crosswind streaking toward the hall's far wall.
- Enemy palette: the existing `fortress` entry (magenta, gold, green) separates from the violet citadel and the orbital sky; check it against the orbital sky on the Crown.
- Audio: Storm's `arcwarn` / `arcstrike` cues fit the beam's timing (a brighter `laserwarn` / `laser` variant is optional); the other machines reuse their Ramparts and Core Works cues. The `final` song exists (148 BPM, B minor) and `finalboss` (178 BPM). Clear and ending cues unchanged.

## Engine work required

Ownership follows the stored preference: the hazard runtime and skins (items 1–2) go to a Haiku agent; the Opus coordinator owns `src/levels.ts`, the stage checks and the docs (items 3, 7, 8); the Zenith rewrite (item 4), its pixel rework (item 5) and the art pass (item 6) are separate tasks.

1. **Strike skin `laser`** (Haiku; `src/world.ts`, `src/world-art.ts`, `src/audio.ts`, `src/types/model.d.ts` if typed): timed `strike` records may name `skin: 'laser'` (validation accepts no skin or `laser` and rejects any other; trigger strikes keep requiring `snapper`). `drawWorldStrike` gets a `laser` branch: the emitter (a ceiling housing, or a halo drone at the rect top when the rect starts at y0), the receiver plate at the rect bottom, the three-step charge and dashed guide line while warning, the core with magenta and green edges while active. No behaviour change: same hitbox, damage, push-out, enemy damage and cues (Storm's records stay unskinned).
2. **Runtime contracts to verify** (Haiku; `tools/check-world.cjs`): a `laser` record hurts, pushes and harms enemies exactly like an unskinned strike; a beam whose rect starts at y0 is valid; a strike's `phaseOffset` with the 180 period gives the windows in the records table. These follow from the current code, but no stage uses skinned or y0 beams.
3. **Stage content** (coordinator; `src/levels.ts`): `zenithRects`, `zenithMarkers`, `zenithChunks()` (384×28, `BOSS_ROOM` copied at col 368, rows 0–13; door rows 8–10, `bossRoomY` 0 through the loader), `LEVEL_DATA.final.chunks` replaced, `gimmicks` (the 22 strike, 7 pulse, 11 collapse, 6 force, 3 crusher and 2 physics records above), `zenithHiddenCells` added to the loader's hidden-cell switch, and an interior painter replacing `paintZenithBackWalls()`'s fixed room list (it paints four rooms of the 176×14 map). No `permanents`, `materials` or `UPGRADE_DATA` changes. The compatibility unlock (`compatibilityFinal`) already applies only while `fortress2` has no map ([feature inventory](../../../live/features.md)); rerun `check-campaign.cjs`'s fortress chain once `final` has its new map (the lesson on gates keyed to maps).
4. **Overlord Zenith** (`src/bosses2.ts`): the previous page's contract (bag, outlines, beam and lane previews, ownership and drain) plus the changes above (positions from `ROOM()`, the float band, linked sequences).
5. **Overlord Zenith pixel rework** (art task; `src/zenith-boss-art-data.ts`, `src/zenith-boss-art.ts`, `src/bosses2.ts`, `src/boss-registry.ts` portrait, `index.html` load order): the poses and portrait under [Overlord Zenith](#overlord-zenith), replacing `zenithSprites()`; an inspector page like `tools/warden-visuals.html` and an asset README with the guide, prompts, recovery and before/after evidence.
6. **Fortress art** (stage-art skill pass): the dressing listed under art and the laser skin; captures at full resolution at each band's camera height (leg 1 y80, the Undercroft y208, the Spire y224/y128/y32, the Crown and the court y0). The art inspector's `final` entry (`tools/backdrop-visuals.html?stage=final`) compares saved frames of the old map and needs new frames.
7. **Tools** (coordinator): `tools/check-stages.cjs` gets the new `final` entry in `TALL` (start row 15; checkpoints (93, 15), (147, 23), (42, 6), (118, 6), (202, 6)); `ARENA_ROW` stays 0 (width 384, door col 368, boss col 379, as for the other fortress maps). A new `tools/check-zenith.cjs` route check (routes in `tools/zenith-route.cjs`) with the main route with and without enemies through the door, Overlord Zenith, the final clear and the ending, positioned fixtures for the beam well, the lantern float and the crosswind dash, the negatives above (including the damage boost and the Boots spans), recovery (B1 pit, Spire misses on every floor, the court) and every checkpoint retry.
8. **Docs** (coordinator): placement registry note (no permanents), implementation ledger and feature inventory updates.

The existing crusher, force, pulse, collapse, well, spike, hidden-cell and fake-wall behaviour is used unchanged.

## Verification of this design

Scratch Python scripts authored the map from the tables above and:

- **Static checks:** 28 rows of 384 cells; every marker on air with solid support (fliers excepted) and none on a pulse or frost cell; three turrets on one-tile perches; the Juggernauts' three rows of headroom; every pulse and frost cell air in the authored map; pulse windows valid; crusher columns valid with air along their heads' paths; every checkpoint with three clear floor columns and no machinery, well circle, gust zone, beam or crusher column over it; enemy distances to checkpoints; no record reaching the arena.
- **Main route bot:** plain jumps (held up to 22 ticks), waiting for each record's phase, riding the lift, the stair, the updraft, the gusts and the float, no dash and no kicks: reached the door at tick 7,556 from a stage start, finished from start delays of 0–290 ticks, and finished from every checkpoint with the clock restarted.
- **Scripted probes:** take-off windows by clock phase for every challenge (the numbers quoted in the mechanics tables), the crosswind dash with and without the gust and with and without the dash, and the lantern float.
- **Randomized searches** (segments of held direction, jump held 0–22 ticks, dash pressed at segment starts, a 60% chance to kick on wall contact; 360 ticks per sequence; random clock phase; 2,000 sequences per target, again without kicks for the secrets, with hits allowed for the damage boost, and with the Boots air dash for the long spans): the results quoted in the secrets, reachability and skip sections.
- **Camera:** the bot's route replayed through the camera rules, with the reward, hidden-room and clue rectangles.

The searches under-approximate an expert: their input family is finite, and they model no enemies or knockback. "Unreachable" results are evidence backed by the margins quoted above, not proof; they must be confirmed by real-input route checks once the stage exists. Enemy pressure was not simulated at all: the density, the Lancers beside lethal spans, the court fight and the field 3 crowd before the last gate need real-input combat routes and a playtest. Controller feel, the readability of twenty-two beams, whether "the second machine of each pair" is learnable at a glance, and fun need the user's playtest.

## Open questions

- **The damage boost.** Beam hits over spikes grant the usual 80 ticks of invulnerability, and spikes do not kill an invulnerable Nova, so some hits are survived by walking or dashing out of the spike row (F2: 59 → 83, B2: 7 → 17, G2: 30 → 40 of 2,000 random crossings once hits are allowed). No machine could be skipped this way in the searches (G2 without its gust stayed at 0 with hits allowed). If playtests show players walking spike rows on purpose, the engine option is the one some Mega Man games use, spikes that kill regardless of invulnerability; it would change every stage.
- **A Zenith Citadel material.** The obstacles rework lists reinforced blocks for fortress stages (Arms breaker shot or Quake). None is placed: a block would be "see block, shoot block" unless hidden behind a non-obvious use. A reinforced plug over the beam well, or a cracked slab in the court, could be added later without changing the route.
- **One accepted expert skip** (a jump from s1 into the stair slot and a kick off its side, skipping s2). If the owner wants it closed: drop s1, so s2 is a single 48 px step jumped from floor 2 under the slot's other half (a 6 px margin, the tightest rise the guide allows) and no lit cell stands beside the slot.
- **S3 is learned on a second visit** (the gallery's mouth is seen from the hall floor, below leg 1's edge, and the hall cannot be climbed back without kicks). A player who notices it can wall-kick up the hall's east wall at once; the crosswind dash is the "next time" route.
- **Length and density.** The bot's 126 s is the longest fortress route, and twenty-three enemies the most. If the playtest finds it long, the first cut is field 3 (shorten cols 253–315 and drop its Bomber).
- **Twenty-two beams.** Each beam is a strike record with its own draw call; check the frame cost on the Crown, where up to six beams can be on screen, and the readability of overlapping guide lines.
- **Linked-sequence numbers** (the 14 HP threshold, the 90-tick pair recovery, the pairings) and the float band are design values for the playtest.
