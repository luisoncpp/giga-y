# Tidal Aqueduct — Tidal Manta

> **Superseded (2026-10-07):** the stage layout is now the [redesign page](07-tidal-aqueduct-redesign.md), implemented; this page remains the source of the Manta encounter contract (implemented as `Manta` in `src/bosses2.ts`, in the bottom-band arena).
>
> **Rework note (2026-10-05):** `heart-water` (Quake drain cap) uses a gated chamber and screen 6's Tidal steam-valve control is a weapon-only switch. Candidates: Cryo freezes water jets into climbable pillars and caps steam vents; Hive punctures pressure bladders; Gale cuts drawbridge ropes. Weapon-coded doors are being removed; follow the [obstacles and upgrades rework](../gameplay/obstacles-and-upgrades-rework.md). Gate tables, sealed-chamber rules and gate acceptance checks below are superseded.
>
> **Hazards (2026-10-05):** signature hazard is water volumes with floaty physics (no swimming); steam becomes updrafts; see the [hazards rework](../gameplay/hazards-rework.md). Piston/steam/thorn/fan timings below are superseded.

**Status: proposed implementation specification; no gameplay change is implemented by this document.** This is one of eight independently selectable master missions after Highway Ruins. The stage ID is `water`, the boss registry/progress key is `manta`, and theme/music key is `water`. Clearing it grants **Tidal Burst**. It has 320 columns and 14 rows, or twenty 16-tile screens: 304 traversal columns plus the 16-column arena. The horizontal camera remains 256×224 with `G.camy = 0`.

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

Five four-screen acts: **dry spillway; pump decks; reservoir catwalks; pressure tunnels; intake-control approach**. `Walker/Drone/Turret/Hopper/Roller/Icicle` refer to existing spawn classes. Rectangle bounds stated as tile columns/rows include those cells; attach records to global columns by adding the screen origin.

| Screen / global columns | Profile | Encounters, hazards, route beat |
| --- | --- | --- |
| 1 / 0–15 | F | Start `(2, 10)`; Walker `(12, 10)`; decorative water below opaque solid floor. |
| 2 / 16–31 | S | Hopper `(11, 9)`; dry row-9 pump shelves. |
| 3 / 32–47 | F | Steam columns 7–8 rows 7–10 delay 0; no enemy; three-column waiting pocket. |
| 4 / 48–63 | G3 | Drone `(13, 5)` after the landing; water is decorative outside the actual pit. |
| 5 / 64–79 | F | Health-tank inlet columns 66–77. Main floor drops to row 12 at local 2–13 and returns to row 11 at 14–15; no enemy occupies the dip or its exit. |
| 6 / 80–95 | F | Steam columns 3–4/10–11 rows 7–10 delays 0/90; Turret `(14, 10)`. |
| 7 / 96–111 | F | Checkpoint `(96, 10)`, large health `(99, 10)`; safe uninterrupted deck. |
| 8 / 112–127 | U | Roller `(12, 9)`; small energy `(121, 9)` on the raised pump floor. |
| 9 / 128–143 | G3 | Drone `(13, 5)`; optional horizontal platform top 144, center anchors local 4/12. |
| 10 / 144–159 | S | Drone `(13, 5)` beyond steps; no steam or moving landing. |
| 11 / 160–175 | F | Steam columns 3–4/10–11 rows 7–10 delays 0/90; Hopper `(14, 10)`. |
| 12 / 176–191 | F | Heart enclosure columns 178–191; enemy-free optional heart approach and unobstructed main-floor pass. |
| 13 / 192–207 | G3 | Drone `(13, 5)` beyond landing; static dry takeoff. |
| 14 / 208–223 | F | Checkpoint `(208, 10)`, large health `(211, 10)`; four safe columns. |
| 15 / 224–239 | F | Steam columns 3–4/10–11 rows 7–10 delays 0/90; Turret `(14, 10)`. |
| 16 / 240–255 | S | Walker `(11, 9)` then Roller `(14, 10)`; no pressure zones. |
| 17 / 256–271 | G5 | Clear dash gap and four-column run-up; no steam, drone, or forced platform. |
| 18 / 272–287 | F | Steam columns 6–7 rows 7–10 delay 0; Hopper `(13, 10)` after neutral floor. |
| 19 / 288–303 | F | Large health `(292, 10)`, energy `(295, 10)`; dry approach without machinery. |
| 20 / 304–319 | Arena | Door `(304, 8..10)`, Manta `(315, 10)`; dry standard arena at y 176. |

