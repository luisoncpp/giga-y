# Storm Reactor: redesign layout

Status: **implemented and route-verified (2026-10-06); Volt Serpent clear and hands-on playtest pending.** This replaces the twenty-screen 14-row manifest in the [previous Storm Reactor page](04-storm-reactor.md) with a 320×28 low-high-low route. Runtime content is in `src/levels.ts`; pulse/strike and extended platform contracts are in `src/world.ts` and `src/player.ts`; mechanics art is in `src/world-art.ts`. The stage keeps Volt Serpent, the Spark Seeker reward, the `elec` theme and music. The first implementation did not follow the tables below (its hall cells sat under a ceiling slab, so the stage could not be finished); the map was rebuilt from them, with the [corrections listed below](#corrections-after-route-checks). Return to the [campaign plan](../README.md).

## Identity

| Field | Value |
| --- | --- |
| Stage ID / name | `elec` / STORM REACTOR |
| Theme / music / boss | `elec` / `elec` / `serpent` (VOLT SERPENT) |
| Clear | Sets the `serpent` master flag; reward Spark Seeker (weapon 3) |
| Size | 320×28 tiles, carved from a solid mass by `stormRects` / `stormMarkers` |
| Floors | Yard, corridor, hall and core: row 25 (y400). Relay Gallery: row 15 (y240). Storm Roof: row 11 (y176) |
| Signature hazard | Pulse blocks, `energy` skin |
| Also featured | Arc beams (strike zone, timed, `arc` skin); platforms (one shuttle carrier, two ride lifts). Spikes are the lethal floor. No other mechanic |
| Materials | Cracked block (charged Buster, base kit). Unpowered machine with an exposed coil (Spark, this stage's own reward, so it is revisit content) |
| Permanent | `heart-elec` only (the registry keeps no armor or tank here) |
| Other rewards | One Extra Life (revisit cache) and supplies |

## Corrections after route checks

Real-input route checks (`tools/storm-route.cjs`, run by `tools/check-storm.cjs`) found three problems in the tables as first written; the tables below include the fixes.

- **Relay cabinet forced a 48 px rise.** The cabinet spans the gallery floor, so the main route had to climb its 48 px face (the guide's limit is 32 px). It moved two tiles east (cols 138–142) and a one-tile step (col 136, row 14, top y224) now leads onto it. Col 137 stays open so the seal's face can be shot from the floor and the opened cache is entered at floor level.
- **Battery room crossing needed a dash.** Once the empty lift leaves, the 2-tile shaft under a 48 px ceiling can only be crossed with a dash jump, and the Extra Life sat across it. The room is now cols 55–60 with the shaft at its east end; the Extra Life is at col 55 and the energy at col 57.
- **The Cooling Well coil was solid.** Coils are nonsolid shot targets; the runtime had installed them as solid cracked tiles, a block at head height in the corridor.

Pulse cells keep the authored 32 px blocks as pairs of 1×1 runtime cells with shared `windows` (several solid windows per period, wrap written as two windows).

## Design rules for this stage

- Main route: run, jump and the Giga Buster. No dash, wall kick, special weapon or armor is ever required.
- No weapon-keyed doors or controls. The only weapon interaction is the Spark coil, and it opens optional content on a revisit.
- The stage's verb is **reading the beat**. Pulse blocks and arc beams all run on the shared world clock, so the stage plays as a rhythm: watch the pattern, then commit. Both hazards teach the same response ("read the tell, move on the beat"), so they may combine.
- Shape: low → high → low. The run starts in a ground-level substation yard, climbs through the reactor onto its storm-swept roof, then descends by elevator into the generator core where Volt Serpent waits. This differs from Foundry (high → low → high) and Highway (deck → street → deck).
- Lethal falls only into visible spikes (the elec spike tiles read as a charged grid). Every drop whose bottom is off screen lands on dry floor that leads back.
- Turrets stand on a one-tile perch above the surface Giga fights from.
- Signature teach order: harmless optional supply (yard) → forced but safe climb (hall) → lethal hop chain (gallery) → lethal "walk with the wave" bridge (roof) → expert optional chain (vault) → combined with arc beams (core).
- Arc teach order: one beam alone on dry floor → alternating pair with a pocket → pair after a turret → lightning rods on the roof → striking pulse cells in the finale.

## Mechanics as used here

These are the runtime contracts and stage parameters. Some original proposal details remain in this page as unverified design targets; see [verification status](#verification-status).

### Pulse blocks (`kind: 'pulse'`, skin `energy`)

- A record owns one or more cells (tile-aligned rectangles, one tile tall) and a `period`. Each cell has one or more solid windows `[on, off)` in world-clock ticks modulo the period, counted after the 60-tick retry grace and any `delay`.
- Tell: 30-tick fade-in before `on` (a ghost outline that fills in) and a 20-tick blink before `off`.
- Solid while on: top, sides and underside collide like terrain. No damage.
- If a cell turns solid while overlapping Giga, she is lifted onto it when her feet are within 8 px of its top; otherwise she is pushed out horizontally on the side of her center. It never damages or pins.
- Every cell is one tile tall, and no cell stacks vertically on another cell or on terrain, so no cell presents a kickable 32 px face.
- Enemies and items resting on a cell fall when it vanishes.

### Arc beams (`kind: 'strike'`, skin `arc`, timed)

- A vertical beam between an emitter node above and a terminal below. Hitbox 8 px wide, centered on its column (the two core beams sit on a tile boundary).
- Cycle: warning 45 (nodes crackle, a dotted line joins them), active 30, then off for the rest of the cycle. The tell is longer than the active window, as planned.
- Active contact deals 3 damage and pushes Giga out at 4 px/tick, perpendicular to the beam (horizontally), on every overlapping tick, including while invulnerable, so a beam cannot be tanked. The push is away from the beam's center, except the two core beams, which push east (forward) only so a hit never shoves Giga back into the pit.
- Beams hit enemies too (3 damage), so a patient player can use them against Drones.

### Platforms

| ID | Mode | Path (center x / top y, px) | Timing | Notes |
| --- | --- | --- | --- | --- |
| `reactor-battery-lift` | ride | 960/400 → 960/224 (176 px up) | 12-tick start tell, 90-tick travel; returns after 45 empty ticks at the top | **Unpowered** until the coil is hit with Spark. Unpowered, it is an ordinary one-way platform resting at stop 0 with dark lamps. Once powered it stays powered for the loaded map (retry keeps it, a fresh load resets it). |
| `reactor-roof-carrier` | shuttle | 3600/176 → 3760/176 (160 px east) | Dwell 45, travel 100, dwell 45, travel 100 (cycle 290); delay 0 | Crosses the 12-tile carrier trench. |
| `reactor-core-elevator` | ride | 3856/176 → 3856/400 (224 px down) | 12-tick tell, 120-tick travel; returns up after 45 empty ticks at the bottom | Comfort and spectacle: walking off the roof edge lands on the same dry core floor. |

All three travel farther than the old 128 px platform limit; the planned per-platform paths and timing cover that.

### Materials

| ID | Kind | Tile rect | Reaction | Result |
| --- | --- | --- | --- | --- |
| `reactor-cabinet-seal` | cracked | [138,13,1,2] | Charged Buster (level 2) or Quake Driver shatters it; other shots chip and deflect | Opens the relay cabinet cache (large energy). Stays open across retry. |
| `reactor-battery-coil` | coil (unpowered machine) | [58,23,1,1], nonsolid, wall-mounted | A Spark Seeker shot (homes onto the coil when no enemy is closer) | Powers `reactor-battery-lift` for the loaded map; lamps light and the rails hum. |

No reinforced blocks, brittle ceilings, ice or other materials appear in this stage.

## Route

| Section | Columns | Floor | Content |
| --- | --- | --- | --- |
| 1 Substation Yard | 0–46 | 25 | Outdoor start under the storm sky. Walker, crate hop, transformer step. **Pulse lesson 1 (harmless):** one pulse cell (`yard-1`) bridges the transformer to a supply shelf with small health; missing it drops Giga 64 px onto the yard. Roller on the long yard floor. A doorway in the reactor facade (cols 47–48, rows 21–24). |
| 2 Switch Corridor | 49–79 | 25 | Low interior corridor (ceiling y288). **Arc lesson:** one beam alone on dry floor (col 54); the dead battery lift and its coil (calm); then two alternating beams (cols 67, 72) with a four-tile pocket. Drone at the far end. |
| 3 Pulse Hall | 80–111 | 25 → 15 | CP 80. Tall hall. **Pulse lesson 2 (forced, safe):** crate step, then four cells rising 32 px each in a rolling chain (`hall-1..4`) to the exit ledge (row 15). Missing a cell lands on the dry hall floor. The ledge is a 2-row lip over a 12-tile recess, so the east wall cannot be wall-kicked to skip the climb. Small health on the ledge. |
| 4 Relay Gallery | 112–155 | 15 | Low interior gallery (ceiling y144). Walker. **First lethal pulse use:** a 12-tile spike trench crossed by three hop cells (`gal-1..3`). Relay cabinet with a cracked seal (large energy inside, small health on top). Drone, Turret on a perch, then an alternating arc pair (cols 148, 152). Two 16 px stairs up toward the roof. |
| 5 Storm Roof | 156–239 | 11 | Outdoors on the reactor roof, lightning masts against the storm. CP 161, small energy, Hopper. **Rolling bridge:** six cells over a 12-tile spike trench appear left to right one after another (`roof-1..6`); walk with the wave (dashing outruns it). The Cooling Well, a 2-tile roof opening (cols 199–200, secret). Drone. **Rod field:** two lightning-rod arc beams (cols 204, 210) with a pocket between them. Turret on a perch, small health. **Carrier:** shuttle across a 12-tile spike trench, with a Drone overhead. |
| 6 Core Elevator | 240–247 | 11 → 25 | Open shaft into the generator core. Ride lift down 224 px (or drop: dry floor). Drone during the descent. |
| 7 Capacitor Bank | 248–287 | 25 | CP 250, Walker. **Finale:** a 20-tile spike pit crossed by five hop cells (`core-1..5`); arc beams strike the second and fourth cells late in their windows ("keep moving"). |
| 8 Approach | 288–303 | 25 | Enemy-free. Large health and large energy, then the shared `BOSS_ROOM` shutter at 304 (rows 22–24). |
| Arena | 304–319 | 25 | `BOSS_ROOM` copied at rows 14–27; `bossRoomY` = 224. Boss marker col 315, row 24. |

Rhythm: calm yard → harmless pulse lesson → arc lesson → checkpoint → forced pulse climb (vertical wow) → first lethal pulse chain → cache and turret → arc pair → climb into the storm → checkpoint (rest) → rolling bridge → rod field → carrier → elevator descent (breather, view of the core) → checkpoint → pulse and arc finale → rest → Volt Serpent.

## Full layout grid

Every cell of the 320×28 map, in five bands of 64 columns. The three ruler lines give the hundreds, tens and units of the global column; the number on the left is the row. Tiles are 16 px; row `r` has top y = 16·r and column `c` has left x = 16·c.

Authored map characters (what `levels.ts` would contain):

| Char | Meaning |
| --- | --- |
| `#` | Solid terrain |
| `=` | Alternate solid (crates, rod crossbars, supply shelf, vault island) |
| `^` | Spikes (lethal) |
| `.` | Air |
| `D` | Boss shutter (from `BOSS_ROOM`) |
| `@` | Start (col 2, row 24) |
| `C` | Checkpoint |
| `w` `f` `t` `h` `r` | Walker, Drone, Turret, Hopper, Roller |
| `e` `E` `p` `P` `L` | Small / large health, small / large energy, Extra Life |
| `B` | Boss position |

Metadata overlays, drawn on the grid for reading only. The authored map has `.` in these cells unless noted:

| Char | Meaning |
| --- | --- |
| `o` | Pulse block cell (`pulse` record) |
| `\|` | Timed arc beam (`strike` record), drawn on the air cells it crosses |
| `!` | Core arc beam, centered on the boundary between the two marked columns |
| `x` | Cracked block cell (`materials`) |
| `c` | Spark coil (nonsolid material target) |
| `_` | Platform at rest: its top edge lies in this row. The battery lift rests flush with the corridor floor, so its `_` replaces floor cells 59–60 of row 25 in this drawing only (the map keeps `#`) |
| `H` | `heart-elec` (a permanent record, not a map marker; supported by row 21) |

```text
cols 0-63
     0         0         0         0         0         0         0
     0000000000111111111122222222223333333333444444444455555555556666
     0123456789012345678901234567890123456789012345678901234567890123
  0  ...............................................#################
  1  ...............................................#################
  2  ...............................................#################
  3  ...............................................#################
  4  ...............................................#################
  5  ...............................................#################
  6  ...............................................#################
  7  ...............................................#################
  8  ...............................................#################
  9  ...............................................#################
 10  ...............................................#################
 11  ...............................................########.........
 12  ...............................................########.........
 13  ...............................................########..P......
 14  ...............................................############..###
 15  ...............................................############..###
 16  ...............................................############..###
 17  ...............................................############..###
 18  .............................e.................##.....|.........
 19  ...........................====................##.....|.........
 20  ...............................................##.....|.........
 21  ........................oo............................|.........
 22  ......................................................|.........
 23  .........==........####...............................|...c.....
 24  ..@......==...w....####.............r.................|..p......
 25  ###########################################################__###
 26  ################################################################
 27  ################################################################

cols 64-127
           0         0         0         1         1         1
     6666667777777777888888888899999999990000000000111111111122222222
     4567890123456789012345678901234567890123456789012345678901234567
  0  ################################################################
  1  ################################################################
  2  ################################################################
  3  ################################################################
  4  ################################################################
  5  ################################################################
  6  ################################################################
  7  ################................................################
  8  ################................................################
  9  ################................................................
 10  ################................................................
 11  ...#############................................................
 12  ...#############................................................
 13  L..#############................................................
 14  ################.......................e..............w.........
 15  ################................oo..######################..oo..
 16  ################....................######################^^^^^^
 17  ################.............oo.................################
 18  ...|....|.......................................################
 19  ...|....|.................oo....................################
 20  ...|....|....f..................................################
 21  ...|....|..............oo.......................################
 22  ...|....|.......................................################
 23  ...|....|...........==..........................################
 24  ...|....|.......C...==..........................################
 25  ################################################################
 26  ################################################################
 27  ################################################################

cols 128-191
       1         1         1         1         1         1         1
     2233333333334444444444555555555566666666667777777777888888888899
     8901234567890123456789012345678901234567890123456789012345678901
  0  ############################....................................
  1  ############################....................................
  2  ############################....................................
  3  ############################....................................
  4  ############################....................................
  5  ############################....................................
  6  ############################....................................
  7  ############################....................................
  8  ############################....................................
  9  ....................|...|.......................................
 10  ..............f.....|...|........C...p.....h....................
 11  ...........e........|...|.......################oooooooooooo####
 12  ........#####.......|...|.......################^^^^^^^^^^^^####
 13  ........x...#...t...|...|...####################################
 14  ........x.P.#...#...|...|#######################################
 15  oo..oo##########################################################
 16  ^^^^^^##########################################################
 17  #################################################...............
 18  #################################################...............
 19  #################################################...............
 20  #################################################.H.............
 21  #################################################====.oo........
 22  #################################################.........oo....
 23  #################################################.............oo
 24  #################################################...............
 25  #################################################^^^^^^^^^^^^^^^
 26  ################################################################
 27  ################################################################

cols 192-255
             2         2         2         2         2         2
     9999999900000000001111111111222222222233333333334444444444555555
     2345678901234567890123456789012345678901234567890123456789012345
  0  ........................................................########
  1  ........................................................########
  2  ...........===...===....................................########
  3  ............|.....|.....................................########
  4  ............|.....|.....................................########
  5  ............|.....|..................f..................########
  6  .f..........|.....|.....................................########
  7  ............|.....|.....................................########
  8  ............|.....|.....................................########
  9  ............|.....|......t..............................########
 10  ............|.....|......#..e...........................########
 11  #######..#######################__..........####__......########
 12  #######..#######################^^^^^^^^^^^^####........########
 13  #######..#######################################........########
 14  #######..#######################################....f...########
 15  #######..#######################################........########
 16  #######..#######################################........########
 17  .........#######################################........########
 18  .........#######################################................
 19  .........#######################################................
 20  .........#######################################................
 21  .........#######################################................
 22  .........#######################################................
 23  .........#######################################................
 24  ..oo.....#######################################..........C..w..
 25  ^^^^^###########################################################
 26  ################################################################
 27  ################################################################

cols 256-319
         2         2         2         2         3         3
     5555666666666677777777778888888888999999999900000000001111111111
     6789012345678901234567890123456789012345678901234567890123456789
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
 15  ################################################################
 16  #################################################..............#
 17  #################################################..............#
 18  .....!!......!!.................................#..............#
 19  .....!!......!!.................................#..............#
 20  .....!!......!!.................................#..............#
 21  .....!!......!!.................................#..............#
 22  .....!!......!!.................................D..............#
 23  .....!!......!!.................................D..............#
 24  .....!!......!!.....................E...P.......D..........B...#
 25  .oo..oo..oo..oo..oo.############################################
 26  ^^^^^^^^^^^^^^^^^^^^############################################
 27  ################################################################
```

## Terrain rectangles

Global tile rectangles `[col, row, w, h, char]`, applied in order over a solid 320×28 mass. Markers are stamped next, then the `BOSS_ROOM` chunk at col 304, row 14 (rows 0–13 of cols 304–319 stay solid). Metadata cells (pulse, cracked, coil) are authored as `.`.

| # | Rect | Purpose |
| --- | --- | --- |
| 1 | [0,0,47,25,'.'] | Substation Yard: sky and yard air (the map's left edge is the yard's west wall) |
| 2 | [9,23,2,2,'='] | Crate hop |
| 3 | [19,23,4,2,'#'] | Transformer (32 px step, top y368) |
| 4 | [27,19,4,1,'='] | Supply shelf (top y304) |
| 5 | [47,21,2,4,'.'] | Facade doorway (64 px tall) |
| 6 | [49,18,31,7,'.'] | Switch Corridor (ceiling y288) |
| 7 | [59,14,2,4,'.'] | Battery lift shaft |
| 8 | [55,11,6,3,'.'] | Battery room (floor row 14, y224); the shaft is its east end |
| 9 | [80,7,32,18,'.'] | Pulse Hall (ceiling y112) |
| 10 | [84,23,2,2,'='] | Hall crate step (top y368) |
| 11 | [100,15,12,2,'#'] | Exit ledge lip (top y240) over the recess cols 100–111, rows 17–24 |
| 12 | [112,9,44,6,'.'] | Relay Gallery (ceiling y144) |
| 13 | [122,15,12,1,'.'], [122,16,12,1,'^'] | Gallery spike trench |
| 14 | [136,14,1,1,'#'], [138,12,5,3,'#'], [139,13,3,2,'.'], [138,13,1,2,'.'] | Cabinet step (top y224), relay cabinet (top y192) and its cache room (painted as cabinet mass until opened); seal cells col 138, rows 13–14 are the cracked material |
| 15 | [144,14,1,1,'#'] | Gallery turret perch |
| 16 | [153,14,3,1,'#'] | Stair 1 (top y224) |
| 17 | [156,0,84,11,'.'], [156,11,4,2,'.'] | Storm Roof sky; open air above the stairs |
| 18 | [156,13,4,2,'#'] | Stair 2 (top y208); the roof at col 160 is y176 |
| 19 | [176,11,12,1,'.'], [176,12,12,1,'^'] | Rolling-bridge spike trench |
| 20 | [199,11,2,6,'.'] | Cooling Well |
| 21 | [177,17,24,8,'.'] | Capacitor Vault (ceiling y272) |
| 22 | [177,25,20,1,'^'] | Vault spike floor (cols 177–196); the pad, cols 197–200, stays solid |
| 23 | [177,21,4,1,'='] | Heart island (top y336), attached to the vault's west wall (col 176) |
| 24 | [203,2,3,1,'='], [209,2,3,1,'='] | Lightning-rod crossbars (arc emitters), 128 px above the roof |
| 25 | [217,10,1,1,'#'] | Roof turret perch |
| 26 | [224,11,12,1,'.'], [224,12,12,1,'^'] | Carrier trench |
| 27 | [240,0,8,25,'.'] | Core Elevator shaft (open to the sky) |
| 28 | [248,18,56,7,'.'] | Capacitor Bank and approach (ceiling y288) |
| 29 | [256,25,20,1,'.'], [256,26,20,1,'^'] | Capacitor pit (spikes one row under the cells) |

Interior back walls (painted like `paintFoundryBackWall`): corridor, battery room, hall, gallery, cabinet room, vault, elevator shaft below row 11, core. The yard, roof and the shaft above row 11 show the storm sky.

## Markers and permanent

| Col, row | Marker | Note |
| --- | --- | --- |
| 2,24 | `@` | Start |
| 14,24 | `w` | Yard Walker |
| 29,18 | `e` | Shelf reward (pulse lesson 1) |
| 36,24 | `r` | Yard Roller (long open floor to jump it) |
| 57,24 | `p` | Energy beside the coil (Spark costs energy) |
| 57,13 | `P` | Battery room |
| 55,13 | `L` | Battery room Extra Life (west of the shaft) |
| 77,20 | `f` | Corridor Drone, after the beams |
| 80,24 | `C` | CP 1, hall entrance |
| 103,14 | `e` | Hall ledge, reward for the climb |
| 118,14 | `w` | Gallery Walker (turns at the trench edge) |
| 140,14 | `P` | Inside the cracked cabinet |
| 141,11 | `e` | On the cabinet top (main route, from the step) |
| 142,10 | `f` | Gallery Drone, after the trench |
| 144,13 | `t` | Gallery Turret on its perch |
| 161,10 | `C` | CP 2, roof arrival |
| 165,10 | `p` | Roof |
| 171,10 | `h` | Roof Hopper |
| 193,6 | `f` | Roof Drone between the bridge and the rods |
| 217,9 | `t` | Roof Turret on its perch |
| 220,10 | `e` | Before the carrier |
| 229,5 | `f` | Drone over the carrier trench |
| 244,14 | `f` | Drone in the elevator shaft |
| 250,24 | `C` | CP 3, core floor |
| 253,24 | `w` | Core Walker before the pit |
| 292,24 | `E` | Approach |
| 296,24 | `P` | Approach |
| 315,24 | `B` | From `BOSS_ROOM` |

Permanent: `{ id: 'heart-elec', kind: 'heart', col: 178, floorRow: 21 }` (bottom anchor x2856, y336).

Twelve enemies in total, none in the hall climb, the vault, the finale pit or the approach.

## Pulse records

World-pixel cell rects `[x, y, w, h]`; windows are solid ticks modulo the period. Delay 0 for all.

| Record / cell | Rect | Period | Solid window(s) | Role |
| --- | --- | --- | --- | --- |
| `reactor-yard` / `yard-1` | [384,336,32,16] | 120 | [0,70) | Harmless lesson to the shelf |
| `reactor-hall` / `hall-1` | [1392,336,32,16] | 180 | [0,90) | Forced climb, 32 px rises, 1-tile gaps |
| `hall-2` | [1440,304,32,16] | | [45,135) | |
| `hall-3` | [1488,272,32,16] | | [90,180) | |
| `hall-4` | [1536,240,32,16] | | [135,180) ∪ [0,45) | 2-tile hop to the ledge at col 100 |
| `reactor-gallery` / `gal-1` | [1984,240,32,16] | 150 | [0,75) | Hop chain over spikes, 2-tile gaps |
| `gal-2` | [2048,240,32,16] | | [50,125) | |
| `gal-3` | [2112,240,32,16] | | [100,150) ∪ [0,25) | Touches the far floor |
| `reactor-roof-wave` / `roof-1..6` | [x,176,32,16] for x = 2816, 2848, 2880, 2912, 2944, 2976 | 180 | cell k (0–5): [20k, 20k+70) | The wave front moves 1.6 px/tick, just faster than a walk. Walking on from the west edge between ticks 0 and about 40 crosses; dashing outruns the wave and falls. A dash jump into the middle of the wave is a valid expert timing. |
| `reactor-vault` / `vault-1` | [3104,384,32,16] | 240 | [0,60) | Ping-pong: the wave runs west to the island, then back east |
| `vault-2` | [3040,368,32,16] | | [40,100) ∪ [200,240) ∪ [0,20) | |
| `vault-3` | [2976,352,32,16] | | [80,140) ∪ [160,220) | |
| `vault-4` | [2912,336,32,16] | | [120,180) | Turnaround; the island is static |
| `reactor-core` / `core-1` | [4112,400,32,16] | 200 | [0,70) | Finale chain, 2-tile gaps |
| `core-2` | [4176,400,32,16] | | [40,110) | Struck by `core-arc-1` at 85 |
| `core-3` | [4240,400,32,16] | | [80,150) | |
| `core-4` | [4304,400,32,16] | | [120,190) | Struck by `core-arc-2` at 165 |
| `core-5` | [4368,400,32,16] | | [160,200) ∪ [0,30) | 1-tile hop to the east floor |

With a hop of about 30 airborne ticks, each hop's take-off window is roughly `[next.on − 30, current.off]`: 45–60 ticks on the main route, 40 in the vault. Route checks must confirm these with real input before tuning.

## Arc beam records

Rect `[x, y, w, h]` in world px; active window in cycle ticks (the warning is the 45 ticks before it). Delay 0 for all.

| ID | Rect | Cycle | Active | Push | Role |
| --- | --- | --- | --- | --- | --- |
| `corr-arc-1` | [868,288,8,112] | 150 | [45,75) | away from center | Lesson: alone on dry floor |
| `corr-arc-2` | [1076,288,8,112] | 150 | [45,75) | away | Alternating pair; pocket cols 68–71 |
| `corr-arc-3` | [1156,288,8,112] | 150 | [120,150) | away | |
| `gal-arc-1` | [2372,144,8,96] | 150 | [45,75) | away | Alternating pair; pocket cols 149–151 |
| `gal-arc-2` | [2436,144,8,96] | 150 | [120,150) | away | |
| `rod-arc-1` | [3268,48,8,128] | 150 | [45,75) | away | Lightning rods; pocket cols 205–209 |
| `rod-arc-2` | [3364,48,8,128] | 150 | [100,130) | away | |
| `core-arc-1` | [4188,288,8,112] | 200 | [85,115) | east only | Over `core-2`, late in its window |
| `core-arc-2` | [4316,288,8,112] | 200 | [165,195) | east only | Over `core-4`, late in its window |

The core beams' warnings start as Giga lands on their cells, which reads as "move on now"; she is hit only if she lingers.

## Checkpoints, door and arena

| Item | Position |
| --- | --- |
| Start | col 2, row 24 (x40, y400) |
| CP 1 | col 80, row 24: after the corridor beams, before the hall climb |
| CP 2 | col 161, row 10: roof arrival, before the rolling bridge and the well |
| CP 3 | col 250, row 24: after the elevator, before the finale |
| Door | col 304, rows 22–24; pre-door retry point x`304*16-40`, y400 |
| Arena | `BOSS_ROOM` at rows 14–27; floor row 25; `bossRoomY` 224 |

Retry keeps collected supplies, the opened cabinet and the powered lift, as the current retry contract does for map state. Pulse and arc clocks restart with the world clock and the 60-tick grace.

## Secrets (implementer notes; the user wants to discover these in play)

Do not describe these placements to the user in chat.

### Capacitor Vault: `heart-elec` (pit-wall entrance, hazard-route reward)

- **Clue.** The Cooling Well is a 2-tile opening in the roof that the main route hops over (a walking jump clears 32 px easily). Painted maintenance rungs run down its east wall, an amber service lamp sits at row 13 (inside the 48 px the camera shows below Giga's feet), and a cold blue glow rises from below. No spikes are visible, unlike every lethal trench on the roof.
- **Way in.** Drop in and hold right: Giga slides down the east wall (col 201 face, continuous from y176 to y400) onto the dry pad (cols 197–200, floor 25). From the roof the vault is out of view (the camera shows rows 0–13). A player who misjumps the well also lands safely on the pad; the reward stays hidden and must still be earned.
- **What she sees at the pad.** A spike floor to the west and pulse cells blinking in a wave that runs west into the dark. The heart is 20 tiles west (col 178), well beyond the 128 px the camera shows to the side.
- **Earning it (pulse wave as route).** The main route taught pulse chains in the hall and gallery. Here the wave carries Giga west over spikes (`vault-1..4`, 16 px rises, 1–2 tile gaps) to the heart island, then **comes back**: after `vault-4` the same cells relight east to west, so waiting on the island and riding the return wave is the way out. Noticing that the wave returns is the twist.
- **Exit.** From the pad, wall-kick up the east wall (no overhangs; the shaft's west wall helps in the top 96 px) back to the roof. Nothing can trap Giga: the island and pad are permanent terrain.
- **Risk.** A missed hop is a spike death and returns Giga to CP 2, 38 columns back. That matches the Foundry Heart's lava jump.
- **Bypass check.** The pit is 16 tiles between pad and island. The west wall is reachable only across the pit. A dash kick from the top of the east wall starts no higher than feet y298 (vault ceiling) and travels at most about 70 px before landing; the island is over 300 px away. The vault ceiling is solid and unclimbable.
- Needs a positioned stage-check fixture (hazard-route rule): slide in, ride out, collect, ride back, climb out; plus a missed-hop negative.

### Battery room: Extra Life and large energy (Spark material, revisit)

- **Clue.** In the Switch Corridor, a dead ride lift sits on the floor at cols 59–60 with dark lamps; its rails climb into a dark 2-tile opening in the ceiling. A wall coil beside it (col 58, row 23) spits faint sparks. The small energy at col 57 sits next to it.
- **Way in.** Hit the coil with Spark Seeker (this stage's reward, so only on a revisit). The lamps light, and the lift becomes a ride lift to the battery room (rows 11–13, floor y224), hidden above the camera's view from the corridor floor (which shows rows 14–27).
- **Exit.** Drop down the shaft to the corridor floor (the lift also returns after 45 empty ticks).
- **Bypass check.** The shaft walls (y224–288) can be kicked only with feet above y308. A full jump from the floor or the dead lift reaches feet y348; a jump from a frozen Walker (planned Cryo freeze) reaches y328. No Hopper is placed nearby (a Hopper frozen at the top of its jump would be high enough). Boots add no height. From outside, the room is beyond the camera's side view from the facade climb (cols 38–54) and from the hall's west wall (cols 72–88).

### Relay cabinet: large energy (cracked block, base kit)

A cabinet in the gallery just past the trench shows a cracked seal on its west face (col 138, rows 13–14); the main route climbs over it by a one-tile step. The supply inside draws over the painted cabinet, so it shows as a tease. Pellets and level-1 charges chip; a full charge opens it. A small health on the cabinet top rewards climbing it.

### Yard shelf: small health (pulse lesson)

Reached only by the `yard-1` cell from the transformer. A kick off the transformer's east face peaks at feet y324, short of the shelf (y304).

## Reachability audit

Every ledge, block and wall face, assuming run, jump, dash jump and wall kicks. Measurements: full jump 51.5 px (simulated with the player constants), dash jump 143.5 px of travel plus up to 14 px of box overhang, so about 158 px of gap. A wall face is kickable while Giga's feet are between 6 px below its top and 20 px below its bottom (wall-contact probes at y+6 and y+20).

| Place | Reachable how | Result |
| --- | --- | --- |
| Yard shelf (y304) | `yard-1` only | Small health |
| Yard west edge and facade west face (col 47, to the map top) | Wall-kick climb | Gives and crosses nothing; a glide from the top lands in the yard |
| Battery room | Powered lift only (see above) | Extra Life, large energy |
| Corridor ceiling (112 px up) | No | — |
| Hall west face (col 80, y112–288) | Dash jump from `hall-1`, then kicks | Climbs to the empty hall ceiling; a dash kick from the top (ceiling-capped) lands back on the route by col 88 |
| Hall exit ledge west face (y240–272) | Needs feet ≤ y292 beside it; best without cells is y316 from the crate | Requires the pulse climb |
| Hall east wall under the ledge | Kick climb bonks the lip (12-tile recess) | Sealed |
| Hall east face above the ledge (y112–144) | Needs feet ≤ y164; from the ledge y188 | Sealed, empty |
| Gallery trench (192 px) | Over the ~158 px dash limit | Requires the cells |
| Cabinet top (y192) | Main route, 32 px from the step (col 136) | Small health |
| Cabinet east face | Kick climb to the gallery ceiling | Empty, harmless |
| Gallery mass east face (col 156, y0–144) | From the stairs, climbable to the map top | A dash kick from the top lands by about col 170, before the rolling bridge (col 176) |
| Roof wave trench (192 px) | Over the dash limit | Requires the wave |
| Rod crossbars (row 2) | 128 px above the roof; no wall within glide range | Unreachable |
| Carrier trench (192 px) | Over the dash limit | Requires the carrier |
| Cooling Well and vault | Drop in; east-wall climb out | Heart (see above) |
| Elevator shaft walls (col 239 east face y176–400, col 248 west face y0–288) | Kick climbs | Backtracking to the roof only; nothing above |
| Capacitor pit (320 px) | — | Requires the cells |

**Boots (Sky Turbine).** An air dash adds about 56 px, so a dash jump plus air dash (about 200 px) clears the 192 px trenches in the gallery, on the roof and under the carrier. This is accepted as a revisit perk of the movement armor; the vault (256 px with rises) and the finale pit (320 px) still need the cells. If the user wants these unskippable even with Boots, widen those three trenches to 14 tiles and add one cell each.

## Camera audit (what to capture before handover)

| Giga stands at | Must see | Must not see |
| --- | --- | --- |
| Roof beside the well (col 197, feet y176) | The opening, rungs, amber lamp (rows 11–13) | Anything of the vault |
| Pad (col 199, feet y400) | Spikes, `vault-1..2` blinking, the wave heading west | The heart (col 178) or the island |
| Corridor under the shaft (col 60, feet y400) | Dead lift, coil, rails into the opening (rows 14–17) | The battery room (rows 11–13) |
| Gallery west of the cabinet (col 134) | The cracked seal | The cache's contents are visible only once opened |
| Roof arrival (col 161) | The rolling-bridge tell sequence | — |

Also check that interior back walls fill every carved interior so no room shows the sky, and that the storm sky shows only outdoors.

## Expanded-roster encounters (2026-10-06)

| Marker | Col, row | Encounter |
| --- | --- | --- |
| Bomber `b` | 42, 21 | Over the substation yard with the Roller; the corridor wall stops its patrol. |
| Shellguard `s` | 168, 10 | On the roof beside the Hopper, west of the rolling bridge. |
| Hive Carrier `H` | 282, 20 | Final approach hall, within jump-shot reach. |
| Crawler `c` | 288, 24 | Final approach floor. |

The combat main route clears each through `d.fight` in [tools/storm-route.cjs](../../../../tools/storm-route.cjs).

## Verification status

`node tools/check-storm.cjs` runs the runtime contract checks and the real-input routes in `tools/storm-route.cjs`:

- Whole route with enemies isolated (no damage, base jumps only, no dash) and the seeded 2026 actual-enemy baseline Buster route, both to the shutter without deaths.
- Secrets in and out: yard shelf, relay cabinet (full charge), battery room (Spark coil, lift, Extra Life, drop out), Capacitor Vault (slide in, wave west, Heart, returning wave east, wall-kick climb out; save and fresh revisit).
- Negatives: dash jumps die at the gallery, roof and capacitor trenches and the vault pit (the carrier trench has the roof trench's width); dashing outruns the rolling bridge; hall wall kicks cannot reach the exit ledge; the shelf and the unpowered battery shaft are unreachable; a missed vault hop retries at CP 2 with the Heart unclaimed.

Measured timing: the rolling bridge crosses when walked on during phases 0–36. Vault return hops leave `vault-3` at phase 188 and `vault-2` at 230 (descending hops land sooner than rising ones). A dash jump from `hall-3` reaches the exit ledge, skipping `hall-4` only; accepted, since the first three cells are still required.

Not yet established: a scripted Volt Serpent clear (a simple Buster bot brings the head to about half health and dies; the boss logic was not changed here), all checkpoint retries and GameOver/Continue, and a hands-on playtest. Camera views at the well, pad, battery shaft and cabinet were checked in the browser on 2026-10-06: nothing of the vault shows from the roof, and the Heart does not show from the pad.

## Volt Serpent

Unchanged from the [previous page's state machine](04-storm-reactor.md#volt-serpent-state-machine): 28 HP, nine armored segments, head-only damage, Blaze Arc and Quake Driver as equal weaknesses (4 damage, 30-tick stun that cancels unreleased attacks), shuffled spread/bolt/dive bags with the low-HP clocks, and Spark Seeker as the reward. Its numbers should be rechecked against the decided Body armor (halved damage) and Arms breaker shot (4 to bosses, unchanged). The only layout change is the arena: it sits at rows 14–27 (`bossRoomY` 224) instead of the top band, so every Serpent position, bolt column, dive floor and swim amplitude must read `ROOM()` rather than assume y0.

## Art and audio

- Stage art follows [art direction: Storm Reactor](../../../architecture/art-direction.md#storm-reactor). Runtime art uses the existing `elec` parallax, new interior wall paint, pulse cells, arc emitters/beams, platform rails and power-state lamps, coil, and cracked cabinet. The transformer/facade, roof mast details, well dressing and vault/core scenery still need visual review and may need additional art before the stage art acceptance is complete. Follow the [art direction](../../../architecture/art-direction.md).
- Audio: one pulse blink and appear cue, an arc crackle (warning) and strike, a power-up for the coil, the existing ride-lift cues. Music stays `elec`.
