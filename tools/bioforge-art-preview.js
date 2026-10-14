'use strict';
// Review-only adapter. Loaded after the real runtime in an isolated iframe.
const BIO_RAMPS = {
  bronze:['#191b22','#373331','#625547','#94836a','#c8ba91','#ece4c8'],
  glass:['#0c292e','#17474a','#296b62','#508a70'],
  leaf:['#123528','#286044','#4b9853','#a3ce69'],
  wall:['#0c1725','#182b3a','#294252','#415c67'],
  sky:['#101d35','#19334a','#285367','#447879','#74918a'],
  far:['#142b3d','#234454','#365c63'],
  mid:['#102838','#1d3c4a','#31535c','#47706e'],
  mist:['#183647','#264958','#375e67'],
};
let bioAtlas, bioBackground, bioTexture, bioPixels, bioLayers, bioBaseline, bioOriginal;
const BIO_VIEWS = [
  ['Greenhouse perimeter',0,11],['Planter steps',256,9],
  ['Open vine scaffold',512,7],['Abandoned grow chamber',768,11],
  ['Checkpoint bay',1024,11],['High and low platforms',1280,8],
  ['Pollination engine approach',1536,11],['Enclosed arena',1792,11],
  ['Horizontal wrap seam',1460,11],
];
function bioCanvas(w,h) { return makeCanvas(w,h); }
function bioFill(g,col,x,y,w,h) {g.fillStyle=col;g.fillRect(x,y,w,h);}
async function bioImage(name) {
  const im=new Image();im.src='assets/overgrown-bioforge-v1/'+name+'.png';await im.decode();return im;
}
function bioCell(i) {
  const c=bioCanvas(32,32);c.getContext('2d').drawImage(bioAtlas,(i%4)*32,Math.floor(i/4)*32,32,32,0,0,32,32);return c;
}
function bioMakeTexture() {
  const c=bioCanvas(128,128),g=c.getContext('2d'),b=BIO_RAMPS.bronze;
  bioFill(g,b[2],0,0,128,128);
  for(let course=0;course<4;course++) {
    const y=course*32,off=course%2?32:0;
    for(let x=-off;x<128;x+=64) {
      bioFill(g,b[0],x,y,64,32);bioFill(g,b[3],x+1,y+1,62,1);
      bioFill(g,b[3],x+1,y+2,1,28);bioFill(g,b[2],x+2,y+2,60,28);
      bioFill(g,b[1],x+2,y+29,60,2);bioFill(g,b[1],x+61,y+2,2,28);
      for(const dx of [5,57])for(const dy of [5,25]) {
        bioFill(g,b[0],x+dx,y+dy,2,2);bioFill(g,b[4],x+dx,y+dy,1,1);
      }
      const detail=(course+Math.floor((x+off)/64))%4;
      if(detail!==0) g.drawImage(bioCell(detail),8,8,16,16,x+24,y+8,16,16);
    }
  }
  bioTexture=c;bioPixels=g.getImageData(0,0,128,128).data;
}
function bioWall(x,y) {
  const i=((y&127)*128+(x&127))*4;
  return '#'+[bioPixels[i],bioPixels[i+1],bioPixels[i+2]].map(v=>v.toString(16).padStart(2,'0')).join('');
}
function bioTop(x,y,ly) {
  const b=BIO_RAMPS.bronze;
  return ly===0?b[5]:ly===1?b[4]:ly===2?b[3]:ly===3?b[0]:ly===4?(x%8<2?b[0]:b[2]):ly===5?b[1]:null;
}
function bioGirder(x,y,lx,ly) {
  const b=BIO_RAMPS.bronze,u=x&31;
  if(ly===0)return b[5];if(ly===1)return b[4];if(ly===2||ly===13)return b[2];
  if(ly===3||ly===15)return b[0];if(ly===14)return b[1];
  const d=Math.min(Math.abs(u-(ly-4)*3),Math.abs(u-(31-(ly-4)*3)));
  if(d<=1)return d===0?b[3]:b[1];return null;
}
function bioWrap(g,im,sx,sy,sw,sh,x,y) {
  for(const ox of [-512,0,512])g.drawImage(im,sx,sy,sw,sh,x+ox,y,sw,sh);
}
function bioMakeLayers() {
  const sky=bioCanvas(256,224),far=bioCanvas(512,224),mid=bioCanvas(512,224);
  const s=sky.getContext('2d'),f=far.getContext('2d'),m=mid.getContext('2d');
  const bands=[0,48,92,128,160,224];
  BIO_RAMPS.sky.forEach((c,i)=>bioFill(s,c,0,bands[i],256,bands[i+1]-bands[i]));
  for(let i=1;i<5;i++)for(let y=bands[i]-3;y<bands[i]+3;y++)for(let x=0;x<256;x++) {
    const lower=((x>>1)+(y>>1))%2===0;
    bioFill(s,BIO_RAMPS.sky[lower?i:i-1],x,y,1,1);
  }
  for(let x=-32;x<544;x+=64)bioWrap(f,bioBackground,0,0,64,64,x,90);
  // Far hall and mid installations have continuous foundations above the floor.
  bioFill(f,BIO_RAMPS.far[0],0,151,512,73);
  for(let x=-32;x<544;x+=128) {
    bioWrap(m,bioBackground,64,0,64,64,x,104);
    bioWrap(m,bioBackground,0,64,64,64,x+72,102);
  }
  bioFill(m,BIO_RAMPS.mid[0],0,168,512,56);
  for(let x=-16;x<528;x+=64)bioWrap(f,bioBackground,64,64,64,64,x,110);
  bioLayers={sky,far,mid};
}
function bioFixtureRows() {
  const rows=Array.from({length:14},(_,y)=>Array(128).fill(y>=11?'#':'.'));
  const rect=(x,y,w,h,c)=>{for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)rows[yy][xx]=c;};
  rect(19,10,3,1,'#');rect(22,9,4,2,'#');rect(26,10,3,1,'#');
  rect(33,7,12,1,'=');rect(38,11,5,3,'.');
  for(const x of [48,112]) {rect(x,0,16,2,'#');rect(x+15,2,1,9,'#');}
  rect(69,4,7,1,'#');rect(85,8,5,1,'=');rect(92,6,3,1,'#');
  rect(101,7,6,1,'=');rect(103,11,3,3,'.');
  rows[10][2]='@';rows[10][66]='C';for(let y=8;y<11;y++)rows[y][112]='D';
  rows[10][123]='B';rows[10][12]='w';rows[5][42]='f';rows[10][58]='w';
  rows[10][77]='w';rows[10][108]='w';rows[10][118]='w';
  rows[10][30]='^';rows[10][31]='^';
  return rows.map(r=>r.join(''));
}
function bioSnapshot(L) {
  return JSON.stringify({tiles:Array.from(L.t),start:L.start,spawns:L.spawns.map(s=>[s.k,s.x,s.y]),
    checkpoints:L.checkpoints.map(c=>[c.x,c.y]),door:L.door,bossRoom:[L.bossRoomX,L.bossRoomY],size:[L.w,L.h]});
}
function bioLockColors(c,names) {
  const g=c.getContext('2d'),im=g.getImageData(0,0,c.width,c.height),data=im.data;
  const colors=names.flatMap(n=>BIO_RAMPS[n]).map(h=>[h,...[1,3,5].map(i=>parseInt(h.slice(i,i+2),16))]);
  const cache=new Map();
  for(let i=0;i<data.length;i+=4) {
    if(!data[i+3])continue;
    const key=data[i]+','+data[i+1]+','+data[i+2];let v=cache.get(key);
    if(!v) {v=colors.reduce((best,c)=>{const d=(c[1]-data[i])**2+(c[2]-data[i+1])**2+(c[3]-data[i+2])**2;return d<best.d?{c,d}:best;},{d:Infinity}).c;cache.set(key,v);}
    data[i]=v[1];data[i+1]=v[2];data[i+2]=v[3];data[i+3]=255;
  }
  g.putImageData(im,0,0);
}
function bioRooms(L) {
  const rear=bioCanvas(L.canvas.width,L.canvas.height),g=rear.getContext('2d'),r=BIO_RAMPS.wall;
  for(const col of [48,112]) {
    bioFill(g,r[0],col*16,32,256,144);
    for(let y=32;y<176;y+=32)for(let x=col*16;x<(col+16)*16;x+=32) {
      const i=12+((x/32+y/32)%4);g.drawImage(bioCell(i),x,y);
    }
    for(let x=col*16;x<(col+16)*16;x+=64) {
      bioFill(g,r[0],x,32,6,144);bioFill(g,r[2],x+1,32,2,144);
    }
    bioFill(g,r[0],col*16,32,256,8);bioFill(g,r[1],col*16,39,256,2);
  }
  // Finish rear details on scratch, then composite once behind opaque terrain.
  const main=L.canvas.getContext('2d');main.globalCompositeOperation='destination-over';main.drawImage(rear,0,0);main.globalCompositeOperation='source-over';
}
function bioLoad(candidate) {
  THEMES.nature=candidate?{
    sky:BIO_RAMPS.sky,spike:bioOriginal.spike,terrain:{wall:bioWall,top:bioTop,alt:bioGirder,openAlt:true},
    far:p=>p.g.drawImage(bioLayers.far,0,0),mid:p=>p.g.drawImage(bioLayers.mid,0,0),
  }:bioOriginal;
  G.progress=defaultProgress();G.lives=3;startStage('nature');G.phase='play';G.player.state='normal';G.player.inv=0;
  if(candidate) {
    G.level.th.skyC=bioLayers.sky;
    bioLockColors(G.level.canvas,['bronze','glass','leaf']);bioRooms(G.level);
    const g=G.level.canvas.getContext('2d');
    for(const col of [12,27,69,98])g.drawImage(bioCell(11),col*16,182);
  }
  if(bioSnapshot(G.level)!==bioBaseline)throw Error('Fixture gameplay baseline changed');
}
function bioPose(index) {
  const [,camera,floor]=BIO_VIEWS[index],L=G.level,P=G.player;
  G.camx=camera;G.camy=0;G.t=90;G.shake=G.flash=0;G.boss=null;G.ents=[];G.pshots=[];G.eshots=[];G.fx=[];
  let col=Math.floor((camera+48)/16);
  while(col<Math.floor((camera+128)/16)&&!isSolidT(tileAt2(L,col,floor)))col++;
  P.x=col*16+1;P.y=floor*16-P.h;P.vx=P.vy=0;P.face=1;P.t=0;P.onGround=true;
  if(!isSolidT(tileAt2(L,col,floor)))throw Error('Actor fixture has no support');
  // Real actor fixtures; no encounter or Hornet implementation is invented.
  const e=spawnEntity({k:'w',x:camera+190,y:176});if(e)G.ents.push(e);
  if(index===2) {const d=spawnEntity({k:'f',x:camera+212,y:76});if(d)G.ents.push(d);}
  if(index===4)L.checkpoints[0].on=true;
  drawWorld();drawHUD();
}
function bioAudit(c) {
  const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data,colors=new Set();
  for(let i=0;i<d.length;i+=4) {if(d[i+3]!==0&&d[i+3]!==255)throw Error('Blended alpha');if(d[i+3])colors.add(d[i]+','+d[i+1]+','+d[i+2]);}
  return {size:[c.width,c.height],colors:colors.size,binaryAlpha:true};
}
function bioSwatch() {
  const c=bioCanvas(128,128),g=c.getContext('2d');
  g.drawImage(bioTexture,0,0);
  for(let x=0;x<128;x++)for(let y=0;y<6;y++)bioFill(g,bioTop(x,0,y),x,y,1,1);
  g.clearRect(0,64,128,16);
  for(let x=0;x<128;x++)for(let y=0;y<16;y++) {const col=bioGirder(x,y,x&15,y);if(col)bioFill(g,col,x,y+64,1,1);}
  for(let i=0;i<4;i++)g.drawImage(bioCell(12+i),i*32,96);return c;
}
async function installBioforgeReview() {
  [bioAtlas,bioBackground]=await Promise.all([bioImage('terrain-atlas'),bioImage('background-atlas')]);
  bioMakeTexture();bioMakeLayers();bioOriginal=THEMES.nature;
  LEVEL_DATA.nature={...LEVEL_DATA.nature,chunks:[bioFixtureRows()]};
  G.progress=defaultProgress();G.lives=3;startStage('nature');bioBaseline=bioSnapshot(G.level);
  const audits=Object.fromEntries(Object.entries(bioLayers).map(([name,c])=>[name,bioAudit(c)]));
  for(const a of Object.values(audits))if(a.colors>16)throw Error('Backdrop palette exceeds 16');
  return {fixture:JSON.parse(bioBaseline),audits};
}
