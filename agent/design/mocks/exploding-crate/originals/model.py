# Builds a crate on Meshy from a picture paint.py made: 30 credits each, checked and logged by the spend guard. Run:
#   reflect secret exec MESHY=meshy.api_key -- python3 model.py <picture, without .jpg> ...
# It writes <name>-raw.glb and <name>-raw.json here. The calls themselves are the ones of the gun remakes.
import json, os, sys, urllib.request as u
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE + '/../../gun-remakes/originals')
from PIL import Image
from meshy import note, paid, uri
def build(name):
    pic = uri(Image.open(f'{HERE}/{name}.jpg'))
    t = paid('image-to-3d', {'image_url': pic, 'ai_model': 'meshy-7.5', 'texture_model': 'meshy-7', 'texture_resolution': '2k', 'texture_image_url': pic, 'enable_pbr': True, 'should_texture': True,
      'should_remesh': True, 'topology': 'triangle', 'target_polycount': 14000, 'image_enhancement': False}, 35, f'exploding crate {name}, model')
    note(HERE, t, name + '-raw'); u.urlretrieve(t['output']['model_urls']['glb'], f'{HERE}/{name}-raw.glb'); print(name, 'faces', t['output'].get('face_count'), os.path.getsize(f'{HERE}/{name}-raw.glb'), flush=True)
with ThreadPoolExecutor(3) as ex: list(ex.map(build, sys.argv[1:]))
