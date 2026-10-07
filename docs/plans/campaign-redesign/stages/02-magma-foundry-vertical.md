# Magma Foundry: vertical slice layout

> **Hazards (2026-10-05, implemented):** the presses are solid `crusher`s (forge skin) and the vents scalding steam updrafts, per the [hazards rework](../gameplay/hazards-rework.md). Belts run at 0.8. The lesson vent column is now 96 px tall and the bridge vent 80 px, so Nova can float on them; the second press belt was split so the floor between presses 3 and 4 is a belt-free refuge. Route recordings were regenerated and all Foundry checks pass.

Status: implemented in the working tree; actual-input route, branch and recovery checks pass. The user approved this as the campaign's level-design direction. This replaces the layouts in [the earlier rework](02-magma-foundry-rework.md) and the previous vertical proposal. Music (`fire`), theme/tiles/backgrounds, Cinder Mantis, the Blaze reward and permanent IDs `heart-fire`/`armor-arms` are unchanged.

## Design rules

- The main route needs only run, jump and the Nova Buster: no special weapon, upgrade, dash or wall kick.
- No weapon-keyed doors (`gates`) and no weapon-operated controls. Secrets are found by exploring and are earned with base-kit movement skill. The engine has no environmental-puzzle elements yet, so none are used.
- Every mechanic appears first in a safe form, then with pressure. Lethal falls are only into visible lava gaps; drops whose landing is offscreen land on dry floor.
- Turrets stand on a perch one tile above the surface the player fights from. The Buster muzzle passes over a turret on the same floor.

## Route

The map is 320×28 tiles, carved from a solid mass in `foundryRects` ([levels.js](../../../../js/levels.js)). Floors: roof and bridge row11 (y176), interior row25 (y400), press line row23 (y368).

| Section | Columns | Purpose |
| --- | --- | --- |
| Roof Intake | 0–39 | Outdoor start. Walker, crate hop, harmless forward belt (teaches belts), Hopper, 32px vent step. |
| Drop Shaft | 40–51 | Walk off the roof edge into the foundry. Two landings, then dry floor25. Drone. CP53. |
| Heart cellar | 4–39 under the roof | Doorway in the shaft's west wall, visible only after landing. 96px lava slag pit: a walking jump falls short, a dash jump clears it. Heart col9. |
| Ladle Floor | 52–115 | Steam updraft lesson on dry floor (scalding nozzle, floatable column), 48px lava hop, then a lava lake crossed by two chained horizontal carriers via island91–94; Drone over the second ride. CP112. |
| Press Line | 116–167 | One crusher on plain floor, one over an opposing belt, refuge block133–136, then an alternating crusher pair, each over its own opposing belt with plain floor between them. Hug a held press, pass under it as it rises. Hopper and Walker. |
| Arms chimney | 134–135, rows9–16 | Opening in the Press Line ceiling above the refuge block, with a hood wall reaching down to y304. Wall-kick up the right wall to the hidden service room (rows4–8). Arms col129. |
| Furnace Hall | 168–191 | Two chained vertical lifts (400→304, 304→208) with 8px transfer gaps; Drone during the first wait, Walker on the upper ledge. Dry floor below. |
| Slag Bridge | 192–287 | Outdoor finale over a lava gorge. CP193, gap, forward belt carrying Nova into a steam updraft (jump in to float over the nozzle) toward a gap, turret on a perch, carrier over an 8-tile gorge with a Drone, a press gantry with a Roller, gap, last rise. |
| Approach | 288–303 | Supplies, then the shared `BOSS_ROOM` shutter at304 (floor11). |

Rhythm: calm intro → wow drop → lessons (steam, lava, carriers) → checkpoint → crusher timing with belts → vertical lift climb → checkpoint → combined finale → rest → Mantis.

## Metadata

`LEVEL_DATA.fire` has no `gates` or `controls`. Permanents: `heart-fire` col9/floorRow25, `armor-arms` col129/floorRow9, matching `UPGRADE_DATA` in [inventory.js](../../../../js/inventory.js). Gimmicks: five belts (roof +1, three opposing press belts −1, bridge +1), two scalding steam updrafts, six crushers (four in the Press Line, two on the gantry), five platforms (two ladle carriers, two hall lifts, one gorge carrier). Delays chain the carriers and lifts so a punctual player can transfer immediately; missing a window only means waiting on a safe pad.

`paintFoundryBackWall()` paints a dark rear wall into interior air cells (`foundryInterior`) so rooms read as indoors; the screen-anchored sky stays visible outdoors.

## Expanded-roster encounters (2026-10-06)

| Marker | Col, row | Encounter |
| --- | --- | --- |
| Crawler `c` | 60, 24 | Ladle floor after the first checkpoint, before the steam lesson. |
| Shellguard `s` | 198, 10 | Guards the first gorge gap from the bridge checkpoint platform; knockback points away from the gap. Placed off the bridge belt, which would carry it. |
| Juggernaut `J` | 290, 10 | Gatekeeper on the flat run to the boss shutter, after the last rise. |

No Bomber: its patrol over the slag bridge would pull a fight into the bridge steam vent. The combat main route clears each through `d.fight` in [tools/foundry-route.cjs](../../../../tools/foundry-route.cjs).

## Verification

`node tools/check-foundry.cjs` (with [check-foundry-routes.cjs](../../../../tools/check-foundry-routes.cjs) and [foundry-route.cjs](../../../../tools/foundry-route.cjs)) runs with real input:

- the whole route without enemies and without damage, and the seeded actual-enemy baseline Buster route through door, Mantis, Blaze reward and selection;
- Heart cellar dash jump out and back, and Arms chimney climb, each with acquisition, save, retry and reload;
- negatives: a walking jump dies in the cellar slag; a plain jump from the refuge cannot reach the service room;
- recovery: missing hall lift2 lands on dry floor and lift1 can be re-boarded; an abandoned chimney climb lands safely;
- all three checkpoint retries, and GameOver/Continue with both upgrades retained.

`tools/foundry-playtest.html` offers baseline and checkpoint starts plus recorded replays (`node tools/foundry-route.cjs --record`). Section fixtures place Nova explicitly and isolate ordinary enemies.

Limits: scripted routes prove the layout is completable, not that it is fun. The browser review covered the roof, shaft, cellar, ladle floor, press line and service room; the hall and bridge were checked only through route runs in this pass.
