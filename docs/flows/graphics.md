# Asset generation and frame rendering

This page records when graphics are built and how a frame reaches the visible canvas. Asset ownership and drawing contracts are in [graphics architecture](../architecture/graphics.md).

## Boot and asset construction

1. The browser creates `#screen`, then loads classic scripts in [`index.html`](../../index.html) order. `core.js` creates the 256×224 offscreen buffer and visible-canvas resize/presentation path; `art.js` defines pixel maps/layouts; `sprites.js` defines painter helpers and `buildSprites()`; `levels.js` defines theme and terrain builders; actors and boss factories load before `game.js`.
2. At the bottom of `game.js`, `buildSprites()` initializes Nova's empty palette/equipment-mask cache and generates common effects/items/projectiles/icons, including permanent heart/capsule/tank art. `heroSprites()` builds a full pose/beam/squash set only on first use of a palette and armor mask; mirrored/flash canvases belong to that set. Pause ownership/fill icons are cached on demand. `buildLogo()` rasterizes the title marks from bitmap-font glyphs. Boss and themed enemy canvases remain lazy: `enemySprites(theme)` builds once per theme, while boss `*Sprites()` factories build on first request and cache in `SPR.boss`.
3. On `startStage`, `loadLevel(id)` combines the map chunks, creates theme canvases if needed, and rasterizes the static terrain canvas. A loaded level reuses its theme canvases; animated lava, door shutter, weather, and screen effects are drawn during frames.

Tidal Manta's recovered row maps load through `manta-art-data.js` and `manta-art.js`, after `bosses2.js` and before `boss-registry.js`. `mantaSprites()` and `mantaPortrait()` cache their canvases in `MANTA_SPRITES` and `MANTA_PORTRAIT`; construction is synchronous and does not fetch PNGs. The encounter selects the same twelve pose keys as its procedural draft and retains the draft's three projectile frames. [Asset provenance and previews](../../assets/tidal-manta-rework-v1/README.md) and the [Manta inspector](../../tools/manta-visuals.html) cover the recovered art and comparison.

Graviton Beetle's row maps load through `beetle-art-data.js` before `beetle-art.js`, `beetle.js` and the boss registry. `beetleSprites()` and `beetlePortrait()` synchronously cache the native body frames and front-anchor bust without PNG loading. Each frame preserves the existing canvas/anchor, and chip/coin sprites use their original painter. [Asset workflow](../../assets/beetle-rework-v1/README.md) and the [browser inspector](../../tools/beetle-visuals.html) cover sources, registration, mirrors, transparency and arena comparison.

Aegis Warden's row maps load through `warden-art-data.js` before `warden-art.js`, `warden.js` and the boss registry. `wardenSprites()` caches six native 64×64 poses anchored at (32,54), while `wardenPortrait()` builds the 40×40 integer crop of the mechanical front anchor. Construction is synchronous; the 28×40 collision body is independent of the padded art canvas. The firing pose's registered muzzle is shared by bolt spawning and charge/flash rendering. [Asset workflow](../../assets/warden-rework-v1/README.md), [browser inspector](../../tools/warden-visuals.html).

Null Architect's native maps load through `architect-art-data.js` before `architect-art.js`, `architect.js` and the boss registry. Cached factories build five body poses and a derived wireframe on 64×64 canvases anchored at the collision centre (32,32), plus a 40×40 front-anchor bust. The destination wireframe shares the runtime facing and body silhouette. [Checkerboard-guided workflow and validation](../../assets/architect-rework-v1/README.md), [browser inspector](../../tools/architect-visuals.html).

## Frame composition

