# Architecture

Nova Vanguard is static HTML with ordered classic JavaScript, Canvas 2D, Web Audio, browser input, and localStorage. Scripts share global lexical bindings; `G` is central mutable state. There is no import/export graph or backend.

## Script composition

[index.html](../../index.html) loads scripts in this order:

| Script | Responsibility |
| --- | --- |
| `core.js` | Display, state/save helpers, input, drawing/math/font primitives |
| `inventory.js` | Permanent registry, derived equipment/health, pickup allocation, tanks and detector |
| `audio.js` | Audio graph, effects, charge voice, songs/sequencing |
| `music.js` | Eight-bar expansion tracks and traversal arrangements using the shared compiler |
| `art.js` | Hero pixel maps and pose layouts |
| `sprites.js` | Sprite generation, palettes, shaded-shape helpers |
| `enemy-sprites.js` | Enemy palettes and art per theme for all regular enemies (`enemySprites`, `rosterSprites`) |
| `stage-art.js` | Stage art ramps: foreground terrain functions, cached back-wall modules and parallax painters ([art direction](art-direction.md)) |
| `wind-art-data.js`, `wind-art.js`, `wind-fittings.js`, `wind-backdrop.js` | Embedded native detail pixels, Sky Turbine materials/platform finishes and three parallax layers; canvases build lazily |
| `levels.js` | Themes, maps, loading/prerender, collision, doors |
| `themes.js` | Five lazy expansion themes and fortress ice terrain |
| `wind-interiors.js` | Sky Turbine rear walls, machinery and concealed Mooring Well clue |
| `player.js` | Player movement/state/weapons/projectiles |
| `enemies.js` | Enemies, enemy shots, legacy platforms/items/effects/spawns |
| `enemies2.js` | Expanded enemy roster (Gnat, Crawler, Shellguard, Lancer, Bomber, Juggernaut, Hive Carrier) |
| `world.js` | Loaded-map metadata, gates/controls, traversal clocks, forces/hazards and deterministic platforms |
| `world-art.js` | Cached gate/control/mechanic art, warning regions and platform direction cues |
| `bosses.js` | Boss base, Goliath, Mantis, Tortoise and art |
| `bosses2.js` | Serpent/segments, Zenith, Raptor, Rhino, Manta and encounter effects; preserved Manta procedural draft |
| `manta-art-data.js`, `manta-art.js` | Recovered Manta pixel maps and lazy pose/portrait factories |
| `boss-registry.js` | Authoritative constructors, display names, sprites/themes and portrait/reveal offsets |
| `game.js` | Screen/phase transitions, actor orchestration, UI/HUD, boot/frame loop |

Sources are TypeScript in [src](../../src/), compiled by `tsc` (`npm run build`) into the committed, generated [js](../../js/) that `index.html` loads; never edit `js/` by hand. Files are non-module scripts: TypeScript checks them as one shared global scope, matching the classic-script runtime, and must never gain `import`/`export`. Shared ambient types live in `src/types/*.d.ts` (`model.d.ts` owns `GameState`, `Level`, `Entity`). Class fields are declared with `declare` so ES2022 emit adds no initializers. `tools/stamp-versions.cjs` refreshes the `?v=` hashes in `index.html` after each build. Art precedes sprite construction, the boss base precedes subclasses, and boot runs last; load order is a runtime contract.

## Simulation and data ownership

`frame` accumulates elapsed time, clamps each sample to 100 ms, runs at most five 60 Hz `tick`s, draws the current screen, and presents the buffer. After five ticks, remaining accumulated time is discarded. `tick` polls input, applies mute, increments `G.t`, and dispatches the active screen update. Rendering runs once per animation frame.

`G` holds screen state, level/player/boss, entity/projectile/effect arrays, camera, lives, progress, and fields initialized by features. Levels own tiles, spawn records, checkpoints, doors, theme assets, and cached terrain. Player owns health/movement/charge state; `G.energy` owns ammo. Storage persists only progress and bindings.

## Feature documents

- [Campaign and menus](campaign.md)
- [Controls and configuration](controls.md)
- [Player movement and combat](player-combat.md)
- [World and stages](world.md)
- [Enemies and entities](enemies.md)
- [Boss encounters](bosses.md)
- [Graphics and display](graphics.md)
- [Art direction](art-direction.md)
- [Audio](audio.md)

See [flows](../flows/README.md), [lessons](../lessons-learned/README.md), and [feature inventory](../live/features.md).
