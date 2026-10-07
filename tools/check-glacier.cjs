'use strict';
const assert = require('node:assert/strict');
const { createGame } = require('./game-harness.cjs');
const { advance } = require('./stage-harness.cjs');
const { mainRoute, section, selectWeapon, heartIceOpen, climbToNotch, cacheRoute, heartRoute, tankRoute, seracRoute } = require('./glacier-route.cjs');

const geometry = mainRoute({ isolateEnemies: true });
assert.equal(geometry.state().hp, 28);
console.log('PASS Glacier: enemy-isolated whole route (pond ice, crevasse drop, icicle caves, thin floors, floes, plant climb, ridge, lair shaft) with real input, base jumps, no dash/position overrides');
const full = mainRoute().s;
console.log('PASS Glacier: actual-enemy seeded2026 baseline Buster main route to the shutter; HP=' + full.game.run('G.player.hp'));

for(let i=0;full.game.run("G.phase!=='boss'");i++){assert.ok(i<600);advance(full,[],1);}full.game.run('Math.random=srng(2026)');
let jumpT=0;
for(let i=0;full.game.run("G.phase==='boss'");i++){
  assert.ok(i<3200);const keys=[];if(i%34!==33)keys.push('shoot');
  const p=full.game.run('({x:cx(G.player),f:G.player.face,g:G.player.onGround})'),b=full.game.run('({x:cx(G.boss),vx:G.boss.vx,a:G.boss.ai,l:G.boss.stompLane})');
  const near=full.game.run("G.eshots.some(s=>s.kind==='spike'&&!s.dead&&Math.abs(cx(s)-cx(G.player))<60&&(cx(G.player)-cx(s))*s.vx>0)");
  if(p.f!==(p.x<b.x?1:-1))keys.push(p.x<b.x?'right':'left');
  if(jumpT>0){keys.push('jump');jumpT--;}
  else if(p.g&&(near||b.a==='spin'&&Math.abs(p.x-b.x)<75&&(p.x-b.x)*b.vx>0)){jumpT=35;keys.push('jump');}
  if(b.l){const target=b.l.x+20;if(Math.abs(p.x-target)>3)keys.push(p.x<target?'right':'left');if(p.g&&Math.abs(p.x-b.x)<50){jumpT=35;keys.push('jump');}}
  advance(full,keys,1);
}
assert.equal(full.game.run('G.phase'),'victory');assert.equal(full.game.run('G.lives'),3);console.log('PASS Glacier: real entry/fill and seeded baseline Buster Tortoise clear; HP='+full.game.run('G.player.hp'));
advance(full,[],330);assert.equal(full.game.run('G.state'),'weaponget');assert.equal(full.game.run('G.progress.tortoise&&hasWeapon(2)&&!G.progress.collectibles.length'),true);advance(full,[],91);advance(full,['jump'],1);assert.equal(full.game.run('G.state'),'select');console.log('PASS Glacier: actual Cryo reward/selection lifecycle');


// Secrets: each is entered with base-kit movement (the Heart and cache also need Blaze Arc),
// pays off, and has a base-kit exit.
const cache = cacheRoute();
assert.equal(cache.state().hp, 28);
console.log('PASS Glacier: Blaze melts the snowfield ice block, cache supply collected, back onto the route');

const heart = heartRoute();
assert.equal(heart.s.game.run("hasCollectible('heart-ice')&&G.player.maxhp===30"), true);
assert.equal(heart.s.game.writes, 1);
heart.s.game.run('G.player.die()'); advance(heart.s, [], 170, { assertAlive: false }); advance(heart.s, [], 180);
assert.equal(heart.s.game.run(heartIceOpen), true, 'melted ice ceiling stays open after retry');
assert.equal(heart.s.game.run("G.ents.some(e=>e.permanent&&e.id==='heart-ice')"), false);
const heartReload = createGame({ storage: Object.fromEntries(heart.s.game.store) });
assert.equal(heartReload.run('loadGame()'), true); heartReload.run("startStage('ice')");
assert.equal(heartReload.run(`hasCollectible('heart-ice')&&!(${heartIceOpen})&&!G.ents.some(e=>e.permanent&&e.id==='heart-ice')`), true);
console.log('PASS Glacier: wall kicks up the lake overhang into the notch, Blaze arc melts its ice ceiling, Heart room, drop back to the island; save, retry (ice stays open) and fresh revisit');

