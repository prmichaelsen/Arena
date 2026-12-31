# Builds the crane's parts on Meshy from the pictures paint.py made: 30 credits each, checked and logged by the spend guard. Run:
#   reflect secret exec MESHY=meshy.api_key -- python3 model.py <picture, without .jpg>[:triangles] ...
# It writes /tmp/crane/<name>-raw.glb (about 10 MB each, kept out of the repo; pack.py says how to fetch one again) and <name>-raw.json here.
import os, sys, urllib.request as u
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE + '/../../gun-remakes/originals')
from PIL import Image
from meshy import note, paid, uri
os.makedirs('/tmp/crane', exist_ok=True)
def build(arg):
    name, _, n = arg.partition(':'); pic = uri(Image.open(f'{HERE}/{name}.jpg'))
    t = paid('image-to-3d', {'image_url': pic, 'ai_model': 'meshy-7.5', 'texture_model': 'meshy-7', 'texture_resolution': '2k', 'texture_image_url': pic, 'enable_pbr': True, 'should_texture': True,
      'should_remesh': True, 'topology': 'triangle', 'target_polycount': int(n or 20000), 'image_enhancement': False}, 35, f'crane {name}, model')
    note(HERE, t, name + '-raw'); f = f'/tmp/crane/{name}-raw.glb'; u.urlretrieve(t['output']['model_urls']['glb'], f); print(name, 'faces', t['output'].get('face_count'), os.path.getsize(f), flush=True)
with ThreadPoolExecutor(8) as ex: list(ex.map(build, sys.argv[1:]))
