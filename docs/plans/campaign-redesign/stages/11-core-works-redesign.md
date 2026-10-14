# Core Works: redesign layout

Status: **implemented 2026-10-10 in the working tree (uncommitted; not playtested).** The map, hazard records, back walls, Null Architect and `tools/check-works.cjs` follow this page, except the measured deviations in [implementation notes](#implementation-notes-2026-10-10). The layout as originally written is kept below. Mechanics or skins that did not exist are now in `src/world.ts` and `src/world-art.ts`.

The layout was authored as rectangles and markers in a scratch Python script, and the grid below was generated from it. The script checked row widths, marker support, turret perches, the Juggernauts' headroom, that every pulse cell and collapse cell is air in the authored map, pulse windows against the `validateWorldMetadata` rules (one-tile cells, ordered integer windows inside the period), checkpoint sanctuaries (three clear floor columns, no machinery cell under them and no well circle over them), enemy distances to checkpoints and that no well reaches the arena. It simulated movement with the player constants from `src/player.ts` (`JUMPV −5.2`, `GRAV 0.25`, `MAXFALL 5.5`, `WALK 1.5`, `DASH 3.5`, `KICKV −5.0`, `WALLSLIDE 1.1`, the jump-release cut at −1.2, the 7-tick kick lock, the airborne dash cancel), the pulse rules of `stepPulseCells` (windows in one period after the 60-tick grace and `delay`; a cell turning on under Nova lifts her onto it when her feet are within 8 px of its top, otherwise pushes her out sideways), the collapse rules of `stepCollapse` (a foot sample resting on the record starts the shake; the record falls `shake` ticks later, reforms after 180 fallen ticks or when off screen, never while Nova touches it) and the well rules of `applyWorldWheels` (45 warning, 75 active, 60 off after the grace and `delay`; while active and her centre point is within `r`, a shift of `min(pull, d)·dx/d` through collision and `grav·dy/d` added to her vertical speed, the upward part stopped at −2.8 and clearing `onGround`). The wall probe matches the code: `solidAt` at y+6 and y+h−6, so **any solid cell, even a one-tile lip or a lit pulse cell, is kickable** while Nova's feet are within about [top+6, bottom+20) of it. A randomized input search (2,000 jump, dash, direction and kick sequences per target, random clock phase) was run against every main-route challenge and every sealed or optional area with that probe, and a scripted bot walked the whole main route with plain jumps only. **These are static simulations, not route checks with real input.** Enemies, knockback, damage invulnerability, the Boots air dash and the Helmet ram are not modelled.

## Identity

| Field | Value |
| --- | --- |
| Stage ID / name | `fortress2` / CORE WORKS (campaign stage 11, the second fortress mission) |
| Theme / music / boss | `fortress` / `fortress2` (exists in `src/music.ts`, 156 BPM) / `architect` (NULL ARCHITECT) |
| Unlock and clear | Unlocked by and automatically following the Citadel Ramparts clear; grants no weapon. Clear saves `fortress2` and introduces `final` (unchanged from the [previous page](11-core-works.md#art-music-routing-and-acceptance)) |
| Size | 384×28 tiles (24 chunks), carved from a solid mass by `worksRects` / `worksMarkers` (proposed names); `BOSS_ROOM` copied at cols 368–383, rows 0–13, so `bossRoomY` is 0 |
| Floors | Coolant Sump (leg 1): row 21 (y336). Fabrication Line (leg 2): row 12 (y192). Core Gantry (leg 3): row 5 (y80). Lower vessel: row 17 (y272). Control deck and arena: row 11 (y176) |
| Shape | **Ascending switchback (a coolant coil), then a plunge into the core.** The run heads **east** along the bottom of the map through the coolant sump, climbs a hard-light stair 144 px, runs back **west** through the fabrication line directly above the sump, rises 112 px on a flux lift and runs **east** again along the top gantry over both earlier legs, then drops 192 px into the reactor vessel, floats up 96 px onto the control deck and crosses the core to the arena |
| Signature hazard | Remix of three earlier mechanics: **hard-light bridges** (pulse blocks, `hardlight` skin, **new** skin), **frost** (collapsing floor, `frost` skin, **new** skin; thin ice's 40-tick shake) and **flux wells** (gravity well, `flux` skin, **new** skin of the `wheel` physics zone). Fortress twists: bridges that build ahead of Nova and vanish behind her, frost runways that end at a well pocket (start the crossing on time, because you cannot wait on frost), a relay that hands a bridge over to frost and back, and **float wells**: ceiling wells too weak to lift a standing Nova that turn a held jump into a long rise (useful for a climb, lethal under the core's ceiling blades) |
| Other mechanics | None. Spike tiles (floor beds and the core's ceiling blades) are the only lethal surface. No crushers, force zones, conveyors, platforms, strike zones, bounce pads or tremors |
| Materials | None (see [open questions](#open-questions)) |
| Permanents | **None.** All fifteen permanent IDs belong to master stages; no `UPGRADE_DATA` or registry change |
| Optional rewards | Two Extra Lives (overflow duct, frost duct), one cache (valve pocket: large health and large energy) and lesson supplies |

## Design rules for this stage

- Main route: run, jump and the Nova Buster only. No dash, wall kick, special weapon or armor is ever required. A scripted bot crossed the whole map with plain jumps, the stair, the lift, the bridges and the float (see [verification](#verification-of-this-design)).
- No weapon-keyed doors or controls and no materials. All three secrets are reached with the base kit, each with a different pattern: the stair building one flight too many (a hard-light route), a cache glimpsed through the ceiling on the first leg and dropped into from the second leg (the switchback as the clue), and a frost runway that only a sprint holds (frost as the test).
- The stage's verb is **never stand still on the machine**. Hard-light holds only for its window (it warns for 30 ticks with a fading outline and blinks for its last 20), frost holds a standing Nova for 40 ticks, and a flux well drags anything that waits in its circle. The safe places are steel. The skill is choosing the moment to step off steel: as a bridge lights, as a pocket's well stops, as a float well wakes.
- **Shape: ascending switchback, then a plunge (bottom east → middle west → top east → down into the core → deck).** The other stages:
  - Highway is deck → street → deck and the Foundry high → low → high; Glacier descends to a bottom arena.
  - Storm Reactor is low → high → low; Sky Turbine ascends monotonically from the map bottom to its crown, always heading east.
  - Seismic Quarry is a valley (rim, descent, climb out); Tidal Aqueduct is a sawtooth (high, low, high, low, high, low); Overgrown Bioforge is a swing (middle, top, bottom, middle).
  - Jackpot Orbit is a **descending** switchback (top east, middle west, bottom east) ending at a bottom arena.
  - Citadel Ramparts is an escalade with two separate climbs (low → high → middle → high).
  - Core Works is the only stage whose route coils **upward over itself**: three legs stacked in the same columns (cols 84–180 carry all three), joined by a climb at each turn, so each leg runs over the one before it like the pipe of a heat-exchanger coil. The plunge into the vessel then turns the climb into the stage's single big drop before the deck. A descending switchback (Jackpot) and an ascending one differ in what the player sees: here each new leg looks down on the machinery the player has just survived, and the second leg's secret is only noticed because the first leg looked up at it.
- Lethal falls only into visible spikes: the C2 runway and pocket (one row below the floor), the H2 and relay spans of the fabrication line (one row below the floor) and the core span (one row below the bridge), plus the core's ceiling blades. Every blind drop lands on safe floor that leads back: the H1 channel (96 px; steps back west), the I1 sump (96 px; steps back west), the C1 trench and pocket (32 px), a fall from the stair (to the hall floor), a fall through the frost runway (into the fabrication line's bay, beside the lift) and the 192 px plunge from the gantry to the lower vessel (the main route).
- Each band's turn is a climb whose lip sits out of kick range: the stair's lip is 144 px above the hall floor and every step but the last is 96 px or more from its face; the lift slot opens 80 px above the fabrication floor through a two-row slab, 224 px from the nearest wall; the deck lip is 96 px above the lower vessel and overhangs a recess by three tiles.
- No enemy flies or shoots over a lethal bridge, frost runway or the core span. A hurt Nova is not in `normal` state, so wells skip her and frost keeps shaking under her: a hit there is a fall.
- Turrets stand on a one-tile perch.
- Final-act tuning: about 36 HP plus some optional equipment and every special weapon. Twenty enemies (more than Ramparts' seventeen), three checkpoints, rests after the pressure sections. Body Anchor Plating halves conventional damage; recheck the fights against it.
- Hard-light teach order: harmless travelling bridge over a 16 px dip (H0) → forced travelling bridge over a dry channel (H1, a fall costs a climb back) → the riser stair (forced, a miss drops to the hall floor) → lethal travelling bridge (H2) → relay with frost (lethal) → the core bridge under a float well (lethal finale).
- Frost teach order: harmless lesson ice over a 32 px trench (I0) → the sump ice (I1, a stop drops her 96 px, costs progress) → frost runway into a dry well pocket (C1, forced) → the same over spikes (C2, lethal) → the relay island (lethal) → the hidden sprint runway (S3).
- Well teach order: harmless dish (W0; a Nova caught inside is held until it stops) → pocket after frost (C1, forced; C2, lethal) → the flux lift (forced; the Jackpot cage's numbers) → float lesson to a ledge (V2, harmless) → forced float onto the deck (V3) → the float over the core with ceiling blades (V5, lethal).
- Combination teach order (frost before a well: start on time): I0 beside W0 (harmless) → C1 (forced, dry) → C2 (lethal). Relay (bridge, frost, bridge): its two responses agree (keep moving, step on as the light comes), and each part is taught to lethal before it.

## Mechanics as used here

### Hard-light bridges (pulse blocks, `hardlight` skin; skin new, mechanic exists)

Existing `pulse` behavior, unchanged: one-tile solid cells with authored on-windows in a per-record period, after the 60-tick grace and `delay`; a cell turning on under Nova lifts or pushes her out (above). Tell (shared): a fading outline for the 30 ticks before a cell turns on and a blink for its last 20 ticks (`drawWorldPulse`). Core Works authors three patterns:

| Pattern | Records | Numbers (simulated, walking with plain jumps) |
| --- | --- | --- |
| Travelling bridge | H0, H1, H2, relay A and B | Cell k turns on 8 ticks after cell k−1 (the build front moves at 2 px/tick, faster than a 1.5 px/tick walk, so she cannot outrun it) and stays on 100–110 ticks (the vanish front follows at the same speed, so only a dawdling Nova is caught). H1 and H2 (10 cells, 160 px, period 200): walking on from the lip at phases 0–75 crosses; later starts fall into the channel (H1) or die (H2) |
| Stair | Riser stair s1–s4, overflow s5–s6 | Four single-cell steps 32 px apart in height, lit 30 ticks apart and lit 120 ticks each (period 240). Boarding s1 at phases 0–65 (or waiting under it from 205) climbs to the lip; a miss drops her to the hall floor |
| Static span | Core bridge | Eight cells, a two-cell gap that never lights (under the core's well) and two cells beyond it; lit together at phases 20–150 (the last two until 179) of a 180-tick period |

### Frost (collapsing floor, `frost` skin; skin new, mechanic exists)

Existing `collapse` behavior with Glacier's thin-ice timing: `shake: 40` per record; 32 px records hand a walking Nova to the next record before they fall (she needs 31 ticks to clear one), and a Nova standing still falls after 40 ticks. Reform after 180 fallen ticks or off screen, never over Nova. The frost duct's runway (S3) uses 64 px records with `shake: 30`: a walker needs 52 ticks to clear one and falls, a dasher needs 22 and holds (found by the search with dashes, and by chains of jumps under the duct's 48 px ceiling). Tell: the frozen coolant film frosts over and cracks for the shake; ice chips and the `icecrack` cue on the fall (the `thin` skin's debris and sound).

### Flux wells (gravity well, `flux` skin; skin new, mechanic exists as `wheel`)

Existing well behavior (the Jackpot Orbit `wheel`), unchanged: record `{ kind: 'physics', skin: 'flux', hub: [x, y], r, pull?, grav?, always?, delay? }`, the timed cycle above, air dash ignores it, enemies, items and shots ignore it. Core Works uses three placements:

| Use | Records | Numbers (simulated) |
| --- | --- | --- |
| Floor pocket | W0 (dish, 16 px deep, r 56), C1 (dry, 32 px), C2 (spikes, 16 px) | `pull` 1.0, `grav` 0.2. A jump over a three-wide pocket while it pulls is dragged in; while it is off it clears. C2: starting the 128 px runway at pocket phases 30–130 (that is, arriving at the lip after the pull stops, or as it stops) crosses; other phases die. A Nova caught in W0 or C1 is held until the well stops (at most 75 ticks), then hops out |
| Lift | The flux lift | `pull` 1.0, `grav` 0.6, r 112, hub 64 px above the slot's lower lip and 144 px above the floor: the Jackpot cage's numbers. A held jump beside the slot at well phases 15–85 is caught and lifted 112 px to the gantry; standing or a tap jump stays outside the circle |
| Float | F1 (V2), F2 (V3), F3 (V5) | `grav` 0.2 above Nova never outweighs gravity, so a standing Nova stays down, but a held jump rises at the normal rate until −2.8 px/tick and then slows at only 0.05 px/tick²: up to about 115 px under a high hub, and about 100 px with steering. A released jump rises 14–18 px but carries about 62 px. F2: a held jump beside the deck lip at well phases 35–80 lands on the deck (V2 the same at 35–80) |
| Float under blades | F3 (hub inside the core cap, 136 px above the bridge, r 150, `delay` 30) | At the gap's edge while F3 is active: taps and holds up to 12 ticks hop the gap (rise 18–54 px); holds of 16 ticks or more rise into the ceiling blades 80 px above the bridge; a full hold (22) dies at every phase tested. Walking on at core phases 10–60 crosses; later starts arrive after the bridge goes out |

Tell (skin): a containment coil at the hub (a caged core of hard-light rings, embedded in the core cap for F3 and in the gantry floor's machinery for the lift), a ring of rim lights tracing the circle while warning and active, filings and frost motes streaming toward the hub while active, and a hum that rises through the warning (Jackpot's `wheelrattle` / `wheelspin` / `wheelslow` cue timing).

## Route

| Section | Columns | Floor | Content |
| --- | --- | --- | --- |
| 1 Intake | 0–25 | 21 | Start in the coolant sump. **H0 (harmless):** a travelling bridge over a 16 px dip. Walker |
| 2 Lesson pool | 26–43 | 21 | **I0 (harmless):** lesson frost over a 32 px trench, then **W0 (harmless):** the dish well (small health in the dish). Waiting on the frost for the dish to stop drops her into the trench |
| 3 Channel | 44–58 | 21 | **H1 (forced, safe):** a travelling bridge over a 96 px dry channel that runs five tiles under its east lip; a fall costs the steps back west |
| 4 CP 1 and the soffit | 59–95 | 21 | **CP 1.** Crawler. The ceiling drops under the valve pocket (the cache shows through a hole in the ceiling: S2 clue). Shellguard |
| 5 Sump | 96–117 | 21 | **I1 (costs progress):** hop a two-tile hole, then twelve tiles of frost over a 96 px sump (small health on the sump floor; steps back west) |
| 6 Coolant line | 118–167 | 21 | **C1 (forced):** frost runway into a dry well pocket. **C2 (lethal):** the same over spikes. Hopper |
| 7 Riser hall | 168–180 | 21 → 12 | **Riser stair (forced):** four hard-light steps lit in sequence, 144 px up to the fabrication line's lip. Gnat. The stair lights two more steps toward the east wall after its top step (S1 clue) |
| 8 Fabrication line (westward) | 167 → 84 | 12 | **CP 2** at the stair top. **H2 (lethal):** a westward travelling bridge over spikes. Lancer. **Relay (lethal):** span A, a two-record frost island, span B (ten cells), over spikes. Walker by the lift. The dead-end bay west of the lift has a hole in its floor (S2) |
| 9 Flux lift | 98–99 | 12 → 5 | **Lift (forced):** a held jump into the flux lift carries her 112 px up a slot to the gantry |
| 10 Core gantry | 92–199 | 5 | Rest (large health). A frost-glazed duct opens west of the lift's top (S3). Turret on its perch, two Gnats, Bomber, Juggernaut, Shellguard. The gantry ends over the vessel |
| 11 Lower vessel | 200–229 | 17 | **The plunge:** a 192 px drop to **CP 3**. **V2 (harmless):** a float well lifts a held jump onto a ledge (large energy). Gnat. **V3 (forced):** a float well beside the deck lip lifts a held jump 96 px onto the deck |
| 12 The core | 230–255 | 11 | **V5 (lethal finale):** the core bridge over spikes, its gap under the core's float well and its ceiling blades: tap the gap |
| 13 Control deck | 256–367 | 11 | Lancer, Hive Carrier, Walker, Shellguard, Juggernaut, turret on its perch. Rest: large health and large energy; the shutter at col 368 |
| Arena | 368–383 | 11 | `BOSS_ROOM` at rows 0–13; `bossRoomY` 0; boss marker col 379, row 10 |

Rhythm: calm intake, harmless bridge, frost and well lessons → forced channel bridge → checkpoint (the cache glimpsed overhead) → sump frost that costs progress → forced frost-to-pocket, then lethal → the stair climb (a miss is safe) → checkpoint → lethal westward bridge → Lancer → lethal relay → Walker and the lift (forced, safe) → rest on the gantry → gantry fight (turret, Gnats, Bomber, Juggernaut, Shellguard) → wow drop into the vessel → checkpoint (rest) → harmless float lesson, forced float onto the deck → lethal core bridge → deck fight → rest and supplies → Null Architect.

Bot timings (plain jumps, enemies not modelled, waiting at each machine): CP 1 at tick 862, the stair top at 2,669, CP 2 at 2,723, the gantry at 3,586, CP 3 at 4,734 and the door at 6,680 (111 s; Ramparts' bot took 5,048). From start delays of 0–290 ticks the bot always finished. The required traversal is about 520 columns plus three climbs and the plunge; the arena and the secrets add nothing to it.

## Full layout grid

Every cell of the 384×28 map, in six bands of 64 columns. The three ruler lines give the hundreds, tens and units of the global column; the number on the left is the row. Tiles are 16 px; row `r` has top y = 16·r and column `c` has left x = 16·c.

Authored map characters (what `levels.ts` would contain):

| Char | Meaning |
| --- | --- |
| `#` | Solid terrain |
| `^` / `v` | Floor spikes / ceiling spikes (the core's blades), lethal |
| `.` | Air |
| `D` | Boss shutter (from `BOSS_ROOM`) |
| `@` | Start (col 2, row 20) |
| `C` | Checkpoint |
| `w` `t` `l` `c` `s` `h` `g` `b` `J` `H` | Walker, Turret, Lancer, Crawler, Shellguard, Hopper, Gnat, Bomber, Juggernaut, Hive Carrier |
| `e` `E` `p` `P` `L` | Small / large health, small / large energy, Extra Life |
| `B` | Boss position |

Metadata overlays, drawn on the grid for reading only. In these cells the authored map has `.`:

| Char | Meaning |
| --- | --- |
| `+` | Hard-light cell (pulse record) |
| `x` | Hard-light cell of the overbuilt flight (S1 clue) |
| `_` | Frost cell (collapse record) |
| `O` | Flux well hub (the core well's hub, (3952, 40), is inside the solid core cap and not drawn) |
| `;` | Hidden air painted as ground behind fake walls: the overflow duct and the far end of the frost duct |

```text
cols 0-63
     0000000000000000000000000000000000000000000000000000000000000000
     0000000000111111111122222222223333333333444444444455555555556666
     0123456789012345678901234567890123456789012345678901234567890123
  0  ################################################################
  1  ################################################################
  2  ################################################################
  3  ################################################################
  4  ################################################################
  5  ################################################################
  6  ################################################################
  7  ################################################################
  8  ################################################################
  9  ################################################################
 10  ################################################################
 11  ################################################################
 12  ################################################################
 13  ################################################################
 14  ################################################################
 15  ................................................................
 16  ................................................................
 17  ................................................................
 18  ................................................................
 19  ................................................................
 20  ..@.................w.........................................C.
 21  ############+++++#########______#..e..######++++++++++##########
 22  ##########################......############...............#####
 23  #############################################..............#####
 24  #############################################..............#####
 25  ##############################################.............#####
 26  ##############################################.............#####
 27  ################################################################

cols 64-127
     0000000000000000000000000000000000001111111111111111111111111111
     6666667777777777888888888899999999990000000000111111111122222222
     4567890123456789012345678901234567890123456789012345678901234567
  0  ############################....................................
  1  ############################....................................
  2  ############################....................................
  3  ##;;;;;;;;;;;;;;...................O............................
  4  ##;;;;;;;;;;;;;;............................E...................
  5  ##;;L;;;;;;;;;;;............######..############################
  6  ####################________######..############################
  7  ####################............................................
  8  ####################............................................
  9  ####################............................................
 10  ####################............................................
 11  ####################..................w.........................
 12  #########################..###############++++++++++____++++++##
 13  #####################.......##############^^^^^^^^^^^^^^^^^^^^##
 14  #####################.......####################################
 15  ....................#E..P##.###.................................
 16  ....................##..#######.................................
 17  ................................................................
 18  ................................................................
 19  ................................................................
 20  ..........c.................s...................................
 21  ################################..____________########________..
 22  ################################...................###..........
 23  #################################..................#############
 24  #################################..................#############
 25  ##################################.................#############
 26  ##################################........e........#############
 27  ################################################################

cols 128-191
     1111111111111111111111111111111111111111111111111111111111111111
     2233333333334444444444555555555566666666667777777777888888888899
     8901234567890123456789012345678901234567890123456789012345678901
  0  ................................................................
  1  ..............g.......................b.........................
  2  ......................g.........................................
  3  ..t.............................................................
  4  ..#...............................................J...........s.
  5  ################################################################
  6  ################################################################
  7  .......................................................#########
  8  .......................................................;;;;;;;;;
  9  .......................................................;;;;;;L;;
 10  ............................................g.....x..###########
 11  ....l.............................C............x.....###########
 12  ############++++++++++##################.............###########
 13  ############^^^^^^^^^^##################...+.........###########
 14  ########################################.............###########
 15  ..............................................+......###########
 16  .....................................................###########
 17  ..................................................+..###########
 18  .....................................................###########
 19  ................................................+....###########
 20  ................................h....................###########
 21  .#############________...#######################################
 22  .#############^^^^^^^^^^^#######################################
 23  ################################################################
 24  ################################################################
 25  ################################################################
 26  ################################################################
 27  ################################################################

cols 192-255
     1111111122222222222222222222222222222222222222222222222222222222
     9999999900000000001111111111222222222233333333334444444444555555
     2345678901234567890123456789012345678901234567890123456789012345
  0  ..........................................######################
  1  ..........................................######################
  2  ..........................................######################
  3  ..........................................######################
  4  ..........................................######################
  5  ########....................................vvvvvvvvvvvvvvvvvv..
  6  ########........................................................
  7  ########........................................................
  8  ;#######........................................................
  9  ;#######............O................O..........................
 10  ########..............P.........................................
 11  ########.............###..............########++++++++..++######
 12  ########.................................#####^^^^^^^^^^^^######
 13  ########..................g..............#######################
 14  ########.................................#######################
 15  ########.................................#######################
 16  ########....C............................#######################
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
  0  ................................................................
  1  ................................................................
  2  ................................................................
  3  ................................................................
  4  ................................................................
  5  ................................................................
  6  ..................................H.............................
  7  ................................................................
  8  ................................................................
  9  ................................................................
 10  ..................l.............................w.............s.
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
  0  ................................................################
  1  ................................................################
  2  ................................................#..............#
  3  ................................................#..............#
  4  ................................................#..............#
  5  ................................................#..............#
  6  ................................................#..............#
  7  ................................................#..............#
  8  ................................................D..............#
  9  ......................t.........................D..............#
 10  ..........J...........#.............E.P.........D..........B...#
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
| 1 | [0,0,384,28,'#'] | Works mass; every space is carved from it |
| 2 | [0,15,181,6,'.'] | Leg 1 corridor (cols 0-180, rows 15-20, 96 px headroom) |
| 3 | [12,21,5,1,'.'] | H0 dip under the lesson bridge (cols 12-16, row 21; floor row 22) |
| 4 | [26,21,6,2,'.'] | I0 lesson ice cells (row 21) and frost trench (row 22) (cols 26-31; floor row 23) |
| 5 | [33,21,5,1,'.'] | W0 dish (cols 33-37, 16 px deep; floor row 22) |
| 6 | [44,21,10,1,'.'] | H1 channel opening (cols 44-53, 160 px) |
| 7 | [44,22,15,5,'.'] | H1 channel body (cols 44-58, rows 22-26; floor row 27, y432), 5 tiles under the east lip |
| 8 | [44,23,1,4,'#'] | H1 channel step 2 (col 44, top y368) |
| 9 | [45,25,1,2,'#'] | H1 channel step 1 (col 45, top y400) |
| 10 | [84,15,11,2,'#'] | Soffit: Leg 1 ceiling lowered to row 16 under the pocket (cols 84-94) |
| 11 | [85,13,7,3,'.'] | Valve pocket (cols 85-91, rows 13-15; floor row 16, y256); seen from below |
| 12 | [89,15,2,1,'#'] | Pocket step under the bay hole (cols 89-90, top y240) |
| 13 | [86,16,2,1,'.'] | Pocket viewing hole (cols 86-87, row 16) |
| 14 | [96,21,14,1,'.'] | I1 sump hole (cols 96-97, hopped) and ice cells (cols 98-109) |
| 15 | [96,22,19,5,'.'] | I1 sump body (cols 96-114, rows 22-26; floor row 27, y432), 5 tiles under the east lip |
| 16 | [96,23,1,4,'#'] | I1 exit step 2 (col 96, top y368) |
| 17 | [97,25,1,2,'#'] | I1 exit step 1 (col 97, top y400) |
| 18 | [118,21,8,2,'.'] | C1 runway ice cells (row 21) and dry trench (row 22) (cols 118-125; floor row 23) |
| 19 | [126,21,3,2,'.'] | C1 pocket (cols 126-128, 32 px deep; floor row 23), dry |
| 20 | [142,21,8,1,'.'] | C2 runway ice cells (cols 142-149) |
| 21 | [142,22,8,1,'^'] | C2 spikes under the runway (row 22) |
| 22 | [150,21,3,1,'.'] | C2 pocket (cols 150-152) |
| 23 | [150,22,3,1,'^'] | C2 pocket spikes (row 22) |
| 24 | [168,7,13,14,'.'] | Riser hall (cols 168-180, rows 7-20); east wall col 181 |
| 25 | [181,7,2,3,'.'] | Overflow duct mouth (cols 181-182, rows 7-9, the full height above the duct floor) |
| 26 | [183,8,10,2,'.'] | Overflow duct (cols 183-192, rows 8-9; floor row 10, y160); hidden |
| 27 | [84,7,84,5,'.'] | Leg 2 corridor (cols 84-167, rows 7-11, 80 px headroom) |
| 28 | [89,12,2,1,'.'] | Bay hole into the valve pocket (cols 89-90) |
| 29 | [140,12,10,1,'.'] | H2 gap (cols 140-149) |
| 30 | [140,13,10,1,'^'] | H2 spikes (row 13) |
| 31 | [106,12,20,1,'.'] | C4 relay gap (cols 106-125, 320 px) |
| 32 | [106,13,20,1,'^'] | C4 spikes (row 13) |
| 33 | [98,5,2,2,'.'] | Flux lift slot (cols 98-99, rows 5-6) |
| 34 | [92,0,108,5,'.'] | Leg 3 gantry (cols 92-199, rows 0-4, 80 px headroom) |
| 35 | [130,4,1,1,'#'] | Gantry turret perch |
| 36 | [66,3,26,3,'.'] | Frost duct (cols 66-91, rows 3-5, 48 px; floor row 6, y96); far end hidden |
| 37 | [84,6,8,1,'.'] | Frost runway cells (cols 84-91, row 6; collapse records over the bay) |
| 38 | [200,0,168,11,'.'] | Vessel and control deck air (cols 200-367, rows 0-10) |
| 39 | [200,11,30,6,'.'] | Lower vessel (cols 200-229, rows 11-16; floor row 17, y272) |
| 40 | [230,12,3,5,'.'] | Recess under the deck lip (cols 230-232, rows 12-16) |
| 41 | [213,11,3,1,'#'] | V2 float ledge (cols 213-215, top y176) |
| 42 | [342,10,1,1,'#'] | Deck turret perch |
| 43 | [238,11,12,1,'.'] | V5 core span (cols 238-249, 192 px) |
| 44 | [238,12,12,1,'^'] | V5 core spikes (row 12) |
| 45 | [234,0,22,5,'#'] | Core cap (cols 234-255, rows 0-4) |
| 46 | [236,5,18,1,'v'] | Core cap ceiling spikes (cols 236-253, row 5, y80-96) |

Interior back walls (Zenith rear walls from `zenith-art.ts`, with the Core Works dressing listed under [art](#art-and-audio-notes)): the whole stage is interior. Leg 1 (coolant sump, the channel, the sump and the coolant line), the riser hall, leg 2 (the fabrication line and its bay), the valve pocket (seen from below, so it is painted as a lit room, not as hidden cells), the overflow duct's mouth, leg 3 (the gantry), the visible part of the frost duct (cols 80–91), the vessel and the control deck. The metadata cells (`+`, `x`, `_`) are air with a back wall behind them (the lesson about back walls behind `T_SLAB` cells). Hidden cells (`worksHiddenCells`, painted as ground like `highwayHiddenCells`, with fake walls drawn over the actors): `[183, 8, 10, 2]` (the overflow duct; its mouth, cols 181–182, stays visible) and `[66, 3, 14, 3]` (the frost duct's far end; the runway and the duct mouth stay visible).

## Hazard records

Delays are extra ticks after the 60-tick grace. Pulse windows are `[on, off)` in the record's period.

### Hard-light (`pulse`, skin `hardlight`; new skin)

| ID | Period | Delay | Cells (col,row: on-window) | Role |
| --- | --- | --- | --- | --- |
| `works-light-h0` | 180 | 0 | 12,21: [0,100); 13,21: [8,108); 14,21: [16,116); 15,21: [24,124); 16,21: [32,132) | H0 harmless travelling bridge over the dip |
| `works-light-h1` | 200 | 0 | 44,21: [0,110); 45,21: [8,118); 46,21: [16,126); 47,21: [24,134); 48,21: [32,142); 49,21: [40,150); 50,21: [48,158); 51,21: [56,166); 52,21: [64,174); 53,21: [72,182) | H1 travelling bridge over the dry channel |
| `works-light-stair` | 240 | 0 | 176,19: [0,120); 178,17: [30,150); 174,15: [60,180); 171,13: [90,210) | Riser stair s1-s4 |
| `works-light-overflow` | 240 | 0 | 175,11: [130,230); 178,10: [0,40) + [150,240) | Overbuilt steps s5-s7 (S1 clue) |
| `works-light-h2` | 200 | 0 | 149,12: [0,110); 148,12: [8,118); 147,12: [16,126); 146,12: [24,134); 145,12: [32,142); 144,12: [40,150); 143,12: [48,158); 142,12: [56,166); 141,12: [64,174); 140,12: [72,182) | H2 travelling bridge (westward) over spikes |
| `works-light-relay-a` | 280 | 0 | 125,12: [0,100); 124,12: [8,108); 123,12: [16,116); 122,12: [24,124); 121,12: [32,132); 120,12: [40,140) | C4 relay span A (westward) |
| `works-light-core` | 180 | 0 | 238,11: [20,150); 239,11: [20,150); 240,11: [20,150); 241,11: [20,150); 242,11: [20,150); 243,11: [20,150); 244,11: [20,150); 245,11: [20,150); 248,11: [20,179); 249,11: [20,179) | V5 core bridge (static window, gap under F3) |
| `works-light-relay-b` | 280 | 0 | 115,12: [80,190); 114,12: [88,198); 113,12: [96,206); 112,12: [104,214); 111,12: [112,222); 110,12: [120,230); 109,12: [128,238); 108,12: [136,246); 107,12: [144,254); 106,12: [152,262) | C4 relay span B (westward) |

Authoring rules kept by the script: no pulse cell under a checkpoint, an item or an enemy marker; every travelling bridge lights from the lip Nova stands on toward the far side; the relay's span B starts lighting 80 ticks after span A, so a walker on the frost island waits at most about 16 ticks; the overflow cells light 40 ticks after s4 (s5 sits 3 px above the apex of the s2 → s3 jump, and lights after a climber who boarded s1 by phase 65 has left s3).

### Frost (`collapse`, skin `frost`; new skin)

| ID | Rect (world px) | Tiles | Shake | Role |
| --- | --- | --- | --- | --- |
| `works-frost-i0-0` | [416,336,32,16] | cols 26-27, row 21 | 40 | I0 lesson ice |
| `works-frost-i0-1` | [448,336,32,16] | cols 28-29, row 21 | 40 | I0 lesson ice |
| `works-frost-i0-2` | [480,336,32,16] | cols 30-31, row 21 | 40 | I0 lesson ice |
| `works-frost-i1-0` | [1568,336,32,16] | cols 98-99, row 21 | 40 | I1 sump ice |
| `works-frost-i1-1` | [1600,336,32,16] | cols 100-101, row 21 | 40 | I1 sump ice |
| `works-frost-i1-2` | [1632,336,32,16] | cols 102-103, row 21 | 40 | I1 sump ice |
| `works-frost-i1-3` | [1664,336,32,16] | cols 104-105, row 21 | 40 | I1 sump ice |
| `works-frost-i1-4` | [1696,336,32,16] | cols 106-107, row 21 | 40 | I1 sump ice |
| `works-frost-i1-5` | [1728,336,32,16] | cols 108-109, row 21 | 40 | I1 sump ice |
| `works-frost-c1-0` | [1888,336,32,16] | cols 118-119, row 21 | 40 | C1 runway |
| `works-frost-c1-1` | [1920,336,32,16] | cols 120-121, row 21 | 40 | C1 runway |
| `works-frost-c1-2` | [1952,336,32,16] | cols 122-123, row 21 | 40 | C1 runway |
| `works-frost-c1-3` | [1984,336,32,16] | cols 124-125, row 21 | 40 | C1 runway |
| `works-frost-c2-0` | [2272,336,32,16] | cols 142-143, row 21 | 40 | C2 runway |
| `works-frost-c2-1` | [2304,336,32,16] | cols 144-145, row 21 | 40 | C2 runway |
| `works-frost-c2-2` | [2336,336,32,16] | cols 146-147, row 21 | 40 | C2 runway |
| `works-frost-c2-3` | [2368,336,32,16] | cols 148-149, row 21 | 40 | C2 runway |
| `works-frost-relay-0` | [1856,192,32,16] | cols 116-117, row 12 | 40 | C4 relay island |
| `works-frost-relay-1` | [1888,192,32,16] | cols 118-119, row 12 | 40 | C4 relay island |
| `works-frost-runway-0` | [1344,96,64,16] | cols 84-87, row 6 | 30 | S3 sprint runway |
| `works-frost-runway-1` | [1408,96,64,16] | cols 88-91, row 6 | 30 | S3 sprint runway |

Every runway record is 32 px wide (two cells) except the S3 runway (64 px). All shakes are 40 ticks except S3 (30). Records respawn (the default).

### Flux wells (`physics`, skin `flux`; new skin)

| ID | Hub (world px) | r | pull | grav | Timing | Role |
| --- | --- | --- | --- | --- | --- | --- |
| `works-well-w0` | (568, 352) | 56 | 1.0 | 0.2 | timed, delay 0 | W0 dish (harmless) |
| `works-well-c1` | (2040, 368) | 64 | 1.0 | 0.2 | timed, delay 0 | C1 dry pocket |
| `works-well-c2` | (2424, 352) | 64 | 1.0 | 0.2 | timed, delay 0 | C2 spike pocket |
| `works-well-lift` | (1584, 48) | 112 | 1.0 | 0.6 | timed, delay 0 | Flux lift: middle floor to the gantry |
| `works-well-f1` | (3400, 150) | 100 | 1.0 | 0.2 | timed, delay 0 | V2 float lesson |
| `works-well-f2` | (3672, 150) | 100 | 1.0 | 0.2 | timed, delay 0 | V3 forced float onto the deck |
| `works-well-f3` | (3952, 40) | 150 | 1.0 | 0.2 | timed, delay 30 | V5 float over the core |

Circles in world px. No circle covers a checkpoint's standing centre point; W0's covers its own small health (wells do not move items), F1's covers the V2 ledge (the reward), and the lift's covers the slot and about 90 px of gantry floor on either side (a Nova standing beside the slot on the gantry is drawn toward it and, over the slot, lifted: harmless). F2's circle covers the first six tiles of the deck lip, so a Nova who lands there while F2 still pulls must keep walking east (net 0.5 px/tick) or slide back off the lip into the lower vessel (safe). The core cap hides F3's hub.

There are no crushers, force zones, conveyors, platforms, strike zones, bounce pads, tremors or materials on this stage. Note that `WORLD_SKINS` now maps the `fortress` theme's crusher and force records to the Ramparts skins; Core Works has none of either.

## Markers

| Col, row | Marker | Note |
| --- | --- | --- |
| 2,20 | `@` | Start |
| 20,20 | `w` | Intake Walker |
| 35,21 | `e` | W0 dish |
| 62,20 | `C` | CP 1 |
| 68,5 | `L` | Frost duct Extra Life (S3) |
| 74,20 | `c` | Crawler east of CP 1 |
| 85,15 | `E` | Valve pocket (S2) |
| 88,15 | `P` | Valve pocket (S2) |
| 92,20 | `s` | Soffit Shellguard (before the sump) |
| 102,11 | `w` | Lift Walker |
| 106,26 | `e` | I1 sump floor |
| 108,4 | `E` | Gantry rest |
| 130,3 | `t` | Gantry turret on its perch |
| 132,11 | `l` | Line Lancer |
| 142,1 | `g` | Gantry Gnat |
| 150,2 | `g` | Gantry Gnat |
| 160,20 | `h` | Hall approach Hopper |
| 162,11 | `C` | CP 2 |
| 166,1 | `b` | Gantry Bomber |
| 172,10 | `g` | Riser hall Gnat |
| 178,4 | `J` | Gantry Juggernaut |
| 189,9 | `L` | Overflow duct Extra Life (S1) |
| 190,4 | `s` | Gantry-end Shellguard |
| 204,16 | `C` | CP 3 |
| 214,10 | `P` | V2 float ledge |
| 218,13 | `g` | Lower vessel Gnat |
| 274,10 | `l` | Deck Lancer |
| 290,6 | `H` | Deck Hive Carrier |
| 304,10 | `w` | Deck Walker |
| 318,10 | `s` | Deck Shellguard |
| 330,10 | `J` | Deck Juggernaut |
| 342,9 | `t` | Deck turret on its perch |
| 356,10 | `E` | Control deck rest |
| 358,10 | `P` | Control deck rest |

Twenty enemies: three Walkers, three Shellguards, four Gnats, two Lancers, two Juggernauts, two Turrets (both on perches), a Crawler, a Hopper, a Bomber and a Hive Carrier. Every enemy marker is at least 176 px from the checkpoint on its floor. None stands or flies over a bridge, a frost runway, a pocket or the core span; the fabrication-line Lancer stands between H2 and the relay, where Nova meets it from the east, so its knockback pushes her away from the relay's edge; the deck enemies start east of col 270, outside the core well's circle.

## Checkpoints, door and arena

| Item | Position |
| --- | --- |
| Start | col 2, row 20 (x40, y336) |
| CP 1 | col 62, row 20: coolant sump, after H1 |
| CP 2 | col 162, row 11: fabrication line, at the stair top |
| CP 3 | col 204, row 16: lower vessel, at the foot of the plunge |
| Door | col 368, rows 8–10; pre-door retry point x`368*16−40` (5848), y176 |
| Arena | `BOSS_ROOM` at cols 368–383, rows 0–13; floor row 11 (y176); `bossRoomY` 0; `ROOM()` gives left 5904, right 6128, floor 176, top 32 |

Each checkpoint has three clear columns on permanent floor with no pulse or frost cell under them and no well circle over them (checked by the script). Checkpoint activation is by column at the checkpoint's height (±16 px) east of it: CP 2 also activates from the stair's top step (s4, y208) and the first overflow step (s5, y176 is 16 px off), both east of it and on the route; no optional floor at y176–208 lies east of col 162 before the route reaches CP 2 except those. CP 3 (y272) has no other floor at its height. The fabrication line runs west, so CP 2 sits at its east end, where Nova arrives. Retry restarts every pulse, frost and well record in its grace (cells off, frost intact, wells resting), so nothing is active over a respawn point for 60 ticks.

## Secrets (implementer notes; the user wants to discover these in play)

Do not describe these placements to the user in chat. The three use different patterns, and differ from Ramparts' (a crusher ride down into a cellar, a pit-wall alcove, a teased expert gust climb) and from earlier stages: the signature hazard building past the route into the dark, a cross-leg glimpse that only the switchback shape makes possible, and a runway that tests the signature hazard's own rule (frost holds a mover).

### Overflow duct: Extra Life (hard-light route; S1)

- **Taught first.** The stair has just shown that hard-light steps light in sequence and must be followed.
- **Clue.** After the stair's top step (s4) lights, the machine keeps building: two more steps (s5 at col 175, row 11; s6 at col 178, row 10) light toward the east wall, where a dark opening (cols 181–182, rows 7–9) sits under the hall ceiling. They are visible from the hall floor and from the stair (the camera audit lists the ticks).
- **Way in.** From s4, follow the overbuilt steps as they light (leaving s4 at stair phases 130–170 works in the bot, 40 ticks), then hop the 32 px gap into the duct mouth. The Extra Life is at col 189, inside the hidden duct. Alternatives (optional, kicks allowed): a wall-kick climb up the east wall (col 181) from the hall floor reaches the mouth (28 of 2,000 random sequences without the overflow cells, 50 of 2,000 with them; 43 of 2,000 from s4).
- **Exit.** Drop back into the hall (176 px, onto the hall floor; the stair restarts). 602 of 2,000 random sequences from the duct reached the hall floor.
- **Why it is sealed.** The duct is enclosed by mass except for its mouth; the hall ceiling is 48 px above the duct floor. From the gantry above, the camera sees down into the duct's rows; they are hidden cells with a fake wall over the item, which captures must confirm.
- Needs a positioned stage-check fixture: from s4 at phase 130, follow s5 and s6, enter, collect; negatives: s5 and s6 do not light before s4, and the s2 → s3 jump passes under a lit s5 without a bonk.

### Valve pocket: large health and large energy (seen from leg 1, entered from leg 2; S2)

- **Clue.** On leg 1, east of CP 1, the ceiling drops 32 px for eleven tiles (the soffit, cols 84–94). Above it, a small lit room inside the mass holds the cache, visible through a two-tile hole in the soffit (cols 86–87, row 16) while Nova walks cols 77–96 (about 180 bot ticks). She cannot reach it from there without kicks.
- **Way in.** On leg 2, the fabrication line ends at the lift; west of it a dead-end bay (cols 84–97) has a two-tile hole in its floor (cols 89–90). Drop in: she lands on a step (top y240) and walks off it to the pocket floor (y256) with the cache. Random input from the bay reached the pocket floor in 212 of 2,000 sequences. Expert alternative from leg 1 (optional, kicks allowed): a jump under the viewing hole and a kick off its side reaches the pocket (193 of 2,000).
- **Exit.** Hop onto the step and jump up through the bay hole (48 px, or a kick off the hole's side) back into the bay (459 of 2,000), or drop through the viewing hole to leg 1's floor (1,195 of 2,000) and walk east to the stair again.
- **Why it is sealed.** The pocket is enclosed by mass except for the two holes. From the bay the camera shows 48 px below the floor, so the step shows and the cache on the pocket floor does not; from the lift (col 98) the pocket is at the edge of the view and the cache is not in view (camera replay).
- Needs a positioned stage-check fixture: drop from the bay, collect, climb out; and from leg 1, the viewing-hole kick climb.

### Frost duct: Extra Life (frost as the test; S3)

- **Taught first.** I1 and the C runways have taught that 32 px frost hands a walker on; the core gantry's player now meets 64 px frost.
- **Clue.** At the gantry's west end, beside the lift's top, a frost-glazed duct opens west (cols 66–91, rows 3–5, its floor 16 px below the gantry). Its first eight tiles are a frost runway that is also the ceiling of the bay below (seen from leg 2 as a frosted ceiling over the bay).
- **Way in.** Sprint: a ground dash across the two 64 px records (a walker needs 52 ticks per record, a dasher 22; the shake is 30), or a chain of short hops under the duct's 48 px ceiling. Random input from the gantry reached the far floor in 45 of 2,000 sequences with dashes and 6 of 2,000 without. The Extra Life is at col 68, 23 tiles in, behind the fake wall of the hidden far end.
- **Exit.** Walk back: the runway drops a walker into the bay (96 px, safe; the lift is 8 tiles east), or sprint back to the gantry. 502 of 2,000 random sequences from the far floor reached the bay or the gantry.
- **Fail state.** A walker on the runway falls into the bay beside the lift: safe, and the lift returns her to the gantry.
- **Why it is sealed.** From the bay below, the runway is a closed ceiling while intact (0 of 2,000 reached the duct floor from the bay); when its records have fallen, the bay's west wall (col 83) climbs into the duct, but they only fall after Nova has stood on them up there. The duct's far end is enclosed by mass.
- Needs a positioned stage-check fixture: dash across, collect, return; negative: walking across falls into the bay.

### Lesson rewards

- **W0 dish (small health)** pays off stepping into the harmless well.
- **I1 sump floor (small health)** pays off the 96 px fall.
- **V2 ledge (large energy)** is the float lesson's reward and the wells' hazard-as-route reward: a held jump under F1 at well phases 35–80 lands on it (53 of 2,000 random sequences from the lower vessel); without F1, 0 of 2,000.

## Reachability audit

Every ledge, block and wall face, assuming run, jump, dash jump and wall kicks. Rows marked *search* were tested by the randomized input search with the code's wall probe (2,000 sequences).

| Place | Reachable how | Result |
| --- | --- | --- |
| Intake and lesson pool | Walk | Main route; small health in the dish |
| I0 trench, W0 dish | Fall in / walk in | Hop out (32 / 16 px) |
| H1 channel floor and steps | Fall in | Steps back west; the east wall bonks under the 5-tile lip (*search*: 0 reached the east lip without the bridge) |
| Leg 1 ceiling (row 14) and the soffit faces | Jumps, kicks off the soffit's one-tile ends | Nothing but the viewing hole |
| Valve pocket | Bay hole from leg 2; viewing hole from leg 1 with a kick (*search*) | Large health, large energy (S2) |
| I1 sump floor and steps | Fall in | Small health; steps back west (*search*: 0 reached the east lip from the sump, 0 from the west without the frost) |
| C1 trench and pocket | Fall in | Hop out west / held until the well stops |
| C2 runway and pocket | — | Spikes (lethal, visible) |
| Riser hall walls | East wall kick climb | The overflow duct; the hall ceiling. The lip face (col 167) is 112 px or more from every step but s4 |
| Stair lip (middle floor, col 167) | s4 (*search*: 0 of 2,000 from the hall floor without the cells) | Main route; see the skip table for an expert s3 → lip variation |
| Overflow duct | s5, s6, or an east-wall kick climb | Extra Life (S1) |
| Fabrication line ceiling (row 6) | Jumps bonk under it (80 px headroom) | Nothing; the frost runway over the bay (intact) is a ceiling |
| Bay and its hole | Walk (dead end west of the lift) | S2 entry |
| Lift slot and gantry | Lift only (*search*: 0 of 2,000 from the fabrication line without the well, with the runway intact) | Main route |
| Gantry ceiling | The map top | Nothing |
| Frost duct | From the gantry, by a sprint (*search*) | Extra Life (S3) |
| Gantry end (col 199) and the vessel's west wall | Walk off / kick climb from the vessel floor | The plunge; climbing back reaches the gantry (harmless) |
| Lower vessel floor | The plunge | CP 3 |
| V2 ledge | F1 float (*search*: 0 without F1) | Large energy |
| Deck lip | F2 float (*search*: 0 of 2,000 from the lower vessel without F2) | Main route |
| Upper vessel air (rows 0–10 over cols 200–229) | Floats reach about y60 | Open air, nothing to stand on |
| Core cap faces (cols 234 and 255) | Out of kick range from the deck (kick range ends at feet 100; a jump from the deck tops out at feet 124.5) | — |
| Core span floor | — | Spikes |
| Deck from the gantry directly | Floats chained from the gantry end (*search*: 0 of 2,000) | — |
| Arena west face (col 368, rows 0–7) | Kick climb from the deck | The map top; nothing |

**Boots.** An air dash ignores wells and adds about 56 px of horizontal travel. A dash jump plus an air dash (about 200 px) can cross every 160 px span (H1, H2, relay span B) and may cross C2's 176 px runway-and-pocket and the core span (192 px). Not simulated; a [risk](#open-questions).

**Helmet.** No brittle ceilings and no falling objects on this stage.

**Invulnerability.** Spike tiles only kill when Nova is not invulnerable (`Player.update` checks `inv === 0`). A Nova hit by an enemy just before a lethal span could walk the spike row for 80 ticks; no enemy is placed where that can happen, and the combat route should confirm it.

## Skip analysis and planned negative checks

Every main-route challenge was rechecked for kicks off one-tile faces (lips, lit cells, frost cells, the perches, the soffit and the slot lips). Every row is a static simulation.

| Challenge | Possible skip | Why it fails | Negative check |
| --- | --- | --- | --- |
| H1 channel | Dash jump; a fall and a kick climb up the far side | First draft (leg 1 on row 23, a 48 px channel): 152 of 1,000 sequences crossed without the bridge, by jumping from the channel floor and kicking off the far lip's one-tile face. Leg 1 now runs two rows higher, the channel is 96 px deep and runs five tiles under its east lip: 0 of 2,000. A dash jump needs 146 px of travel (it gives 143.5) | With the bridge removed, the east lip is unreachable; start phases 80–195 fall into the channel |
| I1 sump | Dash jump; climb out east | 224 px of hole and frost; the sump runs five tiles under its east lip (first draft: 77 of 1,000 climbed out east from a 64 px sump): 0 of 2,000 | Standing on the frost 40 ticks drops her; the sump has no east exit |
| C1 / C2 | Dash jump over the runway and pocket; jump while the well pulls | First draft (96 px runway): a dash jump from the solid floor would clear runway and pocket (computed: 144 px of gap, 130 px of travel against the dash jump's 143.5). The runways are now 128 px (176 px with the pocket): 0 of 2,000 crossed C1 or C2 without touching the frost. Jumping the pocket while it pulls is dragged in | C2: runway starts at pocket phases 0–25 and 135–175 die |
| Riser stair | Kick climbs up the hall walls; kicks off the lip face | The lip face (col 167, 48 px) is out of reach from the hall floor (jump apex feet 284.5 against a range ending at 260) and every step but s4 is 96 px or more from it (first draft: s4 four tiles from the lip, which a plain jump from s4 could not reach; s4 moved a tile west); the east wall gives height but the lip is 208 px west of it: 0 of 2,000 reached the lip without the cells. **Accepted:** a dash jump from s3 into the lip face and two kicks skip s4 (2 of 2,000): it still uses three lit steps, a dash and two kicks | Without the cells, the lip is unreachable |
| H2 | Dash jump; rescue kick off the far lip | 160 px over spikes one row down: 0 of 2,000 without the bridge, 0 of 2,000 with it but never standing on it | Start phases 80–195 die |
| Relay | Dash jumps over a span | First draft (span B six cells): a dash jump from the frost island cleared span B (1 of 2,000). Span B is now ten cells (160 px): 0 of 2,000 with span A and the island only. A dash jump from span A over the island onto span B (1 of 2,000) still crosses both spans: accepted | Start phases 50–260 die |
| Flux lift | Kick climbs to the gantry | The slot's faces (rows 5–6) have a kick range ending at feet 132 and a floor jump tops out at feet 140.5; the gantry floor's top is 112 px above the fabrication floor; the slot is 224 px from the bay's west wall; 0 of 2,000 without the well. The frost runway over the bay opens a climb only after Nova has stood on it from the gantry | Without the well, the gantry is unreachable |
| V3 | Kick climb up the deck block | The deck lip overhangs a three-tile recess and is 96 px above the lower vessel floor (kick range of its one-tile face ends at feet 212; a floor jump tops out at 220.5): 0 of 2,000 without F2 | Without F2, the deck is unreachable from the lower vessel |
| V5 core | Dash jump over the span; jump the gap while F3 is off | First draft (hub 66 px above the bridge, r 112): a held jump at the gap rose only 59 px, because the pull reverses once Nova passes the hub's height, so the blades barely threatened it; the hub now sits 136 px above the bridge, inside the cap. Without the bridge: 0 of 2,000 without F3. **Accepted:** with F3 active and no bridge, a dash jump from the lip floated across the whole 192 px span under the blades (1 of 2,000): it needs the dash, the well active and a hold short enough to miss the blades | Holds of 16+ ticks at the gap die while F3 is active; without the bridge and F3, the deck east of the core is unreachable |
| Gantry → deck | Chained floats | 0 of 2,000 | — |

## Camera audit plan (capture before handover)

The camera keeps Nova's feet at screen y176 and her centre at x128, clamped to the map (0–224 vertically; 0–5648 horizontally before the door). On leg 1 (feet y336) the view is y160–384, 48 px below her feet; on leg 2 (y192) it is y16–240; on the gantry (y80) the vertical clamp shows y0–224, 144 px below her feet (so the gantry looks down on leg 2's corridor and the riser hall's top); on the lower vessel (y272) y96–320; on the deck (y176) y0–224. The bot's whole main route was replayed through these rules, tick by tick:

- The valve pocket's cache is in view from leg 1 for about 180 ticks (cols 77–96: the tease); from leg 2 the pocket is at the view's edge at the lift and the cache never shows.
- The overflow steps are in view from the hall floor and the stair, and the duct mouth from the stair and the gantry; the duct's Extra Life is inside the view from the gantry (y144–160, under the gantry floor) for about 180 ticks: hidden cells with a fake wall, which captures must confirm.
- The frost duct's far end and its Extra Life never enter the view (closest 64 px outside); its runway shows from the bay and the lift top (the clue).
- The V2 ledge's large energy is in view from the lower vessel (a visible lesson reward).

| Nova stands at | Must see | Must not see |
| --- | --- | --- |
| Intake, col 8 (feet y336) | H0's cells and outline tell | — |
| Lesson pool, col 25 | The frost, the dish and its rim lights | — |
| Channel lip, col 43 | The whole channel opening, the bridge's first cells | — |
| Leg 1 under the soffit, col 86 | The viewing hole, the lit pocket and the cache | — |
| Sump hole, col 95 | The hole, the frost and the sump's depth (the floor 96 px down shows only once she falls) | — |
| C2 lip, col 141 | All of C2's spikes, the pocket and its rim lights | — |
| Hall floor, col 173 (feet y336) | s1–s4 and the overbuilt steps lighting toward the east wall | The duct's item (hidden) |
| Stair top, col 167 (feet y192) | H2's first cells westward | — |
| Relay lip, col 126 | Span A, the island, span B's first cells, the spikes | — |
| Bay, col 92 | The bay hole and the step below it, the frosted ceiling | The pocket's cache |
| Lift, col 97 | The slot, the lift's rim lights | — |
| Gantry by the lift top, col 100 (feet y80) | The frost duct's mouth and runway | The duct's far end and its item |
| Gantry over the hall, col 178 | The hall and the duct mouth below | The duct's item (fake wall) |
| Gantry end, col 199 | The vessel opening below | — |
| Lower vessel, col 212 (feet y272) | F1's rim lights, the V2 ledge and its large energy | — |
| Deck lip, col 237 (feet y176) | The core span, the gap, the blades and F3's ring | — |

Also check that every carved interior has a back wall, that the hard-light outline and blink read on every interior wall colour, that frost reads as different from the steel floor, that the valve pocket reads as a lit room from below, and that the hidden cells show as solid wall until Nova enters.

## Null Architect

Keeps the [previous page](11-core-works.md#null-architect)'s contract except where listed: `architect` is a `Boss` subclass with the standard entry, health fill, damage invulnerability and death lifecycle, a 24×34 floating body, 32 HP, no elemental weakness, Buster damage by the shared rule (1 pellet, 2 charge1, 3 other weapon-0 shots, 4 Arms max charge) and 2 from every special weapon (a `dmgMod` like Zenith's), a shuffled three-attack bag with no immediate repeat across bag boundaries, harmless telegraphs that show the whole affected area by shape and motion, never-shortened warnings, and below 16 HP only recovery shortens (by 8 ticks). Every attack owns its shots and clears them before the next attack's warning; every owned shot, slab and field is cleared on defeat, death retry and stage exit. Every position below is relative to `ROOM()` (`l` 5904, `r` 6128, `floor` 176, `top` 32 for this stage), so the class also works in a translated arena. Ordinary float: the body's centre stays between `floor − 96` and `floor − 64` (a charged dash-jump shot reaches it), drifting toward the side away from Nova.

Changes, with reasons:

- **Contact 5 → 4, orbs 4 → 3, beams 5 → 4.** The shared base uses contact 4 and every reworked master uses 3 for projectiles; the Warden plan made the same change. Beams stay heavier because they are telegraphed for 32 ticks and cover the room.
- **Scan beam: kept.** 32-tick full-width warning line, alternating low (centre `floor − 12`: jump it) and high (centre `floor − 48`: stand under it) on successive scans; one stationary 224×8 beam, `big` and piercing, damage 4, active 18 ticks, pushing Nova out of its band. A full jump keeps her feet above the low beam for about 35 ticks, longer than its 18. Recovery 36 (28 below 16 HP).
- **Column partition → floor wipe.** The partition's "find the safe lane" duplicates the Warden's portcullis drop (two grilles in lanes at Nova's x and the mirrored x). The floor wipe uses the stage's hard-light instead: a 45-tick warning in which the floor's grid lights across the whole room and two hard-light slabs fade in at `floor − 32` (one over Nova's x, one mirrored at least 64 px away, both clamped 24 px inside the room); then for 48 ticks a floor strip (the room's width × 10 px at the floor, `big`, piercing, damage 4) burns, while the slabs carry her. A plain jump stays airborne about 40 ticks, so it cannot outlast the strip; the slabs (a 32 px rise, the stage's largest required rise) or wall kicks on the room walls can. The slabs blink for 12 ticks after the strip ends and vanish. The Architect hovers vulnerable at the room's centre height during the wipe. Recovery 36/28. The slabs are boss-owned one-way platform entities (32×8, `platform: true`, `dx`/`dy` 0, on the `Player.update` platform loop), not map cells, so the shared arena contract (no map mutation, no world gimmicks in the arena) holds.
- **Blink volley: kept, plus a flux pull.** The 30-tick destination outline at the far side (at least 64 px from Nova's snapshot), the teleport, 18 intangible ticks, then three aimed 8×8 orbs at local ticks 48/60/72 (speed 2.8, damage 3, life 90, solid-colliding, non-piercing; Cryo orbs intercept them), ending at 162. New: from the arrival until the volley ends the Architect opens a flux field around itself, drawn as the stage's rim-light ring during the outline: a boss-owned horizontal pull on Nova toward its x of 0.6 px/tick while she is in `normal` state (applied like `moveWorldForce`, through collision; air dash ignores it). Walking away nets 0.9 px/tick, so she must keep moving out of the pull while sidestepping the orbs. It is the stage's well turned into a boss tool, and differs from the Beetle's gravity patch (which halves movement inside a circle) and the Warden's gust (which pushes her away). Recovery 42/34.
- The arena has no world gimmicks; the stage's records stop at col 256.

Art and class work (all new): an `Architect` class (`src/architect.ts`, loaded after `bosses.ts` and before `boss-registry.ts`) with the floor-wipe slab entity, and its art (`src/architect-art.ts`): a 24×34 floating construct of violet armour and white hard-light (a drafting machine: a hooded head with a ruled halo, compass-leg arms, a green core), with float, scan (arms out, the line drawn between them), wipe (arms down, grid projected), blink (wireframe outline and arrival), field (rings around the core) and hurt poses on one centre anchor; a 40×40 portrait; registration `registerBoss('architect', { ctor: Architect, sprite: ... })` replacing the stub. Warnings must stay readable through damage flashes and without relying on colour (shape and motion: the scan line's dash pattern, the grid's sweep, the slab outlines, the ring).

## Art and audio notes

- The `fortress` theme uses the owner-approved Zenith art: terrain (`zenithMaterialPx`, `zenithDeckPx`, `zenithGirderPx`), the blade spike beds (also for the core's ceiling blades, flipped with their base on the cap per the spike-taper lesson), the rear walls, the orbital sky and the far bastions (`zenith-art.ts`, `zenith-backdrop.ts`; [art direction](../../../architecture/art-direction.md#zenith-citadel)). Core Works is entirely interior, so the parallax never shows; the stage-art skill pass needs interior dressing on the Zenith ramps, distinct from Ramparts' exterior:
  - Leg 1, coolant sump: rear walls of coolant pipework and frosted tanks, condensate drips, teal coolant lamps; the channel and sump walls with frost lines; the soffit's underside with a grille around the viewing hole and a warm lamp inside the pocket.
  - Riser hall: a tall projector shaft with the stair's emitter nodes on the rear wall and a faint grid where the steps form; the overflow duct mouth as a dark service hatch.
  - Leg 2, fabrication line: assembly gantries, robot arms and part racks behind the collision plane; hard-light projectors at each bridge's ends; the bay as a maintenance alcove with frost on its ceiling (the runway).
  - Leg 3, core gantry: a catwalk with railings drawn behind the collision plane, cable trays, and windows down onto leg 2 (the camera shows that corridor below the gantry floor anyway).
  - Vessel and control deck: the reactor shell as a huge curved rear wall with the containment core glowing in the cap, coolant lights, the deck as control consoles. The deck lip's corbel under the overhang.
- Hard-light skin: a cyan-white projected panel with scanlines and bright emitter edges, drawn in the cell; the shared fade-in outline (30 ticks) and blink (20 ticks) unchanged. It must read as solid when lit and as empty when out.
- Frost skin: a frozen coolant film over a steel grate (the grate visible through it), frosting over and cracking during the shake; ice chips on the fall (the `thin` skin's debris).
- Flux skin: a caged core of hard-light rings at the hub, rim lights tracing the circle while warning and active, filings and frost motes streaming toward the hub while active. The lift is the same skin larger.
- Clues: the overbuilt steps lighting toward a dark hatch; the lit pocket above the soffit; the frost-glazed duct beside the lift's top.
- Enemy palette: the existing `fortress` entry (magenta, gold, green) separates from the violet citadel and the cyan hard-light.
- Audio: reuse `pulse` / `pulseoff` for hard-light (a brighter `lighton` variant is optional), `icecrack` for frost, and the Jackpot `wheelrattle` / `wheelspin` / `wheelslow` cue timing for wells (a lower `flux` hum variant is optional). The `fortress2` song exists (156 BPM machinery variation). Boss and clear music as on the previous page.

## Engine work required

Ownership follows the stored preference: the hazard runtime and skins (items 1–4) go to a Haiku agent; the Opus coordinator owns `src/levels.ts`, the stage checks and the docs (items 5, 8, 9); the Architect (item 6) and the art pass (item 7) are separate tasks.

1. **Well skin `flux`** (Haiku; `src/world.ts`, `src/world-art.ts`, `src/audio.ts`, `src/types/model.d.ts` if the skin is typed): today the well behaviour is keyed on the skin name (`g.skin === 'wheel'` in `validateWorldMetadata`, `worldPhysicsState`, `applyWorldWheels` and the wheel cue and draw code). Add `'flux'` to `WORLD_EXTRA_SKINS.physics` and key the behaviour on a helper (for example `worldIsWell(g)`: `kind === 'physics'` with a `hub`, or `skin` in `['wheel', 'flux']`) so `flux` behaves exactly as `wheel`. Draw `flux` in `world-art.ts` (the hub core, the rim-light ring of radius `r` while warning and active, streaks toward the hub while active); reuse the wheel cues. No behaviour change for `wheel`.
2. **Pulse skin `hardlight`** (Haiku; `src/world.ts`, `src/world-art.ts`, `src/audio.ts`): `pulse: { gravity: 'card', fortress: 'hardlight' }` in `WORLD_SKINS`; a `drawWorldPulse` branch for the panel art keeping the shared 30-tick outline and 20-tick blink; `pulseCue` may give it its own on cue. No behaviour change. Storm Reactor names `energy` explicitly and is unaffected; no current `fortress` stage has pulse records.
3. **Collapse skin `frost`** (Haiku; `src/world.ts`, `src/world-art.ts`): `collapse: { ..., fortress: 'frost' }` in `WORLD_SKINS`; `dropSlab` treats `frost` like `thin` (ice debris, `icecrack`); the slab drawing for the frozen film over a grate with the shared shake and crack tell. No behaviour change; shake times stay per record.
4. **Runtime contracts to verify** (Haiku; `tools/check-world.cjs`): a `flux` record pulls and lifts exactly like the same `wheel` record; a ceiling well with `grav` 0.2 never lifts a standing Nova but stretches a held jump (about 115 px under a hub far above, rise slowing at 0.05 px/tick² after −2.8) while a released jump rises under 20 px; a pulse cell lighting under a standing Nova lifts her onto it when her feet are within 8 px of its top; a 64 px collapse record with `shake: 30` drops a walker and holds a dasher. These follow from the current code but no stage exercises the float or the 64 px frost.
5. **Stage content** (coordinator; `src/levels.ts`): `worksRects`, `worksMarkers`, `worksChunks()` (384×28, `BOSS_ROOM` copied at col 368, rows 0–13; door rows 8–10, `bossRoomY` 0 through the loader), `LEVEL_DATA.fortress2.chunks`, `gimmicks` (the 8 pulse, 21 collapse and 7 physics records above), `worksHiddenCells` added to the loader's hidden-cell switch (fake walls over the actors), and `paintWorksDetails()` for rear walls and dressing. No `permanents`, `materials` or `UPGRADE_DATA` changes.
6. **Null Architect** (`src/architect.ts`, `src/architect-art.ts`, `src/boss-registry.ts`, `index.html` load order): the class reading `ROOM()`, the slab entity and the flux pull, and the art above.
7. **Interior fortress art** (stage-art skill pass): the dressing listed under art on the Zenith ramps; captures at full resolution at each band's camera height (leg 1 y160, leg 2 y16, the gantry and the deck y0, the lower vessel y96).
8. **Tools** (coordinator): `tools/check-stages.cjs` gets a `fortress2` entry in `TALL` (start row 20; checkpoints (62, 20), (162, 11), (204, 16)); `ARENA_ROW` stays 0 (width 384, door col 368 and boss col 379 as for `fortress1`). A new `tools/check-works.cjs` route check (routes in `tools/works-route.cjs`) with the main route with and without enemies through the door, the Architect and the clear, positioned fixtures for the overflow steps, the valve pocket (from the bay and from below) and the frost sprint, the negatives above, recovery (channel, sump, C1, stair, lift and V3 misses) and every checkpoint retry.
9. **Docs** (coordinator): placement registry, implementation ledger and feature inventory updates.

The existing pulse, collapse, well, spike, hidden-cell and fake-wall behaviour is used unchanged.

## Verification of this design

Scratch Python scripts authored the map from the tables above and:

- **Static checks:** 28 rows of 384 cells; every marker on air with solid support (fliers excepted) and none on a pulse or frost cell; two turrets on one-tile perches; the Juggernauts' three rows of headroom; every pulse and frost cell air in the authored map; pulse windows valid; every checkpoint with three clear floor columns, no machinery under it and no well circle over it; enemy distances to checkpoints; no well circle reaching the arena.
- **Main route bot:** plain jumps (held up to 22 ticks, or one tick for the core gap), waiting for each record's phase, riding the stair, the lift and the floats, no dash and no kicks: reached the door at tick 6,680 from a stage start, and finished from start delays of 0–290 ticks.
- **Scripted probes:** take-off windows by phase for H1, H2, the relay, the stair, C1/C2, the lift, V2, V3 and V5 (with jump holds from 1 to 22 ticks at the core gap), W0 escapes, the overflow steps from s4, and the float rise against hold time.
- **Randomized searches** (segments of held direction, jump held 0–22 ticks, dash pressed at segment starts, a 60% chance to kick on wall contact; 300–480 ticks per sequence; random clock phase; 2,000 sequences per target, and again without dashes for the frost sprint, C2, H2, the relay, the core and the overflow): the results quoted in the secrets, reachability and skip sections.
- **Camera:** the bot's route replayed through the camera rules, with the reward and hidden-room rectangles.

The searches under-approximate an expert: their input family is finite, and they model no enemies, knockback, invulnerability, Boots or Helmet. "Unreachable" results are evidence backed by the margins quoted above, not proof; they must be confirmed by real-input route checks once the stage exists. Enemy pressure was not simulated at all: the density, the Lancer between H2 and the relay, the hall Gnat on the stair, the lower-vessel Gnat during V3 and the deck fight need real-input combat routes and a playtest. Controller feel, readability (especially of the float: the same well that helps in V3 kills in V5) and fun need the user's playtest.

## Open questions

- **A Core Works material.** The obstacles rework names ice blocks (Blaze, Quake) and magnetic crates (Gravity Anchor) for Core Works. Crates do not exist, and an ice block here would be "see block, shoot block" unless hidden behind a non-obvious use; the layout has none. A frozen coolant plug as an optional Blaze shortcut could be added later without changing the route.
- **Belts and the hydraulic stamp.** The rework table also lists belts and a hydraulic-stamp crusher for Core Works; this plan keeps the signature trio only, so the stage's set stays distinct from the Foundry's and Ramparts' crushers.
- **The float's readability.** F1/F2 teach that a held jump floats you up; F3 punishes the same input under blades. The teach chain is harmless → forced → lethal, but the lethal step reverses the lesson's reward (hold → tap). If playtests show that as unfair, lower the blades' threat (move them up a row) and keep only the pull toward the gap as V5's danger.
- **Boots across the spans.** A dash jump plus an air dash (about 200 px) likely crosses every 160 px span, C2's 176 px and the core's 192 px. Not simulated; the stage check should measure air-dash crossings.
- **Two accepted expert skips** (a dash jump from s3 and two kicks off the stair lip's 48 px face; a floated dash jump over the core span with F3 active). If the owner wants them closed: undercut the stair lip (the fabrication floor's last tiles over air, leaving a one-row face) and move s3 a tile east; raise the core span's lip one row.
- **Frost under knockback.** A hit on a frost runway or the relay island stops Nova long enough to drop her; no enemy reaches those spans, but Bomber and Gnat paths need the combat route to confirm it.
- **Architect numbers** (contact 4, beams 4, orbs 3, the floor wipe's 48 ticks and 32 px slabs, the 0.6 px/tick field) are design values for the playtest.

## Implementation notes (2026-10-10)

Built from this page and checked by `tools/check-works.cjs` (structure, then real-input routes in `tools/works-route.cjs`; about 9 s). The route ticks count from the stage start after the 180-tick warp; the static simulation numbers above are in brackets.

| Item | Measured with real input |
| --- | --- |
| Checkpoints and door | CP1 tick 816 [862]; stair top 2365 [2669] (CP2 activates here); gantry 3551 [3586]; CP3 4675 [4734]; door 6626 [6680] |
| Flux lift | Catch window is take-off phases 68–87, not 15–85. A straight held jump overshoots the slot; the route adds a steer rule keyed to the feet height (y100) |
| Relay (C4) | Start phases 0–40 cross; 44–76 die |
| Floats (F1, F2) | F1 36–81 and F2 33–81 [35–80]; steering must wait until feet are at or above the ledge's underside, or the ledge bonks Nova |
| S1 overflow duct | Only a 4-tick jump hold lands in the mouth; holds of 5 or more bonk the mouth wall below y160. A playtest risk on an optional secret |
| S2 valve pocket | Large energy (col 88) by the bay drop. Large health (col 85) needs a base-kit dash: plain jumps reach it 0 of 36 times (the ceiling at y208 caps the rise near 22 px), a ground dash west from col 88 with a 0–18 tick hold lands at x 1367, and a dash east back over the hole lands at x 1416–1417 |
| S3 frost duct | Dash across both 64 px records gets the Extra Life; walking across falls into the bay |
| Null Architect | Standing Buster shots (y ≈ 157) pass beneath the float band (y 79–113), so the route hits from the jump apex. The bot wins with 4 of 28 HP left at seed 2026, depending on avoiding the high scan and the blink orbs. Playtest the difficulty before tuning |
| Engine | `stepPulseCells` ignores `g.disabled`. No current Core Works record is disabled, so this has no effect here |

Not verified: the camera audit, a leg-1 viewing-hole kick route (not needed for S2), start-phase scans for C2 and H2 beyond the windows the route uses, other seeds, combat with the S2 dash, full-resolution art review, and feel and readability in play.
