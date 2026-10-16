# Core Works

> **Rework note (2026-10-05):** Fortress stages may reuse earlier materials (ice blocks, magnetic crates, reinforced blocks) as optional shortcuts only; no weapon gates. Weapon-coded doors are being removed; follow the [obstacles and upgrades rework](../gameplay/obstacles-and-upgrades-rework.md). Gate tables, sealed-chamber rules and gate acceptance checks below are superseded.
>
> **Hazards (2026-10-05):** signature hazard is a remix of pulse blocks, thin ice and gravity wells; see the [hazards rework](../gameplay/hazards-rework.md). Piston/steam/thorn/fan timings below are superseded.

Status: implementation-ready proposal; proposed systems and content below are not current gameplay.

## Identity and challenge

Stage ID `fortress2`, boss `architect`, theme `fortress`, music `fortress2`. Campaign stage 11 unlocks after Citadel Ramparts and automatically follows its clear. It grants no weapon and contains **zero permanent secrets**. Cooling and manufacturing machinery create an interior distinct from the exterior fortress stage.

Tune for approximately 36 HP, Body armor or one partly filled health tank, and several earned weapons. Every required move remains possible with ground dash, jump and existing wall movement; Air Dash is optional. Boss damage and endurance expect some campaign exploration, but no upgrade, tank or specific weapon unlocks a route. Conventional damage remains distinct from lethal falls/static spikes.

Follow [world mechanics](../gameplay/world-mechanics.md), [weapon and weakness rules](../gameplay/weapons-and-weaknesses.md), [player upgrades/tanks](../gameplay/player-upgrades-and-tanks.md), [campaign/save behavior](../gameplay/campaign-and-saving.md), [interface/presentation](../gameplay/interface-and-presentation.md), and [implementation/validation](../gameplay/implementation-and-validation.md). Shared decisions are indexed in [README](../README.md).

## Geometry contract

The stage is 384×14 tiles: 24 screens, with traversal through screen 23 and the shared boss room at 24. Local columns 0–15 become global `16*(screen-1)+column`. Normal floor top is row 11/y176; fill below it to row 13. Screen boundaries use that floor. Raised shelves are row 9 and descend before the boundary. Ice changes the floor material, not its height; conveyors are never placed on ice.

Ordinary gaps are at most three tiles and dash gaps at most six, with three clear landing tiles. Put grounded enemies at tile centers with feet at their support; drone heights below are centers. No enemy body intersects a required takeoff or landing footprint. Solid cover is authored separately from a gap and never occupies its three-tile landing.

Start at global 2. Checkpoints at 80, 176 and 272 use safe normal floor and quiet first three tiles. Large health is at 86, 182 and 278. Recovery corridor has large health 356 and large ammo 358. Shutter 368 and boss marker 379 preserve the shared arena, whose interior is 224 px wide with ceiling y32 and floor y176. There are no additional doors or laser traversal actors.

## Individual screen manifest

