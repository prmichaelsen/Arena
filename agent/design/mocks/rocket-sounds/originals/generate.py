# Ten rocket launch sounds from ElevenLabs sound effects. Run:
#   reflect secret exec E=elevenlabs.api_key -- python3 generate.py [number ...]
import json, os, sys, subprocess
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__))
TAIL = ' Single one-shot video game weapon sound effect, starts immediately at full strength, no explosion at the end, no music, no voice.'
SOUNDS = [
    'Rocket launcher firing: a punchy low thump, then a rushing whoosh as the rocket flies away.',
    'Shoulder-fired RPG launch: sharp crack of the igniting charge and a gritty roaring hiss trailing off, realistic.',
    'Arena shooter rocket launcher: tight hollow tube "thoonk" followed by a short burning whoosh, snappy.',
    'Heavy missile launch: deep sub-bass boom and thick roaring thruster fading into the distance.',
    'Sci-fi rocket launcher: electric charge snap, bassy kick and a smooth plasma-like jet whoosh.',
    'Compressed air rocket launcher: hard pneumatic punch, metal clank, then a fast airy swoosh.',
    'Fireball rocket launch: a burst of flame igniting with a deep whoomp and crackling fire rushing away.',
    'Screaming rocket launch: short thump and a high whistling firework-like screech flying away quickly.',
    'Retro arcade rocket launch: chunky, slightly distorted blast with a falling whoosh, 1990s shooter.',
    'Cinematic rocket launcher shot: huge layered punch, mechanical recoil clunk and a wide powerful jet blast.',
]

def make(n):
    r = subprocess.run(['reflect', 'spend', 'check', '-p', 'elevenlabs', '-e', '80', '-w', f'rocket sound {n}'], capture_output=True, text=True)
    if r.returncode: return f'{n} refused: {(r.stdout + r.stderr)[:300]}'
    call, out = r.stdout.split()[-1], os.path.join(HERE, f'rocket-{n}.mp3')
    body = {'text': SOUNDS[n - 1] + TAIL, 'duration_seconds': 2, 'prompt_influence': 0.5}
    r = subprocess.run(['curl', '-sS', '-m', '90', '-H', '@-', '-H', 'content-type: application/json', '-o', out, '-w', '%{http_code}', '--data-raw', json.dumps(body),
        'https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128'], input='xi-api-key: ' + os.environ['E'], capture_output=True, text=True)
    ok = r.stdout.strip() == '200'
    subprocess.run(['reflect', 'spend', 'settle', call, '--actual', '80' if ok else '0'], capture_output=True)
    if ok: return f'{n} ok'
    why = open(out, errors='replace').read()[:300] if os.path.exists(out) else ''
    if os.path.exists(out): os.remove(out)
    return f'{n} failed: {r.stdout} {r.stderr[:200]} {why}'

with ThreadPoolExecutor(3) as pool:
    for line in pool.map(make, [int(a) for a in sys.argv[1:]] or range(1, 11)): print(line, flush=True)
