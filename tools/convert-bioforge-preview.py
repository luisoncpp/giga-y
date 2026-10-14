"""Recover generated Bioforge detail banks; review assets, never production art."""
from pathlib import Path
import json
import sys
import numpy as np
from PIL import Image

OUT = Path(__file__).resolve().parent.parent / 'assets/overgrown-bioforge-v1'
RAMPS = {
    'bronze': ['#191b22', '#373331', '#625547', '#94836a', '#c8ba91', '#ece4c8'],
    'glass': ['#0c292e', '#17474a', '#296b62', '#508a70'],
    'leaf': ['#123528', '#286044', '#4b9853', '#a3ce69'],
    'wall': ['#0c1725', '#182b3a', '#294252', '#415c67'],
    'far': ['#142b3d', '#234454', '#365c63'],
    'mid': ['#102838', '#1d3c4a', '#31535c', '#47706e'],
    'mist': ['#183647', '#264958', '#375e67'],
}

def recover(name, cols, rows, size, assignments, holes):
    source = Image.open(OUT / f'{name}-source.png').convert('RGBA')
    data = np.asarray(source).astype(np.int32)
    atlas = np.zeros((rows*size, cols*size, 4), dtype=np.uint8)
    records = []
    for i, names in enumerate(assignments):
        row, col = divmod(i, cols)
        palette = np.array([tuple(bytes.fromhex(c[1:])) for n in names for c in RAMPS[n]], dtype=np.int32)
        xb = [0,313,629,941,1254] if name=='terrain' else [round(x*source.width/cols) for x in range(cols+1)]
        yb = [0,312,594,888,1254] if name=='terrain' else [round(y*source.height/rows) for y in range(rows+1)]
        bounds = [xb[col],yb[row],xb[col+1],yb[row+1]]
        xx = np.linspace(bounds[0], bounds[2], size+1).round().astype(int)
        yy = np.linspace(bounds[1], bounds[3], size+1).round().astype(int)
        for y in range(size):
            for x in range(size):
                patch = data[yy[y]:yy[y+1], xx[x]:xx[x+1]].reshape(-1,4)
                key = (patch[:,0]>170)&(patch[:,1]<100)&(patch[:,2]>170)
                transparent = key | (patch[:,3]<128)
                if i in holes and transparent.mean()>.5:
                    continue
                rgb = patch[~transparent,:3]
                if not len(rgb):
                    rgb = patch[:,:3]
                nearest = ((rgb[:,None,:]-palette[None,:,:])**2).sum(2).argmin(1)
                color = palette[np.bincount(nearest,minlength=len(palette)).argmax()]
                atlas[row*size+y,col*size+x] = [*color,255]
        records.append({'index':i,'bounds':bounds,'ramps':names,'transparencyAllowed':i in holes})
    image = Image.fromarray(atlas)
    image.save(OUT/f'{name}-atlas.png')
    image.resize((image.width*8,image.height*8),Image.Resampling.NEAREST).save(OUT/f'{name}-atlas-8x.png')
    folder=OUT/name
    folder.mkdir(exist_ok=True)
    for i in range(cols*rows):
        row,col=divmod(i,cols)
        image.crop((col*size,row*size,(col+1)*size,(row+1)*size)).save(folder/f'{i:02}.png')
    manifest={'status':'review proposal; not integrated','sourceSize':source.size,'nativeSize':image.size,'moduleSize':[size,size], 'layout':[cols,rows],'gameTileSize':16,'ramps':RAMPS,'cells':records,'method':'inspected regular cell boundaries; area-majority nearest named-ramp color per native pixel','alpha':'binary, chroma magenta/alpha removal only in specified cutout cells'}
    (OUT/f'{name}-manifest.json').write_text(json.dumps(manifest,indent=2)+'\n',encoding='utf-8')
    assert set(np.unique(atlas[:,:,3])) <= {0,255}
    print(name,source.size,'->',image.size,'colors',len(np.unique(atlas[atlas[:,:,3]>0,:3],axis=0)))

mode=sys.argv[1]
if mode=='anchor':
    recover('anchor',2,2,32,[['bronze'],['bronze'],['bronze','glass'],['bronze','leaf']],[])
elif mode=='terrain':
    recover('terrain',4,4,32,[['bronze'],['bronze'],['bronze','glass'],['bronze','leaf'],['bronze'],['bronze'],['bronze'],['bronze'],['bronze'],['bronze'],['bronze','leaf'],['leaf'],['wall'],['wall'],['wall','glass'],['wall','leaf']],[8,9,10,11])
elif mode=='background':
    recover('background',2,2,64,[['far'],['mid'],['mid'],['mist']], [0,1,2,3])
else:
    raise SystemExit('expected anchor, terrain or background')
