# Makes the Seismic Pulse's trigger on Meshy, from block.png (the old trigger, drawn flat from four sides) and the Drum's picture. Run:
#   reflect secret exec MESHY=meshy.api_key -- python3 make.py paint [name]    redraws the four views in the Drum's style, 4 credits
#   reflect secret exec MESHY=meshy.api_key -- python3 make.py build [name]    builds the model from them, 30 credits
import os, sys, urllib.request as u
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE + '/../../gun-remakes/originals')
from meshy import paid, uri, note
ASK = ('The first picture shows one hand-held video game device four times, in exact flat orthographic view: top left its left side, top right its right side, bottom left its back, bottom right from above. '
  'It is a rough block model. Redraw the same picture, all four views, as a finished high-end game asset that belongs to the machine in the second picture: the same matte black and dark gunmetal armour plates with fine panel lines, '
  'bolts, clamps, machined edges, light scratches and brushed steel wear, and the same vivid hot pink neon glow in concentric rings. '
  'Keep the design exactly: the same outline, the same proportions, the same parts in the same places, the same position and size of each view in the picture, the same plain light grey background. '
  'The parts: an upright pistol grip, now black ribbed rubber with finger grooves, steel end cap and bolts; on top of it a compact armoured housing of bevelled bolted plates; on top of the housing a round thumb button, '
  'a glowing hot pink disc of concentric rings set in a knurled steel collar; a recessed glowing pink light bar behind a steel frame along each side of the housing; in front of the grip a glowing pink trigger blade and a slim steel guard bar that joins the housing above and the grip below; '
  'out of the right side of the housing a round steel coupling with bolts, and out of it a straight thick black hydraulic hose with evenly spaced identical ribs all along it, cut off square. '
  'The four views agree with each other in every part. Even studio light, no cast shadow, no text, no logo, no hand. Nothing else sticks out.')
step, name = sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else 'paint'
if step == 'paint':
    t = paid('image-to-image', {'ai_model': 'nano-banana-3', 'prompt': ASK, 'reference_image_urls': [uri(Image.open(f'{HERE}/block.png')), uri(Image.open(f'{HERE}/../originals/drum.jpg'))], 'aspect_ratio': '1:1', 'background': 'opaque'}, 12, 'seismic pulse trigger, picture')
    note(HERE, t, name); u.urlretrieve(t['output']['image_urls'][0], '/tmp/pt/x.png'); im = Image.open('/tmp/pt/x.png').convert('RGB'); print(im.size); im.save(f'{HERE}/{name}.jpg', quality=94)
if step == 'build':
    s = Image.open(f'{HERE}/{name}.jpg'); h = s.size[0] // 2; views = [uri(s.crop((x * h, y * h, x * h + h, y * h + h))) for x, y in ((0, 0), (1, 0), (0, 1), (1, 1))]
    t = paid('multi-image-to-3d', {'image_urls': views, 'ai_model': 'meshy-7.5', 'texture_model': 'meshy-7', 'texture_resolution': '2k', 'texture_image_urls': views, 'enable_pbr': True, 'should_remesh': True, 'topology': 'triangle', 'target_polycount': 14000, 'image_enhancement': False}, 35, 'seismic pulse trigger, model')
    note(HERE, t, name + '-raw'); u.urlretrieve(t['output']['model_urls']['glb'], f'{HERE}/{name}-raw.glb'); print('faces', t['output'].get('face_count'), os.path.getsize(f'{HERE}/{name}-raw.glb'))
