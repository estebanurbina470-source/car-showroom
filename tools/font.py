# The site's typeface: Mona Sans (SIL Open Font License 1.1, https://github.com/github/mona-sans), cut down to the weights and widths the pages use.
# 45 KB instead of 97, with no difference to be seen: the widest line of text differs by 0.4 %. The license keeps the name "Mona" for the original, so this one is called GM Sans.
#   python3 tools/font.py <Mona Sans, all weights and widths, .woff2> vendor/gm-sans/gm-sans.woff2 300 430 700 100 112 430 100
# The figures: lightest, usual and heaviest weight, narrowest and widest width (in %), then the one weight and width whose letter spacing stands for all.
# Needs fonttools and brotli.
import os
import sys
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

src, out = sys.argv[1:3]
light, usual, heavy, narrow, wide, w, s = map(float, sys.argv[3:10])
font = instancer.instantiateVariableFont(TTFont(src), {'wght': (light, usual, heavy), 'wdth': (narrow, narrow, wide)}, optimize=True)

# The space between two letters hardly changes from weight to weight. One set of it for all takes a third off the file.
font['GPOS'] = instancer.instantiateVariableFont(TTFont(src), {'wght': w, 'wdth': s})['GPOS']
gdef = font['GDEF'].table
gdef.VarStore = None
gdef.Version = 0x00010002 if getattr(gdef, 'MarkGlyphSetsDef', None) else 0x00010000
moves = dict(font['gvar'].variations.items())
for glyph in font.getGlyphOrder():
    moves.setdefault(glyph, [])
font['gvar'].variations = moves

keep = [u for u in font.getBestCmap() if u < 0x180 or 0x2000 <= u < 0x2300 or u in (0x2C6, 0x2DA, 0x2DC)]
o = subset.Options()
o.layout_features = ['kern', 'liga', 'calt', 'ccmp', 'locl', 'mark', 'mkmk', 'tnum', 'case']
o.flavor, o.hinting, o.desubroutinize, o.name_IDs, o.notdef_outline = 'woff2', False, True, ['*'], True
cut = subset.Subsetter(o)
cut.populate(unicodes=keep)
cut.subset(font)

for i in (1, 3, 4, 6, 16, 17, 21, 22, 25):
    font['name'].removeNames(nameID=i)
for i, v in ((1, 'GM Sans'), (2, 'Regular'), (3, 'GM Sans, made from Mona Sans'), (4, 'GM Sans'), (6, 'GMSans')):
    font['name'].setName(v, i, 3, 1, 0x409)
font.flavor = 'woff2'
font.save(out)
print(os.path.basename(out), os.path.getsize(out) // 1024, 'KB', [(a.axisTag, a.minValue, a.defaultValue, a.maxValue) for a in font['fvar'].axes])
