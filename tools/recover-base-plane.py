"""Recover the checkerboard-guided hangar plane; preserve its measured native grid."""
import json
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'assets/vanguard-base-hangar-v3'
source = Image.open(OUT / 'plane-coarse-source.png').convert('RGB')
pixels = np.asarray(source, dtype=float).copy()
r, g, b = pixels.transpose(2, 0, 1)
mask = ~((g > 145) & (r < 135) & (b < 135) & (g > r * 1.5) & (g > b * 1.5))
pixels[~mask] = (0, 255, 0)
ys, xs = np.where(mask)
bounds = [int(xs.min()), int(ys.min()), int(xs.max()+1), int(ys.max()+1)]
# Inspect the source before choosing this range; don't mistake a harmonic for its grid.
periods = np.arange(10, 22, .005)
spectra = []
for axis in [1, 0]:
    energy = np.abs(np.diff(pixels, axis=axis)).max(axis=2).sum(axis=1-axis)
    pos = np.arange(len(energy)) + 1
    values = np.array([(energy * np.exp(-2j*np.pi*pos/t)).sum() for t in periods])
    spectra.append((np.abs(values)/energy.sum(), values))
best = int(np.minimum(spectra[0][0], spectra[1][0]).argmax())
period = float(periods[best])
edges, fits = [], []
for axis, low, high in zip([0, 1], bounds[:2], bounds[2:]):
    score = float(spectra[axis][0][best])
    assert score >= .15, f'Unsupported square lattice on axis {axis}: {score}'
    phase = float((-np.angle(spectra[axis][1][best])*period/(2*np.pi)) % period)
    edges.append(phase + np.arange(round((low-phase)/period), round((high-phase)/period)+1)*period)
    fits.append({'period': period, 'phase': phase, 'score': score})
native = np.zeros((len(edges[1])-1, len(edges[0])-1, 4), dtype=np.uint8)
for y in range(native.shape[0]):
    for x in range(native.shape[1]):
        x0, x1 = edges[0][x:x+2]
        y0, y1 = edges[1][y:y+2]
        a, c = max(0, int(x0+period*.25)), max(0, int(y0+period*.25))
        b, d = min(source.width, int(x1-period*.25)), min(source.height, int(y1-period*.25))
        foreground = mask[c:d, a:b]
        if foreground.size and foreground.mean() >= .5:
            native[y, x, :3] = np.median(pixels[c:d, a:b][foreground], axis=0).astype(np.uint8)
            native[y, x, 3] = 255
sprite = Image.fromarray(native).crop(Image.fromarray(native).getbbox())
assert sprite.width <= 160 and sprite.height <= 64, f'Regenerate coarse art: {sprite.size}'
sprite.save(OUT / 'plane-recovered.png')

# Shared mid-layer ramps, including the crane and cargo craft. No fractional alpha.
colors = ['101b29','203044','32485b','4a6273','617b88',
          '1c303a','304b54','45636a','5b7980','102a37','285361','4a8490',
          '8b9386','80623b','ac8952','7b91a0']
keys = '0123456789abcdef'
palette = np.array([tuple(bytes.fromhex(c)) for c in colors], dtype=float)
rgba = np.asarray(sprite).copy()
# Match the background contrast budget before selecting exact material ramp entries.
rgb = rgba[:, :, :3].astype(float)*.70
distance = ((rgb[:, :, None, :] - palette[None, None, :, :])**2).sum(axis=3)
# The tail badge is warm cream; silver hull highlights must stay blue steel.
warm = (rgb[:, :, 0] > rgb[:, :, 2]*1.1) & (rgb[:, :, 0] > rgb[:, :, 1]*.95)
distance[:, :, 12:15] += (~warm[:, :, None])*1e6
index = distance.argmin(axis=2)
rgba[:, :, :3] = palette[index].astype(np.uint8)
rgba[rgba[:, :, 3] == 0] = 0
final = Image.fromarray(rgba)
final.save(OUT / 'plane-native.png')
preview = Image.new('RGBA', final.size, '#101d2d')
preview.alpha_composite(final)
preview.resize((final.width*6, final.height*6), Image.Resampling.NEAREST).save(OUT / 'plane-preview-6x.png')
rows = [''.join(keys[int(i)] if alpha else '.' for i, alpha in zip(row, arow))
        for row, arow in zip(index, rgba[:, :, 3])]
data_path = ROOT / 'src/base-art-data.ts'
data = data_path.read_text(encoding='utf-8').split('// Checkerboard-guided parked interceptor.')[0].rstrip()
data_path.write_text(data+'\n\n// Checkerboard-guided parked interceptor. Sources and recovery: assets/vanguard-base-hangar-v3.\n'
                     +'const BASE_PLANE_ROWS = [\n'+''.join(f"  '{row}',\n" for row in rows)+'];\n', encoding='utf-8')
metadata = {'sourceSize': source.size, 'sourceBounds': bounds, 'squareGridFits': fits,
            'nativeSize': final.size, 'resized': False, 'paletteKeys': keys,
            'palette': colors, 'alpha': [0, 255], 'colorValueScale': .70,
            'method': 'Shared square edge-energy fit; central-cell median, chroma removal, named-ramp quantization.'}
(OUT / 'recovery.json').write_text(json.dumps(metadata, indent=2)+'\n', encoding='utf-8')
print(json.dumps(metadata))
