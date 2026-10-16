# Zenith Citadel

> **Rework note (2026-10-05):** Fortress stages may reuse earlier materials as optional shortcuts only; no weapon gates. Weapon-coded doors are being removed; follow the [obstacles and upgrades rework](../gameplay/obstacles-and-upgrades-rework.md). Gate tables, sealed-chamber rules and gate acceptance checks below are superseded.
>
> **Hazards (2026-10-05):** signature hazard is short combined sequences of earlier hazards; see the [hazards rework](../gameplay/hazards-rework.md). Piston/steam/thorn/fan timings below are superseded.

Status: implementation-ready redesign proposal, not an assertion about current maps or attack timing.

## Identity, final challenge and references

Stage ID `final`, boss key `zenith`, theme `fortress`, music `final`. This is campaign stage 12, unlocked by Core Works and automatically introduced after its clear. It contains **zero permanent secrets**, no robot-master rematches and no weapon reward. Completion preserves the existing ending identity.

Expect approximately 36 maximum HP, Body armor or one partly filled health tank, and several earned special weapons. Upgrades increase error tolerance without gating the final route. All required terrain remains solvable with base ground dash, jump and wall movement, and both boss phases accept Buster damage. The campaign's collectible benefits matter through endurance rather than locks or compulsory Air Dash jumps.

Use [world mechanics](../gameplay/world-mechanics.md), [weapons/weaknesses](../gameplay/weapons-and-weaknesses.md), [upgrades/tanks](../gameplay/player-upgrades-and-tanks.md), [campaign/save flow](../gameplay/campaign-and-saving.md), [interface/presentation](../gameplay/interface-and-presentation.md), and [implementation/validation](../gameplay/implementation-and-validation.md). Campaign-wide choices belong to the [plan index](../README.md).

## Geometry and recovery

Build 384 columns, 14 rows and 24 individual screens. Screens 1–23 contain traversal; screen 24 is the shared arena. Local column 0–15 becomes `16*(screen-1)+column`. Normal floor top is row 11/y176 with solid rows underneath. All joins remain at row 11. Raised row-9 shelves are two tiles above normal floor and descend before boundaries. Gaps are no more than three tiles for ordinary jumps or six for dash jumps; required takeoff and landing footprints each have three clear tiles.

Spawn Giga at global 2. Checkpoints at 80, 176 and 272 have three protected floor tiles and no mechanism under the arrival position. Place large health at 86/182/278, and recovery health/ammo at 356/358. The shutter is global 368 and standard boss marker 379. Preserve the common interior bounds, ceiling y32 and floor y176. World gimmicks stop before the recovery corridor and none operate in the arena.

## Twenty-four-screen manifest

