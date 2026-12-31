# Remakes a gun on Meshy in two steps, both from pictures of the gun the game had. Run from this folder's repo:
#   reflect secret exec MESHY=meshy.api_key -- python3 meshy.py paint <gun> [picture model]   sharpens the renders, same design
#   reflect secret exec MESHY=meshy.api_key -- python3 meshy.py build <gun>                   builds the model from them
# In and out: agent/design/mocks/<gun>-gun/originals/. Each paid request passes `reflect spend check` first and is never sent twice.
import base64, io, json, os, subprocess, sys, time, urllib.error, urllib.request as u
from PIL import Image
MOCKS = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')); API = 'https://api.meshy.ai/openapi/v2/'
KEEP = ('This picture shows one sci-fi video game gun twice: its left side above and its right side below, in exact flat side view. Redraw the same picture as a finished high-end game asset. '
  'Keep the design exactly: the same outline, the same proportions, the same parts in the same places, the same position and size in the picture, both views, the same plain light grey background. '
  'Add what the rough original lacks: crisp hard-surface detail, clean bevels, panel lines, screws, vents and knurling, machined and brushed metal, fine wear on the edges, clear contrast between the different materials. '
  'Even studio light, no cast shadow, no text, no logo, no hands, nothing new sticking out. ')
GUNS = {
  'gravity': 'It is a gravity gun: blue-grey armoured tube with a round housing in the middle, a glowing violet energy core behind a glass lens on its left side, an engraved closed disc on its right side, orange-tan cables under it, a brass ring at the back.',
  'rail': 'It is a railgun: near-black gunmetal, a bundle of long parallel rails as its barrel, a thin rod below them, an armoured body with a carry rail on top, a skeleton shoulder stock with a rubber pad.',
  'rocket': 'It is a shoulder rocket launcher: blue-grey steel, a wide round launch tube at the front, a small sight on top, a slim cylinder under the tube, a pistol grip in the middle, a wire-frame shoulder rest at the back.',
  'shotgun': 'It is a heavy double-barrelled shotgun: grey steel body, a boxy front with a ribbed dark fore-grip, a black top rail, a black pistol grip, a black shoulder stock with a triangular opening.',
  'grenade': 'It is a grenade launcher: dark green-grey steel, a short thick barrel, a big faceted revolver drum, a top rail with a small sight, a large ribbed pistol grip.',
  'rifle': 'It is an assault rifle: dark graphite handguard with a row of slots, a lighter grey steel receiver, a tube scope on a mount on top, a dark pistol grip and a dark shoulder stock.',
  'sniper': 'It is a long sniper rifle: matt black, a thin long barrel with a slotted muzzle brake, a slotted handguard, a long scope on top, a box magazine, a pistol grip, a skeleton shoulder stock with a cheek rest.',
}
def call(path, d=None):
    for n in range(8):
        try: return json.load(u.urlopen(u.Request(API + path, json.dumps(d).encode() if d else None, {'Authorization': 'Bearer ' + os.environ['MESHY'], 'Content-Type': 'application/json'}), timeout=90))
        except urllib.error.HTTPError as e:
            print('HTTP', e.code, e.read().decode()[:600], flush=True)
            if d or e.code != 429: raise SystemExit(1)
        except Exception as e:
            print('retry', repr(e)[:200], flush=True)
            if d: raise SystemExit(1)
        time.sleep(6)
    raise SystemExit(1)
def paid(kind, body, most, what):
    r = subprocess.run(['reflect', 'spend', 'check', '-p', 'meshy', '-e', str(most), '-w', what], capture_output=True, text=True)
    if r.returncode: print('refused:', (r.stdout + r.stderr)[:400]); raise SystemExit(3)
    guard, t = r.stdout.split()[-1], call(kind, body); print(what, 'task', t['id'], flush=True)
    while t['status'] not in ('SUCCEEDED', 'FAILED', 'CANCELED', 'EXPIRED'): time.sleep(6); t = call('tasks/' + t['id'])
    cost = t.get('consumed_credits') or 0; subprocess.run(['reflect', 'spend', 'settle', guard, '--actual', str(cost)], capture_output=True)
    print(what, t['status'], t.get('task_error'), cost, 'credits', flush=True)
    if t['status'] != 'SUCCEEDED': raise SystemExit(1)
    return t
def uri(im): b = io.BytesIO(); im.convert('RGB').save(b, 'PNG'); return 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode()
def note(folder, t, name): json.dump({'id': t['id'], 'type': t['type'], 'credits': t.get('consumed_credits'), 'asked': {k: v for k, v in t['input'].items() if 'url' not in k}}, open(f'{folder}/{name}.json', 'w'), indent=1)
if __name__ == '__main__':
    step, gun = sys.argv[1:3]; d = f'{MOCKS}/{gun}-gun/originals'
    if step == 'paint':
        a, b = (Image.open(f'{d}/old-{s}.png').convert('RGB') for s in ('left', 'right')); w, h = a.size
        sheet = Image.new('RGB', (w, w), a.getpixel((2, 2))); [sheet.paste(im.crop((0, (h - w // 2) // 2, w, (h + w // 2) // 2)), (0, k * w // 2)) for k, im in enumerate((a, b))]
        model = sys.argv[3] if len(sys.argv) > 3 else 'nano-banana-3'; out = f'{d}/{sys.argv[4]}' if len(sys.argv) > 4 else f'{d}/sharp'
        t = paid('image-to-image', {'ai_model': model, 'prompt': KEEP + GUNS[gun], 'reference_image_urls': [uri(sheet)], 'aspect_ratio': '1:1', 'background': 'opaque'}, 12, f'{gun} gun, sharper picture')
        note(d, t, os.path.basename(out)); u.urlretrieve(t['output']['image_urls'][0], out + '.png'); im = Image.open(out + '.png').convert('RGB'); print('picture', im.size); im.save(out + '.jpg', quality=93); os.remove(out + '.png')
    if step == 'build':
        s = Image.open(f'{d}/sharp.jpg'); w, h = s.size; views = [s.crop((0, 0, w, h // 2)), s.crop((0, h // 2, w, h))] + [Image.open(f'{d}/old-{v}.png') for v in ('front', 'top')]
        t = paid('multi-image-to-3d', {'image_urls': [uri(v) for v in views], 'ai_model': 'meshy-7.5', 'texture_model': 'meshy-7', 'texture_resolution': '2k', 'texture_image_urls': [uri(v) for v in views[:2]], 'enable_pbr': True,
          'should_remesh': True, 'topology': 'triangle', 'target_polycount': 14000, 'image_enhancement': False}, 35, f'{gun} gun, model')
        note(d, t, 'raw'); u.urlretrieve(t['output']['model_urls']['glb'], f'{d}/raw.glb'); print('faces', t['output'].get('face_count'), os.path.getsize(f'{d}/raw.glb'))
