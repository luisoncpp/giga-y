"""Preserve native renderer captures and compose integer-scale review evidence."""
import json
import shutil
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'assets/citadel-ramparts-tileset-v1'
CAP = ROOT / '.captures'
NAMES = ['Siege field', 'Siege platforms', 'Barbican gate', 'Stake moat', 'Gate passage / checkpoint',
         'Winch hall', 'Upper wall walk', 'Open breaches', 'Tower passage', 'Bailey / checkpoint',
         'Gatehouse interior', 'Keep approach', 'Warden arena']


def compose(indices, filename, pairs=True, columns=2):
    count = len(indices) * (2 if pairs else 1)
    width, height = 512, 474
    sheet = Image.new('RGB', (columns * width + (columns - 1) * 8, ((count + columns - 1) // columns) * height), '#151421')
    draw = ImageDraw.Draw(sheet)
    n = 0
    for i in indices:
        for side in (['before', 'after'] if pairs else ['after']):
            x, y = n % columns * (width + 8), n // columns * height
            native = Image.open(OUT / 'scenes' / f'{i:02}-{side}.png').convert('RGB')
            if native.size != (256, 224):
                raise ValueError('Scene is not the native logical canvas')
            draw.text((x + 4, y + 4), NAMES[i] + ' / ' + ('ORIGINAL' if side == 'before' else 'CANDIDATE'), fill='#ead8ff')
            sheet.paste(native.resize((512, 448), Image.Resampling.NEAREST), (x, y + 22))
            n += 1
    sheet.save(OUT / filename)


def main():
    (OUT / 'scenes').mkdir(exist_ok=True)
    for i in range(13):
        for side in ['before', 'after']:
            shutil.copy2(CAP / f'ramparts-v1-{i:02}-{side}.png', OUT / 'scenes' / f'{i:02}-{side}.png')
    for name in ['detail-bank', 'terrain-swatch']:
        shutil.copy2(CAP / f'ramparts-v1-{name}.png', OUT / f'{name}.png')
    shutil.copy2(CAP / 'ramparts-v1-verification.json', OUT / 'verification.json')
    shutil.copy2(OUT / 'bank-native.png', OUT / 'atlas.png')
    Image.open(OUT / 'atlas.png').resize((512, 512), Image.Resampling.NEAREST).save(OUT / 'atlas-4x.png')
    Image.open(OUT / 'terrain-swatch.png').resize((768, 512), Image.Resampling.NEAREST).save(OUT / 'terrain-swatch-4x.png')
    compose(range(13), 'before-after.png')
    compose([1, 5, 7, 12], 'review-example.png')
    compose(range(13), 'candidate-scenes.png', pairs=False, columns=4)
    cover = Image.new('RGB', (1040, 540), '#151421')
    draw = ImageDraw.Draw(cover)
    draw.text((4, 5), 'CITADEL RAMPARTS / native detail bank at 4x', fill='#ead8ff')
    draw.text((528, 5), 'Candidate in the real renderer / siege platforms at 2x', fill='#ead8ff')
    cover.paste(Image.open(OUT / 'atlas-4x.png').convert('RGBA'), (0, 24), Image.open(OUT / 'atlas-4x.png').getchannel('A'))
    cover.paste(Image.open(OUT / 'scenes/01-after.png').convert('RGB').resize((512, 448), Image.Resampling.NEAREST), (528, 24))
    draw.text((532, 488), '16 modules / 32x32 native / 16 colors / binary alpha', fill='#ead8ff')
    draw.text((532, 510), 'Review proposal / map and metadata preserved', fill='#ead8ff')
    cover.save(OUT / 'preview.png')
    image = Image.open(OUT / 'bank-native.png').convert('RGBA')
    pixels = list(image.get_flattened_data())
    report = json.loads((OUT / 'verification.json').read_text())
    report['bank'] = {'nativeSize': list(image.size), 'opaqueColors': len(set(p[:3] for p in pixels if p[3])),
                      'alphaValues': sorted(set(p[3] for p in pixels)), 'transparentPixels': sum(p[3] == 0 for p in pixels),
                      'moduleCount': 16, 'moduleSize': [32, 32]}
    report['limits'] = ['Actor scenes are posed fixtures, not a candidate-art combat playthrough.',
                        'Generated bank is not an exhaustive autotile bank.',
                        'Spikes, machinery, actors, background and parallax use existing production art.']
    (OUT / 'verification.json').write_text(json.dumps(report, indent=2) + '\n')
    print(json.dumps(report['bank']))
    print('Packaged 13 original/candidate pairs at 1x, 2x comparison sheets and native bank/swatch.')


if __name__ == '__main__':
    main()