No additional enemy may occupy a checkpoint's first four columns, a first-demo waiting pocket, or the screen 19 recovery corridor. Health/energy listed there are ordinary map pickups, distinct from unique upgrades and tanks. Enemy markers return according to normal spawn rules; persistent collectible flags suppress unique pickups on replay.

## Signature mechanics

Steam is a world-record damage zone with a **180-tick cycle: 45 warning, 45 active, 90 off**. Bubbles, a bright nozzle, and rising pressure lines precede a 3-damage jet. Steam never changes tile solidity or imparts velocity. Every mandatory nozzle has three clear waiting columns outside its rectangle. Tidal Burst disables only explicitly marked leak-valve records, never arbitrary hazards or terrain; the stage remains beatable without it. Only screen 6's first jet has an optional Tidal leak control: target gimmick `water-s 6-steam 1`, nonsolid controller `water-s 6-valve 1`, interaction rectangle global `(83,9,1,2)` in tile cells. This rectangle covers the standing muzzle line without adding `T_GATE` cells to the mandatory route. A matching Tidal projectile disables that jet for the loaded map and can continue; other shots do not activate it. Follow the [world control-record contract](../gameplay/world-mechanics.md#dynamic-weapon-gates) for the controller-to-gimmick relationship. All other jets retain their declared timed behavior.

The screen 9 optional platform uses a 240-tick cycle, 45 wait/75 travel/45 wait/75 return, horizontal centers 64 and 192 pixels from screen origin at top 144. Its 128-pixel travel is within the shared limit. The gap itself remains ordinarily jumpable.

For all listed world records, `delay` is a nonnegative first-cycle start delay, not a raw phase jump into an active hazard. Start with the shared 60-tick safe retry grace, then wait the listed delay and run the complete cycle from its safe first phase. Preserve configured delays between records. Advance cycle clocks only in `G.phase === 'play'` while Nova is alive; death recovery, pause, menus, boss-door transit, and boss encounters freeze traversal records. Checkpoint retry restores each record to its safe origin and repeats warning timing. Platforms begin at their first anchor. Gate-open state lasts for the current loaded map, while collectible acquisition is persisted separately.

## Optional secrets and return routes

### Exact enclosure geometry

All spans below are inclusive **global** tile columns. Supports and ceilings are single solid tile layers, not downward-filled terrain. Gate rectangles are exactly one column wide and the two stated free rows high; those cells start empty in static chunks and receive only the dynamic barrier. The ceiling starts at the gate column, closes the chamber overhead, and joins the back wall. Each back wall ends at its support row; no wall extends into the lower mandatory corridor.

| Secret | Gate column / free rows | Support layer, including approach | Ceiling layer | Back wall column / rows |
| --- | --- | --- | --- | --- |
| `tank-health-2` (ungated) | None; open shelf entrance | 68–75 at row 9 | None; open above shelf | 75, rows 6–9 |
| `heart-water` | 180, rows 6–7 | 178–191 at row 8 | 180–191 at row 5 | 191, rows 5–8 |

For each gated row, the usable chamber begins one column after the gate and ends one column before the back wall. The gate-front column contains ceiling, the two barrier rows, and support; it has no separate lower or upper opening. Outside the approach, keep main-route headroom at least 32 pixels. Return goes through the opened gate and the declared approach; there is no reverse entrance through the back wall, underside, or ceiling.

Each secret is off the compulsory route. Its visible clue works without the helmet. The enclosure must seal every entrance except the named gate/opening: an overhead route, a platform reaching behind it, or a lower tunnel back into the chamber would invalidate the requirement. Opened gates permit the reverse journey; no collectible needs a death warp to leave.

### Health tank — `tank-health-2`

