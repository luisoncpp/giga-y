# Seismic Quarry: redesign layout

Status: **implemented and verified by scripted checks (2026-10-07); awaiting user playtest; the earth theme art pass is done (2026-10-07) and awaits the owner's review.** The stage is playable from `LEVEL_DATA.earth` (`quarryRects`, `quarryMarkers`, `quarryChunks()`, `quarryGimmicks`), with the new `tremor` mechanic, `T_RUBBLE`, the `ram` and `ledge` skins and the Seismic Rhino class. `node tools/check-quarry.cjs` passes: structure, Rhino contracts and real-input fights (Buster only, Tidal Burst, Blaze Arc, death retry), the whole route with and without actual enemies through the door, Rhino, Quake Driver reward, save, reload and selection, every secret in and out, recovery, negative skip checks and every checkpoint retry. Deviations from this page are listed in [implementation notes](#implementation-notes-2026-10-07); the remaining text below is the original design. It replaces the twenty-screen 14-row manifest in the [previous Seismic Quarry page](06-seismic-quarry.md) with a 320×28 valley layout. That page still owns the stage identity, the boss and the reward; its routes, pistons, conveyors and gated secrets are superseded here. Return to the [campaign plan](../README.md).

## Identity

| Field | Value |
| --- | --- |
| Stage ID / name | `earth` / SEISMIC QUARRY |
| Theme / music / boss | `earth` / `earth` / `rhino` (SEISMIC RHINO) |
| Clear | Sets the `rhino` master flag; reward Quake Driver (weapon 5) |
| Size | 320×28 tiles, carved from a solid mass by rectangles (`quarryRects` / `quarryMarkers`, proposed names) |
| Shape | Valley: rim → stepped benches → open pit → deep mine → climb out up the far wall → far rim and arena at the top |
| Floors | Rim and far rim: row 11 (y176). Benches: rows 14, 17, 20. Pit floor: row 23. Mine, ram gallery and climb base: row 25 (y400). Climb tiers: rows 19 and 13 |
| Signature hazard | Falling object, skin `rockfall`, tremor-triggered: small rocks, plus boulders that settle into temporary rubble steps |
| Also featured | Boulder ram (crusher, skin `ram`); crumbling ledge (collapsing floor, skin `ledge`, 30-tick shake). Spikes and the open winze shaft are the lethal hazards. No platforms, belts, force zones or pulse blocks |
| Materials | Cracked block, `sandstone` art (charged Buster or Quake Driver). Rubble formed by settled boulders also breaks under these shots |
| Permanents | `heart-earth` (col 13, floor row 16) and `armor-body` (col 188, floor row 9). Both coordinates replace the registry values (168/8 and 232/7) |
| Other rewards | One Extra Life (gantry ledge), one large-energy cache (ore bin) and supplies |

## Design rules for this stage

- Main route: run, jump and the Giga Buster only. No dash, wall kick, special weapon or armor is ever required. The physics search below confirms that the door can be reached with only walking, plain jumps and ram rides.
- No weapon-keyed doors or controls. The only material is the cracked sandstone seal of the ore bin. It guards a supply, and the base-kit charged shot opens it.
- The stage's verb is **reading the ground**. Tremors shake the screen before rocks fall, boulder rams cast a shadow before they slam, and crumbling ledges crack before they drop. "Stop when the ground shakes, move when it settles" is the lesson. Crumbling ledges and rockfall both reward "keep moving once you commit", so they combine on the lethal crossings.
- **Shape: a valley.** The run starts on the quarry rim. It steps down six times, 32 to 64 px each, through three benches and a gully into the open pit. It then enters the mine at the bottom, crosses it, and climbs out of the Deep Cut on two ram lifts to the far rim, where the arena waits at the top of the map. The other stages are shaped differently:
  - The Foundry drops 224 px at once down a single shaft and spends most of the stage on its interior floor.
  - The Quarry's descent is gradual and is itself the first act; the bottom is a short mine; the climb out uses the stage's own hazard as the lift.
  - Highway is deck → street → deck, Glacier descends to a bottom arena, Storm Reactor is low → high → low, and Sky Turbine is designed as an ascent.
  - The arena is the standard top band (`bossRoomY` 0), unlike Glacier's and Storm Reactor's bottom arenas.
- Lethal falls only into visible hazards. These are the spikes one row under the rim craters and the winze shaft, which is open to the map bottom where the camera clamps. Every other drop lands on dry floor that leads back: the benches, the pit drop, the gully, the Fault crack and the Deep Cut.
- Turrets stand on a one-tile perch above the floor Giga fights from (bench 3, far rim).
- **Engine note that shaped every ledge.** `Player.update` detects a wall with two probes, at `y+6` and `y+h−6`. So *any* face, even a one-row lip, can be kicked while Giga's feet are in [top+6, bottom+20). A 1-row lip or shelf is therefore reachable with a jump and a kick unless its top is at least 90 px above every floor beside it. The Storm Reactor page assumes 1-tile cells present no kickable face, which the code does not support. Every lip that must need a ram ride or rubble here sits 96 px above its floor.
- Signature teach order (rockfall):
  1. Rim, harmless: the rocks fall ahead of a walker.
  2. Rim, boulder-step lesson: two boulders stack into a step toward a supply shelf.
  3. Mine drift, forced but safe: a falling wave hits a walker who ignores the shake (3 damage).
  4. Winze, lethal: rocks fall just behind a steady walker on crumbling ledges over the shaft.
  5. Far rim crater, lethal: the same under a crag.
  6. Hidden, as a route: three boulders build the heart pillar.
- Ledge teach order:
  1. Rim dip, harmless: a 64 px ledge always drops a walker 32 px into a dry dip that holds a small health.
  2. Gully bridge: a fall costs progress, because Giga walks back to a two-step stair.
  3. Winze: lethal.
  4. Craters A and B: lethal.
- Ram teach order:
  1. Pit floor: one ram on plain floor; pass under it, and optionally ride its head to a supply lip. This teaches that the top is a lift.
  2. Ram gallery: an alternating pair with a refuge.
  3. Deep Cut: two main-route lift rams.
  4. Far rim: a rolling row of three rams. The tall middle ram is the way to the Extra Life.

## Mechanics as used here

### Tremor rockfall (`kind: 'tremor'`, skin `rockfall`): **not implemented**

This is the hazards rework's "falling object, tremor-triggered" mechanic. No runtime support exists. Today's `Icicle` (`I` marker) only falls when Giga is below it. Proposed contract:

- A record owns a trigger `zone` (world px), a `tell` and a list of `drops` `{ col, row, kind: 'rock' | 'boulder', at }`. A drop hangs in tile (`col`, `row`). Its hanging stone is drawn wedged under the ceiling or in a crack. **Hanging stones are harmless decor**, with no contact damage, unlike today's Icicle.
- **Trigger.** The record starts when Giga's box overlaps the zone while the record is armed, she is alive and the phase is `play`. Enemies never trigger it.
- **Tell.** For 24 ticks the screen shakes (`G.shake` 2), a low rumble plays, the hanging stones wobble, and dust streams down every drop lane to the floor, so the full affected area shows before anything falls. 24 ticks is the rework's triggered-hazard tell (15–24), because Giga causes it.
- **Release.** Each drop releases at `tell + at` ticks after the trigger. It falls like today's Icicle: +0.3 px/tick², capped at 6 px/tick.
- **Rock.** 12×12, centered in its tile. It deals 3 to Giga and to enemies it touches and is destroyed on landing. Any Buster shot breaks it in flight, and Helmet (Ram Crest) shatters it on contact.
- **Boulder.** 16×16, 3 damage. Pellets deflect; a charged Buster (level 2) or Quake Driver shot shatters it in flight. On landing it **settles** into the empty cell it rests in, which becomes a solid rubble tile (`T_RUBBLE`, new). That only happens if the cell does not overlap Giga or an enemy; otherwise the boulder shatters (3 damage to whoever it landed on). A later boulder in the same column settles on top of earlier rubble, so drops stack.
- **Rubble.** Solid like terrain. It lasts 360 ticks: the last 60 ticks it shakes and cracks, then it crumbles to dust and the cell empties. A charged Buster or Quake Driver shot shatters it early, like a cracked block. Rubble never forms over an actor. It disappears on its own, so it can never close a passage permanently.
- **Re-arm.** When Giga is outside the zone and every rubble cell of the record has crumbled, the hanging stones regrow over 90 ticks and the record re-arms. Retry, checkpoint respawn and the zone leaving the screen reset the record: rubble is cleared, the stones are restored and the record is armed.

