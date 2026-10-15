"""Recover the inspected four-cell headquarters detail bank; no image generation here."""
import json
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'assets/vanguard-base-v1'
source = Image.open(OUT / 'source.png').convert('RGB')
# Inspected seams: x/y 627. The model returned 1254, with finer mixels than the guide.
# Area-majority recovery deliberately limits each module to the requested 32px role.
colors = ['0a1024', '121c3c', '1a2a56', '22386c', '2e4a86',
          '262c3e', '3a4258', '525c76', '727e9a']
keys = '01234abcd'
pal = np.array([tuple(bytes.fromhex(c)) for c in colors], dtype=np.int32)
src = np.asarray(source, dtype=np.int32)
indexed = np.zeros((64, 64), dtype=np.uint8)
bounds = []
for cell in range(4):
    ox, oy = (cell % 2) * 627, (cell // 2) * 627
    bounds.append([ox, oy, 627, 627])
    for y in range(32):
        for x in range(32):
            patch = src[oy + round(y*627/32):oy + round((y+1)*627/32),
                        ox + round(x*627/32):ox + round((x+1)*627/32)]
            dist = ((patch[:, :, None, :] - pal[None, None, :, :]) ** 2).sum(axis=3)
            idx = np.bincount(dist.argmin(axis=2).ravel(), minlength=len(pal)).argmax()
            indexed[(cell//2)*32+y, (cell%2)*32+x] = idx
native = Image.fromarray(pal[indexed].astype(np.uint8))
native.save(OUT / 'atlas.png')
native.resize((512, 512), Image.Resampling.NEAREST).save(OUT / 'atlas-8x.png')
rows = [''.join(keys[i] for i in row) for row in indexed]
(ROOT / 'src/base-art-data.ts').write_text(
    "'use strict';\n// Recovered opaque 32px modules; source, guide and majority-vote recipe in assets/vanguard-base-v1.\n"
    + 'const BASE_DETAIL_ROWS = [\n' + ''.join(f"  '{row}',\n" for row in rows) + '];\n', encoding='utf-8')
(OUT / 'recovery.json').write_text(json.dumps({
    'sourceSize': source.size, 'cellBounds': bounds, 'nativeModuleSize': [32,32],
    'keys': keys, 'palette': colors, 'alpha': 'opaque 255; no chroma',
    'method': 'sRGB nearest allowed color per source sample, area-majority per destination cell; ties use first palette key',
    'limitations': 'Source contains mixels and drift; recovery is role-constrained, not proof of an exact generated native lattice. Runtime uses only central 20px hardware insets remapped to subdued wall shades; native construction owns all seams.'
}, indent=2), encoding='utf-8')
print('Recovered four 32x32 modules from', source.size)
