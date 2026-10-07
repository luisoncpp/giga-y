"""Mechanical import of the ImageGen atlas into the game's logical pixel grid.

Usage: python tools/convert-sky-tiles.py <generated-image.png>
Keeps source, crops the observed cell boundaries, snaps alpha and quantizes each
material group to sixteen colors. Does not synthesize or repaint the artwork.
"""
from pathlib import Path
import json
import re
import shutil
import sys
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'assets' / 'sky-turbine-v1'
OUT.mkdir(parents=True, exist_ok=True)
source = Path(sys.argv[1])
if source.resolve() != (OUT / 'source.png').resolve():
    shutil.copyfile(source, OUT / 'source.png')
im = Image.open(source).convert('RGBA')
assert im.size == (1254, 1254), 'Crop boundaries belong to the v1 generated image'
xs, ys = [0, 313, 628, 942, 1254], [0, 296, 603, 911, 1254]
atlas = Image.new('RGBA', (256, 256))
for row in range(4):
    strip = Image.new('RGBA', (256, 64))
    for col in range(4):
        box = (xs[col] + 2, ys[row] + 2, xs[col+1] - 2, ys[row+1] - 2)
        if (row, col) == (0, 2):
            box = (630, 98, 940, 294)  # remove the air above the tread
        cell = im.crop(box).resize((64, 64), Image.Resampling.NEAREST)
        strip.paste(cell, (col*64, 0))
    alpha = strip.getchannel('A').point(lambda a: 255 if a >= 128 else 0)
    rgb = strip.convert('RGB').quantize(colors=16, method=Image.Quantize.MEDIANCUT,
                                      dither=Image.Dither.NONE).convert('RGBA')
    rgb.putalpha(alpha)
    atlas.paste(rgb, (0, row*64))
atlas.save(OUT / 'atlas.png')
atlas.resize((1024, 1024), Image.Resampling.NEAREST).save(OUT / 'atlas-4x.png')
# The open girder's top is at y380 in the source, not the cell boundary.
girder = im.crop((2, 380, 311, 531)).resize((64, 16), Image.Resampling.NEAREST)
alpha = girder.getchannel('A').point(lambda a: 255 if a >= 128 else 0)
girder = girder.convert('RGB').quantize(colors=16, dither=Image.Dither.NONE).convert('RGBA')
girder.putalpha(alpha)
girder.save(OUT / 'girder.png')
tiles = OUT / 'tiles'
tiles.mkdir(exist_ok=True)
for y in range(16):
    for x in range(16):
        atlas.crop((x*16, y*16, x*16+16, y*16+16)).save(tiles / f'{y:02d}-{x:02d}.png')
# Use the plan's published geometry, without implementing any planned mechanics.
plan = (ROOT / 'docs/plans/campaign-redesign/stages/05-sky-turbine-redesign.md').read_text(encoding='utf-8')
bands = []
for band in re.findall(r'cols \d+-\d+\n(.*?)(?=\ncols |\n```)', plan, re.S):
    rows = re.findall(r'^\s*(\d+)  ([^\s]+)\s*$', band, re.M)
    if len(rows) == 42:
        assert [int(n) for n, _ in rows] == list(range(42))
        assert all(len(s) == 64 for _, s in rows)
        bands.append([s for _, s in rows])
assert len(bands) == 5
rows = [''.join(band[y] for band in bands) for y in range(42)]
rows = [''.join(c if c in '#=^D' else '.' for c in row) for row in rows]
(OUT / 'preview-map.json').write_text(json.dumps(rows), encoding='utf-8')
print('Saved 256x256 logical atlas, 256 16px cells, open girder strip and 320x42 preview geometry.')
