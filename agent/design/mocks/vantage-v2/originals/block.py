# Draws the plain shape of each piece of Vantage V2, four views in one picture, for Meshy to finish (meshy.py).
#   python3 block.py [piece ...]      writes <piece>-block.png; needs numpy and Pillow
# A piece is a distance function over x (east), y (up), z (south) in metres, standing on y = 0. `size` is what the finished model is
# stretched to (pack.py). The shapes flow because their parts are joined with a wide smooth minimum.
import os, sys
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
def smin(a, b, k): h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k / 4
def box(p, c, half, r=0.3):
    q = np.abs(p - np.array(c)) - (np.array(half) - r); return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r
def slab(p, w, d, y0, y1, corner): # a floor plate with round corners, its underside pulled in like a boat
    h = np.clip((y1 - p[..., 1]) / (y1 - y0), 0, 1.5); q = np.abs(p[..., [0, 2]]) - (np.array([w / 2, d / 2]) - corner)
    flat = np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - corner + h * h * 1.6
    v = np.abs(p[..., 1] - (y0 + y1) / 2) - (y1 - y0) / 2; return np.maximum(flat, v) * 0.7
def leg(p, x, z, w=1.15, lean=0.0): # a round column, leaning out towards the top by `lean` of its place
    y = p[..., 1:2]; at = np.concatenate([x * (1 + lean * y), z * (1 + lean * y)], -1); return np.linalg.norm(p[..., [0, 2]] - at, axis=-1) - w - 0.9 * np.exp(-p[..., 1] / 0.5)
def canopy(w, d, top, legs, k=6, corner=4, extra=None):
    def f(p):
        a = slab(p, w, d, top - 1.3, top, corner)
        for x, z in legs: a = smin(a, leg(p, x, z), k)
        if extra: a = extra(p, a)
        return np.maximum(np.maximum(a, p[..., 1] - top), -p[..., 1])
    return f
four = lambda x, z: [(a, b) for a in (-x, x) for b in (-z, z)]
def base(p, a):
    y = p[..., 1]; back = box(p, (0, 3.5, 11), (16.5, 4.5, 0.8)); a = smin(a, back, 3)
    for s in (-1, 1): a = smin(a, box(p, (11 * s, 3.5, -10), (4.5, 4.5, 0.8)), 3)
    return a
def span(p):
    z = np.abs(p[..., 2]) / 14; y = p[..., 1]; deep = 0.9 + 2.5 * z ** 2.2; half = 5.9 - 1.9 * np.clip((3.6 - y) / 3.6, 0, 1) ** 1.3 # an arch: thin in the middle, deep at its ends
    a = np.maximum(np.maximum(np.abs(p[..., 0]) - half, 3.6 - deep - y), np.maximum(y - 3.6, np.abs(p[..., 2]) - 14)) * 0.6
    hole = np.linalg.norm(np.stack([p[..., 0] / 2.6, (p[..., 2] % 7 - 3.5) / 2.6], -1), axis=-1) - 1
    return a
def tower(p):
    y = p[..., 1]; r = np.linalg.norm(p[..., [0, 2]], axis=-1); core = r - (2.3 + 3.4 * np.clip((y - 4.5) / 4.5, 0, 1) ** 2.2 + 1.0 * np.exp(-y / 0.7))
    a = smin(core * 0.7, slab(p, 12, 12, 8, 9, 2.5), 2.5)
    for s in (-1, 1): a = smin(a, box(p, (3 * s, 8.6, 9 * s), (3, 0.4, 3.2)), 2.5) # the landings of the two stairs
    return np.maximum(np.maximum(a, y - 9), -y)
def nest(p):
    y = p[..., 1]; a = slab(p, 12, 12, 5, 6, 2)
    for x, z in ((-4.8, -4.8), (4.6, -4.8), (-4.8, 5), (4.4, 4.6)): a = smin(a, leg(p, x, z, 0.62), 3.5)
    return np.maximum(np.maximum(a, y - 6), -y)
def fin(p): # a claw of the rim: x is out from the edge, y = 0 is its lowest tip
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; t = np.clip(1 - y / 26, 0, 1); mid = 3.4 * np.sin(np.clip((1 - t) * 1.0 + 0.0, 0, 1) * np.pi * 0.62) ** 1.2 * 1.6 - 9 * t ** 1.5; wide = 0.25 + 3.2 * (1 - t) ** 0.8
    return np.maximum(np.maximum(np.abs(x - mid) - wide, np.abs(z) - (0.3 + 1.5 * (1 - t) ** 0.7)), np.abs(y - 13) - 13) * 0.55
