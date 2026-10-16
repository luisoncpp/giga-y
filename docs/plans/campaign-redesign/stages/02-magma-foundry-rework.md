# Magma Foundry replacement: production line and maintenance loops

> Superseded: this layout (Cryo/Gravity-gated branches) was replaced by [the implemented vertical slice](02-magma-foundry-vertical.md), which uses no weapon-keyed doors. Kept for history; its coordinates no longer match the map.

Status: implemented vertical-slice prototype; whole-stage actual-input completion and positioned branch/recovery checks pass. Browser replays also provide visual review; user assessment of challenge, discovery and enjoyment remains open. This replaces the terrain, encounters, secrets and world metadata in [the original Foundry plan](02-magma-foundry.md). Retain its implemented Cinder Mantis, reward, music and shared systems. See [design correction](../DESIGN-REWORK.md). No new engine mechanic, dependency, script or save format is required.

## Player experience and route graph

Giga climbs the loading line and rehearses carrier boarding over a dry recovery floor, then learns that a belt changes the time available to cross a warning, and shoots a reachable Buster valve. The line rises into a piston station before the horizontal lava carrier test and a quiet descent/supply screen. After the first checkpoint, Giga climbs a long overhead cooling line. A break in its deck exposes a frost-marked maintenance passage below: follow the pipe, rather than a staircase leading to a visible prize. The main route climbs onto a raised furnace bridge while the optional coolant loop crosses two timed stations, descends into a dry Heart sump and emerges ahead. After the second checkpoint, a magnetic access shelf branches into a two-screen gantry: ride a vertical service lift, transfer sideways, cross a piston aperture, collect Arms, and drop to an exit farther forward. The finale combines short climbs, belts and timed crossings before a quiet boss approach.

```text
yard -> dry carrier rehearsal -> belt/valve -> piston terrace -> lava carrier -> dry release -> CP96
 -> raised belt -> climb -> overhead cooling line -----------------> descending line -> CP208
                         \ drop141..142 -> Cryo148 -> coolant156 -> Heart168 (dry sump)
                            -> coolant174 -> Cryo184 -> exit188 -----/
CP208 -> upper climb -> lower production passage ---------------------> final line -> supplies -> Mantis
                     \ shelf224 -> Gravity228 -> lift235 -> gantry237
                        -> piston242 -> Arms245 -> drop248 -> Gravity249 -> rejoin250
```

The secret exits are also deliberate reverse entrances **with the same required weapon**. Each is separately locked; neither is an unguarded drop reachable from the main route. Reverse exploration is supported, not a collision loophole. No permanent item or special weapon is needed on the main line. Ground dash and wall kicks are useful optional approaches; ordinary run/full or released jumps suffice for baseline clear.

## Exact twenty-screen manifest

Use existing `authoredScreen(terrain, markers)`: initially rows11..13 are `#`, other rows `.`. Apply the listed rectangles **in order**, then markers. Coordinates below are LOCAL tile cells; screen n starts at global `16*(n-1)`. `=` is solid, never one-way. Empty lists mean no additions. Do not fill undersides of single-layer shelves. No permanent/control/platform marker is needed: those are metadata. Supply keys retain their current meanings. Screen20 is exactly the existing `BOSS_ROOM`; its explicit equivalent is listed for collision review.