### Crumbling ledge (`kind: 'collapse'`, skin `ledge`): mechanic implemented, skin not

The existing collapse mechanic in `src/world.ts`: shake, fall, reform after 180 ticks, never reform over Giga. Every record here sets `shake: 30`. `WORLD_SKINS.collapse` needs `earth: 'ledge'`, with sandstone slab art, rock debris instead of `road`, and a crumble sound. Records are 32 px wide, except the 64 px dip ledge, so a walking Giga is handed to the next record before one falls. Both foot probes leave a 32 px record about 20 ticks after it starts shaking, which is under 30.

### Boulder ram (`kind: 'crusher'`, skin `ram`): mechanic implemented, skin not

The existing crusher. Cycle 180: warning 0–44 (shadow and dust), slam 45–52, hold 53–82, rise 83–142, rest 143–179. Counting starts after the 60-tick grace plus `delay`.

- The head is 20 px tall and 28 px of headroom stays above it, so a rider fits under the rect top.
- The head top is a platform; riders are carried up during the slow rise and ride down during the slam.
- Pinning Giga against terrain kills her; edge contact during the slam deals 3 and pushes her out sideways.
- `WORLD_SKINS.crusher` needs `earth: 'ram'`: an iron-banded boulder on a timber guide frame. The tell stays the shared shadow and dust.
- The rect top is a frame beam drawn as art, not solid terrain.

### Cracked sandstone (`materials`, `kind: 'cracked'`): implemented, art not

The existing cracked block, unchanged in behavior. Only the earth theme's art (split sandstone) is new. Materials have no `skin` field today, so this is theme-keyed art.

### Platforms

None. The ram heads are this stage's lifts, and their timing is in the ram records below.

## Route

| Section | Columns | Floor | Content |
| --- | --- | --- | --- |
| 1 Quarry Rim | 0–41 | 11 | Outdoor start on the rim, the open pit ahead. **Ledge lesson 1:** a 64 px ledge (cols 9–12) over a dry dip with a small health visible under it. Walker. **Rockfall lesson:** a rock crag hangs from the top of the screen over the road (cols 20–31, underside y80). Entering it starts a tremor: two rocks fall ahead of a walker, then two boulders stack into a 32 px rubble pillar at col 28. From the pillar a hop reaches the crag shelf (cols 30–31, top y112) with a small energy. The pillar is a 32 px step on the road until it crumbles. Hopper. The rim ends at **the Fault**, a 2-tile crack (cols 42–43) the route jumps (secret clue). |
| 2 Benches | 42–103 | 14 → 17 → 20 → 19 | Three 48 px drops. Bench 1: Walker. Bench 2: Drone, Hopper. Bench 3: Turret on a perch (col 79). **Ledge lesson 2 (costs progress):** a 32 px gap (cols 84–85), then five crumbling ledges (cols 86–95) over a dry gully 80 px deep. A 16 px step up then leads onto the east lip (row 19). A fall lands in the gully; Giga walks back west and climbs two steps (32 + 16, then 32) to retry. The lip overhangs a 6-tile recess (small health inside), so the gully's east wall cannot be kicked to skip the bridge. |
| 3 Pit Floor | 104–127 | 23 | Blind 64 px drop onto dry floor. CP 1 (col 106). **Ram lesson:** ram A (cols 113–114) over plain floor. Walk under it on the rise; optionally ride its head up 76 px to the supply lip (cols 115–117, top y272, small energy). Drone. The mine adit opens in the mountain face at col 128 (32 px step down). |
| 4 Mine | 128–177 | 25 | Interior. **Tremor drift** (cols 130–145, ceiling y336): forced, safe falling wave; stop at the shake. Cache gallery (ceiling y304): Walker, ore crate step, **ore bin** (cols 151–154, top y352) with a cracked sandstone seal on its west face and a large energy inside, small health on the roof, Hopper. **The winze** (cols 164–177): a 14-tile shaft open to the map bottom, crossed by seven crumbling ledges at floor level, with four tremor rocks that land just behind a steady walker. |
| 5 Ram Gallery | 178–195 | 25 | CP 2 (col 180), small health. **Ram pair** B (cols 184–185, delay 0) and C (cols 190–191, delay 90) with a 4-tile refuge between them. The gallery opens into the Deep Cut. A mine cable and lamp hang down the mountain face above the portal (secret clue). |
| 6 Deep Cut climb | 196–232 | 25 → 19 → 13 | Outdoor, the far quarry wall. **Lift ram 1** (cols 204–205) lifts Giga 76 px from the slammed head to lip 1 (row 19), which overhangs a recess (small health). Tier 1: Hopper, Drone. **Lift ram 2** (cols 220–221) to lip 2 (row 13), also over a recess (small energy). Tier 2, then a 32 px step onto the far rim. Missing a lift drops Giga onto the dry floor below. |
| 7 Far Rim | 233–291 | 11 | Outdoor. CP 3 (col 236), Walker, Turret on a perch (col 243). **Crater A** under a crag (cols 248–261): seven crumbling ledges over spikes, with four tremor rocks that land just behind a steady walker. Rest (cols 262–265). **Gantry ram row:** three rams (cols 266–267, 270–271, 274–275) with delays 0/60/120 and 2-tile refuges. An Extra Life sits on a ledge high above, teased from the rest floor. **Crater B** (cols 278–291): seven ledges over spikes, with a Drone. |
| 8 Approach | 292–303 | 11 | Enemy-free. Large health, large energy, then the shared `BOSS_ROOM` shutter at col 304, rows 8–10. |
| Arena | 304–319 | 11 | `BOSS_ROOM` at rows 0–13 (rows 14–27 stay solid); `bossRoomY` 0. Boss marker col 315, row 10. |

Rhythm:
1. Calm rim, the harmless ledge lesson, then the tremor and boulder-step lesson.
2. The bench descent: drops, Walker, Drone, Hopper, a turret.
3. The cost-progress bridge, then the drop into the pit and CP 1 (rest).
4. The ram lesson, then the adit.
5. The forced tremor drift, the cache and enemies.
6. The lethal winze (ledges and rocks), then CP 2 (rest).
7. The ram pair.
8. The ram-lift climb out of the Deep Cut: the vertical wow, a breather with the view back over the valley.
9. CP 3 (rest), the lethal crag crater, the rest floor, the ram row, the lethal crater with a Drone.
10. Rest and supplies, then Seismic Rhino.

## Full layout grid

