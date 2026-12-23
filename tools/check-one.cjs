'use strict';
// One, the saber character: save choice, combo and technique rules, the armor exclusion, every stage material that reacts to an
// element, and a melee bot that beats every boss. Bots prove that the blade reaches and hurts bosses, not difficulty.
const assert = require('node:assert/strict');
const { createGame } = require('./game-harness.cjs');
const pass = name => console.log('PASS', name);
const only = process.argv[2]; // optional section: save, moves, world, bosses
const section = (name, fn) => { if (!only || only === name) fn(); };
const tap = (g, key) => g.run(`Input.keyDown={${JSON.stringify(key)}:true};tick();Input.keyDown={};tick();`);
const wait = (g, n = 12) => g.run(`for(let i=0;i<${n};i++)tick()`);
// Holds the named actions for n ticks through the real bindings.
const HELPERS = `
  globalThis.ok = (v, m) => { if (!v) throw Error(m); };
  globalThis.hold = (acts, n = 1, each) => { for (let i = 0; i < n; i++) { Input.keyDown = Object.fromEntries(acts.map(a => [Input.first('keys', a), true])); tick(); if (each) each(i); } };
  globalThis.asOne = all => { G.progress = defaultProgress('one'); if (all) for (const k of MASTER_KEYS) G.progress[k] = true; G.energy = WPN.map(() => 28); };
  globalThis.dummy = (dx, dy = 0, w = 16, h = 26) => { const P = G.player, d = { enemy: true, x: P.x + dx, y: P.y + dy, w, h, dead: false, intangible: false, hits: [], update() {}, draw() {}, dmg: 0,
    hurt(s) { this.hits.push({ weapon: s.weapon, dmg: s.dmg, kind: s.kind }); return true; } }; G.ents = [d]; return d; };
`;

section('save', () => {
  const g = createGame({ storage: { novavanguard_save: JSON.stringify({ version: 3, intro: true, mantis: true }) } });
  g.run(HELPERS);
  const old = g.store.get('novavanguard_save');
  assert.equal(g.run('loadGame(1) && G.progress.character'), 'giga', 'saves without a character belong to Giga');
  const before = g.store.get('novavanguard_save'), writes = g.writes;
  g.run("openSaveMenu('new')"); wait(g); tap(g, 'ArrowUp'); tap(g, 'Enter'); tap(g, 'ArrowRight'); tap(g, 'Enter');
  assert.equal(g.run('G.state'), 'charselect');
  wait(g); tap(g, 'ArrowRight'); assert.equal(g.run('G.charSel'), 'one'); g.run('drawCharacterSelect()');
  tap(g, 'Escape');
  assert.equal(g.run("G.state==='saves' && !G.saves.confirm"), true);
  assert.equal(g.store.get('novavanguard_save'), before, 'backing out keeps the occupied slot');
  assert.equal(g.writes, writes, 'choosing never writes');
  wait(g); tap(g, 'Enter'); tap(g, 'ArrowRight'); tap(g, 'Enter'); wait(g); tap(g, 'ArrowRight'); tap(g, 'Enter');
  assert.equal(g.run("G.state==='story' && G.progress.character==='one' && !G.progress.intro"), true);
  assert.notEqual(g.store.get('novavanguard_save'), old);
  // His record may hold armor that a co-op Giga equipped, but he never wears it and his own touch never collects it.
  const r = createGame({ storage: { novavanguard_save: JSON.stringify({ version: 3, intro: true, character: 'one', collectibles: ['armor-boots', 'heart-fire'] }) } });
  r.run(HELPERS);
  assert.equal(r.run("loadGame(1) && G.progress.character==='one' && G.progress.collectibles.join()"), 'armor-boots,heart-fire');
  r.run(`startStage('fire');for(let i=0;i<180;i++)tick();
    ok(G.player instanceof One,'the save spawns One');ok(hasCollectible('armor-boots')&&!G.player.wears('armor-boots'),'owned armor does nothing for One');
    ok(collectPermanent('armor-arms')===false&&!hasCollectible('armor-arms'),'armor capsule refused');
    const c=G.ents.find(e=>e.id==='armor-arms');G.player.x=c.anchorX-7;G.player.y=c.anchorY-26;
    ok(armorInReach(G.player),'capsule still explains itself');drawArmorPrompt('armor-arms');
    ok(collectPermanent('heart-fire')===false,'owned heart stays owned');
    openPause('play');ok(!pauseItems().some(i=>i.id),'no armor sockets');for(let i=0;i<20;i++){tick();drawPause();}
    G.state='play';startHub('trans',{});for(let i=0;i<180;i++)tick();drawHub();ok(G.player instanceof One,'hub uses One');
    for(const k of MASTER_KEYS)for(const w of [1]){G.progress[k]=true;}
    for(let w=1;w<9;w++){G.wg=w;G.state='weaponget';G.st=0;for(let i=0;i<150;i++){updateWeaponGet();drawWeaponGet();}ok(G.rewardDemo===null,'no Giga shot in the reward');}`);
  const giga = createGame();
  giga.run(HELPERS + `G.progress=defaultProgress();startStage('fire');ok(!(G.player instanceof One),'Giga by default');ok(collectPermanent('armor-arms'),'Giga keeps armor');`);
  pass('character choice, save rules, armor exclusion and menus');
});

