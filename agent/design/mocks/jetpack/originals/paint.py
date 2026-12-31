# Pictures of the jetpack from FLUX 1.1 Pro on Replicate; Meshy builds the model from one. Run:
#   reflect secret exec K=replicate.api_token -- python3 paint.py [name ...]
import json, os, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__))
TAIL = ' Three-quarter view from behind and slightly above, the whole jetpack upright and alone in frame with empty margin, nobody wearing it, engines off with no flames and no smoke, isolated on a plain light grey background, even studio lighting, no shadow, no person, no text, no logo. Highly detailed hard-surface video game equipment concept art, brushed silver and dark gunmetal armour plates with fine panel lines, bolts, scratches and worn edges, vivid saturated cyan glowing parts.'
P = {
  'twin': 'A compact military sci-fi jetpack: two fat vertical fuel tanks side by side joined by an armoured spine, a glowing cyan ring around each tank and a glowing cyan cap on top, one big flared rocket nozzle under each tank pointing straight down, thick fuel hoses, two padded shoulder straps on the front.',
  'turbine': 'A heavy sci-fi jetpack with two big vertical turbine engines side by side: round air intakes with visible fan blades on top edged by glowing cyan rings, ribbed engine housings, vectored exhaust nozzles pointing straight down, an armoured power unit with a glowing cyan core between them, two padded shoulder straps on the front.',
  'wing': 'A sleek sci-fi jetpack: a slim armoured central body with a glowing cyan reactor strip down the middle, two short swept stub wings folded out to the sides, one rocket thruster pod under each wing root pointing straight down, glowing cyan edge lights, two padded shoulder straps on the front.',
}
def curl(url, data=None):
    cmd = ['curl', '-sS', '-m', '90', '-H', '@-', '-H', 'content-type: application/json', '-H', 'Prefer: wait=60']
    if data: cmd += ['--data-raw', json.dumps(data)]
    return json.loads(subprocess.run(cmd + [url], input='Authorization: Bearer ' + os.environ['K'], capture_output=True, text=True).stdout)
def make(name):
    r = subprocess.run(['reflect', 'spend', 'check', '-p', 'replicate', '-e', '0.04', '-w', 'jetpack picture ' + name], capture_output=True, text=True)
    if r.returncode: print(name, 'refused:', (r.stdout + r.stderr)[:300], flush=True); return
    call = r.stdout.split()[-1]
    d = curl('https://api.replicate.com/v1/models/black-forest-labs/flux-1.1-pro/predictions', {'input': {'prompt': P[name] + TAIL, 'aspect_ratio': '1:1', 'output_format': 'jpg', 'output_quality': 95, 'seed': 11}})
    start = time.time()
    while d.get('status') in ('starting', 'processing') and time.time() - start < 120:
        time.sleep(2); d = curl(d['urls']['get'])
    url = d.get('output'); url = url[0] if isinstance(url, list) and url else url
    subprocess.run(['reflect', 'spend', 'settle', call, '--actual', '0.04' if url else '0'], capture_output=True)
    if not url: print(name, d.get('status'), str(d.get('error') or d.get('detail'))[:300], flush=True); return
    subprocess.run(['curl', '-sSL', '-o', os.path.join(HERE, name + '.jpg'), url], check=True); print(name, 'ok', flush=True)
with ThreadPoolExecutor(3) as ex: list(ex.map(make, sys.argv[1:] or P))
