# Pictures of the Seismic Pulse, the machine worn on the back, from FLUX 1.1 Pro on Replicate; Meshy builds the model from one. Run:
#   reflect secret exec K=replicate.api_token -- python3 paint.py [name ...]
import json, os, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__))
TAIL = ' Three-quarter view from behind and slightly above, the whole machine alone in frame with empty margin, nobody wearing it, isolated on a plain light grey background, even studio lighting, no shadow, no person, no text, no logo. Highly detailed hard-surface video game equipment concept art, heavy industrial machinery, worn dark gunmetal and matte black armour plates with fine panel lines, bolts, scratches and brushed steel edges, vivid saturated hot pink glowing parts.'
P = {
  'drum': 'A massive backpack-mounted seismic shockwave generator: a huge horizontal steel drum with a glowing hot pink reactor ring on each end, a big round thumper plate with concentric glowing pink rings facing backward, two thick exhaust stacks on top, heavy pistons down the sides, thick hydraulic hoses, two padded shoulder straps on the front.',
  'hammer': 'A massive backpack-mounted seismic pile driver: one enormous vertical piston hammer in an open armoured frame, a glowing hot pink energy core behind a cage in the middle, coil springs, thick hydraulic cylinders on both sides, cooling fins, a wide round stamping foot at the bottom, two padded shoulder straps on the front.',
  'reactor': 'A massive backpack-mounted seismic reactor: a big glowing hot pink spherical core held by three thick steel rings like a gyroscope, set in a heavy armoured engine block with exhaust pipes, pressure tanks on both sides, thick cables, vents glowing pink, two padded shoulder straps on the front.',
}
def curl(url, data=None):
    cmd = ['curl', '-sS', '-m', '90', '-H', '@-', '-H', 'content-type: application/json', '-H', 'Prefer: wait=60']
    if data: cmd += ['--data-raw', json.dumps(data)]
    return json.loads(subprocess.run(cmd + [url], input='Authorization: Bearer ' + os.environ['K'], capture_output=True, text=True).stdout)
def make(name):
    r = subprocess.run(['reflect', 'spend', 'check', '-p', 'replicate', '-e', '0.04', '-w', 'seismic pulse picture ' + name], capture_output=True, text=True)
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