| Screen | Terrain rectangles `[x,y,w,h,char]` | Markers `[x,y,key]` | Required spatial action |
| --- | --- | --- | --- |
| 1 | `[[8,9,4,5,"#"],[12,9,4,1,"="]]` | `[[2,10,"@"],[13,8,"w"]]` | Start floor11; climb32px onto dry shelf. Its open underside at12..15 is recovery space, not mandatory. |
| 2 | `[[0,9,4,5,"#"],[10,9,6,5,"#"]]` | `[[14,8,"e"]]` | Rehearse boarding the64px-travel carrier over a dry floor11 recovery road. A missed ride can be recovered by a32px jump onto the far pad. |
| 3 | `[]` | `[]` | Belt/steam lesson with dry waiting pads and accessible Buster control. |
| 4 | `[[2,9,4,5,"#"],[6,7,6,7,"#"],[12,9,4,5,"#"]]` | `[[3,8,"p"]]` | Climb through row9 to row7, wait before piston, descend to row9. No enemy in the timing station. |
| 5 | `[[0,11,16,3,"."],[0,9,4,5,"#"],[12,9,4,5,"#"],[4,12,8,2,"~"]]` | `[]` | Carrier connects equal row9 pads across128px lava span. |
| 6 | `[[0,9,5,5,"#"],[10,11,3,1,"."]]` | `[[14,10,"e"]]` | Row9 arrival continues five tiles; descend through an enemy/machinery-free release, jump48px shallow trench. Trench has dry row12 recovery. |
| 7 | `[[6,9,4,5,"#"],[10,9,6,1,"="]]` | `[[0,10,"C"],[3,10,"E"],[13,8,"w"]]` | Safe checkpoint0..4; then32px rise into next act. |
| 8 | `[[0,9,12,5,"#"]]` | `[[14,10,"p"]]` | Long raised belt with steam crossing and four dry tiles before it; descend11 at12. |
| 9 | `[[0,9,4,5,"#"],[4,7,7,7,"#"],[11,9,2,5,"#"],[15,7,1,1,"="]]` | `[[6,6,"t"]]` | Rise9->7 at132; solid upper terrace continues through138, then descend32px onto open-top row9 step139..140. Gap141..142 drops to dry floor11. Without Cryo, jump left onto139..140, then left onto138's row7 terrace; no overhead recovery shelf remains. |
| 10 | `[[0,7,16,1,"="],[8,5,4,2,"#"],[12,5,4,1,"="]]` | `[[14,4,"w"]]` | Main line jumps the32px gap onto row7 at143, then climbs32px onto a raised furnace bridge at152. The lower corridor remains sealed by Cryo148. |
| 11 | `[[0,7,16,1,"="],[0,5,4,1,"="],[5,11,6,1,"."]]` | `[[13,6,"h"]]` | Upper bridge ends163, descending onto the row7 main deck. Lower route drops into floor12 sump165..170 for Heart168, then jumps out of its16px lip. |
| 12 | `[[0,7,12,1,"="]]` | `[[14,10,"P"]]` | Upper route ends187 and drops to188..191 floor11. Cryo exit184 opens lower corridor185..187 into the same dry exit188. |
| 13 | `[[4,9,4,5,"#"],[8,7,4,7,"#"],[12,9,4,5,"#"]]` | `[[6,8,"w"]]` | Second rise11->9->7, short timed upper belt; descend9 before checkpoint. |
| 14 | `[[6,9,4,5,"#"],[10,7,4,7,"#"]]` | `[[0,10,"C"],[3,10,"e"],[11,6,"w"]]` | CP208 has0..4 dry safe floor11; climb9->7 then drop11 at222..223. Optional shelf224 is48px above lower floor. |
| 15 | `[[0,8,16,1,"="],[0,4,4,1,"#"],[4,0,12,1,"#"],[4,1,1,4,"#"],[5,5,5,1,"#"],[13,4,3,1,"="]]` | `[]` | Main floor11 passes below shelf with32px headroom. Optional shelf224..227 reaches gate228 rows5..7. Lower gantry floor8 leads to lift235; ceiling229..233 row5 directs boarding from234, rather than jumping blindly upward. Upper shelf237 continues into screen16. |
| 16 | `[[0,8,10,1,"="],[0,0,10,1,"#"],[0,4,2,1,"="],[3,4,5,1,"="],[9,1,1,4,"#"],[12,9,4,5,"#"]]` | `[[14,8,"t"]]` | Upper shelves240..241 and243..247 have one-tile piston aperture242. Drop248 into floor8; exit gate249 rows5..7. Main lower passage stays floor11 to251, then rises9 at252. |
| 17 | `[[0,9,4,5,"#"],[4,7,4,7,"#"],[12,9,4,5,"#"]]` | `[[5,6,"h"],[10,10,"e"]]` | Rise9->7, drop into dry floor11 valley264..267, then rise9. Steam occupies valley's far two cells, with two-cell wait plus previous terrace available. |
| 18 | `[[0,9,4,5,"#"],[4,9,3,1,"="]]` | `[[10,10,"r"]]` | Row9 refuge precedes Roller; descent supplies open jumping space. Belt ends before steam crossing, so player can stop safely. |
| 19 | `[[4,9,4,5,"#"]]` | `[[9,10,"E"],[12,10,"P"]]` | Quiet final climb/drop; dry supplies and final six floor11 tiles to door. |
| 20 | `[[0,0,16,2,"#"],[0,2,1,6,"#"],[15,2,1,9,"#"],[0,8,1,3,"D"]]` | `[[11,10,"B"]]` | Exact shared arena. Retain `BOSS_ROOM` in implementation. |

