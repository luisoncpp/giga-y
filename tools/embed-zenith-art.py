"""Embed recovered Zenith pixels for synchronous classic-script loading."""
from pathlib import Path
import json
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'assets/zenith-fortress-preview-v2'
chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz+/'
source = "'use strict';\n// Recovered ImageGen pixels; synchronous, offline, native-scale stage art.\n"
terrain_ramps = json.loads((OUT/'manifest.json').read_text(encoding='utf-8'))['ramps']
background = json.loads((OUT/'background-manifest.json').read_text(encoding='utf-8'))
bindings = {}
for label, ramp in terrain_ramps.items():
    for i, color in enumerate(ramp):
        bindings[color] = 'ZENITH_'+label.upper()+'['+str(i)+']'
for label, ramp in zip(['PLANET','FAR','MID','HAZE'], background['ramps']):
    for i, color in enumerate(ramp):
        bindings[color] = 'ZENITH_'+label+'['+str(i)+']'
for i, color in enumerate(background['ports']):
    bindings[color] = 'ZENITH_PORT['+str(i)+']'
for name, filename in [('ATLAS','atlas.png'), ('BACKGROUND','background-atlas.png')]:
    im = Image.open(OUT / filename).convert('RGBA')
    assert im.size == (128,128)
    assert all(p[3] in (0,255) for p in im.get_flattened_data())
    colors = sorted({p[:3] for p in im.get_flattened_data() if p[3]})
    assert len(colors) <= len(chars)
    keys = {rgb:chars[i] for i,rgb in enumerate(colors)}
    palette = {keys[rgb]:'#%02x%02x%02x'%rgb for rgb in colors}
    rows = [''.join(keys[im.getpixel((x,y))[:3]] if im.getpixel((x,y))[3] else '.' for x in range(128)) for y in range(128)]
    source += 'const ZENITH_'+name+'_PALETTE: Record<string,string> = {\n'+',\n'.join('  '+json.dumps(k)+': '+bindings[v] for k,v in palette.items())+'\n};\n'
    source += 'const ZENITH_'+name+'_ROWS: string[] = '+json.dumps(rows,indent=2)+';\n'
    print(f'{name}: embedded {len(colors)} colors and 128x128 pixels.')
(ROOT / 'src/zenith-art-data.ts').write_text(source,encoding='utf-8')
