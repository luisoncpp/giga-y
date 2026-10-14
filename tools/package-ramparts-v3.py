"""Preserve native renderer captures and compose integer-scale review evidence."""
import json
import shutil
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'assets/citadel-ramparts-tileset-v3'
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
            shutil.copy2(CAP / f'ramparts-v3-{i:02}-{side}.png', OUT / 'scenes' / f'{i:02}-{side}.png')
    for name in ['detail-bank', 'terrain-swatch', 'masonry-repeat', 'terrain-repeat']:
        shutil.copy2(CAP / f'ramparts-v3-{name}.png', OUT / f'{name}.png')
    shutil.copy2(CAP / 'ramparts-v3-verification.json', OUT / 'verification.json')

    Image.open(OUT / 'atlas.png').resize((512, 512), Image.Resampling.NEAREST).save(OUT / 'atlas-4x.png')
    Image.open(OUT / 'terrain-swatch.png').resize((768, 512), Image.Resampling.NEAREST).save(OUT / 'terrain-swatch-4x.png')
    compose(range(13), 'before-after.png')
    compose([1, 5, 7, 12], 'review-example.png')
    compose(range(13), 'candidate-scenes.png', pairs=False, columns=4)
    for n,indices in enumerate([range(0,4),range(4,8),range(8,12),[12]]):
        compose(indices,f'candidate-group-{n}.png',pairs=False,columns=2)
    # Compare the seam repair against the material direction the owner liked.
    previous = ROOT / 'assets/citadel-ramparts-tileset-v2/scenes'
    revision = Image.new('RGB',(1552,474*3),'#151421')
    rd = ImageDraw.Draw(revision)
    for row,i in enumerate([0,5,12]):
        for col,(label,scene) in enumerate([
                ('ORIGINAL',OUT/'scenes'/f'{i:02}-before.png'),
                ('V2 / BEFORE REPAIR',previous/f'{i:02}-after.png'),
                ('V3 / SEAM REPAIR',OUT/'scenes'/f'{i:02}-after.png')]):
            x,y=col*520,row*474
            rd.text((x+4,y+4),NAMES[i]+' / '+label,fill='#ead8ff')
            revision.paste(Image.open(scene).convert('RGB').resize((512,448),Image.Resampling.NEAREST),(x,y+22))
    revision.save(OUT/'original-v2-v3.png')
    revision.crop((520,0,1552,474)).save(OUT/'entry-seam-before-after.png')
    # Focus on connected wall pixels below the fascia, at exact 4x enlargement.
    closeup = Image.new('RGB', (1040, 440), '#151421')
    cd = ImageDraw.Draw(closeup)
    for col, (label, scene) in enumerate([
            ('V2 / BEFORE REPAIR', previous / '00-after.png'),
            ('V3 / SEAM REPAIR', OUT / 'scenes/00-after.png')]):
        cd.text((col * 520 + 4, 4), label + ' / actual entry wall at 4x', fill='#ead8ff')
        crop = Image.open(scene).convert('RGB').crop((64, 120, 192, 224))
        closeup.paste(crop.resize((512, 416), Image.Resampling.NEAREST), (col * 520, 24))
    closeup.save(OUT / 'wall-seam-before-after.png')
    for name in ['masonry-repeat', 'terrain-repeat']:
        im = Image.open(OUT / f'{name}.png')
        im.resize((im.width * 4, im.height * 4), Image.Resampling.NEAREST).save(OUT / f'{name}-4x.png')
    cover = Image.new('RGB', (1040, 540), '#151421')
    draw = ImageDraw.Draw(cover)
    draw.text((4, 5), 'CITADEL RAMPARTS / structural material bank at 4x', fill='#ead8ff')
    draw.text((528, 5), 'Candidate in the real renderer / siege platforms at 2x', fill='#ead8ff')
    cover.paste(Image.open(OUT / 'atlas-4x.png').convert('RGBA'), (0, 24), Image.open(OUT / 'atlas-4x.png').getchannel('A'))
    cover.paste(Image.open(OUT / 'scenes/01-after.png').convert('RGB').resize((512, 448), Image.Resampling.NEAREST), (528, 24))
    draw.text((532, 488), '4 structures / 64x64 native / 16-color budget', fill='#ead8ff')
    draw.text((532, 510), 'Review proposal / map and metadata preserved', fill='#ead8ff')
    cover.save(OUT / 'preview.png')
    image = Image.open(OUT / 'atlas.png').convert('RGBA')
    pixels = list(image.get_flattened_data())
    report = json.loads((OUT / 'verification.json').read_text())
    report['bank'] = {'nativeSize': list(image.size), 'opaqueColors': len(set(p[:3] for p in pixels if p[3])),
                      'alphaValues': sorted(set(p[3] for p in pixels)), 'transparentPixels': sum(p[3] == 0 for p in pixels),
                      'moduleCount': 4, 'moduleSize': [64, 64]}
    report['limits'] = ['Actor scenes are posed fixtures, not a candidate-art combat playthrough.',
                        'Generated bank is not an exhaustive autotile bank.',
                        'Spikes, machinery, actors, background and parallax use existing production art.']
    import numpy as np
    measurements=[]
    for i in range(13):
        before=np.array(Image.open(OUT/'scenes'/f'{i:02}-before.png').convert('RGB'))
        v1=np.array(Image.open(previous/f'{i:02}-after.png').convert('RGB'))
        v2=np.array(Image.open(OUT/'scenes'/f'{i:02}-after.png').convert('RGB'))
        measurements.append({'scene':NAMES[i],
            'previousV2ChangedPixelsPercent':round(float(np.any(before!=v1,axis=2).mean()*100),2),
            'repairedV3ChangedPixelsPercent':round(float(np.any(before!=v2,axis=2).mean()*100),2)})
    report['sameCameraPixelDifferences']=measurements
    swatch=Image.open(OUT/'terrain-swatch.png').convert('RGBA')
    report['swatchAlphaValues']=sorted(set(p[3] for p in swatch.get_flattened_data()))
    manifest = json.loads((OUT / 'structure-manifest.json').read_text())
    report['repeatChecks'] = {'foregroundMortarRows': [12, 25, 38, 51, 63],
        'nativeConstructionAssertions': 'passed in repair-ramparts-seams.py',
        'rendererFixtures': ['masonry-repeat.png', 'terrain-repeat.png'],
        'visualReview': '3x3 native repeats and actual entry-wall closeup at integer 4x'}
    # Exact palette and binary-alpha constraints apply to native renderer swatches.
    allowed = {tuple(bytes.fromhex(c[1:])) for c in manifest['palette'].values()}
    for name in ['atlas', 'terrain-swatch', 'masonry-repeat', 'terrain-repeat']:
        im = Image.open(OUT / f'{name}.png').convert('RGBA')
        pp = list(im.get_flattened_data())
        assert {p[3] for p in pp} <= {0, 255}
        assert {p[:3] for p in pp if p[3]} <= allowed
    (OUT / 'verification.json').write_text(json.dumps(report, indent=2) + '\n')
    print(json.dumps(report['bank']))
    print('Packaged 13 original/candidate pairs at 1x, 2x comparison sheets and native bank/swatch.')


if __name__ == '__main__':
    main()


