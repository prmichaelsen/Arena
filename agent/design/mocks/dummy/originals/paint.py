# Picture of the practice dummy from FLUX 1.1 Pro on Replicate; Meshy builds the model from it. Run:
#   reflect secret exec K=replicate.api_token -- python3 paint.py
import json, os, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__))
TAIL = ' Full body, standing upright in a symmetrical T-pose with both arms straight out to the sides and legs slightly apart, exact front view, the whole figure in frame with empty margin, isolated on a plain light grey background, even studio lighting, no shadow, no text, no logo. Highly detailed video game character concept art.'
P = {
  'tpose': 'A crash test dummy: matte yellow moulded plastic body panels with scuffs and seams, exposed black steel ball joints at the neck, shoulders, elbows, hips and knees, black ribbed rubber waist, round black and yellow quartered crash test markers on the chest and the sides of the head, a smooth faceless head with a panel seam, simple black mitten hands and black boots.',
}
def curl(url, data=None):
    cmd = ['curl', '-sS', '-m', '90', '-H', '@-', '-H', 'content-type: application/json', '-H', 'Prefer: wait=60']
    if data: cmd += ['--data-raw', json.dumps(data)]
    return json.loads(subprocess.run(cmd + [url], input='Authorization: Bearer ' + os.environ['K'], capture_output=True, text=True).stdout)
def make(name):
    r = subprocess.run(['reflect', 'spend', 'check', '-p', 'replicate', '-e', '0.04', '-w', 'practice dummy picture ' + name], capture_output=True, text=True)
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