Every cell of the 320×28 map, in five bands of 64 columns. The three ruler lines give the hundreds, tens and units of the global column; the number on the left is the row. Tiles are 16 px; row `r` has top y = 16·r and column `c` has left x = 16·c. The grid was generated from the rectangle and marker tables below by a script that also checks them (see [verification of this design](#verification-of-this-design)).

Authored map characters (what `levels.ts` would contain):

| Char | Meaning |
| --- | --- |
| `#` | Solid terrain |
| `=` | Alternate solid (crag shelf, ram A lip, ore crate, gantry ledge) |
| `^` | Spikes (lethal) |
| `.` | Air |
| `D` | Boss shutter (from `BOSS_ROOM`) |
| `@` | Start (col 2, row 10) |
| `C` | Checkpoint |
| `w` `f` `t` `h` | Walker, Drone, Turret, Hopper |
| `e` `E` `p` `P` `L` | Small / large health, small / large energy, Extra Life |
| `B` | Boss position |

Metadata overlays, drawn on the grid for reading only. The authored map has `.` in these cells:

| Char | Meaning |
| --- | --- |
| `-` | Crumbling ledge cell (`collapse` record, skin `ledge`) |
| `x` | Cracked sandstone cell (`materials`) |
| `o` | Tremor rock, hanging (drop anchor) |
| `O` | Tremor boulder, hanging (drop anchor; the three chimney boulders are wedged one above another) |
| `R` | Ram head at its raised (resting) position |
| `:` | Ram slam path below the raised head, down to the floor it slams onto |
| `H` | `heart-earth` (a permanent record, supported by row 16) |
| `A` | `armor-body` capsule (a permanent record, supported by row 9) |

```text
cols 0-63
     0         0         0         0         0         0         0
     0000000000111111111122222222223333333333444444444455555555556666
     0123456789012345678901234567890123456789012345678901234567890123
  0  ....................############................................
  1  ....................############................................
  2  ....................############................................
  3  ....................############................................
  4  ....................############................................
  5  .......................o.o..O...................................
  6  ..............................p.................................
  7  ..............................==................................
  8  ................................................................
  9  ................................................................
 10  ..@............w....................h...........................
 11  #########----#############################......................
 12  #########.e..#############################......................
 13  ##########################################.........w............
 14  ############....................##########..##############......
 15  ############.H..................##########..##############......
 16  ##############################O.##########..##############......
 17  ##############################O.##########..####################
 18  ##############################O.##########..####################
 19  ########################..............####..####################
 20  ########################..............####..####################
 21  ########################..............####..####################
 22  ########################..............####..####################
 23  ########################....................####################
 24  ########################....................####################
 25  ################################################################
 26  ################################################################
 27  ################################################################

cols 64-127
           0         0         0         1         1         1
     6666667777777777888888888899999999990000000000111111111122222222
     4567890123456789012345678901234567890123456789012345678901234567
  0  ................................................................
  1  ................................................................
  2  ................................................................
  3  ................................................................
  4  ................................................................
  5  ................................................................
  6  ................................................................
  7  ................................................................
  8  ................................................................
  9  ................................................................
 10  ................................................................
 11  ................................................................
 12  f...............................................................
 13  ................................................................
 14  ................................................................
 15  ................................................................
 16  ....h...............................................p.....f.....
 17  ##########.......................................RR===..........
 18  ##########.....t.................................::.............
 19  ##########.....#................########.........::.............
 20  ####################..----------......##.........::.............
 21  ####################..................##.........::.............
 22  #####################.................##..C......::.............
 23  ######################................##########################
 24  ######################.............e..##########################
 25  ################################################################
 26  ################################################################
 27  ################################################################

cols 128-191
       1         1         1         1         1         1         1
     2233333333334444444444555555555566666666667777777777888888888899
     8901234567890123456789012345678901234567890123456789012345678901
  0  ################################################################
  1  ################################################################
  2  ################################################################
  3  ################################################################
  4  ################################################################
  5  ################################################################
  6  ################################################################
  7  ###########################################################.....
  8  ###########################################################.A...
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
 19  ##################..................##############..............
 20  ##################..................##############..............
 21  .....o..o..o..o..o.......e.............o..o..o..o.......RR....RR
 22  .......................####.............................::....::
 23  .......................x..#.............................::....::
 24  ...................w.=.xP.#..h......................C.e.::....::
 25  ####################################--------------##############
 26  ####################################..............##############
 27  ####################################..............##############

cols 192-255
             2         2         2         2         2         2
     9999999900000000001111111111222222222233333333334444444444555555
     2345678901234567890123456789012345678901234567890123456789012345
  0  ####..................................................##########
  1  ####..................................................##########
  2  ####..................................................##########
  3  ####..................................................##########
  4  ####..................................................##########
  5  ####.......................................................o..o.
  6  ####............................................................
  7  ................................................................
  8  ................................................................
  9  ####...............................................t............
 10  ####........................................C...w..#............
 11  ####.....................................###############--------
 12  ####.....................f...............###############^^^^^^^^
 13  ####........................RR##################################
 14  ####........................::......############################
 15  ####........................::......############################
 16  ####........................::......############################
 17  ####........................::......############################
 18  ####...................h....::...p..############################
 19  ............RR##################################################
 20  ............::......############################################
 21  ............::......############################################
 22  ............::......############################################
 23  ............::......############################################
 24  ............::...e..############################################
 25  ################################################################
 26  ################################################################
 27  ################################################################

cols 256-319
         2         2         2         2         3         3
     5555666666666677777777778888888888999999999900000000001111111111
     6789012345678901234567890123456789012345678901234567890123456789
  0  ########........................................################
  1  ########.........L..............................################
  2  ########........==..............................#..............#
  3  ########........................................#..............#
  4  ########......RR................................#..............#
  5  .o..o.........::................................#..............#
  6  ..............::.............f..................#..............#
  7  ..........RR..::..RR............................#..............#
  8  ..........::..::..::............................D..............#
  9  ..........::..::..::............................D..............#
 10  ..........::..::..::...................E...P....D..........B...#
 11  ------################--------------############################
 12  ^^^^^^################^^^^^^^^^^^^^^############################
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

Global tile rectangles `[col, row, w, h, char]`, applied in order over a solid 320×28 mass (rectangle 1). Markers are stamped next, then `BOSS_ROOM` at col 304, rows 0–13, the same 14-row chunk the old 14-row stages use. Rows 14–27 of cols 304–319 stay solid. Metadata cells (ledges, seal) are authored as `.`.

| # | Rect `[col, row, w, h, char]` | Purpose |
| --- | --- | --- |
| 1 | [0,0,320,28,'#'] | Solid mass |
| 2 | [0,0,42,11,'.'] | Quarry Rim sky (map left edge is the west wall) |
| 3 | [9,11,4,2,'.'] | Rim dip: ledge row 11 (metadata) over a 1-row dry dip, floor row 13 |
| 4 | [20,0,12,5,'#'] | Rim crag overhang (hangs from the map top; underside y80) |
| 5 | [30,7,2,1,'='] | Crag shelf (1-row, top y112), boulder-step lesson reward |
| 6 | [42,0,2,25,'.'] | The Fault: 2-tile crack from the rim to floor row 25 |
| 7 | [38,23,4,2,'.'] | Drift tunnel from the crack bottom west (2 rows) |
| 8 | [24,19,14,6,'.'] | Boulder chamber (ceiling y304, floor row 25) |
| 9 | [30,16,2,3,'.'] | Boulder chimney (rows 16-18) |
| 10 | [12,14,20,2,'.'] | Heart gallery (rows 14-15, floor row 16), painted as ground |
| 11 | [44,0,14,14,'.'] | Bench 1 sky (floor row 14) |
| 12 | [58,0,16,17,'.'] | Bench 2 sky (floor row 17) |
| 13 | [74,0,30,19,'.'] | Bench 3 sky (rows 0-18) |
| 14 | [74,19,10,1,'.'] | Bench 3 west air row 19 (floor row 20) |
| 15 | [79,19,1,1,'#'] | Bench 3 turret perch |
| 16 | [84,19,12,6,'.'] | Gully (rows 20-24, floor row 25); bridge ledges row 20 cols 86-95 (metadata) |
| 17 | [84,22,1,3,'#'] | Gully recovery step 2 (top y352) |
| 18 | [85,23,1,2,'#'] | Gully recovery step 1 (top y368) |
| 19 | [96,20,6,5,'.'] | Recess under the east lip (lip = row 19 cols 96-101) |
| 20 | [104,0,24,23,'.'] | Pit floor sky (floor row 23) |
| 21 | [115,17,3,1,'='] | Ram A supply lip (1-row, top y272) |
| 22 | [128,21,50,4,'.'] | Mine drift, cache gallery and shaft gallery (ceiling y336, floor row 25) |
| 23 | [164,25,14,3,'.'] | Winze shaft open to the map bottom; ledge row 25 (metadata) |
| 24 | [146,19,18,2,'.'] | Cache gallery headroom (ceiling y304) |
| 25 | [149,24,1,1,'='] | Ore crate step (top y384) |
| 26 | [151,22,4,3,'#'] | Ore bin (top y352) |
| 27 | [152,23,2,2,'.'] | Ore bin cache room |
| 28 | [151,23,1,2,'.'] | Ore bin seal cells (cracked sandstone, metadata) |
| 29 | [178,19,18,6,'.'] | Ram gallery (ceiling y304) |
| 30 | [187,7,9,2,'.'] | Lamp cave in the mountain face (rows 7-8, floor row 9), mouth at col 195 |
| 31 | [196,0,10,25,'.'] | Deep Cut sky down to T0 floor row 25 |
| 32 | [206,0,16,19,'.'] | Sky above tier 1 (floor row 19) |
| 33 | [206,20,6,5,'.'] | Recess under lip 1 (lip = row 19 cols 206-211) |
| 34 | [222,0,11,13,'.'] | Sky above tier 2 (floor row 13) |
| 35 | [222,14,6,5,'.'] | Recess under lip 2 (lip = row 13 cols 222-227) |
| 36 | [233,0,71,11,'.'] | Far rim sky, finale and approach (floor row 11) |
| 37 | [246,0,18,5,'#'] | Finale crag overhang (underside y80) |
| 38 | [248,11,14,1,'.'] | Crater A ledge row (metadata) |
| 39 | [248,12,14,1,'^'] | Crater A spikes |
| 40 | [243,10,1,1,'#'] | Finale turret perch |
| 41 | [272,2,2,1,'='] | Gantry ledge (1-row, top y32), Extra Life |
| 42 | [278,11,14,1,'.'] | Crater B ledge row (metadata) |
| 43 | [278,12,14,1,'^'] | Crater B spikes |

Painting:
- **Interior back walls** (as `paintFoundryBackWall`): the drift tunnel, boulder chamber, chimney, mine drift, cache gallery, winze gallery, ram gallery, lamp cave, ore bin room and recesses. Open sky shows on the rim, the benches, the pit, the Deep Cut and the far rim.
- **The Fault** shows a dark rock back wall below row 13.
- **Hidden cells:** the heart gallery (cols 12–29, rows 14–15) is painted as ground (`quarryHiddenCells`, like `highwayHiddenCells`). From the boulder chamber floor its corridor would otherwise show along the top edge of the screen. Only the chimney (cols 30–31) reads as a dark crack.

## Markers and permanents

| Col, row | Marker | Note |
| --- | --- | --- |
| 2,10 | `@` | Start |
| 10,12 | `e` | Rim dip, visible under the ledge |
| 15,10 | `w` | Rim Walker |
| 30,6 | `p` | Crag shelf (boulder-step lesson) |
| 36,10 | `h` | Rim Hopper |
| 51,13 | `w` | Bench 1 Walker |
| 64,12 | `f` | Bench 2 Drone |
| 68,16 | `h` | Bench 2 Hopper |
| 79,18 | `t` | Bench 3 Turret on its perch |
| 99,24 | `e` | Gully recess (consolation for a fall) |
| 106,22 | `C` | CP 1, pit floor |
| 116,16 | `p` | Ram A lip (ram-ride lesson) |
| 122,16 | `f` | Pit Drone |
| 147,24 | `w` | Mine Walker after the drift |
| 152,24 | `P` | Ore bin cache (behind the cracked seal) |
| 153,21 | `e` | On the ore bin roof |
| 157,24 | `h` | Mine Hopper past the bin |
| 180,24 | `C` | CP 2, ram gallery |
| 182,24 | `e` | After the shaft |
| 209,24 | `e` | Lip 1 recess |
| 215,18 | `h` | Tier 1 Hopper |
| 217,12 | `f` | Tier 1 Drone (during the ram 2 wait) |
| 225,18 | `p` | Lip 2 recess |
| 236,10 | `C` | CP 3, far rim |
| 240,10 | `w` | Rim Walker |
| 243,9 | `t` | Finale Turret on its perch |
| 273,1 | `L` | Extra Life on the gantry ledge |
| 285,6 | `f` | Crater B Drone |
| 295,10 | `E` | Approach |
| 299,10 | `P` | Approach |

Permanents (not map markers; anchors `(col*16+8, floorRow*16)`):

- `{ id: 'heart-earth', stage: 'earth', kind: 'heart', col: 13, floorRow: 16, clueRect: [30, 16, 2, 3] }` (anchor x216, y256). The clue rect is the chimney.
- `{ id: 'armor-body', stage: 'earth', kind: 'body', col: 188, floorRow: 9, clueRect: [195, 7, 1, 2] }` (anchor x3016, y144). The clue rect is the cave mouth.

`UPGRADE_DATA` in `src/inventory.ts` (168/8 and 232/7) and the [placement registry](../README.md#placement-registry) must be updated to these values when the stage is implemented.

The stage has 14 enemies: 4 Walkers, 4 Drones, 2 Turrets, 4 Hoppers and no Rollers. None stand in the winze, the craters, the ram row, the lift wait or the approach. Every checkpoint has at least 3 clear columns.

## Hazard records

### Crumbling ledges (`collapse`, skin `ledge`, `shake: 30`, respawn 180)

| ID | Rect `[x, y, w, h]` px | Tiles |
| --- | --- | --- |
| `quarry-dip-ledge` | [144,176,64,16] | cols 9–12, row 11 |
| `quarry-gully-ledge-1` | [1376,320,32,16] | cols 86–87, row 20 |
| `quarry-gully-ledge-2` | [1408,320,32,16] | cols 88–89, row 20 |
| `quarry-gully-ledge-3` | [1440,320,32,16] | cols 90–91, row 20 |
| `quarry-gully-ledge-4` | [1472,320,32,16] | cols 92–93, row 20 |
| `quarry-gully-ledge-5` | [1504,320,32,16] | cols 94–95, row 20 |
| `quarry-winze-ledge-1` | [2624,400,32,16] | cols 164–165, row 25 |
| `quarry-winze-ledge-2` | [2656,400,32,16] | cols 166–167, row 25 |
| `quarry-winze-ledge-3` | [2688,400,32,16] | cols 168–169, row 25 |
| `quarry-winze-ledge-4` | [2720,400,32,16] | cols 170–171, row 25 |
| `quarry-winze-ledge-5` | [2752,400,32,16] | cols 172–173, row 25 |
| `quarry-winze-ledge-6` | [2784,400,32,16] | cols 174–175, row 25 |
| `quarry-winze-ledge-7` | [2816,400,32,16] | cols 176–177, row 25 |
| `quarry-crater-a-ledge-1` | [3968,176,32,16] | cols 248–249, row 11 |
| `quarry-crater-a-ledge-2` | [4000,176,32,16] | cols 250–251, row 11 |
| `quarry-crater-a-ledge-3` | [4032,176,32,16] | cols 252–253, row 11 |
| `quarry-crater-a-ledge-4` | [4064,176,32,16] | cols 254–255, row 11 |
| `quarry-crater-a-ledge-5` | [4096,176,32,16] | cols 256–257, row 11 |
| `quarry-crater-a-ledge-6` | [4128,176,32,16] | cols 258–259, row 11 |
| `quarry-crater-a-ledge-7` | [4160,176,32,16] | cols 260–261, row 11 |
| `quarry-crater-b-ledge-1` | [4448,176,32,16] | cols 278–279, row 11 |
| `quarry-crater-b-ledge-2` | [4480,176,32,16] | cols 280–281, row 11 |
| `quarry-crater-b-ledge-3` | [4512,176,32,16] | cols 282–283, row 11 |
| `quarry-crater-b-ledge-4` | [4544,176,32,16] | cols 284–285, row 11 |
| `quarry-crater-b-ledge-5` | [4576,176,32,16] | cols 286–287, row 11 |
| `quarry-crater-b-ledge-6` | [4608,176,32,16] | cols 288–289, row 11 |
| `quarry-crater-b-ledge-7` | [4640,176,32,16] | cols 290–291, row 11 |

### Boulder rams (`crusher`, skin `ram`)

Rect `[x, y, w, h]` px. Travel = h − 48. "Raised / slammed" give the head top y. "Clear" is the gap under the raised head.

| ID | Rect | Tiles | Travel | Raised / slammed top | Clear | Delay | Role |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `quarry-ram-a` | [1808,244,32,124] | cols 113–114 | 76 | 272 / 348 | 76 | 0 | Lesson: pass under; optional ride to the supply lip |
| `quarry-ram-b` | [2944,304,32,96] | cols 184–185 | 48 | 332 / 380 | 48 | 0 | Gallery pair |
| `quarry-ram-c` | [3040,304,32,96] | cols 190–191 | 48 | 332 / 380 | 48 | 90 | Gallery pair |
| `quarry-lift-ram-1` | [3264,276,32,124] | cols 204–205 | 76 | 304 / 380 | 76 | 0 | Main-route lift T0 -> lip 1 (row 19) |
| `quarry-lift-ram-2` | [3520,180,32,124] | cols 220–221 | 76 | 208 / 284 | 76 | 90 | Main-route lift T1 -> lip 2 (row 13) |
| `quarry-gantry-ram-1` | [4256,80,32,96] | cols 266–267 | 48 | 108 / 156 | 48 | 0 | Ram row |
| `quarry-gantry-ram-2` | [4320,32,32,144] | cols 270–271 | 96 | 60 / 156 | 96 | 60 | Ram row; tall, rises beside the Extra Life ledge |
| `quarry-gantry-ram-3` | [4384,80,32,96] | cols 274–275 | 48 | 108 / 156 | 48 | 120 | Ram row |

Timing, using the cycle above (all ticks are cycle ticks after grace plus delay):
- **Passing under.** A ram is safe to walk under from the point in its rise where 26 px of clearance returns until the next slam at 45. That is 103→225 (122 ticks) for travel 76, 115→225 for travel 48, and 98→225 for the tall gantry ram. Crossing a 32 px head takes about 31 ticks at walking speed.
- **Riding a lift.** Board the head during the hold (53–82) or early in the rise. The slammed head top is 20 px above the floor, an easy hop. The rise carries Giga to the lip height at 142. The head then waits until the next slam at tick 45, so there are 82 ticks to step onto the lip. Staying on rides the head back down safely.
- **Lift ram 2** is delayed 90. A rider who steps off lift ram 1 and walks straight over arrives during ram 2's warning, waits about 30 ticks beside it, and hops on after the slam. Waiting on tier 1 is always safe.
- **Ram pair B/C** slam half a cycle apart, 90 ticks. The refuge (cols 186–189) is under neither head.
- **Gantry row** delays 0/60/120 make a slam wave run east every 60 ticks; the refuges (cols 268–269, 272–273) are under no head.

### Tremors (`tremor`, skin `rockfall`, tell 24)

Zone `[x, y, w, h]` px. Each drop is `kind (col, row) @at`, where `at` counts ticks after the 24-tick tell. "Walker" means Giga walking east at 1.5 px/tick from the zone's west edge with no stop. For the chimney she enters from the east.

| ID | Zone | Tell | Drops |
| --- | --- | --- | --- |
| `quarry-rim-tremor` | [272,80,240,96] (cols 17–31, rows 5–10) | 24 | rock (23,5) @0, rock (25,5) @8, boulder (28,5) @16, boulder (28,5) @40 |
| `quarry-chimney-tremor` | [384,304,224,96] (cols 24–37, rows 19–24) | 24 | boulder (30,18) @0, boulder (30,17) @30, boulder (30,16) @60 |
| `quarry-drift-tremor` | [2080,336,256,64] (cols 130–145, rows 21–24) | 24 | rock (133,21) @0, rock (136,21) @16, rock (139,21) @32, rock (142,21) @48, rock (145,21) @64 |
| `quarry-winze-tremor` | [2608,336,240,64] (cols 163–177, rows 21–24) | 24 | rock (167,21) @18, rock (170,21) @50, rock (173,21) @82, rock (176,21) @114 |
| `quarry-crag-tremor` | [3936,80,288,96] (cols 246–263, rows 5–10) | 24 | rock (251,5) @23, rock (254,5) @55, rock (257,5) @87, rock (260,5) @119 |

How each one plays:

| Tremor | Result for a steady walker | Correct response |
| --- | --- | --- |
| `quarry-rim-tremor` | All four drops land ahead of her: rocks at ticks 48 and 56 (12 and 32 px ahead of her box), boulders at 63 and 85. The pillar is complete (cols 28, rows 9–10) by tick 108, when she reaches it. | Harmless lesson. A dash runs into the rocks. |
| `quarry-chimney-tremor` | Boulders land at 50, 80 and 110. A walker heading west is under the second one at tick 80; it shatters on her, 3 damage, and the stack is short. | Stop at the shake, step clear of col 30, and let three boulders stack (rows 22–24). |
| `quarry-drift-tremor` | The wave front runs east at 3 px/tick. The second rock (tick 58, col 136) hits a walker. | Stop at the shake (forced, safe), then walk on while the stones regrow. |
| `quarry-winze-tremor` | Each rock lands 8 ticks after her box clears its lane (ticks 60, 92, 124, 156). Stopping on a ledge is lethal anyway. | Keep moving. Waiting at the rim (col 163, inside the zone) until all rocks have fallen is also safe. |
| `quarry-crag-tremor` | Same pattern over crater A (ticks 71, 103, 135, 167). | Keep moving, or wait at the crater edge for the tremor to pass. |

## Materials

| ID | Kind | Tile rect | Reaction | Result |
| --- | --- | --- | --- | --- |
| `quarry-bin-seal` | cracked (`sandstone` art) | [151,23,1,2] | Charged Buster (level 2) or Quake Driver shatters it; pellets and level-1 charges chip and deflect | Opens the ore bin cache (large energy). Stays open across retry. |

Buster shots ignore ordinary terrain, so a charged shot fired along rows 23–24 from anywhere west in the gallery reaches the seal. The seal faces the slot between the crate and the bin, so the intended shot is from col 150.

## Checkpoints, door and arena

| Item | Position |
| --- | --- |
| Start | col 2, row 10 (x40, y176) |
| CP 1 | col 106, row 22: pit floor, after the bench descent and the gully bridge |
| CP 2 | col 180, row 24: after the winze, before the ram pair |
| CP 3 | col 236, row 10: far rim, after the climb, before crater A |
| Door | col 304, rows 8–10; pre-door retry point x`304*16-40`, y176 |
| Arena | `BOSS_ROOM` at rows 0–13; floor row 11; `bossRoomY` 0 (derived from the door) |

Retry keeps collected supplies and the opened seal, as the current retry contract does for map state. Ram and collapse clocks restart with the world clock and the 60-tick grace. Tremors re-arm and rubble is cleared.

## Secrets (implementer notes; the user wants to discover these in play)

Do not describe these placements to the user in chat.

### The Fault and the boulder chimney: `heart-earth` (pit-wall entrance, signature hazard as route)

- **Clue.** The Fault is a 2-tile crack at the end of the rim (cols 42–43), and the main route jumps it. Painted maintenance rungs run down its west face, an amber lamp hangs at row 13 (inside the view from the rim), and dust drifts up out of it. No spikes show, unlike the stage's lethal places. The crack's bottom (row 25) is far below the rim's view (rows 0–13) and bench 1's view (rows 3–16).
- **Way in.** Drop in and slide down either wall onto the dry crack floor (row 25). A 2-row drift (cols 38–41) leads west into the boulder chamber (cols 24–37, rows 19–24, ceiling y304). Three boulders sit wedged in a crack in the chamber ceiling (the chimney, cols 30–31). Its top opens out of view into the painted-over gallery.
- **Earning it (rockfall as route).** The rim taught that boulders settle into steps.
  - Entering the chamber starts `quarry-chimney-tremor`. Giga has to stop and stand clear of col 30 while three boulders stack into a 48 px pillar (col 30, rows 22–24).
  - From the pillar top (feet y352) a jump reaches feet y298, inside the chimney. Wall kicks between the chimney walls (48 px) climb into the gallery (floor row 16).
  - She walks 17 tiles west to the heart.
  - The pillar lasts 360 ticks. If it crumbles or the stack failed, leave the zone and come back to re-arm the tremor.
- **Why rubble is needed.** The chimney walls end at y304, so a kick needs feet above y324.
  - Floor: a plain jump peaks at feet y346. With one rubble cell it peaks at y330. Neither reaches.
  - Two rubble cells (y314) are enough with kicks, and three (y298) are comfortable.
  - The chamber's end faces (col 23, and col 38 above the drift) are 96 px from the chimney. A kick off them reaches the ceiling far from the chimney and falls back.
  - The physics search confirms this. The heart is unreachable with no rubble or one cell, and reachable with two or three.
- **Exit.** Drop back down the chimney onto the pillar or the floor, walk east, and kick up the Fault (2 tiles wide, both walls continuous) to the rim or bench 1. The physics search confirms escapes from the gallery, the chamber (with and without the pillar) and the crack floor. Nothing can trap Giga: rubble crumbles, and the boulders regrow only after it has gone.
- **Camera.** The heart (col 13) is more than 128 px west of every chamber floor position (x384 and east) and of the pillar. The gallery is painted as ground. The heart appears only after Giga enters the gallery and walks west.
- Needs a positioned stage-check fixture (hazard-route rule):
  - tremor, stack, climb, collect, exit;
  - negatives: walking straight in breaks the stack, and the heart cannot be reached with a single rubble cell.

### The lamp cave: `armor-body` (dash jump and kick climb, found by looking back)

- **Clue.** A mine cable hangs down the mountain face above the ram gallery portal (col 195) with an amber lamp at its lower end (rows 14–16). Both are visible from the Deep Cut floor, where the camera shows rows 14–27. The cable runs up out of view toward a cave mouth at rows 7–8.
- **Way in.** Ride lift ram 1 to the top, or stand on lip 1.
  - Dash-jump west: from the raised head 113 px, from the lip end about 146 px.
  - Catch the mountain face, which ends at y304, so a kick needs feet above y324; a plain jump from the Deep Cut floor peaks at y346.
  - Kick-climb about 160 px up the face into the cave.
  - The capsule is at the back of the cave (col 188). The physics search finds the cave only with a dash and kicks, never from the Deep Cut floor or with plain jumps.
- **Camera.** From tier 1 the face is outside the horizontal view (the view's left edge is at x3162 or more, the face at x3136). From the raised lift head only the mouth's edge can show. From the floor the cave is above the view. The capsule (x3006–3026) shows only once Giga is on the face.
- **Exit.** Drop out of the mouth down the face onto the dry Deep Cut floor (row 25).
- **Variant.** A player who comes back from the far rim can drop to tier 1 and do the same dash from lip 1 without riding the ram. The skill requirement is unchanged.
- Needs a stage-check fixture: dash jump, climb, collect, drop out; a negative showing a walking jump from the head falls short of the face.

### The gantry ledge: Extra Life (ram as route, teased)

- **Tease.** The Extra Life sits on a 2-tile ledge 144 px above the far rim (cols 272–273, top y32). It is in plain view from the rest floor and the ram row.
- **Way in.** Ride the tall middle gantry ram (travel 96) to its raised top (y60) and hop east onto the ledge (28 px). The short rams beside it rise only to y108. From there a jump and a kick off the ledge's end face also reach it, which is still ram riding. Plain jumps from the rim cannot reach it. Boarding the tall ram means standing in the ram row while the wave slams its neighbors: the risk is a pin, not a hard jump.
- **Exit.** Drop into the refuge under the ledge (cols 272–273, under no head).

### Ore bin: large energy (cracked sandstone, base kit)

The ore bin's west face shows a split sandstone seal (col 151, rows 23–24). Giga steps up the crate, drops into the slot (col 150) and fires a full charge. A small health on the bin roof rewards the 48 px climb or a kick off the bin face.

### Lesson rewards

- **Crag shelf (small energy).** Intended route: the two-boulder pillar. A wall kick off the shelf's own end face also reaches it, because the shelf is only 64 px above the rim; experts may take it that way.
- **Ram A lip (small energy).** Intended route: a ram ride. Experts can also reach it with a dash jump and kicks off the mountain face or the bench 3 face. Both rewards are reachable and pay off either way.

## Reachability audit

Every ledge, block and wall face, assuming run, jump, dash jump and wall kicks from the start.

Measurements, simulated with the player constants:
- Full jump: 54 px.
- Walking jump: 62 px.
- Dash jump: about 145 px of travel, plus up to 13 px of box overhang.
- A face (any height, including a 1-row lip) is kickable while Giga's feet are in [top+6, bottom+20).
- One kick adds about 50 px.

| Place | Reachable how | Result |
| --- | --- | --- |
| Rim road and dip | Walk; the dip by standing on the ledge | Small health in the dip; 32 px climb out |
| Rim crag faces (cols 20 and 31, underside y80) | Kick contact needs feet above y100: from the rim no; from the shelf or pillar yes | Climbs to the solid map top: gives and crosses nothing |
| Crag shelf (y112) | Two-boulder pillar (intended), one-boulder step (a 48 px jump), or a kick off its end face | Small energy |
| The Fault walls (cols 41 and 44) | Slide down, kick up | Heart route; exits to the rim or bench 1 |
| Boulder chamber, chimney, gallery | See the heart secret | Heart; rubble required |
| Bench faces (cols 57, 73) | Kicks | Lead back up one bench; nothing else |
| Bench 3 turret perch (1 tile) | Jump | Turret stands there; nothing else |
| Gully floor and recess (row 25) | Fall from the bridge | Small health in the recess; walk back up the two-step stair |
| Gully east lip (row 19, bottom y320) | From the bridge (16 px step); from the gully floor kick contact needs feet above y340 against a y346 peak | Bridge required (search: unreachable without ledges) |
| Recess back wall under the east lip (col 102) | Kicks | Bonks the lip (6 tiles); sealed |
| Bench 3 east face (col 103) | Kicks from the pit floor | Leads back to bench 3 |
| Ram A lip (y272) | Ram ride (intended); dash and kicks off the mountain face or bench 3 face | Small energy |
| Mountain west face (col 128, to the map top) | Kicks from the pit floor | Gives and crosses nothing; also the expert route to the ram A lip |
| Drift and gallery ceiling steps (2-row hanging faces at cols 145/146, 163/164, 177/178) | Kick contact from the floor | Lead to the ceiling only; nothing |
| Ore crate, bin roof (y352) | Step, 48 px jump or a kick | Small health on the roof |
| Bin cache room | Only through the shattered seal | Large energy |
| Winze (224 px) | Over the ~158 px dash limit; kicking the shaft's far wall needs feet above y468, beyond a dash jump's reach (search: unreachable without ledges) | Requires the ledges |
| Ram gallery heads (raised top y332) | Ride or jump | Nothing above (ceiling y304); no skip |
| Mountain east face (col 195, y0–304) | Dash jump from lift ram 1's raised head or lip 1, then kicks | Body armor cave; the face above the cave reaches only the map top |
| Lip 1 (row 19, top y304) | Lift ram 1. From the Deep Cut floor kick contact needs feet above y340 against a y346 peak | Ram required (search: tier 1 unreachable without rams) |
| Lip 1 recess and back wall (col 212) | Walk in; kicks bonk the lip | Small health; sealed |
| Lip 2 (row 13, top y208) and its recess | Lift ram 2; same margins as lip 1 | Ram required (search: tier 2 unreachable from tier 1 without rams); small energy in the recess |
| Far rim face (col 233, rows 11–12) | 32 px step from tier 2 | Route |
| Finale turret perch (1 tile) | Jump | Turret; nothing else |
| Finale crag faces (cols 246, 263; underside y80) | Kick contact needs feet above y100; the rim peak is y122 | Unreachable |
| Crater A, crater B (224 px each) | Over the dash limit; a kick off the far face would have Giga in the spikes (search: unreachable without ledges) | Requires the ledges |
| Gantry rams' raised tops | Ride | Only the tall one (or a kick off the ledge's end face from a short one) reaches the ledge |
| Gantry ledge (y32) | Tall ram ride | Extra Life |
| Arena west wall (col 304, rows 0–7) | Kicks from the approach | Map top; nothing |

No reachable place is empty. The only unreachable interiors are the arena (until the door), the bin room (until the seal breaks) and the heart gallery (until rubble).

## Skip analysis and planned negative checks

| Challenge | Skip attempt | Why it fails | Planned negative check |
| --- | --- | --- | --- |
| Gully bridge | Dash jump from col 83 to the east lip | 192 px span against about 158 + 15 px of dash-jump-plus-kick reach. A 10-tile first draft failed here and was widened. | Dash jump from the bench 3 edge falls into the gully |
| Gully bridge | Drop in, kick the far side | East lip is 96 px above the gully floor; the recess back wall bonks the lip | Kick climb from the gully floor never reaches row 19 |
| Winze | Dash jump; or fall in near the east wall and kick out | 224 px span; the shaft's east wall is too far for any dash arc before Giga falls below the map | Dash jump from col 163 dies |
| Lift ram 1 / 2 | Jump and kick off the lip end | Lips sit 96 px above their floors (contact needs feet above y340 / y244 against peaks of y346 / y250) | Without rams, tier 1 and tier 2 cannot be reached |
| Lift rams | Kick up the recess back walls | 6-tile lips | Kick climb in each recess stops under the lip |
| Craters A / B | Dash jump | 224 px span; the far face is 1 row tall over spikes | Dash jump from the crater edge dies |
| Ram pair, gantry row | None possible | The floor is the only path (ceiling y304 in the gallery) | Standing under a slamming head is lethal; standing in a refuge is safe |
| Heart | Climb into the chimney without rubble | See the heart secret | No rubble or one rubble cell: the heart is unreachable |
| Body armor | Reach the face from the Deep Cut floor | Face bottom y304, floor peak y346 | Plain jumps never touch the face; a walking jump from the head falls short |
| Extra Life | Jump from the rim | 144 px | Plain and dash jumps from the rim never reach the ledge |

**Boots (Sky Turbine).** An air dash adds about 56 px, so a dash jump plus an air dash covers about 200 px. That clears the 192 px gully bridge. It makes the 224 px winze and craters marginal: with box overhang and a kick off the far face, it may reach. It adds no height, so the ram lifts, the chimney and the cave are unaffected. This is accepted as a movement-armor perk, as on Storm Reactor. If the user wants the lethal crossings unskippable even with Boots, widen the winze and both craters to 16 tiles (eight ledges each).

**Helmet (Ram Crest).** It shatters falling rocks and boulders on contact. Under the chimney this breaks the stack if Giga stands in the lane, so the requirement still holds. There are no brittle ceilings in this stage.

**Body (Anchor Plating, this stage's own armor).** Rocks and edge slams drop from 3 to 2 damage. Walker and Turret shots of 2 become 1 with no knockback, which makes the crater crossings safer on a revisit. Lethal pins, spikes and the winze stay lethal.

## Camera audit plan (capture before handover)

| Giga stands at | Must see | Must not see |
| --- | --- | --- |
| Rim east end (col 40, feet y176) | The Fault opening, rungs and amber lamp (row 13) | The crack bottom, the drift, the chamber, the gallery |
| Bench 1 (col 45, feet y224) | The Fault down to row 16 | The crack bottom; the gallery (lateral) |
| Crack floor (col 42, feet y400) | The drift opening west | The heart |
| Chamber east end (col 36) and west end (col 24) | The chimney with three wedged boulders (rows 16–18) | The heart (col 13); the gallery corridor (painted as ground) |
| Pillar top (col 30, feet y352) | The chimney walls | The heart |
| Deep Cut floor (col 198, feet y400) | The cable and lamp on the face above the portal | The cave (rows 7–8) |
| Lift ram 1 raised (col 204, feet y304) and lip 1 | Tier 1, lift ram 2 | The capsule (col 188) |
| Rest floor (col 265, feet y176) | The gantry ledge with the Extra Life | — |
| Bench 3 west (col 83) | The bridge and the gully mouth | (gully floor is a dry blind drop) |
| Winze rim (col 163, feet y400) | The shaft open to the map bottom, the ledges, the hanging rocks | — |
| Crater A edge (col 247) | The spikes under the ledges, the hanging rocks | — |

Also check that:
- interior back walls fill every carved interior;
- the sky shows only outdoors;
- the heart gallery never shows through its ground paint;
- the hanging stones and the dust lanes are readable against the earth palette.

## Seismic Rhino

The fight is kept from the [previous page's encounter](06-seismic-quarry.md#seismic-rhino-encounter). Seismic Rhino has 28 HP and contact damage 4. Tidal Burst and Blaze Arc are equal weaknesses: 4 damage and a 30-tick stun that cancels the current attack. The reward is Quake Driver. It uses a shuffled three-attack bag:

| Attack | Behavior |
| --- | --- |
| Horn charge | 32-tick flare, then a charge at 3 px/tick; 48-tick exposed recovery |
| Seismic stomp | 30-tick crouch, jump, two ground waves at 2.4 px/tick on landing |
| Rockfall | 30-tick warning, three rocks at fixed lanes; a fourth below 14 HP |

The arena sits in the top band (`bossRoomY` 0). The old page's ROOM() numbers (left 4880, right 5104, floor 176, top 32) apply unchanged.

Adjustments:
- Draw the Rockfall warning in the stage's tremor language (screen shake and dust lanes), so the boss reuses what the stage taught.
- Recheck the numbers against the decided Body armor (halved damage) and the Arms breaker shot (4 to bosses, unchanged).
- **No Rhino constructor exists:** `BOSS_TYPES` has no `rhino` entry, only the display registration in `src/boss-registry.ts`. The boss class is runtime work.

## Art and audio

- **Theme.** The `earth` theme exists only as an expansion palette with shape-drawn layers (`src/themes.ts`). It needs the full [art direction](../../../architecture/art-direction.md) pass, using the stage-art skill, before acceptance:
  - stratified ochre and umber strata, sandstone terrain with a bench-edge cap;
  - timber props in interiors;
  - a rim sky over the far quarry wall and a mine back wall.
- **Mechanic art:**
  - hanging rocks and wedged boulders, dust lanes and screen-shake dust;
  - rubble cells with crack stages;
  - the `ledge` slab and rock debris;
  - the `ram` head and guide frame, with the shared shadow tell;
  - sandstone cracked seal.
- **Clue dressing:** rungs and an amber lamp in the Fault, the cable and lamp on the mountain face, the ore bin and crate, the gantry frame.
- **Audio:**
  - a tremor rumble (tell), rock impact, boulder settle thud, rubble crumble;
  - ledge crumble (a rock variant of `crumble`), ram slam (reuse the crusher slam, heavier variant).
  - Music stays `earth`.

## Runtime work this design needs

None of this exists today:

1. `tremor` gimmick kind in `src/world.ts`:
   - validation, triggered state, tell, drops, re-arm and reset;
   - falling rock and boulder actors (generalizing `Icicle` as the rework's `faller`);
   - the `T_RUBBLE` tile with lifetime, crumble and shatter;
   - "never form on an actor".
   - Types in `src/types/*.d.ts`, art in `src/world-art.ts`, sounds in `src/audio.ts`.
2. Skins: `WORLD_SKINS.crusher.earth = 'ram'`, `WORLD_SKINS.collapse.earth = 'ledge'`, with art and debris; earth art for cracked sandstone.
3. Stage content: `quarryRects`, `quarryMarkers`, `quarryChunks()` (like `stormChunks`, with `BOSS_ROOM` at rows 0–13), `LEVEL_DATA.earth` gimmicks, materials and permanents, `quarryHiddenCells` in `loadLevel`'s hidden-cell switch, and an interior back-wall painter.
4. `UPGRADE_DATA` coordinates for `heart-earth` and `armor-body`, and the README placement registry.
5. Seismic Rhino boss class and registration.
6. A `tools/check-quarry.cjs` route check with:
   - the whole route without enemies and the seeded Buster baseline through Rhino;
   - each secret in and out;
   - the negatives above;
   - recovery: gully walk-back, missed lifts, crumbled pillar;
   - all checkpoint retries;
   - `tools/check-vertical.cjs` for the 28-row camera.

Following the stored user preference, hazard runtime changes (item 1 and the skins) should go to a Sonnet agent, while the layout stays with the stage designer.

## Verification of this design

Design-time evidence only, not runtime checks. A scratch Python script authored the map as the rectangles and markers above, then checked it:

- **Static checks:**
  - every row is 320 cells and there are 28 rows;
  - every marker sits on an air cell;
  - every metadata cell is air in the authored map;
  - every lip and shelf meets the 90 px rule where a ram or rubble is required.
- **A reachability search** replicating `Player.update`:
  - constants: walk, dash, jump, gravity, fall cap, wall slide, kick and kick lock, jump-release cap;
  - tile collision as `moveX`/`moveY` and the two wall probes;
  - ram heads as solid boxes at their raised and slammed positions, with ride edges between them;
  - a finite family of inputs: walking jumps, dash jumps, delayed drifts, short hops, wall climbs, and kick-aways with and without dash.

Results:
- With run, plain jumps and ram rides only, the door is reachable, along with the Extra Life, the ram A lip and every supply except three: the crag shelf (reached with the boulder pillar, which the search confirms with plain jumps), the dip health (the search models ledges as solid) and the bin cache (needs the charged shot). Neither permanent is reachable this way.
- With dash and kicks the body armor is reachable; with rubble the heart is too.
- Without rams, the climb stops at the Deep Cut floor. Without ledges, the gully, winze and both craters stop progress.
- Escapes from the crack, gallery, chamber, gully, recesses and cave all return to the route. The gully and recesses do so with plain jumps.

The search under-approximates an expert, because its input family is finite. "Unreachable" results are evidence backed by the analytic margins quoted above, not proof. They must be confirmed with real-input route checks once the stage exists. Controller feel, readability and fun need the user's playtest.

## Implementation notes (2026-10-07)

Authored from the rectangle, marker and record tables above; the grid on this page was compared cell by cell against the authored map (one difference, below).

### Deviations from the design

| Change | Why |
| --- | --- |
| `quarry-winze-tremor` drops release at 28/60/92/124 (design 18/50/82/114) and `quarry-crag-tremor` at 33/65/97/129 (design 23/55/87/119). | The design timed a walker starting inside the zone, but the tremor fires when her box first touches the zone edge, about 9 ticks earlier. With the design values the first rock fell on a steady walker (3 damage, a hurt stall, then the ledge fell). With +10 each rock lands 8 ticks after her box clears its lane, which is what the page intended. A dash outruns the rocks entirely, a stop at a crater edge is still safe. |
| The CP 2 supply `e` is at (183,24), not (182,24). | The page requires three clear columns at every checkpoint and `check-stages.cjs` enforces it; (182,24) was the third column. |
| A tremor's trigger zone is the record's `rect` (world px); drops may hang outside it (the chimney stones are above the zone). | Reuses the gimmick rectangle validation; the page called the field `zone`. |
| `Icicle` is not generalized. Falling rocks and boulders are a separate `TremorStone` actor; the shared piece is the `faller` entity flag and the Icicle's fall constants. | Folding the Icicle in would risk Glacier and Highway for no gameplay gain; the hazards rework's `faller` can absorb it later. |
| The heart gallery is in the hidden-cell list, so the automatic fake-wall cover also hides Giga and the Heart while she is inside it. | `quarryHiddenCells` follows the Highway and Storm convention exactly. The page's camera note ("the heart appears after Giga enters the gallery") is not true while the cover is drawn; whether to exempt this room is an art and design decision for review. |

### Verified by real input
- Whole route, enemy-isolated and with all 14 actual enemies defeated, seeds 2026, 1 and 7, no damage on the baseline Buster Giga; then the door, Rhino and reward.
- Main-route contracts: the rim dip drops a walker 32 px and a hop leaves it; the pillar is a 32 px step; the Fault is a hop; the gully is a 32 px hop onto five ledges walked without stopping; the drift tremor is waited out at its shake; the crate then the bin roof (a 48 px rise from the floor is also possible); the winze and both craters are crossed by a steady walk under their rocks; ram pairs and the ram row are passed at rest from a refuge; both lifts are ridden and stepped off at the top.
- Secrets: crag shelf and Heart via the rubble pillar, dip supply, bin seal by a full charge, ram A lip, Extra Life by the tall gantry ram, body armor by a dash jump from the raised head and a kick climb, each with its way out; Heart and armor persist across save and reload.
- Negatives that must fail do: dash jumps over the winze and both craters die; the gully cannot be crossed or climbed by dash jumps, kick policies or shaft climbs; neither lift tier is reachable without its ram; the chimney cannot be climbed from 0 or 1 rubble cells; the face cannot be reached from the Deep Cut floor or by a walking jump from the head; nothing from the rim reaches the Extra Life ledge without rams.

### Limits and open items
- Two rubble cells: the page says they are enough with kicks; none of the scripted policies (nudge-and-kick, alternating shaft climbs, single-wall kicks) reached the gallery from two cells, only from three. The check asserts the negatives for 0 and 1 cells and the positive for 3.
- Climbing onto the three-cell pillar from the floor is a 48 px rise: it works from the adjacent column with steering delayed until the apex.
- Earth art pass (2026-10-07, awaiting the owner's review; [art direction](../../../architecture/art-direction.md#seismic-quarry)): stratified sandstone terrain under a gravel bench cap, timber trestles for the alternate tiles (crag shelf, ram A lip, ore crate, gantry ledge), drill-steel spikes, a dusk sky over a terraced far wall and the mine plant, rock and timbered mine back walls, the mechanic skins and the Seismic Rhino poses and portrait. Clue dressing as listed under Secrets: iron rungs down the Fault's west face (rows 11-24) with the amber lamp at row 13, a mine cable clamped to the mountain face at col 196 from the cave mouth down to an amber lamp at row 15, the ore bin as a strapped timber box around the seal with the crate as a trestle, and a timber gantry frame over the ram row. Art-only data changes: the Fault's back wall starts at row 14 (rows 11-13 are open to bench 1, so the lamp hangs over the crack's mouth), the chimney's back wall continues up through rows 14-15 at cols 30-31 (that air was outside the hidden gallery rect and showed the sky), and the wall is painted behind winze ledge cells. Camera audit, art side: the hanging stones, chocks and dust lanes read against the sky, the crag and the mine wall in posed captures; the sky shows only outdoors; the heart gallery stays painted as ground.
- The gantry ledge's Extra Life sits under the gantry head beam; the frame is behind actors and darker than terrain caps, but the owner should confirm the ledge still reads as the destination of the tall ram.
- New sounds (`rumble`, `rockhit`, `settle`, `rubble`, `ledgefall`) were reviewed in code only; nothing was listened to.
- Boots, Helmet and Body behavior on the lethal crossings is as designed but only Body (damage halving) and Helmet (rock shatter) are covered by checks; the Boots air-dash margin over the gully, winze and craters was not tested.
- Controller feel, readability under the camera, the camera audit table and fun need the user's playtest.