| Screen | Terrain, encounters and machinery |
| ---: | --- |
| 1 | Start local 2; continuous floor; walker 12; clear visual introduction to intake machinery. |
| 2 | Rightward conveyor Q1 across 4–10; roller 14 on stable floor; no gap. |
| 3 | Piston P1 at 7; safe observation floor 3–6; hopper 14. |
| 4 | Row-9 cover shelf 5–9; clear descent 10–12; turret 14; no additional ground block after the shelf. |
| 5 | Rightward conveyor Q2 at 2–5, leftward Q3 at 9–12; stable floor 6–8; walker 14. |
| 6 | Checkpoint local 0; large health 6; no enemy or machinery in the first nine tiles. |
| 7 | Pistons P2/P3 at 5 and 11, offsets 0/90; protected waiting floor 7–9; no enemy. |
| 8 | Steam S1 at 7–8; observation floor 3–6; roller 14 beyond the vent. |
| 9 | Rightward conveyor Q4 at 2–5; stable floor 6–9; piston P4 at 10; no enemy. |
| 10 | Vertical platform V1 alongside row-9 shelf 6–10; empty shelf landing; drone 14/y80. Continuous lower floor remains available. |
| 11 | Gap 6–8 with normal-floor takeoff 3–5 and landing 9–11; ice at 12–15; no enemy. |
| 12 | Normal-floor checkpoint local 0, health 6; ice begins at 11–15; no enemy. |
| 13 | Ice 2–8; normal-floor braking shelf 9–15; walker 14. No pit on the braking approach. |
| 14 | Gap 7–9; row-9 takeoff/cover shelf 4–6; normal-floor landing 10–12; turret 14 with no intervening ground block. |
| 15 | Steam S2 at 6–7 on normal floor; ice begins 11–15; no enemy near the vent. |
| 16 | Row-9 normal-floor shelves 4–7 and 12–14; lower floor continuous; hopper 10. Column 15 returns to normal floor before screen 17. |
| 17 | Six-tile gap 4–9; horizontal platform H1; normal-floor banks and landing 10–12; no steam or enemy. |
| 18 | Checkpoint local 0; large health 6; quiet control-room foreground. |
| 19 | Steam S3 at 5–6 and S4 at 11–12, offsets 0/90; waiting floor 7–9; no conveyor. |
| 20 | Rightward conveyor Q5 at 3–9; stable floor 10–15; roller 14. |
| 21 | Piston P5 at 5 and steam S5 at 11–12; both offset 0; stable space 7–10; no enemy. |
| 22 | Gap 5–10; vertical platform V2; empty landing 11–13; no shooting enemy. Use normal-floor far bank and optional raised shelf after 13. |
| 23 | Normal recovery floor; large health local 4/global 356, ammo local 6/global 358; local 7–15 empty. |
| 24 | Shared room, shutter global 368, boss marker 379; Null Architect only, with no world machinery. |

The upper shelf in screen 16 finishes its visible descent at column 15. Screen 22 likewise ends on normal floor. Decorative continuous gallery silhouettes must not change these explicit joins.

## Machinery, anchors and cycle handling

Conveyor zones cover the named columns at their row-11 surface. Q1/Q2/Q4/Q5 add +0.5 px/tick grounded movement; Q3 adds -0.5. Apply displacement through collision and never convert ice into a conveyor. Piston zones P1–P5 are 16 px wide at their named column, spanning y96..176; contact damage 3, no crush or solid blocking.

Each two-column steam vent has a 32×64 active rectangle with top y112 and bottom y176. S1 starts x112, S2 x96, S3 x80, S4/S5 x176. Pistons and steam have 180-tick clocks: 45 warning, 45 active, 90 rest/off. Telegraphs show the complete damaging area, which is harmless during warning. Do not make steam a kill tile or use a hidden projectile spawning beyond camera range.

V1 starts left/top `(80,168)` with 64 px upward travel; V2 `(112,168)` with 64 upward travel. H1 starts `(48,168)` and moves 96 px right. For shared descriptors add 16 to each left x to get `centerX`; retain top as `topY` and use linear interpolation. Platforms are 32×8, with 240 ticks partitioned 45 wait/75 travel/45 wait/75 return. Their excursions stay below horizontal 128 and vertical 96 maxima. They reset to their first anchor; geometry does not depend on an arbitrary global tick.

Offsets follow the shared startup clock. Load/ordinary retry supplies 60 traversal ticks of safe grace, followed by authored `delay`; local age is `max(0,playAge-60-delay)`. Records stay inactive until `60+delay`, then begin phase zero: a full harmless warning for piston/steam and the first 45-tick anchor wait for platforms. Offset 90 means `delay=90`, never an immediate phase jump. Only traversal `play` with a living player advances clocks. Pause, config, ready, doors, boss intro/fight, victory and death recovery freeze world mechanics. Retry preserves collected map-item flags and persistently disabled gates/valves; game-over reentry creates fresh records and pickups. No active record operates inside the arena.

## Null Architect

Register `architect` as a `Boss` subclass, 24×34 body, 32 HP, contact damage 5 and no elemental weakness. Use `ROOM()` for all clamps. Buster damage is 1/2/3, or maximum charge 4 with Arms; special weapons deal 2. Float centers remain within room bounds and between y80 and y112 during ordinary vulnerable movement, allowing a charged dash-jump shot. During beam preparation the body stays above standing Giga and near the far side, rather than blocking the safe lane.

