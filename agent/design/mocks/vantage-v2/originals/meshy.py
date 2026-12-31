# Has Meshy finish the plain shapes of block.py, in two paid steps. Run from this folder:
#   reflect secret exec MESHY=meshy.api_key -- python3 meshy.py paint <piece> [style piece]   redraws the four views as a finished design
#   reflect secret exec MESHY=meshy.api_key -- python3 meshy.py build <piece> [triangles]     builds the model from that picture
# `style piece`: one already painted, given along so that all of them look like parts of one building. Each paid request passes
# `reflect spend check` first and is never sent twice.
import base64, io, json, os, subprocess, sys, time, urllib.error, urllib.request as u
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); API = 'https://api.meshy.ai/openapi/v2/'
KEEP = ('This picture shows one piece of architecture four times: front view, side view, three-quarter view from below, three-quarter view from above, on plain light grey. It is a rough grey clay shape. Redraw the same picture as a finished high-end video game asset. '
  'Keep the shape exactly: the same outline, proportions, legs and openings, the same position and size of each of the four views, the same plain light grey background. All four views show the same finished design. '
  'Style: a futuristic space platform built as one seamless flowing sculpture. The outer shell is smooth pearl-white composite in long sweeping curves with crisp edges and a few fine curved panel seams that follow the flow. '
  'The hollows and undersides show dark graphite ribs that fan out along the curves like the ribs of a leaf, and slim recessed lines of soft pale blue-white light run along the ribs and seams. '
  'Elegant, organic, monumental, clean. No bolts, no boxes, no stripes, no text, no logo, no people, no furniture, nothing new sticking out. Even studio light, no cast shadow. ')
PIECES = {
  'side': 'It is a wide platform on four legs that swoop up into its underside like the vault of a hall.', 'corner': 'It is a tall square platform on four legs that swoop up into its underside like the vault of a hall.',
  'base': 'It is a long low platform: a wall that flows into its underside closes the back, two short walls with an open gate between them stand at the front, four legs at the corners.',
  'centre': 'It is a large low platform on four slim corner legs and one thick trunk in the middle, all swooping up into its underside.',
  'pier': 'It is a pier: one slender trunk that opens like a tulip into a round-cornered deck.', 'span': 'It is one span of a wide footbridge: flat on top, its underside an arch, thin in the middle and deep at both ends, with dark ribs across the arch.',
  'tower': 'It is a tower: a thick trunk that opens like a tulip into a deck with a landing on two opposite sides.', 'nest': 'It is a lookout deck on four slim legs that swoop up into its underside.',
  'fin': 'It is one claw that hangs from the rim of a floating platform and curves inwards and down to a fine point: white shell, a dark graphite spine along its outer curve with one slim line of light in it.',
  'low': 'It is a low cover block to crouch behind, like a smooth white pebble with a flat top, a dark graphite recess all round near its foot and one slim line of light in it.', 'tall': 'It is a tall cover block to stand behind, a smooth white monolith with a flat top, a dark graphite recess on each side and one slim line of light in it.',
}
def call(path, d=None):
    for n in range(20):
        try: return json.load(u.urlopen(u.Request(API + path, json.dumps(d).encode() if d else None, {'Authorization': 'Bearer ' + os.environ['MESHY'], 'Content-Type': 'application/json'}), timeout=120))
        except urllib.error.HTTPError as e:
            print('HTTP', e.code, e.read().decode()[:600], flush=True)
            if e.code != 429: raise SystemExit(1) # 429: too many at once, not started and not paid
        except Exception as e:
            print('retry', repr(e)[:200], flush=True)
            if d: raise SystemExit(1)
        time.sleep(15)
    raise SystemExit(1)
def paid(kind, body, most, what):
    r = subprocess.run(['reflect', 'spend', 'check', '-p', 'meshy', '-e', str(most), '-w', what], capture_output=True, text=True)
    if r.returncode: print('refused:', (r.stdout + r.stderr)[:400]); raise SystemExit(3)
    guard, t = r.stdout.split()[-1], call(kind, body); print(what, 'task', t['id'], flush=True)
    while t['status'] not in ('SUCCEEDED', 'FAILED', 'CANCELED', 'EXPIRED'): time.sleep(8); t = call('tasks/' + t['id'])
    cost = t.get('consumed_credits') or 0; subprocess.run(['reflect', 'spend', 'settle', guard, '--actual', str(cost)], capture_output=True)
    print(what, t['status'], t.get('task_error'), cost, 'credits', flush=True)
    if t['status'] != 'SUCCEEDED': raise SystemExit(1)
    return t
def uri(im): b = io.BytesIO(); im.convert('RGB').save(b, 'PNG'); return 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode()
def note(t, name): json.dump({'id': t['id'], 'type': t['type'], 'credits': t.get('consumed_credits'), 'asked': {k: v for k, v in t['input'].items() if 'url' not in k}}, open(f'{HERE}/{name}.json', 'w'), indent=1)
if __name__ == '__main__':
    step, piece = sys.argv[1:3]
    if step == 'paint':
        refs = [Image.open(f'{HERE}/{piece}-block.png')]; ask = KEEP + PIECES[piece]
        if len(sys.argv) > 3: refs.append(Image.open(f'{HERE}/{sys.argv[3]}-paint.jpg')); ask += ' The second picture is another piece of the same building, already finished: use exactly its materials, colours, ribs and lights, and nothing of its shape.'
        t = paid('image-to-image', {'ai_model': 'nano-banana-3', 'prompt': ask, 'reference_image_urls': [uri(r) for r in refs], 'aspect_ratio': '1:1', 'background': 'opaque'}, 12, f'Vantage V2 {piece}, picture')
        note(t, piece + '-paint'); im = Image.open(io.BytesIO(u.urlopen(t['output']['image_urls'][0], timeout=120).read())).convert('RGB'); print('picture', im.size); im.resize((2048, 2048), Image.LANCZOS).save(f'{HERE}/{piece}-paint.jpg', quality=92)
    if step == 'build':
        s = Image.open(f'{HERE}/{piece}-paint.jpg'); w = s.width // 2; views = [s.crop((x * w, y * w, x * w + w, y * w + w)) for x, y in ((0, 1), (0, 0), (1, 0), (1, 1))]
        t = paid('multi-image-to-3d', {'image_urls': [uri(v) for v in views], 'ai_model': 'meshy-7.5', 'texture_model': 'meshy-7', 'texture_resolution': '2k', 'enable_pbr': True, 'should_remesh': True, 'topology': 'triangle',
          'target_polycount': int(sys.argv[3]) if len(sys.argv) > 3 else 20000, 'image_enhancement': False}, 40, f'Vantage V2 {piece}, model')
        note(t, piece + '-raw'); u.urlretrieve(t['output']['model_urls']['glb'], f'{HERE}/{piece}-raw.glb'); print('faces', t['output'].get('face_count'), os.path.getsize(f'{HERE}/{piece}-raw.glb'))
