"""Recover the chessboard-guided proposal into native, palette-locked modules.

Review assets only; this does not change production source or generated js/.
python tools/convert-zenith-preview.py
"""
from pathlib import Path
import json
import numpy as np
from PIL import Image

OUT = Path(__file__).resolve().parent.parent / 'assets/zenith-fortress-preview-v2'
RAMPS = {
    'steel': ['#100c1a', '#292038', '#3a304c', '#504260', '#706080', '#a090b4', '#e0d0f0'],
    'truss': ['#11141f', '#303645', '#515b70', '#8894a5', '#d6dae0'],
    'wall': ['#0a101c', '#151b2b', '#222b3d', '#354158'],
    'lamp': ['#14392d', '#28664a', '#4cbe7b'],
}
source = Image.open(OUT / 'source.png').convert('RGB')
data = np.asarray(source).astype(np.int32)
atlas = np.zeros((128, 128, 4), dtype=np.uint8)
for row in range(4):
    for col in range(4):
        names = (['wall'] if row == 3 else ['steel', 'truss'] if row == 2 else ['steel'])
        if (row, col) in [(0,3), (3,2)]:
            names = names + ['lamp']
        colors = [c for name in names for c in RAMPS[name]]
        palette = np.array([tuple(bytes.fromhex(c[1:])) for c in colors], dtype=np.int32)
        # The recovered cell bounds were visually checked against the source's
        # four continuous rows/columns. Sampling uses area votes, not a soft resize.
        xx = np.linspace(round(col * source.width / 4), round((col + 1) * source.width / 4), 33).round().astype(int)
        yy = np.linspace(round(row * source.height / 4), round((row + 1) * source.height / 4), 33).round().astype(int)
        for y in range(32):
            for x in range(32):
                patch = data[yy[y]:yy[y+1], xx[x]:xx[x+1]].reshape(-1, 3)
                chroma = (patch[:, 0] > 180) & (patch[:, 1] < 85) & (patch[:, 2] > 180)
                if row == 2 and col < 3 and chroma.mean() > .5:
                    continue
                patch = patch[~chroma]
                if not len(patch):
                    continue
                nearest = ((patch[:, None, :] - palette[None, :, :]) ** 2).sum(2).argmin(1)
                key = np.bincount(nearest, minlength=len(palette)).argmax()
                atlas[row*32+y, col*32+x] = [*palette[key], 255]
im = Image.fromarray(atlas)
im.save(OUT / 'atlas.png')
im.resize((1024, 1024), Image.Resampling.NEAREST).save(OUT / 'atlas-8x.png')
manifest = {'status': 'integrated; terrain and rear walls approved 2026-10-07', 'sourceSize': list(source.size),
            'nativeSize': [128,128], 'moduleSize': [32,32], 'gameTileSize': [16,16],
            'layout': [4,4], 'ramps': RAMPS, 'alpha': 'binary; keyed magenta only in truss holes',
            'method': 'area-majority vote against named ramps per cell; no interpolated resizing',
            'moduleRoles': ['plain armor','louvre','hatch','conduit','deck','course','underside','column',
                            'truss left','truss middle','truss right','hardware frame',
                            'rear plain','rear grille','rear conduit','rear column']}
(OUT / 'manifest.json').write_text(json.dumps(manifest, indent=2) + '\n', encoding='utf-8')
assert set(np.unique(atlas[:,:,3])) <= {0,255}
assert not np.any((atlas[:,:,0] > 180) & (atlas[:,:,1] < 85) & (atlas[:,:,2] > 180) & (atlas[:,:,3] > 0))
print(f'Recovered {source.size} -> {im.size}; binary alpha; {len(np.unique(atlas[:,:,:3].reshape(-1,3),axis=0))} RGB colors.')
