# Hit sounds for Arena, three for each family of guns: Stable Audio 2.5 on Replicate. Run:
#   reflect secret exec K=replicate.api_token -- python3 generate.py [name ...]
# Not run yet. The takes are 2 s long and still need cutting to under 0.3 s; the number is the seed.
import json, os, sys, time, subprocess
HERE = os.path.dirname(os.path.abspath(__file__))
API = 'https://api.replicate.com/v1/'
MODEL = 'stability-ai/stable-audio-2.5'
PRICE = 0.20  # USD per run
TAIL = ' Single very short one-shot video game hit confirmation sound effect, starts immediately, dry, close up, no reverb, no music, no voice.'
SOUNDS = {
    'ballistic-r1': ('Bullet striking hard ceramic body armour: one sharp dry crack with a tight thwack under it.', 11),
    'ballistic-r2': ('Bullet hitting a thick steel plate: one short bright metallic tick, a clipped ping with no ring.', 22),
    'ballistic-r3': ('A hard wooden snap like a mousetrap closing, punchy and woody, with a small low knock.', 33),
    'energy-r1': ('Plasma splashing on an energy shield: one quick wet electric sizzle that spits and dies at once.', 44),
    'energy-r2': ('One short electric arc zap, a bright crackling spark snapping onto metal.', 55),
    'energy-r3': ('Sci-fi force shield struck by a laser: one short glassy synthetic chirp falling in pitch with a fizz.', 66),
    'beam-r1': ('One very soft geiger counter tick, a small round click.', 77),
    'beam-r2': ('One soft water drop blip, small, round and clean, high pitched.', 88),
    'beam-r3': ('One tiny warm electric blip, a soft muted buzz pulse like a contact closing.', 99),
    'explosive-r1': ('A deep muffled thud, shockwave punching into a chest, heavy sub bass kick with no tail.', 111),
    'explosive-r2': ('Heavy blast hitting an armoured body: low boom thump with a short crunch of debris on top.', 122),
    'explosive-r3': ('A huge taiko drum hit once, dampened by hand immediately, deep and tight.', 133),
    'impact-r1': ('Heavy body slam: a football tackle with armour, meaty low smack and a short crunch.', 144),
    'impact-r2': ('A giant metal fist punching a robot: heavy hollow metal clang and thump, dampened at once.', 155),
    'impact-r3': ('Two heavy magnets slamming together: hard thick clunk with a low knock.', 166),
}

def curl(url, data=None):
    cmd = ['curl', '-sS', '-m', '90', '-H', '@-', '-H', 'content-type: application/json', '-H', 'Prefer: wait=60']
    if data:
        cmd += ['--data-raw', json.dumps(data)]
    out = subprocess.run(cmd + [url], input='Authorization: Bearer ' + os.environ['K'], capture_output=True, text=True).stdout
    return json.loads(out)

for name in sys.argv[1:] or SOUNDS:
    prompt, seed = SOUNDS[name]
    ask = subprocess.run(['reflect', 'spend', 'check', '-p', 'replicate', '-e', str(PRICE), '-w', 'hit sound ' + name], capture_output=True, text=True)
    if ask.returncode:
        sys.exit('refused: ' + ask.stdout + ask.stderr)
    d = curl(API + 'models/' + MODEL + '/predictions', {'input': {'prompt': prompt + TAIL, 'duration': 2, 'seed': seed}})
    start = time.time()
    while d.get('status') in ('starting', 'processing') and time.time() - start < 180:
        time.sleep(3)
        d = curl(d['urls']['get'])
    url = d.get('output')
    url = url[0] if isinstance(url, list) and url else url
    subprocess.run(['reflect', 'spend', 'settle', ask.stdout.split()[-1], '--actual', str(PRICE if url else 0)], capture_output=True)
    if not url:
        print(name, d.get('status'), str(d.get('error') or d.get('detail'))[:300], flush=True)
        continue
    ext = url.split('?')[0].rsplit('.', 1)[-1]
    subprocess.run(['curl', '-sSL', '-o', os.path.join(HERE, name + '.' + ext), url], check=True)
    print(name, ext, 'ok', flush=True)
