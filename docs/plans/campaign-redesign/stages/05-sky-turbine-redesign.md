# Sky Turbine: redesign layout

Status: **design only, not implemented (2026-10-06).** This replaces the twenty-screen 14-row manifest in the [previous Sky Turbine page](05-sky-turbine.md), whose routes, gated chambers and fan timings are superseded. The stage keeps its identity, Gale Raptor, the Gale Cutter reward, the `wind` music and the permanent IDs `heart-wind` and `armor-boots`. The map is authored as rectangles and markers in a generator script, and the grid below comes from that script. The script checked row widths, marker support and clearance, items and checkpoints outside force zones, and trench widths, and it listed every wall face. A second scratch script searched Nova's real per-tick movement, including kicks off one-tile edges, to prove the skip and sealing claims (see the [reachability audit](#reachability-audit)). Nothing here has been run in the game. Return to the [campaign plan](../README.md).

## Identity

| Field | Value |
| --- | --- |
| Stage ID / name | `wind` / SKY TURBINE |
| Theme / music / boss | `wind` / `wind` / `raptor` (GALE RAPTOR) |
| Clear | Sets the `raptor` master flag; reward Gale Cutter (weapon 4) |
| Size | **320×42 tiles** (three screen heights), carved from a solid mass by `windRects` / `windMarkers`; `BOSS_ROOM` copied at rows 0–13, `bossRoomY` 0 |
| Floors | Mooring Field and Intake Hall: row 39 (y624). Intake deck and Gust Gallery: row 32 (y512). Core girder L1: row 25 (y400). Core exit corridor: row 11 (y176). Docks and crown deck: row 18 (y288). Crown girders: row 11 (y176). Crown top: row 5 (y80). Approach and arena: row 11 (y176) |
| Signature hazard | Force zone, `wind` skin: steady wind, timed gusts and updrafts |
| Also featured | Spring vents (bounce pad, `vent` skin); one airship deck (shuttle platform, `airship` skin). Shredder grates (spike tiles) are the only lethal floor |
| Materials | Unpowered machine with a coil (Spark, from Storm Reactor): a dead fan. No other material |
| Permanents | `heart-wind` (col 230, floor row 6), `armor-boots` (col 219, floor row 28) |
| Other rewards | One Extra Life (Spark revisit roost) and supplies |

## Design rules for this stage

