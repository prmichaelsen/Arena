# Pictures of Sunder's crane, whole and in parts, from Meshy's text-to-image; Meshy then builds the models from them (model.py). Run:
#   reflect secret exec MESHY=meshy.api_key -- python3 paint.py [name[-n] ...]
import os, sys, urllib.request as u
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE + '/../../gun-remakes/originals')
from PIL import Image
from meshy import paid
STEEL = 'Heavy, weathered industrial steel painted safety yellow, worn at the edges to bare dark metal, with rust streaks, oil stains, rivets, bolted gusset plates and black-and-yellow hazard stripes in a few places. '
TAIL = (' The object alone, complete and centred with an empty margin all round, isolated on a plain light grey background, soft even studio light, no cast shadow, no ground, no text, no letters, no numbers, no logo, no people. '
  'Photorealistic, highly detailed hard-surface video game asset.')
PART = 'One single separate part of a giant tower crane, for a modular video game kit. ' + STEEL
P = {
  'whole': 'A giant industrial hammerhead tower crane from a derelict works. ' + STEEL + 'A square lattice mast with thick corner posts and diagonal braces, a slewing ring, a glazed operator\'s cab hanging beside the top of the mast, a pointed peak with tie bars, a long horizontal lattice jib to the right, a short counter-jib to the left with three stacked concrete counterweight slabs, a trolley with cables, a hook block and a hanging rusty orange cargo container. Chunky, thick members, few of them. Seen straight from the side, slightly from the front.',
  'mast': PART + 'It is one section of the crane\'s square lattice mast, exactly a cube-shaped frame: four thick square corner posts, thick horizontal beams joining them at the very top and very bottom, and on each of the four open sides one X of two thick diagonal braces with a big riveted gusset plate in the middle. Inside, a dark steel ladder. You can see right through it. Chunky members. Seen in three-quarter view from slightly above.',
  'jib': PART + 'It is one section of the crane\'s horizontal jib: a long rectangular box-shaped open lattice girder, three times as long as it is wide and twice as wide as it is tall, lying level. Four thick long chords at its corners, a zigzag of thick diagonal braces on the two long sides and on top and underneath, riveted gusset plates at the joints, a narrow dark grating walkway inside. Open at both ends, you can see right through it. Seen in three-quarter view from slightly above.',
  'top': PART + 'It is the head of the crane that sits on the mast: at the bottom a thick round slewing ring with big gear teeth, a motor and a grease-stained gearbox; above it a heavy square turntable frame of riveted plates; on top of that a tall four-legged pyramid peak of thick lattice beams that ends in a cable pulley block with two big pulley wheels and a red warning lamp. Seen in three-quarter view from slightly above.',
  'cab': PART + 'It is the operator\'s cab: a boxy steel cabin, a little taller than it is wide and deep, with large slanted windows of thick pale blue glass in heavy frames on the front and both sides, a riveted steel door at the back, a flat roof with two work lamps, a railing, an air-conditioning box and cable conduits, a thick hazard-striped bumper along the bottom. Seen in three-quarter view from the front.',
  'weight': PART + 'It is the counterweight: three massive upright slabs of stained grey concrete standing side by side in a heavy yellow steel cradle, each slab with steel edge straps, lifting eyes and chipped corners; a winch drum wound with steel cable sits on top. A compact block, nearly twice as long as it is wide and tall. Seen in three-quarter view from slightly above.',
  'hook': PART + 'It is the hook block: a heavy yellow hazard-striped steel housing with two big steel pulley wheels in it, seen between its cheek plates, and under it one huge forged dark steel hook with a safety latch. Compact and thick, taller than wide. Seen in three-quarter view from the front.',
  'load': 'One old battered industrial cargo skip container, closed, for a video game. Rusty orange painted corrugated steel walls, heavy dark steel frame along all edges, corner castings, locking bars on the end doors, dents, scratches, rust streaks, two thick lifting beams across its top. A closed box, twice as long as it is wide, about as tall as it is wide. Seen in three-quarter view from slightly above.',
}
def make(name):
    key = name.split('-')[0]
    t = paid('text-to-image', {'ai_model': 'nano-banana-3', 'prompt': P[key] + TAIL, 'aspect_ratio': '4:3' if key == 'whole' else '1:1'}, 12, 'crane picture ' + name)
    u.urlretrieve(t['output']['image_urls'][0], f'/tmp/crane-{name}.png'); im = Image.open(f'/tmp/crane-{name}.png').convert('RGBA'); flat = Image.new('RGBA', im.size, (214, 216, 220, 255)); flat.alpha_composite(im); flat.convert('RGB').save(f'{HERE}/{name}.jpg', quality=92); print(name, 'ok', flush=True)
with ThreadPoolExecutor(4) as ex: list(ex.map(make, sys.argv[1:] or P))
