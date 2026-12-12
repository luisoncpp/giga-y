# Guidelines

## JavaScript and architecture

- Prefer early returns and small, focused functions. Aim for at most three parameters, 30 lines per function, and 200 lines per source file for new code when practical; existing game files exceed these targets. Do not rewrite them merely to meet a limit.
- When positional booleans or long argument lists are ambiguous, use comments such as `/*delayInMs=*/5000`. Keep existing interfaces compatible.
- Extract helpers for reusable or complex behavior, not merely to group unrelated assignments.
- Prefer explicit state/classes for stateful actors, consistent with `Player`, `Enemy`, and `Boss`.
- The application uses classic scripts with shared globals. Place changes with the owning subsystem and preserve `index.html` load order. A module conversion needs an explicit design and verification of the shared contracts.
- Separate simulation (`update`) from rendering (`draw`). Gameplay timers and velocities use simulation ticks; drawing may run at a different rate.
- Use existing tile, sprite, input, audio, and collision helpers. Preserve logical resolution, anchors, world/screen coordinates, and entity lifecycle conventions.

## Content and documentation

- Stage definitions, character art, palettes, and song notation are maintained directly in JavaScript. Update their owning source definitions and inspect the resulting game behavior.
- Document observable behavior, contracts, ownership, and constraints. Link authoritative code instead of copying full implementations.
- Describe current limitations candidly; do not present comments, intentions, or roadmap ideas as implementation.
- Keep docs concise, use relative Markdown links, and define project terms in the glossary.

## Verification

- Check behavior/outcomes; avoid tests duplicating constants, CSS, source text, or other tests. Never hard-code player-facing wording (labels, boss/weapon names, dialog, messages) in a check: compare against the `SCREEN_TEXT` entry the game uses, or assert state instead.
- No test runner or lint command is configured. Follow [WORKFLOW.md](WORKFLOW.md); do not imply unavailable tools passed.
- Match validation to scope. Documentation-only changes need link and factual review, not new gameplay tests.


