'use strict';
// Review-only palette override; loaded in the inspector's in-memory-save iframe.
window.loadBaseReview = function(palette) {
  BASE = BASE_REVIEW_PALETTES[palette];BASE_CACHE=Object.create(null);THEMES.base=baseTheme();menuRamp=BASE.trim;
  LEVEL_DATA.hub.theme='base';
  G.level=null;G.progress=defaultProgress();G.progress.intro=true;
  // Mixed states show NO DATA, cleared busts, EX stars, RUN tags and the online gate together.
  for(const key of MASTER_KEYS) G.progress[key]=true;
  G.progress[MASTER_KEYS[1]]=false;G.progress[MASTER_KEYS[7]]=false;
  G.progress.rematches=[MASTER_KEYS[0]];G.progress.gateOnline=true;
  G.gauntlet={beaten:[MASTER_KEYS[2]],heals:1};
  startHub('trans',{refill:true});G.hub.card=null;G.hub.gateT=0;G.t=64;G.shake=0;
};
window.poseBaseReview = function(x,y) {
  G.camx=x;G.camy=y;
  const px=x===576?704:x===1440?1584:x+128;
  const floor=px>=1888&&y===0?144:y===224?400:y===112?352:176;
  const P=G.player;P.x=px-7;P.y=floor-P.h;P.state='normal';P.onGround=true;P.vx=P.vy=0;
};
window.baseReviewSwatch = function() {
  const c=makeCanvas(128,96),g=c.getContext('2d');
  for(let y=0;y<64;y++) for(let x=0;x<128;x++) {g.fillStyle=y<6?baseTop(x,y,y):baseWall(x,y,1);g.fillRect(x,y,1,1);}
  for(let i=0;i<3;i++) g.drawImage(baseRearPanel(i),i*32,64);
  return c;
};