section('moves', () => {
  const g = createGame();
  g.run(HELPERS + `asOne(true);startStage('fire');for(let i=0;i<200;i++)tick();
    const P=G.player,settle=()=>{hold([],50);G.ents=[];G.eshots=[];P.hp=P.maxhp;P.face=1;P.combo=0;G.pshots=[];};
    const home={x:P.x,y:P.y},reset=()=>{P.x=home.x;P.y=home.y;P.vx=P.vy=0;settle();P.inv=9999;};
    reset();
    // combo: three swings from buffered presses, one hit each, the finisher heavy
    { const d=dummy(24),ids=[];P.weapon=0;for(let n=0;n<3;n++){hold(['shoot'],2);for(let i=0;i<9;i++){hold([]);G.ents=[d];if(P.attack&&ids[ids.length-1]!==P.attack.id)ids.push(P.attack.id);}}hold([],40);
      ok(ids.join()==='slash1,slash2,slash3','combo '+ids);ok(d.hits.length===3&&d.hits[2].dmg>d.hits[0].dmg,'one hit per swing '+JSON.stringify(d.hits));ok(d.hits.every(h=>h.weapon===0),'plain saber'); }
    // full charge releases a heavy slash
    reset(); { const d=dummy(24);hold(['shoot'],90);d.hits.length=0;hold([],30);ok(d.hits.length===1&&d.hits[0].dmg===ONE_ATTACKS.charged.dmg,'charged slash '+JSON.stringify(d.hits)); }
    // double jump: once per airtime and higher than a single jump
    const peak=twice=>{reset();let top=P.y;hold(['jump'],18,()=>top=Math.min(top,P.y));hold([],2);if(twice){hold(['jump'],18,()=>top=Math.min(top,P.y));ok(P.airJumpUsed,'air jump spent');hold([]);const v=P.vy;hold(['jump']);ok(P.vy>=v,'no third jump');}hold([],20,()=>top=Math.min(top,P.y));return home.y-top;};
    { const a=peak(false),b=peak(true);ok(b>a+20,'double jump '+a+' -> '+b); }
    // blade cuts ordinary shots and passes big ones
    reset(); { const mk=big=>({x:P.x+30,y:P.y+8,w:6,h:6,dmg:2,dead:false,big,update(){},draw(){}}),s=mk(false),b=mk(true);G.eshots=[s,b];hold(['shoot']);for(let i=0;i<9;i++)hold([]);ok(s.dead&&!b.dead,'cuts only ordinary shots'); }
    // techniques: weapon index, cost, refusal without energy or unlock, and no plain SHOOT technique
    const report=[];
    for(let w=1;w<9;w++)for(const dir of ['up','down']){
      reset();P.weapon=w;G.energy=WPN.map(()=>28);const d=dummy(w===2?0:w===8?10:22,w===2?20:0);
      hold([dir,'shoot']);ok(P.attack&&P.attack.id===ONE_TECHNIQUES[w],'technique '+w+' '+dir);ok(G.energy[w]===28-WPN[w].cost,'cost '+w);
      hold([],70,()=>{if(!d.dead)G.ents=[d];});ok(d.hits.some(h=>h.weapon===w)&&d.hits.every(h=>h.weapon===w),'element '+w+' '+JSON.stringify(d.hits));ok(!P.attack,'technique '+w+' ends');report.push(WPN[w].index+':'+d.hits.length);
      reset();P.weapon=w;hold(['shoot']);ok(P.attack.id==='slash1','plain SHOOT is the saber');ok(G.energy[w]===28-WPN[w].cost,'plain SHOOT is free');
      reset();G.energy[w]=0;hold([dir,'shoot']);ok(P.attack.id==='slash1'&&G.energy[w]===0,'empty pool falls back to the saber');
    }
    G.progress.mantis=false;reset();P.weapon=1;G.energy=WPN.map(()=>28);hold(['up','shoot']);ok(!hasWeapon(1)&&P.attack.id==='slash1','locked technique');G.progress.mantis=true;
    // air: Flame Rise takes the air jump; rushes are once per airtime
    reset();P.weapon=1;hold(['jump'],14);hold([],2);hold(['up','shoot']);ok(P.attack.id==='flame'&&P.airJumpUsed,'Flame Rise spends the air jump');
    reset();P.weapon=3;hold(['jump'],14);hold([],2);hold(['up','shoot']);ok(P.attack.id==='volt','air thrust');hold([],22);if(!P.onGround){hold(['up','shoot']);ok(!P.attack||P.attack.id!=='volt','one air thrust');}
    // being hit cancels a swing
    reset();P.inv=0;hold(['shoot']);hold([],3);P.damage(1,P.x+40);hold([]);ok(!P.attack&&P.state==='hurt','damage cancels the swing');
    globalThis.hitCounts=report.join(' ');`);
  console.log('technique hits (weapon:hits)', g.run('hitCounts'));
  pass('combo, charge, double jump, shot cutting and technique rules');
});