Zenith's pose maps load through `zenith-first-art-data.js`/`zenith-first-art.js` and `zenith-second-art-data.js`/`zenith-second-art.js` after `bosses2.js` and before the registry. `zenithSprites()` caches six first-form poses; the final-stage reveal and each new `Zenith.firstS` reuse that cache. `zenithSecondSprites()` caches five second-form poses in `Zenith.secondS`, registered by the stable reactor on padded 96×96 cells. Pose selection and mirrors are render-only; each form's afterimages capture its own dash sprite. Transformation uses the separately cached procedural `zenithDraftSprites()` set in `Zenith.S`. [First-form workflow](../../assets/zenith-first-form-v1/README.md), [second-form workflow and validation](../../assets/zenith-second-form-v2/README.md).

Zenith's native row maps load after `stage-art.js`, followed by its terrain/backdrop builders and then `levels.js`. The first fortress theme load builds the 256×224 sky and two 512×224 strips synchronously and caches them. Final-map loading prerenders the approved rear walls behind terrain. The inspector only poses actors over production art; it uses saved original captures for its before panels.

Ramparts row maps and painters also precede `levels.js`. On `fortress1` loading, metadata is installed first, concealed cells join the visual mass calculation, then the approved terrain is prerendered with its exposed-top cornice and palette-locked edge shading. Interior and arena walls are composited behind it. This stage selection leaves the shared fortress theme unchanged, including across retries and transitions to Zenith. [Production inspector](../../tools/ramparts-integrated-visuals.html).

`frame(now)` accumulates elapsed time, advances zero to five fixed simulation ticks, draws the active state once, calls `present()`, then requests the next animation frame. Drawing therefore follows browser frames, while animation counters generally follow simulation ticks. Weapon reward updates start each demo and its sound once; repeated renders read that demo without emitting sound. See [audio flow](audio.md).

For play and pause, `drawWorld()` composes in this order:

1. `drawBackground()` draws the sky and wrapping far/mid parallax canvases (0.12/0.35 camera factors), then the optional `nearC` strip at 0.65. Sky Turbine supplies eight cached `nearFrames`, selected by traversal age without mutating the world; its rotors freeze during pause and other traversal freezes.
2. During specified electric-theme tick windows, a translucent screen flash is placed over that background.
3. A temporary camera shake translation wraps the world layer: prerendered tiles and live lava/door, dynamic gates/controls and full machinery warnings, checkpoints, moving platforms, other entities, boss, player, player shots, enemy shots, effects, fake-wall terrain crops, and the helmet detector. Fake walls are visual-only; hidden-cell regions are included automatically, and optional pixel-space rectangles in `LevelDef.fakeWalls` can add more cover without changing collision.
4. After restoring the translation, `drawWeather()` places theme particles over the whole world view. Ice snow, fire embers, electric rain, or fortress motes are selected by theme.
5. `drawPlay()` adds the HUD, ready/stage/boss/victory text, and finally a full-screen white damage flash when `G.flash` is positive. Pause draws the same world and HUD before its opaque weapon/config panel.

Title, story, stage-select, stage-intro, weapon-get, game-over, ending, and config states each draw their own background and UI directly into `ctx`; the state dispatch in `STATES` selects one draw function. These screens reuse theme strips, starfield, boss/player sprites, panels, bitmap text, and scaled sprite drawing where needed. HUD and menu overlays are anchored in logical screen coordinates, not camera coordinates.

## Presentation and resize

`resize()` runs at boot and on the window `resize` event. It multiplies viewport dimensions by `devicePixelRatio` for the visible backing canvas, applies viewport CSS dimensions, and computes an integer scale that fits the 256×224 buffer. `present()` clears to black and centers the buffer, preserving crisp pixels. Aspect-ratio slack becomes bars. When the viewport is physically smaller than the logical buffer, scale is clamped to 1, so centered pixels outside the viewport are cropped. Browser/device-specific rendering still needs visual checking when display code changes.

## Cross-feature boundaries

World tile authoring/prerender/camera behavior is documented in [stage traversal](world.md); Nova's pose choice and muzzle placement are in [player movement and combat](player-combat.md); boss actors own their sprite poses and direct-drawn beams in [boss encounters](bosses.md). Campaign state selection and HUD meaning are described in [campaign flow](campaign.md).
