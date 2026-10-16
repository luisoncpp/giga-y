# Jackpot Orbit — Graviton Beetle

> **Rework note (2026-10-05):** `heart-gravity` (Spark socket) and `tank-ammo` (Hive mesh) use gated sealed chambers. Candidates: loose magnetic crates the Gravity field pulls into a gap, and unpowered lifts Spark switches on. Weapon-coded doors are being removed; follow the [obstacles and upgrades rework](../gameplay/obstacles-and-upgrades-rework.md). Gate tables, sealed-chamber rules and gate acceptance checks below are superseded.
>
> **Hazards (2026-10-05):** signature hazard is gravity wells and low-gravity bays; see the [hazards rework](../gameplay/hazards-rework.md). Piston/steam/thorn/fan timings below are superseded.

> **Theme (2026-10-07):** the user chose a casino theme for this stage; see [Casino theme](#casino-theme-2026-10-07). It replaces the presentation under *Generated presentation*. The layout is not redesigned yet; the route below still follows the original manifest.

**Status: proposed implementation specification; no gameplay change is implemented by this document.** This is one of eight independently selectable master missions after Highway Ruins. The stage ID is `gravity`, the boss registry/progress key is `beetle`, and theme/music key is `gravity`. Clearing it grants **Gravity Anchor**. It has 320 columns and 14 rows, or twenty 16-tile screens: 304 traversal columns plus the 16-column arena. The horizontal camera remains 256×224 with `G.camy = 0`.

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

Five four-screen acts: **docking rails; magnetic freight deck; alignment chambers; exterior array walkways; gravity-regulator approach**. `Walker/Drone/Turret/Hopper/Roller/Icicle` refer to existing spawn classes. Rectangle bounds stated as tile columns/rows include those cells; attach records to global columns by adding the screen origin.

| Screen / global columns | Profile | Encounters, hazards, route beat |
| --- | --- | --- |
| 1 / 0–15 | F | Start `(2, 10)`; Walker `(12, 10)`; stable docking rail. |
| 2 / 16–31 | S | Hopper `(11, 9)`; two 32-pixel freight rises. |
| 3 / 32–47 | F | Polarity platform top 144, local center anchors 4/8; continuous lower floor; no enemy. |
| 4 / 48–63 | G3 | Optional platform top 144 anchors 4/12; Drone `(13, 5)` beyond landing. |
| 5 / 64–79 | F | Forward conveyor columns 3–10; Walker `(13, 10)`; neutral end. |
| 6 / 80–95 | U | Turret `(12, 9)`; static raised firing position. |
| 7 / 96–111 | F | Checkpoint `(96, 10)`, large health `(99, 10)`; no moving support under checkpoint. |
| 8 / 112–127 | F | Optional horizontal platform top 144 anchors 4/8; Roller `(14, 10)` below. |
| 9 / 128–143 | F | Heart chamber columns 130–142; Walker `(14, 10)` on main floor. |
| 10 / 144–159 | G3 | Static takeoff and landing; no enemy or conveyor. |
| 11 / 160–175 | F | Vertical platform at local 7, top anchors 160/128; wall-kick face local 10; Drone `(14, 5)`. |
| 12 / 176–191 | S | Turret `(12, 9)`; optional upper landing reached by previous lift but main stairs stay base-safe. |
| 13 / 192–207 | G3 | Drone `(13, 5)` beyond landing; strong exterior edge lighting. |
| 14 / 208–223 | F | Checkpoint `(208, 10)`, large health `(211, 10)`; four safe departure columns. |
| 15 / 224–239 | F | Reverse conveyor columns 3–9; Hopper `(13, 10)` after neutral exit. |
| 16 / 240–255 | F | Ammo locker columns 242–254. Main floor drops to row 12 at local 2–14 and returns to row 11 at 15; no enemy occupies the dip or exit. |
| 17 / 256–271 | G5 | Four-column dash run-up; optional platform top 144 anchors 4/12; no enemy. |
| 18 / 272–287 | F | Optional platform top 144 anchors 3/7; Turret `(13, 10)` after neutral dismount. |
| 19 / 288–303 | F | Large health `(292, 10)`, energy `(295, 10)`; no magnets or moving support. |
| 20 / 304–319 | Arena | Door `(304, 8..10)`, Beetle `(315, 10)`; shared floor 176 and room bounds. |

No additional enemy may occupy a checkpoint's first four columns, a first-demo waiting pocket, or the screen 19 recovery corridor. Health/energy listed there are ordinary map pickups, distinct from unique upgrades and tanks. Enemy markers return according to normal spawn rules; persistent collectible flags suppress unique pickups on replay.

## Signature mechanics

Polarity platforms use the shared **240-tick cycle: 45 anchored wait/warning, 75 outbound travel, 45 wait/warning, 75 return**. Horizontal anchor differences are 64 or 128 pixels; the screen 11 vertical difference is 32. This fits limits 128 horizontal/96 vertical. At top 144 they sit 32 pixels above the row 11 floor, within base jump reach. Store anchors/top positions explicitly; sprite origin does not substitute for collision top. One-way supports and player carrying follow existing platform physics. Direction arrows are visible throughout both 45-tick waits. The clock is a world-record traversal clock, not a resettable on-camera enemy timer. Conveyors add grounded ±0.5 pixels/tick, with neutral exits. There is no stagewide gravity change, inverted control, ceiling walking, or magnetic damage from decorative rails.

For all listed world records, `delay` is a nonnegative first-cycle start delay, not a raw phase jump into an active hazard. Start with the shared 60-tick safe retry grace, then wait the listed delay and run the complete cycle from its safe first phase. Preserve configured delays between records. Advance cycle clocks only in `G.phase === 'play'` while Giga is alive; death recovery, pause, menus, boss-door transit, and boss encounters freeze traversal records. Checkpoint retry restores each record to its safe origin and repeats warning timing. Platforms begin at their first anchor. Gate-open state lasts for the current loaded map, while collectible acquisition is persisted separately.

## Optional secrets and return routes

### Exact enclosure geometry

All spans below are inclusive **global** tile columns. Supports and ceilings are single solid tile layers, not downward-filled terrain. Gate rectangles are exactly one column wide and the two stated free rows high; those cells start empty in static chunks and receive only the dynamic barrier. The ceiling starts at the gate column, closes the chamber overhead, and joins the back wall. Each back wall ends at its support row; no wall extends into the lower mandatory corridor.

| Secret | Gate column / free rows | Support layer, including approach | Ceiling layer | Back wall column / rows |
| --- | --- | --- | --- | --- |
| `heart-gravity` | 132, rows 6–7 | 130–143 at row 8 | 132–143 at row 5 | 143, rows 5–8 |
| `tank-ammo` | 244, rows 7–8 | 242–252 at row 9 | 244–252 at row 6 | 252, rows 6–9 |

For each gated row, the usable chamber begins one column after the gate and ends one column before the back wall. The gate-front column contains ceiling, the two barrier rows, and support; it has no separate lower or upper opening. Outside the approach, keep main-route headroom at least 32 pixels. Return goes through the opened gate and the declared approach; there is no reverse entrance through the back wall, underside, or ceiling.

Each secret is off the compulsory route. Its visible clue works without the helmet. The enclosure must seal every entrance except the named gate/opening: an overhead route, a platform reaching behind it, or a lower tunnel back into the chamber would invalidate the requirement. Opened gates permit the reverse journey; no collectible needs a death warp to leave.

### Heart — `heart-gravity`

Heart `(136, 7)` rests on floor 8. Entrance 128 leads to takeoff 129 and a floating floor 8 approach shelf 130–131, a 48-pixel optional full jump with a wall-kickable left edge. Gate 132 blocks free rows 6–7, ceiling 5, floor 8; a transparent grate shows the heart. The blue socket is mounted beside the opening but its projectile acceptance rectangle aligns with the free passage. Spark Seeker striking it opens the marked grate for the loaded stage. Chamber 133–142 is enclosed, preventing entry from screen 8's platform. Return through 132, drop from shelf 130 onto main floor 129, and walk back to 128. Homing must not target the controller automatically as an ordinary enemy; deliberate fire from the approach is sufficient.

### Ammo tank — `tank-ammo`

Place the empty 28-capacity reusable tank at `(248, 8)`, supported by row 9. Entrance 240 remains at row 11. Jump 32 pixels from 241 onto the shelf 242–243. Under the locker, main floor dips to row 12 through columns 242–254, leaving 32 pixels below its floor 9; the mandatory route passes underneath and steps back to floor 11 at 255. The mesh gate at 244 blocks free rows 7–8, with ceiling 6 and floor 9. Visible punctures and a green equipment lamp identify the marked mesh. Hive Needle penetrates/removes it; ordinary Buster shots cannot. Usable chamber 245–251 has continuous floor 9, ceiling 6, and back wall 252, rows 6–9. Its support ends at 252. Leave 253–254 free of overhead tiles so Giga clears the locker before jumping 16 pixels to floor 11 at 255; the required floor 12 dip still spans 242–254. Return through 244 and drop left from 242 onto main floor 241, then walk to 240. The container targets the selected unlocked special when used and never supplies Buster ammo.

A heart grants permanent +2 max HP and heals 2, with the eight-heart campaign cap 44. Collecting unique content immediately persists its stable ID; a second contact, checkpoint death, exit/re-entry, or browser reload cannot award it again. Suppress collected item spawns without converting their chamber into compulsory progression. Stage reload may close the gate, but cannot recreate the item.

## Graviton Beetle encounter

The flat arena begins at world x 4864. Its movement limits follow `ROOM()`: left 4880, right 5104, floor 176, top 32. Use ordinary boss entry, full 28-HP intro, death/victory, and weapon acquisition sequencing. Contact damage is 4; damaging encounter projectiles/fields are 3. Patrol/clamp hitboxes within bounds; no attack creates an instant-death terrain tile. Unless the attack says otherwise, shots launch from the boss center, have an 8×8 damage rectangle, ignore ordinary terrain until reaching room bounds, and expire at their stated lifetime. Blade variants use 12×6 rectangles, ground waves 12×12, and floor fountains a 12-pixel width spanning y 32–176. Warning shapes show these same lanes. A direction lock at equal player/boss x retains the current facing.

Select attacks through a shuffled three-entry bag, never repeating the previous bag's last attack as the next bag's first. All warnings retain full duration at low HP. Generic exposed recovery is 36 ticks, or 24 only while HP<14; table-specific 48-tick charge/roll recovery overrides it. During recovery accept Buster hits and face Giga without firing another attack. A warning's captured aim never tracks later movement unless the table explicitly captures a new launch aim.

| Attack | Warning / aim lock | Active behavior / duration | Safe response |
| --- | --- | --- | --- |
| Shell roll | 30-tick shell glow; direction locked at warning start. | 70 active ticks at 3 px/tick or until a bound; guard only while actually rolling. Floor-supported exposed recovery 48 at all HP. | Jump over the body; attack during warning or the full exposed recovery. |
| Orbit bolts | 30-tick antenna flare; each launch independently captures aim, with a visible pulse. | 60 active ticks; two bolts at ticks 0/20, speed 2.3, life 75. Below 14 add tick 40 bolt with a pulse. | Move after each pulse; do not assume the second shot shares the first aim. |
| Gravity patch | 30-tick floor-circle warning; center locks to Giga's captured x, clamped 40 pixels inside room bounds. | 60 active ticks; radius 40 halves commanded horizontal movement only. Two horizontal speed 2 shots at ticks 15/35, life 60. | Leave the fixed circle during warning. Clear opposite-side floor remains outside the patch; vertical movement is unchanged. |

Beetle is a 30×26 floor-supported boss, center y 163. Both **Quake Driver and Tidal Burst** hit the body from standing on floor 176. Quake's pod must reach the floor, transition to a wave, and overlap the lower body; test its actual hitbox against the shell guard. Guard checks precede weakness damage: both are blocked while rolling and accepted during warning/recovery. No weakness bypasses guard. Generic recovery shortens below 14; the 48-tick roll exposure does not. Reward: **Gravity Anchor**.

Buster boss damage is pellet 1, first charge 2, full charge 3; the arms upgrade raises full charge to 4. Nonweak specials deal 1. **Quake Driver and Tidal Burst** each deal 4 with the same 30-tick invulnerability/stun; neither is a secondary weakness. Evaluate guards first. A weakness interruption cancels the current attack state and any owned persistent field/pods, then resumes recovery; existing launched ordinary projectiles keep their bounded lifetime. Death/exit/retry clears all encounter-owned actors and projectiles. Do not let a lingering field inherit traversal-record pause/reset rules.

The reward weapon uses a 28-energy pool: **4 energy per cast; at most 1 active orb/field**. Its exact projectile and gate interaction behavior comes from the shared weapons contract. No enemy/terrain gate here unlocks the stage's boss or consumes an armor part. Defeating an already-cleared boss grants no duplicate weapon or upgrade.

## Recovery, replay, and saves

On checkpoint death, preserve acquired hearts/armor/tanks, current special ammo, and acquired unique-ID flags. Restore full derived max HP and Buster selection, reset transient enemies/projectiles, reset traversal records safely, and respawn at the latest checkpoint; Giga's death during a boss encounter returns to the door checkpoint. Keep the stage's opened marked gates for this loaded-map retry. Do not refill tank contents as a side effect of death.

Exiting/re-entering this stage reloads its map and clears traversal checkpoints, restores ordinary stage-start weapon energy, and suppresses previously acquired uniques. Tank contents stay carried and do not automatically refill. Continue follows campaign flags rather than saving Giga's exact position. A clear records `beetle`, writes progress, and shows the weapon reward; collection itself must already have saved the unique flags, even if Giga exits or dies before the boss. Cleared missions remain replayable for missed secrets.

## Casino theme (2026-10-07)

**Status: theme direction chosen by the user; layout, art and code are not started.** The array is a casino resort in orbit that Zenith has taken over: a neon Las Vegas strip built on a station, with Earth and stars behind the windows. The theme reskins existing mechanics and enemy classes only. It adds no betting, currency or chance-based rewards, and no real casino names or branding.

Identifiers stay the same: stage `gravity`, theme/music key `gravity`, boss `beetle`, reward Gravity Anchor. The display name is `JACKPOT ORBIT` (renamed from Orbital Array on 2026-10-07; `name` in the `gravity` entry of `src/levels.ts`). The page file keeps its old name so links stay valid.

### Zones

Gravity is the stage's subject, so the zones lean on things that fall, spin and roll. When the layout is redesigned, these can replace the five acts of the old manifest:

| Zone | Setting | Natural mechanic fit |
| --- | --- | --- |
| Arrival | Shuttle dock and a neon promenade under a giant marquee sign | Teach repulsor plates safely |
| Casino floor | Rows of slot machines, card tables, chandeliers, red carpet | Hologram panels, chip conveyors |
| Pachinko shafts | Tall vertical shafts lined with pins and ball chutes; the 28-row vertical layout fits here | Descending through bumpers; pit-wall secrets |
| Exterior marquee | Scaffolding behind a huge neon sign on the outer hull, open to space | Low-gravity bay, chasing bulb lights as pulse rhythm |
| High-roller vault | Gold vault corridors leading to a penthouse roulette arena | Gravity wells at full strength before the boss |

### Hazard and material skins

The behavior of each mechanic stays as written in the [hazards rework](../gameplay/hazards-rework.md); only art and sound change.

| Mechanic | Casino skin |
| --- | --- |
| Gravity well (signature) | A spinning roulette wheel set into the floor or wall that pulls Giga toward its hub; the tell is the ball rattling round the rim |
| Low-gravity bay | Zero-g lounge with drifting chips and cards as particles |
| Pulse blocks (hologram panels) | Giant holographic playing cards that flip in and out; the fade-in tell is a card turning face up |
| Bounce pad (repulsor plate) | Pinball bumper that lights and dings on contact |
| Conveyor (magnetic track) | Chip-sorting conveyor belt |
| Collapsing floor (decaying hull panel) | Stacked chip tower or card-house floor that wobbles and then scatters |
| Gravity material: magnetic crate | Steel coin cart or vault safe that the Gravity field drags into a gap |
| Spark material: unpowered machine | Dark slot machine or dead marquee lift that Spark switches on |

### Enemies

Use palette and sprite variants of existing classes, keeping their hitboxes and anchors.

| Class | Skin |
| --- | --- |
| Walker | Security bot in a waistcoat and visor |
| Drone | Ceiling camera drone (eye in the sky) |
| Turret | Slot-machine turret; its shots look like coins |
| Hopper | Dice bot |
| Roller | Rolling roulette ball or poker chip |

### Graviton Beetle

The boss becomes a gold, jewelled scarab, a nod to Egyptian-themed casinos without copying a real one. Same 30×26 body and attack table. Shell roll: it spins like a roulette ball. Orbit bolts: thrown chips. Gravity patch: a roulette-wheel circle appears on the floor. The arena is a roulette table under chandeliers, with the existing room bounds and floor.

### Palette, backdrop and music

- Palette: deep navy space, magenta and cyan neon, gold trim, felt green, crimson carpet. Neon stays in its own ramps and must not blur the boundary between solid terrain and backdrop; follow the [art direction](../../../architecture/art-direction.md) and the stage-art skill.
- Backdrop: far layer of stars with Earth below; mid layer of strip towers and marquee signs with chasing bulbs; interior back walls with slot-machine rows and drapes.
- Music: implemented 2026-10-09 (listening review pending). The 146 BPM `gravity` song was recomposed as a sixteen-bar swung casino lounge: the original F#m D A C# F#m D Bm C# A section with a seventh-coloured lead, triangle off-beat stabs and a falling chime arpeggio, then a walking-bass B section (Bm E A D G#dim C# F#m C#) ending on a jackpot chime run. Source: `gravity` in [`music.ts`](../../../../src/music.ts); see the [shared music specification](../gameplay/interface-and-presentation.md#music-and-sound-specification).

## Generated presentation

> Superseded by the [casino theme](#casino-theme-2026-10-07) for art, enemy skins and boss poses; the pose list and audio API constraints still apply.

Generate violet instrument panels, cream magnet rails, star parallax, subtle orbital machinery, and high-contrast polarity arrows. Decorative rails never imply wall-walking collision. Beetle poses: entry, idle, shell warning, roll, exposed recovery, antenna warning, bolt release, patch command, stun, death. Music uses an alternating bass figure with descending belllike phrases; platform reversal and boss patch warnings use distinguishable tones.

Use the canonical eight-bar `gravity` song at 146 BPM; its exact chord sequence and loop requirements belong to the [shared music specification](../gameplay/interface-and-presentation.md#music-and-sound-specification).

Preserve logical resolution, pixel-aligned anchors, classic-script dependency order, and existing synthesized audio APIs. This specification requires no external art, music download, dependency, or camera change. Enemy palette variants must keep their hitbox and spawn-anchor contracts.

## Acceptance and review

Complete the main route without armor or special weapons, crossing every optional-platform screen without relying on that platform. Test actual support tops, both anchored warnings, pause mid-travel, and safe anchored retries. Verify no secret entrance from another platform, Spark gate aim, Hive gate hit rectangle, and ammo tank empty acquisition/selected-special use. Defeat Beetle with Buster and each weakness; inspect guard-first behavior, floor-wave overlap, patch escape, and complete patch cleanup.

Attempt each gated secret from the reverse side, above its ceiling, and below its support using full jumps, repeated wall kicks, nearby platforms, and acquired Boots. No base or armored route may enter without its required gate. Confirm returning through the gate reaches visible safe floor. For ungated shelves, alternative entry is allowed but the back wall must preserve the mandatory lower corridor. Inspect the two clear exit columns of both floor 12 tank-room dips before their rise back to floor 11.

Also inspect joins at every 16-column boundary, actual item bottom anchors, actor feet on support, gate projectile rectangles, and map width/row count. Exercise pause during warning/active/recovery, checkpoint retry at both markers, door death, stage exit, replay, save/reload after collection, and completed-stage rewards. Verify unique content remains collected while optional gate geometry can reset. Run JavaScript syntax checks only when implementation exists, then browser playthrough/console checks from [workflow](../../../WORKFLOW.md); documentation review alone does not demonstrate gameplay completion.
