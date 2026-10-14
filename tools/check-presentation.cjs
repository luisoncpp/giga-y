'use strict';
const assert = require('node:assert/strict');
const { createGame } = require('./game-harness.cjs');
createGame().run(`(()=>{const a=(ok,m)=>{if(!ok)throw Error(m)},press=key=>{inCur={[key]:true};inPrev={};updateSelect();inCur={};};
  // Compatibility finale fixture: both preceding fortress maps must be unavailable.
  const fortressChunks=LEVEL_DATA.fortress1.chunks,coreChunks=LEVEL_DATA.fortress2.chunks;
  delete LEVEL_DATA.fortress1.chunks;delete LEVEL_DATA.fortress2.chunks;
  try{
  G.progress.intro=true;goSelect();G.st=20;press('ui_left');a(G.selCur===2,'grid horizontal wrap');press('ui_up');a(G.selCur===8,'grid vertical wrap');
  G.selCur=4;press('ui_ok');a(G.selectMenu==='grid'&&G.selectMessage==='CLEAR ALL 8 MASTERS'&&G.selectMessageT===60,'locked center');
  for(const id of availableMasterStages())G.progress[LEVEL_DATA[id].campaign.clearField]=true;
  press('ui_ok');a(G.selectMenu==='fortress','compat fortress access');G.fortressSel=0;press('ui_up');a(G.fortressSel===2,'fortress wraps');press('ui_ok');a(G.state==='stageintro'&&G.nextStage==='final','compat finale remains playable');
  goSelect();G.selectMenu='fortress';press('ui_back');a(G.selCur===4&&G.selectMenu==='grid','submenu back');
  }finally{if(fortressChunks)LEVEL_DATA.fortress1.chunks=fortressChunks;if(coreChunks)LEVEL_DATA.fortress2.chunks=coreChunks;}
})()`);
createGame().run(`(()=>{const a=(ok,m)=>{if(!ok)throw Error(m)},windChunks=LEVEL_DATA.wind.chunks,fortressChunks=LEVEL_DATA.fortress1.chunks,raptor=BOSS_TYPES.raptor;
  delete LEVEL_DATA.wind.chunks;
  try{
  a(!canLaunchStage('wind'),'unavailable content guard');registerBoss('raptor',{ctor:Goliath});a(BOSS_TYPES.raptor===Goliath&&!canLaunchStage('wind'),'constructor alone cannot launch');
  LEVEL_DATA.wind.chunks=LEVEL_DATA.intro.chunks;a(canLaunchStage('wind'),'registered mapped boss launch');delete LEVEL_DATA.wind.chunks;
  for(const field of masterClearFields())G.progress[field]=false;G.progress.fortress2=false;
  LEVEL_DATA.fortress1.chunks=LEVEL_DATA.intro.chunks;a(!fortressCenterUnlocked(),'full fortress requires all8');delete LEVEL_DATA.fortress1.chunks;
  }finally{if(windChunks)LEVEL_DATA.wind.chunks=windChunks;if(fortressChunks)LEVEL_DATA.fortress1.chunks=fortressChunks;if(raptor)BOSS_TYPES.raptor=raptor;else delete BOSS_TYPES.raptor;}
})()`);
createGame().run(`(()=>{const a=(ok,m)=>{if(!ok)throw Error(m)};
  startStage('fire');G.player.state='normal';G.phase='play';G.progress.collectibles=COLLECTIBLE_IDS.slice();G.player.maxhp=getMaxHP();G.player.hp=30;
  for(const w of WPN)if(w.boss)G.progress[w.boss]=true;G.state='pause';G.pauseTab=0;G.pauseSel=8;a(pauseRows().length===9,'nine weapons');
  G.healQueue=3;const age=G.level.playAge;for(let i=0;i<5;i++)tick();a(G.level.playAge===age&&G.healQueue===3,'pause freezes world/heal');
  G.pauseTab=1;a(pauseRows().length===7&&G.player.maxhp===44,'equipment and maxHP');G.pauseTab=2;G.pauseSel=0;inCur={ui_ok:true};inPrev={};updatePause();a(G.state==='config','pause config entry');
  inCur={};inPrev={};updateConfig();inCur={ui_back:true};updateConfig();a(G.state==='pause'&&G.pauseTab===2&&G.level.playAge===age,'config return freezes');
})()`);
console.log('PASS presentation: wrapped menus, locks, compatibility finale, registry/launch guards, nine weapons, equipment, pause/config freeze');
const game=createGame();
for (const key of game.run('Object.keys(SONGS)')) {
  assert.equal(game.run(`SONGS.${key}.bass.split('|').every(bar=>bar.length===16)`), true, key);
  assert.equal(game.run(`SONGS.${key}.drums.length===0||SONGS.${key}.drums.split('|').every(bar=>bar.length===16)`), true, key);
  assert.equal(game.run(`!SONGS.${key}.arpPat||SONGS.${key}.arpPat.split('|').every(bar=>bar.length===16)`), true, key);
  assert.equal(game.run(`[SONGS.${key}.lead,SONGS.${key}.counter].filter(Boolean).every(v=>v.split('|').every(bar=>bar.trim().split(/\\s+/).reduce((n,t)=>n+(t.includes(':')?+t.split(':')[1]:2),0)===16))`), true, key);
  assert.equal(game.run(`(()=>{const s=compileSong(SONGS.${key});return ['lead','counter','bass','arp'].every(k=>s[k].filter(Boolean).every(n=>Number.isFinite(n.m)&&n.d>0));})()`), true, key);
}
console.log('PASS presentation: all20 song notation, full bars and finite compiled notes');
createGame().run(`(()=>{const a=(ok,m)=>{if(!ok)throw Error(m)};for(const key of Object.keys(EXPANSION_THEMES)){a(!THEMES[key].built,'lazy theme');const t=buildTheme(key);a(t===buildTheme(key)&&t.skyC.width===256&&t.farC.width===512&&t.midC.width===512,'theme cache/layers');}a(THEMES.fortress.terrain.ice(1,1,1,1)!==THEMES.fortress.terrain.wall(1,1),'fortress ice art');
  window.AudioContext=function(){const param=()=>({value:0,setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}});const node=()=>{const n={gain:param(),frequency:param(),threshold:param(),ratio:param(),delayTime:param(),Q:param(),connect(){return n},disconnect(){},setPeriodicWave(){},start(){},stop(){}};return n;};return {state:'running',currentTime:0,sampleRate:10,destination:node(),createGain:node,createDynamicsCompressor:node,createDelay:node,createBiquadFilter:node,createPeriodicWave:()=>({}),createBuffer:(c,n)=>({getChannelData:()=>new Float32Array(n)})};};Music.pending=null;AudioSys.ac=null;AudioSys.muted=true;AudioSys.init();a(AudioSys.master.gain.value===0,'pre-init mute');AudioSys.toggleMute();a(AudioSys.master.gain.value===.55,'unmute initialized graph');
})()`);
console.log('PASS presentation: lazy themes, fortress ice, pre-init mute and unmute');
createGame().run(`(()=>{const a=(ok,m)=>{if(!ok)throw Error(m)};
  startStage('wind');G.phase='play';G.player.state='normal';
  a(G.level.h===42&&G.level.gimmicks.length>0,'production wind map and machinery');
  const calls=[],old=ctx.drawImage;ctx.drawImage=(image,...args)=>calls.push(image);
  const age=G.level.playAge, x=G.player.x, y=G.player.y;
  drawBackground();const first=calls[calls.length-1];calls.length=0;drawBackground();
  a(calls[calls.length-1]===first&&G.level.playAge===age&&G.player.x===x&&G.player.y===y,'background draw is read-only');
  G.state='pause';for(let i=0;i<16;i++)tick();calls.length=0;drawBackground();
  a(calls[calls.length-1]===first,'wind scenery freezes while paused');
  G.level.playAge+=8;calls.length=0;drawBackground();a(calls[calls.length-1]!==first,'wind rotors follow traversal age');
  ctx.drawImage=old;
})()`);
console.log('PASS presentation: production Sky Turbine art, read-only rotor animation and pause freeze');
createGame().run(`(()=>{const a=(ok,m)=>{if(!ok)throw Error(m)};
  startStage('wind');G.phase='play';G.player.state='normal';
  const th=G.level.th,calls=[],old=ctx.drawImage,saved={far:th.farC,mid:th.midC,near:th.nearC,frames:th.nearFrames};
  ctx.drawImage=(image,x,y)=>calls.push({image,y});
  const drawnY=camy=>{G.camy=camy;calls.length=0;drawBackground();return calls.map(c=>c.y);};
  const layerY=(camy,image)=>{drawnY(camy);return calls.find(c=>c.image===image).y;};
  try{
    a(drawnY(105).length===7&&drawnY(105).every(y=>y===0),'default strips stay screen-anchored (sky, far, mid, near)');
    const far={width:512,height:448},mid={width:512,height:448},near={width:512,height:448};
    th.farC=far;th.midC=mid;th.nearC=near;th.nearFrames=[near];
    a(layerY(0,far)===0&&layerY(0,mid)===0&&layerY(0,near)===0,'camy zero draws tall strips at the top');
    a(layerY(105,far)===-13&&layerY(105,mid)===-37&&layerY(105,near)===-68,'layers rise at 0.12, 0.35, 0.65 with rounding');
    a(layerY(2000,far)===-224&&layerY(2000,mid)===-224&&layerY(2000,near)===-224,'layers clamp at strip bottom');
  }finally{th.farC=saved.far;th.midC=saved.mid;th.nearC=saved.near;th.nearFrames=saved.frames;G.camy=0;ctx.drawImage=old;}
})()`);
console.log('PASS presentation: parallax strips rise with camy, clamp at strip bottom, default strips stay anchored');
