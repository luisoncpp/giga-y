"""Recover the review-only Ramparts banks by area-majority named-palette voting."""
import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'assets/citadel-ramparts-tileset-v1'
RAMPS = {
    'armor': ['#140a22', '#28153e', '#392052', '#503074', '#7950a0', '#b28cda', '#ead8ff'],
    'bronze': ['#241824', '#503132', '#865038', '#bb8050', '#e6bb78'],
    'rear': ['#0b1020', '#19213a', '#293452', '#435373'],
}
KEYS = {'armor': 'abcdefg', 'bronze': 'hijkl', 'rear': 'mnop'}
PALETTE = {key: color for ramp in RAMPS for key, color in zip(KEYS[ramp], RAMPS[ramp])}


def recover(kind):
    source = Image.open(OUT / f'{kind}-source.png').convert('RGBA')
    columns = 2 if kind == 'anchor' else 4
    native = Image.new('RGBA', (columns * 32, columns * 32))
    cells = []
    for cell in range(columns * columns):
        cx, cy = cell % columns, cell // columns
        # Inspected dark separator runs: generator returned 1254px and shifted the last row.
        xs = [0, 627, 1254] if kind == 'anchor' else [0, 316, 629, 943, 1254]
        ys = [0, 627, 1254] if kind == 'anchor' else [0, 316, 629, 932, 1254]
        if source.size != (1254, 1254):
            raise ValueError('New source size needs a fresh cell-boundary inspection')
        bounds = [xs[cx], ys[cy], xs[cx + 1], ys[cy + 1]]
        ramps = ['rear'] if kind == 'bank' and cell >= 12 else ['armor', 'bronze']
        keys = ''.join(KEYS[r] for r in ramps)
        colors = np.array([tuple(bytes.fromhex(PALETTE[k][1:])) for k in keys], dtype=np.int32)
        rgba = np.array(source.crop(bounds))
        rgb = rgba[:, :, :3].astype(np.int32)
        classified = ((rgb[:, :, None, :] - colors) ** 2).sum(axis=3).argmin(axis=2)
        # Only the open-truss row may contain transparent holes; key cyan absent from all ramps.
        transparent = (rgba[:, :, 3] < 128)
        if kind == 'bank' and 8 <= cell < 12:
            transparent |= (rgb[:, :, 0] < 80) & (rgb[:, :, 1] > 190) & (rgb[:, :, 2] > 190)
        rows = []
        for y in range(32):
            row = ''
            y0, y1 = round(y * rgba.shape[0] / 32), round((y + 1) * rgba.shape[0] / 32)
            for x in range(32):
                x0, x1 = round(x * rgba.shape[1] / 32), round((x + 1) * rgba.shape[1] / 32)
                mask = transparent[y0:y1, x0:x1]
                if mask.mean() >= .5 and kind == 'bank' and 8 <= cell < 12:
                    key, color = '.', (0, 0, 0, 0)
                else:
                    votes = classified[y0:y1, x0:x1][~mask]
                    if not votes.size:
                        votes = classified[y0:y1, x0:x1].ravel()
                    index = int(np.bincount(votes, minlength=len(keys)).argmax())
                    key, color = keys[index], tuple(int(c) for c in colors[index]) + (255,)
                native.putpixel((cx * 32 + x, cy * 32 + y), color)
                row += key
            rows.append(row)
        cells.append({'cell': cell, 'bounds': bounds, 'native': [32, 32], 'ramps': ramps, 'rows': rows})
    native.save(OUT / f'{kind}-native.png')
    native.resize((native.width * 8, native.height * 8), Image.Resampling.NEAREST).save(OUT / f'{kind}-8x.png')
    manifest = {'source': f'{kind}-source.png', 'observedSize': list(source.size), 'nativeSize': list(native.size),
                'method': 'nearest named RGB palette per source sample, area-majority vote per inspected native square; stable palette-order ties',
                'alpha': '0/255; cyan or source alpha keyed only in open-truss cells 8..11', 'ramps': RAMPS, 'palette': PALETTE, 'cells': cells}
    (OUT / f'{kind}-manifest.json').write_text(json.dumps(manifest, indent=2) + '\n', encoding='utf-8')
    if kind == 'bank':
        (OUT / 'native-data.js').write_text('window.RAMPARTS_REVIEW_DATA=' + json.dumps(manifest) + ';\n', encoding='utf-8')
        (OUT / 'modules').mkdir(exist_ok=True)
        for cell in cells:
            x, y = cell['cell'] % 4 * 32, cell['cell'] // 4 * 32
            native.crop((x, y, x + 32, y + 32)).save(OUT / 'modules' / f"{cell['cell']:02}.png")
    print(f'{kind}: {source.size} -> {native.size}; {len(cells)} cells; exact named colors, binary alpha')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('kind', choices=['anchor', 'bank'])
    recover(parser.parse_args().kind)
