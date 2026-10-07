---
name: stage-art
description: Use when creating or improving Nova Vanguard stage art — backgrounds, parallax layers, interior back walls, terrain tiles or theme palettes. Enforces the SNES-style art direction and the full-resolution capture/review loop.
---

# Stage art

1. Read `docs/architecture/art-direction.md` (rules) and the theme's section in `docs/architecture/graphics.md` (contracts: 512×224 wrapping strips, prerendered level canvas, no collision from backdrops).
2. Start the `art-capture` preview (`.claude/launch.json`), open `/tools/backdrop-visuals.html`, and save a `before` capture for the stage. Add camera views to `VIEWS` in that page if the stage has none.
3. Author art in `src/stage-art.ts` (terrain `wall`/`top`/`alt` functions and backdrops): named ramps per theme, cached modules painted from those ramps, deterministic placement (tile rhythm, `hash2`/`srng`). Light via palette remap tiers, never alpha. Stay within the layer contrast budget.
4. `npm run typecheck`, `npm run build`, then save a new tagged capture and run `python tools/contact-sheet.py <stage>-<tag> 1 4`. Read the sheet and 3× zooms of key views with the Read tool; browser screenshots are too downscaled to judge pixels.
5. Critique against the approved art direction's **validation checklist** and compare with the Magma Foundry reference images in `docs/references/`; iterate, then smoke-test with actors drawn so Nova, enemies and hazards still read first.
6. Run `node tools/check-presentation.cjs` and the stage's `check-*.cjs`; save a before/after sheet to `docs/references/<stage>-<part>-before-after.png`, update the art direction's theme status, and update `graphics.md` for changed contracts.
