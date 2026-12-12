# Giga Y

A single-player browser action platformer starring Giga, an android fighting the orbital AI Zenith. The campaign includes a highway intro, three selectable elemental stages, weapon rewards, and a final citadel with a two-phase boss.

Open `index.html` in a modern browser, or run `python -m http.server 8765` and visit `http://localhost:8765/`. The committed `js/` output runs without installation. To change code, edit TypeScript in `src/`, then run `npm install` once and `npm run build`. Graphics and sound come from JavaScript definitions. `npm run desktop:build` produces a Windows executable and installer with Tauri; see [the desktop build](docs/WORKFLOW.md#desktop-build-tauri).

Default keyboard controls: arrows/WASD to move, Z/J/Space to jump, X/K to shoot (hold for buster charge), C/L/left Shift to dash, Q/E to change weapon, Enter/P to pause, M to mute, F for fullscreen. Keyboard and gamepad bindings can be edited in CONFIG.

Three save slots keep independent campaign progress, upgrades, tank contents, EX clears and achievements locally in the browser. NEW GAME and CONTINUE open the slot picker; replacing an occupied slot requires confirmation. Existing saves appear in Slot 1. Input bindings are shared. Position, lives, health, and weapon energy are session state.

See [documentation](docs/README.md), [current functionality](docs/live/features.md), and [contributor instructions](AGENTS.md).