const tank = tankRoute();
assert.equal(tank.s.game.run("hasCollectible('tank-health-1')"), true);
assert.equal(tank.state().hp, 28);
const tankReload = createGame({ storage: Object.fromEntries(tank.s.game.store) });
assert.equal(tankReload.run('loadGame()'), true); tankReload.run("startStage('ice')");
assert.equal(tankReload.run("hasCollectible('tank-health-1')&&!G.ents.some(e=>e.permanent&&e.id==='tank-health-1')"), true);
console.log('PASS Glacier: standing on the thin cave floor drops into the grotto, tank tunnel, climb back out through the ice hole; saved revisit');

const serac = seracRoute();
assert.equal(serac.s.game.run('G.lives'), 4);
console.log('PASS Glacier: serac extra life by wall kicks up the plant mass and a dash kick');

// Negative checks: the notch ice resists straight shots, lethal thin ice kills, and skips fail.
{
  // From the island, Blaze cannot reach the ice ceiling hidden in the overhang.
  const low = section(2500, 400, { setup: 'G.progress.mantis=true;' });
  selectWeapon(low, 1);
  for (let i = 0; i < 4; i++) { low.step(['right']); low.step(['shoot']); advance(low.s, [], 40); }
  assert.equal(low.s.game.run(heartIceOpen), false, 'island fireballs never touch the notch ice');
  // In the notch, a full Buster charge flies straight into the back wall; with the ice closed
  // a jump cannot rise into the room.
  const d = section(2500, 400);
  climbToNotch(d);
  d.go(2536); d.step(['right']); advance(d.s, ['shoot', 'right'], 95); d.step(['right']); advance(d.s, [], 40);
  assert.equal(d.s.game.run(heartIceOpen), false, 'full charge leaves the ice ceiling intact');
  let top = Infinity;
  d.go(2552); d.step(); for (let i = 0; i < 30; i++) { d.step(['jump']); top = Math.min(top, d.state().feet); }
  assert.ok(top > 248, 'closed ice ceiling blocks the jump into the room: ' + top);
  assert.equal(d.s.game.run("hasCollectible('heart-ice')"), false);
}
console.log('PASS Glacier: the notch ice cannot be hit from the island, a Buster charge misses it, and while closed it seals the Heart room')
for (const [x, feet, label] of [[2600, 400, 'lake bridge'], [3880, 288, 'serac thin ice']]) {
  const d = section(x, feet);
  for (let i = 0; i < 120 && d.s.game.run("G.player.state!=='dead'"); i++) advance(d.s, [], 1, { assertAlive: false });
  assert.equal(d.s.game.run('G.player.state'), 'dead', label + ' is lethal when Nova stops');
}
console.log('PASS Glacier: standing still on the lake bridge or the serac thin ice is lethal');
{
  // The exit lip overhangs a recess: kicking the east wall from the plant floor cannot reach the exit.
  for (const x of [3486, 3510]) {
    const d = section(x, 400);
    assert.throws(() => d.climbWall('right', 288, 'left', 'skip the plant climb'), /fell back|expected feet|no landing/);
    assert.ok(d.state().feet > 288, 'still below the exit');
  }
  // The crevasse's east glacier cliff reaches the map top: kicking up it never leaves the screen or crosses it.
  const d = section(1160, 190);
  let minY = Infinity, hold = 14, over = false;
  for (let i = 0; i < 400; i++) {
    const p = d.state(); minY = Math.min(minY, p.y); over = over || (p.x > 1168 && p.feet < 208);
    if (hold === 0 && p.wall === 1) { d.step(['right']); hold = 12; }
    const b = ['right']; if (hold > 0) { b.push('jump'); hold--; }
    d.step(b);
  }
  assert.ok(minY >= 0, 'never above the map top: ' + minY);
  assert.ok(!over, 'never on top of or past the cliff');
}
console.log('PASS Glacier: the plant climb cannot be skipped by kicking the recess wall; the crevasse cliff climb stops at the map top');

