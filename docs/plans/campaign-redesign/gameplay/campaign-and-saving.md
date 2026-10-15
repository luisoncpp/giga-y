# Campaign and saving

**Status: proposed implementation specification; no runtime changes are made by this package.**

## Current boundary and target

[Current campaign architecture](../../../architecture/campaign.md) describes the five implemented stages and partial progress save. [game.js](../../../../js/game.js) owns screen transitions and completion; [core.js](../../../../js/core.js) owns storage. Keep classic scripts, shared `G`, the `novavanguard_save` origin-local key, and the separate `novavanguard_input` binding key.

The redesign has one introduction, eight independently selectable master stages, and three sequential fortress missions. Stage IDs, boss keys, and weapon indices are separate namespaces:

| Stage ID | Category | Boss key | Clear field | Reward slot | Music |
| --- | --- | --- | --- | ---: | --- |
| `intro` | Intro | `goliath` | `intro` | None | `intro` |
| `fire` | Master | `mantis` | `mantis` | 1 | `fire` |
| `ice` | Master | `tortoise` | `tortoise` | 2 | `ice` |
| `elec` | Master | `serpent` | `serpent` | 3 | `elec` |
| `wind` | Master | `raptor` | `raptor` | 4 | `wind` |
| `earth` | Master | `rhino` | `rhino` | 5 | `earth` |
| `water` | Master | `manta` | `manta` | 6 | `water` |
| `nature` | Master | `hornet` | `hornet` | 7 | `nature` |
| `gravity` | Master | `beetle` | `beetle` | 8 | `gravity` |
| `fortress1` | Fortress | `warden` | `fortress1` | None | `fortress1` |
| `fortress2` | Fortress | `architect` | `fortress2` | None | `fortress2` |
| `final` | Fortress | `zenith` | `final` | None | `final` |

All master missions unlock when `intro` is true. Clearing all eight master fields unlocks `fortress1`; `fortress1` unlocks `fortress2`; `fortress2` unlocks `final`. Cleared missions stay selectable. Collected equipment never participates in these checks. The fortress is tuned for about 36 HP and Body armor or a partly filled health tank, but entering it has no equipment requirement.

## Screen and completion flow

Retain title/story, stage-introduction timings, ready/door/bossintro/boss/victory phases, and the existing 330-tick victory completion point. Use stage category/reward metadata instead of deciding that every non-intro/non-final clear awards a weapon.

```text
NEW GAME -> clean/save progress -> story -> intro -> base (see the Vanguard Base hub plan)
CONTINUE -> normalize saved progress -> intro if uncleared, otherwise base
base -> master (Trans Server grid) -> clear/save -> weapon reward -> base
all eight clear -> fortress submenu -> fortress1
fortress1 clear/save -> stageintro(fortress2)
fortress2 clear/save -> stageintro(final)
final clear/save -> ending -> title
```

A master replay keeps its reward presentation but never duplicates a weapon or collectible. Replaying fortress1 or fortress2 still advances to the next mission; the player can exit that next mission through pause. Final replay still produces the ending. Title Continue always returns through intro/select, rather than automatically resuming a fortress run. No current stage, player location, checkpoint, or lives are stored.

Pause EXIT STAGE remains unavailable inside intro and available after intro completion. It returns to the base without setting a clear. Exiting does not undo collectibles or tank changes already saved. The fortress submenu may launch any unlocked fortress mission, including an uncleared next mission.

## Recovery matrix

| Event | Lives / health / ordinary ammo / weapon | Map and checkpoint | Collectibles and tank contents |
| --- | --- | --- | --- |
| Ordinary death | Decrement one life; full derived maximum HP; retain all current energy pools; select Buster | Retain loaded map, latest checkpoint, ordinary item `gone` flags, opened gates and disabled valves; close boss shutter and rebuild actors | Retain and save-independent |
| Game Over Continue | Set lives to 2; full HP; all nine energy slots initialized to 28; Buster | Fresh load of same stage from its start; clear checkpoint, ordinary item flags, gates and disabled valves | Retain |
| Exit/reenter | Retain lives; full HP/ammo; Buster | Fresh stage map and no checkpoint | Retain |
| Next fortress mission | Retain lives; full HP/ammo; Buster | Fresh next-stage map | Retain |
| Browser reload/Continue | Set lives to 2 when Continue chosen; fresh stage entry supplies health/ammo | Restore no session snapshot; intro/select route | Restore normalized save |
| New Game | Set lives to 2; initial equipment/28 HP | New story and intro; discard existing session | Reset and write clean save immediately |

