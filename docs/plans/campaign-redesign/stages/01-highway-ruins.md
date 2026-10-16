# Highway Ruins: stage and Goliath specification

Status: redesigned 2026-10-05 to the approved [Foundry direction](02-magma-foundry-vertical.md) and implemented in the working tree; actual-input route, secret and recovery checks pass. Awaiting user playtest. This replaces the earlier twenty-screen 14-row manifest (flat road, three-tile gaps, Icicles on a highway). Goliath, the `intro` music, the city theme and the intro-only clear are unchanged. Return to the [campaign plan](../README.md).

## Identity

| Field | Value |
| --- | --- |
| Stage ID / name | `intro` / HIGHWAY RUINS |
| Theme / music / boss | `city` / `intro` / `goliath` |
| Clear | Sets `progress.intro`, opens master selection; no weapon or permanent reward |
| Size | 320×28 tiles, carved in `highwayRects`/`highwayMarkers` ([levels.ts](../../../../src/levels.ts)) |
| Hazards | Signature: collapsing floor, `road` skin. Also: ride lifts, hanging debris (`I` marker, city skin), rebar spikes. Material: cracked block (charged Buster). See the [hazards rework](../gameplay/hazards-rework.md). |
| Secrets | Three Extra Lives (no permanents exist for the intro) |

## Design rules

- Main route: run, jump and the Giga Buster only. No dash, wall kick, weapon or upgrade.
- No weapon-keyed doors. The cracked block guards only a supply and needs the base-kit charged shot.
- The slab is taught in three steps before it is lethal: a pothole (stop and you drop 32 px into a dry pit), the give-way (the deck collapses under Giga into the underpass, forced and safe), then the climb steps (non-lethal). Only after that does it bridge visible pits. Rule the player learns: slabs fall a moment after you stand on them, so keep moving.
- Lethal falls only into visible hazards. On the street the camera clamps to the map bottom, so sinkholes read as bottomless gaps. On the deck, craters show rebar spikes 16 px under the slabs. Every deck opening over the underpass lands on dry street.
- The turret stands on a one-tile perch above the road.

## Route

Floors: deck row 11 (y176), street row 23 (y368).

| Section | Columns | Purpose |
| --- | --- | --- |
| Deck intro | 0–61 | Embankment road. Walker, crate hop, pothole slab (48 px, small health on top), Hopper, Drone. An open deck joint (cols 52–53) beside a service pier can be jumped; falling in lands on the street. |
| Give-way | 62–76 | The road ahead is blocked by a collapsed upper deck (cols 74–76, rows 0–10), reaching from the road to the map top. Three 64 px slabs drop Giga 192 px onto the street. CP 76 on the street. |
| Underpass | 62–151 | Under the deck. Walker; ride lift (cols 90–91, 368→288) onto a fallen deck section with a Hopper; drop; crate and ruin with the cracked cache; 3-tile sinkhole; Drone; Roller with a refuge block; three slabs over a 6-tile sinkhole (walk across, stopping is lethal). |
| Climb | 152–164 | Open sky. CP 154. Ride lift (cols 156–157, 368→272), two crumbling steps (36-tick shake) up to the deck. A missed step lands on the street and the lift comes back down. The deck lip overhangs a 6-tile recess (cols 165–170, rows 13–22), so the face cannot be wall-kicked from the street to skip the climb (user playtest, 2026-10-05). |
| Finale | 165–287 | Deck on the embankment. Walker; 3-tile rebar crater; sign gantry with two hanging debris (walk under steadily); three slabs over a rebar crater; CP 210; turret on a perch; a two-slab patch over the service room; Hopper and Drone; three slabs over a rebar crater under a second gantry with one debris (both teach "keep moving", so they combine cleanly); Walker; last rise. |
| Approach | 288–303 | Large health and energy, then the shared `BOSS_ROOM` shutter at 304. |

Rhythm: calm deck → safe slab lesson → the highway gives way (wow drop) → checkpoint → lift and ruins → first lethal slab bridge → checkpoint → lift and crumbling climb back to the sky → craters, gantries and slabs combined → checkpoint → rest → Goliath.

## Secrets (implementer notes; the user wants to discover these in play)

- **Pier alcove (pit-wall secret, Extra Life col 50).** The open deck joint at cols 52–53 has the pier's east face as its west wall, continuous from the road down to the street. An alcove (cols 49–51, rows 15–17, floor y288) opens in that face, out of view from the deck. Clue: maintenance rungs and an amber lamp on the pier, visible through the joint. Holding toward the pier while sliding down drops Giga into the alcove. Exit: drop to the dry street, which joins the underpass before CP 76. It can also be reached from the street with wall kicks up the pier face (80 px).
- **Service room (hazard as route, Extra Life col 233).** Two one-tile slabs (`respawn: false`) at cols 228–229 sit over a room (rows 12–13) whose interior is painted as ground (`highwayHiddenCells`). A walking Giga crosses before they fall (1-tile records, 24-tick shake), and the hole they leave stays open with a dark shaft and a crate visible below. Standing on them, or dropping into the hole, drops Giga down a shaft into the room (rows 14–15, floor y256). Shaft and room are painted as ground and the reward is below the 48 px the camera shows under Giga's feet, so it appears only after the drop (user playtest: the first version showed the shaft, crate and reward from the road). Exit: hop onto the two-tile crate under the shaft, then jump out (48 px). The pothole lesson teaches that slabs drop you into what is below.
- **Cut-off deck (Extra Life col 78).** The deck over the underpass beyond the give-way wall (cols 77–151) is reached from the top of the climb lift with a dash jump west and one wall kick off the deck's 32 px end face. Two 32 px slabs (cols 100–101, 120–121) drop a careless runner back into the underpass, and a Walker patrols it. The reward sits at the far west end, just behind the give-way wall. The tease is a small health pickup at the deck's east end (col 150), visible from the top of the climb lift where the dash-kick starts. An earlier 16 px slot under the wall was removed: the user did not want gaps that suggest crouching or sliding, abilities Giga does not have. Added after the user found the stretch reachable but empty (2026-10-05).
- **Cracked cache (material lesson, large health col 116).** A two-cell cracked wall in the ruin's west face (col 114, rows 21–22), reached from a two-tile slot between the crate and the ruin. Pellets and level-1 charges deflect with a chip spark; a full charge breaks it.

