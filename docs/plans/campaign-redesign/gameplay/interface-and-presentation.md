# Interface, generated graphics and audio

> **Rework note (2026-10-05):** Gate styles, control symbols, `gate`/`valve` sounds and the Helmet detector presentation are superseded by material art/effects in the [obstacles and upgrades rework](obstacles-and-upgrades-rework.md).

**Status: proposed implementation specification.** Preserve the256x224 Canvas2D interface, integer scaling, uppercase5x7 font, keyboard/gamepad actions and generated assets. Current owners are [game.js](../../../../js/game.js), [sprites.js](../../../../js/sprites.js), [art.js](../../../../js/art.js), [audio.js](../../../../js/audio.js) and [levels.js](../../../../js/levels.js). No DOM menu framework, imported art, mouse/touch menu redesign or audio dependency is required.

## Stage selection

Use a3x3 grid with portrait centers x44/128/212 and portrait top y24/80/136, each48x48 visible area inside a52x52 frame. Show only the selected mission's labels in the footer; do not squeeze two-line labels below all eight portraits. Row/column navigation wraps within the grid through existing ui_left/right/up/down actions, including the locked center. Stage cursors remain transient.

```text
             STAGE SELECT (y10)
       Mantis     Tortoise     Serpent
       Raptor     Fortress     Rhino
       Manta      Hornet       Beetle
       selected boss/name (y188)
       selected stage/status (y200)
       lives / eight-clear counter (y216)
```

Portrait placement above is the navigation topology, not on-screen captions. Highlight selected frame in existing yellow; gray cleared portrait and overlay CLEAR. All masters selectable after intro. Center shows fortress emblem and either8-clear lock counter or ENTER FORTRESS; ui_ok/shoot on locked center plays ting and displays `CLEAR ALL 8 MASTERS` for60 ticks. Leaving title/config preserves the cursor when valid; New Game resets it to Mantis.

Fortress submenu replaces the select view with rows at y64/104/144 for RAMPARTS/CORE WORKS/ZENITH CITADEL and lock/clear indicators. Up/down wraps over all three rows, including locked rows; back returns to grid center. Confirm launches only unlocked missions. Lock messages identify all-eight/preceding-fortress requirement. No extra portrait reward slots are introduced for fortress bosses. Registry metadata supplies boss name/sprite/theme rather than key-specific display ternaries.

## Pause layout and actions

Pause remains allowed only in traversal/boss while alive, and stops charge. Freeze world simulation, healing and gimmick ages. Music continues as currently. Outer panel x12,y12,w232,h200. Tabs at y24 read `WEAPONS`, `EQUIPMENT/TANKS`, `SYSTEM`, beginning at x26,86,190 respectively; the existing six-pixel text advance keeps all labels within the panel. ui_left/right wraps among them. Up/down changes the selected row within a tab; remember row per tab but clamp after inventory changes. Back resumes. Existing ui_ok/shoot confirms. No new remappable action is necessary.

**Weapons:** unlocked entries in index order, at y44+16*n, at most nine rows. Icon at x28; name x42; energy bar starts x126 with28 two-pixel segments (56px total), giving the longest names adequate space. To avoid overlapping name/energy, place the energy segments at y+8 below the name within each16px row. Buster shows FREE and no energy bar. Confirm sets weapon and resumes; selecting current weapon also resumes. Footer y200 shows selected weapon energy numerically.

**Equipment/Tanks:** seven rows at y48+18*n: Boots, Arms, Body, Helmet, Health1, Health2, Ammo. Armor rows show FOUND/NOT FOUND; confirming an armor row shows its description without resuming or toggling ownership. Tanks show current/capacity; unowned tanks show NOT FOUND and cannot be used. Tank confirm transfers energy immediately while remaining paused, following [resource rules](player-upgrades-and-tanks.md). Footer y184 shows `HEARTS n/8  HP current/max`; bottom y200 is selected-row help/feedback. HP shown includes current hp separately from queued units; text can show `HEAL +n` briefly when necessary.

**System:** CONFIG at y64 and EXIT STAGE at y88 when allowed by [campaign rules](campaign-and-saving.md). CONFIG returns to pause/System with the world still frozen. Exit goes directly to select, with no clear and no lost saved collectibles/tanks. Back is the resume operation; do not add redundant title/quit actions.

Confirm feedback has90-tick UI duration while pause is active. Success uses existing pickup/hp sound once; failure uses ting. Exact messages: `TANK EMPTY`, `HEALTH FULL`, `AMMO FULL`, `SELECT SPECIAL`, `NOT FOUND`. Full health/ammo and locked selection must not consume resources or silently change selection. A held confirm uses edge events, not per-render repetition.

## HUD and acquisition/reward screens

Player health begins x8,y20. For up to44HP preserve2-pixel segments: maximum frame height90px, icon below it, lives at y134. Special energy remains28 segments beginning x21,y20; its icon remains below its shorter bar. Boss bar at x238,y20 accommodates32HP (66px frame); name/phase labels must not overlap it. Draw no permanently empty44-segment bar for a28-HP player; derive height from current maxhp. The life counter's y is fixed134 to avoid jitter between upgrades.

Permanent pickup banner occupies x38,y180,w180,h28 for90 traversal ticks, listing name and short ability. It is nonblocking and does not obscure the upper secret entry. Helmet uses a small directional icon at x38,y20 and a30-tick world outline around the authored clue rectangle; it never outlines collision through the entire level.

