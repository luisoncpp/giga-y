"""Recover the structural Ramparts v2 anchor, preserving exact named ramps."""
import json
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'assets/citadel-ramparts-tileset-v2'
RAMPS = {'armor': ['#140a22','#28153e','#392052','#503074','#7950a0','#b28cda','#ead8ff'],
         'bronze': ['#241824','#503132','#865038','#bb8050','#e6bb78'],
         'rear': ['#0b1020','#19213a','#293452','#435373']}
KEYS = {'armor': 'abcdefg', 'bronze': 'hijkl', 'rear': 'mnop'}
PALETTE = {k: c for r in RAMPS for k,c in zip(KEYS[r],RAMPS[r])}


def main():
    source = Image.open(OUT / 'structure-source.png').convert('RGB')
    if source.size != (1254,1254):
        raise ValueError('Inspect fresh module boundaries for a different source size')
    # Observed axes: the central vertical and horizontal dark separator at 627px.
    xs, ys = [0,627,1254], [0,627,1254]
    native = Image.new('RGBA',(128,128))
    cells = []
    for cell in range(4):
        cx,cy = cell%2,cell//2
        bounds = [xs[cx],ys[cy],xs[cx+1],ys[cy+1]]
        ramps = ['rear'] if cell == 3 else ['armor','bronze'] if cell in (1,2) else ['armor']
        keys = ''.join(KEYS[r] for r in ramps)
        colors = np.array([tuple(bytes.fromhex(PALETTE[k][1:])) for k in keys],dtype=np.int32)
        rgb = np.array(source.crop(bounds)).astype(np.int32)
        classified = ((rgb[:,:,None,:]-colors)**2).sum(axis=3).argmin(axis=2)
        rows = []
        for y in range(64):
            row = ''
            for x in range(64):
                votes = classified[round(y*rgb.shape[0]/64):round((y+1)*rgb.shape[0]/64),
                                   round(x*rgb.shape[1]/64):round((x+1)*rgb.shape[1]/64)].ravel()
                index = int(np.bincount(votes,minlength=len(keys)).argmax())
                row += keys[index]
                native.putpixel((cx*64+x,cy*64+y),tuple(int(v) for v in colors[index])+(255,))
            rows.append(row)
        cells.append({'cell':cell,'bounds':bounds,'native':[64,64],'ramps':ramps,'rows':rows})
    manifest = {'source':'structure-source.png','observedSize':list(source.size),'nativeSize':[128,128],
                'method':'nearest allowed named RGB palette per source sample, area-majority vote per recovered pixel; stable palette-order ties',
                'alpha':'opaque modules, alpha 255; native structural girders own their holes separately',
                'ramps':RAMPS,'palette':PALETTE,'cells':cells}
    (OUT/'structure-manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
    (OUT/'native-data.js').write_text('window.RAMPARTS_REVIEW_DATA='+json.dumps(manifest)+';\n')
    native.save(OUT/'atlas.png')
    for scale in (4,8):
        native.resize((128*scale,128*scale),Image.Resampling.NEAREST).save(OUT/f'atlas-{scale}x.png')
    (OUT/'modules').mkdir(exist_ok=True)
    for cell in range(4):
        x,y=cell%2*64,cell//2*64
        native.crop((x,y,x+64,y+64)).save(OUT/'modules'/f'{cell:02}.png')
    print('Recovered four 64x64 structural modules; exact named colors, opaque alpha.')


if __name__ == '__main__':
    main()