section('world', () => {
  const g = createGame();
  g.run(HELPERS + `asOne(true);
    globalThis.USE={ice:[1,5],cracked:[5,0],reinforced:[5],bramble:[1,4],coil:[3],jet:[2],brittle:[1]};
    globalThis.solve=(id,m,w)=>{ // tries standing spots around the material until one technique changes it
      const P=G.player,L=G.level,state=()=>JSON.stringify([m.shattered,m.gone,m.powered,m.frozenAt]),was=state(),[c,r,mw,mh]=m.rect;
      const spots=[];for(let y=r-7;y<=r+mh+7;y++)for(let x=c-6;x<=c+mw+5;x++){if(!solidAt(x*16+8,y*16+24)||solidAt(x*16+2,y*16-12)||solidAt(x*16+13,y*16-12)||solidAt(x*16+2,y*16+8)||solidAt(x*16+13,y*16+8))continue;
        spots.push([Math.max(c-x,x-c-mw+1,0)+Math.max(r-y,y-r-mh+1,0),x,y]);}
      spots.sort((a,b)=>a[0]-b[0]);
      for(const [,x,y] of spots.slice(0,40))for(const face of x<c?[1]:x>=c+mw?[-1]:[1,-1])for(const lift of [0,12]){
        P.state='normal';P.x=x*16+1;P.y=y*16+16-26;P.vx=P.vy=0;P.face=face;P.hp=P.maxhp;P.inv=90;P.attack=null;P.airJumpUsed=P.airTechUsed=false;P.weapon=w;G.energy=WPN.map(()=>28);G.ents=[];G.eshots=[];G.pshots=[];G.phase='play';G.state='play';G.hold=null;
        hold([],2);if(lift)hold(['jump'],lift);hold([],1);
        if(w)hold(['up','shoot']);else{hold(['shoot'],70);}
        for(let i=0;i<50;i++){hold([]);G.ents=[];P.hp=P.maxhp;if(state()!==was)return true;}
      }
      return false;};`);
  const counts = {};
  for (const id of g.run('Object.keys(LEVEL_DATA).filter(id=>Array.isArray(LEVEL_DATA[id].chunks)&&LEVEL_DATA[id].campaign.category!=="hub")')) {
    const n = g.run(`startStage('${id}');for(let i=0;i<180;i++)tick();(G.level.materials||[]).length`);
    for (let i = 0; i < n; i++) {
      const kind = g.run(`G.level.materials[${i}].kind`), uses = g.run(`USE[${JSON.stringify(kind)}]||null`);
      assert.ok(uses, 'unknown material ' + kind);
      for (const w of uses) {
        const solved = g.run(`startStage('${id}');for(let i=0;i<150;i++)tick();solve('${id}',G.level.materials[${i}],${w})`);
        if (!solved) console.log('  unsolved', id, i, kind, 'weapon', w, g.run(`JSON.stringify(G.level.materials[${i}].rect)`));
        (counts[kind + '/' + w] ||= [0, 0])[solved ? 0 : 1]++;
      }
    }
  }
  console.log('materials solved/unsolved by kind/weapon', JSON.stringify(counts));
  for (const [k, [, bad]] of Object.entries(counts)) assert.equal(bad, 0, 'One cannot resolve ' + k);
  pass('every elemental stage material reacts to One');
});

