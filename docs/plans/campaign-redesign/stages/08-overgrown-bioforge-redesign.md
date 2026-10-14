# Overgrown Bioforge: redesign layout

Status: **implemented in the working tree (2026-10-08); awaiting playtest.** The map, records, triggered snappers, brambles, caps and updrafts are in `src/levels.ts` and `src/world.ts`; the Verdant Hornet is `src/hornet.ts`; the runtime art is `src/bioforge-art.ts`, `src/bioforge-rooms.ts` and `src/bioforge-hazards.ts` with the owner-approved v3 palette. Verified by `tools/check-bioforge.cjs` (structure, real-input route with and without enemies, door to Hive Needle, secrets, negatives, recovery and retries, hazard runtime), `tools/check-hornet.cjs`, the nature entry of `tools/check-stages.cjs`, and `tools/check-all.cjs` (20/20). Not done: the hidden-room reveal (engine item 4; the crown room stays behind fake walls), camera-audit captures in the browser, and the owner's playtest. Where the route check measured a different value from the static simulation, the text below gives the measured one. This page replaces the twenty-screen 14-row manifest in the [previous Overgrown Bioforge page](08-overgrown-bioforge.md) with a 320×28 layout. It keeps that page's identity (stage ID `nature`, the Verdant Hornet, the Hive Needle reward, the `nature` theme and music key) and its Hornet encounter contract, with the changes listed under [Verdant Hornet](#verdant-hornet). Its routes, gated chambers, thorn shutters and conveyors are superseded. Several mechanics used here do not exist yet; they are marked **new** and listed under [engine work required](#engine-work-required). Return to the [campaign plan](../README.md).

The layout was authored as rectangles and markers in a scratch Python script, and the grid below was generated from it. The script checked row widths, marker support, checkpoint sanctuaries (three clear columns, no hazard in the two rows above), that every material cell is air in the authored map and that every fungus cap stands on solid cells. It simulated the key moves with the player constants from `src/player.ts` (`JUMPV −5.2`, `GRAV 0.25`, `MAXFALL 5.5`, `WALK 1.5`, `DASH 3.5`, `KICKV −5.0`, `WALLSLIDE 1.1`, the jump-release cut at −1.2, the 7-tick kick lock), the force constants from `src/world.ts` (`FORCE_LIFT 0.6`, rise cap −2.8) and the spring-vent speeds (−7.5, −9.0 held, release cut suppressed while rising). The wall probe matches the code: `solidAt` at y+6 and y+h−6, so **any solid cell, even a one-tile lip, is kickable** while Nova's feet are within about [top+6, bottom+20) of it. A randomized input search (thousands of jump, dash, direction and kick sequences per target) was run against every main-route challenge and sealed area with that probe, and a scripted bot walked the whole main route with plain jumps only. **These are static simulations, not route checks with real input.** Enemies, knockback, the Boots air dash and the Helmet ram (except where stated) are not modelled.

## Identity

| Field | Value |
| --- | --- |
| Stage ID / name | `nature` / OVERGROWN BIOFORGE |
| Theme / music / boss | `nature` / `nature` / `hornet` (VERDANT HORNET) |
| Clear | Sets the `hornet` master flag; reward Hive Needle (weapon 7) |
| Size | 320×28 tiles, carved from a solid mass by `bioforgeRects` / `bioforgeMarkers` (proposed names); `BOSS_ROOM` copied at rows 6–19, so `bossRoomY` is 96 |
| Floors | Greenhouse Atrium, Vine Scaffold, grow chamber, approach and arena: row 17 (y272). Canopy: row 7 (y112). Root Well and Pollination Engine floor W: row 19 (y304). Engine catwalk: row 13 (y208). Root Cellar: row 25 (y400). Crown room: row 5 (y80) |
| Shape | **Swing (one full wave).** The run starts in the middle band, climbs into the canopy under the glass roof, plunges through the whole map into the root cellar and climbs back to the middle band, where the arena waits |
| Signature hazard | Strike zone, `snapper` skin, **triggered** (**new** trigger mode): a thorn snapper that bites when Nova comes near |
| Also featured | Fungus caps (bounce pad, `fungus` skin, **new** skin); spore updrafts (force zone, `spore` skin, **new** skin). Thorn beds (spike tiles) are the only lethal surface |
| Materials | Bramble (**new**: Blaze burns it, Gale cuts it, a snapper's bite chews it). Brittle block (exists; Helmet Ram Crest) in the helmet's proving ground |
| Permanents | `heart-nature` (col 173, floor row 19) and `armor-helmet` (col 15, floor row 5). Both coordinates replace the registry values (152/8 and 232/7) |
| Other rewards | One Extra Life (crown loft, Ram Crest proving ground) and supplies |

## Design rules for this stage

- Main route: run, jump and the Nova Buster only. No dash, wall kick, special weapon or armor is ever required. A scripted bot crossed the whole map with plain jumps, the lifts and the caps (see [verification](#verification-of-this-design)).
- No weapon-keyed doors or controls. Snappers chew brambles, so the one bramble on the main route (the doorway hedge) is cleared by the stage's own hazard. The heart's bramble plug is also chewed by a snapper; Blaze or Gale is an optional shortcut, not the key.
- The stage's verb is **baiting**. A snapper bites 18 ticks after Nova enters its reach, then rests for 72. Rushing in gets her bitten; stepping in and back out makes it bite the air, and the rest is the window to pass. Caps and updrafts add the second verb: **how high**.
- **Shape: swing.** Middle band (atrium, row 17) → top (canopy, row 7) → bottom (roots, row 25) → middle band (engine and arena, row 17). The other stages:
  - Highway is deck → street → deck and the Foundry high → low → high; the Quarry is a valley (rim, gradual descent, climb out to the top).
  - Glacier descends to a bottom arena; Storm Reactor is low → high → low; Sky Turbine ascends from the map bottom to its crown.
  - Tidal Aqueduct is a sawtooth (high, low, high, low, high, low).
  - None starts and ends in the middle band or visits both the top and the bottom of the map, and no earlier arena sits in the middle band (`bossRoomY` 96; others use 0 or 224).
- Lethal falls only into visible thorn beds: 32 px under the three canopy thorn gaps and in the engine's thorn pit. Every blind drop lands on safe floor: the grow chamber under the canopy gaps (a fall costs a walk back to the scaffold lift), the Root Well floor and the Plunge floor.
- Turrets stand on a one-tile perch.
- Snapper teach order: harmless (atrium A snaps ahead of a walker) → forced but safe (doorway B, 3 damage, chews the hedge) → costs progress (canopy C bites the landing of a gap; a bite drops Nova into the grow chamber) → lethal (D and the D2/D3 pair over thorn beds) → in tight tunnels (E/F with a Crawler, the heart tunnel) → combined with a Bomber (catwalk G) → as a tool (the hedge on the main route, the heart's plug).
- Fungus cap teach order: harmless (atrium C0 to an optional shelf) → forced, a miss costs a re-lift (scaffold C1) → lethal (engine island C3 over the thorn pit) → hidden route (C0 held, the helmet) → proving ground (crown C2 with the Helmet).
- Spore updraft teach order: always-on lift (scaffold U1) → timed lift, a miss means waiting (root hall U2) → hidden route (crown U0).
- The held-bounce lesson (C1 shelf) and the updraft lesson (U1) both come **after** the atrium, whose spore funnel the player passed on the way in. The helmet is found by going back with what the scaffold taught.

## Mechanics as used here

### Thorn snapper (strike zone, triggered, `snapper` skin; new)

Record: `{ id, kind: 'strike', mode: 'trigger', skin: 'snapper', rect: [x, y, w, h], trigger: [x, y, w, h], tell: 18, active: 10, rest: 72, pushDir? }` in world px.

- States: **armed** → (Nova's box overlaps `trigger`) **tell** 18 ticks (the pod rattles open, buds glow, a rising chirp) → **active** 10 ticks (the jaws snap across `rect`) → **rest** 72 ticks (jaws closed, wilted) → armed. Only Nova triggers it. The tell (18) is longer than the active window (10), per the hazards rework.
- Bite: the **whole `rect`** is the damage area (today's timed `strike` beam uses a fixed 8 px width). While active it deals 3 to Nova and pushes her out at 4 px/tick on every overlapping tick, including while invulnerable (`pushDir`, else away from the rect's centre). It deals 3 to regular enemies in the rect, and on its first active tick it removes every bramble cell it overlaps.
- Reset: retry, respawn and the record's trigger and bite area leaving the screen return it to armed.
- Timing used for every placement: a steady walker that enters a trigger zone ending 48 px or more before the bite reaches the bite after it has snapped (atrium A: arrives at tick 32). With the zone 32 px or less ahead, a walker is inside the bite at ticks 18–27 and is bitten. Every forced snapper needs at least 22 ticks for a dash to clear its bite from the trigger edge, so a rush is bitten (simulated, see [skip analysis](#skip-analysis-and-planned-negative-checks)).
- Baiting: step into the trigger zone, step back out of the bite, wait for the snap, cross during the 72-tick rest. Every crossing below takes 52–63 ticks from the waiting spot. Once Nova has left a trigger zone the snapper stays armed and harmless until she enters it again.

### Fungus caps (bounce pad, `fungus` skin; skin new, mechanic exists)

Existing `bounce` behavior: the pad is ordinary solid map cells; Nova resting on its top is launched at vy −7.5, or −9.0 if jump is held on the contact tick; the release cut is suppressed while she rises; enemies are launched at −7.5.

| Launch | Rise above the pad top | Ticks to apex | Horizontal drift at walk speed |
| --- | --- | --- | --- |
| Plain | 108.75 px | 29 | about 58 px before falling back 12 px |
| Held | 157.5 px | 35 | about 75 px |

Tell: a fat spotted cap that squashes and puffs spores after each launch (the existing 4-tick compress), `bounce` cue.

### Spore updrafts (force zone, `spore` skin; skin new, mechanic exists)

Existing `force` behavior with `dir [0, −1]`: −0.6 px/tick per tick while overlapping, rise cap −2.8; timed zones run warning 0–45, active 45–120, off 120–180 after the 60-tick grace and `delay`. With jump released the rider rises about 1.55 px/tick. No scald.

| Zone | Rise | Simulated |
| --- | --- | --- |
| U1 scaffold (always) | floor y272 to float at feet ≈ y188–194 (zone top y192), then step east onto L1 (y208) | 44 ticks from the floor to feet y204, jump released |
| U2 root hall (timed) | floor y400 to feet above y304, then step east onto W | 65 ticks jump released, 38 held: inside one 75-tick active window if Nova is in the column when it opens; otherwise she sinks back and waits |
| U0 crown funnel (timed) | catches a held cap bounce whose head is in the funnel and carries her to its roof (feet y74) | needs the funnel active at the bounce apex |

Tell: puffballs at the zone's foot swell and leak spores during the warning; a dense spore column while active.

### Materials

| ID | Kind | Tile rect | Reaction | Result |
| --- | --- | --- | --- | --- |
| `bioforge-hedge` | bramble (**new**) | [40,14,1,3] | Snapper bite (B), Blaze fireball or flame (burns and spreads to touching bramble cells), Gale blade (cuts one cell per leg); every other shot deflects | Doorway cleared; removed for the loaded map (retry keeps it open) |
| `bioforge-well-plug` | bramble (**new**) | [162,17,1,2] | Same | Opens the heart tunnel; removed for the loaded map |
| `bioforge-crown-brittle-1` | brittle (exists) | [9,2,1,1] | Helmet ram from below | Opens the crown loft |
| `bioforge-crown-brittle-2` | brittle (exists) | [10,2,1,1] | Same | Same. Two 1×1 records, so a ram aligned under one cell costs 1.2 px/tick, not 2.4 |

## Route

| Section | Columns | Floor | Content |
| --- | --- | --- | --- |
| 1 Greenhouse Atrium | 0–41 | 17 | Tall glasshouse hall (ceiling y96). **Snapper lesson (harmless):** A snaps ahead of a walker. Walker. **Cap lesson (harmless):** C0 on a stump bounces Nova to an optional planter shelf (small health). A hanging root and spores drifting from a dark notch in the ceiling (the helmet clue). **Doorway:** a bramble hedge fills the glasshouse doorway under snapper B (forced: B's bite chews the hedge and costs 3 HP if Nova stands in it). |
| 2 Vine Scaffold | 42–53 | 17 → 7 | CP 1. **Updraft lesson (always on):** U1 lifts Nova onto the floating ledge L1. **Cap, forced:** C1 on L1 bounces her onto the canopy; a miss drops her back to the floor. A held bounce reaches a shelf above (small energy, the held-bounce lesson). Drone. |
| 3 Canopy Walk | 54–111 | 7 | Branch walkways under the glass roof (headroom 80 px), over the open grow chamber (floor 17). Gap G1. Walker. **Snapper costs progress:** C hangs over the landing of gap G2; a bite drops Nova into the grow chamber, and she walks back to U1. Drone, gap G3, Hive Carrier. CP 2 on branch D, large health. |
| 4 Thorn Canopy | 112–183 | 7 | The canopy over solid mass; gaps now have thorn beds 32 px down (visible). TG1 with a Turret on its perch. **Lethal snapper:** D hangs over TG2 (a bite mid-jump drops Nova into the thorns). **Pair:** D2 over TG3, D3 on the landing branch. The Root Well (2-wide hole, heart secret) is hopped. The canopy ends at the Plunge. |
| 5 The Plunge | 184–187 | 25 | Blind 288 px drop down a vine shaft onto the root floor; CP 3, large health. |
| 6 Root Cellar | 188–229 | 25 | Root tunnel T1 (64 px tall): ceiling snapper E, a Crawler, floor snapper F. Root Hall (192 px tall): Lancer, Hopper, small energy. **Timed updraft U2** lifts Nova onto the engine floor W. |
| 7 Pollination Engine | 230–271 | 19 → 13 | CP 4 on W. **Lethal cap:** hop onto island cap C3 in a thorn pit and steer the bounce onto the overhang catwalk E (96 px up). Catwalk snapper G under a Bomber, a Turret on its perch, then a 64 px drop into the approach. |
| 8 Approach | 272–303 | 17 | Enemy-free. Large health and large energy, then the shared `BOSS_ROOM` shutter at 304 (rows 14–16). |
| Arena | 304–319 | 17 | `BOSS_ROOM` copied at rows 6–19; `bossRoomY` 96. Boss marker col 315, row 16. |

Rhythm: calm atrium, harmless snap and cap lessons → forced snapper chews the doorway hedge → checkpoint → updraft lesson and forced cap (vertical wow onto the canopy) → canopy gaps, snapper that costs progress, Hive Carrier → checkpoint and supply → thorn canopy: turret hop, lethal snapper, lethal pair → wow plunge → checkpoint and supply (rest) → tunnel snapper pair with a Crawler → root hall fight (Lancer) and timed lift → checkpoint → lethal island cap → catwalk snapper with a Bomber and a turret → drop into the approach, supplies (rest) → Verdant Hornet.

## Full layout grid

Every cell of the 320×28 map, in five bands of 64 columns. The three ruler lines give the hundreds, tens and units of the global column; the number on the left is the row. Tiles are 16 px; row `r` has top y = 16·r and column `c` has left x = 16·c.

Authored map characters (what `levels.ts` would contain):

| Char | Meaning |
| --- | --- |
| `#` | Solid terrain |
| `=` | Alternate solid (branches and shelves: planter shelf, L1, held-bounce shelf, catwalk E) |
| `^` | Thorn bed (spike tile, lethal) |
| `.` | Air |
| `D` | Boss shutter (from `BOSS_ROOM`) |
| `@` | Start (col 2, row 16) |
| `C` | Checkpoint |
| `w` `f` `t` `h` | Walker, Drone, Turret, Hopper |
| `c` `l` `b` `H` | Crawler, Lancer, Bomber, Hive Carrier |
| `e` `E` `p` `P` `L` | Small / large health, small / large energy, Extra Life |
| `B` | Boss position |

Metadata overlays, drawn on the grid for reading only. The authored map has the character in parentheses in these cells:

| Char | Meaning |
| --- | --- |
| `"` | Spore updraft (force zone) cells (`.`) |
| `%` | Fungus cap pad cells (`#` or `=`; the bounce record marks their top) |
| `z` | Snapper bite rect (`.`) |
| `:` | Snapper trigger zone outside the bite (`.`) |
| `&` | Bramble cells, `materials` (`.`) |
| `k` | Brittle cells, `materials` (`.`) |
| `;` | Hidden air: the crown room and loft, painted as solid ground (`.`) |
| `*` | `heart-nature` (a permanent record, not a map marker; supported by row 19) |
| `+` | `armor-helmet` (a permanent record; supported by row 5) |

```text
cols 0-63
     0         0         0         0         0         0         0
     0000000000111111111122222222223333333333444444444455555555556666
     0123456789012345678901234567890123456789012345678901234567890123
  0  #######;;;;;;###################################################
  1  #######;;;;;L###################################################
  2  #########kk###############################......................
  3  ########;;;;;;;;;;;;;""""#################......................
  4  ########;;;;;;;+;;;;;""""#################.....p.......f........
  5  #########%%##########""""#################....====..............
  6  ....................#.................####......................
  7  ......................................####............########..
  8  ......................................####......................
  9  ......................................####......................
 10  ......................................####......................
 11  ...............................e......####......................
 12  .............................=====....####.....""...............
 13  ......................................####.....""===%%..........
 14  .......:::zz.........................::z&......""...............
 15  .......:::zz.........................::z&......""...............
 16  ..@....:::zz.....w.......%%..........::z&..C...""...............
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

cols 64-127
           0         0         0         1         1         1
     6666667777777777888888888899999999990000000000111111111122222222
     4567890123456789012345678901234567890123456789012345678901234567
  0  ################################################################
  1  ################################################################
  2  ................................................................
  3  ............................H...................................
  4  .......:::...zz..f..............................................
  5  .......:::...zz.............................................t...
  6  ....w..:::...zz.........................C...E...............#...
  7  .#########...#########...#############################...#######
  8  ................................................######...#######
  9  ................................................######^^^#######
 10  ................................................################
 11  ................................................################
 12  ................................................################
 13  ................................................################
 14  ................................................################
 15  ................................................################
 16  ................................................################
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

cols 128-191
       1         1         1         1         1         1         1
     2233333333334444444444555555555566666666667777777777888888888899
     8901234567890123456789012345678901234567890123456789012345678901
  0  ################################################################
  1  ################################################################
  2  ............................................................####
  3  .:zzzz.........:zzzz........................................####
  4  .:zzzz.........:zzzz::zzz...................................####
  5  .:zzzz.........:zzzz::zzz...................................####
  6  .:zzzz....p....:zzzz::zzz...................................####
  7  ##...###########...#############..######################....####
  8  ##...###########...#############..######################....####
  9  ##^^^###########^^^#############..######################....####
 10  ################################..######################....####
 11  ################################..######################....####
 12  ################################..######################....####
 13  ################################..######################....####
 14  ################################..######################....####
 15  ################################..######################....####
 16  ################################..######################....####
 17  ################################zz&.....::zz...#########....####
 18  ################################zp&.....::zz.*.#########....####
 19  ########################################################....####
 20  ########################################################....####
 21  ########################################################.......:
 22  ########################################################.......:
 23  ########################################################.......:
 24  ########################################################C..E...:
 25  ################################################################
 26  ################################################################
 27  ################################################################

cols 192-255
             2         2         2         2         2         2
     9999999900000000001111111111222222222233333333334444444444555555
     2345678901234567890123456789012345678901234567890123456789012345
  0  ################################################################
  1  ################################################################
  2  ################################################################
  3  ################################################################
  4  ################################################################
  5  ################################################################
  6  ################################################################
  7  ################################################################
  8  ################################################################
  9  ######################################..........................
 10  ######################################..........................
 11  ######################################..........................
 12  ######################################..........................
 13  ################..........................................====##
 14  ################..............................................##
 15  ################..............................................##
 16  ################..............................................##
 17  ################....................""........................##
 18  ################....................""...C....................##
 19  ################....................""###############.%%......##
 20  ################....................""###############.##......##
 21  :zz....::::.........................""###############^##^^^^^^##
 22  :zz....::zz.........................""##########################
 23  :zz....::zz.........................""##########################
 24  :::..c.::zz...........l.......h..p..""##########################
 25  ################################################################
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
  8  #################################################..............#
  9  ................................................#..............#
 10  ..b.::zz........................................#..............#
 11  ....::zz....t...................................#..............#
 12  ....::zz....#...................................#..............#
 13  ################................................#..............#
 14  ################................................D..............#
 15  ################................................D..............#
 16  ################..................E...P.........D..........B...#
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

The brittle cells (9,2) and (10,2) are drawn as `k`; they sit inside the hidden crown area and are covered by its fake wall like the room.

## Terrain rectangles

Global tile rectangles `[col, row, w, h, char]`, applied in order over a solid 320×28 mass. Markers are stamped next, then the `BOSS_ROOM` chunk at col 304, row 6 (rows 0–5 and 20–27 of cols 304–319 stay solid). Material cells are authored as `.`.

| # | Rect | Purpose |
| --- | --- | --- |
| 1 | [0,0,320,28,'#'] | Bioforge mass; every space below is carved from it |
| 2 | [0,6,38,11,'.'] | Greenhouse Atrium (ceiling row 5, y96; floor row 17, y272) |
| 3 | [21,3,4,3,'.'] | Spore funnel in the atrium ceiling (cols 21–24, rows 3–5, roof y48); visible, with a back wall |
| 4 | [8,3,13,2,'.'] | Crown room (cols 8–20, rows 3–4, floor row 5 y80); hidden |
| 5 | [7,0,6,2,'.'] | Crown loft (rows 0–1, floor row 2 y32, roof = map top); hidden |
| 6 | [9,2,2,1,'.'] | Brittle cells (9,2), (10,2): materials |
| 7 | [25,16,2,1,'#'] | Stump under cap C0 (top y256) |
| 8 | [29,12,5,1,'='] | Planter shelf (top y192) |
| 9 | [38,14,4,3,'.'] | Glasshouse doorway (rows 14–16, 48 px); col 40 is the bramble hedge |
| 10 | [42,2,12,15,'.'] | Vine Scaffold hall (ceiling row 1, y32) |
| 11 | [49,13,5,1,'='] | Floating ledge L1 (top y208); cap C1 on cols 52–53 |
| 12 | [46,5,4,1,'='] | Held-bounce shelf (top y80) |
| 13 | [54,2,134,5,'.'] | Canopy air (rows 2–6, roof bottom y32; the canopy floor is row 7) |
| 14 | [54,8,58,9,'.'] | Grow chamber under the canopy (rows 8–16, floor 17) |
| 15 | [62,7,3,1,'.'] | Canopy gap G1 (48 px) |
| 16 | [74,7,3,1,'.'] | Canopy gap G2 (48 px), snapper C |
| 17 | [86,7,3,1,'.'] | Canopy gap G3 (48 px) |
| 18 | [118,7,3,2,'.'] | Thorn gap TG1 (48 px) |
| 19 | [118,9,3,1,'^'] | TG1 thorn bed (row 9, y144) |
| 20 | [130,7,3,2,'.'] | Thorn gap TG2, snapper D |
| 21 | [130,9,3,1,'^'] | TG2 thorn bed |
| 22 | [144,7,3,2,'.'] | Thorn gap TG3, snappers D2 and D3 |
| 23 | [144,9,3,1,'^'] | TG3 thorn bed |
| 24 | [124,6,1,1,'#'] | Canopy turret perch |
| 25 | [160,7,2,12,'.'] | Root Well: 2-wide shaft, rows 7–18, floor row 19 (y304) |
| 26 | [162,17,13,2,'.'] | Heart tunnel (rows 17–18, floor 19); col 162 is the bramble plug |
| 27 | [184,7,4,18,'.'] | The Plunge (cols 184–187, rows 7–24), floor row 25 (y400) |
| 28 | [188,21,20,4,'.'] | Root tunnel T1 (rows 21–24, ceiling y336) |
| 29 | [208,13,22,12,'.'] | Root Hall (rows 13–24, ceiling y208) |
| 30 | [230,9,42,10,'.'] | Pollination Engine hall (rows 9–18, ceiling y144); floor W is row 19 at cols 230–244 |
| 31 | [245,19,9,2,'.'] | Thorn pit (cols 245–253, rows 19–20) |
| 32 | [245,21,9,1,'^'] | Thorn pit bed (row 21, y336) |
| 33 | [246,19,2,3,'#'] | Cap island in the pit (top y304); cap C3 on top |
| 34 | [250,13,4,1,'='] | Overhang catwalk E (cols 250–253, top y208), 96 px above W |
| 35 | [254,13,18,6,'#'] | Engine block (cols 254–271); its top continues the catwalk |
| 36 | [272,9,32,8,'.'] | Approach (rows 9–16, ceiling y144, floor 17) |
| 37 | [268,12,1,1,'#'] | Engine turret perch on the catwalk |
| 38 | [20,6,1,1,'#'] | Hanging root on the west side of the funnel mouth (visible from the atrium floor) |

Interior back walls (painted like `paintFoundryBackWall`): every carved space. Glasshouse sections (atrium, scaffold, canopy, grow chamber) show steel mullions and glass panes over the sky; the Root Well, heart tunnel, Plunge, root cellar and engine show earth, roots and amber honeycomb machinery. Hidden cells (`bioforgeHiddenCells`, painted as ground like `highwayHiddenCells`, with fake walls over the actors): `[7,0,6,2]` (loft), `[9,2,2,1]` (brittle cells, covered only by the fake wall) and `[8,3,13,2]` (crown room). See [engine work](#engine-work-required) item 4 for the proposed reveal.

## Hazard and platform records

Delays are extra ticks after the 60-tick grace. All rects are world pixels.

### Thorn snappers (`strike`, `mode: 'trigger'`, skin `snapper`, tell 18, active 10, rest 72; new)

| ID | Bite `rect` | Tiles | `trigger` | pushDir | Role |
| --- | --- | --- | --- | --- | --- |
| `bioforge-snap-a` | [160,224,32,48] | cols 10–11, rows 14–16 (floor snapper) | [112,224,48,48] (cols 7–9) | away from centre | Atrium lesson: a walker arrives at tick 32, after the snap |
| `bioforge-snap-b` | [624,224,32,48] | cols 39–40, rows 14–16 (hangs from the lintel) | [592,224,64,48] (cols 37–40) | −1 | Doorway: chews the hedge (col 40); a walker reaches the bite at tick 21 and is bitten |
| `bioforge-snap-c` | [1232,64,32,48] | cols 77–78, rows 4–6 (hangs from the roof) | [1136,64,48,48] (cols 71–73, G2 take-off) | −1 | Bites the G2 landing; a bite mid-jump drops Nova into the grow chamber |
| `bioforge-snap-d` | [2080,48,64,64] | cols 130–133, rows 3–6 (over TG2) | [2064,48,16,64] (col 129, the edge) | −1 | Lethal: a jump taken at once is bitten over the thorns |
| `bioforge-snap-d2` | [2304,48,64,64] | cols 144–147, rows 3–6 (over TG3) | [2288,48,16,64] (col 143) | −1 | Lethal, as D |
| `bioforge-snap-d3` | [2400,64,48,48] | cols 150–152, rows 4–6 (floor snapper) | [2352,64,96,48] (cols 147–152) | −1 | TG3 landing: wait on cols 147–149 for the snap |
| `bioforge-snap-well` | [2560,272,48,32] | cols 160–162, rows 17–18 (wall snapper at the well foot) | [2560,272,32,32] (well floor, cols 160–161) | −1 | Heart: its bite chews the plug (col 162) |
| `bioforge-snap-tunnel` | [2720,272,32,32] | cols 170–171, rows 17–18 | [2688,272,64,32] (cols 168–171) | −1 | Heart tunnel bait |
| `bioforge-snap-e` | [3088,336,32,48] | cols 193–194, rows 21–23 (ceiling snapper) | [3056,336,64,64] (cols 191–194) | away from centre | Root tunnel; reaches 10 px below the head of a standing Nova |
| `bioforge-snap-f` | [3216,352,32,48] | cols 201–202, rows 22–24 (floor snapper) | [3184,336,64,64] (cols 199–202) | away from centre | Root tunnel; the 64 px ceiling stops a jump over it |
| `bioforge-snap-g` | [4192,160,32,48] | cols 262–263, rows 10–12 (floor snapper) | [4160,160,64,48] (cols 260–263) | away from centre | Catwalk, under the Bomber; the 64 px headroom stops a jump over it |

### Spore updrafts (`force`, skin `spore`, `dir [0, −1]`)

| ID | Rect | Tiles | Timing | Role |
| --- | --- | --- | --- | --- |
| `bioforge-spore-crown` | [336,48,64,48] | cols 21–24, rows 3–5 | timed, delay 0 | Helmet: catches a held C0 bounce in the funnel |
| `bioforge-spore-scaffold` | [752,192,32,80] | cols 47–48, rows 12–16 | `always: true` | Lesson lift onto L1 |
| `bioforge-spore-hall` | [3648,272,32,128] | cols 228–229, rows 17–24 | timed, delay 0 | Root hall lift onto W; missing it means waiting |

### Fungus caps (`bounce`, skin `fungus`)

| ID | Rect | Cells | Role |
| --- | --- | --- | --- |
| `bioforge-cap-atrium` | [400,256,32,16] | stump (25,16), (26,16) | C0: plain bounce to the planter shelf; held bounce steered west into the funnel (helmet) |
| `bioforge-cap-scaffold` | [832,208,32,16] | L1 (52,13), (53,13) | C1: plain bounce onto the canopy (feet apex y99, 13 px over the canopy floor) |
| `bioforge-cap-crown` | [144,80,32,16] | crown floor (9,5), (10,5) | C2: under the brittle cells (proving ground) |
| `bioforge-cap-engine` | [3936,304,32,16] | island (246,19), (247,19) | C3: lethal; bounce from the island onto E |

There are no platforms, conveyors, crushers, collapsing floors or pulse blocks on this stage.

## Markers and permanents

| Col, row | Marker | Note |
| --- | --- | --- |
| 2,16 | `@` | Start |
| 17,16 | `w` | Atrium Walker (after snapper A) |
| 31,11 | `e` | Planter shelf (plain-bounce lesson) |
| 43,16 | `C` | CP 1, scaffold floor after the doorway |
| 47,4 | `p` | Held-bounce shelf |
| 55,4 | `f` | Scaffold Drone (192 px from CP 1) |
| 68,6 | `w` | Canopy Walker, branch B |
| 81,4 | `f` | Canopy Drone over branch C |
| 92,3 | `H` | Hive Carrier over branch D (192 px from CP 2) |
| 104,6 | `C` | CP 2, branch D |
| 108,6 | `E` | After CP 2 |
| 124,5 | `t` | Canopy Turret on its perch |
| 138,6 | `p` | Between TG2 and TG3 |
| 161,18 | `p` | Root Well floor (ammo beside the plug, for the Blaze or Gale shortcut) |
| 12,1 | `L` | Extra Life in the crown loft |
| 184,24 | `C` | CP 3, Plunge floor |
| 187,24 | `E` | Plunge floor |
| 197,24 | `c` | Root tunnel Crawler between snappers E and F |
| 214,24 | `l` | Root Hall Lancer |
| 222,24 | `h` | Root Hall Hopper |
| 225,24 | `p` | Root Hall |
| 233,18 | `C` | CP 4, engine floor W |
| 258,10 | `b` | Bomber over the catwalk |
| 268,11 | `t` | Engine Turret on its perch |
| 290,16 | `E` | Approach |
| 294,16 | `P` | Approach |
| 315,16 | `B` | From `BOSS_ROOM` |

Permanents (new coordinates; they replace the registry values 152/8 and 232/7):

- `{ id: 'heart-nature', stage: 'nature', kind: 'heart', col: 173, floorRow: 19, clueRect: [162, 17, 1, 2] }` (bottom anchor x2776, y304; the clue rect is the bramble plug).
- `{ id: 'armor-helmet', stage: 'nature', kind: 'helmet', col: 15, floorRow: 5, clueRect: [21, 5, 4, 1] }` (bottom anchor x248, y80; the clue rect is the funnel mouth).

`UPGRADE_DATA` in `src/inventory.ts` must change to these coordinates and clue rects, and both IDs must join `UNGATED_IDS` (today every ID not in that list gets a `gateId`).

Eleven enemies: two Walkers, two Drones, one Hive Carrier, two Turrets (both on perches), one Crawler, one Lancer, one Hopper and one Bomber. None in the doorway, the Root Well, the heart tunnel, the Plunge or the approach. Every enemy marker is at least 176 px from its checkpoint.

## Checkpoints, door and arena

| Item | Position |
| --- | --- |
| Start | col 2, row 16 (x40, y272) |
| CP 1 | col 43, row 16: scaffold floor, after the doorway snapper |
| CP 2 | col 104, row 6: canopy branch D, after the gaps over the grow chamber |
| CP 3 | col 184, row 24: Plunge floor, after the thorn canopy |
| CP 4 | col 233, row 18: engine floor W, after the root cellar and U2 |
| Door | col 304, rows 14–16; pre-door retry point x`304*16-40` (4824), y272 |
| Arena | `BOSS_ROOM` at rows 6–19; floor row 17 (y272); `bossRoomY` 96 (`(door.bot+1)*16 − 176`) |

Each checkpoint has three clear columns on permanent floor with no hazard in the two rows above (checked by the script). Retry keeps chewed brambles and broken brittle cells (loaded-map removal state, like cracked blocks). Snappers return to armed, updrafts restart with the world clock and the 60-tick grace.

## Secrets (implementer notes; the user wants to discover these in play)

Do not describe these placements to the user in chat. The three use different patterns: a hazard chain hidden at the very start and understood only after the scaffold lessons (helmet), the signature hazard used as a tool at the foot of a pit (heart), and an armor proving ground right where the armor is found (Extra Life).

### Crown funnel: `armor-helmet` (hazard chain as route: held cap bounce into a spore updraft, found by going back)

- **Clue.** A dark notch in the atrium ceiling (cols 21–24) with a hanging root on its west side (col 20, row 6, visible from the floor). While the funnel's updraft warns or blows (120 of every 180 ticks) spores drift out of it and fall to the floor just west of the cap stump. Any jump or bounce in the atrium lifts the camera enough to show the notch rising into a short shaft.
- **Taught later.** The scaffold teaches that spores lift (U1) and that a held bounce goes much higher (the C1 shelf). The player passed the funnel before learning either.
- **Way in.** Land on C0 with jump held (157.5 px) and steer west at once: the funnel opens directly west of the stump, so a straight held bounce bonks the ceiling over the pad, and only a bounce that drifts 2–17 px west before the head reaches y96 enters. If the funnel is blowing when she reaches the apex (feet y98.5, head 24 px inside), U0 carries her up to the funnel roof (feet y74); she walks west into the crown room (rows 3–4, floor y80). The capsule is at col 15, 96 px west of the funnel, behind the hidden cells.
- **Simulated.** Dropping onto the pad anywhere along it with jump held and steering west after the launch enters the crown room at 10 of 18 sampled updraft phases from the pad's west half and 8 of 18 from its east end (the misses are bounces whose apex falls in the off window). A held bounce with no steering or steering east never enters (0 of 360 runs over all phases and five approach positions). Without a held launch the search never reached the crown room (0 of 8,000 sequences from the atrium floor, the stump, the planter shelf and the scaffold floor, with dash and kicks, updraft always on or on its real cycle).
- **Alternative inside.** A held bounce into the funnel while it is off can still finish with a kick off the funnel's walls (64 px apart). That still needs the held bounce, so it is accepted.
- **Exit.** Walk east into the funnel and drop through it while the updraft is off or warning (105 of 180 ticks): simulated from every phase, she lands on the atrium floor within 155 ticks. Nothing can trap her.
- **Why it is sealed.** The funnel walls' undersides are at y96: touching them needs feet above y116, but a plain C0 bounce peaks at feet y147, the planter shelf's jump at y140.5 and a floor jump at y220.5. The hanging root (col 20, row 6) needs feet above y132. Kick climbs on the map's west edge and on the doorway lintel end under the ceiling far (more than 200 px) from the funnel.
- Needs a positioned stage-check fixture (hazard-route rule): held bounce, lift, collect, exit; negatives: a plain bounce with any steering never enters, a held bounce without steering bonks.

### Crown loft: Extra Life (Helmet Ram Crest proving ground)

- **Where.** Inside the crown room, west of the capsule: cap C2 sits on the room floor under two brittle cells (9,2), (10,2); above them the loft (rows 0–1, floor y32) holds an Extra Life at col 12.
- **Without the Helmet** the cap only bounces Nova into the brittle ceiling 6 px over her head (harmless). With it (collected 6 tiles east), a bounce aligned under one brittle cell breaks it (one cell costs 1.2 px/tick) and carries her through; she drifts east or west onto the loft floor. Simulated with the `ramBrittleCeilings` rule: plain and held bounces with west steering land in the loft. Two 1×1 records keep an aligned ram cheap; a ram straddling both cells costs 2.4, and by estimate a plain bounce then stops about 1 px short of the loft floor (a held one still makes it).
- **Exit.** Drop back through the hole and steer while falling: simulated, she lands beside the pad within 43–124 ticks. Landing on the pad just bounces her again; steering ends the loop.
- One-step chain: it needs only the Helmet, found in the same room. The fake wall hides the loft and the brittle cells from the atrium.

### Root Well: `heart-nature` (signature hazard as tool at the foot of a pit)

- **Taught first.** At the doorway (the only way on) snapper B's bite chews the bramble hedge: "snappers eat brambles".
- **Clue.** A 2-tile hole in the thorn canopy (cols 160–161) that the main route hops. Unlike the thorn gaps it shows no thorn bed: vines and an amber seed-glow run down its walls into the 48 px the camera shows below Nova's feet, and the snapper's rattle can be heard when she stands at the edge.
- **Way in.** Drop or slide in: the floor (row 19) is dry, 192 px down. At the foot, a wall snapper (`bioforge-snap-well`) is rooted in the west wall and a bramble plug fills the east wall (col 162, rows 17–18). Landing triggers the snapper; its bite covers the bottom two rows and the plug.
- **Earning it.** Jump when it rattles: a full jump pressed within 10 ticks of the tell (or within about 4 ticks of landing from a drop) clears the bite (simulated). The bite chews the plug, and the tunnel behind it opens at floor level. A player who just stands takes 3 damage and is pushed against the west wall, and the plug still goes, so the cost of not knowing is health, not progress. In the tunnel, snapper T must be baited in a 2-row passage (step in, step back, pass in its rest). The Heart lies at col 173, 13 tiles east of the shaft (more than 128 px, so it shows only inside the tunnel).
- **Optional shortcut.** Blaze (burn) or Gale (cut, one cell per leg) clears the plug from a wall slide on the opposite wall, since a sliding Nova fires away from her wall. A small energy lies on the well floor for that.
- **Exit.** Back west and kick-climb the 2-wide well (simulated: 1,482 of 1,500 random sequences from the well floor reached the canopy). The snapper re-arms after its rest; jumping off the floor at once avoids it.
- **Bypass check.** The tunnel is enclosed by mass on every side except the plug; nothing above (the canopy is 128 px up) or below (rows 19–27 are solid) connects to it. From the Plunge (x2944 or more) the camera's left edge stays east of x2823, so the tunnel's end (x2800) never shows.
- Needs a positioned stage-check fixture: drop in, avoid the bite, enter after the chew, bait T, collect, climb out; negatives: the plug is solid until chewed, burned or cut; a Buster shot does nothing.

### Lesson rewards

- **Planter shelf (small health).** Plain C0 bounce. A jump and a kick off the shelf's own one-tile end also reach it (search: 76 of 3,000); accepted (optional, one-tile kick).
- **Held-bounce shelf (small energy).** Held C1 bounce steered west. A plain bounce plus a kick off the shelf's end, or kicks between the scaffold's west wall and the shelf, also work (search: 6 of 6,000 without caps); accepted. From the shelf a walking jump reaches the canopy, so those kicks also bypass C1, which is a lift, not a challenge.

## Reachability audit

Every ledge, block and wall face, assuming run, jump, dash jump and wall kicks. Rows marked *search* were tested by the randomized input search with the code's wall probe.

| Place | Reachable how | Result |
| --- | --- | --- |
| Atrium west edge (map edge) and ceiling (y96) | Kick climb | Nothing; the ceiling is flat except the funnel, more than 300 px east |
| Hanging root (col 20, row 6) | Feet above y132 only: a held C0 bounce | Nothing; part of the funnel clue |
| Spore funnel and crown room | Held C0 bounce steered west (*search*: never without a held launch) | `armor-helmet` |
| Crown loft | Helmet ram from C2 | Extra Life |
| C0 stump (16 px) | Hop | The cap |
| Planter shelf (y192, one tile thick) | Plain C0 bounce, or jump and kick off its end (*search*) | Small health |
| Doorway lintel (cols 38–41, rows 6–13) | Kick climb from the atrium | Ends at the atrium ceiling; nothing |
| Bramble hedge | Snapper B, Blaze, Gale | Main route |
| Scaffold west wall (col 41 face) | Kick climb to the ceiling (y32) | The held-bounce shelf by kicks (accepted) |
| L1 (floating, y208) | U1, or a floor jump and a kick off its one-tile end | Main route (lift alternative accepted) |
| Held-bounce shelf (y80) | Held C1 bounce; kicks (*search*) | Small energy |
| Canopy from the scaffold without C1 | Only from the held-bounce shelf (*search*: 0 of 6,000 otherwise) | Accepted, see above |
| Canopy from the grow chamber | Feet must rise above y148 to touch a branch's end; a floor jump peaks at y220.5. The east wall (col 112) is under branch D (*search*: 0 of 6,000) | Only by walking back to U1 (simulated: 300 of 300 starts reach the canopy, at most 756 ticks) |
| Canopy roof (y32) | Jumps peak at head y34.5; caps bonk it | Nothing |
| Canopy turret perch (col 124) | Hop | Turret only |
| Thorn gap lips (rows 7–8) | Contact while falling into the gap | Rescue kicks back to the side she came from; no rescue across |
| Root Well | Drop in; kick-climb out (simulated) | Plug, tunnel, `heart-nature` |
| Plunge walls (cols 183 and 188 faces) | Kick climb from the floor (4 tiles apart; the search managed it 31 times in 1,500) | Back to the canopy; the Plunge is effectively one-way, which is fine because CP 3 is at its foot |
| Root tunnel T1 | Ceiling y336 | Nothing above |
| Root Hall walls and ceiling (y208) | Kick climbs | Nothing; the hall's upper air is empty (search: reached, nothing there) |
| Engine floor W from the hall floor | U2, or kicks up the W face (col 230, 96 px; *search*: 51 of 3,000) | Main route (lift alternative accepted) |
| Island and catwalk E | C3 bounce only (*search*: 0 of 6,000 without the cap, from W and the hall floor, dash and kicks) | Main route |
| Engine block face (col 254) under E | Dash jump from W | Under the overhang: a kick bonks E's underside; she falls into the pit |
| Engine hall upper air (rows 9–12) | Not reachable from W (the root hall's ceiling end needs feet above y228) | Nothing |
| Catwalk turret perch (col 268) | Hop | Turret only |
| Approach, arena | Walk | Main route |

**Boots.** An air dash adds about 56 px of horizontal travel and no height. Every main-route barrier here is vertical (caps, updrafts, the overhang) or a snapper whose bite outlasts a dash, so nothing changes. Snapper rushes stay too slow: an air dash moves at the dash speed the rush tests already used.

**Helmet.** Ram Crest breaks only the two crown cells; there are no Icicles or falling objects here.

## Skip analysis and planned negative checks

Every main-route challenge was rechecked for kicks off one-tile faces (branch ends, lips, perches, the catwalk end). Snapper rushes were searched with a snapper model (trigger, 18-tick tell, 10-tick bite over the full rect, 72-tick rest): a run counts as a skip if Nova gets past the bite without ever having been bitten while the snapper has not yet bitten. Every row below is a static simulation.

| Challenge | Possible skip | Why it fails | Negative check |
| --- | --- | --- | --- |
| Doorway (B and the hedge) | Over the lintel; through the hedge | The lintel reaches the atrium ceiling; the hedge is solid until chewed or burned | Without the bite, Blaze or Gale the hedge blocks; standing in the bite costs 3 |
| Canopy access | Kicks from the scaffold or the grow chamber | Searched: 0 of 6,000 (scaffold, caps off) and 0 of 6,000 (grow chamber) | Kick climbs on every grow-chamber face never reach the canopy |
| Snapper C (G2) | Rush or dash jump across | Searched: 0 skips in 3,000 | A walking jump taken at the trigger is bitten over the gap |
| Snapper D (TG2) | Rush or dash jump | 0 skips in 3,000; a dash from the trigger needs 27 ticks to clear the bite | An immediate jump is bitten over the thorns |
| D2 / D3 (TG3) | Rush either | 0 skips in 3,000 (D2) and 4,000 (D3 after widening its bite; the first draft's 32 px bite was dashed past 18 times) | Dash off the landing is bitten |
| Snappers E, F (tunnel) | Dash under or jump over | 0 skips in 3,000 each; the 64 px tunnel leaves no room to jump over | Dash through is bitten |
| Snapper G (catwalk) | Dash or jump over | 0 skips in 3,000; 64 px headroom | Dash through is bitten |
| U2 | Kicks up the W face | Same destination; accepted | — |
| C3 island | Jump straight from W to E; dash jump into the engine block face and kick | E is 96 px above W, E's end needs feet above y244 (a W jump peaks at y252.5), and the block face is under the overhang. In the first draft a turret perch on W let a dash jump reach E's end face; the perch moved to the catwalk. Searched: 0 of 6,000 | A dash jump taken near W's edge overshoots the island into the pit (simulated); a bounce steered for 4–12 ticks dies in the pit |
| Heart plug | A Buster or other shot | Only bites, Blaze and Gale clear bramble | Pellets and charges bounce off the plug |
| Crown funnel | Plain bounce plus kicks; kicks from the walls | Searched: 0 of 8,000 | Plain bounce with every steering pattern never enters |

C3 timing (measured by the route check, real input, plain and held bounces alike): after the island launch, holding right for 0–14 ticks bounces her back onto the island; 16–24 ticks drops her into the thorn pit; 28 or more ticks lands her on E. Letting go at once lands back on the island, which launches her again. (The earlier static estimate was 16 or more for E and 4–12 for the pit.) A walking jump from W's edge (taken up to 20 ticks before the edge) lands on the island; walking off the edge drops her into the one-tile gap and the thorns, and a dash jump taken within 6 tiles of the edge overshoots the island into the pit (all simulated).

## Camera audit plan (capture before handover)

The camera keeps Nova's feet at screen y176 and her centre at x128, clamped to the map (0–224 vertically, 0–4624 horizontally before the door). Positions below were computed from those rules.

| Nova stands at | Must see | Must not see |
| --- | --- | --- |
| Atrium floor under the funnel (col 22, feet y272) | The hanging root, the spores falling, the planter shelf | The crown room and capsule (fake wall) |
| Atrium jump apex there (feet y220) | The funnel mouth and shaft | The crown room interior, the capsule (both under the fake wall) |
| C0 bounce apex | The funnel | The capsule (fake wall; it is also 96 px west of the funnel) |
| Scaffold L1 (col 51) | The held-bounce shelf and its capsule | — |
| Canopy at G2's take-off (col 73) | Snapper C, the landing | The grow-chamber floor (blind but safe) |
| Canopy at the well (col 159, feet y112) | Well rows 7–9: vines, seed-glow | The plug and tunnel (rows 17–18) |
| Well floor (col 160, feet y304) | The plug, the start of the tunnel | The Heart (col 173) and snapper T |
| Sliding down the Plunge (x2951 or more) | — | The heart tunnel (it ends at x2800, the view starts at x2823) |
| Root Hall at U2 (col 228, feet y400) | The W edge 96 px up | — |
| W edge (col 244, feet y304) | The island, the thorn pit, overhang E | — |

Also check that every carved interior has a back wall, that the thorn beds read as lethal from every take-off, that the well's foot shows no thorns, and that the hidden crown cells show as solid ceiling until Nova enters.

## Verdant Hornet

Unchanged from the [previous page's encounter](08-overgrown-bioforge.md#verdant-hornet-encounter): 28 HP, contact 4, projectiles 3, shuffled three-attack bags (needle fan, sting dive, seed pods) with full warnings and the low-HP recovery and centre needle, Gravity Anchor and Gale Cutter as equal weaknesses (4 damage, 30-tick stun that cancels the current attack and removes owned pods), Hive Needle as the reward. Changes:

- The arena sits in the middle band (rows 6–19, `bossRoomY` 96). `ROOM()` gives left 4880, right 5104, floor 272, top 128. Every position in the attack table must be read relative to `ROOM()`, not the old y0–176 band: hover centre floor − 64 (y208), grounded centre floor − 14 (y258), seed pod sites arena origin +64/+192 at floor − 72 (y200), sting dive target floor − 14, fountain lanes from top to floor.
- No snappers, caps or updrafts in the arena; the room is plain.
- Recheck its damage against the decided Body armor (halved damage) and the Arms breaker shot (4 to bosses, unchanged).
- The current `hornet` entry in `src/boss-registry.ts` is a generic registry boss; the attack table still needs implementing.

## Art and audio notes

- The `nature` theme exists only as an expansion palette with shape-drawn layers (`src/themes.ts`) and falls back to the `city` enemy palette. It needs the full [art direction](../../../architecture/art-direction.md) pass with the stage-art skill: emerald greenhouse glass and mossy steel mullions, overgrown planters, living branch walkways, earthen root cellar, amber honeycomb machinery in the Pollination Engine. Outdoor backdrop seen through the glass: a dawn sky, far glasshouse domes, mid layer of giant leaves.
- Thorn beds: dark thorn tangles on the existing spike tile, tips separated (see the spike-taper lesson).
- Snapper skin: a pod plant rooted in floor, ceiling or wall, closed and drooping when resting, opening with glowing buds during the tell, its jaws drawn across the full bite rect when active. Bramble: a dense thorny vine block that frays when bitten, burns with spreading embers, and drops cut segments. Fungus cap: a spotted cap on a stalk with a squash frame. Spore updraft: puffballs at the zone's foot, drifting spores during the warning, a dense column while active.
- Clues: the hanging root and spore drift at the funnel; the seed-glow and vines down the Root Well.
- Enemy palette: a `nature` entry in `ENEMY_PALS` (suggested main hue against the green glass: coral or violet, chosen in the stage scenes per the one-hue lesson).
- Audio: snapper rattle (tell) and snap, bramble chew and burn, spore warning puff and gust, the existing `bounce` cue for caps. The `nature` song already exists in `src/music.ts`.

## Engine work required

None of the following exists yet; the layout depends on it. Following the stored user preference, the hazard runtime changes (items 1–3) should go to a Sonnet agent, while the layout stays with the stage designer.

1. **Triggered strike zone** (`kind: 'strike'`, `mode: 'trigger'`): validation of `trigger`, `tell`, `active`, `rest`; armed/tell/active/rest state driven by Nova's box, advancing with the world clock; the bite uses the full `rect` (today's beam uses a fixed 8 px width); 3 damage plus 4 px/tick push-out (`pushDir`) on every overlapping tick; 3 damage to regular enemies; reset on retry, respawn and when the record is fully offscreen; types in `src/types/model.d.ts`; art and the rattle/snap cues. The legacy `thorn` kind stays unused.
2. **Bramble material** (`kind: 'bramble'`): solid claimed cells like a cracked block; Blaze fireball or flame removes the hit cell and every bramble cell touching it (spreading over a few ticks); a Gale blade removes one cell per leg; a triggered snapper's first active tick removes every bramble cell in its bite; other shots deflect. Loaded-map removal state (kept on retry, restored on a fresh load).
3. **Skins:** `WORLD_SKINS.force.nature = 'spore'`, `WORLD_SKINS.bounce.nature = 'fungus'`, a `snapper` skin for `strike` (arc beams keep theirs), with art in `src/world-art.ts` and sounds in `src/audio.ts`.
4. **Hidden-room reveal** (proposal): `bioforgeHiddenCells` in the loader's hidden-cell switch, plus a prerendered interior for those rects. While Nova's box overlaps a hidden rect, draw the interior and skip that fake wall, so she and the capsule are visible inside the crown room and loft. Without it the stage still works, but Nova is concealed inside them, as in the Aqueduct's Heart tunnel. The fake wall must also cover world-art materials (the brittle cells).
5. **`nature` theme art** (terrain, thorn beds, sky/far/mid, `paintBioforgeBackWall()`) and the `nature` enemy palette.
6. **Stage content:** `bioforgeRects`, `bioforgeMarkers`, `bioforgeChunks()` copying `BOSS_ROOM` at rows 6–19 (door rows 14–16, `bossRoomY` 96), `LEVEL_DATA.nature` gimmicks, materials and permanents.
7. **Registry:** `UPGRADE_DATA` coordinates and clue rects for `heart-nature` (173/19) and `armor-helmet` (15/5), both added to `UNGATED_IDS`; the placement registry in the [campaign plan](../README.md) updated.
8. **Verdant Hornet** class reading `ROOM()`, registered in `src/boss-registry.ts`.
9. **Tools:** `tools/check-stages.cjs` needs a `nature` entry (start row 16, checkpoints (43,16), (104,6), (184,24), (233,18), `ARENA_ROW` 6); `tools/check-vertical.cjs` for the first middle-band arena; a `tools/check-bioforge.cjs` route check with the main route with and without enemies through the Hornet and Hive Needle, positioned fixtures for the crown funnel, the crown loft and the Root Well, the negatives above, recovery (a G2 bite into the grow chamber and the walk back to U1, a missed U2 window, a missed island) and every checkpoint retry; `tools/check-world.cjs` coverage for triggered strikes and bramble.

The existing force-zone, bounce-pad, brittle-block, spike and fake-wall behavior is used unchanged.

## Verification of this design

Design-time evidence only, not runtime checks. Scratch Python scripts authored the map from the tables above and:

- **Static checks:** 28 rows of 320 cells; every marker on air with solid support; every material cell air in the authored map; every cap on solid cells; every checkpoint with three clear columns on floor and no hazard above.
- **Main route bot:** walking right, plain jumps (jump held 20 ticks) at listed take-off columns, waiting in U1 and U2, no dash and no kicks: reached the door column in 3,493 ticks with the hedge removed (snapper waits and enemies not modelled).
- **Randomized searches** (segments of held direction, jump held 0–22 ticks, dash pressed at segment starts, a 60% chance to kick on wall contact; 200–400 ticks per sequence): the results quoted in the secrets, reachability and skip sections.
- **Scripted checks:** cap rises and drift, updraft rise times, the C3 steering window, the well bite avoidance window, crown entry by updraft phase, crown exit from every phase, loft entry and exit with the Helmet ram rule.

The searches under-approximate an expert: their input family is finite, and they do not model enemies, knockback, the Boots air dash or the Helmet outside the crown. "Unreachable" results are evidence backed by the margins quoted above, not proof; they must be confirmed by real-input route checks once the stage exists. Controller feel, readability and fun need the user's playtest.

## Open questions

- **Hive Needle revisit.** The rework suggests a material that the stage's own reward affects on a revisit (gas sacs). This layout has none, to keep one new material family; a gas sac cache could be added later without changing the route.
- **Hidden-room reveal** (engine item 4) is a proposal; the Aqueduct precedent (Nova concealed inside the hidden tunnel) is the fallback.
- **Snapper numbers** (tell 18, active 10, rest 72) are design values; route checks with real input should confirm the bait windows feel fair before tuning the placements.
