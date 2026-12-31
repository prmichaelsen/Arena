# Pictures of the bomb from Nano Banana on Replicate, 0.039 dollars each; model.py builds from them. Run from here:
#   reflect secret exec K=replicate.api_token -- python3 paint.py <name>[-n] ...
# A name in REF is drawn from the pictures it lists, the others from words alone.
import base64, json, os, subprocess, sys, time
HERE = os.path.dirname(os.path.abspath(__file__)); COST = 0.039
HEAD = 'Concept art of one portable demolition bomb for a fast sci-fi arena shooter video game: the object that one team carries to a target and sets down to arm. '
FORM = (' The whole object is compact and chunky, a bit wider than tall: 74 cm wide, 60 cm tall, 54 cm deep, and it stands firmly on a flat bottom. Materials like the guns of the same game: near-black gunmetal and blue-grey painted steel with worn chipped edges, machined and brushed metal, crisp panel lines, bolts, vents, and safety-orange painted parts as its one signal colour. '
  'All lamps are switched OFF: they are dark smoked amber glass, nothing glows. ')
TAIL = ('Seen in three-quarter view from the front left and slightly above, the object alone and centred with empty margin, isolated on a plain light grey background, soft even studio light, no cast shadow, no text, no letters, no numbers, no logo, no people, no loose cables. Photorealistic, clean, highly detailed hard-surface game asset, original design.')
P = {
  'core': 'A thick upright drum of explosive, dark and ribbed, is held between two heavy angular armour plates, left and right, that are joined by four stout corner posts and a solid base. On top sits one big round domed lamp in a bolted steel collar, between two low carrying grips. A wide band of smoked amber glass runs round the middle of the drum, and orange armour clamps bite over it.',
  'twin': 'Two fat horizontal pressure cylinders lie side by side, painted orange, with steel bands and domed ends, in a heavy dark gunmetal cradle with angular armoured end caps left and right. Between them on top is a raised detonator block with one big round domed lamp, and a thick carrying handle at the front and at the back. Long slots of smoked amber glass run along the end caps.',
  'keg': 'A squat eight-sided armoured keg of overlapping dark steel plates with bevelled corners, a deep groove of smoked amber glass running all the way round its waist, eight orange locking claws that grip over the groove, a stepped top deck with vents and one big round domed lamp in the middle in a bolted collar, two folding steel carrying handles on the left and right side, and four short feet.',
}
SHEET = ('The picture shows one demolition bomb. Draw exactly this same object in four exact flat orthographic views on one square picture, two rows of two, all at one common scale: top left its FRONT, top right its LEFT side, bottom left its BACK, bottom right seen from straight ABOVE. The same parts, materials and colours, the same proportions: 74 wide, 60 tall, 54 deep. '
  'All lamps stay switched off, dark smoked amber glass. No perspective. Plain light grey background, soft even studio light, no cast shadow, no text, no letters, no numbers, no lines between the views.')
BAND = ('The picture shows one demolition bomb of four orange pressure cylinders in a dark steel cradle. Draw the same object again, same view, same size, same style, with one change: between the upper and the lower pair of cylinders, level with the middle of the object, a straight horizontal bar of dark smoked amber glass in a slim steel frame runs all the way round it, flush with the outermost steel, one unbroken band seen on the long front side, on the left end and behind. '
  'The two long glass slots on the end caps go away; the end caps become solid domed steel with bolts. The two upright steel straps of the cradle pass over the band. Everything else stays: the orange cylinders, the straps, the detonator block on top with its domed lamp, the two carrying handles, the feet. The lamp and the band are switched off. ')
REF = {'band': (BAND + TAIL, ['twin.jpg']), 'sheet': (SHEET, ['band.jpg'])}
def curl(url, data=None):
    cmd = ['curl', '-sS', '-m', '90', '-H', '@-', '-H', 'content-type: application/json', '-H', 'Prefer: wait=60']
    if data: f = f'/tmp/bomb-paint-{os.getpid()}.json'; json.dump(data, open(f, 'w')); cmd += ['--data-binary', '@' + f]
    return json.loads(subprocess.run(cmd + [url], input='Authorization: Bearer ' + os.environ['K'], capture_output=True, text=True).stdout, strict=False)
def make(name):
    r = subprocess.run(['reflect', 'spend', 'check', '-p', 'replicate', '-e', str(COST), '-w', 'bomb picture ' + name], capture_output=True, text=True)
    if r.returncode: print(name, 'refused:', (r.stdout + r.stderr)[:300], flush=True); return
    call = r.stdout.split()[-1]; key = name.rstrip('0123456789').rstrip('-'); text, refs = REF.get(key) or (HEAD + P[key] + FORM + TAIL, [])
    ask = {'prompt': text, 'aspect_ratio': '1:1', 'output_format': 'jpg'}
    if refs: ask['image_input'] = ['data:image/jpeg;base64,' + base64.b64encode(open(f'{HERE}/{f}', 'rb').read()).decode() for f in refs]
    d = curl('https://api.replicate.com/v1/models/google/nano-banana/predictions', {'input': ask}); start = time.time()
    while d.get('status') in ('starting', 'processing') and time.time() - start < 150: time.sleep(2); d = curl(d['urls']['get'])
    url = d.get('output'); url = url[0] if isinstance(url, list) and url else url
    subprocess.run(['reflect', 'spend', 'settle', call, '--actual', str(COST) if url else '0'], capture_output=True)
    if not url: print(name, d.get('status'), str(d.get('error') or d.get('detail'))[:300], flush=True); return
    subprocess.run(['curl', '-sSL', '-o', f'{HERE}/{name}.jpg', url], check=True); print(name, 'ok', flush=True)
if __name__ == '__main__':
    for n in sys.argv[1:]: make(n); time.sleep(4)
