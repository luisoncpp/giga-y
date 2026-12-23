'use strict';
// Single source for readable copy shown by the game and its browser page.
// Keep identifiers and rendering decisions in their owning systems; comments mark where each copy group appears.
const SCREEN_TEXT = {
    browserTitle: 'Giga Y', // Appears in the browser tab title.
    logo: { giga: 'GIGA ', y: 'Y' }, // Appears in the title-screen logo.
    symbols: { cursor: '> ', blankChoice: '  ', left: '<', right: '>', pending: '...' }, // Appears beside selected menu choices and while CONFIG awaits input.
    stages: {
        intro: 'CITY MAYHEM', fire: 'FIRE FOUNDRY', ice: 'ICE HIDEOUT', elec: 'ELECTRIC CENTRAL',
        wind: 'WIND PORT', earth: 'PIT HAZARD', water: 'OLD CANAL', nature: 'GREEN LAB',
        gravity: 'ATTRACTION', fortress1: 'FORTRESS ENTRANCE', fortress2: 'FORTRESS CORE', final: 'BAD GUY\'S LAIR',
        hub: 'HEADQUARTERS',
    }, // Appears in stage intros, stage selection, trophies, and campaign labels.
    bosses: {
        goliath: 'HEAVY GEAR', mantis: 'MAGMA MANTIS', tortoise: 'ICE TURTLE', serpent: 'ELECTRO SNAKE',
        zenith: 'BAD GUY OMEGA', raptor: 'WIND BIRD', rhino: 'ROCKY RHINO', manta: 'DEVILFISH',
        hornet: 'GREEN WASP', beetle: 'WHEEL SCARAB', warden: 'MECHA KNIGHT', architect: 'SUPERVISOR',
    }, // Appears in boss intros, teleport/pad monitors, rematch prompts, and trophies.
    weapons: [
        'GIGA BUSTER', 'FIRE', 'ICE SHIELDS', 'ELECTRO', 'WIND',
        'EARTH', 'WATER', 'STING', 'ATTRACTOR',
    ], // Appears in pause, weapon-acquired, and weapon-selection screens.
    techniques: [
        'SWORD', 'UPPER FIRE', 'DOWNWARD COLD', 'ELEC-THING', 'TURNSTILE',
        'EARTH-THING', 'WATER-THING', 'PIERCE', 'GAMBLING HIT',
    ], // One's names for the same slots, shown where Giga's weapon names appear.
    characters: {
        title: 'SELECT CHARACTER',
        giga: { name: 'GIGA', lines: ['ARM CANNON', 'CHARGE SHOTS FROM A DISTANCE', 'FINDS ARMOR UPGRADES'] },
        one: { name: 'ONE', lines: ['SWORD', 'MELEE AND DOUBLE JUMP', 'NO ARMOR PIECES'] },
    }, // Character choice for a new game; the names also appear in save-slot summaries.
    collectibles: {
        'heart-fire': 'HEART FOUNDRY', 'heart-ice': 'HEART GLACIER', 'heart-elec': 'HEART PLANT', 'heart-wind': 'HEART MILLS',
        'heart-earth': 'HEART PITS', 'heart-water': 'HEART CANAL', 'heart-nature': 'HEART GREEN LAB', 'heart-gravity': 'HEART JACKPOT',
        'armor-boots': 'LEGS UPGRADE', 'armor-arms': 'ARMS UPGRADE', 'armor-body': 'BREAST UPGRADE', 'armor-helmet': 'HELMET UPGRADE',
        'tank-health-1': 'HEALTH SUBTANK 1', 'tank-health-2': 'HEALTH SUBTANK 2', 'tank-ammo': 'AMMO SUBTANK',
    }, // Appears in pickup banners for hearts, armor, and tanks.
    actions: {
        up: 'UP', down: 'DOWN', left: 'LEFT', right: 'RIGHT', jump: 'JUMP', shoot: 'SHOOT', dash: 'DASH',
        prev: 'WEAPON -', next: 'WEAPON +', start: 'PAUSE', mute: 'MUTE', full: 'FULLSCRN',
    }, // Appears in the CONFIG action list.
    keyNames: {
        ArrowUp: 'UP', ArrowDown: 'DOWN', ArrowLeft: 'LEFT', ArrowRight: 'RIGHT', Space: 'SPACE', Enter: 'ENTER', NumpadEnter: 'NUM ENTER',
        ShiftLeft: 'L-SHIFT', ShiftRight: 'R-SHIFT', ControlLeft: 'L-CTRL', ControlRight: 'R-CTRL', AltLeft: 'L-ALT', AltRight: 'R-ALT',
        MetaLeft: 'L-META', MetaRight: 'R-META', Tab: 'TAB', CapsLock: 'CAPS', Escape: 'ESC', Backspace: 'BACKSPACE', Delete: 'DELETE',
        Insert: 'INSERT', Home: 'HOME', End: 'END', PageUp: 'PAGE UP', PageDown: 'PAGE DOWN', ContextMenu: 'MENU',
        Comma: ',', Period: '.', Slash: '/', Minus: '-', Equal: '=', Quote: "'", Semicolon: 'SEMICOLON', Backquote: 'BACKQUOTE',
        BracketLeft: 'L-BRACKET', BracketRight: 'R-BRACKET', Backslash: 'BACKSLASH', IntlBackslash: '<>',
        NumpadAdd: 'NUM +', NumpadSubtract: 'NUM -', NumpadMultiply: 'NUM *', NumpadDivide: 'NUM /', NumpadDecimal: 'NUM .',
    }, // Appears when keyboard bindings are listed in CONFIG and control hints.
    pads: {
        xbox: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'VIEW', 'MENU', 'L-STICK', 'R-STICK', 'D-UP', 'D-DOWN', 'D-LEFT', 'D-RIGHT', 'GUIDE'],
        ps: ['CROSS', 'CIRCLE', 'SQUARE', 'TRIANGLE', 'L1', 'R1', 'L2', 'R2', 'SHARE', 'OPTIONS', 'L3', 'R3', 'D-UP', 'D-DOWN', 'D-LEFT', 'D-RIGHT', 'PS'],
        nin: ['B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR', '-', '+', 'L-STICK', 'R-STICK', 'D-UP', 'D-DOWN', 'D-LEFT', 'D-RIGHT', 'HOME'],
    }, // Appears when gamepad bindings are listed in CONFIG and control hints.
    format: {
        missingBinding: '---', // Appears for an empty keyboard or gamepad binding.
        button: (n) => 'BUTTON ' + n, // Appears for generic gamepad button names.
        axis: (n, dir) => 'AXIS ' + n + dir, // Appears for gamepad axis names.
        hat: (dir) => 'HAT ' + dir, // Appears for gamepad hat names.
        leftStick: (dir) => 'LS ' + dir, // Appears for left-stick axis names.
        rightStick: (dir) => 'RS ' + dir, // Appears for right-stick axis names.
        numpad: (key) => 'NUM ' + key, // Appears for unlisted numpad keys.
        actionSwitch: (prev, next) => prev + '/' + next + ' SWITCH TAB', // Appears in CONFIG help.
        actionHint: (binding, verb) => binding + ' ' + verb, // Appears in title-screen control hints.
        slot: (n) => 'SLOT ' + n, // Appears in the save-slot picker.
        replaceSlot: (n) => 'REPLACE SLOT ' + n + '?', // Appears in save replacement confirmation.
        saveSlot: (n) => 'SAVE SLOT ' + n, // Appears in the pause footer.
        energy: (n) => 'AMMO ' + n + '/28', // Appears in pause weapon details.
        heartCount: (n) => 'HEART UPGRADES ' + n + '/8', // Appears in pause heart details.
        tankCount: (name, amount, cap) => name + ' ' + amount + '/' + cap, // Appears in pause tank details.
        armorOwned: (n) => n + '/4', // Appears in pause armor count.
        heartsOwned: (n) => n + '/8', // Appears in pause heart count.
        ammoCap: (n) => '/' + n, // Appears beside pause tank contents.
        tankUse: (binding) => 'USE IT IN PAUSE (' + binding + ')', // Appears on the tank acquisition card.
        equip: (binding) => 'PRESS ' + binding + ' TO EQUIP', // Appears on the armor pickup prompt.
        switchWeapon: (prev, next) => prev + '/' + next + ' TO SWITCH', // Appears on the weapon-acquired screen.
        titleControl1: (move, jump, shoot) => move + ' MOVE  ' + jump + ' JUMP  ' + shoot + ' SHOOT', // Appears under the title menu.
        titleControl2: (dash, prev, next, pause) => dash + ' DASH  ' + prev + '/' + next + ' WEAPON  ' + pause + ' PAUSE', // Appears under the title menu.
        techniqueUse: (up, down, shoot) => up + '/' + down + ' + ' + shoot, // Appears for One in pause and on the reward screen.
        saveWarning: 'SAVE UNAVAILABLE', // Appears at the top of gameplay when saving fails.
        selectionClear: ' / CLEAR', // Appears under the selected portrait in the Trans Server menu.
        exName: (name) => name + ' X', // Appears in EX trophies.
        exRematch: (name) => 'X REMATCH: ' + name + '?', // Appears in the Simulator Bay confirmation.
        clearStage: (name) => 'CLEAR ' + name, // Appears as trophy unlock criteria.
        trophyCount: (count, how) => count + '  ' + how, // Appears when inspecting a counted trophy.
        noSignal: (remaining) => 'LOCKED. ' + remaining + '/8 GENERALS REMAIN.', // Appears at the inactive Zenith Gate.
        saveSelectHelpPad: (select, back) => select + ' SELECT   ' + back + ' BACK', // Appears in the save-slot picker.
        saveMasters: (masters, ex) => 'MASTERS ' + masters + '/8  X ' + ex + '/8', // Appears in save-slot summaries.
        saveCollectibles: (hearts, armor) => 'HEARTS ' + hearts + '/8  ARMOR ' + armor + '/4', // Appears in save-slot summaries.
        stageCount: (n) => n + '/8', // Appears on campaign trophy plaques.
        progressCount: (n, cap) => n + '/' + cap, // Appears on trophy progress plaques.
        exWinsCount: (n) => 'X WINS ' + n + '/8', // Appears on the gauntlet board.
        healCount: (n) => 'HEALS ' + n, // Appears on the gauntlet board.
        count: (n, cap) => n + '/' + cap, // Appears on Trophy Gallery progress plaques.
        lives: (n) => 'X' + n, // Appears in the lives HUD icon.
        player2: 'P2', // Appears under player 2's health gauge.
        armorTitle: (name) => name + ' ARMOR', // Appears in pause armor details.
        trophyHealsAtMost: (n) => 'EIGHT X WINS, AT MOST ' + n + ' HEAL' + (n === 1 ? '' : 'S'), // Appears on gauntlet medal pedestals.
        keyLabel: (n) => n.toUpperCase().slice(0, 9), // Appears for fallback keyboard labels.
        padLabel: (n) => n.toUpperCase().slice(0, 9), // Appears for fallback gamepad labels.
        gamepadPrompt: (id) => id.slice(0, 38), // Appears above the CONFIG binding list.
        bindFor: (device, action) => 'PRESS A ' + device + ' FOR ' + action, // Appears while CONFIG listens for a binding.
        cancelClearTimeout: (seconds) => 'ESC CANCEL   DEL CLEAR   ' + seconds, // Appears while waiting for a binding.
        cancelClear: 'ESC CANCEL   DEL CLEAR', // Appears while waiting for a keyboard binding.
        remapActions: (jump, shoot, dash) => jump + ' BIND   ' + shoot + ' CLEAR   ' + dash + ' BACK', // Appears in keyboard CONFIG help.
        bindKeys: 'ENTER BIND   DEL CLEAR   ESC BACK', // Appears in keyboard CONFIG help.
        arrowSelect: (prev, next) => 'ARROWS SELECT   ' + prev + '/' + next + ' SWITCH TAB', // Appears in keyboard CONFIG help.
        heal: (n) => 'HEAL +' + n, // Appears after using a health tank.
        ammo: (n) => 'AMMO +' + n, // Appears after using an ammo tank.
        exPrompt: (boss) => 'X REMATCH: ' + boss + '?', // Appears before launching a rematch.
    }, // Appears in dynamic menu, binding, save, and status text.
    ui: {
        title: { newGame: 'NEW GAME', continue: 'LOAD GAME', config: 'CONFIG', anyKey: 'PRESS ANY KEY' }, // Title screen.
        story: { lines: ['BLAH BLAH BLAH.', '', 'DEFEAT THE BAD GUY.'], prompt: 'PRESS START' }, // Story screen.
        ending: { lines: ['BLAH BLAH BLAH BLAH.', '', 'TLDR; YOU DEFEATED THE BAD GUY,', 'EVERYONE IS HAPPY.', '', '', '', 'GIGA Y', '', '', '', '', '', 'GRACIAS POR JUGAR', '', '', '', 'FIN'], end: 'FIN' }, // Ending crawl.
        play: { ready: 'READY', zenithDefeated: 'BAD GUY DEFEATED', missionComplete: 'LEVEL COMPLETE', maxHp: 'MAX HP +2', airDash: 'AIR DASH', ricochet: 'OMG CANNON', anchor: 'BREASTPLATE++', ramCrest: 'HELMET++' }, // Gameplay status, pickup banners, and victory message.
        titleHelp: { arrows: 'ARROWS', dpad: 'D-PAD' }, // Title-screen control summary.
        fortress: { title: 'FORTRESS LEVELS', clear: 'CLEAR', locked: 'LOCKED', ready: 'READY', unavailable: 'UNAVAILABLE', back: 'BACK: HEADQUARTERS' }, // Fortress mission menu.
        reveal: { start: 'LEVEL BEGIN' }, // Stage reveal.
        weapon: { acquired: 'NEW WEAPON', technique: 'NEW TECHNIQUE' }, // Weapon reward screen.
        gameOver: { title: 'GAME OVER', retry: 'CONTINUE', titleOption: 'TITLE', returnBase: 'RETURN TO BASE' }, // Game-over menu.
        pause: {
            weapons: 'WEAPONS', techniques: 'TECHNIQUES', armor: 'ARMOR', hearts: 'HEARTS', back: 'BACK: RESUME', config: 'CONFIG',
            returnTitle: 'GO BACK TO TITLE', exit: 'EXIT STAGE', noFiring: 'CANNOT USE IT HERE',
            unlimited: 'UNLIMITED AMMO', unknownArmor: '??? ARMOR', unknownTank: '??? TANK', notFound: 'NOT FOUND YET',
            tankAmmo: 'AMMO TANK', tankHealth: 'HEALTH TANK', confirmAmmo: 'REFIL EQUIPED WEAPON?',
            confirmHealth: 'REFILL HEALTH?', controls: 'CONTROLS AND DISPLAY', exitHelp: 'EXIT LEVEL',
            leaveBase: 'LEAVE THE HEADQUARTERS', noTank: '---',
            leaveCoop: 'LEAVE GAME', leaveCoopHelp: 'PLAYER 1 KEEPS PLAYING', player2: 'PLAYER 2',
            maxHp: (n) => 'MAX HP ' + n + '  (+2 PER UPGRADE)',
        }, // Pause screen labels and focused-item descriptions.
        config: {
            title: 'CONFIG', noGamepad: 'NO GAMEPAD - PRESS ANY BUTTON', reset: 'RESET DEFAULTS', back: 'BACK',
            keyboard: 'KEYBOARD', gamepad: 'GAMEPAD', listenButton: 'BUTTON', listenKey: 'KEY', bind: 'BIND', clear: 'CLEAR', backAction: 'BACK', switchTab: 'SWITCH TAB',
            bound: (action) => 'BOUND - REMOVED FROM ' + action, boundShort: 'BOUND', cleared: 'CLEARED', cancelled: 'CANCELLED',
            defaults: (device) => device + ' DEFAULTS RESTORED',
            cancelClearTimeout: (seconds) => 'ESC CANCEL   DEL CLEAR   ' + seconds,
            cancelClear: 'ESC CANCEL   DEL CLEAR',
            remapActions: (jump, shoot, dash) => jump + ' BIND   ' + shoot + ' CLEAR   ' + dash + ' BACK',
            bindKeys: 'ENTER BIND   DEL CLEAR   ESC BACK',
            arrowSelect: (prev, next) => 'ARROWS SELECT   ' + prev + '/' + next + ' SWITCH TAB',
            coop: 'P1 KEYBOARD + P2 GAMEPAD', on: 'ON', off: 'OFF',
            coopOn: 'PLAYER 2: PRESS START ON ANY GAMEPAD', coopOff: 'PLAYER 2: PRESS START ON A 2ND GAMEPAD',
            coopChange: (ok) => ok + ' CHANGE',
        }, // Configuration screen.
        achievement: 'ACHIEVEMENT', // Achievement announcement banner.
    },
    saves: {
        empty: 'EMPTY', unreadable: 'UNREADABLE SAVE', storageUnavailable: 'STORAGE UNAVAILABLE', slotUnavailable: 'SLOT UNAVAILABLE', replace: 'REPLACE', cancel: 'CANCEL',
        replacementWarning: 'ITS PROGRESS WILL BE LOST', newTitle: 'NEW GAME - SELECT SLOT', continueTitle: 'CONTINUE - SELECT SLOT',
        helpPad: (select, back) => select + ' SELECT   ' + back + ' BACK',
        helpKeyboard: 'ENTER SELECT   ESC BACK',
        milestones: { final: 'FINISH THE GAME', works: 'FORTRESS ENTRANCE CLEAR', ramparts: 'FORTRESS CORE CLEAR', legacy: 'LEGACY CLEAR', base: 'HUB UNLOCKED' },
    }, // Appears in save-slot picker and replacement confirmation.
    select: {
        clearIntro: 'CLEAR INTRO FIRST', missionUnavailable: 'MISSION UNAVAILABLE',
        clearMasters: 'CLEAR ALL 8 MASTERS', clearRamparts: 'CLEAR RAMPARTS FIRST', clearWorks: 'CLEAR CORE WORKS FIRST',
        fortressNames: ['ENTRANCE', 'CORE', 'BAD GUY\'S LAIR'],
        menuShort: { fire: 'FIRE', ice: 'ICE', elec: 'ELECTRIC', wind: 'WIND', earth: 'PIT', water: 'CANAL', nature: 'LAB', gravity: 'JACKPOT' },
    }, // Appears in teleport and fortress selection menus and their feedback.
    armor: {
        boots: { name: 'BOOTS', effect: 'DASH IN THE AIR', how: (dash) => dash + ' WHILE IN THE AIR' },
        arms: { name: 'ARMS', effect: 'SHOT BOUNCE BACK', how: (shoot) => 'CHARGE ' + shoot + ' LONGER' },
        body: { name: 'PLATE', effect: '25% LESS DAMAGE, REDUCE KNOCKBACK', how: 'PASSIVE' },
        helmet: { name: 'HELMET', effect: 'BREAK CRISP BLOCKS WITH THE HELMET', how: 'JUMP BELOW THEM' },
        pause: {
            helmet: { label: 'HELMET', help: 'BREAK CRISP CEILINGS' }, arms: { label: 'ARMS', help: 'HARD HEADED' },
            body: { label: 'BODY', help: 'REDUCED DAMAGE' }, boots: { label: 'BOOTS', help: 'AIR DASH' },
            unknown: '??? ARMOR',
        }, // Pause armor names and help.
        capsuleQuote: ['I CREATED YOU TO BE THE', 'SAME BUT CHEAPER, AND THAT', 'INCLUDES ARMOR PARTS'],
        wrongModel: { quote: ['YOU ARE ALREADY ON   ', 'EASY MODE. YOU DON\'T ', 'NEED THIS.'], effect: 'NOTHING' }, // Capsule message in One's campaign.
    }, // Armor pickup prompt and armor pause entries.
    tanks: {
        health: { name: 'HEALTH TANK', effect: 'SAVES HEALTH LEFTOVERS' },
        ammo: { name: 'AMMO TANK', effect: 'SAVES AMMO LEFTOVERS' },
        use: (binding) => 'USE WHILE PAUSED (' + binding + ')',
    }, // Tank acquisition card and pause labels.
    inventoryMessages: {
        notFound: 'NOT FOUND', healthFull: 'HEALTH FULL', empty: 'SUBTANK EMPTY', selectSpecial: 'SELECT WEAPON', ammoFull: 'AMMO FULL',
        down: 'REACH A CHECKPOINT FIRST',
    }, // Appears as feedback after tank use.
    hub: {
        residents: { mechanic: 'GUY', soldier: 'GUY', engineer: 'GUY', child: 'KID', guard: 'GUY' }, // Speaker labels above base residents.
        welcome: [['OPERATOR', 'NOW YOU ARE IN THE HUB WORLD'], ['OPERATOR', 'SELECT A LEVEL.']], // First visit dialog in Vanguard Base.
        dialog: {
            operator: 'OPERATOR', system: 'SYSTEM', gallery: 'GALLERY', nurse: 'LADY', yes: 'YES', no: 'NO',
            selectDestination: 'SELECT A LEVEL.',
            fullHealth: 'YOUR HEALTH IS FULL.', help: 'PLEASE LET ME HELP YOU. COME INSIDE.',
            healthRestored: 'HEALTH RESTORED', returnToHighway: 'GO BACK TO THE CITY?',
            noCombat: 'UNAVAILABLE.', clearFirst: (stage) => 'FIRST, BEAT ' + stage + '.', unavailable: 'UNAVAILABLE.',
            gateOnline: 'FORTRESS GATE OPENED', exClear: 'X CLEAR', gauntletComplete: 'UNBEATEN COMPLETE',
            residentTalk: 'BLAH, BLAH, BLAH.', residentRepeat: '...BLAH.',
            boardGoal: 'DEFEAT ALL IN A SINGLE LIFE.', boardHeals: 'HEALS ARE COUNTED.',
            noSignal: (remaining) => 'LOCKED. ' + remaining + '/8 ROBOT MASTERS REMAIN.',
            trophyUnknown: '???',
            rematch: (boss) => 'X REMATCH: ' + boss + '?',
        }, // Appears in all base conversations, prompts, and transaction cards.
        signs: {
            trans: 'TELEPORTER', gallery: 'TROPHIES', simulator: 'REMATCH', concourse: 'HALLWAY',
            commandDeck: 'CENTRAL COMMAND', surfaceLift: 'EXIT', noData: 'EMPTY', ex: 'X',
            zenithGate: 'BAD GUY\'S GATE',
        }, // Appears on Vanguard Base room fittings and pad monitors.
        board: { title: 'BOARD', none: '--', exWins: (n) => 'X WINS ' + n + '/8', heals: (n) => 'HEALS ' + n }, // Simulator Bay gauntlet board.
    },
    achievements: {
        allHearts: 'HEARTHWARMING', fullArmor: 'GEAR UP', allMasters: "WHO IS YOUR DADDY?", gauntlet: 'UNBEATEN',
        heal2: 'FIELD MEDIC', heal1: 'LAST AID', heal0: 'UNTOUCHABLE', banner: 'ACHIEVEMENT',
    }, // Appears in announcement banners, gauntlet tiers, and trophy plaques.
    trophies: {
        hearts: { name: 'HEARTHWHELMED', how: 'FIND ALL THE HEALTH UPGRADES' },
        armor: { name: 'GEAR UP', how: 'FIND ALL THE ARMOR PARTS', howOne: 'ONLY GIGA WEARS ARMOR' },
        tanks: { name: 'TANK-YOU', how: 'FIND ALL THE SUBTANKS' },
        plaque: { name: "YOU ARE WINNER", how: 'DEFEAT ALL THE ROBOT MASTERS' },
        champion: { name: 'RE-CHAMPION', how: 'WIN ALL EIGHT X REMATCHES' },
        allMasters: 'WIN AN X REMATCH',
        gauntlet: 'WIN ALL X REMATCHES IN A SINGLE LIFE', gauntletNoHeals: 'ALL X WINS WITHOUT HEALING',
        gauntletAtMostOne: 'ALL X WINS, 1 HEAL AT MOST', gauntletAtMostTwo: 'ALL X WINS, 2 HEALS AT MOST',
        goliath: 'CLEAR CITY MAYHEM', ramparts: 'CLEAR FORTRESS ENTRANCE', works: 'CLEAR FORTRESS CORE', zenith: 'CLEAR BAD GUY\'S LAIR',
        chamber: {
            archiveUnit: (n) => 'ACHIEVEMENT ' + String(n).padStart(2, '0'), online: 'UNLOCKED', locked: 'PENDING', noData: 'LOCKED',
            subtitles: { mantis: '' },
            exSubtitle: 'REMATCH', archiveSubtitle: 'DIORAMA', close: '',
        }, // Appears in the inspection chamber header, status, locked hologram, subtitles, and footer.
    }, // Appears as titles and unlock requirements in Trophy Gallery.
};
