"""Recover v2's 64px material and scenery modules into exact named ramps."""
from pathlib import Path
import json
import sys
import numpy as np
from PIL import Image

OUT=Path(__file__).resolve().parent.parent/'assets/overgrown-bioforge-v2'
RAMPS={
    'bronze':['#251d29','#51333b','#895044','#b57f50','#dfb973','#f3dfb2'],
    'frame':['#152936','#285047','#4d7962','#86a581','#c4ce9c'],
    'leaf':['#142d36','#28593f','#52994b','#b1d567'],
    'wall':['#101d32','#1b3047','#304d60'],
    'glass':['#143947','#245e5a','#3d8b73','#77b08b'],
    'far':['#1c334f','#31536a','#547879'],
    'mid':['#172d3e','#284d52','#42776b','#679373'],
}
name=sys.argv[1]
source=Image.open(OUT/f'{name}-source.png').convert('RGBA')
data=np.asarray(source).astype(np.int32)
if name=='material':
    roles=['amber foundation and honeycomb/pipe courses','verdigris structural panels','greenhouse rear glazing','rooted edge foliage']
    assignments=[['bronze'],['frame'],['wall','glass'],['bronze','leaf']]
    cutouts={3}
else:
    roles=['forest canopy','greenhouse silhouette','pollination machinery','leaf curtain']
    assignments=[['far'],['mid'],['mid'],['mid']]
    cutouts=set(range(4))
atlas=np.zeros((128,128,4),dtype=np.uint8)
records=[]
for i,(role,names) in enumerate(zip(roles,assignments)):
    row,col=divmod(i,2)
    bounds=[round(col*source.width/2),round(row*source.height/2),round((col+1)*source.width/2),round((row+1)*source.height/2)]
    xx=np.linspace(bounds[0],bounds[2],65).round().astype(int)
    yy=np.linspace(bounds[1],bounds[3],65).round().astype(int)
    colors=[c for n in names for c in RAMPS[n]]
    palette=np.array([tuple(bytes.fromhex(c[1:])) for c in colors],dtype=np.int32)
    for y in range(64):
        for x in range(64):
            patch=data[yy[y]:yy[y+1],xx[x]:xx[x+1]].reshape(-1,4)
            keyed=(patch[:,0]>160)&(patch[:,1]<100)&(patch[:,2]>160)
            transparent=keyed|(patch[:,3]<128)
            if i in cutouts and transparent.mean()>.5:
                continue
            rgb=patch[~transparent,:3]
            if len(rgb)==0:
                rgb=patch[:,:3]
            vote=((rgb[:,None,:]-palette[None,:,:])**2).sum(2).argmin(1)
            color=palette[np.bincount(vote,minlength=len(palette)).argmax()]
            atlas[row*64+y,col*64+x]=[*color,255]
    records.append({'index':i,'role':role,'bounds':bounds,'nativeSize':[64,64],'ramps':names,'transparent':i in cutouts})
im=Image.fromarray(atlas)
im.save(OUT/f'{name}-atlas.png')
im.resize((1024,1024),Image.Resampling.NEAREST).save(OUT/f'{name}-atlas-8x.png')
(OUT/name).mkdir(exist_ok=True)
for i in range(4):
    r,c=divmod(i,2)
    im.crop((c*64,r*64,(c+1)*64,(r+1)*64)).save(OUT/name/f'{i:02}.png')
manifest={'status':'v2 review proposal','sourceSize':source.size,'nativeSize':[128,128],'cells':records,'ramps':RAMPS,'method':'inspected 2x2 boundaries; area-majority nearest named-ramp vote at 64px per module','alpha':'0/255; chroma keyed only in cutout modules'}
(OUT/f'{name}-manifest.json').write_text(json.dumps(manifest,indent=2)+'\n',encoding='utf-8')
assert set(np.unique(atlas[:,:,3]))<={0,255}
print(name,source.size,'->128x128; four64px modules; binary alpha')
