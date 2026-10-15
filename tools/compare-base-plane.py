"""Archive and audit real Canvas captures of the generated hangar aircraft."""
import json
import shutil
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'assets/vanguard-base-hangar-v3'
for tag, folder in [('hangar-v3-before', 'before'), ('hangar-v3', 'after')]:
    dest = OUT / folder
    dest.mkdir(exist_ok=True)
    for file in (ROOT / '.captures').glob(f'hub-{tag}-*.png'):
        if tag == 'hangar-v3' and file.name.startswith('hub-hangar-v3-before-'):
            continue
        shutil.copy2(file, dest / file.name)

audits = {}
for name in ['sky', 'far', 'mid']:
    im = Image.open(OUT / 'after' / f'hub-hangar-v3-{name}.png').convert('RGBA')
    rgba = np.asarray(im)
    alpha = np.unique(rgba[:, :, 3]).tolist()
    colors = len(np.unique(rgba[:, :, :3][rgba[:, :, 3] == 255], axis=0))
    assert set(alpha) <= {0, 255}, f'{name}: fractional alpha'
    assert colors <= 16, f'{name}: palette budget'
    audits[name] = {'size': im.size, 'colors': colors, 'alpha': alpha}
old = np.asarray(Image.open(OUT / 'before/hub-hangar-v3-before-level.png'))
new = np.asarray(Image.open(OUT / 'after/hub-hangar-v3-level.png'))
assert np.array_equal(old, new), 'Interior or window frame changed'
audits['interiorCanvasIdentical'] = True

sheet = Image.new('RGB', (1024, 476*3), '#10131c')
draw = ImageDraw.Draw(sheet)
font = ImageFont.load_default(size=16)
for row, (i, name) in enumerate([(7, 'Hangar window'), (2, 'Atrium / lower deck'), (3, 'Atrium / raised camera')]):
    for col, tag, folder, label in [(0, 'hangar-v3-before', 'before', 'BEFORE'), (1, 'hangar-v3', 'after', 'AFTER')]:
        im = Image.open(OUT / folder / f'hub-{tag}-{i:02}.png').convert('RGB')
        sheet.paste(im.resize((512, 448), Image.Resampling.NEAREST), (col*512, row*476+28))
        draw.text((col*512+8, row*476+6), f'{label} / {name}', font=font, fill='white')
sheet.save(OUT / 'before-after.png')
(OUT / 'pixel-audit.json').write_text(json.dumps(audits, indent=2)+'\n', encoding='utf-8')
print('PASS binary alpha and 16-color layer budgets; interior/window canvas identical')
print(json.dumps(audits))
