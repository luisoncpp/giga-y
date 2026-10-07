# Sky Turbine: redesign layout

Status: **design only, not implemented (2026-10-06).** This replaces the twenty-screen 14-row manifest in the [previous Sky Turbine page](05-sky-turbine.md), whose routes, gated chambers and fan timings are superseded. The stage keeps its identity, Gale Raptor, the Gale Cutter reward, the `wind` music and the permanent IDs `heart-wind` and `armor-boots`. The map is authored as rectangles and markers in a generator script, and the grid below comes from that script. The script checked row widths, marker support and clearance, items and checkpoints outside force zones, trench widths, and listed every kickable wall face for the audit. Nothing here has been run in the game. Return to the [campaign plan](../README.md).

## Identity

| Field | Value |
| --- | --- |
| Stage ID / name | `wind` / SKY TURBINE |
| Theme / music / boss | `wind` / `wind` / `raptor` (GALE RAPTOR) |
| Clear | Sets the `raptor` master flag; reward Gale Cutter (weapon 4) |
| Size | **320×42 tiles** (three screen heights), carved from a solid mass by `windRects` / `windMarkers`; `BOSS_ROOM` copied at rows 0–13, `bossRoomY` 0 |
| Floors | Mooring Field and Intake Hall: row 39 (y624). Intake deck and Gust Gallery: row 32 (y512). Core girders: rows 25/19 (y400/y304). Docks and crown deck: row 18 (y288). Crown top: row 8 (y128). Approach and arena: row 11 (y176) |
| Signature hazard | Force zone, `wind` skin: steady wind, timed gusts and updrafts |
| Also featured | Spring vents (bounce pad, `vent` skin); one airship deck (shuttle platform, `airship` skin). Shredder grates (spike tiles) are the only lethal floor |
| Materials | Unpowered machine with a coil (Spark, from Storm Reactor): a dead fan. No other material |
| Permanents | `heart-wind` (col 233, floor row 8), `armor-boots` (col 219, floor row 28) |
| Other rewards | One Extra Life (Spark revisit roost) and supplies |

## Design rules for this stage

