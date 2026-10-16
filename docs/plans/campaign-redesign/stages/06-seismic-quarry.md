# Seismic Quarry — Seismic Rhino

> **Rework note (2026-10-05):** `heart-earth` (Tidal sediment seal) and `armor-body` (Blaze slag seal) use gated sealed chambers. Candidates: cracked and reinforced blocks (charged Buster / Arms breaker / Quake), ice or water-jet freezing in a flooded pit. Weapon-coded doors are being removed; follow the [obstacles and upgrades rework](../gameplay/obstacles-and-upgrades-rework.md). Gate tables, sealed-chamber rules and gate acceptance checks below are superseded.
>
> **Hazards (2026-10-05):** signature hazard is tremors that drop ceiling rocks and crumble marked ledges; pistons become solid crushers; see the [hazards rework](../gameplay/hazards-rework.md). Piston/steam/thorn/fan timings below are superseded.

**Status: proposed implementation specification; no gameplay change is implemented by this document.** This is one of eight independently selectable master missions after Highway Ruins. The stage ID is `earth`, the boss registry/progress key is `rhino`, and theme/music key is `earth`. Clearing it grants **Quake Driver**. It has 320 columns and 14 rows, or twenty 16-tile screens: 304 traversal columns plus the 16-column arena. The horizontal camera remains 256×224 with `G.camy = 0`.

Read [campaign and saving](../gameplay/campaign-and-saving.md), [player upgrades and tanks](../gameplay/player-upgrades-and-tanks.md), [weapons and weaknesses](../gameplay/weapons-and-weaknesses.md), [world mechanics](../gameplay/world-mechanics.md), and [presentation](../gameplay/interface-and-presentation.md) for shared interfaces. The [package index](../README.md) maps the full campaign. Current implementation owners are [levels](../../../../js/levels.js), [entities](../../../../js/enemies.js), [player](../../../../js/player.js), [boss base](../../../../js/bosses.js), [boss registry](../../../../js/bosses2.js), and [orchestration](../../../../js/game.js).

## Geometry and authoring contract

Tile coordinates are zero-based. An entity/item marker at `(c,r)` supplies bottom anchor `(c*16+8,(r +1)*16)`; it does not supply the top-left corner. Screen N starts at column `16*(N-1)`. Enemy coordinates in the manifest are **local column,row**; checkpoints, pickups, and secret geometry are explicitly global. Enemy classes retain their current mechanics; no new regular enemy is required.

Every traversal screen enters and exits at row 11 ground. Profiles keep their first and last three columns on row 11 unless the manifest explicitly defines a short row 12 dip for clearance under a tank chamber; both dips return to row 11 at the actual screen seam. Raised required terrain fills downward. Optional secret shelves are single support layers, with enclosing walls ending at their chamber floor; the main corridor beneath keeps at least 32 pixels of free height. Optional 48-pixel access jumps are within the current full-jump height of approximately 51.5 pixels and have a wall-kickable shelf edge.

| Profile | Exact required terrain inside one 16-column screen |
| --- | --- |
| F | Solid floor row 11 throughout. |
| U | Floor row 10 at local 3–12, row 11 at 0–2/13–15; a 16-pixel rise/fall. |
| S | Floor 10 at 3–5, floor 9 at 6–9, floor 10 at 10–12, floor 11 at 0–2/13–15. |
| G3 | Remove floor rows 11–13 at local 6–8; floor 11 elsewhere. |
| G5 | Remove floor rows 11–13 at local 6–10; floor 11 elsewhere. |
| Arena | Shared boss room: door 304 rows 8–10, floor row 11, ceiling/walls, boss marker 315 row 10. |

No mandatory terrain rise exceeds 32 pixels; optional secret access is specified separately. G3 requires an ordinary full jump; G5 requires the existing grounded dash-jump, with four clear run-up columns 0–3 and a five-column landing 11–15. Required landing shelves are at least three tiles. Gaps are actual unsupported space; decorative water/clouds do not determine collision. Place start `(2, 10)`, checkpoints `(96, 10)` and `(208, 10)`, door 304 and boss 315 exactly. Checkpoints sit on permanent, nonmoving, hazard-free support. The door also supplies the existing pre-boss retry point.

## Twenty-screen route

Five four-screen acts: **quarry benches; piston loading yard; crusher tunnels; extraction conveyors; fault-core approach**. `Walker/Drone/Turret/Hopper/Roller/Icicle` refer to existing spawn classes. Rectangle bounds stated as tile columns/rows include those cells; attach records to global columns by adding the screen origin.