Weapon reward uses name/icon/palette/projectile metadata for all nine slots. Existing minimum90-tick presentation and ui_ok return remain. Fire preview sound once at each update demo trigger, not in draw; repeated animation-frame renders of one simulation tick must emit one sound. Preview actors belong to the reward state and never spend gameplay ammo, open gates or damage world actors.

Storage write failure shows `SAVE UNAVAILABLE` for180 update ticks on current menu/HUD without interrupting control. A title load failure hides Continue; malformed existing storage is not erased by rendering/title entry. A later successful write clears the warning. Use existing font-supported ASCII labels and no modal permission dialog.

## Generated asset matrix

| Subsystem | Required additions | Contract |
| --- | --- | --- |
| Themes | wind/earth/water/nature/gravity sky, two parallax layers, terrain ramps, hazards | Lazy theme cache; foreground player/enemy contrast preserved |
| Masters | Raptor, Rhino, Manta, Hornet, Beetle sprite families | Explicit idle/warning/attack/recovery/hurt poses, mirrored anchors and flashes |
| Fortress bosses | Warden and Architect | Warden shield/rush/fan/stamp; Architect float/scan/partition/blink |
| Existing bosses | Goliath/Mantis/Tortoise/Serpent warning overlays, Zenith outlines/lanes | Preserve identity and existing art helpers; silhouettes not hitboxes |
| Nova | Boots, Arms, Body, Helmet overlay parts for every pose/palette | Preserve14x26 collision box,36x36 art canvas, feet anchor18/35 and muzzle alignment |
| Projectiles | Gale/Quake/Tidal/Hive/Gravity moving/transforming frames | Two motion frames plus impact/field states; visible at logical resolution |
| Equipment |12x12 heart,20x28 capsule,12x16 tanks; ownership and fill icons | Fixed bottom anchors; tank contents distinguish empty/partial/full |
| Gates | coolant/frozen valve/magnet/leaf/sediment/drain/thorn/socket/mesh/vent | Full passage hitbox signaled by weapon symbol; opened variant leaves no invisible art |
| World warnings | fan arrows, piston shadow, steam bubbles, thorn buds, platform arrows | Harmless warning distinctly precedes active damage/force |

Cache Nova sprites by palette+four-bit armor mask, generated lazily for masks actually used. Flash/mirror caches include that mask. Do not prebuild every armor combination or recolor the same global sprite in place. Nova collision and gunPos remain consistent across idle/run/dash/air/wall/warp variants; beams/warp squash also carry equipment where visible.

Proposed main palette cues: Gale pale cyan/brass, Quake ochre/amber, Tidal teal/white, Hive emerald/lime, Gravity violet/cream. Use at least a dark outline and brighter leading edge against matching terrain. Boss preparations need distinct pose/color/reticle, not only a small sound. Rain/partition/bolt warnings show the full dangerous region and safe lane; do not rely solely on color for accessibility. Arrow direction, outlined lanes and shape changes remain visible muted.

## Music and sound specification

Retain title/select/clear/weapon/boss/finalboss/ending/gameover track roles. Add five eight-bar loops and fortress1/2 arrangements; keep final as the final traversal key. Use the existing note/chord/drum compiler, pulse/noise voices and buses. Theme keys and song keys must match the stage metadata.

| Key | BPM / chords (eight bars unless noted) | Motif |
| --- | --- | --- |
| wind |152; G Em C D G Em C D | Rising arpeggio, short percussion rests; turbine rhythm |
| earth |144; Dm A Bb C Dm A Bb A | Low pulse, metallic syncopation; crusher accents |
| water |142; Am F C G Am F Dm E | Rippling broken chords, restrained bass |
| nature |150; Em C G D Em C Am B | Short plucked-synth lead, bright answers |
| gravity |146; F#m D A C# F#m D Bm C# · Bm E A D G#dim C# F#m C# (sixteen bars) | Swung casino lounge: alternating then walking bass, descending bell-like chime arpeggio |
| fortress1 |150; Bm G A F# Bm G Em F# | Marching variant of current fortress motif |
| fortress2 |156; Bm Em G F# Bm Em A F# | Mechanical syncopation and cooling passage answers |
| final |148; existing Bm G A F# sequence | Distinct command-gallery lead arrangement, then existing finalboss |

All loops supply a complete16-step bass/drum bar and lead tokens filling their declared bars; no undefined notation or unknown-track fallback. Existing intro/fire/ice/elec songs receive a contrasting second phrase for longer traversal without changing phase transitions. Audio design acceptance includes checking actual loop joins; BPM/chords alone are not a claim that a song is implemented.

New SFX keys `gale`, `quake`, `tidal`, `hive`, `gravity`, `upgrade`, `tank`, `gate` use existing synth helpers. Use airy pulse/noise for Gale, low impact for Quake, swept noise for Tidal, short high pulse for Hive, descending tone/ring for Gravity, brief rising cue for upgrade, paired tones for tank and latch for gate. Emit one cast/interaction sound per logical event. Preserve title interaction initialization, mute, ongoing music during pause and charge cancellation.

## Acceptance

At logical resolution inspect the fully cleared grid, every lock state, three fortress rows, all-nine weapon pause rows,44HP HUD,32HP boss HUD, partial/empty tanks, long names and storage feedback. Navigate using keyboard and gamepad, including config return and wrapped tabs. Verify no scene advances while paused, tank feedback remains usable, reward demos sound once per update, and muted warnings remain legible. Inspect all armor masks/weapon palettes, mirrored pose anchors, projectile visuals, theme contrast, loop joins and music transitions in browser during future implementation. Current documentation-only checks do not establish rendered-game or audio behavior.
