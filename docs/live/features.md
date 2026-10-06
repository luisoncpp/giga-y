# Current functionality

Eight implemented feature areas, each with architecture and flow documentation. Sources overlap where features interact.

| Feature | Functionality | Sources | Documentation |
| --- | --- | --- | --- |
| Campaign and menus | Title/story, five map-backed stages, target twelve-stage registry, eight-master grid/fortress submenu, launch guards, metadata-based clear/reward routing, three-tab pause, death/retry, ending, normalized v2 local progress with permanent ownership and tank contents | src/game.ts; save helpers in src/core.ts; inventory in src/inventory.ts; campaign metadata in src/levels.ts | [Architecture](../architecture/campaign.md), [flows](../flows/campaign.md) |
| Controls and configuration | Keyboard/gamepad actions, three slots, remap/clear/reset, menu fallbacks, device labels, mute/fullscreen actions | src/core.ts; CONFIG in src/game.ts | [Architecture](../architecture/controls.md), [flows](../flows/controls.md) |
| Player movement and combat | Run/dash/jump/wall movement, Boots air dash, Hearts HP, Arms charge, Body damage reduction, Helmet detector, charge Buster, nine-slot weapon logic/projectiles, ammo/tanks, damage/invulnerability/death | src/player.ts; inventory rules in src/inventory.ts; combat orchestration in src/game.ts | [Architecture](../architecture/player-combat.md), [flows](../flows/player-combat.md) |
| World and stages | Twenty-chunk Highway Ruins, Magma Foundry and Glacier Base with shared-clock carriers; variable-height maps and two-axis camera; 28-row Foundry vertical slice (roof drop, lava carriers, crusher line, chained hall lifts, gorge bridge) with ungated cellar Heart and chimney Arms secrets; Glacier heart/health-tank routes; ten lazy themes, tile collision, metadata gates/controls, deterministic machinery (solid crushers, steam updrafts, belts, platforms; legacy fan/thorn) with push-out, hazards/ice, elevation-aware Foundry checkpoints and boss doors | src/levels.ts; expansion themes in src/themes.ts; world metadata/clock in src/world.ts; phases in src/game.ts | [Architecture](../architecture/world.md), [flows](../flows/world.md) |
| Enemies and entities | Six regular enemy types, enemy shots, legacy and world platforms, ordinary/permanent pickups and drops, effects, camera-based spawning | src/enemies.ts; fixed pickup actors in src/inventory.ts | [Architecture](../architecture/enemies.md), [flows](../flows/enemies.md) |
| Boss encounters | Goliath, Mantis, Tortoise, Serpent, two-phase Zenith, weaknesses/attack patterns | src/bosses.ts; src/bosses2.ts; constructor/display registry in src/boss-registry.ts | [Architecture](../architecture/bosses.md), [flows](../flows/bosses.md) |
| Graphics and display | Integer scaling, pixel-map parts, generated sprites, terrain/backgrounds/weather, font/HUD/effects | src/core.ts; src/art.ts; src/sprites.ts; Foundry backdrops in src/backdrop-art.ts; visuals in levels/bosses/game | [Architecture](../architecture/graphics.md), [art direction](../architecture/art-direction.md), [flows](../flows/graphics.md) |
| Audio | Synth effects, charge voice, chiptune tracks, transitions/echo, mute | src/audio.ts; traversal arrangements in src/music.ts; gameplay callers | [Architecture](../architecture/audio.md), [flows](../flows/audio.md) |

## Scope and limits

- Weapon gates/controls and the current Arms/Body/Helmet effects are implemented but slated for replacement; see the [obstacles and upgrades rework](../plans/campaign-redesign/gameplay/obstacles-and-upgrades-rework.md) (proposal, not implemented). The [hazards rework](../plans/campaign-redesign/gameplay/hazards-rework.md) is implemented for the Foundry set (crusher, steam updraft, faster belts, push-out); its other mechanics are not built yet, and fan/thorn remain legacy kinds.
- Single-player local browser runtime; no server, multiplayer, accounts, or network content loading.
- Saves store normalized campaign progress/bindings, not exact session snapshots. The target stage registry includes metadata-only missions; only stages with map chunks are playable. The original final map has a temporary compatibility unlock until fortress maps and selection are integrated.
- Canvas menus use keyboard/gamepad. Mouse input only contributes to the title interaction flag; no touch control UI exists.
- No build, configured automated tests, or CI is present. See [WORKFLOW.md](../WORKFLOW.md) for verification.

