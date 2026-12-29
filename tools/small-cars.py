# Every car in one small picture, for the places that show many at once: pictures/cars/small.webp, six in a row, in the order of data/cars.json.
# data/small.json says how the picture is cut, where each car's nose and tail are in its own large picture, as a share of the width,
# and where its roof and tires are, as a share of the height (`tall`).
# Coming cars with a photo of their own (data/launches.json) are measured too, for their page.
# `dash` says where the dashboard begins in a photo of the cabin (data/media.json), as a share of that photo's height.
# `back` says where the car stands in the photo from behind: left, right, roof and tires, as shares of that photo.
# Usage: python3 tools/small-cars.py [site folder]   (needs Pillow; run it again after a car picture changes)
import json
import math
import sys
from pathlib import Path
from PIL import Image, ImageChops

top = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent
cars = [c['id'] for c in json.loads((top / 'data/cars.json').read_text())]
# The same cut for every car, so they keep one scale: all of them stand inside it.
CUT, W, COLS = (50, 84, 920, 500), 300, 6
H = round(W * (CUT[3] - CUT[1]) / (CUT[2] - CUT[0]))
rows = math.ceil(len(cars) / COLS)
sheet, ends, tall = Image.new('RGBA', (W * COLS, H * rows)), {}, {}
# Under the tires the reflection fades to nothing, so no cell shows a trace of the one above it.
tires, fade = round((464 - CUT[1]) / (CUT[3] - CUT[1]) * H), Image.new('L', (W, H), 255)
for y in range(tires, H):
    fade.paste(max(0, round(255 * (1 - (y - tires) / (H - 3 - tires)))), (0, y, W, y + 1))
fade.paste(0, (0, 0, W, 1))


def dash(photo):
    # Sought from the middle up to the first calm rows, the windshield, so that a mirror hanging at the top doesn't count.
    p = photo.convert('L').resize((300, 200), Image.BOX)
    edges = ImageChops.lighter(ImageChops.difference(p, ImageChops.offset(p, 0, 1)), ImageChops.difference(p, ImageChops.offset(p, 1, 0)))
    rows = list(edges.point(lambda v: 255 if v > 5 else 0).crop((75, 0, 216, 200)).resize((1, 200), Image.BOX).tobytes())
    return next((y / 200 for y in range(110, 4, -1) if sum(rows[y - 4:y + 1]) / 5 < 13), None)


coming = [l['id'] for l in json.loads((top / 'data/launches.json').read_text())['launches'] if (top / f"pictures/cars/{l['id']}.webp").exists()]
for i, name in enumerate(cars + coming):
    car = Image.open(top / f'pictures/cars/{name}.webp').convert('RGBA')
    solid = car.getchannel('A').point(lambda a: 255 if a > 200 else 0).getbbox()
    ends[name] = [round(solid[0] / car.width, 3), round(solid[2] / car.width, 3)]
    tall[name] = [round(solid[1] / car.height, 3), round(solid[3] / car.height, 3)]
    if i >= len(cars):
        continue
    # A car that stands higher in its photo than the cut is drawn a little smaller, from the ground up, so that its roof stays on.
    fit = min(1, (solid[3] - CUT[1] - 2) / (solid[3] - solid[1]))
    if fit < 1:
        less = car.resize((round(car.width * fit), round(car.height * fit)), Image.LANCZOS)
        car = Image.new('RGBA', car.size)
        car.paste(less, (round((solid[0] + solid[2]) / 2 * (1 - fit)), round(solid[3] * (1 - fit))))
    cell = car.crop(CUT).resize((W, H), Image.LANCZOS)
    cell.putalpha(ImageChops.multiply(cell.getchannel('A'), fade))
    sheet.paste(cell, (i % COLS * W, i // COLS * H))
inside, back = {}, {}
for name, m in json.loads((top / 'data/media.json').read_text()).items():
    views = m.get('views') or {} if isinstance(m, dict) else {}
    if not views.get('src') or not (top / views['src']).exists():
        continue
    if views.get('back', {}).get('cut'):
        photo, half = Image.open(top / views['src']).convert('RGBA').getchannel('A'), views['back'].get('half')
        if half is not None:
            photo = photo.crop((0, photo.height // 2 * half, photo.width, photo.height // 2 * (half + 1)))
        # Smaller first, so that a stray dot or an antenna doesn't count
        box = photo.resize((400, round(400 * photo.height / photo.width)), Image.BOX).point(lambda a: 255 if a > 226 else 0).getbbox()
        back[name] = [round(v, 3) for v in (box[0] / 400, box[2] / 400, box[1] / (400 * photo.height / photo.width), box[3] / (400 * photo.height / photo.width))]
    if not views.get('cabin'):
        continue
    photo, half = Image.open(top / views['src']).convert('RGB'), views['cabin'].get('half')
    if half is not None:
        photo = photo.crop((0, photo.height // 2 * half, photo.width, photo.height // 2 * (half + 1)))
    if (y := dash(photo)) is not None:
        inside[name] = y
sheet.save(top / 'pictures/cars/small.webp', quality=82, method=6)
(top / 'data/small.json').write_text(json.dumps({'cols': COLS, 'rows': rows, 'cars': ends, 'tall': tall, 'dash': inside, 'back': back}, separators=(',', ':')) + '\n')
print(len(cars), 'cars', sheet.size, round((top / 'pictures/cars/small.webp').stat().st_size / 1024), 'KB')