| Screen / global columns | Profile | Encounters, hazards, route beat |
| --- | --- | --- |
| 1 / 0–15 | F | Start `(2, 10)`; Walker `(12, 10)`. Broad clear quarry floor. |
| 2 / 16–31 | S | Hopper `(11, 9)`; no crusher at the raised steps. |
| 3 / 32–47 | F | Piston columns 7–8, rows 7–10, delay 0; no enemy; waiting pockets 4–6/9–11. |
| 4 / 48–63 | G3 | Turret `(13, 10)` beyond the landing; approach provides four run-up columns. |
| 5 / 64–79 | F | Pistons columns 3–4/10–11, rows 7–10, delays 0/90; Roller `(14, 10)`. |
| 6 / 80–95 | U | Conveyor local 4–11 at floor 10, rightward 0.5; Drone `(13, 5)`; neutral endpoints. |
| 7 / 96–111 | F | Checkpoint `(96, 10)`, large health `(99, 10)`; initial four columns safe. |
| 8 / 112–127 | F | Piston columns 6–7 rows 7–10 delay 0; Turret `(13, 10)` outside the waiting pocket. |
| 9 / 128–143 | F | Ceiling row 7, Walker `(12, 10)`; enough headroom for Giga, no active crusher. |
| 10 / 144–159 | F | Pistons columns 3–4/10–11 rows 7–10 delays 0/90; Hopper `(14, 10)`. |
| 11 / 160–175 | F | Heart vault at columns 162–175; Roller `(14, 10)` on the independent main route. |
| 12 / 176–191 | G3 | Drone `(13, 5)`; ordinary three-column gap, no conveyor. |
| 13 / 192–207 | F | Forward conveyor columns 3–10, Walker `(12, 10)`; neutral floor at 11–15. |
| 14 / 208–223 | F | Checkpoint `(208, 10)`, large health `(211, 10)`; no conveyor before local 6. |
| 15 / 224–239 | F | Body-armor vault columns 226–239; main floor continues below. No piston. |
| 16 / 240–255 | F | Reverse conveyor columns 3–9; Turret `(13, 10)`; neutral firing pocket 10–12. |
| 17 / 256–271 | G5 | Five-column dash gap, clear run-up and landing; no moving floor. |
| 18 / 272–287 | F | Pistons columns 3–4/10–11 rows 7–10 delays 0/90; Hopper `(14, 10)`. |
| 19 / 288–303 | F | Large health `(292, 10)`, energy `(295, 10)`; stable corridor without enemies. |
| 20 / 304–319 | Arena | Door `(304, 8..10)`, Rhino `(315, 10)`; standard sealed arena. |

No additional enemy may occupy a checkpoint's first four columns, a first-demo waiting pocket, or the screen 19 recovery corridor. Health/energy listed there are ordinary map pickups, distinct from unique upgrades and tanks. Enemy markers return according to normal spawn rules; persistent collectible flags suppress unique pickups on replay.

## Signature mechanics

Each piston is a world-record damage actor with a **180-tick cycle: 45 warning, 45 active, 90 rest**. Its outlined strike rectangle becomes bright during warning; active contact deals 3. It never writes hard solid tiles, traps Giga between moving solids, or instantly crushes the player. Its extension animation stays inside the declared rectangle. Offset 90 separates adjacent strikes, while the safe middle pocket remains outside both. Ground conveyors contribute grounded ±0.5 pixels/tick on non-ice floors, using collision resolution; leaving support immediately removes drift. Conveyors end on neutral floor before gaps, stairs, and checkpoints.

For all listed world records, `delay` is a nonnegative first-cycle start delay, not a raw phase jump into an active hazard. Start with the shared 60-tick safe retry grace, then wait the listed delay and run the complete cycle from its safe first phase. Preserve configured delays between records. Advance cycle clocks only in `G.phase === 'play'` while Giga is alive; death recovery, pause, menus, boss-door transit, and boss encounters freeze traversal records. Checkpoint retry restores each record to its safe origin and repeats warning timing. Platforms begin at their first anchor. Gate-open state lasts for the current loaded map, while collectible acquisition is persisted separately.

## Optional secrets and return routes

### Exact enclosure geometry

All spans below are inclusive **global** tile columns. Supports and ceilings are single solid tile layers, not downward-filled terrain. Gate rectangles are exactly one column wide and the two stated free rows high; those cells start empty in static chunks and receive only the dynamic barrier. The ceiling starts at the gate column, closes the chamber overhead, and joins the back wall. Each back wall ends at its support row; no wall extends into the lower mandatory corridor.

