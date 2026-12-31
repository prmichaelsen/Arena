# Makes the Range Beam's sight from the pictures paint.py made. They came back with their arcs on the diagonals and not quite
# alike, so one arc of each is straightened out, set at the top, right, bottom and left, and stretched to touch the picture's edge:
# the sight's outer edge is then exactly as wide as the beam. White, with brightness as opacity, so the game colours it. Run:
#   uv run --no-project --with pillow --with numpy --with scipy python cut.py <out folder>
# Writes reach-<name>.png for each, and candidates.png: all four at desktop, phone and ultrawide size on dark and on bright.
import os, sys
import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates
HERE = os.path.dirname(os.path.abspath(__file__)); out = sys.argv[1]; os.makedirs(out, exist_ok=True)
N, SS = 768, 3; W = N * SS # the finished size, drawn three times as large
yy, xx = np.mgrid[0:W, 0:W].astype(np.float32); X, Y = (xx - W / 2 + .5) / (W / 2), (yy - W / 2 + .5) / (W / 2); R, A = np.hypot(X, Y), np.degrees(np.arctan2(X, -Y)) # A: from the top, clockwise
# where the arc is in the picture: [the angle of its middle, half its width in degrees, inner and outer radius in pixels],
# then what it becomes: [half its width, how deep it goes as a share of the radius]
C = {'glyph': [45, 38, 300, 442, 30, .17], 'circuit': [45, 42, 330, 482, 31, .17], 'spine': [45, 37, 285, 400, 30, .15], 'eye': [0, 33, 270, 398, 30, .19]}
made = {}
for name, (mid, half, lo, hi, wide, deep) in C.items():
    a = np.clip((np.asarray(Image.open(f'{HERE}/{name}.png').convert('L')).astype(np.float32) - 70) / 110, 0, 1)
    y, x = np.where(a > .5); cx, cy = (x.min() + x.max()) / 2, (y.min() + y.max()) / 2; hi = min(hi, (x.max() - x.min()) / 2 + 1)
    if '-d' in sys.argv: print(name, cx, cy, (x.max() - x.min()) / 2, (y.max() - y.min()) / 2)
    at = (A + 45) % 90 - 45 # from the middle of the nearest arc
    r = hi - (.995 - R) / deep * (hi - lo); th = np.radians(mid + at / wide * half)
    full = map_coordinates(a, [cy - r * np.cos(th), cx + r * np.sin(th)], order=1) * (np.abs(at) <= wide) * (r <= hi + 1) * (r >= lo)
    im = Image.fromarray((full * 255).astype('uint8')).resize((N, N), Image.LANCZOS); made[name] = im
    Image.merge('LA', (Image.new('L', im.size, 255), im)).save(f'{out}/reach-{name}.png', optimize=True)
sizes = [374, 220]; sheet = Image.new('RGB', (4 * 400, 400 + 250)); 
for i, (name, im) in enumerate(made.items()):
    for (size, y, ground, colour) in ((374, 0, (10, 14, 26), (43, 255, 176)), (220, 400, (196, 214, 226), (255, 255, 255))):
        h = 400 if y == 0 else 250; sheet.paste(ground, (i * 400, y, i * 400 + 400, y + h)); m = im.resize((size, size), Image.LANCZOS); p = (i * 400 + 200 - size // 2, y + h // 2 - size // 2)
        if y: sheet.paste((0, 0, 0), (p[0] + 1, p[1] + 1), m)
        sheet.paste(colour, p, m)
sheet.save(f'{out}/candidates.png')
