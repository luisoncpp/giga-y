# Controls and configuration

`src/core.ts` owns action bindings, browser input listeners, gamepad polling, action edges, and binding labels. `src/game.ts` owns the CONFIG screen. The shared contract uses `ACTIONS`, `SLOTS`, `DEFAULT_BINDS`, and `Input`; gameplay and menus consume `btn`, `btnp`, and derived `ui_*` actions.

## Actions and defaults

Each supported action has three slots per device. Keyboard tokens are `KeyboardEvent.code` values. Pad tokens are button (`bN`), signed axis direction (`aN+` / `aN-`), or cardinal hat direction (`hN` plus `u/r/d/l`). Defaults in `DEFAULT_BINDS` are:

| Action | Keyboard slots | Gamepad slots |
| --- | --- | --- |
| Up / Down | Up/W / Down/S | button 12 / axis 1−; button 13 / axis 1+ |
| Left / Right | Left/A / Right/D | button 14 / axis 0−; button 15 / axis 0+ |
| Jump | Z, J, Space | button 0 |
| Shoot | X, K | button 2 |
| Dash | C, L, left Shift | button 1, button 3 |
| Previous / next weapon | Q / E | buttons 4, 6 / buttons 5, 7 |
| Pause | Enter, P | buttons 9, 8 |
| Mute | M | none |
| Fullscreen | F | unavailable |

Double-tapping Left or Right also starts a ground dash without the dash button; see [player combat](player-combat.md#movement-and-collision).

The gamepad indices match the standard mapping for familiar controller names; generic pads still use raw button/axis indices. `FULLSCRN` is keyboard-only by design in `ACTIONS`.

Each simulation tick calls `inputUpdate()`. It combines currently held keyboard codes and polled connected gamepad tokens, then derives newly pressed (`btnp`) and released (`btnr`) edges against the prior tick. Keyboard `keydown` separately records a one-tick hit so quick taps are not lost between polls; held keys are cleared on window blur. Pad input comes from `navigator.getGamepads()` when available.

On the title, save and character screens, tokens from all connected pads are combined; during a session each pad drives only the player who owns it ([two players](#two-players)). `Input.pad` is a representative device used for configuration labels/tab choice. A connected pad becomes representative on activity, or when no representative is set; it is cleared when disconnected. No controller identity is stored with a binding.

## Persistence and reassignment

`Input.load()` starts from defaults and overlays `novavanguard_input` from localStorage. It accepts arrays for known actions and normalizes each to three entries, retaining strings and replacing other values with `null`. It catches storage and JSON errors. It does not validate token syntax or remove duplicate tokens in saved data. `Input.set()` makes a newly assigned token unique within that device by clearing it from every other action/slot, then reindexes and saves. `Input.reset(dev)` restores only the selected device defaults. Binding storage errors are silently ignored.

The game derives menu navigation from bound actions plus fixed fallbacks. Arrows, Enter/Numpad Enter/Space, and Escape are fixed keyboard fallbacks; standard-mapped pad d-pad, A, B, Start, and left stick provide the pad equivalents. A fallback is suppressed when its underlying key/button token is bound to any action. `ui_clear` is Delete/Backspace when unbound, or the bound gamepad Shoot action. `pause` also accepts fixed Escape when Escape is not bound. These are menu actions, not additional saved bindings.

## Two players

Each gamepad belongs to one player during a session, and CONFIG's `keyboardP1` option leaves player 1 on the keyboard. `Input.save()` stores the option beside the bindings; Reset does not change it. The rules are in [local co-op](coop.md#gamepads).

## CONFIG screen

`goConfig(ret)` opens the keyboard or gamepad tab according to whether a representative pad exists, and waits for all input to release before accepting navigation. Up/down moves through rows; left/right selects one of three slots; previous/next weapon changes tabs. On the tab row, left/right/confirm also switches tabs. Confirm on a slot starts capture. Clear uses `ui_clear`; reset restores defaults for the current tab; Back returns to the remembered screen. `game.js` handles the display and messages.

Keyboard capture binds the next non-repeating key code. Escape cancels. Delete or Backspace clears the selected slot. Pad capture scans connected pads for a fresh button press or axis movement; a button is captured as `bN`, an analog axis as `aN±`, and only a single-direction hat value is captured as `hN[u/r/d/l]`. Diagonal hats are not captured. Pad capture expires after more than 360 ticks (about six seconds at the fixed 60 Hz simulation rate). Both capture modes can be cancelled with Escape or cleared with Delete/Backspace from the keyboard. A controller button cannot clear while pad capture is listening: its fresh press is interpreted as the binding being captured. The displayed pad prompt says “DEL CLEAR,” which refers to the keyboard key.

After capture ends, CONFIG ignores input until all current actions are released, preventing the just-bound input from immediately navigating or activating another item. Controller capture baselines each pad's current button and axis state when first seen, so a control already held when capture begins is not treated as a fresh button press. Axis directions become active beyond magnitude 0.5; analog capture requires a change greater than 0.6 and a final magnitude above 0.6. Hat detection recognizes eight discrete values in [-1, 1] with a tolerance of 0.08; centered hat values above 1 do not activate a direction.

The pad tab displays the representative browser-reported device ID (sanitized and truncated), or “NO GAMEPAD - PRESS ANY BUTTON” when none is available. Friendly labels are inferred from standard mapping and ID substrings for Xbox, PlayStation, and Nintendo; other standard-mapped pads fall back to Xbox labels, while nonstandard pads show generic button/axis labels. Browser IDs and mappings vary, so labels are indicative. `gamepadconnected` marks `padSeen`, but does not itself choose a representative pad; polling does that. Mouse down also counts as title interaction for audio startup, but mouse movement/clicks do not navigate menus or configure bindings. Fullscreen is toggled immediately by the bound keyboard action; browser denial is silently ignored. Mute is applied from the bound action once per newly pressed edge in `tick()`.

Sources: [`src/core.ts`](../../src/core.ts) (`ACTIONS`, `DEFAULT_BINDS`, `Input`, `inputUpdate`, `padListen`, `padTokens`, `padName`, `toggleFullscreen`); [`src/game.ts`](../../src/game.ts) (`goConfig`, `cfgRows`, `updateConfig`, `drawConfig`, `tick`). See the [input flow](../flows/controls.md).