section('bosses', () => {
  const g = createGame({ botTuning: true });
  g.run(HELPERS + `
    globalThis.fight=(id,weapon,limit)=>{asOne(true);G.progress.intro=true;G.lives=2;G.rematch=null;G.stageId=id;G.level=loadLevel(id);G.upgradeBanner=null;G.hold=null;
      const door=G.level.door;G.checkpoint={x:door.col*16-40,y:(door.bot+1)*16};G.hub=null;G.state='play';spawnPlayer(false);
      Math.random=srng(7);const P=G.player;let t=0,first=0,weakHits=0,seen=false;
      for(;t<limit&&G.state==='play'&&G.phase!=='victory';t++){
        P.hp=P.maxhp;P.weapon=weapon;G.energy=WPN.map(()=>28);const B=G.boss,acts=[];
        if(!B||G.phase!=='boss'){acts.push('right');}
        else{seen=true;const hp=B.hp,dx=cx(B)-cx(P),above=cy(P)-cy(B);
          if(Math.abs(dx)>22)acts.push(dx>0?'right':'left');else if(t%30<2)acts.push(dx>0?'right':'left');
          if(above>18&&t%40<16)acts.push('jump');if(above>50&&t%40>=20&&t%40<34)acts.push('jump');
          if(Math.abs(dx)<48&&t%12<2){acts.push('shoot');if(weapon)acts.push('up');}
          hold(acts);if(globalThis.trace&&t%60===0)trace.push([t,B.hp,B.ai,B.attack,Math.round(B.x-ROOM().l),Math.round(B.y-ROOM().floor),Math.round(P.x-ROOM().l),Math.round(P.y-ROOM().floor),P.state,P.attack&&P.attack.id].join(' '));if(B.hp<hp&&!first)first=t;if(B.inv===30||hp-B.hp===4)weakHits++;continue;}
        hold(acts);
      }
      return JSON.stringify({id,weapon,won:G.phase==='victory'||G.state!=='play',t,seen,weakHits,hp:G.boss&&G.boss.hp});};`);
  const pick = process.argv[3], stages = g.run('Object.keys(LEVEL_DATA).filter(id=>LEVEL_DATA[id].boss)').filter(id => !pick || id === pick);
  if (pick) g.run('globalThis.trace=[]');
  for (const id of stages) {
    const saber = JSON.parse(g.run(`fight('${id}',0,7200)`));
    console.log(' ', JSON.stringify(saber));
    if (pick) console.log(g.run('trace.slice(-60).join("\\n")'));
    assert.ok(saber.won, 'saber beats ' + id);
    for (const w of g.run(`(BOSS_WEAKNESS_LOOPS[LEVEL_DATA['${id}'].boss]||[]).slice()`)) {
      const r = JSON.parse(g.run(`fight('${id}',${w},9000)`));
      console.log('   ', JSON.stringify(r));
      assert.ok(r.won && r.weakHits > 0, `technique ${w} exploits ${id}`);
    }
  }
  pass('a melee bot beats every boss with the saber and with each weakness technique');
});
console.log('One checks passed.');
