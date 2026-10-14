"""Keep production captures separately from the preserved approval evidence."""
import json
import shutil
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
ART = ROOT / 'assets/citadel-ramparts-tileset-v3'
OUT = ART / 'integrated'
CAP = ROOT / '.captures'
NAMES = ['Siege field', 'Siege platforms', 'Barbican gate', 'Stake moat', 'Gate passage / checkpoint',
         'Winch hall', 'Upper wall walk', 'Open breaches', 'Tower passage', 'Bailey / checkpoint',
         'Gatehouse interior', 'Keep approach', 'Warden arena']


def main():
    (OUT / 'scenes').mkdir(parents=True, exist_ok=True)
    report = json.loads((CAP / 'ramparts-integrated-verification.json').read_text())
    assert report['mapIdentity'] and not report['browserErrors']
    assert len(report['matches']) == 13 and all(m['changedPixels'] == 0 for m in report['matches'])
    atlas = Image.open(CAP / 'ramparts-integrated-atlas.png').convert('RGBA')
    assert np.array_equal(np.array(atlas), np.array(Image.open(ART / 'atlas.png').convert('RGBA')))
    atlas.save(OUT / 'atlas.png')
    for i in range(13):
        shutil.copy2(CAP / f'ramparts-integrated-{i:02}.png', OUT / 'scenes' / f'{i:02}.png')
    sheet = Image.new('RGB', (1032, 474 * 4), '#151421')
    draw = ImageDraw.Draw(sheet)
    for row, i in enumerate([0, 5, 7, 12]):
        for col, (label, file) in enumerate([
                ('BEFORE', ART / 'scenes' / f'{i:02}-before.png'),
                ('PRODUCTION', OUT / 'scenes' / f'{i:02}.png')]):
            x, y = col * 520, row * 474
            draw.text((x + 4, y + 4), NAMES[i] + ' / ' + label, fill='#ead8ff')
            sheet.paste(Image.open(file).convert('RGB').resize((512, 448), Image.Resampling.NEAREST), (x, y + 22))
    sheet.save(OUT / 'before-after.png')
    sheet.crop((0, 0, 1032, 474)).save(OUT / 'entry-before-after.png')
    sheet.save(ROOT / 'docs/references/ramparts-integrated-before-after.png')
    Image.open(OUT / 'scenes/00.png').resize((512, 448), Image.Resampling.NEAREST).save(OUT / 'entry-2x.png')
    report['atlasMatchesApproved'] = True
    report['checks'] = ['npm run typecheck', 'npm run build', 'node tools/check-presentation.cjs',
                        'node tools/check-ramparts.cjs', 'node tools/check-ramparts-art.cjs']
    report['limits'] = ['Browser actor frames are posed fixtures; real-input combat and recovery are checked separately by check-ramparts.cjs.',
                        'Canvas stubs in the Node harness verify behavior, not pixels; pixel comparisons use the real browser renderer.']
    (OUT / 'verification.json').write_text(json.dumps(report, indent=2) + '\n')
    print('Preserved 13 production scenes; approved atlas and all non-weather scene pixels match.')


if __name__ == '__main__':
    main()
