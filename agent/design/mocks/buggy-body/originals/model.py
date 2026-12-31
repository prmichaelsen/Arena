# Builds the body and the wheel on Meshy from paint.py's pictures. 30 credits each. Run from this folder:
#   reflect secret exec MESHY=meshy.api_key -- python3 model.py body | wheel
# The three-quarter picture goes first (without it the launcher once came out wrong, see ../../buggy-volley), and the back rather than the front
# among the flat ones: whoever drives sees the back all the time, and the first picture has the front.
import os, sys, urllib.request as u
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE + '/../../gun-remakes/originals')
import meshy
from PIL import Image
def cut(f, box, size): # a part of a picture in the middle of a square
    im = Image.open(f'{HERE}/{f}').convert('RGB').crop(box); w = max(im.size); sq = Image.new('RGB', (w, w), im.getpixel((2, 2))); sq.paste(im, ((w - im.width) // 2, (w - im.height) // 2)); return meshy.uri(sq.resize((size, size), Image.LANCZOS))
SHEET = {'left': (0, 38, 512, 550), 'back': (0, 480, 512, 992), 'top': (512, 488, 1024, 1000), 'front': (512, 38, 1024, 550)}
what = sys.argv[1]; out = sys.argv[2] if len(sys.argv) > 2 else what + '-raw'
views, faces = ([cut('body.jpg', (50, 100, 990, 1024), 1024)] + [cut('sheet.jpg', SHEET[n], 1024) for n in ('left', 'back', 'top')], 45000) if what == 'body' else ([cut('wheel.jpg', b, 1024) for b in ((60, 240, 612, 792), (640, 240, 960, 792))], 14000)
t = meshy.paid('multi-image-to-3d', {'image_urls': views, 'ai_model': 'meshy-7.5', 'texture_model': 'meshy-7', 'texture_resolution': '2k', 'texture_image_urls': views, 'enable_pbr': True,
  'should_remesh': True, 'topology': 'triangle', 'target_polycount': faces, 'image_enhancement': False}, 35, 'buggy ' + what + ', model')
meshy.note(HERE, t, out); u.urlretrieve(t['output']['model_urls']['glb'], f'{HERE}/{out}.glb'); print('faces', t['output'].get('face_count'), os.path.getsize(f'{HERE}/{out}.glb'))
