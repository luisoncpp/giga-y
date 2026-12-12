# Jackpot Orbit: redesign layout

Status: **implemented in the working tree (2026-10-09).** The map, records, wheel, low-gravity and bumper runtime, skins, the Beetle and the checks listed under [verification](#verification-of-this-design) exist; the checks drive real input and pass. Where a runtime threshold differs from the estimates below, the table or paragraph says so. Hands-on review of the layout is still open. This page replaces the twenty-screen 14-row manifest of the [previous Jackpot Orbit page](09-orbital-array.md) (file name kept for links) with a 320×28 layout. It keeps that page's identity (stage ID `gravity`, display name JACKPOT ORBIT, the Graviton Beetle, the Gravity Anchor reward, the `gravity` theme and music key), its [casino theme](09-orbital-array.md#casino-theme-2026-10-07) and its Beetle encounter contract, with the changes listed under [Graviton Beetle](#graviton-beetle). Its polarity platforms, conveyors, gated chambers and weapon gates are superseded. Several mechanics used here do not exist yet; they are marked **new** and listed under [engine work required](#engine-work-required). Return to the [campaign plan](../README.md).

The layout was authored as rectangles and markers in a scratch Python script, and the grid below was generated from it. The script checked row widths, marker support, checkpoint sanctuaries (three clear columns on floor, no hazard in the two rows above) and that every pulse cell is air in the authored map and every bumper stands on solid cells. It simulated the key moves with the player constants from `src/player.ts` (`JUMPV −5.2`, `GRAV 0.25`, `MAXFALL 5.5`, `WALK 1.5`, `DASH 3.5`, `KICKV −5.0`, `WALLSLIDE 1.1`, the jump-release cut at −1.2, the 7-tick kick lock), the bounce speeds and rise cap from `src/world.ts` (`VENT_PLAIN −7.5`, `VENT_HELD −9.0`, `FORCE_RISE_CAP −2.8`), the pulse-cell rules of `stepPulseCells` (a cell turning on under Giga lifts her on top or pushes her out sideways) and the proposed wheel and low-gravity numbers below. The wall probe matches the code: `solidAt` at y+6 and y+h−6, so **any solid cell, even a one-tile lip, is kickable** while Giga's feet are within about [top+6, bottom+20) of it. A randomized input search (thousands of jump, dash, direction and kick sequences per target) was run against every main-route challenge and every sealed or optional area with that probe, and a scripted bot walked the whole main route with plain jumps only. **These are static simulations, not route checks with real input.** Enemies, knockback, the Boots air dash and the Helmet ram are not modelled.

## Identity

| Field | Value |
| --- | --- |
| Stage ID / name | `gravity` / JACKPOT ORBIT |
| Theme / music / boss | `gravity` / `gravity` / `beetle` (GRAVITON BEETLE) |
| Clear | Sets the `beetle` master flag; reward Gravity Anchor (weapon 8) |
| Size | 320×28 tiles, carved from a solid mass by `jackpotRects` / `jackpotMarkers` (proposed names); `BOSS_ROOM` copied at rows 14–27, so `bossRoomY` is 224 |
| Floors | Arrival Dock and Casino Floor: row 7 (y112). Zero-G Lounge: row 17 (y272). Counting Room, Exterior Marquee hull and High-roller Vault: row 25 (y400). Cashier gallery and marquee walkway: row 19 (y304). Arena: row 25 |
| Shape | **Switchback descent (a pachinko ball's path).** The run crosses the top deck eastward, drops down a pachinko shaft and runs back **west** through the Zero-G Lounge, drops again and runs **east** along the bottom through the Counting Room, the open hull and the vault to an arena at the bottom of the map |
| Signature hazard | Physics zone: **gravity well**, `wheel` skin (**new**): a roulette wheel that pulls Giga toward its hub. Floor wheels drag her into pockets; ceiling wheels lift her. The same physics zone's **low-gravity bay** (`lowgrav` skin, **new**) is the Zero-G Lounge |
| Also featured | Hologram cards and marquee bulbs (pulse blocks, `card` and `bulb` skins, **new** skins); pinball bumpers (bounce pad, `bumper` skin, **new** skin). Spike beds are the only lethal surface |
| Materials | None. A Gravity Anchor coin-cart revisit is left as an [open question](#open-questions) |
| Permanents | `heart-gravity` (col 45, floor row 19) and `tank-ammo` (col 281, floor row 19). Both coordinates replace the registry values (136/8 and 248/9) |
| Other rewards | One Extra Life (marquee crown) and supplies |

## Design rules for this stage

- Main route: run, jump and the Giga Buster only. No dash, wall kick, special weapon or armor is ever required. A scripted bot crossed the whole map with plain jumps, the cage lift, the low gravity and the bumpers (see [verification](#verification-of-this-design)).
- No weapon-keyed doors or controls, and no materials. All three secrets are reached with the base kit: a pit wall, a hidden ceiling wheel and a bumper chain.
- The stage's verb is **reading the pull**. A wheel rattles its ball for 45 ticks, pulls for 75 and rests for 60. Giga waits outside its circle, walks to the lip during the rest and jumps. Standing at a pocket's lip while the wheel pulls drags her in; walking away escapes. Ceiling wheels turn the same pull into a lift.
- **Shape: switchback descent.** Top deck east (row 7) → Zero-G Lounge west (row 17) → Counting Room, hull and vault east (row 25), arena at the bottom. The other stages:
  - Highway is deck → street → deck and the Foundry high → low → high; Glacier descends to a bottom arena, always heading east.
  - Storm Reactor is low → high → low; Sky Turbine ascends from the map bottom to its crown.
  - Seismic Quarry is a valley (rim, descent, climb out to the top); Tidal Aqueduct is a sawtooth (high, low, high, low, high, low); Overgrown Bioforge is a swing (middle, top, bottom, middle).
  - Every earlier stage's main route always heads east. Jackpot Orbit is the first whose route reverses: the lounge leg runs 67 columns west, under the deck the player just crossed.
- Lethal falls only into visible spike beds (pockets, trench T, the chip pit) and the open void on the hull, whose bulbs and missing floor show from the lip. Every blind drop lands on safe floor: pachinko shaft A onto the lounge floor (CP 2), shaft B onto the Counting Room floor (CP 3), the coin chute onto its dry floor, and a failed cage lift back onto the Counting Room floor.
- Turrets stand on a one-tile perch.
- Wheel teach order: harmless (arrival dish, 16 px deep; Giga hops out against the pull) → forced, a mistake costs time (ball trough: a wheel that catches Giga inside holds her until it stops, at most 124 ticks) → lethal (top-deck pockets P1–P3 over spikes) → combined with low gravity (lounge trough) → as a lift (the cage, forced) → combined with cards (Q2) → full strength, always on (vault pockets V1–V3) → hidden lift (the high-roller suite).
- Card and bulb teach order: harmless (lesson card under the card shelf) → forced but safe (chip trench: a fall costs a 32 px climb out) → lethal (Counting Room trench T over spikes, 160 px) → combined with a wheel (Q2) → a three-step chase over the open void (marquee bulbs).
- Low-gravity teach order: harmless (lounge shelf L1, an optional floaty jump) → forced (the 64 px bar counter) → lethal (the 80 px chip pit, which only a floaty jump clears) → combined with a wheel (lounge trough).
- Bumper teach order: harmless (arrival plinth B0; a plain bounce steered east reaches the gantry's small energy) → forced lift (hull bumper B1 onto the marquee walkway) → hidden route (a held bounce on walkway bumper B2 into the marquee crown).

## Mechanics as used here

### Roulette wheel (physics zone, `wheel` skin; new)

Record: `{ id, kind: 'physics', skin: 'wheel', hub: [x, y], r, pull?: 1.0, grav?: 0.2, always?: true, delay? }` in world px. Without `always` it runs the shared timed cycle of force zones (180 ticks after the 60-tick grace and `delay`: warning 0–45, active 45–120, off 120–180).

- While active and Giga's centre point (x+7, y+13) is within `r` of `hub`: after her own horizontal move she is moved `pull · dx/d` px toward the hub through ordinary collision (like a force zone's push), and `grav · dy/d` is added to her vertical speed (toward the hub; upward additions stop at the rise cap −2.8, downward ones at `MAXFALL`). Air dash ignores it, as it ignores force zones. Proposal: no effect on enemies, items or shots, like water.
- `grav` 0.2 (floor wheels) never outweighs gravity (0.25), so a floor wheel drags and holds but cannot lift. Ceiling wheels use `grav` 0.6, which lifts Giga at up to 0.35 px/tick² when she is straight under the hub. With jump released she rises at about 1.55 px/tick (the release cut applies first, as in geysers).
- Tell: the ball rattles round the rim for the 45-tick warning (a rising rattle cue), the wheel spins and chips stream toward the hub while active, and it slows to a stop when off. The circle of pull is drawn as a faint ring of rim lights while warning and active, so the whole affected area shows before it acts.

Simulated (floor wheels, `pull` 1.0, `grav` 0.2):

| Situation | Result |
| --- | --- |
| Arrival dish (16 px deep, r56) | Giga hops out against the pull in every phase (10 start delays) |
| Ball trough (48 px wide, 32 px deep, r64) caught inside when it turns active | Held; she escapes at the latest 124 ticks later, when it stops |
| Standing still 1–2 tiles from a 2–3 wide pocket's lip while active (r48–80) | Dragged in and killed by the spikes |
| Walking away from the lip while active | Always escapes |
| Walking or dash jump over a 3-wide pocket (r56) while active (flat fixture) | Dies from every take-off position tested |
| Walking jump over a 2-wide always-on vault pocket (r48) | Clears it when taken within 32 px of the lip; from 36 px or more she is dragged into the spikes (runtime cut between 32 and 36 px) |
| Walking jump over any pocket while off | Clears it |

Simulated (ceiling wheels, `pull` 1.0, `grav` 0.6, r112, hub 64 px above the ceiling's underside and 144 px above the floor): standing or a tap jump under the hatch does nothing (her centre stays outside the circle). A held jump taken in the first 35 ticks of the 75-tick active window is caught and lifted through the hatch; holding toward the gallery floor once her feet are above it, she lands there 51–84 ticks after take-off. A jump taken later is lifted part way and drops back onto the floor below when the wheel stops (safe).

### Low-gravity bay (physics zone, `lowgrav` skin; new)

Record: `{ id, kind: 'physics', skin: 'lowgrav', rect: [x, y, w, h], gravity: 0.5, maxFall: 3.0 }`. While Giga's centre point is inside `rect` her gravity is ×0.5 and her fall is capped at 3.0 px/tick. Jump, kick, slide and walk speeds are unchanged (unlike water there is no drag). This generalises the existing water zone (`WATER_GRAV`, `WATER_MAXFALL`, `WATER_DRAG` become per-record values with water's numbers as the `water` skin's defaults).

| Move | Normal | Low gravity, open space | Low gravity under the lounge's 112 px headroom |
| --- | --- | --- | --- |
| Full jump: rise / distance / ticks | 51.5 px / 61.5 px / 40 | 105.6 px / 133.5 px / 88 | 86 px (bonks) / 100.5 px / 66 |
| Dash jump distance | 143.5 px | 311.5 px | 234.5 px |
| Tap jump (released at once) | 7 px | 10 px | 10 px |
| Bumper launch, plain / held | 108.75 / 157.5 px | 221 / 319.5 px | — |

Tell: chips and cards drift slowly upward in the bay, and Giga's landing dust floats.

### Hologram cards and marquee bulbs (pulse blocks, `card` and `bulb` skins; skins new, mechanic exists)

Existing `pulse` behavior: one-tile solid cells with on/off windows in the shared clock (period and windows per record, after the 60-tick grace). A cell turning on under Giga lifts her onto it or pushes her out sideways. Card tell: a card turning face up for the fade-in; bulb tell: the bulb filament glowing. The crossings listed below were simulated by the route bot from twelve clock phases each.

### Pinball bumpers (bounce pad, `bumper` skin; skin new, mechanic exists)

Existing `bounce` behavior: the pad is ordinary solid map cells; Giga resting on its top is launched at −7.5, or −9.0 with jump held on the contact tick; the release cut is suppressed while she rises. Plain rise 108.75 px (apex after 29 ticks), held 157.5 px (35 ticks). Tell: the bumper's ring lights and dings, the existing 4-tick compress and `bounce` cue.

## Route

| Section | Columns | Floor | Content |
| --- | --- | --- | --- |
| 1 Arrival Dock | 0–28 | 7 | Shuttle dock open to space. **Bumper lesson (harmless):** plinth B0 on the path; a plain bounce steered east near the top lands on the gantry (small energy). Walker. **Wheel lesson (harmless):** dish W0, 16 px deep. Casino doorway at col 28. |
| 2 Casino Floor | 29–123 | 7 | Slot hall (ceiling y16). Turret on its perch. **Card lesson (harmless):** a card blinks under the card shelf (small health). **Ball trough W1 (forced, costs time).** The coin chute (heart, secret), a 2-wide hole that the route hops. **Chip trench (forced, safe):** cards A and B over a 32 px trench. CP 1. **Pockets P1–P3 (lethal):** three wheels over spike pockets, a Drone over the first two. Turret on its perch, Lancer. Pachinko shaft A: a 160 px drop. |
| 3 Zero-G Lounge | 123 → 56 (west) | 17 | CP 2 at the shaft foot. Low gravity (cols 56–113, 112 px headroom). **Low-g lesson (harmless):** shelf L1 (small energy). Walker. **Bar counter (forced):** 64 px up, only a floaty jump makes it. **Lounge trough W4:** a wheel in low gravity. Drone. **Chip pit (lethal):** 80 px over spikes, only the low-gravity jump clears it. Pachinko shaft B: a 128 px drop. |
| 4 Counting Room | 56–175 | 25 | CP 3. **Pocket Q1 (lethal wheel).** Roller. **Trench T (lethal cards):** 160 px over spikes, 80 px headroom. Turret on its perch, Lancer. **The cage (forced lift):** a ceiling wheel over a hatch lifts Giga into the cashier gallery (row 19) over the cage wall. Hopper. Drop. **Q2 (lethal combo):** a card bridge over a wheel pocket. Large health. |
| 5 Exterior Marquee | 176–239 | 25 / 19 | CP 4 on the hull, open to space under the marquee sign. **Bumper B1 (forced lift)** onto the walkway; walkway bumper B2 on a chip stack; drop back to the hull. Walker. **Marquee bulbs (lethal chase):** three bulb pairs across a 14-tile void. **Pocket X1 (lethal wheel).** |
| 6 High-roller Vault | 240–303 | 25 | **Vault pockets V1–V3:** always-on wheels at full strength. A gold-lit notch in the ceiling (tank, secret). Rest: large health and large energy, then the `BOSS_ROOM` shutter at 304 (rows 22–24). |
| Arena | 304–319 | 25 | `BOSS_ROOM` copied at rows 14–27; `bossRoomY` 224. Boss marker col 315, row 24. |

Rhythm: calm dock, harmless bumper and wheel lessons → card lesson, trough that holds → chip trench → checkpoint → three lethal pockets with a Drone, turret, Lancer → wow drop down the pachinko shaft → checkpoint (rest) → floaty lesson, forced counter, wheel in low gravity, lethal chip pit → drop → checkpoint → lethal pocket, lethal card trench, turret and Lancer → wow lift through the cage → gallery Hopper, Q2 combo → supply and checkpoint (rest) → bumper ride over the marquee, lethal bulb chase over the void, last timed pocket → vault: three always-on pockets → rest and supplies → Graviton Beetle.

Bot timings (plain jumps, enemies not modelled): CP 1 at tick 939, CP 2 at 1,703, CP 3 at 2,489, the gallery at 3,610, CP 4 at 4,236, the vault at 4,922 and the door at 5,712.

## Full layout grid

Every cell of the 320×28 map, in five bands of 64 columns. The three ruler lines give the hundreds, tens and units of the global column; the number on the left is the row. Tiles are 16 px; row `r` has top y = 16·r and column `c` has left x = 16·c.

Authored map characters (what `levels.ts` would contain):

| Char | Meaning |
| --- | --- |
| `#` | Solid terrain |
| `=` | Alternate solid (gantry, card shelf, lounge shelf L1, marquee walkway) |
| `^` | Spike bed (lethal) |
| `.` | Air |
| `D` | Boss shutter (from `BOSS_ROOM`) |
| `@` | Start (col 2, row 6) |
| `C` | Checkpoint |
| `w` `f` `t` `h` `l` `r` | Walker, Drone, Turret, Hopper, Lancer, Roller |
| `e` `E` `p` `P` `L` | Small / large health, small / large energy, Extra Life |
| `B` | Boss position |

Metadata overlays, drawn on the grid for reading only. The authored map has the character in parentheses in these cells:

| Char | Meaning |
| --- | --- |
| `~` | Low-gravity bay (`.`) |
| `O` | Wheel hub cell, drawn only where the hub cell is air or spikes (`.` or `^`). The dish, trough, lounge-trough and Q2 hubs sit on solid cells and are listed in the [records](#roulette-wheels-physics-skin-wheel-new) |
| `!` | Pulse cell: hologram card or marquee bulb (`.`) |
| `%` | Bumper pad cells (`#` or `=`; the bounce record marks their top) |
| `;` | Hidden air: crown room and high-roller suite, painted as solid ground behind fake walls (`.`) |
| `*` | `heart-gravity` (a permanent record, not a map marker; supported by row 19) |
| `+` | `tank-ammo` (a permanent record; supported by row 19) |

```text
cols 0-63
     0000000000000000000000000000000000000000000000000000000000000000
     0000000000111111111122222222223333333333444444444455555555556666
     0123456789012345678901234567890123456789012345678901234567890123
  0  ............................####################################
  1  .............p..............#...................................
  2  ............===.............#...........e.......................
  3  ............................#..........===......................
  4  ................................................................
  5  ..................................t...!.........................
  6  ..@.....%%.......w................#.............................
  7  ######################..######################...###..####..!!..
  8  ##############################################...###..####......
  9  ####################################################..##########
 10  ####################################################..##~~~~~~~~
 11  ####################################################..##~~~~~~~~
 12  ####################################################..##~~~~~~~~
 13  ####################################################..##~~~~~~~~
 14  ####################################################..##~~~~~~~~
 15  ####################################################..##~~~~~~~~
 16  ############################################..........##~~~~~~~~
 17  ############################################..........##....####
 18  ############################################.*........##....####
 19  ####################################################..##....####
 20  ####################################################..##........
 21  ####################################################..##........
 22  ####################################################..##........
 23  ####################################################..##........
 24  ####################################################.e##..C.....
 25  ################################################################
 26  ################################################################
 27  ################################################################

cols 64-127
     0000000000000000000000000000000000001111111111111111111111111111
     6666667777777777888888888899999999990000000000111111111122222222
     4567890123456789012345678901234567890123456789012345678901234567
  0  ################################################################
  1  ............................................................####
  2  ............................................................####
  3  ..................f.........................................####
  4  ............................................................####
  5  ........................................t...................####
  6  ......C.................................#...l...............####
  7  !!..########...#######...#######...#####################....####
  8  ....########^O^#######^O^#######^O^#####################....####
  9  ########################################################....####
 10  ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~..........####
 11  ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~..........####
 12  ~~~~~~~~~~~~~~~~~~~~~~~~f~~~~~~~~~~~~~~~~~~p~~~~~~..........####
 13  ~~~~~~~~~~~~~~~~~~~~~~~~~~~~####~~~~~~~~~~===~~~~~..........####
 14  ~~~~~~~~~~~~~~~~~~~~~~~~~~~~####~~~~~~~~~~~~~~~~~~..........##..
 15  ~~~~~~~~~~~~~~~~~~~~~~~~~~~~####~~~~~~~~~~~~~~~~~~..........##..
 16  ~~~~~~~~~~~~~~~~~~~~~~~~~~~~####~~~~w~~~~~~~~~~~~~......C...##..
 17  .....###########....##########################################..
 18  ^^^^^###########....##########################################..
 19  ################################################################
 20  ................................................................
 21  ................................................................
 22  ................................................................
 23  ..................................t.............................
 24  ..............r...................#...........l.................
 25  ####...#############..!!..!!..##################################
 26  ####^O^#############^^^^^^^^^^##################################
 27  ################################################################

cols 128-191
     1111111111111111111111111111111111111111111111111111111111111111
     2233333333334444444444555555555566666666667777777777888888888899
     8901234567890123456789012345678901234567890123456789012345678901
  0  ##########################################################......
  1  ##########################################################......
  2  ##########################################################......
  3  ##########################################################......
  4  ##########################################################......
  5  ##########################################################......
  6  #################################################;;;;;;.........
  7  #################################################;;;;;;.........
  8  #################################################;L;;;;.........
  9  ##########################################################......
 10  ################################################................
 11  ################################################................
 12  ################################################................
 13  ################################################................
 14  ..............................##################................
 15  ..............................##################................
 16  .O............................##################................
 17  ..............................##################................
 18  ................h.............##################...........%%...
 19  ..########################....##################..........======
 20  ............##############....#########.......................##
 21  ............##############....#########.......................##
 22  ............##############....................................##
 23  ............##############....................................##
 24  ............##############.......!!!........E.....C...........##
 25  ################################^^^^^##################%%#######
 26  ################################################################
 27  ################################################################

cols 192-255
     1111111122222222222222222222222222222222222222222222222222222222
     9999999900000000001111111111222222222233333333334444444444555555
     2345678901234567890123456789012345678901234567890123456789012345
  0  ................................................################
  1  ................................................################
  2  ................................................################
  3  ................................................################
  4  ................................................################
  5  ................................................################
  6  ................................................################
  7  ................................................################
  8  ................................................################
  9  ................................................################
 10  ................................................################
 11  ................................................################
 12  ................................................################
 13  ................................................################
 14  ................................................################
 15  ................................................################
 16  ................................................################
 17  ................................................################
 18  ......p.........................................################
 19  ==========......................................################
 20  ................................................................
 21  ................................................................
 22  ................................................................
 23  ................................................................
 24  .............w..................................................
 25  ##################..!!..!!..!!..####...#################..######
 26  ##################..............####^O^#################^O######
 27  ##################..............################################

cols 256-319
     2222222222222222222222222222222222222222222233333333333333333333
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
 15  ##############;;;;;;;;;;;;;;####################################
 16  ##############;;;;;;;O;;;;;;#####################..............#
 17  ##############;;;;;;;;;;;;;;#####################..............#
 18  ##############;;;;;;;;;;;+;;#####################..............#
 19  ####################..###########################..............#
 20  ................................................#..............#
 21  ................................................#..............#
 22  ................................................D..............#
 23  ................................................D..............#
 24  ..................................E...P.........D..........B...#
 25  ..######..######################################################
 26  ^O######^O######################################################
 27  ################################################################
```

## Terrain rectangles

Global tile rectangles `[col, row, w, h, char]`, applied in order over a solid 320×28 mass. Markers are stamped next, then the `BOSS_ROOM` chunk at col 304, row 14 (rows 0–13 of cols 304–319 stay solid). Pulse cells are authored as `.`.

| # | Rect | Purpose |
| --- | --- | --- |
| 1 | [0,0,320,28,'#'] | Station mass; every space below is carved from it |
| 2 | [0,0,28,7,'.'] | Arrival Dock, open to space (rows 0–6; the map top is the ceiling) |
| 3 | [8,6,2,1,'#'] | Plinth under bumper B0 (pad top y96) |
| 4 | [12,2,3,1,'='] | Dock gantry (top y32): bumper lesson reward |
| 5 | [22,7,2,1,'.'] | Dish under wheel W0 (16 px deep, dry) |
| 6 | [29,1,95,6,'.'] | Casino Floor hall (cols 29–123, rows 1–6; ceiling row 0, y16; floor row 7, y112) |
| 7 | [28,4,1,3,'.'] | Casino doorway (rows 4–6) |
| 8 | [34,6,1,1,'#'] | Slot turret perch 1 |
| 9 | [39,3,3,1,'='] | Card shelf (top y48): card lesson reward |
| 10 | [46,7,3,2,'.'] | Ball trough under wheel W1 (cols 46–48, floor row 9, y144) |
| 11 | [58,7,10,2,'.'] | Chip trench (cols 58–67, floor row 9); cards A and B |
| 12 | [76,7,3,1,'.'] | Pocket P1 |
| 13 | [76,8,3,1,'^'] | Pocket P1 spikes (y128) |
| 14 | [86,7,3,1,'.'] | Pocket P2 |
| 15 | [86,8,3,1,'^'] | Pocket P2 spikes |
| 16 | [96,7,3,1,'.'] | Pocket P3 |
| 17 | [96,8,3,1,'^'] | Pocket P3 spikes |
| 18 | [104,6,1,1,'#'] | Slot turret perch 2 |
| 19 | [120,7,4,10,'.'] | Pachinko shaft A (cols 120–123), a 160 px drop into the lounge |
| 20 | [56,10,68,7,'.'] | Zero-G Lounge (cols 56–123, rows 10–16; ceiling row 9, y160; floor row 17, y272) |
| 21 | [106,13,3,1,'='] | Lounge shelf L1 (top y208, 64 px up): low-gravity lesson reward |
| 22 | [92,13,4,4,'#'] | Bar counter (cols 92–95, top y208, 64 px): forced low-gravity jump |
| 23 | [80,17,4,2,'.'] | Lounge trough under wheel W4 (cols 80–83, floor row 19, y304) |
| 24 | [64,17,5,1,'.'] | Chip pit (cols 64–68, 80 px) |
| 25 | [64,18,5,1,'^'] | Chip pit spikes |
| 26 | [56,17,4,3,'.'] | Pachinko shaft B (cols 56–59), a 128 px drop |
| 27 | [56,20,84,5,'.'] | Counting Room west (cols 56–139, rows 20–24; ceiling row 19, y320; floor row 25, y400) |
| 28 | [68,25,3,1,'.'] | Pocket Q1 |
| 29 | [68,26,3,1,'^'] | Pocket Q1 spikes |
| 30 | [84,25,10,1,'.'] | Card trench T (cols 84–93, 160 px) |
| 31 | [84,26,10,1,'^'] | Trench T spikes |
| 32 | [98,24,1,1,'#'] | Counting turret perch |
| 33 | [128,19,2,1,'.'] | Cage hatch (cols 128–129) in the Counting Room ceiling |
| 34 | [126,14,28,5,'.'] | Cashier gallery (cols 126–153, rows 14–18; ceiling row 13; floor row 19, y304) over the cage wall (cols 140–153, rows 20–24) |
| 35 | [154,14,4,6,'.'] | Gallery drop (cols 154–157), 96 px |
| 36 | [154,20,22,5,'.'] | Counting Room east (cols 154–175, rows 20–24) |
| 37 | [158,20,9,1,'#'] | Counting-machine hood over Q2 (cols 158–166, row 20): 64 px headroom |
| 38 | [160,25,5,1,'.'], [160,26,5,1,'^'] | Q2 spike bed, one tile below the floor (row 26, y416; cols 160–164) |
| 39 | [52,7,2,18,'.'] | Coin chute (cols 52–53, rows 7–24; floor row 25, y400), 288 px deep |
| 40 | [44,16,8,3,'.'] | Chute alcove (cols 44–51, rows 16–18; floor row 19, y304), opening on the chute's west wall |
| 41 | [176,0,64,25,'.'] | Exterior Marquee, open to space (cols 176–239, rows 0–24; hull floor row 25, y400) |
| 42 | [176,0,10,10,'#'] | Marquee crown: the sign, hanging from the map top against the west wall (underside y160) |
| 43 | [177,6,6,3,'.'] | Crown room (cols 177–182, rows 6–8; floor row 9, y144); hidden |
| 44 | [183,6,3,3,'.'] | Crown mouth (cols 183–185, rows 6–8), open on the sign's east face |
| 45 | [186,19,16,1,'='] | Marquee walkway (cols 186–201, top y304) |
| 46 | [187,18,2,1,'#'] | Chip stack on the walkway (top y288) under bumper B2 |
| 47 | [190,20,2,5,'#'] | Marquee post under the walkway (cols 190–191, rows 20–24): closes the hull, so B1 is the way on |
| 48 | [210,25,14,3,'.'] | Void V (cols 210–223, 224 px), open to the map bottom |
| 49 | [228,25,3,1,'.'] | Pocket X1 |
| 50 | [228,26,3,1,'^'] | Pocket X1 spikes |
| 51 | [240,20,64,5,'.'] | High-roller Vault (cols 240–303, rows 20–24; ceiling row 19; floor row 25) |
| 52 | [248,25,2,1,'.'] | Pocket V1 |
| 53 | [248,26,2,1,'^'] | Pocket V1 spikes |
| 54 | [256,25,2,1,'.'] | Pocket V2 |
| 55 | [256,26,2,1,'^'] | Pocket V2 spikes |
| 56 | [264,25,2,1,'.'] | Pocket V3 |
| 57 | [264,26,2,1,'^'] | Pocket V3 spikes |
| 58 | [276,19,2,1,'.'] | Vault hatch (cols 276–277), a gold-lit notch in the vault ceiling |
| 59 | [270,15,14,4,'.'] | High-roller suite (cols 270–283, rows 15–18; floor row 19, y304); hidden |

Interior back walls (painted like `paintFoundryBackWall`): every carved space except the two outdoor ones. The Arrival Dock and the Exterior Marquee are open to space and show the parallax (stars, Earth, strip towers). Casino Floor: slot-machine rows, drapes and chandeliers. Pachinko shafts A and B: pin boards and ball chutes. Zero-G Lounge: a cocktail bar under portholes with Earth below. Counting Room and gallery: counting machines, cashier windows, the cage bars. Coin chute and alcove: a coin shaft with a lamp. Vault: gold vault doors. Hidden cells (`jackpotHiddenCells`, painted as ground like `highwayHiddenCells`, with fake walls over the actors): `[177,6,6,3]` (crown room) and `[270,15,14,4]` (suite). The crown mouth (cols 183–185) and the vault hatch (cols 276–277) stay visible as air. The chute and its alcove are not hidden cells: the alcove's opening must show while Giga slides down the wall, and the camera audit below keeps the heart out of every main-route view.

## Hazard and platform records

Delays are extra ticks after the 60-tick grace. All rects and hubs are world pixels.

### Roulette wheels (`physics`, skin `wheel`; new)

Timed wheels run warning 0–45, active 45–120, off 120–180. All use `pull` 1.0.

| ID | Hub | r | `grav` | Timing | Where | Role |
| --- | --- | --- | --- | --- | --- | --- |
| `jackpot-wheel-dish` | [368,128] | 56 | 0.2 | timed, delay 0 | Dish, cols 22–23 | Harmless lesson |
| `jackpot-wheel-trough` | [760,144] | 64 | 0.2 | timed, 0 | Ball trough, cols 46–48 | Forced; holds Giga until it stops |
| `jackpot-wheel-p1` | [1240,128] | 56 | 0.2 | timed, 0 | Pocket P1 | Lethal |
| `jackpot-wheel-p2` | [1400,128] | 56 | 0.2 | timed, 0 | Pocket P2 | Lethal |
| `jackpot-wheel-p3` | [1560,128] | 56 | 0.2 | timed, 90 | Pocket P3 | Lethal, off-beat |
| `jackpot-wheel-lounge` | [1312,304] | 64 | 0.2 | timed, 0 | Lounge trough, cols 80–83 | In low gravity |
| `jackpot-wheel-q1` | [1112,416] | 56 | 0.2 | timed, 0 | Pocket Q1 | Lethal |
| `jackpot-wheel-cage` | [2064,256] | 112 | 0.6 | timed, 0 | Over the cage hatch (cols 128–129), in the gallery | Forced lift |
| `jackpot-wheel-q2` | [2600,416] | 56 | 0.2 | timed, 0 | Q2 spike bed | Lethal combo with the Q2 cards |
| `jackpot-wheel-x1` | [3672,416] | 56 | 0.2 | timed, 0 | Pocket X1 | Lethal |
| `jackpot-wheel-v1` | [3984,416] | 48 | 0.2 | `always: true` | Pocket V1 | Full strength |
| `jackpot-wheel-v2` | [4112,416] | 48 | 0.2 | `always: true` | Pocket V2 | Full strength |
| `jackpot-wheel-v3` | [4240,416] | 48 | 0.2 | `always: true` | Pocket V3 | Full strength |
| `jackpot-wheel-suite` | [4432,256] | 112 | 0.6 | timed, 30 | Over the vault hatch, inside the hidden suite | Tank: hidden lift |

### Low-gravity bay (`physics`, skin `lowgrav`; new)

| ID | Rect | Tiles | Values |
| --- | --- | --- | --- |
| `jackpot-lounge` | [896,160,928,112] | cols 56–113, rows 10–16 | `gravity` 0.5, `maxFall` 3.0 |

The bay stops at col 113, so CP 2 and the shaft A landing (cols 114–123) are at normal gravity, and so is shaft B: Giga drops into the Counting Room at full speed.

### Hologram cards and marquee bulbs (`pulse`, skins `card` and `bulb`)

| ID | Cells | Period | Window | Role |
| --- | --- | --- | --- | --- |
| `jackpot-cards-lesson` | (38,5) | 120 | [0,80) | Step from the floor (y112) to the card (y80) to the card shelf (y48) |
| `jackpot-cards-trench-a` | (60,7), (61,7) | 180 | [0,100) | Chip trench, first card pair |
| `jackpot-cards-trench-b` | (64,7), (65,7) | 180 | [50,150) | Chip trench, second pair |
| `jackpot-cards-count-a` | (86,25), (87,25) | 180 | [0,100) | Trench T, first pair |
| `jackpot-cards-count-b` | (90,25), (91,25) | 180 | [50,150) | Trench T, second pair |
| `jackpot-cards-q2` | (161,24), (162,24), (163,24) | 180 | [0,90) | Q2: a raised card bridge (top y384) that appears with the wheel's rattle |
| `jackpot-bulbs-a` (skin `bulb`) | (212,25), (213,25) | 180 | [0,100) | Void, first bulb pair |
| `jackpot-bulbs-b` (skin `bulb`) | (216,25), (217,25) | 180 | [40,140) | Second pair |
| `jackpot-bulbs-c` (skin `bulb`) | (220,25), (221,25) | 180 | [80,180) | Third pair |

Crossings (simulated): chip trench and trench T: hop onto pair A at phase 0–20, onto pair B once it is on (phase 52 or later), then to the far floor before B goes off at 150. Q2: wait outside the wheel's circle until it is off, walk to the lip, hop onto the cards when they appear (phase 0, when the wheel's warning also starts) and off the far end. Take-offs at phase 0–36 succeed; from phase 42 the wheel, active from 45, drags Giga into the spikes. Bulbs: hop onto A at phase 0–4, B from 42, C from 82, then to the far hull.

### Pinball bumpers (`bounce`, skin `bumper`)

| ID | Rect | Cells | Role |
| --- | --- | --- | --- |
| `jackpot-bumper-dock` | [128,96,32,16] | plinth (8,6), (9,6) | B0: harmless; a plain bounce steered east once Giga nears the map top lands on the gantry |
| `jackpot-bumper-hull` | [2928,400,32,16] | hull (183,25), (184,25) | B1: forced lift onto the walkway (plain apex feet y291, walkway top y304) |
| `jackpot-bumper-walkway` | [2992,288,32,16] | chip stack (187,18), (188,18) | B2: on the walkway; a held bounce reaches the crown mouth (Extra Life) |

There are no platforms, conveyors, crushers, collapsing floors, force zones or strike zones on this stage.

## Markers and permanents

| Col, row | Marker | Note |
| --- | --- | --- |
| 2,6 | `@` | Start |
| 13,1 | `p` | Gantry (bumper lesson) |
| 17,6 | `w` | Arrival Walker |
| 34,5 | `t` | Slot turret 1 on its perch |
| 40,2 | `e` | Card shelf (card lesson) |
| 53,24 | `e` | Coin chute floor |
| 58,24 | `C` | CP 3, foot of shaft B |
| 70,6 | `C` | CP 1, after the chip trench |
| 78,24 | `r` | Roulette Roller |
| 82,3 | `f` | Camera Drone over P1–P2 |
| 88,12 | `f` | Lounge Drone |
| 98,23 | `t` | Counting turret on its perch |
| 100,16 | `w` | Lounge Walker |
| 104,5 | `t` | Slot turret 2 on its perch |
| 107,12 | `p` | Lounge shelf L1 |
| 108,6 | `l` | Casino Lancer |
| 110,24 | `l` | Counting Lancer |
| 120,16 | `C` | CP 2, foot of shaft A |
| 144,18 | `h` | Gallery Dice Hopper |
| 172,24 | `E` | Before the exterior |
| 178,8 | `L` | Extra Life in the crown room |
| 178,24 | `C` | CP 4, the exterior doorstep |
| 198,18 | `p` | Walkway end |
| 205,24 | `w` | Exterior Walker, west of the void (its knockback points away from the void) |
| 290,24 | `E` | Vault rest |
| 294,24 | `P` | Vault rest |
| 315,24 | `B` | From `BOSS_ROOM` |

Permanents (new coordinates; they replace the registry values 136/8 and 248/9):

- `{ id: 'heart-gravity', stage: 'gravity', kind: 'heart', col: 45, floorRow: 19, clueRect: [52, 7, 2, 1] }` (bottom anchor x728, y304; the clue rect is the chute mouth in the casino floor).
- `{ id: 'tank-ammo', stage: 'gravity', kind: 'ammoTank', col: 281, floorRow: 19, clueRect: [276, 19, 2, 1] }` (bottom anchor x4504, y304; the clue rect is the vault hatch).

`UPGRADE_DATA` in `src/inventory.ts` must change to these coordinates and clue rects, and both IDs must join `UNGATED_IDS` (today every ID not in that list gets a `gateId`).

Twelve enemies: three Walkers, two Drones, three Turrets (all on perches), two Lancers, one Roller and one Hopper. None in the chute, the shafts, the cage hatch, on the walkway, over the void or in the vault. Every enemy marker is at least 176 px from the checkpoint on its own floor.

## Checkpoints, door and arena

| Item | Position |
| --- | --- |
| Start | col 2, row 6 (x40, y112) |
| CP 1 | col 70, row 6: casino floor after the chip trench, before the pockets |
| CP 2 | col 120, row 16: lounge floor at the foot of shaft A (Giga lands at x 1920 or more, so it activates on landing) |
| CP 3 | col 58, row 24: Counting Room floor at the foot of shaft B (she lands just west of it; it activates on her first steps east) |
| CP 4 | col 178, row 24: hull, at the exterior doorstep |
| Door | col 304, rows 22–24; pre-door retry point x`304*16-40` (4824), y400 |
| Arena | `BOSS_ROOM` at rows 14–27; floor row 25 (y400); `bossRoomY` 224 (`(door.bot+1)*16 − 176`), as on Glacier Base |

Each checkpoint has three clear columns on permanent floor with no hazard in the two rows above (checked by the script). No optional floor lies east of a checkpoint at its height (±16 px), so none activates one early: the gallery and suite (y304) are 32 px below CP 2's floor, the crown room (y144) 32 px below CP 1's, and the chute floor (y400) is west of CP 3. Retry restarts the wheels and cards with the world clock and the 60-tick grace.

## Secrets (implementer notes; the user wants to discover these in play)

Do not describe these placements to the user in chat. The three use different patterns: a pit-wall alcove off an optional coin chute (heart), the signature hazard as a hidden lift, taught first by the cage on the main route (tank), and a bumper chain into a room inside the marquee sign (Extra Life). Against earlier stages: the hidden ceiling-wheel lift is new; the pit wall follows the user's preferred pattern (Highway pier, Sky Turbine Mooring Well) but is entered by sliding the wall past a side opening, with no hazard at its foot; the bumper chain resembles the Bioforge's held-bounce funnel but ends in a sideways entry steered at the top of the bounce.

### Coin chute: `heart-gravity` (pit wall)

- **Clue.** A 2-wide hole in the casino floor (cols 52–53) between the ball trough and the chip trench. Unlike the pockets it has no spikes and no wheel: coins glint down its walls and a coin clinks when Giga stands at the lip. The camera (top of the map, so it shows 112 px below the casino floor) shows the shaft running down out of view. From the lounge's west end and from CP 3 the chute's lower part, its small energy and the alcove's mouth show through the walls as a lit coin shaft, with no visible way in from there.
- **Way in.** Drop in (the floor is dry, 288 px down). Holding toward the west wall while sliding, Giga passes the alcove's 48 px opening (rows 16–18, 208 px below the casino floor) and steps into it; a straight fall lands on the chute floor (small health), from which the opening is a 96 px kick climb. The heart lies at col 45, 7 tiles west of the opening.
- **Simulated.** Walking off the chute's west lip and holding left (sliding the west wall) enters the alcove; walking in without steering lands on the chute floor. Random input from the chute's lip reached the alcove floor in 49 of 2,000 sequences.
- **Exit.** Kick-climb the 2-wide chute (32 px between its walls). Random input within 360 ticks reached the casino floor in 475 of 1,500 sequences from the alcove and 865 of 1,500 from the chute floor. Nothing can trap her; there is no hazard in the chute.
- **Why it is sealed.** The alcove is enclosed by mass except for its opening; cols 54–55 separate the chute from the lounge and the Counting Room, and its floor (y400) is west of CP 3, so it cannot activate that checkpoint.
- Needs a positioned stage-check fixture: drop in, slide into the alcove, collect, climb out; negatives: the chute has no other exit, and a straight drop lands on the floor.

### High-roller suite: `tank-ammo` (signature hazard as a hidden lift)

- **Taught first.** The cage (main route) shows that a ceiling wheel over a hatch lifts Giga when she jumps into it while it spins, and that a late jump drops her back safely.
- **Clue.** A gold-lit 2-wide notch in the vault ceiling (cols 276–277), past the three always-on pockets. The suite above is hidden cells, so the notch reads as a 16 px recess. Its wheel is hidden too, but while it warns and spins its rattle plays and chips drift down through the notch.
- **Way in.** Stand under the notch and make a held jump while the wheel is spinning. The wheel (hub 64 px above the ceiling's underside, r112, `grav` 0.6) catches her and lifts her through; she holds toward the suite floor and lands on it. The tank is at col 281, 4 tiles east of the notch, behind the fake wall.
- **Simulated.** Take-offs at wheel phase 15–80 (the end of the warning and the first 35 active ticks; she is still rising when it turns on) reach the suite; other phases fall back to the vault floor. With the wheel removed, random input from eleven vault positions never entered the suite (0 of 6,000): the hatch's faces need her head already inside it, and a floor jump stops 2.5 px under the ceiling.
- **Exit.** Walk back onto the notch: when the wheel is off she drops to the vault floor between V3 and the rest area. From every one of 36 sampled phases she was back on the vault floor within 328 ticks (the wheel holds her over the notch while active, then lets go).
- Needs a positioned stage-check fixture: jump in during the active window, collect, exit; negatives: a jump during the off window does not enter, and the hatch cannot be climbed.

### Marquee crown: Extra Life (bumper chain)

- **Clue.** The marquee sign hangs over the hull west of the walkway. From the walkway and from every B1 and B2 bounce the sign's east face shows a dark gap in its bulbs (the mouth, cols 183–185, rows 6–8).
- **Way in.** Land on walkway bumper B2 with jump held (157.5 px: apex feet y130.5, inside the mouth's 48 px opening, whose floor is y144), then steer west at the top of the bounce. Simulated from the walkway: steering west 28–36 ticks after the first step (the runtime window, measured with real input; steering from 0–24 bonks her under the sign or drops her on the walkway, 40 and later carries her east onto the walkway or hull). A plain bounce (apex feet y179) can also get in with a kick off the sign's east face: in a search with held launches disabled, 50 of 4,000 sequences entered, all with kicks (optional challenge, kicks allowed).
- **Exit.** Walk east out of the mouth: from every position in the room she lands on the walkway or the hull within 134 ticks.
- **Why it is sealed.** The sign hangs against the exterior's west wall, so a kick climb up that wall meets the sign's underside. From the hull, with B2 removed, random input never reached the room (0 of 4,000); from the walkway without B2 also 0 of 4,000.
- Needs a positioned stage-check fixture: held B2 bounce, steer, collect, exit; negatives: a plain bounce with any steering and no kick never enters.

### Lesson rewards

- **Gantry (small energy).** A plain B0 bounce steered east once Giga nears the map top (from 22 ticks after the launch) lands on the gantry. Without B0, kicks still reach it (random search with the bumper removed: 15–41 of 1,500 from three dock positions); accepted (optional, one-tile kicks allowed).
- **Card shelf (small health).** Lesson card, then the shelf (20–69 of 1,500 random sequences from four floor positions, kicks allowed); accepted.
- **Lounge shelf L1 (small energy).** A low-gravity jump from the floor; 252–386 of 1,500 random sequences from four positions.
- **Walkway end (small energy)** and the **chute floor (small health)** pay off the walkway's dead end and the chute.

## Reachability audit

Every ledge, block and wall face, assuming run, jump, dash jump and wall kicks. Rows marked *search* were tested by the randomized input search with the code's wall probe.

| Place | Reachable how | Result |
| --- | --- | --- |
| Dock: map top, gantry, plinth B0 | Bounce or kicks | Small energy on the gantry; nothing above |
| Casino west wall above the doorway (col 28, rows 0–3) | Kick climb from the dock | The map top; nothing |
| Dish W0 (16 px) | Walk in | Lesson only |
| Card shelf (y48) | Lesson card, or kicks off its end | Small health |
| Casino ceiling (y16) | Jumps reach head y34.5 under it | Nothing |
| Ball trough (32 px deep) | Walk in | Main route (held while the wheel spins) |
| Coin chute and alcove | Drop in; kick climb out (*search*) | `heart-gravity`, small health |
| Chip trench floor (y144) | Fall in | Climb out (32 px), costs a few seconds |
| Pocket lips P1–P3 | Contact while falling into a pocket | Rescue kicks back to the side she came from |
| Shaft A walls | Possibly a kick climb from the lounge (not searched) | Only back to the casino floor; harmless |
| Lounge ceiling (y160) | Low-gravity jumps bonk at head y160 | Nothing |
| Counter top (y208) | Low-gravity jump; kicks off its 64 px face | Main route (kick alternative accepted) |
| Lounge shelf L1 | Low-gravity jump | Small energy |
| Lounge trough, chip pit | Walk in / fall | Wheel holds; spikes kill |
| Shaft B walls | Possibly a kick climb from the Counting Room (not searched) | Only back to the lounge; harmless |
| Counting Room ceiling (y320) | Floor jumps stop 2.5 px under it | Nothing |
| Cage hatch | Cage wheel only (*search*: 0 of 6,000 without it) | Main route |
| Cage wall (col 140 face) | Kick climb to the ceiling | Nothing; the hatch is 10 tiles west |
| Gallery drop walls | Kick climb from Counting Room east | Back into the gallery; harmless backtrack |
| Q2 hood (y336) | Head bonks under it | Nothing |
| Exterior west wall (col 175 face) | Kick climb | Meets the sign's underside; nothing |
| Walkway (y304) | B1 only (*search*: 0 of 4,000 without B1) | Main route; small energy at its end |
| Crown room | Held B2 bounce; plain B2 plus kicks (*search*) | Extra Life |
| Exterior east wall (col 240 face, rows 0–19) | Kick climb to the map top | Nothing; the crown is 54 tiles west |
| Void V | Bulbs only (*search*) | Main route |
| Vault ceiling and hatch | Hidden wheel only (*search*: 0 of 6,000 without it) | `tank-ammo` |
| Vault pockets V1–V3 | Jump from the lip | Main route |

**Boots.** An air dash adds about 56 px of horizontal travel and no height, and wheels ignore Giga during it. It could shorten waits at timed pockets (a dash from the lip during the warning) but not cross the void (224 px), trench T (160 px) or the Q2 bed under its hood without the bulbs or cards; this was not simulated and is a [risk](#open-questions).

**Helmet.** No brittle ceilings and no falling objects on this stage.

## Skip analysis and planned negative checks

Every main-route challenge was rechecked for kicks off one-tile faces (pocket lips, card and bulb cells, the walkway ends, perches). Every row is a static simulation.

| Challenge | Possible skip | Why it fails | Negative check |
| --- | --- | --- | --- |
| Trench T (cards over spikes, 160 px) | Dash jump; kicks off the lips | 160 px exceeds a dash jump; searched without cards: 0 of 12,000 | With the cards off, every approach dies or turns back |
| Cage | Kick climb into the hatch; jumps | The nearest wall is 10 tiles away; a floor jump stops 2.5 px short. First draft: the previous agent's ceiling wheel with `grav` 0.2 never lifted Giga (135 hub, radius and hold combinations); the cage wall stood 2 tiles from the hatch. Now `grav` 0.6 and the wall at col 140. Searched without the wheel: 0 of 6,000 | Without the wheel, no lift; a tap jump under the hatch does nothing |
| Q2 (card bridge, wheel) | Dash jump over; dash plus a kick off the pocket's lip | First draft (4-wide pocket with a 16 px air row over spikes, 80 px headroom): 266 of 3,000 crossed without the card, every one with a dash jump. With a 48 px hood: about 100 of 3,000. 5 wide: 25–28 of 3,000, by a dash off the lip, a fall into the pocket and a dash kick off its one-tile lip. Now a flush spike bed (no lip face), 5 wide, under the hood: 0 of 9,000 with the normal cycle and 0 of 9,000 with the wheel always on. Owner change (64 px hood, bed one tile below the floor): a dash jump now clears the bed without the cards; accepted | The bed kills a walk-off from the lip without the cards; jumps over it are allowed |
| Marquee bulbs over the void | Dash jump; kick climb up the far wall below the hull | First draft (12-wide void): 2 of 20,000 crossed by a dash jump into the void, a slide down the far wall (rows 25–27) and a kick climb. Widened to 14: 0 of 16,000 from the hull and 0 of 4,000 from the walkway (including dash bounces off B1 and B2) | With the bulbs off, every approach dies |
| B1 to the walkway | Kicks off the post or the walkway's end | The walkway end needs feet above y340; the post's kicks bonk under the walkway. Searched without B1: 0 of 4,000 | Without B1 the walkway is unreachable |
| Pockets P1–P3, Q1, X1 (timed) | Cross while active | Not a skip (they are jumps), but a walking jump over a 3-wide pocket died from every take-off while active, and so did a dash jump | Standing at the lip while active drags Giga in |
| Vault pockets V1–V3 (always on) | — | Must be jumped from within 32 px of the lip | A jump from 36 px or more is dragged into the spikes |
| Chip pit (low gravity) | — | A normal-gravity walking jump (61.5 px) cannot clear 80 px; the floaty jump clears it by 20 px. Widened draft (96 px) left a 4 px margin and was narrowed | — |
| Lounge counter | Kicks off its 64 px face | Same destination as the floaty jump; accepted (a step, not a hazard) | — |

## Camera audit plan (capture before handover)

The camera keeps Giga's feet at screen y176 and her centre at x128, clamped to the map (0–224 vertically, 0–4624 horizontally before the door). On the top deck the clamp shows 112 px below her feet. The bot's whole main route was replayed through these rules, tick by tick:

- `heart-gravity` was never in view (closest: 57 px outside the view's left edge, from the lounge's west end).
- The suite and `tank-ammo` are in view from the vault floor near cols 273–289 (the suite is only 96 px above it), and the crown room and Extra Life during the B1 and B2 bounces. Both rooms are hidden cells with fake walls drawn over the actors, so the camera shows painted ground there; captures must confirm that the fake walls cover the tank and the Extra Life.
- The alcove's east part (cols 49–51) is in view from the lounge's west end and from CP 3, as a lit room behind the chute; that is part of the heart's clue.

| Giga stands at | Must see | Must not see |
| --- | --- | --- |
| Casino floor at the chute lip (col 51, feet y112) | The chute running down out of view, coin glints | The alcove's opening (y256–304) and the heart |
| Sliding down the chute's west wall (feet about y240) | The alcove's opening appearing below her | — |
| Lounge west end (col 57, feet y272) and CP 3 | The chute and the alcove's mouth through the wall | The heart (col 45) |
| Under the cage hatch (col 128, feet y400) | The hatch, the gallery's light, the wheel's rim lights | — |
| Q2 lip (col 159, feet y400) | The cards, the spike bed, the wheel's ring | — |
| Walkway, at B2 (col 187, feet y304) | The sign's underside and the mouth's bottom row | The Extra Life (fake wall) |
| B2 bounce apex (feet y130–180) | The mouth | The Extra Life (fake wall) |
| Void lip (col 209, feet y400) | All three bulb pairs, the open void, the far hull | — |
| Vault floor under the notch (col 276, feet y400) | The gold notch, drifting chips while the wheel spins | The tank (fake wall) |

Also check that every carved interior has a back wall, that the pockets and the Q2 bed read as lethal from every take-off, that the chute's mouth shows no spikes, and that the hidden cells show as solid ceiling until Giga enters.

## Graviton Beetle

Unchanged from the [previous page's encounter](09-orbital-array.md#graviton-beetle-encounter): 28 HP, contact 4, projectiles and fields 3, shuffled three-attack bags (shell roll, orbit bolts, gravity patch) with full warnings and the low-HP recovery, Quake Driver and Tidal Burst as equal weaknesses (4 damage, 30-tick stun, guard first), Gravity Anchor as the reward, and the casino skin (a gold jewelled scarab; roulette-ball roll, thrown chips, a roulette-circle patch; the arena as a roulette table under chandeliers). Changes:

- The arena sits at the bottom of the map (rows 14–27, `bossRoomY` 224). `ROOM()` gives left 4880, right 5104, floor 400, top 256. Every position in the attack table must be read relative to `ROOM()`, not the old y0–176 band: Beetle's centre floor − 13 (y387), the patch's clamp 40 px inside the room bounds, bolt and wave heights from the floor, fountain lanes from top to floor.
- No wheels, cards or bumpers in the arena; the gravity patch is the boss's own field and does not use the stage's wheel mechanic.
- Recheck its damage against the decided Body armor (halved damage) and the Arms breaker shot (4 to bosses, unchanged).
- The current `beetle` entry in `src/boss-registry.ts` is a generic registry boss; the attack table still needs implementing.

## Art and audio notes

- The `gravity` theme exists only as an expansion palette with shape-drawn layers (`src/themes.ts`). It needs the full [art direction](../../../architecture/art-direction.md) pass with the stage-art skill, following the casino theme: deep navy space, magenta and cyan neon, gold trim, felt green, crimson carpet. Neon stays in its own ramps and must not blur the boundary between terrain and backdrop. Outdoor backdrop (dock and marquee): stars, Earth below, strip towers and marquee signs with chasing bulbs. Interiors as listed under [terrain rectangles](#terrain-rectangles).
- Spike beds: roulette pockets with chrome spikes (tips separated, see the spike-taper lesson); the Q2 bed one tile below the counting-machine floor.
- Wheel skin: a roulette wheel set into the floor (or ceiling) at the hub, with a ring of rim lights tracing the circle of pull while warning and active; the ball rattles round the rim during the warning, the wheel spins and chips stream toward the hub while active. Ceiling wheels hang upside down above their hatch.
- Low-gravity skin: drifting chips and cards, floating landing dust, portholes with Earth.
- Card skin: a giant holographic playing card that turns face up for the fade-in and flickers before it vanishes. Bulb skin: a marquee bulb pair whose filament glows in the tell; the three pairs light in sequence like a chase.
- Bumper skin: a pinball bumper with a lit ring and a ding.
- Clues: coin glints and a clink at the chute; the gold notch, rattle and drifting chips at the vault hatch; the dark gap in the sign's bulbs.
- Enemy palette: a `gravity` entry in `ENEMY_PALS` with the casino skins (security Walker, eye-in-the-sky Drone, slot-machine Turret, dice Hopper, roulette-ball Roller; the Lancer as a doorman with a shield), main hue chosen against the navy and neon in the stage scenes per the one-hue lesson.
- Audio: wheel rattle (warning), spin loop (active), slow-down (off); card flip and flicker; bulb buzz; the existing `bounce` cue for bumpers with a ding variant; coin clink at the chute. The `gravity` song exists in `src/music.ts` (146 BPM); a lounge feel is optional.

## Engine work required

The items below are implemented in the working tree (see [verification](#verification-of-this-design)); this list records what the layout depends on. Following the stored user preference, the hazard runtime changes (items 1–3) should go to a Sonnet agent, while the layout stays with the stage designer.

1. **Gravity well** (`kind: 'physics'`, `skin: 'wheel'`): validation of `hub`, `r`, `pull`, `grav`, `always`, `delay`; the timed state (warning 45, active 75, off 60 after the grace and delay) or always active; while active and Giga's centre is within `r`, a collision-resolved horizontal move of `pull · dx/d` after her own move and `grav · dy/d` added to her vertical speed (rise cap −2.8, fall cap `MAXFALL`); air dash ignores it; reset with the world clock on retry; types in `src/types/model.d.ts`; art (rim-light ring, wheel, ball, chips) and the rattle/spin cues. Proposal: no effect on enemies, items or shots.
2. **Low-gravity zone** (`kind: 'physics'`, `skin: 'lowgrav'`): turn `WATER_GRAV`, `WATER_MAXFALL` and `WATER_DRAG` into per-record values (`gravity`, `maxFall`, `drag`) with water's numbers as the `water` skin's defaults; `lowgrav` uses 0.5, 3.0 and no drag, and no splash; drifting-chip particles.
3. **Skins:** `WORLD_SKINS.physics` gains `wheel` and `lowgrav` (both named by the record, since a theme default cannot pick between them); a skin table for `pulse` with `card` (the `gravity` default) and `bulb`; `WORLD_SKINS.bounce.gravity = 'bumper'`; art in `src/world-art.ts`, sounds in `src/audio.ts`.
4. **Hidden-room reveal** (proposal, shared with the Overgrown Bioforge page's item 4): `jackpotHiddenCells` in the loader's hidden-cell switch with fake walls over the actors works today; a reveal while Giga is inside would show her and the reward. Without it Giga is concealed inside the crown room and the suite, as in the Aqueduct's Heart tunnel.
5. **`gravity` theme art** (terrain, spike pockets, sky/far/mid, `paintJackpotBackWall()`) and the `gravity` enemy palette.
6. **Stage content:** `jackpotRects`, `jackpotMarkers`, `jackpotChunks()` copying `BOSS_ROOM` at rows 14–27 (door rows 22–24, `bossRoomY` 224), `LEVEL_DATA.gravity` gimmicks and permanents.
7. **Registry:** `UPGRADE_DATA` coordinates and clue rects for `heart-gravity` (45/19, clue [52,7,2,1]) and `tank-ammo` (281/19, clue [276,19,2,1]), both added to `UNGATED_IDS`; the placement registry in the [campaign plan](../README.md) updated.
8. **Graviton Beetle** class reading `ROOM()`, registered in `src/boss-registry.ts`.
9. **Tools:** `tools/check-stages.cjs` needs a `gravity` entry (start row 6, checkpoints (70,6), (120,16), (58,24), (178,24), `ARENA_ROW` 14); a `tools/check-jackpot.cjs` route check with the main route with and without enemies through the Beetle and Gravity Anchor, positioned fixtures for the chute, the suite lift and the crown, the negatives above, recovery (a late cage jump and the drop back, a fall from the chip trench, a missed bulb or card window) and every checkpoint retry; `tools/check-world.cjs` coverage for wheels (pull, lift, timing, reset) and low gravity.

The existing pulse-block, bounce-pad, spike, hidden-cell and fake-wall behavior is used unchanged.

## Verification of this design

Runtime checks now exist: `node tools/check-jackpot.cjs` (add `--structure` for the map and record checks only) runs the whole route, secrets, negatives, recovery and checkpoint retries with real input through `tools/jackpot-route.cjs`, and passes. `node tools/check-world.cjs` and `node tools/check-stages.cjs` pass with the `gravity` entries. The checks found three places where the runtime differs from the estimates below, and the checks assert the runtime values: the crown steer window is 28–36 ticks (not 32–60); the vault cut is between 32 and 36 px (not 30); and a walking jump from the P1 lip itself (x 1212+) crosses while the pull is active, so only jumps from 1–2 tiles back (x 1196–1208) die. Standing at the lip still drags Giga in.

The design-time evidence below was scratch-script only, not runtime checks. Scratch Python scripts authored the map from the tables above and:

- **Static checks:** 28 rows of 320 cells; every marker on air with solid support (fliers excepted); every pulse cell air in the authored map; every bumper on solid cells; every turret on a one-tile perch; every checkpoint with three clear columns on floor and no hazard above; enemy distances to checkpoints.
- **Main route bot:** plain jumps (held up to 22 ticks) at listed take-off columns, waiting outside each wheel's circle for its rest, riding the cage lift and the bumpers, no dash and no kicks: reached the door column at tick 5,712 (snapper-free stage; enemies not modelled), with the same checkpoint ticks for start delays of 0–160 ticks. Each segment was also run alone from twelve clock phases.
- **Randomized searches** (segments of held direction, jump held 0–22 ticks, dash pressed at segment starts, a 60% chance to kick on wall contact; 300–360 ticks per sequence; random clock phase): the results quoted in the secrets, reachability and skip sections.
- **Scripted checks:** wheel drag and escape (pocket idle, walk-away, walking and dash jumps, trough hold time), cage and suite lifts by phase, Q2 take-off phases, vault take-off distances, low-gravity and bumper jump table, crown entry by steering time, crown and suite exits, chute entry.
- **Camera:** the bot's route replayed through the camera rules, with the reward and hidden-room rectangles.

The searches under-approximate an expert: their input family is finite, and they do not model enemies, knockback, the Boots air dash or the Helmet. The wheel and low-gravity numbers are proposals; if implementation changes them (for example a different pull formula), every wheel result above must be rerun. "Unreachable" results are evidence backed by the margins quoted above, not proof; they must be confirmed by real-input route checks once the stage exists. Controller feel, readability and fun need the user's playtest.

## Open questions

- **Gravity Anchor revisit.** The rework suggests a material that the stage's own reward affects on a revisit (a magnetic coin cart). This layout has none, to avoid a new material family; a cart cache could be added later without changing the route.
- **Wheels and enemies.** The proposal leaves enemies unaffected. Letting wheels drag enemies (Rollers into pockets) would fit "hazards are also tools" but would move encounters; decide before implementation.
- **Boots at timed pockets.** An air dash (wheels ignore Giga during it) may let an expert cross a timed pocket while it pulls; not simulated. Acceptable for an armor part, but the stage check should measure it.
- **Hidden-room reveal** (engine item 4) is a proposal; the Aqueduct precedent (Giga concealed inside) is the fallback.
- **Wheel numbers** (`pull` 1.0, `grav` 0.2 and 0.6, radii 48–112, the 45/75/60 cycle) are design values; route checks with real input should confirm the pull reads and feels fair before tuning placements.
