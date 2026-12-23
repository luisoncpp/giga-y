# Input polling and binding configuration

This flow describes the per-tick input path in [`src/core.ts`](../../src/core.ts) and the CONFIG screen in [`src/game.ts`](../../src/game.ts). The action set, default bindings, persistence, and device-label limits are documented in [controls architecture](../architecture/controls.md).

## Poll and dispatch

1. The browser listeners track keyboard down/hit state. On each fixed simulation tick, `inputUpdate()` polls connected gamepads and combines their tokens with keyboard state.
2. It derives action-held state and press/release edges against the preceding tick. `tick()` then applies a newly pressed Mute action before calling the active screen update. A bound Fullscreen key toggles the browser API immediately in the keydown listener.
3. Menus use bound directional/confirm/back actions with fixed keyboard and standard-gamepad fallbacks. A fallback is disabled if its key/button is assigned to an action. Mouse down contributes only to the title's general interaction flag; it is not menu navigation.
4. Window blur clears tracked keyboard-down state. Gamepads are polled; `claimPads()` first decides which player owns each device ([co-op](../architecture/coop.md#gamepads)), tokens are combined per player, and the representative `Input.pad` reference is dropped when its device disconnects.

## Configure bindings

1. Entering CONFIG remembers the return screen, selects the pad tab when a representative pad exists, and starts in a release-wait state. Navigation is ignored until all actions are released.
2. Move vertically between the tabs, actions, reset, and back rows. On an action row, move horizontally across its three slots. Previous/next weapon also switches tabs; the tab row accepts left, right, or confirm to switch.
3. Confirm on a slot starts listening. Keyboard mode accepts the next non-repeat key, with Escape to cancel and Delete/Backspace to clear. Pad mode accepts the next fresh button, analog-axis direction, or cardinal hat direction from any connected pad. Escape and Delete/Backspace from the keyboard also cancel or clear a pad capture.
4. Pad listening times out after six simulation seconds. Captures are saved immediately; a reused token is removed from its former slot on that device. CONFIG then waits for release before resuming navigation and reports the result.
5. Reset restores defaults for the active device tab. Confirm on Back or the menu-back action returns to the remembered screen.

Pad capture uses a baseline to reject buttons already down when a pad is first observed. Analog direction polling uses a magnitude threshold over 0.5; capture requires a movement delta over 0.6 and final magnitude over 0.6. Hat axes use discrete-value detection and capture only single cardinal directions. The screen's “DEL CLEAR” prompt refers to the keyboard Delete key: while pad listening, a controller press is treated as the candidate binding, including Shoot, and cannot clear the slot.

Static code review establishes this flow but does not verify browser-specific controller mappings, device IDs, fullscreen permission, or disconnect timing. See [controls architecture](../architecture/controls.md) for storage validation and labeling constraints.
