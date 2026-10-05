'use strict';
// Foundry traversal/recovery acceptance and preserved Mantis semantic checks.
const {createGame}=require('./game-harness.cjs');
require('./check-foundry-routes.cjs');

const attacks=createGame();attacks.run(`(()=>{const a=(ok,m)=>{if(!ok)throw Error(m)};startStage('fire');G.camx=G.level.bossRoomX;G.player.x=G.level.bossRoomX+35;G.player.y=150;
  const make=hp=>{const b=new Mantis(ROOM().mid);b.y=142;b.onGround=true;b.hp=hp;b.start();G.eshots=[];return b;};
  for(const seed of [1,2,3,2026]){Math.random=srng(seed);const b=make(28),p=Array.from({length:24},()=>nextBossAttack(b,['hop','slash','crescent','leap']));for(let i=0;i<24;i+=4)a(new Set(p.slice(i,i+4)).size===4,'four attacks per bag');for(let i=4;i<24;i+=4)a(p[i]!==p[i-1],'no seam repeat');}
  for(const hp of [28,14,13]){
    const idle=make(hp);for(let i=0;i<49;i++)idle.update();a(idle.ai==='idle','initial49');idle.update();a(idle.ai!=='idle','initial50');idle.recover();for(let i=0;i<(hp<14?18:34)-1;i++)idle.update();a(idle.ai==='idle','recovery wait');idle.update();a(idle.ai!=='idle','recovery boundary');
    for(const attack of ['hop','leap']){const b=make(hp),x=b.x;b.warningAttack=attack;b.setAI('warning');for(let i=0;i<23;i++)b.update();a(b.ai==='warning'&&b.aiT===0&&b.warningT===23&&b.x===x&&!G.eshots.length,'harmless23');b.update();a(b.ai===attack&&b.aiT===0,'separate24 warning');
      const vx=attack==='leap'?((cx(b)<ROOM().mid?ROOM().r-30:ROOM().l+30)-cx(b))/56:-1.9,events=[];let n=0,maxHops=0;
      while(b.ai!=='idle'&&n<160){const clock=b.aiT,shots=G.eshots.length;b.update();maxHops=Math.max(maxHops,b.hops);if(G.eshots.length>shots)events.push(clock);if(n===0)a(Math.abs(b.vy-(attack==='hop'?-3.95:-6.75))<1e-9&&Math.abs(b.vx-vx)<1e-9,'exact launch before gravity');n++;}
      a(b.ai==='idle','landing recovery');if(attack==='hop')a(maxHops===2&&!events.length,'exactly two jumps');else{a(events.join(',')==='18,28,38','three aimed airborne shots');a(G.eshots.every(s=>s.dmg===3&&Math.abs(Math.hypot(s.vx,s.vy)-3)<1e-9),'leap projectile speed/damage');}}
    const crescent=make(hp);crescent.setAI('crescent');let events=[];for(let i=0;i<58;i++){const n=G.eshots.length;crescent.update();if(G.eshots.length>n)events.push(i);}a(crescent.ai==='idle'&&events.join(',')===(hp<14?'24,42':'24'),'crescent health clock/end58');a(G.eshots.every(s=>Math.abs(s.vx)===2.6&&s.vy===-3.4&&s.dmg===3&&s.upd===fireArc),'arc contract');
    const arc=G.eshots[0];G.eshots=[];arc.y=ROOM().floor-arc.h;arc.vy=0;fireArc(arc);a(arc.vy===.18&&arc.dead&&G.eshots.length===2&&G.eshots.every(s=>Math.abs(s.vx)===2.4&&s.dmg===3),'gravity and two floor flames');
    const slash=make(hp);slash.setAI('slash');const x=slash.x;for(let i=0;i<24;i++)slash.update();a(slash.ai==='slash'&&slash.aiT===24&&slash.x===x,'24 stationary combined windup');slash.update();a(Math.abs(slash.vx)===4.4,'rush starts24');for(let i=0;i<80&&slash.ai!=='idle';i++)slash.update();a(slash.ai==='idle','rush recovers on wall');
    const timed=make(hp);timed.setAI('slash');timed.physics=()=>{};timed.atWall=()=>false;for(let i=0;i<85;i++)timed.update();a(timed.ai==='slash','end before86 (narrow no-wall clock fixture)');timed.update();a(timed.ai==='idle','end86');
  }
  for(const weapon of [2,7])for(const [ai,clock] of [['warning',23],['crescent',23],['crescent',41],['leap',17],['leap',27],['leap',37]]){const b=make(13),emitted=new EShot('fire',cx(b),70,2,0);G.eshots=[emitted];b.setAI(ai);b.aiT=clock;b.warningAttack='leap';b.warningT=clock;b.hops=1;b.hurt({weapon,kind:'ice',x:b.x,y:b.y,w:8,h:8});a(b.hp===9&&b.inv===30&&b.stun===30&&b.ai==='idle'&&!b.warningAttack&&b.warningT===0&&b.hops===0,'equal weakness cancels unreleased records');for(let i=0;i<30;i++)b.update();a(b.stun===0&&b.ai==='idle'&&G.eshots.length===1&&G.eshots[0]===emitted,'stun freezes future releases/retains emitted shot');}
  for(const [kind,arms,dmg] of [['pellet',false,1],['charge1',false,2],['charge2',false,3],['charge2',true,4]]){const b=make(28);b.hurt({weapon:0,kind,arms,x:b.x,y:b.y,w:8,h:8});a(b.hp===28-dmg&&b.inv===12,'Buster damage/inv');}
  const b=make(28);b.warningAttack='hop';b.setAI('warning');const before=JSON.stringify(b,(k,v)=>k==='S'?undefined:v);let sounds=0,old=SFX;try{SFX=()=>sounds++;for(let i=0;i<4;i++)b.draw();}finally{SFX=old;}a(before===JSON.stringify(b,(k,v)=>k==='S'?undefined:v)&&sounds===0,'draw read-only');
  for(const key of ['warnHop','warnSlash','warnCrescent','warnLeap']){const s=mantisSprites()[key];a(s.w===46&&s.h===46&&s.ax===22&&s.ay===46&&mantisSprites()[key]===s,'cached anchors');}
})()`);
console.log('PASS Foundry: four bag seeds; exact28/14/13HP warning/active/idle/rush/arc/flame/leap clocks; equal Cryo/Hive interruption, emitted-shot survival and Buster/Arms damage; cached/read-only art');
