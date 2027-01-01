# Builds the arm on Meshy from the three pictures paint.py made: 30 credits, checked and logged by the spend guard. Run:
#   reflect secret exec MESHY=meshy.api_key -- uv run --with pillow python model.py
# Writes /tmp/dash/arm-raw.glb (../../dash-beam/originals/slim.py puts a small copy of it there, moved here) and arm-raw.json, which has the task's id.
import os, sys, urllib.request as u
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE + '/../../gun-remakes/originals')
from PIL import Image
from meshy import note, paid, uri
os.makedirs('/tmp/dash', exist_ok=True)
v = [uri(Image.open(f'{HERE}/{n}.jpg')) for n in ('back', 'side', 'palm')]
t = paid('multi-image-to-3d', {'image_urls': v, 'ai_model': 'meshy-7.5', 'texture_model': 'meshy-7', 'texture_resolution': '2k', 'texture_image_urls': v, 'enable_pbr': True, 'should_texture': True,
  'should_remesh': True, 'topology': 'triangle', 'target_polycount': 14000, 'image_enhancement': False}, 35, 'own arms, model')
note(HERE, t, 'arm-raw'); f = '/tmp/dash/arm-raw.glb'; u.urlretrieve(t['output']['model_urls']['glb'], f); print('faces', t['output'].get('face_count'), os.path.getsize(f))
