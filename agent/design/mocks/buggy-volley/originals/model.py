# Builds the launcher on Meshy from the picture from the front left and above (quarter-2.jpg) and the exact views in sheet.jpg. 30 credits.
# The first try had the four exact views only, the front one first: it came out as one column of barrels, not three (raw-first.json). Run:
#   reflect secret exec MESHY=meshy.api_key -- python3 model.py
import os, sys, urllib.request as u
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE + '/../../gun-remakes/originals')
import meshy
from PIL import Image
s = Image.open(HERE + '/sheet.jpg').convert('RGB'); c = s.width // 2
left, front, top, back = (s.crop((x * c, y * c, (x + 1) * c, (y + 1) * c)).resize((1024, 1024), Image.LANCZOS) for x, y in ((0, 0), (1, 0), (0, 1), (1, 1)))
views = [meshy.uri(v) for v in (Image.open(HERE + '/quarter-2.jpg'), left, top, front)]
t = meshy.paid('multi-image-to-3d', {'image_urls': views, 'ai_model': 'meshy-7.5', 'texture_model': 'meshy-7', 'texture_resolution': '2k', 'texture_image_urls': views, 'enable_pbr': True,
  'should_remesh': True, 'topology': 'triangle', 'target_polycount': 16000, 'image_enhancement': False}, 35, 'buggy launcher, model')
meshy.note(HERE, t, 'raw'); u.urlretrieve(t['output']['model_urls']['glb'], f'{HERE}/raw.glb'); print('faces', t['output'].get('face_count'), os.path.getsize(f'{HERE}/raw.glb'))
