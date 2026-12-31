# Builds the Dash Beam and the fist that holds it on Meshy from the pictures paint.py made: 30 credits each, checked and logged by the spend guard. Run:
#   reflect secret exec MESHY=meshy.api_key -- python3 model.py gun-2 fist-2
# Writes /tmp/dash/<name>-raw.glb (slim.py puts a small copy of it here) and <name>-raw.json here, which has the task's id.
import os, sys, urllib.request as u
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE + '/../../gun-remakes/originals')
from PIL import Image
from meshy import note, paid, uri
os.makedirs('/tmp/dash', exist_ok=True)
VIEWS = {'gun': ['left', 'front', 'top'], 'fist': ['fist-top', 'fist-left'], 'gun-2': ['left-2', 'front-2', 'top-2'], 'fist-2': ['fist-top-2', 'fist-left-2']}
def build(name):
    v = [uri(Image.open(f'{HERE}/{n}.jpg')) for n in VIEWS[name]]
    t = paid('multi-image-to-3d', {'image_urls': v, 'ai_model': 'meshy-7.5', 'texture_model': 'meshy-7', 'texture_resolution': '2k', 'texture_image_urls': v, 'enable_pbr': True, 'should_texture': True,
      'should_remesh': True, 'topology': 'triangle', 'target_polycount': 14000, 'image_enhancement': False}, 35, f'dash beam {name}, model')
    note(HERE, t, name + '-raw'); f = f'/tmp/dash/{name}-raw.glb'; u.urlretrieve(t['output']['model_urls']['glb'], f); print(name, 'faces', t['output'].get('face_count'), os.path.getsize(f), flush=True)
with ThreadPoolExecutor(2) as ex: list(ex.map(build, sys.argv[1:]))