def block(w, h, d, lean): # cover: a low wall with sloping, round shoulders
    def f(p):
        y = p[..., 1]; t = np.clip(y / h, 0, 1); q = np.abs(p[..., [0, 2]]) - (np.array([w / 2, d / 2]) - lean * t[..., None] ** 2 - 0.35); flat = np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - 0.35
        return np.maximum(flat, np.abs(y - h / 2) - h / 2) * 0.8
    return f
PIECES = { # name: (shape, size)
  'side': (canopy(26, 34, 10, four(10, 14)), (26, 10, 34)),
  'corner': (canopy(24, 24, 11, four(9, 9)), (24, 11, 24)),
  'base': (canopy(40, 24, 8, four(18, 10), 4.5, 4, base), (40, 8, 24)),
  'centre': (canopy(34, 34, 8, four(13, 13) + [(0, 0)], 6, 5, lambda p, a: smin(a, leg(p, 0, 0, 2.7), 5)), (34, 8, 34)),
  'pier': (canopy(14, 14, 10, [(0, 0)], 7, 5), (14, 10, 14)),
  'span': (span, (11.8, 3.6, 28)), 'tower': (tower, (12, 9, 24.4)), 'nest': (nest, (12, 6, 12)), 'fin': (fin, (14, 26, 3.6)),
  'low': (block(3, 1.3, 3, 0.35), (3, 1.3, 3)), 'tall': (block(3, 2.6, 5, 0.45), (3, 2.6, 5)),
}
VIEWS = ((0, 0), (90, 0), (35, -24), (35, 28)) # turned and raised, in degrees: front, side, from below, from above
def view(f, size, turn, up, n=512):
    c = np.array([0, size[1] / 2, 0]); R = np.linalg.norm(size) / 2 * 1.08; a, b = np.radians([turn, up])
    if turn % 90 == 0: R = max(size[0 if turn == 0 else 2], size[1]) / 2 * 1.12
    ahead = -np.array([np.sin(a) * np.cos(b), np.sin(b), np.cos(a) * np.cos(b)]); right = np.array([np.cos(a), 0, -np.sin(a)]); top = np.cross(right, ahead)
    u = (np.arange(n) + 0.5) / n * 2 - 1; X, Y = np.meshgrid(u * R, -u * R); far = np.linalg.norm(size) * 0.75; o = c + X[..., None] * right + Y[..., None] * top - ahead * far; t = np.zeros((n, n))
    live = np.ones((n, n), bool); hit = np.zeros((n, n), bool)
    for _ in range(170):
        i = np.where(live); 
        if not len(i[0]): break
        d = f(o[i] + ahead * t[i][:, None]); done = d < 0.012; hit[i[0][done], i[1][done]] = True; t[i] += np.where(done, 0, np.maximum(d, 0.012) * 0.9); live[i] = ~done & (t[i] < 2 * far)
    p = o + ahead * t[..., None]; e = 0.03; N = np.zeros((n, n, 3)); q = p[hit]
    N[hit] = np.stack([f(q + e * np.eye(3)[k]) - f(q - e * np.eye(3)[k]) for k in range(3)], -1); N /= np.maximum(np.linalg.norm(N, axis=-1, keepdims=True), 1e-9)
    occ = np.ones((n, n)) # how open the place is, for soft shade in the hollows
    occ[hit] = np.clip(0.35 + 0.65 * np.mean([np.clip(f(q + N[hit] * s) / s, 0, 1) for s in (0.6, 1.6, 3.5)], 0), 0, 1)
    sun = np.array([0.45, 0.75, 0.5]); sun = right * 0.35 - ahead * 0.55 + np.array([0, 0.75, 0]); sun /= np.linalg.norm(sun); L = (0.45 + 0.6 * np.clip(N @ sun, 0, 1)) * occ
    img = np.where(hit[..., None], np.clip(L, 0, 1)[..., None] * np.array([0.88, 0.9, 0.93]), np.array([0.80, 0.80, 0.80])); return Image.fromarray((img * 255).astype('uint8'))
if __name__ == '__main__':
    for name in sys.argv[1:] or PIECES:
        f, size = PIECES[name]; sheet = Image.new('RGB', (1024, 1024)); [sheet.paste(view(f, size, *v), (i % 2 * 512, i // 2 * 512)) for i, v in enumerate(VIEWS)]; sheet.save(f'{HERE}/{name}-block.png'); print(name, flush=True)
