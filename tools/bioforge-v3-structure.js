'use strict';
// Loaded after the v1 review adapter. Only this isolated renderer sees v2.
Object.assign(BIO_RAMPS,{
  bronze:['#251d29','#51333b','#895044','#b57f50','#dfb973','#f3dfb2'],
  frame:['#152936','#285047','#4d7962','#86a581','#c4ce9c'],
  leaf:['#142d36','#28593f','#52994b','#b1d567'],
  wall:['#101d32','#1b3047','#304d60'],
  glass:['#143947','#245e5a','#3d8b73','#77b08b'],
  sky:['#142744','#24475e','#39727a','#6b9990','#a6b99c'],
  far:['#1c334f','#31536a','#547879'],
  mid:['#172d3e','#284d52','#42776b','#679373'],
});
let bioV2Cells=[],bioV2Scenery=[],bioV2Hex,bioV2Bridge;
let bioV2DimHighlights=true;
bioImage=async function(name) {
  const im=new Image();im.src='assets/overgrown-bioforge-v2/'+name+'.png';await im.decode();return im;
};
bioCell=function(i) {return bioV2Cells[i];};
function bioV2Split(image) {
  return Array.from({length:4},(_,i)=>{
    const c=bioCanvas(64,64);c.getContext('2d').drawImage(image,(i%2)*64,Math.floor(i/2)*64,64,64,0,0,64,64);return c;
  });
}
function bioV2Line(g,color,x0,y0,x1,y1,width=1) {
  const dx=Math.abs(x1-x0),dy=-Math.abs(y1-y0),sx=x0<x1?1:-1,sy=y0<y1?1:-1;
  let err=dx+dy;
  for(;;) {
    bioFill(g,color,x0,y0,width,width);
    if(x0===x1&&y0===y1)break;
    const e=2*err;if(e>=dy){err+=dy;x0+=sx;}if(e<=dx){err+=dx;y0+=sy;}
  }
}
function bioV2Bolt(g,x,y,ramp) {
  bioFill(g,ramp[0],x,y,3,3);bioFill(g,ramp[ramp.length-2],x,y,2,1);
  bioFill(g,ramp[2],x+1,y+1,1,1);
}
function bioV2HexTile() {
  const c=bioCanvas(16,14),g=c.getContext('2d'),b=BIO_RAMPS.bronze;
  bioFill(g,b[0],0,0,16,14);
  for(const [x,y] of [[0,0],[8,0],[-4,7],[4,7],[12,7]]) {
    const pts=[[2,0],[5,0],[7,3],[5,6],[2,6],[0,3],[2,0]];
    for(let i=0;i<6;i++)bioV2Line(g,i<3?b[3]:b[2],x+pts[i][0],y+pts[i][1],x+pts[i+1][0],y+pts[i+1][1]);
    bioV2Line(g,b[4],x+2,y,x+5,y);
  }
  return c;
}
bioMakeTexture=function() {
  const c=bioCanvas(128,128),g=c.getContext('2d'),b=BIO_RAMPS.bronze;
  bioV2Cells=bioV2Split(bioAtlas);bioV2Scenery=bioV2Split(bioBackground);bioV2Hex=bioV2HexTile();
  bioFill(g,b[1],0,0,128,128);
  for(let row=0;row<4;row++)for(let col=0;col<3;col++) {
    const x=col*64-(row%2)*32,y=row*32,kind=(row+col)%3;
    bioFill(g,b[0],x,y,64,32);bioFill(g,b[3],x+1,y+1,62,2);
    bioFill(g,b[4],x+2,y+1,60,1);bioFill(g,b[2],x+2,y+3,60,26);
    bioFill(g,b[1],x+3,y+22,58,7);bioFill(g,b[0],x+2,y+29,60,2);
    bioFill(g,b[3],x+2,y+4,1,24);bioFill(g,b[1],x+60,y+3,2,26);
    for(const bx of [5,56])for(const by of [6,24])bioV2Bolt(g,x+bx,y+by,b);
    if(kind===0) {
      bioFill(g,b[0],x+10,y+7,44,18);bioFill(g,b[3],x+10,y+6,44,1);
      for(let u=0;u<3;u++)g.drawImage(bioV2Hex,0,0,u===2?12:16,14,x+10+u*16,y+8,u===2?12:16,14);
      bioFill(g,b[1],x+10,y+23,44,2);
    } else if(kind===1) {
      // A complete generated pipe fitting, cropped at native size, in its own housing.
      bioFill(g,b[0],x+10,y+5,44,22);
      g.drawImage(bioV2Cells[0],32,18,28,24,x+18,y+4,28,24);
      for(const xx of [x+11,x+49]) {bioFill(g,b[3],xx,y+8,3,16);bioV2Bolt(g,xx,y+9,b);}
    } else {
      bioFill(g,b[0],x+13,y+7,38,18);
      for(let yy=9;yy<23;yy+=4) {bioFill(g,b[3],x+15,y+yy,34,1);bioFill(g,b[1],x+15,y+yy+1,34,2);}
    }
  }
  bioTexture=c;bioPixels=g.getImageData(0,0,128,128).data;
};
bioTop=function(x,y,ly) {
  const b=BIO_RAMPS.bronze,f=BIO_RAMPS.frame;
  if(ly===0)return b[5];if(ly===1)return b[4];if(ly===2)return f[3];
  if(ly===3)return f[0];if(ly===4)return x%8<3?f[0]:f[2];
  if(ly===5)return f[1];if(ly===6)return b[3];if(ly===7)return b[0];return null;
};
// Whole-span bridge construction owns the connected web; tile cells stay transparent.
bioGirder=function() {return null;};
function bioV2Girder(width) {
  const c=bioCanvas(width,32),g=c.getContext('2d'),f=BIO_RAMPS.frame,b=BIO_RAMPS.bronze;
  for(let x=0;x<width;x+=32) {
    bioV2Line(g,f[0],x+1,7,x+28,26,4);bioV2Line(g,f[0],x+28,7,x+1,26,4);
    bioV2Line(g,f[2],x+2,8,x+28,26,2);bioV2Line(g,f[2],x+28,8,x+2,26,2);
    bioV2Line(g,f[3],x+2,8,x+28,26);bioV2Line(g,f[3],x+28,8,x+2,26);
  }
  bioFill(g,f[0],0,0,width,7);bioFill(g,b[5],0,0,width,1);bioFill(g,b[4],0,1,width,1);
  bioFill(g,f[3],0,2,width,1);bioFill(g,f[2],0,3,width,2);
  bioFill(g,f[0],0,28,width,4);bioFill(g,f[2],0,28,width,1);bioFill(g,f[1],0,29,width,2);
  for(let x=0;x<width;x+=32) {
    bioFill(g,f[0],x,5,4,24);bioFill(g,f[2],x+1,6,2,22);bioV2Bolt(g,x,7,f);bioV2Bolt(g,x,24,f);
  }
  bioFill(g,f[0],width-4,5,4,24);bioFill(g,f[2],width-3,6,2,22);
  return c;
}
function bioV2Place(g,c,x,y,w=512) {for(const ox of [-w,0,w])g.drawImage(c,x+ox,y);}
function bioV2Cloud(g,x,y) {
  const r=BIO_RAMPS.sky;
  for(const [dx,dy,w,h] of [[0,10,72,8],[8,5,48,10],[19,0,30,9],[43,6,39,9]]) {
    bioFill(g,r[2],x+dx,y+dy,w,h);bioFill(g,r[3],x+dx+2,y+dy,Math.max(2,w-5),2);
  }
}
bioMakeLayers=function() {
  const sky=bioCanvas(256,224),far=bioCanvas(512,224),mid=bioCanvas(512,224);
  const s=sky.getContext('2d'),f=far.getContext('2d'),m=mid.getContext('2d'),r=BIO_RAMPS.sky;
  const bands=[0,36,68,101,134,224];
  for(let i=0;i<5;i++)bioFill(s,r[i],0,bands[i],256,bands[i+1]-bands[i]);
  for(let i=1;i<5;i++)for(let y=bands[i]-4;y<bands[i]+4;y++)for(let x=0;x<256;x++)
    if(((x>>1)+(y>>1))%2===0)bioFill(s,r[i],x,y,1,1);
  bioV2Cloud(s,-16,22);bioV2Cloud(s,160,48);
  // Two forest heights, with visibly separated crowns and supported trunks.
  for(const [x,y] of [[-24,52],[56,76],[168,48],[264,70],[392,57]]) {
    bioV2Place(f,bioV2Scenery[0],x,y);
    for(const dx of [8,31,54])bioFill(f,BIO_RAMPS.far[0],(x+dx+512)%512,y+60,3,164-y-60);
  }
  bioFill(f,BIO_RAMPS.far[0],0,164,512,60);
  // Sparse installations leave air behind open scaffolds. Their bases meet a continuous wall.
  for(const [i,x] of [[1,32],[2,220],[1,372]])bioV2Place(m,bioV2Scenery[i],x,105);
  bioFill(m,BIO_RAMPS.mid[0],0,169,512,55);
  bioFill(m,BIO_RAMPS.mid[1],0,166,512,3);
  for(let x=0;x<512;x+=32)bioFill(m,BIO_RAMPS.mid[0],x,166,2,58);
  // A distant clamped nutrient main ties isolated machinery together.
  bioFill(m,BIO_RAMPS.mid[0],0,153,512,5);bioFill(m,BIO_RAMPS.mid[1],0,154,512,2);
  for(let x=8;x<512;x+=48)bioFill(m,BIO_RAMPS.mid[2],x,153,2,4);
  // Colossal climbing plants are rooted in the rear wall, with no lit walkable cap.
  const curtain=bioCanvas(64,64),cg=curtain.getContext('2d');cg.drawImage(bioV2Scenery[3],0,0);
  const pixels=cg.getImageData(0,0,64,64),bright=BIO_RAMPS.mid[3],dim=BIO_RAMPS.mid[2];
  for(let i=0;i<pixels.data.length;i+=4) {
    if(bioV2DimHighlights&&[0,1,2].every(j=>pixels.data[i+j]===parseInt(bright.slice(1+j*2,3+j*2),16)))
      for(let j=0;j<3;j++)pixels.data[i+j]=parseInt(dim.slice(1+j*2,3+j*2),16);
  }
  cg.putImageData(pixels,0,0);
  for(const x of [144,456]) {
    bioFill(m,BIO_RAMPS.mid[0],x,0,8,169);bioFill(m,BIO_RAMPS.mid[1],x+2,0,3,168);
    bioV2Place(m,curtain,x-25,0);bioV2Place(m,curtain,x-25,66);
    bioV2Line(m,BIO_RAMPS.mid[1],x+3,148,x-8,168,3);
    bioV2Line(m,BIO_RAMPS.mid[1],x+5,154,x+16,169,3);
  }
  bioLayers={sky,far,mid};
};
bioRooms=function(L) {
  const rear=bioCanvas(L.canvas.width,L.canvas.height),g=rear.getContext('2d'),r=BIO_RAMPS.wall;
  const glazing=bioCanvas(64,64);glazing.getContext('2d').drawImage(bioV2Cells[2],0,0);
  // Wall glazing stays cooler/darker than the material anchor.
  const gg=glazing.getContext('2d'),im=gg.getImageData(0,0,64,64);
  const map=new Map(BIO_RAMPS.glass.map((hex,i)=>[hex,i]));
  for(let n=0;n<im.data.length;n+=4) {
    const hex='#'+[im.data[n],im.data[n+1],im.data[n+2]].map(v=>v.toString(16).padStart(2,'0')).join('');
    if(bioV2DimHighlights&&map.has(hex)) {const color=BIO_RAMPS.glass[Math.max(0,map.get(hex)-1)];for(let j=0;j<3;j++)im.data[n+j]=parseInt(color.slice(1+j*2,3+j*2),16);}
  }
  gg.putImageData(im,0,0);
  for(const col of [48,112]) {
    bioFill(g,r[0],col*16,32,256,144);
    for(let y=36;y<176;y+=64)for(let x=col*16+8;x<(col+16)*16;x+=64)g.drawImage(glazing,x,y);
    for(let x=col*16;x<(col+16)*16;x+=64) {
      bioFill(g,r[0],x,32,8,144);bioFill(g,r[2],x+1,34,2,140);bioFill(g,r[1],x+3,34,3,140);
      for(const y of [52,108,160])bioFill(g,r[2],x,y,8,4);
    }
    bioFill(g,r[0],col*16,32,256,10);bioFill(g,r[2],col*16,35,256,2);
    bioFill(g,r[0],col*16,155,256,7);bioFill(g,r[1],col*16,157,256,2);
    g.drawImage(bioV2Scenery[3],col*16+150,40);
  }
  const main=L.canvas.getContext('2d');main.globalCompositeOperation='destination-over';main.drawImage(rear,0,0);main.globalCompositeOperation='source-over';
};
function bioV2Finishes(L) {
  const g=L.canvas.getContext('2d'),f=BIO_RAMPS.frame;
  for(let row=0;row<L.h;row++)for(let col=0;col<L.w;col++) {
    if(tileAt2(L,col,row)!==T_ALT||tileAt2(L,col-1,row)===T_ALT)continue;
    let end=col+1;while(tileAt2(L,end,row)===T_ALT)end++;
    const x=col*16,y=row*16,w=(end-col)*16;
    g.drawImage(bioV2Girder(w),x,y);
    for(const postX of [x+3,x+w-7]) {
      let floor=y+32;while(floor<224&&!isSolidT(tileAt2(L,Math.floor(postX/16),Math.floor(floor/16))))floor++;
      bioFill(g,f[0],postX,y+32,4,Math.max(0,floor-y-32));bioFill(g,f[1],postX+1,y+32,2,Math.max(0,floor-y-32));
      for(let yy=y+36;yy<floor;yy+=16)bioFill(g,f[2],postX,yy,4,2);
    }
  }
  // Sparse growth connects to a terrain corner or a ceiling beam, never a panel sticker.
  for(const [col,y] of [[13,179],[27,179],[97,179]])g.drawImage(bioV2Cells[3],col*16,y);
  // Bracketed edge fittings finish narrow floating foundations.
  for(const [col,row] of [[69,4],[92,6]]) {
    bioFill(g,f[0],col*16,row*16+12,4,14);bioFill(g,f[2],col*16+1,row*16+12,2,10);
  }
}
bioLoad=function(candidate) {
  if(!candidate)throw Error('V1 comparisons use preserved native captures');
  THEMES.nature={sky:BIO_RAMPS.sky,spike:bioOriginal.spike,terrain:{wall:bioWall,top:bioTop,alt:bioGirder,openAlt:true},
    far:p=>p.g.drawImage(bioLayers.far,0,0),mid:p=>p.g.drawImage(bioLayers.mid,0,0)};
  G.progress=defaultProgress();G.lives=3;startStage('nature');G.phase='play';G.player.state='normal';G.player.inv=0;
  G.level.th.skyC=bioLayers.sky;bioLockColors(G.level.canvas,['bronze','frame']);bioRooms(G.level);bioV2Finishes(G.level);
  if(bioSnapshot(G.level)!==bioBaseline)throw Error('V2 fixture gameplay data changed');
};
bioSwatch=function() {
  const c=bioCanvas(128,160),g=c.getContext('2d');
  g.drawImage(bioTexture,0,0,128,64,0,0,128,64);g.drawImage(bioV2Girder(128),0,64);
  g.drawImage(bioV2Cells[2],0,96);g.drawImage(bioV2Cells[3],64,96);return c;
};
installBioforgeReview=async function() {
  [bioAtlas,bioBackground]=await Promise.all([bioImage('material-atlas'),bioImage('background-atlas')]);
  bioMakeTexture();bioMakeLayers();bioOriginal=THEMES.nature;
  LEVEL_DATA.nature={...LEVEL_DATA.nature,chunks:[bioFixtureRows()]};
  G.progress=defaultProgress();G.lives=3;startStage('nature');bioBaseline=bioSnapshot(G.level);
  const saved=await(await fetch('assets/overgrown-bioforge-v1/fixture-baseline.json')).json();
  if(JSON.stringify(saved)!==bioBaseline)throw Error('V1/V2 fixture identity changed');
  const audits=Object.fromEntries(Object.entries(bioLayers).map(([name,c])=>[name,bioAudit(c)]));
  for(const a of Object.values(audits))if(a.colors>16)throw Error('Layer exceeds16 colors');
  return {fixture:JSON.parse(bioBaseline),audits,fixtureUnchangedFromV1:true,materialModules:4,backgroundModules:4};
};
