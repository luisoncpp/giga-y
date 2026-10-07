"""Decode ImageGen's enlarged coarse pixel clusters to a 128px logical atlas.

python tools/convert-sky-tiles-v2.py <generated-image.png>
Majority color within each logical grid cell avoids sampling thin edge fringes.
No per-module stretching or aspect-ratio changes are performed.
"""
from pathlib import Path
import shutil
import sys
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'assets/sky-turbine-v2'
OUT.mkdir(parents=True, exist_ok=True)
source = Path(sys.argv[1])
if source.resolve() != (OUT / 'source.png').resolve():
    shutil.copyfile(source, OUT / 'source.png')
im = Image.open(source).convert('RGBA')
assert im.width == im.height, 'Expected square atlas'
alpha = np.asarray(im.getchannel('A')) >= 128
quant = im.convert('RGB').quantize(colors=16, dither=Image.Dither.NONE)
indices = np.asarray(quant)
palette = np.asarray(quant.getpalette(), dtype=np.uint8).reshape(-1, 3)
logical = np.zeros((128,128,4),dtype=np.uint8)
edges = np.linspace(0,im.width,129).round().astype(int)
for y in range(128):
    for x in range(128):
        region = np.s_[edges[y]:edges[y+1],edges[x]:edges[x+1]]
        mask = alpha[region]
        if mask.mean() < .5:
            continue
        values = indices[region][mask]
        key = np.bincount(values, minlength=16).argmax()
        logical[y,x,:3] = palette[key]
        logical[y,x,3] = 255
atlas = Image.fromarray(logical)
# Isolated prop cells sometimes include fragments from neighboring generated
# cells. Keep their largest 8-connected silhouette; do not filter terrain.
for col,row in [(3,2),(0,3),(1,3),(2,3),(3,3)]:
    cell = logical[row*32:(row+1)*32,col*32:(col+1)*32]
    unseen = set(zip(*np.where(cell[:,:,3]>0)))
    components = []
    while unseen:
        seed = unseen.pop()
        component, pending = {seed}, [seed]
        while pending:
            y,x = pending.pop()
            for dy in [-1,0,1]:
                for dx in [-1,0,1]:
                    nxt = (y+dy,x+dx)
                    if nxt in unseen:
                        unseen.remove(nxt); component.add(nxt); pending.append(nxt)
        components.append(component)
    if components:
        keep = max(components,key=len)
        for component in components:
            if component is not keep:
                for y,x in component:
                    cell[y,x] = 0
atlas = Image.fromarray(logical)
atlas.save(OUT / 'atlas.png')
atlas.resize((1024,1024),Image.Resampling.NEAREST).save(OUT / 'atlas-8x.png')
atlas.crop((0,34,32,50)).save(OUT / 'girder.png')
tiles = OUT / 'tiles'
tiles.mkdir(exist_ok=True)
for y in range(8):
    for x in range(8):
        atlas.crop((x*16,y*16,x*16+16,y*16+16)).save(tiles / f'{y:02d}-{x:02d}.png')
shutil.copyfile(ROOT / 'assets/sky-turbine-v1/preview-map.json',OUT / 'preview-map.json')
print('Decoded',im.size,'to 128x128; 32px modules; 64 16px cells; binary alpha; sixteen-color palette.')
