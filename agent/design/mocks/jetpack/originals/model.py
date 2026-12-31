# Builds the three jetpacks on Meshy from the pictures paint.py made, with the painted flames and nozzle spikes
# cut off first (the game draws its own flames). Needs Pillow. Each build is checked and logged by the spend guard. Run:
#   reflect secret exec MESHY=meshy.api_key -- uv run --with pillow python3 model.py /tmp/jetpack-models [name ...]
import base64, io, json, os, subprocess, sys, time, urllib.request as u
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
out = sys.argv[1]; here = os.path.dirname(os.path.abspath(__file__)); CUT = {'turbine': 836, 'twin': 826, 'wing': 866} # the row where the flames start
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
    im = Image.open(f'{here}/{name}.jpg').convert('RGB'); im.paste(im.getpixel((4, 4)), (0, CUT[name], *im.size)); im.save(f'{to}/sent.jpg', quality=95)
    pic = 'data:image/jpeg;base64,' + base64.b64encode(open(f'{to}/sent.jpg', 'rb').read()).decode()
    r = subprocess.run(['reflect', 'spend', 'check', '-p', 'meshy', '-e', '30', '-w', 'Arena jetpack model ' + name], capture_output=True, text=True)
    if r.returncode: print(name, 'refused:', (r.stdout + r.stderr)[:300], flush=True); return
    spend = r.stdout.split()[-1]; used = None
    try:
        i = call(B, {'image_url': pic, 'should_remesh': True, 'topology': 'triangle', 'target_polycount': 9000, 'should_texture': True, 'enable_pbr': True})['result']; print(name, 'task', i, flush=True)
        while (t := call(f'{B}/{i}'))['status'] not in ('SUCCEEDED', 'FAILED', 'CANCELED'): time.sleep(6)
        used = t.get('consumed_credits'); print(name, t['status'], t.get('task_error'), used, flush=True)
        if t['status'] == 'SUCCEEDED': u.urlretrieve(t['model_urls']['glb'], f'{to}/raw.glb'); u.urlretrieve(t['thumbnail_url'], f'{to}/thumb.png'); print(name, 'saved', flush=True)
    except Exception as e: print(name, 'error', e, flush=True)
    if used is not None: subprocess.run(['reflect', 'spend', 'settle', spend, '--actual', str(used)], capture_output=True)
with ThreadPoolExecutor(3) as ex: list(ex.map(make, sys.argv[2:] or CUT))
