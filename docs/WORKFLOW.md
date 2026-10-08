# Workflow

## Understand the task

1. Read startup documents in [AGENTS.md](../AGENTS.md), then relevant pages in [the feature inventory](live/features.md).
2. Inspect the working tree and preserve existing changes. Runtime source is authoritative for implemented behavior.
3. Resolve routine decisions within the authorized scope. Ask only about material missing requirements; ordinary reversible work already requested needs no separate approval.

## Run locally

Source is TypeScript in `src/`. After editing, run `npm install` once, then `npm run build` (or `npm run watch`) to regenerate the committed `js/` output and `index.html` cache hashes. Never edit `js/` directly. Open `index.html` in a modern browser, or serve the repository for a consistent local origin:

```powershell
python -m http.server 8765
```

Open `http://localhost:8765/`. This matches the existing `game` launch configuration in [`.claude/launch.json`](../.claude/launch.json). Canvas 2D, Web Audio, controller discovery, fullscreen, and storage depend on browser capabilities and permissions. Saves belong to the browser origin; changing host/port can expose a different save. Sound initializes on title interaction.

## Gameplay changes

1. Trace the owning subsystem and cross-feature flow before editing.
2. Implement while preserving script order and shared-state contracts.
3. Reproduce bugs first and use appropriate behavioral regression checks. Dependency-free checks in `tools/check-campaign.cjs`, `tools/check-upgrades.cjs`, `tools/check-weapons.cjs`, `tools/check-world.cjs`, `tools/check-presentation.cjs`, `tools/check-stages.cjs`, and `tools/game-harness.cjs` cover campaign/save rules, player inventory, projectile/cast and boss damage rules, world metadata/clock/gate/force/platform behavior, menu/registry/theme/music contracts, expanded-map references/structure and map-backed playable boots; run the relevant scripts with Node when changing those behaviors. `node tools/check-all.cjs [name ...] [--jobs N]` runs every `tools/check-*.cjs` plus the harness boot check in parallel processes and prints full output only for failures (a few minutes on a multi-core machine; `check-wind-reach.cjs` dominates).
4. Run `npm run typecheck`; it must report zero errors under `strict`. Then `npm run build` so the Node checks and browser use the new output. Types do not prove browser behavior.
5. Smoke-test affected behavior and inspect the browser console. For cross-cutting changes, cover new game, intro, selection, movement/combat, boss entry, pause/resume, death/retry, and title return. Exercise persistence/controller paths when affected.
6. Update architecture/flows and useful lessons. Report checks actually performed and verification limits.

`npm run typecheck` is the static check; there is no configured lint, package test runner, or CI command. The standalone Node checks above run directly. Use the available checks above and record their verification limits.

## Stage, art, and music content

- Edit maps/themes in `src/levels.ts`, character maps in `src/art.ts`, sprite construction in `src/sprites.ts` and boss files, or synth/song definitions in `src/audio.ts`, then rebuild.
- Design and review layouts with the [level design guide](plans/campaign-redesign/level-design-guide.md): measurements, reachability and camera audits, and negative route checks.
- Verify map markers, spawn dispatch, collision/hazards, boss-room access, and checkpoint recovery for stage changes. `node tools/check-highway.cjs` (routes in `tools/highway-route.cjs`), `node tools/check-foundry.cjs` and `node tools/check-glacier.cjs` (routes in `tools/glacier-route.cjs`) include seeded complete runs using real input, baseline health/Buster, actual enemies and the normal door/boss/reward lifecycle. `node tools/check-storm.cjs` covers Storm Reactor map metadata, pulse windows, arc push/damage, Spark coil activation and Serpent weakness recovery, then runs the real-input routes in `tools/storm-route.cjs` (main route with and without enemies, every secret in and out, and negative skip checks). Successful completion checks establish playability; separately review the stage's mechanical and exploration challenges. `node tools/check-quarry.cjs` (routes in `tools/quarry-route.cjs`; `--structure` runs only the map and record checks) covers Seismic Quarry's map and records, the Seismic Rhino unit contracts and real-input fights, the whole route with and without enemies through the door, boss and Quake Driver reward, every secret in and out, recovery, negative skip checks and every checkpoint retry (under a minute). `node tools/check-water.cjs` (routes in `tools/water-route.cjs`; `--structure` runs only the map and record checks) covers Tidal Aqueduct's map and records, the water physics contracts through real input, geyser/gate/raft timing, the Tidal Manta unit contracts and real-input fights (Buster-only seeds, Gale Cutter, Cryo Shield, retry), the whole route with and without enemies through the door, boss and Tidal Burst reward, every secret in and out (positioned fixtures for the sump girder, the Gate 5 and Gate 2 rides and the jet climb), negative skip checks, recovery and every checkpoint retry (a few minutes). `node tools/check-vertical.cjs` covers variable-height camera, spawning, world-bottom cleanup and translated-arena behavior. For hands-on Foundry review, serve the repository and open `tools/foundry-playtest.html`: baseline and checkpoint starts use the real game loop with isolated in-memory saves. Recorded main/Heart/Arms replays are regenerated with `node tools/foundry-route.cjs --record`; secret recordings use explicit positioned fixtures with ordinary enemies isolated. Review low and high elevations, lift boarding/transfers, missed-transfer recovery and camera behavior alongside route completion.
- Visually inspect poses, anchors, palettes, terrain edges, and backgrounds for art changes; listen to loops/transitions for audio changes. Stage art follows the [art direction](architecture/art-direction.md). For backdrop work, start the `art-capture` launch configuration (`python tools/capture-server.py 8766`), open `tools/backdrop-visuals.html`, use *Save PNGs* with a tag, then `python tools/contact-sheet.py <stage>-<tag> [scale] [columns]` to compare full-resolution frames in `.captures/` (git-ignored). For Seismic Quarry, *Save Quarry mechanic scenes* in the same page poses tremor tells, rockfall, rubble crack stages, shaking ledges and ram states on the real stage as `earthm-<tag>-NN` frames; boss art has per-boss inspectors (for example `tools/rhino-visuals.html`). For enemy art, `tools/enemy-visuals.html` saves an `enemies-atlas-<tag>` frame of every enemy frame in all five palettes plus `enemies-<stage>-<tag>` scenes with the roster beside Nova. For pickup art, `tools/pickup-visuals.html` saves `pickups-<tag>-NN` frames the same way (three stage views × six animation ticks), and `tools/upgrade-visuals.html` checks permanent-pickup frame sizes and anchors. Browser screenshots are downscaled and unreliable for judging pixels.
- Add sanity checks that prevent broken references or inaccessible progression; avoid per-value duplication tests. `tools/stage-harness.cjs` drives real runtime input with bounded scripts for stage checks. Its optional ordinary-enemy isolation preserves terrain and machinery but does not establish combat completion. Combat routes clear simple enemies with `d.clear`; expanded-roster encounters use `d.fight(x0, x1, label, {approach, min, max})`, which walks in until the encounter spawns and applies each enemy's counter (charge shots for Crawlers and shielded Lancers, jump shots at fliers, jumps over floor waves, spacing from heavy walkers) while keeping Nova inside `min`/`max`.
- Update docs for changed mechanics/contracts and use the stage/art/audio feature pages to locate the owning definitions.

## Documentation-only changes

Inspect implementation, update navigation and the smallest relevant document, check local links, and review factual claims against sources. Do not modify gameplay to conform to documentation. Static review does not prove browser/device behavior.

For delegated documentation, establish skeleton/feature boundaries first, assign distinct files, then integrate and review shared contracts and links.


