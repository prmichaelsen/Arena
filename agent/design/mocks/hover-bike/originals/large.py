# Has Meshy redraw one view of a sheet of paint.py large and sharp. 4 credits a picture. Run from this folder:
#   reflect secret exec MESHY=meshy.api_key -- python3 large.py <sheet> <side|top|rear>       writes <sheet>-<view>.jpg
import os, sys, urllib.request as u
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE + '/../../gun-remakes/originals')
import meshy
from PIL import Image
CUT = {'side': (0, 300, 1024, 740), 'top': (1024, 300, 2048, 740), 'rear': (1110, 1340, 1990, 1790)}
SAYS = {'side': 'in exact flat side view, nose to the left', 'top': 'seen exactly from above, nose to the left; it is symmetrical', 'rear': 'from behind and above'}
def cut(sheet, view): # the view in the middle of a 3:2 picture of its own background
    s = Image.open(f'{HERE}/{sheet}.jpg').convert('RGB'); c = s.crop(CUT[view]); w = 1536; c = c.resize((w - 60, round((w - 60) * c.height / c.width)), Image.LANCZOS); p = Image.new('RGB', (w, 1024), s.getpixel((8, 8))); p.paste(c, (30, (1024 - c.height) // 2)); return p
if __name__ == '__main__':
    sheet, view = sys.argv[1:3]
    t = meshy.paid('image-to-image', {'ai_model': 'nano-banana-3', 'prompt': f'This picture shows an alien hover bike {SAYS[view]}. Redraw the same picture sharper and with finer detail, as a finished high-end video game asset. Change nothing about the design: the same outline, parts, proportions, position and size in the picture, the same violet and indigo iridescent chitin plates, dark graphite parts and glowing teal slits. '
      'Add crisp plate edges, fine grain in the chitin, small ridges and joints in the graphite. Thin seams instead of thick drawn outlines. Even studio light, plain light grey background, no shadow, no text, nothing new sticking out.', 'reference_image_urls': [meshy.uri(cut(sheet, view))], 'aspect_ratio': '3:2', 'background': 'opaque'}, 12, f'hover bike body, large {view} picture')
    meshy.note(HERE, t, f'{sheet}-{view}'); f = f'/tmp/bike-{sheet}-{view}.png'; u.urlretrieve(t['output']['image_urls'][0], f); im = Image.open(f).convert('RGB'); print(im.size); im.save(f'{HERE}/{sheet}-{view}.jpg', quality=93)