Main support at seams: 1/2 row9; 2/3 row11; 3/4 row11; 4/5 row9; 5/6 row9; 6/7 row11; 7/8 row9; 8/9 row11->9 (32px rise); 9/10 row9->7 across32px opening with dry floor11 beneath; 10/11 and11/12 row7; 12/13 row11; 13/14 row9->11; 14/15 row11; 15/16 row11 below continuous shelf8; 16/17 row9; 17/18 row9; 18/19 row11; 19/20 row11. At8/9, jump from global126..127 before the solid rise128, rather than trying to walk through the wall. At9/10, approach the right edge of step139..140, then hold right+jump until landing143; the open-top step also supplies the no-Cryo escape from the discovery floor. All rises are32px except optional shelf224's48px. Only screen5 removes full baseline support; screens6 and11 remove only row11 for dry recovery trenches. The lower coolant loop has48px clearance between deck underside128 and floor176. Gantry main underpass has32px clearance between shelf underside144 and floor176. No required jump occurs inside that underpass.

## Exact replacement metadata

Replace the fire stage's old arrays wholesale. Gate/control rectangles are GLOBAL **tiles**; gimmick rectangles and platform anchors are GLOBAL **pixels**. Non-platform `delay` postpones the first complete cycle after the shared60-tick grace; it does not jump into an active phase or wait for an independent trigger. Use exactly these records; omit unspecified properties.

