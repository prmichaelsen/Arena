# The redrawn right side had a second hose, out of the back. This puts the left side's mirror image there, with the coupling and the
# hose's round end seen straight on, and sets the four views twice as large: paint.jpg -> views.jpg
import os
from PIL import Image, ImageDraw, ImageFilter, ImageOps
HERE = os.path.dirname(os.path.abspath(__file__)); s = Image.open(HERE + '/paint.jpg').convert('RGB').resize((2048, 2048), Image.LANCZOS)
side = ImageOps.mirror(s.crop((0, 0, 1024, 1024))); cx, cy, r = 2 * 752 - 1024, 2 * 148, 74
hole = Image.new('L', side.size, 0); ImageDraw.Draw(hole).ellipse((cx - r, cy - r, cx + r, cy + r), fill=255); side.paste(s.crop((1024, 0, 2048, 1024)), (0, 0), hole.filter(ImageFilter.GaussianBlur(1.2)))
d = ImageDraw.Draw(side)
for q, c in ((60, (22, 23, 25)), (57, (52, 54, 57)), (52, (30, 31, 33)), (46, (40, 41, 44)), (30, (33, 34, 36))): d.ellipse((cx - q, cy - q, cx + q, cy + q), fill=c)
s.paste(side, (1024, 0)); s.save(HERE + '/views.jpg', quality=94)