| Secret | Gate column / free rows | Support layer, including approach | Ceiling layer | Back wall column / rows |
| --- | --- | --- | --- | --- |
| `heart-earth` | 164, rows 6–7 | 162–175 at row 8 | 164–175 at row 5 | 175, rows 5–8 |
| `armor-body` | 228, rows 5–6 | 227–239 at row 7; approach 226 at row 8 | 228–239 at row 4 | 239, rows 4–7 |

For each gated row, the usable chamber begins one column after the gate and ends one column before the back wall. The gate-front column contains ceiling, the two barrier rows, and support; it has no separate lower or upper opening. Outside the approach, keep main-route headroom at least 32 pixels. Return goes through the opened gate and the declared approach; there is no reverse entrance through the back wall, underside, or ceiling.

Each secret is off the compulsory route. Its visible clue works without the helmet. The enclosure must seal every entrance except the named gate/opening: an overhead route, a platform reaching behind it, or a lower tunnel back into the chamber would invalidate the requirement. Opened gates permit the reverse journey; no collectible needs a death warp to leave.

### Heart — `heart-earth`

Heart `(168, 7)` rests on row 8. Start the detour at 160 on floor 11; take off from 161 onto the floating floor 8 shelf 162–163, a 48-pixel optional full jump with a wall-kickable shelf edge. The sediment barrier at 164 blocks free passage rows 6–7; floor 8 remains solid, ceiling 5 and the enclosing wall prevent an overhead bypass. A translucent dripping seam reveals the heart silhouette. Tidal Burst washes this specific marked barrier open. Chamber 165–174 has continuous floor 8. Return through 164 and drop from the left edge of 162 onto clear main floor 161; walk back to 160. The main floor beneath remains continuous and never depends on opening the gate.

### Body armor — `armor-body`

Place capsule `(232, 6)` on row 7 in the sealed slag vault. Entrance 224 remains at main floor 11. Take off from 225 to a floating floor 8 shelf 226, a 48-pixel optional full jump; its edge permits a wall kick. Step 16 pixels up onto floor 7 at 227, immediately before the gate. The gate at 228 occupies free rows 5–6 with ceiling 4; the floor is not part of its hit rectangle. Orange heat fissures distinguish the marked seal. Blaze Arc fireball or ground flames hitting the seal melt it for the loaded stage. The projectile approach shelf is grounded, so flames can reach its passage. Chamber 229–238 is enclosed; return through 228, descend to shelf 226, and drop onto main floor 225 before walking to 224. Reduced-damage behavior follows the shared upgrade specification and never protects against instant-death pits.

A heart grants permanent +2 max HP and heals 2, with the eight-heart campaign cap 44. Collecting unique content immediately persists its stable ID; a second contact, checkpoint death, exit/re-entry, or browser reload cannot award it again. Suppress collected item spawns without converting their chamber into compulsory progression. Stage reload may close the gate, but cannot recreate the item.

## Seismic Rhino encounter

The flat arena begins at world x 4864. Its movement limits follow `ROOM()`: left 4880, right 5104, floor 176, top 32. Use ordinary boss entry, full 28-HP intro, death/victory, and weapon acquisition sequencing. Contact damage is 4; damaging encounter projectiles/fields are 3. Patrol/clamp hitboxes within bounds; no attack creates an instant-death terrain tile. Unless the attack says otherwise, shots launch from the boss center, have an 8×8 damage rectangle, ignore ordinary terrain until reaching room bounds, and expire at their stated lifetime. Blade variants use 12×6 rectangles, ground waves 12×12, and floor fountains a 12-pixel width spanning y 32–176. Warning shapes show these same lanes. A direction lock at equal player/boss x retains the current facing.

Select attacks through a shuffled three-entry bag, never repeating the previous bag's last attack as the next bag's first. All warnings retain full duration at low HP. Generic exposed recovery is 36 ticks, or 24 only while HP<14; table-specific 48-tick charge/roll recovery overrides it. During recovery accept Buster hits and face Giga without firing another attack. A warning's captured aim never tracks later movement unless the table explicitly captures a new launch aim.

| Attack | Warning / aim lock | Active behavior / duration | Safe response |
| --- | --- | --- | --- |
| Horn charge | 32-tick horn flare; direction locked at its start. | 70 active ticks at 3 px/tick or until wall contact; stop immediately at a bound. Exposed recovery is 48 ticks at every HP. | Jump over the ground body, then attack the exposed rear/side without a directional damage requirement. |
| Seismic stomp | 30-tick crouch; fixed vertical jump, no aim tracking. | 80 active ticks; launch vy−5, land on floor 176 and emit two opposite ground waves at 2.4, life 60. | Jump the visible floor waves; arena terrain is continuous and has no spike punishment. |
| Rockfall | 30-tick ceiling warning; fixed positions arena-origin +48,+128,+208, no tracking. | 90 active ticks; release at 0/20/40, speed 3, life 50. Spawn 12×12 rocks centered at y 40; remove on floor impact. Below 14 add position +88 at tick 60 and extend active to 110. | Move to an unmarked lane. The added rock has a full warning and distinct marker before release. |

