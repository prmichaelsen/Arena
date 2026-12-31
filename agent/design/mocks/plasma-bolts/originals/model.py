# Builds the hover bike's gun on Meshy from side.png, its mirror image and top.png (paint.py made them). About 30 credits. Run from this folder:
#   reflect secret exec MESHY=meshy.api_key -- python3 model.py
import os, sys, urllib.request as u
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE + '/../../gun-remakes/originals')
import meshy
from PIL import Image, ImageOps
side, top = (Image.open(f'{HERE}/{n}.png').convert('RGB') for n in ('side', 'top')); views = [side, ImageOps.mirror(side), top]
t = meshy.paid('multi-image-to-3d', {'image_urls': [meshy.uri(v) for v in views], 'ai_model': 'meshy-7.5', 'texture_model': 'meshy-7', 'texture_resolution': '2k', 'texture_image_urls': [meshy.uri(v) for v in views], 'enable_pbr': True,
  'should_remesh': True, 'topology': 'triangle', 'target_polycount': 9000, 'image_enhancement': False}, 35, 'hover bike gun, model')
meshy.note(HERE, t, 'raw'); u.urlretrieve(t['output']['model_urls']['glb'], f'{HERE}/raw.glb'); print('faces', t['output'].get('face_count'), os.path.getsize(f'{HERE}/raw.glb'))
