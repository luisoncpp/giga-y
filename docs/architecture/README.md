# Architecture

Giga Y is static HTML with ordered classic JavaScript, Canvas 2D, Web Audio, browser input, and localStorage. Scripts share global lexical bindings; `G` is central mutable state. There is no import/export graph or backend.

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
| `fx-art-data.js`, `fx-art.js` | Native explosion/hit/dust/orb/weapon-impact pixel maps and `buildFxSprites()`; called from `buildSprites()` at boot |
| `enemy-sprites.js` | Enemy palettes and art per theme for all regular enemies (`enemySprites`, `rosterSprites`) |
| `stage-art.js` | Stage art ramps: foreground terrain functions, cached back-wall modules and parallax painters ([art direction](art-direction.md)) |
| `zenith-art-data.js`, `zenith-art.js`, `zenith-backdrop.js` | Embedded native Zenith pixels, approved fortress terrain/back walls, and generated sky/far/mid modules; synchronous lazy canvas construction |
| `works-art.js` | Core Works interior back walls (`paintWorksBackWalls`, called from `loadLevel()`); the whole stage is interior, so every carved cell is backed |
| `ramparts-art-data.js`, `ramparts-art.js` | Approved Citadel Ramparts native masonry, stage-specific terrain/girders and interior walls; precedes level prerendering |
| `wind-art-data.js`, `wind-art.js`, `wind-fittings.js`, `wind-backdrop.js` | Embedded native detail pixels, Sky Turbine materials/platform finishes and three parallax layers; canvases build lazily |
| `bioforge-art-data.js`, `bioforge-art.js`, `bioforge-rooms.js`, `bioforge-hazards.js` | Overgrown Bioforge v3 palette and native modules, bronze terrain/backdrop, glass/earth/honeycomb interiors with root growth (`bioforgeFinishLevel`, called once per level from `loadLevel()`), and snapper/bramble/spore/fungus skins |
| `jackpot-art.js`, `jackpot-rooms.js` | Jackpot Orbit ramps, terrain, spikes, sky/far/mid (`gravity` theme), interior back walls and the marquee sign (`paintJackpotDetails`) |
| `levels.js` | Themes, maps, loading/prerender, collision, doors |
| `hub-map.js` | Vanguard Base two-floor map (`HUB_RECTS`), rooms, doors, spawns, residents, pads and interaction zones (`LEVEL_DATA.hub`) |
| `base-art-data.js`, `base-backdrop.js`, `base-art.js`, `base-rooms.js`, `base-props.js` | Vanguard Base's approved Hunter Command ramps, embedded native details, terrain and hangar parallax, interior back walls and live fittings; loads after `hub-map.js`, before any hub entry |
| `themes.js` | Five lazy expansion themes and fortress ice terrain |
| `wind-interiors.js` | Sky Turbine rear walls, machinery and concealed Mooring Well clue |
| `one-art.js` | One's pixel maps, pose layouts, blade effects, icons and the looping attack demo used by menus |
| `player.js` | Player movement/state/weapons/projectiles |
| `one.js` | One: attack table, saber hitbox (`SaberHit`), techniques and movement hooks |
| `coop.js` | Local co-op: player 2's seat, joining, beam-ins, enemy targets, camera lead, revival and the shared boss door ([co-op](coop.md)) |
| `enemies.js` | Enemies, enemy shots, legacy platforms/items/effects/spawns |
| `enemies2.js` | Expanded enemy roster (Gnat, Crawler, Shellguard, Lancer, Bomber, Juggernaut, Hive Carrier) |
| `world.js` | Loaded-map metadata, gates/controls, traversal clocks, forces/hazards and deterministic platforms |
| `world-art.js` | Cached gate/control/mechanic art, warning regions and platform direction cues |
| `bosses.js` | Boss base, Goliath, Mantis, Tortoise and art |
| `mantis-art-data.js`, `mantis-art.js` | Checkerboard-guided Cinder Mantis native pose maps and front-anchor portrait, synchronous cached factories; after the retained draft in `bosses.js`, before the registry |
| `tortoise-art-data.js`, `tortoise-art.js` | Checkerboard-guided Tortoise native pose/portrait maps and synchronous cached factories; after the retained draft in `bosses.js`, before the boss registry |
| `bosses2.js` | Serpent/segments, Zenith, Raptor, Rhino, Manta and encounter effects; preserved Manta procedural draft |
| `zenith-first-art-data.js`, `zenith-first-art.js`, `zenith-second-art-data.js`, `zenith-second-art.js` | Checkerboard-guided native Zenith pose maps and synchronous factories for both forms; transformation uses the procedural set in `bosses2.js` |
| `manta-art-data.js`, `manta-art.js` | Recovered Manta pixel maps and lazy pose/portrait factories |
| `rhino-art-data.js`, `rhino-art.js` | Checkerboard-guided Seismic Rhino native pose maps and front-anchor portrait, synchronous cached factories; after `bosses2.js`, before the registry |
| `beetle-art-data.js`, `beetle-art.js`, `beetle.js` | Native Graviton Beetle pose/portrait maps, synchronous sprite construction and Jackpot Orbit encounter; art precedes actor and registry |
| `warden-art-data.js`, `warden-art.js`, `warden.js` | Native Aegis Warden pose/portrait maps, synchronous sprite construction and Citadel Ramparts encounter; art precedes actor and registry |
| `architect-art-data.js`, `architect-art.js`, `architect.js` | Null Architect recovered native pose/bust maps, cached sprite factories, retained procedural draft, orb and telegraph art, then the class and its boss-owned floor-wipe slabs (after `warden.js`) |
| `boss-registry.js` | Authoritative constructors, display names, sprites/themes and portrait/reveal offsets |
| `trophy-art-data.js`, `trophy-art.js` | Holographic trophy pixel art (`TROPHY_ART_DATA`: figurines and miniatures for the eight masters, Heavy Gear, the three fortress bosses and the Hearts award, generated by `assets/trophies/v2/pack.py`), true-colour figurine sprites, pedestal projection (`drawPedestalHolo`) and inspection chamber (`drawTrophyHoloShowcase`); before `hub-art.js`, which draws the pedestals |
| `hub-npc-art-data.js`, `hub-art.js`, `hub-achievements.js`, `hub-rematch.js`, `hub.js` | Native resident pixel maps and palette-based live art; achievement registry and trophy list; EX rematch, pad and gauntlet rules; the walkable base state (`startHub`, `updateHub`, `drawHub`) |
| `menu-portrait-data.js`, `menu-portraits.js` | Dedicated 56×42 selection mugshot row maps and synchronous normal/cleared canvas cache; before `teleport-menu.js` |
| `teleport-menu.js` | Trans Server teleport menu overlay (`MENU_STAGES`, portraits, input) and the shared Simulator Bay `drawBossBust()`; loaded after `hub.js` and menu art |
| `hud.js` | Play HUD: bevelled steel gauges for health, weapon energy, boss health and lives, with icon sockets (`drawHUD`); read-only ([graphics](graphics.md#hud-gauges)) |
| `char-select.js` | Character choice for a new game; commits the slot through `startNewGame()` |
| `save-slots.js` | Three-slot New Game/Continue picker, progress summaries and replacement confirmation; uses storage helpers in `core.js` |
| `game.js` | Screen/phase transitions, actor orchestration, UI, boot/frame loop |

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
