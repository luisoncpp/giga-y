"""Tile .captures/<prefix>-*.png into one integer-scaled sheet for art review.

Usage: python tools/contact-sheet.py <prefix> [scale] [columns]
Writes .captures/<prefix>-sheet.png (nearest-neighbour scaling, labelled by index).
"""
import glob
import os
import sys

from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
prefix = sys.argv[1]
scale = int(sys.argv[2]) if len(sys.argv) > 2 else 2
cols = int(sys.argv[3]) if len(sys.argv) > 3 else 3
paths = sorted(p for p in glob.glob(os.path.join(ROOT, '.captures', prefix + '-*.png')) if not p.endswith('-sheet.png'))
if not paths:
    sys.exit('no captures for ' + prefix)
imgs = [Image.open(p).convert('RGB') for p in paths]
w, h = imgs[0].width * scale, imgs[0].height * scale
gap = 4
rows = (len(imgs) + cols - 1) // cols
sheet = Image.new('RGB', (cols * (w + gap) - gap, rows * (h + gap) - gap), (40, 40, 48))
draw = ImageDraw.Draw(sheet)
for i, im in enumerate(imgs):
    x, y = (i % cols) * (w + gap), (i // cols) * (h + gap)
    sheet.paste(im.resize((w, h), Image.NEAREST), (x, y))
    draw.rectangle([x, y, x + 18, y + 12], fill=(0, 0, 0))
    draw.text((x + 3, y + 1), str(i), fill=(255, 255, 0))
sheet.save(os.path.join(ROOT, '.captures', prefix + '-sheet.png'))
print('sheet', sheet.size, len(imgs), 'views')
