# Joins the <piece>-solid.json files of pack.py into vantage2-solid.js, which the level stops people and shots with.
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
def metres(size, *boxes): return [[round(v / s, 3) for v, s in zip(b, size * 2)] for b in boxes]
S = {k: json.load(open(f'{HERE}/{k}-solid.json')) for k in ('side', 'corner', 'centre', 'pier', 'tower', 'nest')}
half = lambda x0, z0, x1, z1: [(x0, 0, z0, x1, 7, z1), (-x1, 0, z0, -x0, 7, z1)]
# The base by hand, from a cut through the model at the height of people's heads: its walls are 2.4 m thick, and its legs, which are part of them, stand out on the inside and the outside.
# Until 2027-01-02 the boxes were walls of half that, set too far out, and people stood inside what they saw.
S['base'] = metres((39.4, 7.65, 23.4), (-18.5, 0, 8.1, 18.5, 7, 10.5), *half(13, 7, 18.5, 11), *half(14.5, 6.2, 17.5, 11), *half(5.7, -10.5, 18.4, -8), *half(13, -11, 18.4, -7), *half(14.8, -11, 17, -6.3))
# What spreads out over people's heads, where somebody who jumps gets to it
S['pier'] += [(-0.31, 0.67, -0.31, 0.31, 0.92, 0.31)]
legs = lambda a, b, y0, y1: [(x0, y0, z0, x1, y1, z1) for x0, x1 in ((-b, -a), (a, b)) for z0, z1 in ((-b, -a), (a, b))]
S['nest'] += legs(0.17, 0.45, 0.78, 0.86)
S['centre'] += [(-0.15, 0.5, -0.15, 0.15, 0.65, 0.15)] + legs(0.29, 0.43, 0.34, 0.65)
with open(HERE + '/../../../../../vantage2-solid.js', 'w') as f:
    f.write('// Boxes for the pieces of Vantage, [x0, y0, z0, x1, y1, z1] as shares of the size of the piece: x and z from its middle, y from its foot.\n// Written by agent/design/mocks/vantage-v2/originals/solid.py from the models themselves.\nexport const SOLID = {\n')
    for k, v in S.items(): f.write(f"  {k}: {json.dumps(v)},\n")
    f.write('};\n')
