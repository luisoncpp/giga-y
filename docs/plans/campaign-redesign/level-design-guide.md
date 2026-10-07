# Level design guide

How to design and review a Nova Vanguard stage so it reaches user playtest without obvious flaws. It turns the approved [Foundry direction](DESIGN-REWORK.md) and the Highway playtest feedback (2026-10-05) into rules and a checklist. Use it with the [hazards rework](gameplay/hazards-rework.md) and the [obstacles and upgrades rework](gameplay/obstacles-and-upgrades-rework.md). Reference layouts: [Magma Foundry](stages/02-magma-foundry-vertical.md), [Highway Ruins](stages/01-highway-ruins.md) and [Glacier Base](stages/03-glacier-base.md).

## Measurements

Design with numbers, not by eye. The values come from `src/player.ts` and `src/game.ts`.

| Quantity | Value | Design consequence |
| --- | --- | --- |
| Nova's box | 14×26 px | A passage or room needs 2 rows (32 px). Avoid 1-row slots: they cannot be entered and suggest a crouch Nova does not have. |
| Walk / dash speed | 1.5 / 3.5 px per tick | — |
| Full jump | 54 px high, about 42 ticks in the air | A 48 px rise is possible but tight (6 px margin). Keep required rises at 32 px or less. |
| Walking jump distance | about 62 px | A 3-tile gap is easy. A 4-tile gap is possible. A 6-tile gap needs a dash jump. |
| Dash jump distance | about 145 px | Anything within 9 tiles horizontally is reachable by someone who knows how to dash. |
| Wall slide / kick | 1.1 px/tick fall, kick about 50 px up | A single wall can be climbed. Even a one-tile (16 px) face is enough for one kick (see below). |
| Camera | Feet at y176 on a 224 px screen; centered horizontally | You see 176 px above Nova, 48 px below, and 128 px to each side. |
| Lethal fall | Below the map bottom, or spikes and lava | A floor inside the map is safe however deep the drop is. |

## Rules

### Every reachable place pays off; every unreachable place is sealed
- Assume the player owns run, jump, dash, wall slide and wall kick from the start, even when the main route uses only run and jump.
- **Any exposed vertical face can be wall-kicked, even a single tile.** Wall contact probes two points on Nova's side, 6 px below her top and 6 px above her feet (`src/player.ts`), so a one-row lip, the end of a deck, a pulse cell or the side of a floating block counts as a wall while her feet are within about 6 px below its top to 20 px below its bottom. A dash jump into a face, followed by one kick, reaches about 100 px higher than a plain jump. On the Highway this put Nova on a deck that had been assumed unreachable.
- **Main route: no one-tile kick skips.** No main-route challenge may be bypassed by kicking off a one-tile face; a lip that must require a lift needs to sit out of kick range of every floor beside it (about 90 px or more). **Optional challenges may use or require one-tile kicks**, since they are allowed to be harder (user decision, 2026-10-06).
- For every area the main route does not use, decide one of two things. Either it is a reward (an item, or a shortcut with its own small challenge), or it is sealed: out of dash-jump range, with no kickable face, or blocked by a ceiling. Empty reachable space reads as a design mistake.

### Intended challenges cannot be skipped
- For each challenge (lift, crumbling steps, timed crossing), ask how a player would bypass it with wall kicks, a dash jump, or by jumping from a moving platform's highest point.
- A wall beside a vertical challenge is a free ladder. Block it with an overhang or recess (the Highway climb uses a deck lip over a 6-tile recess), keep the wall out of reach, or make the bypass the challenge itself.
- Add a negative stage check proving the skip fails.

### Secrets: noticeable clue, hidden reward
- **The clue is visible; the reward is not.** From the main route the player should notice something off: a cracked slab patch, a lamp and rungs, a slot, a strange wall texture. The reward itself should appear only after a deliberate action, such as dropping in, sliding down, scrolling or climbing.
- Use the camera to hide things: more than 48 px below Nova's feet, more than 176 px above, or more than 128 px to the side of where the main route stands.
- **Rendering gives secrets away.** Static terrain paints only solid tiles, so a room carved into terrain shows the sky through it. Paint interiors with a back wall, or paint hidden rooms as ground (`highwayHiddenCells`). Entities (items, crates, enemies) draw on top of painted ground, so keep them out of view, or they become the clue.
- **Tease optional rewards from the main route** when the way to them is hard to see: a pickup visible at the start of the optional path, a glimpse through a gap Nova could plausibly fit, an item seen far below. The Highway's cut-off deck shows a small pickup at its end from the climb lift.
- **Never imply abilities Nova lacks.** No low slots, crawlspaces or gaps under walls that suggest crouching or sliding; walls meant to block reach the floor.
- **The map top is solid**, but a wall that reaches it is still a climbable wall up to the top of the screen. Check that climbing it gives nothing and crosses nothing.
- Prefer secrets that grow out of the stage's own mechanics (hazards as routes, pit walls) over another enclosure and staircase. Vary the pattern within a stage.
- Every secret has a base-kit exit that cannot trap Nova. Temporary terrain must never close over her.

### Teach, then pressure
- Show each mechanic where failing is harmless, then where failing is forced but safe, then where it costs progress, and only then over a lethal drop.
- Two hazards may combine when they teach the same response (for example "keep moving" for slabs and hanging debris). Do not combine hazards whose correct responses conflict in an intro stage.
- Lethal drops must be visible: a pit whose bottom you can see on screen, or spikes or lava. A drop whose bottom is off screen lands on dry floor and leads back.

## Review checklist (before handing to the user)

1. **Reachability audit.** List every ledge, deck end, floating block and wall face. For each, record whether it can be reached with a jump, a dash jump, or a kick chain, from where, and what is there. Fix anything reachable but empty, and any challenge that can be bypassed.
2. **Camera audit.** At each secret entrance and along the main route next to it, capture a screenshot as the player sees it (Nova standing where the route puts her). Confirm the clue is visible and the reward is not. Check what empty cells show through.
3. **Route checks.** Use `tools/*-route.cjs` drivers with real input: the main route with and without enemies, each secret in and out, failure recovery, and **negative checks**. Negative checks prove that skips fail, that "too hard" approaches fail (a walking jump falls short where a dash jump is required), and that stopping on lethal hazards kills.
4. **Optional-area pass.** Visit every optional area in the browser and ask whether a player would know it is worth reaching, and whether reaching it was fun.
5. **Rhythm read-through.** Write the section table (calm → lesson → pressure → checkpoint → …) and check that rests and checkpoints follow pressure.
6. **Document placements** on the stage page, but do not describe secret placements to the user in chat. They want to discover them in play.

Passing scripted routes proves the stage can be completed, not that it is good. Items 1, 2 and 4 are where the Highway's playtest problems would have been caught.
