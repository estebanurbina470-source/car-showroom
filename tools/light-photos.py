# The photographs of the cars for phones and small places: pictures/cars/<id>.webp, 1100 px wide, made from the large ones in pictures/cars/big/.
# A third lighter than the ones that come with the photographs, with no difference to be seen. Most of what goes is in the transparency:
# the faint reflection under a car keeps every step, or bands would show in it, and the car's own edge gets one step in eight.
#   python3 tools/light-photos.py <site> [a folder that keeps what was made before]
# The photographs are not in this repository, so neither are the pictures made from them. Needs Pillow and numpy.
import hashlib
import io
import os
import sys

import numpy as np
from PIL import Image

site = sys.argv[1].rstrip('/')
keep = sys.argv[2] if len(sys.argv) > 2 else None
folder = f'{site}/pictures/cars'
before = after = 0
if keep:
    os.makedirs(keep, exist_ok=True)
for name in sorted(os.listdir(f'{folder}/big')):
    small, large = f'{folder}/{name}', f'{folder}/big/{name}'
    if not name.endswith('.webp') or not os.path.exists(small):
        continue
    raw = open(large, 'rb').read()
    kept = keep and f'{keep}/{hashlib.sha256(raw + b"84 own").hexdigest()[:24]}.webp'
    if kept and os.path.exists(kept):
        new = open(kept, 'rb').read()
    else:
        picture = Image.open(io.BytesIO(raw)).convert('RGBA').resize((1100, 630), Image.LANCZOS)
        now = np.asarray(Image.open(small).convert('RGBA').resize((1100, 630)), float)
        made = np.asarray(picture, float)
        seen = made[..., 3:] / 255
        if np.abs(now[..., :3] * now[..., 3:] / 255 - made[..., :3] * seen).mean() > 3:
            print(name, 'the small and the large photograph differ, left alone')
            continue
        a = np.asarray(picture.getchannel('A'), int)
        a = np.where(a < 40, a, np.where(a < 250, (a + 4) // 8 * 8, 255))
        picture.putalpha(Image.fromarray(a.astype('uint8')))
        out = io.BytesIO()
        picture.save(out, 'WEBP', quality=84, method=6, alpha_quality=100)
        new = out.getvalue()
        if kept:
            open(kept, 'wb').write(new)
    if len(new) < os.path.getsize(small):
        before += os.path.getsize(small)
        after += len(new)
        open(small, 'wb').write(new)
print('photographs for small places:', before // 1024, 'KB before,', after // 1024, 'KB now')
