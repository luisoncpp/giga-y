# Player movement, shooting, and damage flow

The owning behaviors are in [player and projectile code](../../src/player.ts); the gameplay ordering and phase transitions are in [src/game.ts](../../src/game.ts). This page records when those behaviors run and how stage transitions affect them.

## Arrival and ordinary play

1. Starting a stage loads its level, resets all weapon energy to 28, creates Giga at the start marker, clears actors and projectiles, and enters the `ready` phase. For the first 81 ticks `updatePlay` returns before player simulation. The arrival beam, warpland pose, and normal control then advance in `Player.update`.
2. During play, each tick updates platforms first, other entities second, then Giga, player shots, enemy shots, and effects. After those updates, `game.js` checks ordinary pickups and eligible permanent pickups with the full player box, then enemy contact/enemy-shot hits with an inset body hitbox, and filters dead actors and shots. Permanent collection saves ownership before effects can be applied again. Healing advances one HP every third global tick while a heal queue remains; tank overflow is allocated once at pickup time.
3. Checkpoints become active as Giga passes their world x-coordinate; tall maps additionally require grounded contact at the checkpoint elevation. Collision helpers treat map edges as solid horizontally, the space above the map as empty, and the space below as empty. Falling beyond the level bottom plus16px kills Giga, independently of camera position, so a valid lower route can continue below the previous viewport.

## Input and combat sequence

In `normal`, movement and weapon controls respond to current and newly pressed actions. Grounded dash starts only on a new press; jump and wall kick likewise use the new-press edge. Boots add one locked-direction air dash per airtime, replenished only on landing. Shoot starts a charge only for the Buster, but all weapons fire on the new shoot press. Holding Buster shoot accumulates charge, and releasing may fire a charged shot at the applicable threshold. Switching weapons and pause stop charge and remove orbiting Cryo orbs as applicable. `hurt` applies knockback while the 60-tick invulnerability counter counts down; damage cancels dash states. Player shots can still be updated while hurt.

Each player projectile updates before its enemy overlap checks in `updatePlayerShots`. It asks the target's `hurt` method whether the target accepts a hit, deflects the shot, or ignores it. A projectile tracks previously hit targets to avoid repeat damage from overlap. Enemy shots update before player-hit checks; a small non-piercing enemy shot is consumed on overlap, while big or piercing shots remain. Invulnerability prevents repeated health loss during that window. Direct tile hazards bypass the normal damage amount and kill outright when the hazard test runs with zero invulnerability.

One follows the same sequence with his own attacks: a SHOOT press swings the saber (or, with UP or DOWN held, the selected technique) if he is free, otherwise it waits up to 10 ticks for the running swing's cancel point. Damage, a scripted state or death ends the swing. See [One](../architecture/player-combat.md#one).

## Scripted movement and arena transitions

Touching a closed boss door while grounded and normal freezes Giga, stops charge, clears player shots, and starts the door animation. Throughout the `door` phase Giga ignores enemy damage and tile hazards. Once open, `auto` carries the player through the opening while the camera moves into the boss room. Enemy projectiles are removed if they touch the shutter at any point, even while it is fully open. Giga is frozen again when the door closes; stage enemies are cleared and the boss is created. The boss intro raises boss health before activating its fight state and restoring Giga to `normal`.

When the boss is defeated, the game enters victory, stops charge, and clears player shots. At victory tick 60, normal or hurt Giga is frozen and invulnerability is cleared; tick 260 starts the warp-out animation; tick 330 completes stage progression. The intro stage returns to stage selection, elemental boss wins persist progress and show the acquired weapon, and the final stage enters the ending.

## Death, retry, and weapon unlocks

Health reaching zero or an unprotected tile hazard enters `dead`. Player update advances `deadT`; at exactly 170 ticks `updatePlay` removes one life and either creates a fresh player at the active checkpoint (or stage start) or enters game over when lives fall below zero. Death clears pending healing and marks player shots for cleanup. `spawnPlayer` clears actors, both shot arrays, effects, healing queue, and boss state, resets the door and spawn bookkeeping, reconstructs any uncollected permanent metadata actors, and begins another ready sequence. The new `Player` starts with the Buster and full derived health; its nine ammo pools are shared session state and persist across death retries. Starting a stage resets all nine pools to 28 but leaves saved tank contents unchanged.

Weapon slots 1–8 become selectable when their owner boss clear flag exists. Current map-backed rewards unlock Blaze (Mantis), Cryo (Tortoise), and Spark (Serpent); the other five owner flags and firing behaviors are ready for future stage content. Weapon selection cycles past locked slots across all nine entries. The pause menu also lists only available weapons; switching there uses `setWeapon`, which ends charge and dismisses orbiting Cryo orbs.

## Limits

Damage, invulnerability, charge thresholds, scripted delays, and death retry are counted in simulation ticks. Frames that stall may be capped or dropped by the main loop, so these counts do not promise exact elapsed seconds. The player hazard check is disabled in `auto`; it does not run during warp, warpland, warpout, or dead states because those state branches return early. Player/enemy shot lifetime and actor cleanup are owned by their respective update/filter paths, so clearing one shot array does not implicitly clear the other.

