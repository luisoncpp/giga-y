"""Compose native game captures; no art generation or palette conversion."""
from pathlib import Path
import shutil
from PIL import Image, ImageDraw, ImageFont

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'assets/vanguard-base-v1'
font=ImageFont.load_default(size=16)
names=['Atrium low','Trophy door','Simulator entrance']
ids=[2,5,9]
sheet=Image.new('RGB',(3*512,3*476),'#10131c')
draw=ImageDraw.Draw(sheet)
for row,(pal,name) in enumerate([('a','A · Hunter Command'),('b','B · Resistance Bunker'),('c','C · Hangar Ops')]):
    for col,i in enumerate(ids):
        frame=Image.open(ROOT/f'.captures/hub-pal-{pal}-{i:02}.png').convert('RGB')
        sheet.paste(frame.resize((512,448),Image.Resampling.NEAREST),(col*512,row*476+28))
        draw.text((col*512+8,row*476+6),name+' / '+names[col],font=font,fill='white')
sheet.save(ROOT/'docs/references/base-palette-candidates.png')
for tag in ['before','pal-a','pal-b','pal-c']:
    dest=OUT/'captures'/tag
    dest.mkdir(parents=True,exist_ok=True)
    for file in (ROOT/'.captures').glob('hub-'+tag+'-*.png'):
        shutil.copy2(file,dest/file.name)
    files=[ROOT/f'.captures/hub-{tag}-{i:02}.png' for i in range(13)]
    full=Image.new('RGB',(4*512,4*472),'#10131c')
    d=ImageDraw.Draw(full)
    for i,file in enumerate(files):
        x=(i%4)*512;y=(i//4)*472
        full.paste(Image.open(file).convert('RGB').resize((512,448),Image.Resampling.NEAREST),(x,y+24))
        d.text((x+8,y+3),file.stem,font=font,fill='white')
    full.save(OUT/(tag+'-scenes-2x.png'))
print('Saved candidate comparison, four 13-view sheets and native evidence.')

if (ROOT/'.captures/hub-production-00.png').exists():
    dest=OUT/'captures/production'
    dest.mkdir(parents=True,exist_ok=True)
    for file in (ROOT/'.captures').glob('hub-production-*.png'):
        shutil.copy2(file,dest/file.name)
    pairs=[0,2,4,8,9]
    before_after=Image.new('RGB',(1024,len(pairs)*476),'#10131c')
    d=ImageDraw.Draw(before_after)
    for row,i in enumerate(pairs):
        for col,tag in enumerate(['before','production']):
            im=Image.open(ROOT/f'.captures/hub-{tag}-{i:02}.png').convert('RGB')
            before_after.paste(im.resize((512,448),Image.Resampling.NEAREST),(col*512,row*476+28))
            d.text((col*512+8,row*476+6),('ORIGINAL' if col==0 else 'HUNTER COMMAND')+f' / view {i+1}',font=font,fill='white')
    before_after.save(ROOT/'docs/references/base-before-after.png')
    for label,files,scale,cols in [
        ('production-scenes-2x',[f'hub-production-{i:02}.png' for i in range(13)],2,4),
        ('production-details-3x',[f'hub-production-{i:02}.png' for i in [2,4,8,9,10,12]],3,3),
        ('production-menu-3x',[f'hub-production-menu-{i}.png' for i in range(9)],3,3),
        ('production-doors-3x',[f'hub-production-door-{i}.png' for i in [0,8,15]],3,3),
    ]:
        cw,ch=256*scale,224*scale+24
        composed=Image.new('RGB',(cw*cols,ch*((len(files)+cols-1)//cols)),'#10131c')
        d=ImageDraw.Draw(composed)
        for i,file in enumerate(files):
            x,y=(i%cols)*cw,(i//cols)*ch
            composed.paste(Image.open(ROOT/'.captures'/file).convert('RGB').resize((cw,224*scale),Image.Resampling.NEAREST),(x,y+24))
            d.text((x+8,y+3),file,font=font,fill='white')
        composed.save(OUT/(label+'.png'))
    print('Saved production comparisons, native captures, menus, doors and 3x details.')
