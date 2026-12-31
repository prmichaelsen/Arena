# The rough paste-up fist-top-2a.jpg: the new head of top-2.jpg in front of the gauntlet of fist-top.jpg, for paint.py to draw cleanly (fist-top-2).  python3 paste-fist.py
import os
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); a = Image.open(f'{HERE}/top-2.jpg').convert('RGB').resize((1024, 1024)); f = Image.open(f'{HERE}/fist-top.jpg').convert('RGB').resize((1024, 1024)); back = f.getpixel((40, 40))
def solid(im): # what is not background
    x = np.asarray(im).astype(int); return Image.fromarray(((np.abs(x - np.array(im.getpixel((40, 40)))).max(-1) > 26) * 255).astype('uint8'))
out = Image.new('RGB', (1024, 1024), back); K, H = 0.66, 0.95
m = np.asarray(solid(f)).copy(); m[:300] = 0; m[:, :330] = 0; m[:, 690:] = 0; size = (round(1024 * K),) * 2; out.paste(f.resize(size), (512 - round(511 * K), 252 - round(300 * K)), Image.fromarray(m).resize(size)) # the gauntlet from the knuckles on
m = np.asarray(solid(a)).copy(); m[:, 445:] = 0; m[437:588, 300:] = 0; size = (round(1024 * H),) * 2 # the head without the body behind it
h, w = a.resize(size).rotate(-90), Image.fromarray(m).resize(size).rotate(-90); out.paste(h, (512 - round(512 * H), 62 - round(107 * H)), w); out.save(f'{HERE}/fist-top-2a.jpg', quality=92)
