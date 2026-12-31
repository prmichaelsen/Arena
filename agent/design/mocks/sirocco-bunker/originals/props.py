# The two things in Sirocco's bunkers that were made on Meshy: a radar dish for the top and a bank of consoles for the upper floor. Run from here:
#   reflect secret exec K=replicate.api_token -- uv run --with pillow python3 props.py paint radar console      a picture of each, Nano Banana, 0.039 dollars
#   reflect secret exec MESHY=meshy.api_key -- uv run --with pillow python3 props.py build radar console        a model from each picture, 30 credits
# Then pack.py makes the files in assets/. The Meshy calls are the ones of the gun remakes; every paid call passes the spend guard first.
import json, os, subprocess, sys, time, urllib.request as u
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__)); COST = 0.039
TAIL = (' Human military engineering of the near future, rugged and used, for a desert bunker in an arena shooter video game. Olive drab and sand-coloured painted steel with chipped edges, bare dark metal joints, a few bolts, thin dust. '
  'Seen in three-quarter view from slightly above, the object alone and centred with empty margin, isolated on a plain light grey background, even studio light, no cast shadow, no text, no letters, no logo, no people. Clean highly detailed hard-surface game asset.')
P = {
  'radar': 'Concept art of one military radar dish on its mount. A round, shallow, solid parabolic dish of thick ribbed panels, tilted up a little, with a short stout feed horn on three thick struts in front of its middle. It is held from behind by a heavy yoke on a squat round turntable base with a small electronics box on its side. Compact and chunky, about as tall as it is wide, no thin wires, no fence.',
  'console': 'Concept art of one bank of military command consoles, a single solid piece of furniture standing on the floor: three workstations side by side in a straight row, together three times as wide as tall. Each has a sloped control desk with rows of buttons and switches, and above it one large upright screen glowing cool blue-green with a simple radar or map picture. Closed steel cabinets below with vents, flat straight back, flat bottom, no chairs, no loose cables.',
}
def curl(url, data=None):
    cmd = ['curl', '-sS', '-m', '90', '-H', '@-', '-H', 'content-type: application/json', '-H', 'Prefer: wait=60']
    if data: f = f'/tmp/props-{os.getpid()}.json'; json.dump(data, open(f, 'w')); cmd += ['--data-binary', '@' + f]
    return json.loads(subprocess.run(cmd + [url], input='Authorization: Bearer ' + os.environ['K'], capture_output=True, text=True).stdout, strict=False)
def paint(name):
    r = subprocess.run(['reflect', 'spend', 'check', '-p', 'replicate', '-e', str(COST), '-w', 'sirocco bunker picture ' + name], capture_output=True, text=True)
    if r.returncode: print(name, 'refused:', (r.stdout + r.stderr)[:300], flush=True); return
    call = r.stdout.split()[-1]; d = curl('https://api.replicate.com/v1/models/google/nano-banana/predictions', {'input': {'prompt': P[name.split('-')[0]] + TAIL, 'aspect_ratio': '1:1', 'output_format': 'jpg'}}); start = time.time()
    while d.get('status') in ('starting', 'processing') and time.time() - start < 150: time.sleep(2); d = curl(d['urls']['get'])
    url = d.get('output'); url = url[0] if isinstance(url, list) and url else url
    subprocess.run(['reflect', 'spend', 'settle', call, '--actual', str(COST) if url else '0'], capture_output=True)
    if not url: print(name, d.get('status'), str(d.get('error') or d.get('detail'))[:300], flush=True); return
    subprocess.run(['curl', '-sSL', '-o', f'{HERE}/{name}.jpg', url], check=True); print(name, 'ok', flush=True)
def build(name):
    sys.path.insert(0, HERE + '/../../gun-remakes/originals')
    from PIL import Image
    from meshy import note, paid, uri
    pic = uri(Image.open(f'{HERE}/{name}.jpg'))
    t = paid('image-to-3d', {'image_url': pic, 'ai_model': 'meshy-7.5', 'texture_model': 'meshy-7', 'texture_resolution': '2k', 'texture_image_url': pic, 'enable_pbr': True, 'should_texture': True,
      'should_remesh': True, 'topology': 'triangle', 'target_polycount': 9000, 'image_enhancement': False}, 35, f'sirocco bunker {name}, model')
    note(HERE, t, name + '-raw'); u.urlretrieve(t['output']['model_urls']['glb'], f'{HERE}/{name}-raw.glb'); print(name, 'faces', t['output'].get('face_count'), os.path.getsize(f'{HERE}/{name}-raw.glb'), flush=True)
what, *names = sys.argv[1:]
if what == 'paint':
    for n in names: paint(n); time.sleep(4)
else:
    with ThreadPoolExecutor(3) as ex: list(ex.map(build, names))
