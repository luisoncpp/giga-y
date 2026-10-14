# Citadel Ramparts: redesign layout

Status: **implemented in the working tree (2026-10-10, uncommitted), not yet playtested.** The map, the portcullis, trapdoor and blower skins, the Aegis Warden and a real-input route check are in place; the exterior art pass and the owner playtest are not. Deviations from this page, made after route measurement: the field turret, its perch and the Walker moved two tiles east (turret at column 19), because the siege platform above columns 14–16 stopped plain jumps from clearing the perch at column 17; the main route then needs no G0 lift. The Warden has the specified 32 HP. Implementation ledger: [IMPLEMENTATION](../IMPLEMENTATION.md). This page replaces the 24-screen 14-row manifest in the [previous Citadel Ramparts page](10-citadel-ramparts.md) (kept unchanged for its identity, exit rules and Warden contract) with a 384×28 layout. Its fans, pistons, conveyors, shuttle platforms and gate rules are superseded. Mechanics or skins that do not exist yet are marked **new** and listed under [engine work required](#engine-work-required). Return to the [campaign plan](../README.md).

The layout was authored as rectangles and markers in a scratch Python script, and the grid below was generated from it. The script checked row widths, marker support, turret perches, checkpoint sanctuaries (three clear columns on floor, no force zone or crusher column in the two rows above), enemy distances to checkpoints, and that every crusher column passes the `src/world.ts` validation (integer rect, width ≥ 16, height ≥ 76) with air along the head's whole path. It simulated movement with the player constants from `src/player.ts` (`JUMPV −5.2`, `GRAV 0.25`, `MAXFALL 5.5`, `WALK 1.5`, `DASH 3.5`, `KICKV −5.0`, `WALLSLIDE 1.1`, the jump-release cut at −1.2, the 7-tick kick lock), the force-zone rules of `applyWorldForces` (1.0 px/tick grounded, 1.4 airborne, updraft −0.6 per tick to the −2.8 cap, the 45/75/60 timed cycle after the 60-tick grace and `delay`) and the crusher rules of `worldCrusherOffset` and `resolveWorldSolids` (fixed 180-tick cycle, 20 px head, solid top, side block, underside bonk, pin death). The wall probe matches the code: `solidAt` at y+6 and y+h−6, so **any solid cell, even a one-tile lip, is kickable** while Nova's feet are within about [top+6, bottom+20) of it. A randomized input search (thousands of jump, dash, direction and kick sequences per target) was run against every main-route challenge and every sealed or optional area with that probe, and a scripted bot walked the whole main route with plain jumps only. **These are static simulations, not route checks with real input.** Enemies, knockback, the Boots air dash and the Helmet ram are not modelled.

## Identity

| Field | Value |
| --- | --- |
| Stage ID / name | `fortress1` / CITADEL RAMPARTS (campaign stage 10, the first fortress mission) |
| Theme / music / boss | `fortress` / `fortress1` (exists in `src/music.ts`, 150 BPM) / `warden` (AEGIS WARDEN) |
| Unlock and clear | Unlocked after all eight masters; grants no weapon. Clear saves `fortress1` and introduces `fortress2` (unchanged from the [previous page](10-citadel-ramparts.md#art-music-and-exit)) |
| Size | 384×28 tiles (24 chunks), carved from a solid mass by `rampartsRects` / `rampartsMarkers` (proposed names); `BOSS_ROOM` copied at cols 368–383, rows 0–13, so `bossRoomY` is 0 |
| Floors | Siege Field, ditch banks, counterscarp, forecourt and gate passage: row 21 (y336). Winch hall: row 15 (y240). Wall walk: row 9 (y144). Bailey and gatehouse lift room: row 19 (y304). Gatehouse roof, inner-moat pillar, keep terrace and arena: row 11 (y176) |
| Shape | **Escalade: two assaults.** Low → high → middle → high. The run crosses the Siege Field at the foot of the citadel, bridges the ditch and moat on gusts, climbs the gate tower to the wall walk (192 px up), runs the wall walk east through two gate towers, drops 160 px into the bailey, then climbs the keep gatehouse (128 px up) and gust-bridges the inner moat to the keep terrace and the arena |
| Signature hazard | Remix of the crusher and the force zone: **portcullis gates** (crusher, `portcullis` skin, **new**) and **gusts** (force, `blower` skin, **new**). Fortress twists: portcullis heads as lifts (and, once, as a lift *down*), gusts that carry Nova across gaps too wide for any jump, and gates coupled to blowers that blast while the gate is down |
| Other mechanics | None. Stakes and caltrops (spike tiles) are the only lethal surface. No conveyors, platforms, collapsing floors, strike zones or pulse blocks |
| Materials | None (see [open questions](#open-questions)) |
| Permanents | **None.** All fifteen permanent IDs belong to master stages; no `UPGRADE_DATA` change |
| Optional rewards | Two Extra Lives (barbican roof, sally cellar), two caches (sally cellar large energy; postern tunnel large health and large energy) and lesson supplies |

## Design rules for this stage

- Main route: run, jump and the Nova Buster only. No dash, wall kick, special weapon or armor is ever required. A scripted bot crossed the whole map with plain jumps, the two lift gates, the updraft and the gust bridges (see [verification](#verification-of-this-design)).
- No weapon-keyed doors or controls and no materials. All three secrets are reached with the base kit: the signature hazard as a lift down (sally cellar), a pit-wall alcove (postern tunnel) and an expert gust-and-dash climb to a teased item (barbican roof).
- The stage's verb is **reading the machine**. Every gate warns for 45 ticks (floor shadow, rattling chains), slams, holds 30 ticks and winches up for 60; every gust warns for 45 ticks (pennants lift, blower louvres open), blows for 75 and rests for 60. Tower gates are coupled to their blowers: the blower blasts while its gate is down. The player learns to wait for both to settle, to ride a slammed gate up, and to jump into a gust as it opens.
- **Shape: escalade (low → high → middle → high).** The other stages:
  - Highway is deck → street → deck and the Foundry high → low → high, both starting high; Glacier descends to a bottom arena.
  - Storm Reactor is low → high → low; Sky Turbine ascends monotonically from the map bottom to its crown.
  - Seismic Quarry is a valley (rim, descent, climb out); Tidal Aqueduct is a sawtooth (high, low, high, low, high, low), ending low; Overgrown Bioforge is a swing (middle, top, bottom, middle).
  - Jackpot Orbit is a switchback descent with a westward leg.
  - Ramparts is the only stage with two separate climbs: it starts low, rises to the top band, falls back to the middle and climbs again to finish high. That is the shape of storming outer defenses: outworks at the foot of the wall, escalade, the wall walk, the drop into the bailey, the assault on the keep.
- Lethal falls only into visible stakes (the moat and the inner-moat spans, one row below the take-off floor) and caltrops (breaches B3 and B4, one row below the walk). Every blind drop lands on safe floor that leads back: the dry ditch (96 px; steps back to the field), the winch hall under breaches B1 and B2 (96 px; the updraft returns her), the forecourt under the wall walk's west end (192 px), and the bailey at the foot of the stair shaft (160 px, the main route).
- Machicolations are the anti-climbing language: every wall top that a lift or gust must reach overhangs its face by three tiles (two over the forecourt), so a wall-kick climb up the face bonks under it. Interior climbs go through two-tile slots in ceilings at least 80 px above the floor below and at least 96 px from the nearest wall, so no face is in kick range.
- No enemy flies or shoots over a gust bridge: a hurt Nova is not in `normal` state, `applyWorldForces` skips her, and she would drop into the stakes.
- Turrets stand on a one-tile perch.
- Final-act tuning: about 36 HP plus some optional equipment and every special weapon (all eight masters are beaten). Enemy groups are denser than in the masters (a Lancer at each gate room, a Walker, turret, Bomber and Lancer on the open walk, a Juggernaut with a Hive Carrier, two Gnats and a Hopper in the bailey), with rests and three checkpoints after the pressure sections. Body Anchor Plating halves conventional damage; recheck the fights against it.
- Gust teach order: harmless lift over flat field (G0) → forced always-on bridge over a dry ditch (G1, a fall costs a climb back) → timed bridge over the stake moat (G2, lethal) → timed updraft through the wall walk (U1, a miss drops her back into the hall) → harmless tailwind on flat walk → tailwind that throws a jump past its island into the hall (B1/B2, costs progress) → the same over caltrops (B3/B4, lethal) → two timed bridges in sequence after a lift (G3a/G3b, lethal finale).
- Portcullis teach order: the jammed barbican gate that stops 32 px above the floor (P0, harmless: it shows the tell, slam and winch and cannot reach her) → lift gate L1 (forced; board the slammed head) → T1 gate (lethal pin, the coupled headwind pushes her away from it) → T2 gate pair (lethal combination: the east blower pushes her back under the west gate) → lift gate L2 (forced, then the finale bridges). The trapdoor (a gate that carries Nova down) is the hidden use.
- Coupling teach order: barbican (harmless: the wind just pushes her back) → T1 (wait for the gate and the wind together) → T2 (lean into the wind while waiting between gates).

## Mechanics as used here

### Portcullis gates (crusher, `portcullis` skin; skin new, mechanic exists)

Existing `crusher` behavior, unchanged: `rect` is the full column; the 20 px head hangs 28 px below the rect top when raised and travels to the rect bottom. Fixed 180-tick cycle after the 60-tick grace and `delay`: warning 0–45 (floor shadow), slam 45–53 (accelerating), hold 53–83, rise 83–143 (slow), rest 143–180. The head is fully up for 82 consecutive ticks (rest + next warning). The head is solid: its top carries riders, its sides block, its underside bonks. Driving Nova into terrain kills her when her centre is under it; edge contact during the slam deals 3 and shoves her out. Slamming or holding heads kill enemies and deflect shots.

| Use | Records | Numbers (simulated) |
| --- | --- | --- |
| Jammed gate (harmless) | P0 | Column bottom 32 px above the floor (slammed head bottom y304, floor y336). Walking or jumping under it at every phase never killed Nova (36 phases × walk and jump); a jump into the descending head is pushed back down to the floor |
| Tower gate | P2, P3a, P3b | 48 px passage, head 20 px, 48 px travel; the raised head sits in a 2-tile slot above the passage. Walking through takes 31 ticks of the 82 up |
| Lift gate | L1 (80 px), L2 (112 px) | Board the slammed head (top 20 px above the floor) from beside the column during the hold; it carries the rider up in 60 ticks to 4 px above the floor of the room above (the raised head fills the floor slot and stands 4 px proud, so walking back across it takes a hop: crusher sides block). Simulated L1 boarding: hops at phases 48–84 reach the hall. Standing centred under either column dies at the next slam from every phase |
| Trapdoor (hidden) | the sally trapdoor | The raised head is flush with Room A's floor (4 px proud of the cellar's ceiling side); standing on it at the slam rides it 76 px down into the cellar and, if she stays, back up (simulated from three phases) |

### Gusts (force zone, `blower` skin; skin new, mechanic exists)

Existing `force` behavior, unchanged: push 1.0 px/tick grounded and 1.4 airborne along `dir` (clamped to 1.4 in total), an upward component subtracts 0.6 from vertical speed per tick down to −2.8 and clears `onGround`; the jump-release cut applies first, so an unheld rider rises at about 1.65 px/tick. Timed zones run warning 0–45, active 45–120, off 120–180 after the 60-tick grace and `delay`; `always` zones never stop. Air dash ignores them; they move grounded enemies and items. Diagonal `dir: [1, −1]` (lift and push) is valid in `validateWorldMetadata` but no current stage uses it.

| Move | Result (simulated) |
| --- | --- |
| Jump into a diagonal gust bridge, holding jump and right | She rises to the zone's top edge and floats there, carried at 2.9 px/tick (1.5 walk + 1.4 push); 1.4 if she stops steering |
| G1 (always on, 176 px ditch) | Crossed from every phase in 103 ticks while steering |
| G2 (timed, 160 px moat) | Take-off phases 10–75 cross (65-tick window: a jump taken late in the warning is caught in the air when it turns on), in 82–109 ticks; any other phase lands in the stakes. Tap jumps cross from phases 30–75 |
| G3a / G3b (timed, 160 px spans) | Take-off phases 10–75 cross each span, in 75–109 ticks |
| Tailwind (`[1, 0]`) walking jump | About 119 px instead of 62, so a jump meant for a 3-tile island 3 tiles away overshoots into the next breach |
| Headwind (`[−1, 0]`) | Walking into it nets 0.5 px/tick; standing still she drifts back at 1.0 |
| U1 updraft (timed, 32 px wide) | Stepping into the zone at any phase, she waits in it and is lifted when it turns on; holding jump she clears the walk slot and steps onto the walk |

Tell (skin): bronze blower housings with louvres at the upwind edge, streaks along `dir` through open cells, and pennants on the battlements that hang limp, lift during the 45-tick warning and fly flat while the gust blows (the Sky Turbine wind sock's role).

## Route

| Section | Columns | Floor | Content |
| --- | --- | --- | --- |
| 1 Siege Field | 0–35 | 21 | Start among siege works under the citadel's walls. **Gust lesson G0 (harmless):** a timed diagonal gust over flat ground lifts Nova and drops her; steered east she lands on the siege platform (small energy). Walker, Gnat. **Barbican (harmless):** the jammed portcullis P0 slams to 32 px above the floor while its blower pushes her back; she walks under it. The Extra Life on the barbican roof is in view (teased). Turret on its perch |
| 2 Ditch and moat | 36–62 | 21 | **Outer ditch G1 (forced, safe):** an always-on gust bridge over an 11-tile dry ditch; a fall lands 96 px down on dry floor (small health) with steps back to the field. Counterscarp (rest). **Moat G2 (lethal):** a timed gust bridge over 10 tiles of stakes |
| 3 Gate tower | 63–131 | 21 → 15 → 9 | Forecourt, **CP 1**. Gate passage (Room A, 80 px tall): Gate Lancer; **lift gate L1 (forced)** through the ceiling into the winch hall; the trapdoor in the passage's east bay (sally cellar, secret). Winch hall: Crawler; **updraft U1 (forced, safe)** through a slot in the wall walk |
| 4 Wall walk | 78–229 | 9 | Tower-top rest (large health). **Tailwind lesson (harmless).** **Breaches B1/B2 (costs progress):** two 3-tile breaches around a 3-tile island, a tailwind that throws a jump into the hall below. **Breaches B3/B4 (lethal):** the same over caltrops. **Tower T1:** a gate with a coupled headwind (small energy in the winch niche). **CP 2.** Walker, merlon turret, Bomber, Lancer. **Tower T2 (lethal combination):** two gates with a 6-tile refuge; the east blower pushes her back under the west gate while she waits. Shellguard. **Stair shaft:** a 160 px drop (postern tunnel, secret, in its wall) |
| 5 Bailey | 230–292 | 19 | Postern under the inner tower, **CP 3**, then the killing ground: Hopper, two Gnats, Juggernaut, Hive Carrier, turret on its perch |
| 6 Keep gatehouse | 292–315 | 19 → 11 | Room G: Gatehouse Lancer; **lift gate L2 (forced)** 112 px up through the roof slot |
| 7 Inner moat | 316–338 | 11 | **G3a and G3b (lethal finale):** two timed gust bridges of 10 tiles each, offset by 90 ticks, with a 3-tile pillar between |
| 8 Keep terrace | 339–367 | 11 | Rest: large health and large energy; the shutter at col 368 |
| Arena | 368–383 | 11 | `BOSS_ROOM` at rows 0–13; `bossRoomY` 0; boss marker col 379, row 10 |

Rhythm: calm start, harmless gust and gate lessons, teased Extra Life → forced ditch bridge → rest on the counterscarp → lethal moat bridge → checkpoint → Lancer at the lift gate, forced lift, forced updraft (a miss is safe) → rest on the tower top → harmless tailwind, overshoot pair (costs progress), lethal pair → T1 gate and wind → checkpoint → open-walk fight (Walker, turret, Bomber, Lancer) → T2 gate pair with the wind pushing back (lethal combination) → Shellguard → wow drop down the stair shaft → checkpoint (rest) → bailey killing ground (Juggernaut, Hive Carrier, Gnats, Hopper, turret) → Lancer and the gatehouse lift → lethal double bridge over the inner moat → rest and supplies → Aegis Warden.

Bot timings (plain jumps, enemies not modelled, waiting at each machine): CP 1 at tick 737, CP 2 at 2,201, CP 3 at 3,458 and the door at 5,048 (84 s). From start delays of 0–160 ticks the bot always finished; arrival ticks vary by up to 180.

## Full layout grid

Every cell of the 384×28 map, in six bands of 64 columns. The three ruler lines give the hundreds, tens and units of the global column; the number on the left is the row. Tiles are 16 px; row `r` has top y = 16·r and column `c` has left x = 16·c.

Authored map characters (what `levels.ts` would contain):

| Char | Meaning |
| --- | --- |
| `#` | Solid terrain |
| `=` | Alternate solid (the siege platform) |
| `^` | Stakes and caltrops (lethal) |
| `.` | Air |
| `D` | Boss shutter (from `BOSS_ROOM`) |
| `@` | Start (col 2, row 20) |
| `C` | Checkpoint |
| `w` `t` `l` `c` `b` `s` `h` `g` `J` `H` | Walker, Turret, Lancer, Crawler, Bomber, Shellguard, Hopper, Gnat, Juggernaut, Hive Carrier |
| `e` `E` `p` `P` `L` | Small / large health, small / large energy, Extra Life |
| `B` | Boss position |

Metadata overlays, drawn on the grid for reading only. In these cells the authored map has `.`:

| Char | Meaning |
| --- | --- |
| `/` | Diagonal gust (`dir [1, −1]`): G0, G1, G2, G3a, G3b |
| `>` / `<` | Tailwind / headwind (`dir [1, 0]` / `[−1, 0]`) |
| `!` | Updraft U1 (`dir [0, −1]`) |
| `\|` | Crusher column air from the housing to the slammed head (gates, lifts, trapdoor) |
| `;` | Hidden air painted as ground behind fake walls: the sally cellar and the postern tunnel |

```text
cols 0-63
     0000000000000000000000000000000000000000000000000000000000000000
     0000000000111111111122222222223333333333444444444455555555556666
     0123456789012345678901234567890123456789012345678901234567890123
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
 12  ...........................L....................................
 13  ..................g...###||###..................................
 14  ......................###||###..................................
 15  .......//////..p......###||###..................................
 16  .......//////.===.....<<<||<<<......///////////......//////////.
 17  .......//////.........<<<||<<<......///////////......//////////.
 18  .......//////.........<<<||<<<......///////////......//////////.
 19  .......//////......t..<<<<<<<<......///////////......//////////.
 20  ..@....//////......#.w<<<<<<<<......///////////......//////////.
 21  ####################################///////////######//////////#
 22  ####################################................#^^^^^^^^^^#
 23  #####################################...............############
 24  #####################################...............############
 25  ######################################..............############
 26  ######################################....e.........############
 27  ################################################################

cols 64-127
     0000000000000000000000000000000000001111111111111111111111111111
     6666667777777777888888888899999999990000000000111111111122222222
     4567890123456789012345678901234567890123456789012345678901234567
  0  ................................................................
  1  ................................................................
  2  ................................................................
  3  ................................................................
  4  ........................................>>>>>>>>>>....>>>>>>>>>.
  5  ........................................>>>>>>>>>>....>>>>>>>>>.
  6  ........................................>>>>>>>>>>....>>>>>>>>>.
  7  ........................................>>>>>>>>>>....>>>>>>>>>.
  8  ...............................!!...E...>>>>>>>>>>....>>>>>>>>>.
  9  ..............#################!!#####################...###...#
 10  ..............###..............!!...............................
 11  ................#..............!!...............................
 12  ................#..............!!...............................
 13  ................#......||......!!...............................
 14  ................#......||......!!...............c...............
 15  ................#######||#######################################
 16  ................#......||..............#########################
 17  ................#......||..............#########################
 18  .......................||..............#########################
 19  .......................||.........||...#########################
 20  ...C...................||...l.....||...#########################
 21  ##################################||############################
 22  ##################################||############################
 23  ##################################||############################
 24  ############################;;;;;;;;;;;#########################
 25  ############################;;;;;;;;;;;#########################
 26  ############################;;L;P;;;;;;#########################
 27  ################################################################

cols 128-191
     1111111111111111111111111111111111111111111111111111111111111111
     2233333333334444444444555555555566666666667777777777888888888899
     8901234567890123456789012345678901234567890123456789012345678901
  0  ......................##########................................
  1  ......................##########................................
  2  ......................##########................................
  3  ......................####||..##............................b...
  4  ......>>>>>>>>>.......####||p.##................................
  5  ......>>>>>>>>>.......####||####................................
  6  ......>>>>>>>>>.......<<<<||<<<<................................
  7  ......>>>>>>>>>.......<<<<||<<<<....................t...........
  8  ......>>>>>>>>>.......<<<<||<<<<...C...........w....#...........
  9  ######...###...#################################################
 10  ....##^^^###^^^#################################################
 11  ....############################################################
 12  ....############################################################
 13  ....############################################################
 14  ..e.############################################################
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

cols 192-255
     1111111122222222222222222222222222222222222222222222222222222222
     9999999900000000001111111111222222222233333333334444444444555555
     2345678901234567890123456789012345678901234567890123456789012345
  0  ........################................####....................
  1  ........################................####....................
  2  ........################................####....................
  3  ........###||######||###................####....................
  4  ........###||######||###................####....................
  5  ........###||######||###................####....................
  6  ........<<<||<<<<<<||<<<................####....................
  7  ........<<<||<<<<<<||<<<................####....................
  8  ...l....<<<||<<<<<<||<<<......s.........####....................
  9  ######################################..####....................
 10  ######################################..####....................
 11  ######################################..####....................
 12  ######################################..####....................
 13  ##########################;;;;;;;;;;;...####....................
 14  ##########################;E;P;;;;;;;...####....................
 15  ######################################..####....................
 16  ######################################..........................
 17  ######################################..........................
 18  ######################################..........C.............h.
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
  6  ............................................................////
  7  ............................................................////
  8  ............................................................////
  9  ......................H.........................||..........////
 10  ................................................||..........////
 11  ......g.............................############||##########////
 12  ..g....................................#########||##########^^^^
 13  .......................................#########||##############
 14  .......................................#........||........######
 15  .......................................#........||........######
 16  ................................................||........######
 17  ..................................t.............||........######
 18  ............J.....................#.............||....l...######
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
  6  //////...//////////.............................#..............#
  7  //////...//////////.............................#..............#
  8  //////...//////////.............................D..............#
  9  //////...//////////.............................D..............#
 10  //////...//////////.................E.P.........D..........B...#
 11  //////###//////////#############################################
 12  ^^^^^^###^^^^^^^^^^#############################################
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
| 2 | [0,0,80,21,'.'] | Exterior sky over the field, ditch, moat and forecourt (cols 0-79, rows 0-20) |
| 3 | [14,16,3,1,'='] | Siege platform (cols 14-16, top y256): gust lesson reward |
| 4 | [22,13,8,3,'#'] | Barbican (cols 22-29, rows 13-15, roof y208) over its 80 px gate passage (rows 16-20) |
| 5 | [25,13,2,3,'.'] | Barbican portcullis slot (cols 25-26, rows 13-15) |
| 6 | [19,20,1,1,'#'] | Field turret perch (moved from column 17; see the status note) |
| 7 | [36,21,11,1,'.'] | Outer ditch opening (cols 36-46, 176 px) |
| 8 | [36,22,16,5,'.'] | Outer ditch body (cols 36-51, rows 22-26; floor row 27, y432), runs 5 tiles under the counterscarp lip |
| 9 | [36,23,1,4,'#'] | Ditch step 2 (col 36, top y368) |
| 10 | [37,25,1,2,'#'] | Ditch step 1 (col 37, top y400) |
| 11 | [53,21,10,1,'.'] | Moat (cols 53-62, 160 px) |
| 12 | [53,22,10,1,'^'] | Moat stakes (row 22, y352) |
| 13 | [78,9,2,2,'#'] | Machicolation over the forecourt (cols 78-79, rows 9-10) |
| 14 | [80,0,152,9,'.'] | Sky over the wall walk (cols 80-231, rows 0-8) |
| 15 | [81,16,22,5,'.'] | Gate passage, Room A (cols 81-102, rows 16-20, 80 px) |
| 16 | [80,18,1,3,'.'] | Gate passage west door (col 80, rows 18-20) |
| 17 | [87,15,2,1,'.'] | Lift-gate L1 slot (cols 87-88, row 15) |
| 18 | [81,10,51,5,'.'] | Winch hall, Room B (cols 81-131, rows 10-14, 80 px) under the wall walk |
| 19 | [95,9,2,1,'.'] | Updraft U1 slot in the wall walk (cols 95-96) |
| 20 | [98,21,2,3,'.'] | Trapdoor slot (cols 98-99, rows 21-23) |
| 21 | [92,24,11,3,'.'] | Sally cellar (cols 92-102, rows 24-26; floor row 27, y432); hidden |
| 22 | [118,9,3,1,'.'] | Crenel breach B1 (cols 118-120) into the winch hall |
| 23 | [124,9,3,1,'.'] | Crenel breach B2 (cols 124-126) into the winch hall |
| 24 | [134,9,3,1,'.'] | Crenel breach B3 (cols 134-136) |
| 25 | [134,10,3,1,'^'] | B3 caltrops (row 10, y160) |
| 26 | [140,9,3,1,'.'] | Crenel breach B4 (cols 140-142) |
| 27 | [140,10,3,1,'^'] | B4 caltrops |
| 28 | [150,0,10,9,'#'] | Tower T1 (cols 150-159) up to the map top |
| 29 | [150,6,10,3,'.'] | T1 passage (rows 6-8, 48 px) |
| 30 | [154,3,2,3,'.'] | T1 portcullis slot (cols 154-155, rows 3-5) |
| 31 | [156,3,2,2,'.'] | T1 winch niche (cols 156-157, rows 3-4; floor row 5, y80) |
| 32 | [180,8,1,1,'#'] | Merlon perch |
| 33 | [200,0,16,9,'#'] | Tower T2 (cols 200-215) up to the map top |
| 34 | [200,6,16,3,'.'] | T2 passage (rows 6-8) |
| 35 | [203,3,2,3,'.'] | T2 west portcullis slot (cols 203-204) |
| 36 | [211,3,2,3,'.'] | T2 east portcullis slot (cols 211-212) |
| 37 | [230,9,2,10,'.'] | Stair shaft (cols 230-231, rows 9-18): 160 px drop to the bailey |
| 38 | [218,13,12,2,'.'] | Postern tunnel (cols 218-229, rows 13-14; floor row 15, y240), mouth on the shaft wall; hidden |
| 39 | [232,16,4,3,'.'] | Postern under the inner tower (cols 232-235, rows 16-18) |
| 40 | [236,0,57,19,'.'] | Bailey, open to the sky (cols 236-292, rows 0-18) |
| 41 | [290,18,1,1,'#'] | Bailey turret perch |
| 42 | [293,0,2,11,'.'] | Sky over the gatehouse machicolation (cols 293-294) |
| 43 | [293,12,2,7,'.'] | Under the machicolation (cols 293-294, rows 12-18) |
| 44 | [292,11,3,1,'#'] | Gatehouse machicolation (cols 292-294, row 11), 48 px out from the west face |
| 45 | [295,0,21,11,'.'] | Sky over the gatehouse roof (cols 295-315, rows 0-10) |
| 46 | [296,14,18,5,'.'] | Gatehouse lift room, Room G (cols 296-313, rows 14-18, 80 px) |
| 47 | [295,16,1,3,'.'] | Room G west door |
| 48 | [304,11,2,3,'.'] | Lift-gate L2 slot (cols 304-305, rows 11-13) |
| 49 | [316,0,52,11,'.'] | Sky over the inner moat and keep terrace (cols 316-367, rows 0-10) |
| 50 | [316,11,10,1,'.'] | Inner moat span A (cols 316-325, 160 px) |
| 51 | [316,12,10,1,'^'] | Span A stakes (row 12, y192) |
| 52 | [329,11,10,1,'.'] | Inner moat span B (cols 329-338) |
| 53 | [329,12,10,1,'^'] | Span B stakes |

Interior back walls (painted like the Zenith rooms in `zenith-art.ts`): Room A (gate passage), the winch hall, Room G, the postern under the inner tower and the T1/T2 passages (vaulted masonry with winch drums at the gate and lift columns). The Siege Field, the ditch, moat and forecourt, the wall walk, the stair shaft, the bailey, the inner moat and the keep terrace are exterior and show the parallax. The barbican passage is a short exterior arch. Hidden cells (`rampartsHiddenCells`, painted as ground like `highwayHiddenCells`, with fake walls drawn over the actors): `[92, 24, 11, 3]` (sally cellar) and `[218, 13, 11, 2]` (postern tunnel; its mouth, col 229, stays visible air on the shaft wall). The trapdoor slot (cols 98–99, rows 21–23) is not hidden: it is the clue.

## Hazard records

Delays are extra ticks after the 60-tick grace. All rects are world pixels.

### Gusts (`force`, skin `blower`; new skin)

| ID | Rect | Tiles | `dir` | Timing | Role |
| --- | --- | --- | --- | --- | --- |
| `ramparts-gust-field` | [112,240,96,96] | cols 7–12, rows 15–20 | [1,−1] | timed, delay 0 | G0: harmless lift; lands on the siege platform if steered |
| `ramparts-wind-barbican` | [352,256,128,80] | cols 22–29, rows 16–20 | [−1,0] | timed, 0 (same as P0) | Blows out of the barbican while its gate is down |
| `ramparts-gust-ditch` | [576,256,176,96] | cols 36–46, rows 16–21 | [1,−1] | `always: true` | G1: forced bridge over the dry ditch |
| `ramparts-gust-moat` | [848,256,160,96] | cols 53–62, rows 16–21 | [1,−1] | timed, 0 | G2: lethal bridge over the moat |
| `ramparts-updraft-tower` | [1520,128,32,112] | cols 95–96, rows 8–14 | [0,−1] | timed, 0 | U1: from the winch hall floor through the walk slot |
| `ramparts-wind-lesson` | [1664,64,160,80] | cols 104–113, rows 4–8 | [1,0] | timed, 0 | Harmless tailwind lesson |
| `ramparts-wind-b12` | [1888,64,144,80] | cols 118–126 | [1,0] | timed, 0 | Over B1, the island and B2 |
| `ramparts-wind-b34` | [2144,64,144,80] | cols 134–142 | [1,0] | timed, 90 | Over B3, the island and B4 |
| `ramparts-wind-t1` | [2400,96,160,48] | cols 150–159, rows 6–8 | [−1,0] | timed, 0 (same as P2) | T1 blower |
| `ramparts-wind-t2w` | [3200,96,80,48] | cols 200–204 | [−1,0] | timed, 0 (same as P3a) | T2 west blower |
| `ramparts-wind-t2e` | [3280,96,176,48] | cols 205–215 | [−1,0] | timed, 120 (same as P3b) | T2 east blower over the refuge |
| `ramparts-gust-keep-a` | [5056,96,160,96] | cols 316–325, rows 6–11 | [1,−1] | timed, 0 | G3a: span A |
| `ramparts-gust-keep-b` | [5264,96,160,96] | cols 329–338, rows 6–11 | [1,−1] | timed, 90 | G3b: span B (turns on 90 ticks after G3a) |

Authoring rules kept by the script: bridge and tailwind zones start at the gap's first column and never cover a take-off floor, a checkpoint or an item; the island tops between B1/B2 and B3/B4 are inside their zones on purpose (a grounded Nova there is pushed east at 1.0 px/tick while it blows); coupled blowers have the same `delay` as their gate, so each blows from the slam until 23 ticks before the gate is fully up.

### Portcullis gates (`crusher`, skin `portcullis`; new skin) and the trapdoor (skin `trapdoor`; new skin)

| ID | Rect | Column | Delay | Travel | Raised head top / slammed bottom | Role |
| --- | --- | --- | --- | --- | --- | --- |
| `ramparts-gate-barbican` | [400,208,32,96] | cols 25–26, slot rows 13–15 | 0 | 48 | y236 / y304 (32 px above the floor) | P0: jammed, harmless |
| `ramparts-lift-tower` | [1392,208,32,128] | cols 87–88, slot row 15 | 0 | 80 | y236 / y336 | L1: Room A → winch hall |
| `ramparts-trapdoor` (skin `trapdoor`) | [1568,308,32,124] | cols 98–99, slot rows 21–23 | 30 | 76 | y336 (flush with Room A's floor) / y432 | Down to the sally cellar |
| `ramparts-gate-t1` | [2464,48,32,96] | cols 154–155, slot rows 3–5 | 0 | 48 | y76 / y144 | P2: T1 gate |
| `ramparts-gate-t2w` | [3248,48,32,96] | cols 203–204 | 0 | 48 | y76 / y144 | P3a: T2 west gate |
| `ramparts-gate-t2e` | [3376,48,32,96] | cols 211–212 | 120 | 48 | y76 / y144 | P3b: T2 east gate |
| `ramparts-lift-gatehouse` | [4864,144,32,160] | cols 304–305, slot rows 11–13 | 0 | 112 | y172 / y304 | L2: Room G → gatehouse roof |

Every column leaves at least 28 px under the raised head (76–112 px) and 28 px over it (the housing). Lift and tower-gate housings stand in air (the room above, or the slot top); the barbican housing is in its roof slot; the trapdoor housing is 28 px of Room A's air above the floor and must be drawn as a low winch frame, not as a solid-looking block. Riding T1's gate up is possible (rider feet y76, 2 px under the slot top) and pays off: the winch niche beside the slot top (cols 156–157, floor y80) holds a small energy.

There are no platforms, conveyors, collapsing floors, pulse cells, strike zones, bounce pads, physics zones or materials on this stage.

## Markers

| Col, row | Marker | Note |
| --- | --- | --- |
| 2,20 | `@` | Start |
| 15,15 | `p` | Siege platform (gust lesson) |
| 19,19 | `t` | Field turret on its perch (moved from 17,19) |
| 18,13 | `g` | Field Gnat |
| 21,20 | `w` | Field Walker (moved from 20,20) |
| 27,12 | `L` | Barbican roof Extra Life (teased) |
| 42,26 | `e` | Ditch floor |
| 67,20 | `C` | CP 1, forecourt |
| 92,20 | `l` | Gate Lancer in Room A |
| 94,26 | `L` | Sally cellar Extra Life |
| 96,26 | `P` | Sally cellar |
| 100,8 | `E` | Tower-top rest |
| 112,14 | `c` | Hall Crawler |
| 130,14 | `e` | Hall east end |
| 156,4 | `p` | T1 winch niche |
| 163,8 | `C` | CP 2, after T1 |
| 175,8 | `w` | Walk Walker |
| 180,7 | `t` | Merlon turret |
| 188,3 | `b` | Walk Bomber |
| 195,8 | `l` | Walk Lancer |
| 219,14 | `E` | Postern tunnel |
| 221,14 | `P` | Postern tunnel |
| 222,8 | `s` | Shaft Shellguard |
| 240,18 | `C` | CP 3, bailey |
| 254,18 | `h` | Bailey Hopper |
| 258,12 | `g` | Bailey Gnat |
| 262,11 | `g` | Bailey Gnat |
| 268,18 | `J` | Bailey Juggernaut |
| 278,9 | `H` | Bailey Hive Carrier |
| 290,17 | `t` | Bailey turret on its perch |
| 310,18 | `l` | Gatehouse Lancer |
| 356,10 | `E` | Keep terrace rest |
| 358,10 | `P` | Keep terrace rest |

Seventeen enemies: two Walkers, three Turrets (all on perches), three Lancers, three Gnats, a Crawler, a Bomber, a Shellguard, a Hopper, a Juggernaut and a Hive Carrier. Every enemy marker is at least 176 px from the checkpoint on its floor. None stands or flies over a gust bridge, the breaches or the inner moat. The Gate Lancer (Room A) and the Gatehouse Lancer (Room G) walk toward Nova across their lift columns, so a slamming head can crush them (a hazard as a tool); the Gate Lancer starts west of the trapdoor so it does not fall through the open slot ([risk](#open-questions)).

## Checkpoints, door and arena

| Item | Position |
| --- | --- |
| Start | col 2, row 20 (x40, y336) |
| CP 1 | col 67, row 20: forecourt, after the moat |
| CP 2 | col 163, row 8: wall walk, after T1 |
| CP 3 | col 240, row 18: bailey, east of the postern under the inner tower |
| Door | col 368, rows 8–10; pre-door retry point x`368*16−40` (5848), y176 |
| Arena | `BOSS_ROOM` at cols 368–383, rows 0–13; floor row 11 (y176); `bossRoomY` 0; `ROOM()` gives left 5904, right 6128, floor 176, top 32 |

Each checkpoint has three clear columns on permanent floor with no force zone or crusher column in the two rows above (checked by the script). No optional floor lies east of a checkpoint at its height (±16 px) before the route reaches it: Room A (y336, east of CP 1) is the route itself, the cellar floor is y432, the postern tunnel (y240) is west of CP 3 and the T1 niche is y80. Retry restarts every gate and gust in its grace (gates raised, gusts off), so nothing is active over the respawn point.

## Secrets (implementer notes; the user wants to discover these in play)

Do not describe these placements to the user in chat. The three use different patterns, and differ from earlier stages: the signature hazard as a lift *down* (every earlier crusher route lifted Nova up, such as the Aqueduct's Gate 5 tunnel), a pit-wall alcove on the main route's forced drop that a straight fall passes and a slide enters, and a teased item on an outwork reached by an expert gust-and-dash move.

### Sally cellar: Extra Life and large energy (signature hazard as a lift down)

- **Taught first.** P0 and L1 have shown that a gate's head is solid and carries a rider; L1 carried Nova up through a slot in a ceiling, from this same room.
- **Clue.** Room A's east bay (cols 89–102) is a dead end past the lift. Its floor holds a second iron grille, flush with the floor, that rattles its chain and drops away with a slam every 180 ticks (delay 30, so out of step with L1), leaving a 2-tile slot. Below the slot it is dark.
- **Way in.** Stand on the grille through its warning. It slams 76 px down with her on it into the sally cellar (cols 92–102, rows 24–26). Step off sideways while it holds. A fall into the open slot also lands on the head or the cellar floor. The Extra Life is at col 94 and the large energy at col 96.
- **Exit.** Hop onto the slammed head (20 px) while it holds and ride it back up; or kick-climb the 2-tile slot. Random input from the cellar floor reached Room A in 535 of 4,000 sequences (400 ticks). Standing under the column at the slam pins her (simulated), so the cellar shows the shared floor-shadow tell.
- **Simulated.** Standing on the raised head from phases 0, 30 and 40 rode it down to feet y412 (and back up to Room A when she stayed on). Random input from the bay entered the cellar in 106 of 4,000 sequences.
- **Why it is sealed.** The cellar is enclosed by mass; the slot is its only opening. From Room A the camera reaches y384, the cellar's top edge, so the room never shows (camera replay: closest 0 px); it is also hidden cells.
- Needs a positioned stage-check fixture: ride down, collect, ride up; negatives: standing under the column in the cellar at the slam dies, and the cellar has no other exit.

### Postern tunnel: large health and large energy (pit wall)

- **Clue.** The stair shaft (cols 230–231) is the main route's 160 px drop into the bailey. Halfway down its west wall a lamp hangs over a 2-row opening (col 229, rows 13–14). From the walk lip the opening is partly in view at the bottom edge; from the bailey floor at the shaft foot it shows 64 px up the shaft.
- **Way in.** Slide down the west wall, holding west: when the wall ends at the opening she steps into it. A straight fall passes it. From the bailey, a kick climb up the 2-tile shaft also reaches it (optional, kicks allowed). The rewards are at cols 219 and 221, 8–10 tiles inside, behind the fake wall.
- **Simulated.** From the walk lip, 56 of 4,000 random sequences reached the tunnel floor; from the bailey floor 298 of 4,000. Out: 528 of 4,000 sequences from the tunnel reached the bailey floor (walk east, drop 64 px).
- **Why it is sealed.** The tunnel is enclosed by mass except for its mouth; its floor (y240) is west of CP 3.
- **Camera.** Because the camera clamps to the map top on the wall walk, the tunnel cells (y208–240) are in view from the walk from col 210 to the shaft; they are hidden cells with a fake wall over the actors, so the view shows painted wall there. Captures must confirm the fake wall covers both items.
- Needs a positioned stage-check fixture: slide in, collect, exit; negative: a straight drop lands on the bailey floor.

### Barbican roof: Extra Life (teased, expert gust and dash)

- **Clue and tease.** The Extra Life sits on the barbican roof (col 27, roof y208), in view from the Siege Field for about 230 bot ticks. The jammed gate's slot splits the roof.
- **Way in.** Ride G0 (steered east) onto the siege platform (y256), then dash-jump east onto the roof (3.5 px under the dash-jump apex), or kick off the barbican's west face from a platform jump. Random input with the machinery running reached the roof in 37 of 4,000 sequences; with G0 removed, 23 of 4,000 (one-tile kicks off the turret perch or the platform end, then the face; optional, kicks allowed). A floor jump falls 8.5 px short of the barbican face's kick range.
- **Exit.** Walk off either end (128 px to the field floor) or step into the gate slot and ride the head down.
- Needs a positioned stage-check fixture: G0 ride, dash jump, collect.

### Lesson rewards

- **Siege platform (small energy).** G0 steered east lands on it; with G0 removed, kicks off its one-tile end reach it (128 of 4,000; optional, accepted).
- **Ditch floor (small health)** pays off the forced-safe fall, **the hall's east end (small health)** pays off a fall through B1/B2, and **T1's winch niche (small energy)** pays off riding the T1 gate up.

## Reachability audit

Every ledge, block and wall face, assuming run, jump, dash jump and wall kicks. Rows marked *search* were tested by the randomized input search with the code's wall probe (4,000 sequences unless stated).

| Place | Reachable how | Result |
| --- | --- | --- |
| Field sky (rows 0–20) | Jumps; G0 floats her at feet about y236 | Nothing up there |
| Siege platform (y256) | G0, or kicks off its end (*search*) | Small energy |
| Barbican roof (y208) | G0 + dash jump, or kicks from the platform (*search*) | Extra Life |
| Barbican faces | Out of kick range from the floor (8.5 px) | — |
| Ditch floor, steps | Fall in | Small health; steps back to the field |
| Counterscarp (cols 47–52) | G1 only (*search*: 0 without it) | Main route |
| Forecourt (cols 63–79) | G2 only (*search*: 0 without it); a fall from the walk's west end | Main route, CP 1 |
| Gate tower west face (col 80) and the forecourt machicolation | Kick climb bonks under the machicolation (*search*: 0 reached the walk or hall without the lifts) | — |
| Room A ceiling, L1 slot | L1 only (*search*: 0 without the lifts) | Main route |
| Room A east bay, trapdoor | Walk in | Sally cellar (secret) |
| Winch hall, walk slot | U1 only (*search*: 0 without it, L1 cycling) | Main route |
| Walk west end and machicolation top (cols 78–94) | Walk | Dead end over the forecourt; a fall is a safe blind drop to CP 1 |
| Breach B1/B2 floor (hall, y240) | Fall | Small health at col 130; the hall leads back to U1 |
| Breach B3/B4 | Fall | Caltrops (lethal, visible) |
| Tower T1 and T2 faces | Kick climb to the map top | Nothing; both towers reach row 0 |
| T1 slot top and niche | Ride the T1 head up | Small energy |
| T2 slot tops | Ride either head up | Nothing beside them (2 px under the slot top; no niche): accepted as housing |
| Stair shaft walls | Chimney kick climb from the bailey | Back to the walk (harmless), postern tunnel |
| Inner tower east face (col 235) | Kick climb to the map top | Nothing |
| Gatehouse roof (y176) | L2 only (*search*: 0 of 6,000 without it from the bailey and Room G) | Main route |
| Inner-moat pillar, keep terrace | G3a, G3b only (*search*: 0 each without them) | Main route |
| Arena west face (col 368, rows 0–7) | Kick climb from the terrace | The map top; nothing |

**Boots.** An air dash ignores gusts and adds about 56 px of horizontal travel and no height. It cannot replace a 160 px bridge (a dash jump plus an air dash is about 200 px, but the stakes are one row below the take-off floor, so a dash jump dies before the far lip; not simulated with Boots). It may let an expert cross a tailwind breach pair in one go (as the dash does, below). Not simulated; a [risk](#open-questions).

**Helmet.** No brittle ceilings and no falling objects on this stage.

## Skip analysis and planned negative checks

Every main-route challenge was rechecked for kicks off one-tile faces (lips, the islands, the merlon perch, the machicolations, the slot lips). Every row is a static simulation.

| Challenge | Possible skip | Why it fails | Negative check |
| --- | --- | --- | --- |
| G1 ditch bridge | Dash jump; a fall and a kick climb up the far side | First draft (lip 2 tiles over the ditch): 1 of 1,000 crossed without the gust, by kicking up the far wall, kicking west out from under the lip and catching the lip's west face at feet y371. The ditch now runs 5 tiles under the counterscarp, so she bonks under the lip before she can clear it: 0 of 4,000. A dash jump needs 176 px | With the gust removed, the counterscarp is unreachable |
| G2 moat bridge | Dash jump; rescue kick off the far lip | 160 px exceeds a dash jump, and the stakes are one row down, so she dies before the far lip's kick range: 0 of 4,000 | Take-offs at phases 0–5 and 80–175 die in the stakes |
| L1 and U1 climb | Kick climbs up the tower face or the room walls | Slot lips are 80 px over each floor (kick range ends 8.5 px above a floor jump's apex; 4.5 px above a jump from L1's raised head) and 96 px or more from every wall; the face outside bonks under the machicolation: 0 of 4,000 (no lifts), 0 of 4,000 (hall, no U1) | Without L1 the hall is unreachable; without U1 the walk is unreachable |
| B1/B2, B3/B4 tailwind pairs | Dash jumps | A walking jump while the tailwind blows (take-off phases 40–80) overshoots the island into the second breach. A dash jump in calm also overshoots (lands in B2 or dies in B4). A dash jump while the tailwind blows clears both breaches in one (lands just past the second): accepted as the expert answer, since it needs the gust active and the dash (no main-route move is cheaper) | Walking jumps at phases 40–80 fall into the hall (B1) or die (B3) |
| T1 gate | Walk under against the wind | Not a skip; walking in at phases 160–175 dies at the slam (the wind slows her under the column) | Standing under the column at the slam dies |
| T2 gate pair | Pass both in one window | The up windows overlap for 22 ticks; the passage needs about 116 | Standing still in the refuge: pinned under the west gate from 33 of 45 sampled (position, phase) pairs; leaning east survives every phase |
| L2 gatehouse lift | Kick climb up the gatehouse west face | First draft (machicolation 2×2): 2 of 4,000 reached roof height and 4 of 8,000 stood on it, by kicking out from under the overhang and catching its west face at feet y219. Now 3 wide and 1 row (face range ends at feet y212): 0 of 6,000; 0 of 8,000 grounded | Without L2 the roof is unreachable |
| G3a, G3b inner moat | Dash jump; rescue kick off the pillar | As the moat: 0 of 4,000 each | Take-offs outside phases 10–75 die |
| P0 barbican | — | Harmless by construction: walking and jumping under it from 36 phases never died | — |

## Camera audit plan (capture before handover)

The camera keeps Nova's feet at screen y176 and her centre at x128, clamped to the map (0–224 vertically; 0–5648 horizontally before the door). On the wall walk and the keep terrace the vertical clamp at the map top shows 80 and 48 px below her feet; on row 21 it shows 48. The bot's whole main route was replayed through these rules, tick by tick:

- The sally cellar never enters the view (closest: its top edge at the view's bottom edge, from Room A).
- The postern tunnel's items enter the view from the walk from col 210 to the shaft (the top clamp): hidden cells with a fake wall; captures must confirm the fake wall covers them.
- The barbican roof Extra Life is in view from the Siege Field (teased) and the T1 niche's small energy is in view from the walk (a visible lesson reward).

| Nova stands at | Must see | Must not see |
| --- | --- | --- |
| Field, col 5 (feet y336) | G0's pennants and streaks, the siege platform, the barbican roof's Extra Life | — |
| Ditch lip, col 35 | The whole ditch opening, the counterscarp, G1 streaks | — |
| Moat lip, col 52 | All ten stake tiles, the forecourt, G2's warning | — |
| Room A, west of L1 (col 85) | The lift column and its shadow, the trapdoor grille in the east bay | The cellar (y384+), its items |
| Winch hall at U1 (col 94, feet y240) | The slot and the updraft streaks | — |
| B1 lip (col 117, feet y144) | Both breaches, the island, the pennants | — |
| T2 refuge (col 207) | Both gates, the east blower's streaks | — |
| Walk lip at the shaft (col 229) | The shaft running down, the lamp's glow at the bottom edge | The postern items (fake wall) |
| Sliding the shaft's west wall (feet about y230) | The opening and the lamp | The items (fake wall) |
| Bailey at the shaft foot (col 230, feet y304) | The opening 64 px up the shaft | The items |
| Gatehouse roof east edge (col 315, feet y176) | All ten span A stakes, the pillar, G3a | — |

Also check that every carved interior has a back wall, that the jammed barbican gate visibly stops above Nova's head, that the trapdoor housing reads as a floor winch and not as a solid block, and that the hidden cells show as solid wall until Nova enters.

## Aegis Warden

Keeps the previous page's contract except where listed: `warden` is a `Boss` subclass with the standard entry, health fill and death lifecycle, 32 HP, no elemental weakness, Buster damage by the shared rule (1 pellet, 2 charge1, 3 other weapon-0 shots, 4 Arms max charge) and 2 from every special weapon (a `dmgMod` like Zenith's), a shuffled three-attack bag with no immediate repeat across bag boundaries, harmless telegraphs, never-shortened warnings, and below 16 HP only recovery shortens (by 8 ticks). Movement clamps to `ROOM()` and never crosses the closed shutter. Every position below is relative to `ROOM()` (`floor` 176, `top` 32, `l` 5904, `r` 6128 for this stage), not to fixed coordinates, so the class also works in a translated arena.

Changes, with reasons:

- **Contact 6 → 4, shots 4 → 3.** The shared base uses contact 4, and every reworked master uses 3 for projectiles. With Body plating (halving, rounded up) 6 would still be 3 per touch; 4/3 keeps the fortress hard through its 32 HP and attack density instead.
- **Shield rush: adds a gust tell.** The 30-tick raised-shield warning now vents a boss-owned gust from the shield toward Nova (push 1.0 grounded, 1.4 airborne, collision-resolved, air dash ignores it; the Gale Raptor's gust code pattern, not a world force record). It pushes her toward the far wall, so she has to walk into it to keep jump room, then jump the rush (the 40 px body leaves an 11.5 px margin under a full jump). Rush 3.2 px/tick until a room wall or 70 ticks; guards shots during the warning and the rush only. Recovery 36 (28 below 16 HP).
- **Battery fan: kept** as two aimed three-shot fans at active ticks 24 and 48 (aim ±0.28), 8×8 shots at 2.6 px/tick, damage 3, life 90, non-piercing (Cryo orbs intercept them). Stationary and vulnerable. Recovery 36/28.
- **Seismic stamp → portcullis drop.** The stamp's floor waves duplicated the Juggernaut and the Seismic Rhino. Instead the Warden plants its shield and two iron grilles drop from the arena ceiling into lanes chosen at the warning start (one at Nova's x, one at the mirrored x, each 32 px wide, clamped 24 px inside the room): a 45-tick floor-shadow tell (the stage's crusher tell), then each falls from `top` to `floor` in 8 ticks, holds 20 and lifts away. They are boss-owned `EShot`s (`big`, 3 damage, push-out like a strike zone), not world crushers: they never pin, never become solid and never change the map, so the shared arena contract holds. The Warden is vulnerable while they fall. Recovery 42/34.
- The arena has no world gimmicks; the stage's blowers and gates stop at the shutter.

Art and class work (all new): a `Warden` class (`src/warden.ts`, loaded after `bosses.ts` and before `boss-registry.ts`) and its art (`src/warden-art.ts`): a 28×40 bronze-and-violet bulwark knight with an amber tower shield carrying a blower grille, a green core, and idle, shield-raise (gust), rush, fire, plant (portcullis drop) and hurt poses on one feet anchor; a 40×40 portrait; registration `registerBoss('warden', { ctor: Warden, sprite: ... })` replacing the stub. Warnings must stay readable through damage flashes and without relying on color.

## Art and audio notes

- The `fortress` theme uses the owner-approved Zenith art: terrain (`zenithMaterialPx`, `zenithDeckPx`, `zenithGirderPx`), the blade spike beds, the rear walls, the orbital sky and the far bastions (`zenith-art.ts`, `zenith-backdrop.ts`; [art direction](../../../architecture/art-direction.md#zenith-citadel)). Reuse the terrain and rear walls as they are for the gate passage, winch hall, Room G and the postern.
- Ramparts is mostly exterior, and the stage-art skill pass needs new exterior art on the same ramps: battlement caps for the wall walk, gatehouse roof and keep terrace (merlons and crenels drawn behind the collision plane, never as solid cells), machicolation corbels under the three overhangs, the barbican, the T1/T2 tower faces with arrow slits, the siege platform as a timber siege tower, pennants on the battlements, the ditch's earth banks and the moat's stake beds (sharpened timber with the Citadel's violet-steel tips; tips separated per the spike-taper lesson). The mid layer's service machinery suits interiors; outdoors the far bastions should read as the rest of the citadel. Check the sky band at the three outdoor camera heights (row 21, row 9 with the top clamp, row 19) per the parallax lesson.
- Portcullis skin: a violet-steel grille whose collision head is the 20 px bottom rail with downward spikes; when lowered only the rail and the chains show below the housing, so the drawing never suggests a solid grille above the head. Housings are winch drums in the slot tops. The trapdoor skin draws the same grille flush in the floor with a low winch frame above it. Shared crusher tell (floor shadow, footprint brackets, dust) unchanged; the jammed barbican gate's shadow falls on the passage floor 32 px below the slammed head.
- Blower skin: bronze louvred housings at each zone's upwind edge (behind the collision plane), streaks along `dir` through open cells (diagonal streaks for the bridges), and battlement pennants that lift during the warning and fly flat while active.
- Clues: the trapdoor's rattling chain and the dark slot; the lamp in the stair shaft; the Extra Life on the barbican roof.
- Enemy palette: the existing `fortress` entry (magenta, gold, green) separates from the violet citadel.
- Audio: reuse the crusher `slam` and the Aqueduct `chain` cue for gate warnings, and the wind skin's `gustwarn` and `gust` for blowers (a heavier bronze variant is optional). The `fortress1` song exists (150 BPM marching variation). Boss and clear music as on the previous page.

## Engine work required

Ownership follows the stored preference: the hazard runtime and skins (items 1–3) go to a Haiku agent; the Opus coordinator owns `src/levels.ts`, the stage checks and the docs (items 4, 7, 8); the Warden (item 6) and the art pass (item 5) are separate tasks.

1. **Crusher skins** (Haiku; `src/world.ts`, `src/world-art.ts`, `src/audio.ts`): add `crusher: { ..., fortress: 'portcullis' }` to `WORLD_SKINS` and `trapdoor` to `WORLD_EXTRA_SKINS.crusher`; draw both in `drawWorldCrusher` as described under art (no behavior change). Extend the `chain` warning cue in `updateWorld` (today `skin === 'sluice'` only) to both skins. The drawing must handle a column whose bottom is not on a floor (the jammed barbican gate: shadow on the floor below the slammed head) and a raised head flush with a floor (the trapdoor).
2. **Force skin** (Haiku; `src/world.ts`, `src/world-art.ts`, `src/audio.ts`): `force: { ..., fortress: 'blower' }` in `WORLD_SKINS`; the wind skin's streak and cue code with bronze housings and pennants; streaks along diagonal `dir` (no stage uses one yet). No behavior change.
3. **Runtime contracts to verify** (Haiku; `tools/check-world.cjs`): a diagonal force (`[1, −1]`) lifts and pushes in the same tick and floats a held jump at the zone top; a rider standing on a raised crusher head is carried down by the slam (the trapdoor; up to about 18 px per tick in the slam's last tick) and back up by the rise; a column whose bottom is above the floor never pins a standing Nova. These follow from the current code but no stage exercises them; if a carry-down fails, the fix belongs in `Player.update`'s ride carry, not in the map.
4. **Stage content** (coordinator; `src/levels.ts`): `rampartsRects`, `rampartsMarkers`, `rampartsChunks()` (384×28, `BOSS_ROOM` copied at col 368, rows 0–13; door rows 8–10, `bossRoomY` 0 through the loader), `LEVEL_DATA.fortress1.chunks`, `gimmicks` (the 13 force and 7 crusher records above), `rampartsHiddenCells` added to the loader's hidden-cell switch (fake walls over the actors), and `paintRampartsDetails()` for rear walls and dressing. No `permanents`, `materials` or `UPGRADE_DATA` changes.
5. **Exterior fortress art** (stage-art skill pass): battlements, machicolations, barbican, towers, siege tower, pennants, stake beds and the ditch banks on the Zenith ramps; captures at full resolution.
6. **Aegis Warden** (`src/warden.ts`, `src/warden-art.ts`, `src/boss-registry.ts`, `index.html` load order): the class reading `ROOM()` and the art above.
7. **Tools** (coordinator): `tools/check-stages.cjs` gets a `fortress1` entry in `TALL` (start row 20; checkpoints (67, 20), (163, 8), (240, 18)); `ARENA_ROW` stays 0 (the script already expects width 384, door col 368 and boss col 379). A new `tools/check-ramparts.cjs` route check (routes in `tools/ramparts-route.cjs`) with the main route with and without enemies through the door, the Warden and the clear, positioned fixtures for the cellar ride, the postern slide and the barbican climb, the negatives above, recovery (ditch fall, hall fall, a missed U1 or bridge window, a T1 wait) and every checkpoint retry.
8. **Docs** (coordinator): placement registry, implementation ledger and feature inventory updates.

The existing crusher, force, spike, hidden-cell and fake-wall behavior is used unchanged.

## Verification of this design

Scratch Python scripts authored the map from the tables above and:

- **Static checks:** 28 rows of 384 cells; every marker on air with solid support (fliers excepted); three turrets on one-tile perches; the Juggernaut's three rows of headroom; every checkpoint with three clear floor columns and no force zone or crusher column above; enemy distances to checkpoints; every crusher column valid and air along its head's path.
- **Main route bot:** plain jumps (held up to 22 ticks), hops over the perch, waiting for each gate and gust state, riding L1, U1 and L2, no dash and no kicks: reached the door at tick 5,048 from a stage start, and finished from start delays of 0–160 ticks.
- **Scripted probes:** P0 at every phase (walk and jump), pinning under L1 at every phase, L1 boarding phases, U1 from every phase, B1/B2 and B3/B4 take-offs by phase (walk and dash), the T2 refuge standing still and leaning, T1 entry by phase, the trapdoor ride and pin, and bridge take-off windows for G2, G3a and G3b.
- **Randomized searches** (segments of held direction, jump held 0–22 ticks, dash pressed at segment starts, a 60% chance to kick on wall contact; 300–400 ticks per sequence; random clock phase; 4,000–8,000 sequences per target): the results quoted in the secrets, reachability and skip sections.
- **Camera:** the bot's route replayed through the camera rules, with the reward and hidden-room rectangles.

The searches under-approximate an expert: their input family is finite, and they model no enemies, knockback, Boots or Helmet. "Unreachable" results are evidence backed by the margins quoted above, not proof; they must be confirmed by real-input route checks once the stage exists. Enemy pressure was not simulated at all: the density, the Lancers at the lift columns and the bailey fight need real-input combat routes and a playtest. Controller feel, readability and fun need the user's playtest.

## Open questions

- **A Ramparts material.** The obstacles rework names ropes or chains (Gale Cutter) and burning debris (Tidal Burst, Cryo) for Ramparts, but neither exists and "reuse earlier materials" points at the implemented set, none of which fits here without becoming "see block, shoot block". The layout has none; a chained drawbridge over the moat as an optional Gale shortcut could be added later without changing the route.
- **Dash through a tailwind pair.** A dash jump while B1/B2 or B3/B4's tailwind blows clears both breaches; accepted above as an expert answer. If the owner wants the island hop forced, widen the second breach to 4 tiles and rerun the search.
- **Boots over the bridges and breaches.** Not simulated; the stage check should measure air-dash crossings.
- **Lancers and the trapdoor.** Enemies run tile collision only, so a Lancer walking onto the open trapdoor slot falls into the cellar. It starts west of the bay; the combat route should confirm it never wanders there, or the bay needs a one-tile lip.
- **Ride carry on a slam** (engine item 3) is untested in any stage; the cellar's way in depends on it (a fall into the open slot is the fallback).
- **Gust bridge timing.** The 65-tick take-off window for G2 and G3 is generous by design (a jump late in the warning is caught in the air); playtesting may ask for less.
- **Warden numbers** (contact 4, shots 3, portcullis-drop lanes and timings) are design values for the playtest.
