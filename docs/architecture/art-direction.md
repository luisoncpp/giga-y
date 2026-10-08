# Art direction

Nova Vanguard targets the look of 16-bit (SNES-era) action platformers: dense, mechanical, believable places drawn on a 16 px grid with hard pixel shading. This page states the rules all stage art follows. It is a style contract, not a description of every theme.

**Status:** approved by the project owner on 2026-10-05. The [Magma Foundry](#magma-foundry-reference) is the reference implementation; [Highway Ruins](#highway-ruins) follows it: new or reworked stage art must meet the same [validation checklist](#validation-checklist) and should look like it belongs beside it. See [theme status](#theme-status) for which stages still use the earlier shape-drawn art described in [graphics](graphics.md).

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

## Validation checklist

A stage's art is accepted when every item holds, judged on full-resolution captures (not browser screenshots):

- [ ] **Construction:** no finished object is a lone flat ellipse or rectangle; scenery is built from repeated modules on the 16 px grid.
- [ ] **Ramps:** every material draws from a named ramp in `src/stage-art.ts`; no ad-hoc hex values in drawing code except documented gameplay cue colours.
- [ ] **Light:** top/left edges lit and bottom/right shaded on every layer; accent light only via palette-remap tiers, never alpha.
- [ ] **Depth budget:** sky < far < mid < back wall < rear machinery < terrain in contrast; the back wall differs from terrain in hue as well as value.
- [ ] **Structure:** large structural lines (columns, beams, courses) form a regular frame; details (ports, gauges, lamps) follow that rhythm instead of random scatter, and no two similar details collide.
- [ ] **Clean pixels:** no screen-door dither overlays, stray single pixels or speckle noise; dithering only between two shades of one ramp.
- [ ] **Readability:** with actors drawn, Nova, enemies, shots and hazard tells read first; walkable tops are unmistakable, non-colliding art never looks walkable, and gameplay cues (warning glows, amber endpoint lamps, hazard stripes on crush/stop zones only) keep their meaning.
- [ ] **Material semantics:** orange/yellow glow means heat or danger only; safe platforms use a distinct material (Foundry: brass girders).
- [ ] **Seams:** parallax strips wrap at 512 px; interior/exterior boundaries end in a structural member (beam or cap), not a flat cut.
- [ ] **Evidence:** a before/after sheet is saved under [docs/references](../references/), an actor smoke capture shows no console errors, `node tools/check-presentation.cjs` and the stage's `check-*.cjs` pass, and this page's theme status is updated.

## Theme status

| Theme | Stage | Status |
| --- | --- | --- |
| `fire` | Magma Foundry | Approved reference (terrain, back wall, rear machinery, sky/far/mid). The ladle platform deck keeps its warm sprite by choice. |
| `city` | Highway Ruins | Reworked to the Foundry standard (terrain, interiors, piers/girders/gantry posts, sky/far/mid); awaiting the project owner's review. |
| `ice` | Glacier Base | Reworked to the Foundry standard (terrain, slippery ice, icicles, cave/plant/lair back walls, sky/far/mid); awaiting the project owner's review. The thin-ice, ice-block and floe skins keep their earlier sprites. |
| `elec` | Storm Reactor | Reworked to the Foundry standard (terrain, alternate trusses, switch-room and capacitor back walls, arc emitters, rod masts, lift rails, sky/far/mid); awaiting the project owner's review. Pulse cells, arc beams and the Spark coil keep their mechanic art in `world-art.ts`; spikes, the boss shutter and the cracked cabinet seal have Storm skins. |
| `wind` | Sky Turbine | [ImageGen v3 art](../../assets/sky-turbine-v3/README.md) integrated into the real stage at the owner's request: dark steel/copper, complete platform finishes, subdued rooms and three parallax layers. Recoloured 2026-10-07 at the owner's request: the purple sky/backdrop is now a dusk-blue sky with blue-grey far/mid/near layers and cool slate steel (copper stays warm); [captures](../references/sky-turbine-bluesky-scenes.png). Gameplay skins (wind fans, spring vents, airship decks) now share the stage's slate-steel and copper ramps instead of the earlier pale-cyan sprites, with a rotating native rotor in the fans and gore seams on the airship envelope; cyan lamps and white/amber streaks remain the cue colours ([before](../references/sky-turbine-gameplay-before.png), [after](../references/sky-turbine-gameplay-after.png)). Colour pass at the owner's request: saturated cobalt-to-cyan sky with a warm peach horizon, sunlit cream cloud tops over blue shadows, and richer navy steel with brighter copper; far/mid/near stay darker and less saturated than the playfield ([scenes](../references/sky-turbine-vibrant-scenes.png)). Foundry/Storm **after** captures remain the quality references. |
| `earth` | Seismic Quarry | Reworked to the Foundry standard (stratified sandstone terrain, gravel bench caps, timber trestles, drill-steel spikes, mine and rock back walls, sky/far/mid) together with its mechanic skins (hanging stones, dust lanes, rubble, ledges, boulder rams, sandstone seal), clue dressing, Seismic Rhino poses and portrait and a violet enemy palette; awaiting the project owner's review. See [Seismic Quarry](#seismic-quarry). |
| `fortress`, `water`, `nature`, `gravity` | Remaining stages | Earlier shape-drawn art; rework with each stage's implementation. |

Known shared limitation: parallax layers are screen-anchored vertically, so tall stages show no vertical parallax yet.

Boss shutters in all five playable stages share Storm Reactor's riveted blast-slat construction, with named stage ramps in `SHUTTER_RAMPS`. Highway, Foundry, Glacier and Citadel shutters are reworked; Storm's reference pixels are retained. Citadel's surrounding stage art remains in the earlier style. Review [closed, retracting and open doors](../../tools/door-visuals.html) beside Nova; [before/after evidence](../references/doors-before-after.png).

Upward and downward spike tiles in all six playable stages use authored painters in [`stage-art.ts`](../../src/stage-art.ts): Highway has sharpened, ribbed rebar with rust at its roots; Foundry has steel teeth with small hot tips; Glacier has unequal faceted ice shards fused into an ice bed; Citadel has bevelled violet-steel blades. Storm retains its charged electrodes; Seismic Quarry has hexagonal drill steels driven into a rubble bed. Points taper away from their base and stay separated across tile seams; the remaining expansion themes use the corrected generic taper in `levels.ts`. These are cached 16×16 art skins and do not change lethal tile collision. Review [spike tiles and stage scenes](../../tools/spike-visuals.html), [before/after tiles](../references/spikes-before-after.png) and [actor scenes](../references/spikes-scenes-before-after.png). Foundry currently has no spike cells, so its scene uses a display fixture; expansion stages remain unimplemented.

Regular enemies are actors, so they use full playfield contrast: three cel-shaded materials per theme (main armor, contrasting trim, cool steel) chosen to stand apart from that stage's backdrop hue, with hue-shifted ramps and a glowing eye. Contract and palette table: [enemy art](enemies.md#enemy-art); [before/after scenes](../references/enemy-scenes-before-after.png).

## Magma Foundry reference

[`src/stage-art.ts`](../../src/stage-art.ts) owns the Foundry's terrain functions, backdrop modules and ramps; [`src/levels.ts`](../../src/levels.ts) uses them as the `fire` theme's terrain and `far`/`mid` painters and from `paintFoundryBackWall()`.

- **Sky:** soot-maroon at the top to a furnace-orange horizon, with dithered band edges.
- **Far:** a desaturated plum refinery skyline (cooling towers, stacks with flare caps, gas holders, pipe racks) rim-lit orange from the horizon glow, with dithered smoke banks.
- **Mid:** riveted tanks, lattice girder towers with X-bracing, pipe runs with flanges and a gantry crane in a steel ramp with orange underglow.
- **Terrain:** warm gunmetal plates with full-contrast bevels, rivets and a near-white tread edge on walkable tops, so collision reads first against the cool wall; interiors of large masses step one shade darker. Alternate tiles are brass open trusses with transparent gaps, a distinct safe-platform material.
- **Rear machinery:** press frames, lift rails, carrier tracks, the hoist, steam stations (finned exchanger, pressure line and gauge), vent grate frames and the riveted trim under ceilings share a neutral rig-steel ramp (`FOUNDRY_RIG`) between the wall and terrain in contrast. Yellow/black hazard bands appear only on crush zones and travel buffers; amber lamps remain the landing/endpoint cue, and vent grates keep their warning glow.
- **Before/after evidence:** [backdrops](../references/foundry-backdrop-before-after.png), [terrain](../references/foundry-terrain-before-after.png), [press frames and lift rails](../references/foundry-rig-before-after.png), [steam stations and ceiling trim](../references/foundry-steam-before-after.png).
- **Interior back wall:** cool steel-violet riveted wall panels between structural columns, horizontal pipe bundles at fixed heights, and sparse furnace grates whose glow is the only warm element. Wall gauges are skipped near steam stations, which carry their own. The wall stays darker and cooler than the gunmetal terrain.

## Highway Ruins

[`src/stage-art.ts`](../../src/stage-art.ts) owns the `city` theme's ramps (`HIGHWAY_*`), terrain functions and backdrop modules; `paintHighwayRuins()` in [`src/levels.ts`](../../src/levels.ts) places them. The shared truss (`trussPx`), cloud-bank and rig helpers take a ramp, so both stages draw the same constructions in their own materials.

- **Sky:** indigo zenith to a low rose horizon with dithered band edges.
- **Far:** a dusk downtown skyline (setback towers, spires and antenna masts with small red beacons) in a desaturated violet ramp, rim-lit on the left; window grids light in floor runs, not scattered dots. A banded sun sliced by haze sits low behind it, with stratus banks and a distant freeway along the horizon.
- **Mid:** ruined blocks whose roofs step down toward a broken side with floor slabs and rebar sticking out, a tower crane, a water tower and billboard frame, and a viaduct on hammerhead piers with one collapsed span; warm windows stay small.
- **Terrain:** pale warm precast concrete, distinct in hue from the violet sky and cool rear structures: an 8 px precast band every 64 px (aligned with both road levels), staggered 32×28 board-formed panels with form-tie holes, and hashed rain-stain, spalled-rebar, repair-patch and weep-pipe variants, one shade darker at depth 3. Walkable tops are an asphalt road: a near-white kerb edge, lane dashes and the slab lip. Collapsing slabs (`WORLD_ROAD`) reuse these ramps so they read as the same road, while their crack network and the pale cracked block keep the "breakable" cue. Alternate tiles are galvanised teal sign-gantry trusses with transparent gaps, the safe-platform material.
- **Rear structures:** round piers with hammerhead caps, bearing pads, lift lines, a clamped drain pipe and footings (`HIGHWAY_PIER`), steel girders under the remaining deck, lattice gantry posts, free-standing lift rails with capped tops and hazard buffers, and W-beam guardrails share the cool `HIGHWAY_RIG`/pier ramps between the interiors and the terrain. Amber reflectors and the pier lamp keep their cue colour.
- **Interiors:** the pier alcove, ruin cache and the recess under the deck lip get a cool blue-violet back wall of tie-holed panels (conduit, stain and rust variants), a lintel under ceilings, a kerb over floors, dithered terrain shadows, jambs where a room opens outside, and one small caged lamp each.
- **Before/after evidence:** [backdrops](../references/highway-backdrop-before-after.png), [terrain, piers and interiors](../references/highway-terrain-before-after.png).

## Glacier Base

[`src/stage-art.ts`](../../src/stage-art.ts) owns the `ice` theme's ramps (`GLACIER_*`), terrain functions and back-wall modules; `paintGlacierBackWall()` in [`src/levels.ts`](../../src/levels.ts) places them.

- **Sky:** polar night, navy zenith to a slate-teal horizon with dithered band edges.
- **Far:** stars and two aurora curtains broken into folds by an envelope; two faceted mountain ranges (lit west faces, shaded east faces, stepped snowlines and gullies) rim-lit teal by the aurora, valley fog banks, a distant radome and mast with a red beacon, and an ice shelf on the horizon.
- **Mid:** seracs of slanted-top ice facets with snow on each cut, a research station (radome, comms mast with dish, stilted huts with cool lit windows, pipeline on a trestle), snowed-in pines and a drift field. Windows are cool because warm glow means heat or danger.
- **Terrain:** desaturated steel-blue glacier ice: an 8 px grey-violet firn stratum with pebbles every 64 px, then staggered 32×28 cleaved blocks with a lit fracture facet and shaded corner, with bubble-trail, frozen-stone and fracture variants, one shade darker at depth 3. Walkable tops are packed snow whose depth drifts per 8 px segment. Slippery `i` tiles are saturated clear ice with sheen streaks and no snow, so they stay distinct from terrain, pale thin ice and the cobalt ice block. Ledges over air carry tapered icicles on a 5 px rhythm.
- **Interiors:** ice caves get low-contrast indigo flowstone flutes, fused ice pillars every 12 columns (flared into ceilings and floors), darker strata every 6 rows (no lit tops, so they never read as ledges), stalactite fringes under ceilings, low drifts over floors and a cyan crystal cluster per bay whose light is a teal palette-remap tier. The refrigeration plant uses frosted teal-grey panels (rib, fan grille, coolant risers with a sight glass, hatch) between lattice columns, beams, ceiling pipes with frost drips, cyan status lamps and thermometers; the lair uses the same modules in darker navy with red alert lamps. Openings to the outside end in a strata band or beam above and jambs at the sides.
- **Before/after evidence:** [backdrops](../references/glacier-backdrop-before-after.png), [terrain and interiors](../references/glacier-terrain-before-after.png).

## Storm Reactor

[`src/stage-art.ts`](../../src/stage-art.ts) owns the `elec` theme's ramps (`STORM_*`), terrain functions, parallax painters, rear-machinery painters and back-wall modules; `paintStormDetails()` in [`src/levels.ts`](../../src/levels.ts) places them from the stage's `stormInteriors`, `stormEmitters` and gimmick records. Cyan and near-white stay reserved for pulse cells and arc beams, so no static art uses them.

- **Sky:** storm night, violet-black zenith to a bruised violet horizon with dithered band edges.
- **Far:** an overcast shelf with a wavy, lightning-rimmed underside over flat-based cumulus rolls (billows lit top-left, shaded creases, a lavender rim on the base); a transmission line of lattice pylons every 128 px with sagging conductors and red beacons, in front of a reactor complex (containment dome, cooling towers, beaconed stacks, turbine halls with window runs).
- **Mid:** the substation yard: busbar gantries with hanging insulator strings, transformers (radiator fin bank, conservator drum, three bushings), breaker poles on lattice stands, lightning masts, a control house with two cool windows and the yard wall. Insulators use a dark porcelain ramp (`STORM_PORCELAIN`).
- **Terrain:** switchgear-green painted steel, distinct in hue from the violet sky, the navy pulse cells and the blue-violet interiors: an 8 px cable-tray course (three jacketed cables, clamps every 16 px) every 64 px, then staggered 32×28 plates with louvre, breaker-lever, conduit and label variants, one shade darker at depth 3. Walkable tops are a grating deck with a near-white nosing. Alternate tiles are zinc trusses (`STORM_GIRDER`), the safe-platform material; the roof rod crossbars use them too.
- **Rear machinery** (`STORM_RIG`): porcelain-capped emitter sockets in the ceiling above each arc beam's dynamic nodes, strike plates set into dry floor where a beam lands, lattice rod-mast legs under each roof crossbar, and guide rails with brackets, a head beam and a bottom buffer for both ride lifts.
- **Interiors:** dark blue-violet switch rooms: 32 px panels (rib, switchgear cabinet, cable run, louvre) between bus-duct risers every 12 columns, beams every 6 rows with a caged violet lamp mid-bay, ceiling cable trays, cabled skirting and panel voltmeters above floors. From the capacitor bank east (including the arena) capacitor cans stand on the floor every 4 columns, and their charge bands light the wall through a violet palette-remap tier (`STORM_WALL_GLOW`). Openings to the outside end in a beam above and jambs at the sides.
- **Gameplay skins:** spikes are a charged needle bed (tapered electrode prongs with gaps, pale-yellow tips, on a busbar rail with porcelain studs); the boss shutter is a riveted blast door of 8 px slats between guide channels with a hazard band on its closing edge and a housing for the live red/amber lamp; the relay cabinet's cracked seal is a pale strapped seal plate split by an open fracture, distinct from the darker terrain plating so it still reads as breakable.
- **Weather:** rain falls only outdoors; streaks over terrain, the carved interiors, the arena and the hidden cabinet are dropped.
- **Before/after evidence:** [backdrops](../references/storm-backdrop-before-after.png), [interiors](../references/storm-interiors-before-after.png), [shutter, seal and spikes](../references/storm-skins-before-after.png).

## Seismic Quarry

[`src/stage-art.ts`](../../src/stage-art.ts) owns the `earth` theme's ramps (`QUARRY_*`), terrain functions, spike painter, parallax painters and back-wall modules (registered in [`src/themes.ts`](../../src/themes.ts)); `paintQuarryDetails()` in [`src/levels.ts`](../../src/levels.ts) places the interiors, rear dressing and clue dressing; the mechanic skins live in [`src/world-art.ts`](../../src/world-art.ts).

- **Sky:** a dusk over the pit, slate-navy zenith to a dusty rose band that shows between the mesas and the far wall.
- **Far:** a stepped mesa skyline rim-lit by the low sun, dark stratus banks, then the terraced far wall of the pit: six benches whose lit floors follow the wall's bays, faces with drill lines that darken toward their foot, gullies with a lit east wall, two haul ramps, a tiny headframe and power poles on its rim, and dust banked at its foot.
- **Mid:** the mine plant in a slate-steel ramp: a lattice headframe with its sheave and winder house, an inclined conveyor gallery on trestle bents up to a corrugated screening house with a hopper, twin ore silos, spoil cones lit on their west slopes, timber poles and the haul-road floor. Its few windows are cool.
- **Terrain:** stratified sandstone, distinct in hue from the navy sky and the violet-umber mine walls: every 64 px a 6 px umber shale parting with pebbles, a 26 px ochre bed, a 4 px pale marker bed and a 28 px browner bed. Each bed is lit along its top, rounds into shadow toward an undercut base and carries broken lamination lines; joints fall on hashed 16 px boundaries, and hashed segments add drill-hole half-pipes, pebble lenses and iron stains, one shade darker at depth 3. Walkable tops are a pale packed-gravel bench cap with a near-white lip. Alternate tiles are weathered grey-brown timber trestles (plank deck, posts, one brace, transparent gaps), the safe-platform material; the crag shelf, the ram A lip, the ore crate and the gantry ledge use them.
- **Interiors:** `rock` pockets (the Fault below row 14, the drift, boulder chamber and chimney, the lip recesses, the lamp cave) are blasted rock in ragged courses with darker bedding bands and scree on the floor; where they open to the outside the rock breaks off in a ragged edge with a dark rim. `mine` rooms (the mine drift, cache headroom, winze, ram gallery and the arena) add timber sets every 8 columns (squared posts with iron straps and footings, knee braces, a cap beam with lagging under the ceiling), narrow-gauge track over floors and a caged bulkhead lamp under each cap mid-bay, whose light is a warm palette-remap tier (`QUARRY_MINE_GLOW`); their openings end in a cap above and posts at the sides. The ore bin is plank-lined. The wall is painted behind crumbling-ledge and seal cells, so a fallen winze ledge shows mine wall, not sky.
- **Rear and clue dressing:** a timber gantry frame (two braced legs, a head beam and hanger rods) carries the far-rim ram frames; an iron strike plate with a hazard band is set into the floor under every ram (the crush zone). The Fault has iron staple rungs down its west face and an amber lamp at row 13; a mine cable clamped to the mountain face ends in an amber lamp above the ram gallery portal; the ore bin is a strapped timber box with a lit, walkable lid around the sandstone seal. Amber stays the clue and lamp cue colour; hazard stripes appear only on ram crush faces and strike plates.
- **Mechanic skins** (built from the same ramps): hanging rocks and boulders are angular cel-shaded sandstone with a bedding line and a crack, wedged under a short ceiling crack by two chock stones, and wobble during the tell; the tell adds twin dust streams down each drop lane with a puff and blinking amber brackets on the landing floor, and grit sifting from the ceiling across the trigger zone. Rubble is three packed stones under a gravel cap (a walkable top) whose cracks open in two stages over its last 60 ticks. Crumbling ledges are sandstone slabs under the bench cap with a ragged underside and hairline fractures that widen and brighten while they shake. Boulder rams are a dressed, iron-strapped boulder under a lit iron cap plate (the ride surface) with strap lamps that light through the warning and a hazard-banded iron shoe, hung by a chain from a timber guide frame with a sheave block; the shared floor shadow and brackets remain the tell. The cracked seal is a pale dressed sandstone plug split by an open fracture with snapped iron staples.
- **Boss and enemies:** Seismic Rhino is a mining machine in construction-yellow armour over a slate frame (seamed carapace plates rising to a shoulder hump, exhaust stacks, a flank emitter port, brass knee bearings, a slate helmet with a red visor and a grooved rock-drill horn that flares amber in its warnings), with its own 40×40 portrait. Regular enemies use a violet main armour with bone trim on this stage, which reads against both the ochre ground and the dusk backdrop.
- **Before/after evidence:** [backdrops](../references/quarry-backdrop-before-after.png), [interiors and clue dressing](../references/quarry-interiors-before-after.png), [rams, stones and gantry](../references/quarry-mechanics-before-after.png), [tells, rubble, ledges and seal](../references/quarry-tells-before-after.png), [Seismic Rhino](../references/quarry-rhino-before-after.png), [arena](../references/quarry-rhino-arena-before-after.png). The tells sheet's "before" already shows the new terrain; only its skins are the earlier ones.