The game-over threshold remains `G.lives < 0`: lives 2 permits three deaths before Game Over. Retry resets transient projectiles, effects and boss actors; [world mechanics](world-mechanics.md) resets gimmick clocks safely. Never refill tanks as a side effect of reconstructing `Player` or resetting `G.energy`.

## Version-two save record

Keep the flat clear fields to preserve existing unlock ownership. Add `version`, `legacyFinal`, `collectibles`, and `tanks`. The following is the clean record, not executable runtime code:

```json
{
  "version": 2,
  "intro": false,
  "mantis": false, "tortoise": false, "serpent": false,
  "raptor": false, "rhino": false, "manta": false,
  "hornet": false, "beetle": false,
  "fortress1": false, "fortress2": false, "final": false,
  "legacyFinal": false,
  "collectibles": [],
  "tanks": { "health1": 0, "health2": 0, "ammo": 0 }
}
```

`collectibles` is a sorted array of unique IDs from the fifteen-entry [upgrade registry](player-upgrades-and-tanks.md). Derive maximum HP, armor abilities and tank ownership from it; do not also persist mutable `maxhp`, weapon unlocks or equipment flags. Weapon ownership derives from master clears. Tanks hold whole integer energy units.

Normalize into a newly created default record; never merge unvalidated properties into the live object. Accept only literal `true` for clear flags. Keep only recognized string collectible IDs, deduplicate and sort. Clamp integer tank contents to 0..capacity after deriving health; nonfinite or nonnumeric values become zero, fractional values floor. An unowned tank must contain zero. Ignore unknown properties. Arrays/null/non-object roots are invalid. Unsupported future versions are invalid and must not be silently rewritten.

Version-two clear inconsistencies are repaired conservatively: a fortress clear requires intro and all eight master clears; fortress2 additionally requires fortress1; final additionally requires fortress2. Clear inconsistent fortress flags instead of granting missing master weapons. Collectibles do not require corresponding stage clears, since acquisition before stage exit is legitimate.

## Migration and write policy

An absent version or explicit version 1 is a legacy save. Copy only intro, mantis, tortoise and serpent booleans. Set `legacyFinal` from old `final`; set all five new master flags and all three new fortress flags false. Initialize collectibles and tanks empty. Thus the old finale is remembered without skipping new content. Normalize the migrated record in memory, then attempt a version-two write; on storage failure keep the normalized in-memory result.

Write after every stage clear, permanent acquisition, actual tank fill/spend, migration and New Game. Mutate memory first and perform at most one write for a compound pickup allocation. Save no ordinary health, heal queue, ammo, enemy state or gate state. A pickup with no persisted change needs no write. Death/title navigation alone does not write.

`hasSave` must use successful parsing/normalization rather than key presence. A malformed/unavailable save disables Continue; New Game remains usable. Do not delete malformed data merely by visiting title. Failed writes retain gameplay progress in memory and show the [storage feedback](interface-and-presentation.md); do not roll back pickups or crash. Input bindings continue using their independent key.

## Acceptance scenarios

1. Clear intro; select every master in two different orders. Fortress remains locked until the eighth clear; each first clear unlocks exactly its reward.
2. Clear fortress1/2; reload during the next mission. Continue opens select, with reached fortress missions selectable and no restored checkpoint.
3. Acquire a heart and partial tank fill, then die, exit, replay, reach Game Over and reload. Ownership/contents survive; ordinary retry retains ammo whereas full reentry restores it.
4. Legacy `{intro:true,mantis:true,tortoise:false,serpent:true}` preserves exactly those clears and weapons; no new clear appears. Legacy final=true sets only legacy completion information.
5. Partial version-two data defaults missing fields; repeated IDs do not increase health twice; unowned/oversized tanks normalize safely. Inconsistent fortress flags do not grant master clears.
6. Malformed JSON, null, arrays and future versions do not expose Continue. Denied reads/writes leave New Game and gameplay usable; input binding storage remains separate.
7. New Game writes immediately: reload before defeating Goliath cannot resurrect the prior campaign.
