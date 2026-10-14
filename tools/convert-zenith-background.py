"""Recover the four chessboard-guided backdrop modules at native 64px scale."""
from pathlib import Path
import numpy as np
from PIL import Image
import json

OUT = Path(__file__).resolve().parent.parent / 'assets/zenith-fortress-preview-v2'
RAMPS = [['#141425','#222139','#36304c','#49415c'],
         ['#101524','#1b2233','#2d3347'],
         ['#0d1724','#1a2938','#2b3d4c','#405260'],
         ['#101221','#18172b','#242137']]
PORTS = ['#34534c','#3b6255']
im = Image.open(OUT / 'background-source.png').convert('RGB')
data = np.asarray(im).astype(np.int32)
atlas = np.zeros((128,128,4),np.uint8)
bounds = []
for cell in range(4):
    col,row = cell%2,cell//2
    xx = np.linspace(round(col*im.width/2),round((col+1)*im.width/2),65).round().astype(int)
    yy = np.linspace(round(row*im.height/2),round((row+1)*im.height/2),65).round().astype(int)
    for y in range(64):
        for x in range(64):
            patch = data[yy[y]:yy[y+1],xx[x]:xx[x+1]].reshape(-1,3)
            chroma = (patch[:,0]>180)&(patch[:,1]<85)&(patch[:,2]>180)
            if chroma.mean()>.5: continue
            patch = patch[~chroma]
            if not len(patch): continue
            green = cell in (1,2) and (patch[:,1]>patch[:,2]+3).mean()>.5
            palette = np.array([tuple(bytes.fromhex(c[1:])) for c in (RAMPS[cell]+[PORTS[cell-1]] if green else RAMPS[cell])],np.int32)
            keys = ((patch[:,None,:]-palette[None,:,:])**2).sum(2).argmin(1)
            key = np.bincount(keys,minlength=len(palette)).argmax()
            atlas[row*64+y,col*64+x] = [*palette[key],255]
    module=Image.fromarray(atlas).crop((col*64,row*64,col*64+64,row*64+64))
    bounds.append(module.getbbox());module.save(OUT/f'background-module-{cell}.png')
result = Image.fromarray(atlas)
result.save(OUT/'background-atlas.png')
result.resize((1024,1024),Image.Resampling.NEAREST).save(OUT/'background-atlas-8x.png')
(OUT/'background-manifest.json').write_text(json.dumps({'sourceSize':im.size,'nativeSize':[128,128],'moduleSize':[64,64],'bounds':bounds,'ramps':RAMPS,'ports':PORTS,'alpha':'binary'},indent=2)+'\n',encoding='utf-8')
assert set(np.unique(atlas[:,:,3])) <= {0,255}
print('Recovered background; bounds:',bounds)
