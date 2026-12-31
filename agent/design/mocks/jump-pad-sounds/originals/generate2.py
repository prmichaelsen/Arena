# Second batch of jump pad sounds: ElevenLabs sound effects and Stable Audio 2.5 on Replicate. Run:
#   reflect secret exec E=elevenlabs.api_key K=replicate.api_token -- python3 generate2.py [name ...]
import json, os, sys, time, subprocess
HERE = os.path.dirname(os.path.abspath(__file__))
TAIL = ' Single one-shot video game sound effect, starts immediately, no music, no voice.'
EL = {  # 40 credits per second of sound
    'gravlift': 'Sci-fi gravity lift launching a player: deep warm energy hum that swells instantly and whooshes upward, smooth, rounded, powerful, one-shot, starts immediately',
    'pulse': 'Soft futuristic energy pulse launch: a tight sub-bass thump followed by a smooth airy whoosh rising and fading, clean, satisfying, no harsh highs, one-shot game sound effect',
    'warp': 'Gravity distortion: space bending, a quick reversed suction inhale snapping into a deep wobbling whoomp that flings something upward, one-shot sci-fi game sound effect',
    'maglev': 'Magnetic rail catapult launch: short electromagnetic hum, heavy magnetic clunk, fast doppler whoosh flying away upward, one-shot game sound effect',
    'bubble': 'Playful bouncy jump pad: round elastic boing with a soft bubble pop and a light airy whoosh upward, arcade game, one-shot sound effect',
}
SA = {
    'jet': ('Short jet thruster burst: a deep breathy roar of air that kicks hard then rushes away upward, warm low end.', 71),
    'swoosh': ('Very soft fast wind swoosh upward with a gentle low thump at the start, natural air, no synth, minimal.', 82),
    'crystal': ('Low resonant gong-like hum blooming into a smooth shimmering energy swell, mysterious alien gravity field throwing you upward.', 93),
}

def spend(provider, amount, name):
    r = subprocess.run(['reflect', 'spend', 'check', '-p', provider, '-e', str(amount), '-w', 'jump pad sound ' + name], capture_output=True, text=True)
    if r.returncode:
        print(name, 'refused:', (r.stdout + r.stderr)[:300], flush=True)
        return None
    return r.stdout.split()[-1]

def settle(call, amount):
    subprocess.run(['reflect', 'spend', 'settle', call, '--actual', str(amount)], capture_output=True)

def eleven(name):
    call = spend('elevenlabs', 100, name)
    if not call: return
    out = os.path.join(HERE, name + '.mp3')
    body = {'text': EL[name], 'duration_seconds': 2, 'prompt_influence': 0.5}
    r = subprocess.run(['curl', '-sS', '-m', '90', '-H', '@-', '-H', 'content-type: application/json', '-o', out, '-w', '%{http_code}', '--data-raw', json.dumps(body),
        'https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128'], input='xi-api-key: ' + os.environ['E'], capture_output=True, text=True)
    ok = r.stdout.strip() == '200'
    settle(call, 80 if ok else 0)
    if not ok:
        print(name, r.stdout, r.stderr[:200], open(out, errors='replace').read()[:300] if os.path.exists(out) else '', flush=True)
        if os.path.exists(out): os.remove(out)
        return
    print(name, 'elevenlabs ok', flush=True)

def curl(url, data=None):
    cmd = ['curl', '-sS', '-m', '90', '-H', '@-', '-H', 'content-type: application/json', '-H', 'Prefer: wait=60']
    if data: cmd += ['--data-raw', json.dumps(data)]
    return json.loads(subprocess.run(cmd + [url], input='Authorization: Bearer ' + os.environ['K'], capture_output=True, text=True).stdout)

def stable(name):
    call = spend('replicate', 0.20, name)
    if not call: return
    prompt, seed = SA[name]
    d = curl('https://api.replicate.com/v1/models/stability-ai/stable-audio-2.5/predictions', {'input': {'prompt': prompt + TAIL, 'duration': 3, 'seed': seed}})
    start = time.time()
    while d.get('status') in ('starting', 'processing') and time.time() - start < 180:
        time.sleep(3)
        d = curl(d['urls']['get'])
    url = d.get('output')
    url = url[0] if isinstance(url, list) and url else url
    settle(call, 0.20 if url else 0)
    if not url:
        print(name, d.get('status'), str(d.get('error') or d.get('detail'))[:300], flush=True)
        return
    subprocess.run(['curl', '-sSL', '-o', os.path.join(HERE, name + '.mp3'), url], check=True)
    print(name, 'stable audio ok', flush=True)

for name in sys.argv[1:] or [*EL, *SA]:
    (eleven if name in EL else stable)(name)
