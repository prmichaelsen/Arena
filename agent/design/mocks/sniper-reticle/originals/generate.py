# Sniper scope reticles from FLUX 1.1 Pro on Replicate: white on black, so brightness becomes opacity. Run:
#   reflect secret exec K=replicate.api_token -- python3 generate.py [name ...]
import json, os, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__))
TAIL = ' Pure white thin crisp vector line art on a pure solid black background, perfectly centered, perfectly symmetrical, flat front view, square, open empty center, lots of black empty space, no text, no letters, no numbers, no gun, no scenery, no glow.'
P = {
  'milspec': 'Sniper rifle scope reticle overlay: fine crosshair lines that thicken into bold bars towards the edge, small evenly spaced mil-dot tick marks along all four arms, a thin inner circle.',
  'scifi': 'Futuristic sci-fi sniper scope HUD reticle: thin concentric broken arc segments, fine crosshair with a gap in the middle, small tick marks around the outer ring, four small chevrons pointing inward.',
  'hunter': 'Alien hunter targeting reticle: three nested thin arcs, triangular brackets pointing at the center, fine range ticks on a segmented outer ring, sleek video game HUD.',
  'rangefinder': 'High tech rangefinder scope reticle: fine cross lines with graduated ruler ticks, a segmented degree ring near the edge, corner brackets around an open center.',
}
def curl(url, data=None):
    cmd = ['curl', '-sS', '-m', '90', '-H', '@-', '-H', 'content-type: application/json', '-H', 'Prefer: wait=60']
    if data: cmd += ['--data-raw', json.dumps(data)]
    return json.loads(subprocess.run(cmd + [url], input='Authorization: Bearer ' + os.environ['K'], capture_output=True, text=True).stdout)
def make(name):
    r = subprocess.run(['reflect', 'spend', 'check', '-p', 'replicate', '-e', '0.04', '-w', 'sniper reticle ' + name], capture_output=True, text=True)
    if r.returncode: print(name, 'refused:', (r.stdout + r.stderr)[:300], flush=True); return
    call = r.stdout.split()[-1]
    d = curl('https://api.replicate.com/v1/models/black-forest-labs/flux-1.1-pro/predictions', {'input': {'prompt': P[name] + TAIL, 'aspect_ratio': '1:1', 'output_format': 'png', 'seed': 7}})
    start = time.time()
    while d.get('status') in ('starting', 'processing') and time.time() - start < 120:
        time.sleep(2); d = curl(d['urls']['get'])
    url = d.get('output'); url = url[0] if isinstance(url, list) and url else url
    subprocess.run(['reflect', 'spend', 'settle', call, '--actual', '0.04' if url else '0'], capture_output=True)
    if not url: print(name, d.get('status'), str(d.get('error') or d.get('detail'))[:300], flush=True); return
    subprocess.run(['curl', '-sSL', '-o', os.path.join(HERE, name + '.png'), url], check=True); print(name, 'ok', flush=True)
with ThreadPoolExecutor(4) as ex: list(ex.map(make, sys.argv[1:] or P))
