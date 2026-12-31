# Draws the bomb without a browser, from six sides: python3 look.py <raw.glb or the game's file> <out.jpg>
import os, sys
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE + '/../../hover-bike/originals', HERE + '/../../rainbow-laser/originals']
from view import packed, picture
from glb import Glb
def raw(path):
    g = Glb(path); j = g.j; im = g.im[j['textures'][j['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']]['source']].convert('RGB'); return g.P, g.I, (g.T, im, None)
if __name__ == '__main__':
    src, out = sys.argv[1:3]; P, I, C = raw(src); I = np.asarray(I).reshape(-1, 3).astype(int); lo, hi = P.min(0), P.max(0); print('size', (hi - lo).round(3), 'low', lo.round(3))
    s = Image.new('RGB', (1500, 1000)); wide = 1.35 * (hi - lo).max()
    for i, (y, u) in enumerate([(0, 0), (90, 0), (0, 89), (35, 25), (125, 25), (215, 25)]): s.paste(picture([(P, I, C)], y, u, wide, (500, 500), (lo + hi) / 2), (i % 3 * 500, i // 3 * 500))
    s.save(out, quality=92)
