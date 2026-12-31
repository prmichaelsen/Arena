# Joins the <piece>-solid.json files of pack.py into vantage2-solid.js, which the level stops people and shots with.
import json, os
HERE = os.path.dirname(os.path.abspath(__file__)); four = [(x, z) for x in (-18, 18) for z in (-10, 10)]
def metres(size, *boxes): return [[round(v / s, 3) for v, s in zip(b, size * 2)] for b in boxes]
S = {k: json.load(open(f'{HERE}/{k}-solid.json')) for k in ('side', 'corner', 'centre', 'pier', 'tower', 'nest')}
S['base'] = metres((40, 8, 24), (-16.5, 0, 10.2, 16.5, 7, 11.8), (-15.5, 0, -10.8, -6.5, 7, -9.2), (6.5, 0, -10.8, 15.5, 7, -9.2), *((x - 1.3, 0, z - 1.3, x + 1.3, 7, z + 1.3) for x, z in four)) # its walls run into its legs, so these are by hand
with open(HERE + '/../../../../../vantage2-solid.js', 'w') as f:
    f.write('// Boxes for the pieces of Vantage V2, [x0, y0, z0, x1, y1, z1] as shares of the size of the piece: x and z from its middle, y from its foot.\n// Written by agent/design/mocks/vantage-v2/originals/solid.py from the models themselves.\nexport const SOLID = {\n')
    for k, v in S.items(): f.write(f"  {k}: {json.dumps(v)},\n")
    f.write('};\n')
