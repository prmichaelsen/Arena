# Pictures for the Range Beam's sight from Nano Banana (Gemini 2.5 Flash Image) on Replicate: four arcs of an alien ring, white
# on black, so brightness becomes opacity; cut.py makes the game's stencil from one of them. 0.039 dollars a picture. Run:
#   reflect secret exec K=replicate.api_token -- python3 paint.py [name ...] [take]
import json, os, subprocess, sys, time
HERE = os.path.dirname(os.path.abspath(__file__)); PRICE = '0.039'
HEAD = 'A flat black and white stencil graphic, square image. On a pure solid black background there are exactly FOUR separate curved arc segments, all lying on one same large invisible circle centred in the image that almost touches the image edges: one arc at the top, one at the bottom, one at the left, one at the right. Each arc covers about 50 degrees of the circle. Between neighbouring arcs, at the four diagonals, there is a wide completely empty black gap. All four arcs are identical copies, rotated by 90 degrees. '
TAIL = ' Everything is pure white crisp flat vector shapes, no grey, no glow, no gradient, no shading. The whole middle of the image is completely empty black: no crosshair, no lines, no dot, nothing. No complete circle, no thin ring connecting the arcs, no text, no human letters, no numbers. Targeting sight of an alien species, not of a human gun.'
P = {
  'glyph': 'Each arc is a thick band filled with a row of flowing alien writing: curved hooks, crescents, dots and teardrops, cut out of the band like carved script, between two thin curved edge lines.',
  'spine': 'Each arc is built like the backbone of an alien creature: a row of nine interlocking curved vertebra plates with small pointed barbs on the outer side, thin black gaps between them, the largest plate in the middle and smaller ones towards both ends.',
  'circuit': 'Each arc is a solid armor band etched with thin black alien circuit grooves: branching angular channels, small hexagon cells and tiny round nodes, with stepped notches cut into its inner edge and pointed tapering ends.',
  'eye': 'Each arc is a slim crescent blade that is thickest in the middle and tapers to needle points at both ends, with an almond shaped alien eye with a slit pupil in its middle, and rows of small curved scales cut out on both sides of the eye.',
}
def curl(url, data=None):
    cmd = ['curl', '-sS', '-m', '90', '-H', '@-', '-H', 'content-type: application/json', '-H', 'Prefer: wait=60']
    if data: cmd += ['--data-raw', json.dumps(data)]
    return json.loads(subprocess.run(cmd + [url], input='Authorization: Bearer ' + os.environ['K'], capture_output=True, text=True).stdout, strict=False)
args = sys.argv[1:]; take = args.pop() if args and args[-1].isdigit() else ''
def make(name):
    r = subprocess.run(['reflect', 'spend', 'check', '-p', 'replicate', '-e', PRICE, '-w', 'range beam reticle ' + name], capture_output=True, text=True)
    if r.returncode: print(name, 'refused:', (r.stdout + r.stderr)[:300], flush=True); return
    call = r.stdout.split()[-1]
    d = curl('https://api.replicate.com/v1/models/google/nano-banana/predictions', {'input': {'prompt': HEAD + P[name] + TAIL, 'aspect_ratio': '1:1', 'output_format': 'png'}})
    start = time.time()
    while d.get('status') in ('starting', 'processing') and time.time() - start < 120:
        time.sleep(2); d = curl(d['urls']['get'])
    url = d.get('output'); url = url[0] if isinstance(url, list) and url else url
    subprocess.run(['reflect', 'spend', 'settle', call, '--actual', PRICE if url else '0'], capture_output=True)
    if not url: print(name, d.get('status'), str(d.get('error') or d.get('detail'))[:300], flush=True); return
    subprocess.run(['curl', '-sSL', '-o', os.path.join(HERE, name + take + '.png'), url], check=True); print(name, 'ok', flush=True)
for i, name in enumerate(args or P): # one at a time: with little credit left Replicate takes six a minute
    if i: time.sleep(11)
    make(name)
