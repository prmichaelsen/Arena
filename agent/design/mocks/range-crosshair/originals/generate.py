# The Range Beam crosshair, four marks, from FLUX 1.1 Pro on Replicate: white on black, so brightness becomes opacity. Run:
#   reflect secret exec K=replicate.api_token -- python3 generate.py [name ...]
import json, os, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__))
TAIL = ' Pure white crisp flat vector shapes on a pure solid black background, perfectly centered, perfectly symmetrical, flat front view, square. Exactly four separate small marks, one at the top, one at the bottom, one at the left and one at the right, all pointing at the center, with a very large completely empty black center and empty black corners. No circle, no ring, no lines through the center, no text, no letters, no numbers, no gun, no scenery, no glow, no gradient.'
ONE = ' One single small flat icon in the middle of the picture, pure white crisp flat vector shape on a pure solid black background, perfectly left-right symmetrical, wide and short, lots of empty black space around it. No circle, no ring, no frame, no crosshair, no text, no letters, no glow, no gradient, no shading, no 3D.'
P = {
  # one mark each, used on all four sides; the four after them are whole crosshairs, which all came back as rings
  'one-visor': 'A futuristic video game HUD bracket icon: a wide shallow downward-pointing chevron made of three separate angular armor plates with thin black gaps between them, a small solid triangle under the middle pointing down.',
  'one-wing': 'A sleek sci-fi emblem shaped like a pair of thin swept blades spreading left and right from a small diamond in the middle, sharp tips, thin black cut lines.',
  'one-fork': 'An alien technology glyph: a wide flat bracket with short prongs pointing down at both ends, a sharp spike pointing down in the middle, split by thin black gaps.',
  'one-arc': 'A sci-fi targeting HUD segment: a short wide gently curved bar broken into five plates, thicker in the middle, with a thin second line under it and a small arrowhead pointing down.',
  'petals': 'Sci-fi video game crosshair for an energy beam weapon: four identical sleek armored petal-shaped brackets, each a wide shallow curved blade with a small notch and a thin inner accent line.',
  'chevrons': 'Futuristic video game HUD crosshair: four identical bold layered chevrons, each a thick wide V with a smaller thin V nested inside it and two tiny side ticks.',
  'alien': 'Alien technology video game crosshair: four identical ornate angular glyph brackets, each a wide curved blade split by thin gaps with a small diamond in the middle.',
  'emitter': 'Sci-fi energy projector crosshair: four identical short wide arc segments, each made of three broken plates with a small triangle pointing to the center.',
}
def curl(url, data=None):
    cmd = ['curl', '-sS', '-m', '90', '-H', '@-', '-H', 'content-type: application/json', '-H', 'Prefer: wait=60']
    if data: cmd += ['--data-raw', json.dumps(data)]
    return json.loads(subprocess.run(cmd + [url], input='Authorization: Bearer ' + os.environ['K'], capture_output=True, text=True).stdout)
def make(name):
    r = subprocess.run(['reflect', 'spend', 'check', '-p', 'replicate', '-e', '0.04', '-w', 'range beam crosshair ' + name], capture_output=True, text=True)
    if r.returncode: print(name, 'refused:', (r.stdout + r.stderr)[:300], flush=True); return
    call = r.stdout.split()[-1]
    d = curl('https://api.replicate.com/v1/models/black-forest-labs/flux-1.1-pro/predictions', {'input': {'prompt': P[name] + (ONE if name.startswith('one') else TAIL), 'aspect_ratio': '1:1', 'output_format': 'png', 'seed': 7}})
    start = time.time()
    while d.get('status') in ('starting', 'processing') and time.time() - start < 120:
        time.sleep(2); d = curl(d['urls']['get'])
    url = d.get('output'); url = url[0] if isinstance(url, list) and url else url
    subprocess.run(['reflect', 'spend', 'settle', call, '--actual', '0.04' if url else '0'], capture_output=True)
    if not url: print(name, d.get('status'), str(d.get('error') or d.get('detail'))[:300], flush=True); return
    subprocess.run(['curl', '-sSL', '-o', os.path.join(HERE, name + '.png'), url], check=True); print(name, 'ok', flush=True)
with ThreadPoolExecutor(4) as ex: list(ex.map(make, sys.argv[1:] or P))
