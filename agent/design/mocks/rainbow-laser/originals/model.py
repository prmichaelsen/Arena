# Builds the three alien guns on Meshy from the pictures paint.py made. Each build is checked and logged
# by the spend guard (30 credits each). Run:
#   reflect secret exec MESHY=meshy.api_key -- python3 model.py /tmp/laser-models [name ...]
import base64, json, os, subprocess, sys, time, urllib.request as u
from concurrent.futures import ThreadPoolExecutor
out = sys.argv[1]; here = os.path.dirname(os.path.abspath(__file__)); NAMES = ('gun-manta', 'gun-beetle', 'gun-nautilus')
H = {'Authorization': 'Bearer ' + os.environ['MESHY'], 'Content-Type': 'application/json'}; B = 'https://api.meshy.ai/openapi/v1/image-to-3d'
def call(url, d=None):
    for n in range(6):
        try: return json.load(u.urlopen(u.Request(url, json.dumps(d).encode() if d else None, H), timeout=60))
        except u.HTTPError as e: raise RuntimeError(f'HTTP {e.code} {e.read().decode()[:400]}')
        except Exception as e:
            if d: raise # never send the paid request twice
            time.sleep(5)
    raise RuntimeError('no answer')
def make(name):
    to = f'{out}/{name}'; os.makedirs(to, exist_ok=True)
    pic = 'data:image/jpeg;base64,' + base64.b64encode(open(f'{here}/{name}.jpg', 'rb').read()).decode()
    r = subprocess.run(['reflect', 'spend', 'check', '-p', 'meshy', '-e', '30', '-w', 'Arena Rainbow Laser model ' + name], capture_output=True, text=True)
    if r.returncode: print(name, 'refused:', (r.stdout + r.stderr)[:300], flush=True); return
    spend = r.stdout.split()[-1]; used = None
    try:
        i = call(B, {'image_url': pic, 'should_remesh': True, 'topology': 'triangle', 'target_polycount': 9000, 'should_texture': True, 'enable_pbr': True})['result']; print(name, 'task', i, flush=True)
        while (t := call(f'{B}/{i}'))['status'] not in ('SUCCEEDED', 'FAILED', 'CANCELED'): time.sleep(6)
        used = t.get('consumed_credits'); print(name, t['status'], t.get('task_error'), used, flush=True)
        if t['status'] == 'SUCCEEDED': u.urlretrieve(t['model_urls']['glb'], f'{to}/raw.glb'); u.urlretrieve(t['thumbnail_url'], f'{to}/thumb.png'); print(name, 'saved', flush=True)
    except Exception as e: print(name, 'error', e, flush=True)
    if used is not None: subprocess.run(['reflect', 'spend', 'settle', spend, '--actual', str(used)], capture_output=True)
with ThreadPoolExecutor(3) as ex: list(ex.map(make, sys.argv[2:] or NAMES))
