# Has Meshy redraw old-sheet.png as an alien hover bike in the style of its guns (Plasma Bolts). 4 credits a picture. Run from this folder:
#   reflect secret exec MESHY=meshy.api_key -- python3 paint.py <look> <file to write, without .jpg>
import os, sys, urllib.request as u
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE + '/../../gun-remakes/originals')
import meshy
from PIL import Image
ASK = ('The first picture shows one hover bike four times on plain light grey: top left its exact left side with the nose to the left, top right the same bike exactly from above with the nose to the left, bottom left exactly from the front, bottom right from behind and above. '
  'It is a rough grey blockout. Redraw the same picture as a finished high-end video game vehicle. Keep the four views where they are, at the same size, and keep the proportions: the same length, width and height, a long low nose, a pair of short handlebars, an open low flat saddle in the middle, a raised tail behind it, '
  'one round engine on each side at the back with a wide open round nozzle that points straight back, a flat fin on each side of the nose, and two round lift discs flat under it, one under the nose and one under the tail. '
  'The second picture shows the gun that will be bolted onto each of the two front fins. The bike is the same species of alien machine as that gun, grown rather than built: overlapping plates of deep violet and indigo iridescent chitin with magenta highlights and thin dark seams, dark graphite joints between them, and slim glowing teal slits. ')
END = (' The saddle, the handlebars, the insides of the nozzles and the lift discs are dark graphite and do not glow. Do not draw the guns: the top of each front fin stays an empty flat dark graphite mount. No rider, no wheels, no text, no logo, no cast shadow, nothing that sticks out further than the rough original. '
  'All four views show exactly the same finished design. Even studio light, plain light grey background.')
LOOKS = {
  'manta': 'Its nose is the head of a manta ray: a broad smooth arched shell that narrows to a blunt point, with one long teal slit along each flank from nose to handlebars; the tail is a folded pair of wing plates.',
  'beetle': 'Its body is a long beetle: three large arched shells overlap from the nose backwards, the tail is a pair of closed wing cases with a teal slit between them, the engines are ribbed like an abdomen.',
}
look, out = sys.argv[1:3]
t = meshy.paid('image-to-image', {'ai_model': 'nano-banana-3', 'prompt': ASK + LOOKS[look] + END, 'reference_image_urls': [meshy.uri(Image.open(HERE + '/' + n)) for n in ('old-sheet.png', '../../plasma-bolts/originals/side.png')], 'aspect_ratio': '1:1', 'background': 'opaque'}, 12, f'hover bike body, {look} picture')
meshy.note(HERE, t, out); u.urlretrieve(t['output']['image_urls'][0], f"/tmp/bike-{look}.png"); im = Image.open(f"/tmp/bike-{look}.png").convert('RGB'); print(im.size); im.resize((2048, 2048), Image.LANCZOS).save(f'{HERE}/{out}.jpg', quality=93)
