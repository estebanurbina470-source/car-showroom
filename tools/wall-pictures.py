# Small pictures for the page with every car (cars/), where all of them stand on one wall: each glass car at half its size, and each photograph of a cabin on its own.
#   python3 tools/wall-pictures.py glass            from pictures/works/ to pictures/works/small/, for the cars in data/cars.json
#   python3 tools/wall-pictures.py cabins <site>    from the photographs named in <site>/data/media.json to <site>/pictures/cars/in/
# The photographs are not in this repository, so neither are the pictures made from them.
import json, os, sys
from PIL import Image

here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rows = json.load(open(f'{here}/data/cars.json')); ids = [c['id'] for c in (rows if isinstance(rows, list) else rows['cars'])]
what, site = sys.argv[1], (sys.argv[2] if len(sys.argv) > 2 else here).rstrip('/')
total = 0
if what == 'glass':
    os.makedirs(f'{here}/pictures/works/small', exist_ok=True)
    for i in ids:
        a = Image.open(f'{here}/pictures/works/{i}.webp').convert('RGB'); to = f'{here}/pictures/works/small/{i}.webp'
        a.resize((a.width // 2, a.height // 2), Image.LANCZOS).save(to, quality=74, method=6); total += os.path.getsize(to)
else:
    media = json.load(open(f'{site}/data/media.json')); os.makedirs(f'{site}/pictures/cars/in', exist_ok=True)
    for i in ids:
        v = media.get(i, {}).get('views', {}); c = v.get('cabin')
        if not c: continue
        a = Image.open(f"{site}/{c.get('src') or v['src']}").convert('RGB'); half = c.get('half')
        if half is not None: a = a.crop((0, a.height // 2 * half, a.width, a.height // 2 * (half + 1)))
        h = min(a.height, round(a.width * 2 / 3)); a = a.crop((0, (a.height - h) // 2, a.width, (a.height - h) // 2 + h)); to = f'{site}/pictures/cars/in/{i}.webp'
        a.resize((1200, 800), Image.LANCZOS).save(to, quality=72, method=6); total += os.path.getsize(to)
print(what, round(total / 1024), 'KB')