```js
gates: [
  { id: 'heart-fire-gate', weapon: 2, rect: [148,8,1,3], style: 'frozen-valve' },
  { id: 'foundry-coolant-exit', weapon: 2, rect: [184,8,1,3], style: 'frozen-valve' },
  { id: 'armor-arms-gate', weapon: 8, rect: [228,5,1,3], style: 'magnet' },
  { id: 'foundry-gantry-exit', weapon: 8, rect: [249,5,1,3], style: 'magnet' },
],
controls: [
  { id: 'foundry-buster-valve', weapon: 0, rect: [38,9,1,2], controls: 'foundry-steam-lesson' },
  { id: 'foundry-gantry-valve', weapon: 0, rect: [239,2,1,2], controls: 'foundry-gantry-piston' },
],
permanents: [
  { id: 'heart-fire', kind: 'heart', col: 168, floorRow: 12, gateId: 'heart-fire-gate', clueRect: [148,8,1,3] },
  { id: 'armor-arms', kind: 'arms', col: 245, floorRow: 4, gateId: 'armor-arms-gate', clueRect: [228,5,1,3] },
],
gimmicks: [
  { id: 'foundry-yard-carrier', kind: 'platform', centerX0: 344, topY0: 144, centerX1: 408, topY1: 144, width: 32, height: 8, delay: 0 },
  { id: 'foundry-belt-lesson', kind: 'conveyor', rect: [576,176,128,16], direction: 1, delay: 0 },
  { id: 'foundry-steam-lesson', kind: 'steam', rect: [640,128,32,48], delay: 0 },
  { id: 'foundry-piston-terrace', kind: 'piston', rect: [928,64,32,48], delay: 90 },
  { id: 'foundry-carrier-1', kind: 'platform', centerX0: 1112, topY0: 144, centerX1: 1240, topY1: 144, width: 32, height: 8, delay: 0 },
  { id: 'foundry-belt-raised', kind: 'conveyor', rect: [1840,144,96,16], direction: -1, delay: 0 },
  { id: 'foundry-steam-raised', kind: 'steam', rect: [1888,96,32,48], delay: 90 },
  { id: 'foundry-coolant-belt-west', kind: 'conveyor', rect: [2400,176,80,16], direction: -1, delay: 0 },
  { id: 'foundry-coolant-west', kind: 'steam', rect: [2496,128,32,48], delay: 0 },
  { id: 'foundry-coolant-east', kind: 'steam', rect: [2784,128,32,48], delay: 90 },
  { id: 'foundry-coolant-belt-east', kind: 'conveyor', rect: [2816,176,96,16], direction: 1, delay: 0 },
  { id: 'foundry-belt-upper', kind: 'conveyor', rect: [3200,112,64,16], direction: -1, delay: 0 },
  { id: 'foundry-piston-upper', kind: 'piston', rect: [3232,64,16,48], delay: 45 },
  { id: 'foundry-belt-underpass', kind: 'conveyor', rect: [3600,176,112,16], direction: -1, delay: 0 },
  { id: 'foundry-gantry-lift', kind: 'platform', centerX0: 3768, topY0: 128, centerX1: 3768, topY1: 64, width: 32, height: 8, delay: 0 },
  { id: 'foundry-gantry-piston', kind: 'piston', rect: [3872,32,16,32], delay: 90 },
  { id: 'foundry-steam-valley', kind: 'steam', rect: [4256,128,32,48], delay: 0 },
  { id: 'foundry-belt-final', kind: 'conveyor', rect: [4464,176,64,16], direction: 1, delay: 0 },
  { id: 'foundry-steam-final', kind: 'steam', rect: [4544,128,32,48], delay: 90 },
],
```

The carrier center1112 is global69.5 and its32px body initially spans1096..1128. Launch pad64..67 ends1088, leaving8px between pad edge and platform edge. A small held jump boards it. At arrival its body spans1224..1256; dry arrival begins1216, so overlap32px supports dismount. It moves over the lava span1088..1216 and stays within128px travel. Do not substitute legacy marker offsets. Lift235.5 spans3752..3784, entirely inside shaft234..236, and moves64px vertically. It starts level with lower floor8; jump onto it in dwell0, then walk/jump right into shelf237 at dwell1. Shelf begins3792, an8px transfer gap; upper landing is64px high, with22px available rise above Giga under roof0. Ordinary held/released jump with movement bridges it; wall-kick transfers are an intended alternate once inside.

Existing machine phases apply unchanged:60-tick grace plus delay; steam/piston45 warning,45 active,90 rest; platform45 dwell0,75 outbound,45 dwell1,75 return. Hazard boxes damage, never form a physical crusher. Conveyors act only at their specified support plane. Buster valves disable their linked machine permanently for the loaded map, remain nonsolid, and do not consume the pellet. Lesson solution: stop before x640 on floor11, shoot control38, cross the disabled steam with the belt. Alternately observe and cross rest. Terrace solution: wait on54..57 row7, cross58..59 during rest. Raised steam: wait on112..117 or121..123; ordinary run against belt crosses32px in32 ticks, within90-tick rest. Upper piston202 crosses16px in16 ticks against belt; start from200..201 during rest. Underpass belt reduces run to1px/tick without a lethal end; waiting and reversal remain safe. Finale: fight Roller from refuge276..278, land on stable floor, then cross steam284..285 during rest; last belt ends283, leaving a neutral approach tile before steam.

Update `UPGRADE_DATA` in `js/inventory.js`: Heart col168/floorRow12/clueRect `[148,8,1,3]`; Arms col245/floorRow4/clueRect `[228,5,1,3]`. Stable IDs/kinds/stage and canonical primary gate IDs remain. Update coordinate-aware Foundry fixtures and old vault/bypass assertions; preserve inventory/save/weapon checks that exercise shared behavior. No fresh-entry ownership auto-opens gates in current world code: keep existing behavior, whereby collected actors are suppressed while access gates reset on a fresh map. Do not add an ownership shortcut or alter that reset contract for this design.