| Screen | Required route and encounters |
| ---: | --- |
| 1 | Start local 2, continuous floor, walker 12; establish command-room circuitry. |
| 2 | Row-9 cover shelf 5–9; protected descent 10–12; turret 14; no extra ground block. |
| 3 | Rollers 5 and 13 on continuous floor; no environmental mechanic. |
| 4 | Three-tile gap 6–8; takeoff 3–5, landing 9–11; drone 14/y80 beyond the landing. |
| 5 | Rightward fan F1 across 3–10; row-9 cover shelf 8–10; clear descent 11–13; turret 14. |
| 6 | Checkpoint local 0, health 6; quiet relay room with no mechanism before local 10. |
| 7 | Six-tile gap 4–9, horizontal platform H1; rightward fan F2 across 2–9; clear landing 10–12. |
| 8 | Leftward fan F3 across 2–7 on solid floor; row-9 shelf 9–12, descent 13–15; no enemy. |
| 9 | Vertical platform V1 reaches row-9 gallery 6–10; lower floor remains continuous; drone 14/y64. |
| 10 | Piston P1 at 7, observation floor 3–6, hopper 14; no pit. |
| 11 | Normal-floor gap 6–8, clear landing 9–11; ice 12–15; no enemy on the ice approach. |
| 12 | Normal-floor checkpoint local 0, health 6; ice only 11–15; no enemy. |
| 13 | Ice 2–8, ordinary braking floor 9–15, roller 14. Do not place a pit beyond the ice. |
| 14 | Conveyor Q1 at 3–7; stable floor 8–11; steam S1 at 12–13; no overlapping conveyor/vent. |
| 15 | Row-9 cover shelf 5–9; protected descent 10–12; turret 14 with no additional ground block. |
| 16 | Steam S2 at 5–6 and thorn T1 at 11–12; stable waiting space 7–10; matching startup offset 0. |
| 17 | Continuous safe-bottom wall-jump recess; optional row-9 exit shelf 7–10; walker 14 beyond clear descent 11–13. |
| 18 | Checkpoint local 0, health 6; protected service gallery on normal floor. |
| 19 | Piston P2 at 5; observe from 1–4; stable takeoff 7–9; gap 10–12, landing 13–15. |
| 20 | Six-tile gap 4–9, horizontal platform H2; landing 10–12; no fan or firing enemy. |
| 21 | Rightward conveyor Q2 at 2–6, stable floor 7–10; steam S3 at 11–12; no enemy. |
| 22 | Continuous floor; turret 3, row-9 cover shelf 5–7, clear descent 8–10, roller 13; no world hazard. Final combat blockade. |
| 23 | Recovery health local 4/global 356 and ammo local 6/global 358; final 7–15 empty and free of machinery. |
| 24 | Shared arena, shutter 368, marker 379; Overlord Zenith only, no rematches or world hazards. |

All required paths count toward stage length; optional wall-jump recesses do not substitute for traversable horizontal content. Decorative static spikes may appear only in clearly unreachable machine bases. Timed thorns are conventional damage obstacles, never disguised instant-death spike tiles.

## Reused mechanics and clock ownership

Fans occupy y32..176: F1 rectangle `(48,32,128,144)`, F2 `(32,32,128,144)`, F3 `(32,32,96,144)`. Their 150-tick cycle is 30 off, 30 warning, 90 active; force is +0.6/+0.6/-0.6 px/tick through horizontal collision. Conveyors Q1/Q2 add +0.5 grounded displacement through collision on non-ice floor.

P1/P2 occupy their one-column zone from y96 to 176; contact damage 3, no hard blocking or crushing. Steam zones S1 at x192 and S2 at x80 are 32×64 with top y112; S3 starts x176. Piston and steam cycles are 180 ticks: 45 warning, 45 active, 90 rest/off. T1 starts x176, is 32×32 at y144..176, and uses 225 ticks: 45 warning, 60 active, 120 off; damage 3, no blocking. Screen 16's clocks begin together after safe grace and their full warnings; their different periods intentionally drift, and its middle floor remains safe through every combination.

H1/H2 start left/top `(48,168)` and move 96 px right; V1 starts `(80,168)` and moves 64 px upward. Shared descriptors use `centerX=leftX+16` and `topY=top`, with linear travel interpolation. Platforms are 32×8 with anchored 240-tick motion, partitioned 45 wait/75 travel/45 wait/75 return. They begin at their first anchor, not a global sine phase. Excursions respect maxima of 128 horizontal and 96 vertical pixels.

All offsets are zero here. Load/ordinary retry provide 60 traversal ticks of safe grace; records stay inactive until `60+delay`, with `delay=0`. Local age is `max(0,playAge-60-delay)`, then cycles begin at phase zero: fans have 30 off ticks, piston/steam/thorn begin full harmless warnings, and platforms begin 45-tick waits at the first anchor. Advance clocks only during traversal `play` with a living player; freeze them during pause, config, ready, doors, boss intro/fight, victory and death recovery. Ordinary retry preserves collected-item flags and persistently disabled gates/valves; game-over reentry reloads the full map and pickups. No mechanism resumes in an active phase on checkpoint arrival.

