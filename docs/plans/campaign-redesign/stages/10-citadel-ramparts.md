# Citadel Ramparts

> **Rework note (2026-10-05):** Fortress tuning mentions Body armor; Body now halves damage and removes knockback from 1-damage hits; retune expected difficulty. Fortress stages may reuse earlier materials as optional shortcuts only. Weapon-coded doors are being removed; follow the [obstacles and upgrades rework](../gameplay/obstacles-and-upgrades-rework.md). Gate tables, sealed-chamber rules and gate acceptance checks below are superseded.
>
> **Hazards (2026-10-05):** signature hazard is a remix of crushers and gusts; see the [hazards rework](../gameplay/hazards-rework.md). Piston/steam/thorn/fan timings below are superseded.

Status: implementation-ready proposal; this document does not describe implemented gameplay.

## Identity, progression and intended difficulty

Stage ID `fortress1`, boss key `warden`, theme `fortress`, music `fortress1`. This is campaign stage 10, unlocked after all eight robot masters are defeated. It grants no weapon and contains **zero permanent secrets**. Its outer defenses test combinations already taught by the master stages; this is not another tutorial or a boss-rematch stage.

Tune encounters for approximately 36 maximum HP, Body armor **or** a partly filled health tank, and several earned special weapons. Base movement and the Buster must still complete the main route and encounter. No collectible, weapon, Air Dash or weapon ammunition is a progression gate. Special weapons reduce attrition; tank ownership is not assumed by scripted interactions.

Use the shared [world mechanics](../gameplay/world-mechanics.md), [weapon rules](../gameplay/weapons-and-weaknesses.md), [upgrades and tanks](../gameplay/player-upgrades-and-tanks.md), [campaign recovery](../gameplay/campaign-and-saving.md), [presentation](../gameplay/interface-and-presentation.md), and [implementation checks](../gameplay/implementation-and-validation.md). The [plan index](../README.md) owns campaign-wide decisions.

## Geometry and local notation

Author exactly 384 columns and 14 rows: 24 screens of 16 columns, with 23 traversal screens and one arena. For screen `s`, local column `c` maps to global tile `16*(s-1)+c`. Unless explicitly changed below, floor top is row 11 (`y=176`), floor fills rows 11–13, and adjacent screens join on that floor. `@` is global column 2/row 10. A row-9 shelf is only two tiles higher and returns to normal floor before the screen boundary.

Ordinary-jump gaps are at most three tiles; dash-jump gaps at most six. Required landings contain three empty tiles, with no enemy body, vent, spike, conveyor edge or cover block inside that footprint. Shelves have at least three walkable top tiles. Grounded enemy coordinates denote tile-center x and feet at their supporting surface; flying enemy coordinates denote their intended center height. Turrets at local 13 stand beyond the protected landing at 10–12.

Checkpoints are global 80, 176 and 272, all at floor height. Their first three tiles are quiet and solid; large health is six tiles beyond each checkpoint: 86, 182 and 278. Large health and ammo before the door are global 356 and 358. The shutter is 368, arena boss marker 379, and arena geometry remains the shared room with ceiling `y=32`, floor `y=176`, and interior x bounds `bossRoomX+16..+240`.

## Screen-by-screen construction

