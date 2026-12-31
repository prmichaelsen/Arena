# Jump pad sounds for Arena: Stable Audio 2.5 on Replicate. Run:
#   reflect secret exec K=replicate.api_token -- python3 generate.py [name ...]
import json, os, sys, time, subprocess
HERE = os.path.dirname(os.path.abspath(__file__))
API = 'https://api.replicate.com/v1/'
MODEL = 'stability-ai/stable-audio-2.5'
PRICE = 0.20  # USD per run
TAIL = ' Single one-shot video game sound effect, starts immediately, no music, no voice.'
SOUNDS = {
    'spring': ('A heavy metal spring piston releasing and flinging something into the air: hard clunk, then a springy metallic twang rising in pitch.', 11),
    'antigrav': ('Riser whoosh: pitch sweeps quickly from very low to very high as an anti-gravity lift throws you upward, clean synthetic swoosh with a bright whistle at the top.', 222),
    'aircannon': ('Pneumatic air cannon launch: a fat low thump and a powerful burst of compressed air rushing away upward.', 33),
    'electric': ('Electric energy jump pad: a very fast capacitor charge chirp and a bright crackling zap, rising synth tone, arcade sci-fi.', 44),
    'thoom': ('Punchy trampoline-like energy bounce: a short deep bass drum hit with a mid-range knock, then a bright glassy chime shimmering upward.', 555),
}

def curl(url, data=None):
    cmd = ['curl', '-sS', '-m', '90', '-H', '@-', '-H', 'content-type: application/json', '-H', 'Prefer: wait=60']
    if data:
        cmd += ['--data-raw', json.dumps(data)]
    out = subprocess.run(cmd + [url], input='Authorization: Bearer ' + os.environ['K'], capture_output=True, text=True).stdout
    return json.loads(out)

for name in sys.argv[1:] or SOUNDS:
    prompt, seed = SOUNDS[name]
    ask = subprocess.run(['reflect', 'spend', 'check', '-p', 'replicate', '-e', str(PRICE), '-w', 'jump pad sound ' + name], capture_output=True, text=True)
    if ask.returncode:
        sys.exit('refused: ' + ask.stdout + ask.stderr)
    d = curl(API + 'models/' + MODEL + '/predictions', {'input': {'prompt': prompt + TAIL, 'duration': 3, 'seed': seed}})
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