Use a shuffled three-attack bag with no immediate repeats. Each attack owns its shots. Low HP means strictly below 16 and subtracts eight recovery ticks, without shortening warnings. Beam warnings are non-damaging overlays, not `EShot`s. Recovery starts after the active window and owned-projectile drain.

| Attack | Warning/preparation | Active specification | Recovery |
| --- | --- | --- | --- |
| Scan beam | 32 ticks; draw full-width warning, alternating center y164 and y128 on successive scans. | One stationary 224×8 beam across room interior, damage 5, life 18, big/piercing, no motion. Low beam is jumpable; high beam permits standing underneath. Active ticks 32–49; cleanup at 50. | 36 ticks, 28 below 16 HP. |
| Column partition | 36 ticks; divide room into lanes widths 75,75,74 from left interior bound; illuminate the two unsafe lanes. | Two stationary vertical rectangles, lane width ×144, y32..176, damage 5, life 20, big/piercing. Active 36–55, cleanup 56. Exactly one entire lane stays safe. | 36/28 ticks. |
| Blink volley | Destination outline for 30 ticks; destination chosen at warning start at the farther side center, at least 64 px from Giga's snapshot. Teleport at 30; remain intangible for 18 further ticks. | Become tangible and fire 8×8 aimed orbs at local 48/60/72, speed 2.8, damage 4, life 90, solid-colliding, ordinary/non-piercing. Re-aim each release. End at 162 and clear remaining owned orbs. | 42/34 ticks. |

Partition chooses a safe lane adjacent to Giga's current lane; from the middle it alternates outer lanes. This limits the necessary travel to base-dash range within 36 ticks. Clear earlier owned shots before partition preparation so a supposedly safe lane has no orphan projectile. Teleport intangibility prevents contact or damage during the 18-tick arrival preparation, allowing Giga to leave the announced destination; it is not a hidden telefrag.

Preserve the standard boss health-fill, damage invulnerability and death sequence. Beams never mutate map collision. Clear every owned shot on transform-free ordinary defeat, death retry and stage exit.

## Art, music, routing and acceptance

Use copper intake machinery and turquoise cooling panels within the fortress theme. Provide a visibly icy floor texture even though theme remains `fortress`; simulation and appearance must agree. Steam vents display slotted grilles, warning pulses and rising vapor; piston artwork clearly separates a contact hazard from structural wall geometry. Architect receives float, scan, partition, blink and hurt poses with a consistent center anchor. Full-area warnings use shape/animation as well as color.

Author `fortress2` as the canonical eight-bar, 156-BPM machinery variation with pulse bass and the chord progression in [interface and presentation](../gameplay/interface-and-presentation.md). Reuse boss and clear cues; start music only from transitions. Stage introduction names CORE WORKS and NULL ARCHITECT and advertises no weapon reward.

Save the `fortress2` clear before automatically introducing stage ID `final`. Next-stage health is derived maximum and all unlocked ammo pools refill to 28; lives and tank contents carry forward. Ordinary deaths retry checkpoint and retain item flags. Game-over Continue grants two lives and reloads the entire stage, removing session checkpoints; exit/reentry behaves likewise. Clearing this stage again follows the same saved progression route, and all unlocked fortress stages can be replayed.

- Validate dimensions, 24 joins, normal-floor boundaries, checkpoint-safe regions, all marker positions and zero permanent collectibles.
- Traverse with base movement, including icy braking, conveyor-to-stable-floor transitions and both platform alternatives. Respawn at all checkpoints from an active machinery frame.
- Test each beam from both edges and middle lane; standing high-beam safety, low-beam jump, partition base-dash escape and absence of old shots in its safe lane.
- Verify Blink destination outline, 18-tick intangible arrival, three distinct aim snapshots, orb lifetime cleanup, Buster/Arms/special scaling and below-half recoveries.
- Exercise pause, tank use, death, full-stage game-over reset, automatic save/next-stage entry, exit, replay, console and audio transitions.

Source ownership remains [levels](../../../../js/levels.js), [entities](../../../../js/enemies.js), [boss base](../../../../js/bosses.js), [registry](../../../../js/bosses2.js) and [game phases](../../../../js/game.js). Keep ordered classic scripts, one shutter, horizontal camera and one full-level terrain canvas; browser verification must inspect loading and warning legibility at 6144×224 terrain size.