// Recovery: the thin plant step drops a waiting Nova onto the dry floor and reforms for another try.
{
  const d = section(3330, 368);
  d.hop('right', 336, 'thin step');
  d.wait('G.player.onGround&&G.player.y+26===400', 'thin step drops to the floor', 90);
  advance(d.s, [], 180);
  d.go(3352, 'left'); d.hop('left', 368, 'back onto the iced step'); d.go(3330); d.hop('right', 336, 'reformed thin step'); d.hop('right', 304, 'iced ledge'); d.hop('right', 288, 'exit lip');
  assert.equal(d.state().hp, 28);
}
console.log('PASS Glacier: missed thin plant step lands on the dry floor; the step reforms and the climb succeeds');

// Regrowing Icicles: a fallen icicle hangs again at its anchor and can trigger again.
{
  const d = section(1300, 288, { combat: true });
  d.go(1420);
  d.wait('G.ents.some(e=>e instanceof Icicle&&e.state===3)', 'an icicle falls and starts regrowing', 160, ['right']);
  const anchor = d.s.game.run('(()=>{const e=G.ents.find(e=>e instanceof Icicle&&e.state===3);return {y:e.anchorY,id:G.ents.indexOf(e)}})()');
  assert.equal(d.s.game.run(`!G.ents[${anchor.id}].enemy`), true, 'harmless while regrowing');
  d.wait(`G.ents[${anchor.id}].state===0`, 'icicle regrows', 200);
  assert.equal(d.s.game.run(`G.ents[${anchor.id}].enemy`), true);
}
console.log('PASS Glacier: a fallen icicle regrows at its anchor, harmless while growing, and hangs armed again');

for (const [x, feet] of [[1084, 288], [2220, 400], [3244, 400]]) {
  const d = section(x, feet);
  d.step(); const cp = d.s.game.run('G.checkpoint.x');
  d.s.game.run('G.player.die()'); advance(d.s, [], 170, { assertAlive: false }); advance(d.s, [], 180);
  assert.equal(d.state().x, cp); assert.equal(d.state().hp, 28); assert.equal(d.state().feet, feet);
  assert.equal(d.s.game.run("G.level.gimmicks.filter(g=>g.kind==='collapse').every(g=>g.phase!=='fallen')"), true, 'thin ice restored on retry');
}
console.log('PASS Glacier: all three checkpoints retry to safe full-health standing starts with thin ice restored');

const over = section(3244, 400);
over.step();
over.s.game.run("G.progress.mantis=true;G.progress.collectibles=['armor-body'];G.lives=0;G.player.die()");
advance(over.s, [], 170, { assertAlive: false });
assert.equal(over.s.game.run('G.state'), 'gameover');
advance(over.s, [], 40, { assertAlive: false }); advance(over.s, ['jump'], 1, { assertAlive: false });
advance(over.s, [], 31, { assertAlive: false }); advance(over.s, ['jump'], 1); advance(over.s, [], 180);
assert.equal(over.s.game.run("G.state==='play'&&G.lives===2&&G.checkpoint===null&&cx(G.player)===40&&hasCollectible('armor-body')&&G.energy.every(n=>n===28)"), true);
console.log('PASS Glacier: GameOver/Continue reloads the stage and keeps earned equipment');

