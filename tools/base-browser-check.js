'use strict';
// Browser regression on the real Canvas and runtime, with the inspection page's memory-only save.
window.checkBaseBrowser = async function() {
  const lines=[], assert=(ok,message)=>{if(!ok)throw Error(message);};
  const hold=(keys,n=1)=>{Input.keyDown={};for(const k of keys)Input.keyDown[k]=true;for(let i=0;i<n;i++)tick();};
  const press=key=>{hold([key]);hold([]);};
  const walk=x=>{
    for(let i=0;i<2500&&Math.abs(cx(G.player)-x)>=2;i++) hold([cx(G.player)<x?'ArrowRight':'ArrowLeft']);
    hold([]);assert(Math.abs(cx(G.player)-x)<2,'walk to '+x);
  };
  const draw=()=>{STATES[G.state][1]();present();};
  const fade=()=>hold([],40);
  const clearDialog=()=>{while(G.hub.dialog)press('Space');};
  G.progress=defaultProgress();G.lives=2;startHub('lift');hold([],2);
  assert(G.level.theme==='base','production base theme');
  // The full level canvas must be opaque except in the three authored hangar windows.
  const pixels=G.level.canvas.getContext('2d').getImageData(0,0,2400,448).data;
  let openings=0;
  for(let y=0;y<448;y++) for(let x=0;x<2400;x++) {
    const alpha=pixels[(y*2400+x)*4+3];assert(alpha===0||alpha===255,'binary terrain alpha');
    if(alpha===0) {assert(BASE_WINDOWS.some(([a,b,w,h])=>x>=a&&x<a+w&&y>=b&&y<b+h),'unexpected exterior opening at '+x+','+y);openings++;}
  }
  assert(openings>20000,'hangar windows are open');lines.push('PASS full-map opacity: outside visible only through the three windows; binary alpha');
  for(const layer of ['skyC','farC','midC']) {
    const c=G.level.th[layer],data=c.getContext('2d').getImageData(0,0,c.width,c.height).data,colors=new Set();
    for(let i=0;i<data.length;i+=4) {assert(data[i+3]===0||data[i+3]===255,'binary backdrop alpha');if(data[i+3])colors.add(data[i]+','+data[i+1]+','+data[i+2]);}
    assert(colors.size<=16,layer+' palette budget');lines.push('PASS '+layer+': '+colors.size+' colors, binary alpha');
  }
  // Compare actual pixels through both atrium panes while the vertical camera moves.
  // The same patch of the hangar must stay under the same patch of glass.
  G.camx=576;
  for(const x of [8,212]) {
    let reference=null;
    for(const camy of [224,176,112]) {
      G.camy=camy;drawWorld();
      const patch=String(ctx.getImageData(x,288-camy,12,16).data);
      if(reference===null)reference=patch;else assert(patch===reference,'hangar slides vertically inside its window');
    }
  }
  hubCamera(true);lines.push('PASS both atrium window views stay pixel-registered while climbing');
  walk(1300);assert(G.player.y+G.player.h===400,'lower arch route');walk(664);
  let wasWall=false;
  for(let t=0;t<400;t++) {
    const P=G.player;if(P.onGround&&P.y+P.h<=176)break;
    const wd=P.wallDir,vy=P.vy,onG=P.onGround;
    let keys=['ArrowRight','KeyZ'];
    if(onG)keys=t<3?['ArrowRight','KeyZ']:['ArrowRight'];
    else if(wd!==0&&!wasWall)keys=['ArrowRight'];
    else if(wd!==0&&vy>-1)keys=['ArrowRight','KeyZ'];
    hold(keys);wasWall=wd!==0&&!onG;
  }
  assert(G.player.onGround&&G.player.y+G.player.h===176,'spire climb');hold([]);
  for(let i=0;i<100;i++) {hold(['ArrowLeft','KeyZ']);if(i>4&&G.player.onGround)break;}
  assert(cx(G.player)<640&&G.player.y+G.player.h===176,'deck hop');
  walk(264);press('ArrowUp');assert(G.hub.doorX===256,'opening source door');draw();fade();
  assert(cx(G.player)===1496,'gallery arrival');walk(1520);press('ArrowUp');assert(G.hub.dialog,'gallery pedestal');clearDialog();
  walk(1464);press('ArrowUp');fade();assert(G.hub.doorX===null,'door reset after fade');
  walk(664);hold(['ArrowRight'],110);hold([],100);assert(G.player.y+G.player.h===400,'safe drop');
  walk(264);press('ArrowUp');fade();walk(1664);press('ArrowUp');clearDialog();
  assert(G.state==='select'&&G.level.id==='hub','live teleport overlay');draw();press('Escape');
  assert(G.state==='hub','menu back');press('KeyP');assert(G.state==='pause','hub pause');draw();press('Escape');
  walk(1464);press('ArrowUp');fade();walk(1096);press('ArrowUp');fade();walk(1928);press('ArrowUp');
  assert(G.hub.dialog?.lines[0][1]==='NO COMBAT DATA.','locked pad');clearDialog();
  G.progress.intro=true;G.progress[MASTER_KEYS[0]]=true;press('ArrowUp');
  assert(G.hub.choice?.sel===1,'cleared pad defaults NO');press('Escape');draw();
  lines.push('PASS real-key lower traversal, spire, deck, safe drop, gallery, Trans menu, Simulator states and pause');
  // Victory/death fixtures exercise routing; they do not claim a manual combat clear.
  startRematch('fire');G.phase='play';G.player.hp=9;finishRematch();
  assert(G.state==='hub'&&cx(G.player)===1928&&G.player.hp===9,'EX win pad return');
  startRematch('fire');G.phase='play';G.player.die();hold([],180);
  assert(G.state==='hub'&&cx(G.player)===1928&&G.player.hp===G.player.maxhp,'EX death pad return');
  lines.push('PASS EX win/death routing fixtures return to the launch pad');
  // Intro clear and normal stage clear use the normal finish hooks with victory posed explicitly.
  G.progress=defaultProgress();startStage('intro');G.phase='victory';finishStage();
  assert(G.state==='hub'&&G.progress.intro,'intro clear enters hub');clearDialog();
  startStage('fire');G.phase='victory';finishStage();
  assert(G.state==='weaponget','normal master reward');G.st=91;press('Space');hold([],60);
  assert(G.player.hp===G.player.maxhp&&G.energy.every(e=>e===28),'normal return refill');
  lines.push('PASS intro-clear and master-reward hooks; normal Trans return refill (completion fixtures)');
  G.hub.dialog=null;draw();assert(!validationErrors.length,'browser runtime errors: '+validationErrors);
  lines.push('PASS browser errors: []');
  return lines.join('\n');
};
