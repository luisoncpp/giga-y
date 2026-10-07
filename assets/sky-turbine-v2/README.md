# Sky Turbine: ImageGen v2 art proposal

Status: rejected for repetitive bright terrain, weak foreground/background separation and sparse scenery. Retained as historical evidence; the inspector now loads [v3](../sky-turbine-v3/README.md). Sky Turbine gameplay remains unimplemented.

The built-in ImageGen tool was prompted for a 128px logical sheet with coarse pixel clusters, broad flat shades and simple 32px modules. The untouched output is `source.png`; the full [prompt](prompt.txt) is saved alongside it. It still outputs a larger raster, so [the importer](../../tools/convert-sky-tiles-v2.py) chooses the dominant color in each logical pixel's source region rather than sampling a single potentially noisy edge pixel. It quantizes to at most sixteen colors, snaps alpha, and removes disconnected fragments in isolated prop cells. No modules are stretched to different aspect ratios.

- `atlas.png`: 128x128 native atlas; four rows/columns of 32x32 modules.
- `atlas-8x.png`: exact nearest-neighbor enlargement for inspection.
- `tiles/`: sixty-four 16x16 cells.
- `girder.png`: native 32x16 crop of the horizontal truss, anchored at its top rail.
- `preview-map.json`: static geometry copied from v1's extraction of the published redesign grid.

Module order matches [v1](../sky-turbine-v1/README.md#assets). The [preview-only renderer](../../tools/sky-turbine-art.js) samples the new atlas directly for terrain and uses only uniform 1x/2x blits for props; the earlier 64x112, 128x96, 144x56 and 96x80 stretches are removed. Background contrast still uses a hard palette remap. Every displayed canvas is an integer enlargement of the 256x224 game buffer.

Open [the backdrop inspector](../../tools/backdrop-visuals.html?stage=wind) through the capture server at `http://127.0.0.1:8766/tools/backdrop-visuals.html?stage=wind`. It shows five views, optional actors/HUD, and memory-only saves. [Saved scene evidence](../../docs/references/sky-turbine-imagegen-v2-scenes.png).

Reproduce with `python tools/convert-sky-tiles-v2.py assets/sky-turbine-v2/source.png`. Generation produces approximate enlarged pixel clusters; this import is not an assertion that ImageGen delivers an exact native raster. Static fan/airship poses, generic spikes and demonstration actor placements remain preview limitations. Art approval and full stage implementation are still pending.
