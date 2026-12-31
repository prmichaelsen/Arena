# Films of an explosion on black, from two video models on Replicate; flipbook.py cuts one into the picture the game plays. Run:
#   reflect secret exec K=replicate.api_token -- python3 film.py <name> <model> [take]
import base64, json, os, subprocess, sys, time
HERE = os.path.dirname(os.path.abspath(__file__))
LOOK = 'Visual effects stock footage element: one single explosion isolated on a pure solid black background. The camera is completely locked, no zoom, no pan, no cuts. The explosion is exactly in the middle of the picture and stays well inside it, never touching the edges. No ground, no horizon, no objects, no people, no text. '
P = {
  'fuel': 'It starts at once in the first frame with a blinding white-hot flash, bursts outward within a fraction of a second into a round billowing orange and yellow gasoline fireball with rolling curls of flame and sharp detail, then the flames cool to deep red and turn into thick dark grey smoke that rises slowly, thins and is gone. High speed camera, photorealistic, film explosion.',
  'burst': 'It starts at once in the first frame with a white flash, then a violent spherical burst of fire in every direction, bright yellow core, orange tongues of flame with crisp edges, streaking sparks and small burning fragments flying outward, quickly breaking up into separate curling flames and brown grey smoke puffs that fade away to pure black. High speed camera, photorealistic, war film explosion.',
  'void': 'The picture is pure black and empty. Then in the very middle, floating in empty black space, there is a sudden blinding flash and a round gasoline fireball bursts outward very fast in all directions, white-yellow core, rolling curls of orange flame with sharp detail, like a sphere. The flames cool to deep red and turn into curling grey smoke, which spreads, thins out and disappears until the picture is pure black again. Nothing else is visible, no floor, no reflection, no light on any surface. High speed camera, photorealistic film explosion.',
}
BLACK = 'data:image/png;base64,' + base64.b64encode(open(os.path.join(HERE, 'black.png'), 'rb').read()).decode() if os.path.exists(os.path.join(HERE, 'black.png')) else None
MODELS = {
  'wan': ('wan-video/wan-2.2-t2v-fast', 0.05, lambda p: {'prompt': p, 'num_frames': 81, 'resolution': '480p', 'aspect_ratio': '16:9', 'interpolate_output': False, 'frames_per_second': 16}),
  'black': ('bytedance/seedance-1-pro-fast', 0.075, lambda p: {'prompt': p, 'duration': 5, 'resolution': '480p', 'camera_fixed': True, 'image': BLACK}), # starts from an all-black picture
  'seedance': ('bytedance/seedance-1-pro-fast', 0.075, lambda p: {'prompt': p, 'duration': 5, 'resolution': '480p', 'aspect_ratio': '1:1', 'camera_fixed': True}),
}
def curl(url, data=None):
    cmd = ['curl', '-sS', '-m', '90', '-H', '@-', '-H', 'content-type: application/json']
    if data: cmd += ['--data-raw', json.dumps(data)]
    return json.loads(subprocess.run(cmd + [url], input='Authorization: Bearer ' + os.environ['K'], capture_output=True, text=True).stdout, strict=False)
name, model = sys.argv[1:3]; take = sys.argv[3] if len(sys.argv) > 3 else ''
where, price, ask = MODELS[model]
r = subprocess.run(['reflect', 'spend', 'check', '-p', 'replicate', '-e', str(price), '-w', f'crate explosion film {name} {model}'], capture_output=True, text=True)
if r.returncode: sys.exit('refused: ' + (r.stdout + r.stderr)[:400])
call = r.stdout.split()[-1]
for _ in range(6): # with little credit left Replicate takes six a minute from the whole account, and says how long to wait
    d = curl(f'https://api.replicate.com/v1/models/{where}/predictions', {'input': ask(LOOK + P[name])})
    if d.get('status') != 429: break
    time.sleep(d.get('retry_after', 10) + 2)
start = time.time()
while d.get('status') in ('starting', 'processing') and time.time() - start < 240: time.sleep(3); d = curl(d['urls']['get'])
url = d.get('output'); url = url[0] if isinstance(url, list) and url else url
subprocess.run(['reflect', 'spend', 'settle', call, '--actual', str(price if url else 0)], capture_output=True)
if not url: sys.exit(f"{name} {model} {d.get('status')} {str(d.get('error') or d.get('detail'))[:400]}")
subprocess.run(['curl', '-sSL', '-o', os.path.join(HERE, f'{name}-{model}{take}.mp4'), url], check=True); print(name, model, 'ok', round(time.time() - start), 's')
