# Cut a reticle to its outer ring, mirror its best quarter so it is exactly centred, and turn brightness into opacity with a dark edge.
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageOps
import sys
src, out = sys.argv[1:3]
im = Image.open(src).convert('L'); N = im.width; k = N / 810
px = im.load()
cx = max(range(int(395*k), int(416*k)), key=lambda x: sum(px[x, y] for y in range(int(130*k), int(350*k))))
cy = max(range(int(392*k), int(414*k)), key=lambda y: sum(px[x, y] for x in range(int(275*k), int(380*k))))
rx, ry = 351.5*k, 355*k
H = 512; R = 500
q = im.transform((H, H), Image.AFFINE, (rx/R, 0, cx + .5 - rx/R*H, 0, ry/R, cy + .5 - ry/R*H), Image.BICUBIC)
full = Image.new('L', (2*H, 2*H)); full.paste(q, (0, 0)); full.paste(ImageOps.mirror(q), (H, 0)); full.paste(ImageOps.flip(full.crop((0, 0, 2*H, H))), (0, H))
disc = Image.new('L', (2*H, 2*H))
ImageDraw.Draw(disc).ellipse((H-R-4, H-R-4, H+R+4, H+R+4), fill=255)
ImageDraw.Draw(disc).ellipse((H-34, H-34, H+34, H+34), fill=0)  # open in the middle, so it does not hide a far target
full = ImageChops.multiply(full, disc).point(lambda v: 0 if v < 40 else min(255, int(v*1.25)))
edge = full.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(1)).point(lambda v: int(v*.7))
alpha = ImageChops.lighter(full, edge)
Image.merge('LA', (full, alpha)).save(out, optimize=True)
print(N, cx, cy)
