# Giga Y

A browser action platformer for one or two local players starring Giga, an android fighting bad guys that are robots as well. The campaign includes a highway intro, 8 selectable elemental stages, weapon rewards, and 3 final fortress levels.

Open `index.html` in a modern browser, or run `python -m http.server 8765` and visit `http://localhost:8765/`. The committed `js/` output runs without installation. To change code, edit TypeScript in `src/`, then run `npm install` once and `npm run build`. Graphics and sound come from JavaScript definitions. `npm run desktop:build` produces a Windows executable and installer with Tauri; see [the desktop build](docs/WORKFLOW.md#desktop-build-tauri).

Each new game asks for a character. **Giga** fires a charge cannon, finds armor upgrades and takes a weapon from each boss. **One** fights with a saber (three-hit combo, charged slash, double jump), wears no armor, and turns each boss weapon into a technique: hold up or down and press shoot.

Default keyboard controls: arrows/WASD to move, Z/J/Space to jump, X/K to shoot (hold for buster charge), C/L/left Shift to dash, Q/E to change weapon, Enter/P to pause, M to mute, F for fullscreen.

A second player can join at any time by pressing START on a second gamepad, and plays the other character. To play with one keyboard and one gamepad, turn on `P1 KEYBOARD + P2 GAMEPAD` in CONFIG. Keyboard and gamepad bindings can be edited in CONFIG.

Three save slots keep independent campaign progress, upgrades, tank contents, EX clears and achievements locally in the browser. NEW GAME and CONTINUE open the slot picker; replacing an occupied slot requires confirmation. Existing saves appear in Slot 1. Input bindings are shared. Position, lives, health, and weapon energy are session state.

See [documentation](docs/README.md), [current functionality](docs/live/features.md), and [contributor instructions](AGENTS.md).