// Static checks establish authored contracts, not playability.
const map = createGame();
map.run(`(()=>{const a=(ok,m)=>{if(!ok)throw Error(m)},d=LEVEL_DATA.ice;startStage('ice');const L=G.level;
  a(L.w===320&&L.h===28&&d.chunks.length===20,'320x28 map');
  a(!L.gates.length&&!L.controls.length,'no weapon gates or controls');
  a(L.door.col===304&&L.door.top===22&&L.door.bot===24&&L.bossRoomY===224,'lair arena at the map bottom');
  a(JSON.stringify(L.permanents.map(p=>[p.id,p.col,p.floorRow]))==='[["heart-ice",163,14],["tank-health-1",119,23]]','permanent anchors');
  a(L.materials.map(m=>m.kind).join()==='ice,ice'&&d.icicleRegrow===150,'ice blocks and regrowing icicles');
  a(L.gimmicks.filter(g=>g.kind==='collapse').every(g=>g.shake===40&&g.skin==='thin'),'thin ice: 40-tick shake');
  a(L.spawns.filter(s=>s.k==='L').length===1&&L.spawns.filter(s=>s.k==='I').length===12,'one extra life, twelve icicles');
  for(let c=64;c<73;c++)a(tileAt2(L,c,18)===T_SOLID,'dry crevasse floor '+c);
  for(let c=128;c<144;c++)a(tileAt2(L,c,25)===T_SOLID,'dry lake shore '+c);
  for(let c=288;c<292;c++)a(tileAt2(L,c,25)===T_SOLID,'dry lair shaft floor '+c);
  for(let c=94;c<110;c++)a(isSolidT(tileAt2(L,c,23)),'dry grotto floor '+c);
  for(const c of [144,150,158,165,170,179])for(let y=26;y<28;y++)a(tileAt2(L,c,y)===T_EMPTY,'bottomless lake chasm '+c);
  for(let c=240;c<246;c++)a(tileAt2(L,c,19)===T_SPIKE,'visible ice spikes under the serac thin ice '+c);
  for(let c=262;c<270;c++)a(tileAt2(L,c,19)===T_SPIKE,'visible ice spikes under the ridge floe '+c);
})()`);
console.log('PASS Glacier: 320x28 structure, lair arena, no gates, permanents, thin ice timing, dry blind landings, bottomless chasm and visible spikes');

