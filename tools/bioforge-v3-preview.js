'use strict';
// Color-only revision. V2 supplies every recovered pixel, placement and collision cell.
const BIO_V2_RAMPS=Object.fromEntries(Object.entries(BIO_RAMPS).map(([key,ramp])=>[key,[...ramp]]));
Object.assign(BIO_RAMPS,{
  bronze:['#241621','#552c2e','#9c5139','#cd854b','#f3bd69','#ffe2a0'],
  frame:['#082b35','#155247','#3b875a','#7db95f','#cce790'],
  leaf:['#092c2b','#125b36','#408e38','#a4d64c'],
  wall:['#091f37','#173d60','#376b95'],
  glass:['#073b3c','#12634d','#28936b','#67bc91'],
  sky:['#112943','#224b61','#377b87','#74b4b4','#b3d4bf'],
  far:['#173c50','#366875','#709d8b'],
  mid:['#0d3447','#225953','#4b8c79','#87b59c'],
  midMachine:['#153c44','#32685f','#689c75','#b1bf83'],
  midLeaf:['#103e3b','#22664a','#479650','#8bc06a'],
});
bioV2DimHighlights=false;
const bioV3OriginalSplit=bioV2Split;
function bioV3Remap(canvas,pairs) {
  const g=canvas.getContext('2d'),image=g.getImageData(0,0,canvas.width,canvas.height);
  const mapping=new Map(pairs.map(([oldColor,newColor])=>[
    parseInt(oldColor.slice(1),16),[1,3,5].map(i=>parseInt(newColor.slice(i,i+2),16)),
  ]));
  for(let i=0;i<image.data.length;i+=4) {
    if(!image.data[i+3])continue;
    const color=mapping.get((image.data[i]<<16)|(image.data[i+1]<<8)|image.data[i+2]);
    if(!color)throw Error('Unmapped V2 recovered pixel');
    for(let j=0;j<3;j++)image.data[i+j]=color[j];
  }
  g.putImageData(image,0,0);return canvas;
}
bioV2Split=function(image) {
  const modules=bioV3OriginalSplit(image),background=image.src.includes('background-atlas');
  const roles=background?[
    [['far','far']],[['mid','mid']],[['mid','midMachine']],[['mid','midLeaf']],
  ]:[
    [['bronze','bronze']],[['frame','frame']],[['wall','wall'],['glass','glass']],[['bronze','bronze'],['leaf','leaf']],
  ];
  return modules.map((canvas,i)=>bioV3Remap(canvas,roles[i].flatMap(([oldName,newName])=>
    BIO_V2_RAMPS[oldName].map((color,index)=>[color,BIO_RAMPS[newName][index]]))));
};