- Main route: run, jump and the Nova Buster. No dash, wall kick, special weapon or armor is ever required.
- No weapon-keyed doors or controls. The only weapon interaction is the Spark coil, which starts a dead fan for an Extra Life. Spark fired near the fan curves down **through the floor** into a coil under the balcony. That is a non-obvious use of Spark's homing and its lack of a terrain test, and the reward stays hidden until the fan carries Nova up.
- The stage's verb is **reading the wind**. Every zone shows its direction with streaks. Tailwinds carry a jump almost twice as far, headwinds stop it dead, and updrafts lift. Before each jump the player has to check which way the wind blows and whether it is on.
- Shape: **ascending.** The run starts at the foot of the turbine tower (row 39, near the map bottom), climbs through the intake, the gallery and the core, crosses the airship docks on the tower shoulder and finishes on the crown, the stage's highest floor (row 5), before dropping 96 px to the arena floor at row 11. The other stages run high → low → high (Foundry), deck → street → deck (Highway), descending (Glacier) and low → high → low (Storm Reactor).
- The map is 42 rows tall. `loadLevel` takes its height from the tallest chunk and `camMaxY()` is `level.h*16 - 224`, so the engine supports it. Tools that assume 28 rows need checking (see [engine work needed](#engine-work-needed)).
- Lethal falls only into visible shredder grates, 16 px under a trench (dock trenches T1, T2 and T3). There is no bottomless pit. Every other drop, including every blind one, lands on dry floor that leads back, and on this stage those falls usually **cost progress**: you land on the tier below and climb again.
- Turrets stand on a one-tile perch.
- **Every solid edge is kickable**, including one-tile girder ends, lips, islands and trench edges (see the [reachability audit](#reachability-audit)). No main-route challenge can be skipped with kicks off such edges. Optional challenges (the Boots tunnel, supply ledges) may use them.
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
| Wall kick | about 47 px | 1.8 px/tick away from the wall for 7 ticks (4.2 with dash) | any solid edge: feet within [top+6, bottom+20) |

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
| 4 Turbine Core | 140–175 | 32 → 25 → 11 | CP 2 at col 143. A tall core: a chamber whose low west bay caps the west wall, under a 20-wide neck. **Timed lift 1** (cols 153–154) lifts Nova onto girder L1 (row 25). The **core vent** on L1's east end launches her straight up into **timed lift 2** (cols 159–160). If the lift is off she falls back onto the vent and bounces again until it catches her; a drift off the vent drops her to the floor, which costs progress. The lift pins her under the neck ceiling and she drifts onto the exit lip (row 11), a shelf that protrudes 8 tiles from the east wall, then into the exit corridor. Drone. The corridor (small health) opens over the docks, a 112 px drop. |
| 5 Airship Docks | 176–247 | 18 | Outdoor, on the tower's shoulder. CP 3 at col 178. **T1 (first lethal gust):** a timed tailwind over a 7-tile trench with shredder grates. Drone. The Mooring Well, a 2-tile dry shaft (cols 194–195, secret). Turret on a perch. **T2 (airship deck):** a shuttle across a 12-tile shredder trench with a Drone overhead. Small health. **T3 (lethal headwind):** a 4-tile shredder trench; jump in the lull. Then a long rest deck with a Roller, and 192 px above it the kite island (a tease: its underside shows at the top edge, and a jump brings the heart into view). CP 4 at col 244. |
| 6 Crown | 245–287 | 18 → 11 → 5 | Outdoor finale above dry deck, so a miss costs progress. **Crown vent** (cols 249–250) to girder G1 (row 11, cols 252–257). **Crown gust:** a timed tailwind jump over a 7-tile gap to G2 (cols 265–270). **Crown lift:** a timed updraft (cols 271–272) through a 2-tile gap in the crown top (row 5). Drone over the gap, Hopper on the deck. On top: the west span leads to the kite lip at col 245 (heart, secret); the east span ends over the approach lip. |
| 7 Approach | 288–303 | 11 | Enemy-free. Large health and large energy, then the `BOSS_ROOM` shutter at col 304 (rows 8–10). The approach floor overhangs a 5-tile recess (cols 283–287) so the crown deck cannot climb straight to it. |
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
| `H` | `heart-wind` (permanent record, supported by row 6) |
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
  7  ............#########..........AA...............................
  8  ............#########..........AA...............................
  9  ............#########..........AA...............................
 10  ............#########..........AA...........e...................
 11  ............#########..........AA###############................
 12  ............#########..........AA........#######......>>>>>>>>>.
 13  ............#########..........AA........#######......>>>>>>>>>f
 14  ............#########..........AA........#######......>>>>>>>>>.
 15  ............#########..........AA........#######......>>>>>>>>>.
 16  ............#########..........AA........#######......>>>>>>>>>.
 17  ............#########..........AA........#######..C...>>>>>>>>>.
 18  ............#########..........AA........#############.......###
 19  ............#########....................#############^^^^^^^###
 20  ............#########.........................##################
 21  ............#########.........................##################
 22  ............#########.........................##################
 23  ............##................................##################
 24  ............##...........AA....VV.............##################
 25  ............##...........AA======.............##################
 26  ............##...........AA...........f.......##################
 27  ............##...........AA...................##################
 28  .........................AA...................##################
 29  .........................AA...................##################
 30  ....t....................AA...................##################
 31  ....#...e......C.........AA...................##################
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
  0  .........................................<<<<<<<<<<<<<<.........
  1  .........................................<<<<<<<<<<<<<<.........
  2  .........................................<<<<<<<<<<<<<<.........
  3  .........................................<<<<<<<<<<<<<<.........
  4  .........................................<<<<<<<<<<<<<<......p..
  5  ......................................H..<<<<<<<<<<<<===========
  6  ....................................=====.......................
  7  ................................................................
  8  ................................................................
  9  ................................................................
 10  ................................................................
 11  ............................................................====
 12  .......................<<<<<<<..................................
 13  ...............f.......<<<<<<<..................................
 14  .......................<<<<<<<..................................
 15  .......................<<<<<<<..................................
 16  .......t...............<<<<<<<..................................
 17  .......#..............e<<<<<<<..........r...........C....VV.....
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
  3  ...............AA...............................#..............#
  4  ...............AA...............................#..............#
  5  ===============AA==========.....................#..............#
  6  ..>>>>>>>>>....AA...............................#..............#
  7  ..>>>>>>>>>....AA...............................#..............#
  8  ..>>>f>>>>>....AA...............................D..............#
  9  ..>>>>>>>>>....AA...............................D..............#
 10  ..>>>>>>>>>.........................E...P.......D..........B...#
 11  ==.......======............#####################################
 12  ................................################################
 13  ................................################################
 14  ................................################################
 15  ................................################################
 16  ................................################################
 17  .....h..........................################################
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
| 21 | [142,23,7,9,'.'] | Core chamber, low west bay (ceiling row 22): caps the west-wall ladder low |
| 22 | [149,20,25,12,'.'] | Core chamber (ceiling row 19, floor row 32) |
| 23 | [149,7,20,13,'.'] | Core neck, 20 wide (ceiling row 6); its walls are out of reach from L1 and the vent |
| 24 | [169,7,7,4,'.'] | Exit corridor (floor row 11, ceiling row 6), opens over the docks |
| 25 | [161,11,8,1,'#'] | Exit lip (top y176), a shelf protruding 8 tiles from the neck east wall |
| 26 | [155,25,6,1,'='] | Core girder L1 (top y400) |
| 27 | [159,24,2,1,'#'] | Spring vent pad `core-vent` (top y384) |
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
| 40 | [228,6,5,1,'='] | Kite island (top y96), heart |
| 41 | [249,17,2,1,'#'] | Spring vent pad `crown-vent` (top y272) |
| 42 | [252,11,6,1,'='] | Crown girder G1 (top y176) |
| 43 | [265,11,6,1,'='] | Crown girder G2 (top y176) |
| 44 | [245,5,26,1,'='] | Crown top, west span (top y80); west end is the kite lip |
| 45 | [273,5,10,1,'='] | Crown top, east span (top y80) |
| 46 | [288,0,16,11,'.'] | Approach sky |
| 47 | [283,11,21,1,'#'] | Approach floor (top y176); cols 283-287 are a lip over the recess |

Interior back walls (painted like `paintFoundryBackWall`): Intake Hall and stack, the doorways, the gallery terrace (as the underside of the balcony), Turbine Core (chamber, low west bay, neck, exit corridor), the Mooring Well shaft below row 20 and the ballast tunnel. Everything else shows the `wind` sky.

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
| 166,26 | `f` | Core Drone |
| 172,10 | `e` | Exit corridor |
| 178,17 | `C` | CP 3, docks |
| 191,13 | `f` | Drone after T1 |
| 194,35 | `p` | Mooring Well floor (missed alcove) |
| 199,16 | `t` | Dock Turret on its perch |
| 207,13 | `f` | Drone over the deck trench |
| 214,17 | `e` | Between T2 and T3 |
| 232,17 | `r` | Rest-area Roller |
| 244,17 | `C` | CP 4, crown deck |
| 253,4 | `p` | Crown top west span (breadcrumb toward the lip) |
| 261,8 | `f` | Crown Drone over the gust gap |
| 261,17 | `h` | Crown deck Hopper |
| 292,10 | `E` | Approach |
| 296,10 | `P` | Approach |

Permanents (records, not map markers; `UPGRADE_DATA` in `src/inventory.ts` must be updated to match):

- `{ id: 'heart-wind', kind: 'heart', col: 230, floorRow: 6 }`, bottom anchor x3688, y96, on the kite island.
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
| `core-lift-1` | [153,24,2,8] | [2448,384,32,128] | [0,-1] | timed | 0 | Timed lift to L1 |
| `core-lift-2` | [159,7,2,12] | [2544,112,32,192] | [0,-1] | timed | 0 | Timed lift over the vent; pins Nova under the neck ceiling beside the exit lip |
| `dock-gust` | [182,12,9,6] | [2912,192,144,96] | [1,0] | timed | 0 | T1: first lethal tailwind jump |
| `ballast-headwind` | [198,23,20,5] | [3168,368,320,80] | [-1,0] | timed | 0 | Boots tunnel: walk and hop in the lulls |
| `dock-headwind` | [215,12,7,6] | [3440,192,112,96] | [-1,0] | timed | 90 | T3: lethal lull jump |
| `crown-gust` | [258,6,9,5] | [4128,96,144,80] | [1,0] | timed | 0 | Crown: tailwind jump G1 to G2 (fall costs progress) |
| `crown-lift` | [271,3,2,7] | [4336,48,32,112] | [0,-1] | timed | 135 | Crown: timed lift through the top gap |
| `kite-gust` | [233,0,14,6] | [3728,0,224,96] | [-1,0] | timed | 0 | Heart: westward gust over the kite gap |

Delay notes:
- `gallery-headwind` (90) is calm while the G1 gust blows, so a player arriving from G1 usually finds G2 calm. The two crossings are independent, though.
- `core-lift-2` (0) needs no tuning: Nova keeps bouncing on the vent under it until its active window catches her.
- `dock-headwind` (90) is calm about when a player who crossed T1 on its gust and rode the deck reaches T3. This is not required.
- `crown-lift` (135) opens about as a player who crossed on the `crown-gust` (0) reaches G2's east end. Otherwise she waits on G2.

## Spring vent records

| ID | Rect (world px) | Launch plain / held | Role |
| --- | --- | --- | --- |
| `intake-vent` | [1024,496,32,16] | −7.5 / −9.0 | Lesson: plain to the shelf (top y416, 29 px margin), held to the stack ledge (top y368, 29 px margin; a plain bounce peaks 19 px short) |
| `core-vent` | [2544,384,32,16] | −7.5 / −9.0 | Forced: launches straight up into `core-lift-2` (the zone starts at y304; plain peak feet y275, held y227). With the lift off she lands back on the vent and bounces again. A held bounce stays 15 px below the exit lip's kick window, and the neck walls are 114 px or more away |
| `crown-vent` | [3984,272,32,16] | −7.5 / −9.0 | Combined: plain peak feet y163, held y122 (capped by the crown top's underside at y96); drift one tile east onto G1 (top y176) |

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

- **Tease.** On the long rest deck after T3 (cols 221–243), the kite island floats 192 px overhead (cols 228–232, row 6). Standing, Nova sees only its underside at the top edge of the screen; any jump lifts the camera enough to show the heart. Nothing nearby can be climbed to it (searched).
- **Clue at the take-off.** On the crown top, the west span leads away from the route to a lip at col 245, where a wind sock streams west. During the gust, `kite-gust` blows streaks west into the empty sky. From the lip (feet y80, camera rows 0–13, ±128 px) the island, 192 px away, is out of view.
- **Earning it.** The gap is 12 tiles (192 px, cols 233–244). A walking jump into the gust falls short, and so does a dash jump without the gust, even with a kick off the island's one-tile edge (searched). Only a **dash jump launched into the active gust** (213 px of reach, landing 16 px lower) reaches the island. The main route taught "jump with the gust" (G1, T1, crown gust) and the dash jump is base kit, so the skill is combining them. Standing on the lip during the gust slides Nova off, so the natural take-off is a dash from the span into the zone with a jump at the edge.
- **Risk.** A miss falls 208 px onto the dry rest deck beside CP 4, so Nova has to climb the crown again. No death.
- **Exit.** Drop off the island onto the rest deck (dry).
- **Boots.** A dash jump plus an air dash without the gust also reaches it (about 211 px). That is accepted as a revisit perk of the movement armor and is not a requirement.
- Fixture needed: dash-jump crossing in the gust; negatives for a walking jump in the gust and a dash jump without it; a missed jump lands on the dry deck.

### Fan roost: Extra Life and large energy (Spark material, revisit)

- **Clue.** In the gallery between G1 and G2, a fan grille sits in the balcony floor (cols 112–113) with dark lamps and still blades. A cable runs from it into the slab. Under the slab, a wall coil (col 113, row 33) spits sparks; it is visible from the terrace and from the balcony's camera view of row 33.
- **Way in.** Fire Spark Seeker on the balcony near the grille. It homes on the coil and passes through the slab. The fan starts (`gallery-fan`, always on for the loaded map). Walking over the grille then lifts Nova to hover just above a roost 256 px up (cols 114–118, row 16) hidden above the camera's view (the balcony shows rows 21–34). Players who first see the coil from the terrace can also shoot it from there.
- **Exit.** Drop back to the balcony (or into G1/G2 and the terrace, which is safe).
- **Bypass check.** The roost is 256 px above the balcony, and the nearest climbable faces (tower col 87, core col 140) are more than 26 tiles away. The search found no route to it from the balcony or the terrace with the fan off, kicks included.

### Small supplies

- Intake shelf (small health): plain bounce. The stack ledge (small energy) needs a held bounce, or a dash jump from the shelf plus a kick off the stack wall (expert, accepted).
- Lesson dip (small energy), terrace (small energy) and shaft floor (small energy) console a fall.

## Reachability audit

**Wall-contact rule used throughout.** `src/player.ts` tests wall contact with `solidAt` at y+6 and y+h−6 (h = 26). Any solid cell under either probe counts as a wall, including the end of a one-tile girder, lip, island or trench edge. A face whose cells span [top, bottom) can be kicked while Nova's feet are in [top+6, bottom+20); for a one-tile face that is [top+6, top+36). A kick works rising or falling, and it lifts about 47 px. The level design guide's "32 px face" threshold is therefore too generous. This page treats every exposed solid edge as kickable.

**Search.** The skip and sealing results below come from `reach.cjs`, a scratch breadth-first search over Nova's per-tick update. It uses the real constants, tile collision, the two wall probes, spike death and the force-zone and spring-vent rules above. Each tick it tries left, right or no input, with or without a jump press (one released tick, with its jump cut, is implied before each press), and with or without dash where dash matters. States are merged on 1 px position and 0.25 px/tick vertical speed. Mechanisms are either off or permanently on (on is the worst case for skips). The search does not model the moving deck, enemies, knockback or the Boots air dash. Route checks with real input must still confirm each result.

| Place | Reachable how | Result |
| --- | --- | --- |
| Map left edge and tower west face (col 44, rows 0–34) | Kick climb from the apron | Map top; open sky, nothing to reach |
| Crate (cols 9–10) and dip walls | Jump or kick | Nothing above; the dip walls are its exits |
| Hall west wall above the doorway (col 45, rows 26–34) | Kick climb | Hall ceiling; a dash kick lands back in the hall |
| Deck west face (col 54, rows 32–38) | Kick climb from the hall floor | Bypasses the updraft *lesson*; this is not a challenge, so it is accepted |
| Intake shelf (top y416), stack ledge (top y368) | Plain / held bounce; also kicks off the shelf ends and the stack walls (col 59, col 70) | Small health / small energy. Optional supplies, so kick routes are fine |
| Hall east wall above the doorway (col 86, rows 26–27) | Jump-grab from the deck | Hall ceiling only |
| Tower east face over the gallery (col 87, rows 0–27), core west face (col 140, rows 0–27) | Kick climb from the balcony | Map top; the fan roost is more than 26 tiles away |
| Balcony slab edges at G1, G2 and the return opening (one tile) | Kickable | Searched: G1 without the gust and G2 in the headwind cannot be crossed by a walking Nova even with kicks off these edges |
| Terrace walls (col 87 and col 140, rows 33–38) | From the terrace | Bonk the balcony slab |
| Fan roost (row 16) | Powered fan only | Searched sealed: no input from the balcony or the terrace reaches it with the fan off |
| Core low west bay (cols 142–148, ceiling row 22) | Kick climb of col 141 | Pins at feet y394. A dash kick east cannot reach L1's west end (208 px away) inside its kick window |
| Neck west wall (col 148, rows 7–22) | Only within 387 px feet of the face | Lift 1 hovers 64 px east of it at feet y370–384 and falls out of the window before reaching it. The vent launches 147 px or more from it. Not reachable |
| L1 ends (cols 155/160, one tile; the east end is 32 px with the pad) | Kick windows y406–436 / y390–436 | The floor jump reaches feet y460 only |
| Neck east wall under the lip (col 169, rows 12–19), chamber east wall (col 174, rows 20–31) | Kick climb of col 174 | Pins under the east shoulder at feet y346. The vent launches 114 px or more from col 169, so it cannot touch it |
| Exit lip west end (col 161, one tile, window y182–212) | Only from `core-lift-2` | A held vent bounce peaks at feet y227, 15 px too low |
| Core east face over the docks (col 175, rows 11–17 / 0–6) | Kick climb from the docks | Back into the exit corridor (backtracking) / map top |
| Mooring Well walls, tunnel dips, tunnel east wall | Intended | Boots route; optional, so kicks are allowed |
| T1 / T2 / T3 trench edges (one tile over a grate) | Kick window only above the grate (y294–304) | Searched: T1 without the gust (walking) and T2 without the deck (with dash) cannot be crossed, and T3 in the headwind cannot be crossed walking |
| Kite island (cols 228–232, top y96) | Dash jump in the gust from the crown lip; Boots | Heart. Searched: no route from the docks, the lip without the gust, or a walking jump in the gust |
| Crown vent pad (one tile above the deck) | Standing on it with the vent off | A jump from its top (feet y220) misses G1's kick window (y182–212) |
| Crown girders G1/G2 (top y176), crown top spans (top y80) | Vent, gust jump, timed lift | Searched: the deck cannot reach G1 without the vent, G1 cannot reach G2 walking without the gust, and the crown top and approach cannot be reached without the lift |
| Crown top west end (col 245) | Kick window y86–116 | The vent pad is 64 px inside the span's shadow, so a launch bonks the underside before Nova can drift out from under it |
| Approach lip (cols 283–287, one tile) and approach face (col 288, rows 12–17) | Kick climb of col 288 | Pins under the 5-tile lip. G2's east end is 192 px from the lip, beyond a dash jump plus kick |
| Arena west wall above the door (col 304, rows 0–7) | Kick climb from the approach | Map top; nothing |

## Skip analysis and planned negative checks

Searched results (pass = the outcome the design requires):

| Check | Mechanisms on | Moves | Required outcome | Searched |
| --- | --- | --- | --- | --- |
| G1 crossed without the gust | return lift | walk, jump, kicks | fails | fails |
| G1 crossed without the gust | return lift | with dash | accepted expert alternative | crosses |
| G2 crossed in the headwind | headwind always on | walk, jump, kicks | fails | fails |
| Core floor to L1 without lift 1 or the vent | none | with dash and kicks | fails | fails |
| Core: above L1 with lift 1 only | lift 1 | with dash and kicks | fails | fails |
| Core: exit lip without lift 2 | lift 1, vent | with dash and kicks | fails | fails |
| Core with everything | all | walk and jump only | succeeds | succeeds |
| T1 crossed without the gust | none | walk, jump, kicks | fails | fails |
| T2 crossed without the deck | none | with dash and kicks | fails | fails |
| T3 crossed in the headwind | headwind always on | walk, jump, kicks | fails | fails |
| T3 crossed in the headwind | headwind always on | with dash | accepted expert alternative | crosses |
| Crown deck to G1 or higher without the vent | none | with dash and kicks | fails | fails |
| Crown G1 to G2 without the gust | vent | walk, jump, kicks | fails | fails |
| Crown top or approach without the lift | vent, gust | with dash and kicks | fails | fails |
| Crown with everything | all | walk and jump only | succeeds | succeeds |
| Gallery and T1 with their gusts | gusts | walk and jump only | succeed | succeed |
| Fan roost with the fan off | return lift | with dash and kicks | fails | fails |
| Kite island without the gust, or walking with it, or from the docks | as stated | with dash and kicks | fails | fails |
| Kite island with the gust | kite gust | dash jump | succeeds | succeeds |

Not searched (from the jump table): a Boots dash jump plus air dash (about 211 px) crosses T2 and the kite gap, and is accepted as a revisit perk. Widen T2 to 14 tiles if the user objects. A dash jump without a gust crosses G1, T1 and the crown gust gap (7 tiles, 155 px of reach). This is accepted as the expert alternative to waiting for the wind, as before.

Route checks to write with real input:
- The whole route without enemies and without damage, walking jumps only (no dash, no kicks) and Buster only, through the door and the Raptor. Then a seeded run with enemies.
- Each gust crossing at the earliest and latest valid timing.
- Standing on the T1/T3 grates kills.
- Every negative above as a positioned fixture, including kick attempts off the one-tile edges named in the audit.
- Every checkpoint retry, and GameOver/Continue.
- Both secrets in and out with save and reload.
- The coil revisit, with power surviving retry and resetting on a fresh load.

## Camera audit plan

Camera rule: `camy = clamp(feetY - 176, 0, 448)`; Nova sees 176 px above her feet, 48 px below and 128 px to each side. The camera follows her feet while she jumps.

| Nova stands at | Must see | Must not see |
| --- | --- | --- |
| Apron before the dip (col 24, feet y624, camera rows 28–41) | Whole dip, gust streaks, energy in the dip | — |
| Balcony on the fan grille (col 112, feet y512, rows 21–34) | Grille, cable seam, the coil under the slab (row 33) | The roost (row 16) |
| Core floor at lift 1 (col 153, feet y512, rows 21–34) | Lift streaks, L1, the vent | — |
| Vent pad (col 159, feet y384, rows 13–26) | Lift 2 streaks rising into the neck | — (the exit lip shows once she rises) |
| Docks beside the Mooring Well (col 193, feet y288, rows 7–20) | Shaft, rungs, amber lamp; T1/T2 grates | The tunnel mouth (rows 23–27) |
| Tunnel mouth (col 197, feet y448, rows 17–30) | First dip, headwind streaks | The Boots capsule (368 px east) |
| Rest deck under the island (col 230, feet y288) | Standing: the island's underside at the top edge. Jumping: the island and the heart (the tease) | — |
| Kite lip (col 245, feet y80, rows 0–13) | Wind sock, westward streaks, open sky | The island (192 px west) |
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
8. Documentation: the level design guide's "32 px face" kick threshold contradicts the wall probes in `src/player.ts`, where one-tile edges are kickable. This page follows the code; the guide needs correcting.