const attacks=createGame();attacks.run(`(()=>{const a=(ok,m)=>{if(!ok)throw Error(m)};startStage('ice');G.camx=G.level.bossRoomX;G.camy=G.level.bossRoomY;const D=ROOM().floor-176;G.player.x=ROOM().l+12;G.player.y=ROOM().floor-26;
  const make=hp=>{const b=new Tortoise(ROOM().mid);b.y=ROOM().floor-28;b.hp=hp;b.onGround=true;b.start();G.eshots=[];return b;};
  for(const seed of [1,2,3,2026]){Math.random=srng(seed);const b=make(28),p=Array.from({length:18},()=>nextBossAttack(b,['spikes','spin','stomp']));for(let i=0;i<18;i+=3)a(new Set(p.slice(i,i+3)).size===3,'three per bag');for(let i=3;i<18;i+=3)a(p[i]!==p[i-1],'no seam repeats');}
  for(const hp of [28,14,13]){
    const idle=make(hp);for(let i=0;i<49;i++)idle.update();a(idle.ai==='idle','initial49');idle.update();a(idle.ai!=='idle','initial50');idle.recover();for(let i=0;i<(hp<14?22:40)-1;i++)idle.update();a(idle.ai==='idle','recoverywait');idle.update();a(idle.ai!=='idle','recovery boundary');
    const spikes=make(hp);spikes.setAI('spikes');const events=[];for(let i=0;i<82;i++){const n=G.eshots.length;spikes.update();if(G.eshots.length>n)events.push(i);}a(events.join(',')==='24,44,64'&&spikes.ai==='idle','spike times/end82');a(G.eshots.map(s=>cy(s)).join(',')===[158,170,146].map(v=>v+D).join(',')&&G.eshots.every(s=>Number.isFinite(s.y)&&Math.abs(s.vx)===3.1&&s.dmg===3),'three finite stepped heights/speed/damage');
    const spin=make(hp);spin.setAI('spin');for(let i=0;i<6;i++)spin.update();a(!spin.shell&&spin.h===28,'open before6');spin.update();a(spin.shell&&spin.h===20&&spin.y===ROOM().floor-20,'closes6');for(let i=7;i<24;i++)spin.update();a(spin.vx===0,'stationary24');spin.update();a(Math.abs(spin.vx)===(hp<14?4.2:3.5),'rush24 healthspeed');for(let i=0;spin.ai==='spin'&&i<300;i++)spin.update();a(spin.ai==='recovery'&&spin.bounces===3&&!spin.shell&&spin.vx===0&&spin.aiT===0,'exact three bounces/unshelled recovery0');for(let i=0;i<29;i++)spin.update();a(spin.ai==='recovery'&&!spin.shell,'guaranteed29');spin.update();a(spin.ai==='idle'&&spin.aiT===0,'guaranteed30 then ordinary idle');
    const stomp=make(hp),x=stomp.x;stomp.setAI('warning');for(let i=0;i<23;i++)stomp.update();a(stomp.ai==='warning'&&stomp.warningT===23&&stomp.aiT===0&&stomp.x===x&&!G.eshots.length,'stationary23');stomp.update();a(stomp.ai==='stomp'&&stomp.aiT===0,'separate24');stomp.update();a(Math.abs(stomp.vy+5.95)<1e-9,'active0 launch-6.2 before gravity');let landed=false;for(let i=0;i<80&&stomp.ai==='stomp';i++){const before=stomp.onGround;stomp.update();if(!before&&stomp.onGround){a(stomp.landed&&G.eshots.length>0&&stomp.stompLane.w===40,'immediate real landing marks');landed=true;}}a(landed&&stomp.ai==='idle','landing/end80');
  }
  for(const hp of [28,13])for(const pos of [ROOM().l+7,ROOM().mid,ROOM().r-7])for(const seed of [1,2,3,2026]){Math.random=srng(seed);G.player.x=pos-7;const b=make(hp);b.markStomp();const lane=b.stompLane;a(lane.w===40&&lane.x>=ROOM().l&&lane.x+40<=ROOM().r&&(pos<ROOM().mid?lane.x>ROOM().mid:lane.x<ROOM().mid),'opposite interior lane');a(G.eshots.length===(hp<14?5:4),'eligible unique columns including low extra');a(G.eshots.every((s,i)=>s.o.delay===24+i*8&&s.dmg===3),'24+i8 delays');const xs=G.eshots.map(s=>cx(s));a(xs.every((x,i)=>xs.every((z,j)=>i===j||Math.abs(x-z)>=12)),'dedup spacing');for(let tick=0;tick<60;tick++)for(const s of G.eshots){s.update();a(s.x+s.w<=lane.x||s.x>=lane.x+40,'full40px remains free with jitter/width');if(s.t===s.o.delay-1)a(s.vy===0&&s.y===ROOM().top,'no early drop');if(s.t===s.o.delay)a(s.vy===.3&&Math.abs(s.y-ROOM().top-.3)<1e-9,'exact drop boundary');}}
  for(const weapon of [7,3]){const shell=make(28);shell.setShell(true);a(shell.hurt({weapon,kind:'hive',x:shell.x,y:shell.y,w:8,h:8})==='deflect'&&shell.hp===28,'both weaknesses deflect in shell');for(const [ai,t] of [['spikes',23],['spikes',43],['spikes',63],['warning',23],['stomp',10]]){const b=make(28);b.setAI(ai);b.aiT=t;b.warningT=t;const released=new EShot('icicle',ROOM().mid,40,0,0,{delay:48,upd:fallingIcicle,drw:drawFallingIcicle,markX:ROOM().mid});G.eshots=[released];b.hurt({weapon,kind:'hive',x:b.x,y:b.y,w:8,h:8});a(b.hp===24&&b.inv===30&&b.stun===30&&b.ai==='idle'&&!b.stompLane&&b.warningT===0,'unshelled equal weakness/cancel');for(let i=0;i<30;i++){b.update();released.update();}a(b.stun===0&&b.ai==='idle'&&G.eshots[0]===released&&released.t===30&&released.vy===0,'emitted delayed Icicle timing preserved');}}
  const arms=make(28);arms.hurt({weapon:0,kind:'charge2',arms:true,x:arms.x,y:arms.y,w:8,h:8});a(arms.hp===24&&arms.inv===12,'Arms max4/nonweak12');
  const b=make(28);b.setAI('warning');const before=JSON.stringify(b,(k,v)=>k==='S'?undefined:v);let sounds=0,old=SFX;try{SFX=()=>sounds++;for(let i=0;i<8;i++)b.draw();}finally{SFX=old;}a(before===JSON.stringify(b,(k,v)=>k==='S'?undefined:v)&&!sounds,'read-only/silentdraw');
  for(const key of ['warnSpikes','warnSpinOpen','warnSpin','warnStomp']){const s=tortoiseSprites()[key];a(s.w===54&&s.h===44&&s.ax===26&&s.ay===43&&tortoiseSprites()[key]===s,'cached tell anchors');}
})()`);
console.log('PASS Glacier: bag seeds, 28/14/13HP exact spikes/spin/recovery/stomp clocks and real landing in the translated lair arena; safe 40px lanes, equal weakness/shell/cancellation/emitted delayed shots, Arms4 and tell cache/draw purity');