- Main route: run, jump and the Nova Buster. No dash, wall kick, special weapon or armor is ever required.
- No weapon-keyed doors or controls. The only weapon interaction is the Spark coil, which starts a dead fan for an Extra Life. Spark fired near the fan curves down **through the floor** into a coil under the balcony. That is a non-obvious use of Spark's homing and its lack of a terrain test, and the reward stays hidden until the fan carries Nova up.
- The stage's verb is **reading the wind**. Every zone shows its direction with streaks. Tailwinds carry a jump almost twice as far, headwinds stop it dead, and updrafts lift. Before each jump the player has to check which way the wind blows and whether it is on.
- Shape: **ascending.** The run starts at the foot of the turbine tower (row 39, near the map bottom), climbs through the intake, the gallery and the core, crosses the airship docks on the tower shoulder and finishes on the crown, the stage's highest floor (row 8), before stepping down 48 px to the arena at row 11. The other stages run high → low → high (Foundry), deck → street → deck (Highway), descending (Glacier) and low → high → low (Storm Reactor).
- The map is 42 rows tall. `loadLevel` takes its height from the tallest chunk and `camMaxY()` is `level.h*16 - 224`, so the engine supports it. Tools that assume 28 rows need checking (see [engine work needed](#engine-work-needed)).
- Lethal falls only into visible shredder grates, 16 px under a trench (dock trenches T1, T2 and T3). There is no bottomless pit. Every other drop, including every blind one, lands on dry floor that leads back, and on this stage those falls usually **cost progress**: you land on the tier below and climb again.
- Turrets stand on a one-tile perch.
- Wind teach order: harmless (Mooring Field breeze and dip) → forced, failure costs progress (Gallery G1 tailwind, G2 headwind) → lethal (dock T1 tailwind, T3 headwind) → combined with a vent and a lift (crown) → expert optional (Boots tunnel, kite gap).
- Updraft teach order: always-on lift on dry floor (Intake Hall) → always-on return lift (Gallery) → timed lifts where a miss costs progress (Core) → timed lift in the finale (crown).
- Spring vent teach order: harmless supply shelf, plus a higher ledge for a held jump (Intake) → forced, a miss costs progress (Core) → combined (crown).

## Mechanics as used here

Measurements were simulated with the `src/player.ts` and `src/world.ts` constants. A gap is crossed when the horizontal travel plus about 12 px of box overhang reaches its width.

| Move | Rise | Horizontal travel (same height) | Gap it clears |
| --- | --- | --- | --- |
| Walking jump | 51.5 px, 41 ticks | 61.5 px | 4 tiles |
| Walking jump, tailwind (+1.4 airborne) | 51.5 | 118.9 | 7 tiles (8 is too tight) |
| Walking jump, headwind (−1.4) | 51.5 | 4.1 | none |
| Dash jump | 51.5 | 143.5 | 9 tiles |
| Dash jump, tailwind | 51.5 | 200.9 | 12 tiles |
| Dash jump, headwind | 51.5 | 86.1 | 5 tiles |
| Dash jump + Boots air dash | 51.5 | 199.5 | 12 tiles |
| Spring vent, plain (jump not held) | 108.8 | — | — |
| Spring vent, jump held | 157.5 | — | — |
| Updraft, jump held / released | rises 2.8 / 1.5 px per tick; overshoots the zone top by 14 / 2 px | — | — |
| Dash wall kick under a ceiling (neck) | — | at most 134 px before falling 38 px | — |

### Force zones (`kind: 'force'`, skin `wind`) — runtime exists, skin does not

- **Existing runtime**, unchanged: a rect pushes along `dir` (each axis −1/0/1) at 1.0 px/tick on the ground and 1.4 airborne. An upward zone holds the rise at −2.8 px/tick. Zones move enemies and items, and a Boots air dash ignores them. `always: true` means constant wind. Otherwise the zone runs the fixed 180-tick cycle: warning 0–44, active 45–119, off 120–179. The cycle is counted after the 60-tick grace plus `delay`. The calm window (off plus warning) is 105 ticks, against 41 ticks of airtime for a jump.
- **New:** a `wind` skin. The look is thin white streaks along `dir`; while the zone warns the streaks thicken and a wind sock or pennant at the zone edge lifts. An active zone gets a whoosh, and a new `gust` effect replaces the `steam` sound the runtime plays when a force turns active. No zone here uses `scald`.
- **New:** `unpowered: true` on a force record (`gallery-fan` only). An unpowered zone pushes nothing and draws a still fan grille with dark lamps. Once powered it runs as `always` for the loaded map (retry keeps it, a fresh load resets it), like the Storm battery lift.
- Authoring rules on this stage:
  - Tailwind zones start at the gap's first column, never over the take-off floor, so standing at an edge never slides Nova into a gap. Headwind zones cover the take-off and at most one landing tile.
  - No zone covers an airship deck, a checkpoint or an item.
  - Every updraft extends at least one tile above the surface Nova steps onto, or ends against a ceiling that pins her within reach of it.

### Spring vents (bounce pad, `kind: 'bounce'`, skin `vent`) — new mechanic

- A record owns a tile rect (2×1 here) whose cells are ordinary solid map tiles (`#`). It is not a damage hazard.
- On the first tick Nova stands on its top, by landing or by walking onto it, she is launched: `vy = -7.5` (about 109 px), or `-9.0` (about 157 px) if jump is held on that tick. The jump-release cut is suppressed until `vy >= 0`, as during a wall kick, so the launch height does not depend on holding jump afterwards. Horizontal speed is unchanged. Landing resets the air dash as usual.
- Enemies that land on it are launched at −7.5. Items are not.
- Tell: the vent breathes a faint column of air and its louvers glow. After each launch a 4-tick compress animation plays and a `bounce` sound is heard. All three vents stand one tile above their floor, so stepping onto one is a deliberate hop.

### Airship deck (shuttle platform, skin `airship`) — runtime exists, skin does not

The existing two-point shuttle (32×8 px, `travelTicks`, `dwellTicks`). Only the `airship` skin is new: a small gondola deck with a gas-bag silhouette above it and propeller wash particles. The validator's 32 px width and 256 px travel limits are respected.

### Materials

| ID | Kind | Tile rect | Reaction | Result |
| --- | --- | --- | --- | --- |
| `gallery-fan-coil` | coil (unpowered machine), nonsolid, mounted under the balcony slab | [113,33,1,1] | A Spark Seeker shot; Spark homes on an unpowered coil within 220 px when no enemy is closer and ignores terrain, so a shot fired on the balcony dives through the slab | Powers `gallery-fan` for the loaded map |

**New:** coils must name their target (`powers: 'gallery-fan'`). Today `impactMaterial` hard-codes `reactor-battery-lift`.

## Route

| Section | Columns | Floor | Content |
| --- | --- | --- | --- |
| 1 Mooring Field | 0–43 | 39 | Outdoor start on the tower's landing apron, clouds below. Walker, cargo crate hop. **Wind lesson 1 (harmless):** an always-on breeze over flat floor (cols 16–21) speeds Nova up. **Gust lesson:** a timed tailwind over a 6-tile dry dip (cols 26–31, 32 px deep). A walking jump falls in (small energy inside, climb out); a jump in the gust clears it. Hopper. Tower doorway at cols 44–45. |
| 2 Intake Hall | 44–87 | 39 → 32 | Interior. Walker (gets lifted if it wanders into the column, which shows that wind moves enemies). **Updraft lesson:** an always-on column (cols 52–53) lifts Nova 112 px onto the upper deck. **Spring vent lesson:** a vent on the deck (cols 64–65). A plain bounce reaches a shelf with small health; a held bounce reaches a higher stack ledge with small energy. Walker and Drone on the deck. East doorway. |
| 3 Gust Gallery | 88–139 | 32 | CP 1 at col 89. Outdoor balcony (a one-tile slab) over a lower terrace (floor 39). An always-on return lift rises through a 2-tile opening (cols 92–93). **G1 (forced, costs progress):** a timed tailwind over a 7-tile gap; a fall lands on the terrace, and Nova walks back to the return lift. The dead fan grille in the balcony (cols 112–113) is a Spark revisit. Walker. **G2:** a timed headwind over a 4-tile gap; jump in the lull. Drone, Turret on a perch, small health. Core doorway at cols 140–141. |
| 4 Turbine Core | 140–175 | 32 → 25 → 19 → 18 | CP 2 at col 143. A bottle-shaped shaft. **Timed lift 1** (cols 145–146) pins Nova under the west shoulder; she steps onto girder L1 (row 25). **Core vent** on L1 (forced, a miss costs progress) launches her into the neck, onto girder L2 (row 19) or straight into **timed lift 2** (cols 155–156), which pins her under the ceiling and lets her drift onto the exit lip (row 18). The lip overhangs a 5-tile recess. Drone. Exit corridor with small health. |
| 5 Airship Docks | 176–247 | 18 | Outdoor, on the tower's shoulder. CP 3 at col 178. **T1 (first lethal gust):** a timed tailwind over a 7-tile trench with shredder grates. Drone. The Mooring Well, a 2-tile dry shaft (cols 194–195, secret). Turret on a perch. **T2 (airship deck):** a shuttle across a 12-tile shredder trench with a Drone overhead. Small health. **T3 (lethal headwind):** a 4-tile shredder trench; jump in the lull. Then a long rest deck with a Roller, and high above it the kite island with the heart (a tease). CP 4 at col 244. |
| 6 Crown | 248–287 | 18 → 14 → 8 | Outdoor finale above dry deck, so a miss costs progress. **Crown vent** (cols 252–253) to girder G1 (row 14). **Crown gust:** a timed tailwind jump over a 6-tile gap to G2. **Crown lift:** a timed updraft through a 2-tile gap in the crown top. Drone over the gap, Hopper on the deck. On top: the west span leads to the kite lip (heart, secret); the east span drops 48 px onto the approach. |
| 7 Approach | 288–303 | 11 | Enemy-free. Large health and large energy, then the `BOSS_ROOM` shutter at col 304 (rows 8–10). The approach floor overhangs a recess (cols 284–287) so the crown deck cannot climb straight to it. |
| Arena | 304–319 | 11 | `BOSS_ROOM` copied at rows 0–13; `bossRoomY` 0. Boss marker col 315, row 10. |

Rhythm: calm apron → harmless breeze and gust lessons → updraft and vent lessons (vertical start) → checkpoint → gust gallery, where falls cost progress → checkpoint → core climb (timed lifts and vent, the first big vertical stretch) → corridor rest → checkpoint → lethal tailwind → airship deck over shredders → lethal headwind → long rest under the heart tease → checkpoint → combined crown climb (vent, gust, lift) → summit view → rest → Gale Raptor.

## Full layout grid

Every cell of the 320×42 map in five bands of 64 columns. The three ruler lines give the hundreds, tens and units of the global column; the number on the left is the row. Tiles are 16 px; row `r` has top y = 16·r and column `c` has left x = 16·c.

Authored map characters (what `levels.ts` would contain):

| Char | Meaning |
| --- | --- |
| `#` | Solid terrain (spring vent pads are `#` cells; see `V`) |
| `=` | Alternate solid: girders, shelves, crates, crown top, kite island and fan roost (one tile thick) |
| `^` | Spikes (shredder grate, lethal) |
| `.` | Air |
| `D` | Boss shutter (from `BOSS_ROOM`) |
| `@` | Start (col 2, row 38) |
| `C` | Checkpoint |
| `w` `f` `t` `h` `r` | Walker, Drone, Turret, Hopper, Roller |
| `e` `E` `p` `P` `L` | Small / large health, small / large energy, Extra Life |
| `B` | Boss position (inside `BOSS_ROOM`, col 315 row 10) |

Metadata overlays, drawn for reading only. The authored map has `.` in these cells unless noted:

| Char | Meaning |
| --- | --- |
| `>` `<` | Horizontal force zone, east / west (`force` record) |
| `A` | Upward force zone (updraft) |
| `*` | Unpowered upward zone (`gallery-fan`, until the coil is powered) |
| `V` | Spring vent pad (`bounce` record; the map cell is `#`) |
| `_` | Airship deck at rest (west stop); its top edge lies on this row, flush with the dock floor |
| `c` | Spark coil (nonsolid material target) |
| `H` | `heart-wind` (permanent record, supported by row 8) |
| `B` in the docks band | `armor-boots` capsule (permanent record, supported by row 28, col 219); not a map marker |

```text
cols 0-63
     0         0         0         0         0         0         0   
     0000000000111111111122222222223333333333444444444455555555556666
     0123456789012345678901234567890123456789012345678901234567890123
  0  ............................................####################
  1  ............................................####################
  2  ............................................####################
  3  ............................................####################
  4  ............................................####################
  5  ............................................####################
  6  ............................................####################
  7  ............................................####################
  8  ............................................####################
  9  ............................................####################
 10  ............................................####################
 11  ............................................####################
 12  ............................................####################
 13  ............................................####################
 14  ............................................####################
 15  ............................................####################
 16  ............................................####################
 17  ............................................####################
 18  ............................................################....
 19  ............................................################....
 20  ............................................################....
 21  ............................................################....
 22  ............................................################p...
 23  ............................................################==..
 24  ............................................################....
 25  ............................................################....
 26  ............................................##..................
 27  ............................................##..................
 28  ............................................##..................
 29  ............................................##..................
 30  ............................................##......AA..........
 31  ............................................##......AA..........
 32  ............................................##......AA##########
 33  ..........................>>>>>>>>..........##......AA##########
 34  ................>>>>>>....>>>>>>>>..........##......AA##########
 35  ................>>>>>>....>>>>>>>>..................AA##########
 36  ................>>>>>>....>>>>>>>>..................AA##########
 37  .........==.....>>>>>>....>>>>>>>>..................AA##########
 38  ..@......==...w.>>>>>>....>>>>>>>>...h...........w..AA##########
 39  ##########################......################################
 40  ##########################..p...################################
 41  ################################################################

cols 64-127
           0         0         0         1         1         1       
     6666667777777777888888888899999999990000000000111111111122222222
     4567890123456789012345678901234567890123456789012345678901234567
  0  ########################........................................
  1  ########################........................................
  2  ########################........................................
  3  ########################........................................
  4  ########################........................................
  5  ########################........................................
  6  ########################........................................
  7  ########################........................................
  8  ########################........................................
  9  ########################........................................
 10  ########################........................................
 11  ########################........................................
 12  ########################........................................
 13  ########################........................**..............
 14  ########################........................**..............
 15  ########################........................**.P.L..........
 16  ########################........................**=====.........
 17  ########################........................**..............
 18  ......##################........................**..............
 19  ......##################........................**..............
 20  ......##################........................**..............
 21  ......##################........................**..............
 22  ......##################........................**..............
 23  ......##################........................**..............
 24  ......##################........................**..............
 25  ....e.##################........................**..............
 26  ...===................##............>>>>>>>>>...**.<<<<<<<<.....
 27  ......................##............>>>>>>>>>...**.<<<<<<<<...f.
 28  ............f.......................>>>>>>>>>...**.<<<<<<<<.....
 29  ............................AA......>>>>>>>>>...**.<<<<<<<<.....
 30  ............................AA......>>>>>>>>>...**.<<<<<<<<.....
 31  VV......w................C..AA......>>>>>>>>>.w.**.<<<<<<<<.....
 32  ############################AA######.......###########....######
 33  ########################....AA...................c..............
 34  ########################....AA..................................
 35  ########################....AA..................................
 36  ########################....AA..................................
 37  ########################....AA..................................
 38  ########################....AA..................................
 39  ################################################################
 40  ################################################################
 41  ################################################################

cols 128-191
       1         1         1         1         1         1         1 
     2233333333334444444444555555555566666666667777777777888888888899
     8901234567890123456789012345678901234567890123456789012345678901
  0  ............####################################................
  1  ............####################################................
  2  ............####################################................
  3  ............####################################................
  4  ............####################################................
  5  ............####################################................
  6  ............####################################................
  7  ............####################################................
  8  ............####################################................
  9  ............####################################................
 10  ............####################################................
 11  ............####################################................
 12  ............####################################......>>>>>>>>>.
 13  ............####################################......>>>>>>>>>f
 14  ............########.......AA.........................>>>>>>>>>.
 15  ............########.......AA.........................>>>>>>>>>.
 16  ............########.......AA.........................>>>>>>>>>.
 17  ............########.......AA.........e...........C...>>>>>>>>>.
 18  ............########.......AA..#######################.......###
 19  ............########===.............##################^^^^^^^###
 20  ............########................############################
 21  ............########................############################
 22  ............##......................############################
 23  ............##...AA.................############################
 24  ............##...AA.....VV..........############################
 25  ............##...AA.======..........############################
 26  ............##...AA.................############################
 27  ............##...AA.............f...############################
 28  .................AA.................############################
 29  .................AA.................############################
 30  ....t............AA.................############################
 31  ....#...e......C.AA.................############################
 32  ################################################################
 33  ............####################################################
 34  ............####################################################
 35  ............####################################################
 36  ............####################################################
 37  ............####################################################
 38  p...........####################################################
 39  ################################################################
 40  ################################################################
 41  ################################################################

cols 192-255
             2         2         2         2         2         2     
     9999999900000000001111111111222222222233333333334444444444555555
     2345678901234567890123456789012345678901234567890123456789012345
  0  ................................................................
  1  ................................................................
  2  ............................................<<<<<<<<<<<<<<......
  3  ............................................<<<<<<<<<<<<<<......
  4  ............................................<<<<<<<<<<<<<<......
  5  ............................................<<<<<<<<<<<<<<......
  6  ............................................<<<<<<<<<<<<<<......
  7  .........................................H..<<<<<<<<<<<<<<......
  8  .......................................=====............========
  9  ................................................................
 10  ................................................................
 11  ................................................................
 12  .......................<<<<<<<..................................
 13  ...............f.......<<<<<<<..................................
 14  .......................<<<<<<<................................==
 15  .......................<<<<<<<..................................
 16  .......t...............<<<<<<<..................................
 17  .......#..............e<<<<<<<..........r...........C.......VV..
 18  ##..#####__..........####....###################################
 19  ##..#####^^^^^^^^^^^^####^^^^###################################
 20  ##..############################################################
 21  ##..############################################################
 22  ##..############################################################
 23  ##....<<<<<<<<<<<<<<<<<<<<....##################################
 24  ##....<<<<<<<<<<<<<<<<<<<<....##################################
 25  ##....<<<<<<<<<<<<<<<<<<<<....##################################
 26  ##....<<<<<<<<<<<<<<<<<<<<....##################################
 27  ##....<<<<<<<<<<<<<<<<<<<<.B..##################################
 28  ##..#######...####...###########################################
 29  ##..#######...####...###########################################
 30  ##..############################################################
 31  ##..############################################################
 32  ##..############################################################
 33  ##..############################################################
 34  ##..############################################################
 35  ##p.############################################################
 36  ################################################################
 37  ################################################################
 38  ################################################################
 39  ################################################################
 40  ################################################################
 41  ################################################################

cols 256-319
         2         2         2         2         3         3         
     5555666666666677777777778888888888999999999900000000001111111111
     6789012345678901234567890123456789012345678901234567890123456789
  0  ................................................################
  1  ................................................################
  2  ................................................#..............#
  3  ................................................#..............#
  4  ................................................#..............#
  5  ................AA..............................#..............#
  6  ......f.........AA..............................#..............#
  7  p...............AA..............................#..............#
  8  ================AA==========....................D..............#
  9  ....>>>>>>>>>...AA..............................D..............#
 10  ....>>>>>>>>>...AA..................E...P.......D..........B...#
 11  ....>>>>>>>>>...AA..........####################################
 12  ....>>>>>>>>>...................################################
 13  ....>>>>>>>>>...................################################
 14  ====......======................################################
 15  ................................################################
 16  ................................################################
 17  ........h.......................################################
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
 28  ################################################################
 29  ################################################################
 30  ################################################################
 31  ################################################################
 32  ################################################################
 33  ################################################################
 34  ################################################################
 35  ################################################################
 36  ################################################################
 37  ################################################################
 38  ################################################################
 39  ################################################################
 40  ################################################################
 41  ################################################################
```

## Terrain rectangles

Global tile rectangles `[col, row, w, h, char]`, applied in order over a solid 304×42 mass (cols 304–319 are filled solid and then `BOSS_ROOM` is copied at col 304, row 0). Markers are stamped next. Metadata cells (force zones, coil) are authored as `.`, and vent pads are `#`.

| # | Rect | Purpose |
| --- | --- | --- |
| 1 | [0,0,304,42,'#'] | Solid mass; every space below is carved out of it |
| 2 | [0,0,44,39,'.'] | Mooring Field sky and pier air (floor row 39) |
| 3 | [9,37,2,2,'='] | Cargo crate hop |
| 4 | [26,39,6,2,'.'] | Gust-lesson dip, 6 tiles wide, dry floor row 41 |
| 5 | [44,35,2,4,'.'] | Tower doorway (64 px tall) |
| 6 | [46,26,40,13,'.'] | Intake Hall (ceiling row 25, floor row 39) |
| 7 | [60,18,10,8,'.'] | Intake stack above the vent (ceiling row 17) |
| 8 | [54,32,32,7,'#'] | Upper deck (top y512), 112 px above the hall floor |
| 9 | [64,31,2,1,'#'] | Spring vent pad `intake-vent` (top y496) |
| 10 | [67,26,3,1,'='] | Vent shelf (top y416), plain-bounce lesson |
| 11 | [60,23,2,1,'='] | Stack ledge (top y368), held-bounce lesson |
| 12 | [86,28,2,4,'.'] | East doorway to the gallery |
| 13 | [88,0,52,32,'.'] | Gallery sky (balcony slab row 32, one tile thick) |
| 14 | [88,33,52,6,'.'] | Lower terrace (catch floor row 39, ceiling = balcony slab) |
| 15 | [92,32,2,1,'.'] | Return-lift opening in the balcony |
| 16 | [100,32,7,1,'.'] | G1 tailwind gap (7 tiles) over the terrace |
| 17 | [118,32,4,1,'.'] | G2 headwind gap (4 tiles) over the terrace |
| 18 | [114,16,5,1,'='] | Fan roost (top y256), Spark revisit |
| 19 | [132,31,1,1,'#'] | Gallery turret perch |
| 20 | [140,28,2,4,'.'] | Core doorway |
| 21 | [142,22,22,10,'.'] | Core lower chamber (ceiling row 21, floor row 32) |
| 22 | [148,14,11,8,'.'] | Core neck (ceiling row 13) |
| 23 | [159,19,5,3,'.'] | Recess under the exit lip (blocks the east-wall ladder) |
| 24 | [159,14,17,4,'.'] | Exit corridor (floor row 18, ceiling row 13) |
| 25 | [148,25,6,1,'='] | Core girder L1 (top y400) |
| 26 | [152,24,2,1,'#'] | Spring vent pad `core-vent` (top y384) |
| 27 | [148,19,3,1,'='] | Core girder L2 (top y304) on the neck west wall |
| 28 | [176,0,112,18,'.'] | Docks and crown sky (dock floor row 18) |
| 29 | [182,18,7,1,'.'] | T1 trench (7 tiles) |
| 30 | [182,19,7,1,'^'] | T1 shredder grate |
| 31 | [194,18,2,18,'.'] | Mooring Well shaft (dry floor row 36) |
| 32 | [196,23,26,5,'.'] | Ballast tunnel (floor row 28, ceiling row 22) |
| 33 | [203,28,3,2,'.'] | Tunnel dip 1 (dry, floor row 30) |
| 34 | [210,28,3,2,'.'] | Tunnel dip 2 (dry, floor row 30) |
| 35 | [199,17,1,1,'#'] | Dock turret perch |
| 36 | [201,18,12,1,'.'] | T2 deck trench (12 tiles) |
| 37 | [201,19,12,1,'^'] | T2 shredder grate |
| 38 | [217,18,4,1,'.'] | T3 headwind trench (4 tiles) |
| 39 | [217,19,4,1,'^'] | T3 shredder grate |
| 40 | [231,8,5,1,'='] | Kite island (top y128), heart |
| 41 | [252,17,2,1,'#'] | Spring vent pad `crown-vent` (top y272) |
| 42 | [254,14,6,1,'='] | Crown girder G1 (top y224) |
| 43 | [266,14,6,1,'='] | Crown girder G2 (top y224) |
| 44 | [248,8,24,1,'='] | Crown top, west span (top y128); west end is the kite lip |
| 45 | [274,8,10,1,'='] | Crown top, east span (top y128) |
| 46 | [288,0,16,11,'.'] | Approach sky |
| 47 | [284,11,20,1,'#'] | Approach floor (top y176); cols 284-287 are a lip over the recess |

Interior back walls (painted like `paintFoundryBackWall`): Intake Hall and stack, the doorways, the gallery terrace (as the underside of the balcony), Turbine Core (chamber, neck, recess, corridor), the Mooring Well shaft below row 20 and the ballast tunnel. Everything else shows the `wind` sky.

## Markers and permanents

| Col, row | Marker | Note |
| --- | --- | --- |
| 2,38 | `@` | Start |
| 14,38 | `w` | Pier Walker |
| 28,40 | `p` | In the lesson dip (outside the gust rect) |
| 37,38 | `h` | Pier Hopper |
| 49,38 | `w` | Hall Walker; wanders into the updraft and is lifted (enemies ride wind) |
| 68,25 | `e` | Vent shelf (plain bounce) |
| 60,22 | `p` | Stack ledge (held bounce) |
| 72,31 | `w` | Deck Walker |
| 76,28 | `f` | Hall Drone |
| 89,31 | `C` | CP 1, gallery |
| 110,31 | `w` | Gallery Walker between G1 and G2 |
| 126,27 | `f` | Gallery Drone after G2 |
| 132,30 | `t` | Gallery Turret on its perch |
| 136,31 | `e` | Before the core door |
| 128,38 | `p` | Terrace consolation |
| 115,15 | `P` | Fan roost |
| 117,15 | `L` | Fan roost Extra Life |
| 143,31 | `C` | CP 2, core floor |
| 160,27 | `f` | Core Drone |
| 166,17 | `e` | Exit corridor |
| 178,17 | `C` | CP 3, docks |
| 191,13 | `f` | Drone after T1 |
| 194,35 | `p` | Mooring Well floor (missed alcove) |
| 199,16 | `t` | Dock Turret on its perch |
| 207,13 | `f` | Drone over the deck trench |
| 214,17 | `e` | Between T2 and T3 |
| 232,17 | `r` | Rest-area Roller |
| 244,17 | `C` | CP 4, crown deck |
| 256,7 | `p` | Crown top west span (breadcrumb toward the lip) |
| 262,6 | `f` | Crown Drone over the gust gap |
| 264,17 | `h` | Crown deck Hopper |
| 292,10 | `E` | Approach |
| 296,10 | `P` | Approach |

Permanents (records, not map markers; `UPGRADE_DATA` in `src/inventory.ts` must be updated to match):

- `{ id: 'heart-wind', kind: 'heart', col: 233, floorRow: 8 }`, bottom anchor x3736, y128, on the kite island.
- `{ id: 'armor-boots', kind: 'boots', col: 219, floorRow: 28 }`, bottom anchor x3512, y448, at the east end of the ballast tunnel.

Fifteen enemies: four Walkers, six Drones, two Turrets, two Hoppers and one Roller. None are in the Mooring Well, the tunnel, on the girders, on the kite island or on the approach.

## Force zone records

Timed zones use the runtime's fixed 180-tick cycle (warning 0–44, active 45–119, off 120–179) after the 60-tick grace plus `delay`. Skin `wind` for all.

| ID | Tile rect | World px [x,y,w,h] | Dir | Timing | Delay | Role |
| --- | --- | --- | --- | --- | --- | --- |
| `mooring-breeze` | [16,34,6,5] | [256,544,96,80] | [1,0] | always | 0 | Harmless tailwind on flat floor: feel the push |
| `mooring-gust` | [26,33,8,6] | [416,528,128,96] | [1,0] | timed | 0 | Lesson: jump with the gust over the dry dip |
| `intake-updraft` | [52,30,2,9] | [832,480,32,144] | [0,-1] | always | 0 | Lesson: updraft lifts Nova to the deck |
| `gallery-return` | [92,29,2,10] | [1472,464,32,160] | [0,-1] | always | 0 | Return lift from the terrace to the balcony |
| `gallery-gust` | [100,26,9,6] | [1600,416,144,96] | [1,0] | timed | 0 | G1: tailwind jump, fall costs progress |
| `gallery-fan` | [112,13,2,19] | [1792,208,32,304] | [0,-1] | unpowered | 0 | Dead fan; Spark coil powers it (always on after) |
| `gallery-headwind` | [115,26,8,6] | [1840,416,128,96] | [-1,0] | timed | 90 | G2: jump in the lull, fall costs progress |
| `core-lift-1` | [145,23,2,9] | [2320,368,32,144] | [0,-1] | timed | 0 | Timed lift to L1 (pinned under the shoulder) |
| `core-lift-2` | [155,14,2,5] | [2480,224,32,80] | [0,-1] | timed | 120 | Timed lift to the exit lip (pinned under the ceiling) |
| `dock-gust` | [182,12,9,6] | [2912,192,144,96] | [1,0] | timed | 0 | T1: first lethal tailwind jump |
| `ballast-headwind` | [198,23,20,5] | [3168,368,320,80] | [-1,0] | timed | 0 | Boots tunnel: walk and hop in the lulls |
| `dock-headwind` | [215,12,7,6] | [3440,192,112,96] | [-1,0] | timed | 90 | T3: lethal lull jump |
| `crown-gust` | [260,9,9,5] | [4160,144,144,80] | [1,0] | timed | 0 | Crown: tailwind jump G1 to G2 (fall costs progress) |
| `crown-lift` | [272,5,2,7] | [4352,80,32,112] | [0,-1] | timed | 135 | Crown: timed lift through the top gap |
| `kite-gust` | [236,2,14,6] | [3776,32,224,96] | [-1,0] | timed | 0 | Heart: westward gust over the kite gap |

Delay notes:
- `gallery-headwind` (90) is calm while the G1 gust blows, so a player arriving from G1 usually finds G2 calm. The two crossings are independent, though.
- `core-lift-2` (120) opens about as a punctual player lands on L2 after riding `core-lift-1` (0) and the vent. Otherwise Nova waits on L2, which is safe.
- `dock-headwind` (90) is calm about when a player who crossed T1 on its gust and rode the deck reaches T3. This is not required.
- `crown-lift` (135) opens about as a player who crossed on the `crown-gust` (0) reaches G2's east end. Otherwise she waits on G2.

## Spring vent records

| ID | Rect (world px) | Launch plain / held | Role |
| --- | --- | --- | --- |
| `intake-vent` | [1024,496,32,16] | −7.5 / −9.0 | Lesson: plain to the shelf (top y416, 29 px margin), held to the stack ledge (top y368, 29 px margin; a plain bounce peaks 19 px short) |
| `core-vent` | [2432,384,32,16] | −7.5 / −9.0 | Forced: plain peaks at feet y275 under the neck; drift 1 tile west onto L2 (top y304) or east into `core-lift-2`. A held bounce is capped by the neck ceiling |
| `crown-vent` | [4032,272,32,16] | −7.5 / −9.0 | Combined: either launch is capped by the crown top's underside (y144) at feet y170; drift east onto G1 (top y224) |

## Platform records

| ID | Mode | Path (center x / top y, px) | Timing | Notes |
| --- | --- | --- | --- | --- |
| `dock-deck` | shuttle, skin `airship` | 3232/288 → 3392/288 (160 px east) | Dwell 45, travel 100, dwell 45, travel 100 (cycle 290); delay 0 | Rests flush with the dock floor in trench T2's top row; board at cols 201–202, step off at col 213. No wind covers it |

## Checkpoints, door and arena

| Item | Position |
| --- | --- |
| Start | col 2, row 38 (x40, y624) |
| CP 1 | col 89, row 31: gallery balcony, after the intake lessons, before G1 |
| CP 2 | col 143, row 31: core floor, after the gallery, before the lifts |
| CP 3 | col 178, row 17: docks start, after the core climb, before T1 |
| CP 4 | col 244, row 17: crown deck, after T3 and the rest deck, before the crown climb (also where a fall from the kite gap lands) |
| Door | col 304, rows 8–10; pre-door retry point x`304*16-40`, y176 |
| Arena | `BOSS_ROOM` at rows 0–13; floor row 11; `bossRoomY` 0 (the same view as the original 14-row stages) |

Retry keeps collected supplies and the powered fan, following the existing map-state retry contract. Force clocks restart with the world clock and the 60-tick grace, and the airship deck restarts at its west stop.

## Secrets (implementer notes; the user wants to discover these in play)

Do not describe these placements to the user in chat. The three use different patterns: a pit wall plus a headwind tunnel (Boots), a hazard route needing a dash jump timed with a gust (Heart), and a hidden material interaction (Extra Life).

### Mooring Well: `armor-boots` (pit-wall secret, base kit)

- **Clue.** On the docks, between T1's landing and the turret pier, a 2-tile shaft (cols 194–195) opens in the deck. Unlike every lethal trench on the docks it shows no shredder grate. Maintenance rungs run down its east wall, an amber cargo lamp hangs at row 19–20 inside the 48 px the camera shows below Nova's feet, and loose mooring cables flap in a draught that blows *out of the wall* below. The main route hops it with an ordinary jump.
- **Way in.** Drop in and hold right. Nova slides down the east wall (col 196, face rows 18–22) and, where the face gives way, drifts into the tunnel mouth (rows 23–27, floor row 28). From the dock floor (feet y288, camera rows 7–20) the mouth and the tunnel are out of view.
- **Earning it (headwind tunnel).** The ballast tunnel runs 23 tiles east to the capsule. A timed headwind (`ballast-headwind`, cols 198–217) blows toward the shaft. On the ground Nova still makes headway (net 0.5 px/tick against an active gust), but two 3-tile dry dips (cols 203–205 and 210–212, 32 px deep) can be jumped only in the lull (a walking jump in the gust travels 4 px), or by a dash jump through the gust (86 px). A miss drops her into the dip; she climbs out once the gust drops (32 px step). The capsule (col 219) is 368 px from the mouth, out of view until she is past the second dip.
- **Exit.** Back west with the wind behind her, out of the mouth and across the 2-tile shaft. Both shaft walls run unbroken to the deck (west wall col 193, rows 18–35; east wall col 196, rows 18–22 above the mouth and rows 28–35 below it), so she kick-climbs out. A player who misses the mouth lands on the dry shaft floor (row 36, small energy) and climbs out or kicks into the mouth.
- **Rules check.** The bottom is dry and visible as not-a-grate. Nothing is above an unseen death. The opening is on the wall she slides on. Getting Boots does not require Boots. Fixture needed: slide in, both dips in the lull, collect, return, climb out; plus a missed-mouth recovery.

### Kite island: `heart-wind` (hazard as route: dash jump with the gust)

- **Tease.** On the long rest deck after T3 (cols 221–243), the kite island floats 160 px overhead (cols 231–235, row 8), with the heart on it, inside the camera's top rows. Nothing nearby can be climbed to it.
- **Clue at the take-off.** On the crown top, the west span leads away from the route to a lip at col 248, where a wind sock streams west. During the gust, `kite-gust` blows streaks west into the empty sky. From the lip (feet y128, camera rows 0–13, ±128 px) the island, 192 px away, is out of view.
- **Earning it.** The gap is 12 tiles (192 px). A walking jump into the gust carries 131 px and falls short. A dash jump without the gust carries 155 px and falls short. Only a **dash jump launched into the active gust** (213 px) reaches the island. The main route taught "jump with the gust" (G1, T1, crown gust) and the dash jump is base kit, so the skill is combining them. Standing on the lip during the gust slides Nova off, so the natural take-off is a dash from the span into the zone with a jump at the edge.
- **Risk.** A miss falls 160 px onto the dry rest deck beside CP 4, so Nova has to climb the crown again. No death.
- **Exit.** Drop off the island onto the rest deck (dry).
- **Boots.** A dash jump plus an air dash without the gust also reaches it (about 211 px). That is accepted as a revisit perk of the movement armor and is not a requirement.
- Fixture needed: dash-jump crossing in the gust; negatives for a walking jump in the gust and a dash jump without it; a missed jump lands on the dry deck.

### Fan roost: Extra Life and large energy (Spark material, revisit)

- **Clue.** In the gallery between G1 and G2, a fan grille sits in the balcony floor (cols 112–113) with dark lamps and still blades. A cable runs from it into the slab. Under the slab, a wall coil (col 113, row 33) spits sparks; it is visible from the terrace and from the balcony's camera view of row 33.
- **Way in.** Fire Spark Seeker on the balcony near the grille. It homes on the coil and passes through the slab. The fan starts (`gallery-fan`, always on for the loaded map). Walking over the grille then lifts Nova to hover just above a roost 256 px up (cols 114–118, row 16) hidden above the camera's view (the balcony shows rows 21–34). Players who first see the coil from the terrace can also shoot it from there.
- **Exit.** Drop back to the balcony (or into G1/G2 and the terrace, which is safe).
- **Bypass check.** The roost is 256 px above the balcony, and the nearest climbable faces (tower col 87, core col 140) are more than 26 tiles away. The gust zones push only horizontally.

### Small supplies

- Intake shelf (small health): plain bounce. The stack ledge (small energy) needs a held bounce, or a dash jump from the shelf plus a kick off the stack wall (expert, accepted).
- Lesson dip (small energy), terrace (small energy) and shaft floor (small energy) console a fall.

## Reachability audit

Every ledge, girder, floating block and wall face, assuming run, jump, dash jump and wall kicks (and Boots where stated). Faces of 32 px or more come from the generator's face list. All girders, shelves, the island, the roost and both crown spans are one tile thick, so they have no kickable face.

| Place | Reachable how | Result |
| --- | --- | --- |
| Crate (cols 9–10), 32 px faces | Jump or kick | Nothing above; open sky |
| Dip walls (cols 25/32, rows 39–40) | Inside the dip | Climb-out steps |
| Tower west face (col 44, rows 0–34) | Kick climb from the apron | Gives and crosses nothing; the tower is solid to the map top |
| Hall west wall above the doorway (col 45, rows 26–34) | Kick climb | Hall ceiling; a dash kick lands back in the hall or in the updraft |
| Deck west face (col 54, rows 32–38) | Kick climb from the hall floor | Bypasses the updraft *lesson* (not a challenge); accepted |
| Intake shelf (top y416) | Plain or held bounce | Small health |
| Stack ledge (top y368) | Held bounce, or a dash jump from the shelf plus one kick off col 59 | Small energy |
| Stack walls (col 59 east face, col 70 west face, rows 18–25) | From the shelf or a held bounce | Stack ceiling (row 17); empty, sealed |
| Hall east wall above the doorway (col 86, rows 26–27) | Jump-grab from the deck (feet y460 vs y468 needed) | Hall ceiling only; nothing |
| Tower east face over the gallery (col 87, rows 0–27) | Kick climb from the balcony | Map top; the roost is 26+ tiles away |
| Terrace walls (col 87 rows 33–38, col 140 rows 33–38) | From the terrace | Bonk the balcony slab; no gain |
| Balcony gap edges | One tile thick (16 px) | Not kickable, so a short jump cannot be saved with a kick |
| Fan roost (row 16) | Powered fan only | Extra Life, large energy |
| Core west face over the gallery (col 140, rows 0–27) | Kick climb | Map top; nothing |
| Core chamber west wall (col 141, rows 22–27) | Kick climb | Bonks the 6-tile west shoulder |
| Neck west wall (col 147, rows 14–18 above L2) | From L2 | Neck ceiling; a dash kick under the ceiling travels at most 134 px and the lip needs 163 px. Sealed. With Boots (kick plus air dash, 190 px) it skips `core-lift-2`; accepted revisit perk |
| Neck west wall under L2 (col 147, rows 20–21) | From L1 | A kick lands under L2's 3-tile underside; no gain |
| L1 + vent east end (col 153, rows 24–25) | Needs feet ≤ y436 beside it; the floor jump reaches y460 | Out of reach |
| Chamber east wall and recess (col 164, rows 19–31) | Kick climb from the floor | Pins under the 5-tile exit lip at feet y330. A dash kick west falls out from under the lip but never rises above y329, so it cannot enter `core-lift-2` (bottom y304). Sealed |
| Exit lip west face (col 159, row 18) | 16 px | Not kickable |
| Core east face over the docks (col 175, rows 0–13) | Jump-grab from the dock floor (feet y236 vs y243 needed), then climb | Map top; the kite island is 55 tiles away |
| Mooring Well walls (cols 193/196) | Intended | Boots route and exit |
| Tunnel dip walls, tunnel east wall (col 222) | Inside the tunnel | Steps; ceiling |
| T1 / T2 / T3 trench edges | One tile over a grate | Not kickable |
| Kite island | Dash jump in the gust from the crown lip; Boots | Heart |
| Crown girders G1/G2 (top y224) | Vent only (64 px above the deck); G2 by a gust jump, or a dash jump from G1 (expert) | Route |
| Crown top spans (top y128) | Only through `crown-lift` (its bottom is y192, beyond a deck jump's box top of y210) | Route; the west span leads to the kite lip (small energy on the way) |
| Approach mass face (col 288, rows 12–17) | Kick climb from the crown deck | Pins under the 4-tile approach lip at feet y218; a dash kick west out from under it reaches nothing (`crown-lift` starts at y192) |
| Arena west wall above the door (col 304, rows 0–7) | Kick climb from the approach | Map top; nothing |

## Skip analysis and planned negative checks

| Challenge | Bypass attempted | Result |
| --- | --- | --- |
| G1 tailwind gap (112 px) | Walking jump without the gust (73.5 px of reach) | Falls to the terrace (negative check) |
| | Short jump plus a kick off the far edge | The edge is 16 px; no kick |
| | Dash jump (155 px) | Crosses. Accepted expert alternative to waiting |
| G2 headwind gap (64 px) | Walking jump in the gust | Falls (4 px of travel) |
| | Dash jump in the gust (98 px) | Crosses. Accepted expert alternative |
| Core lift 1 + vent | Floor to L1 (112 px) or the shoulders by kicks | Fails; the walls bonk the shoulders |
| Core vent + L2 | Walking jump from L1 into `core-lift-2` | Fails: the lift starts at y304 and her box top only reaches y322 (negative check) |
| Core lift 2 | Kicks up the neck west wall, then a dash kick to the lip | Fails (134 px of 163). Boots succeed; accepted |
| | Kicks up the east wall into the recess | Pins under the lip; fails (negative check) |
| T1 tailwind trench | Walking jump without the gust | Dies on the grate (negative check) |
| | Dash jump | Crosses (155 px of 112); accepted expert |
| T2 deck trench (192 px) | Dash jump | Dies (155 px) (negative check) |
| | Boots dash jump plus air dash | Crosses (about 211 px). Accepted revisit perk, as on Storm Reactor; widen to 14 tiles if the user objects |
| T3 headwind trench | Walking jump in the gust | Dies (negative check) |
| | Dash jump in the gust | Crosses (98 px of 64); accepted expert |
| Crown climb | Deck to G1 without the vent | Fails (64 px) |
| | G1 to G2 walking jump without the gust (96 px gap) | Falls to the deck (negative check) |
| | Deck to `crown-lift` | Fails: the zone starts at y192 and a deck jump's box top reaches y210 (negative check) |
| | Deck to the approach by the col 288 face | Pins under the lip (negative check) |
| Kite island | Walking jump in the gust; dash jump without it | Both fall to the deck (negative checks) |
| Fan roost | Without power | Unreachable (negative check) |

Route checks to write: the whole route without enemies and without damage, with walking jumps only (no dash) and Buster only, through the door and the Raptor; a seeded run with enemies; each gust crossing at the earliest and latest valid timing; standing on T1/T3 grates kills; every checkpoint retry; GameOver/Continue; both secrets in and out with save and reload; the coil revisit with power surviving retry and resetting on a fresh load.

## Camera audit plan

Camera rule: `camy = clamp(feetY - 176, 0, 448)`; Nova sees 176 px above her feet, 48 px below and 128 px to each side.

| Nova stands at | Must see | Must not see |
| --- | --- | --- |
| Apron before the dip (col 24, feet y624, camera rows 28–41) | Whole dip, gust streaks, energy in the dip | — |
| Balcony on the fan grille (col 112, feet y512, rows 21–34) | Grille, cable seam, the coil under the slab (row 33) | The roost (row 16) |
| Core floor at lift 1 (col 145, feet y512, rows 21–34) | Lift streaks, L1, the vent | — |
| L2 (col 149, feet y304, rows 8–21) | Lift 2 and the exit lip | — |
| Docks beside the Mooring Well (col 193, feet y288, rows 7–20) | Shaft, rungs, amber lamp; T1/T2 grates | The tunnel mouth (rows 23–27) |
| Tunnel mouth (col 197, feet y448, rows 17–30) | First dip, headwind streaks | The Boots capsule (368 px east) |
| Rest deck under the island (col 233, feet y288, rows 7–20) | The island and the heart (the tease) | — |
| Kite lip (col 248, feet y128, rows 0–13) | Wind sock, westward streaks, open sky | The island (192 px west) |
| Crown deck at CP 4 (col 244) | Vent, G1, crown top | — |

Also check that every interior has a painted back wall, that the shaft and tunnel do not show the sky, that the coil reads as a deliberate clue, and that the `wind` sky reads as high altitude with clouds below on the apron.

## Gale Raptor

Kept from the [previous page's encounter](05-sky-turbine.md#gale-raptor-encounter): 28 HP, contact 4, projectiles 3. Attacks come from a shuffled three-entry bag: feather fan, low swoop and gust blade. Recovery is 36 ticks (24 below 14 HP). Weaknesses are Spark Seeker and Gravity Anchor (4 damage, 30-tick stun). The reward is Gale Cutter (2 energy per cast, 2 active). The arena sits at rows 0–13, so `ROOM()` gives the same bounds as the old flat arena (left 4880, right 5104, floor 176, top 32) and no position needs translating. Recheck against the decided Body armor (halved damage) and the Arms breaker (4 to bosses, unchanged). The gust-blade attack should reuse the force-zone push numbers (1.0 grounded, 1.4 airborne) so that the stage teaches the fight's wind. **Not implemented:** `raptor` is registered in `src/boss-registry.ts` without a boss class.

## Art and audio

- `wind` terrain theme in `levels.ts` (the select-screen palette in `src/themes.ts` exists; the stage tileset does not): pale-cyan turbine housing with brass trim for tower mass, riveted girders and gantries for `=` cells, a shredder-grate skin for spikes (spinning blade slots), and cloud-sea parallax below the apron. Follow the [art direction](../../../architecture/art-direction.md) and the `stage-art` skill, using the Foundry as the quality reference.
- Details: wind socks at gust edges, maintenance rungs and an amber lamp in the Mooring Well, cargo cables, a fan grille with lamps and a cable, the coil, the vent louvers, an airship gondola, a turbine hub and blades as backdrop on the crown, and a wind sock at the kite lip.
- Audio: gust warning (rising hiss), gust active (whoosh), updraft hum, vent `bounce`, fan spin-up on power. Music stays `wind` (already in `src/music.ts`).

## Engine work needed

Already in the runtime: 42-row maps (chunk height and the generic camera clamp), force zones with eight directions, enemy/item push and air-dash immunity, timed and always zones, two-point shuttles, Spark coil homing through terrain, spikes, `wind` music.

To implement:
1. `kind: 'bounce'` spring vent (launch on standing contact, −7.5 or −9.0 with jump held, release-cut suppressed, enemies launched) in `src/world.ts`, `src/player.ts` and types.
2. Force skin `wind` (`WORLD_SKINS.force` only has `fire: 'steam'`) with streak and warning art and a `gust` sound in place of `steam`.
3. `unpowered` force zones, and coil records that name their target (`powers`) instead of the hard-coded `reactor-battery-lift`.
4. A `wind` theme entry in `levels.ts` THEMES (terrain, backdrop, interior back wall), the `airship` platform skin and the `vent` bounce skin.
5. `LEVEL_DATA.wind` chunks from `windRects`/`windMarkers`, `bossRoomY: 0`, gimmicks, materials and permanents; update `heart-wind` and `armor-boots` in `src/inventory.ts` and the placement registry in the [campaign plan](../README.md).
6. Gale Raptor boss class.
7. Tools: a `tools/check-wind.cjs` and route driver; check whether `tools/check-vertical.cjs` and the shared route driver assume 28 rows.
