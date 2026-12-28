# The answers of "Help me choose" as small photographs, two in a row: who rides along (who.webp) and what the car has to handle (use.webp).
# Cut from the site's own scene pictures, which were made with AI and are not in this repository. Usage: python3 tools/scene-answers.py <site folder>
import sys
from PIL import Image

AT = sys.argv[1].rstrip('/') + '/pictures/scenes/'
# Scene, then left edge, top edge and width as shares of the picture. The order is the order of the answers in js/help.js.
WHO = [('first-car', .24, .03, .62), ('families', .22, .18, .62), ('three-kids', .10, .22, .74), ('taxi-and-ride-share', .02, .06, .80)]
USE = [('long-commutes', .12, .40, .80), ('city-parking', .28, .30, .60), ('snow-and-dirt-roads', .20, .42, .66), ('towing', .16, .33, .62), ('three-kids', .04, .715, .42), ('tall-drivers', .30, .13, .50)]


def sheet(cuts, w, h, name):
    out = Image.new('RGB', (w * 2, h * ((len(cuts) + 1) // 2)))
    for k, (scene, x, y, s) in enumerate(cuts):
        im = Image.open(f'{AT}{scene}-2400.webp').convert('RGB')
        cw = s * im.width
        ch = cw * h / w
        x0, y0 = x * im.width, min(y * im.height, im.height - ch)
        out.paste(im.resize((w, h), Image.LANCZOS, (x0, y0, x0 + cw, y0 + ch)), (k % 2 * w, k // 2 * h))
    out.save(f'{AT}{name}.webp', quality=80, method=6)
    print(name, out.size)


sheet(WHO, 640, 428, 'who')
sheet(USE, 640, 248, 'use')
