# Giga Y contributor instructions

## Startup

Before planning, editing, or running project commands, read:

- `docs/live/glossary.md`
- `docs/GUIDELINES.md`
- `docs/WORKFLOW.md`
- `docs/architecture/README.md`
- `docs/lessons-learned/README.md`
- `docs/flows/README.md`
- `docs/UPDATE.md`

For stage layout work, also read `docs/plans/campaign-redesign/level-design-guide.md`. Then read relevant feature documents. `docs/README.md` is the entry point; `docs/live/features.md` maps functionality to sources and documents. If a required document is missing, report the gap and restore it from repository evidence when documentation repair is authorized; do not invent its contents.

## Project boundaries

- The product is **Giga Y**, a browser action platformer for one player, or two in local co-op (`docs/architecture/coop.md`). The repository directory name is not the product name.
- Source is strict TypeScript in `src/*.ts`. `npm run build` (`tsc` + `tools/stamp-versions.cjs`) emits `js/*.js`, which is committed and loaded by `index.html` as classic scripts in dependency order. Never edit `js/` by hand. There is no framework, backend, bundler, configured linter, or automated test runner.
- Source files are non-module scripts sharing global lexical bindings and mutable `G` state. Never add `import`/`export`. Preserve script order and existing contracts. Shared ambient types live in `src/types/*.d.ts`; declare class fields with `declare`.
- Art, stage maps, music, and effects are authored/generated in JavaScript. Stage content is maintained in `src/levels.ts`.
- Preserve existing user changes. Documentation describes the current working tree, including uncommitted changes, without modifying gameplay unless requested.
- Use existing browser APIs and configured tooling; add dependencies only when required by the requested change.

## Validation and documentation

Use the checks in `docs/WORKFLOW.md` matching the change. Update the smallest relevant architecture/flow document when behavior or boundaries change, and record useful discoveries in lessons learned. Distinguish implementation, limitations, and proposals.

For authorized documentation delegation, give each agent distinct files and source scope. The coordinator maintains shared indexes and reviews cross-feature claims. Use the model requested by the user; delegate only when the task or applicable instructions authorize it.

## Python environment and sandbox

- Run `python <script>` in the standard sandbox (`BypassSandbox: false` where that option exists).
- Python 3.14 is preconfigured, including Pillow and numpy.
- Do not invoke the Windows `py` launcher.
- Do not request sandbox bypass to run Python; use the configured sandbox runtime.