## Secrets: discovery, action and recovery

**Heart: coolant maintenance loop.** Put a small frost pipe/elbow clue at global140,row8, pointing down into the two-cell break141..142; draw a repeated frost pipe along the lower deck underside148..184 (visual only). The player sees an alternate route below the production line, but cannot see the Heart from the entrance. Drop to dry floor11 and turn right beneath screen10. Gate148's48px opening is sealed by roof7 and floor11. Use Cryo orbit/launch, continue through the80px opposing belt150..154, stop on155 before the32px steam156..157, cross its rest, and reach the wide dry central bay158..173. Heart168 is on floor12 in a dry sump165..170 within that bay; jump out of either16px lip to continue. Continue past steam174..175, use the forward belt176..181, open exit184 with Cryo, and walk out188. Both stations have90-tick rest and grounded dry waits; only the16px sump exit requires a short jump beneath the deck. A mistimed attempt costs ordinary hazard damage and returns to the local pad without lava or a pit. The two opposing phases make a continuous blind rush poor; the central bay is a deliberate regrouping space.

Reverse entry from188 requires Cryo exit184, traverses the east belt against its direction and crosses steam174..175 before reaching Heart. Forward return then crosses the west station and gate148. This is an intended alternate exploration path with the same access requirement and a mechanical station on each side of the prize. No side entrance exists: roof7 is continuous148..184; floor11 is solid outside the dry sump165..170; floor12 supports the sump; gates fill rows8..10 entirely. Base jump, dash/wall kick and right-side drop cannot cross closed gates or roof. A player who drops141..142 without Cryo returns left by ordinary jumps: floor11 -> open-top row9 step139..140 -> row7 terrace132..138, then retries the main crossing from step140. The earlier floating deck136..140 trapped this player beneath its underside; replace it with the exact solid terrace and lower step above, without adding a ceiling over139..140. Recovery does not pass the Cryo gate or acquire Heart.

**Arms: service gantry circuit.** Put a magnetic arrow/coil clue at223,row8 pointing up to224..227's48px shelf; a second direction mark on228's gate points right/up toward the service shaft. Jump onto the shelf, open Gravity gate228, and walk into lower floor8. Ceiling229..233 row5 means the safe boarding pad is234, adjacent to the visibly moving lift235. Wait through its return; board at128, ride to64, transfer8px right onto shelf237..241. Shoot Buster control239 to stop piston242, or time its rest. Cross the one-cell aperture242 with a short released jump to243..247, collect Arms245, walk/drop into shaft248, and open Gravity exit249 from floor8. Walk off shelf250 to main floor11, before the mandatory terrace252. The upper prize is discovered after height transfer, not visible inside a small front-gated box. Failure in either upper transfer drops onto dry floor8 inside the route; walk back to234 and use the lift again. There is no lava here, no moving crushing collision and no leap above the screen boundary.

Reverse entry from250 requires Gravity249. A player who wall-kicks inside the right drop shaft248 can reach shelf247 and collect Arms; this is an intended skilled alternate, because ordinary wall movement is part of the base kit. It still requires Gravity and a64px multi-jump climb inside the gated service route. From left, wall-kicks inside the lift shaft may replace the lift ride; preserve this player expression rather than inventing anti-wall materials. Outer access remains sealed: wall228 rows0..4, gate228 rows5..7, floor228..249 row8, roof228..249 row0, wall249 rows1..4 and gate249 rows5..7. Giga cannot enter from the main underpass, roof or right drop while gates are closed. Headroom on upper floor4 is48px; short jumps avoid unnecessary ceiling contact. No enemy marker erases any enclosure tile.

## Compact acceptance paths

Implementation must first validate collision using actual input; metadata boot and coordinate assertions alone are insufficient. Adjust harness input timings to this blueprint, not geometry to the old script. If a collision/transfer fails, report the precise conflict for design correction before improvising layout.

