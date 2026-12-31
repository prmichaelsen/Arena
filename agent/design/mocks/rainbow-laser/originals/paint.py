# Pictures for the Rainbow Laser from FLUX 1.1 Pro on Replicate: the alien gun (Meshy builds the model from one) and the
# three-layer reticle (white on black, so brightness becomes opacity; cut.py makes the layers). Run:
#   reflect secret exec K=replicate.api_token -- python3 paint.py [name ...] [seed]
import json, os, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__))
GUN = ' Exact flat side profile view, muzzle pointing left, the whole weapon in frame with empty margin, isolated on a plain light grey background, even studio lighting, no shadow, no hands, no text, no logo. Original alien video game weapon concept art, grown rather than built: smooth curved organic shell of deep violet and indigo iridescent chitin with a pearly sheen, no straight edges, no human gun parts, no scope, no stock, vivid saturated glowing teal energy.'
SIGHT = ' Pure white crisp flat vector shapes on a pure solid black background, perfectly centered, perfectly symmetrical, flat front view, square. Exactly three concentric separate circular layers like an onion, a large outer ring, a medium middle ring and a small inner ring, with wide empty black gaps between them. The very middle is empty black. Video game targeting reticle of an alien species. No crosshair lines, no cross, no text, no letters, no numbers, no flowers, no leaves, no glow, no gradient, no gun.'
MARK = ' One single flat icon alone in the middle of the picture, pure white crisp flat vector shape on a pure solid black background, large empty black space around it. No circle, no ring, no frame, no crosshair, no text, no letters, no glow, no gradient, no shading, no 3D.'
P = {
  # one mark each: cut.py sets copies of it round a ring. The whole reticles further down came back as human gun sights.
  'mark-talon': 'A long slim curved crescent talon of an alien creature, swept from left to right like a wave, thick at the left end and drawn out to a needle point at the right, split along its length by one thin flowing black gap.',
  'mark-hook': 'An alien glyph: a smooth curved hook that wraps around a small solid teardrop, flowing calligraphic strokes with pointed ends.',
  'mark-plate': 'A wide shallow arched armor plate of an alien beetle, smooth organic outline, the two ends drawn out into small downward curved barbs, two thin curved black seams running through it.',
  'mark-fang': 'A small curved fang pointing straight down, wide smooth organic root at the top that spreads out like a pair of short wings, a thin black slit in the middle.',
  'mark-eye': 'An alien emblem shaped like a narrow almond eye lying on its side, a pointed slit in the middle, two curved tendrils sweeping back from the ends.',
  'mark-wing': 'A swept organic manta ray silhouette seen from above, smooth wide curved wings with drawn out tips, a thin black seam down the middle, very short tail.',
  'gun-nautilus': 'An alien energy lance shaped like a sea creature: a coiled nautilus shell at the back that sweeps forward into one long tapering ribbed barrel, a flared trumpet mouth with a glowing teal ring at the front, a glowing teal seam running the whole length, a short curved grip growing down from under the shell.',
  'gun-manta': 'An alien energy lance with a long sleek arched hull like a manta ray seen from the side, layered overlapping shell plates along the back, a long glowing teal slit along its flank, the nose opens into three curved petals around a glowing teal core, a short curved grip growing down underneath.',
  'gun-orchid': 'An alien energy lance: a swollen translucent glowing teal energy bladder held by curved violet ribs in the middle, a slim curved neck reaching forward to a round open muzzle ringed with small curved fins, a tail that curls up at the back, a short curved grip growing down underneath.',
  'gun-beetle': 'An alien energy cannon shaped like a long scarab beetle: glossy domed wing cases split along the top with glowing teal light spilling from the gap, a tapering segmented snout as the barrel ending in a glowing teal ring, a short curved grip growing down underneath.',
  'sight-claw': 'The outer ring is made of six long curved crescent blades chasing each other, the middle ring of three broad curved hooks, the inner ring of three small curved teeth pointing inward.',
  'sight-glyph': 'Each ring is a broken band of strange flowing alien glyph shapes made of curved strokes, dots and crescents, the outer ring thick, the middle ring thinner, the inner ring a thin band with four small notches.',
  'sight-iris': 'The outer ring is made of overlapping curved iris shutter plates split by thin black gaps, the middle ring of slim swept fins, the inner ring of four small sharp crescents facing the center.',
  'sight-shell': 'Each ring is made of smooth organic armor plates like the shell of a beetle, separated by thin black gaps, the outer ring with small curved barbs on its outside, the middle ring with small diamond studs, the inner ring thin and pointed inward.',
}
def curl(url, data=None):
    cmd = ['curl', '-sS', '-m', '90', '-H', '@-', '-H', 'content-type: application/json', '-H', 'Prefer: wait=60']
    if data: cmd += ['--data-raw', json.dumps(data)]
    return json.loads(subprocess.run(cmd + [url], input='Authorization: Bearer ' + os.environ['K'], capture_output=True, text=True).stdout)
args = sys.argv[1:]; seed = int(args.pop()) if args and args[-1].isdigit() else 11
def make(name):
    r = subprocess.run(['reflect', 'spend', 'check', '-p', 'replicate', '-e', '0.04', '-w', 'rainbow laser picture ' + name], capture_output=True, text=True)
    if r.returncode: print(name, 'refused:', (r.stdout + r.stderr)[:300], flush=True); return
    call = r.stdout.split()[-1]; gun = name.startswith('gun')
    d = curl('https://api.replicate.com/v1/models/black-forest-labs/flux-1.1-pro/predictions', {'input': {'prompt': P[name] + (GUN if gun else MARK if name.startswith('mark') else SIGHT), 'aspect_ratio': '3:2' if gun else '1:1', 'output_format': 'jpg' if gun else 'png', 'output_quality': 95, 'seed': seed}})
    start = time.time()
    while d.get('status') in ('starting', 'processing') and time.time() - start < 120:
        time.sleep(2); d = curl(d['urls']['get'])
    url = d.get('output'); url = url[0] if isinstance(url, list) and url else url
    subprocess.run(['reflect', 'spend', 'settle', call, '--actual', '0.04' if url else '0'], capture_output=True)
    if not url: print(name, d.get('status'), str(d.get('error') or d.get('detail'))[:300], flush=True); return
    subprocess.run(['curl', '-sSL', '-o', os.path.join(HERE, name + ('' if seed == 11 else f'-{seed}') + ('.jpg' if gun else '.png')), url], check=True); print(name, 'ok', flush=True)
with ThreadPoolExecutor(4) as ex: list(ex.map(make, args or P))
