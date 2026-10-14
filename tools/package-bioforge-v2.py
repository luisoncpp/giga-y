"""Preserve real 1x Canvas captures and compose integer-scale review evidence."""
from pathlib import Path
import json
import shutil
from PIL import Image, ImageDraw

ROOT=Path(__file__).resolve().parent.parent
OUT=ROOT/'assets/overgrown-bioforge-v2'
SCENES=OUT/'scenes'
SCENES.mkdir(exist_ok=True)
labels=['Greenhouse perimeter','Planter steps','Open vine scaffold','Abandoned grow chamber','Checkpoint bay','High / low platforms','Engine approach','Enclosed arena','Horizontal wrap seam']
sheet=Image.new('RGB',(1048,9*478+26),'#111c28')
draw=ImageDraw.Draw(sheet)
draw.text((12,7),'PREVIOUS V1',fill='#d5dedb')
draw.text((536,7),'REVISED V2',fill='#a3ce69')
for i,label in enumerate(labels):
    for col,version in enumerate(['before','after']):
        src=ROOT/'.captures'/f'bioforge-v2-{i:02}-{version}.png'
        im=Image.open(src)
        assert im.size==(256,224)
        shutil.copy2(src,SCENES/f'{i:02}-{version}.png')
        sheet.paste(im.resize((512,448),Image.Resampling.NEAREST),(col*524+12,26+i*478))
    draw.text((12,26+i*478+452),label,fill='#c0d0cb')
sheet.save(OUT/'before-after.png')
selected=[0,2,3,4,5,6,7,8]
overview=Image.new('RGB',(1048,4*478),'#111c28')
draw=ImageDraw.Draw(overview)
for n,i in enumerate(selected):
    x=(n%2)*524+12;y=(n//2)*478
    im=Image.open(SCENES/f'{i:02}-after.png')
    overview.paste(im.resize((512,448),Image.Resampling.NEAREST),(x,y))
    draw.text((x,y+452),labels[i],fill='#c0d0cb')
overview.save(OUT/'candidate-scenes-2x.png')
cover=Image.new('RGB',(1048,956),'#111c28')
draw=ImageDraw.Draw(cover)
for n,i in enumerate([0,2,3,7]):
    x=(n%2)*524+12;y=(n//2)*478
    im=Image.open(SCENES/f'{i:02}-after.png')
    cover.paste(im.resize((512,448),Image.Resampling.NEAREST),(x,y))
    draw.text((x,y+452),labels[i],fill='#c0d0cb')
cover.save(OUT/'review-overview.png')
details=Image.new('RGB',(1200,320),'#111c28')
draw=ImageDraw.Draw(details)
draw.text((10,8),'PREVIOUS V1',fill='#c0d0cb')
draw.text((610,8),'REVISED V2',fill='#b1d567')
for col,version in enumerate(['before','after']):
    bridge=Image.open(SCENES/f'02-{version}.png').crop((16,112,208,150))
    foundation=Image.open(SCENES/f'00-{version}.png').crop((0,178,192,224))
    details.paste(bridge.resize((576,114),Image.Resampling.NEAREST),(col*600+10,28))
    details.paste(foundation.resize((576,138),Image.Resampling.NEAREST),(col*600+10,167))
    draw.text((col*600+10,146),'Open bridge web',fill='#c0d0cb')
details.save(OUT/'detail-comparison-3x.png')
for name in ['terrain-swatch','sky','far','mid']:
    im=Image.open(ROOT/'.captures'/f'bioforge-v2-{name}.png')
    im.save(OUT/f'{name}.png')
    im.resize((im.width*4,im.height*4),Image.Resampling.NEAREST).save(OUT/f'{name}-4x.png')
shutil.copy2(ROOT/'.captures/bioforge-v2-validation.json',OUT/'validation.json')
report=json.loads((OUT/'validation.json').read_text())
(OUT/'fixture-baseline.json').write_text(json.dumps(report['fixture'],indent=2)+'\n',encoding='utf-8')
assert report['errors']==[] and report['collisionIdentity']
print('9 previous/revised native pairs preserved; 2x sheets; fixture baseline; layers; browser errors empty')

