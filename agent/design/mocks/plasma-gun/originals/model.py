# Builds the 3D plasma gun on Meshy from one of the pictures paint.py made. Run:
#   reflect secret exec MESHY=meshy.api_key -- python3 model.py coil /tmp/plasma-model
import base64, json, os, sys, time, urllib.request as u
name, out = sys.argv[1:3]; here = os.path.dirname(os.path.abspath(__file__)); os.makedirs(out, exist_ok=True)
H = {'Authorization': 'Bearer ' + os.environ['MESHY'], 'Content-Type': 'application/json'}; B = 'https://api.meshy.ai/openapi/v1/image-to-3d'
def call(url, d=None):
    for n in range(6):
        try: return json.load(u.urlopen(u.Request(url, json.dumps(d).encode() if d else None, H), timeout=60))
        except u.HTTPError as e: print('HTTP', e.code, e.read().decode()[:600], flush=True); sys.exit(1)
        except Exception as e:
            print('retry', repr(e)[:200], flush=True)
            if d: sys.exit(1) # never send the paid request twice
            time.sleep(5)
pic = 'data:image/jpeg;base64,' + base64.b64encode(open(f'{here}/{name}.jpg', 'rb').read()).decode()
i = call(B, {'image_url': pic, 'should_remesh': True, 'topology': 'triangle', 'target_polycount': 9000, 'should_texture': True, 'enable_pbr': True})['result']; print('task', i, flush=True)
while True:
    t = call(f'{B}/{i}')
    if t['status'] in ('SUCCEEDED', 'FAILED', 'CANCELED'): break
    print(t['status'], t.get('progress'), flush=True); time.sleep(8)
json.dump({k: v for k, v in t.items() if 'url' not in k}, open(f'{out}/task.json', 'w'), indent=1); print(t['status'], t.get('task_error'), t.get('consumed_credits'), flush=True)
if t['status'] != 'SUCCEEDED': sys.exit(1)
u.urlretrieve(t['model_urls']['glb'], f'{out}/raw.glb'); u.urlretrieve(t['thumbnail_url'], f'{out}/thumb.png')
for k, v in (t.get('texture_urls') or [{}])[0].items(): u.urlretrieve(v, f'{out}/{k}.png')
print(os.listdir(out), flush=True)