## Zenith lifecycle and damage

Retain `zenith`, the 20×42 body, existing procedural identity, grounded phase one, transformation, floating phase two, two full 28-HP bars, and normal final defeat. Body contact remains 4, ordinary shots 3 and the horizontal laser 5. Special hits deal 2 with no elemental weakness; Buster deals 1/2/3 or Arms maximum 4. There is no additional low-HP speed or damage branch.

Every attack uses a local clock beginning at zero; warnings are harmless overlays. Use a shuffled bag per phase with no immediate repeats. Attacks own their projectiles: no new attack starts while previous projectiles remain dangerous. Where the table specifies a projectile-drain window, Zenith stays in that attack's vulnerable movement/rest state until all owned shots expire, then begins the stated recovery. Drain does not spawn additional attacks. Clear ownership on phase transition, death, retry and exit.

| Phase/attack | Warning, active timing, shots and response | Recovery |
| --- | --- | --- |
| 1 Spread | 24-tick cast tell; five-shot aimed fans at local 24/47, angles `aim+i*0.25`, i=-2..2. Shots 8×8, speed 2.7, damage 3, life 90, solid-colliding ordinary shots. Emission ends at 67; bounded drain through at most 137. | 30 ticks stationary/vulnerable. |
| 1 Dash | 24-tick directional crouch, lock facing; retain 5 px/tick rush, stop at wall or 70 active ticks. No shot. Jump over its body; it does not reverse onto Giga. | 36 ticks stationary/vulnerable. |
| 1 Orbs | At 5 create four 8×8 orbs, radius 24, angular speed 0.1. Launch after orb ages 50/60/70/80; final 12 orbit ticks visibly brighten each. Launch aimed once at speed 3, damage 3, 90-tick launched life, solid collision; no homing afterward. Emission ends at 100; drain through at most 175. | 30 ticks stationary/vulnerable. |
| 1 Warp | Outline destination for 24 ticks while intangible; use farther side center with minimum 64 px from Giga's preparation snapshot. Relocate at 24; 18-tick intangible arrival allows departure from outline. Then run the full warned Spread attack. | Spread recovery; no extra unannounced shot. |
| Transform | At phase-one zero HP clear enemy shots, become intangible, retain existing explosions/rise and complete HP refill to 28 before fighting. No damaging transition object. | Existing phase-two float entry. |
| 2 Laser | Retain 40-tick side positioning, then 30-tick full-corridor warning. Announce emitter side and the refuge behind it at tick 0. Target center is `(ROOM.r-24,120)` when firing left or `(ROOM.l+24,120)` when firing right; throughout preparation/activation, body bottom stays at or above y144. At 70 create a projected-orb beam centered y164, height 10, damage 5, life 44, big/piercing, stationary. Leftward beam spans `ROOM.l..bossCenterX-16`; rightward spans `bossCenterX+16..ROOM.r`. The 40-pixel strip behind its emission point stays safe. Warning previews exact beam/refuge geometry; articulated cast artwork connects to the orb. Attack ends at 124. Use the 70 preparation ticks to run/dash beneath Zenith into the refuge. | 70-tick vulnerable float. |
| 2 Rain | First 20 ticks announce a fixed 64-pixel safe floor lane centered in one of three room regions. At multiples of 7 strictly after 20 and before 120, spawn 8×8 balls outside that lane at ceiling, initial vy1.6, gravity0.04, damage3, life140, solid collision. End emission at130, drain until owned balls are gone, at most259. The safe lane never moves. | 70-tick vulnerable float. |
| 2 Spiral | 24-tick glow; paired 6×6 bullets at 24/29/34/39, 60/65/70/75, 96/101/106/111. Existing angle `localTick*0.3` and opposing angle; speed2.1, damage3, life120, solid collision. Twenty quiet ticks separate bursts. Finish emission112; drain through at most231. | 70-tick vulnerable float. |
| 2 Dive | 24-tick aim tell; lock release direction, retain speed4.8; stop on floor contact or after32 active ticks. No homing or extra shot; return upward within room bounds. | 70-tick vulnerable float. |

