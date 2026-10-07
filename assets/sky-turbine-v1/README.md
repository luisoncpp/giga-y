# Sky Turbine: ImageGen v1 art proposal

Status: rejected by the owner for high-resolution shading and pixel-resize artifacts. Preserved as comparison evidence; the inspector now uses [v2](../sky-turbine-v2/README.md). Generated with the built-in ImageGen tool, then mechanically imported into Nova Vanguard's pixel grid. This does not implement or unlock Sky Turbine.

Open [the existing backdrop inspector](../../tools/backdrop-visuals.html?stage=wind) through `python tools/capture-server.py 8766`, then visit `http://127.0.0.1:8766/tools/backdrop-visuals.html?stage=wind`. Five views use the real `loadLevel`, `drawBackground`, `drawWorld` and HUD inside an isolated iframe with memory saves. The preview-only importer is [sky-turbine-art.js](../../tools/sky-turbine-art.js); no asset loading is added to production `index.html`.

## Assets

- `source.png`: untouched generated 1254x1254 RGBA sheet.
- `atlas.png`: 256x256 logical atlas, four rows of four 64x64 modules. Each material row has sixteen RGB colors, no dither introduced by conversion, binary alpha.
- `atlas-4x.png`: nearest-neighbor enlarged inspection atlas.
- `tiles/`: 256 individual 16x16 grid cells; assemble the 64px modules from their corresponding four-by-four cells.
- `girder.png`: 64x16 open horizontal truss strip, adapted separately so an alternate terrain cell is one tile high.
- `preview-map.json`: 320x42 static geometry extracted from the published [redesign grid](../../docs/plans/campaign-redesign/stages/05-sky-turbine-redesign.md). Mechanics/actor markers become air. This is a review fixture, not a playable map.
- [prompt.txt](prompt.txt): complete generation prompt.

Atlas modules, left to right:

| Row | 0 | 1 | 2 | 3 |
| --- | --- | --- | --- | --- |
| 0 | Pale steel plates | Recessed louvers | Walkable tread/fascia | Cargo crate |
| 1 | Open horizontal girder | Open column | Fan housing | Conduit/gauge |
| 2 | Rear wall panels | Pipes | Turbine hub | Distant tower |
| 3 | Cloud bank | Wispy clouds | Distant rotor tower | Moored airship |

The importer samples wall/top/alternate pixels through the existing terrain function contract. Neighbor exposure, bevels and collision remain the engine's responsibility. Background props receive a hard palette remap to lower their contrast; interior modules are composed on a scratch layer behind terrain. Review Nova against foreground, rear walls, girders and clouds using **Draw actors** and integer zoom.

Reproduce conversion with `python tools/convert-sky-tiles.py <source.png>`. Crops intentionally belong to this particular generated sheet: ImageGen did not deliver the requested exact output dimensions or uniformly spaced rows. The script asserts its input dimensions. It uses nearest-neighbor resizing, sixteen-color quantization per row and an alpha threshold; these operations adapt the generated art rather than painting a replacement.

Limitations: static fans/airship, generic spike art, no wind tells, no spring-vent art or behavior, no boss. The demonstration actors are manually placed for scale. Converted art is a first proposal and may still need repetition/seam polish before adoption. Do not treat this fixture as a route validation or an approved art-direction implementation.
