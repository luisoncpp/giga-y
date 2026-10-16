'use strict';
// Verdant Hornet behavioural checks (docs/plans/campaign-redesign/stages/08-overgrown-bioforge.md#verdant-hornet encounter, moved to the
// middle band by the redesign page). Exact clocks, bag seeds, low-HP changes, interruption and pod ownership, run in the translated arena
// (bossRoomX 4864, bossRoomY 96) over the emitted js. The coordinate checks therefore prove every height is read from ROOM().
const { createGame } = require('./game-harness.cjs');

const game = createGame();
game.run(`(()=>{const a=(ok,m)=>{if(!ok)throw Error(m)};
  startStage('fire');G.level.bossRoomX=4864;G.level.bossRoomY=96;G.camx=4864;G.camy=96;
  const R=ROOM();a(R.l===4880&&R.r===5104&&R.floor===272&&R.top===128,'translated ROOM');
  G.player.x=R.l+60;G.player.y=R.floor-G.player.h;
  const make=hp=>{const b=new Hornet(R.mid);b.hp=hp;b.y=R.floor-64-14;G.boss=b;G.ents=[];G.eshots=[];b.start();return b;};
  const run=(b,n)=>{for(let i=0;i<n;i++){b.update();for(const e of G.ents)if(e!==b&&e.update)e.update();}};
  const pods=()=>G.ents.filter(e=>e instanceof HornetPod&&!e.dead);
  const L=a;
  a(BOSS_TYPES.hornet===Hornet&&BOSS_DISPLAY.hornet.ctor===Hornet,'registered under hornet');
  { const b=make(28);a(b.maxhp===28&&b.dmg===4&&b.w===24&&b.h===28&&b.weaknesses.join()==='8,4','28 HP, contact 4, 24x28, weaknesses 8 and 4'); }
  // bag seeds: each bag holds the three attacks once, and a bag boundary never repeats
  for(const seed of [1,2,3,2026]){Math.random=srng(seed);const b=make(28),p=Array.from({length:30},()=>nextBossAttack(b,['fan','dive','pods']));
    for(let i=0;i<30;i+=3)a(new Set(p.slice(i,i+3)).size===3,'three attacks per bag');for(let i=3;i<30;i+=3)a(p[i]!==p[i-1],'no seam repeat');}
  // arena geometry follows ROOM()
  { const b=make(28);a(cy(b)===R.floor-64&&R.floor-64===208,'hover centre floor-64');b.stance='ground';for(let i=0;i<30;i++)b.update();a(cy(b)===R.floor-14&&R.floor-14===258,'grounded centre floor-14');
    a(JSON.stringify(b.podSites())===JSON.stringify([R.l-16+64,R.l-16+192]),'pod sites arena origin +64/+192'); }
  for(const hp of [28,14,13]){
    const idle=make(hp);for(let i=0;i<49;i++)idle.update();a(idle.ai==='idle','initial idle 49');idle.update();a(idle.ai==='warning','initial idle 50');
    idle.recover();for(let i=0;i<(hp<14?24:36)-1;i++)idle.update();a(idle.ai==='idle','recovery wait');idle.update();a(idle.ai==='warning','recovery boundary '+hp);
    // every warning is 30 ticks, harmless, at every health
    for(const attack of ['fan','dive','pods']){const b=make(hp);b.attack=attack;b.setAI('warning');for(let i=0;i<29;i++)b.update();
      a(b.ai==='warning'&&b.warningT===29&&!G.eshots.length&&!pods().length,'harmless 29 '+attack);b.update();a(b.ai===attack&&b.aiT===0,'30-tick warning '+attack);}
    // needle fan: 3 needles at +-25 degrees of the aim captured on warning tick 30, a delayed centre needle at active 15 only below 14 HP, 45 ticks
    { const b=make(hp);G.player.x=R.l+60;b.attack='fan';b.setAI('warning');for(let i=0;i<29;i++)b.update();const keep=G.player.x;G.player.x=R.r-40;b.update();
      const aim=Math.atan2(cy(G.player)-cy(b),cx(G.player)-cx(b));G.player.x=keep;const ev=[];
      for(let i=0;i<45;i++){const n=G.eshots.length,c=b.aiT;b.update();if(G.eshots.length>n)ev.push(c+':'+(G.eshots.length-n));}
      a(ev.join()===(hp<14?'0:3,15:1':'0:3'),'fan clock '+ev.join());a(b.ai==='idle','fan ends 45');
      a(G.eshots.length===(hp<14?4:3),'needle count');
      a(G.eshots.every(s=>s.w===8&&s.h===8&&s.dmg===3&&s.life===75&&Math.abs(Math.hypot(s.vx,s.vy)-2.8)<1e-9),'needle size/damage/speed/life');
      const ang=G.eshots.map(s=>Math.round((Math.atan2(s.vy,s.vx)-aim)*180/Math.PI*1e6)/1e6).sort((x,y)=>x-y);
      a(ang[0]===-25&&ang[ang.length-1]===25&&(hp<14?ang.filter(v=>v===0).length===2:ang[1]===0),'fan angles about captured aim '+ang); }
    // sting dive: x captured at warning start, 3.2 px/tick on a straight line, grounded at floor-14, 72 active ticks, grounded for recovery
    { const b=make(hp);G.player.x=R.l+90;const tx=cx(G.player);b.attack='dive';b.tx=clamp(tx,R.l+12,R.r-12);b.setAI('warning');G.player.x=R.r-50;for(let i=0;i<30;i++)b.update();
      a(b.ai==='dive'&&b.tx===clamp(tx,R.l+12,R.r-12),'target locked at warning start');const x0=cx(b),y0=cy(b);b.update();
      a(Math.abs(Math.hypot(cx(b)-x0,cy(b)-y0)-3.2)<1e-9,'3.2 px/tick');let arrive=-1;
      for(let i=1;i<72&&b.ai==='dive';i++){b.update();if(b.arrived&&arrive<0)arrive=i;}
      a(arrive>0&&Math.abs(cx(b)-b.tx)<1e-9&&cy(b)===R.floor-14&&b.stance==='ground','lands on the locked target at floor-14');
      a(b.ai==='idle','dive ends after 72 active ticks');for(let i=0;i<(hp<14?24:36)-1;i++){b.update();a(cy(b)===R.floor-14&&b.ai==='idle','grounded through recovery');} }
    // seed pods: sites +64/+192 at floor-72, 12x12 2 HP, each fires one 8x8 shot at tick 45 (vy 2.4, life 60), pods gone at tick 90
    { const b=make(hp);b.attack='pods';b.setAI('pods');b.update();const ps=pods();
      a(ps.length===2&&ps.every(p=>p.w===12&&p.h===12&&p.hp===2&&cy(p)===R.floor-72),'two 12x12 2-HP pods');
      a(ps.map(cx).join()===[R.l-16+64,R.l-16+192].join(),'pod x');a(!G.eshots.length,'pods do not shoot at tick 0');
      for(let i=1;i<45;i++)b.update();a(!G.eshots.length&&pods().length===2,'no shot before tick 45');b.update();
      a(G.eshots.length===2&&G.eshots.every(s=>s.vx===0&&s.vy===2.4&&s.w===8&&s.h===8&&s.dmg===3&&s.life===60),'one downward 8x8 shot per pod');
      const shot=G.eshots[0];for(let i=46;i<89;i++)b.update();a(b.ai==='pods'&&pods().length===2,'pods live to tick 89');b.update();
      a(b.ai==='idle'&&!pods().length,'pods removed at 90');a(shot.y+shot.h<=R.floor+3,'seed shot stays in the arena');
      for(let i=0;i<40;i++){shot.update();}a(shot.dead,'seed shot ends on the floor'); }
    // a destroyed pod fires nothing; damage needs 2 HP
    { const b=make(hp);b.attack='pods';b.setAI('pods');b.update();const p=pods()[0];p.hurt({dmg:1,x:p.x,y:p.y,w:8,h:8});a(!p.dead&&p.hp===1,'one pellet does not kill');p.hurt({dmg:1,x:p.x,y:p.y,w:8,h:8});a(p.dead,'second kills');
      for(let i=1;i<=45;i++)b.update();a(G.eshots.length===1,'only the surviving pod fires'); }
    // recovery: no new attack, faces Giga
    { const b=make(hp);b.recover();G.player.x=R.l+10;b.update();a(b.face===-1&&!G.eshots.length,'recovery faces Giga');G.player.x=R.r-30;b.update();a(b.face===1,'recovery turns'); }
  }
  // equal weaknesses: 4 damage, 30-tick stun and invulnerability, attack cancelled, owned pods removed, emitted shots kept; others deal 1
  for(const weapon of [8,4])for(const [attack,clock] of [['fan',20],['dive',20],['pods',20],['pods',60]]){
    const b=make(13);const keep=new EShot('needle',cx(b),cy(b),1,0,{w:8,h:8,dmg:3});G.eshots=[keep];
    if(attack==='pods'){b.attack='pods';b.setAI('pods');b.update();b.aiT=clock;}else{b.attack=attack;b.setAI(attack);b.aiT=clock;}
    if(attack==='dive')b.tx=R.mid;const ok=b.hurt({weapon,kind:'gale',x:b.x,y:b.y,w:8,h:8});
    a(ok===true&&b.hp===9&&b.inv===30&&b.stun===30&&b.ai==='idle'&&!b.attack&&!pods().length,'weakness '+weapon+' '+attack+' '+clock);
    a(b.stance==='ground'||attack!=='dive','dive drops to the floor');
    for(let i=0;i<30;i++)b.update();a(b.stun===0&&b.ai==='idle'&&G.eshots.length===1&&G.eshots[0]===keep&&!pods().length,'stun freezes releases and keeps emitted shot');
    b.update();a(b.ai==='idle'&&b.aiT===1,'recovery resumes after stun');
  }
  for(const weapon of [1,2,3,5,6,7]){const b=make(28);b.hurt({weapon,kind:'x',x:b.x,y:b.y,w:8,h:8});a(b.hp===27&&b.stun===0&&b.inv===12,'non-weak weapon deals 1');}
  { const b=make(28);b.state='fight';b.inv=5;a(b.hurt({weapon:8,kind:'g',x:b.x,y:b.y,w:8,h:8})==='deflect','invulnerable window deflects'); }
  // Buster 1/2/3 and the Arms breaker shot 4
  for(const [kind,arms,dmg] of [['pellet',false,1],['charge1',false,2],['charge2',false,3],['charge2',true,4]]){const b=make(28);b.hurt({weapon:0,kind,arms,x:b.x,y:b.y,w:8,h:8});a(b.hp===28-dmg&&b.inv===12&&b.stun===0,'Buster damage '+kind+arms);}
  // death and retry: pods and shots are cleared, the body falls to the floor, state is owned by the boss
  { const b=make(1);b.attack='pods';b.setAI('pods');b.update();a(pods().length===2,'pods up');b.hurt({weapon:0,kind:'charge2',arms:true,x:b.x,y:b.y,w:8,h:8});
    a(b.state==='dying'&&G.eshots.length===0,'die clears shots');for(const e of G.ents)if(e!==b)e.update();a(!pods().length,'die removes owned pods');
    for(let i=0;i<60;i++)b.update();a(cy(b)===R.floor-14,'dead body on the floor');
    const c=make(28);c.attack='pods';c.setAI('pods');c.update();c.state='dying';for(const e of G.ents)e.update&&e!==c&&e.update();a(!pods().length,'pods vanish if owner dies without onDie'); }
  // armour: contact 4 and shots 3 through Player.damage are doubled; Body armor takes a quarter off (at least 1)
  { const P=G.player,oldC=G.progress.collectibles;try{G.progress.collectibles=[];P.state='normal';P.inv=0;P.hp=28;P.damage(4,0);a(P.hp===20,'contact 4 doubled to 8');P.inv=0;P.state='normal';P.damage(3,0);a(P.hp===14,'projectile 3 doubled to 6');
    G.progress.collectibles=['armor-body'];P.inv=0;P.state='normal';P.hp=28;P.damage(4,0);a(P.hp===22,'contact 8 with Body armor is 6');P.inv=0;P.state='normal';P.damage(3,0);a(P.hp===17,'projectile 6 with Body armor is 5');}finally{G.progress.collectibles=oldC;P.state='normal';P.inv=0;} }
  // art is cached and anchored; drawing is read-only
  { const S=hornetSprites();a(hornetSprites()===S&&S.hover0.w===64&&S.hover0.h===64&&S.hover0.ax===32&&S.hover0.ay===54,'cached anchors');
    for(const k of ['entry','hover0','hover1','warnFan','fanFire','warnDive','dive','warnPods','pods','ground','stun','death'])a(S[k].w===64&&S[k].ax===32&&S[k].ay===54,'pose '+k);
    a(S.pod.length===2&&S.pod[0].w===12&&S.needle.w===8,'pod and needle sprites');
    const b=make(28);b.attack='fan';b.setAI('warning');b.update();const before=JSON.stringify(b,(k,v)=>k==='S'||k==='pods'?undefined:v);let sounds=0,old=SFX;try{SFX=()=>sounds++;for(let i=0;i<4;i++)b.draw();}finally{SFX=old;}
    a(before===JSON.stringify(b,(k,v)=>k==='S'||k==='pods'?undefined:v)&&sounds===0,'draw read-only');
    for(const at of ['dive','pods']){const d=make(28);d.attack=at;d.setAI('warning');d.update();d.draw();d.setAI(at);d.update();d.draw();} }
  // soak: a long fight with a moving Giga never throws, stays in the room and leaves no orphan pods
  for(const seed of [7,11]){Math.random=srng(seed);const b=make(28);for(let i=0;i<3000;i++){G.player.x=R.l+10+((i*7)%190);G.player.y=R.floor-20-((i>>5)&1)*60;run(b,1);for(const s of G.eshots)s.update();G.eshots=G.eshots.filter(s=>!s.dead);G.ents=G.ents.filter(e=>!e.dead);
    a(b.x>=R.l-0.01&&b.x+b.w<=R.r+0.01&&cy(b)<=R.floor,'inside the room');if(i%400===399)b.hp=Math.max(1,b.hp-6);a(pods().length<=2,'at most two pods');}}
})()`);
console.log('PASS Hornet: registration; four bag seeds; translated-arena geometry (hover 208, ground 258, pods y200); exact 28/14/13HP warning, fan 0/15/45, dive 72, pod 45/90 and recovery 36/24 clocks; equal Gravity Anchor/Gale Cutter interruption removes pods and keeps emitted shots; Buster/Arms damage; contact 4, shots 3 and Body armor; cached art; death cleanup; 6000-tick soak');
