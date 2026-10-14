'use strict';
// Inspector-only actor fixtures. All terrain and backdrops come from production.
async function installZenithArtPreview() {}
function verifyZenithCanvasArt() {
  const result=[];
  for(const [name,c] of [['sky',G.level.th.skyC],['far',G.level.th.farC],['mid',G.level.th.midC]]) {
    const colors=new Set(),pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
    for(let i=0;i<pixels.length;i+=4) {
      if(pixels[i+3]!==0&&pixels[i+3]!==255)throw Error(name+' has blended alpha');
      if(pixels[i+3])colors.add(pixels[i]+','+pixels[i+1]+','+pixels[i+2]);
    }
    if(colors.size>16)throw Error(name+' exceeds layer palette budget');
    result.push(name+': '+colors.size+' colors');
  }
  return result.join(', ')+'; binary alpha';
}
function loadZenithReview() {
  G.progress=defaultProgress();G.progress.intro=true;G.lives=3;startStage('final');
  G.phase='play';G.player.state='normal';G.player.t=0;G.player.inv=0;
  G.shake=0;G.flash=0;G.t=90;
}
function positionZenithReview(camx) {
  const L=G.level,P=G.player;
  G.ents=[];G.pshots=[];G.eshots=[];G.fx=[];G.boss=null;
  const candidates=[];
  for(let x=Math.floor((camx+32)/16);x<Math.floor((camx+208)/16);x++)for(let y=3;y<14;y++){
    if(isSolidT(tileAt2(L,x,y))&&tileAt2(L,x,y-1)===T_EMPTY&&tileAt2(L,x,y-2)===T_EMPTY)candidates.push([x,y]);
  }
  candidates.sort((a,b)=>Math.abs(a[0]*16-(camx+64))-Math.abs(b[0]*16-(camx+64)));
  const [col,row]=candidates[0]||[Math.floor((camx+64)/16),11];
  P.x=col*16+1;P.y=row*16-P.h;P.face=1;P.onGround=true;P.vx=0;P.vy=0;
  for(const s of L.spawns)if(s.x>=camx+100&&s.x<camx+240&&s.k!=='B'){
    const e=spawnEntity(s);if(e)G.ents.push(e);
  }
  if(camx>=L.bossRoomX){G.boss=new Zenith(L.bossRoomX+184);G.boss.y=176-G.boss.h;}
  G.camx=clamp(camx,0,L.w*16-W);G.camy=0;
}
