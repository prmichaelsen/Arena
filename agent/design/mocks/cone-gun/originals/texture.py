# Gives the Range Beam's model a new, more detailed picture on Meshy. The model's shape stays exactly as it is, so the lights in
# public/cone-gun.js still lie on it. Run in this folder, in this order (4, 4, 4 and about 10 credits):
#   reflect secret exec MESHY=meshy.api_key -- python3 texture.py sides | front | back | wrap
# The first three have Meshy redraw the old gun's views with crisper detail; `wrap` paints the model after them, into raw.glb.
import base64, os, sys, urllib.request as u
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'gun-remakes', 'originals'))
import meshy
from PIL import Image
GUN = ('It is a futuristic heat beam gun: dark blue-grey gunmetal, a wide round dish of overlapping armoured plates as its muzzle, a ribbed heat-sink neck behind the dish, '
  'a fat round body with a cap at the back, a top rail, a box and a green steel cylinder slung under the barrel, a green pistol grip. ')
DETAIL = ('Make it as detailed as a hero weapon in a modern shooter: bare brushed and machined steel edges against dark painted armour, bevelled panel lines, rows of small bolts and rivets, vent slots, knurled rings, '
  'heat-tinted metal near the dish, fine scratches and worn paint on the edges, each plate of the dish with its own panel line, rivets and brushed radial grain. Keep the dark blue-grey and green colours. No glowing parts, no letters. ')
def sheet():
    a, b = (Image.open(f'old-{s}.png').convert('RGB') for s in ('left', 'right')); w, h = a.size; s = Image.new('RGB', (w, w), a.getpixel((2, 2)))
    for k, im in enumerate((a, b)): s.paste(im.crop((0, (h - w // 2) // 2, w, (h + w // 2) // 2)), (0, k * w // 2))
    return s
def paint(name, images, words):
    t = meshy.paid('image-to-image', {'ai_model': 'nano-banana-3', 'prompt': words, 'reference_image_urls': [meshy.uri(i) for i in images], 'aspect_ratio': '1:1', 'background': 'opaque'}, 12, f'cone gun, sharper {name}')
    meshy.note('.', t, name); u.urlretrieve(t['output']['image_urls'][0], '/tmp/cone-paint.png'); im = Image.open('/tmp/cone-paint.png').convert('RGB'); print(im.size); im.save(name + '.jpg', quality=93)
step = sys.argv[1]
if step == 'sides': paint('sharp-sides', [sheet()], meshy.KEEP + GUN + DETAIL)
if step in ('front', 'back'):
    paint('sharp-' + step, [Image.open(f'old-{step}.png'), Image.open('sharp-sides.jpg')], f'The first picture shows one sci-fi video game gun in exact flat view from the {step}. Redraw the first picture as a finished high-end game asset, with the same outline, '
      'proportions, parts, position and size in the picture, and the same plain light grey background. The second picture shows the same gun from its sides, already finished: use exactly its materials, colours, wear and level of detail. ' + GUN + DETAIL + 'One gun only, even studio light, no cast shadow, no text.')
if step == 'wrap':
    s = Image.open('sharp-sides.jpg'); w, h = s.size; views = [Image.open('sharp-front.jpg'), s.crop((0, 0, w, h // 2)), Image.open('sharp-back.jpg'), s.crop((0, h // 2, w, h))]
    meshy.API = 'https://api.meshy.ai/openapi/v1/'; call = meshy.call # this one lives in the older API: it answers a task's name and is asked for by its own path
    meshy.call = lambda path, d=None: call('retexture/' + call(path, d)['result']) if d else call(path.replace('tasks/', 'retexture/'))
    glb = open(f'{meshy.MOCKS}/../../../assets/gun-cone.glb', 'rb').read()
    t = meshy.paid('retexture', {'model_url': 'data:application/octet-stream;base64,' + base64.b64encode(glb).decode(), 'multiview_image_urls': [meshy.uri(v) for v in views], 'ai_model': 'meshy-7',
      'enable_original_uv': True, 'enable_pbr': True, 'texture_resolution': '2k', 'target_formats': ['glb']}, 30, 'cone gun, new picture')
    print(t.get('texture_urls') and [list(x) for x in t['texture_urls']]); u.urlretrieve(t['model_urls']['glb'], 'raw.glb'); print(os.path.getsize('raw.glb'))
