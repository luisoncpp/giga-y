# Environmental hazards rework

**Status: design decided (2026-10-05). Build steps 1–2 implemented for the Foundry (2026-10-05): push-out, crusher (`forge`), steam updraft (`force` + `steam`), 0.8 belts that carry enemies and items; see [world architecture](../../../architecture/world.md). Build step 3 is partly implemented (2026-10-05): the collapsing floor with the `road` skin (`kind: 'collapse'`), ride platforms (`mode: 'ride'`) and the city skin of the falling Icicle (hanging concrete debris); the dropper is not built. Implemented 2026-10-07 for the Seismic Quarry: the tremor-triggered falling object (`kind: 'tremor'`, skin `rockfall`, rocks, boulders and `T_RUBBLE`), the `ram` crusher skin and the `ledge` collapse skin; the shared `faller` entity flag exists but `Icicle` was not folded into it. Implemented 2026-10-07 for the Tidal Aqueduct: the physics zone with the `water` skin, the `geyser` and `current` force skins, the `sluice` crusher skin, the `raft` platform skin, the channel-current look of the conveyor and the Cryo-frozen water jet material. Cryo capping steam and steps 4 on are not implemented.** Companion to the [obstacles and upgrades rework](obstacles-and-upgrades-rework.md). It supersedes the *Gimmick contracts* in [world mechanics](world-mechanics.md) and the hazard choices in stage pages wherever they conflict. The world clock, 60-tick retry grace, `delay` rule and platform rider contract stay. The user delegated the choices below; they can be revised before implementation.

## 1. Review of the current hazards

Checked against [world.ts](../../../../src/world.ts), [levels.ts](../../../../src/levels.ts) and [enemies.ts](../../../../src/enemies.ts). Nova walks at 1.5 px/tick, and damage gives 80 ticks of invulnerability.

| Hazard | Current behavior | Problem |
| --- | --- | --- |
| Piston | 180-tick cycle (45 warn, 45 active, 90 rest); while active, a rectangle deals 3 damage. Not solid, cannot crush | A "crusher" that is a damage box. It never blocks, carries or crushes. |
| Steam | Same 180-tick cycle, same 3-damage box | Same hazard as the piston with different art. |
| Thorn | 225-tick cycle (45 warn, 60 active), same 3-damage box; the spec says it "can be crossed using ordinary invulnerability" | Same again. The design itself invites walking through. |
| Fan | 150-tick cycle; ±0.6 px/tick horizontal push, also airborne | Horizontal only (no updrafts). 0.6 is enough to annoy, not enough to shape a jump. |
| Conveyor | Always on, ±0.5 px/tick while grounded | Fine but subtle (a third of walk speed). Does not move enemies or items. |
| Metadata platform | One 240-tick cycle: dwell 45, travel 75, dwell 45, travel back 75; always 32×8 | The only platform behavior. Every lift and carrier in the campaign moves the same way. |
| Legacy `Platform` (`m`/`M` markers) | Cosine sway on its own timer | A second, older platform type that ignores the world clock. |
| Spikes, lava, pits | Instant death | Fine (classic Mega Man). Keep. |
| Ice floor | Low traction | Fine. Keep. |
| Icicle | Falls when Nova passes within 28 px below; Buster can destroy it while falling | Fine. Keep. |

The main problems:

- **Three of the five timed hazards are one mechanic.** Piston, steam and thorn differ only in art and period. Stages reskin a damage box instead of having their own hazards.
- **Hazards can be tanked.** Every damage hazard is active for 45–60 ticks but invulnerability lasts 80 ticks. One hit buys a free walk through, so timing never matters if you have health to spare.
- **Everything runs on one global timer.** No hazard reacts to the player (stepping, approaching), so all variety comes from phase offsets.
- **Hazards affect only Nova.** Enemies ignore belts, presses and steam; hazards never become tools.

## 2. Rules for the new hazard set

