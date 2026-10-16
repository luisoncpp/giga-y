# Tidal Aqueduct: redesign layout

Status: **implemented 2026-10-07; art pass 2026-10-08 ([art direction](../../../architecture/art-direction.md#tidal-aqueduct)); `node tools/check-water.cjs` passes (see [implementation notes and deviations](#implementation-notes-and-deviations)); awaiting the owner's art review and user playtest.** Originally a design page (2026-10-06). This page replaces the twenty-screen 14-row manifest in the [previous Tidal Aqueduct page](07-tidal-aqueduct.md) with a 320×28 sawtooth route. It keeps that page's identity (stage ID `water`, Tidal Manta, the Tidal Burst reward, the `water` theme and music key) and its Manta encounter, but its routes, enclosures, gates and steam timings are superseded. Several mechanics used here were new at design time (marked **new** below) and are now built; see [engine work required](#engine-work-required). Return to the [campaign plan](../README.md).

The layout was authored as rectangles and markers in a script, and the grid below was generated from it. The script checked row widths, marker support, 2-row clearances, crusher and platform validation rules, and simulated the key jumps with the player constants from `src/player.ts` (`JUMPV −5.2`, `GRAV 0.25`, `MAXFALL 5.5`, `WALK 1.5`, `DASH 3.5`, `KICKV −5.0`, `WALLSLIDE 1.1`) and the force-zone constants from `src/world.ts`. The wall probe matches the code: `solidAt` at y+6 and y+h−6, so **any solid cell, even a one-tile lip, is kickable** while Giga's feet are within about [top+6, bottom+20) of it. A randomized input search (thousands of jump, dash, direction and kick sequences per target) was run against every main-route challenge and sealed area with that probe. These are static simulations, not route checks with real input.

## Identity

| Field | Value |
| --- | --- |
| Stage ID / name | `water` / TIDAL AQUEDUCT |
| Theme / music / boss | `water` / `water` / `manta` (TIDAL MANTA) |
| Clear | Sets the `manta` master flag; reward Tidal Burst (weapon 6) |
| Size | 320×28 tiles, carved from a solid mass by `aqueductRects` / `aqueductMarkers` (proposed names) |
| Floors | Channels A, B (Sluice Gallery) and C: row 11 (y176). Quay and piers: row 17 (y272). Cisterns, intake and arena: row 25 (y400) |
| Shape | **Sawtooth (lock staircase).** The player follows the high aqueduct channel and drops off it three times: into a flooded cistern (lifted back by a geyser), onto a reservoir quay (lifted back by a timed geyser), and finally down the intake to the flooded culvert and the arena at the bottom |
| Signature hazard | Physics zone, `water` skin (**new**): floaty jumps, slower falls, horizontal drag. No swimming controls |
| Also featured | Force zones: `geyser` lifts (always-on and timed) and one `current` in the culvert (skins **new**). Conveyor: channel current. Crusher: `sluice` gates (skin **new**). Platforms: `raft` shuttles (skin **new**). Spikes (urchin grates) are the lethal surface |
| Materials | Cracked block (charged Buster, base kit): valve-house cache. Water jet (Cryo freezes it into a temporary ice column; **new**): Extra Life revisit |
| Permanents | `heart-water` (col 142, floor row 5) and `tank-health-2` (col 34, floor row 20). Both coordinates replace the registry values (184/8 and 72/9) |
| Other rewards | One Extra Life (Cryo jet), the intake alcove (large health and energy), the valve-house cache (large health) and supplies |

## Design rules for this stage

- Main route: run, jump and the Giga Buster only. No dash, wall kick, special weapon or armor is ever required.
- No weapon-keyed doors or controls. The only weapon interaction is the water jet (Cryo, another master's weapon), and it guards only an Extra Life whose climb is a real skill test. The cracked valve-house door uses the base-kit charged shot.
- The stage's verb is **reading the water**. Inside water Giga jumps much higher and falls slowly, so every water room asks "how high, how far, how long": a weir only a water jump clears, a girder only a full-hold water jump reaches, and finally a culvert where a full jump is lethal and only short hops survive.
- Shape: sawtooth. Channel (row 11) → cistern (row 25) → channel → quay (row 17) → channel → intake (row 25). No other stage repeats a high-low-high-low-high-low profile; Foundry is high→low→high, Storm low→high→low, Glacier descends.
- Lethal falls only into visible urchin grates (spike tiles, drawn as rusted grates with urchins). Every blind drop (into the Settling Cistern, onto the quay, into the intake) lands on a safe floor and has a kickable wall back up.
- Turrets stand on a one-tile perch above the surface Giga fights from.
- Water teach order: harmless pillar reward (cistern) → forced but safe weir (cistern) → optional expert girder (sump) → safe basin under raft 1 (a fall costs a short climb) → lethal basin under raft 2 → lethal culvert where water height must be controlled.
- Geyser teach order: always-on lift out of the cistern → timed lift on the quay (missing it means waiting) → timed pair bridging Breach 1 over spikes (lethal).
- Sluice teach order: Gate 1 alone on dry floor → Gate 2 shows that a gate's top is a lift (a visible niche reward) → Gates 3–4 alternate over a forward current → Gate 5 hides the Heart → Gate 6 outdoors over a current before a spike breach.
- Raft teach order: raft 1 over a safe basin → raft 2 over urchins with a Drone.

## Mechanics as used here

### Water (physics zone, `water` skin; new)

Record: `{ id, kind: 'physics', skin: 'water', rect: [x, y, w, h] }` in world px. Giga uses water physics while her **center point** (x+7, y+13) is inside a water rect; everything else (enemies, items, shots) is unaffected. Proposed constants:

| Quantity | Air | Water |
| --- | --- | --- |
| Gravity per tick | 0.25 | 0.15 (scale 0.6) |
| Max fall | 5.5 px/tick | 2.5 px/tick |
| Horizontal speed | walk 1.5, dash 3.5 | ×0.75 (walk 1.125, dash 2.625) |
| Full jump rise (fully submerged) | 51.5 px | 87.5 px |
| Walking jump, same height | about 62 px (41 ticks) | about 88 px (78 ticks) |
| Dash jump, same height | about 144 px | about 205 px |
| One wall kick | about 47.5 px | about 81 px |
| Short hop (jump released at once) | about 6 px | about 10 px |

Jumping from a submerged floor out through the surface (water above the floor by d px): d=32 → 59 px, 48 → 66 px, 64 → 73 px, 80 → 79 px, 96 → 86 px, 112 or more → 87.5 px. Jump release still caps upward speed at 1.2, so jump height stays fully controllable; the culvert relies on that. Jump velocity, kick velocity and wall-slide speed are unchanged. Entering water clamps the fall to 2.5 at once (a splash). No buoyancy, no swim button, no breath meter.

Design consequences used below: a 64 px rise (4 tiles) is the main-route maximum in water (23.5 px margin); 80 px (7.5 px margin) is reserved for the optional sump girder. Recheck every reach inside water with these numbers, not the air ones.

### Geysers and the culvert current (force zone, skins `geyser` and `current`; skins new, mechanic exists)

- Existing `force` behavior: while Giga overlaps an active zone, upward zones subtract 0.6 from her vertical speed per tick with a rise cap of 2.8 px/tick; horizontal zones push 1.0 px/tick grounded, 1.4 airborne. Timed zones run a 180-tick cycle: warning 0–45, active 45–120, off 120–180, after the 60-tick grace and `delay`. `always: true` zones never switch off. Air dash ignores them. No geyser scalds (`scald` is omitted).
- Simulated: Giga floats with her feet about 15 px above a geyser's top edge (geyser 1 and 2 peak at feet y≈144 for a top at y160), bobbing there until she steps sideways.
- Tell (timed geysers): bubbles and a rising foam column during the 45-tick warning, a white spout while active.

### Channel current (conveyor)

Existing `conveyor`, 0.8 px/tick, grounded only, also carries enemies and items. Drawn as a thin film of flowing water over the channel bed (theme art; conveyors have no skin field).

### Sluice gates (crusher, `sluice` skin; skin new, mechanic exists)

Every gate uses rect `[x, 48, 32, 128]`: housing y48–76, head 20 px, travel 80 px. Raised, the head (y76–96) sits flush inside a 2-tile roof slot (rows 3–5) or under an outdoor gantry, leaving the whole 80 px channel clear below. Slammed, the head is at y156–176. The existing fixed 180-tick cycle applies: warning 0–45 (floor shadow, dripping chains), slam 45–53, hold 53–83, slow rise 83–143, rest 143–180. The head is up for 82 consecutive ticks (rest + warning). Pinning kills, edge contact during the slam deals 3 and pushes out, heads crush enemies.

**Riding a gate:** the head's top is a platform. Hopping onto a slammed head (20 px) during hold or rise carries Giga 80 px up in 60 ticks, to feet y76; the roof slot's ceiling (y48) leaves 2 px over her head, so she is never crushed. Crusher heads are entities, not tiles, so their sides cannot be wall-kicked.

### Rafts (platform shuttle, `raft` skin; skin new, mechanic exists)

32×8 shuttles riding the waterline: top y296, 8 px above the surface (y304), so Giga standing on a raft is in air physics. Both paths stay within the 256 px validation limit.

### Materials

| ID | Kind | Tile rect | Reaction | Result |
| --- | --- | --- | --- | --- |
| `aqueduct-valve-door` | cracked (exists) | [240,9,1,2] | Charged Buster (level 2) or Quake Driver shatters it; other shots chip | Opens the valve-house cache (large health). Stays open across retry |
| `aqueduct-pipe-jet` | jet (**new**) | [225,4,1,7], nonsolid | A Cryo Shield orb (orbiting or released) touching it freezes the whole column into solid ice | Solid for 240 ticks, flashing for the last 60, then it melts back into a jet. It never freezes while Giga overlaps the column (the orbs only fizzle with frost chips), so it cannot close on her. Resets on retry and fresh load |

## Route

| Section | Columns | Floor | Content |
| --- | --- | --- | --- |
| 1 Spillway Head | 0–47 | 11 | Outdoor start on Channel A. **Current lesson (harmless):** a forward channel current (cols 6–21) under a Walker. Crate hop, Hopper. The channel ends at a spillway lip (col 47) with rungs and a lamp on the shaft wall. |
| 2 Settling Cistern | 48–89 | 25 | Walk off the lip: a 96 px air fall, then a slow sink to the flooded floor (water rows 17–24). The sump culvert mouth (secret) is right beside the landing. **Water lesson 1 (harmless):** a 64 px pillar with a small energy on top, impossible in air. **Water lesson 2 (forced, safe):** a 64 px weir across the hall. Drone above the water, Walker on the flooded floor. **Geyser lesson (always on):** the shaft at cols 88–89 lifts Giga 224 px into the gallery. |
| 3 Sluice Gallery | 88–143 | 11 | Covered aqueduct gallery (ceiling y96). CP 92. **Gate 1** alone on dry floor. **Gate 2** with a visible roof niche (small health) that only riding its head reaches. Walker carried by a forward current into **Gates 3–4** (alternating, plain-floor refuge cols 120–123). Drone. **Gate 5** (Heart secret; a capsule glints in the roof beside its slot). Turret on a perch. The gallery opens onto the reservoir. |
| 4 Raft Reservoir | 144–199 | 17 | Outdoor reservoir. Blind 96 px drop onto the quay; CP 146. **Raft 1** over a safe basin (a fall lands on the dry floor; steps lead back). Pier 1 with small health. **Raft 2** over an urchin bed with a Drone overhead (lethal). Pier 2 and the **timed Geyser 2** up to Channel C. |
| 5 Broken Spans | 200–263 | 11 | Outdoor channel on broken arches. CP 202. **Geyser bridge:** an 11-tile spike breach crossed only by riding two alternating timed geysers (lethal). Hopper under the overhead pipe and its water jet (Cryo revisit), Turret on a perch, the valve house (cracked door, roof capsule), then **Gate 6** under a gantry over a forward current that feeds a 3-tile spike breach. Walker. Intake lip with rungs and a lamp. |
| 6 Intake | 264–287 | 25 | Blind drop into the flooded intake shaft; CP 4 on the flooded floor. **Culvert finale:** a current pushes Giga east through a flooded culvert with urchins on the floor and the ceiling. Short hops clear the floor urchins; a full water jump reaches the ceiling urchins. Standing still drifts into the urchins. |
| 7 Approach | 288–303 | 25 | Dry, enemy-free. Large health and large energy, then the shared `BOSS_ROOM` shutter at 304 (rows 22–24). |
| Arena | 304–319 | 25 | `BOSS_ROOM` copied at rows 14–27; `bossRoomY` = 224. Boss marker col 315, row 24. Dry floor (see [Tidal Manta](#tidal-manta)). |

Rhythm: calm channel and current lesson → wow drop into the cistern (floaty sink) → harmless and forced water lessons → geyser lift (vertical wow) → checkpoint → gate lesson → gate-ride lesson → gate pair over a current → turret → blind drop to the quay → checkpoint (rest) → safe raft → lethal raft with a Drone → timed geyser lift → checkpoint → lethal geyser bridge → turret, cache and pipe (breather with optional content) → gate, current and spike breach → blind drop into the intake → checkpoint → lethal culvert → rest and supplies → Tidal Manta.

## Full layout grid

Every cell of the 320×28 map, in five bands of 64 columns. The three ruler lines give the hundreds, tens and units of the global column; the number on the left is the row. Tiles are 16 px; row `r` has top y = 16·r and column `c` has left x = 16·c.

Authored map characters (what `levels.ts` would contain):

| Char | Meaning |
| --- | --- |
| `#` | Solid terrain |
| `=` | Alternate solid (crate, sump girder, overhead pipe) |
| `^` | Spikes, floor urchin grate (lethal) |
| `v` | Hanging spikes, ceiling urchins (lethal; existing `v` tile) |
| `.` | Air |
| `D` | Boss shutter (from `BOSS_ROOM`) |
| `@` | Start (col 2, row 10) |
| `C` | Checkpoint |
| `w` `f` `t` `h` | Walker, Drone, Turret, Hopper |
| `e` `E` `p` `P` `L` | Small / large health, small / large energy, Extra Life |
| `B` | Boss position |

Metadata overlays, drawn on the grid for reading only. The authored map has `.` in these cells unless noted:

| Char | Meaning |
| --- | --- |
| `,` | Water-filled air (physics zone) |
| `"` | Geyser column (upward force zone); geyser 1 is also inside water |
| `>` | Culvert current (eastward force zone, inside water) |
| `}` | Channel current: the conveyor runs on these floor cells (the map keeps `#`) |
| `K` | Sluice-gate housing and raised head (roof slot or under the gantry) |
| `!` | Sluice-gate slam lane |
| `_` | Raft at stop 0: its top edge (y296) lies in this row |
| `-` | Rest of the raft's path |
| `x` | Cracked block cell (`materials`) |
| `j` | Water jet cells (`materials`, nonsolid until frozen) |
| `;` | Hidden air: the Heart tunnel, painted as solid ground |
| `H` | `heart-water` (a permanent record, not a map marker; supported by row 5) |
| `T` | `tank-health-2` (a permanent record; supported by the sump girder, row 20) |

```text
cols 0-63
     0         0         0         0         0         0         0
     0000000000111111111122222222223333333333444444444455555555556666
     0123456789012345678901234567890123456789012345678901234567890123
  0  ......................................................##########
  1  ......................................................##########
  2  ......................................................##########
  3  ......................................................##########
  4  ......................................................##########
  5  ......................................................##########
  6  ......................................................##########
  7  ......................................................##########
  8  ......................................................##########
  9  .........................==...........................##########
 10  ..@............w.........==.......h...................##########
 11  ######}}}}}}}}}}}}}}}}##########################......##########
 12  ################################################......##########
 13  ################################################......##########
 14  ################################################................
 15  ################################################................
 16  ################################################................
 17  ################################################,,,,,,,,,,,,,,,,
 18  ############################,,,,,,,,,,,,,,,,####,,,,,,,,,,,,,,,,
 19  ############################,,,,,,T,,,,,,,,,####,,,,,,,,,,,,,,,,
 20  ############################,,,,,,==,,,,,,,,####,,,,,,,,,,,,p,,,
 21  ############################,,,,,,,,,,,,,,,,####,,,,,,,,,,,,##,,
 22  ############################,,,,,,,,,,,,,,,,####,,,,,,,,,,,,##,,
 23  ############################,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,##,,
 24  ############################,,,,,,,,,,,,,,,,,,p,,,,,,,,,,,,,##,,
 25  ################################################################
 26  ################################################################
 27  ################################################################

cols 64-127
           0         0         0         1         1         1
     6666667777777777888888888899999999990000000000111111111122222222
     4567890123456789012345678901234567890123456789012345678901234567
  0  ################################################################
  1  ################################################################
  2  ################################################################
  3  ##################################KK######KK..########KK####KK##
  4  ##################################KK######KK.e########KK####KK##
  5  ##################################KK######KK##########KK####KK##
  6  ########################..........!!......!!..........!!....!!..
  7  ########################..........!!......!!..........!!....!!..
  8  ########################..........!!......!!..........!!....!!..
  9  ########################..........!!......!!..........!!....!!..
 10  ########################""..C.....!!......!!....w.....!!....!!..
 11  ########################""######################}}}}}}}}####}}}}
 12  ########################""######################################
 13  ########################""######################################
 14  ........................""######################################
 15  ..........f.............""######################################
 16  ........................""######################################
 17  ,,,,,,,,,,,,,,,,,,,,,,,,""######################################
 18  ,,,,,,,,,,,,,,,,,,,,,,,,""######################################
 19  ,,,,,,,,,,,,,,,,,,,,,,,,""######################################
 20  ,,,,,,,,,,,,,,,,,,,,,,,,""######################################
 21  ,,,,##,,,,,,,,,,,,,,,,,,""######################################
 22  ,,,,##,,,,,,,,,,,,,,,,,,""######################################
 23  ,,,,##,,,,,,,,,,,,,,,,,,""######################################
 24  ,,,,##,,,,,,,,,,w,,,,,,,""######################################
 25  ################################################################
 26  ################################################################
 27  ################################################################

cols 128-191
       1         1         1         1         1         1         1
     2233333333334444444444555555555566666666667777777777888888888899
     8901234567890123456789012345678901234567890123456789012345678901
  0  ################................................................
  1  ################................................................
  2  ################................................................
  3  ####KK;;;;;;;;;#................................................
  4  ####KKp;;;;;;;H#................................................
  5  ####KK##########................................................
  6  ....!!..........................................................
  7  f...!!..........................................................
  8  ....!!..........................................................
  9  ....!!....t.....................................................
 10  ....!!....#.....................................................
 11  ################................................................
 12  ################................................................
 13  ################......................................f.........
 14  ################................................................
 15  ################................................................
 16  ################..C.......................e.....................
 17  ######################..................######..................
 18  ######################..__--------------######__----------------
 19  ########################,,,,,,,,,,,,,,,,######,,,,,,,,,,,,,,,,,,
 20  ########################,,,,,,,,,,,,,,,,######,,,,,,,,,,,,,,,,,,
 21  ########################,,,,,,,,,,,,,,,,######,,,,,,,,,,,,,,,,,,
 22  ##########################,,,,,,,,,,,,,,######^^^^^^^^^^^^^^^^^^
 23  ##########################,,,,,,,,,,,,,,########################
 24  ##########################,,,,,,,,,,,,,,########################
 25  ################################################################
 26  ################################################################
 27  ################################################################

cols 192-255
             2         2         2         2         2         2
     9999999900000000001111111111222222222233333333334444444444555555
     2345678901234567890123456789012345678901234567890123456789012345
  0  ..........................................................##....
  1  ..........................................................##....
  2  .............................L............................##....
  3  ............................======........................KK....
  4  .................................j........................KK....
  5  .................................j........................KK....
  6  .................................j........................!!....
  7  .................."".."".........j................p.......!!....
  8  .................."".."".........j..............####......!!....
  9  .................."".."".........j....t.........x..#......!!....
 10  ......""..C.e....."".."".....h...j....#.........xE.#......!!....
 11  ......""#######...""..""..###########################}}}}}}}}}..
 12  ......""#######^^^^^^^^^^^####################################^^
 13  ......""########################################################
 14  ......""########################################################
 15  ......""#####################################################...
 16  ..p...""#####################################################.EP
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
         2         2         2         2         3         3
     5555666666666677777777778888888888999999999900000000001111111111
     6789012345678901234567890123456789012345678901234567890123456789
  0  ..............##################################################
  1  ..............##################################################
  2  ..............##################################################
  3  ..............##################################################
  4  ..............##################################################
  5  ..............##################################################
  6  ..............##################################################
  7  ..............##################################################
  8  ..............##################################################
  9  ..............##################################################
 10  ..w...........##################################################
 11  .#######......##################################################
 12  ^#######......##################################################
 13  ########......##################################################
 14  ########......##################################################
 15  ..............##################################################
 16  ..............###################################..............#
 17  ########,,,,,,###################################..............#
 18  ########,,,,,,>>vvvvvv>>>vvvvvv>................#..............#
 19  ########,,,,,,>>>>>>>>>>>>>>>>>>................#..............#
 20  ########,,,,,,>>>>>>>>>>>>>>>>>>................#..............#
 21  ########,,,,,,>>>>>>>>>>>>>>>>>>................#..............#
 22  ########,,,,,,>>>>>>>>>>>>>>>>>>................D..............#
 23  ########,,,,,,>>>>>>>>>>>>>>>>>>................D..............#
 24  ########,,C,,,>>>>>>>>>>>>>>>>>>....E...P.......D..........B...#
 25  ##################^^#######^^###################################
 26  ################################################################
 27  ################################################################
```

## Terrain rectangles

Global tile rectangles `[col, row, w, h, char]`, applied in order over a solid 320×28 mass. Markers are stamped next, then the `BOSS_ROOM` chunk at col 304, row 14 (rows 0–13 of cols 304–319 stay solid). Metadata cells (cracked door, jet) are authored as `.`.

| # | Rect | Purpose |
| --- | --- | --- |
| 1 | [0,0,320,28,'#'] | Aqueduct mass; every space below is carved from it |
| 2 | [0,0,48,11,'.'] | Spillway Head sky over Channel A (floor row 11, y176) |
| 3 | [25,9,2,2,'='] | Crate hop (32 px) |
| 4 | [48,0,6,25,'.'] | Spillway drop shaft, open to the sky |
| 5 | [54,14,36,11,'.'] | Settling Cistern hall (ceiling row 13, y224; floor row 25, y400) |
| 6 | [60,21,2,4,'#'] | Lesson pillar (top y336, 64 px above the floor) |
| 7 | [68,21,2,4,'#'] | Weir (top y336, 64 px; forced water jump) |
| 8 | [44,23,4,2,'.'] | Sump culvert mouth (2 rows, underwater) |
| 9 | [28,18,16,7,'.'] | Sump room (fully flooded, ceiling row 17, y288) |
| 10 | [34,20,2,1,'='] | Sump girder (top y320, 80 px above the sump floor) |
| 11 | [88,11,2,3,'.'] | Geyser 1 shaft through the gallery floor |
| 12 | [88,6,56,5,'.'] | Sluice Gallery (ceiling row 5, y96; floor row 11, y176) |
| 13 | [98,3,2,3,'.'] | Gate 1 roof slot |
| 14 | [106,3,2,3,'.'] | Gate 2 roof slot |
| 15 | [108,3,2,2,'.'] | Gate 2 roof niche (floor row 5, y80), visible |
| 16 | [118,3,2,3,'.'] | Gate 3 roof slot |
| 17 | [124,3,2,3,'.'] | Gate 4 roof slot |
| 18 | [132,3,2,3,'.'] | Gate 5 roof slot |
| 19 | [134,3,9,2,'.'] | Heart tunnel (floor row 5, y80), painted as ground |
| 20 | [138,10,1,1,'#'] | Gallery turret perch |
| 21 | [144,0,56,17,'.'] | Reservoir sky (quay and piers top row 17, y272) |
| 22 | [150,17,18,8,'.'] | Basin 1 (safe: dry floor row 25 under water) |
| 23 | [150,19,2,6,'#'] | Boat landing (top y304, at the waterline) |
| 24 | [152,22,2,3,'#'] | Submerged step (top y352) |
| 25 | [174,17,18,8,'.'] | Basin 2 |
| 26 | [174,22,18,1,'^'] | Basin 2 urchin bed (spikes row 22, y352) |
| 27 | [174,23,18,2,'#'] | Basin 2 bed footing |
| 28 | [200,0,64,11,'.'] | Broken Spans sky over Channel C (floor row 11, y176) |
| 29 | [207,11,11,1,'.'] | Breach 1 (176 px) |
| 30 | [207,12,11,1,'^'] | Breach 1 spike grate |
| 31 | [230,10,1,1,'#'] | Spans turret perch |
| 32 | [220,3,6,1,'='] | Overhead pipe (floating, top y48) |
| 33 | [240,8,4,3,'#'] | Valve house (top y128) |
| 34 | [240,9,3,2,'.'] | Valve-house cache; col 240 rows 9-10 are the cracked door |
| 35 | [250,0,2,3,'#'] | Gate 6 gantry (reaches the map top) |
| 36 | [254,11,3,1,'.'] | Breach 2 (48 px) |
| 37 | [254,12,3,1,'^'] | Breach 2 spike grate |
| 38 | [253,15,11,2,'.'] | Intake alcove (floor row 17, y272), pit-wall secret |
| 39 | [264,0,6,25,'.'] | Intake shaft, open to the sky |
| 40 | [270,18,18,7,'.'] | Intake culvert (ceiling row 17, y288) |
| 41 | [274,25,2,1,'^'] | Culvert urchins 1 (floor) |
| 42 | [283,25,2,1,'^'] | Culvert urchins 2 (floor) |
| 43 | [272,18,6,1,'v'] | Culvert ceiling urchins 1 |
| 44 | [281,18,6,1,'v'] | Culvert ceiling urchins 2 |
| 45 | [288,18,16,7,'.'] | Dry approach (ceiling row 17, floor row 25) |

Interior back walls (painted like `paintFoundryBackWall`): Settling Cistern hall and sump, Sluice Gallery and its slots and niche, valve-house cache, intake alcove, culvert and approach. The intake shaft below row 11, the drop shaft below row 11 and the reservoir show the outdoor sky above the waterline and a tiled cistern wall below it. Hidden cells (`aqueductHiddenCells`, painted as ground like `highwayHiddenCells`): `[134,3,9,2]`, the Heart tunnel.

## Water zones

World-pixel rects. All use skin `water` and the constants above.

| ID | Rect [x, y, w, h] | Tiles | Surface | Notes |
| --- | --- | --- | --- | --- |
| `aqueduct-cistern-water` | [768,272,672,128] | cols 48–89, rows 17–24 | y272 | Drop shaft, hall and the bottom of the geyser 1 shaft; 128 px deep over a dry floor |
| `aqueduct-sump-water` | [448,288,320,112] | cols 28–47, rows 18–24 | full to the ceiling | Sump room and its culvert mouth; covers some solid cells, which is harmless |
| `aqueduct-basin-1-water` | [2400,304,288,96] | cols 150–167, rows 19–24 | y304 | Safe basin, dry floor at y400 |
| `aqueduct-basin-2-water` | [2784,304,288,48] | cols 174–191, rows 19–21 | y304 | 48 px over the urchin bed (y352) |
| `aqueduct-intake-water` | [4224,272,384,128] | cols 264–287, rows 17–24 | y272 in the shaft, full in the culvert | Shaft and culvert |

## Markers and permanents

| Col, row | Marker | Note |
| --- | --- | --- |
| 2,10 | `@` | Start |
| 15,10 | `w` | Channel A Walker |
| 34,10 | `h` | Channel A Hopper (after the crate) |
| 60,20 | `p` | Pillar top: water-jump lesson reward |
| 46,24 | `p` | Sump mouth: pickup trail (clue) |
| 74,15 | `f` | Cistern Drone above the water, after the weir |
| 80,24 | `w` | Cistern Walker on the flooded floor |
| 92,10 | `C` | CP 1, gallery entry after Geyser 1 |
| 109,4 | `e` | Gate 2 niche (ride lesson reward) |
| 112,10 | `w` | Gallery Walker (the current carries it into Gate 3) |
| 128,7 | `f` | Gallery Drone after the gate pair |
| 134,4 | `p` | Heart tunnel mouth (clue, seen beside Gate 5 slot) |
| 138,9 | `t` | Gallery Turret on its perch |
| 146,16 | `C` | CP 2, quay |
| 170,16 | `e` | Pier 1 |
| 182,13 | `f` | Drone over Basin 2 |
| 194,16 | `p` | Pier 2 |
| 202,10 | `C` | CP 3, Channel C |
| 204,10 | `e` | Before the geyser bridge |
| 221,10 | `h` | Spans Hopper |
| 230,9 | `t` | Spans Turret on its perch |
| 221,2 | `L` | Extra Life on the pipe (Cryo jet climb) |
| 241,10 | `E` | Valve-house cache (cracked door) |
| 242,7 | `p` | Valve-house roof |
| 258,10 | `w` | Walker after Breach 2 |
| 254,16 | `E` | Intake alcove |
| 255,16 | `P` | Intake alcove |
| 266,24 | `C` | CP 4, intake shaft floor (underwater) |
| 292,24 | `E` | Approach |
| 296,24 | `P` | Approach |
| 315,24 | `B` | From `BOSS_ROOM` |

Permanents:

- `{ id: 'heart-water', stage: 'water', kind: 'heart', col: 142, floorRow: 5, clueRect: [132, 3, 2, 3] }` (bottom anchor x2280, y80; the clue rect is Gate 5's roof slot).
- `{ id: 'tank-health-2', stage: 'water', kind: 'healthTank', col: 34, floorRow: 20, clueRect: [44, 23, 4, 2] }` (bottom anchor x552, y320; the clue rect is the sump culvert mouth).

`UPGRADE_DATA` in `src/inventory.ts` must change to these coordinates, and `heart-water` must join the ungated list there (today every ID not in that list gets a `gateId`).

Eleven enemies: three Walkers, two Hoppers, three Drones, two Turrets and no Rollers. None in the geyser bridge, the culvert or the approach. The cistern Walker walks the flooded floor (enemies ignore water physics).

## Hazard records

Delays are extra ticks after the 60-tick grace.

### Force zones

| ID | Skin | Rect [x, y, w, h] | Dir | Timing | Role |
| --- | --- | --- | --- | --- | --- |
| `aqueduct-geyser-1` | geyser | [1408,160,32,240] | [0,−1] | `always: true` | Lesson lift: cistern floor (y400) to the gallery (y176); Giga floats at feet ≈y144 and steps east onto col 90 |
| `aqueduct-geyser-2` | geyser | [3168,160,32,112] | [0,−1] | timed, delay 0 | Quay lift: Pier 2 (y272) to Channel C (y176), column against the Channel C wall; missing it means waiting on Pier 2. Simulated: standing in the column at any phase reaches Channel C |
| `aqueduct-geyser-a` | geyser | [3360,112,32,80] | [0,−1] | timed, delay 0 (active ticks 45–120) | Breach 1, first column (cols 210–211) |
| `aqueduct-geyser-b` | geyser | [3424,112,32,80] | [0,−1] | timed, delay 45 (active 90–165) | Breach 1, second column (cols 214–215) |
| `aqueduct-culvert-current` | current | [4320,288,288,112] | [1,0] | `always: true` | Culvert push east: 1.0 grounded, 1.4 airborne |

Geyser bridge timing (simulated): a walking jump off the west edge (col 206) holding right crosses the breach when taken off between cycle ticks 10 and about 70 of geyser A (the 45-tick warning is the cue to go). Later take-offs fall into the spike grate. Floating in A while B is still in its warning and drifting across once B is active also works.

### Conveyors (channel current)

| ID | Rect [x, y, w, h] | Direction | Role |
| --- | --- | --- | --- |
| `aqueduct-head-current` | [96,176,256,16] | +1 | Harmless lesson, cols 6–21 |
| `aqueduct-gallery-current-1` | [1792,176,128,16] | +1 | Cols 112–119: carries Giga (and the Walker) into Gate 3's lane |
| `aqueduct-gallery-current-2` | [1984,176,64,16] | +1 | Cols 124–127: under Gate 4 |
| `aqueduct-spans-current` | [3920,176,144,16] | +1 | Cols 245–253: under Gate 6, ends at Breach 2 |

### Sluice gates (crusher, skin `sluice`)

| ID | Rect [x, y, w, h] | Cols | Delay | Role |
| --- | --- | --- | --- | --- |
| `aqueduct-gate-1` | [1568,48,32,128] | 98–99 | 0 | Lesson alone on dry floor |
| `aqueduct-gate-2` | [1696,48,32,128] | 106–107 | 60 | Ride lesson: its raised top meets the niche (cols 108–109, floor y80) |
| `aqueduct-gate-3` | [1888,48,32,128] | 118–119 | 0 | Pair over the current |
| `aqueduct-gate-4` | [1984,48,32,128] | 124–125 | 90 | Pair, alternating with Gate 3; refuge cols 120–123 |
| `aqueduct-gate-5` | [2112,48,32,128] | 132–133 | 30 | Heart secret: its raised top meets the hidden tunnel (floor y80) |
| `aqueduct-gate-6` | [4000,48,32,128] | 250–251 | 0 | Outdoor under the gantry, over the spans current, before Breach 2 |

## Platform records

| ID | Mode | Path (center x / top y, px) | Timing | Notes |
| --- | --- | --- | --- | --- |
| `aqueduct-raft-1` | shuttle | 2448/296 → 2672/296 (224 px east) | dwell 60, travel 140, dwell 60, travel 140 (cycle 400), delay 0 | Stop 0 at cols 152–153, a 2-tile hop from the boat landing; stop 1 at cols 166–167 beside Pier 1. Basin 1 is safe |
| `aqueduct-raft-2` | shuttle | 2800/296 → 3056/296 (256 px east) | dwell 60, travel 160, dwell 60, travel 160 (cycle 440), delay 0 | Stop 0 beside Pier 1, stop 1 beside Pier 2. Urchins below; Drone overhead |

## Checkpoints, door and arena

| Item | Position |
| --- | --- |
| Start | col 2, row 10 (x40, y176) |
| CP 1 | col 92, row 10: gallery entry, after the cistern and Geyser 1 |
| CP 2 | col 146, row 16: the quay, after the gallery gates |
| CP 3 | col 202, row 10: Channel C, after the rafts and Geyser 2 |
| CP 4 | col 266, row 24: the flooded intake floor, after the geyser bridge, Gate 6 and Breach 2 |
| Door | col 304, rows 22–24; pre-door retry point x`304*16-40`, y400 |
| Arena | `BOSS_ROOM` at rows 14–27; floor row 25; `bossRoomY` 224 |

Retry keeps collected supplies and the opened valve-house door, as the current retry contract does for map state. The jet refreezes only on demand (it resets to liquid). Geysers, gates and rafts restart with the world clock and the 60-tick grace. CP 4 sits underwater; respawning there uses water physics from the first tick.

## Secrets (implementer notes; the user wants to discover these in play)

Do not describe these placements to the user in chat.

### Sump girder: `tank-health-2` (signature hazard as route: a full-hold water jump)

- **Clue.** Where Giga lands in the Settling Cistern, the shaft's west wall has a dark two-row culvert mouth at floor level (cols 44–47, rows 23–24) with a small energy capsule lying in it and bubbles drifting out.
- **Way in.** Walk west through the mouth into the sump, a fully flooded room (rows 18–24, ceiling y288). From the landing the camera shows only the first two sump columns; the tank on its girder (cols 34–35) is about 16 tiles from the landing.
- **Earning it.** The girder top is y320, 80 px above the sump floor: a water jump peaks at 87.5 px, so only a full-hold jump with a late drift lands on it (simulated: take-off from x488–528 works, which is the 2.5 tiles west of the girder). In air it would need 80 px against a 51.5 px jump. The cistern weir and pillar taught 64 px water jumps first.
- **Second way: a kick off the girder itself.** The girder is a one-tile lip, so it is kickable: a water jump that brushes its side with the feet between about y326 and y356, then a kick (about 81 px in water, capped by the ceiling), lands on top (the randomized search found this). That is also a skill move, and optional secrets may require one-tile kicks, so it is accepted. It does not make the girder trivial: both ways need a deliberate jump at the right spot.
- **Bypass check.** Kick climbs up the sump walls (col 27 east face, col 43 west face) stop at the ceiling with feet no higher than y314, and a kick from there drifts at most about 30 px before the feet drop below the girder top; the girder is 96 px from the west wall and 128 px from the east wall. The sump connects to nothing else. There is no slot under 2 rows: 32 px above the girder and 64 px below it.
- **Exit.** Drop off and walk back east through the mouth. Nothing can trap Giga.
- Needs a positioned stage-check fixture (hazard-route rule): enter, girder jump, collect, exit; plus negatives (a jump released early falls short; climbs on the room walls cannot reach the girder).

### Gate 5 tunnel: `heart-water` (hazard as route: a sluice gate's top as a lift)

- **Taught first.** Gate 2's head carries Giga up into its slot, where an open niche with a small health is visible from the gallery floor.
- **Clue.** Gate 5 looks like the others, but a small energy capsule glints inside the roof beside its slot (col 134, row 4). The tunnel around it is painted as solid ground, so only the capsule shows; an amber lamp blinks on the slot's chain housing.
- **Way in.** Hop onto Gate 5's slammed head (20 px) during its hold or rise, ride it 80 px up into the slot (feet y76), and walk east off the head onto the tunnel floor (y80). The tunnel (rows 3–4) runs nine tiles east to the Heart at col 142, 144 px from the slot, out of the side view.
- **Other way in.** A jump from the slammed head top reaches feet y104.5, close enough to wall-kick off the slot's west side and up into the tunnel. That still starts from the gate and needs a kick, so it is accepted as a skilled variant.
- **Bypass check.** From the gallery floor a jump peaks at feet y124.5, and touching the slot walls needs feet at or above y116, so the slot cannot be entered without the gate. While the head is raised it fills the slot. The tunnel is sealed on every other side: roof mass above (rows 0–2), the gallery ceiling below (row 5), and one solid column (143) between it and the reservoir sky. The roof's east face over the reservoir (col 143, rows 0–5) needs feet at or above y116 to touch and is out of reach from the gallery exit and the quay.
- **Safety.** At the top of the ride the slot ceiling (y48) leaves 2 px above Giga. Exit: wait for the slam, then drop down the slot onto the head or the floor; the head's 82 ticks up and the warning shadow give time. Pinning is possible only by standing under the head on the gallery floor, as on the main route.
- Needs a positioned fixture: ride, collect, return; plus the negative that a floor jump cannot enter the slot.

### Intake alcove: large health and large energy (pit-wall)

- **Clue.** At the intake lip (Channel C, col 263) maintenance rungs and an amber lamp mark the shaft's west wall in rows 12–13, inside the 48 px the camera shows below Giga's feet.
- **Way in.** Drop into the shaft holding left: Giga slides down the col 263 face and into the alcove opening (rows 15–16, floor y272). Simulated: holding left from the shaft top lands on the alcove floor. The supplies sit at cols 254–255, at least 144 px from the shaft, so they are hidden from the shaft floor too, where the camera shows the dark opening.
- **Exit.** Drop back into the shaft (safe flooded floor). From the shaft floor the alcove can also be reached by kicks up the wall (water kicks rise about 81 px).
- Placed right before the culvert and the boss, so the supplies matter.

### Overhead pipe: Extra Life (Cryo material, revisit, plus movement skill)

- **Clue.** A water jet pours from the east end of a floating pipe (cols 220–225, row 3) into a drain grate on Channel C. An Extra Life lies on top of the pipe, 128 px above the channel. This is a deliberate tease of a hard reward.
- **Earning it.** Throw Cryo Shield orbs into the jet (it will not freeze while Giga stands in it). The column freezes into a 112 px ice face for 240 ticks. Kick-climb the single ice face, kick east off its top, then steer west onto the pipe. Simulated: a plain single-wall climb lands on the pipe in about 73 ticks, so the 240-tick window allows a couple of failed attempts but not a casual one.
- **Bypass check.** The pipe's ends are one-tile faces, kickable while Giga's feet are between about y54 and y84. Nothing outside the jet reaches that band near the pipe: the channel floor jump peaks at feet y124.5, the turret perch (col 230) at y108.5, and a float on geyser B (Breach 1, 96 px west of the pipe) at about y97. The valve-house roof (y128) is the only spot high enough, and it is 224 px east of the pipe. The first draft put the pipe at cols 230–235, 64 px from the valve house; the search found a dash jump off the house roof, a kick off the pipe end and a landing on the pipe, so the pipe and turret were moved. Gate 6's gantry is 400 px east. A Cryo-frozen enemy (planned) used as a step is fine, because Cryo is the key here anyway.
- **Exit.** Drop 128 px to the dry channel.

### Valve house: large health (cracked block, base kit)

A squat valve house shows a cracked masonry door on its west face (col 240, rows 9–10). Pellets and level-1 charges chip; a full charge opens it. A small energy on its roof rewards the 48 px jump (3.5 px margin) or a kick off its face.

### Gate 2 niche: small health (ride lesson)

Visible from the gallery floor. Reached only by riding Gate 2 (same bypass analysis as Gate 5).

## Reachability audit

Every ledge, block and wall face, assuming run, jump, dash jump and wall kicks, in air and in water. Any solid cell is kickable, one-tile lips included, while one of Giga's wall probes (y+6 and y+20 of her box) touches it: feet between about 6 px below the cell's top and 20 px below its bottom. Rows marked *search* were tested by the randomized input search with that probe.

| Place | Reachable how | Result |
| --- | --- | --- |
| Crate (cols 25–26, 32 px) | Jump | Nothing; part of the route rhythm |
| Channel A sky, drop shaft west face (col 47 east face, rows 11–22) | Kick climb from the cistern | Back to Channel A; nothing above |
| Drop shaft east face (col 54, rows 0–13) | Kick climb to the map top | Gives and crosses nothing; the cistern roof is solid to the map top |
| Lesson pillar (top y336, 64 px) | Water jump (simulated landing), or kicks | Small energy |
| Weir (top y336, 64 px) | Water jump (simulated) | Main route; in air it would need a kick |
| Cistern ceiling (y224) | Water-jump apex from the pillar is feet y263 | Never touched; nothing there |
| Sump girder (80 px in water, one-tile lip) | Full-hold water jump, or a water jump plus a kick off the girder's side (*search*: reached) | `tank-health-2`; both are optional skill moves |
| Sump walls (col 27, col 43 faces) | Kick climbs to the ceiling | Nothing; cannot reach the girder |
| Geyser 1 shaft walls (col 87, col 90 faces) | Kick climbs | Same destination as the geyser (the gallery) |
| Gallery ceiling (y96) and slots | Floor jump peaks at feet y124.5; slot walls (and the one-tile row-5 lips at their sides) need feet at or above y116. Under the ceiling, a jump from anywhere (the turret perch included) bonks at feet y122 | Slots only by riding gates (*search*: the tunnel and the Gate 2 niche are not reached without the heads) |
| Gates 1, 3, 4 slots | Riding their heads | Closed slots; nothing |
| Gate 2 niche | Riding Gate 2 | Small health |
| Gate 5 tunnel | Riding Gate 5 (or head-top jump plus kick) | `heart-water` |
| Gallery turret perch (col 138, one tile) | Jump; its sides are kickable | Turret's perch only; the ceiling caps any jump from it at feet y122 |
| Gallery roof east face (col 143, rows 0–5) | Needs feet at or above y116 | Unreachable (*search* from the gallery exit and the quay) |
| Gallery floor face over the quay (col 143, rows 11–16) | Kick climb from the quay | Back into the gallery |
| Quay step and boat landing (y304, y352) | Water jumps from Basin 1 floor (simulated: floor → step → landing → quay) | Recovery route from a fall off raft 1 |
| Pier 1 west face (col 168, rows 17–24) | Water-assisted kicks from Basin 1 | Alternative to raft 1 over the safe basin; accepted |
| Basin 2 (288 px between piers) | Dash jump from Pier 1 dies at x≈2978, about 80 px short of Pier 2's face. The urchin bed is spikes (not solid) and there is no block or lip in the basin | Requires raft 2 (*search*: not crossed without it) |
| Pier 1 east face, Pier 2 west face | Only from Basin 2 water | Kicking Pier 1 leads back west; Pier 2 needs the raft anyway |
| Pier 2 / Channel C face (col 200, rows 11–16, 96 px) | Kick climb from Pier 2 (*search*: reached) | Alternative to the timed Geyser 2 (a lift, not a challenge); accepted |
| Breach 1 (176 px) | Dash jump dies at x≈3452 (edge at 3488). No solid cell inside the breach; geysers are not solid | Requires the geysers (*search*: not crossed without them) |
| Geyser A/B tops (float at feet ≈y97) | Riding them | Nothing above; the sky is empty |
| Spans turret perch (col 230, one tile) | Jump; its sides are kickable | Turret's perch only; a jump from it peaks at feet y108.5, below the pipe's kick band |
| Overhead pipe (top y48, one-tile ends kickable at feet y54–84) | Frozen jet plus kicks only | Extra Life (*search*: not reached from the channel, the perch, the valve house or the geyser bridge) |
| Valve house roof (y128) | 48 px jump or kick | Small energy |
| Valve house cache | Charged Buster | Large health |
| Gate 6 gantry (cols 250–251, rows 0–2, to the map top) | Riding Gate 6 then jumping sideways and kicking | Nothing; the glide from it reaches no ledge (pipe 400 px away; the valve-house roof is reachable anyway) |
| Breach 2 (48 px) | Walking jump (simulated) | Main route |
| Breach lips (cols 206, 218, 253, 257: row 11 plus the face beside the grate) | Contact only with feet between y182 and y191, just before the grate kills | A short dash jump at Breach 1 is still about 20 px from the east lip when it enters that band, so there is no rescue kick; kicking the west lip only returns Giga west |
| Intake shaft west face (col 263) | Slide or water/air kicks | Alcove and Channel C |
| Intake tower face (col 270, rows 0–17) | Kick climb to the map top | Gives and crosses nothing |
| Culvert ceiling | Full water jump | Ceiling urchins (lethal by design). The culvert has no wall, lip or block to kick: the floor urchins are flush spikes and the ceiling is a flat underside |
| Recovery steps in Basin 1 (one-tile and three-tile faces) | Water jumps (simulated) or kicks | Lead only back to the quay |

**Boots.** An air dash adds about 56 px of travel: Breach 1 (176 px) becomes crossable with a dash jump plus air dash (about 200 px). This is accepted as a revisit perk, like Storm Reactor's trenches. Basin 2 stays out of reach (the drift dies about 80 px short, and an air dash adds 56). If the user wants Breach 1 unskippable with Boots, widen it to 14 tiles and move geyser B and the east edge 3 columns east.

## Skip analysis and planned negative checks

Every main-route challenge was rechecked for kicks off one-tile faces (lips, perches, ledge ends), including water's higher jumps and kicks. Gate heads and rafts are entities, not tiles, so their edges are never kickable. This layout uses no overhang or recess to block a skip; every blocked skip relies on distance, or on there being no solid cell to kick. A randomized input search with the code's wall probe found no main-route skip: Basin 2 without raft 2, Breach 1 without the geysers, the Gate 5 tunnel and Gate 2 niche without riding, and the space above the gallery roof were all unreached. It did reach the two accepted alternatives: Pier 2 to Channel C by kicks, and the sump girder by a girder kick. In the first draft it also reached the pipe from the valve-house roof, so the pipe was moved.

| Challenge | Possible skip | Why it fails | Negative check |
| --- | --- | --- | --- |
| Weir (forced water jump) | None needed; it is a lesson | — | Walking into the weir without jumping stays on the floor |
| Geyser 1 | Kick up the shaft | Same destination; not a challenge | — |
| Gate pair | Waiting on the refuge is the intended play | Standing on the current carries Giga into the lane | Idle on `gallery-current-1` gets crushed when Gate 3 slams |
| Gate 5 slot | Floor jump plus kick | Feet peak y124.5, contact needs y116 | Jump and kick from the floor under the slot never enters |
| Raft 1 | Water-walk the floor, kick up Pier 1 | Safe basin; accepted | — |
| Raft 2 | Dash jump plus underwater drift and a kick off Pier 2 | Dies about 80 px short | Dash jump from Pier 1's edge dies on the urchins |
| Geyser 2 | Kick up the Channel C wall | Same destination; accepted | — |
| Geyser bridge | Dash jump; a rescue kick off the east lip | Lands about 36 px short; the lip is out of reach before the grate kills | Dash jump from col 206 dies; take-off after geyser A switches off dies |
| Gate 6 and Breach 2 | Idle on the current | Carried under the gate or into the breach | Idle on `spans-current` dies |
| Culvert | Full jump; standing still | Ceiling urchins; the current carries Giga into floor urchins | Hold-jump sweep (simulated: holds of 2–16 ticks pass, a 1-tick tap or holds of 17 or more die), idle dies |
| Sump girder (optional) | Kicks off the room walls; a kick off the girder's own side | Room walls: the ceiling caps the climb and the glide is about 30 px of 96. The girder kick works and is accepted as an optional skill move | Kick climbs on both sump walls never land on the girder |
| Pipe (optional, Cryo) | Dash jump off the valve-house roof plus a kick off the pipe's one-tile end (worked in the first draft) | The pipe was moved 224 px from the house; nothing else reaches the kick band | Without Cryo, every approach to the pipe fails, including the dash-kick from the house roof |

## Camera audit plan (capture before handover)

| Giga stands at | Must see | Must not see |
| --- | --- | --- |
| Channel A lip (col 46, feet y176) | The drop, the rungs on the shaft wall | The sump, the cistern contents |
| Cistern landing (col 50, feet y400) | Culvert mouth with its capsule, the pillar | The tank and girder (cols 34–35) |
| Gallery floor under Gate 2 (col 107) | The niche with its capsule | — |
| Gallery floor under Gate 5 (col 133) | The slot, the capsule glint at col 134 | Any opening of the tunnel; the Heart |
| Gallery exit (col 143) | Nothing of the quay below (blind drop) | — |
| Quay (col 147, feet y272) | Raft 1, the safe basin floor | — |
| Pier 1 (col 172) | Raft 2, the urchin bed, the Drone | — |
| Channel C west of Breach 1 (col 205) | Both geysers' tells and the grate | — |
| Channel C under the pipe (col 222) | The pipe, the jet, the Extra Life | — |
| Intake lip (col 262, feet y176) | Rungs and lamp (rows 12–13) | The alcove (rows 15–16) |
| Intake floor (col 266, feet y400) | The alcove opening, the culvert urchins | The alcove supplies (cols 254–255) |

Also check that interior back walls fill every carved interior, that water is drawn as a translucent overlay that never hides an urchin grate, and that the hidden Heart tunnel shows as solid roof.

## Tidal Manta

Unchanged from the [previous page's encounter](07-tidal-aqueduct.md#tidal-manta-encounter): 28 HP, contact 4, projectiles 3, shuffled three-attack bags (pressure blades, low sweep, fountain burst) with fixed warnings and the low-HP recovery and second volley, Gale Cutter and Cryo Shield as equal weaknesses (4 damage, 30-tick stun that cancels the current attack), Tidal Burst as the reward. Changes:

- The arena sits at rows 14–27 (`bossRoomY` 224) instead of the top band, so every Manta position (hover center, recovery height, sweep line, fountain floor marks) must read `ROOM()` rather than assume y0–176.
- The arena floor stays **dry** (no water zone). Its hover, sweep and fountain lanes were designed for air jump heights; flooding it would let Buster jump shots and the sweep dodge behave differently. The flooded look comes from the back wall (a drained cistern with a high waterline stain and grates).
- Recheck its numbers against the decided Body armor (halved damage) and the Arms breaker shot (4 to bosses, unchanged).
- The current `manta` entry in `src/boss-registry.ts` is a generic registry boss; the attack table above still needs implementing.

## Art and audio notes

- A new `water` theme (none exists yet): teal concrete and worn sandstone masonry, glass-and-steel sluice housings, rusted urchin grates, warm service lamps, pipe silhouettes. Outdoor backdrop: arcaded aqueduct arches on the far layer, a reservoir and hills on the mid layer, a pale sky. Interior back walls: tiled cistern walls with a waterline stain. Follow the [art direction](../../../architecture/art-direction.md) and the stage-art skill.
- Water: a translucent teal overlay with a bright animated surface line, rising bubbles, splash particles on entry and exit, and darker depth tint. It must never hide a grate.
- Mechanics art: geyser bubbling tell and white spout; culvert current streaks; channel current film over the bed; sluice gate heads with chains and a dripping floor shadow; rafts as plank floats with a lantern; the jet as a falling stream, its frozen column as cracked blue ice with a flash before melting.
- Clues: rungs and amber lamps (both shafts), the culvert-mouth bubbles, the lamp on Gate 5's housing.
- Audio: splash in and out, geyser hiss (warning) and roar (active, the existing `steam` cue reused), a gate chain rattle and slam, a raft creak, the jet freeze and melt, the existing ride and crumble cues where reused. The `water` song is specified in the [shared music specification](../gameplay/interface-and-presentation.md#music-and-sound-specification) but not yet in `src/audio.ts`.

## Engine work required

None of this exists yet; the layout depends on it.

1. **Physics zone** (`kind: 'physics'`, skin `water`): Giga's gravity scale 0.6, max fall 2.5 and horizontal scale 0.75 while her center is inside a rect; validation, a `WORLD_GIMMICK_KINDS` entry, the splash effect and water rendering. Not applied to enemies, items or shots.
2. **Skins:** force `geyser` and `current`, crusher `sluice`, platform `raft` for the `water` theme in `WORLD_SKINS` and `src/world-art.ts`; channel-current conveyor art.
3. **Jet material** (`kind: 'jet'`): Cryo freeze into temporary solid ice (240 ticks, flash for the last 60), no freeze while overlapping Giga, reset on retry and load, nonsolid claim rule like the coil.
4. **`water` theme** in `THEMES` (terrain, spikes, sky, far/mid layers), enemy sprite variants, `paintAqueductBackWall()`, and `aqueductHiddenCells` in the loader's hidden-cell switch.
5. **Registry:** `UPGRADE_DATA` coordinates for `heart-water` (142/5) and `tank-health-2` (34/20) with their clue rects, `heart-water` added to the ungated list, the placement registry table in the [campaign plan](../README.md) updated.
6. **Tidal Manta** attack implementation reading `ROOM()`, and the `water` song.
7. **Stage check** (`tools/check-water.cjs`, proposed): structure, water physics contracts, geyser and gate timing, plus the route, secret, recovery and negative checks listed above, with positioned fixtures for the sump girder, the Gate 5 ride and the jet climb.

The existing force-zone, crusher, conveyor, shuttle-platform, cracked-block and spike behavior is used unchanged.

## Implementation notes and deviations

Built from the rectangle, marker, record and secret tables above (the grid was compared cell by cell against the authored map). Engine items 1-7 are done; the `water` song already existed in `src/music.ts`. Verified by `tools/check-water.cjs` (structure, water physics through real input, geyser/gate/raft timing, Manta unit contracts and fights, the whole route with and without actual enemies through the Manta, Tidal Burst, save, reload and selection, every secret in and out, negative skip checks, every checkpoint retry) plus the new water groups in `tools/check-world.cjs`. The first art was a functional placeholder pass; the 2026-10-08 art pass replaced the theme, interiors, water and every skin, and the Manta poses and portrait were reworked separately.

Deviations and decisions (all smallest-possible; the page's values were otherwise kept):

- **Supply at col 204 moved to col 205** (row 10): the page puts it inside checkpoint 3's three clear columns (202-204), which `check-stages.cjs` forbids.
- **Enemy count.** The marker table has four Walkers, two Hoppers, three Drones and two Turrets (eleven); the text's "three Walkers" miscounts. The table was built.
- **Sluice rider nudge.** A rider standing at the very edge of a head overlapped the slot wall as the head rose and was snapped onto the wall tiles. `Player.update` now slides a rider of a crusher head toward the head's centre until her box is clear (`nudgeRiderFromWalls`).
- **Heart tunnel fake wall.** The fake wall that conceals actors in the painted tunnel leaves the capsule cell (134,4) uncovered, so the clue capsule shows as specified while the Heart and Giga inside the tunnel stay hidden.
- **Culvert hold window** measured with real input: a held jump of 5 to 18 ticks (from x 4340-4350) clears both urchin pairs, 1-3 ticks land on the floor urchins and 19 or more reach the ceiling urchins (the page's simulation said 2-16 and 17+).
- **Geyser lift speed.** With the jump button released the updraft nets 1.65 px/tick (the jump-release cut applies, as in the Foundry), so a rider peaks near feet y150 over a floor at y176; holding jump rises faster.
- **Valve house.** Its 48 px wall spans Channel C, so the 48 px jump onto the roof (3.5 px margin) is on the main route, not only a reward; the real-input route makes it with a plain held jump.
- **Tidal Manta details the encounter page leaves open:** the second blade volley (below 14 HP, tick 20) captures a fresh aim after its pulse; between attacks the body drifts (1.2 px/tick) to the far side of the arena from Giga; a weakness hit also removes any live fountain jets; the lane marks are clamped 6 px inside the arena walls.
- **Rafts** draw no stop marks (the page's `raft` stop marks); the art pass gave rafts, the jet, its pipe and every other skin their final look.
