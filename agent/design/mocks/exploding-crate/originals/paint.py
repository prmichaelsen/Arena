# Pictures of the exploding crate, three looks, from Nano Banana on Replicate; Meshy builds the models from them (model.py).
# mark.png, the side of the crate the game had, goes along so that the flame and the orange stay. Run:
#   reflect secret exec K=replicate.api_token -- python3 paint.py [look[-n] ...]
import base64, json, os, subprocess, sys, time
HERE = os.path.dirname(os.path.abspath(__file__)); COST = 0.039
HEAD = ('Concept art of one hazardous explosive crate for a sci-fi arena shooter video game. The reference picture shows the flat side of the old, plain crate: keep its strong saturated orange as the main colour and keep its flame symbol, '
  'a pointed flame in black with a pale yellow heart, large in the middle of every visible side. Redesign everything else. ')
TAIL = (' The whole thing is an exact cube, as wide as it is tall as it is deep, and fills that cube: flat bottom, nothing sticks out, no handles, no legs. Ancient-alien monumental architecture style: big angular planes, sharp chamfered bevels, '
  'layered interlocking metal plates, stepped facets, thin glowing amber seams between the plates. All four sides are identical. Seen in three-quarter view from slightly above, two sides and the top visible, the crate alone and centred with empty margin, '
  'isolated on a plain light grey background, even studio light, no cast shadow, no text, no letters, no logo, no people. Clean highly detailed hard-surface game asset.')
P = {
  'plate': 'Heavy orange-enamelled armour plates in two layers, cut on long diagonals, over a dark gunmetal body; the outer plates leave an angular six-sided recess in the middle of each side, and the flame symbol sits in it. Dark bevelled metal corners.',
  'cradle': 'A solid block of orange armoured glass and plates, glowing faintly from inside, gripped by eight thick angular gunmetal corner claws that taper to points along the edges of the cube; the flame symbol stands on a raised orange six-sided plate in the middle of each side.',
  'vault': 'A faceted vault: each side is a shallow stepped pyramid turned inwards, orange frames one inside the other getting deeper, with notched corners and glowing amber channels running from the corners to the middle, where the flame symbol is on a flat dark-edged orange plate.',
  'monolith': 'It looks like a small piece of a colossal ancient alien monument: each side has two tall trapezoid buttresses of pale brushed silver-grey metal, sharply bevelled and leaning together towards the top, and between them a wide sunken orange panel in the shape of a pointed arch cut off flat, carrying the flame symbol. Fine etched angular line-work like circuit paths in the metal, deep V-shaped notches in the top edges, a bright amber light line down each inner edge. No round shapes, no screws, no rivets, no octagons.',
  'chevron': 'Each side is built of three overlapping orange metal plates cut as broad downward-pointing chevrons, stepped one behind the other like folded armour, their edges razor sharp and bevelled, with dark silver-grey metal wedges filling the corners and bright amber light in the gaps between the chevrons; the flame symbol is on the front plate. Long diagonal lines everywhere, knife-edged facets, fine etched angular line-work. No round shapes, no screws, no rivets, no octagons.',
  'shard': 'Each side is split by long slanting cuts into five large interlocking orange and silver-grey metal shards that fit together like a puzzle, at slightly different depths, mirrored left and right, all pointing at a tall pointed six-sided orange shield in the middle that carries the flame symbol; bright amber light glows out of every cut. Knife-edged facets, monumental and precise, fine etched angular line-work. No round shapes, no screws, no rivets, no octagons.',
}
def curl(url, data=None):
    cmd = ['curl', '-sS', '-m', '90', '-H', '@-', '-H', 'content-type: application/json', '-H', 'Prefer: wait=60']
    if data: f = f'/tmp/crate-paint-{os.getpid()}.json'; json.dump(data, open(f, 'w')); cmd += ['--data-binary', '@' + f]
    out = subprocess.run(cmd + [url], input='Authorization: Bearer ' + os.environ['K'], capture_output=True, text=True).stdout
    return json.loads(out, strict=False)
def make(name):
    r = subprocess.run(['reflect', 'spend', 'check', '-p', 'replicate', '-e', str(COST), '-w', 'exploding crate picture ' + name], capture_output=True, text=True)
    if r.returncode: print(name, 'refused:', (r.stdout + r.stderr)[:300], flush=True); return
    call = r.stdout.split()[-1]; ref = 'data:image/png;base64,' + base64.b64encode(open(HERE + '/mark.png', 'rb').read()).decode()
    d = curl('https://api.replicate.com/v1/models/google/nano-banana/predictions', {'input': {'prompt': HEAD + P[name.split('-')[0]] + TAIL, 'image_input': [ref], 'aspect_ratio': '1:1', 'output_format': 'jpg'}}); start = time.time()
    while d.get('status') in ('starting', 'processing') and time.time() - start < 150: time.sleep(2); d = curl(d['urls']['get'])
    url = d.get('output'); url = url[0] if isinstance(url, list) and url else url
    subprocess.run(['reflect', 'spend', 'settle', call, '--actual', str(COST) if url else '0'], capture_output=True)
    if not url: print(name, d.get('status'), str(d.get('error') or d.get('detail'))[:300], flush=True); return
    subprocess.run(['curl', '-sSL', '-o', f'{HERE}/{name}.jpg', url], check=True); print(name, 'ok', flush=True)
for name in sys.argv[1:] or P: make(name); time.sleep(8)
