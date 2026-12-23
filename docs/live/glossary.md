# Glossary

| Term | Meaning |
| --- | --- |
| Giga Y | Product; `megamano-gpt` is the repository directory. |
| Giga / Player | Player android; `Player` in `src/player.ts`. |
| One | Second playable character: `One extends Player` in `src/one.ts`, chosen per save (`progress.character`). |
| Technique | One's use of a weapon slot (UP or DOWN + SHOOT): Flame Rise (1), Ice Dive (2), Volt Thrust (3), Gale Spin (4), Quake Break (5), Tide Rush (6), Sting Flurry (7), Gravity Well (8). |
| `G` | Shared mutable state declared in `src/core.ts`. |
| State | Screen mode in `G.state`, dispatched through `STATES`. |
| Phase | Gameplay sequence in `G.phase`: ready, play, door, bossintro, boss, victory. |
| Tick | Fixed simulation step at 60 Hz; timers/velocities generally use ticks/pixels per tick. |
| Logical screen | 400 × 224 widescreen pixel buffer (4:3 / 256 × 224 pillarboxed during boss encounters), integer-scaled to the display. |
| Tile / `TS` | 16-pixel cell; maps have at least 14 rows. Foundry, Highway, Glacier, Storm Reactor, Seismic Quarry and Tidal Aqueduct use 28. |
| World coordinates | Level positions; drawing subtracts `G.camx`/`G.camy`. |
| Chunk | Text-map segment concatenated horizontally by `loadLevel`; the tallest chunk sets map height, with a 14-row minimum. |
| Stage ID | Target registry: `intro`, eight master IDs, and `fortress1`/`fortress2`/`final`; only definitions with map chunks are launchable. |
| Theme | `city`, `fire`, `ice`, `elec`, `fortress` styling. |
| Backdrop | Non-colliding stage art behind terrain: sky, far/mid parallax strips and prerendered interior back walls; rules in [art direction](../architecture/art-direction.md). |
| Ramp | Ordered 3–6 shade set (dark to highlight) for one material; art draws only from named ramps. |
| Boss key | `goliath`, `mantis`, `tortoise`, `serpent`, `zenith` in `BOSS_TYPES`. |
| Progress | Persisted clear flags; elemental boss flags unlock weapons. |
| Save slot | One of three independent local campaign records; `G.saveSlot` selects the target for all autosaves. Slot 1 retains the original save key. |
| Weapon / `WPN` | Nine ordered slots: Giga Buster (0), Blaze Arc (1), Cryo Shield (2), Spark Seeker (3), Gale Cutter (4), Quake Driver (5), Tidal Burst (6), Hive Needle (7), Gravity Anchor (8). |
| Energy | Nine transient session ammo pools, one aligned to each weapon slot; each pool caps at 28. |
| Permanent collectible | Saved pickup ID deriving Hearts, armor, or tank ownership; tank contents are stored separately. |
| Heal queue | Transient HP restoration units, resolved one point every third simulation tick. |
| Tank | Refillable saved reserve; health tanks scale with max HP, ammo tank holds 28 units. |
| Entity | Actor in `G.ents`: enemies, platforms, items, bosses, serpent segments. |
| Player/enemy shot | Projectile in `G.pshots`/`G.eshots`. |
| World clock / `L.playAge` | Loaded-map traversal age; freezes outside living normal/hurt traversal and resets with safe grace on ordinary retry. |
| Weapon gate / `T_GATE` | Metadata-owned solid passage; matching weapon clears its cells atomically for the loaded map. Scheduled for removal ([rework proposal](../plans/campaign-redesign/gameplay/obstacles-and-upgrades-rework.md)). |
| Control | Nonsolid weapon target that disables a linked gimmick without consuming the cast. Scheduled for removal with gates. |
| World gimmick | Loaded conveyor, crusher, force, platform (or legacy fan/thorn) record with deterministic state independent of camera visibility; see the [hazards rework](../plans/campaign-redesign/gameplay/hazards-rework.md). |
| Collapsing floor / `T_SLAB` | `collapse` gimmick: a slab of solid cells that shakes (24 ticks by default) when Giga stands on it, then falls; reforms after 180 ticks unless `respawn: false`. The ice skin is thin ice. |
| Frost / `frost` | Core Works skin of the collapsing floor: a frozen coolant film over a steel grate that cracks during its shake. Behaves exactly like thin ice (per-record `shake`, debris, `icecrack`). |
| Tremor / rubble / `T_RUBBLE` | `tremor` gimmick: Giga entering its zone shakes the screen for a tell, then hanging rocks and boulders fall; a landing boulder settles into a solid rubble cell that crumbles after 360 world-clock ticks (never over an actor); see [world architecture](../architecture/world.md). |
| Boulder ram | `crusher` with skin `ram`: Seismic Quarry's solid head, used as a lift and a hazard. |
| Water / physics zone | `physics` gimmick (skin `water`): while Giga's centre point is inside its rect her gravity is ×0.6, her fall cap 2.5 and her horizontal speed ×0.75; jumps are as strong, so they rise much higher. No swimming and no effect on enemies; see [world architecture](../architecture/world.md). The `lowgrav` skin is a low-gravity bay (gravity ×0.5, fall cap 3, no drag, no splash). |
| Gravity well / roulette wheel | `physics` gimmick (skin `wheel`) with no `rect`: a timed circle (`hub`, `r`) that drags Giga horizontally toward its hub and adds vertical pull; off, warning and active phases follow the force-zone clock. Enemies and shots ignore it. |
| Flux well / `flux` | Core Works skin of the gravity well: a caged hub sized from `r`. Behaves exactly like `wheel` (`worldIsWell`). |
| Geyser / current | `force` skins of the Tidal Aqueduct: an updraft that lifts Giga (always on or timed) and an always-on eastward push through the culvert. |
| Sluice gate | `crusher` with skin `sluice`: a 32 px head in a roof slot whose slammed top is a lift (it carries a rider 80 px up) and whose slam crushes. |
| Portcullis gate / `portcullis` | `crusher` skin of Citadel Ramparts: a violet grille whose 20 px bottom rail is the head; a lift when a rider boards it, a pin when it slams on Giga. A jammed gate can stop 32 px above the floor. |
| Trapdoor / `trapdoor` | `crusher` skin of Citadel Ramparts: a grille flush with a floor that carries a rider down into a hidden cellar on its slam and back up on its rise. |
| Blower / gust / `blower` | `force` skin of Citadel Ramparts: bronze-housed gusts (timed, always-on or diagonal) that push or lift Giga; pennants and streaks are the tell. Gate-coupled blowers share their gate's `delay`. |
| Raft | `platform` shuttle with skin `raft`, riding 8 px above the waterline. |
| Water jet / frozen jet | Material `kind: 'jet'`: a nonsolid falling column that a Cryo Shield orb freezes into solid ice for 240 ticks (flashing for the last 60), never while Giga or an enemy overlaps it. |
| Pulse block / `T_PULSE` | One-tile solid cell with authored on/off windows in the shared stage clock; its energy outline warns before it appears and it blinks before vanishing. |
| Hard-light / `hardlight` | Core Works skin of the pulse block: a cyan-white projected panel. Same windows, lifts and shared 30-tick tell and 20-tick blink. |
| Arc beam / `strike` | Timed vertical hazard with a warning line, active beam, damage, and push-out; part of Storm Reactor. |
| Ride lift | `platform` with `mode: 'ride'`: departs only after Giga boards (12-tick tell), returns after 45 empty ticks at the top; unlike the timed shuttle. |
| Material / `T_CRACK` | Stage `materials` record (tile rectangle) with a fixed reaction to weapons; the cracked block shatters under a charged Buster or Quake Driver shot; the ice block melts under Blaze Arc and shatters under Quake Driver. |
| Mechanic / skin | A gimmick kind owns behavior; its `skin` (from the record or stage theme) owns only art and sound, e.g. crusher `forge`, force `steam`/`wind`, bounce `vent`, collapse `road`/`thin`, platform `floe`/`airship`. |
| Spring vent (vent) | `kind: 'bounce'` record (skin `vent`) marking the top of solid map cells: Giga (or an enemy) resting on it is launched at vy -7.5, or -9.0 with jump held on the contact tick; see [world architecture](../architecture/world.md). |
| Unpowered force | A `force` record with `unpowered: true`: pushes nothing (state `unpowered`, a still fan grille) until a coil's `powers` names it, then runs as `always` for the loaded map. |
| Guard | Enemy state that returns `'deflect'` for some shots: a shut Shellguard, or a Lancer's shield facing the shot below its helmet. A full charge breaks a Lancer's guard. |
| Loot rolls | `Enemy.loot`: how many times a kill rolls the drop table (1, or 2–3 for large enemies). |
| Push-out | Damage hazards shove Giga out of their area every overlapping tick, even while invulnerable, so hits cannot be tanked. |
| Checkpoint | Session respawn position acquired in traversal/boss-door entry. |
| Spawn marker | Text-map character resolved to an entity or metadata. |
| `dead` | Actor cleanup flag; distinct from player `state === 'dead'`. |
| Sprite | Canvas, mirrored copy, anchor, cached flash silhouettes. |
| Binding token | Keyboard event code or pad button/axis/hat identifier. |
| `btn` / `btnp` / `btnr` | Held / newly pressed / newly released action. |
| `ui_*` | Menu actions from bindings and available fixed fallbacks. |
| SFX / Charge / Music | One-shot synth effects, sustained charge voice, sequenced music. |
| Vanguard Base / hub | The walkable base, `'hub'` state; `LEVEL_DATA.hub` (category `hub`). Entered through `startHub()`; see [campaign architecture](../architecture/campaign.md#vanguard-base). |
| Trans Server | Base room with the operator console; it opens the teleport menu of normal missions, and its pad is the arrival point after a stage. |
| Combat Simulator / EX rematch | The Simulator Bay: the base room with eight teleport pads, one per master. A cleared master's pad offers an EX rematch of its arena, with harder damage levers and no lives. |
| Simulator Bay | The `sim` room of the base, on the lower floor: the Simulator door, the Nurse, the eight pads and the gauntlet board. |
| Atrium | Central two-storey hall of Vanguard Base (x512–896), with a wall holo map, hangar windows and the climbable spire. |
| Spire | The central climbable column of the base's atrium (x688–720): the only way between its two floors. |
| Teleport menu | The Trans Server's eight-portrait overlay (`src/teleport-menu.ts`), drawn over the live base in the MMZ style. |
| Gauntlet run | Session-only tally (`G.gauntlet`) of EX wins on one life, with the heals spent. Eight wins complete it and award the medal tiers. |
| Partner / seat | Player 2 (`G.partner`) in local co-op, and whose turn the player globals serve (`coopSeat`, `asPlayer`). See [co-op](../architecture/coop.md). |
| Achievement | A registry entry (`ACHIEVEMENTS` in `src/hub-achievements.ts`) saved once and announced by a top banner. |
| Trophy / pedestal | An entry in the Trophy Gallery, derived from the save; locked ones show `???`. An earned trophy projects a hologram (`src/trophy-art.ts`) and opens the inspection chamber. |
| Gate online / `gateOnline` | Save flag set when the eighth master clear is first seen in the base; it opens the Zenith Gate and plays its activation event once. |
| HUD gauge / socket | Bevelled steel housing in `src/hud.ts` with 2 px units for health, weapon energy or boss HP; its icon socket sits below. See [graphics](../architecture/graphics.md#hud-gauges). |
| Healer / Nurse | The red-dress base resident who restores HP and weapon energy through her door in the Simulator Bay (the door is a fade). Dialog says LADY; internal IDs retain `nurse`. |