1. **Base route, actual enemies:** start2,row10 with28HP/Buster and no upgrades. Hold jump through32px climbs; use released jumps where desired. Shoot the lesson valve, wait/cross piston58, board/ride/dismount the lava carrier after the dry rehearsal, jump the shallow trench, activate96, cross raised belt/steam, jump upper gap141..142 without entering the secret, traverse overhead enemies, drop188, activate208, walk beneath both closed gantry gates, finish valley/roller/steam, enter304 and defeat existing Mantis through Blaze reward. Also run with all optional controls ignored by timing rest, proving the main route does not require prior unlocks.
2. **Heart circuit:** with Cryo, enter via141..142; open148 using orbit and separately launched orb; cross west belt/steam, collect168 once, cross east station, open184 and rejoin188. Repeat reverse. Fail a station deliberately and prove grounded recovery. Try roof/underside/both gates with base and dash-wall movement while closed; acquisition must remain impossible. Confirm neither gate disables the timing stations.
3. **Arms circuit:** with Gravity, jump shelf224, open228 by orb and separately field, wait/board actual vertical platform at128, ride/transfer at64, disable242 via Buster control239, short-jump aperture, collect245 once, drop248, open249, return250. Separately time242 without disabling; miss a transfer and retry from floor8. Reverse entry + wall-kick climb is accepted; closed outer wall/roof/underpass acquisition is not.
4. **Recovery/state:** death at each checkpoint must place Giga on safe floor11 with no immediate enemy contact; grace starts when control resumes. Retry retains opened gates/disabled controls and acquired pickups, while platform phase resets through existing grace. Pause and camera return preserve clock phase. Fresh stage entry resets gates/machinery, suppresses owned permanent actors, preserves Heart/Arms effects and normal ammo/save rules. Test the two exit gates as well as canonical primary gates. Supply exhaustion remains unchanged.
5. **Visual review:** inspect each change of height at256x224, both optional branches and all warnings. The camera shows the next landing and safe wait before commitment. No decorative pipe replaces collision or exposes an upgrade through solid support. Review actual challenge and exploration separately from completion; do not accept the stage solely because a scripted run clears it.

## Skill-driven review and current verification

Applied the engine-neutral [level-design skill](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/tree/main/skills/disciplines/level-design), including its pacing/flow reference, to the existing replacement. Measurements using the real baseline player give51.5px maximum full-jump height and61.5px same-height range across41 ticks. Required rises are32px; the48px entry is reserved for optional Arms access. The shortened discovery gap leaves more margin for a rising jump than the earlier three-tile gap.

The low gantry roof truncates airtime, so a flat-ground distance calculation was insufficient: the original24px transfer landed back on the live lift. Extending shelf237 creates an8px transfer, now exercised with the real moving platform. The dry carrier rehearsal, furnace crossing, release/checkpoint, raised bridge/discovery choice, second checkpoint, optional service circuit and final supply room establish deliberate peaks and rests.

`node tools/check-foundry.cjs` proves a damage-free ordinary-enemy-isolated whole route and a seeded2026 actual-enemy baseline Buster route (22HP at the door) through Mantis, saved Blaze reward and selection. The combat run leaves the lesson valve untouched. Positioned fixtures exercise both Heart directions, live lift/gantry with timed and disabled piston, reverse Arms wall kicks, missed-transfer recovery, no-weapon discovery-drop recovery, closed-route bypass attempts, both checkpoint retries, acquisition/save/reload and GameOver/Continue. No HP, movement or machinery override is used after each declared starting fixture. These checks establish behavior; enjoyment remains a user playtest judgment.

[The playable preview](../../../../tools/foundry-playtest.html) offers fresh baseline/Cryo+Gravity starts and recorded main/Heart/Arms traces. Main replay uses actual enemies; branch replays disclose their positioned starts and enemy isolation. Regenerate traces with `node tools/foundry-route.cjs --record --ignore-valve`. Browser drawing can consume randomness differently from the semantic harness, so compare progression and outcome rather than requiring identical HP.
