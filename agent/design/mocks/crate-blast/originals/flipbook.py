# Cuts a film of an explosion on black into the picture the game plays: 36 frames, 6 by 6, with what is behind the fire and
# smoke see-through. The colours stay as they are on black (premultiplied), so flames add their light to what is behind them
# and smoke covers it. Run: uv run --with numpy --with pillow --with scipy python3 flipbook.py void-black.mp4 ../../../../../assets/blast
import os, subprocess, sys, tempfile
import numpy as np
from PIL import Image
from scipy import ndimage as nd
film, out = sys.argv[1:3]; N, CELL = 6, 340
FIRST, LAST = 8 / 24, 4.35   # seconds into the film: a ball of a metre, and the last of it that is used
FLOOR = 0.725                # how far down the film's own floor begins: the light on it is taken out, the smoke on it stays
EASE, SPREAD = 1.8, 0.75     # the game plays the film fast at first (explosion.js has the same SPREAD)
def when(i):                 # which moment of the film frame i shows
    k = (i / (N * N - 1)) ** (1 / SPREAD)
    return FIRST + (LAST - FIRST) * (1 - (1 - k) ** EASE)
ramp = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
colours = Image.new('RGB', (N * CELL, N * CELL)); cover = Image.new('L', (N * CELL // 2, N * CELL // 2)) # how much of what is behind it is hidden
with tempfile.TemporaryDirectory() as tmp:
    subprocess.run(['ffmpeg', '-v', 'error', '-i', film, f'{tmp}/%03d.png'], check=True)
    count = len(os.listdir(tmp))
    for i in range(N * N):
        im = np.asarray(Image.open(f'{tmp}/{min(count, 1 + round(when(i) * 24)):03d}.png').convert('RGB')).astype(np.float32) / 255
        h, w, _ = im.shape; y, x = np.mgrid[0:h, 0:w] / h
        late = float(ramp(1.0, 2.2, when(i))) # 0 while it is mostly fire, 1 once it is mostly smoke
        lo, hi = 0.10 - 0.07 * late, 0.34 - 0.24 * late # smoke is grey, the light on the floor has no blue in it, and is gone later on
        floor = FLOOR - 0.13 * (1 - float(ramp(0.25, 0.5, when(i)))) # at the very start the ball hangs in the air
        im *= (1 - ramp(floor - 0.03, floor + 0.02, y) * (1 - ramp(lo, hi, im[..., 2])))[..., None]
        im = np.clip((im - 0.03) / 0.97, 0, 1); bright = nd.gaussian_filter(im.max(-1), 1.5)
        # the cloud itself, without sparks and without the holes where the smoke is dark; what is not cloud only adds light
        cloud = bright > 0.5 - 0.44 * late
        cloud = nd.binary_fill_holes(nd.binary_closing(np.pad(nd.binary_opening(cloud, iterations=5), 20), iterations=9))[20:-20, 20:-20]
        a = np.clip(nd.gaussian_filter(nd.binary_erosion(cloud, iterations=2).astype(np.float32), 3.0), 0, 1)
        edge = ramp(0, 0.09, x) * ramp(0, 0.09, 1 - x) * ramp(0, 0.12, y) * ramp(0, 0.05, 1 - y); im *= edge[..., None]; a *= edge
        part = lambda b, size: Image.fromarray((b * 255).astype(np.uint8)).resize((size, size), Image.LANCZOS)
        colours.paste(Image.merge('RGB', [part(im[..., b], CELL) for b in range(3)]), (i % N * CELL, i // N * CELL))
        cover.paste(part(a, CELL // 2), (i % N * CELL // 2, i // N * CELL // 2))
colours.save(out + '.jpg', quality=84, optimize=True); cover.save(out + '-cover.jpg', quality=84, optimize=True)
for f in (out + '.jpg', out + '-cover.jpg'): print(f, Image.open(f).size, os.path.getsize(f) // 1024, 'KB')
