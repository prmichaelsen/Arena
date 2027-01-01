# Sounds for the Dash Beam: ElevenLabs sound effects and Stable Audio 2.5 on Replicate. Run:
#   reflect secret exec E=elevenlabs.api_key K=replicate.api_token -- python3 generate.py [name ...]
# ElevenLabs gives another take every time (TAKES of each); Stable Audio's number is its seed. cut.py then cuts them to a dash.
import json, os, sys, time, subprocess
HERE = os.path.dirname(os.path.abspath(__file__))
TAIL = ' Single very short one-shot video game weapon sound effect, starts immediately at full strength, over within half a second, dry, no reverb, no music, no voice.'
TAKES, SECONDS, CREDITS, PRICE = 2, 1, 40, 0.20  # ElevenLabs: 40 credits for a second of sound. Stable Audio: US dollars for a run
EL = {
    'blade': 'A huge razor-thin black blade slicing through the air at great speed: a sharp steel edge ringing inside a fast tearing whoosh.',
    'void': 'A dark void opening: a very quick reversed suction inhale that snaps into a deep soft whoomp and a rush of air.',
    'crossbow': 'A giant energy crossbow let go: a tight heavy string twang and snap, then a fast electric rush forward.',
    'flare': 'A white-hot beam of light bursting forward: a bright electric crackle and shimmer sweeping past over a low punch.',
}
SA = {
    'tear': ('The air itself ripped open: a harsh fast tearing rush like thick fabric torn in one stroke, with a low thump under its start.', 211),
    'rip': ('One long sheet of silk ripped apart in a single smooth fast stroke: a continuous bright tearing hiss, falling away.', 255),
    'comet': ('A comet streaking past very close at enormous speed: a bright hissing rush of wind and burning air over a short low swoop.', 266),
    'glass': ('A blade of black glass rushing past: a cold crystalline edge tone inside a quick airy whoosh, rising.', 222),
    'swoop': ('A heavy body shot forward at enormous speed: deep bass swoop rising quickly, close doppler pass, powerful and smooth.', 233),
    'phase': ('Sci-fi phase dash: a tight electric zap that warps upward into a smooth synthetic rush and cuts off cleanly.', 244),
}

def spend(provider, amount, name):
    r = subprocess.run(['reflect', 'spend', 'check', '-p', provider, '-e', str(amount), '-w', 'dash beam sound ' + name], capture_output=True, text=True)
    if r.returncode: sys.exit(f'{name} refused: {(r.stdout + r.stderr)[:300]}')
    return r.stdout.split()[-1]

def settle(call, amount):
    subprocess.run(['reflect', 'spend', 'settle', call, '--actual', str(amount)], capture_output=True)

def eleven(name, take):
    out = os.path.join(HERE, f'{name}-{take}.mp3')
    call = spend('elevenlabs', 100, f'{name} {take}')
    body = {'text': EL[name] + TAIL, 'duration_seconds': SECONDS, 'prompt_influence': 0.5}
    r = subprocess.run(['curl', '-sS', '-m', '90', '-H', '@-', '-H', 'content-type: application/json', '-o', out, '-w', '%{http_code}', '--data-raw', json.dumps(body),
        'https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128'], input='xi-api-key: ' + os.environ['E'], capture_output=True, text=True)
    ok = r.stdout.strip() == '200'
    settle(call, CREDITS * SECONDS if ok else 0)
    if ok: return print(name, take, 'elevenlabs ok', flush=True)
    print(name, take, 'failed', r.stdout, r.stderr[:200], open(out, errors='replace').read()[:300] if os.path.exists(out) else '', flush=True)
    if os.path.exists(out): os.remove(out)

def curl(url, data=None):
    cmd = ['curl', '-sS', '-m', '90', '-H', '@-', '-H', 'content-type: application/json', '-H', 'Prefer: wait=60']
    if data: cmd += ['--data-raw', json.dumps(data)]
    return json.loads(subprocess.run(cmd + [url], input='Authorization: Bearer ' + os.environ['K'], capture_output=True, text=True).stdout)

def stable(name):
    prompt, seed = SA[name]
    call = spend('replicate', PRICE, name)
    d = curl('https://api.replicate.com/v1/models/stability-ai/stable-audio-2.5/predictions', {'input': {'prompt': prompt + TAIL, 'duration': 2, 'seed': seed}})
    start = time.time()
    while d.get('status') in ('starting', 'processing') and time.time() - start < 180:
        time.sleep(3)
        d = curl(d['urls']['get'])
    url = d.get('output')
    url = url[0] if isinstance(url, list) and url else url
    settle(call, PRICE if url else 0)
    if not url: sys.exit(f"{name} {d.get('status')} {str(d.get('error') or d.get('detail'))[:300]}")
    subprocess.run(['curl', '-sSL', '-o', os.path.join(HERE, name + '.mp3'), url], check=True)
    print(name, 'stable audio ok', flush=True)

for name in sys.argv[1:] or [*EL, *SA]:
    if name in SA: stable(name)
    else:
        for take in range(1, TAKES + 1): eleven(name, take)