## Metadata

`LEVEL_DATA.intro`: no gates, controls or permanents. `materials`: `highway-cache-wall`. `gimmicks` (`highwayGimmicks`): 17 collapse records (pothole, three give-way, three sinkhole, two climb steps, three crater, two service, three gantry crater) and two ride lifts (`highway-ramp-lift`, `highway-climb-lift`). Bridge slabs are at most 32 px wide so a walking Giga is always supported by the next record when one falls; the give-way and pothole records are wider so they drop a walking Giga on purpose. Static details (piers, back walls, hidden room, rails, gantry posts, lift rails, rungs) are painted by `paintHighwayRuins()`.

## Goliath state and attack specification

Keep name GOLIATH MK-II, maxHP28, body contact4, and no weakness. Base Buster pellet/charge1/charge2 damage is1/2/3; arms-upgraded maximum charge deals4. Other weapons deal1. Ordinary accepted hits give12 ticks invulnerability. There is no weakness stun. Keep entry descent, pose45, health fill, tangible fight, and100-tick death sequence.

Select `walk`, `cannon`, `missile`, `jump` from a shuffled bag containing each once. If the next bag begins with the last attack, swap its first two entries. Initial idle remains50 ticks; subsequent idle remains44 above14HP and26 below14HP. Once selected, add a24-tick warning state with movement stopped. Warning clocks and active attack clocks are separate: the active clock starts at0 after the warning. This changes time to first action but leaves the following active behavior explicit.

| Attack | Warning, active events, dodge, and recovery |
| --- | --- |
| Walk |24-tick leg-brace tell; speed0.7 toward locked facing. Stop after active70 or wall. Jump over or retreat. Return to ordinary idle; keep footstep effects every24 active ticks. |
| Cannon |24-tick cannon glow; **two** aimed three-ball volleys at active12/34, speed2.3, damage3. End after58. This deliberately removes the old third volley. Move between volley aims; use remaining24 ticks and idle to charge. |
| Missile |24-tick shoulder-rack tell; existing homing missiles at active10/34, damage3, lifetime260. End after70. Move to bend their paths; do not hide the first launch with camera shake. |
| Jump |24-tick crouch; active0 launches vy−6.5, horizontal target velocity clamped±2.4 using52-tick targeting divisor. Landing produces two speed2.6 damage3 ground waves and returns to idle. Jump the waves; firing during the landing/idle interval is safe if spacing is maintained. |

Low HP changes idle only. Every warning remains24 and projectile counts remain as specified. Body collision only applies during fight. Death clears enemy shots; clear records intro completion and routes to master selection without a weapon-get screen.


## Expanded-roster encounters (2026-10-06)

The [expanded roster](../../../architecture/enemies.md#expanded-roster) adds one of each lighter type, each where its counter can be learned safely:

| Marker | Col, row | Encounter |
| --- | --- | --- |
| Bomber `b` | 40, 7 | Over the deck intro after the pothole; low enough for jump shots from the deck. |
| Shellguard `s` | 72, 22 | Under the give-way, before the first checkpoint; its knockback pushes Giga back along the flat underpass. |
| Gnat `g` ×2 | 134, 18 and 138, 16 | With the Roller and Drone in the underpass. |
| Crawler `c` | 176, 10 | On the finale deck before the first rebar crater; taught on flat road. |
| Lancer `l` | 292, 10 | Guards the flat run to the boss shutter. |

The combat main route clears each with its counter through `d.fight` in [tools/highway-route.cjs](../../../../tools/highway-route.cjs).

## Verification

`node tools/check-highway.cjs` (routes in [highway-route.cjs](../../../../tools/highway-route.cjs), which reuses the Foundry route driver) runs with real input:

- the whole route without enemies and without damage, and the seeded actual-enemy baseline Buster route through door, Goliath (6 HP left in the scripted run), intro clear and selection;
- the pier alcove by wall slide from the deck and by wall kicks from the street, and the service room in and out, each awarding an Extra Life with no damage;
- negative: standing on the sinkhole slabs is lethal;
- recovery: walking off the climb lift lands on the street, and the lift returns to be ridden again;
- the cracked cache: pellet deflects, full charge breaks both cells, supply collected, the wall stays open after retry;
- all three checkpoint retries restore slabs; GameOver/Continue reloads the stage and keeps earned equipment;
- static structure, open sinkholes, visible rebar under craters and dry landings under deck openings; Goliath attack fixtures and three arena-only seeded clears.

`node tools/highway-route.cjs [--isolate]` runs the main route alone. Mechanic contracts (collapse timing, ride lifts, cracked blocks) are in `tools/check-world.cjs`.

Limits: scripted routes prove the layout is completable, not that it is fun. The browser review covered the give-way, underpass, climb and service-room areas at screenshot scale. The city theme's backdrop, terrain and the new detail art (piers, rails, gantries) have not been through the art-direction capture loop; the Highway art rework is still pending.

## Music

The existing intro song and its overpass phrase are retained; boss and clear transitions are unchanged.
