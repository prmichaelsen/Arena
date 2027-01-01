# Pictures of the first-person arm from Meshy (image-to-image), 4 credits each, checked and logged by the spend guard. Run:
#   reflect secret exec MESHY=meshy.api_key -- uv run --with pillow python paint.py <name> ...
# The back of the hand comes first, as it sets the proportions; the palm and the side follow it. In: the Dash Beam's gauntlet. Out: <name>.jpg and .json here.
import os, sys, urllib.request as u
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE + '/../../gun-remakes/originals')
from PIL import Image
from meshy import note, paid, uri
FLAT = (' Exact flat orthographic view, no perspective. The object alone, complete and centred with an empty margin all round, on a plain mid grey background, soft even studio light, no cast shadow, no ground, no weapon, no text, no letters, no logo. '
  'Photorealistic, highly detailed hard-surface video game asset.')
SAME = 'Draw exactly the same armoured glove and forearm again, unchanged in design, proportions, colours and pose, only seen from another side. '
VIEWS = {
  'back': (['../../dash-beam/originals/fist-top-2'], 'This picture shows a black armoured science-fiction gauntlet holding a device. Draw only a gauntlet of the same design, without the device: a RIGHT hand and forearm in armour, the hand OPEN and completely flat, seen straight from above onto the back of the hand. '
    'The four fingers point straight up in the picture, straight and stretched out, slightly spread so that there is a clear gap of background between every two fingers from tip to root; the thumb points up and to the LEFT, away from the hand at 45 degrees, with a clear gap to the first finger. A strong hand with thick fingers, human proportions. '
    'Each finger has three armour plates, one on each bone, with a clearly visible black ribbed rubber joint between them; the thumb has two. A large plate with knuckle guards on the back of the hand, a black ribbed wrist, then a straight forearm guard of overlapping plates as in the picture, only a little wider than the wrist, which ends in a clean flat cuff. The forearm is as long as the hand. '
    'Colours: every armour plate is painted plain light grey, nearly white, with fine wear on its edges, thin dark panel lines and a few small screws; everything between the plates (joints, wrist, inner glove) is black rubber and dark graphite metal. No coloured parts and no lights.' + FLAT),
  'palm': (['back'], SAME + 'Now seen straight from the other side, onto the PALM: the fingers still point straight up, and the thumb now points up and to the RIGHT. The palm and the inside of the fingers are black grippy rubber with a fine pattern and seams, and only the edges of the light grey plates show at the sides of the fingers. The underside of the forearm has light grey plates too.' + FLAT),
  'side': (['back'], SAME + 'Now seen straight from the side of the THUMB, at the level of the flat hand: the hand and forearm are one straight level line with the fingertips on the LEFT end of the picture and the cuff on the right, the back of the hand facing UP and the palm facing down. The hand is flat and stretched out, so the fingers hide each other and only the first finger is seen, with the thumb in front of it, lying in the same flat plane as the palm. The hand is about a third as thick as it is wide; the forearm is as thick as it is wide.' + FLAT),
}
def make(name):
    of, ask = VIEWS[name.split('@')[0]]
    t = paid('image-to-image', {'ai_model': 'nano-banana-3', 'prompt': ask, 'reference_image_urls': [uri(Image.open(f'{HERE}/{o}.jpg')) for o in of], 'aspect_ratio': '1:1', 'background': 'opaque'}, 12, f'own arms, picture {name}')
    out = f'{HERE}/{name}'; note(HERE, t, name); u.urlretrieve(t['output']['image_urls'][0], out + '.png'); Image.open(out + '.png').convert('RGB').save(out + '.jpg', quality=93); os.remove(out + '.png')
if __name__ == '__main__':
    with ThreadPoolExecutor(3) as ex: list(ex.map(make, sys.argv[1:]))
