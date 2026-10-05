# Current functionality

Eight implemented feature areas, each with architecture and flow documentation. Sources overlap where features interact.

| Feature | Functionality | Sources | Documentation |
| --- | --- | --- | --- |
| Campaign and menus | Title/story, five map-backed stages, target twelve-stage registry, eight-master grid/fortress submenu, launch guards, metadata-based clear/reward routing, three-tab pause, death/retry, ending, normalized v2 local progress with permanent ownership and tank contents | js/game.js; save helpers in js/core.js; inventory in js/inventory.js; campaign metadata in js/levels.js | [Architecture](../architecture/campaign.md), [flows](../flows/campaign.md) |
| Controls and configuration | Keyboard/gamepad actions, three slots, remap/clear/reset, menu fallbacks, device labels, mute/fullscreen actions | js/core.js; CONFIG in js/game.js | [Architecture](../architecture/controls.md), [flows](../flows/controls.md) |
| Player movement and combat | Run/dash/jump/wall movement, Boots air dash, Hearts HP, Arms charge, Body damage reduction, Helmet detector, charge Buster, nine-slot weapon logic/projectiles, ammo/tanks, damage/invulnerability/death | js/player.js; inventory rules in js/inventory.js; combat orchestration in js/game.js | [Architecture](../architecture/player-combat.md), [flows](../flows/player-combat.md) |
| World and stages | Twenty-chunk Highway Ruins, Magma Foundry and Glacier Base with shared-clock carriers; variable-height maps and two-axis camera; 28-row Foundry vertical slice (roof drop, lava carriers, crusher line, chained hall lifts, gorge bridge) with ungated cellar Heart and chimney Arms secrets; Glacier heart/health-tank routes; ten lazy themes, tile collision, metadata gates/controls, six deterministic machinery types, hazards/ice, elevation-aware Foundry checkpoints and boss doors | js/levels.js; expansion themes in js/themes.js; world metadata/clock in js/world.js; phases in js/game.js | [Architecture](../architecture/world.md), [flows](../flows/world.md) |
| Enemies and entities | Six regular enemy types, enemy shots, legacy and world platforms, ordinary/permanent pickups and drops, effects, camera-based spawning | js/enemies.js; fixed pickup actors in js/inventory.js | [Architecture](../architecture/enemies.md), [flows](../flows/enemies.md) |
| Boss encounters | Goliath, Mantis, Tortoise, Serpent, two-phase Zenith, weaknesses/attack patterns | js/bosses.js; js/bosses2.js; constructor/display registry in js/boss-registry.js | [Architecture](../architecture/bosses.md), [flows](../flows/bosses.md) |
| Graphics and display | Integer scaling, pixel-map parts, generated sprites, terrain/backgrounds/weather, font/HUD/effects | js/core.js; js/art.js; js/sprites.js; visuals in levels/bosses/game | [Architecture](../architecture/graphics.md), [flows](../flows/graphics.md) |
| Audio | Synth effects, charge voice, chiptune tracks, transitions/echo, mute | js/audio.js; traversal arrangements in js/music.js; gameplay callers | [Architecture](../architecture/audio.md), [flows](../flows/audio.md) |

## Scope and limits

- Single-player local browser runtime; no server, multiplayer, accounts, or network content loading.
- Saves store normalized campaign progress/bindings, not exact session snapshots. The target stage registry includes metadata-only missions; only stages with map chunks are playable. The original final map has a temporary compatibility unlock until fortress maps and selection are integrated.
- Canvas menus use keyboard/gamepad. Mouse input only contributes to the title interaction flag; no touch control UI exists.
- No build, configured automated tests, or CI is present. See [WORKFLOW.md](../WORKFLOW.md) for verification.