Rhino has a 32×34 body supported on the arena floor. Its horn charge is damageable; there is no permanent shell or directional armor guard. Tidal Burst hits from standing height; Blaze Arc and floor flames overlap the lower body during every warning/recovery. Weaknesses **Tidal Burst and Blaze Arc** are equal. The low-HP change only adds the explicitly warned fourth rock and shortens generic recovery; charge exposure remains 48. Reward: **Quake Driver**.

Buster boss damage is pellet 1, first charge 2, full charge 3; the arms upgrade raises full charge to 4. Nonweak specials deal 1. **Tidal Burst and Blaze Arc** each deal 4 with the same 30-tick invulnerability/stun; neither is a secondary weakness. Evaluate guards first. A weakness interruption cancels the current attack state and any owned persistent field/pods, then resumes recovery; existing launched ordinary projectiles keep their bounded lifetime. Death/exit/retry clears all encounter-owned actors and projectiles. Do not let a lingering field inherit traversal-record pause/reset rules.

The reward weapon uses a 28-energy pool: **3 energy per cast; at most 1 active pod/wave**. Its exact projectile and gate interaction behavior comes from the shared weapons contract. No enemy/terrain gate here unlocks the stage's boss or consumes an armor part. Defeating an already-cleared boss grants no duplicate weapon or upgrade.

## Recovery, replay, and saves

On checkpoint death, preserve acquired hearts/armor/tanks, current special ammo, and acquired unique-ID flags. Restore full derived max HP and Buster selection, reset transient enemies/projectiles, reset traversal records safely, and respawn at the latest checkpoint; Giga's death during a boss encounter returns to the door checkpoint. Keep the stage's opened marked gates for this loaded-map retry. Do not refill tank contents as a side effect of death.

Exiting/re-entering this stage reloads its map and clears traversal checkpoints, restores ordinary stage-start weapon energy, and suppresses previously acquired uniques. Tank contents stay carried and do not automatically refill. Continue follows campaign flags rather than saving Giga's exact position. A clear records `rhino`, writes progress, and shows the weapon reward; collection itself must already have saved the unique flags, even if Giga exits or dies before the boss. Cleared missions remain replayable for missed secrets.

## Generated presentation

Generate stratified ochre stone, amber hazard lamps, rail silhouettes, static ore piles, and dust restricted to backgrounds. Conveyors need visible tread direction; crusher shadows are high contrast against terrain. Rhino poses: entry, idle, horn flare, charge, crouch, airborne stomp, landing, rock command, weakness stun, death. Stage music combines low synth pulses with metallic syncopation over eight bars; piston warning and impact use distinct short tones.

Use the canonical eight-bar `earth` song at 144 BPM; its exact chord sequence and loop requirements belong to the [shared music specification](../gameplay/interface-and-presentation.md#music-and-sound-specification).

Preserve logical resolution, pixel-aligned anchors, classic-script dependency order, and existing synthesized audio APIs. This specification requires no external art, music download, dependency, or camera change. Enemy palette variants must keep their hitbox and spawn-anchor contracts.

## Acceptance and review

Complete the main route with Buster and initial movement, waiting through every piston. Verify nonblocking damage, conveyors at walls, aerial drift removal, and gap run-up. Test both seal trajectories from their entrance shelves, chamber bypass attempts, and reverse returns. Defeat Rhino with Buster and both weaknesses; verify each delayed rock marker, unchanged 48-tick charge exposure, and cleanup after stun/death.

Attempt each gated secret from the reverse side, above its ceiling, and below its support using full jumps, repeated wall kicks, nearby platforms, and acquired Boots. No base or armored route may enter without its required gate. Confirm returning through the gate reaches visible safe floor. For ungated shelves, alternative entry is allowed but the back wall must preserve the mandatory lower corridor. Inspect the two clear exit columns of both floor 12 tank-room dips before their rise back to floor 11.

Also inspect joins at every 16-column boundary, actual item bottom anchors, actor feet on support, gate projectile rectangles, and map width/row count. Exercise pause during warning/active/recovery, checkpoint retry at both markers, door death, stage exit, replay, save/reload after collection, and completed-stage rewards. Verify unique content remains collected while optional gate geometry can reset. Run JavaScript syntax checks only when implementation exists, then browser playthrough/console checks from [workflow](../../../WORKFLOW.md); documentation review alone does not demonstrate gameplay completion.
