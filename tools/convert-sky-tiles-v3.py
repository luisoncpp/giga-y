"""Convert the retained ImageGen sheet into native 32px detail modules.

Usage: python tools/convert-sky-tiles-v3.py [source.png]
The runtime performs the final ramp remap and structural composition in
src/wind-art.ts; this sheet is a detail bank, not a complete terrain stamp.
"""
from pathlib import Path
import sys

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'assets/sky-turbine-v3'


def convert(source: Path) -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    im = Image.open(source).convert('RGBA')
    atlas = np.zeros((128, 128, 4), np.uint8)
    for row in range(4):
        strip = im.crop((0, round(im.height * row / 4), im.width,
                         round(im.height * (row + 1) / 4)))
        quant = strip.convert('RGB').quantize(colors=16, dither=Image.Dither.NONE)
        indices = np.asarray(quant)
        palette = np.asarray(quant.getpalette(), np.uint8).reshape(-1, 3)
        alpha = np.asarray(strip.getchannel('A')) >= 128
        xx = np.linspace(0, strip.width, 129).round().astype(int)
        yy = np.linspace(0, strip.height, 33).round().astype(int)
        for y in range(32):
            for x in range(128):
                region = np.s_[yy[y]:yy[y + 1], xx[x]:xx[x + 1]]
                mask = alpha[region]
                if mask.mean() < .5:
                    continue
                key = np.bincount(indices[region][mask], minlength=16).argmax()
                atlas[row * 32 + y, x, :3] = palette[key]
                atlas[row * 32 + y, x, 3] = 255
    result = Image.fromarray(atlas)
    result.save(OUT / 'atlas.png')
    result.resize((1024, 1024), Image.Resampling.NEAREST).save(OUT / 'atlas-8x.png')
    print(f'Converted {im.size} source to {result.size} detail bank.')


if __name__ == '__main__':
    convert(Path(sys.argv[1]) if len(sys.argv) > 1 else OUT / 'source.png')