Place the empty reusable tank at `(72, 8)`, on row 9. Entrance column 66 features a broken railing and painted ladder motif. The main floor dips 16 pixels to row 12 beneath columns 66–77, preserving 32 pixels below the row 9 shelf. From floor 11 at 65, jump 32 pixels onto the shelf at 68; the support shelf extends through 75, with usable floor 68–74 and the back wall at 75. A wall-kickable left shelf edge offers an alternative. The required route passes under the inlet and returns to floor 11 at 78. Put its back wall at column 75, rows 6–9. Leave columns 76–77 free of overhead support/ceiling so Nova can leave the lowered corridor before jumping 16 pixels onto the exit floor at 78. The open shelf entrance and open top are intentional because this tank is ungated. It has no weapon gate or damage actor. Walk back along the shelf and drop onto clear floor 12 at 66, then step 16 pixels back up at 65. The tank's capacity equals current max HP; finding it does not fill it or heal Nova.

### Heart — `heart-water`

Heart `(184, 7)` rests on floor 8. Entrance 176 leads to takeoff 177 and a floating floor 8 shelf 178–179, a 48-pixel optional full jump; the shelf side permits a wall kick. The fractured drain-cap gate at 180 blocks free passage rows 6–7; floor 8 and ceiling 5 stay solid. A crack, drip, and red reflection advertise the secret. The grounded approach shelf at 179 shares floor 8 with the gate so Quake Driver's pod or transformed floor wave can strike the cap. Accept either state of weapon slot 5; gate processing precedes side-wall termination, and the passage rectangle includes the wave's height. Gate opening removes only the cap. Chamber 181–190 has continuous floor 8 and sealed edges. Return through 180 and drop from shelf 178 onto main floor 177; walk back to 176. Neither the heart nor the exit is underwater.

A heart grants permanent +2 max HP and heals 2, with the eight-heart campaign cap 44. Collecting unique content immediately persists its stable ID; a second contact, checkpoint death, exit/re-entry, or browser reload cannot award it again. Suppress collected item spawns without converting their chamber into compulsory progression. Stage reload may close the gate, but cannot recreate the item.

## Tidal Manta encounter

The flat arena begins at world x 4864. Its movement limits follow `ROOM()`: left 4880, right 5104, floor 176, top 32. Use ordinary boss entry, full 28-HP intro, death/victory, and weapon acquisition sequencing. Contact damage is 4; damaging encounter projectiles/fields are 3. Patrol/clamp hitboxes within bounds; no attack creates an instant-death terrain tile. Unless the attack says otherwise, shots launch from the boss center, have an 8×8 damage rectangle, ignore ordinary terrain until reaching room bounds, and expire at their stated lifetime. Blade variants use 12×6 rectangles, ground waves 12×12, and floor fountains a 12-pixel width spanning y 32–176. Warning shapes show these same lanes. A direction lock at equal player/boss x retains the current facing.

Select attacks through a shuffled three-entry bag, never repeating the previous bag's last attack as the next bag's first. All warnings retain full duration at low HP. Generic exposed recovery is 36 ticks, or 24 only while HP<14; table-specific 48-tick charge/roll recovery overrides it. During recovery accept Buster hits and face Nova without firing another attack. A warning's captured aim never tracks later movement unless the table explicitly captures a new launch aim.

| Attack | Warning / aim lock | Active behavior / duration | Safe response |
| --- | --- | --- | --- |
| Pressure blades | 30-tick fin flare; capture aim at release. | 45 active ticks; three blades at 2.3 px/tick, ±20 degrees around aim, life 90. Below 14 HP launch a second volley at tick 20 with a visible fin pulse. | Leave the captured sector; change position after the second pulse rather than following the boss. |
| Low sweep | 30-tick shadow line at center y 148; direction locked at start. | 74 active ticks, horizontal speed 3; clamp at wall, finish with floor-supported recovery. | Jump over the line and shoot during low recovery. |
| Fountain burst | 30-tick floor markers; captured x clamped to arena center±64, plus two marks 48 pixels away. | 36 active ticks; three 12-pixel-wide vertical jets, each 3 damage, no hard collision. | Move to an unmarked lane during warning; the marked pattern leaves at least 48 pixels of clear floor. |

