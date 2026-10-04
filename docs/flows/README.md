# Flows

Flows own ordering, transitions, and recovery; architecture pages own subsystem behavior/contracts.

- [Campaign, menus, saving, death and retry](campaign.md)
- [Input polling and binding configuration](controls.md)
- [Player movement, shooting and damage](player-combat.md)
- [Stage loading, traversal, checkpoints and boss doors](world.md)
- [Spawning, entities, drops and cleanup](enemies.md)
- [Boss entry, attacks, weaknesses and defeat](bosses.md)
- [Asset generation and frame rendering](graphics.md)
- [Audio initialization, sequencing and transitions](audio.md)

## Boot and frame

1. Browser loads scripts in HTML order. Core initializes display/saved bindings; later scripts define assets, content, and actors.
2. `game.js` builds sprites/logo, loads progress, enters title, and requests the first animation frame.
3. A frame runs zero to five fixed ticks. Each derives input, handles mute, increments `G.t`, and updates the current `G.state`.
4. Current screen draws to the logical buffer; `present` scales it to the visible canvas, then schedules another frame.

See [architecture](../architecture/README.md) and [workflow](../WORKFLOW.md).

