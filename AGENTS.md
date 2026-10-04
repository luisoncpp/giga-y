# Nova Vanguard contributor instructions

## Startup

Before planning, editing, or running project commands, read:

- `docs/live/glossary.md`
- `docs/GUIDELINES.md`
- `docs/WORKFLOW.md`
- `docs/architecture/README.md`
- `docs/lessons-learned/README.md`
- `docs/flows/README.md`
- `docs/UPDATE.md`

Then read relevant feature documents. `docs/README.md` is the entry point; `docs/live/features.md` maps functionality to sources and documents. If a required document is missing, report the gap and restore it from repository evidence when documentation repair is authorized; do not invent its contents.

## Project boundaries

- The product is **Nova Vanguard**, a single-player browser action platformer. The repository directory name is not the product name.
- `index.html` loads classic JavaScript scripts in dependency order. There is no package manifest, build step, framework, backend, configured linter, or automated test suite.
- Runtime files share global lexical bindings and mutable `G` state. Preserve script order and existing contracts; do not assume ES modules or TypeScript facades.
- Art, stage maps, music, and effects are authored/generated in JavaScript. Stage content is maintained in `js/levels.js`.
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


