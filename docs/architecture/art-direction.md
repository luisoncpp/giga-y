# Art direction

Nova Vanguard targets the look of 16-bit (SNES-era) action platformers: dense, mechanical, believable places drawn on a 16 px grid with hard pixel shading. This page states the rules all stage art follows. It is a style contract, not a description of every theme. The [Magma Foundry pilot](#magma-foundry-pilot) is the first stage that meets it; other themes still use the earlier shape-drawn backgrounds described in [graphics](graphics.md).

## Principles

1. **Construct, don't sketch.** Scenery is built from repeated 8/16/32 px modules (panels, girders, pipes, rock courses) on the tile grid, like a tilemap. A single ellipse or rectangle of flat colour is never a finished object.
2. **Every material has a ramp.** Each material uses 3–5 shades from one hue family: outline/seam, shadow, base, light, and a 1 px specular highlight. Neighbouring materials use different ramps so they read apart.
3. **One light, everywhere.** Key light comes from the top-left: top and left edges are lit, bottom and right edges shadowed. A theme may add a coloured *accent light* (lava glow from below, a monitor, a window) that only tints rims facing it.
4. **Depth is a contrast budget.** Each layer is darker, cooler and lower-contrast than the one in front of it. Only the playfield gets full contrast, black seams and white highlights, so actors and collision always read first.
5. **Structure before detail.** Lay down the big vertical/horizontal lines (columns, beams, pipe runs, floor bands) first, then fill in panels, then add sparse details (rivets, gauges, lamps). Detail density should be even, not random noise.
6. **Pixel-clean.** No anti-aliasing, alpha blending or smooth gradients in static art. Use hard steps and ordered (checker/Bayer) dithering only for transitions between two shades of the same ramp. Avoid single stray pixels ("pillow shading" and noise speckle).
7. **Original art.** Commercial games are mood references only. Do not trace or copy their tiles, palettes or layouts.

## Layer budget

| Layer | Scroll | Contrast | Value range | Content |
| --- | --- | --- | --- | --- |
| Sky | Screen-fixed | Very low | Theme-specific | Banded gradient with 2 px checker dithering between bands |
| Far parallax (`farC`) | 0.12 | Low | Dark, desaturated, shifted toward the sky hue | Distant silhouettes with a 2–3 shade ramp and a rim lit by the sky/accent light |
| Mid parallax (`midC`) | 0.35 | Medium | Below foreground highlights | Large structures with 4 shade ramps, seams and rivets, no black outline |
| Interior back wall | 1.0 (prerendered) | Medium-low | Darker and cooler than terrain | Tiled modules behind carved rooms |
| Rear machinery / props | 1.0 (prerendered) | Medium | Between back wall and terrain | Non-colliding installations around hazards |
| Terrain / actors | 1.0 | Full | Full range, near-black seams, near-white highlight | Everything the player collides with or fights |

Non-colliding art must never look like a solid surface the player could stand on: no lit top caps on back-wall ledges, and prop tops darker than terrain tops.

## Palette rules

- A theme defines named ramps (for example `steel`, `rust`, `glow`) in its art source and reuses them; ad-hoc hex values inside drawing code are avoided.
- Ramps step in both value and hue: shadows shift cool (toward purple/blue), highlights shift warm (toward yellow), except under a coloured accent light.
- Keep each layer to about 12–16 colours, in the spirit of a 16-colour SNES sub-palette.
- Emissive colours (lava, lamps, screens) are the only saturated near-white values outside the playfield, and stay small.

## Authoring technique

- **Cached modules from named ramps.** Each module (panel, lattice column, pipe bundle, grate) is painted once into a small cached canvas using only its theme's named ramp keys; small intricate details (gauges, flares, hooks) are row-string pixel maps drawn with `Painter.map`, like [`HERO_ART`](../../src/art.ts). Placement code decides *where* modules go (columns every N tiles, beams every N rows, ports on the same rhythm), not what they look like.
- **Light by palette swap.** Accent light on prerendered art remaps ramp colours to warmer/brighter counterparts in tiers with dithered edges; never alpha-blend.
- **Deterministic placement.** Layout uses tile coordinates and `hash2`/`srng` seeds, so the same map always renders the same art.
- **Wrap-safe parallax.** Parallax strips are 512 × 224 and wrap horizontally; modules that cross x = 512 are drawn twice.
- **Review the pixels.** Use [the backdrop inspector](../../tools/backdrop-visuals.html) to render fixed camera views of a stage. Served through `tools/capture-server.py` (the `art-capture` launch configuration), its *Save PNGs* button writes 1× frames to `.captures/`, and `python tools/contact-sheet.py <stage>-<tag>` tiles them into one sheet for before/after comparison.

## Magma Foundry pilot

[`src/backdrop-art.ts`](../../src/backdrop-art.ts) owns the Foundry's backdrop modules and ramps; [`src/levels.ts`](../../src/levels.ts) calls them from the `fire` theme's `far`/`mid` painters and from `paintFoundryBackWall()`.

- **Sky:** soot-maroon at the top to a furnace-orange horizon, with dithered band edges.
- **Far:** a desaturated plum refinery skyline (cooling towers, stacks with flare caps, gas holders, pipe racks) rim-lit orange from the horizon glow, with dithered smoke banks.
- **Mid:** riveted tanks, lattice girder towers with X-bracing, pipe runs with flanges and a gantry crane in a steel ramp with orange underglow.
- **Interior back wall:** cool steel-violet riveted wall panels between structural columns, horizontal pipe bundles at fixed heights, and sparse furnace grates whose glow is the only warm element. The wall stays darker and cooler than the brick terrain.
