# Pictures of the hover bike's gun (Plasma Bolts), in the style of the Energy Laser's Manta, for model.py to build from.
# The Manta's own picture, without its stock, is the style reference. Run from this folder:
#   reflect secret exec K=replicate.api_token -- python3 paint.py replicate <name> <file to write>
#   reflect secret exec MESHY=meshy.api_key -- python3 paint.py meshy <name> <file to write> [picture to start from]
# Replicate's nano-banana comes first. When that account is out of credit, Meshy has the same picture model.
import json, os, subprocess, sys, urllib.request as u
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE + '/../../gun-remakes/originals')
import meshy
from PIL import Image
STYLE = ('Use exactly the style of the weapon in the reference picture: the same species of alien weapon, grown rather than built, overlapping plates of deep violet and indigo iridescent chitin with bright magenta highlights and thin dark seams, '
  'and a long glowing teal slit along the flank. Plain light grey background, even studio light, no shadow, no text, no logo, no hands, the whole object in frame with an empty margin. ')
P = {
  'side': 'Draw a new weapon: the gun pod that is bolted to the side of a hover bike. It is short and stout, about three times as long as it is tall. ' + STYLE +
    'Exact flat side view, muzzle pointing left. An arched hull like a manta ray, thickest a little behind the middle, that sweeps forward into a short strong barrel. The muzzle is three curved petals held open round a core of glowing magenta energy. '
    'The back end is closed and rounded, like the back of a beetle. On its underside sits one short thick smooth mounting foot. It is a vehicle weapon: no grip, no trigger, no trigger guard, no shoulder stock, no tail, no fan, no fins at the back, no scope.',
  'top': 'This picture shows one alien gun pod in exact side view, muzzle pointing left. Draw the same object, unchanged, seen exactly from above, muzzle still pointing left, at the same length and in the same place in the picture. '
    'Seen from above it is a slim symmetrical teardrop, widest a little behind the middle, about a quarter as wide as it is long, with the plates meeting along a ridge down the middle of its back and the same glowing teal slit just visible along both flanks. The three open petals and the glowing magenta core are at the left end. '
    'The same colours, materials and light, plain light grey background, no shadow, no text.',
}
how, name, out = sys.argv[1:4]; start = sys.argv[4] if len(sys.argv) > 4 else HERE + '/style.png'
if how == 'meshy':
    t = meshy.paid('image-to-image', {'ai_model': 'nano-banana-3', 'prompt': P[name], 'reference_image_urls': [meshy.uri(Image.open(start))], 'aspect_ratio': '3:2', 'background': 'opaque'}, 12, f'hover bike gun, {name} picture')
    url = t['output']['image_urls'][0]
else:
    r = subprocess.run(['reflect', 'spend', 'check', '-p', 'replicate', '-e', '0.04', '-w', f'hover bike gun, {name} picture'], capture_output=True, text=True)
    if r.returncode: sys.exit('refused: ' + (r.stdout + r.stderr)[:300])
    q = u.Request('https://api.replicate.com/v1/models/google/nano-banana/predictions', json.dumps({'input': {'prompt': P[name], 'image_input': [meshy.uri(Image.open(start))], 'aspect_ratio': '3:2', 'output_format': 'png'}}).encode(),
      {'Authorization': 'Bearer ' + os.environ['K'], 'Content-Type': 'application/json', 'Prefer': 'wait=60', 'User-Agent': 'curl/8.5'})
    try: d = json.loads(u.urlopen(q, timeout=90).read().decode(), strict=False)
    except u.HTTPError as e: d = {'error': f'HTTP {e.code} {e.read().decode()[:300]}'}
    url = d.get('output'); subprocess.run(['reflect', 'spend', 'settle', r.stdout.split()[-1], '--actual', '0.04' if url else '0'], capture_output=True)
    if not url: sys.exit(f"no picture: {d.get('status')} {d.get('error') or d.get('detail')}")
open(out, 'wb').write(u.urlopen(u.Request(url, headers={'User-Agent': 'curl/8.5'}), timeout=90).read()); print(Image.open(out).size, out)
