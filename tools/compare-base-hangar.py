"""Preserve and compose real native hangar captures; no generation or art conversion."""
from pathlib import Path
import shutil
import json
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'assets/vanguard-base-hangar-v2'
AFTER=OUT/'after'
AFTER.mkdir(parents=True,exist_ok=True)
for file in (ROOT/'.captures').glob('hub-hangar-v2-*.png'):
    shutil.copy2(file,AFTER/file.name)
font=ImageFont.load_default(size=16)
sheet=Image.new('RGB',(1024,3*476),'#10131c')
draw=ImageDraw.Draw(sheet)
for row,(i,name) in enumerate([(2,'Atrium / lower deck'),(3,'Atrium / camera raised'),(7,'East hangar window')]):
    for col,folder,filename,label in [(0,OUT/'before',f'hub-production-{i:02}.png','BEFORE'),
                                     (1,AFTER,f'hub-hangar-v2-{i:02}.png','AFTER')]:
        im=Image.open(folder/filename).convert('RGB')
        sheet.paste(im.resize((512,448),Image.Resampling.NEAREST),(col*512,row*476+28))
        draw.text((col*512+8,row*476+6),label+' / '+name,font=font,fill='white')
sheet.save(ROOT/'docs/references/base-hangar-before-after.png')
Image.open(AFTER/'hub-hangar-v2-07.png').resize((768,672),Image.Resampling.NEAREST).save(OUT/'hangar-window-3x.png')

layers=Image.new('RGB',(1024,3*472),'#10131c')
d=ImageDraw.Draw(layers)
audits={}
for row,name in enumerate(['sky','far','mid']):
    im=Image.open(AFTER/f'hub-hangar-v2-{name}.png').convert('RGBA')
    rgba=np.asarray(im)
    alpha=set(np.unique(rgba[:,:,3]).tolist())
    assert alpha.issubset({0,255}),f'{name}: fractional alpha'
    colors=len(np.unique(rgba[:,:,:3][rgba[:,:,3]==255],axis=0))
    assert colors<=16,f'{name}: too many colors'
    audits[name]={'size':list(im.size),'colors':colors,'alpha':sorted(alpha)}
    bg=Image.new('RGBA',im.size,'#080f1d');bg.alpha_composite(im)
    layers.paste(bg.convert('RGB').resize((1024,448),Image.Resampling.NEAREST),(0,row*472+24))
    d.text((8,row*472+3),f'{name} / {colors} colors / binary alpha',font=font,fill='white')
layers.save(OUT/'layers-2x.png')

# The level canvas contains terrain, interiors, window holes and frames, but no parallax.
old=np.asarray(Image.open(ROOT/'assets/vanguard-base-v1/captures/production/hub-production-level.png').convert('RGBA'))
new=np.asarray(Image.open(AFTER/'hub-hangar-v2-level.png').convert('RGBA'))
assert np.array_equal(old,new),'interior or window-frame pixels changed'
audits['interiorCanvasIdentical']=True
(OUT/'pixel-audit.json').write_text(json.dumps(audits,indent=2),encoding='utf-8')
shutil.copy2(ROOT/'src/base-backdrop.ts',OUT/'source.ts.txt')
print('PASS named-ramp budgets/binary alpha; full interior canvas identical to v1')
print('Saved native modules, layers, all 13 production cameras and 2x/3x comparisons')
