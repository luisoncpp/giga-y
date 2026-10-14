"""Repair native wrap construction without regenerating the approved v2 material."""
import copy
import json
import shutil
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'assets/citadel-ramparts-tileset-v3'
OLD = ROOT / 'assets/citadel-ramparts-tileset-v2'
# Observed course bounds and interior joints of the recovered violet module.
COURSES = [(0, 13, 14, 39), (13, 26, 4, 49), (26, 39, 8, 58),
           (39, 52, 19, 45), (52, 64, 4, 55)]
FACE_BOUNDS = [(16, 39), (6, 23), (10, 33), (21, 45), (6, 29)]


def main():
    OUT.mkdir(exist_ok=True)
    for name in ['structure-source.png', 'structure-guide.png', 'structure-prompt.txt', 'map-baseline.json']:
        shutil.copy2(OLD / name, OUT / name)
    shutil.copy2(OLD / 'structure-manifest.json', OUT / 'recovered-v2-manifest.json')
    original = json.loads((OUT / 'recovered-v2-manifest.json').read_text())
    manifest = copy.deepcopy(original)
    stone = [list(row) for row in original['cells'][0]['rows']]
    repairs = []
    for (y0, y1, first, last), (sx0, sx1) in zip(COURSES, FACE_BOUNDS):
        # The face crosses x=63/0. Keep the real joints; discard the false crop edge.
        start, width = last + 2, 64 - (last + 2) + first
        for y in range(y0, y1 - 1):
            face = original['cells'][0]['rows'][y][sx0:sx1]
            left = min((width + 1) // 2, (len(face) + 1) // 2)
            right = min(width - left, len(face) - left)
            # Native edge strips and face clusters are blitted unchanged. Additional
            # stone mass extends the center field; short stones crop the center.
            field = face[left - 1]
            if y == y0:
                field = 'e'
            repaired = face[:left] + field * (width - left - right) + face[-right:]
            assert len(repaired) == width
            for dx, key in enumerate(repaired):
                stone[y][(start + dx) % 64] = key
        # One continuous mortar pixel owns the course boundary, including y=63/0.
        stone[y1 - 1] = ['a'] * 64
        repairs.append({'course': [y0, y1], 'wrappedFaceStart': start, 'width': width,
                        'nativeFaceSourceX': [sx0, sx1]})
    manifest['cells'][0]['rows'] = [''.join(row) for row in stone]
    # Outside the pilaster, module 1 uses exactly the repaired course pattern.
    # Its native 16px pilaster remains the generated v2 strip.
    for y in range(64):
        row = stone[y].copy()
        row[24:40] = original['cells'][1]['rows'][y][24:40]
        manifest['cells'][1]['rows'][y] = ''.join(row)
    # The cornice is a horizontal repeat only. Continue its coping and fascia
    # through the crop edge instead of closing every 64px as a separate panel.
    cornice = [list(row) for row in original['cells'][2]['rows']]
    for y in range(32):
        if y in (0, 1):
            cornice[y][63] = cornice[y][0] = 'f'
        elif 13 <= y <= 19:
            cornice[y][63] = cornice[y][0] = cornice[y][32]
        elif y in (20, 22):
            cornice[y][63] = cornice[y][0] = 'a'
    manifest['cells'][2]['rows'] = [''.join(row) for row in cornice]
    rear = [list(row) for row in original['cells'][3]['rows']]
    rear_courses = [(1, 13, 13, 52, 1, 13), (13, 26, 4, 42, 6, 20),
                    (26, 39, 10, 52, 12, 23), (39, 51, 4, 59, 6, 19),
                    (51, 64, 11, 52, 13, 23)]
    for y0, y1, first, last, sx0, sx1 in rear_courses:
        start, width = last + 2, 64 - last - 2 + first
        for y in range(y0, y1 - 1):
            face = original['cells'][3]['rows'][y][sx0:sx1]
            left = min((width + 1) // 2, (len(face) + 1) // 2)
            right = min(width - left, len(face) - left)
            field = 'p' if y == y0 else face[left - 1]
            repaired = face[:left] + field * (width - left - right) + face[-right:]
            for dx, key in enumerate(repaired):
                rear[y][(start + dx) % 64] = key
        for x in list(range(24)) + list(range(40, 64)):
            rear[y1 - 1][x] = 'm'
    manifest['cells'][3]['rows'] = [''.join(row) for row in rear]
    manifest['method'] += '; native wrap repair: complete edge-crossing stone faces using intact face edge strips, extend center mass without scaling, continuous course mortar'
    manifest['seamRepair'] = {'parent': 'recovered-v2-manifest.json', 'courses': repairs,
                              'unchanged': 'generated palettes, native dimensions, interior stone faces and pilaster strip',
                              'rearCourses': rear_courses,
                              'cornice': 'horizontal coping/fascia continuity; not a vertical-repeat material'}
    (OUT / 'structure-manifest.json').write_text(json.dumps(manifest, indent=2) + '\n')
    (OUT / 'native-data.js').write_text('window.RAMPARTS_REVIEW_DATA=' + json.dumps(manifest) + ';\n')
    atlas = Image.new('RGBA', (128, 128))
    (OUT / 'modules').mkdir(exist_ok=True)
    for cell in manifest['cells']:
        c = cell['cell']
        module = Image.new('RGBA', (64, 64))
        for y, row in enumerate(cell['rows']):
            for x, key in enumerate(row):
                color = tuple(bytes.fromhex(manifest['palette'][key][1:])) + (255,)
                module.putpixel((x, y), color)
        module.save(OUT / 'modules' / f'{c:02}.png')
        atlas.paste(module, (c % 2 * 64, c // 2 * 64))
    atlas.save(OUT / 'atlas.png')
    for scale in (4, 8):
        atlas.resize((128 * scale, 128 * scale), Image.Resampling.NEAREST).save(OUT / f'atlas-{scale}x.png')
    # Test the actual construction constraint, rather than demanding equal edge
    # colors (which would incorrectly prohibit legitimate stone facets).
    for y0, y1, first, last in COURSES:
        assert manifest['cells'][0]['rows'][y1 - 1] == 'a' * 64
        for y in range(y0 + 2, y1 - 2):
            assert stone[y][0] != 'a' and stone[y][63] != 'a', 'False vertical joint at the repeat edge'
    repeats = Image.new('RGB', (1560, 796), '#151421')
    draw = ImageDraw.Draw(repeats)
    for col, (label, folder) in enumerate([('V2 / crop boundary', OLD), ('V3 / continuous courses', OUT)]):
        draw.text((col * 780 + 8, 8), label + ' / 3x3 repeats at 4x', fill='#ead8ff')
        tile = Image.open(folder / 'modules/00.png')
        for y in range(3):
            for x in range(3):
                repeats.paste(tile.resize((256, 256), Image.Resampling.NEAREST), (col * 780 + x * 256, 24 + y * 256))
    repeats.save(OUT / 'repeat-before-after.png')
    print('Repaired five native wrap faces; preserved v2 sources and untouched proposal.')


if __name__ == '__main__':
    main()