| Screen | Main route, enemies and machinery |
| ---: | --- |
| 1 | Continuous floor; start local 2; walker 12. Introduce exterior silhouettes before combat. |
| 2 | Row-9 shelf 5–9; normal-floor descent at 10; turret 13. Approach and landing 10–12 stay empty. |
| 3 | Gap 5–7; takeoff 2–4 and landing 8–10; walker 13. |
| 4 | Leftward fan F1 across 4–11; row-9 cover shelf 8–10; clear descent 11–13; turret 14. Fan has no associated gap. |
| 5 | Gap 4–9; horizontal platform H1; landing 10–12; drone 14/y96. |
| 6 | Checkpoint local 0; large health 6; walker 13; no zone near checkpoint floor. |
| 7 | Row-9 battlement 6–11; hopper 14 on normal floor beyond clear descent 12–13. |
| 8 | Optional wall-jump recess above continuous floor; row-9 exit shelf 7–10; turret 14. Lower route remains open. |
| 9 | Gap 5–7; rightward fan F2 across 2–7; clear landing 8–10; drone 14/y96. |
| 10 | Row-9 shelf 7–10; walkers 3 and 14; protected top and descent remain clear. |
| 11 | Gap 4–9; vertical platform V1; landing 10–12 on normal floor; no enemy. |
| 12 | Checkpoint local 0; large health 6; quiet interior transition; normal floor throughout. |
| 13 | Rightward conveyor Q1 across 4–11; roller 14 on stable floor. |
| 14 | Piston P1 at 7; observation floor 3–6; walker 14; normal floor beneath piston. |
| 15 | Leftward conveyor Q2 across 3–6; row-9 cover shelf 7–9; clear descent 10–12; turret 14. |
| 16 | Pistons P2/P3 at 5 and 11; opposite cycle offsets; stable waiting floor 7–9; no enemy. |
| 17 | Rightward conveyor Q3 at 2–5; stable takeoff 6–8; gap 9–11; landing 12–14. |
| 18 | Checkpoint local 0; large health 6; walker 13; all checkpoint protection rules apply. |
| 19 | Gap 4–9; horizontal platform H2; rightward fan F3 across 2–9; empty landing 10–12. |
| 20 | Continuous floor; row-9 cover shelf 5–10; turret 3 on normal floor and turret 14 beyond protected descent 11–13. |
| 21 | Piston P4 at 5; observation floor 1–4; stable takeoff 7–9; gap 10–12; landing 13–15. |
| 22 | Continuous floor; roller 5 and walker 13; no environmental hazards. |
| 23 | Continuous recovery corridor; large health local 4/global 356, ammo local 6/global 358; final 7–15 empty. |
| 24 | Shared boss room; shutter local 0/global 368; boss marker local 11/global 379; no world gimmicks or ordinary enemies. |

Do not add extra shutters, locked doors, compulsory upper branches or permanent collectibles. Draw unreachable machine detail behind the collision plane rather than making it a second route.

## Machinery records

Zone rectangles below are screen-local pixels; x is `16*c`. Fans occupy `y=32..176`. F1 is `(64,32,128,144)` pushing left; F2 `(32,32,96,144)` and F3 `(32,32,128,144)` push right. Each has the shared 150-tick cycle: 30 off, 30 warning, 90 active, applying horizontal force 0.6 px/tick through horizontal collision. Warning lights show direction; active flow never adds vertical velocity.

Q1/Q2/Q3 cover their authored floor columns with grounded displacement `+0.5/-0.5/+0.5` px/tick. They use solid non-ice floor and separate `moveX`, so walls still stop Giga. P1–P4 have 16-pixel-wide contact zones from `y=96` to 176; P2/P3 use offsets 0/90. P1/P4 use offset 0. Pistons warn for 45 ticks, extend for 45, rest for 90, deal 3 conventional damage and never hard-block or crush.

H1/H2 are 32×8 platforms with initial left/top `(48,168)`, moving 96 px right and back. V1 starts at `(96,168)` and moves 64 px upward and back. Convert each left coordinate to descriptor `centerX` by adding 16; top coordinates remain `topY`, and travel uses shared linear interpolation. These excursions are within the shared 128/96 maxima. Their local clock is 240 ticks: 45 wait, 75 travel, 45 wait, 75 return. A platform starts at the first anchor, not at an arbitrary sine phase.

Offsets follow the shared startup clock. Every load/ordinary retry supplies 60 traversal ticks of safe grace, then authored nonnegative `delay`; local age is `max(0,playAge-60-delay)`. A record remains inactive until `60+delay`, then begins its cycle at phase zero. Offset 90 means `delay=90`, never a phase jump. Fans begin with 30 off ticks, pistons with a full harmless warning, and platforms with a 45-tick anchor wait. World clocks advance only during traversal `play` with a living player; pause, config, ready, door, boss intro, boss, victory and death recovery freeze them. Ordinary retry resets anchors/clocks while preserving collected map-item flags and persistently disabled gate/valve records. This prevents active machinery materializing on Giga.

## Aegis Warden encounter

