from pathlib import Path
from PIL import Image
import json

root = Path(__file__).resolve().parent.parent
im = Image.open(root / 'assets/sky-turbine-v3/atlas.png').convert('RGBA')
chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz+/'
colors = sorted({p[:3] for p in im.getdata() if p[3]})
assert len(colors) <= len(chars)
assert im.size == (128, 128)
assert all(p[3] in (0, 255) for p in im.getdata())
keys = {rgb: chars[i] for i, rgb in enumerate(colors)}
palette = {keys[rgb]: '#%02x%02x%02x' % rgb for rgb in colors}
rows = [''.join(keys[im.getpixel((x, y))[:3]] if im.getpixel((x, y))[3] else '.'
                for x in range(128)) for y in range(128)]
source = "'use strict';\n// Native ImageGen detail bank from assets/sky-turbine-v3/atlas.png.\n// Embedded for synchronous, offline classic-script stage loading; dot is transparent.\n"
source += 'const WIND_ATLAS_PALETTE: Record<string,string> = ' + json.dumps(palette, indent=2) + ';\n'
source += 'const WIND_ATLAS_ROWS: string[] = ' + json.dumps(rows, indent=2) + ';\n'
(root / 'src/wind-art-data.ts').write_text(source, encoding='utf-8')
print(f'Embedded 128x128 raster, {len(colors)} source colors; no resampling.')
