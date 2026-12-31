# Draws the hover bike's old body (old-body.json, its triangles as they stood in garage.js) four times in one picture, for paint.py: writes old-sheet.png.
import json
from view import *
COL = {'11121860': (.72, .76, .82), '3488843': (.25, .28, .34), 'glow': (.25, .28, .34)}
old = [(np.array(v).reshape(-1, 3), np.arange(len(v) // 3).reshape(-1, 3), COL[k]) for k, v in json.load(open(HERE + '/old-body.json')).items()]
VIEWS = [(0, 0), (0, 90), (90, 0), (215, 28)] # left side, from above, nose, from behind
if __name__ == '__main__':
    s = Image.new('RGB', (2048, 2048)); [s.paste(picture(old, *v, wide=4.3, size=(1024, 1024)), (i % 2 * 1024, i // 2 * 1024)) for i, v in enumerate(VIEWS)]; s.save(HERE + '/old-sheet.png')