Implement `warden` as a `Boss` subclass with a 28×40 body, 32 HP, contact damage 6, no elemental weakness, and the standard entry/fill/death lifecycle. Use the common room and spawn marker. Ordinary/level-one/maximum Buster damage is 1/2/3, with Arms maximum charge 4; all special weapons deal 2. Telegraphs are harmless. Select attacks from a shuffled three-attack bag with no immediate repeat across bag boundaries.

Attack timers are local simulation ticks starting at zero. The active clock starts after the warning; recovery starts after all projectiles owned by that attack have expired or been cleaned up. Below 16 HP subtract eight ticks from recovery only. Never shorten warnings or raise projectile speeds at low HP.

| Attack | Warning | Active specification | Recovery |
| --- | --- | --- | --- |
| Shield rush | 30 ticks of raised shield; lock facing at warning start. | Rush at 3.2 px/tick until wall or 70 active ticks; zero velocity on stop. Guard Buster and specials during preparation/rush only; expose immediately afterward. | 36 ticks, 28 below 16 HP. |
| Battery fan | 24-tick cannon glow; face Giga at preparation start. | Two aimed three-shot fans at local 24 and 48, angles `aim±0.28` and aim. Shots 8×8, speed 2.6, damage 4, life 90, solid collision, ordinary/non-piercing; Cryo can intercept them. Remain stationary and vulnerable. Active window ends at local 138, cleaning surviving owned shots. | 36/28 ticks. |
| Seismic stamp | 30-tick raised-foot pose; floor indicators show outward directions. | At local 30 release two 12×12 ground waves from body edges, center y170, speeds ±2.6, damage 4, life 90; big/piercing, side-wall cleanup using the existing ground-wave contract. Jump both; no ceiling wave. Active window ends at 120. | 42/34 ticks. |

Movement clamps to the interior room, never crosses the closed shutter and never changes map geometry. Preserve damage invulnerability and accepted-hit behavior. Clear all owned projectiles on death and ordinary retry. Rush shield is the only special defense; no frontal guard remains during stationary punish windows.

## Art, music and exit

Reuse fortress procedural panels, adding exterior battlements and wind pennants in the non-colliding background. Fan housings show arrows; pistons show warning stripes and a lit retracted head. Warden uses amber shield plating, a green core and separate idle, shield, rush, firing, stamping and hurt poses with one stable feet anchor. Warning shapes must remain readable during damage flashes and without relying on color alone.

Author `fortress1` as the canonical eight-bar, 150-BPM marching variation using existing synth voices and the chord progression in [interface and presentation](../gameplay/interface-and-presentation.md); reuse existing boss/clear music. Trigger music through stage/phase transitions, never drawing. Stage introduction displays CITADEL RAMPARTS and AEGIS WARDEN without a weapon reward promise.

Victory saves the `fortress1` clear before automatically introducing `fortress2`. The next stage restores derived maximum health and all unlocked weapon pools to 28, retaining current lives and tank contents. Ordinary death uses the active checkpoint; game-over Continue reloads the entire stage with two lives and fresh map/checkpoints. Exit/reentry also reloads the stage; unlocked fortress stages remain replayable.

## Acceptance and source ownership

- Verify width, height, 24 joins, single shutter, marker 379, three checkpoints, exact recovery pickups and zero permanent collectible markers.
- Traverse every required route with base movement; separately test platform and direct dash alternatives. Restart at all checkpoints while hazards were active and verify safe initial phases.
- Defeat Warden using unupgraded Buster; assess intended difficulty with 36 HP and Body armor or a partly filled tank. Verify guard ends precisely, fan interception, charge damage 3/4, and all low-HP recoveries.
- Check pause/resume, death during every attack, projectile ownership cleanup, whole-stage game-over reset, save before automatic transition, exit and replay.
- Inspect procedural art, terrain edges, fan direction and warnings at logical resolution; listen to loop and transition boundaries; inspect browser console.

Implementation owners are [maps/loading](../../../../js/levels.js), [boss base](../../../../js/bosses.js), [boss registry](../../../../js/bosses2.js), [entities](../../../../js/enemies.js) and [campaign phases](../../../../js/game.js). Preserve classic-script order. The loader currently provides one shutter and a full-level terrain canvas; retain that contract and inspect load cost at 6144×224 pixels rather than introducing multi-room loading.