Rain positions must keep each full eight-pixel ball outside the safe lane, not merely its center: reject ball-center x values in the inclusive interval `[laneStart-4,laneEnd+4]`. Choose the closest lane to Giga at preparation start from centers `roomLeft+37`, `roomLeft+112`, and `roomLeft+187`; each is 64 pixels wide. This gives reachable shelter during the 20-tick warning, including from room edges. Display the fixed boundaries through emission and owned-projectile drain; recovery starts only after all Rain balls are gone. Float recovery keeps existing bounded motion, with positions reachable by jumping Buster shots; do not add an unreachable permanent hover height. Standard invulnerability and shot deflection remain intact.

The laser's 44 active ticks exceed the baseline jump's useful clearance above the beam. A jump alone is not the full-duration counter. Its baseline response is to reach the announced behind-emitter refuge during the 70-tick preparation; two ground dashes cover the longest crossing, including from the opposite room edge. Keep Zenith's body overhead for that entire traversal and activation so running underneath never requires a contact trade. A jump can briefly cross an already active beam and Boots Air Dash can extend airborne clearance, but neither upgrade nor damage invulnerability is required for the intended refuge response. The target side and safe strip remain fixed from tick 0 through beam expiry.

## Presentation, completion and acceptance

Keep fortress panels, increasingly bright magenta/green command circuitry and non-colliding core silhouettes. Reuse Zenith's idle/cast/dash/float/hurt poses; add destination outlines, directional tells, complete beam previews and rain safe-lane marks. Warning animation and shape must distinguish safe and active areas without color alone. Preserve the feet/center anchors through transformation.

Author the canonical eight-bar, 148-BPM final traversal arrangement under music key `final`, using existing synth voices and the chord progression in [interface and presentation](../gameplay/interface-and-presentation.md). Retain `finalboss`, clear and ending cues. Stage introduction names ZENITH CITADEL/OVERLORD ZENITH; ending remains the existing victory story. Audio changes occur in simulation transitions, not rendering.

Final victory saves the `final` clear and launches the ending. Ordinary death uses checkpoint and preserved collected-item flags; game-over Continue starts the entire stage with two lives, derived full health and unlocked ammo pools28. Tank stores persist and are not refilled by starting a stage. Exit/reentry performs the same fresh map start; unlocked fortress stages remain replayable, including after the ending.

- Validate 384×14 geometry, all screen joins, checkpoint protection, exact pickups, one shutter, boss marker and zero permanent secrets/rematches.
- Traverse with base movement and test independent steam/thorn phases, stable conveyor exits, fan gaps and every safe checkpoint reset.
- Defeat both phases with ordinary Buster; assess intended 36-HP/Body-or-tank difficulty and Arms damage. Test every attack from left, middle and right room positions.
- Verify harmless warnings, fixed rain lane, spiral gaps, bounded projectile drain, no attack overlap, Warp arrival grace, phase-transition cleanup and full phase-two HP refill. For Laser, start Giga at both edges and every intermediate lane, reach the fixed refuge with base ground movement during preparation, then stand safely for all 44 active ticks; check overhead body clearance and confirm jumping alone is not advertised as its full counter.
- Exercise pause, tanks, death during transformation, whole-stage game-over reboot, exit/replay, final save, ending/title Continue and browser console. Inspect warnings at logical resolution and listen to music loops/transitions.

Owning sources are [maps](../../../../js/levels.js), [Zenith/registry](../../../../js/bosses2.js), [boss base](../../../../js/bosses.js), [shots/entities](../../../../js/enemies.js), [campaign phases](../../../../js/game.js) and [audio](../../../../js/audio.js). Retain ordered classic scripts, shared mutable state, horizontal camera, single-door loader and full-level canvas. Inspect load cost for 6144×224 terrain without treating static checks as browser validation.
