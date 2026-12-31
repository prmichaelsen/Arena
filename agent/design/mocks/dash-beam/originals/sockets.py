# Turns the sockets of top-2b.jpg to the sides and makes its nozzles larger, roughly, for paint.py to draw cleanly (top-2): the image model kept pointing them backwards.  python3 sockets.py
import os
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__)); im = Image.open(f'{HERE}/top-2b.jpg').convert('RGB'); back = im.getpixel((600, 200))
def half(im): # the upper arm
    cut = im.crop((312, 180, 408, 280)); m = Image.new('L', cut.size, 0); ImageDraw.Draw(m).polygon([(12, 30), (62, 8), (92, 14), (92, 82), (38, 94), (14, 70)], fill=255)
    d = ImageDraw.Draw(im); d.polygon([(316, 212), (372, 184), (412, 184), (412, 272), (352, 278), (331, 262)], fill=back)
    c, w = cut.rotate(62, expand=True, resample=Image.BICUBIC), m.rotate(62, expand=True, resample=Image.BICUBIC); im.paste(c, (240, 118), w)
    n = im.crop((300, 328, 406, 436)); m = Image.new('L', n.size, 0); ImageDraw.Draw(m).polygon([(0, 24), (26, 16), (80, 4), (98, 4), (102, 54), (98, 104), (80, 104), (26, 90), (0, 84)], fill=255) # the rocket nozzle, larger
    big = (150, 152); im.paste(n.resize(big, Image.LANCZOS), (294, 292), m.resize(big)); return im
im = half(im); im = half(im.transpose(Image.FLIP_TOP_BOTTOM)).transpose(Image.FLIP_TOP_BOTTOM); im.save(f'{HERE}/top-2c.jpg', quality=92)