Use a 28×22 body, hover center y 124, and grounded recovery center y 165. Buster jump shots overlap the hover body; standing shots overlap recovery. Gale Cutter can hit both positions; Cryo Shield can be launched horizontally after a short jump or touch during the low sweep. Weaknesses are **Gale Cutter and Cryo Shield**, each with the common equal damage/stun. Boss fountains are timed encounter actors, separate from the traversal-cycle clock. Reward: **Tidal Burst**.

Buster boss damage is pellet 1, first charge 2, full charge 3; the arms upgrade raises full charge to 4. Nonweak specials deal 1. **Gale Cutter and Cryo Shield** each deal 4 with the same 30-tick invulnerability/stun; neither is a secondary weakness. Evaluate guards first. A weakness interruption cancels the current attack state and any owned persistent field/pods, then resumes recovery; existing launched ordinary projectiles keep their bounded lifetime. Death/exit/retry clears all encounter-owned actors and projectiles. Do not let a lingering field inherit traversal-record pause/reset rules.

The reward weapon uses a 28-energy pool: **2 energy per cast; at most 2 active waves**. Its exact projectile and gate interaction behavior comes from the shared weapons contract. No enemy/terrain gate here unlocks the stage's boss or consumes an armor part. Defeating an already-cleared boss grants no duplicate weapon or upgrade.

## Recovery, replay, and saves

On checkpoint death, preserve acquired hearts/armor/tanks, current special ammo, and acquired unique-ID flags. Restore full derived max HP and Buster selection, reset transient enemies/projectiles, reset traversal records safely, and respawn at the latest checkpoint; Nova's death during a boss encounter returns to the door checkpoint. Keep the stage's opened marked gates for this loaded-map retry. Do not refill tank contents as a side effect of death.

Exiting/re-entering this stage reloads its map and clears traversal checkpoints, restores ordinary stage-start weapon energy, and suppresses previously acquired uniques. Tank contents stay carried and do not automatically refill. Continue follows campaign flags rather than saving Nova's exact position. A clear records `manta`, writes progress, and shows the weapon reward; collection itself must already have saved the unique flags, even if Nova exits or dies before the boss. Cleared missions remain replayable for missed secrets.

## Generated presentation

Generate teal concrete, glass reservoirs, white foam below walkways, warm service lights, and layered pipe silhouettes. Foreground water must not conceal pit boundaries. Manta poses include entry, hover, fin warning, blade release, sweep, fountain command, low recovery, stun, death. Music uses rippling broken chords above a restrained bass pulse; warning hiss remains distinct from splash impacts.

Use the canonical eight-bar `water` song at 142 BPM; its exact chord sequence and loop requirements belong to the [shared music specification](../gameplay/interface-and-presentation.md#music-and-sound-specification).

Preserve logical resolution, pixel-aligned anchors, classic-script dependency order, and existing synthesized audio APIs. This specification requires no external art, music download, dependency, or camera change. Enemy palette variants must keep their hitbox and spawn-anchor contracts.

## Acceptance and review

Verify every floor is dry and swimming logic is absent. Complete with base movement, including screen 9 without riding the optional platform. Test tank collection empty, overflow filling, pause use, and persistence through death/exit/reload. Fire Quake Driver from the actual drain shelf, test enclosure bypass, and return safely. Defeat Manta with Buster and each weakness; inspect fountain clearance and both low-HP volley telegraphs.

Attempt each gated secret from the reverse side, above its ceiling, and below its support using full jumps, repeated wall kicks, nearby platforms, and acquired Boots. No base or armored route may enter without its required gate. Confirm returning through the gate reaches visible safe floor. For ungated shelves, alternative entry is allowed but the back wall must preserve the mandatory lower corridor. Inspect the two clear exit columns of both floor 12 tank-room dips before their rise back to floor 11.

Also inspect joins at every 16-column boundary, actual item bottom anchors, actor feet on support, gate projectile rectangles, and map width/row count. Exercise pause during warning/active/recovery, checkpoint retry at both markers, door death, stage exit, replay, save/reload after collection, and completed-stage rewards. Verify unique content remains collected while optional gate geometry can reset. Run JavaScript syntax checks only when implementation exists, then browser playthrough/console checks from [workflow](../../../WORKFLOW.md); documentation review alone does not demonstrate gameplay completion.
