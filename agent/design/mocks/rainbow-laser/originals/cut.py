# Builds the reticle's three layers from the pictures paint.py made: each layer is a ring whose outer edge touches the picture's
# edge, white with brightness as opacity, so the game can draw it at its own size and in its own colour. Run:
#   uv run --with pillow --with numpy --with scipy python cut.py <out folder>
# Writes <candidate>-outer.png, -middle.png and -inner.png, and candidates.png with all of them on a dark ground.
import os, sys
import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates, maximum_filter
HERE = os.path.dirname(os.path.abspath(__file__)); out = sys.argv[1]; os.makedirs(out, exist_ok=True)
N, SS = 384, 3; W = N * SS # the finished size, drawn three times as large
yy, xx = np.mgrid[0:W, 0:W]; X, Y = (xx - W / 2 + .5) / (W / 2), (yy - W / 2 + .5) / (W / 2); R, A = np.hypot(X, Y), np.arctan2(X, -Y) # A: from the top, clockwise
def pic(name):
    a = np.asarray(Image.open(f'{HERE}/{name}.png').convert('L')).astype(float); return np.clip((a - 70) / 110, 0, 1)
def crop(a): y, x = np.where(a > 0.4); return a[y.min():y.max() + 1, x.min():x.max() + 1]
def at(a, v, u): # v down and u across, 0 to 1
    ok = (u >= 0) & (u <= 1) & (v >= 0) & (v <= 1); return np.where(ok, map_coordinates(a, [v * (a.shape[0] - 1), u * (a.shape[1] - 1)], order=1, mode='nearest'), 0)
def wrap(a): return (a + np.pi) % (2 * np.pi) - np.pi
# n copies of a mark bent round the ring, its top outwards, between radius hi and lo, each `span` of its share of the ring wide
def marks(a, n, hi, lo, span=1.0, turn=0.0):
    step = 2 * np.pi / n; return at(a, (hi - R) / (hi - lo), ((A - turn * step + step / 2) % step - step / 2) / (step * span) + .5)
# n talons chasing each other: each lies over the next with a dark edge, and winds inwards from hi by `sink`
def chase(a, n, hi, deep, sink, span):
    step, full = 2 * np.pi / n, np.zeros_like(R)
    for i in range(n):
        u = (wrap(A - i * step) + np.pi) / (2 * np.pi) / span; one = at(a, (hi - sink * u - R) / deep, u)
        full = np.where(maximum_filter(one, 9) > 0.3, one, full)
    return full
def band(a, cx, cy, r, hi, lo, r1): return np.where((R <= hi) & (R >= lo), map_coordinates(a, [cy + r * Y / hi, cx + r * X / hi], order=1), 0) # a whole ring as it was drawn
fang, eye, talon = crop(pic('mark-fang')), crop(pic('mark-eye')), pic('mark-talon')
# the talon laid out straight: from its point (u = 0) to its thick end, its outer edge on top
u, v = np.meshgrid(np.linspace(0, 1, 900), np.linspace(0, 1, 160)); ang = np.radians(3 + 205 * u); r = 436 - 90 * v
strip = map_coordinates(talon, [522 + -r * np.cos(ang), 500 + r * np.sin(ang)], order=1); strip = strip[:, :800]
long, down = np.linspace(0, 1, 800), np.linspace(0, 1, 160)[:, None]; end = np.clip((long - .72) / .28, 0, 1) ** 2 # its broken end, drawn to a point
strip = strip * (down >= .55 * end) * (down <= 1 - .3 * end)
if '-d' in sys.argv: Image.fromarray((strip * 255).astype('uint8')).save(f'{out}/strip.png')
ring = lambda hi, w: np.clip((w / 2 - np.abs(R - hi + w / 2)) * W / 2, 0, 1)
glyph, claw = pic('sight-glyph'), pic('sight-claw')
C = {
  'talon': [chase(strip, 5, .99, .15, .1, .4), chase(strip[:, ::-1], 3, .99, .17, .1, .46), np.maximum(marks(fang, 3, .99, .46, .5), marks(np.ones((9, 9)), 3, .99, .93, .34, .5))],
  'glyph': [band(glyph, 511, 511, 460, .99, .80, 0), np.maximum(marks(eye, 8, .98, .74, .82), ring(.72, .02)), np.maximum(marks(fang, 4, .99, .5, .5), ring(.98, .035) * (np.abs(((A + np.pi / 4) % (np.pi / 2)) - np.pi / 4) > .5))],
  'fang': [np.maximum(marks(fang, 12, .99, .76, .8), ring(.985, .015)), marks(fang, 6, .99, .68, .62), np.maximum(marks(eye, 3, .99, .6, .5), marks(fang, 3, .96, .4, .3, .5))],
}
sheet = Image.new('RGB', (3 * 620, 620), (10, 14, 26))
for i, (name, layers) in enumerate(C.items()):
    for (part, size, colour), a in zip((('outer', 230 * 1.2, (150, 90, 255)), ('middle', 134 * 1.2, (70, 170, 255)), ('inner', 68 * 1.2, (60, 255, 220))), layers):
        im = Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8')).resize((N, N), Image.LANCZOS); Image.merge('LA', (Image.new('L', im.size, 255), im)).save(f'{out}/{name}-{part}.png', optimize=True)
        s = int(size * 2); m = im.resize((s, s), Image.LANCZOS); sheet.paste(Image.new('RGB', (s, s), colour), (i * 620 + 310 - s // 2, 310 - s // 2), m)
sheet.save(f'{out}/candidates.png')
