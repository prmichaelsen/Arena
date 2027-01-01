# The launcher's plain shape as one sheet of four exact views, for Meshy to redraw (paint.py): left side, front, top, back. Run: python3 block.py
# Metres: 2.1 long, 1.72 wide, 0.67 high; six barrels, 3 across and 2 down, 0.75 and 0.45 apart, as in GUNS.buggyrail (public/vehicles.js).
import os
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__)); C, M = 1024, 440; BG = (214, 216, 220); ACROSS, UP = 0.75, 0.45
im = Image.new('RGB', (2 * C, 2 * C), BG); d = ImageDraw.Draw(im)
def rect(cell, x0, y0, x1, y1, col, edge=(20, 22, 26)): # metres from the cell's middle, y down
    ox, oy = cell[0] * C + C / 2, cell[1] * C + C / 2; d.rectangle([ox + x0 * M, oy + y0 * M, ox + x1 * M, oy + y1 * M], fill=col, outline=edge, width=4)
BARREL, BODY, CLAMP, CYAN, DARK = (74, 78, 86), (52, 55, 62), (112, 118, 128), (0, 229, 255), (14, 15, 18)
def long(cell, half, rows): # a view from the side or from above: the nose to the left
    for y in rows: rect(cell, -1.05, y - 0.095, 0.25, y + 0.095, BARREL); rect(cell, -0.98, y - 0.018, 0.2, y + 0.018, CYAN)
    for x in (-0.98, -0.55, -0.12): rect(cell, x, -half + 0.02, x + 0.1, half - 0.02, CLAMP)
    rect(cell, 0.12, -half, 1.05, half, BODY); rect(cell, 0.3, -half + 0.07, 0.86, half - 0.07, BARREL)
    for k in range(5): rect(cell, 0.36 + k * 0.1, -half + 0.13, 0.41 + k * 0.1, half - 0.13, DARK)
long((0, 0), 0.335, (-UP / 2, UP / 2)); long((0, 1), 0.86, (-ACROSS, 0, ACROSS))
def end(cell, front):
    rect(cell, -0.86, -0.335, 0.86, 0.335, BODY)
    if front: rect(cell, -0.84, -0.315, 0.84, 0.315, CLAMP); rect(cell, -0.76, -0.235, 0.76, 0.235, BODY)
    for y in (-UP / 2, UP / 2):
        for x in (-ACROSS, 0, ACROSS):
            if front: rect(cell, x - 0.1, y - 0.1, x + 0.1, y + 0.1, BARREL); rect(cell, x - 0.07, y - 0.07, x + 0.07, y + 0.07, CYAN); rect(cell, x - 0.05, y - 0.05, x + 0.05, y + 0.05, DARK)
            else: rect(cell, x - 0.08, y - 0.08, x + 0.08, y + 0.08, DARK)
end((1, 0), True); end((1, 1), False); im.save(HERE + '/block.png')