1. **One verb per mechanic.** Each mechanic does something different: crush, push, collapse, drop, strike, appear, bounce, change physics. A mechanic may wear many **skins** (section 3) so it fits each stage, but two skins of one mechanic behave identically and are not presented as different hazards.
2. **No tanking.** A damage hazard that hits Nova also **pushes Nova out** of its area along its push direction (stated per hazard), so invulnerability cannot be used to walk through. Lethal hazards (pin crush, spikes, lava, pits) stay lethal.
3. **Readable tells.** Every hazard shows its full affected area before it acts. Timed tells stay at least 45 ticks; triggered hazards show a shorter tell (15–24 ticks) because the player caused them.
4. **Timed and triggered.** Timed hazards keep the shared world clock. New triggered hazards react to Nova (standing, approaching) and reset on retry and when their area leaves the screen.
5. **Hazards are also tools.** Where possible they affect enemies too (presses crush them, updrafts lift them, belts carry them) and react to the [weapon materials](obstacles-and-upgrades-rework.md) (Cryo caps steam, Spark powers dead machines).
6. **Each master stage gets one signature hazard** (a mechanic in that stage's skin) taught, developed and combined across the stage, plus at most two other mechanics. No two masters feature the same set. Fortress stages remix earlier hazards.
7. **Safe recovery stays.** The 60-tick grace, safe checkpoints and "lethal falls only into visible hazards" all still apply.

## 3. Mechanics and skins (decided)

A hazard is a **mechanic** plus a **skin**.

- The **mechanic** owns behavior: collision, hitbox, damage, push-out, timing and trigger. Its parameters (travel, strength, shake time, period) are set per map record.
- The **skin** owns the look and sound: sprite, tell particles, sound effects and the name used in docs. It never changes the hitbox, timing or damage, so nothing behaves differently in secret.
- **The tell language is shared across skins.** A crusher always warns with a floor shadow and dust, whether it is a forge press or a boulder ram. A collapsing floor always shakes and cracks first. A player who learned a mechanic in one stage reads its reskin in another at once.
- The skin defaults to the stage theme. A record may override it with `skin` (for example a fortress room reusing the `ice` skin).
- What was wrong with the old piston, steam and thorn was not that they shared a behavior. It was that they were presented as three different hazards while being one tankable box. One honest mechanic with themed skins is fine.

The same split applies to the [weapon materials](obstacles-and-upgrades-rework.md): a cracked block can look like broken asphalt on Highway and split sandstone in the Quarry while reacting the same way.

### Mechanics

| Mechanic | Behavior | Damage / push | Skins (stage: look) |
| --- | --- | --- | --- |
| **Crusher** (replaces piston) | Solid block on the world clock: warn, slam fast, hold, rise slowly. Solid at all times, so its top is a platform while raised and its sides are walls. Crushes enemies. | Pinning Nova against solid terrain kills. Edge contact while falling deals 3 and pushes sideways out. Every crusher has a visible refuge. | Foundry: forge press. Quarry: boulder ram. Aqueduct: sluice gate. Ramparts: portcullis. Core Works: hydraulic stamp. |
| **Force zone** (replaces fan and steam) | Area that pushes in a fixed direction (any of eight), always on or timed. 1.0 px/tick grounded, 1.4 airborne; vertical zones cap rise speed. Moves enemies and items. Air dash ignores it. | None, except an optional scalding source tile (2 damage, push out). | Turbine: wind and gusts. Foundry: steam updraft (nozzle scalds; Cryo caps it). Aqueduct: geyser and current. Bioforge: spore updraft. Glacier: blizzard gust. |
| **Conveyor** | Grounded push, 0.8 px/tick; carries enemies and items. | None. | Foundry and Core Works: belts. Aqueduct: channel current. Jackpot Orbit: magnetic track. |
| **Collapsing floor** | Shakes after Nova lands, then falls away; respawns after 180 ticks or offscreen. Parameter: shake time. | None (lethal falls only over visible hazards). | Highway: road slab (24 ticks). Glacier: thin ice (40 ticks). Quarry: crumbling ledge. Jackpot Orbit: decaying hull panel. Bioforge: rotting log. |
| **Falling object** (generalizes Icicle) | Hangs, then falls when triggered: Nova below (today's Icicle), timed, or by a tremor. Optional regrow. Breakable by Buster while falling. Helmet shatters it. | 3; destroys itself on landing. | Glacier: icicle. Quarry: rockfall (tremor-triggered; the screen shake is the tell). Foundry: slag drip. Aqueduct: stalactite drip. Highway: loose debris. |
| **Strike zone** | Damage area, timed on the world clock or triggered when Nova approaches (18-tick tell). Active window shorter than the tell. | 3, push out (perpendicular to beams, away from traps), so it cannot be tanked. | Reactor: arc beam (timed). Bioforge: thorn snapper (triggered). Foundry: flame jet. Fortress: laser grid, spear trap. |
| **Pulse blocks** | Groups of solid blocks blink in and out in a fixed sequence on the world clock, 30-tick fade-in tell. | None (they can push Nova off a ledge). | Reactor: energy blocks. Jackpot Orbit: hologram panels. Core Works: hard-light bridges. |
| **Bounce pad** | Launches Nova on landing, higher with jump held. Also bounces enemies. | None. | Bioforge: fungus cap. Turbine: spring vent. Jackpot Orbit: repulsor plate. |
| **Physics zone** | Changes movement inside an area: gravity scale, drag, and an optional pull toward its center. No swimming controls and no inverted gravity. | None. | Aqueduct: water (floaty jumps, slower falls). Jackpot Orbit: low-gravity bay and gravity well (pull). |
| **Platforms** (replaces both platform types) | **Shuttle** (timed, optional multi-point path, per-platform timing), **ride** (moves once when Nova lands, returns empty), **dropper** (sinks, then falls; respawns). Legacy `m`/`M` platforms are retired. | None. | Foundry: ladle carrier. Glacier: ice floe. Turbine: airship deck. Aqueduct: raft. Jackpot Orbit: hover disk. Highway: road lift. |
| Spikes, lava, pits, ice floor | Unchanged. | Unchanged. | Theme terrain as today. |

Thin ice and rockfall, listed separately in the first draft, are now skins of the collapsing floor and the falling object. That removes two mechanics from the build.

### Signature hazards (one per master)

| Stage | Signature (mechanic: skin) | Also featured |
| --- | --- | --- |
| Highway Ruins | Collapsing floor: road slab | Road lift, loose debris |
| Magma Foundry | Crusher: forge press | Steam updraft, belts, ladle carriers |
| Glacier Base | Collapsing floor: thin ice | Icicles (regrowing), ice floes |
| Storm Reactor | Pulse blocks: energy blocks | Arc beams |
| Sky Turbine | Force zone: wind and gusts | Spring vents, airship decks |
| Seismic Quarry | Falling object: tremor rockfall | Boulder ram, crumbling ledges |
| Tidal Aqueduct | Physics zone: water | Geysers and currents, rafts, sluice gates |
| Overgrown Bioforge | Strike zone: thorn snapper | Fungus caps, spore updrafts |
| Jackpot Orbit | Physics zone: gravity well | Hologram panels, repulsor plates |

Highway and Glacier share a mechanic but not a set: Highway pairs it with lifts and debris on a flat road, Glacier with slippery floors and Icicles, and their shake times differ. Fortress stages remix these: Ramparts uses portcullis crushers and gusts, Core Works uses hard-light bridges, thin ice and gravity wells, Zenith Citadel combines them in short sequences.

### Hazards as routes to secrets (user note, 2026-10-05)

The user noticed that the implemented Foundry hazards can already carry Nova to places the route never uses (steam updrafts lift her, a raised crusher top is a platform, belts change jump distance). They asked for this to be used to hide upgrades in **future stages, not the Foundry**. The user wants to discover these placements in play, so stage pages record them for implementers and the user does not review them in advance.

- Hide some optional items where a hazard is the way in: an updraft or geyser that lifts Nova past a ledge she cannot jump to, a crusher top that rises to a hidden opening, a belt that adds the extra distance a jump needs, a bounce pad hit with jump held, a collapsing floor that drops into a room below, pulse blocks that briefly bridge to an alcove.
- The stage must show the hazard doing it first. Teach the effect on the main route (an updraft that safely lifts Nova to the next floor), then hide a second use where the player has to think of it.
- Prefer the stage's signature hazard or one of its featured mechanics, so the secret grows out of the stage's own mechanics.
- Hazard-route secrets count toward the "base-kit exploration and skill" share in the [access mix](obstacles-and-upgrades-rework.md#access-dependencies). The one-step chain limit still applies: a hazard route may not also need an armor part or weapon material.
- Safety rules stay: missing the timing lands Nova somewhere she can retry from, never in an unseen lethal fall, and the push-out on scalding sources or crusher edges must not push her into a pit.
- Each hazard-route secret needs a positioned fixture in the stage check (like the Foundry secret recordings), because changes to hazard strength or timing break it without any visible error.

## 4. Things to change (implementation notes, not done)

Runtime, when implementation is authorized:

- `src/world.ts`: gimmick kinds become the mechanics above: `crusher` (solid, pin-crush death, enemy crush, edge push-out), `force` (replaces `fan` and `steam`: direction vector, airborne strength, optional scalding source), `conveyor` (faster, moves enemies and items), `collapse`, `faller` (absorbs Icicle behavior and tremor triggers), `strike` (replaces the `piston`/`steam`/`thorn` damage boxes: timed or triggered, push-out), `pulse`, `bounce`, `physics` and `platform`. Add triggered state that resets on retry and offscreen. Every record gets an optional `skin`, defaulting to the stage theme; validation rejects unknown kind/skin pairs.
- Platforms: extend `WorldPlatform` with multi-point paths, per-platform timing, `ride` and `dropper` kinds; retire legacy `Platform` in `src/enemies.ts` and its `m`/`M` markers, moving any remaining uses to metadata.
- `src/player.ts`: support solid moving blocks (crusher sides and top, pulse blocks), pin detection, environmental push-out, airborne wind force, water and low-gravity physics, bounce-pod launch. Air dash ignores wind.
- `src/levels.ts`: Foundry's six pistons and two steam vents become crushers and updrafts. The press line's refuge block and spacing must be rechecked for pin safety, and the bridge steam vent (on a forward belt toward a gap) needs review once it launches instead of damaging. Highway's lift and Glacier's carrier stay as shuttles.
- `src/world-art.ts`: art keyed by mechanic and skin, lazily cached the way gate styles are today. Each mechanic draws its shared tell (shadow and dust, shake and cracks, glow) on top of skin-specific sprites. Build a skin only when a stage uses it.
- `src/audio.ts`: one effect per mechanic (slam, crumble, blink, strike, gust, bounce), with optional per-skin variants (an icy crack for thin ice, a rumble for rockfall).
- `src/types/*.d.ts`: mechanic kinds, the `skin` field, and per-mechanic fields (path points, trigger state, direction vectors, gravity scale).
- `src/enemies.ts`: `Icicle` becomes the `faller` mechanic with the `ice` skin; existing `I` markers keep working through it.
- Tools: `tools/check-world.cjs` (cycle, force and damage contracts), `tools/check-foundry.cjs` with its route recordings (pistons and steam change behavior), `tools/check-vertical.cjs`, and stage checks that count on today's hazard timing all need updating.

Documentation, when the runtime changes: `docs/architecture/world.md`, `player-combat.md`, `graphics.md`, `audio.md`, `docs/flows/world.md`, the glossary's *World gimmick* entry and the lessons on conveyors and moving supports. The Foundry vertical page's route table names pistons and steam; update it with the new behavior.

## 5. Build order (decided)

Build first what the playable reworks need, so each can be tested in real play now:

1. **Damage push-out** for all damage hazards (small, fixes tanking everywhere).
2. **Crusher** and **steam updraft** (Foundry, the approved stage, re-verified after the change).
3. **Collapsing floor** with the road skin, and **dropper/ride platforms** (Highway rework). *Built: collapsing floor (road skin), ride platforms, city debris skin; dropper not built.*
4. **Thin ice** and **regrowing Icicles**: new skins and parameters of the collapsing floor and falling object, so mostly art (Glacier rework). *Built (2026-10-06): `collapse` skin `thin` (ice theme default; stages set `shake: 40` per record), stage field `icicleRegrow` (ticks), `floe` platform skin on the ice theme; Glacier stage content still to author.*
5. **Force zone** with vertical wind and **pulse blocks** (needed before Storm Reactor and Sky Turbine).

Strike zones (snappers, arcs), bounce pads and physics zones arrive with their stages; every later stage then mostly adds skins.
