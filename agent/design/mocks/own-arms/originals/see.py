# The grips from four sides, in a few seconds and without Chrome: your own view, the left and the right of the grip, and the fore-grip.
#   uv run --with numpy --with numba --with pillow python see.py <out.jpg> [gun ...]
import json, os, subprocess, sys, tempfile
import numpy as np
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from draw import draw, look
from guns import A, gun, load
HOLD = json.load(open(HERE + '/hold.json')); ids = sys.argv[2:] or list(HOLD); W, H = 480, 400; out = Image.new('RGB', (4 * W, H * len(ids))); pic = load(A + 'own-arm-1.glb')[4]
with tempfile.TemporaryDirectory() as d:
    subprocess.run(['node', HERE + '/dump.mjs', d], check=True); read = lambda id, k, t, n: np.fromfile(f'{d}/{id}.{k}', t).reshape(-1, n)
    for k, id in enumerate(ids):
        P, N, T, I, im = gun(id); team = np.array([(255, 112, 228), (16, 196, 236)][k % 2]) / 255; z = HOLD[id].get('left', {'at': [0, 0, -.1]})['at'][2]
        both = [(P, N, T, I, im, 2.2, (1, 1, 1)), (*(read(id, n, '<f4', c).astype(float) for n, c in (('position', 3), ('normal', 3), ('uv', 2))), read(id, 'index', '<u2', 3).astype(int), pic, 1.25, team)]
        at, left = ((0, -.21, -.5), 384) if id == 'dash' else ((.28, -.23, -.42), 770) # as in game.js
        views = [draw(both, np.eye(3), -np.array(at), 1440, 900, f=450 / (1.19175 * .625)).crop((left, 340, left + 672, 900)).resize((W, H), Image.LANCZOS)]
        for c, e in (((0, -.03, .01), (-.27, .05, -.03)), ((0, -.03, .01), (.3, .06, .06)), ((0, -.01, z), (.27, -.02, -.1))): R, t = look(np.add(c, e), c); views.append(draw(both, R, t, W, H, f=H * 1.3))
        [out.paste(v, (j * W, k * H)) for j, v in enumerate(views)]; ImageDraw.Draw(out).text((8, k * H + 8), id, (255, 255, 0))
out.save(sys.argv[1], quality=90)
