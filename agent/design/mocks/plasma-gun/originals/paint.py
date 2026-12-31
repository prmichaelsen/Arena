# Pictures of the plasma gun from FLUX 1.1 Pro on Replicate; Meshy builds the model from one. Run:
#   reflect secret exec K=replicate.api_token -- python3 paint.py [name ...]
import json, os, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__))
TAIL = ' Exact flat side profile view, barrel pointing left, the whole weapon in frame with empty margin, isolated on a plain light grey background, even studio lighting, no shadow, no hands, no text, no logo. Highly detailed hard-surface video game weapon concept art, worn dark gunmetal and matte black armour plates with fine panel lines, scratches and brushed steel edges, vivid saturated electric blue glowing parts.'
P = {
  'coil': 'A chunky sci-fi plasma rifle: a glowing blue glass plasma chamber in the middle of the body wrapped by three thick metal coil rings, a short heavy barrel with a wide vented muzzle, a pistol grip under the rear, blue energy conduits running along the side.',
  'claw': 'A compact alien-tech plasma cannon: a bulky rounded body, the front splits into two thick prongs holding a glowing blue plasma core between them, armoured plates with glowing blue seams, a pistol grip under the rear.',
  'tank': 'A heavy industrial plasma gun: a big cylindrical glowing blue plasma canister mounted on top of the body, cooling fins, thick pipes feeding a stout barrel with a glowing blue ring at the muzzle, a pistol grip under the rear.',
}
def curl(url, data=None):
    cmd = ['curl', '-sS', '-m', '90', '-H', '@-', '-H', 'content-type: application/json', '-H', 'Prefer: wait=60']
    if data: cmd += ['--data-raw', json.dumps(data)]
    return json.loads(subprocess.run(cmd + [url], input='Authorization: Bearer ' + os.environ['K'], capture_output=True, text=True).stdout)
def make(name):
    r = subprocess.run(['reflect', 'spend', 'check', '-p', 'replicate', '-e', '0.04', '-w', 'plasma gun picture ' + name], capture_output=True, text=True)
    if r.returncode: print(name, 'refused:', (r.stdout + r.stderr)[:300], flush=True); return
    call = r.stdout.split()[-1]
    d = curl('https://api.replicate.com/v1/models/black-forest-labs/flux-1.1-pro/predictions', {'input': {'prompt': P[name] + TAIL, 'aspect_ratio': '3:2', 'output_format': 'jpg', 'output_quality': 95, 'seed': 11}})
    start = time.time()
    while d.get('status') in ('starting', 'processing') and time.time() - start < 120:
        time.sleep(2); d = curl(d['urls']['get'])
    url = d.get('output'); url = url[0] if isinstance(url, list) and url else url
    subprocess.run(['reflect', 'spend', 'settle', call, '--actual', '0.04' if url else '0'], capture_output=True)
    if not url: print(name, d.get('status'), str(d.get('error') or d.get('detail'))[:300], flush=True); return
    subprocess.run(['curl', '-sSL', '-o', os.path.join(HERE, name + '.jpg'), url], check=True); print(name, 'ok', flush=True)
with ThreadPoolExecutor(3) as ex: list(ex.map(make, sys.argv[1:] or P))
