# Redraws the stock and the pistol grip on a side view of the gun (stock-ref.png), with nano-banana on Meshy (4 credits a picture). Run:
#   reflect secret exec MESHY=meshy.api_key -- uv run --with pillow python redraw.py <folder with stock-ref.png> [name ...]
import os, sys, urllib.request as u
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
sys.path.insert(0, os.environ.get('MESHY_PY') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../gun-remakes/originals'))
from meshy import paid, uri
OUT = sys.argv[1]
SAME = ('This is the rear half of an alien rifle from a video game, seen exactly from the side. Its shoulder stock at the right end looks like the tail fin of a fish: '
  'it fans out, has rays, and ends in a notched swept-back edge with a pointed upper tip. Redraw ONLY the shoulder stock and the pistol grip. Keep everything else in the picture exactly as it is: '
  'the body, the trigger ring, the glowing green parts, the colours, the position, the scale, the flat side view, the plain light grey background. The gun keeps its length. ')
END = (' Same painted style and the same iridescent violet, indigo, blue and magenta chitin as the body. No fan, no rays, no fin, no tail, no feathers, no spikes at the end, no holes, no text.')
P = {
  'shell': 'The new stock is a solid smooth rifle stock grown from the same alien shell: a nearly straight top line running back from the body, a slim neck, a slowly deepening rounded body and a smooth, slightly rounded vertical butt end, only half as tall as before. Its side is covered by three or four broad overlapping armour plates with thin dark seams across it, like the plates on the back of the gun. The pistol grip is a simple rounded handle with a blunt rounded bottom instead of a fin point.',
  'spine': 'The new stock is a slim, compact, tapered rifle stock: straight top line, a shallow curved underside, a blunt rounded butt with a dark smooth pad, a third as tall as before. One long smooth violet plate runs along it with a magenta sheen in its upper half and one thin dark seam along its length. The pistol grip is a simple rounded handle with a blunt rounded bottom instead of a fin point.',
}
def make(name):
    t = paid('image-to-image', {'ai_model': 'nano-banana-3', 'prompt': SAME + P[name] + END, 'reference_image_urls': [uri(Image.open(f'{OUT}/stock-ref.png'))], 'aspect_ratio': '3:2', 'background': 'opaque'}, 12, 'energy laser stock ' + name)
    u.urlretrieve(t['output']['image_urls'][0], f'{OUT}/stock-{name}.png'); print(name, Image.open(f'{OUT}/stock-{name}.png').size)
with ThreadPoolExecutor(2) as ex: list(ex.map(make, sys.argv[2:] or P))
