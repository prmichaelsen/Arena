# Builds the bomb on Meshy from paint.py's pictures, 30 credits. Run from here:
#   reflect secret exec MESHY=meshy.api_key -- uv run --with pillow python3 model.py
# The three-quarter picture goes first. sheet.jpg gives the long side and an end; its view from above is wrong (four handles) and is not used.
import os, sys, urllib.request as u
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE + '/../../gun-remakes/originals')
import meshy
from PIL import Image
def cut(f, box): # a part of a picture in the middle of a square
    im = Image.open(f'{HERE}/{f}').convert('RGB').crop(box); w = round(max(im.size) * 1.1); sq = Image.new('RGB', (w, w), im.getpixel((3, 3))); sq.paste(im, ((w - im.width) // 2, (w - im.height) // 2)); return sq.resize((1024, 1024), Image.LANCZOS)
views = [cut('band.jpg', (150, 170, 890, 850)), cut('sheet.jpg', (596, 96, 932, 424)), cut('sheet.jpg', (94, 96, 414, 424))]
if 'look' in sys.argv: s = Image.new('RGB', (1800, 600)); [s.paste(v.resize((600, 600)), (i * 600, 0)) for i, v in enumerate(views)]; s.save('/tmp/bomb-views.jpg'); raise SystemExit
pics = [meshy.uri(v) for v in views]
t = meshy.paid('multi-image-to-3d', {'image_urls': pics, 'ai_model': 'meshy-7.5', 'texture_model': 'meshy-7', 'texture_resolution': '2k', 'texture_image_urls': pics, 'enable_pbr': True,
  'should_remesh': True, 'topology': 'triangle', 'target_polycount': 24000, 'image_enhancement': False}, 35, 'bomb, model')
meshy.note(HERE, t, 'raw'); u.urlretrieve(t['output']['model_urls']['glb'], f'{HERE}/raw.glb'); print('faces', t['output'].get('face_count'), os.path.getsize(f'{HERE}/raw.glb'))
